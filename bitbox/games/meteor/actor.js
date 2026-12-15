/* METEOR SURF — the actors (claude/bitbox-meteor-spec.md §5): Nova on her board, Tsubu, the creatures and the boss
   are built of round solids (spheres, capsules, ellipsoids) and drawn every frame by casting a ray through each dot
   of the solid's box on the screen, into the same picture and depth buffer as the wave (render.js): so a body turns
   through any spin or flip smoothly, its arms and hair move, and a wall in front hides it, with no sprite sheet.
   Shading is a cel ramp (shadow · base · light, and a hot spot), a rim of the wave's own light from behind, and a
   coloured outline round every solid where it stands off what is behind it (an ID buffer and the depth).
   An ellipsoid may carry a picture on its surface (tex(u, v, w) → a material index or -1): Nova's face, her hair
   line, the stripes of the suit and the board, the craters of a rock are drawn that way. */
(function () {
'use strict';
const R = window.MeteorRender;
const W = R.W, H = R.H;
let U32, ZB, ID, f = 380, cx = 320, cy = 200;
const MAT = [null];   // materials by id this frame (1..250): { c: [shadow, base, light, hot] 32-bit, rim, out, emit }
const PRIMS = [];
let nid = 1;
const pack = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// a material from its base colour: the shadow, light and hot spot are worked out from it (hue kept, shadow cooler)
const MATS = {};
function mat(base, o) {
  o = o || {};
  const key = base + JSON.stringify(o); if (MATS[key]) return MATS[key];
  const [r, g, b] = hx(base), sh = o.shade ? hx(o.shade) : [r * 0.55 + 18, g * 0.5 + 10, b * 0.62 + 34], li = o.light ? hx(o.light) : [r + (255 - r) * 0.35, g + (255 - g) * 0.35, b + (255 - b) * 0.3];
  const ot = o.out ? hx(o.out) : [r * 0.28, g * 0.24, b * 0.34 + 10];
  const m = { c: [pack(...sh), pack(r, g, b), pack(...li), pack(...(o.hot ? hx(o.hot) : [li[0] + (255 - li[0]) * 0.6, li[1] + (255 - li[1]) * 0.6, li[2] + (255 - li[2]) * 0.6]))], out: pack(...ot), emit: !!o.emit, spec: o.spec == null ? 0.93 : o.spec, flat: !!o.flat };
  return (MATS[key] = m);
}
// the light (camera frame): from above, a little left and in front; the rim from behind
let LX = -0.42, LY = 0.78, LZ = -0.46; { const l = Math.hypot(LX, LY, LZ); LX /= l; LY /= l; LZ /= l; }
let RIM = pack(140, 255, 240), RIMK = 0.6;
function begin(rim, rk) {
  U32 = R.U32; ZB = R.ZB; ID = R.ID; const V = R.V; f = V.f; cx = V.cx; cy = V.cy; nid = 1; MAT.length = 1;
  if (rim) RIM = pack(...hx(rim)); RIMK = rk == null ? 0.6 : rk;
}

/* ---------------- 3×3 matrices (rows), vectors as arrays ---------------- */
const M3 = {
  id: () => [1, 0, 0, 0, 1, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; },
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; },
  ap(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; },
  col(m, i) { return [m[i], m[3 + i], m[6 + i]]; },
};
// a frame: a rotation and a position; maps a point of the model (x right, y up, z forward) into the camera's frame
const X = (F, p) => { const q = M3.ap(F.m, p); return [q[0] * F.k + F.p[0], q[1] * F.k + F.p[1], q[2] * F.k + F.p[2]]; };

/* ---------------- the solids ---------------- */
// sphere(c, r, mat), capsule(a, b, r, mat), ell(c, axes [u, v, w] (unit), radii [a, b, c], mat, tex, mats)
function add(p) { if (nid > 250) return; p.id = nid++; MAT[p.id] = p.m; PRIMS.push(p); }
const sphere = (c, r, m, tex, mats) => add({ t: 1, c, r, m, tex, mats, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], rr: [r, r, r] });
const capsule = (a, b, r, m) => add({ t: 2, a, b, r, m });
const ell = (c, ax, rr, m, tex, mats) => add({ t: 3, c, u: ax[0], v: ax[1], w: ax[2], rr, m, tex, mats });

// draw everything added since the last flush, then outline it
let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
function flush() {
  if (!PRIMS.length) return;
  // the boxes on the screen
  const boxes = [];
  for (const p of PRIMS) {
    let c, r;
    if (p.t === 2) { c = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2]; r = Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]) / 2 + p.r; }
    else { c = p.c; r = Math.max(p.rr[0], p.rr[1], p.rr[2]); }
    if (c[2] - r < 0.06) { p.skip = 1; continue; }
    const zn = Math.max(0.06, c[2] - r), sx = cx + c[0] * f / c[2], sy = cy - c[1] * f / c[2], sr = r * f / zn * 1.05 + 1;
    p.x0 = Math.max(0, Math.floor(sx - sr)); p.x1 = Math.min(W - 1, Math.ceil(sx + sr)); p.y0 = Math.max(0, Math.floor(sy - sr)); p.y1 = Math.min(H - 1, Math.ceil(sy + sr));
    if (p.x0 > p.x1 || p.y0 > p.y1) { p.skip = 1; continue; }
    boxes.push(p);
    if (p.x0 < bx0) bx0 = p.x0; if (p.y0 < by0) by0 = p.y0; if (p.x1 > bx1) bx1 = p.x1; if (p.y1 > by1) by1 = p.y1;
  }
  // clear the ID buffer over the whole (one dot more round, for the outline's look at the neighbours)
  const ex0 = Math.max(0, bx0 - 2), ey0 = Math.max(0, by0 - 2), ex1 = Math.min(W - 1, bx1 + 2), ey1 = Math.min(H - 1, by1 + 2);
  for (let y = ey0; y <= ey1; y++) ID.fill(0, y * W + ex0, y * W + ex1 + 1);
  for (const p of boxes) raster(p);
  outline(ex0, ey0, ex1, ey1);
  PRIMS.length = 0; bx0 = W; by0 = H; bx1 = 0; by1 = 0;
}
function raster(p) {
  const m = p.m, C = m.c;
  // per solid, the numbers each dot needs
  let ox = 0, oy = 0, oz = 0, ux, uy, uz, vx, vy, vz, wx, wy, wz, ia, ib, ic, ax, ay, az, bax, bay, baz, baba = 0, r2 = 0;
  if (p.t === 2) { ax = p.a[0]; ay = p.a[1]; az = p.a[2]; bax = p.b[0] - ax; bay = p.b[1] - ay; baz = p.b[2] - az; baba = bax * bax + bay * bay + baz * baz; r2 = p.r * p.r; }
  else {
    ux = p.u[0]; uy = p.u[1]; uz = p.u[2]; vx = p.v[0]; vy = p.v[1]; vz = p.v[2]; wx = p.w[0]; wy = p.w[1]; wz = p.w[2];
    ia = 1 / p.rr[0]; ib = 1 / p.rr[1]; ic = 1 / p.rr[2];
    // the eye (0,0,0) in the solid's unit frame
    const dx = -p.c[0], dy = -p.c[1], dz = -p.c[2];
    ox = (dx * ux + dy * uy + dz * uz) * ia; oy = (dx * vx + dy * vy + dz * vz) * ib; oz = (dx * wx + dy * wy + dz * wz) * ic;
  }
  const oo = ox * ox + oy * oy + oz * oz - 1;
  for (let py = p.y0; py <= p.y1; py++) {
    const ry = -(py - cy) / f, row = py * W;
    for (let px = p.x0; px <= p.x1; px++) {
      const rx = (px - cx) / f, il = 1 / Math.sqrt(rx * rx + ry * ry + 1), dX = rx * il, dY = ry * il, dZ = il;
      let t, nx, ny, nz, lu = 0, lv = 0, lw = 0;
      if (p.t === 2) {
        // a capsule (Inigo Quilez's)
        const oax = -ax, oay = -ay, oaz = -az;
        const bard = bax * dX + bay * dY + baz * dZ, baoa = bax * oax + bay * oay + baz * oaz, rdoa = dX * oax + dY * oay + dZ * oaz, oaoa = oax * oax + oay * oay + oaz * oaz;
        const a = baba - bard * bard; let b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - r2 * baba, h = b * b - a * c;
        if (h < 0) continue;
        t = (-b - Math.sqrt(h)) / a;
        const yy = baoa + t * bard;
        if (!(yy > 0 && yy < baba)) {
          const ocx = yy <= 0 ? oax : -p.b[0], ocy = yy <= 0 ? oay : -p.b[1], ocz = yy <= 0 ? oaz : -p.b[2];
          b = dX * ocx + dY * ocy + dZ * ocz; c = ocx * ocx + ocy * ocy + ocz * ocz - r2; h = b * b - c;
          if (h <= 0) continue;
          t = -b - Math.sqrt(h);
        }
        if (t <= 0) continue;
        const z = t * dZ, o = row + px; if (z >= ZB[o]) continue;
        const hxp = t * dX, hyp = t * dY, hzp = t * dZ;
        let k = ((hxp - ax) * bax + (hyp - ay) * bay + (hzp - az) * baz) / baba; k = k < 0 ? 0 : k > 1 ? 1 : k;
        nx = (hxp - ax - bax * k) / p.r; ny = (hyp - ay - bay * k) / p.r; nz = (hzp - az - baz * k) / p.r;
        ZB[o] = z; ID[o] = p.id;
        U32[o] = shade(C, m, nx, ny, nz, dX, dY, dZ);
        continue;
      }
      // a sphere or an ellipsoid, as the unit sphere of its own frame
      const ex = (rx * ux + ry * uy + wz * 0 + uz) * ia, ey = (rx * vx + ry * vy + vz) * ib, ez = (rx * wx + ry * wy + wz) * ic;
      const A = ex * ex + ey * ey + ez * ez, Bh = ox * ex + oy * ey + oz * ez, disc = Bh * Bh - A * oo;
      if (disc < 0) continue;
      const tt = (-Bh - Math.sqrt(disc)) / A;   // along (rx, ry, 1): the camera z of the hit
      if (tt <= 0) continue;
      const o = row + px; if (tt >= ZB[o]) continue;
      lu = ox + ex * tt; lv = oy + ey * tt; lw = oz + ez * tt;   // the point on the unit sphere
      let mm = m, CC = C;
      if (p.tex) { const q = p.tex(lu, lv, lw); if (q < 0) continue; if (q > 0) { mm = p.mats[q]; CC = mm.c; } }
      // the normal: the unit sphere's, taken back through the radii
      const gx = lu * ia, gy = lv * ib, gz = lw * ic;
      nx = gx * ux + gy * vx + gz * wx; ny = gx * uy + gy * vy + gz * wy; nz = gx * uz + gy * vz + gz * wz;
      const nl = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= nl; ny *= nl; nz *= nl;
      ZB[o] = tt; ID[o] = p.id; if (mm !== m) MAT[p.id + 256] = mm;
      U32[o] = shade(CC, mm, nx, ny, nz, dX, dY, dZ);
    }
  }
}
function shade(C, m, nx, ny, nz, dX, dY, dZ) {
  if (m.emit) return C[1 + (nx * LX + ny * LY + nz * LZ > 0.3 ? 1 : 0)];
  const l = nx * LX + ny * LY + nz * LZ;
  const vdn = -(nx * dX + ny * dY + nz * dZ);
  // the hot spot: the light's reflection near the eye
  const hxv = LX - dX, hyv = LY - dY, hzv = LZ - dZ, hl = 1 / Math.sqrt(hxv * hxv + hyv * hyv + hzv * hzv), sp = (nx * hxv + ny * hyv + nz * hzv) * hl;
  let c = l > 0.5 ? C[2] : l > -0.08 ? C[1] : C[0];
  if (!m.flat && sp > m.spec) c = C[3];
  if (vdn < 0.34 && ny < 0.5 && RIMK > 0) {   // the rim: the wave's light round the far edge
    const q = RIMK * (1 - vdn / 0.34);
    const r0 = c & 255, g0 = (c >>> 8) & 255, b0 = (c >>> 16) & 255;
    c = pack(r0 + ((RIM & 255) - r0) * q, g0 + (((RIM >>> 8) & 255) - g0) * q, b0 + (((RIM >>> 16) & 255) - b0) * q);
  }
  return c;
}
// the outline: a dot of an actor whose neighbour (right, down, left, up) is not of it — the sky, the wave, or a solid
// clearly behind it — takes its material's outline colour. Worked out first, painted after (so it does not creep)
const OL = [];
function outline(x0, y0, x1, y1) {
  OL.length = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = y * W + x, id = ID[o]; if (!id) continue;
    const z = ZB[o], th = 0.03 + z * 0.012;
    let edge = false;
    if (x > 0) { const n = ID[o - 1]; if (!n || (n !== id && ZB[o - 1] - z > th)) edge = true; }
    if (!edge && x < W - 1) { const n = ID[o + 1]; if (!n || (n !== id && ZB[o + 1] - z > th)) edge = true; }
    if (!edge && y > 0) { const n = ID[o - W]; if (!n || (n !== id && ZB[o - W] - z > th)) edge = true; }
    if (!edge && y < H - 1) { const n = ID[o + W]; if (!n || (n !== id && ZB[o + W] - z > th)) edge = true; }
    if (edge) OL.push(o, id);
  }
  for (let i = 0; i < OL.length; i += 2) U32[OL[i]] = MAT[OL[i + 1]].out;
}

window.MeteorActor = { begin, flush, sphere, capsule, ell, mat, M3, X, pack, hx, PRIMS, setLight(x, y, z) { const l = Math.hypot(x, y, z); LX = x / l; LY = y / l; LZ = z / l; } };
})();
