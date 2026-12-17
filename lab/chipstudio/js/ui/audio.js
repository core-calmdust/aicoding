/* BIT8YTE — the page's side of the sound: one AudioContext and the worklet (worklet.js with the core loaded
   before it). Everything else talks to it through Audio.* . The context is made on the first tap / key (browsers start
   sound only inside a gesture) and suspended while the tab is hidden. */
(function () {
'use strict';
const V = window.CS_V || 1, ME = document.currentScript ? document.currentScript.src : location.href;
const CORE = ['js/core/blip.js', 'js/core/apu.js', 'js/core/vrc6.js', 'js/core/vrc7.js', 'js/core/fds.js', 'js/core/mmc5.js', 'js/core/n163.js', 'js/core/s5b.js', 'js/core/gb.js', 'js/core/pce.js', 'js/core/msx.js', 'js/core/fm4.js', 'js/core/sn76489.js', 'js/core/pcm.js', 'js/core/md.js', 'js/core/opn.js', 'js/core/x68k.js', 'js/core/sid.js', 'js/core/spc.js', 'js/core/paula.js', 'js/core/bubble.js', 'js/core/psx.js', 'js/core/engine.js', 'js/core/b8core.js', 'js/core/wasm.js', 'js/core/render.js', 'js/worklet.js'];
/* [12-17 こあ「ブラウザ版のレイテンシーは調整できないですか」] the context's latencyHint, kept between visits: the
   browser's presets (low / balanced / stable) or a target in seconds. The floor is the browser's and the OS's own */
const LAT = ['interactive', 'balanced', 'playback', '0.005', '0.01', '0.02', '0.04', '0.08'];
const latOf = k => (/^[\d.]+$/.test(k) ? +k : k);
let hint0 = 'interactive'; try { const v = localStorage.getItem('chipstudio-latency'); if (LAT.indexOf(v) >= 0) hint0 = v; } catch (e) {}
const Audio = {
  ctx: null, node: null, ready: null, onPos: null, onEnd: null, queue: [], last: null, LAT, hint: hint0,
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
      const node = new AudioWorkletNode(this.ctx, 'chip-studio', { outputChannelCount: [2] });
      node.connect(this.ctx.destination);
      node.port.onmessage = e => { const d = e.data; if (d.type === 'pos') { this.last = d; if (this.onPos) this.onPos(d); } else if (d.type === 'end' && this.onEnd) this.onEnd(d); else if (d.type === 'engine') this.engine = d.wasm ? 'wasm' : 'js'; };
      this.node = node; for (const m of this.queue) node.port.postMessage(m); this.queue = [];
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
    if (m.type === 'project' && this.prep(m)) return;
    this.send(m);
  },
  send(m) { if (this.node) this.node.port.postMessage(m); else this.queue.push(m); },
  /* [12-17 こあ「曲を鳴らしている途中でデモ曲を切り替えると音がなりっぱなし」] the helper converts the project's samples off
     the sound's thread; its results go to the worklet's caches just before the project. false: no helper (sent as it is) */
  prep(m) {
    if (this.noPrep || typeof Worker === 'undefined') return false;
    if (!this.pw) {
      try {
        this.pw = new Worker(new URL('prep.js?v=' + V, ME).href);
        this.pw.postMessage({ type: 'init', scripts: CORE.filter(f => !/b8core|wasm\.js|worklet\.js/.test(f)).map(f => new URL(f + '?v=' + V, location.href).href) });
        this.pw.onerror = () => { this.noPrep = true; this.release(null); };
        this.pw.onmessage = e => { if (this.pend && e.data.id === this.pend.id) this.release(e.data.c); };
      } catch (e) { this.noPrep = true; return false; }
    }
    this.held = []; this.pend = { id: (this.pid = (this.pid | 0) + 1), m };
    const id = this.pid; setTimeout(() => { if (this.pend && this.pend.id === id) this.release(null); }, 8000);   // (a helper that never answers holds nothing back for long)
    this.pw.postMessage({ type: 'prep', id: this.pid, sr: this.ctx ? this.ctx.sampleRate : 48000, proj: m.proj });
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
    this.ctx = this.node = this.ready = this.pend = this.held = this.last = null; this.queue = []; this.engine = undefined;
    old.close().catch(() => {});
    return this.init(!run);
  },
  // what the device really adds (seconds): the context's own buffering and the output's (0 where the browser does not say)
  latency() { const c = this.ctx; return c ? { base: c.baseLatency || 0, out: c.outputLatency || 0, sr: c.sampleRate } : null; },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
};
window.StudioAudio = Audio;
})();
