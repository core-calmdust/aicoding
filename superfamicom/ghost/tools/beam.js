// GHOST TRAIN (SFC): the flashlight's cone, from game.js beamPix() (the same falloff tables and colours), as the Super
// Famicom draws it: per screen line a window (left, right) and one added colour (COLDATA), the line's light summed
// over its span. One shape per aim (27 steps of 0.04 rad, AIM.u … AIM.d) and battery level (26 steps of 4 %; the
// weak, warm light below 25 %).
//   module: shapes() → { buf, index } ; node tools/beam.js → build/beam-preview.ppm (a sheet to look at)
const fs = require('fs'), path = require('path');
const SP = require('./sprpack');
const NAIM = 27, NBAT = 26, A0 = -0.72, DA = 0.04;
const RGB = SP.PAL;
const LVs = [['l', 'l', 'D', '7', 0.66], ['m', 'l', 'l', 'D', 0.58]].map(([c0, c1, c2, c3, top]) => {
  const T = new Float64Array(256 * 4), K = [[0, c0], [0.45, c1], [0.72, c2], [1, c3]];
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < 2 && t > K[k + 1][0]) k++; const u = (t - K[k][0]) / (K[k + 1][0] - K[k][0]), A = RGB[K[k][1]], B = RGB[K[k + 1][1]];
    for (let j = 0; j < 3; j++) T[i * 4 + j] = A[j] + (B[j] - A[j]) * u; T[i * 4 + 3] = Math.round(255 * top * Math.pow(t, 0.9)); }
  return T;
});
const U = new Float64Array(72), Q = new Float64Array(130);
for (let i = 0; i < 72; i++) { const u = i / 50, e = u < 0.55 ? 1 : u > 1.4 ? 0 : (1.4 - u) / 0.85; U[i] = 0.5 * e * e * (3 - 2 * e) + 0.62 * Math.exp(-u * u * 7); }
for (let i = 0; i < 130; i++) { const r = Math.sqrt(i / 100), z = r > 0.84 ? Math.max(0, (1.1 - r) / 0.26) : 1; Q[i] = z * z * (3 - 2 * z) / (1 + r * r * 1.9); }

// the light of one shape: per line (dy from the lamp's row) the pixels' added colour (screen ≈ add on the dark)
function field(a, bat) { return fieldLH(a, 40 + bat * 0.9, (10 + bat * 0.08) * Math.PI / 180, bat < 25); }
// the same for a length and half-angle given (the story scenes' beam: game.js storyBeam)
function fieldLH(a, len, h, warm) {
  const LV = LVs[warm ? 1 : 0];
  const ca = Math.cos(a), sa = Math.sin(a), tH = Math.tan(h), R2 = len * 1.1;
  const iL2 = 100 / (len * len), iT = 50 / tH, k8 = 8.6 / 8 * 255;
  const rows = [];
  for (let dy = -Math.ceil(R2) - 1; dy <= Math.ceil(R2) + 1; dy++) {
    const px = [];
    for (let dx = -8; dx <= Math.ceil(R2) + 1; dx++) {
      const fx = dx + 0.5, fy = dy + 0.5, al = fx * ca + fy * sa;
      if (al <= 0.5) continue;
      const ui = Math.abs(fy * ca - fx * sa) / al * iT; if (ui >= 70) continue;
      const ri = (fx * fx + fy * fy) * iL2; if (ri >= 121) continue;
      let v = (U[ui | 0] * Q[ri | 0] * k8) | 0; if (v > 255) v = 255; if (v <= 0) continue;
      const q = v * 4, A = LV[q + 3] / 255;
      px.push([dx, LV[q] * A, LV[q + 1] * A, LV[q + 2] * A]);
    }
    if (px.length) rows.push([dy, px]);
  }
  return rows;
}
// → lines [dy, lo, hi, rg, b] (5-bit colours) : the span holds the pixels with light worth one step; its colour is
// the line's light spread over the span, lifted toward the brightest pixel (the hotspot stays a hotspot)
function shape(a, bat) { return shapeOf(field(a, bat)); }
function shapeOf(rows) {
  const out = [];
  for (const [dy, px] of rows) {
    const on = px.filter(p => (p[1] + p[2]) / 2 >= 5);
    if (!on.length) continue;
    const lo = Math.min(...on.map(p => p[0])), hi = Math.max(...on.map(p => p[0]));
    let sr = 0, sb = 0, mr = 0, mb = 0; for (const p of on) { const rg = (p[1] + p[2]) / 2; sr += rg; sb += p[3]; mr = Math.max(mr, rg); mb = Math.max(mb, p[3]); }
    const n = hi - lo + 1, rg = 0.55 * sr / n + 0.45 * mr, b = 0.55 * sb / n + 0.45 * mb;
    out.push([dy, lo, hi, Math.min(31, Math.round(rg / 8.2)), Math.min(31, Math.round(b / 8.2))]);
  }
  return out;
}
// ROM: index (NAIM × NBAT × 3-byte pointers) and the shapes: y0 (s8), n (u8), then n × (lo + 32, w, rg, b)
function shapes() {
  const recs = [];
  for (let ai = 0; ai < NAIM; ai++) for (let bl = 0; bl < NBAT; bl++) recs.push(encodeShape(shape(A0 + ai * DA, bl * 4)));
  return recs;
}
function encodeShape(s) {
  {
    const y0 = s.length ? s[0][0] : 0;
    const b = Buffer.alloc(2 + s.length * 4); b.writeInt8(y0, 0); b[1] = s.length;
    s.forEach(([dy, lo, hi, rg, bb], i) => { if (dy !== y0 + i) throw new Error('gap in a beam'); if (lo + 32 < 0 || lo + 32 > 255 || hi - lo + 1 > 255) throw new Error('beam span'); b[2 + i * 4] = lo + 32; b[3 + i * 4] = hi - lo + 1; b[4 + i * 4] = rg; b[5 + i * 4] = bb; });
    return b;
  }
}
// the game's shapes (src/beam.s BeamBuild), made for speed: y0 (s8), n, the lowest lo + 32 and the highest hi + 32 (the
// whole-on-screen test), then n words (lo + 32) | (hi + 32) << 8 (one 16-bit add of the lamp's place makes a line's
// window), then the colours as COLDATA takes them (rg | $60, b | $80) for the browser's mean flicker 0.96 (m = 31: a
// level is min(31, level × m >> 5) as before). A dip (m 27) goes through DIP (below) as the colours are copied.
const FLICK_M = [31];
// a COLDATA byte (flags | level made for m 31) → the same dipped to m 27
function dipTable() { const b = Buffer.alloc(256); for (let c = 0; c < 256; c++) b[c] = (c & 0xE0) | Math.round((c & 31) * 27 / 31); return b; }
function encodeGame(s) {
  const n = s.length, y0 = n ? s[0][0] : 0;
  if (n > 127) throw new Error('beam longer than one HDMA block');
  const b = Buffer.alloc(4 + n * 2 + FLICK_M.length * n * 2); b.writeInt8(y0, 0); b[1] = n;
  let mn = 255, mx = 0;
  s.forEach(([dy, lo, hi, rg, bb], i) => {
    if (dy !== y0 + i) throw new Error('gap in a beam');
    if (lo + 32 < 0 || hi + 32 > 255 || hi < lo) throw new Error('beam span');
    b[4 + i * 2] = lo + 32; b[5 + i * 2] = hi + 32; mn = Math.min(mn, lo + 32); mx = Math.max(mx, hi + 32);
    FLICK_M.forEach((m, v) => { const o = 4 + n * 2 + v * n * 2 + i * 2, sc = l => Math.min(31, (l * m) >> 5);
      b[o] = sc(rg) | 0x60; b[o + 1] = sc(bb) | 0x80; });
  });
  b[2] = n ? mn : 0; b[3] = n ? mx : 0;
  return b;
}
function shapesGame() {
  const recs = [];
  for (let ai = 0; ai < NAIM; ai++) for (let bl = 0; bl < NBAT; bl++) recs.push(encodeGame(shape(A0 + ai * DA, bl * 4)));
  return recs;
}
module.exports = { shapes, shapesGame, dipTable, shape, shapeOf, fieldLH, encodeShape, FLICK_M, NAIM, NBAT, A0, DA };

if (require.main === module) {
  // a preview: a few shapes over a dark blue night, added as the SNES adds them
  const W = 200, H = 200, picks = [[0, 25], [13, 25], [26, 25], [13, 12], [13, 4], [13, 0]];
  const img = Buffer.alloc(W * picks.length * H * 3);
  picks.forEach(([ai, bl], k) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W * picks.length + k * W + x) * 3; img[o] = 26; img[o + 1] = 16; img[o + 2] = 40; }
    const ox = 30, oy = 100;
    for (const [dy, lo, hi, rg, b] of shape(A0 + ai * DA, bl * 4)) {
      const y = oy + dy; if (y < 0 || y >= H) continue;
      for (let x = ox + lo; x <= ox + hi; x++) { if (x < 0 || x >= W) continue; const o = (y * W * picks.length + k * W + x) * 3; img[o] = Math.min(255, img[o] + rg * 8); img[o + 1] = Math.min(255, img[o + 1] + rg * 8); img[o + 2] = Math.min(255, img[o + 2] + b * 8); }
    }
  });
  fs.writeFileSync(path.join(__dirname, '../build/beam-preview.ppm'), Buffer.concat([Buffer.from(`P6 ${W * picks.length} ${H} 255\n`), img]));
  const all = shapes(); console.log('shapes', all.length, 'bytes', all.reduce((a, b) => a + b.length, 0));
}
