/* BIT8YTE — the page's side of the sound: one AudioContext and the worklet (worklet.js with the core loaded
   before it). Everything else talks to it through Audio.* . The context is made on the first tap / key (browsers start
   sound only inside a gesture) and suspended while the tab is hidden. */
(function () {
'use strict';
const V = window.CS_V || 1, ME = document.currentScript ? document.currentScript.src : location.href;
const CORE = ['js/core/blip.js', 'js/core/apu.js', 'js/core/vrc6.js', 'js/core/vrc7.js', 'js/core/fds.js', 'js/core/mmc5.js', 'js/core/n163.js', 'js/core/s5b.js', 'js/core/gb.js', 'js/core/pce.js', 'js/core/msx.js', 'js/core/fm4.js', 'js/core/sn76489.js', 'js/core/pcm.js', 'js/core/md.js', 'js/core/opn.js', 'js/core/x68k.js', 'js/core/sid.js', 'js/core/spc.js', 'js/core/paula.js', 'js/core/bubble.js', 'js/core/psx.js', 'js/core/engine.js', 'js/core/b8core.js', 'js/core/b8mfx.js', 'js/core/wasm.js', 'js/core/mfx.js', 'js/core/dac.js', 'js/core/render.js', 'js/core/par.js', 'js/worklet.js'];
/* [12-17 こあ「ブラウザ版のレイテンシーは調整できないですか」] the context's latencyHint, kept between visits: the
   browser's presets (low / balanced / stable) or a target in seconds. The floor is the browser's and the OS's own */
const LAT = ['interactive', 'balanced', 'playback', '0.005', '0.01', '0.02', '0.04', '0.08'];
const latOf = k => (/^[\d.]+$/.test(k) ? +k : k);
let hint0 = 'interactive'; try { const v = localStorage.getItem('chipstudio-latency'); if (LAT.indexOf(v) >= 0) hint0 = v; } catch (e) {}
/* [12-18 こあ「マルチコア化」] the parallel playback (js/core/par.js): what goes to the helpers as a body (the worklet stamps
   it with its block), and the lookahead they start with (ms: raised by the worklet when they fall behind, kept) */
const PAY = { project: 1, song: 1, play: 1, cache: 1 }, KEEP = { project: 1, song: 1, mute: 1, bus: 1, master: 1, stage: 1 };
// the helpers' lookahead (ms): the last one the worklet settled on (it grows when they fall behind, comes back down when
// they keep up), from 32
const AHEAD = 32; let ahead0 = AHEAD; try { const v = +localStorage.getItem('chipstudio-ahead'); if (v >= AHEAD && v <= 150) ahead0 = v; } catch (e) {}
const Audio = {
  ctx: null, node: null, ready: null, onPos: null, onEnd: null, queue: [], last: null, LAT, hint: hint0,
  par: null, pid: 0, kept: [], ahead: ahead0, parErr: '', onParLost: null, onPar: null,
  /* quiet: made ahead of any gesture (the page's load): the context waits suspended while the worklet loads and takes
     the project (its samples converted before the first play asks for them); a gesture's init() then only resumes it */
  init(quiet) {
    if (this.ready) { if (!quiet) this.resume(); return this.ready; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return (this.ready = Promise.resolve(false));
    try { this.ctx = new AC({ latencyHint: latOf(this.hint) }); } catch (e) { this.ctx = new AC({ latencyHint: 'interactive' }); }   // (a browser that takes no number)
    if (!quiet && this.ctx.state !== 'running') this.ctx.resume();
    if (!this.ctx.audioWorklet) return (this.ready = Promise.resolve(false));
    let p = Promise.resolve();
    for (const f of CORE) p = p.then(() => this.ctx.audioWorklet.addModule(f + '?v=' + V));
    this.ready = p.then(() => {
      // the second output: the master inserts' input and the EQ's output (mono, for the plugin windows' spectra)
      const node = new AudioWorkletNode(this.ctx, 'chip-studio', { numberOfOutputs: 2, outputChannelCount: [2, 2] });
      node.connect(this.ctx.destination);
      node.port.onmessage = e => {
        const d = e.data;
        if (d.type === 'pos') { this.last = d; if (d.fx && d.fx.want) this.kernel(d.fx.want); if (this.onPos) this.onPos(d); if (window.Plugs && window.Plugs.heard) window.Plugs.heard(d); }
        else if (d.type === 'end' && this.onEnd) this.onEnd(d); else if (d.type === 'engine') this.engine = d.wasm ? 'wasm' : 'js';
        else if (d.type === 'parinfo') { this.ahead = Math.min(150, Math.round(d.tgt * 128 / this.ctx.sampleRate * 1000)); try { localStorage.setItem('chipstudio-ahead', this.ahead); } catch (x) {} if (this.onPar) this.onPar(); }
        else if (d.type === 'parlost') this.parFail(d.why);
      };
      this.node = node; for (const m of this.queue) node.port.postMessage(m); this.queue = [];
      this.parInit();
      return true;
    }).catch(err => { console.warn('chipstudio audio', err); return false; });
    // [12-16 こあ「フォーカス当ててなくても音が鳴り続けてOK」] a hidden tab plays on; back in view, a context the browser stopped is woken
    if (!this.vis) { this.vis = true; document.addEventListener('visibilitychange', () => { if (this.ctx && !document.hidden && this.ctx.state === 'suspended') this.resume(); }); }
    return this.ready;
  },
  post(m) {
    if (m.type === 'pos') { if (this.node) this.node.port.postMessage(m); return; }
    // a project waits for its samples to be converted by the helper (prep.js), and what comes after it waits behind it,
    // in order; anything before it goes at once (the stop that comes before a new project's is not held back)
    if (this.held) { this.held.push(m); return; }
    if (m.type === 'project' || m.type === 'mfx') { this.mfx = m.type === 'mfx' ? m.mfx : m.proj.mfx; if (m.type === 'project') this.kSent = null; }
    if (m.type === 'project' && this.prep(m)) return;
    this.send(m);
  },
  /* the master's inserts as last sent (the project's or an 'mfx' message): the linear-phase EQ's kernel is made here
     (never on the sound's thread) when the worklet asks for the one it is missing, at most every 60 ms while it moves */
  kernel(want) {
    if (this.kT || want === this.kSent && performance.now() - this.kAt < 400) return;   // (in flight: the worklet may not have it yet)
    this.kT = setTimeout(() => {
      this.kT = null; const CS = window.CS, m = CS.mfxOf({ mfx: this.mfx }), sr = this.ctx.sampleRate;
      if (!m.eq || m.eq.ph !== 'lin') return;
      const k = CS.mfxEqKernel(m.eq, sr); this.kSent = k.key; this.kAt = performance.now(); this.send({ type: 'eqk', k });
    }, 60);
  },
  // the spectra's taps: 'in' (the inserts' input), 'eq' (the EQ's output), 'out' (what is heard); null before the sound starts
  analyser(k) {
    if (!this.node) return null;
    if (!this.an) {
      const c = this.ctx, mk = () => { const a = c.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; a.minDecibels = -140; a.maxDecibels = 6; return a; };
      this.an = { in: mk(), eq: mk(), out: mk() }; const sp = c.createChannelSplitter(2);
      this.node.connect(sp, 1); sp.connect(this.an.in, 0); sp.connect(this.an.eq, 1); this.node.connect(this.an.out, 0);
    }
    return this.an[k];
  },
  send(m) {
    // the converted samples, kept for helpers that start later and for the WAV export's (each would convert them again)
    if (m.type === 'cache') { const K = this.kc || (this.kc = {}); for (const k in m.c) K[k] = (K[k] || []).concat(m.c[k]); }
    if (KEEP[m.type] || m.type === 'play') { const k = m.type === 'play' ? { type: 'song', song: m.song } : m; this.kept = this.kept.filter(x => x.type !== k.type); this.kept.push(k); }
    const X = this.par;
    if (X && X.ready && PAY[m.type]) {   // the body to each helper (a project with the units it renders), then the worklet's stamp
      m.pid = ++this.pid; const pl = m.type === 'project' ? CS().parPlan(m.proj, X.n) : null;
      X.ws.forEach((w, i) => w.postMessage({ type: 'pay', pid: m.pid, m: pl ? Object.assign({}, m, { part: pl[i] }) : m }));
    }
    if (this.node) this.node.port.postMessage(m); else this.queue.push(m);
  },
  /* ---------- the parallel playback's helpers (js/parworker.js): a few threads, each with a ring in one shared memory.
     Only in a cross-origin isolated page (SharedArrayBuffer: sw.js and shared/mtengine.js) with multi-threading on (the
     choice all the site's pages share, MTEngine); else, or when a helper fails, the worklet plays the song alone. ---------- */
  parCan() { return !!(self.crossOriginIsolated && typeof SharedArrayBuffer === 'function' && typeof Atomics === 'object' && typeof Worker === 'function' && (navigator.hardwareConcurrency || 2) >= 2); },
  parWant() { const M = window.MTEngine; return this.parCan() && (M ? M.want() : true); },
  parThreads() { return Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); },
  parInit() {
    if (this.par || !this.node || !this.parWant()) return;
    const n = this.parThreads(), sab = CS().parMem(n), V2 = V, scripts = CORE.filter(f => !/worklet\.js|b8mfx/.test(f)).map(f => new URL(f + '?v=' + V2, location.href).href);
    const X = this.par = { n, sab, ws: [], ports: [], ready: false, wasm: 0 };
    let left = n; const to = setTimeout(() => { if (this.par === X && !X.ready) this.parFail('the helpers did not start'); }, 20000);
    for (let i = 0; i < n; i++) {
      let w; try { w = new Worker(new URL('../parworker.js?v=' + V, ME).href); } catch (e) { clearTimeout(to); this.parFail(String(e)); return; }
      const ch = new MessageChannel();
      w.onmessage = e => {
        const d = e.data; if (this.par !== X) return;
        if (d.type === 'ready') { if (d.wasm) X.wasm++; if (--left === 0) { clearTimeout(to); this.parJoin(X); } }
        else if (d.type === 'err') this.parFail(d.msg);
      };
      w.onerror = e => { if (this.par === X) this.parFail((e && e.message) || 'helper'); };
      w.postMessage({ type: 'init', scripts, sr: this.ctx.sampleRate, idx: i, sab, port: ch.port2 }, [ch.port2]);
      X.ws.push(w); X.ports.push(ch.port1);
    }
  },
  // all started: what the worklet has been told so far goes to them as it is, and the worklet joins their rings
  parJoin(X) {
    if (this.par !== X || !this.node) return;
    const C = CS(), P = this.kept.find(x => x.type === 'project'), pl = P ? C.parPlan(P.proj, X.n) : null, dry = !!(C.mfxHas && C.mfxHas({ mfx: this.mfx }));
    X.ws.forEach((w, i) => w.postMessage({ type: 'boot', list: (this.kc ? [{ type: 'cache', c: this.kc }] : []).concat(this.kept).map(m => (m === P ? Object.assign({}, m, { part: pl[i] }) : m)).concat([{ type: 'dry', on: dry }]) }));
    this.node.port.postMessage({ type: 'par', sab: X.sab, n: X.n, ports: X.ports, tgt: Math.ceil(this.ahead / 1000 * this.ctx.sampleRate / 128), base: Math.ceil(AHEAD / 1000 * this.ctx.sampleRate / 128) }, X.ports);
    X.ready = true; this.parErr = ''; if (this.onPar) this.onPar();
  },
  // the helpers gone (failed, or multi-threading turned off): the worklet plays alone; a song that played plays on (App)
  parFail(why, quiet) {
    const X = this.par; if (!X) return; this.par = null;
    X.ws.forEach(w => w.terminate());
    if (X.ready && this.node) this.node.port.postMessage({ type: 'par', off: true });
    if (why) { this.parErr = String(why).split('\n')[0]; console.warn('chipstudio parallel playback:', why); }
    if (X.ready && !quiet && this.onParLost) this.onParLost();
    if (this.onPar) this.onPar();
  },
  // on (a choice of the page: MTEngine's when it can be used here) or off
  parSet(on) { if (on) this.parInit(); else this.parFail('', false); },
  // for the settings: the helpers in use, their lookahead (ms), how often they were late
  parState() { const X = this.par, L = this.last && this.last.par; return { can: this.parCan(), on: !!(X && X.ready), n: X ? X.n : 0, ahead: this.ahead, under: L ? L.under : 0, err: this.parErr }; },
  /* [12-17 こあ「曲を鳴らしている途中でデモ曲を切り替えると音がなりっぱなし」] the helper converts the project's samples off
     the sound's thread; its results go to the worklet's caches just before the project. false: no helper (sent as it is) */
  prep(m) {
    if (this.noPrep || typeof Worker === 'undefined') return false;
    if (!this.pw) {
      try {
        this.pw = new Worker(new URL('prep.js?v=' + V, ME).href);
        this.pw.postMessage({ type: 'init', scripts: CORE.filter(f => !/b8core|b8mfx|wasm\.js|worklet\.js/.test(f)).map(f => new URL(f + '?v=' + V, location.href).href) });
        this.pw.onerror = () => { this.noPrep = true; this.release(null); };
        this.pw.onmessage = e => { if (this.pend && e.data.id === this.pend.id) this.release(e.data.c); };
      } catch (e) { this.noPrep = true; return false; }
    }
    this.held = []; this.pend = { id: (this.prepN = (this.prepN | 0) + 1), m };
    const id = this.prepN; setTimeout(() => { if (this.pend && this.pend.id === id) this.release(null); }, 8000);   // (a helper that never answers holds nothing back for long)
    this.pw.postMessage({ type: 'prep', id: this.prepN, sr: this.ctx ? this.ctx.sampleRate : 48000, proj: m.proj });
    return true;
  },
  // the helper answered (c: its new results, null when it failed): those, the project, then what waited behind it
  release(c) {
    const P = this.pend; if (!P) return; this.pend = null;
    if (c && Object.keys(c).length) this.send({ type: 'cache', c });
    this.send(P.m); const H = this.held; this.held = null;
    for (const x of H) this.post(x);
  },
  /* a new latency: the hint is fixed when a context is made, so the context is closed and made again (the worklet and
     the helper with it: everything they held is gone, the page sends it all again, App.setLatency) */
  setLatency(k) {
    if (LAT.indexOf(k) < 0) return Promise.resolve(false);
    this.hint = k; try { localStorage.setItem('chipstudio-latency', k); } catch (e) {}
    const old = this.ctx; if (!old) return Promise.resolve(false);
    const run = old.state === 'running';
    if (this.node) { this.node.port.onmessage = null; try { this.node.disconnect(); } catch (e) {} }
    if (this.pw) { this.pw.terminate(); this.pw = null; }
    this.parFail('', true);
    this.ctx = this.node = this.ready = this.pend = this.held = this.last = null; this.queue = []; this.engine = undefined;
    old.close().catch(() => {});
    return this.init(!run);
  },
  // what the device really adds (seconds): the context's own buffering and the output's (0 where the browser does not say)
  latency() { const c = this.ctx; return c ? { base: c.baseLatency || 0, out: c.outputLatency || 0, sr: c.sampleRate } : null; },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
};
const CS = () => window.CS;
window.StudioAudio = Audio;
})();
