/* BROOM EXPRESS — the pseudo-3D picture (claude/bitbox-broom-spec.md §4).
   One pass near to far into a 704×560 buffer of 32-bit dots, a dot written only while it is still empty: the ground of a
   hill hides what lies behind it, a house hides the street behind it, with no sorting. Per segment: what stands on it
   (houses, lamps, rings, things in the air), then its ground rows — the route-space texture looked up per dot (the halved
   copies far off, fog towards the horizon, the water glittering). What is left empty is the sky: a 360° panorama that
   turns with the route (the moon, the stars, the far skyline). Over that the lights are laid ('lighter': lamps, windows,
   rings, beacons). The buffer is bigger than the screen so the bank can turn it (±9°) without its corners showing.
   draw() only reads the state (run-ahead): the camera is worked out in game.js (S.cam). */
(function () {
'use strict';
const A = window.BroomArt, W = window.BroomWorld, { BP, P, pack } = A;
const SW = 640, SH = 480, BW = 704, BH = 560, OX = 32, OY = 40, CX = BW / 2, DRAW = 340;
const TPU = W.TPU, TW = W.TW, TH = W.TH;
let cvs = null, ctxB = null, img = null, u32 = null, kb = null;
const PX = new Float32Array(DRAW + 2), PZ = new Float32Array(DRAW + 2), SXa = new Float32Array(DRAW + 2), SYa = new Float32Array(DRAW + 2), SSa = new Float32Array(DRAW + 2), II = new Int32Array(DRAW + 2);
const glows = [], BINS = [];
function init() {
  if (cvs) return;
  cvs = A.cv(BW, BH); ctxB = cvs.getContext('2d'); img = ctxB.createImageData(BW, BH); u32 = new Uint32Array(img.data.buffer); kb = new Uint16Array(BW * BH);
}

/* ---------------- the sky panorama (per district, sky.js) ---------------- */
const PW = 2388, PH = 700, PHOR = 470;   // 2π·f wide: turning the route turns the sky at the same rate as the ground
let pano = null, panoKey = '', LIVE = null;
function buildSky(st, si) {
  const key = st.key; if (panoKey === key) return; panoKey = key;
  const r = window.BroomSky.build(st, si); pano = r.pano; LIVE = r.live;
}

/* ---------------- glow sprites (soft, laid with 'lighter') ---------------- */
const GLOWC = {};
function glowCv(col, n) {
  const key = col + n; if (GLOWC[key]) return GLOWC[key];
  const c = A.cv(n, n), g = c.getContext('2d'), rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [r, gg, b] = A.hex(col);
  rg.addColorStop(0, `rgba(${r},${gg},${b},0.9)`); rg.addColorStop(0.25, `rgba(${r},${gg},${b},0.42)`); rg.addColorStop(0.6, `rgba(${r},${gg},${b},0.12)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, n, n); GLOWC[key] = c; return c;
}
function beamCv(col) {
  const key = 'beam' + col; if (GLOWC[key]) return GLOWC[key];
  const c = A.cv(32, 128), g = c.getContext('2d'), [r, gg, b] = A.hex(col);
  for (let y = 0; y < 128; y++) { const a = Math.pow(y / 128, 1.6) * 0.55; const lg = g.createLinearGradient(0, 0, 32, 0); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.5, `rgba(${r},${gg},${b},${a})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, y, 32, 1); }
  GLOWC[key] = c; return c;
}

/* ---------------- sprites into the buffer ---------------- */
let HZ = [40, 40, 90], FOG = 300;
const fogPx = (v, a) => { const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, ia = 256 - a; return (255 << 24 | ((b * ia + HZ[2] * a) >> 8) << 16 | ((g * ia + HZ[1] * a) >> 8) << 8 | ((r * ia + HZ[0] * a) >> 8)) >>> 0; };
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
// a soft dark oval on the ground (the witch's shadow): marks the dots 1, the ground rows darken them
function shadow(x, y, rx, ry) {
  const ya = Math.max(0, Math.floor(y - ry)), yb = Math.min(BH - 1, Math.ceil(y + ry));
  for (let yy = ya; yy <= yb; yy++) {
    const t = (yy + 0.5 - y) / ry; if (t * t > 1) continue; const hw = rx * Math.sqrt(1 - t * t);
    const xa = Math.max(0, Math.ceil(x - hw)), xb = Math.min(BW - 1, Math.floor(x + hw)), o = yy * BW;
    for (let xx = xa; xx <= xb; xx++) if (u32[o + xx] === 0) u32[o + xx] = 1;
  }
}

/* =====================================================================================================
   draw(g, view): g is the 640×480 screen. view = { tk, cam: { z, x, y, hd, f, hor, roll, shx, shy }, S (the game state:
   rings got, targets done, hazards), props (BroomProps for the district), tex (ground textures), t, extra: [{ z, x, y,
   sp | fn }] things in the air (parcels, crows, balloons …), shadow: { z, x } }
   ===================================================================================================== */
function draw(g, V) {
  init();
  const { tk, cam: C, props: PR, tex } = V, N = tk.N, f = C.f, hor = C.hor + OY, t = V.t | 0;
  buildSky(tk.st, tk.si);
  HZ = A.hex(BP[tk.st.sky[4]]).map((v, i) => (v * 0.7 + A.hex(BP[tk.st.sky[2]])[i] * 0.3) | 0);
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
    const dz = base + k - cz; PZ[k] = dz; PX[k] = xo;
    const s = f / dz; SSa[k] = s;
    SXa[k] = CX + (xo - C.x) * s; SYa[k] = hor - (tk.Y[i] - C.y) * s;
    xo += Math.sin(tk.HD[i] + tk.C[i] * 0.5 - hdc);
  }
  const fogA = z => { const q = z / FOG; return q <= 0.25 ? 0 : Math.min(235, ((q - 0.25) / 0.75) ** 1.2 * 235) | 0; };
  // things in the air by segment
  const bins = BINS; for (let k = 0; k <= DRAW; k++) if (bins[k]) bins[k].length = 0;
  if (V.air) for (const o of V.air) { const kk = Math.floor(o.z) - base; if (kk >= 0 && kk < last) (bins[kk] || (bins[kk] = [])).push(o); }
  // the witch's shadow: on the ground under her
  if (V.shadow) {
    const sh = V.shadow, dz = sh.z - cz;
    if (dz > 0.6) { const kk = Math.floor(sh.z) - base; if (kk >= 0 && kk < last) { const s = f / dz, sx = SXa[kk] + (sh.x - (PX[kk] - C.x) - C.x + PX[kk]) * 0; const x = CX + (PX[kk] + (PX[kk + 1] - PX[kk]) * (sh.z - Math.floor(sh.z)) + sh.x - C.x) * s, y = hor - (sh.gy - C.y) * s; shadow(x, y, 0.9 * s, 0.32 * s); } }
  }
  const got = V.S && V.S.got || null;
  for (let k = 0; k < last; k++) {
    const i = II[k], z1 = PZ[k], z2 = PZ[k + 1];
    if (z1 < 0.3) continue;
    const s1 = SSa[k], s2 = SSa[k + 1], fa = fogA(z1), tag = k + 1;
    // ---- things in the air in this segment (nearest first) ----
    const air = bins[k];
    if (air) for (const o of air) airThing(o, k, z1, C, hor, tag, fa, PR, t);
    // ---- what stands on it ----
    const objs = tk.OBJ[i];
    if (objs) for (let q = objs.length - 1; q >= 0; q--) standing(objs[q], k, i, s1, z1, C, hor, tag, fa, PR, t, V);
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
    // hidden behind something nearer?
    const qx = L.x | 0, qy = L.y | 0;
    if (qx >= 0 && qy >= 0 && qx < BW && qy < BH) { const kt = kb[qy * BW + qx]; if (kt && kt < L.k - 1) continue; }
    ctxB.globalAlpha = L.a;
    if (L.beam) { const c = beamCv(L.col); ctxB.drawImage(c, L.x - L.r, L.y - L.h, L.r * 2, L.h); }
    else { const c = glowCv(L.col, 64); ctxB.drawImage(c, L.x - L.r, L.y - L.r, L.r * 2, L.r * 2); }
  }
  ctxB.restore();
  if (V.overlay) V.overlay(ctxB, { OX, OY, CX, hor, f, proj: (z, x, y) => project(z, x, y, C, hor, f, tk, cz, base, last) });
  // ---- onto the screen, turned with the bank ----
  const roll = C.roll || 0, sx = C.shx || 0, sy = C.shy || 0;
  if (Math.abs(roll) < 0.003) g.drawImage(cvs, -OX + sx, -OY + sy);
  else { g.save(); g.translate(SW / 2 + sx, SH / 2 + sy); g.rotate(-roll); g.imageSmoothingEnabled = false; g.drawImage(cvs, -CX, -(BH / 2)); g.restore(); }
}
// a place in the world → the buffer (x, y, s), or null when behind the camera / past the drawn range
function project(z, x, y, C, hor, f, tk, cz, base, last) {
  const dz = z - cz; if (dz < 0.3) return null;
  const kk = Math.floor(z) - base; let px;
  if (kk < 0) px = PX[0] * (dz / Math.max(0.01, PZ[0]));
  else if (kk >= last) return null;
  else px = PX[kk] + (PX[kk + 1] - PX[kk]) * (z - Math.floor(z));
  const s = f / dz; return { x: CX + (px + x - C.x) * s, y: hor - (y - C.y) * s, s };
}
function groundRows(tk, tex, k, i, ya, yb, z1, z2, f, t) {
  const kind = tk.KIND[i], TX = tex[kind];
  const ra = Math.max(0, Math.ceil(yb - 0.5)), rb = Math.min(BH - 1, Math.ceil(ya - 0.5) - 1);
  const iz1 = 1 / z1, iz2 = 1 / z2, tag = k + 1;
  const x0a = SXa[k], x0b = SXa[k + 1];
  for (let y = ra; y <= rb; y++) {
    const tt = (ya - (y + 0.5)) / (ya - yb), izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
    const tp = (zz - z1) / (z2 - z1), cxr = x0a + (x0b - x0a) * tp, s = f * izz;
    // the halved copy that fits: texels per screen dot
    const tpd = TPU / s; let L = 0; if (tpd > 1.5) L = tpd > 12 ? 4 : tpd > 6 ? 3 : tpd > 3 ? 2 : 1;
    const lv = TX[Math.min(L, TX.length - 1)], tw = lv.w, th = lv.h, d = lv.d, sh = (TW / tw);
    const row = ((((i + tp) * TPU / sh) | 0) % th + th) % th, ro = row * tw;
    const step = TPU / s / sh; let tc = (TW / 2) / sh + (0.5 - cxr) * step;
    const q = zz / FOG, fa = q <= 0.25 ? 0 : Math.min(235, ((q - 0.25) / 0.75) ** 1.2 * 235) | 0, ia = 256 - fa;
    const hr = HZ[0] * fa, hg = HZ[1] * fa, hb = HZ[2] * fa;
    const o = y * BW, band = tw >> 2, gl = (t >> 3);
    for (let x = 0; x < BW; x++, tc += step) {
      const qq = o + x, cur = u32[qq]; if (cur > 1) continue;
      let col = tc | 0;
      if (col < 0) col = (-col) % band; else if (col >= tw) col = tw - 1 - ((col - tw) % band);
      let v = d[ro + col];
      if ((v >>> 24) === 254) { let h = Math.imul(col, 374761393) + Math.imul(row, 668265263) + Math.imul(gl, 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); if ((h >>> 24) < 3) v = 0xffe8f8ff; }   // the water glitters
      if (cur === 1) v = ((v >>> 1) & 0x7f7f7f) | 0xff000000;   // in the shadow
      if (fa) { const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; v = (255 << 24 | ((b * ia + hb) >> 8) << 16 | ((gg * ia + hg) >> 8) << 8 | ((r * ia + hr) >> 8)) >>> 0; }
      u32[qq] = v; kb[qq] = tag;
    }
  }
}
function sky(C, hor, t) {
  const off = ((((-C.hd) * PW / (Math.PI * 2)) % PW) + PW) % PW | 0;
  for (let y = 0; y < BH; y++) {
    const py = Math.floor(y - hor + PHOR); const pr = Math.max(0, Math.min(PH - 1, py)) * PW;
    const o = y * BW;
    for (let x = 0; x < BW; x++) {
      if (u32[o + x] > 1) continue;
      let px = off + x - CX + PW; px %= PW;
      u32[o + x] = pano[pr + px]; kb[o + x] = 0;
    }
  }
  // twinkle: a few stars brighten for a moment (cheap: a handful a frame)
  let s = (t * 2654435761) >>> 0;
  for (let n = 0; n < 6; n++) { s = (s * 1103515245 + 12345) >>> 0; const x = s % BW; s = (s * 1103515245 + 12345) >>> 0; const y = s % Math.max(1, (hor - 40) | 0); const q = y * BW + x; if (y > 0 && u32[q] && !kb[q] && x > 1 && x < BW - 2) { u32[q] = 0xffffffff; u32[q - 1] = u32[q + 1] = 0xffd6c4b9; u32[q - BW] = u32[q + BW] = 0xffd6c4b9; } }
  liveSky(off, hor, t);
}
// ---- what moves in the sky (sky.js live): its places are in the panorama, put on the screen with the heading ----
const SKYK = 65000;   // the glows' depth tag: behind everything drawn
const sxOf = (px, off) => { let x = px - off + CX; x = ((x % PW) + PW) % PW; if (x > BW + 200) x -= PW; return x; };
function skyDot(x, y, v) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= BW || y >= BH) return; const q = y * BW + x; if (kb[q]) return; u32[q] = v; }
function skyAdd(x, y, r, g, b) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= BW || y >= BH) return; const q = y * BW + x; if (kb[q]) return; const v = u32[q]; u32[q] = (255 << 24 | Math.min(255, ((v >>> 16) & 255) + b) << 16 | Math.min(255, ((v >>> 8) & 255) + g) << 8 | Math.min(255, (v & 255) + r)) >>> 0; }
function liveSky(off, hor, t) {
  const L = LIVE; if (!L) return;
  const dy = hor - PHOR;
  for (const m of L.lamps) { const x = sxOf(m.x, off); if (x < -m.r || x > BW + m.r) continue; glows.push({ x, y: m.y + dy, r: m.r, col: m.col, a: m.a || 0.5, k: SKYK }); }
  // the island lighthouse: its lamp flares as the beam swings round, the beam a wedge of light over the sea
  for (const b of L.beams) {
    const x = sxOf(b.x, off), y = b.y + dy; if (x < -400 || x > BW + 400) continue;
    const a = t * 0.025, ca = Math.cos(a), sa = Math.sin(a), len = 260 * Math.abs(sa) + 30, dir = sa > 0 ? 1 : -1;
    glows.push({ x, y, r: 6 + 22 * Math.max(0, ca), col: BP.win4, a: 0.95, k: SKYK });
    if (ca < 0.9) for (let k = 2; k < len; k += 1) { const yy = y + k * 0.06 * (1 - Math.abs(sa)), hw = 1 + k * 0.07, fade = (1 - k / len) * 38 | 0; for (let q = -hw; q <= hw; q += 1) skyAdd(x + dir * k, yy + q, fade, fade, fade * 0.8); }
  }
  // sky lanterns, let go from the market, rising and swaying
  for (const n of L.lanterns) {
    let y = n.y - t * n.v; y = PHOR - 40 - ((((PHOR - 40 - y) % 400) + 400) % 400);
    const x = sxOf(n.x + Math.sin(t * 0.01 + n.w) * 6, off), yy = y + dy; if (x < 0 || x >= BW || yy < 0) continue;
    const fl = (Math.sin(t * 0.3 + n.w * 5) > 0.7) ? 0xff8ae0ff : 0xff3ab2ff;
    for (let q = 0; q < n.s + 1; q++) { skyDot(x, yy + q, fl); if (n.s > 1) skyDot(x + 1, yy + q, 0xff3ab2ff); }
    skyDot(x, yy + n.s + 1, 0xff1e76c8);
    if (n.s > 1) glows.push({ x: x + 1, y: yy + 1, r: 5, col: BP.lamp2, a: 0.5, k: SKYK });
  }
  // fireworks over the castle: a burst every so often, its sparks falling and fading
  for (const f of L.fireworks) {
    for (let n = 0; n < 3; n++) {
      const per = 150, ph = t + n * 53, cyc = Math.floor(ph / per), u = ph % per; if (u > 90) continue;
      let h = Math.imul(cyc * 3 + n, 2654435761) >>> 0; const rr = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
      const px = f.x0 + rr() * (f.x1 - f.x0), py = f.y0 + rr() * (f.y1 - f.y0), x = sxOf(px, off), y = py + dy; if (x < -80 || x > BW + 80) continue;
      const cols = [[255, 120, 170], [120, 230, 255], [255, 220, 120], [190, 140, 255]], c = cols[(rr() * 4) | 0];
      if (u < 20) { const yy = y + (20 - u) * 6; for (let q = 0; q < 4; q++) skyAdd(x, yy + q * 2, 120, 100, 60); continue; }
      const e = (u - 20) / 70, R = 46 * Math.sqrt(e), fall = e * e * 26, fade = Math.max(0, 1 - e);
      if (u < 26) glows.push({ x, y, r: 40, col: BP.win4, a: 0.6, k: SKYK });
      const nn = 28;
      for (let k = 0; k < nn; k++) { const a = k / nn * Math.PI * 2 + cyc, sx = x + Math.cos(a) * R, sy = y + Math.sin(a) * R + fall; for (let q = 0; q < 3; q++) { const tr = q * 0.12, f2 = fade * (1 - q * 0.3); skyAdd(sx - Math.cos(a) * R * tr, sy - Math.sin(a) * R * tr - q, c[0] * f2, c[1] * f2, c[2] * f2); } }
    }
  }
  // a shooting star now and then
  { const per = 420, u = t % per, cyc = (t / per) | 0; if (u < 26) { let h = Math.imul(cyc + 7, 2654435761) >>> 0; const rr = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
    const x0 = rr() * BW, y0 = 20 + rr() * Math.max(10, hor - 200), vx = (rr() < 0.5 ? -1 : 1) * 9, vy = 3.5;
    for (let k = 0; k < 18; k++) { const p = u - k * 0.6; if (p < 0) break; const f2 = (1 - k / 18) * (u > 18 ? (26 - u) / 8 : 1); skyAdd(x0 + vx * p, y0 + vy * p, 255 * f2, 245 * f2, 220 * f2); } } }
}
// ---- one standing thing ----
function standing(o, k, i, s, z, C, hor, tag, fa, PR, t, V) {
  const tk = V.tk, gy = tk.Y[i];
  const x = SXa[k] + o.x * s, yb = hor - (gy + (o.y || 0) - C.y) * s;
  if (x < -20 * s - 200 || x > BW + 20 * s + 200) return;
  const S = V.S;
  switch (o.k) {
    case 'house': {
      const sp = PR.house[o.v]; blit(sp, x, yb, s, tag, fa);
      if (o.tgt != null) {
        const T = tk.tgts[o.tgt], done = S && S.tdone && S.tdone[o.tgt];
        if (!done) {   // the beacon: a pillar of light, the envelope bobbing over the house
          const tx = SXa[k] + T.x * s, ty = hor - (gy + T.y - C.y) * s;
          glows.push({ x: tx, y: ty - 0.2 * s, r: 0.9 * s, h: 14 * s, col: BP.mg2, a: 0.55, beam: 1, k: tag });
          const bob = Math.sin(t * 0.08 + o.tgt) * 0.25;
          blit(PR.sigil, tx, ty - (0.5 + bob) * s, s, tag, fa);
          glows.push({ x: tx, y: ty - (0.5 + bob) * s, r: 1.8 * s, col: BP.mg1, a: 0.7, k: tag });
        } else {
          glows.push({ x: x, y: yb - 1.2 * s, r: 3 * s, col: BP.win3, a: 0.45, k: tag });
          if (done.t != null && (V.S.t - done.t) < 240) { const pt = Math.min(1, (V.S.t - done.t) / 20), sp2 = PR.resident[o.tgt % 4]; blit(sp2, x - o.sd * 0.2 * s, yb - 0.1 * s - pt * 0.3 * s + Math.abs(Math.sin((V.S.t - done.t) * 0.2)) * 0.2 * s, s, tag, fa); }
        }
      }
      if (s > 2 && !o.back) glows.push({ x: x + 0.7 * s, y: yb - 1.35 * s, r: 0.9 * s, col: BP.lamp, a: 0.35, k: tag });
      return;
    }
    case 'lamp': blit(PR.lamp, x, yb, s, tag, fa); glows.push({ x, y: yb - 4.35 * s, r: 1.6 * s, col: BP.lamp, a: 0.8 - fa / 400, k: tag }); return;
    case 'torch': blit(PR.torch, x, yb, s, tag, fa); glows.push({ x, y: yb - 3.95 * s, r: (1.5 + 0.15 * Math.sin(t * 0.5 + i)) * s, col: BP.lamp2, a: 0.85, k: tag }); return;
    case 'pine': blit(PR.pine[o.v], x, yb, s * (o.big ? 1.3 : 1), tag, fa); return;
    case 'ring': {
      if (S && S.got && S.got[o.id]) return;
      const yy = hor - (gy + o.y - C.y) * s, sp = o.gold ? PR.gring : PR.ring;
      const pul = 1 + 0.06 * Math.sin(t * 0.2 + o.id);
      blit(sp, x, yy, s * pul, tag, fa);
      glows.push({ x, y: yy, r: 1.7 * s, col: o.gold ? BP.gd2 : BP.mg1, a: 0.55, k: tag });
      return;
    }
    case 'bridge': case 'washing': case 'lanterns': case 'archgate': {
      const sp = PR.spanOf(o.k, o.w, o.gap); const yy = o.k === 'washing' || o.k === 'lanterns' ? hor - (gy + o.y + 0.2 - C.y) * s : yb;
      // the strings sway
      const sw = o.k === 'washing' || o.k === 'lanterns' ? Math.sin(t * 0.06 + i) * 0.12 * s : 0;
      blit(sp, SXa[k] + sw, yy, s, tag, fa);
      if (o.k === 'lanterns') for (let q = -3; q <= 3; q++) glows.push({ x: SXa[k] + q * o.w / 3.5 * s, y: yy + 0.7 * s, r: 1.1 * s, col: [BP.red2, BP.gd2, BP.pk2, BP.scf2][(q + 3) % 4], a: 0.5, k: tag });
      if (o.k === 'bridge') for (const sd of [-1, 1]) glows.push({ x: SXa[k] + sd * (o.w - 0.6) * s, y: yb - 5.5 * s, r: 1.2 * s, col: BP.lamp, a: 0.7, k: tag });
      return;
    }
    case 'stall': blit(PR.stall, x, yb, s, tag, fa); glows.push({ x, y: yb - 2.5 * s, r: 1.3 * s, col: BP.lamp, a: 0.6, k: tag }); return;
    case 'boat': { const bob = Math.sin(t * 0.04 + i) * 0.08 * s; blit(PR.boat[o.v || 0], x, yb + bob, s, tag, fa); glows.push({ x, y: yb - 5.3 * s + bob, r: 0.9 * s, col: BP.lamp, a: 0.6, k: tag }); return; }
    case 'lighthouse': { blit(PR.lighthouse, x, yb, s, tag, fa); const a = (t * 0.03) % (Math.PI * 2); glows.push({ x, y: yb - 19.6 * s, r: (2.5 + 2 * Math.max(0, Math.cos(a))) * s, col: BP.win3, a: 0.9, k: tag }); return; }
    case 'tower': blit(PR.tower, x, yb, s, tag, fa); return;
    case 'barrel': case 'crates': case 'bench': case 'snowman': case 'post': case 'woodpile': case 'statue': blit(PR[o.k], x, yb, s, tag, fa); return;
    case 'planter': blit(PR.planter[o.v || 0], x, yb, s, tag, fa); return;
    case 'flagpole': blit(PR.flagpole[o.v || 0], x, yb, s, tag, fa); return;
    case 'fountain': blit(PR.fountain, x, yb, s, tag, fa); glows.push({ x, y: yb - 1.4 * s, r: 2.2 * s, col: BP.mg2, a: 0.25, k: tag }); return;
    case 'buoy': { const bob = Math.sin(t * 0.05 + o.ph) * 0.1 * s; blit(PR.buoy, x, yb + bob, s, tag, fa); if (((t + o.ph * 20) % 90) < 45) glows.push({ x, y: yb - 1.68 * s + bob, r: 0.9 * s + 3, col: BP.gd2, a: 0.8, k: tag }); return; }
    case 'floatlamp': { const bob = Math.sin(t * 0.04 + o.ph) * 0.06 * s; blit(PR.floatlamp[o.v], x, yb + bob, s, tag, fa); glows.push({ x, y: yb - 0.45 * s + bob, r: 0.9 * s + 2, col: o.v === 1 ? BP.lamp : o.v === 2 ? BP.pk2 : BP.lamp2, a: 0.7, k: tag }); glows.push({ x, y: yb + 0.3 * s, r: 0.6 * s + 1, col: BP.lamp2, a: 0.35, k: tag }); return; }
    case 'belframe': blit(PR.belframe, x, hor - (gy + o.y + 0.3 - C.y) * s, s, tag, fa); return;
    case 'keep': { blit(PR.keep, x, yb, s, tag, fa); glows.push({ x: x, y: yb - 9.5 * s, r: 3 * s, col: BP.win3, a: 0.6, k: tag }); return; }
    case 'banner': blit(PR.banner, x, yb, s, tag, fa); return;
    case 'mstar': {
      if (S && S.sgot && S.sgot[o.id]) return;
      const yy = hor - (gy + o.y + Math.sin(t * 0.09 + o.id) * 0.12 - C.y) * s, pul = 1 + 0.1 * Math.sin(t * 0.25 + o.id * 2);
      blit(PR.mstar, x, yy, s * pul, tag, fa);
      glows.push({ x, y: yy, r: 1.3 * s, col: BP.mg2, a: 0.7, k: tag });
      return;
    }
    case 'gate': { blit(o.cp ? PR.cpgate : PR.gate, x, yb, s, tag, fa); for (const sd of [-1, 1]) glows.push({ x: x + sd * 6.8 * s, y: yb - 10.4 * s, r: 1.6 * s, col: BP.lamp, a: 0.9, k: tag }); glows.push({ x, y: yb - 9 * s, r: 7 * s, col: BP.gd2, a: 0.25 + 0.1 * Math.sin(t * 0.1), k: tag }); return; }
  }
}
// ---- one thing in the air (from game.js, binned per segment) ----
function airThing(o, k, z, C, hor, tag, fa, PR, t) {
  const kk = k, fz = o.z - Math.floor(o.z), px = PX[kk] + (PX[kk + 1] - PX[kk]) * fz, dz = o.z - C.z; if (dz < 0.3) return;
  const s = C.f / dz, x = CX + (px + o.x - C.x) * s, y = hor - (o.y - C.y) * s;
  if (o.fn) { o.fn(x, y, s, tag, fa); return; }
  if (o.sp) blit(o.sp, x, y, s * (o.sc || 1), tag, fa, o.flip);
  if (o.glow) glows.push({ x, y, r: o.glow * s, col: o.gc || BP.lamp, a: o.ga || 0.6, k: tag });
}

window.BroomRender = { draw, blit, glows, project, SW, SH, BW, BH, OX, OY, CX, DRAW, glowCv, pick, get ctxB() { return ctxB; } };
})();
