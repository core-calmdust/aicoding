/* PENGUIN SLIDER — the five courses down the ice canyon (claude/bitbox-penguin-spec.md §3): the run through each (turns,
   the fall of the slope, the width of the canyon floor, the walls, the cavern's roof), the ground under it, the gaps of the
   crevasses and what lies on it.
   The run is a strip of segments, 1 world unit long each (1 unit = 2 m). A segment has a turn (heading change), a ground
   height (falling: it is downhill), a half width (the canyon walls stand at ±BW), a wall height, a roof height (0: open
   sky), a ground kind and its zones across (a crevasse's gap, a patch of blue ice or deep powder at one side). The ground
   is a texture in run space (16 texels a unit across, 16 rows a segment along), so the slide grooves and the ice always
   follow the run. Everything else is a sprite standing at (segment, x across): rocks, pines, seals, fish, flags, gates.
   Each course is built the same way every time (seeded): a run is learnt, as on an arcade board. */
(function () {
'use strict';
const A = window.PenguinArt, { BP, P, pack, mix, rndOf, H } = A;
const TPU = 16, TW = 1280, TH = 256;          // ground: texels per unit; 1280×256 = ±40 units across, 16 segments along
const WTW = 512, WTH = 512;                   // walls: 32 units along, 32 units up

/* ---------------- the courses ---------------- */
// sky: the panorama (sky.js); grade: the light (art.js GRADE); fog: the colour far off and how near it starts (FOG units);
// av: the avalanche — gap0 (units behind at the start), v (its speed a frame), band (the gap it hangs back to);
// len: the run's length in segments. The words are arcade English on every screen.
const STAGES = [
  { key: 'summit', name: 'SNOWCAP SUMMIT', sub: 'THE MORNING RUN', sky: 'day', fog: '#cfe2f8', FOG: 330, len: 1640, wall: 'snowice', av: { gap0: 52, v: 0.300, band: 36 } },
  { key: 'cavern', name: 'CRYSTAL CAVERN', sub: 'INTO THE GLACIER', sky: 'cave', fog: '#0a2244', FOG: 150, len: 1720, wall: 'crystal', av: { gap0: 50, v: 0.312, band: 35 } },
  { key: 'gorge', name: 'AURORA GORGE', sub: 'BRIDGES IN THE NIGHT', sky: 'aurora', fog: '#0d1b3c', FOG: 230, len: 1820, wall: 'rock', av: { gap0: 46, v: 0.322, band: 31 } },
  { key: 'pass', name: 'BLIZZARD PASS', sub: 'WHITE OUT', sky: 'storm', fog: '#c2ccda', FOG: 120, len: 1880, wall: 'snowice', av: { gap0: 42, v: 0.330, band: 28 } },
  { key: 'falls', name: 'GLACIER FALLS', sub: 'JUMP FOR THE SEA', sky: 'sunset', fog: '#f0a882', FOG: 300, len: 1960, wall: 'serac', av: { gap0: 42, v: 0.340, band: 26 } },
];
const TRAIN = { key: 'train', name: 'PRACTICE SLOPE', sub: 'SLIDING SCHOOL', sky: 'day', fog: '#cfe2f8', FOG: 300, len: 560, wall: 'snowice', loop: true, si: 5 };
const KINDS = ['snow', 'ice', 'powder', 'cave', 'ramp', 'sea', 'bridge', 'start', 'storm', 'dusk'];
const KI = {}; KINDS.forEach((k, i) => KI[k] = i);

/* ---------------- ground textures (run space) ---------------- */
function texFrom(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, TW, TH).data, t = new Uint32Array(TW * TH);
  for (let i = 0; i < TW * TH; i++) {
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3];
    // a texel painted with alpha 250..254 is a glint (render.js makes it sparkle in the light)
    t[i] = ((a >= 250 && a < 255 ? 254 : 255) << 24 | b << 16 | gg << 8 | r) >>> 0;
  }
  const lv = [{ d: t, w: TW, h: TH }];
  let p = lv[0];
  while (p.w > 40) {
    const w = p.w >> 1, h = p.h >> 1, q = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = p.d[(y * 2) * p.w + x * 2], b = p.d[(y * 2) * p.w + x * 2 + 1], c2 = p.d[(y * 2 + 1) * p.w + x * 2], e = p.d[(y * 2 + 1) * p.w + x * 2 + 1];
      const R = ((a & 255) + (b & 255) + (c2 & 255) + (e & 255)) >> 2, G = (((a >>> 8) & 255) + ((b >>> 8) & 255) + ((c2 >>> 8) & 255) + ((e >>> 8) & 255)) >> 2, B = (((a >>> 16) & 255) + ((b >>> 16) & 255) + ((c2 >>> 16) & 255) + ((e >>> 16) & 255)) >> 2;
      const gl = (a >>> 24) === 254 || (e >>> 24) === 254;
      q[y * w + x] = ((gl ? 254 : 255) << 24 | B << 16 | G << 8 | R) >>> 0;
    }
    lv.push(p = { d: q, w, h });
  }
  return lv;
}
const X = u => TW / 2 + u * TPU;
// a glint: a texel set with alpha 252 (kept as a marker through the canvas)
function glint(g, x, y, c) { g.fillStyle = c || BP.white; g.globalAlpha = 252 / 255; g.fillRect(x | 0, y | 0, 1, 1); g.globalAlpha = 1; }
// wrap a drawing along (the texture repeats every 256 rows)
function wrapY(g, y, r, fn) { fn(0); if (y - r < 0) fn(TH); if (y + r > TH) fn(-TH); }
function noiseFill(g, x0, x1, rnd, cols, n, w, h) { for (let i = 0; i < n; i++) { g.fillStyle = BP[cols[(rnd() * cols.length) | 0]]; g.fillRect(x0 + rnd() * (x1 - x0), rnd() * TH, w || 1, h || 1); } }
// soft snow: a base, long drifts along the run (sastrugi), soft dimples, glints of sun
function snowBase(g, rnd, base, lo, hi, glints) {
  g.fillStyle = BP[base]; g.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 520; i++) {
    const x = rnd() * TW, y = rnd() * TH, w = 3 + rnd() * 9, h = 10 + rnd() * 34, c = rnd() < 0.5 ? lo : hi;
    wrapY(g, y, h, o => { g.fillStyle = BP[c]; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(x, y + o, w, h, (rnd() - 0.5) * 0.2, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; });
  }
  // wind ripples across: thin arcs
  for (let i = 0; i < 260; i++) { const x = rnd() * TW, y = rnd() * TH, w = 8 + rnd() * 18; g.fillStyle = BP[lo]; g.fillRect(x, y, w, 1); g.fillStyle = BP[hi]; g.fillRect(x + 1, y - 1, w - 2, 1); }
  for (let i = 0; i < (glints || 900); i++) glint(g, rnd() * TW, rnd() * TH, rnd() < 0.3 ? BP.ic6 : BP.white);
}
// the grooves other sliders left: two pairs of shallow ruts wandering down the middle
function grooves(g, rnd, col, hi) {
  for (const [u0, amp, ph] of [[-2.4, 0.8, 0], [-1.6, 0.8, 0.2], [1.8, 1.1, 1.7], [2.6, 1.1, 1.9], [0.3, 0.5, 3.1]]) {
    for (let y = 0; y < TH; y++) {
      const u = u0 + Math.sin((y / TH) * Math.PI * 2 + ph) * amp;
      g.fillStyle = BP[col]; g.fillRect(X(u) - 2, y, 3, 1); g.fillStyle = BP[hi]; g.fillRect(X(u) + 1, y, 1, 1);
    }
  }
}
const PAINT = {
  snow(g, rnd) { snowBase(g, rnd, 'sn4', 'sn3', 'sn5', 1000); grooves(g, rnd, 'sn3', 'sn5'); },
  dusk(g, rnd) { snowBase(g, rnd, 'sn4', 'sn3', 'sn5', 1200); grooves(g, rnd, 'sn3', 'sn5'); },
  storm(g, rnd) {
    snowBase(g, rnd, 'sn4', 'sn3', 'sn5', 400);
    // drifts piled diagonally by the wind
    for (let i = 0; i < 70; i++) { const x = rnd() * TW, y = rnd() * TH; wrapY(g, y, 40, o => { g.fillStyle = BP.sn5; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x, y + o, 40 + rnd() * 50, 9, -0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.sn3; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x + 6, y + o + 5, 36, 4, -0.5, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }); }
  },
  // polished blue ice: cracks, trapped bubbles, the sky's sheen in long streaks
  ice(g, rnd) {
    const lg = g.createLinearGradient(0, 0, TW, 0); lg.addColorStop(0, BP.ic3); lg.addColorStop(0.5, BP.ic4); lg.addColorStop(1, BP.ic3);
    g.fillStyle = lg; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 160; i++) { const x = rnd() * TW, y = rnd() * TH; wrapY(g, y, 40, o => { g.fillStyle = BP.ic5; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x, y + o, 2 + rnd() * 4, 16 + rnd() * 30, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }); }
    for (let i = 0; i < 60; i++) {   // cracks
      let x = rnd() * TW, y = rnd() * TH; g.strokeStyle = rnd() < 0.5 ? BP.ic6 : BP.ic2; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.5) * 20; g.lineTo(x, y); } g.stroke();
    }
    for (let i = 0; i < 400; i++) { g.fillStyle = rnd() < 0.5 ? BP.ic6 : BP.ic5; g.fillRect(rnd() * TW, rnd() * TH, 1 + (rnd() < 0.2 ? 1 : 0), 1); }
    for (let i = 0; i < 700; i++) glint(g, rnd() * TW, rnd() * TH, BP.white);
  },
  // deep powder: soft lumps with blue holes
  powder(g, rnd) {
    g.fillStyle = BP.sn5; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 900; i++) { const x = rnd() * TW, y = rnd() * TH, r = 4 + rnd() * 10; wrapY(g, y, r, o => { g.fillStyle = BP.sn3; g.beginPath(); g.ellipse(x + 2, y + o + 2, r, r * 0.6, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = BP.sn5; g.beginPath(); g.ellipse(x, y + o, r, r * 0.6, 0, 0, Math.PI * 2); g.fill(); }); }
    for (let i = 0; i < 200; i++) { g.fillStyle = BP.sn2; g.fillRect(rnd() * TW, rnd() * TH, 2, 1); }
    for (let i = 0; i < 1400; i++) glint(g, rnd() * TW, rnd() * TH, BP.white);
  },
  // the cavern floor: dark blue ice, crystal light caught in it, frost
  cave(g, rnd) {
    const lg = g.createLinearGradient(0, 0, TW, 0); lg.addColorStop(0, BP.ic1); lg.addColorStop(0.5, BP.ic2); lg.addColorStop(1, BP.ic1);
    g.fillStyle = lg; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 120; i++) { const x = rnd() * TW, y = rnd() * TH; wrapY(g, y, 50, o => { g.fillStyle = rnd() < 0.5 ? BP.ic3 : BP.ln1; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(x, y + o, 2 + rnd() * 3, 20 + rnd() * 30, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }); }
    for (let i = 0; i < 70; i++) { let x = rnd() * TW, y = rnd() * TH; g.strokeStyle = BP.ic4; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 26; y += (rnd() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.6 ? BP.ic3 : BP.ic5; g.fillRect(rnd() * TW, rnd() * TH, 1, 1); }
    grooves(g, rnd, 'ic1', 'ic4');
    for (let i = 0; i < 600; i++) glint(g, rnd() * TW, rnd() * TH, rnd() < 0.5 ? BP.ln2 : BP.ic6);
  },
  // a kicker: packed snow, a blue lip line, chevrons marking the take-off
  ramp(g, rnd) {
    snowBase(g, rnd, 'sn3', 'sn2', 'sn4', 600);
    for (let y = 0; y < TH; y += 32) for (let u = -8; u <= 8; u += 4) { g.fillStyle = BP.or1; g.beginPath(); g.moveTo(X(u - 1.4), y + 20); g.lineTo(X(u), y + 6); g.lineTo(X(u + 1.4), y + 20); g.lineTo(X(u + 0.8), y + 22); g.lineTo(X(u), y + 13); g.lineTo(X(u - 0.8), y + 22); g.closePath(); g.fill(); }
    for (let y = 0; y < TH; y += 64) { g.fillStyle = BP.ic3; g.fillRect(0, y, TW, 3); g.fillStyle = BP.ic5; g.fillRect(0, y + 3, TW, 1); }
  },
  // the sea under the final jump
  sea(g, rnd) {
    const lg = g.createLinearGradient(0, 0, TW, 0); lg.addColorStop(0, BP.sea0); lg.addColorStop(0.5, BP.sea1); lg.addColorStop(1, BP.sea0);
    g.fillStyle = lg; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.6 ? BP.sea2 : BP.sea3; g.fillRect(rnd() * TW, rnd() * TH, 6 + rnd() * 20, 1); }
    for (let y = 0; y < TH; y += 2) { const w = 8 + rnd() * 30; g.fillStyle = rnd() < 0.4 ? BP.ss4 : BP.ss3; g.fillRect(X(0) - w / 2 + (rnd() - 0.5) * 60, y, w, 1); }
    for (let i = 0; i < 1500; i++) glint(g, rnd() * TW, rnd() * TH, BP.ss5);
  },
  // an ice bridge: packed snow on top, its blue edges
  bridge(g, rnd) {
    snowBase(g, rnd, 'sn3', 'sn2', 'sn4', 500);
    for (const sd of [-1, 1]) { g.fillStyle = BP.ic3; g.fillRect(sd < 0 ? X(-2.0) : X(1.75), 0, 0.25 * TPU, TH); g.fillStyle = BP.ic5; g.fillRect(sd < 0 ? X(-1.78) : X(1.72), 0, 1, TH); }
    for (let i = 0; i < 40; i++) { const y = rnd() * TH, u = (rnd() - 0.5) * 3; g.fillStyle = BP.sn2; g.fillRect(X(u), y, 6, 1); }
  },
  // the start: a painted line and the colony's banner stripes
  start(g, rnd) {
    snowBase(g, rnd, 'sn4', 'sn3', 'sn5', 600);
    for (let y = 96; y < 128; y += 8) for (let x = X(-12); x < X(12); x += 8) { g.fillStyle = (((x - X(-12)) / 8 + (y - 96) / 8) & 1) ? BP.ink2 : BP.white; g.fillRect(x, y, 8, 8); }
    g.fillStyle = BP.rd2; g.fillRect(X(-12), 88, 24 * TPU, 4); g.fillRect(X(-12), 132, 24 * TPU, 4);
  },
};
const TEXC = {};
function textures(tk) {
  const out = [];
  for (const k of tk.kinds) {
    const key = k + '|' + tk.si;
    if (!TEXC[key]) {
      const c = BB.cv(TW, TH), g = c.getContext('2d'), rnd = rndOf(77 + KI[k] * 131);
      PAINT[k](g, rnd);
      const lv = texFrom(c), G = A.gradeOf(tk.si);
      for (const l of lv) for (let i = 0; i < l.d.length; i++) { const v = l.d[i], a = v >>> 24; l.d[i] = ((a << 24) | (A.gradeWord(v | 0xff000000, G) & 0xffffff)) >>> 0; }
      TEXC[key] = lv;
    }
    out[KI[k]] = TEXC[key];
  }
  return out;
}
function dropTextures(si) { for (const k in TEXC) if (!k.endsWith('|' + si)) delete TEXC[k]; }

/* ---------------- wall textures (32 units along × 32 up; v = 0 at the ground) ---------------- */
const WPAINT = {
  // layered glacier ice with snow bands, fractures, the sun's sheen
  snowice(g, rnd) {
    let y = WTH;
    const bands = ['ic3', 'sn3', 'ic4', 'ic2', 'sn2', 'ic3', 'ic5', 'sn3', 'ic3', 'ic2', 'sn4', 'ic4'];
    let k = 0;
    while (y > 0) {
      const h = 18 + rnd() * 46, c = bands[k++ % bands.length];
      g.fillStyle = BP[c]; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= WTW; x += 16) g.lineTo(x, y - h + Math.sin(x * 0.02 + k) * 6 + (rnd() - 0.5) * 4);
      g.lineTo(WTW, y); g.closePath(); g.fill(); y -= h * 0.8;
    }
    for (let i = 0; i < 46; i++) { let x = rnd() * WTW, y2 = rnd() * WTH; g.strokeStyle = rnd() < 0.5 ? BP.ic1 : BP.ic6; g.lineWidth = 1 + (rnd() < 0.3 ? 1 : 0); g.beginPath(); g.moveTo(x, y2); for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 10; y2 += 8 + rnd() * 16; g.lineTo(x, y2); } g.stroke(); }
    for (let i = 0; i < 70; i++) { g.fillStyle = BP.ic6; g.globalAlpha = 0.5; g.fillRect(rnd() * WTW, rnd() * WTH, 1, 10 + rnd() * 30); g.globalAlpha = 1; }
    for (let i = 0; i < 500; i++) glint(g, rnd() * WTW, rnd() * WTH, BP.white);
    // the snow piled at the foot
    g.fillStyle = BP.sn4; g.beginPath(); g.moveTo(0, WTH); for (let x = 0; x <= WTW; x += 8) g.lineTo(x, WTH - 14 - Math.sin(x * 0.05) * 5 - rnd() * 3); g.lineTo(WTW, WTH); g.closePath(); g.fill();
  },
  // dark rock with snow ledges and frozen seeps (the aurora gorge)
  rock(g, rnd) {
    g.fillStyle = BP.rk2; g.fillRect(0, 0, WTW, WTH);
    for (let i = 0; i < 160; i++) { const x = rnd() * WTW, y = rnd() * WTH, w = 20 + rnd() * 50, h = 14 + rnd() * 30; g.fillStyle = BP[['rk1', 'rk2', 'rk3', 'rk3', 'rk4'][(rnd() * 5) | 0]]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + rnd() * 6); g.lineTo(x + w - 4, y + h); g.lineTo(x + 3, y + h - rnd() * 6); g.closePath(); g.fill(); g.fillStyle = BP.rk4; g.fillRect(x + 2, y + 1, w - 6, 2); g.fillStyle = BP.rk0; g.fillRect(x + 3, y + h - 2, w - 8, 2); }
    for (let y = 30; y < WTH; y += 40 + rnd() * 30) { g.fillStyle = BP.sn3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= WTW; x += 10) g.lineTo(x, y - 3 - rnd() * 4); for (let x = WTW; x >= 0; x -= 10) g.lineTo(x, y + 2 + rnd() * 2); g.closePath(); g.fill(); g.fillStyle = BP.sn5; g.fillRect(0, y - 4, WTW, 1); }
    for (let i = 0; i < 26; i++) { const x = rnd() * WTW, y = rnd() * WTH * 0.8, h = 20 + rnd() * 60; g.fillStyle = BP.ic4; g.globalAlpha = 0.8; g.fillRect(x, y, 3 + rnd() * 3, h); g.fillStyle = BP.ic6; g.fillRect(x, y, 1, h); g.globalAlpha = 1; }
    for (let i = 0; i < 200; i++) glint(g, rnd() * WTW, rnd() * WTH, BP.ic6);
    g.fillStyle = BP.sn3; g.beginPath(); g.moveTo(0, WTH); for (let x = 0; x <= WTW; x += 8) g.lineTo(x, WTH - 10 - rnd() * 6); g.lineTo(WTW, WTH); g.closePath(); g.fill();
  },
  // the cavern: deep ice with shards of crystal grown into it
  crystal(g, rnd) {
    const lg = g.createLinearGradient(0, 0, 0, WTH); lg.addColorStop(0, BP.ic0); lg.addColorStop(0.6, BP.ic1); lg.addColorStop(1, BP.ic2);
    g.fillStyle = lg; g.fillRect(0, 0, WTW, WTH);
    for (let i = 0; i < 90; i++) { const x = rnd() * WTW, y = rnd() * WTH; g.fillStyle = BP.ic2; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x, y, 10 + rnd() * 30, 30 + rnd() * 50, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
    for (let i = 0; i < 60; i++) {   // shards: a long hexagonal prism, lit edge, dark edge
      const x = rnd() * WTW, y = 40 + rnd() * (WTH - 60), l = 14 + rnd() * 34, w = 4 + rnd() * 6, a = -Math.PI / 2 + (rnd() - 0.5) * 1.2;
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa * w, py = ca * w, ex = x + ca * l, ey = y + sa * l;
      g.fillStyle = BP.ln1; g.beginPath(); g.moveTo(x + px, y + py); g.lineTo(ex + px * 0.6, ey + py * 0.6); g.lineTo(ex + ca * w, ey + sa * w); g.lineTo(ex - px * 0.6, ey - py * 0.6); g.lineTo(x - px, y - py); g.closePath(); g.fill();
      g.fillStyle = BP.ln2; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.lineTo(ex + ca * w, ey + sa * w); g.lineTo(ex + px * 0.6, ey + py * 0.6); g.lineTo(x + px, y + py); g.closePath(); g.fill();
      g.strokeStyle = BP.white; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
    }
    for (let i = 0; i < 400; i++) glint(g, rnd() * WTW, rnd() * WTH, BP.ln2);
  },
  // séracs: towers of blue ice split by deep cracks, the sunset in their faces
  serac(g, rnd) {
    g.fillStyle = BP.ic3; g.fillRect(0, 0, WTW, WTH);
    let x = 0;
    while (x < WTW) {
      const w = 26 + rnd() * 40; const top = rnd() * 60;
      g.fillStyle = BP.ic4; g.fillRect(x, top, w, WTH); g.fillStyle = BP.ic5; g.fillRect(x + 2, top, w * 0.35, WTH);
      g.fillStyle = BP.ic6; g.fillRect(x + 3, top, 2, WTH);
      g.fillStyle = BP.ic1; g.fillRect(x + w - 4, top, 4, WTH);
      for (let y = top + 20; y < WTH; y += 18 + rnd() * 24) { g.fillStyle = BP.ic2; g.fillRect(x + 4, y, w - 8, 1); }
      x += w;
    }
    for (let i = 0; i < 400; i++) glint(g, rnd() * WTW, rnd() * WTH, BP.ss5);
    g.fillStyle = BP.sn4; g.beginPath(); g.moveTo(0, WTH); for (let xx = 0; xx <= WTW; xx += 8) g.lineTo(xx, WTH - 12 - rnd() * 6); g.lineTo(WTW, WTH); g.closePath(); g.fill();
  },
};
// the cavern's roof (ceiling rows: 1280×256 like the ground, x across, y along)
function roofTex(si) {
  const key = 'roof|' + si; if (TEXC[key]) return TEXC[key];
  const c = BB.cv(TW, TH), g = c.getContext('2d'), rnd = rndOf(4242);
  g.fillStyle = BP.ic0; g.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 400; i++) { const x = rnd() * TW, y = rnd() * TH; wrapY(g, y, 30, o => { g.fillStyle = rnd() < 0.6 ? BP.ic1 : BP.ic2; g.beginPath(); g.ellipse(x, y + o, 10 + rnd() * 30, 6 + rnd() * 20, rnd(), 0, Math.PI * 2); g.fill(); }); }
  for (let i = 0; i < 260; i++) { const x = rnd() * TW, y = rnd() * TH; g.fillStyle = BP.ln1; g.fillRect(x, y, 2, 2); g.fillStyle = BP.ln2; g.fillRect(x, y, 1, 1); }
  for (let i = 0; i < 500; i++) glint(g, rnd() * TW, rnd() * TH, BP.ln2);
  const lv = texFrom(c), G = A.gradeOf(si);
  for (const l of lv) for (let i = 0; i < l.d.length; i++) { const v = l.d[i], a = v >>> 24; l.d[i] = ((a << 24) | (A.gradeWord(v | 0xff000000, G) & 0xffffff)) >>> 0; }
  return (TEXC[key] = lv);
}
function wallTex(kind, si) {
  const key = 'wall|' + kind + '|' + si; if (TEXC[key]) return TEXC[key];
  const c = BB.cv(WTW, WTH), g = c.getContext('2d'), rnd = rndOf(991 + kind.length * 17);
  WPAINT[kind](g, rnd);
  const d = g.getImageData(0, 0, WTW, WTH).data, G = A.gradeOf(si), t = new Uint32Array(WTW * WTH);
  // v runs from the ground (row 0) up: flip the painted picture (painted with the ground at its bottom)
  for (let y = 0; y < WTH; y++) for (let x = 0; x < WTW; x++) {
    const i = ((WTH - 1 - y) * WTW + x) * 4, a = d[i + 3];
    const v = pack([d[i], d[i + 1], d[i + 2]]);
    t[y * WTW + x] = ((a >= 250 && a < 255 ? 254 : 255) << 24 | (A.gradeWord(v, G) & 0xffffff)) >>> 0;
  }
  // halved copies for the far walls
  const lv = [{ d: t, w: WTW, h: WTH }]; let p = lv[0];
  while (p.w > 32) {
    const w = p.w >> 1, h = p.h >> 1, q = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = p.d[(y * 2) * p.w + x * 2], b = p.d[(y * 2) * p.w + x * 2 + 1], c2 = p.d[(y * 2 + 1) * p.w + x * 2], e = p.d[(y * 2 + 1) * p.w + x * 2 + 1];
      q[y * w + x] = (255 << 24 | ((((a >>> 16) & 255) + ((b >>> 16) & 255) + ((c2 >>> 16) & 255) + ((e >>> 16) & 255)) >> 2) << 16 | ((((a >>> 8) & 255) + ((b >>> 8) & 255) + ((c2 >>> 8) & 255) + ((e >>> 8) & 255)) >> 2) << 8 | (((a & 255) + (b & 255) + (c2 & 255) + (e & 255)) >> 2)) >>> 0;
    }
    lv.push(p = { d: q, w, h });
  }
  return (TEXC[key] = lv);
}

/* =====================================================================================================
   build(si, tut): a course
   ===================================================================================================== */
// legs of the run per course: [segments, { c: turn a segment, s: fall a segment (Y drops), w: half width, h: wall height,
// roof: cave roof height (0 open), k: ground kind }] — each leg eases from the values before it
const LEGS = {
  summit: [
    [60, { c: 0, s: 0.05, w: 12, h: 3, k: 'start' }], [140, { c: 0, s: 0.10, w: 12, h: 4, k: 'snow' }], [160, { c: 0.010, s: 0.12, w: 11, h: 5 }], [120, { c: -0.012, s: 0.14, w: 10, h: 6 }],
    [160, { c: 0.004, s: 0.10, w: 11, h: 4 }], [140, { c: 0.014, s: 0.16, w: 10, h: 7 }], [130, { c: -0.008, s: 0.12, w: 10, h: 6 }], [160, { c: -0.016, s: 0.14, w: 9, h: 8 }],
    [140, { c: 0.006, s: 0.18, w: 10, h: 6 }], [150, { c: 0.012, s: 0.12, w: 10, h: 5 }], [140, { c: -0.006, s: 0.14, w: 11, h: 4 }], [140, { c: 0, s: 0.08, w: 12, h: 4 }],
  ],
  cavern: [
    [60, { c: 0, s: 0.05, w: 10, h: 8, k: 'start' }], [100, { c: 0.006, s: 0.12, w: 9, h: 9, k: 'snow' }], [180, { c: -0.010, s: 0.14, w: 8, h: 9, roof: 9, k: 'cave' }], [160, { c: 0.014, s: 0.16, w: 8, h: 8, roof: 8 }],
    [140, { c: -0.004, s: 0.12, w: 9, h: 10, roof: 10 }], [100, { c: 0.010, s: 0.10, w: 9, h: 12, roof: 0, k: 'snow' }], [180, { c: -0.014, s: 0.16, w: 8, h: 9, roof: 8.5, k: 'cave' }],
    [160, { c: 0.008, s: 0.18, w: 7.5, h: 8, roof: 8 }], [180, { c: -0.006, s: 0.12, w: 9, h: 11, roof: 10.5 }], [140, { c: 0.012, s: 0.14, w: 8, h: 9, roof: 9 }], [120, { c: 0, s: 0.08, w: 10, h: 10, roof: 0, k: 'snow' }],
  ],
  gorge: [
    [60, { c: 0, s: 0.05, w: 9, h: 12, k: 'start' }], [140, { c: 0.008, s: 0.12, w: 9, h: 14, k: 'snow' }], [160, { c: -0.012, s: 0.14, w: 8, h: 18 }], [180, { c: 0.016, s: 0.16, w: 7.5, h: 20 }],
    [160, { c: -0.006, s: 0.12, w: 8.5, h: 16 }], [180, { c: -0.016, s: 0.18, w: 7.5, h: 22 }], [160, { c: 0.010, s: 0.14, w: 8, h: 18 }], [180, { c: 0.004, s: 0.16, w: 8, h: 20 }],
    [160, { c: -0.012, s: 0.14, w: 7.5, h: 18 }], [180, { c: 0.014, s: 0.12, w: 8.5, h: 16 }], [140, { c: 0, s: 0.08, w: 9, h: 14 }],
  ],
  pass: [
    [60, { c: 0, s: 0.05, w: 11, h: 6, k: 'start' }], [140, { c: -0.006, s: 0.12, w: 11, h: 7, k: 'storm' }], [160, { c: 0.012, s: 0.14, w: 10, h: 8 }], [180, { c: -0.014, s: 0.16, w: 10, h: 10 }],
    [160, { c: 0.008, s: 0.12, w: 11, h: 8 }], [180, { c: 0.016, s: 0.18, w: 9, h: 9 }], [160, { c: -0.010, s: 0.14, w: 10, h: 10 }], [180, { c: -0.004, s: 0.16, w: 11, h: 8 }],
    [180, { c: 0.012, s: 0.14, w: 10, h: 9 }], [140, { c: -0.012, s: 0.16, w: 10, h: 10 }], [140, { c: 0, s: 0.08, w: 11, h: 7 }],
  ],
  falls: [
    [60, { c: 0, s: 0.05, w: 10, h: 10, k: 'start' }], [140, { c: 0.008, s: 0.14, w: 10, h: 12, k: 'dusk' }], [170, { c: -0.014, s: 0.16, w: 9, h: 14 }], [180, { c: 0.012, s: 0.18, w: 9, h: 16 }],
    [170, { c: -0.008, s: 0.14, w: 10, h: 14 }], [180, { c: 0.016, s: 0.20, w: 8.5, h: 18 }], [170, { c: -0.016, s: 0.16, w: 9, h: 16 }], [180, { c: 0.006, s: 0.18, w: 9, h: 18 }],
    [170, { c: -0.010, s: 0.16, w: 9.5, h: 14 }], [160, { c: 0.008, s: 0.14, w: 10, h: 12 }], [140, { c: 0, s: 0.10, w: 11, h: 10 }],
  ],
  train: [
    [80, { c: 0, s: 0.10, w: 11, h: 4, k: 'snow' }], [120, { c: 0.010, s: 0.12, w: 11, h: 4 }], [120, { c: -0.010, s: 0.12, w: 11, h: 5 }], [120, { c: 0.008, s: 0.10, w: 11, h: 4 }], [120, { c: -0.008, s: 0.12, w: 11, h: 4 }],
  ],
};
// what each course is made of: the patterns it draws on (with weights that change over the run: [early, late]), its
// decorations and the hard parts' sizes
const MIX = {
  summit: { pats: { fish: [3, 1], fishWeave: [2, 2], rocks: [4, 5], slalom: [2, 3], seal: [2, 2], kicker: [2, 3], creSide: [2, 3], creFull: [1, 3], iceRocks: [2, 3], squeeze: [2, 4], powder: [1, 2] }, cre: 2.6, deco: 'pine' },
  cavern: { pats: { fish: [2, 1], fishWeave: [2, 2], spikes: [4, 5], icicles: [2, 4], creFull: [2, 3], creSide: [2, 3], seal: [1, 1], iceRocks: [3, 3], squeeze: [2, 3], iceChute: [1, 3], kicker: [1, 1] }, cre: 3.0, deco: 'crystal' },
  gorge: { pats: { fish: [2, 1], fishWeave: [2, 2], bridge: [2, 3], creFull: [2, 3], rocks: [3, 4], walrus: [2, 3], kicker: [2, 2], seal: [1, 2], squeeze: [2, 4], iceRocks: [1, 2] }, cre: 3.4, deco: 'gorge' },
  pass: { pats: { fish: [2, 1], fishWeave: [2, 2], snowballs: [2, 4], rocks: [3, 4], walrus: [1, 2], powder: [2, 3], creFull: [1, 2], creSide: [2, 3], gust: [2, 3], kicker: [1, 2], squeeze: [2, 3], iceRocks: [1, 2] }, cre: 3.4, deco: 'pass' },
  falls: { pats: { fish: [2, 1], fishWeave: [2, 2], serac: [2, 4], creFull: [2, 3], bridge: [1, 2], kicker: [2, 3], iceRocks: [2, 3], walrus: [1, 2], rocks: [2, 3], squeeze: [2, 3], iceChute: [1, 3] }, cre: 3.8, deco: 'falls' },
};

function build(si, tut) {
  const st = tut ? TRAIN : STAGES[si], key = st.key, rnd = rndOf(1000 + (tut ? 99 : si) * 7919);
  const legs = LEGS[key];
  let N = 0; for (const l of legs) N += l[0];
  if (!tut) N = st.len + 220;   // the run, and the run-out past the goal
  const C = new Float32Array(N), HD = new Float32Array(N + 1), Y = new Float32Array(N + 2), BW = new Float32Array(N + 1), HW = new Float32Array(N + 1), ROOF = new Float32Array(N + 1);
  const KIND = new Uint8Array(N + 1), NARROW = new Uint8Array(N + 1), ZONE = new Array(N + 1).fill(null), OBJ = new Array(N + 1).fill(null);
  // ---- the legs, eased ----
  let cur = { c: 0, s: 0.08, w: 11, h: 5, roof: 0, k: 'snow' }, i = 0;
  const legAt = [];
  for (let li = 0; i < N; li = (li + 1) % legs.length) {
    const [n, to] = legs[li], from = Object.assign({}, cur), nx = Object.assign({}, cur, to);
    const nn = tut ? n : Math.min(n, N - i);
    for (let k = 0; k < nn && i < N; k++, i++) {
      const e = Math.min(1, k / Math.min(40, nn)), s = e * e * (3 - 2 * e);
      C[i] = from.c + (nx.c - from.c) * s; BW[i] = from.w + (nx.w - from.w) * s; HW[i] = from.h + (nx.h - from.h) * s;
      const sl = from.s + (nx.s - from.s) * s; Y[i + 1] = Y[i] - sl;
      // the roof eases too, but a cave mouth is sharp (it opens and closes at the leg's start)
      ROOF[i] = nx.roof ? (from.roof ? from.roof + (nx.roof - from.roof) * s : nx.roof) : (from.roof && k < 2 ? from.roof : 0);
      KIND[i] = KI[nx.k]; legAt[i] = li;
    }
    cur = nx;
    if (tut && i >= N) break;
    if (!tut && li === legs.length - 1 && i < N) { /* repeat the last legs flatter to the run-out */ }
  }
  if (!tut) for (let k = 0; k < 8; k++) KIND[k] = KI.start;
  else KIND[0] = KI.snow;
  // rollers: small humps over the fall of the slope (felt more than seen)
  for (let k = tut ? 0 : 1; k <= N; k++) Y[k] += Math.sin(k * 0.055) * 0.35 + Math.sin(k * 0.021 + 1) * 0.6;   // the loop rolls from 0 too: no step at its seam
  for (let k = 0; k <= N; k++) HD[k + 1 <= N ? k + 1 : N] = (k ? HD[k] : 0) + C[Math.min(k, N - 1)];
  HD[0] = 0; for (let k = 1; k <= N; k++) HD[k] = HD[k - 1] + C[k - 1];
  if (tut) {   // the practice loop closes: its heading and height come round
    const dh = HD[N]; for (let k = 0; k <= N; k++) HD[k] -= dh * k / N;
    for (let k = 0; k < N; k++) C[k] = HD[k + 1] - HD[k];
  }
  BW[N] = BW[N - 1]; HW[N] = HW[N - 1]; KIND[N] = KIND[N - 1]; Y[N + 1] = Y[N];
  const tk = { st, si: tut ? 5 : si, key, N, C, HD, Y, BW, HW, ROOF, KIND, ZONE, OBJ, NARROW, joins: [], loop: !!tut, fish: [], haz: [], cre: [], cps: [], kickers: [], gusts: [], kinds: new Set(['snow', 'ramp', 'start', 'bridge']), goal: tut ? N : st.len, wallKind: st.wall };
  const add = (i, o) => { if (i < 0 || i > N) return o; (OBJ[i] || (OBJ[i] = [])).push(o); return o; };
  const zone = (i, a, b, t) => { if (i < 0 || i > N) return; (ZONE[i] || (ZONE[i] = [])).push({ a, b, t }); };
  tk.add = add;
  // the ground kind of each zone patch counts as used
  for (let k = 0; k <= N; k++) tk.kinds.add(KINDS[KIND[k]]);
  // ---- the hard parts and the fish, pattern by pattern down the run ----
  const M = MIX[tut ? 'summit' : key];
  let fishId = 0;
  const fish = (i, x, y, gold, arc) => { const f = { id: fishId++, i, x, y: y || 0.45, gold: !!gold, arc }; tk.fish.push(f); add(i, { k: 'fish', f }); return f; };
  const haz = h => { tk.haz.push(h); add(h.i, { k: h.k, h }); return h; };
  const w = i => BW[Math.max(0, Math.min(N, i))];
  const kicker = (i, h, len) => {
    // a hump across the run: rises over len segments by h, then the ground falls back (the lip)
    len = len || 6;
    for (let k = 0; k < len; k++) { const e = (k + 1) / len; Y[i + k + 1] += h * Math.pow(e, 1.4); KIND[i + k] = KI.ramp; }
    for (let k = len; k < len + 2; k++) Y[i + k + 1] += 0;
    tk.kickers.push({ i, i1: i + len, h });
    for (const sd of [-1, 1]) { add(i, { k: 'flag', x: sd * (w(i) - 0.8), v: sd < 0 ? 0 : 1 }); add(i + len - 1, { k: 'flag', x: sd * (w(i) - 0.8), v: sd < 0 ? 0 : 1 }); }
    return i + len;
  };
  const crevasse = (i, a, b, len, full) => {
    for (let k = 0; k < len; k++) zone(i + k, a, b, 'gap');
    tk.cre.push({ i, i1: i + len, a, b, full });
    // the warning: red-and-white poles at its near edge, a sign before
    if (full) { for (const sd of [-1, 1]) add(i - 1, { k: 'pole', x: sd * (w(i) - 0.6) }); add(i - 34, { k: 'sign', x: -(w(i) - 1.2), v: 'jump' }); add(i - 34, { k: 'sign', x: (w(i) - 1.2), v: 'jump' }); }
    else { add(i - 1, { k: 'pole', x: a < 0 ? b + 0.4 : a - 0.4 }); add(i - 30, { k: 'sign', x: a < 0 ? -(w(i) - 1.2) : (w(i) - 1.2), v: a < 0 ? 'right' : 'left' }); }
  };
  const progressAt = i => Math.min(1, i / tk.goal);
  const weights = p => Object.entries(M.pats).map(([k, v]) => [k, v[0] + (v[1] - v[0]) * p]).filter(([, v]) => v > 0);
  const recent = [];
  const pickPat = p => { const ws = weights(p).map(([k, v]) => [k, recent.includes(k) ? v * 0.15 : v]); let s = 0; for (const [, v] of ws) s += v; let r = rnd() * s; for (const [k, v] of ws) { r -= v; if (r <= 0) return k; } return ws[0][0]; };
  const rockKind = () => key === 'cavern' ? 'spike' : 'rock';
  const lane = () => Math.round((rnd() - 0.5) * 2) * 3;   // -3, 0, 3 (lanes a player can see)
  const PAT = {
    // a line of fish (later on, rocks set close beside it: stay on the line)
    fish(i) {
      const x = (rnd() - 0.5) * (w(i) - 3) * 1.4, n = 7 + (rnd() * 4 | 0); for (let k = 0; k < n; k++) fish(i + k * 3, x, 0.45, k === n - 1 && rnd() < 0.3);
      if (rnd() < 0.35 + progressAt(i) * 0.5) for (let k = 1; k < n; k += 3) { const sd = (k >> 1) & 1 ? 1 : -1, rx = x + sd * 2.3; if (Math.abs(rx) < w(i) - 1.2) haz({ k: rockKind(), i: i + k * 3 + 1, x: rx, r: 0.95, h: 1.0, v: k % 3 }); }
      return i + n * 3 + 10;
    },
    fishWeave(i) {
      const n = 12, amp = Math.min(4.5, w(i) - 3), ph = rnd() * 6; for (let k = 0; k < n; k++) fish(i + k * 3, Math.sin(k * 0.5 + ph) * amp, 0.45, k === 6 && rnd() < 0.4);
      // rocks in the bends' insides: the weave is the way round them
      if (rnd() < 0.3 + progressAt(i) * 0.5) for (let k = 2; k < n; k += 3) { const fx = Math.sin(k * 0.5 + ph) * amp; if (Math.abs(fx) > amp * 0.6) haz({ k: rockKind(), i: i + k * 3, x: fx - Math.sign(fx) * 2.6, r: 0.95, h: 1.0, v: k % 3 }); }
      return i + n * 3 + 10;
    },
    rocks(i) {
      const p = progressAt(i), n = 2 + (p > 0.5 ? 2 : 1), free = lane();
      for (let k = 0; k < n; k++) { let x; do x = (rnd() - 0.5) * 2 * (w(i) - 1.5); while (Math.abs(x - free) < 2.4); haz({ k: 'rock', i: i + k * 7 + (rnd() * 4 | 0), x, r: 0.95, h: 1.0, v: rnd() * 3 | 0 }); }
      fish(i + 8, free, 0.45); fish(i + 11, free, 0.45);
      return i + n * 7 + 18;
    },
    slalom(i) { for (let k = 0; k < 5; k++) { const sd = k & 1 ? 1 : -1; haz({ k: 'rock', i: i + k * 12, x: sd * 2.2, r: 0.95, h: 1.0, v: k % 3 }); add(i + k * 12, { k: 'flag', x: -sd * 1.2, v: k & 1 }); fish(i + k * 12 + 2, -sd * 3.2, 0.45); } return i + 70; },
    seal(i) { const x = lane() * 0.8; haz({ k: 'seal', i, x, r: 1.4, h: 0.9 }); fish(i + 10, x, 2.8); fish(i + 13, x, 3.2); fish(i + 16, x, 2.8, true); return i + 34; },
    walrus(i) { const sd = rnd() < 0.5 ? -1 : 1; haz({ k: 'walrus', i, x: sd * Math.min(3.2, w(i) - 2.6), r: 2.0, h: 2.6, sd }); fish(i - 6, -sd * 3, 0.45); fish(i - 3, -sd * 3, 0.45); fish(i, -sd * 3, 0.45); return i + 30; },
    spikes(i) { const free = lane(); for (let k = 0; k < 5; k++) { let x; do x = (rnd() - 0.5) * 2 * (w(i) - 1.4); while (Math.abs(x - free) < 2.2); haz({ k: 'spike', i: i + k * 6, x, r: 0.8, h: 1.6, v: rnd() * 3 | 0 }); } fish(i + 10, free, 0.45); fish(i + 13, free, 0.45); fish(i + 16, free, 0.45); return i + 44; },
    icicles(i) { for (let k = 0; k < 4; k++) haz({ k: 'icicle', i: i + k * 9, x: (rnd() - 0.5) * 2 * (w(i) - 2), r: 1.0, h: 99 }); return i + 46; },
    kicker(i) {
      const roof = ROOF[i], h = roof ? 0.9 : 1.6 + rnd() * 0.6, e = kicker(i, h);
      // fish strung along the flight (the arc of a jump at cruising speed)
      const x = lane() * 0.7;
      for (let k = 0; k < 6; k++) { const t = (k + 1) / 7; fish(e + 2 + k * 2, x, h + (roof ? 1.0 : 2.6) * Math.sin(t * Math.PI), k === 5 && !roof); }
      return e + 30;
    },
    creSide(i) {
      const sd = rnd() < 0.5 ? -1 : 1, W = w(i), a = sd < 0 ? -W - 1 : 0.6 + rnd() * 1.4, b = sd < 0 ? -0.6 - rnd() * 1.4 : W + 1;
      crevasse(i, a, b, 3 + (rnd() * 2 | 0), false);
      const fx = sd < 0 ? b + 2.4 : a - 2.4; fish(i - 6, fx, 0.45); fish(i - 3, fx, 0.45); fish(i + 1, fx, 0.45); fish(i + 4, fx, 0.45);
      return i + 30;
    },
    creFull(i) {
      const L = M.cre + (rnd() < 0.5 ? 0 : 0.4), len = Math.max(2, Math.round(L));
      crevasse(i, -BW[i] - 2, BW[i] + 2, len, true);
      // a fish over the middle of the gap: caught in the jump
      fish(i + (len >> 1), 0, 1.6, true);
      return i + len + 28;
    },
    bridge(i) {
      // an ice bridge: the gorge falls away on both sides, a narrow way across (3.4 units)
      const len = 22 + (rnd() * 10 | 0), half = 1.75;
      for (let k = 0; k < len; k++) { zone(i + k, -BW[i + k] - 2, -half, 'gap'); zone(i + k, half, BW[i + k] + 2, 'gap'); KIND[i + k] = KI.bridge; }
      tk.cre.push({ i, i1: i + len, a: -99, b: -half, bridge: 1 }); tk.cre.push({ i, i1: i + len, a: half, b: 99, bridge: 1 });
      for (const sd of [-1, 1]) add(i - 1, { k: 'pole', x: sd * (half + 0.4) });
      add(i - 30, { k: 'sign', x: -(w(i) - 1.2), v: 'bridge' }); add(i - 30, { k: 'sign', x: (w(i) - 1.2), v: 'bridge' });
      for (let k = 2; k < len; k += 3) fish(i + k, 0, 0.45, k === len - 2);
      return i + len + 26;
    },
    ice(i) { const len = 40; for (let k = 0; k < len; k++) zone(i + k, -BW[i + k] - 2, BW[i + k] + 2, 'ice'); tk.kinds.add('ice'); for (let k = 0; k < 8; k++) fish(i + 4 + k * 4, Math.sin(k * 0.8) * 3, 0.45); return i + len + 10; },
    powder(i) { const sd = rnd() < 0.5 ? -1 : 1, len = 44; for (let k = 0; k < len; k++) zone(i + k, sd < 0 ? -BW[i + k] - 2 : 1.2, sd < 0 ? -1.2 : BW[i + k] + 2, 'powder'); tk.kinds.add('powder'); for (let k = 0; k < 6; k++) fish(i + 6 + k * 6, -sd * 3.2, 0.45); return i + len + 10; },
    snowballs(i) { for (let k = 0; k < 3; k++) haz({ k: 'snowball', i: i + 30 + k * 22, x: (k & 1 ? 1 : -1) * 2.6, r: 1.3, h: 1.5, sd: k & 1 ? -1 : 1, v: 0 }); fish(i + 20, 0, 0.45); fish(i + 42, 0, 0.45); fish(i + 64, 0, 0.45); return i + 100; },
    gust(i) { const len = 60, dir = rnd() < 0.5 ? -1 : 1; tk.gusts.push({ i, i1: i + len, dir }); add(i - 20, { k: 'sign', x: dir < 0 ? (w(i) - 1.2) : -(w(i) - 1.2), v: 'wind' }); for (let k = 0; k < 6; k++) fish(i + 6 + k * 8, dir * 2.5, 0.45); return i + len + 12; },
    // a squeeze: the walls close in to a chute 6–7 units wide (over 12 segments), rocks set in it turn by turn — or, in
    // an ice chute, blue ice the whole way (no rocks: the walls and the others in the race are enough)
    squeeze(i, ice) {
      const p = progressAt(i), E = 20, len = (ice ? 40 : 30) + (rnd() * 14 | 0) + Math.round(p * 24), nw = si === 0 && p < 0.35 ? 3.8 : 3.2;
      for (let k = 0; k < len + E * 2; k++) {
        const j = i + k; if (j > N) break;
        const e = k < E ? k / E : k > len + E ? (len + 2 * E - k) / E : 1, s = e * e * (3 - 2 * e);
        BW[j] += (Math.min(BW[j], nw) - BW[j]) * s; NARROW[j] = 1;
        if (ice && k >= E - 4 && k <= len + E + 4) zone(j, -BW[j] - 2, BW[j] + 2, 'ice');
      }
      if (ice) tk.kinds.add('ice');
      for (const sd of [-1, 1]) add(i - 24, { k: 'sign', x: sd * (w(i - 24) - 1.2), v: ice ? 'ice' : 'narrow' });
      const a = i + E, n = ice ? 0 : Math.floor((len - 6) / 11);
      let sd = rnd() < 0.5 ? -1 : 1;
      for (let q = 0; q < n; q++, sd = -sd) {
        const z = a + 6 + q * 11;
        haz({ k: 'rock', i: z, x: sd * (nw - 1.65), r: 0.95, h: 1.0, v: q % 3 });
        fish(z - 3, -sd * 1.5, 0.45); fish(z, -sd * 1.6, 0.45);
      }
      if (ice) for (let k = 0; k < 9; k++) fish(a + 2 + k * 4, Math.sin(k * 0.9) * 1.6, 0.45, k === 8);
      return i + len + E * 2 + 6;
    },
    iceChute(i) { return PAT.squeeze(i, true); },
    // a field of blue ice with rocks pinned in it: the way through drifts, and on ice he turns slowly — steer early
    iceRocks(i) {
      const p = progressAt(i), len = 52 + Math.round(p * 16);
      for (let k = -2; k < len + 2; k++) zone(i + k, -BW[i + k] - 2, BW[i + k] + 2, 'ice');
      tk.kinds.add('ice');
      for (const sd of [-1, 1]) add(i - 24, { k: 'sign', x: sd * (w(i - 24) - 1.2), v: 'ice' });
      let free = lane() * 0.6;
      const n = Math.floor((len - 8) / 9);
      for (let q = 0; q < n; q++) {
        const z = i + 8 + q * 9, W = w(z) - 1.4;
        free = Math.max(-W + 1, Math.min(W - 1, free + (rnd() - 0.5) * 2.0));
        const m = 1 + (rnd() < 0.3 + p * 0.4 ? 1 : 0);
        for (let r = 0; r < m; r++) { let x, tries = 0; do x = (rnd() - 0.5) * 2 * W; while (Math.abs(x - free) < 2.5 && ++tries < 20); if (tries < 20) haz({ k: 'rock', i: z + r * 3, x, r: 0.95, h: 1.0, v: rnd() * 3 | 0 }); }
        fish(z - 2, free, 0.45);
      }
      return i + len + 8;
    },
    serac(i) { const sd = rnd() < 0.5 ? -1 : 1; haz({ k: 'serac', i, x: sd * (w(i) - 0.5), r: 0, h: 99, sd, span: 5.2 }); fish(i - 4, -sd * 3.4, 0.45); fish(i, -sd * 3.4, 0.45); fish(i + 4, -sd * 3.4, 0.45); return i + 36; },
  };
  // the run: checkpoints at a third and two thirds; patterns between, more of them (and harder) as it goes on
  let at = tut ? 0 : 70;
  if (tut) {
    // the practice loop: a fixed lesson layout (tut.js reads these by their marks)
    for (let k = 0; k < 8; k++) fish(30 + k * 3, Math.sin(k * 0.7) * 3, 0.45);
    for (let k = 0; k < 8; k++) fish(60 + k * 3, -3 + k * 0.8, 0.45);
    tk.lesson = { creA: 130, creB: 250, kick: 340, rocks: 430 };
    crevasse(130, -BW[130] - 2, BW[130] + 2, 2, true); crevasse(250, -BW[250] - 2, BW[250] + 2, 2, true);
    const e = kicker(340, 1.8);
    for (let k = 0; k < 6; k++) fish(e + 2 + k * 2, 0, 1.8 + 2.6 * Math.sin((k + 1) / 7 * Math.PI));
    for (let k = 0; k < 3; k++) haz({ k: 'rock', i: 430 + k * 10, x: (k & 1 ? 1 : -1) * 2.4, r: 0.95, h: 1.0, v: k });
    haz({ k: 'seal', i: 470, x: 0, r: 1.4, h: 0.9 });
    for (let k = 0; k < 10; k++) fish(150 + k * 4, Math.sin(k * 0.5) * 3, 0.45);
    for (let k = 0; k < 10; k++) fish(270 + k * 4, Math.cos(k * 0.5) * 3, 0.45);
  } else {
    const cp1 = Math.round(tk.goal / 3), cp2 = Math.round(tk.goal * 2 / 3);
    const quiet = k => Math.abs(k - cp1) < 30 || Math.abs(k - cp2) < 30;
    while (at < tk.goal - 90) {
      if (quiet(at)) { at += 14; continue; }
      const p = progressAt(at), pat = pickPat(p);
      // no hard part right after another hard part early on (the summit eases you in)
      const hard = ['creFull', 'bridge', 'serac', 'snowballs', 'walrus'].includes(pat);
      if (hard && tk.lastHard != null && at - tk.lastHard < (si === 0 ? 110 : 70) - p * 30) { at += 10; continue; }
      // no squeeze straight into a squeeze, nor in the cave's mouth
      if ((pat === 'squeeze' || pat === 'iceChute') && ((tk.lastSq != null && at - tk.lastSq < 120) || !ROOF[at] !== !ROOF[at + 80])) { at += 10; continue; }
      if (pat === 'squeeze' || pat === 'iceChute') tk.lastSq = at;
      if ((pat === 'creFull' || pat === 'creSide' || pat === 'bridge') && (ROOF[at] && pat === 'bridge')) { at += 10; continue; }
      if (pat === 'kicker' && ROOF[at] && ROOF[at] < 8) { at += 10; continue; }
      const nx = PAT[pat](at); (tk.pats || (tk.pats = [])).push(pat + '@' + at);
      recent.push(pat); if (recent.length > 2) recent.shift();
      if (hard) tk.lastHard = at;
      at = nx + Math.round((1 - p) * (si === 0 ? 14 : 8)) + (rnd() * 8 | 0);
      // between the patterns: a stray rock or two (never across the whole run)
      if (at - nx >= 8 && !NARROW[nx] && rnd() < 0.3 + p * 0.45) { const m = 1 + (rnd() < p ? 1 : 0), sd = rnd() < 0.5 ? -1 : 1; for (let q = 0; q < m; q++) haz({ k: rockKind(), i: nx + 3 + q * 4, x: (q ? -sd : sd) * (1 + rnd() * (w(nx) - 2.6)), r: 0.95, h: 1.0, v: rnd() * 3 | 0 }); }
    }
    for (const c of [cp1, cp2]) { tk.cps.push(c); add(c, { k: 'gate', x: 0, cp: 1 }); }
    // where more penguins join the race from the side gullies (game.js rivals): every 130–200 segments, more later on
    const jr = rndOf(3301 + si * 17);
    for (let j = 150 + (jr() * 40 | 0); j < tk.goal - 110; j += 130 + (jr() * 70 | 0)) tk.joins.push({ i: j, n: 2 + (jr() < 0.3 + progressAt(j) * 0.5 ? 1 : 0), sd: jr() < 0.5 ? -1 : 1, r: jr() * 1000 | 0 });
    // the finish: an ice gate with the colony's banners, flags along the run-out; GLACIER FALLS ends in the jump into the sea
    if (key === 'falls') {
      const g0 = tk.goal - 40;
      kicker(g0, 3.2, 10);
      for (let k = g0 + 11; k <= N; k++) { Y[k] -= 26 * Math.min(1, (k - g0 - 11) / 14); KIND[k] = KI.sea; ZONE[k] = null; HW[k] = Math.max(0, HW[k] - (k - g0 - 11) * 1.2); }
      tk.kinds.add('sea'); tk.seaAt = g0 + 11;
      for (let k = 0; k < 6; k++) fish(g0 + 13 + k * 3, 0, 3.2 + 2.4 * Math.sin((k + 1) / 7 * Math.PI), k === 5);
    } else add(tk.goal, { k: 'gate', x: 0, fin: 1 });
    for (let k = tk.goal + 6; k < N; k += 8) for (const sd of [-1, 1]) add(k, { k: 'flag', x: sd * (w(k) - 0.8), v: (k >> 3) & 1 });
  }
  // ---- decoration along the walls (seeded on its own, so the run never changes with it) ----
  decorate(tk, rndOf(55 + (tut ? 9 : si) * 31), tut ? 'summit' : key);
  // the spectators at the start: the colony seeing the slider off
  if (!tut) for (let k = 0; k < 7; k++) for (const sd of [-1, 1]) add(4 + k * 3, { k: 'fan', x: sd * (w(4) - 1.2 - (k % 2) * 0.9), v: (k * 3 + (sd > 0 ? 1 : 0)) % 4, ph: k * 1.7 + sd });
  tk.kinds = [...tk.kinds];
  return tk;
}
// pines, boulders, snow banks, crystals, frozen falls, spectators on ledges
function decorate(tk, rnd, key) {
  const N = tk.N, add = tk.add, deco = MIX[key] ? MIX[key].deco : 'pine';
  const busy = new Uint8Array(N + 1);
  for (const h of tk.haz) for (let k = h.i - 3; k <= h.i + 3; k++) if (k >= 0 && k <= N) busy[k] = 1;
  // the colony's bunting across the canyon now and then (open sky, walls high enough to tie it to)
  if (deco === 'pine' || deco === 'pass' || deco === 'falls') for (let i = 90; i < Math.min(N - 10, tk.goal); i += 110 + (rnd() * 60 | 0)) if (!tk.ROOF[i] && tk.HW[i] > 2.6) add(i, { k: 'bunting' });
  for (let i = 12; i < N; i++) {
    if (tk.NARROW[i]) { if (rnd() < 0.08) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'bank', x: sd * (tk.BW[i] - 0.3), v: rnd() * 3 | 0 }); } continue; }
    if (tk.ROOF[i]) {
      // the cavern: crystals at the foot of the walls, icicles from the roof
      if (rnd() < 0.10) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'crystal', x: sd * (tk.BW[i] - 0.4 - rnd() * 0.8), v: rnd() * 3 | 0, ph: rnd() * 6 }); }
      if (rnd() < 0.08) add(i, { k: 'stalac', x: (rnd() - 0.5) * 2 * tk.BW[i], v: rnd() * 3 | 0 });
      continue;
    }
    if (deco === 'pine' && rnd() < 0.14) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'pine', x: sd * (tk.BW[i] - 0.6 - rnd() * 1.2), v: rnd() * 3 | 0, big: rnd() < 0.3 }); }
    if (deco === 'pine' && rnd() < 0.05) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'pine', x: sd * (tk.BW[i] + 2 + rnd() * 6), v: rnd() * 3 | 0, big: true }); }
    if ((deco === 'gorge' || deco === 'falls') && rnd() < 0.018) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'icefall', x: sd * (tk.BW[i] + 0.1), sd, v: rnd() * 2 | 0 }); }
    if (deco === 'falls' && rnd() < 0.05) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'tower', x: sd * (tk.BW[i] + 1.5 + rnd() * 4), v: rnd() * 3 | 0 }); }
    if (deco === 'pass' && rnd() < 0.06) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'pine', x: sd * (tk.BW[i] - 0.6 - rnd()), v: 3 + (rnd() * 2 | 0), big: rnd() < 0.3 }); }
    if (rnd() < 0.05 && !busy[i]) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'boulder', x: sd * (tk.BW[i] - 0.5 - rnd() * 0.6), v: rnd() * 3 | 0 }); }
    if (rnd() < 0.10) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'bank', x: sd * (tk.BW[i] - 0.3), v: rnd() * 3 | 0 }); }
    if (deco === 'gorge' && rnd() < 0.02) { const sd = rnd() < 0.5 ? -1 : 1; add(i, { k: 'aurorapole', x: sd * (tk.BW[i] - 1.0) }); }
    // fans on the ledges here and there, cheering
    if (rnd() < 0.012) for (let q = 0; q < 3; q++) { const sd = rnd() < 0.5 ? -1 : 1; add(i + q, { k: 'fan', x: sd * (tk.BW[i] - 1.0), v: (rnd() * 4) | 0, ph: rnd() * 6 }); }
  }
}

window.PenguinWorld = { STAGES, TRAIN, KINDS, KI, build, textures, dropTextures, wallTex, roofTex, TPU, TW, TH, WTW, WTH };
})();
