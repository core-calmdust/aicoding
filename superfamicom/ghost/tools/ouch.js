// GHOST TRAIN (SFC): the miss's close-up (こあ 2026-12-17「やられた時に正面の方に拡大しながら飛んでくる」, then
// 「トロッコごと」): the cart with Stella's ouch pose on it (build/spr/cart.json 'cart0:0' + stella.json 'lumi_ouch:0:0',
// drawn by the browser's own sprites) turned and grown, frame by frame, as if it came at the screen; each frame at most
// 24 pieces of 16×16 (sprpack; tiles 0-95), about the picture's middle (0, −14 from the cart's origin).
// → frames for tools/pack.js (SPR_OUCH, in Stella's two palettes and the cart's: a piece is drawn once per palette it
// needs); src/ouch.s plays them. The size is the ROM's to say: 2.4× is about 28KB (2.6× would be 30KB and 25 pieces).
const SP = require('./sprpack');
const N = 16;                 // frames: 0 its own size … N−1 the biggest, upright
const SCALE = 2.4;            // the biggest scale
const TURN = Math.PI * 2;     // turned through this, slowing to upright

// the picture: the cart (cart0:0, its origin at 16, 14) with her ouch pose on it (origin 15, 28), as DrawCart puts them
function source() {
  const c = SP.load('cart').find(f => f.k === 'cart0:0'), st = SP.load('stella').find(f => f.k === 'lumi_ouch:0:0');
  if (!c || !st) throw new Error('ouch: no cart0:0 / lumi_ouch:0:0 in build/spr');
  const X0 = -Math.max(c.ox, st.ox), Y0 = -Math.max(c.oy, st.oy);
  const X1 = Math.max(c.w - c.ox, st.w - st.ox), Y1 = Math.max(c.h - c.oy, st.h - st.oy), W = X1 - X0, H = Y1 - Y0;
  const key = new Array(W * H).fill(null);
  for (const f of [c, st]) { const d = Buffer.from(f.b64, 'base64');   // (she over the cart)
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = y * f.w + x; if (d[i * 4 + 3] >= 128) key[(y - f.oy - Y0) * W + x - f.ox - X0] = SP.snap(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); } }
  return { W, H, key, X0, Y0 };
}
function frames(S1 = SCALE) {
  const { W, H, key } = source();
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
module.exports = { frames, source, N };
if (require.main === module) { const f = frames(); const st = SP.packGroup(SP.load('stella')), ca = SP.packGroup(SP.load('cart'));
  const r = SP.packGroup(f, { pals: [...st.palKeys, ...ca.palKeys], maxPieces: 99 });
  console.log(r.frames.map(b => b[0]).join(' '), 'bytes', r.frames.reduce((a, b) => a + b.length, 0)); }
