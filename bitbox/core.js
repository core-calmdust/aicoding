/* BITBOX ARCADE — the cabinet's core (2026-12-10).
   One screen of 224×256 pixels, one palette, one font, one HUD layout: every game in the cabinet draws through this file,
   so they all share the same look (format: claude/bitbox-spec.md §2). The low-res screen is scaled "sharp-bilinear"
   (nearest to the next whole multiple, then smoothed down) so pixels stay square at any size, then a soft bloom and the
   CSS scanlines go on top.
   Input is read the moment it happens (keys, pads, touch) and latched until the next 60 Hz step, so no press is lost and
   nothing waits for a click event. Each game names one touch layout (pad / drag / tap / swipe / stick2 / lanes).
   A game is a plain object: BB.add({ id, name, ctrl, init(S), step(S, I, E), draw(S, D), icon(D, x, y, t) }).
   Its whole state lives in S (numbers, strings, arrays, plain objects), so a save is JSON.stringify(S). */
(function () {
'use strict';
const W = 224, H = 256;
/* ---------------- palette (BITBOX-32) — sprites and draw calls name colours by one letter ---------------- */
const PAL = {
  z: '#05070d', k: '#0b0e1a', n: '#1b2340', N: '#2c3a6b', g: '#5f6b8f', G: '#9aa6c4', w: '#eef2ff', W: '#ffffff',
  r: '#a3243b', R: '#ef3a4f', p: '#ff8a8a', o: '#f0782d', O: '#ffb35c', y: '#ffd93b', Y: '#fff3b0',
  e: '#1f7a43', E: '#3ccf62', l: '#a8f07a', c: '#1586a8', C: '#3fdcff', a: '#b8f6ff',
  b: '#2b48c8', B: '#5a8cff', i: '#b4caff', v: '#5a2aa0', V: '#9b5cf5', m: '#d9a6ff', q: '#c42a7d', Q: '#ff5cb8',
  t: '#6e4128', T: '#b8804e', s: '#e8b796', d: '#121729',
};
const col = c => PAL[c] || c;

/* ---------------- 5×7 font ---------------- */
const GL = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11111 00010 00100 00010 00001 10001 01110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100', '-': '00000 00000 00000 11111 00000 00000 00000',
  '+': '00000 00100 00100 11111 00100 00100 00000', '/': '00001 00010 00010 00100 01000 01000 10000', "'": '00100 00100 01000 00000 00000 00000 00000',
  '%': '11001 11010 00010 00100 01000 01011 10011', '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000',
  '*': '00000 10101 01110 11111 01110 10101 00000', '=': '00000 00000 11111 00000 11111 00000 00000', '<': '00010 00100 01000 10000 01000 00100 00010',
  '>': '01000 00100 00010 00001 00010 00100 01000', '#': '01010 01010 11111 01010 11111 01010 01010', '×': '00000 10001 01010 00100 01010 10001 00000',
  '♥': '01010 11111 11111 11111 01110 00100 00000', '▶': '01000 01100 01110 01111 01110 01100 01000', '◀': '00010 00110 01110 11110 01110 00110 00010',
  '★': '00100 00100 11111 01110 01110 11011 10001', '_': '00000 00000 00000 00000 00000 00000 11111', '&': '01100 10010 10100 01000 10101 10010 01101',
};
const FONT = {};
for (const ch in GL) FONT[ch] = GL[ch].split(' ').map(r => r.split('').map(Number));
const fontCache = {};
function fontSheet(c) {
  if (fontCache[c]) return fontCache[c];
  const keys = Object.keys(FONT), cv = document.createElement('canvas'); cv.width = keys.length * 6; cv.height = 7;
  const x = cv.getContext('2d'); x.fillStyle = col(c);
  keys.forEach((k, i) => FONT[k].forEach((row, y) => row.forEach((b, dx) => { if (b) x.fillRect(i * 6 + dx, y, 1, 1); })));
  const idx = {}; keys.forEach((k, i) => { idx[k] = i; });
  return (fontCache[c] = { cv, idx });
}

/* ---------------- sprites: rows of palette letters ('.' = clear) ---------------- */
const SPR = {};
function sprite(name, rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const mk = flash => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; x.fillStyle = flash ? (ch === 'k' || ch === 'z' ? PAL.k : '#ffffff') : col(ch); x.fillRect(i, y, 1, 1); } });
    return cv; };
  SPR[name] = { w, h, cv: mk(false), fl: mk(true), mx: null };
}
function sprites(o) { for (const k in o) sprite(k, o[k]); }
function mirror(s) {
  if (s.mx) return s.mx;
  const mk = src => { const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const x = cv.getContext('2d'); x.translate(s.w, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return cv; };
  return (s.mx = { cv: mk(s.cv), fl: mk(s.fl) });
}

/* ---------------- the screen ---------------- */
const lo = document.createElement('canvas'); lo.width = W; lo.height = H;
const g0 = lo.getContext('2d'); g0.imageSmoothingEnabled = false; let g = g0;
let shakeX = 0, shakeY = 0;
const D = {
  W, H, PAL, col,
  get g() { return g; },
  // draw into another canvas for a while (marquee, icons): returns the one to give back
  use(x) { const k = g; g = x || g0; return k; },
  clear(c) { g.fillStyle = col(c || 'z'); g.fillRect(0, 0, W, H); },
  rect(x, y, w, h, c) { g.fillStyle = col(c); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
  frame(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); g.fillStyle = col(c); g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h); },
  px(x, y, c) { g.fillStyle = col(c); g.fillRect(Math.round(x), Math.round(y), 1, 1); },
  // a pixel line (Bresenham), so lines keep the pixel look
  line(x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); g.fillStyle = col(c);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0;
    for (;;) { g.fillRect(x0, y0, 1, 1); if ((x0 === x1 && y0 === y1) || ++n > 600) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } },
  // a filled pixel circle
  disc(cx, cy, r, c) { g.fillStyle = col(c); cx = Math.round(cx); cy = Math.round(cy); r = Math.max(0, Math.round(r));
    for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * .8)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } },
  ring(cx, cy, r, c) { g.fillStyle = col(c); cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r); let x = r, y = 0, e = 1 - r;
    while (x >= y) { [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]].forEach(p => g.fillRect(cx + p[0], cy + p[1], 1, 1)); y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; } } },
  // sprite centred on (x, y); o: { flip, flash, a (alpha), tl (x,y is the top-left) }
  spr(name, x, y, o) { const s = SPR[name]; if (!s) return; o = o || {};
    const src = o.flip ? mirror(s) : s, cv = o.flash ? src.fl : src.cv;
    const px = Math.round(o.tl ? x : x - s.w / 2), py = Math.round(o.tl ? y : y - s.h / 2);
    if (o.a != null && o.a < 1) { g.globalAlpha = Math.max(0, o.a); g.drawImage(cv, px, py); g.globalAlpha = 1; } else g.drawImage(cv, px, py); },
  sw: name => SPR[name] ? SPR[name].w : 0, sh: name => SPR[name] ? SPR[name].h : 0,
  // text: 6 px a letter, 8 px a line. o: { a: 'l'|'c'|'r', s (scale 1-4), sh (shadow colour, default k; false = none) }
  text(str, x, y, c, o) { o = o || {}; str = String(str).toUpperCase(); const s = o.s || 1, wd = D.tw(str, s);
    let px = Math.round(o.a === 'c' ? x - wd / 2 : o.a === 'r' ? x - wd : x); y = Math.round(y);
    if (o.sh !== false) D._text(str, px + s, y + s, o.sh || 'k', s);
    D._text(str, px, y, c || 'w', s); },
  _text(str, x, y, c, s) { const f = fontSheet(c); let cx = x;
    for (const ch of str) { const i = f.idx[ch]; if (i != null) g.drawImage(f.cv, i * 6, 0, 5, 7, cx, y, 5 * s, 7 * s); cx += 6 * s; } },
  tw: (str, s) => Math.max(0, [...String(str)].length * 6 * (s || 1) - (s || 1)),
  num: (n, d) => String(Math.max(0, Math.floor(n))).padStart(d || 6, '0'),
};

/* ---------------- sound: chip voices (pulse 12.5/25/50 %, triangle, saw, noise) ---------------- */
const AU = { ctx: null, master: null, sfxG: null, musG: null, waves: {}, noise: null, on: true, vol: .8 };
function audio() {
  if (AU.ctx) return AU.ctx;
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return null; }
  const c = AU.ctx; AU.master = c.createGain(); AU.master.gain.value = AU.on ? AU.vol : 0;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .12;
  AU.master.connect(comp); comp.connect(c.destination);
  AU.sfxG = c.createGain(); AU.sfxG.gain.value = .9; AU.sfxG.connect(AU.master);
  AU.musG = c.createGain(); AU.musG.gain.value = .55; AU.musG.connect(AU.master);
  const pulse = duty => { const n = 48, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); return c.createPeriodicWave(re, im); };
  AU.waves.p12 = pulse(.125); AU.waves.p25 = pulse(.25); AU.waves.p50 = pulse(.5);
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.noise = nb;
  return c;
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// one note: v = { w: 'p12'|'p25'|'p50'|'tri'|'saw'|'noise', f (Hz) or f:[from, to], d (s), a (gain), at (start), hp/bp (noise filter Hz), vib }
function voice(v, out) {
  const c = AU.ctx; if (!c) return;
  const t = v.at || c.currentTime, d = v.d || .1, a = v.a == null ? .2 : v.a, gn = c.createGain();
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(a, t + Math.min(.006, d * .2));
  if (v.sus) { gn.gain.setValueAtTime(a, t + d * v.sus); }
  gn.gain.exponentialRampToValueAtTime(.0008, t + d);
  gn.connect(out || AU.sfxG);
  let src;
  if (v.w === 'noise') {
    src = c.createBufferSource(); src.buffer = AU.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = v.bp ? 'bandpass' : 'highpass'; f.frequency.value = v.bp || v.hp || 800; if (v.bp) f.Q.value = v.q || 1.2;
    if (v.f2) f.frequency.exponentialRampToValueAtTime(v.f2, t + d);
    src.connect(f); f.connect(gn);
  } else {
    src = c.createOscillator();
    if (v.w === 'tri') src.type = 'triangle'; else if (v.w === 'saw') src.type = 'sawtooth'; else src.setPeriodicWave(AU.waves[v.w] || AU.waves.p50);
    const f0 = Array.isArray(v.f) ? v.f[0] : v.f, f1 = Array.isArray(v.f) ? v.f[1] : null;
    src.frequency.setValueAtTime(f0, t); if (f1) src.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d * (v.slide || 1));
    if (v.arp) v.arp.forEach((m, i) => src.frequency.setValueAtTime(f0 * Math.pow(2, m / 12), t + i * (v.ast || .045)));
    if (v.vib) { const lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = 6; lg.gain.value = f0 * .012 * v.vib; lf.connect(lg); lg.connect(src.frequency); lf.start(t); lf.stop(t + d + .02); }
    src.connect(gn);
  }
  src.start(t); src.stop(t + d + .03);
}
// the cabinet's shared sound effects (games may add their own with BB.sfx({ name: [voices…] }))
const SFX = {
  coin: [{ w: 'p25', f: 988, d: .07, a: .2 }, { w: 'p25', f: 1319, d: .25, a: .2, at: .07 }],
  start: [{ w: 'p25', f: 523, d: .08, a: .2 }, { w: 'p25', f: 659, d: .08, a: .2, at: .08 }, { w: 'p25', f: 784, d: .08, a: .2, at: .16 }, { w: 'p25', f: 1047, d: .3, a: .22, at: .24 }],
  move: [{ w: 'p12', f: 660, d: .04, a: .12 }],
  ok: [{ w: 'p25', f: 880, d: .05, a: .16 }, { w: 'p25', f: 1320, d: .09, a: .16, at: .05 }],
  back: [{ w: 'p25', f: 660, d: .05, a: .14 }, { w: 'p25', f: 440, d: .09, a: .14, at: .05 }],
  pause: [{ w: 'p50', f: 784, d: .06, a: .15 }, { w: 'p50', f: 392, d: .12, a: .15, at: .07 }],
  shot: [{ w: 'p25', f: [1400, 500], d: .07, a: .1 }],
  hit: [{ w: 'noise', hp: 1200, d: .07, a: .25 }, { w: 'p50', f: [300, 120], d: .06, a: .12 }],
  boom: [{ w: 'noise', bp: 900, f2: 120, d: .45, a: .5, q: .7 }, { w: 'tri', f: [160, 40], d: .3, a: .4 }],
  bigboom: [{ w: 'noise', bp: 700, f2: 60, d: .9, a: .6, q: .5 }, { w: 'tri', f: [120, 30], d: .7, a: .5 }],
  pick: [{ w: 'p12', f: 1175, d: .05, a: .14 }, { w: 'p12', f: 1568, d: .1, a: .14, at: .05 }],
  power: [{ w: 'p25', f: 523, d: .5, a: .16, arp: [0, 4, 7, 12, 16, 19, 24], ast: .05 }],
  oneup: [{ w: 'p25', f: 1319, d: .6, a: .18, arp: [0, 3, 7, 12, 7, 12, 15, 24], ast: .06 }],
  die: [{ w: 'p50', f: [880, 60], d: .8, a: .2, slide: .9 }, { w: 'noise', bp: 500, f2: 80, d: .6, a: .3 }],
  over: [{ w: 'tri', f: 392, d: .22, a: .3 }, { w: 'tri', f: 330, d: .22, a: .3, at: .24 }, { w: 'tri', f: 262, d: .22, a: .3, at: .48 }, { w: 'tri', f: 196, d: .7, a: .32, at: .72 }],
  clear: [{ w: 'p25', f: 784, d: .9, a: .18, arp: [0, 4, 7, 12, 4, 7, 12, 16, 7, 12, 16, 19], ast: .07 }],
  blip: [{ w: 'p50', f: 440, d: .04, a: .12 }],
  bounce: [{ w: 'p50', f: 587, d: .05, a: .14 }],
  tick: [{ w: 'noise', hp: 6000, d: .03, a: .12 }],
  jump: [{ w: 'p25', f: [300, 700], d: .12, a: .13 }],
  land: [{ w: 'noise', bp: 300, d: .06, a: .18 }],
  combo: [{ w: 'p12', f: 880, d: .12, a: .14, arp: [0, 7, 12] }],
};
const sfxLast = {};
function sfx(name, o) {
  if (!AU.on || !AU.ctx || AU.ctx.state !== 'running') return;
  const s = SFX[name]; if (!s) return;
  const now = AU.ctx.currentTime;
  if (sfxLast[name] && now - sfxLast[name] < .025) return;   // the same sound twice in one frame is one sound
  sfxLast[name] = now;
  const p = o && o.p ? Math.pow(2, o.p / 12) : 1;   // o.p: transpose in semitones (combo pitch-ups)
  s.forEach(v => voice(Object.assign({}, v, { at: now + (v.at || 0), f: v.f == null ? v.f : Array.isArray(v.f) ? v.f.map(x => x * p) : v.f * p })));
}

/* ---------------- music: a small composer + sequencer ----------------
   A song is { bpm, root (MIDI), scale: [steps], prog: [degree per bar], bass, arp, drum, lead, seed }. compose() writes the
   notes once (lead motifs repeat A A' B A so they stick); the sequencer schedules them a little ahead on the audio clock. */
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
function rngOf(seed) { let s = seed >>> 0 || 1; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function compose(sp) {
  const R = rngOf(sp.seed || 7), sc = SCALES[sp.scale] || SCALES.minor, bars = sp.prog.length, N = bars * 16;
  const deg = (d, oct) => sp.root + 12 * (oct || 0) + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const chord = b => { const d = sp.prog[b % bars]; return [d, d + 2, d + 4]; };
  const ev = { lead: [], arp: [], bass: [], drum: [] };
  // bass
  for (let b = 0; b < bars; b++) { const r = deg(chord(b)[0], -2);
    const pat = { eighth: [0, 2, 4, 6, 8, 10, 12, 14], oct: [0, 2, 4, 6, 8, 10, 12, 14], drive: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], half: [0, 8], walk: [0, 4, 8, 12], synco: [0, 3, 6, 8, 11, 14] }[sp.bass || 'eighth'];
    pat.forEach((s, i) => { let n = r; if (sp.bass === 'oct' && i % 2) n += 12; if (sp.bass === 'walk') n = deg(chord(b)[0] + [0, 2, 4, 2][i], -2);
      ev.bass.push({ s: b * 16 + s, n, d: sp.bass === 'half' ? 7 : sp.bass === 'walk' ? 3.5 : sp.bass === 'drive' ? .8 : 1.6 }); }); }
  // arpeggio
  if (sp.arp && sp.arp !== 'none') for (let b = 0; b < bars; b++) { const ch = chord(b).map(d => deg(d, 0)); const seq = sp.arp === 'up' ? [0, 1, 2, 1] : sp.arp === 'down' ? [2, 1, 0, 1] : [0, 1, 2, 3];
    for (let s = 0; s < 16; s += (sp.arpRate || 2)) { const k = seq[(s / (sp.arpRate || 2)) % 4]; ev.arp.push({ s: b * 16 + s, n: k === 3 ? ch[0] + 12 : ch[k], d: .9 }); } }
  // lead: a one-bar motif per chord, A A' B A over four bars
  if (sp.lead !== false) {
    const dens = sp.dens || .55, motif = () => { const m = []; let s = 0; while (s < 16) { const len = R() < .5 ? 2 : R() < .6 ? 4 : R() < .5 ? 1 : 6; if (R() < dens || s === 0) m.push({ s, len: Math.min(len, 16 - s), dd: [0, 2, 4, 1, 3, 5, 7, -1][(R() * (s === 0 ? 3 : 8)) | 0] }); s += len; } return m; };
    const A = motif(), B = motif(), A2 = A.map((x, i) => i === A.length - 1 ? Object.assign({}, x, { dd: x.dd + 2 }) : x);
    for (let b = 0; b < bars; b++) { const m = [A, A2, B, A][b % 4], root = chord(b)[0];
      m.forEach(x => ev.lead.push({ s: b * 16 + x.s, n: deg(root + x.dd, 1), d: x.len * .9 })); }
  }
  // drums: k kick, s snare, h hat
  const DP = { four: 'k...h...k...h...|..h...h...h...h.|....s.......s...', break: 'k.....k...k.....|h.h.h.h.h.h.h.h.|....s.......s..s', half: 'k...............|h...h...h...h...|........s.......', drive: 'k...k...k...k...|..h...h...h...h.|....s.......s...', none: '', shuffle: 'k.....k.k.......|h..h..h.h..h..h.|....s.......s...' }[sp.drum || 'four'];
  if (DP) { const [kk, hh, ss] = DP.split('|'); for (let b = 0; b < bars; b++) for (let s = 0; s < 16; s++) { if (kk[s] === 'k') ev.drum.push({ s: b * 16 + s, t: 'k' }); if (hh[s] === 'h') ev.drum.push({ s: b * 16 + s, t: 'h' }); if (ss[s] === 's') ev.drum.push({ s: b * 16 + s, t: 's' }); } }
  return { N, ev, spb: 60 / sp.bpm / 4, sp };
}
const MUS = { song: null, t0: 0, step: 0, timer: 0, playing: false, gain: null, pausedAt: 0, rate: 1 };
function musPlayNote(e, kind, at) {
  const s = MUS.song, spb = s.spb, out = MUS.gain, sp = s.sp;
  if (kind === 'drum') {
    if (e.t === 'k') voice({ w: 'tri', f: [150, 45], d: .16, a: .55, at }, out);
    else if (e.t === 's') voice({ w: 'noise', bp: 1800, d: .12, a: .32, q: .8, at }, out);
    else voice({ w: 'noise', hp: 7000, d: .035, a: .12, at }, out);
  } else if (kind === 'bass') voice({ w: 'tri', f: mtof(e.n), d: e.d * spb, a: .42, sus: .7, at }, out);
  else if (kind === 'arp') voice({ w: sp.arpW || 'p12', f: mtof(e.n), d: e.d * spb, a: .07, at }, out);
  else voice({ w: sp.leadW || 'p25', f: mtof(e.n), d: Math.max(.08, e.d * spb), a: .13, sus: .6, vib: e.d > 3 ? 1 : 0, at }, out);
}
function musTick() {
  const c = AU.ctx, s = MUS.song; if (!c || !s || !MUS.playing) return;
  const ahead = c.currentTime + .16;
  while (MUS.t0 + MUS.step * s.spb < ahead) {
    const st = MUS.step % s.N, at = MUS.t0 + MUS.step * s.spb;
    if (at >= c.currentTime - .01) for (const k of ['drum', 'bass', 'arp', 'lead']) { const list = s.byStep[k][st]; if (list) list.forEach(e => musPlayNote(e, k, at)); }
    MUS.step++;
  }
}
function music(sp, fromStep) {
  musStop();
  if (!sp || !audio()) return;
  const s = compose(sp); s.byStep = {};
  for (const k in s.ev) { const arr = []; s.ev[k].forEach(e => { (arr[e.s] = arr[e.s] || []).push(e); }); s.byStep[k] = arr; }
  MUS.song = s; MUS.gain = AU.ctx.createGain(); MUS.gain.gain.value = 1; MUS.gain.connect(AU.musG);
  MUS.step = fromStep || 0; MUS.t0 = AU.ctx.currentTime + .08 - MUS.step * s.spb; MUS.playing = true;
  MUS.timer = setInterval(musTick, 25); musTick();
  return s;
}
function musStop() {
  if (MUS.timer) clearInterval(MUS.timer); MUS.timer = 0; MUS.playing = false;
  if (MUS.gain && AU.ctx) { const gn = MUS.gain, t = AU.ctx.currentTime; try { gn.gain.cancelScheduledValues(t); gn.gain.setValueAtTime(gn.gain.value, t); gn.gain.linearRampToValueAtTime(0, t + .06); } catch (e) {} setTimeout(() => { try { gn.disconnect(); } catch (e) {} }, 400); }
  MUS.gain = null;
}
// the song position in 16th steps, on the audio clock minus the output delay (rhythm games read this)
function musPos() { const c = AU.ctx, s = MUS.song; if (!c || !s || !MUS.playing) return -1; const lat = (c.outputLatency || 0) + (c.baseLatency || 0); return (c.currentTime - lat - MUS.t0) / s.spb; }

/* ---------------- input ---------------- */
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
  KeyZ: 'a', Space: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', ShiftLeft: 'b', KeyC: 'b', Enter: 'start', KeyP: 'pause', Escape: 'esc' };
const DIRS = { u: 0, r: 1, d: 2, l: 3 };
const IN = { held: {}, press: {}, dirs: [], mdx: 0, mdy: 0, tap: null, ptr: { x: W / 2, y: H / 2, down: false, in: false },
  stick: [{ x: 0, y: 0, on: false }, { x: 0, y: 0, on: false }], lanes: [0, 0, 0, 0], lanePress: [0, 0, 0, 0], laneT: [null, null, null, null], touch: false, pad: null, keysOnly: {} };
function pressK(k) { if (!IN.held[k]) IN.press[k] = true; IN.held[k] = true; if (k in DIRS) IN.dirs.push(DIRS[k]); }
function releaseK(k) { IN.held[k] = false; }
// the step's view of the input (what games read)
function frameInput() {
  const pd = IN.padState || {};
  const h = k => !!(IN.held[k] || pd[k]);
  const p = k => !!IN.press[k];
  const I = {
    l: h('l'), r: h('r'), u: h('u'), d: h('d'), a: h('a'), b: h('b'),
    lp: p('l'), rp: p('r'), up: p('u'), dp: p('d'), ap: p('a'), bp: p('b'),
    dirs: IN.dirs.splice(0, 3), mdx: IN.mdx, mdy: IN.mdy, tap: IN.tap, ptr: IN.ptr,
    sx: IN.stick[0].x, sy: IN.stick[0].y, son: IN.stick[0].on, ax: IN.stick[1].x, ay: IN.stick[1].y, aon: IN.stick[1].on,
    lane: IN.lanes.slice(), laneP: IN.lanePress.slice(), laneT: IN.laneT.slice(), touch: IN.touch,
  };
  // gamepad analog sticks
  if (pd.sx != null && (Math.abs(pd.sx) > .2 || Math.abs(pd.sy) > .2)) { I.sx = pd.sx; I.sy = pd.sy; I.son = true; }
  if (pd.ax != null && (Math.hypot(pd.ax, pd.ay) > .35)) { I.ax = pd.ax; I.ay = pd.ay; I.aon = true; }
  // keyboard on a twin-stick game: arrows aim, WASD move (set by the game's ctrl)
  if (IN.twinKeys) { const kx = (IN.keysOnly.KeyD ? 1 : 0) - (IN.keysOnly.KeyA ? 1 : 0), ky = (IN.keysOnly.KeyS ? 1 : 0) - (IN.keysOnly.KeyW ? 1 : 0);
    if (kx || ky) { const m = Math.hypot(kx, ky); I.sx = kx / m; I.sy = ky / m; I.son = true; }
    const ax = (IN.keysOnly.ArrowRight ? 1 : 0) - (IN.keysOnly.ArrowLeft ? 1 : 0), ay = (IN.keysOnly.ArrowDown ? 1 : 0) - (IN.keysOnly.ArrowUp ? 1 : 0);
    if (ax || ay) { const m = Math.hypot(ax, ay); I.ax = ax / m; I.ay = ay / m; I.aon = true; } }
  else if (!I.son && (I.l || I.r || I.u || I.d)) { const kx = (I.r ? 1 : 0) - (I.l ? 1 : 0), ky = (I.d ? 1 : 0) - (I.u ? 1 : 0); if (kx || ky) { const m = Math.hypot(kx, ky); I.sx = kx / m; I.sy = ky / m; I.son = true; } }
  IN.press = {}; IN.mdx = 0; IN.mdy = 0; IN.tap = null; IN.lanePress = [0, 0, 0, 0]; IN.laneT = [null, null, null, null];
  return I;
}
function clearInput() { IN.held = {}; IN.press = {}; IN.dirs = []; IN.mdx = IN.mdy = 0; IN.tap = null; IN.lanes = [0, 0, 0, 0]; IN.lanePress = [0, 0, 0, 0]; IN.stick.forEach(s => { s.on = false; s.x = s.y = 0; }); IN.keysOnly = {}; }

/* ---------------- effects (not saved: particles, floating text, shake, flash, banners) ---------------- */
let FX = { parts: [], pops: [], shake: 0, flash: null, flashT: 0, banner: null };
const E = {
  sfx, music,
  shake(n) { FX.shake = Math.max(FX.shake, n); if (n >= 4) buzz(n >= 8 ? 40 : 18); },
  flash(c, n) { FX.flash = c; FX.flashT = n || 6; },
  burst(x, y, c, n, sp, life, o) { o = o || {}; for (let i = 0; i < (n || 10) && FX.parts.length < 600; i++) { const a = Math.random() * Math.PI * 2, v = (sp || 1.5) * (.3 + Math.random() * .9);
    FX.parts.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0), t: 0, life: (life || 24) * (.6 + Math.random() * .6), c: Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c, gr: o.gr || 0, sz: o.sz || (Math.random() < .3 ? 2 : 1) }); } },
  pop(x, y, text, c) { FX.pops.push({ x, y, text: String(text), c: c || 'Y', t: 0 }); if (FX.pops.length > 24) FX.pops.shift(); },
  banner(text, n, c, sub) { FX.banner = { text, t: 0, n: n || 90, c: c || 'Y', sub }; },
  buzz: ms => buzz(ms),
};
function buzz(ms) { if (SET.vib && IN.touch && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
function fxStep() {
  for (const p of FX.parts) { p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy = p.vy * .96 + p.gr; p.t++; }
  FX.parts = FX.parts.filter(p => p.t < p.life);
  for (const p of FX.pops) { p.t++; p.y -= p.t < 20 ? .5 : .15; }
  FX.pops = FX.pops.filter(p => p.t < 50);
  if (FX.shake > 0) { FX.shake *= .86; if (FX.shake < .4) FX.shake = 0; }
  if (FX.flashT > 0) FX.flashT--;
  if (FX.banner && ++FX.banner.t > FX.banner.n) FX.banner = null;
}
function fxDraw() {
  for (const p of FX.parts) { const k = 1 - p.t / p.life; if (k < .25 && (p.t & 1)) continue; D.rect(p.x, p.y, p.sz, p.sz, p.c); }
  for (const p of FX.pops) { if (p.t > 38 && (p.t & 2)) continue; D.text(p.text, p.x, p.y, p.c, { a: 'c' }); }
  if (FX.banner) { const b = FX.banner, k = Math.min(1, b.t / 8), y = 112;
    D.g.globalAlpha = .78 * k; D.rect(0, y - 4, W, b.sub ? 34 : 24, 'k'); D.g.globalAlpha = 1;
    const wx = Math.round((1 - k) * 60);
    D.rect(0, y - 4, W, 1, b.c); D.rect(0, y + (b.sub ? 29 : 19), W, 1, b.c);
    D.text(b.text, W / 2 - wx, y + 1, b.c, { a: 'c', s: 2 }); if (b.sub) D.text(b.sub, W / 2 + wx, y + 19, 'w', { a: 'c' }); }
  if (FX.flashT > 0) { D.g.globalAlpha = Math.min(.55, FX.flashT / 10); D.clear(FX.flash); D.g.globalAlpha = 1; }
}

/* ---------------- settings & records ---------------- */
const SK = 'bitbox-v1';
let SET = { snd: true, crt: true, vib: true, lang: null };
let REC = {};   // per game: { hi, plays, best: [{ s, d }…5], stage }
function loadAll() { try { const d = JSON.parse(localStorage.getItem(SK) || '{}'); if (d.set) Object.assign(SET, d.set); if (d.rec) REC = d.rec; } catch (e) {} }
function saveAll() { try { localStorage.setItem(SK, JSON.stringify({ set: SET, rec: REC })); } catch (e) {} }
const rec = id => REC[id] || (REC[id] = { hi: 0, plays: 0, best: [] });

/* ---------------- the games ---------------- */
const GAMES = [];
function add(gm) { GAMES.push(gm); if (gm.sprites) sprites(gm.sprites); if (gm.sfx) Object.assign(SFX, gm.sfx); }
// a seeded random number in S (so a saved game goes on with the same luck)
function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) >>> 0; let t = S.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (S, n) => (rnd(S) * n) | 0;
// the shared HUD: SCORE (left) · HI (centre) · the game's own right corner; a lives row at the bottom
function hud(S, o) {
  o = o || {};
  D.text('1UP', 4, 2, 'R', { sh: false }); D.text(D.num(S.score), 24, 2, 'w');
  // HI sits in the middle, but steps left when the right-hand label is long (song names etc.)
  const hx = o.right ? Math.min(110, W - 10 - D.tw(o.right) - 50) : 110;
  D.text('HI', hx, 2, 'C', { sh: false }); D.text(D.num(Math.max(S.score, S.hi || 0)), hx + 14, 2, 'w');
  if (o.right) D.text(o.right, W - 4, 2, o.rc || 'Y', { a: 'r' });
  if (o.lives != null) { for (let i = 0; i < Math.min(8, o.lives); i++) { if (o.life) D.spr(o.life, 8 + i * 10, H - 6); else D.text('♥', 4 + i * 8, H - 9, 'R'); } }
  if (o.stage != null) D.text((o.sl || 'STAGE') + ' ' + o.stage, W - 4, H - 9, 'G', { a: 'r' });
  if (o.mult > 1) D.text('×' + o.mult, W / 2, H - 9, o.mc || 'O', { a: 'c' });
}
window.BB = { W, H, PAL, D, E, add, GAMES, sprite, sprites, rnd, ri, hud, sfx, SFX, music, musStop, musPos, audio, mtof, voice, compose, rngOf, IN, SET, REC, rec, saveAll, loadAll, clearInput, frameInput, fxStep, fxDraw, FX: () => FX, resetFX() { FX = { parts: [], pops: [], shake: 0, flash: null, flashT: 0, banner: null }; }, pressK, releaseK, KEYMAP, DIRS, AU, MUS, buzz,
  shakeOff: () => [FX.shake ? Math.round((Math.random() * 2 - 1) * FX.shake) : 0, FX.shake ? Math.round((Math.random() * 2 - 1) * FX.shake) : 0], lo };
})();
