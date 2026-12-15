/* IRON ZEPPELIN — the Black Squall's machines as little solid models, baked into pixel art (こあ2 2026-12-15「敵キャラはもっと
   大幅にテコ入れしてほしい。AAAクオリティを目指して」). claude/bitbox-zeppelin-spec.md §4.
   Each machine is a handful of solids (ellipsoids, boxes, cylinders) with a paint on each. A sprite is made by casting one ray a
   pixel through the model, lighting the surface from the upper left (with the shadows the parts throw on each other), and
   quantising the light into the paint's few palette colours; then a dark outline round the outside and a darker line where one
   part stands in front of another. Because the model turns and not the picture, a plane in a loop keeps its light on top, a
   banking plane shows the top of its wings, the propellers and the rotor really turn. Sprites are baked when first asked for
   (a fraction of a millisecond each) and kept.
   Model space: x forward (the nose), y up, z toward the viewer; one unit = one pixel. */
(function () {
'use strict';

// the paints: palette characters from dark to light
const RAMP = {
  red: ['r', 'q', 'p'], redD: ['1', 'r', 'q', 'p'], steel: ['1', '2', '3', '4', '5'], navy: ['1', '2', '3', '4'],
  iron: ['1', '9', '8', '6'], silver: ['9', '8', '6', '7'], cream: ['F', 'E', 'D', '7'], tan: ['f', 'F', 'E', 'D'],
  leather: ['f', 'e', 'd', 'c'], brass: ['e', 'd', 'n', 'm', 'l'], gold: ['d', 'n', 'm', 'l'], green: ['k', 'j', 'i', 'h', 'g'],
  olive: ['k', 'j', 'F', 'E'], glass: ['A', 'z', 'y', 'x', '7'], wood: ['f', 'e', 'd', 'c'], skin: ['e', 'd', 'c', 'b'],
  white: ['9', '8', '6', '7'], black: ['1', '2', '3'], canvas: ['9', '8', 'E', 'D'], rubber: ['1', '1', '2'], sand: ['f', 'F', 'E', 'D', 'a'],
  // lit from inside: the same colour whatever the light
  lamp: ['m'], lampHi: ['l'], fire: ['n'], glowR: ['p'], dark: ['1'], hole: ['1'],
};
const GLOW = { lamp: 1, lampHi: 1, fire: 1, glowR: 1, dark: 1, hole: 1 };
const METAL = { iron: 1, silver: 1, steel: 1, navy: 1, brass: 1, gold: 1, glass: 1 };
const GLOSS = { red: 's', green: 'g', navy: '5', black: '4', redD: 'p' };   // glossy paints: the shine is a colour above the ramp
const DITH = {};   // big smooth paints: a 2×2 checker where two colours meet

/* ---- little vector/matrix helpers (3×3 as 9 numbers, row-major) ---- */
const mul = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; };
const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const app = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const appT = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const euler = r => r ? mul(rz(r[2] || 0), mul(ry(r[1] || 0), rx(r[0] || 0))) : I3;

/* ---- the solids. A part: { t: 'ell'|'box'|'cyl', c: centre, r: radii / half sizes (cyl: [half length along x, ry, rz]),
   rot: [about x, about y, about z], m: paint name or fn(p, n, part) → paint name or [paint, shift], ghost: drawn as a
   see-through blur (a spinning disc), glow: unlit } ---- */
function prep(parts) { for (const q of parts) { q.R = euler(q.rot); if (q.t === 'cyl' && !q.r[2]) q.r[2] = q.r[1]; } return parts; }
// hit of the ray o + t·d (part space) with a part: returns t and the normal in part space, or null
function hit(q, o, d) {
  const c = q.c, R = q.R, r = q.r;
  const lo = appT(R, [o[0] - c[0], o[1] - c[1], o[2] - c[2]]), ld = appT(R, d);
  if (q.t === 'ell') {
    const ox = lo[0] / r[0], oy = lo[1] / r[1], oz = lo[2] / r[2], dx = ld[0] / r[0], dy = ld[1] / r[1], dz = ld[2] / r[2];
    const A = dx * dx + dy * dy + dz * dz, B = ox * dx + oy * dy + oz * dz, C = ox * ox + oy * oy + oz * oz - 1, D = B * B - A * C;
    if (D < 0) return null; const t = (-B - Math.sqrt(D)) / A; if (t < 0) return null;
    const px = lo[0] + ld[0] * t, py = lo[1] + ld[1] * t, pz = lo[2] + ld[2] * t;
    return { t, n: app(R, norm([px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])])), l: [px, py, pz] };
  }
  if (q.t === 'box') {
    let tn = -1e9, tf = 1e9, ax = 0, sg = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ld[i]) < 1e-9) { if (Math.abs(lo[i]) > r[i]) return null; continue; }
      let t1 = (-r[i] - lo[i]) / ld[i], t2 = (r[i] - lo[i]) / ld[i], s = -1; if (t1 > t2) { const k = t1; t1 = t2; t2 = k; s = 1; }
      if (t1 > tn) { tn = t1; ax = i; sg = s; } if (t2 < tf) tf = t2; if (tn > tf) return null;
    }
    if (tn < 0) return null; const n = [0, 0, 0]; n[ax] = sg;
    return { t: tn, n: app(R, n), l: [lo[0] + ld[0] * tn, lo[1] + ld[1] * tn, lo[2] + ld[2] * tn] };
  }
  // cylinder along x with an elliptic section, capped
  const oy = lo[1] / r[1], oz = lo[2] / r[2], dy = ld[1] / r[1], dz = ld[2] / r[2];
  let best = null;
  const A = dy * dy + dz * dz, B = oy * dy + oz * dz, C = oy * oy + oz * oz - 1;
  if (A > 1e-12) { const D = B * B - A * C; if (D >= 0) { const t = (-B - Math.sqrt(D)) / A, x = lo[0] + ld[0] * t; if (t >= 0 && Math.abs(x) <= r[0]) { const py = lo[1] + ld[1] * t, pz = lo[2] + ld[2] * t; best = { t, n: app(R, norm([0, py / (r[1] * r[1]), pz / (r[2] * r[2])])), l: [x, py, pz] }; } } }
  else if (C > 0) return null;
  if (Math.abs(ld[0]) > 1e-9) for (const s of [-1, 1]) { const t = (s * r[0] - lo[0]) / ld[0]; if (t < 0 || (best && t >= best.t)) continue; const py = lo[1] + ld[1] * t, pz = lo[2] + ld[2] * t; if ((py / r[1]) ** 2 + (pz / r[2]) ** 2 <= 1) best = { t, n: app(R, [s, 0, 0]), l: [s * r[0], py, pz] }; }
  return best;
}

// the same test, fast: only the distance along the ray (or -1), no allocation. ld: the ray's direction already in part space
function hitT(q, x, y, z, ld) {
  const c = q.c, R = q.R, r = q.r, ex = x - c[0], ey = y - c[1], ez = z - c[2];
  const lx = R[0] * ex + R[3] * ey + R[6] * ez, ly = R[1] * ex + R[4] * ey + R[7] * ez, lz = R[2] * ex + R[5] * ey + R[8] * ez;
  const dx = ld[0], dy = ld[1], dz = ld[2];
  if (q.t === 'ell') {
    const ox = lx / r[0], oy = ly / r[1], oz = lz / r[2], ux = dx / r[0], uy = dy / r[1], uz = dz / r[2];
    const A = ux * ux + uy * uy + uz * uz, B = ox * ux + oy * uy + oz * uz, C = ox * ox + oy * oy + oz * oz - 1, D = B * B - A * C;
    if (D < 0) return -1; const t = (-B - Math.sqrt(D)) / A; return t < 0 ? -1 : t;
  }
  if (q.t === 'box') {
    let tn = -1e9, tf = 1e9;
    const L = [lx, ly, lz], Dd = [dx, dy, dz];
    for (let i = 0; i < 3; i++) {
      const o = i === 0 ? lx : i === 1 ? ly : lz, d = i === 0 ? dx : i === 1 ? dy : dz, h = r[i];
      if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return -1; continue; }
      let t1 = (-h - o) / d, t2 = (h - o) / d; if (t1 > t2) { const k = t1; t1 = t2; t2 = k; }
      if (t1 > tn) tn = t1; if (t2 < tf) tf = t2; if (tn > tf) return -1;
    }
    return tn < 0 ? -1 : tn;
  }
  const oy = ly / r[1], oz = lz / r[2], uy = dy / r[1], uz = dz / r[2];
  let best = -1;
  const A = uy * uy + uz * uz, B = oy * uy + oz * uz, C = oy * oy + oz * oz - 1;
  if (A > 1e-12) { const D = B * B - A * C; if (D >= 0) { const t = (-B - Math.sqrt(D)) / A; if (t >= 0 && Math.abs(lx + dx * t) <= r[0]) best = t; } }
  else if (C > 0) return -1;
  if (Math.abs(dx) > 1e-9) for (let s = -1; s <= 1; s += 2) { const t = (s * r[0] - lx) / dx; if (t < 0 || (best >= 0 && t >= best)) continue; const py = (ly + dy * t) / r[1], pz = (lz + dz * t) / r[2]; if (py * py + pz * pz <= 1) best = t; }
  return best;
}

/* ---- baking ---- */
const LIGHT = norm([-0.5, 0.8, 0.55]);
const BAYER = [0, 2, 3, 1];
// o: { th: travel angle (radians, y up), roll, flip, tilt, yaw, fr: frame, flash }
function bake(model, o) {
  const parts = o.layer === 'o' ? model.over(o.fr || 0, o) : model.parts(o.fr || 0, o), tilt = o.tilt != null ? o.tilt : model.tilt != null ? model.tilt : 0.2, yaw = o.yaw != null ? o.yaw : model.yaw || 0;
  prep(parts);
  // model → world: tilt the view down onto it, mirror it if it flies left, turn it along its path, roll it, yaw it
  let M = mul(rz(o.th || 0), mul(rx(o.roll || 0), ry(yaw)));
  if (o.flip) M = mul([-1, 0, 0, 0, 1, 0, 0, 0, 1], M);
  M = mul(rx(tilt), M);
  const Lm = appT(M, LIGHT), V = appT(M, [0, 0, 1]), d = appT(M, [0, 0, -1]);
  const sc = model.scale || 1, S = Math.ceil(model.size * sc), W = S * 2 + 4, H = W, cx = W >> 1, cy = H >> 1, SS = 3;
  const col = new Array(W * H).fill(null), dep = new Float32Array(W * H).fill(1e9), pid = new Int16Array(W * H).fill(-1);
  for (const q of parts) q.br = q.t === 'ell' ? Math.max(q.r[0], q.r[1], q.r[2]) : Math.hypot(q.r[0], q.r[1], q.r[2]);
  const solid = parts.filter(q => !q.ghost), ghosts = parts.filter(q => q.ghost);
  // the ray misses a part's bounding sphere: skip it (d is a unit vector)
  const near = (q, o0) => { const ex = q.c[0] - o0[0], ey = q.c[1] - o0[1], ez = q.c[2] - o0[2], dt = ex * d[0] + ey * d[1] + ez * d[2]; return ex * ex + ey * ey + ez * ez - dt * dt <= q.br * q.br; };
  for (const q of parts) { q.ld = appT(q.R, d); q.ll = appT(q.R, Lm); }
  const shadowed = (p, self) => { for (const q of solid) { if (q === self || q.noShadow) continue; const ex = q.c[0] - p[0], ey = q.c[1] - p[1], ez = q.c[2] - p[2], dt = ex * Lm[0] + ey * Lm[1] + ez * Lm[2]; if (dt < -q.br || ex * ex + ey * ey + ez * ez - dt * dt > q.br * q.br) continue; if (hitT(q, p[0], p[1], p[2], q.ll) > 0.6) return true; } return false; };
  // one ray: the colour, depth and part it lands on
  const shade = (o0, x, y) => {
    let bt = 1e9, bq = null, bi = -1;
    const cand = tiles[(y >> 2) * TW + (x >> 2)]; if (!cand.length) return null;
    for (const i of cand) { const q = solid[i]; if (!near(q, o0)) continue; const t = hitT(q, o0[0], o0[1], o0[2], q.ld); if (t >= 0 && t < bt) { bt = t; bq = q; bi = i; } }
    if (!bq) return null;
    const best = hit(bq, o0, d); if (!best) return null;
    const p = [o0[0] + d[0] * best.t, o0[1] + d[1] * best.t, o0[2] + d[2] * best.t];
    let m = typeof bq.m === 'function' ? bq.m(best.l, best.n, p) : bq.m, shift = 0;
    if (Array.isArray(m)) { shift = m[1]; m = m[0]; }
    const rp = RAMP[m] || RAMP.iron; let c;
    if (GLOW[m]) c = rp[0];
    else {
      const n = best.n, nl = n[0] * Lm[0] + n[1] * Lm[1] + n[2] * Lm[2];
      let s = 0.16 + 0.84 * Math.max(0, nl);
      if (nl > 0 && !bq.noRecv && shadowed([p[0] + n[0] * 0.4, p[1] + n[1] * 0.4, p[2] + n[2] * 0.4], bq)) s = 0.16 + 0.2 * Math.max(0, nl);
      // a shine on metal, glass and gloss paint where the light bounces straight back
      if (METAL[m] || GLOSS[m]) { const rr = 2 * nl, sp = (n[0] * rr - Lm[0]) * V[0] + (n[1] * rr - Lm[1]) * V[1] + (n[2] * rr - Lm[2]) * V[2]; if (sp > (METAL[m] ? 0.93 : 0.975) && nl > 0.3) s = 9; }
      if (n[1] * M[4] < -0.5 && s < 0.3) s += 0.08;
      const L = rp.length; let v = (s === 9 ? 1 : s) * L + shift;
      if (DITH[m]) { const fr = v - Math.floor(v); if (fr > 0.35 && fr < 0.65) v = Math.floor(v) + (BAYER[(x & 1) + (y & 1) * 2] >= 2 ? 1 : 0); }
      c = s === 9 && GLOSS[m] ? GLOSS[m] : rp[Math.max(0, Math.min(L - 1, Math.floor(v)))];
    }
    return { c, t: best.t, i: bi, thin: bq.thin };
  };
  // which parts can show in each 4×4 tile of the picture (from their bounding spheres), so a ray tests only those
  const TW = (W >> 2) + 1, TH = (H >> 2) + 1, tiles = []; for (let i = 0; i < TW * TH; i++) tiles.push([]);
  const gt = new Uint8Array(TW * TH);
  parts.forEach(q => { const i = solid.indexOf(q), w = app(M, q.c), px = w[0] * sc + cx, py = -w[1] * sc + cy, rr = q.br * sc + 1; for (let ty = Math.max(0, (py - rr) >> 2); ty <= Math.min(TH - 1, (py + rr) >> 2); ty++) for (let tx = Math.max(0, (px - rr) >> 2); tx <= Math.min(TW - 1, (px + rr) >> 2); tx++) { if (i >= 0) tiles[ty * TW + tx].push(i); else gt[ty * TW + tx] = 1; } });
  const cnt = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    const tk = (y >> 2) * TW + (x >> 2); if (!tiles[tk].length && !gt[tk]) continue;
    // 3×3 rays a pixel; the pixel takes the colour most of them saw (a thin part, a strut or a wire, wins with two)
    cnt.clear(); let n = 0, thinS = null, thinN = 0;
    for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) {
      const r = shade(appT(M, [(x - cx + (u + 0.5) / SS) / sc, -(y - cy + (v + 0.5) / SS) / sc, 200]), x, y); if (!r) continue; n++;
      const e = cnt.get(r.c); if (e) { e.n++; if (r.t < e.r.t) e.r = r; } else cnt.set(r.c, { n: 1, r });
      if (r.thin) { thinN++; if (!thinS || r.t < thinS.t) thinS = r; }
    }
    let pick = null;
    if (thinN >= 2) pick = thinS;
    else if (n >= 4) { let bn = -1; for (const e of cnt.values()) if (e.n > bn || (e.n === bn && e.r.t < pick.t)) { bn = e.n; pick = e.r; } }
    if (pick) { col[k] = pick.c; dep[k] = pick.t; pid[k] = pick.i; }
    // a spinning propeller or rotor: a see-through disc over whatever is behind
    if (gt[tk]) {
      const o0 = appT(M, [(x - cx + 0.5) / sc, -(y - cy + 0.5) / sc, 200]);
      let g = null; for (const q of ghosts) { const h = hit(q, o0, d); if (h && (!pick || h.t < pick.t) && (!g || h.t < g.t)) g = { h, q }; }
      if (g && (g.q.ghost === 3 ? ((x + 2 * y + (o.fr || 0)) & 3) === 0 : ((x + y + (o.fr || 0)) & 1) || g.q.ghost === 2)) { const rp = RAMP[g.q.m] || RAMP.silver; col[k] = rp[(x * 3 + y + (o.fr || 0)) % 3 === 0 ? rp.length - 1 : rp.length - 2]; dep[k] = g.h.t; pid[k] = 900; }
    }
  }
  // a darker line where one part stands well in front of another, then the outline round the outside
  const out = col.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; if (!col[k]) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx;
      if (col[j] && pid[j] !== pid[k] && dep[k] > dep[j] + 2.2 && pid[j] !== 900) { out[k] = '1'; break; }
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; if (col[k]) continue;
    if ((x > 0 && col[k - 1] && pid[k - 1] !== 900) || (x < W - 1 && col[k + 1] && pid[k + 1] !== 900) || (y > 0 && col[k - W] && pid[k - W] !== 900) || (y < H - 1 && col[k + W] && pid[k + W] !== 900)) out[k] = '1';
  }
  if (o.flash) for (let k = 0; k < out.length; k++) if (out[k] && out[k] !== '1') out[k] = pid[k] === 900 ? '6' : '7';
  const cvs = BB.cv(W, H), g = cvs.getContext('2d'), im = g.createImageData(W, H), dd = im.data;
  for (let k = 0; k < out.length; k++) { const c = out[k]; if (!c) continue; const rgb = BB.RGB[c]; dd[k * 4] = rgb[0]; dd[k * 4 + 1] = rgb[1]; dd[k * 4 + 2] = rgb[2]; dd[k * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  return { cv: cvs, ox: cx, oy: cy };
}

const MODELS = {}, CACHE = new Map();
// baking is spread out: each frame bakes at most one new sprite, or a few small ones within BUDGET ms; past that a sprite not baked yet is stood in for by the
// nearest angle already baked (the next frames catch up). The stage card bakes the usual poses ahead (warm).
const BUDGET = 6; let spent = 0;
function tick() { spent = 0; }
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function flashOf(s) {
  // the hit flash: everything but the outline goes white (made from the baked sprite, not baked again)
  const c = BB.cv(s.cv.width, s.cv.height), g = c.getContext('2d'); g.drawImage(s.cv, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), dd = im.data, o = BB.RGB['1'];
  for (let k = 0; k < dd.length; k += 4) if (dd[k + 3] && !(dd[k] === o[0] && dd[k + 1] === o[1] && dd[k + 2] === o[2])) { dd[k] = 255; dd[k + 1] = 255; dd[k + 2] = 255; }
  g.putImageData(im, 0, 0); return { cv: c, ox: s.ox, oy: s.oy };
}
function keyOf(name, ti, ri, flip, fr, v, layer) { return name + '|' + layer + '|' + ti + '|' + ri + '|' + (flip ? 1 : 0) + '|' + fr + '|' + (v || 0); }
// one layer ('b' the body, 'o' the moving part over it) at snapped angles
function layer(name, md, ti, ri, o, fr, ly, force) {
  const ts = md.steps || 48, key = keyOf(name, ti, ri, o.flip, fr, o.v, ly);
  let s = CACHE.get(key); if (s) return s;
  if (!force && spent > 0 && spent + (md.ms || 8) > BUDGET) {
    // stand in with a neighbour that is ready
    for (let k = 1; k < ts / 2; k++) for (const tj of [(ti + k) % ts, (ti - k + ts) % ts]) { const q = CACHE.get(keyOf(name, tj, ri, o.flip, fr, o.v, ly)) || CACHE.get(keyOf(name, tj, 0, o.flip, fr, o.v, ly)); if (q) return q; }
    for (const q of CACHE.keys()) if (q.startsWith(name + '|' + ly + '|')) return CACHE.get(q);
  }
  const t0 = now();
  s = bake(md, { th: ti / ts * Math.PI * 2, roll: ri * 0.25, flip: o.flip, fr, v: o.v, tilt: o.tilt, layer: ly });
  const dt = now() - t0; spent += dt; if (ly === 'b') md.ms = md.ms ? md.ms * 0.7 + dt * 0.3 : dt; CACHE.set(key, s); return s;
}
function snap(md, o) { const ts = md.steps || 48, th = o.th || 0; return [((Math.round(th / (Math.PI * 2) * ts) % ts) + ts) % ts, Math.round((o.roll || 0) / 0.25)]; }
function get(name, o, force) {
  const md = MODELS[name], [ti, ri] = snap(md, o);
  let s = layer(name, md, ti, ri, o, (o.fr || 0) % (md.frames || 1), 'b', force);
  if (o.flash) { const k = keyOf(name, ti, ri, o.flip, (o.fr || 0) % (md.frames || 1), o.v, 'f'); let f = CACHE.get(k); if (!f) { f = flashOf(s); CACHE.set(k, f); } s = f; }
  return s;
}
function over(name, o, force) { const md = MODELS[name]; if (!md.over) return null; const [ti, ri] = snap(md, o); return layer(name, md, ti, ri, o, (o.of || 0) % (md.oframes || 1), 'o', force); }
// draw centred at (x, y) on BB.D's canvas: the body, then its moving part
function draw(name, x, y, o) {
  o = o || {}; const s = get(name, o), g = BB.D.g; g.drawImage(s.cv, Math.round(x) - s.ox, Math.round(y) - s.oy);
  const ov = over(name, o); if (ov) g.drawImage(ov.cv, Math.round(x) - ov.ox, Math.round(y) - ov.oy);
  return s;
}
// bake ahead (the stage card): a list of [name, opts]; returns true when all are done
function warm(list, ms) { const t0 = now(); for (const [n, o] of list) { if (now() - t0 > ms) return false; get(n, o, true); over(n, o, true); } return true; }

/* ================= the machines ================= */
const disc2 = (a, b, r) => a * a + b * b < r * r;
const E = (c, r, m, x) => Object.assign({ t: 'ell', c, r, m }, x || {});
const Bx = (c, r, m, x) => Object.assign({ t: 'box', c, r, m }, x || {});
const Cy = (c, r, m, x) => Object.assign({ t: 'cyl', c, r, m }, x || {});

/* GNAT: the Black Squall's little biplane. Red with a black cowl, a white band and the squall's black-and-white roundel,
   red wings with roundels near the tips, a goggled pilot in a leather helmet, wire struts, a spinning two-blade prop */
MODELS.gnat = {
  steps: 32, size: 18, scale: 1.3, yaw: 0.15, oframes: 4,
  over: fr => [Bx([13.0, 0.2, 0], [0.35, 6.0, 0.8], 'wood', { rot: [fr * Math.PI / 4, 0, 0] }), Cy([13.1, 0.2, 0], [0.2, 6.2], 'silver', { ghost: 1 })],
  parts(fr) {
    const body = (l, n) => {
      if (l[0] < -6.2 && l[0] > -8) return 'white';
      if (n[2] > 0.35 && disc2(l[0] - 1, l[1] - 0.2, 2.2)) return disc2(l[0] - 1, l[1] - 0.2, 1.2) ? 'black' : 'white';
      if (Math.abs(((l[0] + 20) % 4) - 2) < 0.25) return ['red', -1];
      return 'red';
    };
    const wing = (l, n) => {
      if (n[1] > 0.5 || n[1] < -0.5) { const z = Math.abs(l[2]) - 9; if (disc2(l[0], z, 2.4)) return disc2(l[0], z, 1.3) ? 'black' : 'white'; if (Math.abs(((l[2] + 30) % 3) - 1.5) < 0.2) return ['red', -1]; if (l[0] > 2.2) return ['red', 1]; }
      return 'red';
    };
    return [
      E([1, 0, 0], [12, 3.1, 2.9], body),
      E([-7, 0.6, 0], [7, 2.2, 2.0], body),
      Cy([9.8, 0.2, 0], [2.2, 3.4], 'black', { m: (l, n) => n[0] > 0.7 ? (disc2(l[1], l[2], 1.6) ? 'iron' : 'black') : Math.abs(l[0]) > 1.5 ? 'iron' : 'black' }),
      E([12.6, 0.2, 0], [1.6, 1.2, 1.2], 'silver'),
      Bx([2.6, 6.2, 0], [3.0, 0.6, 13], wing),
      Bx([3.4, -2.6, 0], [2.7, 0.55, 11], wing),
      Bx([1.6, 1.8, 8.4], [0.3, 3.8, 0.3], 'iron', { thin: 1 }), Bx([4.8, 1.8, 8.4], [0.3, 3.8, 0.3], 'iron', { thin: 1 }),
      Bx([1.6, 1.8, -8.4], [0.3, 3.8, 0.3], 'iron', { thin: 1 }), Bx([4.8, 1.8, -8.4], [0.3, 3.8, 0.3], 'iron', { thin: 1 }),
      Bx([3.4, 4.4, 1.5], [0.25, 1.6, 0.25], 'iron', { thin: 1 }), Bx([3.4, 4.4, -1.5], [0.25, 1.6, 0.25], 'iron', { thin: 1 }),
      E([-2.4, 2.5, 0], [1.9, 0.8, 1.7], 'hole', { noShadow: 1 }),
      E([-2.6, 3.4, 0], [1.4, 1.5, 1.3], (l) => l[0] > 0.5 && l[1] > -0.2 && l[1] < 0.7 ? 'glass' : 'leather'),
      E([-4.0, 3.0, 0], [0.9, 0.5, 0.5], 'white'),
      Bx([-0.2, 3.3, 0], [0.15, 0.8, 1.4], 'glass', { rot: [0, 0, -0.4] }),
      Bx([-12.4, 3.6, 0], [2.2, 3.6, 0.35], (l) => l[0] < -0.5 ? (Math.abs(l[1] - 0.4) < 0.9 ? 'white' : 'black') : 'red', { rot: [0, 0, 0.15] }),
      Bx([-12.2, 0.8, 0], [2.0, 0.35, 5.4], wing),
      Cy([8.0, 3.4, 0.9], [2.4, 0.35], 'black', { thin: 1 }), Cy([8.0, 3.4, -0.9], [2.4, 0.35], 'black', { thin: 1 }),
      Bx([5.0, -4.6, 2.2], [0.3, 2.0, 0.3], 'iron', { rot: [0.3, 0, 0.2], thin: 1 }), Bx([5.0, -4.6, -2.2], [0.3, 2.0, 0.3], 'iron', { rot: [-0.3, 0, 0.2], thin: 1 }),
      E([5.4, -6.6, 2.9], [1.8, 1.8, 0.7], (l) => disc2(l[0], l[1], 0.7) ? 'silver' : 'rubber'), E([5.4, -6.6, -2.9], [1.8, 1.8, 0.7], (l) => disc2(l[0], l[1], 0.7) ? 'silver' : 'rubber'),
      Cy([6.6, -1.4, 2.9], [1.4, 0.5], 'iron'),
    ];
  },
};

const hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const prop = (x, y, z, r, a, m, n) => { const L = []; for (let k = 0; k < (n || 2); k++) L.push(Bx([x, y, z], [0.35, r, 0.8], m || 'wood', { rot: [a + k * Math.PI * 2 / (n || 2), 0, 0] })); L.push(Cy([x + 0.1, y, z], [0.2, r + 0.2], 'silver', { ghost: 1 })); return L; };

/* HORNET: a dive bomber. Green camouflage over a pale belly, a yellow band, a long glazed canopy with its frames, a radial
   engine, spatted wheels, dive brakes under the wing and the bomb on its crutch */
MODELS.hornet = {
  steps: 32, size: 21, scale: 1.25, yaw: 0.15, oframes: 4,
  over: fr => prop(15.6, 0, 0, 6.6, fr * Math.PI / 6, 'iron', 3),
  parts() {
    const skin = (l, n) => {
      if (n[1] < -0.35) return 'olive';
      if (l[0] < -4.5 && l[0] > -6.5) return 'gold';
      if (Math.sin(l[0] * 0.55 + l[2] * 0.9) + Math.sin(l[0] * 0.23 - l[1] * 0.7) > 0.9) return ['green', -1];
      if (Math.abs(((l[0] + 40) % 5) - 2.5) < 0.22) return ['green', -1];
      return 'green';
    };
    const wing = (l, n) => {
      if (n[1] < -0.5) return 'olive';
      const z = Math.abs(l[2]) - 10; if (disc2(l[0], z, 2.4)) return disc2(l[0], z, 1.3) ? 'black' : 'white';
      if (Math.abs(l[2]) > 13.6) return 'gold';
      if (Math.sin(l[2] * 0.6 + l[0]) > 0.6) return ['green', -1];
      return l[0] > 2.6 ? ['green', 1] : 'green';
    };
    const glass = (l) => Math.abs(((l[0] + 40) % 2.6) - 1.3) < 0.3 ? 'iron' : 'glass';
    return [
      E([1, 0, 0], [13.5, 3.3, 3.0], skin), E([-9, 0.5, 0], [8.5, 2.3, 2.1], skin),
      Cy([12.6, 0, 0], [2.4, 3.9], 'black', { m: (l, n) => n[0] > 0.7 ? (disc2(l[1], l[2], 1.5) ? 'silver' : ['iron', -1]) : Math.abs(l[0]) > 1.7 ? 'gold' : 'black' }),
      E([15.2, 0, 0], [1.4, 1.3, 1.3], 'silver'),
      E([-1.5, 2.9, 0], [6.5, 1.9, 1.7], glass),
      E([0.2, 3.3, 0], [1.1, 1.2, 1.0], 'leather', { noShadow: 1 }), E([-3.4, 3.2, 0], [1.1, 1.2, 1.0], 'leather', { noShadow: 1 }),
      Bx([2, -1.6, 0], [3.6, 0.6, 15], wing),
      Bx([2.6, -2.6, 9], [2.4, 0.9, 0.15], (l) => (Math.round(l[0] * 1.4) + Math.round(l[1] * 1.6)) & 1 ? 'iron' : 'dark', { thin: 1 }),
      Bx([2.6, -2.6, -9], [2.4, 0.9, 0.15], 'iron', { thin: 1 }),
      Bx([3.4, -4.2, 3.6], [0.35, 1.8, 0.35], 'iron', { thin: 1 }), Bx([3.4, -4.2, -3.6], [0.35, 1.8, 0.35], 'iron', { thin: 1 }),
      E([3.6, -6.2, 3.6], [2.4, 1.6, 1.0], skin), E([3.6, -6.2, -3.6], [2.4, 1.6, 1.0], skin),
      E([3.8, -7.6, 3.6], [1.2, 1.0, 0.6], 'rubber'), E([3.8, -7.6, -3.6], [1.2, 1.0, 0.6], 'rubber'),
      Cy([1.6, -5.2, 0], [3.4, 1.4], 'black', { m: (l) => Math.abs(l[0] - 1.5) < 0.4 ? 'gold' : 'black' }), E([5.0, -5.2, 0], [1.4, 1.4, 1.4], 'black'),
      Bx([-2.4, -5.2, 0], [0.8, 0.2, 2.2], 'iron'), Bx([-2.4, -5.2, 0], [0.8, 2.2, 0.2], 'iron'),
      Bx([-16.4, 3.6, 0], [2.4, 3.6, 0.4], (l) => l[0] < -0.6 && Math.abs(l[1] - 0.6) < 1 ? 'gold' : 'green', { rot: [0, 0, 0.18] }),
      Bx([-16.2, 0.8, 0], [2.2, 0.38, 6.4], wing),
      Cy([10.6, -1.8, 3.3], [1.6, 0.5], 'iron'),
    ];
  },
};

/* WHIRLIGIG: an autogyro gunship. A cream pod with a red nose band and a glazed nose with the pilot behind it, gun pods on
   stub wings, a tail boom with red fins, skids, a pusher prop, and the big rotor turning over it all */
MODELS.gyro = {
  size: 20, scale: 1.3, yaw: 0.2, oframes: 6, tilt: 0.26,
  over: fr => { const a = fr * Math.PI / 6; return [Bx([0, 9.6, 0], [15, 0.25, 1.1], 'iron', { rot: [0, a, 0] }), Bx([0, 9.6, 0], [15, 0.25, 1.1], 'iron', { rot: [0, a + Math.PI / 2, 0] }), E([0, 9.7, 0], [15.4, 0.2, 15.4], 'silver', { ghost: 3 }), ...prop(-9.6, 1.2, 0, 4.2, fr * Math.PI / 3, 'iron', 2)]; },
  parts() {
    const pod = (l, n) => { if (l[0] > 3.2 && l[0] < 4.6) return 'red'; if (l[0] < -4) return 'red'; if (n[2] > 0.4 && disc2(l[0] + 1.5, l[1] + 1.2, 1.5)) return disc2(l[0] + 1.5, l[1] + 1.2, 0.8) ? 'black' : 'white'; if (Math.abs(((l[0] + 40) % 3.4) - 1.7) < 0.2) return ['cream', -1]; return 'cream'; };
    return [
      E([0, 0, 0], [8, 5.2, 4.6], pod),
      E([5.6, 0.8, 0], [3.4, 3.6, 3.6], (l) => Math.abs(l[1]) < 0.3 || Math.abs(l[2]) < 0.3 ? 'iron' : 'glass'),
      E([3.2, 1.8, 0], [1.4, 1.5, 1.3], (l) => l[0] > 0.4 && l[1] > -0.2 && l[1] < 0.7 ? 'glass' : 'leather', { noShadow: 1 }),
      Cy([-9.5, 1.0, 0], [5.4, 1.1], 'iron'),
      E([-8.3, 1.2, 0], [2.0, 1.8, 1.8], 'iron'),
      Bx([-15.0, 3.0, 0], [1.9, 3.2, 0.35], (l) => Math.abs(l[1] - 0.3) < 0.8 ? 'white' : 'red', { rot: [0, 0, 0.15] }),
      Bx([-14.6, 1.0, 0], [1.6, 0.3, 4.4], 'red'),
      Bx([0, 6.6, 0], [0.7, 2.4, 0.7], 'iron', { thin: 1 }), Bx([1.6, 5.8, 0], [0.3, 1.8, 0.3], 'iron', { thin: 1, rot: [0, 0, 0.6] }),
      E([0, 9.0, 0], [1.4, 0.9, 1.4], 'silver'),
      Bx([1, -1.4, 0], [1.6, 0.4, 7], 'cream'),
      Cy([2.2, -1.6, 6.4], [3.2, 0.9], 'black', { m: (l, n) => n[0] > 0.7 ? 'dark' : Math.abs(l[0]) > 2.4 ? 'iron' : 'black' }), Cy([2.2, -1.6, -6.4], [3.2, 0.9], 'black'),
      Bx([2, -6.8, 3.2], [7, 0.45, 0.45], 'iron', { thin: 1 }), Bx([2, -6.8, -3.2], [7, 0.45, 0.45], 'iron', { thin: 1 }),
      Bx([-1.5, -5.6, 3.0], [0.3, 1.4, 0.3], 'iron', { thin: 1 }), Bx([4, -5.6, 3.0], [0.3, 1.4, 0.3], 'iron', { thin: 1 }),
      Bx([-1.5, -5.6, -3.0], [0.3, 1.4, 0.3], 'iron', { thin: 1 }), Bx([4, -5.6, -3.0], [0.3, 1.4, 0.3], 'iron', { thin: 1 }),
      Bx([8.6, -6.4, 3.2], [0.4, 0.8, 0.45], 'iron', { rot: [0, 0, 0.6] }), Bx([8.6, -6.4, -3.2], [0.4, 0.8, 0.45], 'iron', { rot: [0, 0, 0.6] }),
    ];
  },
};

/* KITE: a barrage balloon. Doped grey fabric in gores, a red band and the squall's roundel, three inflated fins, a riveted
   nose cap and the rigging that gathers to the cable */
MODELS.kite = {
  size: 17, scale: 1.25, yaw: 0.22, tilt: 0.22,
  parts() {
    const fab = (l, n) => { if (l[0] > 3 && l[0] < 4.6) return 'red'; if (n[2] > 0.4 && disc2(l[0] - 7, l[1] - 0.5, 2.4)) return disc2(l[0] - 7, l[1] - 0.5, 1.3) ? 'black' : 'white'; const g = Math.atan2(l[2], l[1]); if (Math.abs(((g * 5 / Math.PI + 20) % 1) - 0.5) < 0.07) return ['canvas', -1]; return 'canvas'; };
    const fin = (l) => Math.abs(l[0] + 1) < 0.5 ? ['canvas', -1] : l[0] < -2.6 ? 'red' : 'canvas';
    return [
      E([0, 0, 0], [13, 6.2, 6.2], fab),
      E([12.4, 0, 0], [1.6, 3.2, 3.2], (l) => (Math.round(Math.atan2(l[2], l[1]) * 3) & 1) ? 'iron' : 'silver'),
      E([-10.5, 5.6, 0], [5.2, 4.4, 1.0], fin, { rot: [0, 0, 0.2] }),
      E([-10.5, -3.4, 4.2], [5.2, 4.2, 1.0], fin, { rot: [0.85, 0, -0.1] }), E([-10.5, -3.4, -4.2], [5.2, 4.2, 1.0], fin, { rot: [-0.85, 0, -0.1] }),
      Bx([-2, -7.6, 0], [4, 0.2, 0.2], 'iron', { thin: 1 }),
      Bx([2.6, -7.2, 1.2], [0.2, 1.6, 0.2], 'iron', { thin: 1, rot: [0, 0, -0.9] }), Bx([-4, -7.2, 1.2], [0.2, 1.6, 0.2], 'iron', { thin: 1, rot: [0, 0, 0.9] }),
      E([0, -9.0, 0], [0.9, 0.9, 0.9], 'iron'),
    ];
  },
};
MODELS.mine = {
  size: 7, scale: 1.25, steps: 1, tilt: 0.3,
  parts(fr, o) {
    const L = [E([0, 0, 0], [4.2, 4.2, 4.2], (l, n) => (Math.abs(l[1]) < 0.4 ? 'iron' : Math.abs(((Math.atan2(l[2], l[0]) * 4 / Math.PI + 20) % 1) - 0.5) < 0.1 ? ['black', 1] : 'black'))];
    for (const [ax, ay] of [[0, 0], [0, 1.57], [0, -1.57], [1.57, 0], [-1.57, 0], [0, 3.14], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) { const dx = Math.cos(ay) * Math.cos(ax), dy = Math.sin(ay), dz = Math.cos(ay) * Math.sin(ax); L.push(Cy([dx * 4.6, dy * 4.6, dz * 4.6], [0.9, 0.5], 'brass', { rot: [0, -Math.asin(dz / Math.hypot(dx, dz) || 0) * (dx < 0 ? -1 : 1), Math.atan2(dy, Math.hypot(dx, dz))] })); }
    L.push(E([3.3, 1.2, 2.2], [0.9, 0.9, 0.9], o.v ? 'glowR' : 'redD'));
    return L;
  },
};

/* ROCKETEER: a trooper of the squall on a twin rocket pack. Brass helmet and goggles, a leather coat with a belt and a red
   scarf, a carbine forward, the two rockets on his back with flames that roar and flicker */
MODELS.rock = {
  size: 15, scale: 1.35, yaw: 0.3, steps: 1, oframes: 4, tilt: 0.15,
  over(fr) {
    const L = [];
    for (const z of [1.7, -1.7]) { const k = (fr + (z > 0 ? 0 : 2)) % 4, h = 2.6 + k * 0.7; L.push(E([-3.4, -4.6 - h, z], [1.0, h, 1.0], 'fire'), E([-3.4, -4.4 - h * 0.6, z], [0.7, h * 0.6, 0.7], 'lamp'), E([-3.4, -4.2 - h * 0.3, z], [0.45, h * 0.35, 0.45], 'lampHi')); }
    return L;
  },
  parts() {
    return [
      E([0, 0.8, 0], [2.8, 3.8, 2.5], (l) => Math.abs(l[1] + 1.0) < 0.45 ? (Math.abs(l[0] - 1.8) < 0.5 ? 'gold' : 'black') : Math.abs(l[0] - 2.1) < 0.25 && l[1] > -0.6 ? ['leather', -1] : 'leather'),
      E([0.4, 4.2, 0], [2.0, 0.9, 1.9], 'red'), E([-1.6, 3.6, 0.4], [1.6, 0.6, 0.7], 'red', { rot: [0, 0, 0.5] }),
      E([0.7, 6.6, 0], [2.4, 2.4, 2.3], (l) => l[0] > 0.7 && l[1] > -1.1 && l[1] < 0.5 ? (l[1] > -0.4 && l[0] > 1.5 ? 'glass' : 'skin') : 'brass'),
      Bx([0.9, 6.7, 0], [2.5, 0.42, 2.4], (l) => Math.abs(l[2]) < 2 && l[0] > 1.4 ? 'leather' : 'leather'),
      Cy([-3.4, 1.2, 1.7], [3.2, 1.0], (l) => Math.abs(l[0] - 1.4) < 0.3 ? 'gold' : 'silver', { rot: [0, 0, Math.PI / 2] }), Cy([-3.4, 1.2, -1.7], [3.2, 1.0], 'silver', { rot: [0, 0, Math.PI / 2] }),
      E([-3.4, 4.6, 1.7], [1.0, 1.3, 1.0], 'red'), E([-3.4, 4.6, -1.7], [1.0, 1.3, 1.0], 'red'),
      Cy([-3.4, -2.4, 1.7], [0.6, 0.75], 'iron', { rot: [0, 0, Math.PI / 2] }), Cy([-3.4, -2.4, -1.7], [0.6, 0.75], 'iron', { rot: [0, 0, Math.PI / 2] }),
      Bx([-2.0, 1.0, 0], [0.7, 2.4, 1.3], 'iron'),
      Bx([0.4, -4.0, 1.0], [1.1, 2.6, 1.0], (l) => l[1] < -1.6 ? 'black' : 'tan', { rot: [0, 0, -0.3] }), Bx([-0.6, -3.8, -1.0], [1.1, 2.6, 1.0], (l) => l[1] < -1.6 ? 'black' : 'tan', { rot: [0, 0, 0.35] }),
      Bx([2.0, 1.6, 2.0], [1.9, 0.75, 0.75], 'leather', { rot: [0, 0, -0.35] }),
      Bx([4.6, 1.0, 2.1], [3.0, 0.6, 0.55], (l) => l[0] < -1.4 ? 'wood' : 'black'), Bx([3.4, 0.0, 2.1], [0.45, 1.1, 0.45], 'black'),
      E([3.2, 1.0, 2.1], [0.75, 0.75, 0.75], 'skin'),
    ];
  },
};

/* FLAK GUN: a heavy gun in a ring of sandbags. A turntable, the red cradle and its shield, the gunner, ammunition boxes, and
   the long barrel with its muzzle brake (the barrel is the moving part: v = which way it points, of = the recoil) */
MODELS.flak = {
  size: 18, scale: 1.25, steps: 1, oframes: 3, tilt: 0.3, yaw: 0.12,
  over(fr, o) { const a = (o.v || 0) / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), L = 7 - fr * 1.3; return [Cy([c * L, 2.4 + s * L, 0], [6.4, 0.8], 'iron', { rot: [0, 0, a], m: (l) => Math.abs(l[0] + 3) < 0.4 ? 'gold' : 'iron' }), Cy([c * (L + 6.6), 2.4 + s * (L + 6.6), 0], [1.0, 1.2], 'black', { rot: [0, 0, a] }), Cy([c * 1.5, 2.4 + s * 1.5, 0], [2.2, 1.5], 'iron', { rot: [0, 0, a] })]; },
  parts() {
    const L = [];
    // two courses of sandbags round the front, each bag a little different, the upper course set between the lower
    for (let row = 0; row < 2; row++) for (let i = 0; i < 11 - row; i++) {
      const a = Math.PI * (1.04 + (i + row * 0.5) / 10 * 0.92), x = Math.cos(a) * 10.6, z = -Math.sin(a) * 6.4, sh = hsh(i, row) < 0.4 ? -1 : 0;
      L.push(E([x, -4.6 + row * 2.3, z], [2.3, 1.25, 1.55], (l) => Math.abs(l[0]) < 0.25 || Math.abs(l[0]) > 1.95 ? ['sand', -1] : ['sand', sh], { rot: [0, a + Math.PI / 2, (hsh(i, row + 5) - 0.5) * 0.3] }));
    }
    L.push(Cy([0, -3.6, 0], [0.9, 6.2, 6.2], 'iron', { rot: [0, 0, Math.PI / 2] }));
    L.push(Bx([0, -0.6, 0], [2.6, 2.4, 2.4], 'red'), Bx([0.4, 2.4, 0], [1.4, 1.4, 1.6], 'red'));
    L.push(Bx([2.6, 1.2, 0], [0.35, 3.4, 4.0], (l) => Math.abs(l[2]) < 1.0 && Math.abs(l[1] - 1.0) < 0.6 ? 'dark' : 'olive', { rot: [0, 0, 0.2] }));
    L.push(E([-2.2, 1.6, 2.4], [1.2, 1.9, 1.1], 'leather'), E([-2.0, 4.0, 2.4], [1.1, 1.1, 1.0], (l) => l[1] > 0.1 ? 'brass' : 'skin'));
    L.push(Bx([-7, -3.6, 3.2], [1.8, 1.0, 1.0], (l, n) => n[2] > 0.5 && Math.abs(l[0]) < 0.6 ? 'gold' : 'wood'), Bx([6.4, -3.6, 3.6], [1.6, 1.0, 1.0], 'wood'));
    return L;
  },
};

/* CORVETTE: the squall's armoured airship. A black riveted hull with a red stripe and lit ports, an iron nose and tail cone,
   red X-fins with a white chevron, a long gondola with a glazed bridge and lit windows, three gun blisters, a conning tower
   with its mast and pennant, a funnel, and two engine pods with their props (v: the lights' flicker) */
MODELS.corv = {
  size: 44, scale: 1, steps: 1, yaw: 0.14, tilt: 0.2, oframes: 3,
  over: fr => [...prop(-35.2, -5, 9.4, 5, fr * Math.PI / 3, 'iron', 3), ...prop(-35.2, -5, -9.4, 5, fr * Math.PI / 3 + 0.5, 'iron', 3)],
  parts(fr, o) {
    const hull = (l, n) => {
      if (Math.abs(l[1] + 1.2) < 0.9 && n[2] > -0.2) return 'red';
      if (Math.abs(l[1] - 2.6) < 0.6 && Math.abs(((l[0] + 60) % 5) - 2.5) < 0.6 && l[0] > -22 && l[0] < 22 && n[2] > 0.3) return ((Math.round(l[0] / 5) + (o.v || 0)) % 3) ? 'lamp' : 'lampHi';
      if (Math.abs(((l[0] + 60) % 6) - 3) < 0.28 || Math.abs(((Math.atan2(l[2], l[1]) * 6 / Math.PI + 20) % 1) - 0.5) < 0.05) return ['navy', -1];
      if (Math.abs(((l[0] + 61.5) % 6) - 3) < 0.35 && Math.abs(((Math.atan2(l[2], l[1]) * 12 / Math.PI + 20) % 1) - 0.5) < 0.12) return ['navy', 1];
      return 'navy';
    };
    const fin = (l) => Math.abs(l[0] + 0.5 * Math.abs(l[1] + l[2]) * 0 - 0) < 0.7 && Math.abs(Math.abs(l[1]) + Math.abs(l[2]) - 2.6) < 1.1 ? 'white' : 'red';
    const gond = (l, n) => { if (n[2] > 0.5 && Math.abs(l[1] - 0.6) < 0.8 && Math.abs(((l[0] + 40) % 3.6) - 1.8) < 0.8) return (Math.round(l[0] / 3.6) + (o.v || 0)) % 4 ? 'lamp' : 'dark'; if (Math.abs(l[1] + 1.6) < 0.3) return 'gold'; return 'steel'; };
    return [
      E([0, 0, 0], [31, 10, 9.5], hull),
      E([28.6, 0, 0], [4.4, 6.8, 6.6], (l) => Math.abs(l[0] + 1.5) < 0.4 ? 'brass' : 'iron'),
      E([-28.4, 0, 0], [5.2, 5.4, 5.4], 'iron'),
      Bx([-28, 9.2, 0], [5.2, 5.0, 0.45], fin, { rot: [0, 0, 0.35] }), Bx([-28, -9.2, 0], [5.2, 5.0, 0.45], fin, { rot: [0, 0, -0.35] }),
      Bx([-28, 0, 9.0], [5.2, 0.45, 5.0], 'red'), Bx([-28, 0, -9.0], [5.2, 0.45, 5.0], 'red'),
      Bx([1, -11.6, 0], [17, 2.8, 3.6], gond), Bx([1, -14.6, 0], [15, 0.4, 3.0], 'iron'),
      E([18.4, -11.4, 0], [3.0, 2.8, 3.6], (l) => Math.abs(l[1]) < 0.3 ? 'iron' : 'glass'),
      Bx([-6, -8.8, 0], [10, 0.9, 1.2], 'iron'),
      ...[-11, 1, 13].flatMap(x => [E([x, -16.0, 1.2], [2.6, 2.2, 2.6], 'iron'), Cy([x - 3.2, -17.4, 1.2], [3.0, 0.55], 'black', { rot: [0, 0, 0.45] })]),
      Bx([-4, 11.6, 0], [4.0, 2.6, 2.8], (l, n) => n[2] > 0.5 && Math.abs(l[1] - 0.6) < 0.6 && Math.abs(((l[0] + 20) % 2.4) - 1.2) < 0.6 ? 'lamp' : 'steel'),
      Bx([-4, 14.4, 0], [4.4, 0.3, 3.2], 'iron'),
      Bx([-6, 18.6, 0], [0.3, 4.4, 0.3], 'iron', { thin: 1 }), Bx([-4.4, 21.6, 0], [1.6, 0.9, 0.15], 'red'),
      Cy([5, 12.6, 0], [3.6, 1.7], (l, n) => n[0] > 0.7 ? 'dark' : Math.abs(l[0] - 2) < 0.4 ? 'red' : 'iron', { rot: [0, 0, Math.PI / 2] }),
      E([-24, -5, 9.4], [5, 2.2, 2.2], 'iron'), E([-24, -5, -9.4], [5, 2.2, 2.2], 'iron'),
      Bx([-22, -3, 7.4], [2, 0.4, 1.4], 'steel'), Bx([-22, -3, -7.4], [2, 0.4, 1.4], 'steel'),
    ];
  },
};

/* CARRIER: a supply balloon. A fat doped gasbag in gores with a riveted nose cap, red-and-white fins, two little engine pods,
   the cargo net and a slatted crate under it (the letter is painted on by the game) */
MODELS.carr = {
  size: 30, scale: 1, steps: 1, yaw: 0.16, tilt: 0.2, oframes: 3,
  over: fr => [...prop(-6.5, -7.6, 10.6, 3.4, fr * Math.PI / 3, 'iron', 2), ...prop(-6.5, -7.6, -10.6, 3.4, fr * Math.PI / 3 + 1, 'iron', 2)],
  parts() {
    const bag = (l, n) => { if (l[0] < -14 && l[0] > -16) return 'red'; const g = Math.atan2(l[2], l[1]); if (Math.abs(((g * 6 / Math.PI + 20) % 1) - 0.5) < 0.06) return ['canvas', -1]; if (Math.abs(((l[0] + 60) % 8) - 4) < 0.25) return ['canvas', -1]; return 'canvas'; };
    const fin = (l) => Math.abs(l[0]) < 1 ? 'white' : 'red';
    const L = [
      E([0, 0, 0], [23, 10.5, 10.5], bag),
      E([21.4, 0, 0], [2.4, 5.6, 5.6], (l) => (Math.round(Math.atan2(l[2], l[1]) * 3) & 1) ? 'iron' : 'silver'),
      Bx([-20, 8, 0], [3.6, 4.6, 0.4], fin, { rot: [0, 0, 0.4] }), Bx([-20, -8, 0], [3.6, 4.6, 0.4], fin, { rot: [0, 0, -0.4] }),
      Bx([-20, 0, 8.4], [3.6, 0.4, 4.6], fin), Bx([-20, 0, -8.4], [3.6, 0.4, 4.6], fin),
      E([-2, -7.6, 10.4], [4.2, 1.8, 1.8], 'iron'), E([-2, -7.6, -10.4], [4.2, 1.8, 1.8], 'iron'),
      Bx([0, -19.5, 0], [7, 4.6, 4.6], (l, n) => (Math.abs(l[0]) > 6.2 || Math.abs(l[1]) > 3.8 || (Math.abs(l[2]) > 3.8 && n[2] < 0.5)) ? ['wood', -1] : Math.abs(((l[1] + 20) % 2.3) - 1.15) < 0.3 ? ['wood', -1] : Math.abs(l[0] - l[1] * 1.2) < 0.5 ? ['wood', 1] : 'wood'),
    ];
    for (const [x, z] of [[-6, 4], [6, 4], [-6, -4], [6, -4]]) { const y0 = -9.2, y1 = -15, mx = x * 0.8, mz = z * 0.8; L.push(Bx([mx, (y0 + y1) / 2, mz], [0.32, (y0 - y1) / 2 + 0.6, 0.32], 'iron', { thin: 1, rot: [-(z - mz) * 0.08, 0, (x - mx) * 0.1] })); }
    for (let k = -5; k <= 5; k += 2.5) L.push(Bx([k, -14.7, 4.7], [0.15, 0.15, 0.15], 'iron'));
    return L;
  },
};

window.ZepModels = { MODELS, get, over, draw, bake, warm, tick, RAMP, CACHE, E, Bx, Cy, disc2 };
})();
