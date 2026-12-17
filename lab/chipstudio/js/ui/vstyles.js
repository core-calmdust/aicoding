/* BIT8YTE — the video export's other looks (js/ui/video.js keeps the studio's own piano roll, 'roll').
   Each is a scene with the roll's shape: new K(proj, song, snd, W, H, opt), .text() (every string it may draw, so the
   helpers load the font pieces first) and .draw(g, sec). A frame depends on its time alone (no memory of the frame
   before), so the helpers can each draw a few frames anywhere in the song and the video is the same as drawn in order.
   What moves them: every channel's level and the mix in three bands (snd.env, video.js envelope()), the notes (their
   starts, pitches and velocities), the beat and bar, and the song's sections.
     blocks    — the parts as a composition of coloured blocks on paper, each block as large as its part is loud
     structure — an abstract piece of moving geometry (a music video): forms cut on the sections, glitches on the drums
     signal    — black and white data: every part a strip of barcode, the sound as numbers and lines
     orbit     — a circle that turns once every bar or two: every part a ring, the notes lit as the hand passes */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const SR_S = 16000, TAU = Math.PI * 2;
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DRUM = { noise: 1, dpcm: 1, opllr: 1, opnar: 1 };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// a number from a few others, the same on any machine (the frames' "randomness")
function hash(a, b, c) { let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const mixc = (c, w, k) => { const a = rgb(c), b = rgb(w), f = i => Math.round(a[i] + (b[i] - a[i]) * k); return '#' + ((1 << 24) | (f(0) << 16) | (f(1) << 8) | f(2)).toString(16).slice(1); };
function rr(g, x, y, w, h, r) { if (w <= 0 || h <= 0) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const noteName = p => NOTE[p % 12] + (Math.floor(p / 12) - 1);

/* ---------- what every look shares: time, levels, notes, sections ---------- */
class Base {
  constructor(proj, song, snd, W, H, opt) {
    this.P = proj; this.S = song; this.snd = snd; this.W = W; this.H = H; this.k = H / 1080; this.opt = opt;
    this.UI = opt.ui || 'sans-serif'; this.MO = opt.mono || 'monospace';
    this.tm = CS.TM(song); this.C = snd.C; this.env = snd.env || null; this.bar = song.bar || 16;
    // the parts that play notes of their own (an echo channel only sounds), in channel order
    this.parts = snd.chans.filter(c => { const t = song.tracks[c.id]; return t && t.notes.length && !t.echo; }).map((c, i) => {
      const notes = song.tracks[c.id].notes.filter(n => !n.mu).sort((a, b) => a.t - b.t);
      let md = 0, lo = 127, hi = 0; for (const n of notes) { md = Math.max(md, n.d); lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
      if (lo > hi) { lo = 60; hi = 72; }
      return { c, id: c.id, i, notes, md, lo, hi, drum: !!DRUM[c.kind] };
    });
    // the sections (as the song marks them; every 8 bars when it has none), from their first frame
    const marks = (song.sections || []).filter(x => x && x.at >= 0).sort((a, b) => a.at - b.at), sec = [];
    if (marks.length) { if (marks[0].at > 0) sec.push({ f: 0, name: '' }); for (const x of marks) sec.push({ f: this.tm.at(x.at * this.bar), name: x.name || '' }); }
    else for (let b = 0; b < 4096; b += 8) { const f = this.tm.at(b * this.bar); if (b && f >= this.C.len) break; sec.push({ f, name: '' }); }
    this.secs = sec;
  }
  text() {
    const a = [this.S.name, CS.songTitle ? CS.songTitle(this.S) : '', this.P.title, this.P.author, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 .:/-+#%()[]·▸×▪', NOTE.join('')];
    for (const p of this.parts) a.push(p.c.short, p.c.chip);
    for (const s of this.secs) a.push(s.name);
    for (let r = 0; r < (CS.RHY || []).length; r++) a.push(CS.rhyName(r));
    for (let r = 0; r < (CS.RHY6 || []).length; r++) a.push(CS.drumName('opnar', r));
    for (const x of this.P.pcm || []) if (x) a.push(x.name);
    for (const x of this.P.samples || []) if (x) a.push(x.name);
    return a.filter(Boolean).join(' ');
  }
  get title() { return (CS.songTitle ? CS.songTitle(this.S) : '') || this.S.name || ''; }
  get sub() { const P = this.P; return [P.title && P.title !== 'Untitled' ? P.title : '', P.author || ''].filter(Boolean).join('  ·  '); }
  // the song's frame at a video time: once through, then round the loop
  at(sec) { const f = sec * CS.FPS, C = this.C; if (f < C.len || C.loop < 0) return f; return C.loop + (f - C.len) % Math.max(1, C.len - C.loop); }
  // levels: lv against the loudest channel of the song, lr against the channel's own loudest; band: the mix's lo/mid/hi/all
  envAt(e, sec) { if (!e) return 0; const x = sec * this.env.r, i = Math.floor(x); if (i < 0) return e[0]; if (i >= e.length - 1) return e[e.length - 1]; return e[i] + (e[i + 1] - e[i]) * (x - i); }
  lv(id, sec) { return this.env ? this.envAt(this.env.ch[id], sec) / this.env.all : 0; }
  lr(id, sec) { return this.env ? this.envAt(this.env.ch[id], sec) / (this.env.top[id] || 1) : 0; }
  band(k, sec) { return this.env ? this.envAt(this.env.band[k], sec) : 0; }
  // the last note started in a part by frame f: { n, j, age (seconds), on (still held) }
  last(p, f) {
    const N = p.notes; let a = 0, b = N.length; while (a < b) { const c = (a + b) >> 1; if (N[c].t <= f) a = c + 1; else b = c; }
    if (!a) return null; const n = N[a - 1]; return { n, j: a - 1, age: (f - n.t) / CS.FPS, on: f < n.t + n.d };
  }
  // the notes of a part that overlap frames [f0, f1]
  each(p, f0, f1, fn) {
    const N = p.notes; let a = 0, b = N.length; const from = f0 - p.md; while (a < b) { const c = (a + b) >> 1; if (N[c].t < from) a = c + 1; else b = c; }
    for (let i = a; i < N.length; i++) { const n = N[i]; if (n.t > f1) break; if (n.t + n.d < f0) continue; fn(n, i); }
  }
  vel(n) { return (n.v == null ? 100 : n.v) / 127; }
  secAt(f) { const S = this.secs; let a = 0, b = S.length; while (a < b) { const c = (a + b) >> 1; if (S[c].f <= f) a = c + 1; else b = c; } return Math.max(0, a - 1); }
  // where in the bar: step (16ths from the start), the bar, the beat, and how far through the beat / the bar
  pos(f) { const st = this.tm.step(f) + 1e-9, bar = Math.floor(st / this.bar), inb = st - bar * this.bar; return { st, bar, beat: Math.floor(inb / 4), bp: (inb / 4) % 1, barP: inb / this.bar }; }
  fmtT(s) { s = Math.max(0, s); const m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + String(x).padStart(2, '0'); }
  fmtPos(f) { const p = this.pos(f); return (p.bar + 1) + '.' + (p.beat + 1); }
  // a stretch of a channel's own sound around a time (win seconds), lined up on a rising edge when its pitch is known
  wave(id, sec, win, hz) {
    const S = this.snd.solo[id]; if (!S) return null;
    const pcm = S.pcm, o = S.off || 0, L = S.n != null ? S.n : pcm.length, at = j => { j -= o; return j >= 0 && j < pcm.length ? pcm[j] : 0; };
    const n = Math.max(8, Math.round(win * SR_S)), c0 = Math.round(sec * SR_S) - (n >> 1); let st = Math.max(0, Math.min(L - n - 1, c0));
    if (hz) { const reach = Math.max(4, Math.round(SR_S / hz)); let best = -1, bs = 0; for (let j = Math.max(1, c0 - reach); j < Math.min(L - n - 1, c0 + reach); j++) { const v0 = at(j - 1), v1 = at(j); if (v0 < 0 && v1 >= 0 && v1 - v0 > bs) { bs = v1 - v0; best = j; } } if (best >= 0) st = best; }
    return { st, n, L, at };
  }
  hzOf(p, f) { const l = this.last(p, f); return l && l.on && !p.drum ? 440 * Math.pow(2, (l.n.p - 69) / 12) : 0; }
  // the trace of a part's sound as a path across [x, x + w] around y (amp: half its height at full scale)
  tracePath(g, p, sec, f, x, y, w, amp, periods, steps) {
    const hz = this.hzOf(p, f), win = hz ? clamp(periods / hz, 0.006, 0.06) : 0.03, W = this.wave(p.id, sec, win, hz); if (!W) return false;
    g.beginPath(); steps = steps || Math.max(32, Math.round(w / (2 * this.k)));
    for (let s = 0; s <= steps; s++) { const j = W.st + Math.round(s / steps * W.n), v = j >= 0 && j < W.L ? W.at(j) / 32768 : 0, xx = x + s / steps * w, yy = y - v * amp; if (s) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
    return true;
  }
  fades(g, sec) {
    const W = this.W, H = this.H, left = this.snd.secs - sec;
    if (left < 0.8) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (0.8 - left) / 0.8)})`; g.fillRect(0, 0, W, H); }
    if (sec < 0.4) { g.fillStyle = `rgba(0,0,0,${1 - sec / 0.4})`; g.fillRect(0, 0, W, H); }
  }
  // a canvas the size of the frame, for the looks that copy the frame onto itself (glitches)
  scratch() { if (!this._sc) { this._sc = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(this.W, this.H) : Object.assign(G.document.createElement('canvas'), { width: this.W, height: this.H }); this._sg = this._sc.getContext('2d', { alpha: false }); } return this._sg; }
}

/* ---------- BLOCKS: the parts as blocks of colour on paper, each as large as its part is loud ----------
   The page is cut in two again and again (the same cuts all through the song, chosen once with every part equal), and
   each cut moves with how loud the parts on its two sides are, so the blocks grow and shrink smoothly. A melodic part
   draws its notes as bars at their pitch (the last few fading out), its sound as a line and its note's name large; a
   drum part a circle that swells and a ring that spreads on every hit. */
const B_PAL = ['#e4412b', '#2353a6', '#f2b705', '#1f8a5e', '#ef7d2d', '#6a4fa3', '#2ea1c7', '#c93f6e', '#8f9a22', '#c1773f', '#4b5d73', '#d65a9a', '#3c7d3a', '#b33b2e', '#1d6f8f', '#c9a227'];
const PAPER = '#ece6d9', PAPER2 = '#e1d9c8', INK = '#171513';
class Blocks extends Base {
  constructor(...a) {
    super(...a);
    const k = this.k; this.col = {}; this.parts.forEach((p, i) => { this.col[p.id] = B_PAL[i % B_PAL.length]; });
    this.box = { x: 56 * k, y: 56 * k, w: this.W - 112 * k, h: this.H - 56 * k - 170 * k };
    const ids = this.parts.map((p, i) => i);
    const build = (L, w, h) => { if (L.length <= 1) return { leaf: L[0], L }; const m = L.length >> 1, r = m / L.length, v = w >= h; return { v, L, A: build(L.slice(0, m), v ? w * r : w, v ? h : h * r), B: build(L.slice(m), v ? w * (1 - r) : w, v ? h : h * (1 - r)) }; };
    this.tree = ids.length ? build(ids, this.box.w, this.box.h) : null;
  }
  weights(sec, f) { return this.parts.map(p => { const e = this.lr(p.id, sec), l = this.last(p, f), pop = l ? Math.exp(-l.age / 0.09) * 0.22 * this.vel(l.n) : 0; return 0.1 + Math.pow(e, 0.85) + pop; }); }
  place(node, x, y, w, h, wt, out) {
    if (node.leaf != null) { out[node.leaf] = [x, y, w, h]; return; }
    let a = 0, b = 0; for (const i of node.A.L) a += wt[i]; for (const i of node.B.L) b += wt[i]; const r = a / (a + b);
    if (node.v) { this.place(node.A, x, y, w * r, h, wt, out); this.place(node.B, x + w * r, y, w * (1 - r), h, wt, out); }
    else { this.place(node.A, x, y, w, h * r, wt, out); this.place(node.B, x, y + h * r, w, h * (1 - r), wt, out); }
  }
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), UI = this.UI, MO = this.MO;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    const rects = []; if (this.tree) this.place(this.tree, this.box.x, this.box.y, this.box.w, this.box.h, this.weights(sec, f), rects);
    const gut = 12 * k;
    this.parts.forEach((p, i) => { const R = rects[i]; if (R) this.block(g, p, sec, f, R[0] + gut / 2, R[1] + gut / 2, R[2] - gut, R[3] - gut); });
    this.foot(g, sec, f);
    this.fades(g, sec);
  }
  block(g, p, sec, f, x, y, w, h) {
    if (w < 2 || h < 2) return;
    const k = this.k, col = this.col[p.id], e = this.lr(p.id, sec), l = this.last(p, f), on = l && l.on, dark = mixc(col, INK, 0.62), m = Math.min(w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = mixc(PAPER2, col, 0.12 + 0.88 * Math.pow(e, 0.6)); g.fillRect(x, y, w, h);
    if (p.drum) {
      // the circle swells with the level, a ring spreads from every hit
      const cx = x + w / 2, cy = y + h / 2, r0 = m * 0.16 + m * 0.2 * Math.pow(e, 0.7);
      if (l && l.age < 0.6) { const t = l.age / 0.6, rr2 = r0 + (m * 0.62 - r0) * (1 - Math.pow(1 - t, 3)); g.strokeStyle = rgba(INK, 0.55 * (1 - t) * (0.4 + 0.6 * this.vel(l.n))); g.lineWidth = Math.max(2 * k, m * 0.035 * (1 - t)); g.beginPath(); g.arc(cx, cy, rr2, 0, TAU); g.stroke(); }
      g.fillStyle = on || (l && l.age < 0.12) ? INK : dark; g.beginPath(); g.arc(cx, cy, r0, 0, TAU); g.fill();
      g.fillStyle = PAPER; g.beginPath(); g.arc(cx, cy, r0 * 0.34 * (1 - sm(l ? l.age / 0.25 : 1)), 0, TAU); g.fill();
    } else {
      // the notes as bars at their pitch, the last few fading; the sound as a line through the middle
      const span = Math.max(12, p.hi - p.lo + 3), rowH = h / span, bh = clamp(rowH * 0.9, 3 * k, 26 * k), yp = q => y + h - (q - p.lo + 1.5) * rowH - bh / 2;
      if (l) for (let j = l.j, c = 0; j >= 0 && c < 8; j--, c++) {
        const n = p.notes[j], age = (f - n.t) / CS.FPS, held = f < n.t + n.d, a = held ? 1 : Math.max(0, 1 - (f - n.t - n.d) / CS.FPS / 1.2); if (a <= 0) { if (age > 3) break; continue; }
        const xx = x + w * clamp(0.04 + 0.02 * c, 0, 0.3);
        g.fillStyle = held ? INK : rgba(INK, 0.38 * a); g.fillRect(held ? x : xx, yp(n.p), held ? w : w - (xx - x) * 2, bh);
      }
      if (e > 0.02) { g.lineJoin = 'round'; if (this.tracePath(g, p, sec, f, x + w * 0.06, y + h * 0.5, w * 0.88, h * 0.32 * clamp(e * 1.4, 0.2, 1), 3)) { g.strokeStyle = rgba(INK, 0.5); g.lineWidth = Math.max(1.5 * k, m * 0.008); g.stroke(); } }
      if (on && m > 90 * k) { const fs = Math.round(clamp(m * 0.26, 20 * k, 150 * k) / 4) * 4; g.font = `700 ${fs}px ${this.UI}`; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = INK; g.fillText(noteName(l.n.p), Math.round(x + w - 14 * k), Math.round(y + 8 * k)); }
    }
    // the part's name, small, top left (on its own colour strip when the block is quiet)
    if (w > 46 * k && h > 34 * k) { g.font = `700 ${Math.round(clamp(m * 0.08, 13 * k, 19 * k))}px ${this.MO}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = e > 0.35 ? INK : dark; g.fillText(p.c.short, Math.round(x + 12 * k), Math.round(y + 11 * k)); }
    g.restore();
  }
  foot(g, sec, f) {
    const k = this.k, W = this.W, H = this.H, y = H - 132 * k, x0 = 56 * k, x1 = W - 56 * k, p = Math.min(1, sec / this.snd.secs);
    g.fillStyle = rgba(INK, 0.18); g.fillRect(x0, y, x1 - x0, 2 * k); g.fillStyle = INK; g.fillRect(x0, y - k, (x1 - x0) * p, 4 * k);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = INK;
    g.font = `700 ${Math.round(46 * k)}px ${this.UI}`; g.fillText(this.title, x0, y + 66 * k, W * 0.55);
    if (this.sub) { g.font = `500 ${Math.round(21 * k)}px ${this.UI}`; g.fillStyle = rgba(INK, 0.6); g.fillText(this.sub, x0 + 2 * k, y + 100 * k, W * 0.55); }
    g.textAlign = 'right'; g.fillStyle = INK; g.font = `700 ${Math.round(40 * k)}px ${this.MO}`; g.fillText(this.fmtT(sec), x1, y + 64 * k);
    const s = this.secs[this.secAt(f)];
    g.font = `500 ${Math.round(18 * k)}px ${this.MO}`; g.fillStyle = rgba(INK, 0.6); g.fillText(['BAR ' + this.fmtPos(f), s && s.name ? s.name.toUpperCase() : '', '/ ' + this.fmtT(this.snd.secs)].filter(Boolean).join('   '), x1, y + 98 * k);
    // the beat: four squares, the one now filled
    const P = this.pos(f), bs = 14 * k; for (let i = 0; i < 4; i++) { const xx = W * 0.62 + i * (bs + 8 * k), on = i === P.beat; g.fillStyle = on ? this.colAt(i) : rgba(INK, 0.15); g.fillRect(xx, y + 44 * k, bs, bs); }
  }
  colAt(i) { return B_PAL[[0, 1, 2, 3][i]]; }
}

/* ---------- STRUCTURE: a music video of moving geometry ----------
   One form at a time (a lattice, rings, plates, a helix, shards), white lines in the dark turning slowly. Every vertex
   belongs to a part, and is pushed out by that part's level and jolted on its notes; the form and the camera cut on
   every section. A drum hit tears the frame (strips slid sideways, a band turned over). A title at the start, and a
   few lines of small type round the edge. */
const ACC = ['#ff3b1f', '#e6ff3a', '#36e7ff', '#ff2fa8', '#ffb21c', '#8cff6a'];
const FORMS = ['LATTICE', 'RINGS', 'PLATES', 'HELIX', 'SHARDS', 'GRID SPHERE'];
class Structure extends Base {
  constructor(...a) {
    super(...a);
    this.mel = this.parts.filter(p => !p.drum); this.drm = this.parts.filter(p => p.drum);
    this.forms = FORMS.map((nm, i) => this.form(i));
  }
  // a form: vertices (x y z), the direction each is pushed, its part, and the lines between them
  form(kind) {
    const v = [], nv = [], own = [], ed = [], np = Math.max(1, this.parts.length), mel = this.mel.length ? this.mel : this.parts;
    const own0 = i => (mel.length ? mel[i % mel.length].i : i % np);
    const add = (x, y, z, nx, ny, nz, o) => { v.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; nv.push(nx / l, ny / l, nz / l); own.push(o); return v.length / 3 - 1; };
    if (kind === 0) {   // a lattice: a 6-cube of points, every neighbour joined; each layer one part
      const n = 6, id = (i, j, l) => (i * n + j) * n + l;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { const x = i / (n - 1) * 2 - 1, y = j / (n - 1) * 2 - 1, z = l / (n - 1) * 2 - 1; add(x * 0.6, y * 0.6, z * 0.6, x, y, z, own0(j)); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { if (i + 1 < n) ed.push(id(i, j, l), id(i + 1, j, l)); if (j + 1 < n) ed.push(id(i, j, l), id(i, j + 1, l)); if (l + 1 < n) ed.push(id(i, j, l), id(i, j, l + 1)); }
    } else if (kind === 1) {   // rings round a sphere, joined by a few meridians
      const R = Math.max(7, Math.min(14, mel.length * 2)), S = 72;
      for (let r = 0; r < R; r++) { const th = (r + 0.5) / R * Math.PI, y = Math.cos(th), rad = Math.sin(th); for (let s = 0; s < S; s++) { const ph = s / S * TAU, x = Math.cos(ph) * rad, z = Math.sin(ph) * rad; add(x, y, z, x, y, z, own0(r)); } }
      for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) { ed.push(r * S + s, r * S + (s + 1) % S); if (r + 1 < R && s % 9 === 0) ed.push(r * S + s, (r + 1) * S + s); }
    } else if (kind === 2) {   // plates stacked up: squares with their cross, each a part
      const N = Math.max(6, Math.min(12, mel.length * 2)), G2 = 5;
      for (let q = 0; q < N; q++) { const y = q / (N - 1) * 1.8 - 0.9, base = v.length / 3; for (let i = 0; i < G2; i++) for (let j = 0; j < G2; j++) { const x = i / (G2 - 1) * 2 - 1, z = j / (G2 - 1) * 2 - 1; add(x * 0.7, y * 0.85, z * 0.7, x * 0.3, Math.sign(y) || 1, z * 0.3, own0(q)); }
        for (let i = 0; i < G2; i++) for (let j = 0; j < G2; j++) { const a = base + i * G2 + j; if (i + 1 < G2) ed.push(a, a + G2); if (j + 1 < G2) ed.push(a, a + 1); } }
    } else if (kind === 3) {   // a helix of three strands with rungs
      const T = 120, ST = 2;
      for (let s = 0; s < ST; s++) for (let t = 0; t < T; t++) { const u = t / (T - 1), ph = u * TAU * 1.75 + s / ST * TAU, y = u * 1.9 - 0.95, x = Math.cos(ph) * 0.62, z = Math.sin(ph) * 0.62; add(x, y, z, x, 0, z, own0(Math.floor(u * Math.max(3, mel.length)) + s)); }
      for (let s = 0; s < ST; s++) for (let t = 0; t + 1 < T; t++) ed.push(s * T + t, s * T + t + 1);
      for (let t = 0; t < T; t += 3) ed.push(t, T + t);
    } else if (kind === 4) {   // shards: sticks thrown out from the middle
      const N = 220;
      for (let i = 0; i < N; i++) { const u = hash(i, 7, 1) * 2 - 1, th = hash(i, 7, 2) * TAU, r0 = Math.sqrt(1 - u * u), dx = Math.cos(th) * r0, dz = Math.sin(th) * r0, d0 = 0.15 + hash(i, 7, 3) * 0.55, d1 = d0 + 0.12 + hash(i, 7, 4) * 0.45, o = own0(i);
        const a = add(dx * d0, u * d0, dz * d0, dx, u, dz, o), b = add(dx * d1, u * d1, dz * d1, dx, u, dz, o); ed.push(a, b); }
    } else {   // a sphere of quads (latitude and longitude), each band a part
      const R = 12, S = 24;
      for (let r = 0; r <= R; r++) { const th = r / R * Math.PI, y = Math.cos(th), rad = Math.sin(th); for (let s = 0; s < S; s++) { const ph = s / S * TAU, x = Math.cos(ph) * rad, z = Math.sin(ph) * rad; add(x * 0.95, y * 0.95, z * 0.95, x, y, z, own0(Math.floor(r / 2))); } }
      for (let r = 0; r <= R; r++) for (let s = 0; s < S; s++) { const a = r * S + s; ed.push(a, r * S + (s + 1) % S); if (r < R) ed.push(a, a + S); }
    }
    const seed = new Float32Array(v.length / 3); for (let i = 0; i < seed.length; i++) seed[i] = hash(i, kind, 99);
    return { v: Float32Array.from(v), n: Float32Array.from(nv), own: Int16Array.from(own), e: Uint32Array.from(ed), seed, kind };
  }
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), si = this.secAt(f), S0 = this.secs[si], into = (f - S0.f) / CS.FPS;
    const acc = ACC[si % ACC.length], hs = hash(si, 3, 17);
    g.fillStyle = '#050506'; g.fillRect(0, 0, W, H);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.9); vg.addColorStop(0, 'rgba(40,42,48,.35)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // the form of this section, with an echo a moment behind it
    const F = this.forms[this.opt.form != null ? this.opt.form : (si + Math.floor(hs * 3)) % this.forms.length], intro = sm((sec - 1.2) / 1.6);
    if (intro > 0) { this.solid(g, F, sec - 0.07, f - 0.07 * CS.FPS, si, hs, acc, 0.22 * intro, false); this.solid(g, F, sec, f, si, hs, acc, intro, true); }
    this.hud(g, sec, f, si, S0, F, acc);
    this.titleCard(g, sec);
    this.glitch(g, sec, f, si, into);
    // now and then a section in negative: black lines on white
    if (si > 1 && hash(si, 8, 8) < 0.3) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
    this.fades(g, sec);
  }
  // how hard each part is jolted now: its level, and a jolt that dies away after every note
  drive(sec, f) {
    return this.parts.map(p => { const l = this.last(p, f); return { e: this.lr(p.id, sec), j: l ? Math.exp(-l.age / 0.07) * this.vel(l.n) : 0, jn: l ? l.j : 0, on: l ? l.on || l.age < 0.12 : false }; });
  }
  solid(g, F, sec, f, si, hs, acc, alpha, pts) {
    const k = this.k, W = this.W, H = this.H, D = this.drive(sec, f), lo = this.band('lo', sec), hi = this.band('hi', sec);
    // the camera: a new angle on each section, turning slowly, pushed in by the lows
    const t = sec, dir = hs > 0.5 ? 1 : -1, yaw = hs * TAU + t * 0.21 * dir, pitch = -0.35 + hash(si, 5, 1) * 0.9 + Math.sin(t * 0.13) * 0.15, roll = (hash(si, 5, 2) - 0.5) * 0.5;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const dist = 3.8 - hash(si, 5, 3) * 0.5 - lo * 0.16, fov = H * (0.95 + hash(si, 5, 4) * 0.25), ox = W * (0.5 + (hash(si, 5, 5) - 0.5) * 0.16), oy = H * 0.5;
    const V = F.v, N = F.n, n = V.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = D[F.own[i]] || { e: 0, j: 0, jn: 0 }, s = F.seed[i], vx = V[i * 3], vy = V[i * 3 + 1], vz = V[i * 3 + 2];
      // a smooth swell through the form (the part's level), a little shimmer (the highs), and a few vertices jolted on a note
      const wob = Math.sin(vx * 2.7 + t * 1.6) * Math.sin(vy * 2.2 - t * 1.2) * Math.cos(vz * 2.4 + t * 0.9) * 0.5 + 0.5;
      const push = d.e * 0.16 * (0.25 + 0.75 * wob) + hi * 0.025 * Math.sin(s * 50 + t * 9), jolt = s < 0.3 ? d.j * (hash(i, d.jn, F.kind) - 0.2) * 0.36 : 0;
      let x = V[i * 3] + N[i * 3] * (push + jolt), y = V[i * 3 + 1] + N[i * 3 + 1] * (push + jolt), z = V[i * 3 + 2] + N[i * 3 + 2] * (push + jolt);
      let x1 = x * cy + z * sy, z1 = -x * sy + z * cy; let y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; const x2 = x1 * cr - y1 * sr, y2 = x1 * sr + y1 * cr;
      const q = fov / (z2 + dist); X[i] = ox + x2 * q; Y[i] = oy - y2 * q; Z[i] = z2;
    }
    // the lines, in four depths (nearer brighter)
    const E = F.e, paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < E.length; i += 2) { const a = E[i], b = E[i + 1], z = (Z[a] + Z[b]) * 0.5, d = clamp(Math.floor((z + 1.2) / 2.4 * 4), 0, 3); paths[d].moveTo(X[a], Y[a]); paths[d].lineTo(X[b], Y[b]); }
    const AL = [0.85, 0.55, 0.32, 0.16];
    g.lineWidth = Math.max(0.9, 1.35 * k); for (let d = 0; d < 4; d++) { g.strokeStyle = `rgba(236,238,242,${AL[d] * alpha})`; g.stroke(paths[d]); }
    if (!pts) return;
    // the vertices of the parts playing now, in the section's colour
    const P = new Path2D(), Q = new Path2D(); let any = false;
    for (let i = 0; i < n; i++) { const d = D[F.own[i]]; if (!d || !d.on || F.seed[i] > 0.45) continue; const big = d.j > 0.3 && F.seed[i] < 0.3, s = (big ? 5 : 2.6) * k * (Z[i] < 0 ? 1.2 : 0.85); (big ? Q : P).rect(X[i] - s / 2, Y[i] - s / 2, s, s); any = true; }
    if (any) { g.fillStyle = rgba(acc, 0.85 * alpha); g.fill(P); g.fillStyle = rgba('#ffffff', alpha); g.fill(Q); }
  }
  hud(g, sec, f, si, S0, F, acc) {
    const k = this.k, W = this.W, H = this.H, m = 44 * k, MO = this.MO, a = sm((sec - 2.2) / 1.2);
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    // crop marks in the corners
    g.strokeStyle = 'rgba(230,232,236,.5)'; g.lineWidth = 1.2 * k; const c = 22 * k;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * c); g.lineTo(x, y); g.lineTo(x + sx * c, y); g.stroke(); }
    g.font = `500 ${Math.round(15 * k)}px ${MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = 'rgba(230,232,236,.72)';
    const fr = Math.floor(sec * 30), tc = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, Math.floor(sec) % 60, fr % 30].map(x => String(x).padStart(2, '0')).join(':');
    g.fillText(('BIT8YTE ▸ ' + (this.S.name || 'SONG')).toUpperCase(), m + 34 * k, m + 4 * k);
    g.fillStyle = acc; g.fillText(String(si + 1).padStart(2, '0') + ' / ' + String(this.secs.length).padStart(2, '0') + (S0.name ? '  ' + S0.name.toUpperCase() : ''), m + 34 * k, m + 26 * k);
    g.textAlign = 'right'; g.fillStyle = 'rgba(230,232,236,.72)'; g.fillText(tc, W - m - 34 * k, m + 4 * k);
    g.fillText('BAR ' + this.fmtPos(f).padStart(5, '0'), W - m - 34 * k, m + 26 * k);
    // the parts as rows of cells, with their level in hex
    const rows = this.parts.slice(0, 12), lh = 19 * k, y0 = H - m - 34 * k - rows.length * lh;
    g.textAlign = 'left';
    rows.forEach((p, i) => {
      const y = y0 + i * lh, e = this.lr(p.id, sec), n = Math.round(e * 12); g.fillStyle = 'rgba(230,232,236,.55)'; g.fillText(p.c.short.padEnd(5, ' '), m + 34 * k, y);
      for (let c2 = 0; c2 < 12; c2++) { g.fillStyle = c2 < n ? (c2 >= 10 ? acc : 'rgba(236,238,242,.85)') : 'rgba(236,238,242,.12)'; g.fillRect(m + 104 * k + c2 * 10 * k, y + 3 * k, 7 * k, 9 * k); }
      g.fillStyle = 'rgba(230,232,236,.45)'; g.fillText(Math.round(e * 255).toString(16).toUpperCase().padStart(2, '0'), m + 232 * k, y);
    });
    g.textAlign = 'right'; g.fillStyle = 'rgba(230,232,236,.55)';
    g.fillText('FORM ' + String(F.kind + 1).padStart(2, '0') + ' / ' + FORMS[F.kind], W - m - 34 * k, H - m - 52 * k);
    g.fillText('LO ' + this.band('lo', sec).toFixed(2) + '  MID ' + this.band('mid', sec).toFixed(2) + '  HI ' + this.band('hi', sec).toFixed(2), W - m - 34 * k, H - m - 30 * k);
    g.restore();
  }
  titleCard(g, sec) {
    if (sec > 4) return;
    const k = this.k, W = this.W, H = this.H, a = sm(sec / 0.6) * (1 - sm((sec - 2.6) / 1.1)); if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f1f2f4';
    g.font = `700 ${Math.round(92 * k)}px ${this.UI}`; g.fillText(this.title.toUpperCase(), W / 2, H / 2 + 18 * k, W * 0.86);
    g.font = `500 ${Math.round(20 * k)}px ${this.MO}`; g.fillStyle = 'rgba(230,232,236,.6)'; if (this.sub) g.fillText(this.sub.toUpperCase(), W / 2, H / 2 + 70 * k, W * 0.8);
    g.fillRect(W / 2 - 60 * k, H / 2 - 92 * k, 120 * k, 2 * k);
    g.restore();
  }
  // the tear: on a drum hit (and the first frames of a section) strips of the frame slide sideways and a band turns over
  glitch(g, sec, f, si, into) {
    let amt = 0, seed = 0;
    for (const p of this.drm) { const l = this.last(p, f); if (l && l.age < 0.1) { const a = Math.exp(-l.age / 0.035) * this.vel(l.n); if (a > amt) { amt = a; seed = l.j * 31 + p.i; } } }
    if (into < 0.06 && si > 0) { amt = 1; seed = si * 977; }
    const tt = this.title; if (sec > 2.6 && sec < 3.5) { const a = 0.6 * (1 - Math.abs(sec - 3.05) / 0.45); if (a > amt) { amt = a; seed = Math.floor(sec * 30); } } void tt;
    if (amt < 0.3) return;
    const k = this.k, W = this.W, H = this.H, sc = this.scratch(); sc.drawImage(g.canvas, 0, 0);
    const n = 3 + Math.floor(hash(seed, 1, 1) * 6);
    for (let i = 0; i < n; i++) { const y = hash(seed, i, 2) * H, h = (4 + hash(seed, i, 3) * 70) * k, dx = (hash(seed, i, 4) - 0.5) * W * 0.12 * amt; g.drawImage(sc.canvas, 0, y, W, h, dx, y, W, h); }
    if (amt > 0.55) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; const y = hash(seed, 9, 5) * H; g.fillRect(0, y, W, (6 + hash(seed, 9, 6) * 36) * k); g.restore(); }
  }
}

/* ---------- SIGNAL: black and white data ----------
   Every part a strip: its notes stream past as a barcode (as wide as they are long, a notch at their pitch), and to
   the right of "now" its sound as a line. A drum strip flashes over on every hit; the whole frame turns over for a
   moment at each section. Readouts in small type: the note, its frequency, the level in dB, the time to the ms. */
class Signal extends Base {
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), MO = this.MO;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const top = 96 * k, bot = 150 * k, x0 = 48 * k, x1 = W - 48 * k, nowX = x0 + (x1 - x0) * 0.74, n = Math.max(1, this.parts.length), gap = 6 * k;
    const bh = (H - top - bot - gap * (n - 1)) / n;
    const barF = this.tm.at(this.bar) - this.tm.at(0), view = clamp(barF * 1.5, 2.2 * CS.FPS, 5 * CS.FPS), ppf = (nowX - x0) / view;
    this.parts.forEach((p, i) => this.strip(g, p, sec, f, x0, top + i * (bh + gap), nowX, x1, bh, ppf));
    // now: a hairline down the strips
    g.fillStyle = '#fff'; g.fillRect(Math.round(nowX), top - 10 * k, Math.max(1, k), H - top - bot + 20 * k);
    this.head(g, sec, f, x0, x1);
    this.foot(g, sec, f, x0, x1, H - bot + 28 * k);
    // a section begins: the frame turns over for a moment
    const si = this.secAt(f), into = (f - this.secs[si].f) / CS.FPS;
    if (si > 0 && into < 0.07) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
    this.fades(g, sec);
  }
  strip(g, p, sec, f, x0, y, nowX, x1, bh, ppf) {
    const k = this.k, MO = this.MO, f0 = f - (nowX - x0) / ppf, l = this.last(p, f), e = this.lr(p.id, sec);
    g.save(); g.beginPath(); g.rect(x0, y, nowX - x0, bh); g.clip();
    g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x0, y, nowX - x0, bh);
    const span = Math.max(12, p.hi - p.lo + 2), notch = Math.max(1.5 * k, Math.min(4 * k, bh / span));
    this.each(p, f0, f, n => {
      const xa = nowX + (n.t - f) * ppf, xb = Math.min(nowX, nowX + (n.t + n.d - f) * ppf), w = p.drum ? Math.max(2 * k, Math.min(xb - xa, 5 * k)) : Math.max(1.5 * k, xb - xa - 2 * k), v = this.vel(n);
      const hh = bh * (0.45 + 0.55 * v); g.fillStyle = '#fff'; g.fillRect(xa, y + (bh - hh) / 2, w, hh);
      if (!p.drum) { g.fillStyle = '#000'; g.fillRect(xa, y + bh - (n.p - p.lo + 1) / span * bh, w, notch); }
    });
    // fine lines every 16th, a taller one every beat
    const s0 = Math.ceil(this.tm.step(Math.max(0, f0))), s1 = this.tm.step(f);
    for (let s = s0; s <= s1; s++) { const x = nowX + (this.tm.at(s) - f) * ppf, b = s % 4 === 0; g.fillStyle = b ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.22)'; g.fillRect(x, y + bh - (b ? 7 : 3) * k, Math.max(1, k * 0.8), (b ? 7 : 3) * k); }
    g.restore();
    // to the right of now: the sound itself, and the readouts
    const rx = nowX + 18 * k, tx = bh < 34 * k ? rx + 52 * k : rx, rw = x1 - tx;   // (a thin strip: the line after its name)
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(tx, y + bh / 2, rw, Math.max(1, k * 0.8));
    if (e > 0.01 && this.tracePath(g, p, sec, f, tx, y + bh / 2, rw, bh * 0.42, 4)) { g.lineJoin = 'miter'; g.strokeStyle = '#fff'; g.lineWidth = 1.3 * k; g.stroke(); }
    const fs = clamp(bh * 0.2, 11 * k, 14 * k); g.font = `500 ${fs}px ${MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = '#fff';
    g.fillText(p.c.short, rx, y + 2 * k);
    if (bh < 34 * k) return this.flash(g, p, l, x0, y, x1, bh);   // a thin strip: its name only
    const db = e > 1e-4 ? (20 * Math.log10(this.lv(p.id, sec))).toFixed(1) + 'dB' : '-INF';
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.6)';
    const hz = this.hzOf(p, f), what = l && l.on ? (p.drum ? (CS.isDrumK(p.c.kind) ? CS.drumName(p.c.kind, l.n.p) : '#' + String(l.n.p).padStart(2, '0')).toUpperCase() : noteName(l.n.p) + ' ' + hz.toFixed(2) + 'HZ') : '';
    g.fillText([what, db].filter(Boolean).join('  '), x1, y + 2 * k);
    this.flash(g, p, l, x0, y, x1, bh);
  }
  // a drum strip turns over on its hit (black and white only: all or nothing)
  flash(g, p, l, x0, y, x1, bh) {
    if (p.drum && l && l.age < 0.04 + 0.06 * this.vel(l.n)) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(x0, y, x1 - x0, bh); g.restore(); }
  }
  head(g, sec, f, x0, x1) {
    const k = this.k, MO = this.MO, y = 40 * k, P = this.pos(f), ms = Math.floor(sec * 1000);
    g.font = `700 ${Math.round(22 * k)}px ${MO}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff';
    const tc = String(Math.floor(ms / 60000)).padStart(2, '0') + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + String(ms % 1000).padStart(3, '0');
    g.fillText(tc, x0, y);
    // the step as sixteen bits
    const st = Math.floor(P.st), bx = x0 + 200 * k, bs = 10 * k;
    for (let i = 0; i < 16; i++) { const on = (st >> (15 - i)) & 1; g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.18)'; g.fillRect(bx + i * (bs + 3 * k), y - bs / 2, bs, bs); }
    g.font = `500 ${Math.round(15 * k)}px ${MO}`; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('BAR ' + String(P.bar + 1).padStart(3, '0') + '  BEAT ' + (P.beat + 1) + '  STEP ' + String(st).padStart(5, '0'), bx + 16 * (bs + 3 * k) + 18 * k, y);
    g.textAlign = 'right'; g.font = `700 ${Math.round(22 * k)}px ${this.UI}`; g.fillStyle = '#fff'; g.fillText(this.title.toUpperCase(), x1, y, (x1 - x0) * 0.36);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x0, 70 * k, x1 - x0, Math.max(1, k * 0.8));
    g.fillStyle = '#fff'; g.fillRect(x0, 70 * k - k, (x1 - x0) * Math.min(1, sec / this.snd.secs), 3 * k);
  }
  foot(g, sec, f, x0, x1, y) {
    const k = this.k, MO = this.MO, W = x1 - x0, cols = Math.floor(W / (3 * k)), hist = 4;
    // the mix's level over the last seconds, a line per column; the three bands below
    const h = 46 * k;
    g.fillStyle = '#fff';
    for (let i = 0; i < cols; i++) { const t = sec - hist + (i / cols) * hist; if (t < 0) continue; const v = this.band('all', t); g.fillRect(x0 + i * 3 * k, y + h - v * h, Math.max(1, 1.6 * k), Math.max(k * 0.6, v * h)); }
    const yb = y + h + 14 * k, lab = ['LO', 'MID', 'HI'], wb = (W - 40 * k) / 3;
    g.font = `500 ${Math.round(13 * k)}px ${MO}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    ['lo', 'mid', 'hi'].forEach((b, i) => { const x = x0 + i * (wb + 20 * k), v = this.band(b, sec); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(lab[i], x, yb + 4 * k); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x + 40 * k, yb + 2 * k, wb - 40 * k, 4 * k); g.fillStyle = '#fff'; g.fillRect(x + 40 * k, yb + 2 * k, (wb - 40 * k) * v, 4 * k); });
  }
}

/* ---------- ORBIT: the bar as a turning circle ----------
   A hand turns once every bar or two. Every part a ring (the drums inside, the melodies outside, higher notes further
   out); the notes are lit as the hand reaches them and fade as it goes round, so the last turn shows ahead of the hand
   as an afterglow. In the middle the bar number and the section; the low end beats in a ring round it. */
const O_PAL = ['#ff6b8b', '#ffb347', '#5aa9ff', '#7be07b', '#ffe066', '#9d8cff', '#4fd1c5', '#e07bff', '#ffa94d', '#66e0ff', '#c2e66b', '#ff8fa3'];
class Orbit extends Base {
  constructor(...a) {
    super(...a);
    this.col = {}; this.parts.forEach((p, i) => { this.col[p.id] = O_PAL[i % O_PAL.length]; });
    const twoBars = (this.tm.at(this.bar * 2) - this.tm.at(0)) / CS.FPS; this.span = this.bar * (twoBars <= 6.5 ? 2 : 1);
    this.ring = this.parts.filter(p => p.drum).concat(this.parts.filter(p => !p.drum));   // inside out
    for (const p of this.parts) { p.st = p.notes.map(n => this.tm.step(n.t)); p.se = p.notes.map(n => this.tm.step(n.t + n.d)); p.mds = 0; p.st.forEach((x, i) => { p.mds = Math.max(p.mds, p.se[i] - x); }); }
  }
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), P = this.pos(f), MO = this.MO, UI = this.UI;
    const bg = g.createRadialGradient(W / 2, H * 0.52, 0, W / 2, H * 0.52, H * 0.95); bg.addColorStop(0, '#141b31'); bg.addColorStop(0.6, '#0a0f1e'); bg.addColorStop(1, '#05070d'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.525, R1 = H * 0.43, R0 = H * 0.125, n = Math.max(1, this.ring.length), bw = (R1 - R0) / n;
    const sp = this.span, cyc = Math.floor(P.st / sp), hand = P.st, ang = s => -Math.PI / 2 + TAU * (s / sp - Math.floor(s / sp));
    // the guides: a faint circle between rings, the steps round the outside, the bars numbered
    g.lineWidth = Math.max(1, k); g.strokeStyle = 'rgba(160,180,230,.07)';
    for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(cx, cy, R0 + i * bw, 0, TAU); g.stroke(); }
    for (let s = 0; s < sp; s++) { const a = -Math.PI / 2 + TAU * s / sp, b = s % this.bar === 0, q = s % 4 === 0, l = (b ? 18 : q ? 11 : 5) * k; g.strokeStyle = b ? 'rgba(200,215,255,.5)' : q ? 'rgba(200,215,255,.28)' : 'rgba(200,215,255,.12)'; g.lineWidth = (b ? 2 : 1.2) * k; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R1 + 12 * k), cy + Math.sin(a) * (R1 + 12 * k)); g.lineTo(cx + Math.cos(a) * (R1 + 12 * k + l), cy + Math.sin(a) * (R1 + 12 * k + l)); g.stroke(); }
    // the afterglow behind the hand
    const ha = ang(hand); for (let i = 0; i < 14; i++) { const a0 = ha - (i + 1) * 0.045, a1 = ha - i * 0.045; g.fillStyle = `rgba(120,200,255,${0.07 * (1 - i / 14)})`; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R1 + 6 * k, a0, a1); g.closePath(); g.fill(); }
    // the notes, ring by ring: those since the hand last passed, brighter the newer
    this.ring.forEach((p, i) => this.notes(g, p, sec, f, cx, cy, R0 + i * bw, bw, hand, sp, ang));
    // the hand
    g.strokeStyle = 'rgba(220,240,255,.9)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(cx + Math.cos(ha) * R0 * 0.92, cy + Math.sin(ha) * R0 * 0.92); g.lineTo(cx + Math.cos(ha) * (R1 + 30 * k), cy + Math.sin(ha) * (R1 + 30 * k)); g.stroke();
    g.fillStyle = '#e9f4ff'; g.beginPath(); g.arc(cx + Math.cos(ha) * (R1 + 30 * k), cy + Math.sin(ha) * (R1 + 30 * k), 4.5 * k, 0, TAU); g.fill();
    // the middle: the low end as a ring, the bar and the section
    const lo = this.band('lo', sec), rr0 = R0 * 0.86;
    g.fillStyle = 'rgba(8,11,22,.92)'; g.beginPath(); g.arc(cx, cy, rr0, 0, TAU); g.fill();
    g.strokeStyle = `rgba(120,200,255,${0.25 + 0.6 * lo})`; g.lineWidth = (2 + 7 * lo) * k; g.beginPath(); g.arc(cx, cy, rr0 * (0.9 + 0.08 * lo), 0, TAU); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#eef4ff'; g.font = `700 ${Math.round(R0 * 0.42)}px ${MO}`; g.fillText(String(P.bar + 1), cx, cy + R0 * 0.12);
    const s = this.secs[this.secAt(f)]; g.font = `600 ${Math.round(14 * k)}px ${MO}`; g.fillStyle = 'rgba(200,215,255,.6)'; g.fillText(s && s.name ? s.name.toUpperCase() : 'BAR', cx, cy + R0 * 0.42, rr0 * 1.6);
    g.fillText(String(P.beat + 1) + ' / ' + Math.round(this.bar / 4), cx, cy - R0 * 0.38);
    this.corners(g, sec, f);
    this.fades(g, sec);
  }
  notes(g, p, sec, f, cx, cy, r0, bw, hand, sp, ang) {
    const k = this.k, col = this.col[p.id], from = hand - sp, N = p.notes; let a = 0, b = N.length;
    while (a < b) { const c = (a + b) >> 1; if (p.st[c] < from - p.mds) a = c + 1; else b = c; }   // (a long note may start well before)
    const span = Math.max(1, p.hi - p.lo), w = clamp(bw * 0.16, 2.4 * k, 9 * k);
    for (let i = a; i < N.length; i++) {
      const s0 = p.st[i]; if (s0 > hand) break; let s1 = Math.min(p.se[i], hand); if (s1 <= from) continue;
      const age = hand - s0, fresh = Math.max(0, 1 - age / sp), on = p.se[i] > hand, n = N[i], v = this.vel(n);
      const st = Math.max(s0, from + 0.02), a0 = ang(st), a1 = a0 + TAU * Math.max(0.004, (s1 - st) / sp);
      const al = on ? 1 : 0.12 + 0.88 * Math.pow(fresh, 1.6);
      if (p.drum) {
        const r = r0 + bw / 2, rad = (2.5 + 4.5 * v) * k * (on ? 1.4 : 1) + (p.notes.length && on ? 0 : 0), x = cx + Math.cos(a0) * r, y = cy + Math.sin(a0) * r, hit = (f - n.t) / CS.FPS;
        if (hit < 0.35) { g.strokeStyle = rgba(col, 0.6 * (1 - hit / 0.35)); g.lineWidth = 2 * k; g.beginPath(); g.arc(x, y, rad + hit * 70 * k, 0, TAU); g.stroke(); }
        g.fillStyle = rgba(on ? mixc(col, '#ffffff', 0.4) : col, al); g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      } else {
        const r = r0 + bw * (0.18 + 0.64 * (n.p - p.lo) / span);
        if (on) { g.strokeStyle = rgba(col, 0.28); g.lineWidth = w * 3.2; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); }
        g.strokeStyle = rgba(on ? mixc(col, '#ffffff', 0.45) : col, al * (0.55 + 0.45 * v)); g.lineWidth = on ? w * 1.35 : w; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
      }
    }
    g.lineCap = 'butt';
  }
  corners(g, sec, f) {
    const k = this.k, W = this.W, H = this.H, m = 48 * k;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#eef4ff'; g.font = `700 ${Math.round(40 * k)}px ${this.UI}`; g.fillText(this.title, m, m + 34 * k, W * 0.3);
    if (this.sub) { g.font = `500 ${Math.round(19 * k)}px ${this.UI}`; g.fillStyle = 'rgba(200,215,255,.6)'; g.fillText(this.sub, m + 2 * k, m + 66 * k, W * 0.3); }
    g.textAlign = 'right'; g.font = `700 ${Math.round(36 * k)}px ${this.MO}`; g.fillStyle = '#eef4ff'; g.fillText(this.fmtT(sec), W - m, m + 32 * k);
    g.font = `500 ${Math.round(18 * k)}px ${this.MO}`; g.fillStyle = 'rgba(200,215,255,.55)'; g.fillText('/ ' + this.fmtT(this.snd.secs), W - m, m + 62 * k);
    // the parts, outermost first, down the left
    const L = this.ring.slice().reverse(), lh = Math.min(26 * k, H * 0.62 / Math.max(1, L.length)), y0 = H - m - L.length * lh + 10 * k;
    g.font = `600 ${Math.round(15 * k)}px ${this.MO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    L.forEach((p, i) => { const y = y0 + i * lh, e = this.lr(p.id, sec), col = this.col[p.id]; g.fillStyle = rgba(col, 0.25 + 0.75 * e); g.beginPath(); g.arc(m + 6 * k, y, (4 + 3 * e) * k, 0, TAU); g.fill(); g.fillStyle = e > 0.05 ? '#dfe8ff' : 'rgba(200,215,255,.4)'; g.fillText(p.c.short, m + 20 * k, y); });
    // the chips, down the right
    const chips = [...new Set(this.parts.map(p => p.c.chip))]; g.textAlign = 'right'; g.font = `700 ${Math.round(15 * k)}px ${this.MO}`;
    chips.forEach((c, i) => { g.fillStyle = this.opt.chipColor ? this.opt.chipColor(c) : '#9ab'; g.fillText(c, W - m, H - m - (chips.length - 1 - i) * 24 * k); });
  }
}

CS.vstyles = { blocks: Blocks, structure: Structure, signal: Signal, orbit: Orbit };
CS.VSTYLE_LIST = ['roll', 'blocks', 'structure', 'signal', 'orbit'];
})(typeof globalThis !== 'undefined' ? globalThis : this);
