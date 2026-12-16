/* CART RUSH — the pseudo-3D picture (claude/bitbox-cart-spec.md §4).
   One pass near to far into a 704×560 buffer of 32-bit dots, a dot written only while it is still empty, so what is
   nearer hides what is behind with no sorting. Per segment ("slab"): the things in the air, what stands on it (timber
   sets, lamps, crystals, gems, rocks), the floor or the deck between the rails, the two walls, the ceiling, and the deep
   under a trestle (the canyon, the lake, the lava). What is left empty is the backdrop: the tunnel's dark, a cavern's far
   walls or the sky, a 360° panorama turning with the line (sky.js).
   Light: every segment carries the light of its place and its lamps (world.js AMB); the helmet lamp adds a cone along the
   rails that reaches some 70 segments. Dots that give their own light (lamp glass, lava, crystal veins, a gem's spark:
   alpha 254) are not darkened. Over the picture the glows are laid with 'lighter' (lamps, torches, crystals, lava).
   The buffer is bigger than the screen so the lean can turn it without its corners showing. draw() only reads the state. */
(function () {
'use strict';
const A = window.CartArt, W = window.CartWorld, { BP } = A;
const SW = 640, SH = 480, BW = 704, BH = 560, OX = 32, OY = 40, CX = BW / 2, DRAW = 230;
const TPU = W.TPU;
let cvs = null, ctxB = null, img = null, u32 = null, kb = null;
const PX = new Float32Array(DRAW + 2), PZ = new Float32Array(DRAW + 2), SXa = new Float32Array(DRAW + 2), SYa = new Float32Array(DRAW + 2), SSa = new Float32Array(DRAW + 2), II = new Int32Array(DRAW + 2);
const LR = new Float32Array(DRAW + 2), LG = new Float32Array(DRAW + 2), LB = new Float32Array(DRAW + 2), HL = new Float32Array(DRAW + 2), FA = new Float32Array(DRAW + 2), HX = new Float32Array(DRAW + 2);
const glows = [], BINS = [], TU = new Float32Array(1);
const CONE = new Float32Array(33); for (let i = 0; i <= 32; i++) CONE[i] = Math.exp(-(i / 8) * (i / 8) * 1.6);
function init() {
  if (cvs) return;
  cvs = A.cv(BW, BH); ctxB = cvs.getContext('2d'); img = ctxB.createImageData(BW, BH); u32 = new Uint32Array(img.data.buffer); kb = new Uint16Array(BW * BH);
}

/* ---------------- glow sprites ---------------- */
const GLOWC = {};
function glowCv(col, n) {
  const key = col + n; if (GLOWC[key]) return GLOWC[key];
  const c = A.cv(n, n), g = c.getContext('2d'), rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [r, gg, b] = A.hex(col);
  rg.addColorStop(0, `rgba(${r},${gg},${b},0.9)`); rg.addColorStop(0.25, `rgba(${r},${gg},${b},0.42)`); rg.addColorStop(0.6, `rgba(${r},${gg},${b},0.12)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, n, n); GLOWC[key] = c; return c;
}

/* ---------------- sprites into the buffer, lit ---------------- */
let FOGC = [0, 0, 0];
function pick(sp, s) { let lv = sp; for (const m of sp.m) { if (m.u >= s) lv = m; else break; } return lv; }
// a sprite at (x, y) = its anchor on the buffer, s dots a world unit; kk the depth tag; light lr/lg/lb (256 = as painted);
// fa fog 0..256; flip; vs a squash of its height
function blit(sp, x, y, s, kk, lr, lg, lb, fa, flip, vs) {
  const lv = pick(sp, s), k = s / lv.u, d = lv.d, w = lv.w, h = lv.h, ky = k * (vs || 1);
  const x0 = x - lv.ax * k, y0 = y - lv.ay * ky, x1 = x0 + w * k, y1 = y0 + h * ky;
  const ya = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(BH - 1, Math.ceil(y1 - 0.5) - 1);
  const xa = Math.max(0, Math.ceil(x0 - 0.5)), xb = Math.min(BW - 1, Math.ceil(x1 - 0.5) - 1);
  if (xa > xb || ya > yb) return;
  const ik = 1 / k, iky = 1 / ky, ia = 256 - fa, fr = FOGC[0] * fa, fg = FOGC[1] * fa, fb = FOGC[2] * fa;
  const mr = lr * ia >> 8, mg = lg * ia >> 8, mb = lb * ia >> 8;
  for (let yy = ya; yy <= yb; yy++) {
    const sy = ((yy + 0.5 - y0) * iky) | 0; if (sy < 0 || sy >= h) continue;
    const row = sy * w, o = yy * BW;
    let sxf = (xa + 0.5 - x0) * ik;
    for (let xx = xa; xx <= xb; xx++, sxf += ik) {
      const q = o + xx; if (u32[q] > 1) continue;
      let sx = sxf | 0; if (sx >= w) continue; if (flip) sx = w - 1 - sx;
      const v = d[row + sx]; if (!v) continue;
      let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
      if ((v >>> 24) === 254) { r = (r * ia + fr) >> 8; g = (g * ia + fg) >> 8; b = (b * ia + fb) >> 8; }
      else { r = (r * mr + fr) >> 8; g = (g * mg + fg) >> 8; b = (b * mb + fb) >> 8; if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255; }
      u32[q] = (0xff000000 | b << 16 | g << 8 | r) >>> 0; kb[q] = kk;
    }
  }
}
// a soft shadow under the cart: marks dots that the floor rows then darken
const SHADE = 0x00000001;

/* =====================================================================================================
   draw(g, V): g the 640×480 screen. V = { tk, cam: { z, x, y, hd, f, hor, roll, shx, shy }, tex (CartWorld.textures),
   props (CartProps), S (the game state), t, air: [{ z, x, y, sp | fn, glow }], head: { z, x } (the helmet lamp), flash }
   ===================================================================================================== */
function draw(g, V) {
  init();
  const { tk, cam: C, tex, props: PR } = V, N = tk.N, f = C.f, hor = C.hor + OY, t = V.t | 0, look = tk.look;
  u32.fill(0); kb.fill(0); glows.length = 0;
  const cz = C.z, base = Math.floor(cz), hdc = C.hd, wrap = tk.loop;
  const idx = i => wrap ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i));
  const ic = idx(Math.floor(cz)), ofc = tk.OF[ic];
  const env = tk.ENV[idx(Math.floor(cz) + 3)], bk = tk.BK[idx(Math.floor(cz) + 4)];
  FOGC = bk === 'dark' ? look.fog : bk === 'sky' ? look.fogS : look.fogS.map((v, k) => (v + look.fog[k]) >> 1);
  const FOG = bk === 'sky' ? 260 : bk === 'dark' ? 150 : 190;
  const head = V.head || { z: cz + 4, x: 0 }, flash = V.flash || 0;
  // ---- where each segment's near edge is on the screen, and its light ----
  let xo = 0;
  { const i0 = ic; xo = Math.sin(tk.HD[i0] + tk.C[i0] * (cz - Math.floor(cz)) - hdc) * (base - cz); }
  let last = DRAW;
  for (let k = 0; k <= DRAW; k++) {
    const ii = base + k; if (!wrap && ii >= N) { last = k - 1; break; }
    const i = idx(ii); II[k] = i;
    const dz = base + k - cz; PZ[k] = dz; PX[k] = xo + tk.OF[i] - ofc;
    const s = f / dz; SSa[k] = s;
    SXa[k] = CX + (PX[k] - C.x) * s; SYa[k] = hor - (tk.Y[i] - C.y) * s;
    xo += Math.sin(tk.HD[i] + tk.C[i] * 0.5 - hdc);
    // light: the place's, the helmet lamp's (by the distance from the cart), a flash
    const hz = ii - head.z, hl = hz < -1 ? 0 : 1.2 * Math.min(1, (hz + 1) / 7) * Math.pow(Math.max(0, 1 - Math.max(0, hz) / 72), 1.25) * 256;
    HL[k] = hl; HX[k] = head.x;
    LR[k] = Math.max(34, tk.AMB[i * 3]) + flash; LG[k] = Math.max(30, tk.AMB[i * 3 + 1]) + flash; LB[k] = Math.max(30, tk.AMB[i * 3 + 2]) + flash;
    const q = dz / FOG; FA[k] = q <= 0.3 ? 0 : Math.min(250, ((q - 0.3) / 0.7) ** 1.15 * 250);
  }
  if (last < 1) last = 1;
  // the slab the camera stands in: its near edge pulled up to just ahead of the eye (TU: how far into the segment)
  TU[0] = 0;
  if (PZ[0] < 0.36) {
    const u = (0.36 - PZ[0]) / (PZ[1] - PZ[0]), i0 = II[0], j0 = wrap ? idx(base + 1) : Math.min(N, i0 + 1);
    PZ[0] = 0.36; PX[0] = PX[0] + (PX[1] - PX[0]) * u; TU[0] = u;
    const s = f / 0.36; SSa[0] = s; SXa[0] = CX + (PX[0] - C.x) * s; SYa[0] = hor - (tk.Y[i0] + (tk.Y[j0] - tk.Y[i0]) * u - C.y) * s;
  }
  // things in the air by segment
  const bins = BINS; for (let k = 0; k <= DRAW; k++) if (bins[k]) bins[k].length = 0;
  if (V.air) for (const o of V.air) { const kk = Math.floor(o.z) - base; if (kk >= -1 && kk < last) (bins[Math.max(0, kk)] || (bins[Math.max(0, kk)] = [])).push(o); }
  // ---- near to far ----
  for (let k = 0; k < last; k++) {
    const i = II[k], z1 = PZ[k], z2 = PZ[k + 1];
    if (z2 < 0.35) continue;
    const s1 = SSa[k], tag = k + 1, fa = FA[k] | 0;
    const lr = LR[k], lg = LG[k], lb = LB[k];
    const air = bins[k];
    if (air) for (const o of air) airThing(o, k, C, hor, tag, fa, PR, t, lr, lg, lb);
    const objs = tk.OBJ[i];
    if (objs) for (let q = objs.length - 1; q >= 0; q--) standing(objs[q], k, i, s1, z1, C, hor, tag, fa, PR, t, V, lr, lg, lb);
    if (z1 < 0.35) continue;
    floorRows(tk, tex, k, i, z1, z2, f, t, V, false);
    walls(tk, tex, k, i, z1, z2, f, C, hor, t);
    if (tk.CH[i] > 0) ceilRows(tk, tex, k, i, z1, z2, f, C, hor);
    if (tk.DP[i] > 0) floorRows(tk, tex, k, i, z1, z2, f, t, V, true, C, hor);
    else if (!(tk.WL[i] > 0) && tk.FT[i] !== 'cave') floorRows(tk, tex, k, i, z1, z2, f, t, V, 'wide', C, hor);
  }
  // ---- the backdrop ----
  backdrop(bk, C, hor, t, V);
  ctxB.putImageData(img, 0, 0);
  // ---- the lights over it ----
  ctxB.save(); ctxB.globalCompositeOperation = 'lighter'; ctxB.imageSmoothingEnabled = true;
  for (const L of glows) {
    const qx = L.x | 0, qy = L.y | 0;
    if (qx >= 0 && qy >= 0 && qx < BW && qy < BH) { const kt = kb[qy * BW + qx]; if (kt && kt < L.k - 1) continue; }
    ctxB.globalAlpha = Math.min(1, L.a);
    const c = glowCv(L.col, 64); ctxB.drawImage(c, L.x - L.r, L.y - L.r * (L.sq || 1), L.r * 2, L.r * 2 * (L.sq || 1));
  }
  ctxB.restore();
  if (V.overlay) V.overlay(ctxB, { proj: (z, x, y) => project(z, x, y, C, hor, f, cz, base, last) });
  const roll = C.roll || 0, sx = C.shx || 0, sy = C.shy || 0;
  if (Math.abs(roll) < 0.003) g.drawImage(cvs, -OX + sx, -OY + sy);
  else { g.save(); g.translate(SW / 2 + sx, SH / 2 + sy); g.rotate(-roll); g.imageSmoothingEnabled = false; g.drawImage(cvs, -CX, -(BH / 2)); g.restore(); }
}
// a place in the world (segment z, x across from the line there, y world height) → the buffer (x, y, s)
function project(z, x, y, C, hor, f, cz, base, last) {
  const dz = z - cz; if (dz < 0.3) return null;
  const kk = Math.floor(z) - base; let px;
  if (kk < 0) px = PX[0] + (PX[1] - PX[0]) * (z - base);
  else if (kk >= last) return null;
  else px = Math.abs(PX[kk + 1] - PX[kk]) > 1.5 ? PX[kk] : PX[kk] + (PX[kk + 1] - PX[kk]) * (z - Math.floor(z));
  const s = f / dz; return { x: CX + (px + x - C.x) * s, y: hor - (y - C.y) * s, s };
}
function lvOf(T, tpd) { let L = 0; if (tpd > 1.5) L = tpd > 12 ? 4 : tpd > 6 ? 3 : tpd > 3 ? 2 : 1; return T[Math.min(L, T.length - 1)]; }
// the floor (rails, ties, the drift's floor), a trestle's deck, or the deep under it (deep: true; 'wide': the open ground
// out beyond a narrow floor texture)
function floorRows(tk, tex, k, i, z1, z2, f, t, V, deep, C, hor) {
  let ya = SYa[k], yb = SYa[k + 1], T, wtex;
  const dp = tk.DP[i];
  if (deep === true) {
    const dk = tk.DK[i]; T = tex.deepOf(dk); wtex = 1;
    ya = hor - (tk.Y[i] - dp - C.y) * SSa[k]; yb = hor - (tk.Y[i + 1 < tk.N ? i + 1 : i] - tk.DP[i + 1 < tk.N ? i + 1 : i] - C.y) * SSa[k + 1];
    if (!(tk.DP[i + 1 < tk.N ? i + 1 : i] > 0)) yb = hor - (tk.Y[i] - dp - C.y) * SSa[k + 1];
  } else if (deep === 'wide') { T = tex.floor.cave; wtex = 1; }
  else {
    let ft = tk.FT[i];
    if (ft === 'deck' && V.S && V.S.cr) { const g2 = W.gapAt(tk, i + 0.5, V.S); if (g2) ft = 'broken'; }
    T = tex.floor[ft] || tex.floor.bed;
  }
  if (!(yb < ya - 0.001)) return;
  const ra = Math.max(0, Math.ceil(yb - 0.5)), rb = Math.min(BH - 1, Math.ceil(ya - 0.5) - 1);
  if (ra > rb) return;
  const iz1 = 1 / z1, iz2 = 1 / z2, tag = k + 1;
  const x0a = SXa[k], x0b = SXa[k + 1];
  const wl = tk.WL[i], wr = tk.WR[i], hasW = wl > 0 || wr > 0;
  const fr0 = tk.FR[i], emisOK = true;
  const lrA = LR[k], lgA = LG[k], lbA = LB[k], lrB = LR[k + 1], lgB = LG[k + 1], lbB = LB[k + 1], hA = HL[k], hB = HL[k + 1];
  const deepK = deep === true ? 0.45 : 1;
  for (let y = ra; y <= rb; y++) {
    const tt = (ya - (y + 0.5)) / (ya - yb), izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
    const tp = Math.min(1, Math.max(0, (zz - z1) / (z2 - z1))), cxr = x0a + (x0b - x0a) * tp, s = f * izz;
    const lv = lvOf(T, TPU / s), tw = lv.w, th = lv.h, d = lv.d, sh = T[0].w / tw;
    let row;
    const tq = k ? tp : TU[0] + (1 - TU[0]) * tp;
    if (deep) row = ((((i + tq) * TPU / sh) | 0) % th + th) % th;
    else row = Math.min(th - 1, ((fr0 + tq * 16) / sh) | 0) % th;
    const ro = row * tw;
    const step = TPU / s / sh; let tc = (T[0].w / 2) / sh + (0.5 - cxr) * step;
    // the row's light and fog
    const lr = (lrA + (lrB - lrA) * tp) * deepK, lg = (lgA + (lgB - lgA) * tp) * deepK, lb = (lbA + (lbB - lbA) * tp) * deepK, hl = (hA + (hB - hA) * tp) * (deep === true ? 0.15 : 1);
    const fa = (FA[k] + (FA[k + 1] - FA[k]) * tp) | 0, ia = 256 - fa;
    const fr = FOGC[0] * fa, fg = FOGC[1] * fa, fb = FOGC[2] * fa;
    // the lamp's cone: its middle on this row, its half width in dots
    const hx = cxr + HX[k] * s, hw = (1.4 + (zz - 4) * 0.07) * s, ihw = 8 / Math.max(1, hw);
    let xa = 0, xb = BW - 1;
    if (hasW && deep !== 'wide') { xa = Math.max(0, Math.floor(cxr - (wl || 40) * s)); xb = Math.min(BW - 1, Math.ceil(cxr + (wr || 40) * s)); }
    if (deep === 'wide') { const lim = (W.FW / 2) / TPU * s; tc += 0; void lim; }
    const o = y * BW;
    tc += step * xa;
    for (let x = xa; x <= xb; x++, tc += step) {
      const qq = o + x, cur = u32[qq]; if (cur > 1) continue;
      let cc = tc | 0;
      if (cc < 0 || cc >= tw) { if (deep) { cc = ((cc % tw) + tw) % tw; } else continue; }
      const v = d[ro + cc]; if (!v) continue;
      let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
      if ((v >>> 24) === 254 && emisOK) {
        if (deep === true && tk.look === W.LOOK.magma) { const w2 = Math.sin((cc + t * 0.7) * 0.15 + row * 0.2) * 22; r = Math.min(255, r + w2); g = Math.min(255, Math.max(0, g + w2 * 0.6)); }
        r = (r * ia + fr) >> 8; g = (g * ia + fg) >> 8; b = (b * ia + fb) >> 8;
      } else {
        let di = Math.abs(x - hx) * ihw; di = di > 32 ? 32 : di | 0;
        const hh = hl * CONE[di];
        let mr = lr + hh, mg = lg + hh * 0.94, mb = lb + hh * 0.8;
        if (cur === 1) { mr *= 0.45; mg *= 0.45; mb *= 0.45; }
        r = ((r * mr >> 8) * ia + fr) >> 8; g = ((g * mg >> 8) * ia + fg) >> 8; b = ((b * mb >> 8) * ia + fb) >> 8;
        if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
      }
      u32[qq] = (0xff000000 | b << 16 | g << 8 | r) >>> 0; kb[qq] = tag;
    }
  }
}
// the two walls of the slab: vertical planes at -WL and +WR, from the floor (or the bottom of the pit) to the ceiling
function walls(tk, tex, k, i, z1, z2, f, C, hor, t) {
  const s1 = SSa[k], s2 = SSa[k + 1], tag = k + 1;
  const j = i + 1 < tk.N ? i + 1 : i;
  const yBot = tk.Y[i] - tk.DP[i], yBot2 = tk.Y[j] - (tk.DP[j] > 0 ? tk.DP[j] : 0);
  for (const sd of [-1, 1]) {
    const Wd = sd < 0 ? tk.WL[i] : tk.WR[i]; if (!(Wd > 0)) continue;
    const top = tk.CH[i] > 0 ? tk.CH[i] : 9;
    const xn = SXa[k] + sd * Wd * s1, xf = SXa[k + 1] + sd * Wd * s2;
    if (sd < 0 ? xn >= xf - 0.01 : xn <= xf + 0.01) continue;   // its back to us
    const ytn = hor - (tk.Y[i] + top - C.y) * s1, ytf = hor - (tk.Y[j] + top - C.y) * s2;
    const ybn = hor - (yBot - C.y) * s1, ybf = hor - (yBot2 - C.y) * s2;
    const T = tex.wall[tk.WT[i]] || tex.wall.tun;
    const xa = Math.max(0, Math.ceil(Math.min(xn, xf) - 0.5)), xb = Math.min(BW - 1, Math.ceil(Math.max(xn, xf) - 0.5) - 1);
    const iz1 = 1 / z1, iz2 = 1 / z2;
    const hgt = top + tk.DP[i];
    const lrA = LR[k] * 0.85, lgA = LG[k] * 0.85, lbA = LB[k] * 0.85, lrB = LR[k + 1] * 0.85, lgB = LG[k + 1] * 0.85, lbB = LB[k + 1] * 0.85;
    const fA = FA[k], fB = FA[k + 1];
    for (let x = xa; x <= xb; x++) {
      const tt = (x + 0.5 - xn) / (xf - xn); if (tt < 0 || tt > 1) continue;
      const izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz, tp = Math.min(1, Math.max(0, (zz - z1) / (z2 - z1))), s = f * izz;
      const yt = ytn + (ytf - ytn) * tt, yb = ybn + (ybf - ybn) * tt;
      const ya = Math.max(0, Math.ceil(yt - 0.5)), yz = Math.min(BH - 1, Math.ceil(yb - 0.5) - 1); if (ya > yz) continue;
      const lv = lvOf(T, TPU / s), tw = lv.w, th = lv.h, d = lv.d, sh = T[0].w / tw;
      const tq = k ? tp : TU[0] + (1 - TU[0]) * tp, cc = (((((i + tq) * TPU) / sh) | 0) % tw + tw) % tw;
      // light: the slab's, and the helmet lamp a little (walls are off its axis)
      const hh = (HL[k] + (HL[k + 1] - HL[k]) * tp) * 0.5 * CONE[Math.min(32, ((Wd - Math.abs(HX[k])) / (1.3 + zz * 0.07) * 8) | 0)];
      const lr = lrA + (lrB - lrA) * tp + hh, lg = lgA + (lgB - lgA) * tp + hh * 0.94, lb = lbA + (lbB - lbA) * tp + hh * 0.8;
      const fa = (fA + (fB - fA) * tp) | 0, ia = 256 - fa, fr = FOGC[0] * fa, fg = FOGC[1] * fa, fb = FOGC[2] * fa;
      const vstep = hgt * TPU / sh / Math.max(1, yb - yt);
      let tv = (th - 1) - ((yb - (ya + 0.5)) * vstep);   // the texture's bottom row is the wall's foot
      for (let y = ya; y <= yz; y++, tv += vstep) {
        const qq = y * BW + x; if (u32[qq] > 1) continue;
        let rr = (tv | 0) % th; if (rr < 0) rr += th;
        const v = d[rr * tw + cc]; if (!v) continue;
        let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
        if ((v >>> 24) === 254) { r = (r * ia + fr) >> 8; g = (g * ia + fg) >> 8; b = (b * ia + fb) >> 8; }
        else { r = ((r * lr >> 8) * ia + fr) >> 8; g = ((g * lg >> 8) * ia + fg) >> 8; b = ((b * lb >> 8) * ia + fb) >> 8; if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255; }
        u32[qq] = (0xff000000 | b << 16 | g << 8 | r) >>> 0; kb[qq] = tag;
      }
    }
  }
}
function ceilRows(tk, tex, k, i, z1, z2, f, C, hor) {
  const j = i + 1 < tk.N ? i + 1 : i;
  const ya = hor - (tk.Y[i] + tk.CH[i] - C.y) * SSa[k], yb = hor - (tk.Y[j] + (tk.CH[j] > 0 ? tk.CH[j] : tk.CH[i]) - C.y) * SSa[k + 1];
  if (!(yb > ya + 0.001)) return;
  const ra = Math.max(0, Math.ceil(ya - 0.5)), rb = Math.min(BH - 1, Math.ceil(yb - 0.5) - 1); if (ra > rb) return;
  const T = tex.ceil, iz1 = 1 / z1, iz2 = 1 / z2, tag = k + 1, x0a = SXa[k], x0b = SXa[k + 1], wl = tk.WL[i] || 8, wr = tk.WR[i] || 8;
  for (let y = ra; y <= rb; y++) {
    const tt = ((y + 0.5) - ya) / (yb - ya), izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
    const tp = Math.min(1, Math.max(0, (zz - z1) / (z2 - z1))), cxr = x0a + (x0b - x0a) * tp, s = f * izz;
    const lv = lvOf(T, TPU / s), tw = lv.w, th = lv.h, d = lv.d, sh = T[0].w / tw;
    const tq = k ? tp : TU[0] + (1 - TU[0]) * tp, row = ((((i + tq) * TPU / sh) | 0) % th + th) % th, ro = row * tw, step = TPU / s / sh;
    const hh = (HL[k] + (HL[k + 1] - HL[k]) * tp) * 0.32;
    const lr = (LR[k] + (LR[k + 1] - LR[k]) * tp) * 0.7 + hh, lg = (LG[k] + (LG[k + 1] - LG[k]) * tp) * 0.7 + hh * 0.94, lb = (LB[k] + (LB[k + 1] - LB[k]) * tp) * 0.7 + hh * 0.8;
    const fa = (FA[k] + (FA[k + 1] - FA[k]) * tp) | 0, ia = 256 - fa, fr = FOGC[0] * fa, fg = FOGC[1] * fa, fb = FOGC[2] * fa;
    const xa = Math.max(0, Math.floor(cxr - wl * s)), xb = Math.min(BW - 1, Math.ceil(cxr + wr * s));
    let tc = (T[0].w / 2) / sh + (xa + 0.5 - cxr) * step;
    const o = y * BW;
    for (let x = xa; x <= xb; x++, tc += step) {
      const qq = o + x; if (u32[qq] > 1) continue;
      let cc = tc | 0; cc = ((cc % tw) + tw) % tw;
      const v = d[ro + cc]; if (!v) continue;
      let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
      if ((v >>> 24) === 254) { r = (r * ia + fr) >> 8; g = (g * ia + fg) >> 8; b = (b * ia + fb) >> 8; }
      else { r = ((r * lr >> 8) * ia + fr) >> 8; g = ((g * lg >> 8) * ia + fg) >> 8; b = ((b * lb >> 8) * ia + fb) >> 8; if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255; }
      u32[qq] = (0xff000000 | b << 16 | g << 8 | r) >>> 0; kb[qq] = tag;
    }
  }
}
// what is left: the dark of the drift ahead, a cavern's far walls, or the sky
function backdrop(bk, C, hor, t, V) {
  const pano = window.CartSky.pano(bk);
  if (!pano) {
    const fc = FOGC, v = (0xff000000 | fc[2] << 16 | fc[1] << 8 | fc[0]) >>> 0;
    for (let q = 0; q < BW * BH; q++) if (!u32[q]) u32[q] = v;
    return;
  }
  const PW = pano.w, PH = pano.h, PHOR = pano.hor, d = pano.d;
  const off = ((((-C.hd) * PW / (Math.PI * 2)) % PW) + PW) % PW | 0;
  for (let y = 0; y < BH; y++) {
    const py = Math.floor(y - hor + PHOR); const pr = Math.max(0, Math.min(PH - 1, py)) * PW, o = y * BW;
    for (let x = 0; x < BW; x++) {
      if (u32[o + x]) continue;
      let px = off + x - CX + PW; px %= PW;
      u32[o + x] = d[pr + px];
    }
  }
  if (pano.live) pano.live(u32, kb, BW, BH, off, hor - PHOR, t, glows);
}
// ---- one standing thing ----
function standing(o, k, i, s, z, C, hor, tag, fa, PR, t, V, lr, lg, lb) {
  const tk = V.tk, fz = o.z - Math.floor(o.z), px = Math.abs(PX[k + 1] - PX[k]) > 1.5 ? PX[k] : PX[k] + (PX[k + 1] - PX[k]) * fz, dz = o.z - C.z; if (dz < 0.4) return;   // (no easing across a fork's jump in the line)
  const ss = C.f / dz, gy = tk.Y[i] + (tk.Y[i + 1 < tk.N ? i + 1 : i] - tk.Y[i]) * fz;
  const sx = CX + (px - C.x) * ss, yb = hor - (gy - C.y) * ss;
  const x = sx + (o.x || 0) * ss;
  if (x < -40 * ss - 300 || x > BW + 40 * ss + 300) return;
  // the helmet lamp on what stands near the rails
  const hh = HL[k] * CONE[Math.min(32, (Math.abs((o.x || 0) - HX[k]) / (1.3 + dz * 0.07) * 8) | 0)] * 0.8;
  const Lr = lr + hh, Lg = lg + hh * 0.94, Lb = lb + hh * 0.8;
  const S = V.S;
  switch (o.k) {
    case 'item': {
      const it = o.it; if (S && S.got && S.got[it.id]) return;
      const sp = PR.item[it.k]; const bob = Math.sin(t * 0.09 + it.i) * 0.08, spin = it.k === 'tm' ? 1 : Math.abs(Math.cos(t * 0.06 + it.i * 0.7));
      const yy = hor - (gy + it.y + bob - C.y) * ss;
      blit(sp, x, yy, ss, tag, Math.max(Lr, 200), Math.max(Lg, 200), Math.max(Lb, 200), fa >> 1, false, 1);
      void spin;
      const gc = { rb: BP.rb3, em: BP.em3, cr: BP.cr4, dm: BP.white, gd: BP.gd4, tm: BP.gd3 }[it.k];
      glows.push({ x, y: yy - 0.25 * ss, r: (it.k === 'dm' ? 1.4 : 0.8) * ss + 2, col: gc, a: it.k === 'dm' ? 0.75 : 0.45, k: tag });
      if (((t + it.i * 7) % 50) < 4) glows.push({ x: x + 0.2 * ss, y: yy - 0.5 * ss, r: 0.5 * ss + 4, col: BP.white, a: 0.9, k: tag });
      return;
    }
    case 'set': blit(PR.set(o.th, o.w, o.h), sx, yb, ss, tag, Lr, Lg, Lb, fa); return;
    case 'lamp': { const yy = hor - (gy + o.y - C.y) * ss, sw = Math.sin(t * 0.05 + i) * 0.06 * ss; blit(PR.lamp, x + sw, yy, ss, tag, Lr, Lg, Lb, fa); glows.push({ x: x + sw, y: yy + 0.55 * ss, r: 1.7 * ss + 6, col: o.th === 'crystal' || o.th === 'ice' ? BP.cr4 : BP.f4, a: 0.85, k: tag }); return; }
    case 'torch': { blit(PR.torch, x, yb, ss, tag, Lr, Lg, Lb, fa); const fl = 1 + 0.12 * Math.sin(t * 0.5 + i); glows.push({ x, y: yb - 2.3 * ss, r: 1.6 * fl * ss + 6, col: BP.f3, a: 0.85, k: tag }); return; }
    case 'lampPost': { blit(PR.lampPost, x, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x, y: yb - 3.1 * ss, r: 1.8 * ss + 6, col: BP.f4, a: 0.9, k: tag }); return; }
    case 'prop': blit(PR.prop(o.th, o.v), x, yb, ss, tag, Lr, Lg, Lb, fa, o.x > 0 && o.v !== 1 && o.v !== 4); return;   // mirrored on the right, not the ones with words
    case 'crys': { const sp = PR.crys(o.v); blit(sp, x, yb, ss * (o.wall ? 0.8 : 1.3), tag, Lr, Lg, Lb, fa, o.x > 0); glows.push({ x, y: yb - 0.8 * ss, r: 1.8 * ss + 4, col: o.v & 1 ? BP.vi3 : BP.cr3, a: 0.5 + 0.15 * Math.sin(t * 0.04 + i), k: tag }); return; }
    case 'icl': { const yy = hor - (gy + o.y - C.y) * ss; blit(PR.icicles(o.v), x, yy, ss, tag, Lr, Lg, Lb, fa); return; }
    case 'vent': { blit(PR.vent, x, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x, y: yb - 0.8 * ss, r: 1.8 * ss + 4, col: BP.f2, a: 0.6 + 0.2 * Math.sin(t * 0.1 + i), k: tag }); return; }
    case 'statue': blit(PR.statue, x, yb, ss, tag, Lr, Lg, Lb, fa, o.x > 0); return;
    case 'pillar': blit(PR.pillar(o.th, o.h), x, yb, ss, tag, Lr, Lg, Lb, fa); return;
    case 'big': { const dy = o.out ? -o.dp : 0, yy = hor - (gy + dy - C.y) * ss; blit(PR.big(o.th, o.v), x, yy, ss, tag, Lr * 0.9, Lg * 0.9, Lb * 0.9, fa, o.sd > 0); if (o.th === 'crystal') glows.push({ x, y: yy - 4 * ss, r: 3 * ss + 4, col: BP.cr3, a: 0.35, k: tag }); if (o.th === 'magma' && o.v < 2) glows.push({ x, y: yy - 3 * ss, r: 3.5 * ss + 4, col: BP.f2, a: 0.4, k: tag }); return; }
    case 'far': { const yy = hor - (gy - o.dp - C.y) * ss; blit(PR.far(o.th, o.v), x, yy, ss, tag, Lr, Lg, Lb, fa); return; }
    case 'bent': { blit(PR.bent(o.th, o.dp), sx, yb, ss, tag, Lr * 0.9, Lg * 0.9, Lb * 0.9, fa); return; }
    case 'portal': { const sp = PR.portal(o.th, o.w, o.h, o.out); blit(sp, sx, yb, ss, tag, Lr, Lg, Lb, fa); for (const sd of [-1, 1]) glows.push({ x: sx + sd * (o.w + 0.4) * ss, y: yb - (o.h - 0.6) * ss, r: 1.4 * ss + 4, col: BP.f4, a: 0.8, k: tag }); return; }
    case 'forkwall': {
      const F = tk.forks[o.fork], sp = PR.forkwall(o.th, F.side, o.sign); blit(sp, sx, yb, ss, tag, Lr, Lg, Lb, fa);
      for (const sd of [-1, 1]) glows.push({ x: sx + sd * W.FORK_S * ss, y: yb - 5.6 * ss, r: 1.2 * ss + 4, col: sd === F.side ? BP.em3 : BP.rb3, a: 0.9, k: tag });
      return;
    }
    case 'switch': { const F = tk.forks[o.fork]; blit(PR.switchStand(F.side), sx + 2.0 * ss, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x: sx + 2.0 * ss, y: yb - 2.2 * ss, r: 0.9 * ss + 3, col: F.side < 0 ? BP.f4 : BP.em3, a: 0.9, k: tag }); return; }
    case 'station': { blit(PR.station(o.th, o.w, o.h, o.n), sx, yb, ss, tag, Lr, Lg, Lb, fa); return; }
    case 'goal': { blit(PR.goal(o.th, o.w, o.h, o.last), sx, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x: sx, y: yb - (o.h - 1.2) * ss, r: 3 * ss + 6, col: BP.gd3, a: 0.5 + 0.2 * Math.sin(t * 0.15), k: tag }); return; }
    case 'buffer': blit(PR.buffer, sx, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x: sx, y: yb - 1.2 * ss, r: 0.8 * ss + 3, col: BP.rd3, a: (t >> 4) & 1 ? 0.9 : 0.3, k: tag }); return;
    case 'rock': { const h = o.h; if (S && S.smash && S.smash[h.id]) return; blit(PR.rock(h.v || 0), x, yb, ss, tag, Lr, Lg, Lb, fa); return; }
    case 'wagon': { const h = o.h; if (S && S.smash && S.smash[h.id]) return; blit(PR.wagon, x, yb, ss, tag, Lr, Lg, Lb, fa); glows.push({ x: x + 0.54 * ss, y: yb - 1.15 * ss, r: 0.7 * ss + 4, col: BP.rd3, a: 0.75 + 0.2 * Math.sin(t * 0.2 + i), k: tag }); return; }
    case 'gantry': { blit(PR.gantry(o.th, o.w), sx, yb, ss, tag, Lr, Lg, Lb, fa); for (const L of [-W.LS, 0, W.LS]) glows.push({ x: sx + L * ss, y: yb - 3.82 * ss, r: 0.9 * ss + 4, col: BP.em3, a: 0.85, k: tag }); return; }
    case 'gapPost': { blit(PR.gapPost, x, yb, ss, tag, Lr, Lg, Lb, fa); const on = (t >> 4) & 1; glows.push({ x, y: yb - 1.88 * ss, r: (on ? 1.3 : 0.9) * ss + 5, col: BP.rd3, a: on ? 0.95 : 0.55, k: tag }); return; }
    case 'beam': { const h = o.h; if (S && S.smash && S.smash[h.id]) return; blit(PR.beam(o.th || tk.st.key, tk.WL[i] || 3), sx, yb, ss, tag, Lr, Lg, Lb, fa); return; }
    case 'geyser': {
      const h = o.h; blit(PR.geyser, sx, yb, ss, tag, Lr, Lg, Lb, fa);
      const ph = V.geyser ? V.geyser(h) : 0;
      if (ph > 0) { const hgt = ph * 3.2; for (let q = 0; q < 6; q++) { const yy = yb - (q / 6) * hgt * ss; blit(PR.spout, sx + Math.sin(t * 0.4 + q) * 0.12 * ss, yy, ss * (1 - q * 0.08), tag, 256, 256, 256, fa); } glows.push({ x: sx, y: yb - hgt * 0.5 * ss, r: (1.2 + hgt * 0.5) * ss, col: BP.f3, a: 0.6, k: tag }); }
      else glows.push({ x: sx, y: yb - 0.2 * ss, r: 0.9 * ss, col: BP.f2, a: 0.5 + 0.3 * Math.sin(t * 0.3), k: tag });
      return;
    }
  }
}
// ---- one thing in the air (from game.js) ----
function airThing(o, k, C, hor, tag, fa, PR, t, lr, lg, lb) {
  const fz = o.z - Math.floor(o.z), px = Math.abs(PX[k + 1] - PX[k]) > 1.5 ? PX[k] : PX[k] + (PX[k + 1] - PX[k]) * fz, dz = o.z - C.z; if (dz < 0.4) return;   // (no easing across a fork's jump in the line)
  const s = C.f / dz, x = CX + (px + o.x - C.x) * s, y = hor - (o.y - C.y) * s;
  if (o.fn) { o.fn(x, y, s, tag, fa); return; }
  if (o.sp) { const L = o.lit ? 256 : 1; blit(o.sp, x, y, s * (o.sc || 1), tag, o.lit ? 256 : lr + HL[k] * 0.6, o.lit ? 256 : lg + HL[k] * 0.55, o.lit ? 256 : lb + HL[k] * 0.5, fa, o.flip); void L; }
  if (o.glow) glows.push({ x, y: y + (o.gy || 0) * s, r: o.glow * s + 3, col: o.gc || BP.f4, a: o.ga || 0.6, k: tag });
}

window.CartRender = { draw, blit, glows, project, SW, SH, BW, BH, OX, OY, CX, DRAW, glowCv, pick, get ctxB() { return ctxB; } };
})();
