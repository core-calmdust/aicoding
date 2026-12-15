/* PANCAKE TOWER — the five places and the 3D picture (claude/bitbox-pancake-spec.md §5).
   The camera rides behind Pom, looking along +z at the kitchen station where Bruno flips. The world: x across, y up,
   z away; the floor is y = 0 and ends at the back plane z = ZW (a wall indoors, a backdrop of stalls / tents / roofs
   outdoors, with the sky behind it). Projection with a level camera (sprite-scaling board style, no pitch):
     sx = 320 + F (x - cx) / (z - cz),  sy = HOR - F (y - cy) / (z - cz).
   - the floor is a big texture (64 × 40 units, FPU dots a unit, and its halves) mapped row by row into an ImageData
     (one put a frame): every place has its own floor drawn whole (tiles, rugs, light from the windows), not a repeat;
   - the back plane is one baked picture (64 × 26 units at WPU dots a unit), drawn scaled to its depth;
   - everything standing (tables, plants, the cast, the things in the air, Pom and her tower) is a billboard, sorted far
     to near and drawn scaled with nearest-neighbour dots, the sprite-scaling way.
   Everything here is baked when a place is entered (build), nothing is drawn by the dot in a frame but the floor. */
(function () {
'use strict';
const A = window.PancakeArt, { PP, H, bake, cv } = A;
const F = 420, HOR = 110, ZW = 22, ZMIN = -18, XW = 32, FPU = 24, WPU = 16, WH = 26;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------------- the five places ---------------- */
// orders: the heights asked (the last of place 5 is the GRAND TOWER, the boss); pat: the customer's patience (s);
// gap: frames between throws, fly: frames in the air, reach: how far from Pom a throw lands (units), bad: share of
// burnt / junk, mix: the good things thrown (weights), lean: how fast a tower falls over (per layer)
const STAGES = [
  { key: 'cafe', name: 'CAFE FLUFFY', sub: 'THE MORNING RUSH', clock: '8:00 AM', out: false,
    orders: [5, 6, 7], pat: [24, 26, 28], gap: 104, fly: 100, reach: 1.7, bad: 0.05, baron: 0, wind: 0, dbl: 0,
    mix: { plain: 70, butter: 9, berry: 12, syrup: 3, choco: 6 }, lean: 0.0167, music: 'st0' },
  { key: 'market', name: 'MARKET TERRACE', sub: 'NOON IN THE SQUARE', clock: '12:00 PM', out: true,
    orders: [6, 7, 9], pat: [26, 28, 32], gap: 92, fly: 92, reach: 2.2, bad: 0.07, baron: 0.05, wind: 0, dbl: 0.08,
    mix: { plain: 56, butter: 8, berry: 8, banana: 10, blue: 8, syrup: 3, choco: 7 }, lean: 0.019, music: 'st1' },
  { key: 'carnival', name: 'MOONLIGHT CARNIVAL', sub: 'THE PANCAKE CANNON', clock: '8:00 PM', out: true,
    orders: [7, 9, 11], pat: [28, 32, 36], gap: 82, fly: 84, reach: 2.6, bad: 0.08, baron: 0.07, wind: 0, dbl: 0.16,
    mix: { plain: 52, butter: 8, berry: 8, cream: 8, blue: 6, syrup: 3, choco: 8, golden: 2 }, lean: 0.021, music: 'st2' },
  { key: 'roof', name: 'SKY GARDEN', sub: 'WIND ON THE ROOFTOP', clock: '5:30 PM', out: true,
    orders: [8, 10, 12], pat: [30, 34, 38], gap: 78, fly: 84, reach: 2.6, bad: 0.08, baron: 0.07, wind: 1, dbl: 0.14,
    mix: { plain: 50, butter: 8, berry: 7, banana: 7, cream: 6, matcha: 10, syrup: 3, golden: 2 }, lean: 0.023, music: 'st3' },
  { key: 'castle', name: 'ROYAL BANQUET', sub: 'THE KING IS HUNGRY', clock: '9:00 PM', out: false,
    orders: [10, 12, 16], pat: [36, 40, 70], gap: 74, fly: 80, reach: 2.7, bad: 0.08, baron: 0.08, wind: 0, dbl: 0.18,
    mix: { plain: 46, butter: 8, berry: 7, cream: 7, blue: 6, choco: 8, matcha: 8, syrup: 3, golden: 3 }, lean: 0.0255, music: 'st4', boss: 1 },
];
// the training kitchen (TRAINING SCHOOL): Café Fluffy after closing
const TRAIN = Object.assign({}, STAGES[0], { key: 'cafe', name: 'TRAINING', sub: 'AFTER CLOSING', orders: [5], pat: [999], music: 'train', train: 1 });

/* ---------------- the camera ---------------- */
// cam = { x, y, z }; proj(x, y, z) → { x, y, s (dots a unit) } or null behind the camera
function proj(cam, x, y, z) { const d = z - cam.z; if (d < 0.3) return null; const s = F / d; return { x: 320 + (x - cam.x) * s, y: HOR - (y - cam.y) * s, s }; }

/* ---------------- the floor ---------------- */
const FW = XW * 2 * FPU, FH = (ZW - ZMIN) * FPU;   // 1536 × 960
// draw a place's floor: fn(g, X, Z) with X(x) / Z(z) giving dots in the floor canvas (Z grows toward the camera)
function floorTex(fn, pal) {
  const c = cv(FW, FH), g = c.getContext('2d');
  const X = x => (x + XW) * FPU, Z = z => (ZW - z) * FPU;
  fn(g, X, Z);
  const d = A.finish(c, pal, null, 0);
  // halves for the far rows (a box filter of the snapped colours, then snapped again: no colours outside the palette)
  const lv = [{ w: FW, h: FH, d, ppu: FPU }];
  let w = FW, h = FH, src = d;
  for (let k = 0; k < 4; k++) {
    const w2 = w >> 1, h2 = h >> 1, o = new Uint32Array(w2 * h2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      // take the top-left of each 2×2 on even rows and the bottom-right on odd (keeps fine patterns from going grey)
      const i = ((y * 2 + (y & 1)) * w) + x * 2 + (y & 1);
      o[y * w2 + x] = src[i];
    }
    lv.push({ w: w2, h: h2, d: o, ppu: FPU / (2 << k) }); w = w2; h = h2; src = o;
  }
  return lv;
}
let IMG = null, IMG32 = null;
function drawFloor(ctx, cam, fl, y0, fog) {
  const top = Math.max(0, Math.ceil(y0)), n = 480 - top; if (n <= 0) return;
  if (!IMG) { IMG = ctx.createImageData(640, 480); IMG32 = new Uint32Array(IMG.data.buffer); }
  const o32 = IMG32;
  for (let sy = top; sy < 480; sy++) {
    const dz = F * cam.y / (sy + 0.5 - HOR); if (dz <= 0) continue;
    const z = cam.z + dz, step = dz / F;
    // the sharpest level whose dots are no finer than the screen's
    let m = 0; while (m < fl.length - 1 && fl[m].ppu * step > 1.25) m++;
    const L = fl[m], ppu = L.ppu, W = L.w, Hh = L.h, d = L.d;
    let v = ((ZW - z) * ppu) | 0; if (v < 0) v = 0; if (v >= Hh) v = Hh - 1;
    const row = v * W, du = step * ppu; let u = (cam.x - 320 * step + XW) * ppu;
    let o = sy * 640;
    const fg = fog ? fog(z) : null;
    for (let x = 0; x < 640; x++, u += du) {
      let ui = u | 0; if (ui < 0) ui = 0; else if (ui >= W) ui = W - 1;
      o32[o++] = d[row + ui];
    }
    if (fg) { const [c, lv] = fg; if (lv > 0) { o = sy * 640; for (let x = 0; x < 640; x++, o++) if (((x + sy) & 3) < lv && ((x ^ sy) & 1)) o32[o] = c; } }
  }
  ctx.putImageData(IMG, 0, 0, 0, top, 640, n);
}

/* ---------------- billboards ---------------- */
// a standing picture: canvas c drawn with its anchor (c.ax, c.ay: the foot) at world (x, y, z); c.ppu: its dots a unit
function drawBill(ctx, cam, b) {
  const p = proj(cam, b.x, b.y || 0, b.z); if (!p) return null;
  const c = b.c, k = p.s / c.ppu * (b.k || 1);
  const w = Math.round(c.width * k), h = Math.round(c.height * k); if (w < 1 || h < 1) return p;
  const x = Math.round(p.x - c.ax * k), y = Math.round(p.y - c.ay * k);
  if (x > 640 || y > 480 || x + w < 0 || y + h < 0) return p;
  if (b.a != null && b.a < 1) ctx.globalAlpha = b.a;
  if (b.flip) { ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, w, h); ctx.restore(); }
  else ctx.drawImage(c, x, y, w, h);
  ctx.globalAlpha = 1;
  return p;
}
// a baked billboard: fn(g) draws in units (the foot at 0,0; up is −y), u dots a unit; box: [x0, y0, x1, y1] in units
function prop(box, u, fn, o) {
  const [x0, y0, x1, y1] = box, w = Math.ceil((x1 - x0) * u) + 4, h = Math.ceil((y1 - y0) * u) + 4;
  const c = bake(w, h, g => { g.translate(2 - x0 * u, 2 - y0 * u); g.scale(u, u); fn(g); }, o);
  c.ax = 2 - x0 * u; c.ay = 2 - y0 * u; c.ppu = u; return c;
}

/* ---------------- render ---------------- */
// L: the place (build()), cam, list: the billboards of this frame (each { z, x, y, c } or { z, draw(ctx, p) })
function render(ctx, L, cam, list, t, ex) {
  // the sky / the far view (outdoors), then the back plane
  if (L.sky) L.sky(ctx, cam, t);
  else { ctx.fillStyle = L.ceil || PP.ink2; ctx.fillRect(0, 0, 640, 480); }
  const wp = proj(cam, 0, 0, ZW), wk = wp.s / WPU;
  const wy1 = Math.round(wp.y);
  if (L.wall) {
    const w = Math.round(L.wall.width * wk), h = Math.round(L.wall.height * wk);
    ctx.drawImage(L.wall, Math.round(wp.x - XW * WPU * wk), wy1 - h, w, h);
  }
  if (L.wallLive) L.wallLive(ctx, cam, t, wp, wk, ex);
  // the floor, from the foot of the back plane down
  drawFloor(ctx, cam, L.floor, wy1, L.fog);
  if (L.floorLive) L.floorLive(ctx, cam, t);
  // what stands, far to near
  const all = L.props.concat(list);
  all.sort((a, b) => b.z - a.z || (a.o || 0) - (b.o || 0));
  for (const b of all) {
    if (b.z - cam.z < 0.4) continue;
    if (b.draw) { const p = proj(cam, b.x || 0, b.y || 0, b.z); if (p) b.draw(ctx, p); }
    else drawBill(ctx, cam, b);
  }
  if (L.over) L.over(ctx, cam, t);
}

window.PancakeScene = { STAGES, TRAIN, F, HOR, ZW, ZMIN, XW, FPU, WPU, WH, proj, floorTex, drawFloor, drawBill, prop, render, places: {},
  // a place made from S.si (or the training kitchen): its floor, back plane, sky and props (cached, one at a time)
  build(si, train) {
    const st = train ? TRAIN : STAGES[si] || STAGES[0], key = (train ? 'T' : '') + si;
    if (this.cur && this.cur.key === key) return this.cur;
    // the last three places are kept (the attract loop goes café → demo → café: no bake each time)
    this.kept = this.kept || [];
    let L = this.kept.find(q => q.key === key);
    if (!L) {
      const make = this.places[st.key];
      L = make ? make(st, !!train) : { floor: floorTex(() => {}), props: [] };
      L.key = key; L.st = st;
      this.kept.push(L); if (this.kept.length > 3) this.kept.shift();
    }
    this.cur = L; return L;
  },
};
})();
