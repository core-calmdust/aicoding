// GHOST TRAIN (SFC): the miss's close-up (こあ 2026-12-17「やられた時に正面の方に拡大しながら飛んでくる」): Stella's
// ouch picture (build/spr/stella.json 'lumi_ouch:0:0', drawn by the browser's own sprites) turned and grown, frame by
// frame, as if she came at the screen; each frame at most 24 pieces of 16×16 (sprpack; tiles 0-95), about her middle.
// → frames for tools/pack.js (SPR_OUCH, in Stella's palettes); src/ouch.s plays them.
const SP = require('./sprpack');
const N = 16;                 // frames: 0 her size … N−1 the biggest, upright
const S1 = 3.6;               // the biggest scale
const TURN = Math.PI * 2;     // turned through this, slowing to upright

function frames() {
  const src = SP.load('stella').find(f => f.k === 'lumi_ouch:0:0');
  if (!src) throw new Error('ouch: no lumi_ouch in build/spr/stella.json');
  const d = Buffer.from(src.b64, 'base64'), W = src.w, H = src.h;
  const key = new Array(W * H).fill(null);
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] >= 128) key[i] = SP.snap(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const cx = W / 2, cy = H / 2, out = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), s = 1 + (S1 - 1) * Math.pow(u, 1.2), a = TURN * Math.pow(1 - u, 1.6);
    const R = Math.ceil(Math.hypot(W, H) * s / 2) + 1, w = R * 2, px = new Array(w * w).fill(null);
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - R) / s, dy = (y + 0.5 - R) / s;   // back to the source: turn by −a
      const sx = Math.floor(cx + dx * ca + dy * sa), sy = Math.floor(cy - dx * sa + dy * ca);
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) px[y * w + x] = key[sy * W + sx];
    }
    // trimmed to the dots
    let x0 = w, y0 = w, x1 = -1, y1 = -1;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (px[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const tw = x1 - x0 + 1, th = y1 - y0 + 1, t = new Array(tw * th);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) t[y * tw + x] = px[(y + y0) * w + x + x0];
    out.push({ k: 'ouch' + i, w: tw, h: th, ox: R - x0, oy: R - y0, px: t });
  }
  return out;
}
module.exports = { frames, N };
if (require.main === module) { const f = frames(); const st = SP.packGroup(SP.load('stella')); const r = SP.packGroup(f, { pals: st.palKeys, maxPieces: 99 });
  console.log(r.frames.map(b => b[0]).join(' '), 'bytes', r.frames.reduce((a, b) => a + b.length, 0)); }
