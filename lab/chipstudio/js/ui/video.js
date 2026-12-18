/* BIT8YTE — video export: the song as a music video. A scrolling piano roll of every melodic part, the drum parts
   as lanes under it, and an oscilloscope per channel drawn from that channel's own sound (each channel rendered alone),
   over the song's audio rendered by the same renderer as the WAV export.
   Encoded in the browser (WebCodecs) frame by frame, faster than real time, into MP4 (H.264 + AAC, or Opus where the
   browser has no AAC encoder) or WebM (VP9 + Opus) by js/io/mux.js. A browser without WebCodecs records the canvas
   while the song plays (MediaRecorder), which takes the song's length. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const SR = 48000, SR_S = 16000, WIN = 0.026;   // the mix's rate; the scopes' rate and window (seconds)
const DRUM = { noise: 1, dpcm: 1, opllr: 1, opnar: 1 };
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mixc = (c, w, k) => { const a = parseInt(c.slice(1), 16), b = parseInt(w.slice(1), 16), f = (x, y) => Math.round(x + (y - x) * k); return '#' + ((1 << 24) | (f(a >> 16, b >> 16) << 16) | (f((a >> 8) & 255, (b >> 8) & 255) << 8) | f(a & 255, b & 255)).toString(16).slice(1); };
function rr(g, x, y, w, h, r) { if (w <= 0 || h <= 0) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// a palette for the channels in order, so neighbouring parts never share a colour
const PAL = ['#ff6b8b', '#ffb347', '#5aa9ff', '#7be07b', '#ffe066', '#9d8cff', '#4fd1c5', '#e07bff', '#ffa94d', '#66e0ff', '#c2e66b', '#ff8fa3'];

/* ---------- the sound: the mix and every channel alone ---------- */
// a renderer through a song in slices, giving the page time to breathe (progress, cancel)
async function renderAsync(proj, C, secs, sr, stage, mute, onp, stop, right) {
  const r = new CS.Renderer(sr, 1024); r.setProject(proj); r.setStage(stage); if (mute) r.setMute(mute); else r.setFx(proj);   // (the mix: the master's inserts)
  r.seq.load(C); r.seq.start(0); r.prime();
  const N = Math.round(secs * sr), out = new Float32Array(N), R = right && r.stereo ? new Float32Array(N) : null; let t0 = performance.now();
  if (R) out.right = R;   // stereo hardware: the right side rides along
  for (let i = 0; i < N; i += 1024) {
    r.render(out, Math.min(1024, N - i), i, R);
    if (performance.now() - t0 > 40) { onp(i / N); await sleep(0); if (stop()) throw new Error('cancel'); t0 = performance.now(); }
  }
  return out;
}
async function sound(proj, song, stage, onp, stop, lim) {
  const C = CS.compile(proj, song), frames = lim ? Math.min(CS.wav.span(C), Math.round(lim * CS.FPS)) : CS.wav.span(C), secs = frames / CS.FPS, S = song;
  const chans = CS.channels(proj).filter(c => (S.tracks[c.id] && (S.tracks[c.id].notes.length || S.tracks[c.id].echo)));
  const steps = 1 + chans.length * 0.4;   // a channel alone at the scopes' rate costs about 0.4 of the mix
  const mix = await renderAsync(proj, C, secs, SR, stage, null, p => onp(p / steps), stop, true), mixR = mix.right || null;
  const g = lim ? 1 : Math.min(CS.wav.finish(mix, SR, C), mixR ? CS.wav.finish(mixR, SR, C) : 1); if (g !== 1) for (let i = 0; i < mix.length; i++) { mix[i] *= g; if (mixR) mixR[i] *= g; }
  const all = CS.channels(proj).map(c => c.id), solo = {};
  for (let k = 0; k < chans.length; k++) {
    const id = chans[k].id, out = await renderAsync(proj, C, secs, SR_S, stage, new Set(all.filter(x => x !== id)), p => onp((1 + (k + p) * 0.4) / steps), stop);
    let pk = 0; for (let i = 0; i < out.length; i++) { const a = Math.abs(out[i]); if (a > pk) pk = a; }
    const q = new Int16Array(out.length), sc = pk > 1e-4 ? 32000 / pk : 0; for (let i = 0; i < out.length; i++) q[i] = out[i] * sc;
    solo[id] = { pcm: q, live: pk > 1e-4, pk };
  }
  return { C, frames, secs, mix, mixR, chans, solo };
}

/* ---------- helpers side by side (js/ui/vworker.js): the sound's parts and the frames, a few at a time ---------- */
// what a helper loads: the core, the WAV finish and this file, each at the version the page loaded
const WK = ['blip', 'apu', 'vrc6', 'vrc7', 'fds', 'mmc5', 'n163', 's5b', 'gb', 'pce', 'msx', 'fm4', 'sn76489', 'pcm', 'md', 'opn', 'x68k', 'sid', 'spc', 'paula', 'bubble', 'psx', 'engine', 'dmc', 'b8core', 'b8mfx', 'wasm', 'mfx', 'dac', 'render', 'model'].map(n => 'js/core/' + n + '.js').concat(['js/io/wav.js', 'js/ui/video.js', 'js/ui/vstyles.js']);
const WMAX = 8;
function scriptSrc(path) { const d = G.document; if (!d) return null; for (const s of d.scripts) if (s.src && new URL(s.src).pathname.endsWith('/' + path)) return s.src; return null; }
// the page's @font-face rules for the families the video uses, with their files as full addresses (a helper has its
// own set of fonts, and loads only the pieces the text needs)
function faces(fams) {
  const out = [], d = G.document, want = fams.toLowerCase();
  const walk = (rules, base) => {
    for (const r of rules) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules, r.styleSheet.href || base); } catch (e) { /* elsewhere */ } continue; }
      if (r.cssRules && !r.style) { walk(r.cssRules, base); continue; }
      if (!r.style || r.type !== 5) continue;
      const st = r.style, family = st.getPropertyValue('font-family').replace(/["']/g, '').trim();
      if (!family || !want.includes(family.toLowerCase())) continue;
      const src = st.getPropertyValue('src').replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => 'url("' + new URL(u, base).href + '")');
      const desc = {}; for (const [k, c] of [['weight', 'font-weight'], ['style', 'font-style'], ['unicodeRange', 'unicode-range'], ['stretch', 'font-stretch']]) { const v = st.getPropertyValue(c).trim(); if (v) desc[k] = v; }
      out.push({ family, src, desc });
    }
  };
  for (const sh of d.styleSheets) { try { walk(sh.cssRules, sh.href || d.baseURI); } catch (e) { /* another site's sheet */ } }
  return out;
}
const fontSpecs = o => { const a = []; for (const w of [400, 500, 600, 700]) for (const f of [o.ui, o.mono]) a.push(w + ' 20px ' + f); return a; };
// a message to a helper, and its answer of one type
function ask(w, msg, want, ms) {
  return new Promise((res, rej) => {
    const t = ms ? setTimeout(() => rej(new Error('helper: no answer')), ms) : 0;
    w.onmessage = e => { const d = e.data; if (d.type === 'err') { clearTimeout(t); rej(new Error(d.msg)); } else if (d.type === want) { clearTimeout(t); res(d); } };
    w.onerror = e => { clearTimeout(t); rej(new Error(e.message || 'helper')); };
    w.postMessage(msg);
  });
}
// one helper fewer than the machine's threads (the page encodes), at most WMAX; none where the browser cannot
async function pool(o) {
  if (!G.Worker || !G.document || o.serial) return null;
  const urls = WK.map(scriptSrc), me = scriptSrc('js/ui/video.js'); if (!me || urls.some(u => !u)) return null;
  const n = Math.max(1, Math.min(WMAX, (G.navigator && navigator.hardwareConcurrency || 2) - 1)), ws = [];
  try {
    const rhy = typeof G.T === 'function' ? G.T('rhy') : null, fc = faces(o.ui + ',' + o.mono);
    for (let i = 0; i < n; i++) ws.push(new Worker(me.replace(/video\.js(?=\?|$)/, 'vworker.js')));
    const rd = await Promise.all(ws.map(w => ask(w, { type: 'init', scripts: urls, rhy, faces: fc }, 'ready', 15000)));
    return { ws, draw: !!(G.VideoFrame && rd.every(r => r.draw)), kill() { ws.forEach(w => w.terminate()); } };
  } catch (e) { ws.forEach(w => w.terminate()); console.warn('video: helpers', e); return null; }
}
// the sound with the helpers: the mix and every channel alone at once, the longest first
async function soundPar(pl, proj, song, stage, onp, stop) {
  const C = CS.compile(proj, song), frames = CS.wav.span(C), secs = frames / CS.FPS, S = song;
  const chans = CS.channels(proj).filter(c => (S.tracks[c.id] && (S.tracks[c.id].notes.length || S.tracks[c.id].echo)));
  await Promise.all(pl.ws.map(w => ask(w, { type: 'song', proj, song, stage, secs }, 'ok')));
  const all = CS.channels(proj).map(c => c.id);
  const jobs = [{ id: '\u0000mix', sr: SR, right: true, w: 1 }].concat(chans.map(c => ({ id: c.id, sr: SR_S, q: true, mute: all.filter(x => x !== c.id), w: 0.4 })));
  const tot = jobs.reduce((a, j) => a + j.w, 0), pr = {}, res = {};
  await new Promise((resolve, reject) => {
    let next = 0, left = jobs.length;
    const give = w => { if (next >= jobs.length) return; const j = jobs[next++]; w.postMessage({ type: 'sound', id: j.id, sr: j.sr, right: !!j.right, q: !!j.q, mute: j.mute || null }); };
    const show = () => { let s = 0; for (const j of jobs) s += j.w * (res[j.id] ? 1 : pr[j.id] || 0); onp(s / tot); };
    const end = e => { clearInterval(tm); if (e) reject(e); else resolve(); };
    const tm = setInterval(() => { if (stop()) end(new Error('cancel')); }, 100);
    pl.ws.forEach(w => {
      w.onerror = ev => end(new Error(ev.message || 'helper'));
      w.onmessage = e => {
        const d = e.data;
        if (d.type === 'prog') { pr[d.id] = d.p; show(); }
        else if (d.type === 'snd') { res[d.id] = d; show(); if (--left === 0) end(); else give(w); }
        else if (d.type === 'err') end(new Error(d.msg));
      };
      give(w);
    });
  });
  const mx = res['\u0000mix'], mix = mx.L, mixR = mx.R || null;
  const g = Math.min(CS.wav.finish(mix, SR, C), mixR ? CS.wav.finish(mixR, SR, C) : 1); if (g !== 1) for (let i = 0; i < mix.length; i++) { mix[i] *= g; if (mixR) mixR[i] *= g; }
  const solo = {}; for (const c of chans) solo[c.id] = { pcm: res[c.id].pcm, live: res[c.id].live, pk: res[c.id].pk || 0 };
  return { C, frames, secs, mix, mixR, chans, solo };
}
// the sound, with helpers where there are some (and alone if they fail)
async function soundAny(pl, proj, song, o, stop) {
  const onp = p => o.onp('sound', p);
  if (pl) { try { return await soundPar(pl, proj, song, o.stage, onp, stop); } catch (e) { if (String(e && e.message) === 'cancel') throw e; console.warn('video: sound on the page', e); pl.draw = false; } }
  return sound(proj, song, o.stage, onp, stop);
}

/* ---------- how loud, moment by moment: for the styles that move with the sound (js/ui/vstyles.js) ----------
   Every channel's level (RMS of its own sound, at its true size: the scope's copy was scaled to full) and the mix in three
   bands, ER times a second, with a quick rise and a slower fall, so a picture can grow and shrink with the music. Worked
   out once on the page and handed to every helper (a frame then only looks it up, the same on any helper). */
const ER = 120;
function follow(e, up, down) { const a = 1 - Math.exp(-1 / (ER * up)), b = 1 - Math.exp(-1 / (ER * down)); let y = 0; for (let i = 0; i < e.length; i++) { const x = e[i]; y += (x > y ? a : b) * (x - y); e[i] = y; } }
function topOf(e) { let m = 0; for (let i = 0; i < e.length; i++) if (e[i] > m) m = e[i]; return m; }
function envelope(snd) {
  const n = Math.ceil(snd.secs * ER) + 2, ch = {}, top = {}; let all = 1e-6;
  for (const id in snd.solo) {
    const s = snd.solo[id], pcm = s.pcm, sc = (s.pk || 0) / 32000, e = new Float32Array(n), hop = SR_S / ER;
    if (sc > 0) for (let i = 0; i < n; i++) {
      const a = Math.max(0, Math.round((i - 1) * hop)), b = Math.min(pcm.length, Math.round((i + 1) * hop)); let q = 0;
      for (let j = a; j < b; j++) q += pcm[j] * pcm[j];
      e[i] = b > a ? Math.sqrt(q / (b - a)) * sc : 0;
    }
    follow(e, 0.012, 0.16); ch[id] = e; top[id] = Math.max(1e-6, topOf(e)); all = Math.max(all, top[id]);
  }
  // the mix: lows (under ~160 Hz), highs (over ~2.5 kHz) and what lies between
  const L = snd.mix, R = snd.mixR || L, hop = SR / ER, lo = new Float32Array(n), mid = new Float32Array(n), hi = new Float32Array(n), sum = new Float32Array(n);
  const k1 = 1 - Math.exp(-2 * Math.PI * 160 / SR), k2 = 1 - Math.exp(-2 * Math.PI * 2500 / SR);
  let p1 = 0, p2 = 0, ql = 0, qm = 0, qh = 0, qa = 0, c = 0, at = hop;
  for (let i = 0, o = 0; i < L.length && o < n; i++) {
    const x = (L[i] + R[i]) * 0.5; p1 += k1 * (x - p1); p2 += k2 * (x - p2);
    const h = x - p2, m = p2 - p1; ql += p1 * p1; qm += m * m; qh += h * h; qa += x * x; c++;
    if (i + 1 >= at) { lo[o] = Math.sqrt(ql / c); mid[o] = Math.sqrt(qm / c); hi[o] = Math.sqrt(qh / c); sum[o] = Math.sqrt(qa / c); o++; ql = qm = qh = qa = 0; c = 0; at += hop; }
  }
  const band = {}; for (const [k, e] of [['lo', lo], ['mid', mid], ['hi', hi], ['all', sum]]) { follow(e, 0.01, 0.12); const t = Math.max(1e-6, topOf(e)); for (let i = 0; i < n; i++) e[i] /= t; band[k] = e; }
  return { r: ER, ch, top, all, band };
}
// a picture of the song in the chosen style: 'roll' (the studio's own, below) or one of js/ui/vstyles.js
function scene(style, proj, song, snd, W, H, opt) {
  const K = style && style !== 'roll' && CS.vstyles && CS.vstyles[style];
  return K ? new K(proj, song, snd, W, H, opt) : new Scene(proj, song, snd, W, H, opt);
}

// the first seconds of a song, for the export dialog's preview (no sound is played: only what the pictures need)
async function preview(proj, song, stage, lim, stop) {
  const snd = await sound(proj, song, stage, () => {}, stop, lim); snd.env = envelope(snd); return snd;
}

/* ---------- the picture ---------- */
class Scene {
  constructor(proj, song, snd, W, H, opt) {
    this.P = proj; this.S = song; this.snd = snd; this.W = W; this.H = H; this.k = H / 1080; this.opt = opt;
    this.tm = CS.TM(song); this.C = snd.C;
    const ids = snd.chans.map(c => c.id);
    this.col = {}; ids.forEach((id, i) => { this.col[id] = PAL[i % PAL.length]; });
    // the parts drawn on the roll (melodic, not an echo) and as drum lanes
    const tr = id => song.tracks[id];
    this.mel = snd.chans.filter(c => !DRUM[c.kind] && tr(c.id).notes.length && !tr(c.id).echo).map(c => this.prep(c));
    this.drum = snd.chans.filter(c => DRUM[c.kind] && tr(c.id).notes.length && !tr(c.id).echo).map(c => this.prep(c));
    let lo = 127, hi = 0; for (const m of this.mel) for (const n of m.notes) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
    if (lo > hi) { lo = 48; hi = 72; }
    const span = Math.max(24, hi - lo + 5); this.lo = Math.floor((lo + hi) / 2 - span / 2); this.hi = this.lo + span;
    // how much of the song the roll shows: two bars, kept between 3 and 7 seconds
    const barF = this.tm.at(song.bar) - this.tm.at(0);
    this.view = Math.max(3 * CS.FPS, Math.min(7 * CS.FPS, barF * 2));
    const HC = CS.hwChips(proj); this.chips = CS.isMulti(proj) ? HC.filter(k => snd.chans.some(c => c.chip === k)) : [HC[0]].concat(HC.slice(1).filter(k => proj.chips && proj.chips[k] && snd.chans.some(c => c.chip === k)));
    this.layout();
  }
  // every string the frames may draw (a helper loads the font pieces for them before the first frame)
  text() {
    const a = [this.S.name, this.P.title, this.P.author, 'BAR 0123456789.:/ ', NOTE.join(''), this.chips.join('')];
    for (const c of this.snd.chans) a.push(c.short);
    for (const I of this.P.insts || []) if (I) a.push(I.name);
    for (const x of this.P.samples || []) if (x) a.push(x.name);
    for (let r = 0; r < (CS.RHY || []).length; r++) a.push(CS.rhyName(r));
    for (let r = 0; r < (CS.RHY6 || []).length; r++) a.push(CS.drumName('opnar', r));
    return a.filter(Boolean).join(' ');
  }
  prep(c) { const notes = this.S.tracks[c.id].notes.filter(n => !n.mu).sort((a, b) => a.t - b.t); let md = 0; for (const n of notes) md = Math.max(md, n.d); return { c, notes, md, col: this.col[c.id] }; }
  layout() {
    const k = this.k, W = this.W, H = this.H, n = this.snd.chans.length;
    this.hdr = 118 * k;
    this.rows = n > 8 ? 2 : 1; this.cols = Math.max(1, Math.ceil(n / this.rows));
    this.scH = (this.rows === 1 ? 210 : 330) * k;
    this.rx = 40 * k; this.rw = W - 80 * k; this.ry = this.hdr + 26 * k;
    this.dl = this.drum.length ? 30 * k : 0;            // a drum lane's height
    this.rh = H - this.scH - 34 * k - this.ry - this.dl * this.drum.length - (this.drum.length ? 8 * k : 0);
    this.kw = 58 * k; this.px = this.rx + this.kw + (this.rw - this.kw) * 0.3;   // where "now" is
  }
  // the song's frame at a video time: once through, then round the loop
  at(sec) { const f = sec * CS.FPS, C = this.C; if (f < C.len || C.loop < 0) return f; return C.loop + (f - C.len) % Math.max(1, C.len - C.loop); }
  fmtT(s) { s = Math.max(0, s); const m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + String(x).padStart(2, '0'); }
  fmtPos(t) { const tm = this.tm, st = tm.step(t) + 1e-9, i = Math.floor(st), b = Math.floor(i / this.S.bar), q = i - b * this.S.bar; return (b + 1) + '.' + (Math.floor(q / 4) + 1); }
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), UI = this.opt.ui, MO = this.opt.mono;
    // the background: the studio's dark blue-black with a soft light from the top
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#121a26'); bg.addColorStop(0.45, '#0b0f15'); bg.addColorStop(1, '#090c11'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    this.header(g, sec, f, UI, MO);
    this.roll(g, f, UI, MO);
    this.scopes(g, sec, f, UI, MO);
    // the end: a short fade to black
    const left = this.snd.secs - sec; if (left < 0.6) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (0.6 - left) / 0.6)})`; g.fillRect(0, 0, W, H); }
    if (sec < 0.35) { g.fillStyle = `rgba(0,0,0,${1 - sec / 0.35})`; g.fillRect(0, 0, W, H); }
  }
  header(g, sec, f, UI, MO) {
    const k = this.k, W = this.W, P = this.P;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#e6ebf2'; g.font = `700 ${46 * k}px ${UI}`; g.fillText(this.S.name || '', 48 * k, 66 * k, W * 0.55);
    const sub = [P.title && P.title !== 'Untitled' ? P.title : '', P.author || ''].filter(Boolean).join('  ·  ');
    if (sub) { g.fillStyle = '#8b97a8'; g.font = `500 ${23 * k}px ${UI}`; g.fillText(sub, 50 * k, 100 * k, W * 0.55); }
    // the time and the bar, right
    g.textAlign = 'right'; g.font = `700 ${40 * k}px ${MO}`; g.fillStyle = '#e6ebf2';
    const tt = this.fmtT(sec), tot = ' / ' + this.fmtT(this.snd.secs);
    g.fillText(tt, W - 48 * k - g.measureText(tot).width * 0.6, 64 * k);
    g.font = `500 ${24 * k}px ${MO}`; g.fillStyle = '#8b97a8'; g.fillText(tot, W - 48 * k, 64 * k);
    // the chips in use, as pills
    let x = W - 48 * k; g.font = `700 ${17 * k}px ${MO}`;
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const c = this.chips[i], col = this.opt.chipColor(c), tw = g.measureText(c).width + 22 * k; x -= tw;
      rr(g, x, 80 * k, tw, 28 * k, 7 * k); g.fillStyle = hex(col, 0.14); g.fill(); g.strokeStyle = hex(col, 0.6); g.lineWidth = 1.2 * k; g.stroke();
      g.fillStyle = col; g.textAlign = 'center'; g.fillText(c, x + tw / 2, 100 * k); x -= 8 * k;
    }
    g.textAlign = 'right'; g.fillStyle = '#5ee0c0'; g.font = `700 ${20 * k}px ${MO}`; g.fillText('BAR ' + this.fmtPos(Math.floor(f)), x - 14 * k, 101 * k);
    // the song's progress along the top of the roll
    const y = this.hdr + 6 * k, x0 = 48 * k, x1 = W - 48 * k, C = this.C, p = Math.min(1, sec / this.snd.secs);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0, y, x1 - x0, 4 * k);
    const pg = g.createLinearGradient(x0, 0, x1, 0); pg.addColorStop(0, '#3fb79b'); pg.addColorStop(1, '#5ee0c0'); g.fillStyle = pg; g.fillRect(x0, y, (x1 - x0) * p, 4 * k);
    if (C.loop >= 0) { const lx = x0 + (x1 - x0) * (C.loop / this.snd.frames), ex = x0 + (x1 - x0) * (C.len / this.snd.frames); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(lx - k, y - 4 * k, 2 * k, 12 * k); g.fillRect(ex - k, y - 4 * k, 2 * k, 12 * k); }
  }
  roll(g, f, UI, MO) {
    const k = this.k, X0 = this.rx, Y0 = this.ry, RW = this.rw, RH = this.rh, KW = this.kw, lo = this.lo, hi = this.hi;
    const ppf = (RW - KW) / this.view, xf = t => this.px + (t - f) * ppf, rowH = RH / (hi - lo), yp = p => Y0 + (hi - p - 1) * rowH;
    const f0 = f - (this.px - X0 - KW) / ppf, f1 = f + (X0 + RW - this.px) / ppf;
    const totalH = RH + (this.drum.length ? 8 * k + this.dl * this.drum.length : 0);
    g.save(); rr(g, X0, Y0, RW, totalH, 12 * k); g.fillStyle = '#0d121a'; g.fill(); g.clip();
    // rows: the black keys a shade darker, a line under every C
    for (let p = lo; p < hi; p++) { const y = yp(p); if ([1, 3, 6, 8, 10].includes(p % 12)) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X0 + KW, y, RW - KW, rowH); } if (p % 12 === 0) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X0 + KW, y + rowH - k, RW - KW, k); } }
    // beats and bars
    const tm = this.tm, s0 = Math.floor(tm.step(Math.max(0, f0)) / 4) * 4;
    g.font = `600 ${15 * k}px ${MO}`; g.textAlign = 'left'; g.textBaseline = 'top';
    for (let st = s0; ; st += 4) {
      const t = tm.at(st); if (t > f1) break; if (t < f0) continue; const x = Math.round(xf(t)), bar = st % this.S.bar === 0;
      g.fillStyle = bar ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.045)'; g.fillRect(x, Y0, Math.max(1, k * (bar ? 1.4 : 1)), totalH);
      if (bar) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText(String(st / this.S.bar + 1), x + 6 * k, Y0 + 6 * k); }
    }
    // the notes: those sounding lit, the rest a little dim (past more than future)
    const lit = new Map();
    const drawNotes = (m, y, h, pitchY) => {
      const N = m.notes; let a = 0, b = N.length; const from = f0 - m.md; while (a < b) { const c = (a + b) >> 1; if (N[c].t < from) a = c + 1; else b = c; }
      for (let i = a; i < N.length; i++) {
        const n = N[i]; if (n.t > f1) break; if (n.t + n.d < f0) continue;
        const x0 = xf(n.t), x1 = xf(n.t + n.d), yy = pitchY ? yp(n.p) : y, hh = pitchY ? rowH : h, on = n.t <= f && f < n.t + n.d, vel = 0.5 + 0.5 * (n.v == null ? 100 : n.v) / 127;
        const pad = Math.min(2 * k, hh * 0.12), wv = Math.max(2 * k, x1 - x0 - 1.5 * k);
        if (on) {
          lit.set(pitchY ? n.p : -1, m.col); if (pitchY) lit.set('n' + n.p, m.col);
          g.fillStyle = hex(m.col, 0.22); rr(g, x0 - 3 * k, yy + pad - 3 * k, wv + 6 * k, hh - 2 * pad + 6 * k, 6 * k); g.fill();
          g.fillStyle = mixc(m.col, '#ffffff', 0.35); rr(g, x0, yy + pad, wv, hh - 2 * pad, 4 * k); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4 * k; g.stroke();
        } else {
          g.fillStyle = hex(m.col, (n.t + n.d <= f ? 0.38 : 0.82) * vel); rr(g, x0, yy + pad, wv, hh - 2 * pad, 4 * k); g.fill();
          if (n.t > f) { g.fillStyle = hex('#ffffff', 0.14); g.fillRect(x0 + 2 * k, yy + pad + k, Math.max(0, wv - 4 * k), Math.max(k, (hh - 2 * pad) * 0.22)); }
        }
      }
    };
    g.save(); g.beginPath(); g.rect(X0 + KW, Y0, RW - KW, totalH); g.clip();
    for (const m of this.mel) drawNotes(m, 0, 0, true);
    // the drum lanes under the roll
    this.drum.forEach((m, i) => {
      const y = Y0 + RH + 8 * k + i * this.dl; g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(X0 + KW, y, RW - KW, this.dl - 2 * k);
      drawNotes(m, y + 3 * k, this.dl - 8 * k, false);
    });
    g.restore();
    this.drum.forEach((m, i) => {
      const y = Y0 + RH + 8 * k + i * this.dl;
      g.fillStyle = '#0d121a'; g.fillRect(X0, y, KW - k, this.dl - 2 * k);
      g.fillStyle = m.col; g.font = `700 ${14 * k}px ${MO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.c.short, X0 + KW / 2, y + this.dl / 2 - k);
    });
    // the keyboard on the left, keys lit in the colour of the part playing them
    for (let p = lo; p < hi; p++) {
      const y = yp(p), blk = [1, 3, 6, 8, 10].includes(p % 12), c = lit.get('n' + p);
      g.fillStyle = c ? mixc(c, '#ffffff', 0.25) : blk ? '#1b2330' : '#d8dee8'; g.fillRect(X0, y + 0.5 * k, KW - (blk ? 16 * k : 2 * k), rowH - k);
      if (p % 12 === 0 && rowH > 9 * k) { g.fillStyle = c ? '#0b0f15' : '#56606e'; g.font = `600 ${Math.min(13 * k, rowH * 0.8)}px ${MO}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText('C' + (p / 12 - 1), X0 + KW - 6 * k, y + rowH / 2); }
    }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X0 + KW - k, Y0, k, totalH);
    // now
    const px = Math.round(this.px);
    g.fillStyle = 'rgba(94,224,192,.16)'; g.fillRect(px - 4 * k, Y0, 8 * k, totalH);
    g.fillStyle = '#5ee0c0'; g.fillRect(px - k, Y0, 2 * k, totalH);
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = k; rr(g, X0 + 0.5, Y0 + 0.5, RW - 1, totalH - 1, 12 * k); g.stroke();
  }
  // the instrument and note a channel is playing now (for its scope's label)
  playing(id, f) { const tr = this.S.tracks[id]; if (!tr) return null; let best = null; for (const n of tr.notes) { if (n.t > f) break; if (f < n.t + n.d) best = n; } return best; }
  scopes(g, sec, f, UI, MO) {
    const k = this.k, W = this.W, H = this.H, ch = this.snd.chans, cols = this.cols, rows = this.rows, gap = 14 * k;
    const x0 = 40 * k, y0 = H - this.scH - 22 * k, tw = (W - 80 * k - gap * (cols - 1)) / cols, th = (this.scH - gap * (rows - 1)) / rows;
    ch.forEach((c, i) => {
      const r = Math.floor(i / cols), q = i % cols, x = x0 + q * (tw + gap), y = y0 + r * (th + gap), col = this.col[c.id], S = this.snd.solo[c.id];
      // the trace: a rising-edge trigger near the window's start keeps a steady tone still
      // the window follows the note: about five of its periods, so a high note and a bass both read as waves
      const nt = this.playing(c.id, f), hz = nt && !DRUM[c.kind] ? 440 * Math.pow(2, (nt.p - 69) / 12) : 0;
      const win = hz ? Math.max(0.008, Math.min(0.045, 5 / hz)) : WIN, per = hz ? Math.round(SR_S / hz) : 0;
      // (a helper drawing these frames holds only a slice of the channel: from off, of the n samples)
      const pcm = S.pcm, o = S.off || 0, L = S.n != null ? S.n : pcm.length, at = j => { j -= o; return j >= 0 && j < pcm.length ? pcm[j] : 0; };
      const n = Math.round(win * SR_S), c0 = Math.round(sec * SR_S) - (n >> 1);
      let lv = 0; const a0 = Math.max(1, c0 - n), a1 = Math.min(L - n - 1, c0 + n);
      let mn = 32767, mx = -32768; for (let j = Math.max(0, c0 - n); j < Math.min(L, c0 + 2 * n); j++) { const v = at(j); if (v < mn) mn = v; if (v > mx) mx = v; }
      const mid = (mn + mx) / 2; lv = Math.max(0, (mx - mn) / 64000);
      let st = Math.max(0, Math.min(L - n - 1, c0)), best = -1, bs = 0;
      const reach = per ? Math.max(4, per) : n >> 1;
      if (!DRUM[c.kind] && lv > 0.02) for (let j = Math.max(a0, c0 - reach); j < Math.min(a1, c0 + reach); j++) {
        const v0 = at(j - 1), v1 = at(j);
        if (v0 < mid && v1 >= mid) { const sl = v1 - v0, d = Math.abs(j - c0); if (sl > bs * 1.15 || (sl >= bs * 0.85 && best >= 0 && d < Math.abs(best - c0))) { if (sl > bs) bs = sl; best = j; } }
      }
      if (best >= 0) st = best;
      const live = lv > 0.02;
      rr(g, x, y, tw, th, 10 * k); g.fillStyle = live ? hex(col, 0.06) : 'rgba(255,255,255,.025)'; g.fill();
      g.strokeStyle = live ? hex(col, 0.45) : 'rgba(255,255,255,.08)'; g.lineWidth = 1.2 * k; g.stroke();
      // the centre line, the trace with a soft glow under it
      const cy = y + th * 0.56, amp = th * 0.36;
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 10 * k, Math.round(cy), tw - 20 * k, k);
      g.save(); rr(g, x, y, tw, th, 10 * k); g.clip();
      g.beginPath(); const steps = Math.max(32, Math.round(tw / (1.5 * k)));
      for (let s2 = 0; s2 <= steps; s2++) { const j = st + Math.round(s2 / steps * n), v = j >= 0 && j < L ? at(j) / 32768 : 0, xx = x + 8 * k + s2 / steps * (tw - 16 * k), yy = cy - v * amp; if (s2) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
      g.lineJoin = 'round'; g.strokeStyle = hex(col, live ? 0.22 : 0.08); g.lineWidth = 7 * k; g.stroke();
      g.strokeStyle = live ? mixc(col, '#ffffff', 0.2) : hex(col, 0.35); g.lineWidth = 2.2 * k; g.stroke();
      g.restore();
      // the label: the channel, and what it plays now
      g.textBaseline = 'top'; g.textAlign = 'left'; g.font = `700 ${17 * k}px ${MO}`; g.fillStyle = col; g.fillText(c.short, x + 12 * k, y + 10 * k);
      const cw = g.measureText(c.short).width;
      g.fillStyle = this.opt.chipColor(c.chip); g.fillRect(x + 12 * k, y + 31 * k, cw, 2 * k);
      if (nt && live) {
        const I = this.P.insts[nt.i], nm = DRUM[c.kind] ? (c.kind === 'dpcm' ? (CS.smpOf(this.P, c)[nt.p] || {}).name || '' : CS.isDrumK(c.kind) ? CS.drumName(c.kind, nt.p) : '') : NOTE[nt.p % 12] + (Math.floor(nt.p / 12) - 1);
        g.font = `600 ${14 * k}px ${MO}`; g.fillStyle = '#e6ebf2'; g.textAlign = 'right'; g.fillText(nm, x + tw - 12 * k, y + 11 * k);
        const iw = g.measureText(nm).width;
        if (I && c.kind !== 'dpcm') { g.font = `500 ${14 * k}px ${UI}`; g.fillStyle = '#8b97a8'; g.fillText(I.name, x + tw - 18 * k - iw, y + 11 * k, Math.max(0, tw - cw - iw - 44 * k)); }
      }
    });
  }
}

/* ---------- encoding ---------- */
const VCODEC = { mp4: [['avc1.640033', 'avc1.64002A', 'avc1.640028', 'avc1.4D402A', 'avc1.42E02A'], 'H.264'], webm: [['vp09.00.41.08', 'vp09.00.40.08', 'vp8'], 'VP9'] };
async function pickVideo(fmt, W, H, fps, br) {
  if (!G.VideoEncoder) return null;
  for (const codec of VCODEC[fmt][0]) {
    const cfg = { codec, width: W, height: H, bitrate: br, framerate: fps, latencyMode: 'quality' }; if (fmt === 'mp4') cfg.avc = { format: 'avc' };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch (e) { /* the next */ }
  }
  return null;
}
async function pickAudio(fmt) {
  if (!G.AudioEncoder) return null;
  for (const codec of fmt === 'mp4' ? ['mp4a.40.2', 'opus'] : ['opus']) {
    const cfg = { codec, sampleRate: SR, numberOfChannels: 2, bitrate: 192000 };
    try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) return cfg; } catch (e) { /* the next */ }
  }
  return null;
}
// what this browser can make: { mp4: bool, webm: bool, mp4Audio: 'aac' | 'opus', realtime: mime | null }
async function support() {
  const o = { mp4: false, webm: false, mp4Audio: null, realtime: null };
  for (const f of ['mp4', 'webm']) { const v = await pickVideo(f, 1280, 720, 30, 4e6), a = await pickAudio(f); o[f] = !!(v && a); if (f === 'mp4' && a) o.mp4Audio = a.codec === 'opus' ? 'opus' : 'aac'; }
  if (G.MediaRecorder && G.HTMLCanvasElement && HTMLCanvasElement.prototype.captureStream) for (const m of ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) { o.realtime = m; break; }
  return o;
}

/* the frames drawn by the helpers, a few each in turn, and encoded here in order. A helper is sent the slice of every
   channel's sound its frames show (with room for the scopes' window), so none holds the whole song. */
async function framesPar(pl, proj, song, snd, W, H, fps, N, o, ve, put, verr, stop) {
  const ws = pl.ws, cc = {}, len = {};
  for (const k of CS.hwChips(proj)) cc[k] = o.chipColor(k);
  for (const c of snd.chans) cc[c.chip] = o.chipColor(c.chip);
  for (const id in snd.solo) len[id] = snd.solo[id].pcm.length;
  await Promise.all(ws.map(w => ask(w, { type: 'scene', style: o.style || 'roll', env: snd.env || null, chans: snd.chans, len, secs: snd.secs, frames: snd.frames, W, H, ui: o.ui, mono: o.mono, cc, fonts: fontSpecs(o) }, 'ok', 30000)));
  const B = 4, LIM = ws.length * 2 * B + 4, M = 4096, pend = new Map(), busy = new Map(ws.map(w => [w, 0]));
  let next = 0, want = 0, out = 0, wake = null, werr = null, t0 = performance.now();
  const poke = () => { const f = wake; wake = null; if (f) f(); };
  ws.forEach(w => {
    w.onmessage = e => { const d = e.data; if (d.type === 'frame') pend.set(d.i, d.bm); else if (d.type === 'done') busy.set(w, busy.get(w) - 1); else if (d.type === 'err') werr = new Error(d.msg); poke(); };
    w.onerror = ev => { werr = new Error(ev.message || 'helper'); poke(); };
  });
  const give = w => {
    const a = next, b = Math.min(N, a + B), s0 = Math.max(0, Math.floor(a / fps * SR_S) - M), s1 = Math.ceil(b / fps * SR_S) + M, sl = {}, tr = [];
    for (const id in snd.solo) { const x = snd.solo[id].pcm.slice(s0, s1); sl[id] = x; tr.push(x.buffer); }
    w.postMessage({ type: 'frames', a, b, fps, sl, off: s0 }, tr); next = b; out += b - a; busy.set(w, busy.get(w) + 1);
  };
  try {
    while (want < N) {
      if (verr()) throw verr(); if (werr) throw werr; if (stop()) throw new Error('cancel');
      for (const w of ws) while (busy.get(w) < 2 && next < N && out < LIM) give(w);
      let did = false;
      while (pend.has(want) && ve.encodeQueueSize <= 6) { const bm = pend.get(want); pend.delete(want); put(bm, want); bm.close(); want++; out--; did = true; }
      if (performance.now() - t0 > 60) { o.onp('video', want / N); t0 = performance.now(); await sleep(0); }
      else if (!did) await new Promise(r => { wake = r; setTimeout(r, 4); });
    }
  } finally { for (const bm of pend.values()) bm.close(); }
}

/* proj, song → { parts, mime, ext }. opts: { fmt 'mp4' | 'webm', h 720 | 1080, fps 30 | 60, stage, chipColor, ui, mono,
   onp(phase, p), stop() } */
async function make(proj, song, o) {
  const H = o.h, W = Math.round(H * 16 / 9 / 2) * 2, fps = o.fps, stop = o.stop || (() => false);
  const br = Math.round((H >= 1080 ? 7e6 : 4e6) * (fps >= 50 ? 1 : 0.65));
  const vcfg = await pickVideo(o.fmt, W, H, fps, br), acfg = await pickAudio(o.fmt);
  if (!vcfg || !acfg) throw new Error('VIDEO:codec');
  const pl = await pool(o);
  try { return await make2(proj, song, o, pl, W, H, fps, stop, vcfg, acfg); } finally { if (pl) pl.kill(); }
}
/* [12-18 こあ「クリップしてないのに動画にすると OVR」] the codec (AAC, Opus) rebuilds the waveform from its bands, and a chip's
   square edges come back from it as much as 2 dB above the samples it was given (the WAV's level is the same; only the
   peaks between and on the samples grow). So the encoded sound is decoded and measured, and if it passes AUD_TOP it is
   encoded again just under it: the level stays as the WAV's unless the codec would push it over. */
const AUD_TOP = 0.891;   // -1 dBFS: room for the player's resampling (-1 dBTP, as streaming services ask)
async function audioEnc(acfg, mix, mixR, g) {
  const ach = []; let adesc = null, aerr = null;
  const ae = new AudioEncoder({ output: (c, m) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); ach.push({ data: d, ts: c.timestamp, dur: c.duration || 0 }); if (m && m.decoderConfig && m.decoderConfig.description && !adesc) { const x = m.decoderConfig.description; adesc = new Uint8Array(x instanceof ArrayBuffer ? x : x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength)); } }, error: e => { aerr = e; } });
  ae.configure(acfg);
  const B = 4800;
  try {
    for (let i = 0; i < mix.length; i += B) {
      const n = Math.min(B, mix.length - i), buf = new Float32Array(n * 2); buf.set(mix.subarray(i, i + n), 0); buf.set(mixR.subarray(i, i + n), n);
      if (g !== 1) for (let j = 0; j < buf.length; j++) buf[j] *= g;
      const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / SR), data: buf });
      ae.encode(ad); ad.close(); if (aerr) throw aerr;
      if (ae.encodeQueueSize > 16) await sleep(1);
    }
    await ae.flush(); if (aerr) throw aerr;
  } finally { if (ae.state !== 'closed') ae.close(); }
  return { ach, adesc };
}
// the loudest sample of the encoded sound as a player decodes it (null: this browser cannot decode it)
async function audioPeak(acfg, ach, adesc) {
  if (!G.AudioDecoder) return null;
  const cfg = { codec: acfg.codec, sampleRate: SR, numberOfChannels: 2 }; if (adesc) cfg.description = adesc;
  try { if (!(await AudioDecoder.isConfigSupported(cfg)).supported) return null; } catch (e) { return null; }
  let pk = 0, err = null; const tmp = new Float32Array(8192);
  const ad = new AudioDecoder({ output: d => { const n = d.numberOfFrames, t = n > tmp.length ? new Float32Array(n) : tmp; for (let c = 0; c < d.numberOfChannels; c++) { d.copyTo(t, { planeIndex: c, format: 'f32-planar' }); for (let i = 0; i < n; i++) { const a = t[i] < 0 ? -t[i] : t[i]; if (a > pk) pk = a; } } d.close(); }, error: e => { err = e; } });
  try {
    ad.configure(cfg);
    for (const c of ach) { ad.decode(new EncodedAudioChunk({ type: 'key', timestamp: c.ts, duration: c.dur || undefined, data: c.data })); if (ad.decodeQueueSize > 32) await sleep(0); if (err) return null; }
    await ad.flush();
  } catch (e) { return null; } finally { if (ad.state !== 'closed') ad.close(); }
  return err ? null : pk;
}
async function audioFit(acfg, mix, mixR) {
  let g = 1, r = await audioEnc(acfg, mix, mixR, g);
  for (let k = 0; k < 3; k++) {
    const pk = await audioPeak(acfg, r.ach, r.adesc);
    if (pk == null) { if (k === 0) { g = Math.min(1, AUD_TOP / (truePeak(mix, mixR) * 1.12)); if (g < 1) r = await audioEnc(acfg, mix, mixR, g); } break; }   // (no decoder: the peaks between the samples, and 1 dB for the codec)
    if (G.CS_VIDEO_LOG) G.CS_VIDEO_LOG.push({ audioPeak: pk, gain: g });
    if (pk <= AUD_TOP) break;
    g *= AUD_TOP / pk * 0.995; r = await audioEnc(acfg, mix, mixR, g);
  }
  return r;
}
// the peak between the samples too (4 times over, a windowed sinc): what a player's resampling can reach
function truePeak(L, R) {
  const K = 8, W = []; for (let f = 1; f < 4; f++) { const w = []; for (let k = -K + 1; k <= K; k++) { const u = f / 4 - k; w.push(Math.sin(Math.PI * u) / (Math.PI * u) * (0.5 + 0.5 * Math.cos(Math.PI * u / K))); } W.push(w); }
  let m = 0;
  for (const x of R && R !== L ? [L, R] : [L]) for (let i = K; i < x.length - K; i++) {
    const a = x[i] < 0 ? -x[i] : x[i]; if (a > m) m = a; if (a < m * 0.7) continue;
    for (const w of W) { let s = 0; for (let k = 0; k < w.length; k++) s += x[i - K + 1 + k] * w[k]; if (s > m) m = s; else if (-s > m) m = -s; }
  }
  return m;
}
async function make2(proj, song, o, pl, W, H, fps, stop, vcfg, acfg) {
  const snd = await soundAny(pl, proj, song, o, stop), t00 = performance.now();
  if (o.style && o.style !== 'roll') snd.env = envelope(snd);
  // the video
  const vch = []; let vdesc = null, err = null;
  const ve = new VideoEncoder({ output: (c, m) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); vch.push({ data: d, ts: c.timestamp, key: c.type === 'key' }); if (m && m.decoderConfig && m.decoderConfig.description && !vdesc) vdesc = new Uint8Array(m.decoderConfig.description instanceof ArrayBuffer ? m.decoderConfig.description : m.decoderConfig.description.buffer.slice(m.decoderConfig.description.byteOffset, m.decoderConfig.description.byteOffset + m.decoderConfig.description.byteLength)); }, error: e => { err = e; } });
  ve.configure(vcfg);
  const N = Math.ceil(snd.secs * fps), gop = fps * 2;
  const put = (src, i) => { const fr = new VideoFrame(src, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); ve.encode(fr, { keyFrame: i % gop === 0 }); fr.close(); };
  let drawn = false;
  try {
    if (pl && pl.draw) {
      try { await framesPar(pl, proj, song, snd, W, H, fps, N, o, ve, put, () => err, stop); drawn = true; }
      catch (e) { if (String(e && e.message) === 'cancel' || err) throw e; console.warn('video: frames on the page', e); }
      if (!drawn) { await ve.flush(); vch.length = 0; vdesc = null; ve.configure(vcfg); }   // from the start, here
    }
    if (!drawn) {
      const cv = G.OffscreenCanvas ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
      const g = cv.getContext('2d', { alpha: false }), sc = scene(o.style, proj, song, snd, W, H, o);
      if (G.document && document.fonts) await Promise.all(fontSpecs(o).map(f => document.fonts.load(f, sc.text()).catch(() => null)));
      let t0 = performance.now();
      for (let i = 0; i < N; i++) {
        if (err) throw err;
        sc.draw(g, i / fps); put(cv, i);
        while (ve.encodeQueueSize > 4) await sleep(1);
        if (performance.now() - t0 > 60) { o.onp('video', i / N); await sleep(0); if (stop()) throw new Error('cancel'); t0 = performance.now(); }
      }
    }
    await ve.flush(); if (err) throw err;
  } finally { if (ve.state !== 'closed') ve.close(); }
  if (G.CS_VIDEO_LOG) G.CS_VIDEO_LOG.push({ frames: N, ms: performance.now() - t00, helpers: drawn ? pl.ws.length : 0 });
  // the audio, in tenths of a second: encoded, decoded again and measured (audioFit)
  o.onp('mux', 0);
  const { ach, adesc } = await audioFit(acfg, snd.mix, snd.mixR || snd.mix);
  const opus = acfg.codec === 'opus';
  for (const c of ach) if (!c.dur) c.dur = opus ? 20000 : 1024 / SR * 1e6;
  const spec = { w: W, h: H, fps, dur: N * 1e6 / fps, video: { codec: vcfg.codec, desc: vdesc, chunks: vch, wcodec: /^vp8/.test(vcfg.codec) ? 'V_VP8' : 'V_VP9' }, audio: { codec: opus ? 'opus' : 'aac', sr: SR, ch: 2, desc: adesc, chunks: ach } };
  const parts = o.fmt === 'mp4' ? CS.mux.mp4(spec) : CS.mux.webm(spec);
  o.onp('mux', 1);
  return { parts, mime: o.fmt === 'mp4' ? 'video/mp4' : 'video/webm', ext: o.fmt, frames: N, w: W, h: H, codec: vcfg.codec, audio: acfg.codec };
}

/* no WebCodecs: the canvas recorded while the song plays (as long as the song) */
async function record(proj, song, o) {
  const H = o.h, W = Math.round(H * 16 / 9 / 2) * 2, fps = o.fps, stop = o.stop || (() => false), mime = o.mime;
  const pl = await pool(o); let snd;
  try { snd = await soundAny(pl, proj, song, o, stop); } finally { if (pl) pl.kill(); }
  if (o.style && o.style !== 'roll') snd.env = envelope(snd);
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { alpha: false });
  const sc = scene(o.style, proj, song, snd, W, H, o);
  { const g = Math.min(1, AUD_TOP / (truePeak(snd.mix, snd.mixR) * 1.12)); if (g < 1) for (const x of [snd.mix, snd.mixR]) if (x) for (let i = 0; i < x.length; i++) x[i] *= g; }   // (the recorder's codec: room as audioFit leaves, guessed)
  const ac = new (G.AudioContext || G.webkitAudioContext)({ sampleRate: SR }), buf = ac.createBuffer(snd.mixR ? 2 : 1, snd.mix.length, SR); buf.getChannelData(0).set(snd.mix); if (snd.mixR) buf.getChannelData(1).set(snd.mixR);
  const src = ac.createBufferSource(); src.buffer = buf; const dst = ac.createMediaStreamDestination(); src.connect(dst);
  const st = cv.captureStream(fps); for (const t of dst.stream.getAudioTracks()) st.addTrack(t);
  const rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: H >= 1080 ? 7e6 : 4e6, audioBitsPerSecond: 192000 }), parts = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  sc.draw(g, 0); await ac.resume();
  const done = new Promise(r => { rec.onstop = r; });
  rec.start(1000); const t0 = ac.currentTime + 0.05; src.start(t0);
  await new Promise(res => {
    const tick = () => {
      const t = ac.currentTime - t0; sc.draw(g, Math.max(0, t)); o.onp('video', Math.min(1, t / snd.secs));
      if (t >= snd.secs + 0.1 || stop()) { res(); return; } requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
  });
  rec.stop(); await done; try { src.stop(); } catch (e) { /* ended */ } ac.close();
  if (stop()) throw new Error('cancel');
  return { parts, mime: mime.split(';')[0], ext: /mp4/.test(mime) ? 'mp4' : 'webm', frames: Math.round(snd.secs * fps), w: W, h: H };
}
CS.video = { audioFit, audioPeak, truePeak, make, record, support, Scene, scene, envelope, sound, preview, _pool: pool, _soundAny: soundAny, DRUM, NOTE, PAL, hex, mixc, rr };
})(typeof globalThis !== 'undefined' ? globalThis : this);
