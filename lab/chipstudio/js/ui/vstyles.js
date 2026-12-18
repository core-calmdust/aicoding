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
    const a = [this.S.name, CS.songTitle ? CS.songTitle(this.S) : '', this.P.title, this.P.author, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 .:/-+=#%()[]<>·▸×▪', NOTE.join('')];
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
  /* [12-18 こあ「曲調によっては派手に動きすぎて気持ち悪い。一定期間で動くモーショングラフィックっぽく」] the blocks hold
     still through a stretch of the beat (a bar, or half of one when the bar is long) and move only at its start, eased
     over MOVE seconds, to sizes from how loud each part is over that stretch: one calm move on the beat, not a tremble */
  per() { if (this._per) return this._per; const barS = (this.tm.at(this.bar) - this.tm.at(0)) / CS.FPS; return (this._per = barS > 2.6 ? this.bar / 2 : this.bar); }
  levels(i) {   // every part's level over stretch i (sampled across it), 0 – 1
    const c = this._lv || (this._lv = new Map()); if (c.has(i)) return c.get(i);
    const per = this.per(), s0 = this.tm.at(i * per) / CS.FPS, s1 = this.tm.at((i + 1) * per) / CS.FPS, S = 12;
    const v = this.parts.map(p => { let a = 0; for (let j = 0; j < S; j++) a = Math.max(a, this.lr(p.id, s0 + (s1 - s0) * (j + 0.5) / S) * (j < S - 1 ? 1 : 0.9)); return a; });
    if (c.size > 256) c.clear(); c.set(i, v); return v;
  }
  eased(sec, f) {
    const per = this.per(), i = Math.max(0, Math.floor(this.tm.step(f) / per)), t0 = this.tm.at(i * per) / CS.FPS, u = i ? sm(((f / CS.FPS) - t0) / 0.42) : 1, e = u * u * (3 - 2 * u);
    const A = this.levels(Math.max(0, i - 1)), B = this.levels(i); return B.map((b, j) => A[j] + (b - A[j]) * e);
  }
  weights(sec, f) { return this.eased(sec, f).map(e => 0.12 + Math.pow(e, 0.85)); }
  place(node, x, y, w, h, wt, out) {
    if (node.leaf != null) { out[node.leaf] = [x, y, w, h]; return; }
    let a = 0, b = 0; for (const i of node.A.L) a += wt[i]; for (const i of node.B.L) b += wt[i]; const r = a / (a + b);
    if (node.v) { this.place(node.A, x, y, w * r, h, wt, out); this.place(node.B, x + w * r, y, w * (1 - r), h, wt, out); }
    else { this.place(node.A, x, y, w, h * r, wt, out); this.place(node.B, x, y + h * r, w, h * (1 - r), wt, out); }
  }
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec), UI = this.UI, MO = this.MO;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    const rects = [], EZ = this.eased(sec, f); if (this.tree) this.place(this.tree, this.box.x, this.box.y, this.box.w, this.box.h, EZ.map(e => 0.12 + Math.pow(e, 0.85)), rects);
    const gut = 12 * k;
    this.parts.forEach((p, i) => { const R = rects[i]; if (R) this.block(g, p, sec, f, R[0] + gut / 2, R[1] + gut / 2, R[2] - gut, R[3] - gut, EZ[i]); });
    this.foot(g, sec, f);
    this.fades(g, sec);
  }
  block(g, p, sec, f, x, y, w, h, eb) {
    if (w < 2 || h < 2) return;
    const k = this.k, col = this.col[p.id], e = eb, l = this.last(p, f), on = l && l.on, dark = mixc(col, INK, 0.62), m = Math.min(w, h);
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

/* ---------- STRUCTURE: a music video of moving geometry, as an art piece ----------
   Fourteen forms (a field of cubes, a geodesic ball, a torus, a knot, plates, a helix ribbon, monoliths, crystals, a
   tunnel, a landscape, …), wireframe over shaded polygon faces, white and grey in the dark with one colour per stretch.
   The song is cut into stretches (every section, and every 4 bars inside one); each stretch has its form, its camera
   and its way of being shown (alone, mirrored, four-fold, a trio, close up, with trails, a grid of small copies, its
   points alone, cut and slid apart). The camera closes in on a point of the form (or draws back) across a stretch.
   At the joins the form flies apart into shards and the next fuses out of them; some stretches leave it in pieces
   throughout. Over it, data in the manner of Ryoji Ikeda's work (white on black, exact): a fine grid, rulers, bits,
   streams of numbers, bands of barcode, readouts on points of the form, a large number on the strongest hits; now and
   then a stretch drawn black on white. The frame is torn on the drums: strips slid, bands doubled, blocks moved.
   Nothing large flashes more than twice a second (see FLASH_GAP), and no colour that blinks is red. */
// (no red: a red that blinks is what the photosensitivity guidelines warn of most)
const ACC = ['#e6ff3a', '#ffffff', '#a8b8ff', '#ffd23a', '#9cff57'];   // (and none that turns red when a flash turns it over)
const FORMS = ['CUBE FIELD', 'GEODESIC', 'TORUS', 'KNOT', 'PLATES', 'RIBBON', 'MONOLITHS', 'CRYSTAL', 'TUNNEL', 'TERRAIN', 'RINGS', 'SHARDS', 'LATTICE', 'ORBITALS'];
const MODES = ['SOLO', 'MIRROR', 'QUAD', 'TRIO', 'CLOSE', 'TRAILS', 'ARRAY', 'POINTS', 'SLICE'];
// the data laid over a stretch (two of them each): a fine grid, a stream of numbers, bands of barcode, a matrix of bits
const LAYERS = ['GRID', 'STREAM', 'CODE', 'MATRIX', 'RULER'];
const HEX = '0123456789ABCDEF';
/* [12-18 こあ「白にチカチカさせるストロボは人体に有害なので抑えて」] the frame's light changes are kept under the
   photosensitivity guidelines: nothing large turns over more than twice a second (FLASH_GAP between the moments it
   may: the drums' strongest hits and the sections, chosen once for the whole song), no flash covers more than a fifth
   of the frame, nothing red blinks, and the white stretches come and go by a wipe, not a cut. */
const FLASH_GAP = 0.5, FLASH_AREA = 0.18;
const GLYPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%/<>+=';
class Structure extends Base {
  constructor(...a) {
    super(...a);
    this.mel = this.parts.filter(p => !p.drum); this.drm = this.parts.filter(p => p.drum);
    this.forms = FORMS.map((nm, i) => this.form(i));
    // the stretches: every section, and every 4 bars inside it
    const st = [], bar = this.bar;
    this.secs.forEach((s, i) => {
      const end = i + 1 < this.secs.length ? this.secs[i + 1].f : Infinity, b0 = Math.round(this.tm.step(s.f) / bar);
      for (let b = b0, j = 0; j < 64; b += 4, j++) { const f = j ? this.tm.at(b * bar) : s.f; if (j && (f >= end - 1 || f >= this.C.len)) break; st.push({ f, si: i, j }); }
    });
    this.st = st;
    this.order = this.shuffle();
    // the moments a part of the frame may flash: the strongest drum hits and the stretches' starts, FLASH_GAP apart
    const cand = [];
    for (const p of this.drm) for (const n of p.notes) if (this.vel(n) > 0.72) cand.push(n.t);
    for (const x of st) cand.push(x.f);
    cand.sort((a, b) => a - b); const fl = []; let lastF = -1e9;
    for (const t of cand) if ((t - lastF) / CS.FPS >= FLASH_GAP) { fl.push(t); lastF = t; }
    if (this.C.loop >= 0) while (fl.length && (this.C.len - fl[fl.length - 1] + (fl.find(t => t >= this.C.loop) - this.C.loop)) / CS.FPS < FLASH_GAP) fl.pop();   // (round the loop too)
    this.fl = fl;
  }
  // the last moment allowed to flash by frame f: { age (seconds), id }
  flashAt(f) { const F = this.fl; let a = 0, b = F.length; while (a < b) { const c = (a + b) >> 1; if (F[c] <= f) a = c + 1; else b = c; } return a ? { age: (f - F[a - 1]) / CS.FPS, id: a - 1 } : { age: 1e9, id: -1 }; }
  // a stretch drawn white (black on white): now and then, never the first, never three running
  light(si) { if (si <= 0 || si >= this.st.length) return false; return hash(si, 61, 1) < 0.3 && !(this.light0(si - 1) && this.light0(si - 2)); }
  light0(si) { return si > 0 && hash(si, 61, 1) < 0.3; }
  // the forms in an order the song keeps (no form twice running)
  shuffle() { const o = []; let last = -1; for (let i = 0; i < this.st.length; i++) { let f = Math.floor(hash(i, 41, 7) * FORMS.length); if (f === last) f = (f + 1 + Math.floor(hash(i, 41, 8) * (FORMS.length - 1))) % FORMS.length; o.push(f); last = f; } return o; }
  stAt(f) { const S = this.st; let a = 0, b = S.length; while (a < b) { const c = (a + b) >> 1; if (S[c].f <= f) a = c + 1; else b = c; } return Math.max(0, a - 1); }

  /* a form: vertices (x y z), the way each is pushed, its part, its piece (for flying apart), the lines and the faces */
  form(kind) {
    const v = [], nv = [], own = [], ed = [], fc = [], mel = this.mel.length ? this.mel : this.parts, np = Math.max(1, this.parts.length);
    const own0 = i => (mel.length ? mel[((i % mel.length) + mel.length) % mel.length].i : i % np);
    const add = (x, y, z, nx, ny, nz, o) => { v.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; nv.push(nx / l, ny / l, nz / l); own.push(o); return v.length / 3 - 1; };
    // a box: 8 corners, 12 lines, 6 faces
    const box = (cx, cy, cz, sx, sy, sz, o) => {
      const b = []; for (let i = 0; i < 8; i++) { const x = cx + (i & 1 ? sx : -sx), y = cy + (i & 2 ? sy : -sy), z = cz + (i & 4 ? sz : -sz); b.push(add(x, y, z, x - cx + cx * 0.6, y - cy + cy * 0.6, z - cz + cz * 0.6, o)); }
      for (const [p, q] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) ed.push(b[p], b[q]);
      for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) fc.push(f.map(i => b[i]));
    };
    // a surface u × v: lines along both, faces where fill(i, j) says
    const surf = (nu, nv2, P, wu, wv, ownF, fill, lines) => {
      const base = v.length / 3, U = wu ? nu : nu + 1, V = wv ? nv2 : nv2 + 1, id = (i, j) => base + (((i % U) + U) % U) * V + (((j % V) + V) % V);
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const p = P(i / nu, j / nv2); add(p[0], p[1], p[2], p[3], p[4], p[5], ownF(i, j)); }
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
        const iu = wu || i < nu, jv = wv || j < nv2;
        if (iu && (!lines || lines(i, j, 0))) ed.push(id(i, j), id(i + 1, j));
        if (jv && (!lines || lines(i, j, 1))) ed.push(id(i, j), id(i, j + 1));
        if (iu && jv && fill(i, j)) fc.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]);
      }
    };
    const R = hash(kind, 3, 3);
    if (kind === 0) {   // a field of cubes, some solid
      const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { if (hash(i * 16 + j * 4 + l, kind, 1) < 0.28) continue; const s = 0.09 + hash(i, j, l) * 0.08, c = x => (x / (n - 1) * 2 - 1) * 0.62; box(c(i), c(j), c(l), s, s, s, own0(j)); }
    } else if (kind === 1) {   // a geodesic ball: an icosahedron split once, every face solid
      const t = (1 + Math.sqrt(5)) / 2, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
      const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
      const map = new Map(), vid = p => { const l = Math.hypot(...p), q = p.map(x => x / l * 0.82), k = q.map(x => x.toFixed(4)).join(); if (!map.has(k)) map.set(k, add(q[0], q[1], q[2], q[0], q[1], q[2], own0(Math.floor((q[1] + 1) * 3)))); return map.get(k); };
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], seen = new Set(), line = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (!seen.has(k)) { seen.add(k); ed.push(a, b); } };
      for (const f of F) { const a = P[f[0]], b = P[f[1]], c = P[f[2]], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); for (const tri of [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]) { const ids = tri.map(vid); fc.push(ids); line(ids[0], ids[1]); line(ids[1], ids[2]); line(ids[2], ids[0]); } }
    } else if (kind === 2) {   // a torus, its faces in a checker
      surf(36, 12, (u, w) => { const a = u * TAU, b = w * TAU, r = 0.62 + 0.24 * Math.cos(b); return [Math.cos(a) * r, 0.24 * Math.sin(b), Math.sin(a) * r, Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; }, true, true, i => own0(Math.floor(i / 6)), (i, j) => (i + j) % 2 === 0 || j % 6 === 0);
    } else if (kind === 3) {   // a (3,2) torus knot as a tube
      const pt = u => { const a = u * TAU, r = 0.62 + 0.26 * Math.cos(3 * a); return [r * Math.cos(2 * a), 0.42 * Math.sin(3 * a), r * Math.sin(2 * a)]; };
      surf(120, 6, (u, w) => { const p = pt(u), q = pt(u + 0.002), tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], tl = Math.hypot(tx, ty, tz); let nx = -tz / tl, nz = tx / tl, ny = 0; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; const bx = ty / tl * nz, by = (tz / tl) * nx - (tx / tl) * nz, bz = -(ty / tl) * nx; const b = w * TAU, c = Math.cos(b), s = Math.sin(b), r = 0.085; const dx = nx * c + bx * s, dy = ny * c + by * s, dz = nz * c + bz * s; return [p[0] + dx * r, p[1] + dy * r, p[2] + dz * r, dx, dy, dz]; }, true, true, i => own0(Math.floor(i / 20)), (i, j) => i % 4 < 2, (i, j, d) => d === 1 || j % 3 === 0);
    } else if (kind === 4) {   // plates stacked up, cells solid in a pattern
      const N = 7; for (let q = 0; q < N; q++) { const y = q / (N - 1) * 1.5 - 0.75, sc = 0.45 + 0.35 * Math.sin(q / (N - 1) * Math.PI); surf(4, 4, (u, w) => [(u * 2 - 1) * sc, y, (w * 2 - 1) * sc, (u - 0.5) * 0.4, y >= 0 ? 1 : -1, (w - 0.5) * 0.4], false, false, () => own0(q), (i, j) => hash(i * 7 + j, q, kind) < 0.45); }
    } else if (kind === 5) {   // a double helix as a twisting ribbon
      surf(90, 1, (u, w) => { const a = u * TAU * 2.2, y = u * 1.7 - 0.85, r = 0.55, s = w * 2 - 1, x = Math.cos(a) * r * s, z = Math.sin(a) * r * s; return [x, y, z, Math.cos(a + 1.57), 0.2, Math.sin(a + 1.57)]; }, false, false, i => own0(Math.floor(i / 15)), i => i % 3 !== 2);
    } else if (kind === 6) {   // monoliths in a ring
      const N = 9; for (let i = 0; i < N; i++) { const a = i / N * TAU, h = 0.35 + hash(i, kind, 2) * 0.5; box(Math.cos(a) * 0.62, h - 0.75, Math.sin(a) * 0.62, 0.06, h, 0.14, own0(i)); }
      box(0, -0.8, 0, 0.75, 0.02, 0.75, own0(N));
    } else if (kind === 7) {   // a crystal: spikes out of a core, each a pyramid
      const N = 26; for (let i = 0; i < N; i++) {
        const u = hash(i, kind, 1) * 2 - 1, th = hash(i, kind, 2) * TAU, r0 = Math.sqrt(1 - u * u), d = [Math.cos(th) * r0, u, Math.sin(th) * r0], L = 0.45 + hash(i, kind, 3) * 0.5, o = own0(i);
        const t1 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax = [d[1] * t1[2] - d[2] * t1[1], d[2] * t1[0] - d[0] * t1[2], d[0] * t1[1] - d[1] * t1[0]], al = Math.hypot(...ax), A = ax.map(x => x / al), B = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]], w = 0.07;
        const tip = add(d[0] * L, d[1] * L, d[2] * L, d[0], d[1], d[2], o), bs = [];
        for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2), x = d[0] * 0.12 + (A[0] * c + B[0] * s) * w, y = d[1] * 0.12 + (A[1] * c + B[1] * s) * w, z = d[2] * 0.12 + (A[2] * c + B[2] * s) * w; bs.push(add(x, y, z, x, y, z, o)); }
        for (let k = 0; k < 4; k++) { ed.push(tip, bs[k], bs[k], bs[(k + 1) % 4]); fc.push([tip, bs[k], bs[(k + 1) % 4]]); }
      }
    } else if (kind === 8) {   // a tunnel: rings going away, some panels solid
      surf(16, 14, (u, w) => { const a = u * TAU, z = w * 3.2 - 1.6, r = 0.62 + 0.08 * Math.sin(w * 9); return [Math.cos(a) * r, Math.sin(a) * r, z, -Math.cos(a), -Math.sin(a), 0]; }, true, false, (i, j) => own0(j), (i, j) => hash(i * 31 + j, kind, 5) < 0.22);
    } else if (kind === 9) {   // a landscape: a grid, its height swelling with the parts (pushed along y)
      surf(18, 18, (u, w) => { const x = u * 2 - 1, z = w * 2 - 1, y = -0.25 + 0.18 * Math.sin(x * 4 + z * 2) * Math.cos(z * 3); return [x * 0.95, y, z * 0.95, 0, 1, 0]; }, false, false, (i, j) => own0(Math.floor((i + j) / 6)), (i, j) => (i * 5 + j * 3) % 7 === 0);
    } else if (kind === 10) {   // rings round a sphere, a few bands solid
      const RN = 9, S = 48; for (let r = 0; r < RN; r++) { const th = (r + 0.5) / RN * Math.PI, y = Math.cos(th) * 0.85, rad = Math.sin(th) * 0.85, o = own0(r);
        surf(S, 1, (u, w) => { const ph = u * TAU, rr = rad * (1 - w * 0.12), yy = y + w * 0.05; return [Math.cos(ph) * rr, yy, Math.sin(ph) * rr, Math.cos(ph), y, Math.sin(ph)]; }, true, false, () => o, i => r % 3 === 1 && i % 4 < 3, (i, j, d) => d === 0); }
    } else if (kind === 11) {   // shards: thin triangles thrown out from the middle
      for (let i = 0; i < 90; i++) { const u = hash(i, kind, 1) * 2 - 1, th = hash(i, kind, 2) * TAU, r0 = Math.sqrt(1 - u * u), dx = Math.cos(th) * r0, dz = Math.sin(th) * r0, d0 = 0.15 + hash(i, kind, 3) * 0.5, d1 = d0 + 0.2 + hash(i, kind, 4) * 0.4, o = own0(i), sw = 0.05 + hash(i, kind, 5) * 0.06;
        const a = add(dx * d0 - dz * sw, u * d0, dz * d0 + dx * sw, dx, u, dz, o), b = add(dx * d0 + dz * sw, u * d0 + sw, dz * d0 - dx * sw, dx, u, dz, o), c = add(dx * d1, u * d1, dz * d1, dx, u, dz, o);
        ed.push(a, b, b, c, c, a); if (hash(i, kind, 6) < 0.6) fc.push([a, b, c]); }
    } else if (kind === 12) {   // a lattice: a 5-cube of points joined, a few cells closed
      const n = 5, id = (i, j, l) => (i * n + j) * n + l, c = x => (x / (n - 1) * 2 - 1) * 0.6;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) add(c(i), c(j), c(l), c(i), c(j), c(l), own0(j));
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { if (i + 1 < n) ed.push(id(i, j, l), id(i + 1, j, l)); if (j + 1 < n) ed.push(id(i, j, l), id(i, j + 1, l)); if (l + 1 < n) ed.push(id(i, j, l), id(i, j, l + 1)); if (i + 1 < n && j + 1 < n && hash(i * 25 + j * 5 + l, kind, 4) < 0.18) fc.push([id(i, j, l), id(i + 1, j, l), id(i + 1, j + 1, l), id(i, j + 1, l)]); }
    } else {   // orbitals: small boxes on three tilted rings round a core
      box(0, 0, 0, 0.16, 0.16, 0.16, own0(0));
      for (let r = 0; r < 3; r++) { const tilt = r * 1.05, N = 12; for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.cos(a) * 0.72, y0 = Math.sin(a) * 0.72, y = y0 * Math.cos(tilt), z = y0 * Math.sin(tilt); box(x * (r % 2 ? 1 : 0.9), y, z, 0.045, 0.045, 0.045, own0(r * 4 + Math.floor(i / 3))); } }
    }
    void R;
    const n = v.length / 3, seed = new Float32Array(n), piece = new Int32Array(n);
    // the pieces it flies apart into: cells of space (so a piece is a neighbourhood)
    const cell = (x, y, z) => Math.floor(x * 2.6 + 9) * 1021 + Math.floor(y * 2.6 + 9) * 37 + Math.floor(z * 2.6 + 9);
    for (let i = 0; i < n; i++) { seed[i] = hash(i, kind, 99); piece[i] = cell(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); }
    const faces = fc.map(f => { let x = 0, y = 0, z = 0; for (const i of f) { x += v[i * 3]; y += v[i * 3 + 1]; z += v[i * 3 + 2]; } const k = f.length; return { f, c: [x / k, y / k, z / k], piece: cell(x / k, y / k, z / k), own: own[f[0]] }; });
    return { v: Float32Array.from(v), n: Float32Array.from(nv), own: Int16Array.from(own), e: Uint32Array.from(ed), faces, seed, piece, kind };
  }
  // the way a piece flies: out from the middle, a little off, at its own speed
  fly(piece, cx, cy, cz, out) {
    const h1 = hash(piece, 5, 1), h2 = hash(piece, 5, 2), h3 = hash(piece, 5, 3), l = Math.hypot(cx, cy, cz) || 1;
    const sp = 0.7 + h1 * 1.6; out[0] = (cx / l + (h2 - 0.5) * 0.9) * sp; out[1] = (cy / l + (h3 - 0.5) * 0.9) * sp; out[2] = (cz / l + (h1 - 0.5) * 0.9) * sp; return out;
  }

  /* how things stand at a moment: the stretch, how far apart the form is, how hard the frame is torn */
  state(sec, f) {
    const si = this.stAt(f), S = this.st[si], next = si + 1 < this.st.length ? this.st[si + 1].f : this.C.len;
    const into = (f - S.f) / CS.FPS, left = (next - f) / CS.FPS, sd = hash(si, 77, 3), P = this.pos(f);
    // apart: fused in at a stretch's start, flown out before its end, broken on the beat and on the drums
    let apart = 0; if (si > 0 || into > 0.2) apart = Math.max(apart, Math.pow(1 - sm(into / 0.9), 2) * 1.6);
    if (left < 0.5) apart = Math.max(apart, Math.pow(sm(1 - left / 0.5), 2) * 1.6);
    const every = [1, 2, 2, 4][Math.floor(sd * 4)], bp = P.barP, onBar = P.bar % every === 0;
    if (onBar) apart = Math.max(apart, Math.pow(1 - Math.min(1, bp * this.bar / 3), 3) * (0.35 + sd * 0.35));
    let hit = 0, hj = 0; for (const p of this.drm) { const l = this.last(p, f); if (l && l.age < 0.3) { const a = Math.exp(-l.age / 0.07) * this.vel(l.n); if (a > hit) { hit = a; hj = l.j * 31 + p.i; } } }
    apart = Math.max(apart, hit * 0.22);   // (gently: a drum every eighth must not make the frame pulse)
    // torn: the hits, the joins, and now and then a burst of its own
    let tear = hit, ts = hj; if (into < 0.12 && si > 0) { tear = Math.max(tear, 1 - into / 0.12); ts = si * 977; }
    const tick = Math.floor(sec * 15); if (hash(tick, si, 13) < 0.035 + 0.1 * this.band('hi', sec)) { tear = Math.max(tear, 0.45 + hash(tick, si, 14) * 0.5); ts = tick * 7 + 3; }
    // some stretches leave the form in pieces all through (drifting with the lows), not only at the joins
    const drift = hash(si, 77, 11) < 0.35 ? 0.35 + 0.45 * hash(si, 77, 12) : 0;
    if (drift) apart = Math.max(apart, drift * (0.7 + 0.5 * this.band('lo', sec)) + 0.15 * Math.sin(sec * 1.3 + si));
    const FL = this.flashAt(f), lit = this.light(si);
    if (this.opt.calm) { apart = 0; tear = 0; }   // (the forms alone, for a look at them)
    const l0 = Math.floor(hash(si, 77, 13) * LAYERS.length), l1 = (l0 + 1 + Math.floor(hash(si, 77, 14) * (LAYERS.length - 1))) % LAYERS.length;
    return { si, S, sd, into, left, len: (next - S.f) / CS.FPS, apart, hit, tear, ts, FL, lit, layers: [LAYERS[l0], LAYERS[l1]], form: this.forms[this.opt.form != null ? this.opt.form : this.order[si]], mode: this.opt.mode != null ? this.opt.mode : Math.floor(hash(si, 77, 5) * MODES.length), acc: lit ? '#ffffff' : ACC[Math.floor(hash(si, 77, 6) * ACC.length)], P };
  }
  draw(g, sec) {
    const W = this.W, H = this.H, f = this.at(sec), Z = this.state(sec, f);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.05, W / 2, H / 2, H * 0.95); vg.addColorStop(0, '#16171b'); vg.addColorStop(1, '#030304'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    const intro = sm((sec - 1.4) / 1.2), da = sm((sec - 2.2) / 1.0);
    this.pj = null;
    if (da > 0 && !this.opt.noData) this.data(g, sec, f, Z, 0, da);
    // the heaviest hits stutter the geometry (it holds a twelfth of a second)
    const tg = Z.tear > 0.7 && hash(Z.ts, 4, 4) < 0.6 ? Math.floor(sec * 12) / 12 : sec;
    if (intro > 0) this.scene(g, tg, this.at(tg), Z, intro);
    if (da > 0 && !this.opt.noData) { this.callouts(g, sec, f, Z, da); this.data(g, sec, f, Z, 1, da); this.bigRead(g, sec, f, Z); }
    this.hud(g, sec, f, Z);
    this.titleCard(g, sec);
    this.tear(g, sec, Z);
    this.flash(g, Z);
    this.polarity(g, Z);
    this.fades(g, sec);
  }
  // the form as the stretch's mode shows it
  scene(g, sec, f, Z, alpha) {
    const W = this.W, H = this.H, m = MODES[Z.mode];
    if (m === 'TRIO') { for (let c = 0; c < 3; c++) this.solid(g, sec + c * 0.21, f, Z, alpha, { ox: W * (0.22 + c * 0.28), oy: H * (0.5 + (c - 1) * 0.06), sc: 0.5, yaw: c * 2.1, main: c === 1 }); return; }
    if (m === 'ARRAY') {   // the form in a precise grid of small copies, each a little later than the last, each framed and numbered
      const k = this.k, cols = 5, rows = 3, cw = Math.round(W * 0.16), ch = Math.round(H * 0.25), x0 = Math.round((W - cols * cw) / 2), y0 = Math.round((H - rows * ch) / 2);
      g.strokeStyle = `rgba(236,238,242,${0.28 * alpha})`; g.lineWidth = 1; g.beginPath();
      for (let c = 0; c <= cols; c++) { g.moveTo(x0 + c * cw + 0.5, y0); g.lineTo(x0 + c * cw + 0.5, y0 + rows * ch); }
      for (let r = 0; r <= rows; r++) { g.moveTo(x0, y0 + r * ch + 0.5); g.lineTo(x0 + cols * cw, y0 + r * ch + 0.5); } g.stroke();
      g.font = `500 ${Math.round(11 * k)}px ${this.MO}`; g.textBaseline = 'top'; g.textAlign = 'left';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, lag = i * 0.045, hot = i === Math.floor(this.tm.step(f) / 2) % (rows * cols);
        g.fillStyle = hot ? Z.acc : `rgba(236,238,242,${0.55 * alpha})`; g.fillText(String.fromCharCode(65 + r) + String(c + 1).padStart(2, '0') + '  T-' + lag.toFixed(3), x0 + c * cw + Math.round(6 * k), y0 + r * ch + Math.round(5 * k));
        this.solid(g, sec - lag, f - lag * CS.FPS, Z, alpha * (hot ? 1 : 0.8), { ox: x0 + c * cw + cw / 2, oy: y0 + r * ch + ch / 2 + Math.round(6 * k), sc: 0.19, yaw: i * 0.37, wire: true, tile: true });
      }
      return;
    }
    if (m === 'TRAILS') { for (let e = 3; e >= 1; e--) this.solid(g, sec - e * 0.06, f - e * 0.06 * CS.FPS, Z, alpha * 0.16 * (4 - e) / 3, { wire: true }); }
    this.solid(g, sec, f, Z, alpha, m === 'CLOSE' ? { sc: 1.45, oy: H * 0.55, main: true } : { main: true });
    if (m === 'MIRROR' || m === 'QUAD') {   // the left half mirrored onto the right (and the top onto the bottom)
      const sc = this.scratch(); sc.drawImage(g.canvas, 0, 0);
      g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(sc.canvas, 0, 0, W / 2, H, 0, 0, W / 2, H); g.restore();
      if (m === 'QUAD') { sc.drawImage(g.canvas, 0, 0); g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(sc.canvas, 0, 0, W, H / 2, 0, 0, W, H / 2); g.restore(); }
    }
  }
  // how hard each part pushes now: its level, and a jolt that dies away after every note
  drive(sec, f) { return this.parts.map(p => { const l = this.last(p, f); return { e: this.lr(p.id, sec), j: l ? Math.exp(-l.age / 0.07) * this.vel(l.n) : 0, jn: l ? l.j : 0, on: l ? l.on || l.age < 0.12 : false }; }); }
  solid(g, sec, f, Z, alpha, o) {
    const k = this.k, W = this.W, H = this.H, F = Z.form, sd = Z.sd, D = this.drive(sec, f), lo = this.band('lo', sec), hi = this.band('hi', sec), P = this.pos(f);
    // the camera: a new angle each stretch, turning (in some, snapping round on the beat), pushed in by the lows and the hits
    const t = sec - Z.S.f / CS.FPS, dir = sd > 0.5 ? 1 : -1, snappy = hash(Z.si, 77, 9) < 0.5;
    let yaw = sd * TAU + t * (0.25 + sd * 0.5) * dir + (o.yaw || 0), pitch = -0.45 + hash(Z.si, 5, 1) * 1.1 + Math.sin(t * 0.4) * 0.18, roll = (hash(Z.si, 5, 2) - 0.5) * 0.7 + Math.sin(t * 0.3) * 0.08;
    if (snappy) {   // a quick turn on every beat, eased over its first third
      const bt = Math.max(0, (this.tm.step(f) - this.tm.step(Z.S.f)) / 4), b = Math.floor(bt), fr = sm((bt - b) / 0.33), jump = i => (hash(Z.si, i, 21) - 0.5) * 1.4;
      let acc = 0; for (let i = 1; i < b && i < 256; i++) acc += jump(i); if (b >= 1) acc += jump(b) * fr;
      yaw += acc; pitch += (hash(Z.si, b, 22) - 0.5) * 0.3 * fr + (hash(Z.si, b - 1, 22) - 0.5) * 0.3 * (1 - fr);
    }
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const md = MODES[Z.mode], close = md === 'CLOSE' || F.kind === 8, dist = (close ? 2.5 : 3.6 - hash(Z.si, 5, 3) * 0.6) - lo * 0.12 - Z.hit * 0.12;
    let fov = H * (0.9 + hash(Z.si, 5, 4) * 0.3) * (o.sc || 1);
    const shake = Z.hit * 14 * k; let ox = (o.ox != null ? o.ox : W * (0.5 + (hash(Z.si, 5, 5) - 0.5) * 0.12)) + (hash(Z.ts, 1, 9) - 0.5) * shake, oy = (o.oy != null ? o.oy : H * 0.5) + (hash(Z.ts, 2, 9) - 0.5) * shake;
    const rot = (x, y, z, out) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; out[0] = x1 * cr - y1 * sr; out[1] = x1 * sr + y1 * cr; out[2] = z2; return out; };
    const V = F.v, N = F.n, n = V.length / 3, X = new Float32Array(n), Y = new Float32Array(n), ZZ = new Float32Array(n), R3 = [0, 0, 0], fl = [0, 0, 0], ap = Z.apart;
    /* the camera closing in on a point of the form (or drawing back from one), slowly across the stretch, and pushed in a
       little on every bar's first beat: never faster than that, so it does not make anyone seasick */
    if (!o.tile && !this.opt.calm) {
      const zk = hash(Z.si, 5, 6);
      if (zk < 0.62) {
        const pr = clamp((sec - Z.S.f / CS.FPS) / Math.max(1, Z.len), 0, 1), u = zk < 0.4 ? sm(pr * 1.15) : 1 - sm(pr * 1.15), zm = 1 + (0.45 + hash(Z.si, 5, 7) * 0.85) * u;
        const ti = Math.floor(hash(Z.si, 5, 8) * n); rot(V[ti * 3], V[ti * 3 + 1], V[ti * 3 + 2], R3);
        if (R3[2] + dist > 1) { const q = fov * zm / (R3[2] + dist); fov *= zm; ox -= R3[0] * q * u * 0.85; oy += R3[1] * q * u * 0.85; }
      }
      if (P.beat === 0) fov *= 1 + 0.06 * Math.exp(-P.bp * 5);
    }
    // SLICE: the form cut by a plane and its two halves slid apart along it, back and forth with the beat
    let SL = null;
    if (md === 'SLICE' || (Z.hit > 0.6 && hash(Z.ts, 5, 9) < 0.35)) {
      const a1 = hash(Z.si, 6, 1) * TAU, a2 = (hash(Z.si, 6, 2) - 0.5) * 2, c2 = Math.sqrt(1 - a2 * a2), nrm = [Math.cos(a1) * c2, a2, Math.sin(a1) * c2], dv = [-nrm[2], 0, nrm[0]];
      const amt = (md === 'SLICE' ? 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(this.tm.step(f) / 8 * Math.PI)) : 0) + Z.hit * 0.25, off = (hash(Z.si, 6, 3) - 0.5) * 0.6 + Math.sin(t * 0.7) * 0.2;
      SL = (x, y, z) => ((x * nrm[0] + y * nrm[1] + z * nrm[2] > off) ? amt : -amt);
      SL.d = dv;
    }
    for (let i = 0; i < n; i++) {
      const d = D[F.own[i]] || { e: 0, j: 0, jn: 0 }, s = F.seed[i], vx = V[i * 3], vy = V[i * 3 + 1], vz = V[i * 3 + 2];
      const wob = Math.sin(vx * 2.7 + t * 1.9) * Math.sin(vy * 2.2 - t * 1.4) * Math.cos(vz * 2.4 + t * 1.1) * 0.5 + 0.5;
      const push = d.e * 0.2 * (0.25 + 0.75 * wob) + hi * 0.03 * Math.sin(s * 50 + t * 9), jolt = s < 0.3 ? d.j * (hash(i, d.jn, F.kind) - 0.2) * 0.5 : 0;
      let x = vx + N[i * 3] * (push + jolt), y = vy + N[i * 3 + 1] * (push + jolt), z = vz + N[i * 3 + 2] * (push + jolt);
      if (ap > 0.001) { this.fly(F.piece[i], vx, vy, vz, fl); x += fl[0] * ap; y += fl[1] * ap; z += fl[2] * ap; }
      if (SL) { const m = SL(vx, vy, vz); x += SL.d[0] * m; z += SL.d[2] * m; y += m * 0.15; }
      rot(x, y, z, R3); const q = fov / Math.max(0.25, R3[2] + dist); X[i] = ox + R3[0] * q; Y[i] = oy - R3[1] * q; ZZ[i] = R3[2];
    }
    // the faces: each a piece of its own (it flies apart whole and shrinks), shaded by how it faces the light, far first
    if (!o.wire && md !== 'POINTS' && F.faces.length) {
      const L = [0.35, 0.75, -0.55], list = [], pts = [];
      for (const fc of F.faces) {
        const d = D[fc.own] || { e: 0, j: 0 }; this.fly(fc.piece, fc.c[0], fc.c[1], fc.c[2], fl); const shr = 1 - Math.min(0.75, ap * 0.45), pr = [];
        const so = SL ? SL(fc.c[0], fc.c[1], fc.c[2]) : 0, sx = SL ? SL.d[0] * so : 0, sz = SL ? SL.d[2] * so : 0, sy = so * 0.15;
        let zs = 0, near = false; const w3 = [];
        for (const i of fc.f) {
          const px = fc.c[0] + (V[i * 3] - fc.c[0]) * shr + fl[0] * ap + N[i * 3] * d.e * 0.12, py = fc.c[1] + (V[i * 3 + 1] - fc.c[1]) * shr + fl[1] * ap + N[i * 3 + 1] * d.e * 0.12, pz = fc.c[2] + (V[i * 3 + 2] - fc.c[2]) * shr + fl[2] * ap + N[i * 3 + 2] * d.e * 0.12;
          rot(px + sx, py + sy, pz + sz, R3); w3.push(R3[0], R3[1], R3[2]); if (R3[2] + dist < 0.45) near = true; const q = fov / Math.max(0.25, R3[2] + dist); pr.push(ox + R3[0] * q, oy - R3[1] * q); zs += R3[2];
        }
        const ax = w3[3] - w3[0], ay = w3[4] - w3[1], az = w3[5] - w3[2], bx = w3[6] - w3[0], by = w3[7] - w3[1], bz = w3[8] - w3[2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const lit = Math.abs(nx * L[0] + ny * L[1] + nz * L[2]);
        if (near) continue;   // (a face at the lens would fill the frame)
        list.push({ z: zs / fc.f.length, pr, lit, hot: hash(fc.piece, 3, 3) < 0.18 ? d.j : 0, rim: Math.pow(1 - Math.abs(nz), 2) });
      }
      list.sort((a, b) => b.z - a.z);
      for (const it of list) {
        const pr = it.pr, depth = clamp((1.3 - it.z) / 2.6, 0.25, 1); g.beginPath(); g.moveTo(pr[0], pr[1]); for (let j = 2; j < pr.length; j += 2) g.lineTo(pr[j], pr[j + 1]); g.closePath();
        // (a face the notes light: a few of them, only part of the way to the accent, so the frame's light hardly jumps)
        const c = Math.round(14 + it.lit * 120 * depth + it.rim * 40);
        if (it.hot > 0.05) { const A = rgb(Z.acc), u = Math.min(0.55, it.hot * 0.6); g.fillStyle = `rgba(${Math.round(c + (A[0] - c) * u)},${Math.round(c + (A[1] - c) * u)},${Math.round(c + (A[2] - c) * u)},${0.82 * alpha})`; }
        else g.fillStyle = `rgba(${c},${c},${Math.min(255, c + 6)},${0.82 * alpha})`;
        g.fill(); pts.push(pr);
      }
      // a fine light edge on every face
      g.strokeStyle = `rgba(236,238,242,${0.22 * alpha})`; g.lineWidth = Math.max(0.6, 0.8 * k);
      g.beginPath(); for (const pr of pts) { g.moveTo(pr[0], pr[1]); for (let j = 2; j < pr.length; j += 2) g.lineTo(pr[j], pr[j + 1]); g.closePath(); } g.stroke();
    }
    // the lines, in four depths (nearer brighter): stretched into threads when the form flies apart
    const E = F.e, paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < E.length; i += 2) { const a = E[i], b = E[i + 1], z = (ZZ[a] + ZZ[b]) * 0.5, d = clamp(Math.floor((z + 1.2) / 2.4 * 4), 0, 3); paths[d].moveTo(X[a], Y[a]); paths[d].lineTo(X[b], Y[b]); }
    const AL = [0.95, 0.62, 0.36, 0.18];
    const la = md === 'POINTS' ? 0.16 : 1;
    g.lineWidth = Math.max(0.9, 1.4 * k); for (let d = 0; d < 4; d++) { g.strokeStyle = `rgba(240,242,246,${AL[d] * alpha * la})`; g.stroke(paths[d]); }
    if (o.main) this.pj = { X, Y, ZZ, n, own: F.own, D };
    if (o.wire) return;
    if (md === 'POINTS') {   // the form dissolved into its points: each a dot as large as its part is loud, nearer larger
      const Pq = new Path2D(); for (let i = 0; i < n; i++) { const d = D[F.own[i]], e = d ? d.e : 0, s = Math.max(1, Math.round((1.6 + 4.5 * e + (d && d.j > 0.3 && F.seed[i] < 0.3 ? 4 : 0)) * k * (ZZ[i] < 0 ? 1.25 : 0.8))); Pq.rect(Math.round(X[i] - s / 2), Math.round(Y[i] - s / 2), s, s); }
      g.fillStyle = `rgba(244,245,248,${alpha})`; g.fill(Pq);
    }
    // the vertices of the parts playing now
    const Pp = new Path2D(), Q = new Path2D(); let any = false;
    for (let i = 0; i < n; i++) { const d = D[F.own[i]]; if (!d || !d.on || F.seed[i] > 0.4) continue; const big = d.j > 0.3 && F.seed[i] < 0.25, s = (big ? 6 : 2.6) * k * (ZZ[i] < 0 ? 1.2 : 0.85); (big ? Q : Pp).rect(X[i] - s / 2, Y[i] - s / 2, s, s); any = true; }
    if (any) { g.fillStyle = rgba(Z.acc, 0.9 * alpha); g.fill(Pp); g.fillStyle = rgba('#ffffff', alpha); g.fill(Q); }
    void P;
  }
  /* the data laid over a stretch (after Ryoji Ikeda's way of showing sound as data: white on black, exact and dense).
     back (0): the fine grid, the rulers, the bit matrix; front (1): the stream of numbers, the bands of barcode */
  data(g, sec, f, Z, front, a) {
    for (const L of Z.layers) {
      if (!front && L === 'GRID') this.grid(g, Z, a);
      else if (!front && L === 'RULER') this.ruler(g, sec, f, Z, a);
      else if (!front && L === 'MATRIX') this.matrix(g, sec, f, Z, a);
      else if (front && L === 'STREAM') this.stream(g, sec, f, Z, a);
      else if (front && L === 'CODE') this.code(g, sec, f, Z, a);
    }
  }
  grid(g, Z, a) {
    const k = this.k, W = this.W, H = this.H, s = Math.round(24 * k), cx = Math.round(W / 2), cy = Math.round(H / 2), x0 = cx - Math.floor(cx / s) * s, y0 = cy - Math.floor(cy / s) * s;
    const fine = new Path2D(), major = new Path2D();
    for (let x = x0, i = Math.floor(-cx / s); x <= W; x += s, i++) (i % 5 ? fine : major).rect(x, 0, 1, H);
    for (let y = y0, i = Math.floor(-cy / s); y <= H; y += s, i++) (i % 5 ? fine : major).rect(0, y, W, 1);
    g.fillStyle = `rgba(236,238,242,${0.045 * a})`; g.fill(fine); g.fillStyle = `rgba(236,238,242,${0.12 * a})`; g.fill(major);
    // crosses on the major lines, and their coordinates
    const c = Math.round(4 * k), cr = new Path2D(); g.font = `500 ${Math.round(9 * k)}px ${this.MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = `rgba(236,238,242,${0.38 * a})`;
    for (let x = cx % (s * 5), i = 0; x <= W; x += s * 5, i++) for (let y = cy % (s * 5), j = 0; y <= H; y += s * 5, j++) {
      cr.rect(x - c, y, c * 2 + 1, 1); cr.rect(x, y - c, 1, c * 2 + 1);
      if ((i + j) % 3 === 0) g.fillText(((x - cx) / (s * 5)).toFixed(0) + ',' + ((cy - y) / (s * 5)).toFixed(0), x + Math.round(4 * k), y + Math.round(4 * k));
    }
    g.fillStyle = `rgba(236,238,242,${0.6 * a})`; g.fill(cr);
  }
  ruler(g, sec, f, Z, a) {
    const k = this.k, W = this.W, H = this.H, m = Math.round(16 * k), st = this.tm.step(f), ppb = Math.round(28 * k), tk = new Path2D();
    // the top: the song's 16ths going by (bars long, beats middling), the bar numbers over them
    const now = Math.round(W / 2), first = Math.floor(st - now / ppb) - 1;
    g.font = `500 ${Math.round(10 * k)}px ${this.MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = `rgba(236,238,242,${0.55 * a})`;
    for (let i = first; i < first + W / ppb + 3; i++) { const x = Math.round(now + (i - st) * ppb), bar = i % this.bar === 0, bt = i % 4 === 0, h = Math.round((bar ? 22 : bt ? 12 : 6) * k); tk.rect(x, m, 1, h); if (bar && i >= 0) g.fillText(String(i / this.bar + 1).padStart(3, '0'), x + Math.round(3 * k), m + Math.round(12 * k)); }
    // the sides: a scale in dB, a marker at the mix's level and one at each band's
    const y0 = Math.round(H * 0.18), y1 = Math.round(H * 0.82), lv = d => y0 + (y1 - y0) * clamp(-d / 48, 0, 1);
    for (let d = 0; d <= 48; d += 2) { const y = Math.round(lv(-d)), w = Math.round((d % 12 ? 6 : 16) * k); tk.rect(m, y, w, 1); tk.rect(W - m - w, y, w, 1); if (d % 12 === 0) { g.textAlign = 'left'; g.fillText('-' + String(d).padStart(2, '0'), m + Math.round(20 * k), y - Math.round(5 * k)); g.textAlign = 'right'; g.fillText('-' + String(d).padStart(2, '0'), W - m - Math.round(20 * k), y - Math.round(5 * k)); } }
    tk.rect(now, m, 1, Math.round(30 * k));
    g.fillStyle = `rgba(236,238,242,${0.5 * a})`; g.fill(tk);
    const mk = (x, d, w, c) => { const y = Math.round(lv(d)); g.fillStyle = c; g.fillRect(x, y - 1, w, Math.max(2, Math.round(2 * k))); };
    const db = v => 20 * Math.log10(Math.max(1e-4, v));
    mk(m, db(this.band('all', sec) * 1.4), Math.round(30 * k), rgba(Z.acc, a)); mk(W - m - Math.round(30 * k), db(this.band('lo', sec) * 1.4), Math.round(30 * k), `rgba(244,245,248,${a})`);
    mk(W - m - Math.round(30 * k), db(this.band('hi', sec) * 1.4), Math.round(18 * k), `rgba(244,245,248,${0.6 * a})`);
  }
  matrix(g, sec, f, Z, a) {
    const k = this.k, W = this.W, H = this.H, cs = Math.max(3, Math.round(7 * k)), gap = Math.max(1, Math.round(k)), ps = this.parts, tick = Math.floor(sec * 12);
    // two blocks of bits: a column for each part, lit as it plays (its level the share of ones), changing twelve times a second
    const blocks = [[Math.round(W * 0.06), Math.round(H * 0.62)], [Math.round(W * 0.74), Math.round(H * 0.12)]], cols = 30, rows = 20, P = new Path2D(), Pa = new Path2D();
    blocks.forEach(([bx, by], b) => {
      for (let c = 0; c < cols; c++) { const p = ps.length ? ps[(c + b * 7) % ps.length] : null, e = p ? this.lr(p.id, sec) : 0, d = 0.04 + 0.7 * e;
        for (let r = 0; r < rows; r++) { const h = hash(c * 131 + r, tick, b + Z.si * 3); if (h < d) (h < d * 0.12 ? Pa : P).rect(bx + c * (cs + gap), by + r * (cs + gap), cs, cs); } }
    });
    g.fillStyle = `rgba(236,238,242,${0.55 * a})`; g.fill(P); g.fillStyle = rgba(Z.acc, a); g.fill(Pa);
  }
  stream(g, sec, f, Z, a) {
    // columns of numbers pouring up both edges, at a speed the stretch keeps; a row lights where a drum has just hit
    const k = this.k, W = this.W, H = this.H, rh = Math.max(8, Math.round(13 * k)), sp = (160 + 420 * hash(Z.si, 7, 1)) * k, off = sec * sp, r0 = Math.floor(off / rh), dy = Math.round(off - r0 * rh), n = Math.ceil(H / rh) + 1;
    g.font = `500 ${Math.max(7, Math.round(10 * k))}px ${this.MO}`; g.textBaseline = 'top'; const hx = (x, w) => { let o = ''; for (let i = 0; i < w; i++) o += HEX[Math.floor(hash(x, i, 3) * 16)]; return o; };
    const hitRow = Z.hit > 0.3 ? Math.floor(hash(Z.ts, 7, 2) * n) : -1, cw = Math.round(W * 0.2);
    for (let side = 0; side < 2; side++) {
      const x = side ? W - Math.round(20 * k) : Math.round(20 * k); g.textAlign = side ? 'right' : 'left';
      for (let i = 0; i < n; i++) {
        const r = r0 + i, y = H - (i * rh) - dy - rh, h = hash(r, side, 5), lit = i === hitRow || h < 0.04;
        const txt = side ? (r * 977 >>> 0).toString(16).toUpperCase().padStart(8, '0') + '  ' + (h * 9.999).toFixed(6) + '  ' + hx(r * 3 + side, 8) : hx(r * 7, 8) + ' ' + hx(r * 7 + 1, 8) + '  ' + String(Math.floor(h * 1e6)).padStart(6, '0');
        g.fillStyle = lit ? rgba(Z.acc, a) : `rgba(236,238,242,${(0.18 + 0.3 * hash(r, side, 6)) * a})`; g.fillText(txt, x, y, cw);
      }
    }
  }
  code(g, sec, f, Z, a) {
    // bands of barcode across the frame, sliding one way and the other: each a part (its level the band's height), its
    // notes' pitches the pattern (a new pattern each note)
    const k = this.k, W = this.W, H = this.H, u = Math.max(2, Math.round(3 * k)), ps = this.parts.length ? this.parts : [null], nb = 2 + Math.floor(hash(Z.si, 8, 1) * 2);
    for (let b = 0; b < nb; b++) {
      const p = ps[(b + Z.si) % ps.length], l = p ? this.last(p, f) : null, e = p ? this.lr(p.id, sec) : 0.3, hb = Math.round((10 + 46 * e) * k);
      if (hb < 2) continue;
      const yc = Math.round(H * (0.14 + 0.72 * (nb > 1 ? b / (nb - 1) : 0.5))), y = yc - (hb >> 1), dir = b % 2 ? 1 : -1, spd = (60 + 240 * hash(Z.si, 8, b + 2)) * k, sh = sec * spd * dir, c0 = Math.floor(sh / u), dx = Math.round(sh - c0 * u);
      const key = l ? l.n.p * 7 + l.j : 0, P = new Path2D(); let run = -1;
      const cells = Math.ceil(W / u) + 2;
      for (let c = 0; c <= cells; c++) { const id = c0 + c, on = c < cells && hash(id, key, b * 13 + 1) < 0.45; if (on && run < 0) run = c; else if (!on && run >= 0) { P.rect(run * u - dx, y, (c - run) * u, hb); run = -1; } }
      g.fillStyle = `rgba(244,245,248,${0.92 * a})`; g.fill(P);
      g.font = `500 ${Math.max(7, Math.round(10 * k))}px ${this.MO}`; g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillStyle = `rgba(236,238,242,${0.6 * a})`;
      if (p) g.fillText(p.c.short + '  ' + (l ? noteName(l.n.p) + '  ' + (440 * Math.pow(2, (l.n.p - 69) / 12)).toFixed(3) + ' HZ' : '---') + '  ' + (20 * Math.log10(Math.max(1e-4, e))).toFixed(1) + ' DB', Math.round(24 * k), y - Math.round(3 * k));
    }
  }
  // lines out from a few points of the form to their readouts: the part, where it is, how loud
  callouts(g, sec, f, Z, a) {
    const pj = this.pj; if (!pj || !pj.n) return;
    const k = this.k, W = this.W, H = this.H, nC = 3 + Math.floor(hash(Z.si, 9, 1) * 4), box = Math.round(10 * k), L = new Path2D();
    g.font = `500 ${Math.max(7, Math.round(10 * k))}px ${this.MO}`; g.textBaseline = 'middle';
    for (let c = 0; c < nC; c++) {
      const i = Math.floor(hash(c, Z.si, 31) * pj.n), x = Math.round(pj.X[i]), y = Math.round(pj.Y[i]); if (!(x > 40 * k && x < W - 40 * k && y > 40 * k && y < H - 40 * k)) continue;
      const d = pj.D[pj.own[i]], e = d ? d.e : 0, sd = x < W / 2 ? -1 : 1, lx = Math.round(x + sd * (60 + 80 * hash(c, Z.si, 32)) * k), ly = Math.round(y + (hash(c, Z.si, 33) - 0.5) * 120 * k), lx2 = lx + sd * Math.round(24 * k);
      L.rect(x - box / 2, y - box / 2, box, 1); L.rect(x - box / 2, y + box / 2, box, 1); L.rect(x - box / 2, y - box / 2, 1, box); L.rect(x + box / 2, y - box / 2, 1, box + 1);
      L.moveTo(x + sd * box / 2, y); L.lineTo(lx, ly); L.lineTo(lx2, ly);
      const p = this.parts[pj.own[i]] || this.parts.find(q => q.i === pj.own[i]);
      g.textAlign = sd < 0 ? 'right' : 'left'; g.fillStyle = d && d.on ? rgba(Z.acc, a) : `rgba(236,238,242,${0.7 * a})`;
      g.fillText((p ? p.c.short : 'P' + pj.own[i]) + ' ' + (pj.X[i] / W - 0.5).toFixed(3) + ' ' + (0.5 - pj.Y[i] / H).toFixed(3) + ' ' + pj.ZZ[i].toFixed(3) + '  ' + Math.round(e * 100).toString().padStart(3, '0'), lx2 + sd * Math.round(4 * k), ly);
    }
    g.strokeStyle = `rgba(236,238,242,${0.55 * a})`; g.lineWidth = 1; g.stroke(L);
  }
  // on the moments allowed to flash (some stretches), a large number: the frame, the hit's pitch or the position
  bigRead(g, sec, f, Z) {
    const FL = Z.FL; if (FL.age > 0.6 || hash(Z.si, 10, 1) > 0.55 || this.opt.calm) return;
    const k = this.k, W = this.W, H = this.H, a = 1 - sm((FL.age - 0.3) / 0.3), kind = Math.floor(hash(FL.id, 10, 2) * 3), fs = Math.round(150 * k);
    const txt = kind === 0 ? String(Math.floor(f)).padStart(6, '0') : kind === 1 ? (this.band('all', sec) * 1000).toFixed(2) : this.fmtPos(f).padStart(6, '0');
    g.save(); g.globalAlpha = a; g.font = `700 ${fs}px ${this.MO}`; g.textBaseline = 'alphabetic'; g.textAlign = hash(FL.id, 10, 3) < 0.5 ? 'left' : 'right';
    const x = g.textAlign === 'left' ? Math.round(W * 0.06) : Math.round(W * 0.94), y = Math.round(H * (0.3 + 0.5 * hash(FL.id, 10, 4)));
    g.fillStyle = '#f4f5f8'; g.fillText(txt, x, y);
    g.font = `500 ${Math.round(12 * k)}px ${this.MO}`; g.fillStyle = 'rgba(236,238,242,.7)'; g.fillText(['FRAME', 'LEVEL ×1000', 'BAR.BEAT'][kind], x, y + Math.round(22 * k));
    g.restore();
  }
  // a flash: a band no wider than FLASH_AREA of the frame turned over, only on the moments allowed (at most twice a second)
  flash(g, Z) {
    const FL = Z.FL; if (FL.age > 0.07 || this.opt.calm) return;
    const W = this.W, H = this.H, vert = hash(FL.id, 11, 1) < 0.6, frac = FLASH_AREA * (0.4 + 0.6 * hash(FL.id, 11, 2));
    g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff';
    if (vert) { const w = Math.round(W * frac); g.fillRect(Math.round(hash(FL.id, 11, 3) * (W - w)), 0, w, H); } else { const h = Math.round(H * frac); g.fillRect(0, Math.round(hash(FL.id, 11, 3) * (H - h)), W, h); }
    g.restore();
  }
  // the white stretches: the whole frame turned over, coming in and going out by a wipe across (never a cut)
  polarity(g, Z) {
    const cur = Z.lit, prev = this.light(Z.si - 1); if (!cur && !prev) return;
    const W = this.W, H = this.H, w = cur === prev ? 1 : sm(Z.into / 0.4), e = Math.round(W * w);
    const x0 = cur === prev ? 0 : cur ? 0 : e, x1 = cur === prev ? W : cur ? e : W;
    g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; if (x1 > x0) g.fillRect(x0, 0, x1 - x0, H); g.restore();
    if (cur !== prev && w < 1) { g.fillStyle = '#7f8085'; g.fillRect(e - Math.round(this.k), 0, Math.max(2, Math.round(2 * this.k)), H); }
  }
  hud(g, sec, f, Z) {
    const k = this.k, W = this.W, H = this.H, m = 44 * k, MO = this.MO, a = sm((sec - 2.6) / 1.2);
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    g.strokeStyle = 'rgba(230,232,236,.5)'; g.lineWidth = Math.max(1, 1.2 * k); const c = 22 * k;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * c); g.lineTo(x, y); g.lineTo(x + sx * c, y); g.stroke(); }
    g.font = `500 ${Math.round(15 * k)}px ${MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = 'rgba(230,232,236,.72)';
    const fr = Math.floor(sec * 30), tc = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, Math.floor(sec) % 60, fr % 30].map(x => String(x).padStart(2, '0')).join(':');
    g.fillText(('BIT8YTE ▸ ' + (this.S.name || 'SONG')).toUpperCase(), m + 34 * k, m + 4 * k);
    const S0 = this.secs[Z.S.si]; g.fillStyle = Z.acc; g.fillText(String(Z.S.si + 1).padStart(2, '0') + '.' + (Z.S.j + 1) + ' / ' + String(this.secs.length).padStart(2, '0') + (S0 && S0.name ? '  ' + S0.name.toUpperCase() : ''), m + 34 * k, m + 26 * k);
    g.textAlign = 'right'; g.fillStyle = 'rgba(230,232,236,.72)'; g.fillText(tc, W - m - 34 * k, m + 4 * k);
    g.fillText('BAR ' + this.fmtPos(f).padStart(5, '0'), W - m - 34 * k, m + 26 * k);
    const rows = this.parts.slice(0, 12), lh = 19 * k, y0 = H - m - 34 * k - rows.length * lh;
    g.textAlign = 'left';
    rows.forEach((p, i) => {
      const y = y0 + i * lh, e = this.lr(p.id, sec), n = Math.round(e * 12); g.fillStyle = 'rgba(230,232,236,.55)'; g.fillText(p.c.short.padEnd(5, ' '), m + 34 * k, y);
      for (let c2 = 0; c2 < 12; c2++) { g.fillStyle = c2 < n ? (c2 >= 10 ? Z.acc : 'rgba(236,238,242,.85)') : 'rgba(236,238,242,.12)'; g.fillRect(m + 104 * k + c2 * 10 * k, y + 3 * k, 7 * k, 9 * k); }
      g.fillStyle = 'rgba(230,232,236,.45)'; g.fillText(Math.round(e * 255).toString(16).toUpperCase().padStart(2, '0'), m + 232 * k, y);
    });
    g.textAlign = 'right'; g.fillStyle = 'rgba(230,232,236,.55)';
    g.fillText('FORM ' + String(Z.form.kind + 1).padStart(2, '0') + ' / ' + FORMS[Z.form.kind] + '  ·  ' + MODES[Z.mode], W - m - 34 * k, H - m - 52 * k);
    g.fillText('LO ' + this.band('lo', sec).toFixed(2) + '  MID ' + this.band('mid', sec).toFixed(2) + '  HI ' + this.band('hi', sec).toFixed(2) + '  APART ' + Z.apart.toFixed(2), W - m - 34 * k, H - m - 30 * k);
    g.restore();
  }
  // the title types itself in (each letter a few wrong glyphs first), holds, and breaks up
  titleCard(g, sec) {
    if (sec > 4.2) return;
    const k = this.k, W = this.W, H = this.H, a = sm(sec / 0.3) * (1 - sm((sec - 3.0) / 1.0)); if (a <= 0) return;
    const T = this.title.toUpperCase(), fs = Math.round(clamp(W * 0.86 / Math.max(6, T.length) / 0.78, 30 * k, 96 * k)), sp = Math.round(fs * 0.18);
    g.save(); g.globalAlpha = a; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `700 ${fs}px ${this.MO}`;
    const cw = g.measureText('M').width + sp, x0 = Math.round(W / 2 - (T.length * cw - sp) / 2), y = Math.round(H / 2 + fs * 0.3), fr = Math.floor(sec * 30);
    for (let i = 0; i < T.length; i++) {
      const due = 0.15 + i * 0.045, ch = T[i]; if (sec < due) continue;
      const settled = sec > due + 0.35, wrong = !settled || (sec > 2.9 && hash(fr, i, 61) < (sec - 2.9) * 0.6);
      const c = ch === ' ' ? ' ' : wrong ? GLYPH[Math.floor(hash(fr, i, 62) * GLYPH.length)] : ch;
      g.fillStyle = wrong ? 'rgba(240,242,246,.55)' : '#f1f2f4'; g.fillText(c, x0 + i * cw, y);
    }
    if (this.sub) { g.font = `500 ${Math.round(18 * k)}px ${this.MO}`; g.fillStyle = 'rgba(230,232,236,.6)'; g.textAlign = 'center'; if (sec > 0.9) g.fillText(this.sub.toUpperCase(), W / 2, Math.round(y + fs * 0.75 + 20 * k), W * 0.8); }
    g.fillStyle = '#f1f2f4'; g.fillRect(Math.round(W / 2 - 60 * k), Math.round(y - fs - 34 * k), Math.round(120 * k * sm(sec / 0.8)), Math.max(1, Math.round(2 * k)));
    g.restore();
  }
  // the tear: strips slid sideways, the colours split, blocks moved, streaks smeared, a band turned over
  tear(g, sec, Z) {
    const amt = Z.tear, seed = Z.ts; if (amt < 0.25 || this.opt.noTear) return;
    const k = this.k, W = this.W, H = this.H, sc = this.scratch(); sc.drawImage(g.canvas, 0, 0);
    const src = sc.canvas;   // (every piece is taken from this one copy of the frame: drawing the frame onto itself copies it each time)
    const n = 2 + Math.floor(hash(seed, 1, 1) * 4 + amt * 6);
    for (let i = 0; i < n; i++) { const y = Math.floor(hash(seed, i, 2) * H), h = Math.ceil((3 + hash(seed, i, 3) * 80 * amt) * k), dx = Math.round((hash(seed, i, 4) - 0.5) * W * 0.16 * amt); g.drawImage(src, 0, y, W, h, dx, y, W, h); }
    if (amt > 0.4) {   // blocks moved from one place to another
      const b = 4 + Math.floor(hash(seed, 8, 1) * 8); for (let i = 0; i < b; i++) { const w = Math.round((30 + hash(seed, i, 81) * 160) * k), h = Math.round((16 + hash(seed, i, 82) * 90) * k), sx = Math.floor(hash(seed, i, 83) * (W - w)), sy = Math.floor(hash(seed, i, 84) * (H - h)), dx = Math.floor(hash(seed, i, 85) * (W - w)), dy = Math.floor(hash(seed, i, 86) * (H - h)); g.drawImage(src, sx, sy, w, h, dx, dy, w, h); }
    }
    if (amt > 0.5 && Z.FL.age < 0.07) {   // streaks: one row of pixels pulled down a band (bright: only on the moments allowed to flash)
      const s = 1 + Math.floor(hash(seed, 9, 1) * 4); for (let i = 0; i < s; i++) { const y = Math.floor(hash(seed, i, 91) * H), h = Math.round((20 + hash(seed, i, 92) * 140) * k), x = Math.floor(hash(seed, i, 93) * W * 0.6), w = Math.round(W * (0.2 + hash(seed, i, 94) * 0.6)); g.drawImage(src, x, y, w, 1, x, y, w, h); }
    }
    if (amt > 0.35) {   // a few bands doubled: the frame in them twice, slid apart (in grey: no colour blinks)
      const d = Math.round((6 + 26 * amt * hash(seed, 7, 7)) * k), nb = 1 + Math.floor(hash(seed, 7, 8) * 3);
      for (let i = 0; i < nb; i++) {
        const y = Math.floor(hash(seed, i, 71) * H * 0.85), h = Math.ceil(H * (0.04 + hash(seed, i, 72) * 0.14 * amt));
        g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.fillStyle = '#000'; g.fillRect(0, y, W, h);
        g.globalAlpha = 0.62; g.drawImage(src, 0, y, W, h, d, y, W, h); g.globalCompositeOperation = 'lighter'; g.drawImage(src, 0, y, W, h, -d, y, W, h); g.restore();
      }
    }
    // fine scan lines over the torn frame (faint: the frame's light barely changes)
    if (amt > 0.45) { g.fillStyle = `rgba(0,0,0,${0.1 * amt})`; const st = Math.max(2, Math.round(3 * k)); g.beginPath(); for (let y = 0; y < H; y += st * 2) g.rect(0, y, W, st); g.fill(); }
  }
  scratch2() { if (!this._sc2) { this._sc2 = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(this.W, this.H) : Object.assign(G.document.createElement('canvas'), { width: this.W, height: this.H }); this._sg2 = this._sc2.getContext('2d', { alpha: false }); } return this._sg2; }
}

/* ---------- SIGNAL: black and white data ----------
   Every part a strip: its notes stream past as a barcode (as wide as they are long, a notch at their pitch, cut into
   finer bars inside), and to the right of "now" its sound as a line. Each section lays the frame out its own way: the
   strips alone, the strips under a large trace of the loudest part, or the strips beside a matrix of bits and a stream
   of numbers. A section comes in with a band of barcode sweeping across; a drum hit bursts into bars by "now".
   Readouts in small type: the note, its frequency, the level in dB, the time to the ms. Nothing large flashes. */
const SIG_LAY = ['STRIPS', 'SCOPE', 'SPLIT'];
class Signal extends Base {
  lay(si) { if (this.opt.lay) return this.opt.lay; return si === 0 ? 'STRIPS' : SIG_LAY[[1, 2, 0, 2, 1, 0][(si - 1) % 6]]; }   // (in turn: the large trace, the bits, the strips alone…)
  draw(g, sec) {
    const k = this.k, W = this.W, H = this.H, f = this.at(sec);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const si = this.secAt(f), into = (f - this.secs[si].f) / CS.FPS, L = this.lay(si);
    this.grid(g, sec);
    const top = Math.round(96 * k), bot = Math.round(150 * k), x0 = Math.round(48 * k), x1 = W - Math.round(48 * k);
    let sy0 = top, sx1 = x1; const sy1 = H - bot;
    if (L === 'SCOPE') { sy0 = Math.round(top + (sy1 - top) * 0.46); this.scope(g, sec, f, x0, top, x1, sy0 - Math.round(24 * k), si); }
    if (L === 'SPLIT') { sx1 = Math.round(x0 + (x1 - x0) * 0.6); this.side(g, sec, f, sx1 + Math.round(40 * k), top, x1, sy1, si); }
    const nowX = Math.round(x0 + (sx1 - x0) * 0.74), n = Math.max(1, this.parts.length), gap = Math.round(6 * k);
    const bh = (sy1 - sy0 - gap * (n - 1)) / n;
    // the time scale: a bar and a half across, zoomed in a little in some sections
    const barF = this.tm.at(this.bar) - this.tm.at(0), view = clamp(barF * 1.5, 2.2 * CS.FPS, 5 * CS.FPS) * (hash(si, 51, 2) < 0.3 ? 0.55 : 1), ppf = (nowX - x0) / view;
    this.parts.forEach((p, i) => this.strip(g, p, sec, f, x0, sy0 + i * (bh + gap), nowX, sx1, bh, ppf));
    // now: a hairline down the strips
    g.fillStyle = '#fff'; g.fillRect(nowX, sy0 - Math.round(10 * k), Math.max(1, Math.round(k)), sy1 - sy0 + Math.round(20 * k));
    // every bar: a scan line runs down the strips over the bar, a fading trail behind it, its position read out
    const P = this.pos(f), sy = Math.round(sy0 + (sy1 - sy0) * P.barP), tr = Math.round(60 * k);
    const sg = g.createLinearGradient(0, sy - tr, 0, sy); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,.16)'); g.fillStyle = sg; g.fillRect(x0, Math.max(sy0, sy - tr), sx1 - x0, Math.min(tr, sy - sy0));
    g.fillStyle = '#fff'; g.fillRect(x0 - Math.round(14 * k), sy, sx1 - x0 + Math.round(14 * k), Math.max(1, Math.round(k)));
    g.font = `500 ${Math.max(7, Math.round(10 * k))}px ${this.MO}`; g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillText((P.barP).toFixed(4) + '  Y' + String(sy).padStart(4, '0'), x0 - Math.round(14 * k), sy - Math.round(2 * k));
    this.head(g, sec, f, x0, x1);
    this.foot(g, sec, f, x0, x1, H - bot + 28 * k);
    if (si > 0 && into < 0.7) this.sweep(g, into / 0.7, si);
    this.fades(g, sec);
  }
  // a fine grid over the whole frame, its crossings marked
  grid(g, sec) {
    const k = this.k, W = this.W, H = this.H, s = Math.round(32 * k), P = new Path2D(), C = new Path2D(), c = Math.round(3 * k);
    for (let x = W / 2 % s; x < W; x += s) P.rect(Math.round(x), 0, 1, H);
    for (let y = H / 2 % s; y < H; y += s) P.rect(0, Math.round(y), W, 1);
    for (let x = W / 2 % (s * 4); x < W; x += s * 4) for (let y = H / 2 % (s * 4); y < H; y += s * 4) { C.rect(Math.round(x) - c, Math.round(y), c * 2 + 1, 1); C.rect(Math.round(x), Math.round(y) - c, 1, c * 2 + 1); }
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fill(P); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill(C);
    void sec;
  }
  // a section's start: a band of barcode sweeps across the frame (a quarter of it wide), the section's number riding it
  sweep(g, u, si) {
    const k = this.k, W = this.W, H = this.H, bw = Math.round(W * 0.22), x = Math.round(-bw + (W + bw) * sm(u)), cell = Math.max(2, Math.round(3 * k)), P = new Path2D();
    let run = -1; const n = Math.ceil(bw / cell);
    for (let c = 0; c <= n; c++) { const on = c < n && hash(c, si, 52) < 0.5; if (on && run < 0) run = c; else if (!on && run >= 0) { P.rect(x + run * cell, 0, (c - run) * cell, H); run = -1; } }
    g.fillStyle = '#000'; g.fillRect(x, 0, bw, H); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(P);
    const S = this.secs[si]; g.font = `700 ${Math.round(64 * k)}px ${this.MO}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#000'; const t = String(si + 1).padStart(2, '0') + (S && S.name ? ' ' + S.name.toUpperCase() : ''), tw = Math.ceil(g.measureText(t).width) + Math.round(24 * k);
    g.fillRect(x + bw, Math.round(H / 2 - 44 * k), tw, Math.round(88 * k)); g.fillStyle = '#fff'; g.fillText(t, x + bw + Math.round(12 * k), Math.round(H / 2));
  }
  // the loudest part's sound, large: its trace three times (now, and two echoes a little before), a scale, its readouts
  scope(g, sec, f, x0, y0, x1, y1, si) {
    const k = this.k, mel = this.parts.filter(p => !p.drum), ps = mel.length ? mel : this.parts; if (!ps.length) return;
    let p = ps[0], best = -1; for (const q of ps) { const e = this.lr(q.id, sec) * (1 + 0.1 * hash(q.i, si, 53)); if (e > best) { best = e; p = q; } }
    const h = y1 - y0, cy = Math.round(y0 + h / 2), T = new Path2D();
    for (let i = 0; i <= 40; i++) { const x = Math.round(x0 + (x1 - x0) * i / 40), tall = i % 10 === 0; T.rect(x, cy - Math.round((tall ? 9 : 4) * k), 1, Math.round((tall ? 18 : 8) * k)); }
    for (let i = -4; i <= 4; i++) T.rect(x0, Math.round(cy + i * h / 9), Math.round((i % 2 ? 5 : 12) * k), 1);
    T.rect(x0, cy, x1 - x0, 1); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(T);
    const f2 = this.at(sec);
    [[0.18, 0.06], [0.4, 0.03], [1, 0]].forEach(([al, back]) => { if (this.tracePath(g, p, sec - back, f2 - back * CS.FPS, x0, cy, x1 - x0, h * 0.46, 6, 480)) { g.lineJoin = 'miter'; g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = Math.max(1, Math.round((al === 1 ? 1.6 : 1) * k)); g.stroke(); } });
    const l = this.last(p, f), hz = this.hzOf(p, f);
    g.font = `500 ${Math.round(13 * k)}px ${this.MO}`; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = '#fff';
    g.fillText(p.c.short + '  ' + p.c.chip + '  ' + (l && l.on && hz ? noteName(l.n.p) + '  ' + hz.toFixed(3) + ' HZ  ' + (1000 / hz).toFixed(3) + ' MS' : '---'), x0, y0);
    g.textAlign = 'right'; g.fillText('TRACE ×6  ' + (20 * Math.log10(Math.max(1e-4, this.lv(p.id, sec)))).toFixed(2) + ' DB', x1, y0);
  }
  // beside the strips: every part as a row of bits (the note, its velocity, the time), and a stream of numbers under it
  side(g, sec, f, x0, y0, x1, y1, si) {
    const k = this.k, ps = this.parts, cs = Math.max(3, Math.round(9 * k)), gp = Math.max(1, Math.round(2 * k)), cols = Math.floor((x1 - x0) / (cs + gp)), tick = Math.floor(sec * 15), rows = Math.min(ps.length * 2, Math.floor((y1 - y0) * 0.5 / (cs + gp)));
    const P = new Path2D(), Q = new Path2D();
    for (let r = 0; r < rows; r++) {
      const p = ps[r >> 1], l = this.last(p, f), e = this.lr(p.id, sec), word = l ? ((l.n.p & 127) << 9) | ((Math.round(this.vel(l.n) * 127)) << 2) | (l.j & 3) : 0;
      for (let c = 0; c < cols; c++) {
        const on = c < 16 && r % 2 === 0 ? (word >> (15 - c)) & 1 : hash(c * 97 + r, tick, si) < 0.08 + 0.6 * e * (r % 2 ? 1 : 0.5);
        if (on) (c < 16 && r % 2 === 0 && l && l.on ? Q : P).rect(x0 + c * (cs + gp), y0 + r * (cs + gp), cs, cs);
      }
    }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(P); g.fillStyle = '#fff'; g.fill(Q);
    // the stream
    const rh = Math.max(8, Math.round(15 * k)), ys = y0 + rows * (cs + gp) + Math.round(20 * k), sp = 140 * k, off = sec * sp, r0 = Math.floor(off / rh), dy = Math.round(off - r0 * rh), nr = Math.floor((y1 - ys) / rh);
    g.save(); g.beginPath(); g.rect(x0, ys, x1 - x0, y1 - ys); g.clip();
    g.font = `500 ${Math.max(7, Math.round(11 * k))}px ${this.MO}`; g.textBaseline = 'top'; g.textAlign = 'left';
    for (let i = -1; i <= nr; i++) {
      const r = r0 + i, y = y1 - (i + 1) * rh + dy, h = hash(r, si, 54), hx = (r * 2654435761 >>> 0).toString(16).toUpperCase().padStart(8, '0');
      g.fillStyle = h < 0.06 ? '#fff' : `rgba(255,255,255,${0.2 + 0.35 * hash(r, si, 55)})`;
      g.fillText(String(r).padStart(7, '0') + '  ' + hx + '  ' + (h * 2 - 1).toFixed(6) + '  ' + hx.split('').reverse().join('') + '  ' + (hash(r, si, 56) * 1e4).toFixed(3).padStart(9, '0') + '  ' + ((r * 40503) >>> 0 & 0xffff).toString(2).padStart(16, '0'), x0, y, x1 - x0);
    }
    g.restore();
  }
  strip(g, p, sec, f, x0, y, nowX, x1, bh, ppf) {
    const k = this.k, MO = this.MO, f0 = f - (nowX - x0) / ppf, l = this.last(p, f), e = this.lr(p.id, sec);
    g.save(); g.beginPath(); g.rect(x0, y, nowX - x0, bh); g.clip();
    g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x0, y, nowX - x0, bh);
    const span = Math.max(12, p.hi - p.lo + 2), notch = Math.max(1.5 * k, Math.min(4 * k, bh / span));
    this.each(p, f0, f, n => {
      const xa = nowX + (n.t - f) * ppf, xb = Math.min(nowX, nowX + (n.t + n.d - f) * ppf), w = p.drum ? Math.max(2 * k, Math.min(xb - xa, 5 * k)) : Math.max(1.5 * k, xb - xa - 2 * k), v = this.vel(n);
      const hh = bh * (0.45 + 0.55 * v); g.fillStyle = '#fff'; g.fillRect(xa, y + (bh - hh) / 2, w, hh);
      if (!p.drum) {
        g.fillStyle = '#000'; g.fillRect(xa, y + bh - (n.p - p.lo + 1) / span * bh, w, notch);
        // cut into finer bars: the note's own pattern (its pitch and place), drawn black through it
        const u = Math.max(2, Math.round(3 * k)), m = Math.floor(w / u); if (m > 3) { const B = new Path2D(); for (let c = 1; c < m - 1; c++) if (hash(c, n.p, n.t) < 0.3) B.rect(Math.round(xa + c * u), y + (bh - hh) / 2, Math.max(1, u - 1), hh); g.fill(B); }
      }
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
    if (bh < 34 * k) return this.flash(g, p, l, x0, y, x1, bh, nowX);   // a thin strip: its name only
    const db = e > 1e-4 ? (20 * Math.log10(this.lv(p.id, sec))).toFixed(1) + 'dB' : '-INF';
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.6)';
    const hz = this.hzOf(p, f), what = l && l.on ? (p.drum ? (CS.isDrumK(p.c.kind) ? CS.drumName(p.c.kind, l.n.p) : '#' + String(l.n.p).padStart(2, '0')).toUpperCase() : noteName(l.n.p) + ' ' + hz.toFixed(2) + 'HZ') : '';
    g.fillText([what, db].filter(Boolean).join('  '), x1, y + 2 * k);
    this.flash(g, p, l, x0, y, x1, bh, nowX);
  }
  // a drum hit bursts into bars just behind "now" (a small patch, not the strip: nothing large flashes)
  flash(g, p, l, x0, y, x1, bh, nowX) {
    if (!p.drum || !l || l.age > 0.18) return;
    const k = this.k, a = 1 - l.age / 0.18, w = Math.round((40 + 120 * this.vel(l.n)) * k), u = Math.max(2, Math.round(2 * k)), P = new Path2D();
    for (let c = 0; c * u < w; c++) if (hash(c, l.j, p.i) < 0.45) P.rect(Math.round(nowX - (c + 1) * u - l.age * 300 * k), y, Math.max(1, u - 1), bh);
    g.fillStyle = `rgba(255,255,255,${0.75 * a})`; g.fill(P);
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
    // [12-18 こあ「もうちょっと躍動感のあるエフェクト」] the circle breathes with the low end
    const lo0 = this.band('lo', sec), br = 1 + 0.03 * lo0, cx = W / 2, cy = H * 0.525, R1 = H * 0.43 * br, R0 = H * 0.125 * br, n = Math.max(1, this.ring.length), bw = (R1 - R0) / n;
    this.waves(g, sec, f, cx, cy, R0, R1);
    const sp = this.span, cyc = Math.floor(P.st / sp), hand = P.st, ang = s => -Math.PI / 2 + TAU * (s / sp - Math.floor(s / sp));
    // the guides: a faint circle between rings, the steps round the outside, the bars numbered
    g.lineWidth = Math.max(1, k); g.strokeStyle = 'rgba(160,180,230,.07)';
    for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(cx, cy, R0 + i * bw, 0, TAU); g.stroke(); }
    for (let s = 0; s < sp; s++) { const a = -Math.PI / 2 + TAU * s / sp, b = s % this.bar === 0, q = s % 4 === 0, l = (b ? 18 : q ? 11 : 5) * k; g.strokeStyle = b ? 'rgba(200,215,255,.5)' : q ? 'rgba(200,215,255,.28)' : 'rgba(200,215,255,.12)'; g.lineWidth = (b ? 2 : 1.2) * k; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R1 + 12 * k), cy + Math.sin(a) * (R1 + 12 * k)); g.lineTo(cx + Math.cos(a) * (R1 + 12 * k + l), cy + Math.sin(a) * (R1 + 12 * k + l)); g.stroke(); }
    // the afterglow behind the hand
    const ha = ang(hand); for (let i = 0; i < 14; i++) { const a0 = ha - (i + 1) * 0.045, a1 = ha - i * 0.045; g.fillStyle = `rgba(120,200,255,${0.07 * (1 - i / 14)})`; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R1 + 6 * k, a0, a1); g.closePath(); g.fill(); }
    // the notes, ring by ring: those since the hand last passed, brighter the newer
    this.ring.forEach((p, i) => this.notes(g, p, sec, f, cx, cy, R0 + i * bw, bw, hand, sp, ang));
    this.sparks(g, sec, f, cx, cy, R0, bw, sp, ang);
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
  /* waves out from the middle: one from every drum hit (the strongest drums the widest), and a wide double ring at
     every section; thin lines, so the frame's light hardly changes */
  waves(g, sec, f, cx, cy, R0, R1) {
    const k = this.k, D = this.parts.filter(p => p.drum), T = 0.9;
    g.lineWidth = Math.max(1, Math.round(1.6 * k));
    for (const p of D) this.each(p, f - T * CS.FPS, f, n => {
      const age = (f - n.t) / CS.FPS; if (age < 0 || age > T) return; const u = age / T, r = R0 + (R1 * 1.25 - R0) * (1 - Math.pow(1 - u, 2.2)), v = this.vel(n);
      g.strokeStyle = rgba(this.col[p.id], 0.38 * (1 - u) * v); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    });
    const si = this.secAt(f), age = (f - this.secs[si].f) / CS.FPS;
    if (si > 0 && age < 1.6) for (const d of [0, 0.12]) { const u = clamp((age - d) / 1.6, 0, 1); if (u <= 0) continue; g.strokeStyle = `rgba(220,240,255,${0.5 * (1 - u)})`; g.lineWidth = Math.max(1, Math.round((5 - 4 * u) * k)); g.beginPath(); g.arc(cx, cy, R0 + (Math.hypot(this.W, this.H) * 0.55 - R0) * (1 - Math.pow(1 - u, 3)), 0, TAU); g.stroke(); }
  }
  // sparks thrown out where the hand has just lit a note: a few short streaks each, flying outward and fading
  sparks(g, sec, f, cx, cy, R0, bw, sp, ang) {
    const k = this.k, T = 0.55;
    this.ring.forEach((p, ri) => {
      const r0 = R0 + ri * bw, span = Math.max(1, p.hi - p.lo), col = this.col[p.id], PP = [new Path2D(), new Path2D(), new Path2D()]; let any = false;
      this.each(p, f - T * CS.FPS, f, (n, j) => {
        const age = (f - n.t) / CS.FPS; if (age < 0 || age > T) return; const u = age / T, a0 = ang(p.st[j]), r = p.drum ? r0 + bw / 2 : r0 + bw * (0.18 + 0.64 * (n.p - p.lo) / span), v = this.vel(n), m = 3 + Math.floor(v * 4);
        for (let q = 0; q < m; q++) {
          const da = (hash(j, q, ri) - 0.5) * 0.5, sp2 = (60 + 160 * hash(j, q, ri + 7)) * k * (0.5 + v), d0 = sp2 * u, d1 = sp2 * Math.max(0, u - 0.12), a = a0 + da * 0.3, ox = Math.cos(a0 + da) , oy = Math.sin(a0 + da);
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, P = PP[Math.min(2, Math.floor(u * 3))]; P.moveTo(x + ox * d1, y + oy * d1); P.lineTo(x + ox * d0, y + oy * d0); any = true;
        }
      });
      if (any) { g.lineWidth = Math.max(1, Math.round(1.6 * k)); g.lineCap = 'round'; PP.forEach((P, q) => { g.strokeStyle = rgba(mixc(col, '#ffffff', 0.35), [0.85, 0.5, 0.2][q]); g.stroke(P); }); g.lineCap = 'butt'; }
    });
    void sec; void sp;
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
