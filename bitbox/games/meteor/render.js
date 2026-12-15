/* METEOR SURF — the renderer of the wave (claude/bitbox-meteor-spec.md §4).
   640×480, 32-bit pixels, drawn once a frame into one ImageData:
   1 the pipe. Rays are cast through the corners of 8×8 blocks of the screen into the bending pipe (tube.js bend: the
     axis wanders ahead of the camera, so a ray is marched along z and its first way out of the pipe is bracketed and
     halved). Where a block's four corners agree (all on the wall, no fold, near the same depth) the wall's angle and
     1/depth are interpolated across it; where they do not (the lip, the far end, a crest) every dot of the block is
     cast on its own, so the edges are exact to the dot. The wall is an indexed texture (256 rows a 16 units, 512
     columns round the pipe) looked up through a palette of 64 colours × 32 fog steps, the fog step ordered-dithered
     (the gradient reads smooth without a single blended colour). Colours 16–23 are cycled every frame: the flow lines
     of the wave run on their own. Near the lip the wall breaks into foam, worked out per dot from the lip's angle there.
   2 what a ray leaves the pipe by: the sky, a panorama (1024×512) turned by the course's heading, so the stars swing as
     the wave turns.
   3 a depth buffer for everything drawn over it (shards, gates, the actors of actor.js: they are hidden by a wall that
     comes between).
   4 the bloom: what is bright is gathered in 4×4 blocks (four dots of each), blurred twice and laid over with 'lighter'.
   draw() only reads what it is given (run-ahead safe). */
(function () {
'use strict';
const T = window.MeteorTube;
const W = 640, H = 480, GS = 8, GW = W / GS + 1, GH = H / GS + 1;
const TW = 512, TH = 256, TVK = 16;            // texture: 512 columns round the pipe, 16 rows a unit, 16 units
const TAU = Math.PI * 2;
const ZFAR = T.ZMAX - 2;
let cvs = null, cx2 = null, img = null, U32 = null, ZB = null, ID = null;
const GZ = new Float32Array(GW * GH), GA = new Float32Array(GW * GH), GK = new Uint8Array(GW * GH);   // per grid point: 1/z or the sky's yaw, the angle or the sky's pitch, the kind (1 wall, 0 sky, 2 far)
const GY = new Float32Array(GW * GH), GP = new Float32Array(GW * GH);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const FOGN = 32;
let PALF = new Uint32Array(64 * FOGN);
const FOGLUT = new Float32Array(1024);   // z (×10) → fog 0..1
function init() {
  if (cvs) return;
  cvs = BB.cv(W, H); cx2 = cvs.getContext('2d'); img = cx2.createImageData(W, H); U32 = new Uint32Array(img.data.buffer);
  ZB = new Float32Array(W * H); ID = new Uint8Array(W * H);
  bl1 = BB.cv(BLW, BLH); bx1 = bl1.getContext('2d'); bi1 = bx1.createImageData(BLW, BLH);
  bl2 = BB.cv(BLW >> 1, BLH >> 1); bx2 = bl2.getContext('2d'); bi2 = bx2.createImageData(BLW >> 1, BLH >> 1);
}
const rgb = (r, g, b) => (255 << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0));
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];

/* ---------------- the look of a stage: its texture, palette and sky (made once per stage) ---------------- */
// theme = { deep, mid, hi, crest (hex), flow: [8 hex], spark, grid, fog, fogZ, sky: fn(ctx, w, h), seed }
const LOOKS = {};
function look(th) {
  if (LOOKS[th.id]) return LOOKS[th.id];
  const L = { th, tex: new Uint8Array(TW * TH), pal: new Array(64), sky: null, fog: hexRGB(th.fog), fogZ: th.fogZ || 60, emit: new Float32Array(64) };
  // the palette: 0–15 the wall from the trough to the crest, 16–23 the flow lines (cycled), 24–27 sparkles, 28–31 foam,
  // 32–39 the rings across the wave (a faint lattice for the speed), 40–47 deep shade, 48–63 spare (gates etc.)
  const deep = hexRGB(th.deep), mid = hexRGB(th.mid), hi = hexRGB(th.hi), crest = hexRGB(th.crest);
  for (let i = 0; i < 16; i++) { const q = i / 15; L.pal[i] = q < 0.5 ? mix(deep, mid, q * 2) : q < 0.85 ? mix(mid, hi, (q - 0.5) / 0.35) : mix(hi, crest, (q - 0.85) / 0.15); }
  th.flow.forEach((h, i) => { L.pal[16 + i] = hexRGB(h); L.emit[16 + i] = 0.6; });
  for (let i = 0; i < 4; i++) { L.pal[24 + i] = mix(hexRGB(th.spark), [255, 255, 255], i / 3); L.emit[24 + i] = 1; }
  for (let i = 0; i < 4; i++) { L.pal[28 + i] = mix(crest, [255, 255, 255], 0.4 + i * 0.2); L.emit[28 + i] = 0.7 + i * 0.1; }
  const grid = hexRGB(th.grid);
  for (let i = 0; i < 8; i++) L.pal[32 + i] = mix(L.pal[2 + i], grid, 0.35 + i * 0.04);
  for (let i = 0; i < 8; i++) L.pal[40 + i] = mix(deep, [0, 0, 0], 0.3 + i * 0.08);
  for (let i = 48; i < 64; i++) L.pal[i] = [255, 0, 255];
  // the texture
  const R = T.rnd(th.seed || 7), tex = L.tex, LIPN = 105 * T.DEG;
  for (let v = 0; v < TH; v++) for (let u = 0; u < TW; u++) {
    const phi = (u / TW) * TAU - Math.PI, a = Math.abs(phi), hf = a / LIPN;   // 0 at the bottom, 1 at the half-pipe's lip
    const vv = v / TVK;                                                     // units along
    // the swell: slow ripples across the wall, leaning back like water running up a wave face
    const rip = Math.sin(vv * 0.9 + phi * 2.2) * 0.9 + Math.sin(vv * 2.3 - phi * 5.1) * 0.45 + Math.sin(vv * 0.31 + phi * 0.7) * 0.6;
    let b = 2.4 + hf * 10.5 + rip;
    if (hf > 1) b = 13 - (hf - 1) * 9 + rip;                               // the overhang of a barrel goes deep again
    let c = Math.max(0, Math.min(15, Math.round(b)));
    tex[v * TW + u] = c;
  }
  // flow lines: long dashes along the wave at a few angles, each dash a run of the cycled colours (so they stream)
  for (let k = 0; k < 46; k++) {
    const u0 = (R() * TW) | 0, len = 20 + R() * 80, v0 = (R() * TH) | 0, w = R() < 0.3 ? 2 : 1;
    for (let j = 0; j < len; j++) for (let ww = 0; ww < w; ww++) { const v = (v0 + j) % TH, u = (u0 + ww + Math.round(Math.sin(j * 0.05) * 3) + TW) % TW; tex[v * TW + u] = 16 + ((j >> 1) & 7); }
  }
  // the lattice: a faint ring across the wave every 2 units, and seams along it every 30°
  for (let v = 0; v < TH; v += 32) for (let u = 0; u < TW; u++) { const i = v * TW + u; if (tex[i] < 16) tex[i] = 32 + Math.min(7, tex[i] >> 1); }
  for (let k = 0; k < 12; k++) for (let v = 0; v < TH; v++) { const u = Math.round((k + 0.5) * TW / 12) % TW, i = v * TW + u; if (tex[i] < 16 && (v & 3) !== 3) tex[i] = 32 + Math.min(7, tex[i] >> 1); }
  // sparkles
  for (let k = 0; k < 900; k++) { const u = (R() * TW) | 0, v = (R() * TH) | 0, i = v * TW + u; if (tex[i] < 16) tex[i] = 24 + ((R() * 4) | 0); }
  // the sky
  L.sky = sky(th);
  LOOKS[th.id] = L; return L;
}
// a panorama 1024×512 of 32-bit colours: drawn by the stage's own function on a canvas, read back once
function sky(th) {
  const w = 1024, h = 512, c = BB.cv(w, h), g = c.getContext('2d');
  th.sky(g, w, h, T.rnd((th.seed || 7) * 31 + 5));
  return { w, h, d: new Uint32Array(g.getImageData(0, 0, w, h).data.buffer.slice(0)) };
}
// the palette through the fog, with the flow colours turned round by `cyc`, and a flash of white (k 0..1)
function palette(L, cyc, flash) {
  const fog = L.fog, P = L.pal;
  for (let f = 0; f < FOGN; f++) {
    const q = f / (FOGN - 1), k = q * q * (3 - 2 * q);
    for (let i = 0; i < 64; i++) {
      let c = P[i];
      if (i >= 16 && i < 24) c = P[16 + ((i - 16 + cyc) & 7)];
      let r = c[0] + (fog[0] - c[0]) * k, g = c[1] + (fog[1] - c[1]) * k, b = c[2] + (fog[2] - c[2]) * k;
      if (flash) { r += (255 - r) * flash; g += (255 - g) * flash; b += (255 - b) * flash; }
      PALF[f * 64 + i] = rgb(r, g, b);
    }
  }
  for (let i = 0; i < 1024; i++) { const z = i / 10; FOGLUT[i] = Math.min(1, Math.pow(Math.max(0, z - 1.5) / L.fogZ, 0.85)); }
}

/* ---------------- the camera and the rays ---------------- */
// V (the view, from game.js): { s, ox, oy, roll, pitch, f, cx, cy, look, head (the course's heading at s, for the sky),
// skyPitch }
let V = null, B = null, cr = 1, sr = 0, cp = 1, sp = 0;
let kx = 0, ky = 0;   // the current ray: dx/dz, dy/dz in the pipe's frame
function setRay(px, py) {
  const x = (px - V.cx) / V.f, y = -(py - V.cy) / V.f;
  // pitch (looking down by V.pitch), then roll
  const yt = y * cp - sp, zt = y * sp + cp;
  const xr = x * cr - yt * sr, yr = x * sr + yt * cr;
  kx = xr / zt; ky = yr / zt;
  return zt;
}
function G(z) {   // > 0 once the ray at z is out of the pipe
  const f = z / T.BSTEP; let bx, by;
  if (f >= T.BN - 1) { bx = B.X[T.BN - 1]; by = B.Y[T.BN - 1]; }
  else { const i = f | 0, q = f - i; bx = B.X[i] + (B.X[i + 1] - B.X[i]) * q; by = B.Y[i] + (B.Y[i + 1] - B.Y[i]) * q; }
  const hx = V.ox + kx * z - bx, hy = V.oy + ky * z - by;
  return hx * hx + hy * hy - 1;
}
// the first z where the current ray leaves the pipe, searched from a guess (the neighbour's): -1 if it reaches the far end
function hit(zg) {
  let lo, hi;
  if (!(zg > 0.05)) zg = 0.6;
  if (zg > ZFAR) zg = ZFAR * 0.9;
  if (G(zg) <= 0) {
    lo = zg; let st = Math.max(0.12, zg * 0.22);
    for (;;) { hi = lo + st; if (hi > ZFAR) { if (G(ZFAR) <= 0) return -1; hi = ZFAR; break; } if (G(hi) > 0) break; lo = hi; st *= 1.6; }
  } else {
    hi = zg; let st = Math.max(0.12, zg * 0.22);
    for (;;) { lo = hi - st; if (lo <= 0.02) { lo = 0.02; break; } if (G(lo) <= 0) break; hi = lo; st *= 1.6; }
  }
  for (let k = 0; k < 9; k++) { const m = (lo + hi) * 0.5; if (G(m) > 0) hi = m; else lo = m; }
  return (lo + hi) * 0.5;
}
// the angle round the pipe where the ray at z meets the wall (0 at the bottom, + to the right)
function angAt(z) {
  const bx = T.bz(B, B.X, z), by = T.bz(B, B.Y, z);
  return Math.atan2(V.ox + kx * z - bx, -(V.oy + ky * z - by));
}
const lipZ = z => T.bz(B, B.L, z);
// one ray: kind (1 wall, 0 sky, 2 the far end of the pipe), and for the wall z and its angle, for the sky its yaw/pitch
const RAY = { k: 0, z: 0, a: 0, yaw: 0, pit: 0 };
function cast(px, py, zg) {
  const zt = setRay(px, py);
  const z = hit(zg);
  if (z < 0) { RAY.k = 2; RAY.z = ZFAR; RAY.a = 0; return RAY; }
  const a = angAt(z);
  if (Math.abs(a) > lipZ(z)) {   // out over the lip: the sky
    RAY.k = 0; RAY.z = z;
    RAY.yaw = Math.atan2(kx, 1) + V.head; RAY.pit = Math.atan2(ky, Math.hypot(kx, 1)) + V.skyPitch;
    return RAY;
  }
  RAY.k = 1; RAY.z = z; RAY.a = a; return RAY;
}

/* ---------------- the frame ---------------- */
let LK = null;
function begin(view, th, fx) {
  init(); V = view; LK = look(th); ID.fill(0);
  B = T.bend(view.C, view.s, view.look || 0, B);
  cr = Math.cos(V.roll); sr = Math.sin(V.roll); cp = Math.cos(V.pitch); sp = Math.sin(V.pitch);
  palette(LK, ((view.t || 0) >> 2) & 7, fx && fx.flash || 0);
}
function pipe() {
  const tex = LK.tex, sky = LK.sky, SKW = sky.w, SKH = sky.h, SKD = sky.d, s0 = V.s;
  const FR = rgb(LK.fog[0], LK.fog[1], LK.fog[2]);
  // the grid of rays (the guess for each is its left neighbour's, else the one above)
  let zg = 1;
  for (let gy = 0; gy < GH; gy++) {
    zg = gy ? (GK[(gy - 1) * GW] === 1 ? 1 / GZ[(gy - 1) * GW] : 4) : 2;
    for (let gx = 0; gx < GW; gx++) {
      const i = gy * GW + gx, r = cast(gx * GS, gy * GS, zg);
      GK[i] = r.k;
      if (r.k === 1) { GZ[i] = 1 / r.z; GA[i] = r.a; zg = r.z; }
      else if (r.k === 0) { GY[i] = r.yaw; GP[i] = r.pit; GZ[i] = 1 / r.z; zg = r.z; }
      else { GZ[i] = 1 / ZFAR; zg = ZFAR * 0.7; }
    }
  }
  const ANG = TW / TAU;
  // the blocks: where the four corners agree, filled across; where not, split in four (new rays at the middles)
  // down to 2×2, where every dot is cast (the lip and the crests come out exact to the dot at the cost of their edge)
  S0 = s0; TEX = tex; SKY = LK.sky; FRC = FR;
  for (let by = 0; by < GH - 1; by++) for (let bx = 0; bx < GW - 1; bx++) {
    const i00 = by * GW + bx;
    block(bx * GS, by * GS, GS, gc(i00), gc(i00 + 1), gc(i00 + GW), gc(i00 + GW + 1));
  }
}

// a grid corner as a record; and one cast anywhere as a record
const gc = i => ({ k: GK[i], w: GZ[i], a: GA[i], y: GY[i], p: GP[i] });
function rc(px, py, zg) { const r = cast(px, py, zg); return r.k === 1 ? { k: 1, w: 1 / r.z, a: r.a, y: 0, p: 0 } : r.k === 0 ? { k: 0, w: 1 / r.z, a: 0, y: r.yaw, p: r.pit } : { k: 2, w: 1 / ZFAR, a: 0, y: 0, p: 0 }; }
let S0 = 0, TEX = null, SKY = null, FRC = 0;
const unwrap = (a, ref) => a - ref > Math.PI ? a - TAU : ref - a > Math.PI ? a + TAU : a;
function block(x0, y0, sz, A, B2, C, D) {
  const k = A.k;
  if (k === B2.k && k === C.k && k === D.k) {
    if (k === 2) { for (let yy = 0; yy < sz; yy++) { const row = (y0 + yy) * W + x0; U32.fill(FRC, row, row + sz); ZB.fill(ZFAR, row, row + sz); } return; }
    if (k === 0) return fillSky(x0, y0, sz, A, B2, C, D);
    const b = unwrap(B2.a, A.a), c = unwrap(C.a, A.a), d = unwrap(D.a, A.a);
    const wmin = Math.min(A.w, B2.w, C.w, D.w), wmax = Math.max(A.w, B2.w, C.w, D.w);
    if (wmax / wmin < 1.5 && Math.max(Math.abs(b - A.a), Math.abs(c - A.a), Math.abs(d - A.a)) < 0.9) return fillWall(x0, y0, sz, A.w, B2.w, C.w, D.w, A.a, b, c, d);
  }
  if (sz <= 2) {
    for (let yy = 0; yy < sz; yy++) for (let xx = 0; xx < sz; xx++) {
      const px = x0 + xx, py = y0 + yy, o = py * W + px, zg = 1 / (A.k === 1 ? A.w : D.k === 1 ? D.w : B2.k === 1 ? B2.w : C.w);
      const r = cast(px, py, zg);
      if (r.k === 1) shadeWall(o, r.z, r.a, S0, TEX, TW / TAU, BAYER[((py & 3) << 2) | (px & 3)]);
      else if (r.k === 0) skyDot(o, r.yaw, r.pit);
      else { U32[o] = FRC; ZB[o] = ZFAR; }
    }
    return;
  }
  const h = sz >> 1, zg = 1 / Math.max(A.w, B2.w, C.w, D.w);
  const T2 = rc(x0 + h, y0, zg), L2 = rc(x0, y0 + h, zg), M = rc(x0 + h, y0 + h, zg), R2 = rc(x0 + sz, y0 + h, zg), Bt = rc(x0 + h, y0 + sz, zg);
  block(x0, y0, h, A, T2, L2, M); block(x0 + h, y0, h, T2, B2, M, R2);
  block(x0, y0 + h, h, L2, M, C, Bt); block(x0 + h, y0 + h, h, M, R2, Bt, D);
}
function skyDot(o, yw, pt) {
  const SKW = SKY.w, SKH = SKY.h;
  let sx = ((yw / TAU) * SKW) | 0; sx = ((sx % SKW) + SKW) % SKW;
  let sy = ((0.5 - pt / Math.PI) * SKH) | 0; if (sy < 0) sy = 0; else if (sy >= SKH) sy = SKH - 1;
  U32[o] = SKY.d[sy * SKW + sx]; ZB[o] = 1e9;
}
function fillSky(x0, y0, sz, A, B2, C, D) {
  const yb = unwrap(B2.y, A.y), yc = unwrap(C.y, A.y), yd = unwrap(D.y, A.y);
  for (let yy = 0; yy < sz; yy++) {
    const qy = yy / sz, row = (y0 + yy) * W;
    const yl = A.y + (yc - A.y) * qy, yr = yb + (yd - yb) * qy, pl = A.p + (C.p - A.p) * qy, pr = B2.p + (D.p - B2.p) * qy;
    for (let xx = 0; xx < sz; xx++) { const qx = xx / sz; skyDot(row + x0 + xx, yl + (yr - yl) * qx, pl + (pr - pl) * qx); }
  }
}
function fillWall(x0, y0, sz, w00, w10, w01, w11, a00, a10, a01, a11) {
  const tex = TEX, s0 = S0, ANG = TW / TAU;
  const zmin = 1 / Math.max(w00, w10, w01, w11), zmx = 1 / Math.min(w00, w10, w01, w11);
  const lp = Math.min(lipZ(zmin), lipZ(zmx)), amx = Math.max(Math.abs(a00), Math.abs(a10), Math.abs(a01), Math.abs(a11));
  const nearLip = lp < 3.1 && lp - amx < 0.3;
  for (let yy = 0; yy < sz; yy++) {
    const qy = yy / sz, row = (y0 + yy) * W;
    const wl = w00 + (w01 - w00) * qy, wr = w10 + (w11 - w10) * qy, al = a00 + (a01 - a00) * qy, ar = a10 + (a11 - a10) * qy;
    const by4 = ((y0 + yy) & 3) << 2, dw = (wr - wl) / sz, da = (ar - al) / sz;
    let w = wl, a = al;
    if (nearLip) { for (let xx = 0; xx < sz; xx++, w += dw, a += da) shadeWall(row + x0 + xx, 1 / w, a, s0, tex, ANG, BAYER[by4 | ((x0 + xx) & 3)]); continue; }
    for (let xx = 0; xx < sz; xx++, w += dw, a += da) {
      const z = 1 / w, o = row + x0 + xx;
      let zi = (z * 10) | 0; if (zi > 1023) zi = 1023;
      let f = (FOGLUT[zi] * 31 + BAYER[by4 | ((x0 + xx) & 3)]) | 0; if (f > 31) f = 31;
      const tu = (((a * ANG) | 0) + 256) & 511, tv = (((s0 + z) * 16) | 0) & 255;
      U32[o] = PALF[(f << 6) | tex[(tv << 9) | tu]]; ZB[o] = z;
    }
  }
}
// one dot of the wall: z (depth), a (angle round the pipe)
function shadeWall(o, z, a, s0, tex, ANG, dith) {
  const lip = lipZ(z), m = lip - (a < 0 ? -a : a);
  let zi = (z * 10) | 0; if (zi > 1023) zi = 1023; const fz = FOGLUT[zi];
  let f = (fz * (FOGN - 1) + dith) | 0; if (f > FOGN - 1) f = FOGN - 1;
  let tu = ((a * ANG) | 0) + (TW >> 1); tu &= TW - 1;
  const tv = (((s0 + z) * TVK) | 0) & (TH - 1);
  let c = tex[tv * TW + tu];
  if (lip < 3.1 && m < 0.16) {   // the foam at the lip: a ragged white band, ragged by where along the wave it is
    const rag = 0.05 + 0.05 * Math.sin((s0 + z) * 3.1 + a * 7) + 0.03 * Math.sin((s0 + z) * 11.7);
    if (m < rag) c = 28 + ((m < rag * 0.5) ? 3 : (tv & 1) ? 2 : 1);
    else if (m < rag + 0.05) c = 15;
  }
  U32[o] = PALF[(f << 6) | c]; ZB[o] = z;
}

/* ---------------- projection (for everything drawn over the wave) ---------------- */
// a point given as (z ahead of the camera along the course, x, y across the pipe from its axis there) → the camera's
// frame → the screen. out = [sx, sy, depth (camera z), scale (dots per unit)]
const PJ = [0, 0, 0, 0];
function toCam(z, x, y, out) {
  const X = T.bz(B, B.X, z) + x - V.ox, Y = T.bz(B, B.Y, z) + y - V.oy, Z = z;
  const x1 = X * cr + Y * sr, y1 = -X * sr + Y * cr;
  const yc = y1 * cp + Z * sp, zc = -y1 * sp + Z * cp;
  out[0] = x1; out[1] = yc; out[2] = zc; return out;
}
function project(z, x, y, out) {
  out = out || PJ; toCam(z, x, y, out);
  const zc = out[2]; if (zc < 0.05) { out[3] = 0; return out; }
  const k = V.f / zc; out[0] = V.cx + out[0] * k; out[1] = V.cy - out[1] * k; out[3] = k; return out;
}
// a direction of the pipe's frame in the camera's (no translation)
function dirCam(x, y, z, out) {
  const x1 = x * cr + y * sr, y1 = -x * sr + y * cr;
  out = out || [0, 0, 0]; out[0] = x1; out[1] = y1 * cp + z * sp; out[2] = -y1 * sp + z * cp; return out;
}
// the frame of a thing standing on the wall at angle a, z ahead (radius r: 1 on the wall, less is off it toward the
// axis), turned by yaw about the wall's normal: { m (model → camera), p (camera frame) } for actor.js
function wallFrame(z, a, r, yaw, k) {
  const p = toCam(z, Math.sin(a) * r, -Math.cos(a) * r, [0, 0, 0]);
  // the wall's own axes at that point (the heading of the pipe there turns its forward a little)
  const h = T.bz(B, B.H, z), pt = T.bz(B, B.P, z);
  const up = [-Math.sin(a), Math.cos(a), 0], fw0 = [Math.sin(h), Math.sin(pt), Math.cos(h)];
  // forward along the pipe, made square to up
  const d = fw0[0] * up[0] + fw0[1] * up[1]; let fw = [fw0[0] - up[0] * d, fw0[1] - up[1] * d, fw0[2]]; const fl = Math.hypot(fw[0], fw[1], fw[2]); fw = [fw[0] / fl, fw[1] / fl, fw[2] / fl];
  let rt = [up[1] * fw[2] - up[2] * fw[1], up[2] * fw[0] - up[0] * fw[2], up[0] * fw[1] - up[1] * fw[0]];
  // the yaw about up
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const f2 = [fw[0] * cy + rt[0] * sy, fw[1] * cy + rt[1] * sy, fw[2] * cy + rt[2] * sy], r2 = [rt[0] * cy - fw[0] * sy, rt[1] * cy - fw[1] * sy, rt[2] * cy - fw[2] * sy];
  const R2 = dirCam(...r2), U = dirCam(...up), Fw = dirCam(...f2);
  return { m: [R2[0], U[0], Fw[0], R2[1], U[1], Fw[1], R2[2], U[2], Fw[2]], p, k: k || 1 };
}
// the camera's frame from a point of the pipe at angle a and radius r (1 = on the wall) at z
function onWall(z, a, r, out) { return project(z, Math.sin(a) * r, -Math.cos(a) * r, out); }
// the screen roll of the pipe's "down" at angle a (for sprites standing on the wall)
const camRoll = () => V.roll;

/* ---------------- sprites over the wave (depth-tested) ---------------- */
// a sprite: { w, h, d: Uint32Array (0 = clear) }; drawn with its centre-bottom (ax, ay in its own dots) at sx, sy,
// scaled by k, at depth z; add: added light (glows: the colour is added, black is nothing)
function blit(spr, sx, sy, k, z, add, ax, ay, alpha) {
  const w = spr.w, h = spr.h, d = spr.d, dw = Math.max(1, Math.round(w * k)), dh = Math.max(1, Math.round(h * k));
  const x0 = Math.round(sx - (ax == null ? w / 2 : ax) * k), y0 = Math.round(sy - (ay == null ? h : ay) * k);
  const ix0 = Math.max(0, x0), iy0 = Math.max(0, y0), ix1 = Math.min(W, x0 + dw), iy1 = Math.min(H, y0 + dh);
  if (ix0 >= ix1 || iy0 >= iy1) return;
  const sxk = w / dw, syk = h / dh, al = alpha == null ? 1 : alpha;
  for (let y = iy0; y < iy1; y++) {
    const srow = (((y - y0) * syk) | 0) * w, row = y * W;
    for (let x = ix0; x < ix1; x++) {
      const o = row + x; if (ZB[o] < z) continue;
      const c = d[srow + (((x - x0) * sxk) | 0)]; if (!c) continue;
      if (add) {
        const b = U32[o];
        const r = (b & 255) + (c & 255) * al, g = ((b >>> 8) & 255) + ((c >>> 8) & 255) * al, bb = ((b >>> 16) & 255) + ((c >>> 16) & 255) * al;
        U32[o] = (255 << 24) | ((bb > 255 ? 255 : bb) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
      } else if (al < 1) {
        const b = U32[o];
        const r = (b & 255) + ((c & 255) - (b & 255)) * al, g = ((b >>> 8) & 255) + (((c >>> 8) & 255) - ((b >>> 8) & 255)) * al, bb = ((b >>> 16) & 255) + (((c >>> 16) & 255) - ((b >>> 16) & 255)) * al;
        U32[o] = (255 << 24) | ((bb | 0) << 16) | ((g | 0) << 8) | (r | 0);
      } else { U32[o] = c; ZB[o] = z; }
    }
  }
}
// a sprite from a canvas (once): its dots as 32-bit colours, 0 where clear
function sprite(c) { const g = c.getContext('2d'), d = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer.slice(0)); for (let i = 0; i < d.length; i++) if ((d[i] >>> 24) < 128) d[i] = 0; else d[i] |= 0xff000000; return { w: c.width, h: c.height, d }; }
// a soft round glow (additive), made at a size, colour hex
const GLOWS = {};
function glowSpr(r, hex) {
  const key = r + hex; if (GLOWS[key]) return GLOWS[key];
  const n = r * 2 + 1, d = new Uint32Array(n * n), [R, G2, Bc] = hexRGB(hex);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = Math.hypot(x - r, y - r) / r; if (q >= 1) continue;
    const k = Math.pow(1 - q, 2.2);
    d[y * n + x] = rgb(R * k, G2 * k, Bc * k) | 0; if (k < 0.02) d[y * n + x] = 0;
  }
  return (GLOWS[key] = { w: n, h: n, d });
}
// a line of light (added) from a to b in screen dots, depth z, width k dots, colour [r,g,b]
function beam(x0, y0, x1, y1, z0, z1, wd, c, al) {
  // stamped along the line at a step of about a third of its width (the light of each stamp scaled up to match)
  const r = wd * 0.5, st = Math.max(1, r * 0.6), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / st));
  al *= Math.hypot(x1 - x0, y1 - y0) / n || 1;
  for (let i = 0; i <= n; i++) {
    const q = i / n, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q, z = z0 + (z1 - z0) * q;
    for (let yy = Math.round(y - r); yy <= Math.round(y + r); yy++) {
      if (yy < 0 || yy >= H) continue;
      for (let xx = Math.round(x - r); xx <= Math.round(x + r); xx++) {
        if (xx < 0 || xx >= W) continue;
        const o = yy * W + xx; if (ZB[o] < z) continue;
        const b = U32[o], e = al * (1 - Math.min(1, Math.hypot(xx - x, yy - y) / (r + 0.5)));
        if (e <= 0) continue;
        const rr = (b & 255) + c[0] * e, gg = ((b >>> 8) & 255) + c[1] * e, bb = ((b >>> 16) & 255) + c[2] * e;
        U32[o] = (255 << 24) | ((bb > 255 ? 255 : bb | 0) << 16) | ((gg > 255 ? 255 : gg | 0) << 8) | (rr > 255 ? 255 : rr | 0);
      }
    }
  }
}

/* ---------------- the bloom ---------------- */
const BLW = W >> 2, BLH = H >> 2;
let bl1, bx1, bi1, bl2, bx2, bi2;
const BR = new Float32Array(BLW * BLH * 3), BT = new Float32Array(BLW * BLH * 3), BR2 = new Float32Array((BLW >> 1) * (BLH >> 1) * 3), BT2 = new Float32Array((BLW >> 1) * (BLH >> 1) * 3);
const LT = new Float32Array(256); for (let i = 0; i < 256; i++) LT[i] = i < 170 ? 0 : ((i - 170) / 85) ** 1.7;
function blur(a, tmp, w, h) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3; for (let c = 0; c < 3; c++) tmp[o + c] = (a[o + c] * 2 + (x > 0 ? a[o - 3 + c] : 0) + (x < w - 1 ? a[o + 3 + c] : 0)) * 0.25; }
  const r = w * 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3; for (let c = 0; c < 3; c++) a[o + c] = (tmp[o + c] * 2 + (y > 0 ? tmp[o - r + c] : 0) + (y < h - 1 ? tmp[o + r + c] : 0)) * 0.25; }
}
function bloom(g, k) {
  if (!k) return;
  for (let by = 0; by < BLH; by++) for (let bx = 0; bx < BLW; bx++) {
    let r = 0, gg = 0, b = 0;
    for (let j = 0; j < 4; j++) {
      const ix = (by * 4 + (j >> 1) * 2 + 1) * W + bx * 4 + (j & 1) * 2 + 1, v = U32[ix];
      const R = v & 255, G2 = (v >>> 8) & 255, Bc = (v >>> 16) & 255, mx = R > G2 ? (R > Bc ? R : Bc) : (G2 > Bc ? G2 : Bc), mn = R < G2 ? (R < Bc ? R : Bc) : (G2 < Bc ? G2 : Bc);
      const e = LT[mx] * (0.3 + 0.7 * (mx - mn) / (mx + 1)) * (ID[ix] ? 0.25 : 1);   // the people glow far less than the light
      r += R * e; gg += G2 * e; b += Bc * e;
    }
    const o = (by * BLW + bx) * 3; BR[o] = r * 0.25; BR[o + 1] = gg * 0.25; BR[o + 2] = b * 0.25;
  }
  const w2 = BLW >> 1, h2 = BLH >> 1;
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
    const o = (y * w2 + x) * 3, a = ((y * 2) * BLW + x * 2) * 3, c = a + BLW * 3;
    for (let ch = 0; ch < 3; ch++) BR2[o + ch] = (BR[a + ch] + BR[a + 3 + ch] + BR[c + ch] + BR[c + 3 + ch]) * 0.25;
  }
  blur(BR, BT, BLW, BLH); blur(BR, BT, BLW, BLH);
  blur(BR2, BT2, w2, h2); blur(BR2, BT2, w2, h2); blur(BR2, BT2, w2, h2);
  const d1 = bi1.data, d2 = bi2.data;
  for (let i = 0, j = 0; i < BLW * BLH; i++, j += 3) { d1[i * 4] = Math.min(255, BR[j] * 1.3 * k); d1[i * 4 + 1] = Math.min(255, BR[j + 1] * 1.3 * k); d1[i * 4 + 2] = Math.min(255, BR[j + 2] * 1.3 * k); d1[i * 4 + 3] = 255; }
  for (let i = 0, j = 0; i < w2 * h2; i++, j += 3) { d2[i * 4] = Math.min(255, BR2[j] * 1.6 * k); d2[i * 4 + 1] = Math.min(255, BR2[j + 1] * 1.6 * k); d2[i * 4 + 2] = Math.min(255, BR2[j + 2] * 1.6 * k); d2[i * 4 + 3] = 255; }
  bx1.putImageData(bi1, 0, 0); bx2.putImageData(bi2, 0, 0);
  const op = g.globalCompositeOperation, sm = g.imageSmoothingEnabled;
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
  g.drawImage(bl1, 0, 0, W, H); g.drawImage(bl2, 0, 0, W, H);
  g.globalCompositeOperation = op; g.imageSmoothingEnabled = sm;
}
// the finished picture onto the game's screen
function present(g, bk) { cx2.putImageData(img, 0, 0); g.drawImage(cvs, 0, 0); bloom(g, bk); }

window.MeteorRender = {
  W, H, init, look, begin, pipe, project, onWall, toCam, dirCam, wallFrame, blit, sprite, glowSpr, beam, present, rgb, hexRGB, mix, camRoll,
  get U32() { return U32; }, get ZB() { return ZB; }, get ID() { return ID; }, get V() { return V; }, get B() { return B; }, get LK() { return LK; },
};
})();
