/* GHOST TAXI — the 3D picture (claude/bitbox-taxi-spec.md §5). A ray caster over the town's grid, into a 640×480
   buffer of 32-bit dots:
   1. the sky: the district's panorama (sky.js), turned with the cab;
   2. the ground, row by row: the town's ground picture (tex.js) looked up per dot from the row's distance — its mip by
      how far the row is, the cab's two headlamp beams laid on the road ahead, fog toward the horizon;
   3. the walls, column by column: the ray walks the grid front to back collecting every face that can still be seen
      above what is nearer (houses of different heights show over each other; low walls show their tops), then paints
      them back to front — the facade's roof band, its floors and its ground floor (tex.js), see-through above the roofs,
      the lit windows unshaded by the night, a side in shadow, the fog;
   4. the things in the street (sprites), far to near, each column cut where a nearer wall rises in front of it;
   then the lights over it all (canvas 'lighter': lamps, windows of the places, the wisp, the headlamp glare).
   draw() only reads the state (run-ahead safe). */
(function () {
'use strict';
const A = window.TaxiArt, TW = window.TaxiTown, TX = window.TaxiTex, SK = window.TaxiSky;
const SW = 640, SH = 480, F = SK.F, DMAX = 26, K = 8;
let cvs = null, ctxB = null, img = null, u32 = null;
const colN = new Uint8Array(SW), colD = new Float32Array(SW * K), colT = new Float32Array(SW * K);
const hitK = new Int32Array(64), hitD = new Float32Array(64), hitO = new Float32Array(64), hitS = new Uint8Array(64), hitU = new Float32Array(64);
function init() { if (cvs) return; cvs = A.cv(SW, SH); ctxB = cvs.getContext('2d'); img = ctxB.createImageData(SW, SH); u32 = new Uint32Array(img.data.buffer); }
const FOGN = 256; let fogLUT = new Uint16Array(FOGN), fogR = 30, fogG = 30, fogB = 60, fogKey = '';
function setFog(c, near, far) {
  const key = c.join() + near + far; if (key === fogKey) return; fogKey = key; [fogR, fogG, fogB] = c;
  for (let i = 0; i < FOGN; i++) { const d = i / 10, t = Math.max(0, Math.min(1, (d - near) / (far - near))); fogLUT[i] = Math.round(Math.pow(t, 1.25) * 256); }
}
const fogPx = (v, a) => { if (a <= 0) return v; const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, ia = 256 - a; return (255 << 24 | ((b * ia + fogB * a) >> 8) << 16 | ((g * ia + fogG * a) >> 8) << 8 | ((r * ia + fogR * a) >> 8)) >>> 0; };

/* =====================================================================================================
   draw(g, V): V = { T (town), W (wall textures, TaxiTex.forTown), G (ground, TaxiTex.ground), sky,
   cam: { x, y, a, h (eye height), hor (horizon row), roll, shx, shy }, car: { x, y, a, beam (0..1) }, spr: [sprites],
   glow: [lights], t }
   A sprite: { x, y, z (feet above the ground), s (world sprite: TaxiArt.sprite), sc (size ×, default 1), add (light),
   a (alpha 0..1, as a dither), flip }. A glow: { x, y, z, r (world radius), c ('#hex'), a, n (canvas size) }.
   ===================================================================================================== */
function draw(g, V) {
  init();
  const T = V.T, Wt = V.W, Gd = V.G, C = V.cam, MW = T.MW, MH = T.MH, cell = T.cell, ht = T.ht, sty = T.sty;
  const ca = Math.cos(C.a), sa = Math.sin(C.a), pl = SW / 2 / F, plX = -sa * pl, plY = ca * pl, eye = C.h, hor = C.hor;
  const fc = T.st.fog; setFog(fc, 6, DMAX - 2);
  /* ---- 1. the sky ---- */
  const sky = V.sky, PW = sky.w, off = Math.round(C.a / (2 * Math.PI) * PW) - SW / 2, top = Math.max(0, Math.ceil(hor));
  for (let y = 0; y < Math.min(SH, top + 1); y++) {
    const sy = Math.max(0, Math.min(sky.h - 1, Math.round(y - hor + sky.hor))), row = sy * PW, o = y * SW;
    let sx = ((off % PW) + PW) % PW;
    if (sx + SW <= PW) u32.set(sky.d.subarray(row + sx, row + sx + SW), o);
    else { const n1 = PW - sx; u32.set(sky.d.subarray(row + sx, row + PW), o); u32.set(sky.d.subarray(row, row + SW - n1), o + n1); }
  }
  /* ---- 2. the ground ---- */
  const gt = Gd.gt, carX = V.car ? V.car.x : C.x, carY = V.car ? V.car.y : C.y, cA = V.car ? V.car.a : C.a, hcx = Math.cos(cA), hcy = Math.sin(cA), beam = V.car ? V.car.beam || 0 : 0;
  const fogRow = (255 << 24 | fogB << 16 | fogG << 8 | fogR) >>> 0;
  for (let y = Math.max(0, Math.floor(hor) + 1); y < SH; y++) {
    const o = y * SW, dy = y + 0.5 - hor; if (dy <= 0) continue;
    const rd = eye * F / dy;
    if (rd > DMAX) { u32.fill(fogRow, o, o + SW); continue; }
    // the mip: by the distance from one row to the next (the steeper of the two steps)
    const stepV = gt * rd * rd / (eye * F), L = Math.max(0, Math.min(Gd.m.length - 1, Math.floor(Math.log2(Math.max(1, stepV * 0.8)))));
    const m = Gd.m[L], mw = m.w, mh = m.h, md = m.d, sc = gt / (1 << L);
    let wx = C.x + rd * (ca - plX), wy = C.y + rd * (sa - plY);
    const sx = rd * 2 * plX / SW, syy = rd * 2 * plY / SW, fa = fogLUT[Math.min(FOGN - 1, (rd * 10) | 0)];
    const lamp = beam > 0 && rd < 13;
    for (let x = 0; x < SW; x++, wx += sx, wy += syy) {
      let v;
      if (wx < 0 || wy < 0 || wx >= MW || wy >= MH) v = 0xff140c10;
      else { let tx = (wx * sc) | 0, ty = (wy * sc) | 0; if (tx >= mw) tx = mw - 1; if (ty >= mh) ty = mh - 1; v = md[ty * mw + tx]; }
      if (lamp) {
        // the two headlamp beams: along the cab's nose, widening, fading with distance
        const rx = wx - carX, ry = wy - carY, al = rx * hcx + ry * hcy;
        if (al > 0.45 && al < 12) {
          const ac = -rx * hcy + ry * hcx, wdt = 0.22 + al * 0.2;
          let I = 0; for (const off2 of [-0.17, 0.17]) { const q = Math.abs(ac - off2 * (1 + al * 0.1)) / wdt; if (q < 1) I = Math.max(I, 1 - q * q); }
          I *= Math.min(1, (al - 0.45) * 2) * (1 - al / 12) * beam;
          if (I > 0.01) { const k = (I * 190) | 0; let r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; r = Math.min(255, r + ((r * k) >> 7) + (k >> 3)); gg = Math.min(255, gg + ((gg * k) >> 7) + (k >> 3)); b = Math.min(255, b + ((b * k) >> 8) + (k >> 4)); v = (255 << 24 | b << 16 | gg << 8 | r) >>> 0; }
        }
      }
      u32[o + x] = fa ? fogPx(v, fa) : v;
    }
  }
  /* ---- 3. the walls ---- */
  const HMAX = T.landmarkTall ? 14 : (T.st.hts[1] + 2 + TW.TB);
  const mapX0 = Math.floor(C.x), mapY0 = Math.floor(C.y); const NEAR = C.near || 0;
  for (let x = 0; x < SW; x++) {
    const cx = 2 * x / SW - 1, rdx = ca + plX * cx, rdy = sa + plY * cx;
    let mapX = mapX0, mapY = mapY0;
    const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx), ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);
    let stepX, stepY, sdx, sdy;
    if (rdx < 0) { stepX = -1; sdx = (C.x - mapX) * ddx; } else { stepX = 1; sdx = (mapX + 1 - C.x) * ddx; }
    if (rdy < 0) { stepY = -1; sdy = (C.y - mapY) * ddy; } else { stepY = 1; sdy = (mapY + 1 - C.y) * ddy; }
    let nh = 0, occ = SH + 1, side = 0;
    for (let it = 0; it < 80; it++) {
      let d;
      if (sdx < sdy) { d = sdx; sdx += ddx; mapX += stepX; side = 0; } else { d = sdy; sdy += ddy; mapY += stepY; side = 1; }
      if (d > DMAX) break;
      if (mapX < 0 || mapY < 0 || mapX >= MW || mapY >= MH) break;
      const k = mapY * MW + mapX, t = cell[k];
      if (d < NEAR) continue;   // the camera stands back through a wall behind the cab: what is nearer than the cab's back is left out
      if (t === TW.BUILD || t === TW.LOW) {
        const h = ht[k], ytop = hor + (eye - h) * F / d, dOut = Math.min(sdx, sdy);
        const capTop = h < eye ? hor + (eye - h) * F / dOut : ytop, vis = Math.min(ytop, capTop);
        if (vis < occ && nh < 64) {
          let u = side === 0 ? C.y + d * rdy : C.x + d * rdx; u -= Math.floor(u);
          if ((side === 0 && rdx > 0) || (side === 1 && rdy < 0)) u = 1 - u;
          hitK[nh] = k; hitD[nh] = d; hitO[nh] = dOut; hitS[nh] = side; hitU[nh] = u; nh++;
          occ = Math.min(occ, vis);
        }
      }
      if (occ <= hor + (eye - HMAX) * F / Math.max(0.05, d)) break;
    }
    // the cut-offs for the sprites (front to back)
    const cn = Math.min(K, nh); colN[x] = cn; let run = SH + 1;
    for (let q = 0; q < cn; q++) { const k = hitK[q], h = ht[k]; const yt = Math.min(hor + (eye - h) * F / hitD[q], h < eye ? hor + (eye - h) * F / hitO[q] : 1e9); run = Math.min(run, yt); colD[x * K + q] = hitD[q]; colT[x * K + q] = run; }
    // paint back to front
    for (let q = nh - 1; q >= 0; q--) {
      const k = hitK[q], d = hitD[q], h = ht[k], s = sty[k];
      let tex;
      if (cell[k] === TW.LOW) tex = Wt.low[T.lowk[k]] || Wt.low[1];
      else if (s === 255) tex = Wt.tower;
      else if (s >= 200) tex = Wt.place[s - 200];
      else tex = Wt.fac[s] || Wt.fac[0];
      if (!tex) continue;
      const yT = hor + (eye - h) * F / d, yB = hor + eye * F / d;
      const fa = fogLUT[Math.min(FOGN - 1, (d * 10) | 0)], shade = hitS[q] ? 205 : 256;
      // the cap of a low wall (seen from above)
      if (h < eye && tex.cap) {
        const yC = hor + (eye - h) * F / hitO[q], c0 = tex.cap, cv0 = (255 << 24 | ((c0[2] * 0.8) | 0) << 16 | ((c0[1] * 0.8) | 0) << 8 | ((c0[0] * 0.8) | 0)) >>> 0, cvf = fogPx(cv0, fa);
        for (let y = Math.max(0, Math.ceil(yC)); y < Math.min(SH, yT); y++) u32[y * SW + x] = cvf;
      }
      const lvl = Math.max(0, Math.min(tex.m.length - 1, Math.floor(Math.log2(Math.max(1, 0.7 * 64 * d / F)))));
      const m = tex.m[lvl], mw = m.w, mh = m.h, md = m.d, Um = 64 >> lvl, TBm = TX.TBP >> lvl;
      const col0 = Math.min(mw - 1, (hitU[q] * mw) | 0);
      const y0 = Math.max(0, Math.ceil(yT - 0.5)), y1 = Math.min(SH - 1, Math.ceil(yB - 0.5) - 1);
      const dz = d / F; let z = eye - (y0 + 0.5 - hor) * dz;
      const full = tex.full;
      for (let y = y0; y <= y1; y++, z -= dz) {
        let row;
        if (full) row = ((h - z) * Um) | 0;
        else {
          const td = h - z;
          if (td < TW.TB) row = (td * Um) | 0;
          else if (z < 1) row = TBm + Um + (((1 - z) * Um) | 0);
          else { const fz = z - Math.floor(z); row = TBm + (((1 - fz) * Um) | 0) % Um; }
        }
        if (row < 0) row = 0; else if (row >= mh) row = mh - 1;
        const v = md[row * mw + col0]; const al = v >>> 24; if (!al) continue;
        let p = v;
        if (al === 254) { u32[y * SW + x] = fa > 160 ? fogPx(p | 0xff000000, fa - 160) : (p | 0xff000000) >>> 0; continue; }
        if (shade !== 256) { const r = ((p & 255) * shade) >> 8, gg = (((p >>> 8) & 255) * shade) >> 8, b = (((p >>> 16) & 255) * shade) >> 8; p = (255 << 24 | b << 16 | gg << 8 | r) >>> 0; }
        // the night on the walls: a little darker toward the top (the lamps are low)
        u32[y * SW + x] = fa ? fogPx(p, fa) : p;
      }
    }
  }
  /* ---- 4. the things in the street ---- */
  const spr = V.spr || [];
  const list = [];
  for (const s of spr) {
    if (!s.s) continue;
    const rx = s.x - C.x, ry = s.y - C.y, dep = rx * ca + ry * sa; if (dep < 0.25 || dep > DMAX) continue;
    const lat = -rx * sa + ry * ca; if (Math.abs(lat) > dep * 1.2 + 3) continue;
    list.push({ s, dep, lat });
  }
  list.sort((a, b) => b.dep - a.dep);
  for (const o of list) blit(o.s, o.dep, o.lat, hor, eye);
  ctxB.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false;
  if (C.roll) {
    g.save(); g.translate(SW / 2 + (C.shx || 0), SH / 2 + (C.shy || 0)); g.rotate(C.roll); g.drawImage(cvs, -SW / 2 - 8, -SH / 2 - 8, SW + 16, SH + 16); g.restore();
  } else g.drawImage(cvs, Math.round(C.shx || 0), Math.round(C.shy || 0));
  /* ---- the lights ---- */
  const gl = V.glow || [];
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const L of gl) {
    const p = proj(V, L.x, L.y, L.z || 0); if (!p) continue;
    if (!visible(p.x, p.y, p.dep)) continue;
    const r = Math.max(2, L.r * F / p.dep); if (r > 400) continue;
    g.globalAlpha = Math.max(0, Math.min(1, (L.a == null ? 1 : L.a) * (1 - p.dep / DMAX)));
    g.drawImage(glowCv(L.c, L.n || 64), p.x - r + (C.shx || 0), p.y - r + (C.shy || 0), r * 2, r * 2);
  }
  g.restore();
}
// a world point → the screen (null when behind): { x, y, s (dots a unit), dep }
function proj(V, x, y, z) {
  const C = V.cam, ca = Math.cos(C.a), sa = Math.sin(C.a), rx = x - C.x, ry = y - C.y, dep = rx * ca + ry * sa;
  if (dep < 0.2) return null;
  const lat = -rx * sa + ry * ca;
  return { x: SW / 2 + lat * F / dep, y: C.hor + (C.h - z) * F / dep, s: F / dep, dep };
}
// is the screen point (x, y) at depth dep in front of the walls there?
function visible(x, y, dep) {
  const xi = Math.round(x); if (xi < 0 || xi >= SW) return false;
  const n = colN[xi]; let top = SH + 1;
  for (let q = 0; q < n; q++) { if (colD[xi * K + q] >= dep) break; top = colT[xi * K + q]; }
  return y < top;
}
function pick(sp, s) { let lv = sp; for (const m of sp.m) { if (m.u >= s) lv = m; else break; } return lv; }
function blit(o, dep, lat, hor, eye) {
  const sp = o.s, sc = (o.sc || 1), s = F / dep * sc, lv = pick(sp, s), k = s / lv.u;
  const x = SW / 2 + lat * F / dep, y = hor + (eye - (o.z || 0)) * F / dep;
  const d = lv.d, w = lv.w, h = lv.h;
  const x0 = x - lv.ax * k, y0 = y - lv.ay * k, x1 = x0 + w * k, y1 = y0 + h * k;
  const xa = Math.max(0, Math.ceil(x0 - 0.5)), xb = Math.min(SW - 1, Math.ceil(x1 - 0.5) - 1);
  const ya0 = Math.max(0, Math.ceil(y0 - 0.5)), yb = Math.min(SH - 1, Math.ceil(y1 - 0.5) - 1);
  if (xa > xb || ya0 > yb) return;
  const fa = fogLUT[Math.min(FOGN - 1, (dep * 10) | 0)], add = o.add, flip = o.flip, ik = 1 / k, alpha = o.a == null ? 1 : o.a;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], thr = alpha * 16;
  for (let xx = xa; xx <= xb; xx++) {
    let sx = ((xx + 0.5 - x0) * ik) | 0; if (sx < 0 || sx >= w) continue; if (flip) sx = w - 1 - sx;
    // where a nearer wall stands in this column
    const n = colN[xx]; let top = SH + 1; for (let q = 0; q < n; q++) { if (colD[xx * K + q] >= dep) break; top = colT[xx * K + q]; }
    const yE = Math.min(yb, Math.ceil(top - 0.5) - 1);
    for (let yy = ya0; yy <= yE; yy++) {
      const sy = ((yy + 0.5 - y0) * ik) | 0; if (sy < 0 || sy >= h) continue;
      const v = d[sy * w + sx]; if (!v) continue;
      if (alpha < 1 && BAY[(yy & 3) * 4 + (xx & 3)] >= thr) continue;
      const q = yy * SW + xx;
      if (add) {
        const p = u32[q], f = 256 - (fa >> 1);
        const r = Math.min(255, (p & 255) + (((v & 255) * f) >> 8)), gg = Math.min(255, ((p >>> 8) & 255) + ((((v >>> 8) & 255) * f) >> 8)), b = Math.min(255, ((p >>> 16) & 255) + ((((v >>> 16) & 255) * f) >> 8));
        u32[q] = (255 << 24 | b << 16 | gg << 8 | r) >>> 0;
      } else u32[q] = fa ? fogPx(v, fa) : v;
    }
  }
}
/* ---------------- soft glow sprites (laid with 'lighter') ---------------- */
const GLOWC = {};
function glowCv(colr, n) {
  const key = colr + n; if (GLOWC[key]) return GLOWC[key];
  const c = A.cv(n, n), g = c.getContext('2d'), rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), [r, gg, b] = A.hex(colr);
  rg.addColorStop(0, `rgba(${r},${gg},${b},0.85)`); rg.addColorStop(0.22, `rgba(${r},${gg},${b},0.4)`); rg.addColorStop(0.55, `rgba(${r},${gg},${b},0.1)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, n, n); GLOWC[key] = c; return c;
}
window.TaxiRender = { draw, proj, visible, glowCv, SW, SH, F, DMAX };
})();
