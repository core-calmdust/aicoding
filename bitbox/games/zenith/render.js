/* ZENITH GP — the pseudo-3D renderer (claude/bitbox-zenith-spec.md §4).
   One pass, near to far, into a 360×280 buffer of 32-bit pixels where a pixel is written only while it is still empty:
   so the road of a crest hides what is behind it, a car hides the road under it, a rail hides the road beyond it, with
   no sorting and no clipping lists. Per segment: its sprites first (they stand on it), then its rails, its road rows, the
   deck's side and the pillars under it. What is left empty at the end is the sky (a 360° panorama) or the sea (a
   textured plane far below, looked up per row like a mode-7 floor, with the sun's path on the water).
   The road is a palette texture through 16 fog steps (art.js). A tube section is drawn as rings round the camera: each
   segment is the band between its near ring and its far ring; inside the tube the camera rolls with the car round the
   wall, worked out in the projection itself (the whole circle can be the floor). On the open road the bank is the whole
   picture turned (the buffer is bigger than the screen, so its corners never show up to ±9°).
   draw() only reads the state (run-ahead): the camera is worked out in game.js and kept in S.cam. */
(function () {
'use strict';
const A = window.ZenithArt, TK = window.ZenithTrack, K = TK.K;
const BW = 360, BH = 280, OX = 20, OY = 20, CX = BW / 2, DRAW = 250;
let cvs = null, ctxB = null, img = null, u32 = null;
const PX = new Float32Array(DRAW + 2), PY = new Float32Array(DRAW + 2), PZ = new Float32Array(DRAW + 2), SXa = new Float32Array(DRAW + 2), SYa = new Float32Array(DRAW + 2), SSa = new Float32Array(DRAW + 2), II = new Int32Array(DRAW + 2);
const CYa = new Float32Array(DRAW + 2);   // tube ring centre y (screen)
const bucket = Array.from({ length: DRAW + 1 }, () => []);
const glows = [];
function init() {
  if (cvs) return;
  A.build();
  cvs = BB.cv(BW, BH); ctxB = cvs.getContext('2d'); img = ctxB.createImageData(BW, BH); u32 = new Uint32Array(img.data.buffer);
}
const FOG_FAR = DRAW * 0.95;
const fogStep = z => { const f = z / FOG_FAR; return f >= 1 ? 15 : (f * f * 0.5 + f * 0.5) * 15 | 0; };
const HZ = A.HAZE;
// write one sprite pixel blended toward the haze by t (0..1)
const fogPx = (v, t) => { if (t <= 0.01) return v; const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; return (255 << 24 | ((b + (HZ[2] - b) * t) << 16) | ((g + (HZ[1] - g) * t) << 8) | (r + (HZ[0] - r) * t)) >>> 0; };
// the mip that fits s (screen px per world unit)
function pick(sp, s) { let lv = sp; for (const m of sp.m) { if (m.u >= s) lv = m; else break; } return lv; }
// a sprite into the buffer (nearest); returns how many pixels it wrote. o: flip, fog (0..1), rot (radians), hs (height scale)
function blit(sp, x, y, s, flip, fog, rot) {
  const lv = pick(sp, s), k = s / lv.u, d = lv.d, w = lv.w, h = lv.h;
  let n = 0;
  if (!rot || Math.abs(rot) < 0.04) {
    const x0 = x - lv.ax * k, y0 = y - lv.ay * k, x1 = x0 + w * k, y1 = y0 + h * k;
    const ya = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(BH - 1, Math.ceil(y1 - 0.5) - 1);
    const xa = Math.max(0, Math.ceil(x0 - 0.5)), xb = Math.min(BW - 1, Math.ceil(x1 - 0.5) - 1);
    if (xa > xb || ya > yb) return 0;
    const ik = 1 / k;
    for (let yy = ya; yy <= yb; yy++) {
      const sy = ((yy + 0.5 - y0) * ik) | 0; if (sy < 0 || sy >= h) continue;
      const row = sy * w, o = yy * BW;
      for (let xx = xa; xx <= xb; xx++) {
        const q = o + xx; if (u32[q] > 1) continue;
        let sx = ((xx + 0.5 - x0) * ik) | 0; if (sx < 0 || sx >= w) continue; if (flip) sx = w - 1 - sx;
        const v = d[row + sx]; if (!v) continue;
        u32[q] = fog ? fogPx(v, fog) : v; n++;
      }
    }
    return n;
  }
  // turned about its anchor (a car on the tube's wall)
  const c = Math.cos(rot), sn = Math.sin(rot), ik = 1 / k;
  const ex = [-lv.ax * k, (w - lv.ax) * k], ey = [-lv.ay * k, (h - lv.ay) * k];
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
  for (const a of ex) for (const b of ey) { const rx = a * c - b * sn, ry = a * sn + b * c; mnx = Math.min(mnx, rx); mxx = Math.max(mxx, rx); mny = Math.min(mny, ry); mxy = Math.max(mxy, ry); }
  const xa = Math.max(0, Math.floor(x + mnx)), xb = Math.min(BW - 1, Math.ceil(x + mxx)), ya = Math.max(0, Math.floor(y + mny)), yb = Math.min(BH - 1, Math.ceil(y + mxy));
  for (let yy = ya; yy <= yb; yy++) {
    const o = yy * BW, dy = yy + 0.5 - y;
    for (let xx = xa; xx <= xb; xx++) {
      const q = o + xx; if (u32[q] > 1) continue;
      const dx = xx + 0.5 - x;
      let sx = ((dx * c + dy * sn) * ik + lv.ax) | 0; const sy = ((-dx * sn + dy * c) * ik + lv.ay) | 0;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; if (flip) sx = w - 1 - sx;
      const v = d[sy * w + sx]; if (!v) continue;
      u32[q] = fog ? fogPx(v, fog) : v; n++;
    }
  }
  return n;
}
// a flat dark oval on the road under a car (a marker the road rows darken: 1)
function shadow(x, y, rx, ry) {
  const ya = Math.max(0, Math.floor(y - ry)), yb = Math.min(BH - 1, Math.ceil(y + ry));
  for (let yy = ya; yy <= yb; yy++) {
    const t = (yy + 0.5 - y) / ry; if (t * t > 1) continue; const hw = rx * Math.sqrt(1 - t * t);
    const xa = Math.max(0, Math.ceil(x - hw)), xb = Math.min(BW - 1, Math.floor(x + hw)), o = yy * BW;
    for (let xx = xa; xx <= xb; xx++) if (u32[o + xx] === 0) u32[o + xx] = 1;
  }
}
// a fast atan2 (good to about 0.005 rad), the tube's angle per pixel
function atan2f(y, x) {
  const ax = Math.abs(x), ay = Math.abs(y), mx = ax > ay ? ax : ay; if (mx === 0) return 0;
  const a = (ax < ay ? ax : ay) / mx, s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = 1.57079637 - r; if (x < 0) r = 3.14159274 - r; if (y < 0) r = -r;
  return r;
}

/* =====================================================================================================
   draw(g, S, tk): g is the 320×240 screen. S.cam = { z, x, y, f, hor, roll, tm (1: inside a tube, the roll is in the
   projection), hd (heading), wx, wz }, S.cars (each { z, x, th (tube angle), air, sch, steer, yaw, boostT, … }).
   ===================================================================================================== */
function draw(g, S, tk, extra) {
  init();
  const C = S.cam, N = tk.N, f = C.f, hor = C.hor + OY, tm = C.tm, ar = tm ? C.roll : 0, cr = Math.cos(ar), sr = Math.sin(ar);
  const RW = K.RW, TR = K.TR;
  u32.fill(0); glows.length = 0;
  const cz = C.z, base = Math.floor(cz) + 1;
  const hdc = C.hd;
  // ---- boundaries: where each segment edge is on the screen ----
  let xo = 0;
  {
    // from the camera to the first boundary: the heading carries the centre line sideways
    const i0 = ((Math.floor(cz) % N) + N) % N;
    xo = Math.sin(tk.HD[i0] + tk.C[i0] * (cz - Math.floor(cz)) - hdc) * (base - cz);
  }
  for (let k = 0; k <= DRAW; k++) {
    const i = (((base + k) % N) + N) % N; II[k] = i;
    const dz = base + k - cz; PZ[k] = dz; PX[k] = xo; PY[k] = tk.Y[i];
    const s = f / dz; SSa[k] = s;
    if (tm || tk.T[i] || tk.T[(i - 1 + N) % N]) {
      const rx = xo - C.x, ry = tk.Y[i] + TR - C.y;
      SXa[k] = CX + (rx * cr + ry * sr) * s; CYa[k] = hor - (-rx * sr + ry * cr) * s;
      SYa[k] = hor - (tk.Y[i] - C.y) * s;
    } else { SXa[k] = CX + (xo - C.x) * s; SYa[k] = hor - (tk.Y[i] - C.y) * s; CYa[k] = SYa[k] - TR * s; }
    xo += Math.sin(tk.HD[i] + tk.C[i] * 0.5 - hdc);
  }
  // ---- the cars into the segments they are on ----
  for (const b of bucket) b.length = 0;
  for (const c of S.cars) {
    if (c.gone) continue;
    let dk = Math.floor(c.z) - base; dk = ((dk % N) + N) % N; if (dk > N / 2) dk -= N;
    if (dk >= 0 && dk < DRAW) bucket[dk].push(c);
  }
  const t = S.t | 0;
  const ROAD = A.ROAD, RT = ROAD.T, RL = ROAD.lut, RLD = ROAD.lutD, RN = ROAD.n, WALL = A.WALL, WL = WALL.lut, WN = WALL.n;
  const TUBE = A.TUBE, TT = TUBE.T, TL = TUBE.lut, TN = TUBE.n;
  const ribbons = extra && extra.ribbons || [];
  let inTubeDraw = false, exitDone = false;
  for (let k = 0; k < DRAW; k++) {
    const i = II[k], z1 = PZ[k], z2 = PZ[k + 1];
    if (z1 < 0.55) continue;
    const s1 = SSa[k], s2 = SSa[k + 1], fs = fogStep(z1), fogT = Math.min(1, (z1 / FOG_FAR) ** 1.2 * 0.92);
    const tube = tk.T[i];
    const objs = tk.OBJ[i], cars = bucket[k];
    if (tube) {
      inTubeDraw = true;
      // ---- the cars in this stretch of tube ----
      for (const c of cars) carTube(c, k, s1, z1, fogT, C, ar, cr, sr, hor);
      // ---- the tube's mouth, seen from outside ----
      if (!tm && !tk.T[(i - 1 + N) % N]) ring(SXa[k], CYa[k], TR * s1, TR * 1.22 * s1, fs, t);
      // ---- the band of wall between this ring and the next ----
      annulus(SXa[k], CYa[k], TR * s1, SXa[k + 1], CYa[k + 1], TR * s2, z1, z2, cz, ar, fs, TT, TL, TN, i, t);
      continue;
    }
    if (tm) {   // inside the tube looking out of its end: the light at the exit, and nothing beyond
      light(SXa[k], CYa[k], TR * s1); exitDone = true; break;
    }
    if (inTubeDraw) break;   // (from outside: what is past a tube is hidden by it)
    // ---- sprites standing on this segment ----
    if (objs) for (const o of objs) scenery(o, k, i, s1, z1, fogT, C, hor, t);
    for (const c of cars) carOpen(c, k, s1, z1, fogT, C, hor, tk);
    // ---- the rails ----
    const ya = SYa[k], yb = SYa[k + 1];
    for (let sd = -1; sd <= 1; sd += 2) {
      wall(SXa[k] + sd * RW * 1.03 * s1, ya, ya - K.RAIL * s1, SXa[k + 1] + sd * RW * 1.03 * s2, yb, yb - K.RAIL * s2, WALL.WT, WL, WN, fs, i, t, sd);
    }
    // ---- the road ----
    if (yb < ya - 0.001) {
      const ra = Math.max(0, Math.ceil(yb - 0.5)), rb = Math.min(BH - 1, Math.ceil(ya - 0.5) - 1);
      const fl = tk.FL[i], fx0 = tk.FX0[i], fx1 = tk.FX1[i];
      const ov = fl & TK.F_PIT ? ROAD.pit : fl & TK.F_DASH ? ROAD.dash : fl & TK.F_JUMP ? ROAD.jump : fl & TK.F_LINE ? ROAD.start : null;
      const iz1 = 1 / z1, iz2 = 1 / z2;
      for (let y = ra; y <= rb; y++) {
        const tt = (ya - (y + 0.5)) / (ya - yb);
        const izz = iz1 + (iz2 - iz1) * tt, zz = 1 / izz;
        const tp = (zz - z1) / (z2 - z1);   // perspective-correct place within the segment
        const cxr = SXa[k] + (SXa[k + 1] - SXa[k]) * tp, w = RW * f * izz;
        const fsr = fogStep(zz), lo = fsr * RN;
        const u = (i + tp) * 4, trow = (((u | 0) % 32) + 32) % 32, rowo = trow * 64;
        const x0 = cxr - w, x1 = cxr + w;
        const xa = Math.max(0, Math.ceil(x0 - 0.5)), xb = Math.min(BW - 1, Math.ceil(x1 - 0.5) - 1);
        if (xa > xb) continue;
        const step = 64 / (x1 - x0); let tc = (xa + 0.5 - x0) * step;
        const o = y * BW;
        const ph = ((trow >> 2) + (t >> 2)) & 1;
        const ovA = ov ? (fx0 + 1) * 32 : 99, ovB = ov ? (fx1 + 1) * 32 : -99;
        for (let x = xa; x <= xb; x++, tc += step) {
          const q = o + x, cur = u32[q]; if (cur > 1) continue;
          const col = tc | 0;
          let id = (ov && tc >= ovA && tc < ovB) ? ov[rowo + (col & 63)] : RT[rowo + (col & 63)];
          if (id === 6 || id === 7) id = ph ? 6 : 7;
          u32[q] = cur === 1 ? RLD[lo + id] : RL[lo + id];
        }
        // the draft ribbons lying on the road here
        for (const r of ribbons) {
          const ur = i + tp; let du = r.z - ur; du = ((du % N) + N) % N; if (du > r.len) continue;
          const tq = du / r.len, xr = r.x0 + (r.x1 - r.x0) * tq, hw = w * 0.085 * (1 - tq * 0.5);
          const cxx = cxr + xr * w, a = Math.round((1 - tq) * r.a * 255);
          const qa = Math.max(0, Math.ceil(cxx - hw)), qb = Math.min(BW - 1, Math.floor(cxx + hw));
          for (let x = qa; x <= qb; x++) {
            const q = o + x, v = u32[q];
            const edge = Math.abs(x - cxx) / (hw + 0.01), aa = a * (1 - edge * edge * 0.7) >> 0;
            const rr = Math.min(255, (v & 255) + (r.c[0] * aa >> 8)), gg = Math.min(255, ((v >>> 8) & 255) + (r.c[1] * aa >> 8)), bb = Math.min(255, ((v >>> 16) & 255) + (r.c[2] * aa >> 8));
            u32[q] = (255 << 24 | bb << 16 | gg << 8 | rr) >>> 0;
          }
        }
      }
    }
    // ---- the deck's side, under the road's edge ----
    for (let sd = -1; sd <= 1; sd += 2) {
      wall(SXa[k] + sd * RW * 1.03 * s1, ya + K.DECK * s1, ya, SXa[k + 1] + sd * RW * 1.03 * s2, yb + K.DECK * s2, yb, WALL.KT, WL, WN, fs, i, t, 0);
    }
    // ---- a pillar down to the sea ----
    if (objs) for (const o of objs) if (o.k === 'pillar') pillar(SXa[k], ya + K.DECK * s1, hor + C.y * s1, s1, fogT);
  }
  // ---- what is left: the sky or the sea (inside a tube: its far fog) ----
  if (tm && !exitDone) { const fogc = A.pack([42, 26, 74]); for (let q = 0; q < u32.length; q++) if (u32[q] <= 1) u32[q] = fogc; }
  else skySea(C, hor, f, t);
  ctxB.putImageData(img, 0, 0);
  // ---- lights over the picture: engines, boost flames, sparks ----
  if (extra && extra.fx) extra.fx(ctxB, glows, { OX, OY, CX, hor, f });
  // ---- onto the screen, turned with the bank ----
  const roll = tm ? 0 : C.roll, sx = (C.shx || 0), sy = (C.shy || 0);
  if (Math.abs(roll) < 0.002) g.drawImage(cvs, -OX + sx, -OY + sy);
  else { g.save(); g.translate(160 + sx, 120 + sy); g.rotate(-roll); g.drawImage(cvs, -CX, -(BH / 2)); g.restore(); }
  return glows;
}

/* ---------------- pieces ---------------- */
function wall(xn, ybn, ytn, xf, ybf, ytf, TX, L, n, fs, i, t, sd) {
  // a vertical band between the near column (xn: ytn..ybn) and the far column (xf); TX 16×8 indices
  const lo = fs * n;
  let x0 = xn, x1 = xf, b0 = ybn, b1 = ybf, t0 = ytn, t1 = ytf;
  if (Math.abs(x1 - x0) < 1) { x1 = x0 + (x1 >= x0 ? 1 : -1); }
  const xa = Math.max(0, Math.ceil(Math.min(x0, x1) - 0.5)), xb = Math.min(BW - 1, Math.ceil(Math.max(x0, x1) - 0.5) - 1);
  const inv = 1 / (x1 - x0);
  for (let x = xa; x <= xb; x++) {
    const a = (x + 0.5 - x0) * inv; if (a < 0 || a > 1) continue;
    const yt = t0 + (t1 - t0) * a, yb = b0 + (b1 - b0) * a;
    const ya = Math.max(0, Math.ceil(yt - 0.5)), yz = Math.min(BH - 1, Math.ceil(yb - 0.5) - 1);
    if (ya > yz) continue;
    const col = ((((i + a) * 2) | 0) & 15), hh = 8 / (yb - yt);
    for (let y = ya; y <= yz; y++) {
      const q = y * BW + x; if (u32[q] > 1) continue;
      const row = Math.min(7, ((y + 0.5 - yt) * hh) | 0);
      let id = TX[row * 16 + col];
      if (id === 6 && ((((i >> 1) + (t >> 3)) & 3) !== 0)) id = 3;   // the lights along the rail run with the race
      u32[q] = L[lo + id];
    }
  }
}
function pillar(x, yTop, yBot, s, fogT) {
  const hw = 1.2 * s, xa = Math.max(0, Math.ceil(x - hw)), xb = Math.min(BW - 1, Math.floor(x + hw));
  const ya = Math.max(0, Math.ceil(yTop)), yb = Math.min(BH - 1, Math.floor(yBot));
  if (ya > yb) return;
  for (let xx = xa; xx <= xb; xx++) {
    const u = (xx - (x - hw)) / (2 * hw);   // 0..1 across: lit from the left (the sun), dark to the right
    const l = u < 0.18 ? 0.95 : u < 0.4 ? 0.62 : u < 0.8 ? 0.4 : 0.25;
    const base = [l * 150 + 40, l * 90 + 30, l * 120 + 50];
    for (let y = ya; y <= yb; y++) {
      const q = y * BW + xx; if (u32[q] > 1) continue;
      const band = ((y - ya) / Math.max(1, s * 3) | 0) & 1 ? 0.92 : 1;
      const lowT = Math.min(1, fogT + (y - ya) / Math.max(1, yb - ya) * 0.35);
      u32[q] = A.pack(A.mix(base.map(v => v * band), HZ, lowT));
    }
  }
}
// the mouth's frame (seen from outside the tube)
function ring(x, y, r0, r1, fs, t) {
  const ya = Math.max(0, Math.floor(y - r1)), yb = Math.min(BH - 1, Math.ceil(y + r1));
  const L = A.TUBE.lut, n = A.TUBE.n, lo = fs * n;
  for (let yy = ya; yy <= yb; yy++) {
    const dy = yy + 0.5 - y; if (Math.abs(dy) > r1) continue;
    const h1 = Math.sqrt(r1 * r1 - dy * dy), h0 = Math.abs(dy) < r0 ? Math.sqrt(r0 * r0 - dy * dy) : -1;
    const o = yy * BW;
    const span = (a, b) => {
      for (let xx = Math.max(0, Math.ceil(a)); xx <= Math.min(BW - 1, Math.floor(b)); xx++) {
        const q = o + xx; if (u32[q] > 1) continue;
        const band = (Math.hypot(xx + 0.5 - x, dy) - r0) / (r1 - r0);
        const lit = ((atan2f(dy, xx + 0.5 - x) * 6 / Math.PI + 12 + (t >> 4)) | 0) & 1;
        u32[q] = L[lo + (band < 0.18 || band > 0.86 ? 0 : band < 0.34 ? (lit ? 7 : 6) : 1)];
      }
    };
    if (h0 < 0) span(x - h1, x + h1); else { span(x - h1, x - h0); span(x + h0, x + h1); }
  }
}
// one band of tube wall: between the near ring (ax, ay, ra) and the far ring (bx, by, rb)
function annulus(ax, ay, ra, bx, by, rb, z1, z2, cz, roll, fs, TT, TL, TN, i, t) {
  const ya = Math.max(0, Math.floor(ay - ra)), yb = Math.min(BH - 1, Math.ceil(ay + ra));
  const f8 = 128 / (Math.PI * 2);
  for (let y = ya; y <= yb; y++) {
    const dyA = y + 0.5 - ay; if (dyA * dyA >= ra * ra) continue;
    const ha = Math.sqrt(ra * ra - dyA * dyA), xa0 = ax - ha, xa1 = ax + ha;
    const dyB = y + 0.5 - by;
    let s1a = xa0, s1b = xa1, s2a = 1, s2b = 0;
    if (dyB * dyB < rb * rb) { const hb = Math.sqrt(rb * rb - dyB * dyB); s1b = bx - hb; s2a = bx + hb; s2b = xa1; }
    const o = y * BW;
    for (let sp = 0; sp < 2; sp++) {
      const pa = sp ? s2a : s1a, pb = sp ? s2b : s1b; if (pb < pa) continue;
      const xs = Math.max(0, Math.ceil(pa - 0.5)), xe = Math.min(BW - 1, Math.ceil(pb - 0.5) - 1);
      for (let x = xs; x <= xe; x++) {
        const q = o + x; if (u32[q] > 1) continue;
        const dx = x + 0.5 - bx, dy = dyB;
        const rho = Math.sqrt(dx * dx + dy * dy);
        // how far along: the radius tells the depth (a ring of radius TR at depth z is TR·f/z wide)
        let tp = rb > 0 && ra > rb ? (ra - Math.max(rb, Math.min(ra, rho))) / (ra - rb) : 0;
        const u = (i + tp) * 4;
        const phi = atan2f(dx, dy) + roll;
        const col = ((phi * f8) | 0) & 127, row = ((u | 0) & 31);
        let id = TT[row * 128 + col];
        if (id === 6 && (((row >> 1) + (t >> 2)) & 3)) id = 2 + (id & 1);
        const fz = fogStep(z1 + (z2 - z1) * tp);
        u32[q] = TL[fz * TN + id];
      }
    }
  }
}
// the bright end of the tube
function light(x, y, r) {
  const ya = Math.max(0, Math.floor(y - r)), yb = Math.min(BH - 1, Math.ceil(y + r));
  for (let yy = ya; yy <= yb; yy++) {
    const dy = yy + 0.5 - y; if (dy * dy > r * r) continue; const h = Math.sqrt(r * r - dy * dy), o = yy * BW;
    for (let xx = Math.max(0, Math.ceil(x - h)); xx <= Math.min(BW - 1, Math.floor(x + h)); xx++) {
      const q = o + xx; if (u32[q] > 1) continue;
      const d = Math.hypot(xx + 0.5 - x, dy) / r;
      u32[q] = A.pack(A.mix([255, 252, 236], [255, 196, 120], d * d));
    }
  }
}
function scenery(o, k, i, s, z, fogT, C, hor, t) {
  const SPR = A.SPR, RW = K.RW;
  const lat = PX[k] + (o.x || 0) * RW - C.x;
  const x = CX + lat * s;
  if (o.k === 'tower' || o.k === 'buoy') {
    const y = hor + C.y * s;   // at sea level
    if (o.k === 'tower') { const sp = SPR.tower[o.v]; blit(sp, x, y, s * o.h / 25, false, Math.min(1, fogT * 0.8 + 0.12)); }
    else { const n = blit(SPR.buoy, x, y, s, false, fogT); if (n && ((t + i * 7) & 32)) glows.push({ x, y: y - 2.6 * s, r: Math.max(2, s * 1.4), c: 0 }); }
    return;
  }
  const y = SYa[k];
  if (o.k === 'lamp') { const n = blit(SPR['lamp' + (o.x > 0 ? 1 : -1)], x, y, s, false, fogT); if (n) glows.push({ x: x - Math.sign(o.x) * 2.3 * s, y: y - 11 * s, r: Math.max(3, s * 3), c: 1 }); }
  else if (o.k === 'post') blit(SPR.post, x, y, s, false, fogT);
  else if (o.k === 'chev') blit(SPR['chev' + o.f], x, y, s, false, fogT);
  else if (o.k === 'sign') blit(SPR['sign_' + o.s], x, y, s, false, fogT);
  else if (o.k === 'screen') blit(SPR['screen' + o.f], x, y, s, false, fogT);
  else if (o.k === 'gate') { blit(SPR.gate, CX + (PX[k] - C.x) * s, y, s, false, fogT); }
  else if (o.k === 'dasharch') blit(SPR.dasharch, x, y, s, false, fogT);
}
function carOpen(c, k, s1, z1, fogT, C, hor, tk) {
  const N = tk.N;
  let fr = c.z - Math.floor(c.z);
  const xo = PX[k] + (PX[k + 1] - PX[k]) * fr, dz = PZ[k] + (PZ[k + 1] - PZ[k]) * fr;
  if (dz < 1.2) return;
  const s = C.f / dz, yRoad = PY[k] + (PY[k + 1] - PY[k]) * fr;
  const lat = xo + c.x * K.RW - C.x;
  const x = CX + lat * s, y = C.hor + OY - (yRoad + 0.35 + (c.air || 0) - C.y) * s, yG = C.hor + OY - (yRoad - C.y) * s;
  const ang = Math.atan2(lat, dz * 1.4) + (c.yaw || 0);
  const yi = Math.max(0, Math.min(6, Math.round(ang / 0.2) + 3));
  const li = c.steer < -0.45 ? 2 : c.steer > 0.45 ? 0 : 1;
  const sp = A.car(c.sch, yi, li, s > 24);
  const flash = c.hitT > 0 && (c.hitT & 2);
  const n = blit(sp, x, y, s, false, flash ? 0.6 : fogT * 0.85, (c.spin || 0));
  // the shadow on the road (further below when it flies)
  shadow(x, yG - 0.1 * s, 1.25 * s, Math.max(1, 0.42 * s * (C.y - yRoad) / Math.max(4, dz) * 1.6 + 0.12 * s));
  if (n > 0) pushEngine(c, x, y, s, yi, 0);
}
function carTube(c, k, s1, z1, fogT, C, ar, cr, sr, hor) {
  let fr = c.z - Math.floor(c.z);
  const xo = PX[k] + (PX[k + 1] - PX[k]) * fr, dz = PZ[k] + (PZ[k + 1] - PZ[k]) * fr;
  if (dz < 1.2) return;
  const s = C.f / dz, yRoad = PY[k] + (PY[k + 1] - PY[k]) * fr;
  const th = c.th || 0, rr = K.TR - 0.35 - (c.air || 0);
  const wx = xo + Math.sin(th) * rr - C.x, wy = yRoad + K.TR - Math.cos(th) * rr - C.y;
  const x = CX + (wx * cr + wy * sr) * s, y = hor - (-wx * sr + wy * cr) * s;
  const rot = ar - th;
  const lat = (wx * cr + wy * sr);
  const yi = Math.max(0, Math.min(6, Math.round(Math.atan2(lat, dz * 1.4) / 0.2) + 3));
  const li = c.steer < -0.45 ? 2 : c.steer > 0.45 ? 0 : 1;
  const flash = c.hitT > 0 && (c.hitT & 2);
  const n = blit(A.car(c.sch, yi, li, s > 24), x, y, s, false, flash ? 0.6 : fogT * 0.85, rot + (c.spin || 0));
  if (n > 0) pushEngine(c, x, y, s, yi, rot);
}
function pushEngine(c, x, y, s, yi, rot) {
  // the two exhausts sit at the car's back, either side; a yaw frame moves them across
  const yaw = A.YAWS[yi], spread = (c.sch === 'gold' || c.sch === 'volt' || c.sch === 'g2' ? 1.22 : c.sch === 'blue' || c.sch === 'g3' ? 1.12 : 1.0) * Math.cos(yaw);
  const back = -Math.sin(yaw) * 2.0;
  const cs = Math.cos(rot), sn = Math.sin(rot);
  for (const sd of [-1, 1]) {
    const lx = (sd * spread + back * 0.5) * s, ly = -0.42 * s;
    glows.push({ x: x + lx * cs - ly * sn, y: y + lx * sn + ly * cs, r: Math.min(9, Math.max(1.2, s * (c.boostT > 0 ? 0.55 : 0.3))), c: c.boostT > 0 ? 3 : 2, car: c });
  }
}
function skySea(C, hor, f, t) {
  const P = A.PANO, SEA = A.SEA, SL = SEA.lut, SN = SEA.n, ST = SEA.T, SW = SEA.W;
  const hoff = (C.hd / (Math.PI * 2)) * P.w, kx = 160 / f;
  // the sun on the screen (for its path on the water)
  let da = A.SUN_AZ - C.hd; da = Math.atan2(Math.sin(da), Math.cos(da));
  const sunX = Math.abs(da) < 1.2 ? CX + Math.tan(da) * f : -9999;
  const fx = Math.sin(C.hd), fz = Math.cos(C.hd), rx = Math.cos(C.hd), rz = -Math.sin(C.hd);
  const H = Math.max(6, C.y);
  const hi = Math.floor(hor);
  for (let y = 0; y < BH; y++) {
    const o = y * BW;
    if (y <= hi) {
      const pr = P.h - 1 - (hi - y);
      if (pr < 0) { for (let x = 0; x < BW; x++) if (u32[o + x] <= 1) u32[o + x] = P.top; continue; }
      const prow = pr * P.w;
      for (let x = 0; x < BW; x++) {
        const q = o + x; if (u32[q] > 1) continue;
        let px = (hoff + (x - CX) * kx) | 0; px = ((px % P.w) + P.w) % P.w;
        u32[q] = P.d[prow + px];
      }
      continue;
    }
    // the sea: this row looks at the water dist away
    const dy = y + 0.5 - hor, dist = f * H / dy;
    const fsr = dist > 900 ? 15 : Math.min(15, (dist / 900 * 15) | 0);
    const lat0 = (0 + 0.5 - CX) * dist / f, dl = dist / f;
    const sc = 0.5;   // texture texels per world unit
    let u = (C.wx + fx * dist + rx * lat0) * sc + t * 0.15, v = (C.wz + fz * dist + rz * lat0) * sc + t * 0.07;
    const du = rx * dl * sc, dv = rz * dl * sc;
    const glw = 6 + dy * 0.9, lo = fsr * SN;
    for (let x = 0; x < BW; x++, u += du, v += dv) {
      const q = o + x; if (u32[q] > 1) continue;
      let id = ST[((v | 0) & (SW - 1)) * SW + ((u | 0) & (SW - 1))];
      const gd = Math.abs(x - sunX);
      if (gd < glw) { const k2 = 1 - gd / glw; id = 8 + Math.min(7, (id * 0.5 + k2 * 5.5 + (dist < 200 ? 0 : 1)) | 0); }
      u32[q] = SL[lo + id];
    }
  }
}
window.ZenithRender = { init, draw, BW, BH, OX, OY, CX, DRAW };
})();
