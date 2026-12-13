/* RAPID RAFTERS — drawing the river (window.RapidView): the banks and the still water are baked into strips of 128 px
   (a few kept at a time), the moving water (flow lines, foam, white water, waterfalls, whirlpools) is drawn on top every
   frame, and the cave's darkness is cut with dithered rings of light. Palette colours only (claude/bitbox-spec.md §2). */
(function () {
'use strict';
const { D } = BB;
const Rv = window.RapidRiver, hsh = Rv.hsh;
const W = 240, CH = 128;
const PAL = BB.PAL, RGB = BB.RGB;

/* ---------------- themes ---------------- */
// water: deep → fast, foam; land: base dither pair + bush colours; edge: the bank's lip
const TH = {
  jungle: { water: ['A', 'z', 'y', 'x'], streak: ['z', 'y', 'x', '7'], land: ['j', 'k'], bush: ['i', 'h', 'g', 'k'], edge: ['F', 'd', 'e'], shallow: 'z', flower: ['s', 'm', 'p'], rock: ['9', '8', 'E'], sky: false },
  bayou: { water: ['k', 'j', 'C', 'B'], streak: ['j', 'i', 'C', 'B'], land: ['k', '1'], bush: ['j', 'i', 'h', '1'], edge: ['e', 'f', '1'], shallow: 'i', flower: ['w', 'm', 's'], rock: ['9', '8', 'E'], lily: true },
  gorge: { water: ['A', 'z', 'y', 'x'], streak: ['z', 'y', 'x', '7'], land: ['d', 'e'], bush: ['c', 'd', 'G', 'f'], edge: ['f', 'e', '1'], shallow: 'A', flower: ['h', 'i', 'g'], rock: ['d', 'c', 'G'], cliff: true },
  cave: { water: ['1', 'A', 'z', 'y'], streak: ['A', 'z', 'y', 'x'], land: ['I', '1'], bush: ['2', 'H', '3', '1'], edge: ['1', '0', '2'], shallow: 'A', flower: ['3', '4', '2'], rock: ['3', '2', '4'], cave: true },
  storm: { water: ['2', 'A', '9', '8'], streak: ['9', '8', '6', '7'], land: ['k', '1'], bush: ['j', 'k', 'i', '1'], edge: ['1', '9', '2'], shallow: '3', flower: ['9', '8', '2'], rock: ['9', '8', '6'] },
};

/* ---------------- pixel helpers ---------------- */
function disc(g, cx, cy, r, c) { g.fillStyle = PAL[c] || c; cx = Math.round(cx); cy = Math.round(cy); for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
function ell(g, cx, cy, rx, ry, c) { g.fillStyle = PAL[c] || c; cx = Math.round(cx); cy = Math.round(cy); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
const PATS = {};
// a checker of one colour (level 1 = 25%, 2 = 50%, 3 = 75%)
function pat(g, c, lv) {
  const key = c + lv; if (PATS[key]) return PATS[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 2; const x = cv.getContext('2d'); x.fillStyle = PAL[c];
  if (lv >= 1) x.fillRect(0, 0, 1, 1); if (lv >= 2) x.fillRect(1, 1, 1, 1); if (lv >= 3) x.fillRect(1, 0, 1, 1);
  return (PATS[key] = g.createPattern(cv, 'repeat'));
}
function ddisc(g, cx, cy, r, c, lv) { g.fillStyle = pat(g, c, lv || 2); cx = Math.round(cx); cy = Math.round(cy); const R = Math.round(r); for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }

/* ---------------- baking the strips ---------------- */
// one strip: canvas row r ↔ river y = (k+1)·CH − r (larger y at the top)
function bakeStrip(L, k, th) {
  const T = TH[th] || TH.jungle;
  const c = document.createElement('canvas'); c.width = W; c.height = CH;
  const top = document.createElement('canvas'); top.width = W; top.height = CH;
  const g = c.getContext('2d'), gt = top.getContext('2d');
  const im = g.createImageData(W, CH), d = im.data;
  const put = (x, r, ch) => { const o = (r * W + x) * 4, q = RGB[ch]; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; };
  const y0 = (k + 1) * CH;
  // the water's colour by its speed, on a 4 px grid (no white-water wobble: that is drawn live)
  const F = new Float32Array(61 * (CH / 4 + 2));
  const fo = { x: 0, y: 0, f: 0, rap: 0, eddy: 0 };
  for (let gy = 0; gy < CH / 4 + 2; gy++) for (let gx = 0; gx <= 60; gx++) { Rv.flow(L, gx * 4, y0 - gy * 4, 0, fo); F[gy * 61 + gx] = fo.f + (fo.rap ? 0.25 : 0) - fo.eddy * 0.5; }
  const fAt = (x, r) => { const gx = Math.min(59, x >> 2), gy = r >> 2, ax = (x & 3) / 4, ay = (r & 3) / 4; const a = F[gy * 61 + gx], b = F[gy * 61 + gx + 1], cc = F[(gy + 1) * 61 + gx], dd = F[(gy + 1) * 61 + gx + 1]; return (a * (1 - ax) + b * ax) * (1 - ay) + (cc * (1 - ax) + dd * ax) * ay; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let r = 0; r < CH; r++) {
    const y = y0 - r, i = Rv.rowOf(L, y), lb = L.Lb[i], rb = L.Rb[i], il = L.IL[i], ir = L.IR[i];
    for (let x = 0; x < W; x++) {
      // distance to the nearest bank edge (negative on land)
      let e = Math.min(x - lb, rb - x); if (il >= 0) e = Math.min(e, Math.max(il - x, x - ir));
      const n = hsh(x, y), bay = BAY[(x & 3) + ((y & 3) << 2)] / 16;
      if (e < 0) {   // land
        const de = -e;
        let ch = T.land[(n < 0.18 || (bay < 0.3 && hsh(x >> 2, y >> 2) < 0.4)) ? 1 : 0];
        if (T.cliff) { ch = de < 3 ? T.edge[2] : de < 7 ? (bay < 0.5 ? T.edge[1] : T.edge[0]) : ((y + (x >> 3) * 5) % 13 < 2 ? T.edge[0] : n < 0.1 ? T.bush[1] : T.land[(x >> 2) % 2 && n < 0.5 ? 1 : 0]); }
        else if (T.cave) { ch = de < 2 ? '0' : de < 6 ? (bay < 0.6 ? '1' : 'I') : (n < 0.06 ? '2' : 'I'); }
        else if (de < 2) ch = T.edge[0]; else if (de < 4) ch = bay < 0.5 ? T.edge[1] : T.edge[0]; else if (de < 5) ch = T.edge[2];
        put(x, r, ch); continue;
      }
      let f = fAt(x, r);
      if (e < 3) f -= 0.3;   // the shallows by the bank
      const lv = f < 0.06 ? 0 : f < 0.3 ? (bay < (f - 0.06) / 0.24 ? 1 : 0) : f < 0.5 ? 1 : f < 0.8 ? (bay < (f - 0.5) / 0.3 ? 2 : 1) : (bay < 0.15 ? 3 : 2);
      let ch = T.water[Math.max(0, Math.min(3, lv))];
      if (e < 1.5) ch = T.water[3];
      else if (e < 2.5 && bay < 0.5) ch = T.shallow;
      put(x, r, ch);
    }
  }
  g.putImageData(im, 0, 0);
  // the cliff drop at a waterfall: the banks step down
  for (const f of L.falls) {
    const ry = y0 - f.y; if (ry < -40 || ry > CH + 40) continue;
    const i = Rv.rowOf(L, f.y);
    g.fillStyle = PAL[T.edge[2]]; g.fillRect(0, ry - 2, Math.round(L.Lb[i]) - 1, 4); g.fillRect(Math.round(L.Rb[i]) + 1, ry - 2, W, 4);
    g.fillStyle = PAL['1']; g.fillRect(0, ry + 2, Math.round(L.Lb[i]) - 1, 2); g.fillRect(Math.round(L.Rb[i]) + 1, ry + 2, W, 2);
  }
  // land decoration: bushes, trees, flowers, roots (seeded per 16 px cell)
  for (let cy = Math.floor((y0 - CH - 24) / 16); cy <= Math.ceil((y0 + 24) / 16); cy++) for (let cx = 0; cx < 15; cx++) {
    const n = hsh(cx * 31 + 7, cy * 17 + 3), x = cx * 16 + 8 + (hsh(cx, cy) - 0.5) * 12, y = cy * 16 + 8 + (hsh(cy, cx) - 0.5) * 12, r = y0 - y;
    if (Rv.inWater(L, x, y, -6)) continue;
    const i = Rv.rowOf(L, y), il = L.IL[i];
    let e = Math.min(x - L.Lb[i], L.Rb[i] - x); if (il >= 0) e = Math.min(e, Math.max(il - x, x - L.IR[i]));
    const de = -e;
    if (T.cave) { if (n < 0.35) { const s = 2 + (n * 9 | 0); ell(g, x, r, s, s - 1, '1'); ell(g, x - 1, r - 1, s - 1, s - 2, '2'); g.fillStyle = PAL['3']; g.fillRect(Math.round(x - 1), Math.round(r - s + 1), 1, 1); } continue; }
    if (T.cliff) { if (n < 0.5 && de > 8) { const s = 3 + (n * 10 | 0); ell(g, x + 1, r + 1, s, s - 1, T.edge[2]); ell(g, x, r, s, s - 1, T.rock[0]); ell(g, x - 1, r - 1, s - 2, s - 2, T.rock[1]); g.fillStyle = PAL[T.rock[2]]; g.fillRect(Math.round(x - s / 2), Math.round(r - s / 2), 2, 1); } else if (n < 0.75 && de > 6) { disc(g, x, r, 3, T.bush[3]); disc(g, x, r - 1, 2, 'i'); } continue; }
    if (n < 0.5 || de > 10) {   // a round bush / tree crown
      const s = 4 + (hsh(cx + 9, cy) * 7 | 0);
      disc(g, x + 2, r + 2, s, T.bush[3]); disc(g, x, r, s, T.bush[0]); disc(g, x - 1, r - 1, s - 2, T.bush[1]); disc(g, x - 2, r - 2, Math.max(1, s - 4), T.bush[2]);
      if (n < 0.12) { g.fillStyle = PAL[T.flower[(cx + cy) % 3]]; g.fillRect(Math.round(x + s / 2), Math.round(r - 1), 2, 2); g.fillRect(Math.round(x - s / 2), Math.round(r + 2), 1, 1); }
    } else if (n < 0.62) { g.fillStyle = PAL[T.flower[(cx * 3 + cy) % 3]]; g.fillRect(Math.round(x), Math.round(r), 2, 2); g.fillRect(Math.round(x + 3), Math.round(r + 2), 1, 1); }
    else if (n < 0.7) { const s = 3; ell(g, x + 1, r + 1, s, s - 1, '1'); ell(g, x, r, s, s - 1, T.rock[0]); g.fillStyle = PAL[T.rock[2]]; g.fillRect(Math.round(x - 1), Math.round(r - 1), 2, 1); }
  }
  // overhanging crowns at the water's edge (a separate layer drawn over the raft): palms and broad leaves
  if (!T.cave) for (let cy = Math.floor((y0 - CH - 40) / 24); cy <= Math.ceil((y0 + 40) / 24); cy++) for (const side of [0, 1]) {
    const n = hsh(cy * 13 + side, 77); if (n > (T.cliff ? 0.25 : 0.55)) continue;
    const y = cy * 24 + 12, i = Rv.rowOf(L, y), bx = side ? L.Rb[i] : L.Lb[i], dir = side ? -1 : 1, reach = 6 + (n * 22 | 0), x = bx + dir * (reach - 8), r = y0 - y;
    palm(gt, x, r, 9 + (n * 8 | 0), T, cy);
  }
  if (T.cave) for (let cy = Math.floor((y0 - CH - 30) / 20); cy <= Math.ceil((y0 + 30) / 20); cy++) for (const side of [0, 1]) {
    const n = hsh(cy * 7 + side, 91); if (n > 0.45) continue;
    const y = cy * 20 + 10, i = Rv.rowOf(L, y), bx = side ? L.Rb[i] : L.Lb[i], dir = side ? -1 : 1, r = y0 - y, len = 5 + (n * 18 | 0);
    for (let k = 0; k < len; k++) { const wdt = Math.max(1, Math.round((1 - k / len) * 4)); gt.fillStyle = PAL[k > len - 3 ? '3' : k % 3 ? '1' : '2']; gt.fillRect(Math.round(bx + dir * k) - (dir < 0 ? 0 : 0), Math.round(r - wdt / 2), 1, wdt); }
  }
  return { c, top };
}
// a palm crown from above: fronds as rays with leaflets
function palm(g, cx, cy, r, T, seed) {
  const n = 7, a0 = hsh(seed, 3) * 6.28;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const a = a0 + i / n * 6.28 + Math.sin(i * 2.1) * 0.2, len = r * (0.8 + hsh(i, seed) * 0.4);
    for (let s = 0; s < len; s++) {
      const x = cx + Math.cos(a) * s + (pass ? 1 : 0), y = cy + Math.sin(a) * s + (pass ? 1 : 0), w = s < len * 0.7 ? 1 : 0;
      g.fillStyle = PAL[pass ? T.bush[3] : s > len * 0.6 ? T.bush[2] : T.bush[1]];
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (!pass && s % 2 === 0 && s > 2) { const px = -Math.sin(a), py = Math.cos(a); g.fillStyle = PAL[T.bush[0]]; g.fillRect(Math.round(x + px * (1 + w)), Math.round(y + py * (1 + w)), 1, 1); g.fillRect(Math.round(x - px * (1 + w)), Math.round(y - py * (1 + w)), 1, 1); }
    }
  }
  disc(g, cx, cy, 2, 'e'); g.fillStyle = PAL.d; g.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
}

/* ---------------- the view: strips kept in a small cache ---------------- */
function make(L, theme) {
  const V = { L, theme, T: TH[theme] || TH.jungle, strips: new Map(), streaks: [], foam: 0 };
  V.strip = k => { let s = V.strips.get(k); if (!s) { s = bakeStrip(L, k, theme); V.strips.set(k, s); if (V.strips.size > 6) { const old = [...V.strips.keys()].sort((a, b) => Math.abs(a - k) - Math.abs(b - k)).pop(); V.strips.delete(old); } } return s; };
  return V;
}
// draw the baked river for a camera (cam = river y at the bottom of the playfield, which starts at oy and is ph tall)
function drawBase(V, cam, oy, ph, layer) {
  const g = D.g, yTop = cam + ph;
  for (let k = Math.floor(cam / CH); k <= Math.floor(yTop / CH); k++) {
    if (k < 0) continue;
    const s = V.strip(k), top = oy + ph - ((k + 1) * CH - cam);
    g.drawImage(layer ? s.top : s.c, 0, Math.round(top));
  }
}
// the moving water: flow lines that ride the current, foam on rocks, white water, waterfalls, whirlpools
function drawWater(V, cam, oy, ph, t, live) {
  const L = V.L, T = V.T, g = D.g, sy = y => oy + ph - (y - cam), fo = { x: 0, y: 0, f: 0, rap: 0, eddy: 0 };
  // flow lines: spawned at random in the water on screen, carried by the flow, a short tail behind each
  const ST = V.streaks;
  if (live && !BB.ahead) {   // (not in the frame drawn ahead, app.js presentAhead: it would move them twice)
    for (let n = 0; n < 8; n++) {
      const x = 4 + Math.random() * (W - 8), y = cam + Math.random() * ph;
      if (Rv.inWater(L, x, y, 4)) ST.push({ x, y, t: 0, life: 50 + (Math.random() * 60 | 0) });
    }
    for (const s of ST) { Rv.flow(L, s.x, s.y, t, fo); s.px = s.x; s.py = s.y; s.x += fo.x; s.y += fo.y; s.f = fo.f + fo.rap * 0.3; s.t++; }
    V.streaks = V.streaks.filter(s => s.t < s.life && s.y > cam - 10 && s.y < cam + ph + 10 && Rv.inWater(L, s.x, s.y, 2));
  }
  for (const s of V.streaks) {
    const len = 2 + Math.round((s.f || 0) * 7), c = T.streak[s.f > 0.6 ? 3 : s.f > 0.35 ? 2 : s.f > 0.12 ? 1 : 0];
    if (s.t < 4 || s.t > s.life - 4) continue;
    const dx = (s.x - (s.px || s.x)), dy = (s.y - (s.py || s.y)), m = Math.hypot(dx, dy) || 1;
    g.fillStyle = PAL[c];
    for (let k = 0; k < len; k++) g.fillRect(Math.round(s.x - dx / m * k), Math.round(sy(s.y - dy / m * k)), 1, 1);
  }
  // white water: foam flecks that boil in place and drift
  for (let y = Math.floor(cam / 6) * 6; y < cam + ph; y += 6) {
    if (!(Rv.flags(L, y) & Rv.F_RAPIDS)) continue;
    const i = Rv.rowOf(L, y);
    for (let x = Math.ceil(L.Lb[i] / 6) * 6; x < L.Rb[i]; x += 6) {
      if (!Rv.inWater(L, x, y, 3)) continue;
      const n = hsh(x, y), ph2 = (t * 0.07 + n * 6.3) % 6.3;
      if (Math.sin(ph2) > 0.55) { const yy = y - ((t * 1.2 + n * 40) % 6); g.fillStyle = PAL[n < 0.5 ? '7' : T.water[3]]; g.fillRect(x + (n * 5 | 0) - 2, Math.round(sy(yy)), n < 0.3 ? 2 : 1, 1); }
    }
  }
  // standing waves (looks only): bright chevrons that pulse
  // (drawn by the game from its 'X' objects)
  // rocks: the pillow of foam upstream (below on screen) and the eddy line downstream
  for (const r of Rv.rocksNear(L, cam - 30, cam + ph + 30)) {
    const x = r.x, Y = sy(r.y);
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.15 + 0.7 * k / 8), rr = r.r + 2 + ((t / 5 + k) % 3), fx = x + Math.cos(a) * rr, fy = Y + Math.sin(a) * rr * 0.8;
      if ((k + (t >> 3)) % 3) { g.fillStyle = PAL[k % 2 ? '7' : T.water[3]]; g.fillRect(Math.round(fx), Math.round(fy), 1, 1); }
    }
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) {
      const dy = 4 + ((t * 0.5 + k * 7 + r.seed * 20) % (r.r * 3)), dx = sd * (r.r * 0.9 + Math.sin(t / 9 + k) * 1.5 - dy * 0.12);
      g.fillStyle = PAL[T.water[2]]; g.fillRect(Math.round(x + dx), Math.round(Y - r.r * 0.6 - dy), 1, 2);
    }
  }
  // waterfalls: the bright lip, the falling sheet (streaks running up the screen = down the drop), the boiling foot
  for (const f of L.falls) {
    const yb = sy(f.y); if (yb < oy - 40 || yb > oy + ph + 40) continue;
    const i = Rv.rowOf(L, f.y), a = L.Lb[i], b = L.Rb[i], top = sy(f.y + f.h);
    g.fillStyle = PAL[T.water[1]]; g.fillRect(Math.round(a), Math.round(top), Math.round(b - a), Math.round(yb - top));
    for (let x = Math.round(a); x < b; x++) {
      const n = hsh(x, 5), sp = 1.5 + n * 1.5, len = 3 + (n * 6 | 0);
      for (let k = 0; k < 3; k++) {
        const p = ((t * sp + n * 90 + k * 11) % (f.h)) | 0, yy = yb - p;
        g.fillStyle = PAL[k === 0 ? '7' : n < 0.5 ? T.water[3] : T.water[2]];
        g.fillRect(x, Math.round(yy - len), 1, len);
      }
    }
    g.fillStyle = PAL['7']; g.fillRect(Math.round(a), Math.round(yb), Math.round(b - a), 2);
    g.fillStyle = PAL[T.water[3]]; g.fillRect(Math.round(a), Math.round(yb + 2), Math.round(b - a), 1);
    for (let x = Math.round(a); x < b; x += 2) { const n = hsh(x, 9), h = 2 + Math.round((Math.sin(t / 6 + n * 9) + 1) * 3); g.fillStyle = pat(g, '7', n < 0.5 ? 2 : 3); g.fillRect(x, Math.round(top - h), 2, h + 2); }
  }
  // whirlpools: arms of foam turning in
  for (const wh of L.whirls) {
    const Y = sy(wh.y); if (Y < oy - 30 || Y > oy + ph + 30) continue;
    ddisc(g, wh.x, Y, wh.r, T.water[0], 2);
    for (let arm = 0; arm < 3; arm++) for (let k = 0; k < 22; k++) {
      const rr = wh.r * (1 - k / 24), a = t * 0.12 + arm * 2.094 + k * 0.3;
      g.fillStyle = PAL[k < 6 ? '7' : k < 14 ? T.water[3] : T.water[2]];
      g.fillRect(Math.round(wh.x + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.85), 1, 1);
    }
    disc(g, wh.x, Y, 2, T.water[0] === '1' ? '0' : '1');
  }
}
// rocks: tall boulders with a white top, low ones half under water
const RC = new Map();
function rockSprite(r, theme) {
  const T = TH[theme] || TH.jungle, key = theme + (r.tall ? 'T' : 'L') + r.r + '_' + Math.floor(r.seed * 4);
  let c = RC.get(key); if (c) return c;
  const R = r.r, S = R * 2 + 6; c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2, n = r.seed;
  if (r.tall) {
    ell(g, cx + 1, cy + 2, R, R - 1, '1');
    ell(g, cx, cy, R, R - 1, '0');
    ell(g, cx, cy, R - 1, R - 2, T.rock[0]);
    ell(g, cx - 1, cy - 1, R - 3, R - 3, T.rock[1]);
    ell(g, cx - 2, cy - 2, Math.max(1, R - 6), Math.max(1, R - 6), T.rock[2]);
    g.fillStyle = PAL['7']; g.fillRect(Math.round(cx - R / 2), Math.round(cy - R / 2), 2, 1);
    g.fillStyle = PAL[theme === 'cave' ? '1' : 'e']; g.fillRect(Math.round(cx + n * 4 - 1), Math.round(cy + 1), 1, Math.max(2, R / 2 | 0));
    if (theme === 'jungle' || theme === 'bayou') { g.fillStyle = PAL.i; g.fillRect(Math.round(cx - R + 2), Math.round(cy + R / 3), 3, 2); g.fillStyle = PAL.h; g.fillRect(Math.round(cx - R + 3), Math.round(cy + R / 3), 1, 1); }
  } else {
    ell(g, cx, cy, R, R - 2, '1');
    ell(g, cx, cy - 1, R - 1, R - 3, T.rock[0]);
    ell(g, cx - 1, cy - 2, R - 3, Math.max(1, R - 5), T.rock[1]);
    g.fillStyle = PAL.i; g.fillRect(Math.round(cx - 2), Math.round(cy - 2), 3, 1);
    g.fillStyle = PAL['7']; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.fillRect(Math.round(cx + Math.cos(a) * (R + 1)), Math.round(cy + Math.sin(a) * (R - 1)), 1, 1); }
  }
  RC.set(key, c); return c;
}
function drawRocks(V, cam, oy, ph) {
  const g = D.g, sy = y => oy + ph - (y - V.L ? y - cam : 0);
  for (const r of Rv.rocksNear(V.L, cam - 30, cam + ph + 30)) { const c = rockSprite(r, V.theme); g.drawImage(c, Math.round(r.x - c.width / 2), Math.round(oy + ph - (r.y - cam) - c.height / 2)); }
}
// darkness (the cave): solid black with dithered rings cut around each light
function darkness(lights, oy, ph) {
  const g = D.g; let c = darkness.c; if (!c) { c = darkness.c = document.createElement('canvas'); c.width = W; c.height = 320; }
  const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, 320); x.fillStyle = pat(x, '0', 3); x.fillRect(0, oy, W, ph);
  x.globalCompositeOperation = 'destination-out';
  for (const [lx, ly, r] of lights) {
    const R = Math.round(r);
    for (const [k, lv] of [[1.0, 1], [0.86, 2], [0.72, 3], [0.6, 4]]) {
      const rr = R * k; x.fillStyle = lv === 4 ? '#000' : pat(x, '0', lv);
      for (let yy = -Math.round(rr); yy <= Math.round(rr); yy++) { const w = Math.round(Math.sqrt(Math.max(0, rr * rr - yy * yy))); x.fillRect(Math.round(lx) - w, Math.round(ly) + yy, w * 2 + 1, 1); }
    }
  }
  x.globalCompositeOperation = 'source-over';
  g.drawImage(c, 0, 0);
}

window.RapidView = { TH, CH, make, drawBase, drawWater, drawRocks, rockSprite, darkness, disc, ell, ddisc, pat, palm };
})();
