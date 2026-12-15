/* BITBOX — light glow (bloom) over the game screen. claude/bitbox-spec.md §2「グロー」.
   こあ2 2026-12-12「光に対してグローがかかったりみたいなリッチなエフェクト（レトロではなくネオレトロがコンセプト）」.
   What glows is decided by colour: every colour of BB.PAL has its own light (BBGlow.EMIT — lamps, flames, neon, sparks,
   white text; not skin, paper, sand or the dark colours), so a pale sky or a page of paper does not haze over. The light
   is gathered in blocks of 4×4 dots, blurred (a tight halo, and a wide one in 8×8 blocks), dimmed where the
   picture around it is already bright, and laid over the sharp screen with 'lighter' as one smooth stretched image: the
   dots stay sharp, only the halo is soft.
   Cost (BITBOX heat, §3): one getImageData of the low screen (a CPU canvas, willReadFrequently), a few passes over
   80×60 and 40×30 in plain arrays, one small putImageData and one stretched drawImage — only on the frames the screen
   is drawn (present), only in front of the screen, nothing when the setting is off or nothing on screen is lit. */
(function () {
'use strict';
// light of each palette colour (0 = none, 1 = full). Hand-set: the bright, saturated "light" colours shine; pale large
// surfaces (paper D/E, skin a/b, sand G) and the dark colours do not
const EMIT = {
  '7': 0.55, '6': 0.30, '5': 0.08,
  l: 1.0, m: 0.86, n: 0.62, o: 0.30, p: 0.62, q: 0.16,
  s: 0.30, t: 0.55, u: 0.12, w: 0.30,
  x: 0.85, y: 0.40, z: 0.06, B: 0.85, C: 0.36,
  g: 0.52, h: 0.10,
  a: 0.06, G: 0.10, D: 0.05, c: 0.08,
};
// a table for every colour at 4 bits a channel: the light of the nearest palette colour, scaled by how bright this
// colour is next to it (a palette colour dimmed by a fade glows less)
let LUT = null;
function buildLUT() {
  const pal = [];
  for (const k in BB.PAL) { const h = BB.PAL[k]; pal.push([parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), EMIT[k] || 0]); }
  LUT = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) {
    const r = ((i >> 8) & 15) * 17, g = ((i >> 4) & 15) * 17, b = (i & 15) * 17;
    let best = 1e9, e = 0, pm = 1;
    for (const P of pal) { const d = (P[0] - r) ** 2 + (P[1] - g) ** 2 + (P[2] - b) ** 2; if (d < best) { best = d; e = P[3]; pm = Math.max(P[0], P[1], P[2], 1); } }
    const m = Math.max(r, g, b);
    LUT[i] = best > 2600 ? 0 : e * Math.min(1, m / pm);   // far from every palette colour (blended art): no light
  }
}
// box blur of an image of C interleaved float channels, along rows then columns, radius r, in place (tmp: same size).
// Outside the picture counts as dark (the halo fades out at the screen's edges)
function blur(a, tmp, w, h, C, r) {
  const k = 1 / (2 * r + 1), rowLen = w * C;
  for (let y = 0; y < h; y++) {
    const o = y * rowLen;
    for (let c = 0; c < C; c++) {
      let s = 0;
      for (let i = 0; i <= r && i < w; i++) s += a[o + i * C + c];
      for (let x = 0, p = o + c; x < w; x++, p += C) {
        tmp[p] = s * k;
        if (x + r + 1 < w) s += a[p + (r + 1) * C];
        if (x >= r) s -= a[p - r * C];
      }
    }
  }
  // columns: a running sum per column, walking down the rows (in memory order)
  const sum = blur.sum && blur.sum.length >= rowLen ? blur.sum : (blur.sum = new Float32Array(rowLen));
  sum.fill(0, 0, rowLen);
  for (let i = 0; i <= r && i < h; i++) { const o = i * rowLen; for (let j = 0; j < rowLen; j++) sum[j] += tmp[o + j]; }
  for (let y = 0; y < h; y++) {
    const o = y * rowLen, add = y + r + 1 < h ? (y + r + 1) * rowLen : -1, sub = y >= r ? (y - r) * rowLen : -1;
    for (let j = 0; j < rowLen; j++) a[o + j] = sum[j] * k;
    if (add >= 0) for (let j = 0; j < rowLen; j++) sum[j] += tmp[add + j];
    if (sub >= 0) for (let j = 0; j < rowLen; j++) sum[j] -= tmp[sub + j];
  }
}
// make(w, h): the glow for a w×h game screen. run(src, dst, dw, dh, k): read the screen from the 2D context src, lay
// the glow over dst (dw×dh), k = strength (game.glow, default 1). Returns false when nothing on screen is lit.
// Every dot is read (a one-dot spark still glows), into blocks of 4×4 (the tight halo, 80×60 for YOKO) and 8×8 (the
// wide one, 40×30); the browser's smooth stretch of the small result does the last of the softening
// (the block size B is set per board in make)
// CSS saturate(1.08) as a matrix, times contrast(1.03)'s slope (the halo is added light: only the slope counts)
const GRADE_M = (() => { const s = 1.08, c = 1.03; return [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s].map(v => v * c); })();
function make(w, h, k) {
  if (!LUT) buildLUT();
  // a 640×480 board (BB.u 2, k): blocks of 8×8 and 16×16 dots, so the halo is as wide on the glass as on a 320×240 one
  const SH = k >= 2 ? 3 : 2, B = 1 << SH;
  const tw = Math.ceil(w / B), th = Math.ceil(h / B), ww = Math.ceil(tw / 2), wh = Math.ceil(th / 2), TN = tw * th, WN = ww * wh;
  const T = new Float32Array(TN * 3), Tt = new Float32Array(TN * 3);   // the light in 4×4 blocks (sums)
  const L = new Float32Array(TN);                                         // the plain brightness in 4×4 blocks (sums)
  const S = new Float32Array(TN);                                         // each block's own light before the blur (0..1)
  const W = new Float32Array(WN * 4), Wt = new Float32Array(WN * 4);   // 8×8 blocks: light + brightness, for the wide halo
  const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
  const cg = cv.getContext('2d', { willReadFrequently: true }), out = cg.createImageData(tw, th), O = out.data;
  for (let i = 3; i < O.length; i += 4) O[i] = 255;
  const N = B * B, k2m = B > 4 ? 3 : 1, LS = (k2m + 1) * (k2m + 1);   // dots in a block; the brightness from one dot in 4 (16 in the big blocks)
  let had = false;
  // grade: the screen's colour grading (CRT setting: saturate(1.08) contrast(1.03), app.js GRADE, now put on the small
  // game picture before the stretch) is put on the halo too, as when a CSS filter lay over the whole finished screen
  function run(src, dst, dw, dh, k, grade) { return calc(src, k, grade) && lay(dst, dw, dh); }
  // calc: work the glow out into the small canvas (cv) without laying it anywhere — the WebGL screen (app.js glScreen)
  // takes cv as a texture and adds it in its one pass. Returns false when nothing on screen is lit
  function calc(src, k, grade) {
    const M = grade ? GRADE_M : null;
    const D = src.getImageData(0, 0, w, h).data;
    T.fill(0); L.fill(0); let lit = 0;
    // gather: the light (each colour × its light) and the plain brightness, summed per block
    // (the brightness, only for the dimming over bright ground, from one dot in four)
    for (let y = 0; y < h; y++) {
      const ty = (y >> SH) * tw, ly = (y & k2m) === 0;
      for (let x = 0, p = y * w * 4; x < w; x++, p += 4) {
        const r = D[p], g = D[p + 1], b = D[p + 2];
        if (ly && (x & k2m) === 0) L[ty + (x >> SH)] += (r * 0.3 + g * 0.55 + b * 0.15) * LS;
        const e = LUT[((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)];
        if (e > 0) { const t = (ty + (x >> SH)) * 3; T[t] += r * e; T[t + 1] += g * e; T[t + 2] += b * e; lit++; }
      }
    }
    if (!lit) { had = false; return false; }
    for (let i = 0, t = 0; i < TN; i++, t += 3) { const m = T[t] > T[t + 1] ? T[t] : T[t + 1]; S[i] = Math.min(1, (m > T[t + 2] ? m : T[t + 2]) / (N * 150)); }
    // 8×8 blocks for the wide halo, from the 4×4 ones (before their blur)
    W.fill(0);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const j = y * tw + x, o = ((y >> 1) * ww + (x >> 1)) * 4, t = j * 3;
      W[o] += T[t] * 0.25; W[o + 1] += T[t + 1] * 0.25; W[o + 2] += T[t + 2] * 0.25; W[o + 3] += L[j] * 0.25;
    }
    blur(T, Tt, tw, th, 3, 1); blur(T, Tt, tw, th, 3, 1);     // tight halo: about 6 game pixels
    blur(W, Wt, ww, wh, 4, 2); blur(W, Wt, ww, wh, 4, 2);     // wide halo: about 24 game pixels
    // block sums → 0..255
    const kt = 1.15 * k / N, kw = 1.0 * k / N, kb = 1 / (N * 255);
    for (let y = 0; y < th; y++) {
      let fy = (y + 0.5) / 2 - 0.5; if (fy < 0) fy = 0; if (fy > wh - 1.001) fy = wh - 1.001;
      const y0 = fy | 0, vy = fy - y0, uy = 1 - vy;
      for (let x = 0; x < tw; x++) {
        let fx = (x + 0.5) / 2 - 0.5; if (fx < 0) fx = 0; if (fx > ww - 1.001) fx = ww - 1.001;
        const x0 = fx | 0, vx = fx - x0, ux = 1 - vx;
        const i00 = (y0 * ww + x0) * 4, i10 = i00 + ww * 4;
        const w00 = ux * uy, w01 = vx * uy, w10 = ux * vy, w11 = vx * vy;
        const i = y * tw + x, t = i * 3, o = i * 4;
        // the picture's own brightness around here (wide, 0..1): over bright ground the glow fades, so a lit sky or a
        // page of paper is not washed out; over the dark it shows in full. On the lit dots themselves less: the halo
        // goes around them, so a lamp or a big lit window keeps its own colour and edge instead of a flat glare
        const bg = (W[i00 + 3] * w00 + W[i00 + 7] * w01 + W[i10 + 3] * w10 + W[i10 + 7] * w11) * kb;
        let damp = 1.25 - bg * 1.9; if (damp > 1) damp = 1; else if (damp < 0.12) damp = 0.12;
        damp *= 1 - 0.7 * S[i];
        const r = (T[t] * kt + (W[i00] * w00 + W[i00 + 4] * w01 + W[i10] * w10 + W[i10 + 4] * w11) * kw) * damp;
        const g = (T[t + 1] * kt + (W[i00 + 1] * w00 + W[i00 + 5] * w01 + W[i10 + 1] * w10 + W[i10 + 5] * w11) * kw) * damp;
        const b = (T[t + 2] * kt + (W[i00 + 2] * w00 + W[i00 + 6] * w01 + W[i10 + 2] * w10 + W[i10 + 6] * w11) * kw) * damp;
        if (M) { O[o] = M[0] * r + M[1] * g + M[2] * b; O[o + 1] = M[3] * r + M[4] * g + M[5] * b; O[o + 2] = M[6] * r + M[7] * g + M[8] * b; }
        else { O[o] = r; O[o + 1] = g; O[o + 2] = b; }
      }
    }
    cg.putImageData(out, 0, 0);
    had = true;
    return true;
  }
  // lay the glow made last over dst (again, for the frames in between on a phone: app.js present)
  function lay(dst, dw, dh) {
    had = true;
    const op = dst.globalCompositeOperation, sm = dst.imageSmoothingEnabled;
    dst.globalCompositeOperation = 'lighter'; dst.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in dst) dst.imageSmoothingQuality = 'low';
    // the blocks' centres line up with the dots they were read from (the last block may hang over the edge)
    dst.drawImage(cv, 0, 0, tw * B * dw / w, th * B * dh / h);
    dst.globalCompositeOperation = op; dst.imageSmoothingEnabled = sm;
    return true;
  }
  return { w, h, B, run, calc, again: (dst, dw, dh) => had && lay(dst, dw, dh), get had() { return had; }, canvas: cv, tw, th };
}
window.BBGlow = { EMIT, make };
})();
