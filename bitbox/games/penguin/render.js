/* PENGUIN SLIDER — the pseudo-3D picture (claude/bitbox-penguin-spec.md §4).
   One pass near to far into a 704×560 buffer of 32-bit dots, a dot written only while it is still empty: the lip of a
   kicker hides the slope behind it, a nearer wall hides the bend beyond, with no sorting. Per segment:
   - what is in the air there (fish leaping, falling icicles, snowballs, the blocks of a sérac), then what stands on it;
   - the canyon walls, as columns (Doom-style: a vertical plane between the segment's two ends, perspective-correct,
     textured with the course's ice / rock / crystal, a jagged top with a cornice of snow and icicles under it, the
     left wall in shade and the right one in the sun);
   - the cavern's roof, where there is one (rows above the horizon, the roof texture in run space);
   - the ground rows, the run-space texture looked up per dot (halved copies far off), with its zones: the abyss of a
     crevasse (its ice lips lit, its depth going dark blue), blue ice, deep powder; the walls' shadow along their feet;
     sun glints that twinkle; fog towards the horizon.
   What is left empty is the sky: a 360° panorama (sky.js) that turns with the run. Then the lights ('lighter': the
   crystals, the lanterns, the gold fish, the sun's flare) and the live sky (the aurora's ripple).
   The buffer is bigger than the screen so the lean can turn it (±9°) without its corners showing.
   draw() only reads the state (run-ahead): the camera is worked out in game.js (S.cam). */
(function () {
'use strict';
const A = window.PenguinArt, W = window.PenguinWorld, { BP } = A;
const SW = 640, SH = 480, BW = 704, BH = 560, OX = 32, OY = 40, CX = BW / 2, DRAW = 300;
const TPU = W.TPU, TW = W.TW, WTW = W.WTW, WTH = W.WTH;
let cvs = null, ctxB = null, img = null, u32 = null, kb = null;
const YK = new Float32Array(DRAW + 2), PX = new Float32Array(DRAW + 2), PZ = new Float32Array(DRAW + 2), SXa = new Float32Array(DRAW + 2), SYa = new Float32Array(DRAW + 2), SSa = new Float32Array(DRAW + 2), II = new Int32Array(DRAW + 2);
const glows = [], BINS = [];
function init() {
  if (cvs) return;
  cvs = A.cv(BW, BH); ctxB = cvs.getContext('2d'); img = ctxB.createImageData(BW, BH); u32 = new Uint32Array(img.data.buffer); kb = new Uint16Array(BW * BH);
}
// the jagged top of the walls: a height (units) per texel column of the wall texture, smooth bumps and sharp teeth
const JAG = new Float32Array(WTW), DRIP = new Float32Array(WTW);
(function () { const r = A.rndOf(31337); let v = 0; for (let x = 0; x < WTW; x++) { v += (r() - 0.5) * 0.5; v *= 0.96; JAG[x] = Math.sin(x * 0.05) * 0.9 + Math.sin(x * 0.013 + 2) * 1.6 + v + (r() < 0.04 ? 1.2 : 0); DRIP[x] = r() < 0.3 ? 0.4 + r() * 1.4 : 0; } })();

/* ---------------- the sky panorama (per course, sky.js) ---------------- */
const PW = 2388, PH = 700, PHOR = 470;
let pano = null, panoKey = '', LIVE = null;
function buildSky(st, si) {
  const key = st.key + si; if (panoKey === key) return; panoKey = key;
  const r = window.PenguinSky.build(st, si); pano = r.pano; LIVE = r.live;
}

/* ---------------- glow sprites (soft, laid with 'lighter') ---------------- */
const GLOWC = {};
function glowCv(col, n) {
  const key = col + n; if (GLOWC[key]) return GLOWC[key];
  const c = A.cv(n, n), g = c.getContext('2d'), rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [r, gg, b] = A.hex(col);
  rg.addColorStop(0, `rgba(${r},${gg},${b},0.9)`); rg.addColorStop(0.25, `rgba(${r},${gg},${b},0.42)`); rg.addColorStop(0.6, `rgba(${r},${gg},${b},0.12)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, n, n); GLOWC[key] = c; return c;
}

/* ---------------- sprites into the buffer ---------------- */
let FC = [200, 220, 240], FOG = 300;
const fogPx = (v, a) => { const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, ia = 256 - a; return (255 << 24 | ((b * ia + FC[2] * a) >> 8) << 16 | ((g * ia + FC[1] * a) >> 8) << 8 | ((r * ia + FC[0] * a) >> 8)) >>> 0; };
function pick(sp, s) { let lv = sp; for (const m of sp.m) { if (m.u >= s) lv = m; else break; } return lv; }
// a sprite into the buffer at (x, y) = its anchor on the screen, s dots per world unit; kk the depth tag; fa fog 0..256
function blit(sp, x, y, s, kk, fa, flip, vs) {
  const lv = pick(sp, s), k = s / lv.u, d = lv.d, w = lv.w, h = lv.h, ky = k * (vs || 1);
  const x0 = x - lv.ax * k, y0 = y - lv.ay * ky, x1 = x0 + w * k, y1 = y0 + h * ky;
  const ya = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(BH - 1, Math.ceil(y1 - 0.5) - 1);
  const xa = Math.max(0, Math.ceil(x0 - 0.5)), xb = Math.min(BW - 1, Math.ceil(x1 - 0.5) - 1);
  if (xa > xb || ya > yb) return;
  const ik = 1 / k, iky = 1 / ky;
  for (let yy = ya; yy <= yb; yy++) {
    const sy = ((yy + 0.5 - y0) * iky) | 0; if (sy < 0 || sy >= h) continue;
    const row = sy * w, o = yy * BW;
    let sxf = (xa + 0.5 - x0) * ik;
    for (let xx = xa; xx <= xb; xx++, sxf += ik) {
      const q = o + xx; if (u32[q] > 1) continue;
      let sx = sxf | 0; if (sx >= w) continue; if (flip) sx = w - 1 - sx;
      const v = d[row + sx]; if (!v) continue;
      u32[q] = fa ? fogPx(v, fa) : v; kb[q] = kk;
    }
  }
}
// a soft dark oval on the ground (a shadow): marks the dots 1, the ground rows darken them
function shadow(x, y, rx, ry) {
  const ya = Math.max(0, Math.floor(y - ry)), yb = Math.min(BH - 1, Math.ceil(y + ry));
  for (let yy = ya; yy <= yb; yy++) {
    const t = (yy + 0.5 - y) / ry; if (t * t > 1) continue; const hw = rx * Math.sqrt(1 - t * t);
    const xa = Math.max(0, Math.ceil(x - hw)), xb = Math.min(BW - 1, Math.floor(x + hw)), o = yy * BW;
    for (let xx = xa; xx <= xb; xx++) if (u32[o + xx] === 0) u32[o + xx] = 1;
  }
}

/* =====================================================================================================
   draw(g, V): g is the 640×480 screen. V = { tk, cam: { z, x, y, hd, f, hor, shor, roll, shx, shy }, S, props, tex,
   wall, roof, t, air: [{ z, x, y, sp | fn, glow, gc, ga, sc, flip }], shadows: [{ z, x, rx, gy }], overlay }
   ===================================================================================================== */
function draw(g, V) {
  init();
  const { tk, cam: C, props: PR, tex } = V, N = tk.N, f = C.f, hor = C.hor + OY, t = V.t | 0, st = tk.st;
  buildSky(st, tk.si);
  FC = A.hex(st.fog); FOG = (V.fog || st.FOG);
  u32.fill(0); glows.length = 0;
  const cz = C.z, base = Math.floor(cz) + 1, hdc = C.hd, wrap = tk.loop;
  const idx = i => wrap ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i));
  // ---- where each segment's near edge is on the screen ----
  let xo = 0;
  { const i0 = idx(Math.floor(cz)); xo = Math.sin(tk.HD[i0] + tk.C[i0] * (cz - Math.floor(cz)) - hdc) * (base - cz); }
  let last = DRAW;
  for (let k = 0; k <= DRAW; k++) {
    const ii = base + k; if (!wrap && ii >= N) { last = k - 1; break; }
    const i = idx(ii); II[k] = i;
    YK[k] = tk.Y[i] + (wrap ? Math.floor(ii / N) * (tk.Y[N] - tk.Y[0]) : 0);   // on the loop, a segment past the seam is a lap's fall lower
    const dz = base + k - cz; PZ[k] = dz; PX[k] = xo;
    const s = f / dz; SSa[k] = s;
    SXa[k] = CX + (xo - C.x) * s; SYa[k] = hor - (YK[k] - C.y) * s;
    xo += Math.sin(tk.HD[i] + tk.C[i] * 0.5 - hdc);
  }
  const fogA = z => { const q = z / FOG; return q <= 0.2 ? 0 : Math.min(240, ((q - 0.2) / 0.8) ** 1.1 * 240) | 0; };
  // things in the air by segment
  const bins = BINS; for (let k = 0; k <= DRAW; k++) if (bins[k]) bins[k].length = 0;
  if (V.air) for (const o of V.air) { const kk = Math.floor(o.z) - base; if (kk >= 0 && kk < last) (bins[kk] || (bins[kk] = [])).push(o); }
  // shadows on the ground (the slider in the air, a falling icicle, a block about to land)
  if (V.shadows) for (const sh of V.shadows) {
    const dz = sh.z - cz; if (dz < 0.6) continue; const kk = Math.floor(sh.z) - base; if (kk < 0 || kk >= last) continue;
    const s = f / dz, x = CX + (PX[kk] + (PX[kk + 1] - PX[kk]) * (sh.z - Math.floor(sh.z)) + sh.x - C.x) * s, y = hor - (sh.gy - C.y) * s;
    shadow(x, y, sh.rx * s, sh.rx * 0.36 * s);
  }
  const roofT = V.roof, wallT = V.wall;
  for (let k = 0; k < last; k++) {
    const i = II[k], z1 = PZ[k], z2 = PZ[k + 1];
    if (z1 < 0.25) continue;
    const s1 = SSa[k], fa = fogA(z1), tag = k + 1;
    // ---- the cave's mouth, where a roof begins or ends ----
    const R = tk.ROOF[i], Rp = tk.ROOF[idx(i - 1)];
    if (R && !Rp && i > 0) blit(PR.mouthOf(tk.BW[i], R), SXa[k], SYa[k], s1, tag, fa);
    if (!R && Rp && i > 0 && z1 > 1.5) blit(PR.mouthOf(tk.BW[i], Rp), SXa[k], SYa[k], s1, tag, fa);
    // ---- things in the air in this segment ----
    const air = bins[k];
    if (air) for (const o of air) airThing(o, k, C, hor, tag, fa);
    // ---- what stands on it ----
    const objs = tk.OBJ[i];
    if (objs) for (let q = objs.length - 1; q >= 0; q--) standing(objs[q], k, i, s1, z1, C, hor, tag, fa, PR, t, V);
    // ---- the walls ----
    const i2 = idx(i + 1);
    walls(tk, wallT, k, i, i2, z1, z2, f, hor, C, fa, tag);
    // ---- the roof ----
    if (R) roofRows(tk, roofT, k, i, i2, z1, z2, f, hor, C, t);
    // ---- the ground ----
    const ya = SYa[k], yb = SYa[k + 1];
    if (yb < ya - 0.001) groundRows(tk, tex, k, i, ya, yb, z1, z2, f, t);
  }
  // ---- the sky ----
  sky(C, hor, t);
  ctxB.putImageData(img, 0, 0);
  // ---- the lights over it ----
  ctxB.save(); ctxB.globalCompositeOperation = 'lighter'; ctxB.imageSmoothingEnabled = true;
  for (const L of glows) {
    const qx = L.x | 0, qy = L.y | 0;
    if (qx >= 0 && qy >= 0 && qx < BW && qy < BH) { const kt = kb[qy * BW + qx]; if (kt && kt < L.k - 1) continue; }
    ctxB.globalAlpha = L.a;
    const c = glowCv(L.col, 64); ctxB.drawImage(c, L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
  }
  ctxB.restore();
  if (V.overlay) V.overlay(ctxB, { OX, OY, CX, hor, f, proj: (z, x, y) => project(z, x, y, C, hor, f, cz, base, last) });
  // ---- onto the screen, turned with the lean ----
  const roll = C.roll || 0, sx = C.shx || 0, sy = C.shy || 0;
  if (Math.abs(roll) < 0.003) g.drawImage(cvs, -OX + sx, -OY + sy);
  else { g.save(); g.translate(SW / 2 + sx, SH / 2 + sy); g.rotate(-roll); g.imageSmoothingEnabled = false; g.drawImage(cvs, -CX, -(BH / 2)); g.restore(); }
}
// a place in the world → the buffer (x, y, s), or null when behind the camera / past the drawn range
function project(z, x, y, C, hor, f, cz, base, last) {
  const dz = z - cz; if (dz < 0.3) return null;
  const kk = Math.floor(z) - base; let px;
  if (kk < 0) px = PX[0] * (dz / Math.max(0.01, PZ[0]));
  else if (kk >= last) return null;
  else px = PX[kk] + (PX[kk + 1] - PX[kk]) * (z - Math.floor(z));
  const s = f / dz; return { x: CX + (px + x - C.x) * s, y: hor - (y - C.y) * s, s };
}

/* ---------------- the ground ---------------- */
// the abyss of a crevasse: its lip lit, then the blue going dark with depth (by how far from the lip, and by a hash)
function abyss(lat, a, b, row, col) {
  const e = Math.min(lat - a, b - lat);   // units from the nearest lip
  if (e < 0.18) return 0xfff8ead8 | 0;     // the frosted lip
  if (e < 0.4) return 0xffe0b06a | 0;      // ice, lit
  let h = Math.imul(row * 31 + (col >> 3), 2654435761) >>> 24;
  const d = Math.min(1, (e - 0.4) / 1.6) * 0.85 + (h & 15) / 160;
  const r = (40 - 36 * d) | 0, g = (110 - 100 * d) | 0, bb = (170 - 140 * d) | 0;
  return (255 << 24 | Math.max(4, bb) << 16 | Math.max(4, g) << 8 | Math.max(2, r)) >>> 0;
}
function groundRows(tk, tex, k, i, ya, yb, z1, z2, f, t) {
  const kind = tk.KIND[i], TX = tex[kind] || tex[0];
  const ra = Math.max(0, Math.ceil(yb - 0.5)), rb = Math.min(BH - 1, Math.ceil(ya - 0.5) - 1);
  const iz1 = 1 / z1, iz2 = 1 / z2, tag = k + 1;
  const x0a = SXa[k], x0b = SXa[k + 1], ZN = tk.ZONE[i], bw = tk.BW[i], walled = tk.HW[i] > 0.4 || tk.ROOF[i];
  for (let y = ra; y <= rb; y++) {
    const tt = (ya - (y + 0.5)) / (ya - yb), izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
    const tp = (zz - z1) / (z2 - z1), cxr = x0a + (x0b - x0a) * tp, s = f * izz;
    const tpd = TPU / s; let L = 0; if (tpd > 1.5) L = tpd > 12 ? 4 : tpd > 6 ? 3 : tpd > 3 ? 2 : 1;
    const q = zz / FOG, fa = q <= 0.2 ? 0 : Math.min(240, ((q - 0.2) / 0.8) ** 1.1 * 240) | 0, ia = 256 - fa;
    const hr = FC[0] * fa, hg = FC[1] * fa, hb = FC[2] * fa;
    const o = y * BW, gl = (t >> 2), rowW = (((i + tp) * TPU) | 0);
    const lv = TX[Math.min(L, TX.length - 1)], tw = lv.w, th = lv.h, d = lv.d, sh = (TW / tw);
    const row = ((((i + tp) * TPU / sh) | 0) % th + th) % th, ro = row * tw;
    const step = TPU / s / sh; let tc = (TW / 2) / sh + (0.5 - cxr) * step;
    const ilat = 1 / s;
    let lat = (0.5 - cxr) * ilat;   // units across of this dot
    for (let x = 0; x < BW; x++, tc += step, lat += ilat) {
      const qq = o + x, cur = u32[qq]; if (cur > 1) continue;
      if (walled && (lat < -bw - 0.05 || lat > bw + 0.05)) continue;   // beyond the walls: left for what is behind
      let v;
      let zk = -1;
      if (ZN) for (let zi = 0; zi < ZN.length; zi++) { const Z = ZN[zi]; if (lat >= Z.a && lat <= Z.b) { zk = zi; break; } }
      if (zk >= 0 && ZN[zk].t === 'gap') { v = abyss(lat, ZN[zk].a, ZN[zk].b, rowW, x); }
      else {
        let LX = TX, ld = d, ltw = tw, lro = ro, ltc = tc;
        if (zk >= 0) {
          const TZ = tex[W.KI[ZN[zk].t]];
          if (TZ) { const lz = TZ[Math.min(L, TZ.length - 1)]; ld = lz.d; ltw = lz.w; const sh2 = TW / ltw; lro = ((((i + tp) * TPU / sh2) | 0) % lz.h + lz.h) % lz.h * ltw; ltc = tc * sh / sh2; LX = TZ; }
        }
        let col = ltc | 0;
        if (col < 0) col = 0; else if (col >= ltw) col = ltw - 1;
        v = ld[lro + col];
        if ((v >>> 24) === 254) { let h = Math.imul(col, 374761393) + Math.imul(rowW, 668265263) + Math.imul(gl, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); if ((h >>> 24) < 4) v = 0xffffffff; else v |= 0xff000000; }
        // the walls' shade along their feet (the sun is up to the left: the left wall's shadow lies along it)
        if (walled) {
          const dl = lat + bw, dr = bw - lat;
          if (dl < 2.2) { const m = 150 + (dl / 2.2) * 106 | 0; v = (255 << 24 | ((((v >>> 16) & 255) * Math.min(256, m + 30)) >> 8) << 16 | ((((v >>> 8) & 255) * m) >> 8) << 8 | (((v & 255) * (m - 10)) >> 8)) >>> 0; }
          else if (dr < 0.9) { const m = 200 + (dr / 0.9) * 56 | 0; v = (255 << 24 | ((((v >>> 16) & 255) * m) >> 8) << 16 | ((((v >>> 8) & 255) * m) >> 8) << 8 | (((v & 255) * m) >> 8)) >>> 0; }
        }
      }
      if (cur === 1) v = ((v >>> 1) & 0x7f7f7f) | 0xff000000;   // in a shadow
      if (fa) { const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; v = (255 << 24 | ((b * ia + hb) >> 8) << 16 | ((gg * ia + hg) >> 8) << 8 | ((r * ia + hr) >> 8)) >>> 0; }
      u32[qq] = v; kb[qq] = tag;
    }
  }
}

/* ---------------- the walls ---------------- */
function walls(tk, WT, k, i, i2, z1, z2, f, hor, C, fa0, tag) {
  if (!WT) return;
  const R1 = tk.ROOF[i], h1 = R1 || tk.HW[i], h2 = R1 ? (tk.ROOF[i2] || R1) : tk.HW[i2];
  if (h1 < 0.3 && h2 < 0.3) return;
  const y1 = YK[k], y2 = YK[k + 1];
  const iz1 = 1 / z1, iz2 = 1 / z2;
  for (const sd of [-1, 1]) {
    const L1 = sd * tk.BW[i], L2 = sd * tk.BW[i2];
    const xa = CX + (PX[k] + L1 - C.x) * f * iz1, xb = CX + (PX[k + 1] + L2 - C.x) * f * iz2;
    if (Math.abs(xb - xa) < 0.01) continue;
    const lo = Math.max(0, Math.ceil(Math.min(xa, xb) - 0.5)), hi = Math.min(BW - 1, Math.ceil(Math.max(xa, xb) - 0.5) - 1);
    if (lo > hi) continue;
    const shade = sd < 0 ? 176 : 256;   // the left wall faces away from the sun
    for (let x = lo; x <= hi; x++) {
      const t = (x + 0.5 - xa) / (xb - xa), izz = iz1 + (iz2 - iz1) * t, zz = 1 / izz, w = Math.max(0, Math.min(1, (zz - z1) / (z2 - z1)));
      const s = f * izz, gy = y1 + (y2 - y1) * w, hh = h1 + (h2 - h1) * w;
      const along = (i + w) * 16, u = ((along | 0) % WTW + WTW) % WTW;
      const top = R1 ? hh : hh + JAG[u] * (hh > 3 ? 1 : 0.4);
      const yb = hor - (gy - C.y) * s, yt = hor - (gy + top - C.y) * s;
      const ra = Math.max(0, Math.ceil(yt - 0.5)), rb = Math.min(BH - 1, Math.ceil(yb - 0.5) - 1);
      if (ra > rb) continue;
      const tpd = 16 / s; let Lv = 0; if (tpd > 1.5) Lv = tpd > 12 ? 4 : tpd > 6 ? 3 : tpd > 3 ? 2 : 1;
      const lv = WT[Math.min(Lv, WT.length - 1)], sh = WTW / lv.w, lw = lv.w, lh = lv.h, d = lv.d;
      const col = ((u / sh) | 0) % lw;
      const q = zz / FOG, fa = q <= 0.2 ? 0 : Math.min(240, ((q - 0.2) / 0.8) ** 1.1 * 240) | 0, ia = 256 - fa;
      const hr = FC[0] * fa, hg = FC[1] * fa, hb = FC[2] * fa, is = 1 / s, drip = R1 ? 0 : DRIP[u];
      for (let y = ra; y <= rb; y++) {
        const qq = y * BW + x; if (u32[qq] > 1) continue;
        const hgt = (yb - (y + 0.5)) * is;   // units above the ground
        let v;
        const fromTop = top - hgt;
        if (!R1 && fromTop < 0.45) v = fromTop < 0.12 ? 0xffe4d6c6 | 0 : 0xfffff8f2 | 0;               // the cornice of snow
        else if (!R1 && fromTop < 0.45 + drip && ((col + (y >> 2)) & 3) !== 0) v = 0xfff8e8c0 | 0;        // icicles under it
        else { const row = ((((hgt * 16) | 0) / sh | 0) % lh + lh) % lh; v = d[row * lw + col]; }
        // light: the shade side, and darker toward the foot
        let m = shade - (hgt < 1.2 ? (1.2 - hgt) * 40 : 0);
        if ((v >>> 24) === 254) { if (((Math.imul(col, 2654435761) ^ Math.imul(y + ((tk.t || 0) >> 3), 40503)) >>> 26) === 0) v = 0xffffffff; else v |= 0xff000000; }
        if (m < 256) v = (255 << 24 | ((((v >>> 16) & 255) * Math.min(256, m + 24)) >> 8) << 16 | ((((v >>> 8) & 255) * m) >> 8) << 8 | (((v & 255) * (m - 12)) >> 8)) >>> 0;
        if (fa) { const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; v = (255 << 24 | ((b * ia + hb) >> 8) << 16 | ((gg * ia + hg) >> 8) << 8 | ((r * ia + hr) >> 8)) >>> 0; }
        u32[qq] = v; kb[qq] = tag;
      }
    }
  }
}

/* ---------------- the cavern's roof ---------------- */
function roofRows(tk, RT, k, i, i2, z1, z2, f, hor, C, t) {
  if (!RT) return;
  const R1 = tk.ROOF[i], R2 = tk.ROOF[i2] || R1;
  const y1 = YK[k] + R1, y2 = YK[k + 1] + R2;
  const ya = hor - (y1 - C.y) * f / z1, yb = hor - (y2 - C.y) * f / z2;   // ya above yb on the screen
  if (yb <= ya + 0.001) return;
  const ra = Math.max(0, Math.ceil(ya - 0.5)), rb = Math.min(BH - 1, Math.ceil(yb - 0.5) - 1);
  const iz1 = 1 / z1, iz2 = 1 / z2, tag = k + 1, x0a = SXa[k], x0b = SXa[k + 1], bw = tk.BW[i];
  for (let y = ra; y <= rb; y++) {
    const tt = ((y + 0.5) - ya) / (yb - ya), izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
    const tp = (zz - z1) / (z2 - z1), cxr = x0a + (x0b - x0a) * tp, s = f * izz;
    const tpd = TPU / s; let L = 0; if (tpd > 1.5) L = tpd > 12 ? 4 : tpd > 6 ? 3 : tpd > 3 ? 2 : 1;
    const lv = RT[Math.min(L, RT.length - 1)], tw = lv.w, th = lv.h, d = lv.d, sh = TW / tw;
    const row = ((((i + tp) * TPU / sh) | 0) % th + th) % th, ro = row * tw;
    const step = TPU / s / sh; let tc = (TW / 2) / sh + (0.5 - cxr) * step;
    const q = zz / FOG, fa = q <= 0.2 ? 0 : Math.min(240, ((q - 0.2) / 0.8) ** 1.1 * 240) | 0, ia = 256 - fa;
    const hr = FC[0] * fa, hg = FC[1] * fa, hb = FC[2] * fa, o = y * BW, ilat = 1 / s;
    let lat = (0.5 - cxr) * ilat;
    for (let x = 0; x < BW; x++, tc += step, lat += ilat) {
      const qq = o + x; if (u32[qq] > 1) continue;
      if (lat < -bw - 0.05 || lat > bw + 0.05) continue;
      let col = tc | 0; if (col < 0) col = 0; else if (col >= tw) col = tw - 1;
      let v = d[ro + col];
      if ((v >>> 24) === 254) { if (((Math.imul(col, 374761393) ^ Math.imul(row + (t >> 3), 668265263)) >>> 26) === 0) v = 0xffffffff; else v |= 0xff000000; }
      if (fa) { const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; v = (255 << 24 | ((b * ia + hb) >> 8) << 16 | ((gg * ia + hg) >> 8) << 8 | ((r * ia + hr) >> 8)) >>> 0; }
      u32[qq] = v; kb[qq] = tag;
    }
  }
}

/* ---------------- the sky ---------------- */
let SHOR = 0;
function sky(C, hor, t) {
  const off = ((((-C.hd) * PW / (Math.PI * 2)) % PW) + PW) % PW | 0, sh = (C.shor != null ? C.shor + OY : hor);
  SHOR = sh;
  for (let y = 0; y < BH; y++) {
    const py = Math.floor(y - sh + PHOR); const pr = Math.max(0, Math.min(PH - 1, py)) * PW;
    const o = y * BW;
    for (let x = 0; x < BW; x++) {
      if (u32[o + x] > 1) continue;
      let px = off + x - CX + PW; px %= PW;
      u32[o + x] = pano[pr + px]; kb[o + x] = 0;
    }
  }
  liveSky(off, sh, t);
}
const SKYK = 65000;
const sxOf = (px, off) => { let x = px - off + CX; x = ((x % PW) + PW) % PW; if (x > BW + 300) x -= PW; return x; };
function skyAdd(x, y, r, g, b) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= BW || y >= BH) return; const q = y * BW + x; if (kb[q]) return; const v = u32[q]; u32[q] = (255 << 24 | Math.min(255, ((v >>> 16) & 255) + b) << 16 | Math.min(255, ((v >>> 8) & 255) + g) << 8 | Math.min(255, (v & 255) + r)) >>> 0; }
function liveSky(off, sh, t) {
  const L = LIVE; if (!L) return;
  const dy = sh - PHOR;
  if (L.sun) {
    const x = sxOf(L.sun.x, off), y = L.sun.y + dy;
    if (x > -200 && x < BW + 200) {
      glows.push({ x, y, r: 90 + Math.sin(t * 0.03) * 6, col: '#fff0c0', a: 0.35, k: SKYK });
      // the lens's flare: a string of soft rings from the sun through the middle of the picture (only while the sun is in view)
      const q = y * BW + (x | 0), vis = x >= 0 && x < BW && y >= 0 && y < BH && !kb[q];
      if (vis) {
        const mx = CX, my = BH * 0.55, ex = mx - x, ey = my - y;
        for (const [f, r, col, a] of [[0.35, 14, '#ffe8a0', 0.22], [0.6, 26, '#a0d8ff', 0.12], [0.85, 8, '#ffffff', 0.25], [1.15, 40, '#c0a0ff', 0.08], [1.45, 18, '#a0ffd8', 0.12]])
          glows.push({ x: x + ex * f, y: y + ey * f, r, col, a, k: SKYK });
      }
    }
  }
  // the aurora: bright folds run along each curtain, rippling
  if (L.curtains) for (const c of L.curtains) {
    for (let px = 0; px < c.w; px += 3) {
      const x = sxOf(c.x0 + px, off); if (x < 0 || x >= BW) continue;
      const tt = px / c.w, yy = c.y0 + Math.sin(tt * 6 + c.ph + t * 0.01) * 30 + dy, a = Math.sin(tt * Math.PI);
      const fold = Math.max(0, Math.sin(px * 0.09 + t * 0.06 + c.ph) * Math.sin(px * 0.023 - t * 0.02)) * a;
      if (fold < 0.15) continue;
      const len = (c.h * 0.7 * fold) | 0, r = c.magenta ? 60 : 20, g = c.magenta ? 20 : 70, b = c.magenta ? 70 : 40;
      for (let k = 0; k < len; k += 1) { const f = (1 - k / len) * fold; skyAdd(x, yy - k, r * f, g * f, b * f); }
    }
  }
}

/* ---------------- one standing thing ---------------- */
function standing(o, k, i, s, z, C, hor, tag, fa, PR, t, V) {
  const tk = V.tk, gy = YK[k];
  // decor keeps its lane in o.x, a fish in o.f.x, a hazard (rock, seal, walrus, spike…) in o.h.x
  const ox = o.x != null ? o.x : o.f ? o.f.x : o.h ? o.h.x : 0;
  const x = SXa[k] + ox * s, yb = hor - (gy - C.y) * s;
  if (x < -30 * s - 200 || x > BW + 30 * s + 200) return;
  const S = V.S;
  switch (o.k) {
    case 'fish': {
      const F = o.f; if (S && S.got && S.got[F.id]) return;
      const bob = Math.abs(Math.sin(t * 0.12 + F.id)) * 0.12, yy = hor - (gy + F.y + bob - C.y) * s;
      const sp = F.gold ? PR.gfish[(t >> 4) & 1] : PR.fish[((t + F.id * 5) >> 4) & 1];
      blit(sp, x, yy, s * 1.2, tag, fa, F.id & 1);
      if (F.gold) glows.push({ x, y: yy - 0.45 * s, r: 1.5 * s, col: BP.gd2, a: 0.5 + 0.2 * Math.sin(t * 0.2), k: tag });
      else glows.push({ x, y: yy - 0.4 * s, r: 0.9 * s, col: BP.ic6, a: F.y > 1 ? 0.3 : 0.2 + 0.08 * Math.sin(t * 0.15 + F.id), k: tag });   // a faint shine so a fish reads on blue ice too
      return;
    }
    case 'rock': { const h = o.h; if (h.hit && h.k === 'rock' && h.smash) return; blit(PR.rock[h.v || 0], x, yb, s, tag, fa); return; }
    case 'boulder': blit(PR.boulder[o.v], x, yb, s, tag, fa); return;
    case 'bank': blit(PR.bank[o.v], x, yb, s, tag, fa); return;
    case 'spike': blit(PR.spike[o.h.v || 0], x, yb, s, tag, fa); glows.push({ x, y: yb - 0.8 * s, r: 1.2 * s, col: BP.ic5, a: 0.18, k: tag }); return;
    case 'crystal': { blit(PR.crystal[o.v], x, yb, s, tag, fa); glows.push({ x, y: yb - 1.1 * s, r: (1.8 + 0.3 * Math.sin(t * 0.05 + o.ph)) * s, col: BP.ln2, a: 0.42, k: tag }); return; }
    case 'stalac': { const ry = hor - (gy + tk.ROOF[i] - C.y) * s; blit(PR.stalac[o.v], x, ry, s, tag, fa); return; }
    case 'pine': blit(PR.pine[o.v], x, yb, s * (o.big ? 1.35 : 1), tag, fa); return;
    case 'flag': blit(PR.flag[o.v][((t >> 3) + i) & 1], x, yb, s, tag, fa); return;
    case 'pole': blit(PR.pole, x, yb, s, tag, fa); return;
    case 'sign': blit(PR.sign[o.v], x, yb, s, tag, fa); return;
    case 'fan': { const f = Math.sin(t * 0.25 + o.ph) > 0 ? 1 : 0, hop = f ? Math.abs(Math.sin(t * 0.25 + o.ph)) * 0.25 * s : 0; blit(PR.fan[o.v][f], x, yb - hop, s, tag, fa); return; }
    case 'bunting': { const hh = Math.round(Math.min(7, Math.max(3, tk.HW[i] - 0.6))); blit(PR.buntingOf(Math.round(tk.BW[i] * 2) / 2, hh), SXa[k], yb, s, tag, fa); return; }
    case 'gate': { blit(PR.gateOf(tk.BW[i], o.fin), SXa[k], yb, s, tag, fa); if (o.fin || o.cp) for (const sd of [-1, 1]) glows.push({ x: SXa[k] + sd * (tk.BW[i] + 0.7) * s, y: yb - 8.6 * s, r: 1.2 * s, col: BP.ye3, a: 0.5, k: tag }); return; }
    case 'icefall': blit(PR.icefall[o.v], x, yb, s, tag, fa); return;
    case 'tower': blit(PR.tower[o.v], x, yb, s, tag, fa); return;
    case 'aurorapole': blit(PR.cairn, x, yb, s, tag, fa); glows.push({ x, y: yb - 1.9 * s, r: 1.5 * s, col: BP.ye2, a: 0.7 + 0.1 * Math.sin(t * 0.3 + i), k: tag }); return;
    case 'seal': { const h = o.h, f = ((t >> 5) + i) & 1, sq = h.bounceT ? Math.max(0, 1 - h.bounceT / 12) : 0; blit(PR.seal[f], x, yb, s, tag, fa, h.x > 0, sq ? 1 - sq * 0.35 : 1); return; }
    case 'walrus': { const h = o.h, f = (Math.sin(t * 0.07 + i) > 0.6) ? 1 : 0; blit(PR.walrus[f], x, yb, s, tag, fa); return; }
    // snowballs, séracs and icicles move: drawn from the air list
  }
}
// ---- one thing in the air (from game.js, binned per segment) ----
function airThing(o, k, C, hor, tag, fa) {
  const fz = o.z - Math.floor(o.z), px = PX[k] + (PX[k + 1] - PX[k]) * fz, dz = o.z - C.z; if (dz < 0.3) return;
  const s = C.f / dz, x = CX + (px + o.x - C.x) * s, y = hor - (o.y - C.y) * s;
  if (o.fn) { o.fn(x, y, s, tag, fa); return; }
  if (o.sp) blit(o.sp, x, y, s * (o.sc || 1), tag, fa, o.flip, o.vs);
  if (o.glow) glows.push({ x, y: y - (o.gy || 0) * s, r: o.glow * s, col: o.gc || BP.ye2, a: o.ga || 0.6, k: tag });
}

window.PenguinRender = { draw, blit, glows, project, SW, SH, BW, BH, OX, OY, CX, DRAW, glowCv, pick, get ctxB() { return ctxB; }, get skyHor() { return SHOR; } };
})();
