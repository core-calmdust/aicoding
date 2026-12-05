/* =====================================================================
   Flick Links — the land round a course, made by hand (2026-12-05 ユーザー：AAAクラスのきめ細やかさと職人仕事を感じる背景に).
   The board lies in a diorama at its own props' scale. What makes it read as crafted:
   · the ground is PAINTED: one big picture of the land round the board (mown collars hugging the board's own outline, the
     neighbouring holes with striped fairways, greens, bunkers with lips, a beach with wet sand, soft contact shade under every
     tree and wall), with a tiling grain over it in the shader; beyond the picture the land carries on in vertex colours
   · everything standing on it is MODELLED, not a bare primitive: trees of several lumps shaded dark below and light above,
     palms with arched fronds, houses with windows, shutters, sills, tiled roofs laid in courses, verandas, chimneys …
     each kind one merged geometry with baked vertex colours (a draw call per kind; instanced, tinted per instance)
   · it is COMPOSED: clusters (a big tree, smaller ones, bushes at its foot, tufts, flowers), vignettes (the clubhouse and its
     terrace, a pond with a bridge and a gazebo, the beach with its pier, a lighthouse on the headland), a cart path that
     goes somewhere; the side the camera looks from is kept low
   Table3D.golfScene = { has(th), build(th, K, w, d, ex) } — ex: { hw, hd, tiles: [[x, z], …] (the board's tiles in the land's
   frame), tr (a tile's radius) }. models/golf.js hands a theme over when has(th); the others keep their old land.
   Units: world. u = the course's scale (K / .05); o = u × .36 — a thing's unit (a tree ≈ 1.7 o, a storey ≈ .8 o).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const LO = () => !!(X.coarse || X.lite);
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = s => { let a = (s >>> 0) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
  const CC = {}, col = h => CC[h] || (CC[h] = new (T().Color)(h).convertSRGBToLinear());
  function noise2(seed) {
    const P = new Float32Array(4096), r = rng(seed * 7919 + 13); for (let i = 0; i < 4096; i++) P[i] = r();
    const h = (i, j) => P[((i * 73856093) ^ (j * 19349663)) & 4095];
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return lerp(lerp(h(i, j), h(i + 1, j), ux), lerp(h(i, j + 1), h(i + 1, j + 1), ux), uy); };
  }
  const fbm = (n, x, y, o) => { let a = .5, f = 1, s = 0, t = 0; for (let k = 0; k < (o || 3); k++) { s += a * n(x * f, y * f); t += a; a *= .5; f *= 2.03; } return s / t; };

  /* ---------- the mesh builder: pieces merged into one geometry, a colour baked on every vertex, faces flat ---------- */
  function mat(x, y, z, ry, sx, sy, sz, rx, rz) {
    const TT = T(), m = new TT.Matrix4(), q = new TT.Quaternion().setFromEuler(new TT.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    sx = sx == null ? 1 : sx; return m.compose(new TT.Vector3(x || 0, y || 0, z || 0), q, new TT.Vector3(sx, sy == null ? sx : sy, sz == null ? sx : sz));
  }
  // a colour that runs from one tone (at y0) to another (at y1)
  const grad = (a, b, y0, y1) => { const A = col(a), B = col(b); return (x, y, z, out) => out.copy(A).lerp(B, clamp((y - y0) / (y1 - y0), 0, 1)); };
  class MB {
    constructor() { this.p = []; this.c = []; this.st = [new (T().Matrix4)()]; this.tmp = new (T().Color)(); this.v = new (T().Vector3)(); }
    push(m) { this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this; }
    pop() { this.st.pop(); return this; }
    _c(c, x, y, z) { return typeof c === 'function' ? c(x, y, z, this.tmp) : typeof c === 'string' ? col(c) : c; }
    add(g, m, c) {
      const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position.array, M = m ? this.st[this.st.length - 1].clone().multiply(m) : this.st[this.st.length - 1], v = this.v;
      for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z); const k = this._c(c, v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); }
      if (q !== g) q.dispose(); if (!g.__keep) g.dispose(); return this;
    }
    tri(a, b, c, k) { const M = this.st[this.st.length - 1], v = this.v; for (const p of [a, b, c]) { v.set(p[0], p[1], p[2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z); const q = this._c(k, v.x, v.y, v.z); this.c.push(q.r, q.g, q.b); } return this; }
    quad(a, b, c, d, k, k2) { return this.tri(a, b, c, k).tri(a, c, d, k2 || k); }
    box(w, h, d, x, y, z, c, ry, rx, rz) { const g = new (T().BoxGeometry)(w, h, d).translate(0, h / 2, 0), ix = Array.from(g.index.array); ix.splice(18, 6); g.setIndex(ix);   // (no underside: nothing here is ever seen from below)
      return this.add(g, mat(x, y, z, ry, 1, 1, 1, rx, rz), c); }
    cyl(rt, rb, h, n, x, y, z, c, open, rx, rz) { return this.add(new (T().CylinderGeometry)(rt, rb, h, n, 1, !!open).translate(0, h / 2, 0), mat(x, y, z, 0, 1, 1, 1, rx, rz), c); }
    geo() { const g = new (T().BufferGeometry)(); g.setAttribute('position', new (T().Float32BufferAttribute)(this.p, 3)); g.setAttribute('color', new (T().Float32BufferAttribute)(this.c, 3)); g.computeVertexNormals(); return g; }
  }
  // a lump: an icosphere pushed in and out a little (the same push wherever faces meet, so no cracks)
  function lump(detail, seed, amp) {
    const g = new (T().IcosahedronGeometry)(1, detail), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), h = Math.sin(Math.round(x * 400) * 12.9898 + Math.round(y * 400) * 78.233 + Math.round(z * 400) * 37.719 + seed * 1.37) * 43758.5453, k = 1 + amp * ((h - Math.floor(h)) - .5) * 2; a.setXYZ(i, x * k, y * k, z * k); }
    return g;
  }
  const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = Object.assign(f(), { __shared: true }));

  /* ---------- the plants (unit height 1, standing on y = 0) ---------- */
  function trunk(mb, h, r0, r1, lean, lite) {
    const bark = grad('#3f2c1e', '#8a6846', 0, h);
    if (!lite) mb.cyl(r0, r0 * 1.9, h * .14, 6, 0, 0, 0, bark, true);                        // the root flare
    mb.add(new (T().CylinderGeometry)(r1, r0, h, lite ? 4 : 6, 1, true).translate(0, h / 2, 0), mat(0, h * .1, 0, 0, 1, 1, 1, 0, lean || 0), bark);
  }
  function oak(seed, detail) {
    const mb = new MB(), R = rng(seed), leaf = grad('#245e24', '#86c84e', .36, 1.02), leaf2 = grad('#2f6f2a', '#a3d65c', .4, 1.0);
    trunk(mb, .42, .05, .034, (R() - .5) * .16, !(detail > 0));
    for (let k = 0; k < (detail > 0 ? 2 : 0); k++) { const a = R() * 6.28; mb.add(new (T().CylinderGeometry)(.012, .022, .26, 3, 1, true).translate(0, .13, 0), mat(0, .34 + k * .06, 0, a, 1, 1, 1, 0, .8), '#5a4230'); }
    const L = [[0, .66, 0, .37], [.25 + R() * .05, .54, .09, .25], [-.24, .58, -.12 - R() * .05, .27], [.05, .88, -.05, .22], [-.07, .52, .25, .23]];
    const far = detail < 0; detail = detail > 0;
    L.slice(0, detail ? 5 : far ? 1 : 2).forEach(([x, y, z, r], i) => { const k = detail ? 1 : far ? 1.32 : 1.12; mb.add(lump(detail && !i ? 1 : 0, seed + i * 7, detail && !i ? .1 : .16), mat(x, y, z, R() * 6, r * k, r * (.82 + R() * .1), r * k), i & 1 ? leaf2 : leaf); });
    return mb.geo();
  }
  function stonePine(seed, detail) {   // the umbrella pine of a southern coast: a bare leaning trunk, a wide flat crown
    const mb = new MB(), R = rng(seed), leaf = grad('#173f22', '#5c9c44', .62, .98), lean = (R() - .5) * .3;
    trunk(mb, .7, .04, .026, lean, !detail);
    const tx = -Math.sin(lean) * .72, L = [[0, .84, 0, .3], [.26, .8, .05, .2], [-.25, .81, -.06, .21], [.03, .8, .25, .19], [-.02, .8, -.26, .2]];
    L.slice(0, detail ? 5 : 2).forEach(([x, y, z, r], i) => mb.add(lump(detail && !i ? 1 : 0, seed + i * 5, .12), mat(x + tx, y, z, R() * 6, r * (detail ? 1 : 1.2), r * .42, r * (detail ? 1 : 1.2)), leaf));
    return mb.geo();
  }
  function cypress(seed) {
    const mb = new MB(), leaf = grad('#1d4f2e', '#5a9a48', .1, 1);
    mb.cyl(.03, .04, .14, 5, 0, 0, 0, '#4a3423', true);
    mb.add(lump(1, seed, .06), mat(0, .52, 0, 0, .14, .5, .14), leaf); mb.add(lump(0, seed + 3, .08), mat(0, .3, 0, 1, .16, .24, .16), leaf);
    return mb.geo();
  }
  function palm(seed) {
    const mb = new MB(), R = rng(seed), lean = .1 + R() * .16, N = 4, H = .8, top = [lean * 1, H, 0];
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, x0 = lean * t0 * t0, x1 = lean * t1 * t1, r0 = lerp(.042, .026, t0);
      mb.add(new (T().CylinderGeometry)(r0 * .86, r0, H / N * 1.02, 5, 1, true).translate(0, H / N / 2, 0), mat(x0, t0 * H, 0, 0, 1, 1, 1, 0, -Math.atan2(x1 - x0, H / N)), i & 1 ? '#7d6244' : '#977a56'); }
    const fr = grad('#1f6a2a', '#9ad04e', H - .22, H + .2), n = 6;
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283 + R() * .3, len = .4 + R() * .08, rise = .1 + (k % 3) * .05, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, S = 3; let prev = null;
      for (let i = 0; i <= S; i++) { const t = i / S, d = len * t, y = H + rise * Math.sin(t * 2.2) - .34 * t * t, w = .075 * Math.sin(Math.PI * (.12 + .88 * t)) + .004;
        const c = [top[0] + dx * d, y + .018, dz * d], l = [c[0] + px * w, y - .012, c[2] + pz * w], r = [c[0] - px * w, y - .012, c[2] - pz * w];
        if (prev) { mb.quad(prev[0], c, l, prev[1], fr); mb.quad(prev[0], prev[2], r, c, fr); } prev = [c, l, r]; }
    }
    for (let k = 0; k < 2; k++) mb.add(new (T().OctahedronGeometry)(.03, 0), mat(top[0] + Math.cos(k * 2.1) * .04, H - .04, Math.sin(k * 2.1) * .04), '#6a4a2a');
    return mb.geo();
  }
  function bush(seed, flower) {
    const mb = new MB(), R = rng(seed), leaf = grad('#1c5524', '#5fa83e', .05, .95);
    [[0, .45, 0, .5], [.42, .34, .12, .36], [-.4, .36, -.14, .38]].forEach(([x, y, z, r], i) => mb.add(lump(0, seed + i * 3, .16), mat(x, y, z, R() * 6, r, r * .88, r), leaf));
    if (flower) for (let k = 0; k < 8; k++) { const a = R() * 6.28, b = .3 + R() * 1.0, r = .52; mb.add(new (T().OctahedronGeometry)(.055, 0), mat(Math.cos(a) * Math.sin(b) * r * (1 + (R() - .5) * .5), .45 + Math.cos(b) * r * .88, Math.sin(a) * Math.sin(b) * r), flower[k % flower.length]); }
    return mb.geo();
  }
  function tuft(seed) {
    const mb = new MB(), R = rng(seed), g = grad('#3f8532', '#b4e06a', 0, 1);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + R(), l = .25 + R() * .3, h = .6 + R() * .4, w = .09, c = Math.cos(a), s = Math.sin(a); mb.tri([-s * w, 0, c * w], [s * w, 0, -c * w], [c * l, h, s * l], g); }
    return mb.geo();
  }
  function flowers(seed, hex) {
    const mb = new MB(), R = rng(seed);
    for (let k = 0; k < 2; k++) { const x = (R() - .5) * .7, z = (R() - .5) * .7, h = .55 + R() * .45; mb.tri([x - .03, 0, z], [x + .03, 0, z], [x, h, z], '#4f9a3a'); mb.add(new (T().OctahedronGeometry)(.15, 0), mat(x, h, z, R() * 3, 1, .6, 1), (xx, y, zz, out) => out.copy(col(y > h + .02 ? '#ffe27a' : hex[k % hex.length]))); }
    return mb.geo();
  }
  function rock(seed) { const mb = new MB(); mb.add(lump(0, seed, .22), mat(0, .28, 0, 0, 1, .55, .8), grad('#5f5a52', '#c4bcab', -.1, .75)); return mb.geo(); }
  function reeds(seed) {
    const mb = new MB(), R = rng(seed), g = grad('#3f7a34', '#9ac860', 0, 1);
    for (let k = 0; k < 7; k++) { const x = (R() - .5) * .5, z = (R() - .5) * .5, h = .7 + R() * .3, lx = (R() - .5) * .25; mb.tri([x - .025, 0, z], [x + .025, 0, z], [x + lx, h, z], g); if (k < 3) mb.box(.05, .16, .05, x + lx, h - .04, z, '#6a4628'); }
    return mb.geo();
  }

  /* ---------- the built things (units: o) ---------- */
  // a roof laid in courses (each a shade lighter towards its top edge, so the rows of tiles read): hip — ridge along x
  function hipRoof(mb, w, d, h, y, lo, hi, n) {
    n = n || 5; const A = col(lo), B = col(hi), tmp = new (T().Color)(), e = .035;
    const sec = t => [w / 2 - t * d / 2, d / 2 * (1 - t)];
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, [x0, z0] = sec(t0), [x1, z1] = sec(t1), y0 = y + h * t0 - (k ? e : 0), y1 = y + h * t1, a = x0 + (k ? e : 0), c = z0 + (k ? e : 0);
      const cf = (x, yy, z, out) => out.copy(A).lerp(B, clamp((yy - y0) / (y1 - y0), 0, 1) * .9 + (k & 1 ? .1 : 0));
      mb.quad([-a, y0, c], [a, y0, c], [x1, y1, z1], [-x1, y1, z1], cf); mb.quad([a, y0, -c], [-a, y0, -c], [-x1, y1, -z1], [x1, y1, -z1], cf);
      mb.quad([a, y0, c], [a, y0, -c], [x1, y1, -z1], [x1, y1, z1], cf); mb.quad([-a, y0, -c], [-a, y0, c], [-x1, y1, z1], [-x1, y1, -z1], cf); void tmp;
    }
    if (w > d) mb.box(w - d + .1, .05, .09, 0, y + h - .02, 0, lo);   // the ridge
  }
  // gable — ridge along x; the two gable walls filled in the wall's colour
  function gableRoof(mb, w, d, h, y, lo, hi, wall, n) {
    n = n || 4; const A = col(lo), B = col(hi), e = .03, ov = .1;
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, z0 = (d / 2 + ov) * (1 - t0) + (k ? e : 0), z1 = (d / 2 + ov) * (1 - t1), y0 = y + h * t0 * (1 + ov / (d / 2)) - h * ov / (d / 2) - (k ? e : 0), y1 = y + h * t1 * (1 + ov / (d / 2)) - h * ov / (d / 2), x = w / 2 + ov;
      const cf = (xx, yy, z, out) => out.copy(A).lerp(B, clamp((yy - y0) / (y1 - y0), 0, 1) * .9 + (k & 1 ? .1 : 0));
      mb.quad([-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1], cf); mb.quad([x, y0, -z0], [-x, y0, -z0], [-x, y1, -z1], [x, y1, -z1], cf); }
    for (const s of [-1, 1]) mb.tri([s * w / 2, y, s * d / 2], [s * w / 2, y, -s * d / 2], [s * w / 2, y + h, 0], wall);
    mb.box(w + ov * 2 + .04, .05, .08, 0, y + h - .02, 0, lo);
  }
  // a window on a wall (drawn facing +z at the origin: push the wall's matrix first): glass with a slanting sheen, a frame, glazing bars, a sill, shutters, a flower box
  function wnd(mb, x, y, w, h, o) {
    o = o || {};
    if (o.lite) { const t = .03; mb.quad([x - w / 2 - t, y - t, .006], [x + w / 2 + t, y - t, .006], [x + w / 2 + t, y + h + t, .006], [x - w / 2 - t, y + h + t, .006], '#fbf7ee'); mb.tri([x - w / 2, y, .012], [x + w / 2, y, .012], [x + w / 2, y + h, .012], '#2a5878'); mb.tri([x - w / 2, y, .012], [x + w / 2, y + h, .012], [x - w / 2, y + h, .012], '#5f9cc4');
      if (o.shut) for (const s of [-1, 1]) { const cx = x + s * (w / 2 + t + w * .25); mb.quad([cx - w * .23, y - t, .01], [cx + w * .23, y - t, .01], [cx + w * .23, y + h + t, .01], [cx - w * .23, y + h + t, .01], o.shut); } return; }
    mb.tri([x - w / 2, y, .012], [x + w / 2, y, .012], [x + w / 2, y + h, .012], '#2a5878'); mb.tri([x - w / 2, y, .012], [x + w / 2, y + h, .012], [x - w / 2, y + h, .012], '#5f9cc4');
    const f = o.frame || '#fbf7ee', t = .028;
    mb.box(w + t * 2, t, .05, x, y - t, 0, f); mb.box(w + t * 2, t, .05, x, y + h, 0, f); mb.box(t, h, .05, x - w / 2 - t / 2, y, 0, f); mb.box(t, h, .05, x + w / 2 + t / 2, y, 0, f);
    mb.box(.016, h, .03, x, y, .004, f); if (h > w * 1.1) mb.box(w, .016, .03, x, y + h * .52, .004, f);
    mb.box(w + .1, .028, .09, x, y - t - .028, .01, o.sill || '#d9cdb6');
    if (o.shut) for (const s of [-1, 1]) { mb.box(w * .46, h + t, .022, x + s * (w / 2 + t + w * .25), y - t / 2, .006, grad(o.shut, o.shut2 || o.shut, y, y + h)); mb.box(w * .36, .012, .03, x + s * (w / 2 + t + w * .25), y + h * .5, .006, o.shut2 || o.shut); }
    if (o.box) { mb.box(w + .06, .07, .1, x, y - .1, .07, '#8a5a36'); for (let k = 0; k < 4; k++) mb.add(lump(0, k + 3, .2), mat(x + (k - 1.5) * w / 3.6, y - .01, .08, k, .055, .05, .05), o.box[k % o.box.length]); }
    if (o.arch) mb.add(new (T().CylinderGeometry)(w / 2 + t, w / 2 + t, .05, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), mat(x, y + h, .0), f).add(new (T().CylinderGeometry)(w / 2, w / 2, .03, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), mat(x, y + h, .02), '#5f9cc4');
  }
  function door(mb, x, y, w, h, o) {
    o = o || {}; const f = '#fbf7ee', t = .035, wd = o.col || '#7a4f2e';
    mb.box(w + t * 2, t, .06, x, y + h, 0, f); mb.box(t, h, .06, x - w / 2 - t / 2, y, 0, f); mb.box(t, h, .06, x + w / 2 + t / 2, y, 0, f);
    mb.box(w, h, .025, x, y, .002, grad(wd, o.col2 || '#96663c', y, y + h));
    for (const s of o.dbl ? [-1, 1] : [0]) { const dw = o.dbl ? w / 2 : w, cx = x + s * dw / 2; mb.box(dw * .62, h * .34, .012, cx, y + h * .56, .02, '#4f86a8'); mb.box(dw * .62, h * .3, .012, cx, y + h * .1, .02, o.col2 || '#96663c'); mb.box(.022, .022, .03, cx - (s || 1) * dw * .34 * (o.dbl ? -1 : 1), y + h * .47, .025, '#e2c15a'); }
    mb.box(w + .3, .05, .22, x, y - .05, .12, '#cfc3ab'); mb.box(w + .5, .05, .2, x, y - .1, .3, '#c5b89e');
  }
  const post = (mb, x, z, y, h, r, c) => { mb.box(r * 2.6, .04, r * 2.6, x, y, z, c); mb.cyl(r * .85, r, h - .08, 6, x, y + .04, z, c, true); mb.box(r * 2.6, .04, r * 2.6, x, y + h - .04, z, c); };
  function parasol(mb, x, y, z, r, h, c1, c2) {
    mb.cyl(.012, .012, h, 3, x, y, z, '#f4f0e6', true);
    const n = 6, yt = y + h, yb = y + h - r * .42;
    for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; mb.tri([x + Math.cos(a0) * r, yb, z + Math.sin(a0) * r], [x, yt, z], [x + Math.cos(a1) * r, yb, z + Math.sin(a1) * r], k & 1 ? c1 : c2); mb.tri([x + Math.cos(a0) * r, yb, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, yb, z + Math.sin(a1) * r], [x, yt - .04, z], '#d8d2c4'); }
    mb.add(new (T().OctahedronGeometry)(.025, 0), mat(x, yt + .01, z), c1);
  }
  function lounger(mb, x, y, z, ry, c) { mb.push(mat(x, y, z, ry)); mb.box(.2, .11, .34, 0, 0, .05, grad('#bfb7a6', '#f4efe2', .04, .09)); mb.box(.2, .03, .2, 0, .09, -.2, '#f4efe2', 0, -.7); mb.box(.17, .012, .3, 0, .112, .05, c); mb.pop(); }
  function table(mb, x, y, z, c1, c2) { mb.cyl(.13, .13, .02, 8, x, y + .2, z, '#f4efe2'); mb.cyl(.015, .03, .2, 5, x, y, z, '#bfb7a6', true); for (let k = 0; k < 3; k++) { const a = k * 2.1 + .5; mb.box(.08, .1, .08, x + Math.cos(a) * .21, y, z + Math.sin(a) * .21, '#8a6a48'); mb.box(.08, .1, .02, x + Math.cos(a) * .25, y + .1, z + Math.sin(a) * .25, '#8a6a48', -a + Math.PI / 2); } parasol(mb, x, y, z, .3, .56, c1, c2); }
  function flag(mb, x, y, z, h, c) { mb.cyl(.01, .012, h, 5, x, y, z, '#f4f0e6', true); mb.tri([x, y + h, z], [x, y + h - .12, z], [x + .2, y + h - .06, z + .02], c); mb.tri([x, y + h - .12, z], [x, y + h, z], [x + .2, y + h - .06, z + .02], c); }

  function clubhouse() {
    const mb = new MB(), wall = grad('#e4dccb', '#fffaf0', .08, 1.7), stone = '#cbbd a3'.replace(' ', ''), RL = '#a9482a', RH = '#e08a58', teal = '#2f7f86', teal2 = '#245f66', fl = ['#ff5a8a', '#ffd23f', '#ff8a5a', '#ffffff'];
    mb.box(6.4, .08, 4.9, .3, 0, .55, grad('#c8bca4', '#ddd2bc', 0, .08));                      // the terrace
    for (let i = -6; i <= 6; i++) mb.box(.015, .004, 4.9, .3 + i * .49, .08, .55, '#b9ad96');   // (its paving joints)
    for (let i = -4; i <= 4; i++) mb.box(6.4, .004, .015, .3, .08, .55 + i * .54, '#b9ad96');
    // the main house: two storeys under a hipped roof
    mb.box(3.1, 1.6, 2.0, -.5, .08, -.5, wall); mb.box(3.16, .16, 2.06, -.5, .08, -.5, stone); mb.box(3.16, .045, 2.06, -.5, .86, -.5, '#efe7d6');
    mb.box(3.3, .06, 2.2, -.5, 1.66, -.5, '#fbf7ee');
    mb.push(mat(-.5, 0, -.5)); hipRoof(mb, 3.6, 2.5, .78, 1.7, RL, RH, 6); mb.pop();
    // the clock turret on the ridge
    mb.box(.5, .42, .5, -.5, 2.3, -.5, wall); mb.box(.58, .04, .58, -.5, 2.72, -.5, '#fbf7ee'); mb.push(mat(-.5, 0, -.5)); hipRoof(mb, .7, .7, .36, 2.76, RL, RH, 3); mb.pop();
    mb.cyl(.008, .008, .26, 4, -.5, 3.1, -.5, '#5a5a5a', true); mb.box(.14, .012, .012, -.5, 3.28, -.5, '#5a5a5a'); mb.tri([-.5, 3.34, -.5], [-.44, 3.3, -.5], [-.56, 3.3, -.5], '#e2c15a');
    for (const [ry, dx, dz] of [[0, 0, .252], [Math.PI / 2, .252, 0], [Math.PI, 0, -.252], [-Math.PI / 2, -.252, 0]]) { mb.push(mat(-.5 + dx, 2.52, -.5 + dz, ry)); mb.add(new (T().CylinderGeometry)(.15, .15, .02, 12).rotateX(Math.PI / 2), null, '#fffdf4'); mb.box(.014, .1, .008, 0, 0, .012, '#2a2a2a'); mb.box(.014, .075, .008, .0, 0, .012, '#2a2a2a', 0, 0, -1.9); mb.pop(); }
    // the chimney
    mb.box(.26, .7, .26, .55, 1.95, -.9, wall); mb.box(.32, .05, .32, .55, 2.65, -.9, stone); mb.box(.2, .08, .2, .55, 2.7, -.9, RL);
    // the front (z = +.5): a veranda the width of the house, the doors under it, tall windows, a balcony above
    mb.push(mat(-.5, 0, .5));
    door(mb, 0, .12, .56, .66, { dbl: true });
    for (const x of [-1.1, -.62, .62, 1.1]) wnd(mb, x, .3, .26, .46, { shut: teal, shut2: teal2 });
    for (const x of [-1.1, -.55, .55, 1.1]) wnd(mb, x, 1.06, .26, .42, { shut: teal, shut2: teal2, box: x < -1 || x > 1 ? fl : null });
    door(mb, 0, .9, .4, .58, { col: '#f4efe2', col2: '#ffffff' });
    mb.pop();
    mb.box(1.1, .04, .42, -.5, .86, .7, '#efe7d6');                                             // the balcony and its rail
    for (let k = 0; k <= 8; k++) mb.box(.018, .2, .018, -1.03 + k * .1325, .9, .9, '#3a3a3a'); mb.box(1.1, .02, .025, -.5, 1.1, .9, '#3a3a3a'); for (const s of [-1, 1]) { mb.box(.025, .02, .42, -.5 + s * .54, 1.1, .7, '#3a3a3a'); for (let k = 0; k < 3; k++) mb.box(.018, .2, .018, -.5 + s * .54, .9, .56 + k * .12, '#3a3a3a'); }
    for (const x of [-1.95, -1.25, .25, .95]) post(mb, x, 1.32, .08, .78, .05, '#fbf7ee');     // the veranda's posts
    mb.box(3.2, .05, .1, -.5, .82, 1.32, '#fbf7ee');
    { const A = col(RL), B = col(RH); for (let k = 0; k < 3; k++) { const z0 = 1.42 - k * .31 + (k ? .03 : 0), z1 = 1.42 - (k + 1) * .31, y0 = .88 + k * .07 - (k ? .03 : 0), y1 = .88 + (k + 1) * .07; const cf = (x, y, z, out) => out.copy(A).lerp(B, clamp((y - y0) / (y1 - y0), 0, 1)); for (const [xa, xb] of [[-2.15, -1.08], [.08, 1.15]]) mb.quad([xa, y0, z0], [xb, y0, z0], [xb, y1, z1], [xa, y1, z1], cf); } }
    // the sides and the back
    for (const [ry, cx, cz, n] of [[Math.PI / 2, 1.05, -.5, 2], [-Math.PI / 2, -2.05, -.5, 3], [Math.PI, -.5, -1.5, 4]]) { mb.push(mat(cx, 0, cz, ry)); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * (n > 3 ? .62 : .6); wnd(mb, x, .3, .24, .44, { shut: teal, shut2: teal2, lite: n > 3 }); wnd(mb, x, 1.06, .24, .4, { shut: teal, shut2: teal2, lite: n > 3 }); } mb.pop(); }
    // the wing: one storey under a gable, arched windows, the pro shop's awning
    mb.box(2.0, .9, 1.6, 2.05, .08, -.35, wall); mb.box(2.06, .16, 1.66, 2.05, .08, -.35, stone);
    mb.push(mat(2.05, 0, -.35)); gableRoof(mb, 2.0, 1.6, .55, .98, RL, RH, grad('#e4dccb', '#fffaf0', .9, 1.5), 4); mb.pop();
    mb.push(mat(2.05, 0, .45)); for (const x of [-.6, 0, .6]) wnd(mb, x, .3, .3, .36, { arch: 1 }); mb.pop();
    mb.push(mat(3.05, 0, -.35, Math.PI / 2)); door(mb, 0, .12, .36, .6); mb.add(new (T().CylinderGeometry)(.12, .12, .02, 10).rotateX(Math.PI / 2), mat(0, 1.2, .01), '#fffdf4'); mb.pop();
    for (let k = 0; k < 7; k++) mb.quad([1.2 + k * .243, .78, .86], [1.2 + (k + 1) * .243, .78, .86], [1.2 + (k + 1) * .243, .9, .46], [1.2 + k * .243, .9, .46], k & 1 ? '#f4efe2' : '#2f7f86');   // the striped awning
    for (let k = 0; k < 7; k++) mb.quad([1.2 + k * .243, .72, .86], [1.2 + (k + 1) * .243, .72, .86], [1.2 + (k + 1) * .243, .78, .86], [1.2 + k * .243, .78, .86], k & 1 ? '#f4efe2' : '#2f7f86');
    // bougainvillea up the corner, planters by the door, clipped hedges along the terrace, lanterns
    { const R = rng(9); for (let k = 0; k < 16; k++) mb.add(lump(0, k, .2), mat(-2.08 + R() * .2, .25 + R() * 1.3, .52 + (R() - .3) * .5, R() * 6, .1 + R() * .08), k % 3 ? (k & 1 ? '#d6336c' : '#f0509a') : '#3f8a3a'); }
    for (const x of [-1.0, 0]) { mb.cyl(.07, .05, .1, 6, x * 1 - .0, .08, 1.5, '#b5532f'); mb.add(lump(1, 5, .06), mat(x, .3, 1.5, 0, .12), grad('#22622a', '#7fc24c', .18, .42)); }
    for (const [x, z, w, d] of [[-1.6, 2.9, 2.6, .16], [2.2, 2.9, 2.6, .16], [-2.82, 1.6, .16, 2.6], [3.42, 1.6, .16, 2.6]]) { mb.box(w, .16, d, x, .08, z, grad('#22622a', '#6ab046', .08, .26)); for (let k = 0; k < 5; k++) mb.add(lump(0, k, .15), mat(x + (w > d ? (k - 2) * w / 5 : 0), .24, z + (w > d ? 0 : (k - 2) * d / 5), k, .11, .06, .11), '#6ab046'); }
    for (const s of [-1, 1]) { mb.box(.03, .5, .03, .3 + s * .72, .08, 2.9, '#3a3a3a'); mb.add(new (T().OctahedronGeometry)(.05, 0), mat(.3 + s * .72, .62, 2.9), '#ffe9a8'); }
    // the terrace: tables under parasols, the flagpole
    table(mb, 1.4, .08, 1.8, '#e8323a', '#fffaf0'); table(mb, 2.5, .08, 1.5, '#fffaf0', '#2f7f86'); table(mb, 2.3, .08, 2.4, '#ffd23f', '#fffaf0'); table(mb, -2.0, .08, 2.2, '#2f7f86', '#fffaf0');
    flag(mb, .3, .08, 2.3, 1.9, '#e8323a');
    return mb.geo();
  }
  function villa(seed) {
    const mb = new MB(), R = rng(seed), wall = grad(['#e9e0cc', '#f4e6cf', '#eadfd0'][seed % 3], '#fffaf2', 0, 1), RL = '#a9482a', RH = '#e08a58', sh = ['#2f7f86', '#3a6ea8', '#5a8a4a'][seed % 3];
    mb.box(1.7, .82, 1.2, 0, 0, 0, wall); mb.box(1.76, .1, 1.26, 0, 0, 0, '#cbbda3'); mb.box(1.84, .05, 1.34, 0, .82, 0, '#fbf7ee'); hipRoof(mb, 2.0, 1.5, .5, .86, RL, RH, 4);
    mb.box(.9, .7, .8, 1.2, 0, .1, wall); mb.push(mat(1.2, 0, .1)); hipRoof(mb, 1.1, 1.0, .34, .72, RL, RH, 3); mb.pop();
    mb.push(mat(0, 0, .6)); door(mb, -.2, .04, .26, .5); wnd(mb, .42, .26, .22, .36, { shut: sh, lite: 1 }); wnd(mb, -.62, .26, .22, .36, { shut: sh, lite: 1 }); mb.pop();
    mb.push(mat(-.85, 0, 0, -Math.PI / 2)); wnd(mb, 0, .26, .22, .36, { shut: sh, lite: 1 }); mb.pop(); mb.push(mat(0, 0, -.6, Math.PI)); wnd(mb, -.4, .26, .22, .36, { shut: sh, lite: 1 }); wnd(mb, .4, .26, .22, .36, { shut: sh, lite: 1 }); mb.pop();
    mb.box(.16, .4, .16, -.45, .95, -.2, wall); mb.box(.2, .04, .2, -.45, 1.35, -.2, '#cbbda3');
    // a pergola and a pool
    for (const [x, z] of [[-.6, .8], [.5, .8], [-.6, 1.5], [.5, 1.5]]) mb.box(.05, .6, .05, x, 0, z, '#f4efe2'); for (let k = 0; k < 4; k++) mb.box(.04, .04, .9, -.6 + k * .36, .6, 1.15, '#f4efe2'); for (let k = 0; k < 3; k++) mb.add(lump(0, k + seed, .2), mat(-.5 + R() * 1, .66, .85 + R() * .6, k, .13, .07, .13), k & 1 ? '#d6336c' : '#3f8a3a');
    mb.box(1.5, .05, .86, 1.6, 0, 1.5, '#f4efe2'); mb.quad([.95, .052, 1.82], [2.25, .052, 1.82], [2.25, .052, 1.18], [.95, .052, 1.18], '#3cc4d8', '#68d8e6'); lounger(mb, 2.55, 0, 1.4, .3, '#ff8a5a'); lounger(mb, 2.55, 0, 1.75, .2, '#ffd23f');
    return mb.geo();
  }
  function cart() {
    const mb = new MB(), body = grad('#e9e2d0', '#fffaf0', .1, .34);
    mb.box(.66, .06, .34, 0, .09, 0, '#3a3a3a'); mb.box(.2, .15, .32, .22, .13, 0, body); mb.box(.14, .1, .3, .29, .12, 0, body, 0, 0, .5); mb.box(.26, .12, .32, -.17, .13, 0, body);
    mb.box(.2, .04, .3, -.06, .25, 0, '#1f5a3a'); mb.box(.04, .16, .3, -.17, .27, 0, '#1f5a3a', 0, 0, .15);
    for (const [x, z] of [[.16, .15], [.16, -.15], [-.26, .15], [-.26, -.15]]) mb.cyl(.008, .008, .34, 4, x, .26, z, '#2a2a2a', true);
    mb.box(.58, .025, .38, -.05, .6, 0, '#fffaf0'); mb.box(.6, .012, .4, -.05, .59, 0, '#1f5a3a');
    mb.cyl(.006, .006, .12, 4, .12, .26, .07, '#2a2a2a', true, 0, .6); mb.add(new (T().CylinderGeometry)(.04, .04, .008, 8).rotateZ(1), mat(.07, .36, .07), '#2a2a2a');
    for (const [x, z] of [[.2, .17], [.2, -.17], [-.2, .17], [-.2, -.17]]) { mb.add(new (T().CylinderGeometry)(.07, .07, .05, 10).rotateX(Math.PI / 2), mat(x, .07, z), '#26262a'); mb.add(new (T().CylinderGeometry)(.03, .03, .054, 6).rotateX(Math.PI / 2), mat(x, .07, z), '#d8d2c4'); }
    for (const [z, c] of [[.08, '#c8322c'], [-.08, '#2f5fa8']]) { mb.cyl(.045, .04, .3, 6, -.33, .2, z, c, false, 0, .18); for (let k = 0; k < 3; k++) mb.box(.012, .1, .012, -.39 + k * .014, .48, z - .02 + k * .02, '#bfbfbf'); }
    return mb.geo();
  }
  function bench() { const mb = new MB(), w = grad('#6a4628', '#a87a4c', 0, .3); for (const s of [-1, 1]) { mb.box(.03, .14, .16, s * .2, 0, 0, '#3a3a3a'); mb.box(.03, .16, .03, s * .2, .14, -.07, '#3a3a3a'); } for (let k = 0; k < 3; k++) mb.box(.5, .018, .045, 0, .14, -.05 + k * .052, w); for (let k = 0; k < 2; k++) mb.box(.5, .045, .016, 0, .19 + k * .06, -.085, w); return mb.geo(); }
  function sign() { const mb = new MB(); for (const s of [-1, 1]) mb.box(.025, .34, .025, s * .12, 0, 0, '#6a4628'); mb.box(.32, .2, .03, 0, .16, 0, '#1f5a3a'); mb.box(.26, .14, .01, 0, .19, .016, '#fffaf0'); mb.box(.1, .09, .012, -.05, .215, .02, '#e8323a'); mb.box(.08, .012, .012, .07, .28, .02, '#3a3a3a'); mb.box(.08, .012, .012, .07, .25, .02, '#3a3a3a'); mb.tri([-.2, .36, .04], [.2, .36, .04], [0, .44, 0], '#8a5a36'); mb.tri([.2, .36, -.04], [-.2, .36, -.04], [0, .44, 0], '#7a4f2e'); return mb.geo(); }
  function fence() { const mb = new MB(), c = grad('#e2dccc', '#fffdf6', 0, .3); mb.box(.045, .31, .045, 0, 0, 0, c); mb.box(1, .035, .02, .5, .12, 0, c); mb.box(1, .035, .02, .5, .23, 0, c); return mb.geo(); }   // (a bay: its post at the origin, the rails along +x)
  function pinFlag(hex) { const mb = new MB(); flag(mb, 0, 0, 0, .6, hex); return mb.geo(); }
  function bridge() {
    const mb = new MB(), w = grad('#6a4628', '#b08454', 0, .5), N = 10, L = 1.9;
    for (let k = 0; k < N; k++) { const t = (k + .5) / N, x = (t - .5) * L, y = Math.sin(t * Math.PI) * .22, a = Math.cos(t * Math.PI) * .22 * Math.PI / L; mb.box(L / N * .94, .03, .5, x, y, 0, k & 1 ? '#a87a4c' : '#96693e', 0, 0, a); }
    for (const s of [-1, 1]) { let prev = null; for (let k = 0; k <= 5; k++) { const t = k / 5, x = (t - .5) * L, y = Math.sin(t * Math.PI) * .22; mb.box(.035, .26, .035, x, y, s * .24, w); if (prev) { const dx = x - prev[0], dy = y - prev[1]; mb.box(Math.hypot(dx, dy), .028, .028, (x + prev[0]) / 2, (y + prev[1]) / 2 + .25, s * .24, w, 0, 0, Math.atan2(dy, dx)); } prev = [x, y]; } }
    return mb.geo();
  }
  function gazebo() {
    const mb = new MB(), n = 6, r = .62;
    mb.cyl(r + .12, r + .16, .08, n, 0, 0, 0, '#d8ccb4'); mb.cyl(r + .2, r + .24, .04, n, 0, -.02, 0, '#c5b89e');
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + .52; post(mb, Math.cos(a) * r, Math.sin(a) * r, .08, .7, .035, '#fbf7ee'); if (k !== 1) { const b = (k + 1) / n * 6.283 + .52, x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, x1 = Math.cos(b) * r, z1 = Math.sin(b) * r; mb.box(Math.hypot(x1 - x0, z1 - z0), .02, .02, (x0 + x1) / 2, .3, (z0 + z1) / 2, '#fbf7ee', -Math.atan2(z1 - z0, x1 - x0)); } }
    mb.cyl(r + .06, r + .06, .05, n, 0, .78, 0, '#fbf7ee');
    const A = col('#2a6a70'), B = col('#58a8a8');
    for (let c = 0; c < 3; c++) { const r0 = (r + .2) * (1 - c / 3) + (c ? .03 : 0), r1 = (r + .2) * (1 - (c + 1) / 3), y0 = .83 + c * .15 - (c ? .02 : 0), y1 = .83 + (c + 1) * .15; const cf = (x, y, z, out) => out.copy(A).lerp(B, clamp((y - y0) / (y1 - y0), 0, 1));
      for (let k = 0; k < n; k++) { const a = k / n * 6.283 + .52, b = (k + 1) / n * 6.283 + .52; mb.quad([Math.cos(a) * r0, y0, Math.sin(a) * r0], [Math.cos(a) * r1, y1, Math.sin(a) * r1], [Math.cos(b) * r1, y1, Math.sin(b) * r1], [Math.cos(b) * r0, y0, Math.sin(b) * r0], cf); } }
    mb.add(new (T().OctahedronGeometry)(.06, 0), mat(0, 1.32, 0, 0, 1, 1.6, 1), '#e2c15a'); mb.box(.5, .03, .14, 0, .2, 0, '#a87a4c');
    return mb.geo();
  }
  function lighthouse() {
    const mb = new MB();
    mb.cyl(.75, .85, .2, 10, 0, 0, 0, '#bdb5a4');
    for (let k = 0; k < 5; k++) { const r0 = .6 - k * .07, r1 = .6 - (k + 1) * .07; mb.cyl(r1, r0, .72, 10, 0, .2 + k * .72, 0, k & 1 ? grad('#c8322c', '#e8524a', .2 + k * .72, .92 + k * .72) : grad('#e9e2d2', '#fffdf6', .2 + k * .72, .92 + k * .72), true); }
    mb.cyl(.42, .36, .06, 10, 0, 3.8, 0, '#3a3a3a'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; mb.box(.015, .16, .015, Math.cos(a) * .4, 3.86, Math.sin(a) * .4, '#3a3a3a'); } mb.add(new (T().TorusGeometry)(.4, .01, 4, 10).rotateX(Math.PI / 2), mat(0, 4.02, 0), '#3a3a3a');
    mb.cyl(.2, .2, .34, 8, 0, 3.86, 0, '#ffeeb0', true); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; mb.box(.014, .34, .014, Math.cos(a) * .2, 3.86, Math.sin(a) * .2, '#3a3a3a'); }
    mb.cyl(.02, .27, .24, 8, 0, 4.2, 0, '#c8322c'); mb.add(new (T().OctahedronGeometry)(.035, 0), mat(0, 4.47, 0), '#e2c15a');
    mb.push(mat(0, 0, .58)); door(mb, 0, .2, .22, .42, { col: '#2f5fa8', col2: '#3f7fc8' }); mb.pop(); mb.push(mat(0, 0, .44)); wnd(mb, 0, 1.6, .12, .2); mb.pop(); mb.push(mat(0, 0, .3)); wnd(mb, 0, 3.0, .12, .2); mb.pop();
    mb.box(1.1, .6, .8, 1.1, 0, 0, grad('#e4dccb', '#fffaf0', 0, .6)); mb.push(mat(1.1, 0, 0)); gableRoof(mb, 1.1, .8, .34, .6, '#a9482a', '#e08a58', '#f2ecdc', 3); mb.pop(); mb.push(mat(1.1, 0, .4)); door(mb, -.25, .03, .2, .4); wnd(mb, .2, .2, .2, .26, { shut: '#2f5fa8' }); mb.pop();
    return mb.geo();
  }
  function sailboat(seed) {
    const mb = new MB(), hc = ['#fffaf0', '#2f5fa8', '#c8322c'][seed % 3];
    const h = lump(1, 3, 0); { const a = h.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 - Math.pow(Math.abs(x), 2.2) * .75; a.setXYZ(i, x * .6, Math.min(y, .25) * .26, z * .2 * k); } }
    mb.add(h, null, (x, y, z, out) => out.copy(col(y > .03 ? hc : y > -.01 ? '#fffaf0' : '#7a3a2a'))); mb.box(.7, .012, .22, 0, .066, 0, '#c9a878');
    mb.box(.24, .08, .14, -.08, .07, 0, '#fffaf0'); mb.cyl(.012, .014, 1.2, 5, .06, .07, 0, '#8a6a48', true); mb.box(.5, .014, .014, -.2, .2, 0, '#8a6a48');
    mb.tri([.05, .22, 0], [-.44, .22, 0], [.05, 1.22, 0], '#fffdf6'); mb.tri([-.44, .22, 0], [.05, .22, 0], [.05, 1.22, 0], '#eee6d6'); mb.tri([.09, .16, 0], [.56, .1, 0], [.07, 1.05, 0], hc === '#fffaf0' ? '#ff8a5a' : '#fffdf6'); mb.tri([.56, .1, 0], [.09, .16, 0], [.07, 1.05, 0], '#f4ecdc');
    mb.tri([.06, 1.27, 0], [.06, 1.21, 0], [-.06, 1.24, 0], '#e8323a');
    return mb.geo();
  }
  function rowboat() { const mb = new MB(), h = lump(1, 2, 0); { const a = h.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), k = 1 - Math.pow(Math.abs(x), 2) * .6; a.setXYZ(i, x * .3, Math.min(a.getY(i), .2) * .2 - .0, a.getZ(i) * .12 * k); } } mb.add(h, null, grad('#2f7f86', '#58b8b8', -.04, .04)); mb.box(.4, .01, .15, 0, .03, 0, '#8a5a36'); mb.box(.03, .012, .2, .02, .045, 0, '#c9a878'); return mb.geo(); }
  function pier(L) {
    const mb = new MB(), n = Math.round(L / .16);
    for (let k = 0; k < n; k++) mb.box(.15, .025, .5, k * .16 + .08, .2, 0, k & 1 ? '#a8845a' : '#937048');
    for (let k = 0; k <= n; k += 4) for (const s of [-1, 1]) { mb.cyl(.03, .035, .6, 5, k * .16, -.3, s * .22, '#5a4230', true); if (k % 8 === 0) { mb.box(.03, .2, .03, k * .16, .22, s * .24, '#6a4e36'); } }
    mb.box(.5, .025, .9, L + .2, .2, 0, '#a8845a'); for (const [x, z] of [[L, .42], [L + .42, .42], [L, -.42], [L + .42, -.42]]) mb.cyl(.03, .035, .7, 5, x, -.3, z, '#5a4230', true);
    mb.box(.012, .3, .012, L + .4, .22, .4, '#3a3a3a'); mb.add(new (T().OctahedronGeometry)(.035, 0), mat(L + .4, .54, .4), '#ffe9a8');
    return mb.geo();
  }
  function beachSet(seed) { const mb = new MB(), R = rng(seed), P = [['#e8323a', '#fffaf0'], ['#2f7f86', '#fffaf0'], ['#ffd23f', '#ff8a5a'], ['#3a6ea8', '#fffaf0'], ['#ff7aa8', '#fffaf0']][seed % 5]; parasol(mb, 0, 0, 0, .36, .6, P[0], P[1]); lounger(mb, -.2, 0, .12, .2 + R() * .3, P[0]); lounger(mb, .2, 0, .14, -.1 - R() * .3, '#fffaf0'); mb.add(new (T().IcosahedronGeometry)(.05, 0), mat(.42, .05, -.2), R() < .5 ? '#ffd23f' : '#ff5a5a'); return mb.geo(); }
  function hut(seed) {
    const mb = new MB(), c = ['#58b8d8', '#ff8a8a', '#ffd25a', '#8fd08a'][seed % 4];
    for (let k = 0; k < 6; k++) mb.box(.1, .5, .46, -.25 + k * .1, .04, 0, k & 1 ? '#fffaf0' : c); mb.box(.64, .04, .5, 0, 0, 0, '#c9a878');
    gableRoof(mb, .46, .6, .22, .54, '#d8d2c4', '#fffdf6', c, 2); mb.push(mat(0, 0, .232)); door(mb, 0, .06, .16, .32, { col: '#fffaf0', col2: '#ffffff' }); mb.pop();
    return mb.geo();
  }
  function cloud(seed) {
    const mb = new MB(), R = rng(seed), n = 5 + (R() * 3 | 0), cf = (x, y, z, out) => out.copy(col('#b9cfe6')).lerp(col('#ffffff'), clamp((y + .12) / .5, 0, 1));
    for (let k = 0; k < n; k++) { const g = lump(0, seed + k, .14), s = .5 + R() * .5 - Math.abs(k - n / 2) * .08, a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) < -.25) a.setY(i, -.25); mb.add(g, mat((k - n / 2) * .55 + R() * .2, s * .2, (R() - .5) * .5, R() * 6, s * 1.15, s * .8, s), cf); }
    return mb.geo();
  }

  /* ---------- the painted ground ---------- */
  let LIVE = [];   // (the last land's own textures: let go when the next is built — one land shows at a time)
  function texOf(canvas, repeat) {
    const TT = T(), t = new TT.CanvasTexture(canvas); t.anisotropy = 8; if ('colorSpace' in t && TT.SRGBColorSpace) t.colorSpace = TT.SRGBColorSpace; else t.encoding = TT.sRGBEncoding;
    if (repeat) t.wrapS = t.wrapT = TT.RepeatWrapping; LIVE.push(t); return t;
  }
  let DET = null;
  function detailTex() {   // the grain: fine strokes and specks about mid grey (×2 in the shader), tiling
    if (DET) return DET; const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), R = rng(77);
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 5200; i++) { const px = R() * W, py = R() * W, a = R() * 6.28, l = 2 + R() * 5, lt = R() < .5; x.strokeStyle = lt ? `rgba(255,255,255,${.05 + R() * .09})` : `rgba(0,0,0,${.05 + R() * .1})`; x.lineWidth = .7 + R() * .8;
      for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { if (px + ox < -8 || px + ox > W + 8 || py + oy < -8 || py + oy > W + 8) continue; x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } }
    const TT = T(); DET = new TT.CanvasTexture(c); DET.wrapS = DET.wrapT = TT.RepeatWrapping; DET.anisotropy = 4; return DET;
  }
  function groundMat(map, rep1, rep2) {
    const TT = T(), m = new TT.MeshStandardMaterial({ color: 0xffffff, map, vertexColors: true, roughness: 1, metalness: 0 }), det = detailTex();
    m.onBeforeCompile = sh => {
      sh.uniforms.uDet = { value: det };
      sh.fragmentShader = 'uniform sampler2D uDet;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `vec4 gT = texture2D(map, vMapUv);
          float gd = texture2D(uDet, vMapUv * ${rep1.toFixed(1)}).r * 2.0, gd2 = texture2D(uDet, vMapUv * ${rep2.toFixed(1)} + vec2(.37, .11)).r * 2.0;
          float gk = smoothstep(.41, .495, length(vMapUv - .5));
          diffuseColor.rgb *= mix(gT.rgb, vColor.rgb, gk) * mix(1.0, gd * gd2, .85);`)
        .replace('#include <color_fragment>', '');
    };
    m.customProgramCacheKey = () => 'gfground' + rep1.toFixed(0) + '_' + rep2.toFixed(0); LIVE.push(m); return m;
  }
  // a layer: a shape drawn as a mask, then filled through it (fairway stripes inside a stroked path …)
  function layer(P, bb, mask, fill) {   // bb: [x0, z0, x1, z1] (world) — only that part of the scratch canvas is used
    const c = P.scratch, x = c.getContext('2d'), W = c.width, px0 = Math.max(0, Math.floor(bb[0] * P.s + W / 2) - 2), py0 = Math.max(0, Math.floor(bb[1] * P.s + W / 2) - 2), px1 = Math.min(W, Math.ceil(bb[2] * P.s + W / 2) + 2), py1 = Math.min(W, Math.ceil(bb[3] * P.s + W / 2) + 2);
    if (px1 <= px0 || py1 <= py0) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(px0, py0, px1 - px0, py1 - py0);
    x.save(); x.beginPath(); x.rect(px0, py0, px1 - px0, py1 - py0); x.clip();
    x.setTransform(P.s, 0, 0, P.s, W / 2, W / 2); mask(x); x.globalCompositeOperation = 'source-atop'; fill(x, bb); x.restore();
    P.x.save(); P.x.setTransform(1, 0, 0, 1, 0, 0); P.x.drawImage(c, px0, py0, px1 - px0, py1 - py0, px0, py0, px1 - px0, py1 - py0); P.x.restore();
  }
  // stripes over a box (centre cx, cz; half size r), at an angle
  const stripes = (x, cx, cz, r, ang, wd, a, b) => { x.save(); x.translate(cx, cz); x.rotate(ang); const n = Math.ceil(r * 1.45 / wd); for (let i = -n; i <= n; i++) { x.fillStyle = (i & 1) ? a : b; x.fillRect(i * wd, -r * 1.45, wd + .02, r * 2.9); } x.restore(); };
  const pathOf = (x, pts) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
  const blob = (x, cx, cz, r, seed, n) => { const R = rng(seed); x.beginPath(); for (let k = 0; k < (n || 5); k++) { const a = R() * 6.28, d = R() * r * .55, rr = r * (.45 + R() * .4); x.moveTo(cx + Math.cos(a) * d + rr, cz + Math.sin(a) * d * .8); x.arc(cx + Math.cos(a) * d, cz + Math.sin(a) * d * .8, rr, 0, 6.2832); } };
  // Catmull-Rom through the points
  function spline(P, step) {
    const out = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
    out.push(P[P.length - 1]); return out;
  }
  const segD = (x, z, pts) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, L = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d; } return best; };

  /* ---------- shared: sky, placing, the land's mesh ---------- */
  function skyDome(g, stops) {
    const TT = T(), c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); stops.forEach(([t, h]) => gr.addColorStop(t, h)); x.fillStyle = gr; x.fillRect(0, 0, 8, 256);
    const m = new TT.Mesh(new TT.SphereGeometry(330, 24, 10, 0, Math.PI * 2, 0, Math.PI / 1.85), new TT.MeshBasicMaterial({ map: texOf(c), side: TT.BackSide, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = -5; g.add(m);
  }
  let VEG = null, VEG2 = null;
  const vegMat = two => { const TT = T(); if (two) return VEG2 || (VEG2 = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9, flatShading: true, side: TT.DoubleSide })); return VEG || (VEG = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .88, flatShading: true })); };
  // the things placed: kind → [[x, y, z, s, ry, tint, sy]]; one instanced mesh per kind
  function Scatter(g) {
    const L = {}, TT = T();
    return {
      put(kind, x, y, z, s, ry, tint, sy) { (L[kind] || (L[kind] = [])).push([x, y, z, s, ry || 0, tint, sy]); },
      flush(defs) {
        const m4 = new TT.Matrix4(), q = new TT.Quaternion(), up = new TT.Vector3(0, 1, 0), p = new TT.Vector3(), sc = new TT.Vector3(), white = new TT.Color(1, 1, 1);
        for (const k in L) { const d = defs[k]; if (!d) continue; const im = new TT.InstancedMesh(d.geo, d.mat || vegMat(d.two), L[k].length);
          L[k].forEach((a, i) => { q.setFromAxisAngle(up, a[4]); m4.compose(p.set(a[0], a[1], a[2]), q, sc.set(a[3], a[6] || a[3], a[3])); im.setMatrixAt(i, m4); im.setColorAt(i, a[5] || white); });
          im.castShadow = !!d.cast; im.receiveShadow = false; im.frustumCulled = false; g.add(im); }
      },
    };
  }
  const one = (g, geoK, f, x, y, z, s, ry, cast) => { const m = new (T().Mesh)(geo(geoK, f), vegMat()); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry || 0; m.castShadow = cast !== false; g.add(m); return m; };

  /* =====================================================================
     グリーンヒルズ — a resort course on a southern coast
     ===================================================================== */
  function hills(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u;
    const tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 5), N1 = noise2(11), N2 = noise2(23), N3 = noise2(37);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    const TM = {}, t00 = performance.now(), tm = k => { TM[k] = Math.round(performance.now() - t00); };
    skyDome(g, [[0, '#2a78d2'], [.5, '#4c98e4'], [.74, '#7dbcf0'], [.86, '#b4dbf8'], [.915, '#e4f3fd'], [1, '#e4f3fd']]);

    /* --- the lie of the land --- */
    const NX = .62, NZ = -.78, TX = .78, TZ = .62, D0 = rIn + 7 * u;                        // the sea lies far-right
    const LH = [NX * (D0 + 6 * u) - TX * 62, NZ * (D0 + 6 * u) - TZ * 62];                    // the headland the lighthouse stands on
    const ISL = [[NX * (D0 + 70) + TX * 30, NZ * (D0 + 70) + TZ * 30, 9], [NX * (D0 + 120) - TX * 50, NZ * (D0 + 120) - TZ * 50, 14]];
    const sd = (x, z) => x * NX + z * NZ - D0 + (fbm(N3, x / (16 * u), z / (16 * u), 2) - .5) * 9 * u - 16 * u * Math.exp(-((x - LH[0]) ** 2 + (z - LH[1]) ** 2) / (2 * (9 * u) ** 2));   // > 0: the sea
    const SEA = -.3 * u;
    const CH = [-(HW + 5.8 * u), -HD * .2], CHry = Math.PI / 2 - .28;                        // the clubhouse (its front towards the board)
    const POND = [HW + 5.2 * u, HD * .4, 1.6 * u, 1.0 * u];
    const hillK = (x, z) => sstep(rIn + 22 * u, 170, Math.hypot(x, z)) * sstep(2 * u, -40, sd(x, z));
    function height(x, z) {
      const r = Math.hypot(x, z), s = sd(x, z), e = sstep(rIn + .5 * u, rIn + 10 * u, r);
      let h = e * (fbm(N1, x / (10 * u), z / (10 * u), 3) - .5) * 1.1 * u * (1 - sstep(4 * u, 1.5 * u, Math.hypot(x - CH[0], z - CH[1]) - 2 * u)) * (1 - sstep(2 * u, 0, Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]) * 2 * u - 2 * u));
      h += hillK(x, z) * (fbm(N2, x / 70, z / 70, 3) * 46 + fbm(N1, x / 22, z / 22, 2) * 6);
      h *= 1 - sstep(-3.2 * u, -.2 * u, s);                                                    // the beach falls gently to the water
      h -= sstep(-1.6 * u, 3 * u, s) * .9 * u + sstep(3 * u, 40, s) * 6;
      for (const [ix, iz, ir] of ISL) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.6) h += (1 - sstep(0, 1.6, q)) * ir * .9; }
      return h;
    }

    /* --- what stands where (decided first: the paint needs to know, for the shade under things) --- */
    const SC = Scatter(g), AO = [], KEEP = [];
    const keep = (x, z, r) => KEEP.push([x, z, r]);
    const free = (x, z, r) => { for (let i = 0; i < KEEP.length; i++) if (Math.hypot(x - KEEP[i][0], z - KEEP[i][1]) < r + KEEP[i][2]) return false; return true; };
    const tint = (k, warm) => new TT.Color(1, 1, 1).multiplyScalar(k == null ? 1 : k).lerp(new TT.Color(1.12, 1.02, .78), warm || 0);
    const hz = (c, x, z) => c.lerp(col('#cfe6f5'), sstep(110, 300, Math.hypot(x, z)) * .55);
    // the cart path: from the clubhouse down the left of the board, round behind the tee, up the right and away to the pier
    const pierAt = (() => { let dd = 0; const sx = TX * -6 * u, sz = TZ * -6 * u; for (let it = 0; it < 40; it++) { const m = dd; if (sd(NX * m + sx, NZ * m + sz) > -.2 * u) break; dd += .5; } return [NX * dd + sx, NZ * dd + sz]; })();
    const chF = [CH[0] + Math.cos(-CHry + Math.PI / 2) * 0 + 3.3 * o * Math.sin(CHry) + .3 * o * Math.cos(CHry), CH[1] + 3.3 * o * Math.cos(CHry) - .3 * o * Math.sin(CHry)];
    const PATH = spline([chF, [-(HW + 2.9 * u), HD * .1], [-(HW + 2.3 * u), HD * .6], [-(HW * .45 + 1.6 * u), HD + 2.1 * u], [HW * .5 + 1.2 * u, HD + 2.2 * u], [HW + 2.4 * u, HD * .45], [HW + 2.7 * u, -HD * .45], [lerp(HW + 3.1 * u, pierAt[0], .5) - u, lerp(-HD * .45, pierAt[1], .55)], pierAt], .3 * u);
    const BR = spline([[HW + 2.45 * u, HD * .42], [POND[0] - POND[2] * .9, POND[1] + .1 * u], [POND[0] + POND[2] * .95, POND[1] - .1 * u], [POND[0] + POND[2] + 1.9 * u, POND[1] - .5 * u]], .3 * u);   // the branch over the pond's bridge to the gazebo
    const GAZ = [POND[0] + POND[2] + 2.6 * u, POND[1] - .6 * u];
    // the neighbouring holes: a fairway (a curve), a green at its end, bunkers beside
    const FW = [
      { p: [[-(HW + 9 * u), HD + 4 * u], [-(HW + 19 * u), HD + 6.5 * u], [-(HW + 28 * u), HD + 1 * u]], wd: 1.5 * u, ang: .5 },
      { p: [[-1 * u, -HD - 8.5 * u], [-(HW + 9 * u), -HD - 12.5 * u], [-(HW + 22 * u), -HD - 10 * u]], wd: 1.4 * u, ang: -.4 },
      { p: [[HW + 13 * u, HD + 9 * u], [HW + 2 * u, HD + 12.5 * u], [-HW - 4 * u, HD + 10.5 * u]], wd: 1.5 * u, ang: .2 },
    ].map((f, i) => { const pts = spline(f.p, .5 * u), e = pts[pts.length - 1], t = pts[0]; return Object.assign(f, { pts, gr: [e[0], e[1], 2.1 * u, 1.6 * u, i * 1.3], tee: t, bk: [[e[0] + 2.6 * u * Math.cos(i * 2 + 1), e[1] + 2.4 * u * Math.sin(i * 2 + 1), 1.1 * u], [e[0] + 2.8 * u * Math.cos(i * 2 + 3.4), e[1] + 2.3 * u * Math.sin(i * 2 + 3.4), .9 * u], [pts[pts.length >> 1][0] + 2 * u, pts[pts.length >> 1][1] + 1.2 * u, 1.0 * u]] }); });
    const PG = [CH[0] - .5 * u, CH[1] + 5.4 * u, 2.2 * u, 1.5 * u];                            // the practice green by the clubhouse
    const fwD = (x, z) => { let b = 1e9; for (const f of FW) { b = Math.min(b, segD(x, z, f.pts) - f.wd, Math.hypot(x - f.gr[0], z - f.gr[1]) - f.gr[2] - .6 * u); } return b; };
    keep(CH[0], CH[1], 2.7 * u); keep(POND[0], POND[1], POND[2] + .3 * u); keep(GAZ[0], GAZ[1], 1.2 * u); keep(PG[0], PG[1], PG[2] + .4 * u);
    const okLand = (x, z, r, sea) => dBoard(x, z) > r + .35 * u && sd(x, z) < (sea == null ? -1.2 * u : sea) && segD(x, z, PATH) > r + .32 * u && segD(x, z, BR) > r + .28 * u && fwD(x, z) > r && free(x, z, r);
    const behind = (x, z) => z > HD * .2 && Math.abs(x) < HW + 6 * u && Math.hypot(x, z) < rIn + 12 * u;   // (the camera's side: nothing tall)
    const shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .34 : a]);
    const G = ['#ffffff', '#ff7aa8', '#ffd23f', '#c88aff', '#ff8a5a'];
    function plant(kind, x, z, s, tn) { const y = height(x, z); SC.put(kind, x, y - .02 * s, z, s, R() * 6.28, tn ? hz(tn, x, z) : hz(tint(.92 + R() * .16, R() * .25), x, z)); return y; }
    function tree(x, z, s, hero) {
      const k = R(), pine = k < .2, kind = (pine ? 'pine' : 'oak') + (hero && dBoard(x, z) < 3.6 * u ? (R() < .5 ? 'A' : 'B') : 'L'); plant(kind, x, z, s); shade(x, z, s * (pine ? .3 : .36)); keep(x, z, s * .2);
    }
    // a cluster: a big tree, one to three lesser, bushes at their feet, tufts and flowers round them
    function cluster(cx, cz, big, n) {
      if (!okLand(cx, cz, .5 * u)) return false;
      const tall = !behind(cx, cz);
      if (tall) { tree(cx, cz, big * 1.35 * o, true); for (let k = 0; k < n; k++) { const a = R() * 6.28, dd = (.55 + R() * .6) * u, x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd; if (okLand(x, z, .25 * u)) tree(x, z, big * 1.35 * o * (.55 + R() * .3), k === 0); } }
      for (let k = 0; k < 2 + (R() * 3 | 0); k++) { const a = R() * 6.28, dd = (.35 + R() * .8) * u, x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd, s = (.5 + R() * .4) * o; if (!okLand(x, z, .2 * u)) continue; plant(R() < .35 ? 'bushF' : 'bush', x, z, s); shade(x, z, s * .7, .3); keep(x, z, s * .5); }
      for (let k = 0; k < 9; k++) { const a = R() * 6.28, dd = (.3 + R() * 1.3) * u, x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd; if (dBoard(x, z) < .25 * u || sd(x, z) > -1.5 * u || segD(x, z, PATH) < .4 * u) continue; if (k < 6) plant('tuft', x, z, (.24 + R() * .18) * o); else plant('fl' + (R() * 4 | 0), x, z, (.24 + R() * .1) * o, tint(1)); }
      if (R() < .5) { const a = R() * 6.28, x = cx + Math.cos(a) * .7 * u, z = cz + Math.sin(a) * .7 * u; if (okLand(x, z, .15 * u)) { const s = (.18 + R() * .2) * o; plant('rock', x, z, s, tint(.95 + R() * .1)); shade(x, z, s * .9, .3); } }
      return true;
    }
    // the avenue: cypresses in a row beside the path from the clubhouse
    for (let i = 3; i < 26 && i < PATH.length - 1; i += 3) { const [x, z] = PATH[i], dx = PATH[i + 1][0] - x, dz = PATH[i + 1][1] - z, L = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { const px = x - dz / L * s * .6 * u, pz = z + dx / L * s * .6 * u; if (dBoard(px, pz) > .8 * u && Math.hypot(px - CH[0], pz - CH[1]) > 2.5 * u) { plant('cyp', px, pz, (2.4 + R() * .5) * o, tint(.95 + R() * .1)); shade(px, pz, .22 * o); keep(px, pz, .2 * u); } } }
    // clusters all round the board, hugging its outline (a ring of candidate spots: the ones that fit are kept)
    { const n = lo ? 14 : 20; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .2; for (let t = 0; t < 6; t++) { const rr = Math.hypot(HW * Math.cos(a), HD * Math.sin(a)) * .55 + (1.0 + R() * 4) * u + Math.min(HW, HD) * .5, x = Math.cos(a) * rr * (HW > HD ? 1.2 : 1), z = Math.sin(a) * rr; const dB = dBoard(x, z); if (dB > .75 * u && dB < 4.5 * u && cluster(x, z, 1.5 + R() * .5, 1 + (R() * 3 | 0))) break; } } }
    // further out: clusters thinning into woods on the hills; the neighbouring fairways lined with trees
    for (let i = 0; i < (lo ? 18 : 30); i++) { const a = R() * 6.283, r = rIn + (6 + R() * 22) * u; cluster(Math.cos(a) * r, Math.sin(a) * r, 1.5 + R() * .7, 1 + (R() * 3 | 0)); }
    for (let i = 0; i < (lo ? 190 : 310); i++) { const a = R() * 6.283, r = rIn + 26 * u + Math.pow(R(), 1.3) * 190, x = Math.cos(a) * r, z = Math.sin(a) * r; if (sd(x, z) > -3 * u || fwD(x, z) < 1.5 * u || fbm(N2, x / 34, z / 34, 2) < .46) continue; const s = (1.5 + R() * .9) * o * (1 + r / 90); plant(R() < .2 ? 'pineL' : r > rIn + 60 * u ? 'oakF' : 'oakL', x, z, s); }
    // palms: by the beach, and a few about the clubhouse
    for (let i = 0; i < (lo ? 26 : 44); i++) { const t = (R() - .5) * 120, dd = D0 - (1.6 + R() * 3.4) * u; let x = NX * dd + TX * t, z = NZ * dd + TZ * t; const s0 = sd(x, z); x -= NX * (s0 + (1.2 + R() * 2.6) * u); z -= NZ * (s0 + (1.2 + R() * 2.6) * u); if (dBoard(x, z) < 1.2 * u || !free(x, z, .3 * u) || segD(x, z, PATH) < .6 * u) continue; plant('palm' + (i % 3), x, z, (1.9 + R() * .8) * o, tint(.95 + R() * .1)); shade(x, z, .3 * o, .25); keep(x, z, .25 * u); }
    for (const [dx, dz] of [[-2.6, 2.6], [2.9, 1.6], [-3.0, -1.2], [1.2, -2.8]]) { const x = CH[0] + dx * u * .9, z = CH[1] + dz * u * .9; plant('palm' + ((dx + 9) | 0) % 3, x, z, (2.1 + R() * .5) * o, tint(1)); shade(x, z, .3 * o, .25); }
    // tufts and flowers along the board's own edge (the collar's fringe), and drifts of flowers in the rough
    for (let i = 0; i < (lo ? 160 : 300); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.25 + R() * 1.5), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < tr * .22 || segD(x, z, PATH) < .35 * u) continue; if (R() < .78) plant('tuft', x, z, (.2 + R() * .16) * o); else plant('fl' + (R() * 4 | 0), x, z, (.2 + R() * .08) * o, tint(1)); }
    for (let k = 0; k < (lo ? 8 : 12); k++) { const a = R() * 6.283, r = rIn + (1 + R() * 14) * u, cx = Math.cos(a) * r, cz = Math.sin(a) * r, kind = 'fl' + (k % 4); if (!okLand(cx, cz, .6 * u)) continue; for (let i = 0; i < 11; i++) { const b = R() * 6.283, dd = Math.sqrt(R()) * 1.3 * u, x = cx + Math.cos(b) * dd, z = cz + Math.sin(b) * dd * .7; if (okLand(x, z, .05 * u)) plant(kind, x, z, (.22 + R() * .1) * o, tint(1)); } }
    // rocks: a scatter on the shore
    for (let i = 0; i < (lo ? 24 : 44); i++) { const t = (R() - .5) * 150, dd = D0 - 1 * u; let x = NX * dd + TX * t, z = NZ * dd + TZ * t; const s0 = sd(x, z), off = (R() - .35) * 2.4 * u; x -= NX * (s0 + off); z -= NZ * (s0 + off); if (Math.hypot(x - pierAt[0], z - pierAt[1]) < 1.6 * u) continue; const s = (.2 + Math.pow(R(), 2) * .9) * o; SC.put('rock', x, Math.max(height(x, z), SEA - .1 * u) - .05 * s, z, s, R() * 6, hz(tint(.9 + R() * .15), x, z), s * (.7 + R() * .6)); }

    /* --- the picture of the ground --- */
    const RN = rIn + 30 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W;
    const x2 = cv.getContext('2d'), s = W / (2 * RN), P = { x: x2, s, scratch: document.createElement('canvas') }; P.scratch.width = P.scratch.height = W;
    const BASE = '#4d8c38';
    x2.fillStyle = BASE; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2);
    { const Rp = rng(seed + 9), tones = ['rgba(42,100,40,', 'rgba(110,165,62,', 'rgba(60,125,52,', 'rgba(140,165,66,', 'rgba(34,92,44,', 'rgba(96,150,50,'];   // the rough: drifts of lighter and darker growth
      for (let i = 0; i < 900; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.5 + Rp() * Rp() * 5) * u, t = tones[(Rp() * tones.length) | 0], gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.14 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.save(); x2.translate(px, pz); x2.rotate(Rp() * 3); x2.scale(1, .45 + Rp() * .5); x2.translate(-px, -pz); x2.fillRect(px - r, pz - r, r * 2, r * 2); x2.restore(); } }
    // the beach and the sea bed (a soft low picture laid over: where the shore runs is a field, not a shape)
    { const n = 384, lc = document.createElement('canvas'); lc.width = lc.height = n; const lx = lc.getContext('2d'), im = lx.createImageData(n, n), dd = im.data, cs = [[232, 216, 170], [203, 186, 140], [226, 214, 172], [70, 170, 176], [28, 110, 150]];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = (i + .5) / n * 2 * RN - RN, wz = (j + .5) / n * 2 * RN - RN, v = sd(wx, wz) / u, k = (j * n + i) * 4; if (v < -3.6) { dd[k + 3] = 0; continue; }
        let c; if (v < -.5) c = cs[0]; else if (v < .25) { const t = (v + .5) / .75; c = cs[0].map((a, q) => lerp(a, cs[1][q], t)); } else if (v < 2.2) { const t = (v - .25) / 1.95; c = cs[1].map((a, q) => lerp(a, cs[2][q], Math.min(1, t * 3))).map((a, q) => lerp(a, cs[3][q], sstep(.3, 1, t) * .5)); } else { const t = sstep(2.2, 12, v); c = cs[2].map((a, q) => lerp(lerp(a, cs[3][q], .5), cs[4][q], t)); }
        const gn = (fbm(N1, wx / (1.4 * u), wz / (1.4 * u), 2) - .5) * 14; dd[k] = c[0] + gn; dd[k + 1] = c[1] + gn; dd[k + 2] = c[2] + gn; dd[k + 3] = 255 * sstep(-3.5, -2.5 + (fbm(N2, wx / (2 * u), wz / (2 * u), 2) - .5) * 1.4, v); }
      lx.putImageData(im, 0, 0); x2.save(); x2.setTransform(1, 0, 0, 1, 0, 0); x2.imageSmoothingQuality = 'high'; x2.drawImage(lc, 0, 0, W, W); x2.restore(); }
    // the neighbouring holes
    const FAIR = ['#63aa40', '#78bd4e'], GRN = ['#86c85a', '#9cda6c'];
    for (const f of FW) {
      x2.lineCap = x2.lineJoin = 'round';
      pathOf(x2, f.pts); x2.strokeStyle = 'rgba(40,95,35,.28)'; x2.lineWidth = f.wd * 2 + 1.5 * u; x2.stroke();                 // (the deeper rough's edge)
      pathOf(x2, f.pts); x2.strokeStyle = '#5a9c3c'; x2.lineWidth = f.wd * 2 + .8 * u; x2.stroke();                             // the first cut
      { let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const q of f.pts) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); } const bb = [a0 - f.wd, b0 - f.wd, a1 + f.wd, b1 + f.wd], mx = (a0 + a1) / 2, mz = (b0 + b1) / 2, rr = Math.max(a1 - a0, b1 - b0) / 2 + f.wd;
        layer(P, bb, x => { x.lineCap = x.lineJoin = 'round'; pathOf(x, f.pts); x.strokeStyle = '#fff'; x.lineWidth = f.wd * 2; x.stroke(); }, x => { stripes(x, mx, mz, rr, f.ang, .62 * u, FAIR[0], FAIR[1]); stripes(x, mx, mz, rr, f.ang + Math.PI / 2, .62 * u, 'rgba(255,255,255,.07)', 'rgba(0,40,0,.07)'); }); }
      const [gx, gz, ga, gb, grot] = f.gr;
      x2.save(); x2.translate(gx, gz); x2.rotate(grot); x2.beginPath(); x2.ellipse(0, 0, ga + .55 * u, gb + .55 * u, 0, 0, 6.2832); x2.fillStyle = '#62a640'; x2.fill(); x2.restore();   // the fringe
      layer(P, [gx - ga, gz - ga, gx + ga, gz + ga], x => { x.beginPath(); x.ellipse(gx, gz, ga, gb, grot, 0, 6.2832); x.fillStyle = '#fff'; x.fill(); }, x => { stripes(x, gx, gz, ga, .78, .34 * u, GRN[0], GRN[1]); stripes(x, gx, gz, ga, -.78, .34 * u, 'rgba(255,255,255,.1)', 'rgba(0,60,0,.06)'); });
      x2.fillStyle = '#2a3a22'; x2.beginPath(); x2.arc(gx + .3 * u, gz - .2 * u, .07 * u, 0, 6.2832); x2.fill();
      // the tee: a mown box, two markers
      x2.save(); x2.translate(f.tee[0], f.tee[1]); x2.rotate(f.ang); x2.fillStyle = '#62a640'; x2.fillRect(-1.1 * u, -.8 * u, 2.2 * u, 1.6 * u); x2.fillStyle = '#84c658'; x2.fillRect(-.85 * u, -.55 * u, 1.7 * u, 1.1 * u); x2.restore();
      f.bk.forEach(([bx, bz, br], i) => {
        blob(x2, bx + .08 * u, bz + .1 * u, br * 1.12, i * 7 + 3); x2.fillStyle = 'rgba(35,85,30,.5)'; x2.fill();                // the lip's shade
        blob(x2, bx, bz, br * 1.08, i * 7 + 3); x2.fillStyle = '#5a9c3c'; x2.fill();
        blob(x2, bx, bz, br, i * 7 + 3); x2.fillStyle = '#eddfb4'; x2.fill();
        layer(P, [bx - br * 1.6, bz - br * 1.6, bx + br * 1.6, bz + br * 1.6], x => { blob(x, bx, bz, br, i * 7 + 3); x.fillStyle = '#fff'; x.fill(); }, x => { const gr = x.createRadialGradient(bx - br * .2, bz - br * .2, br * .1, bx, bz, br * 1.3); gr.addColorStop(0, 'rgba(255,250,225,.55)'); gr.addColorStop(.7, 'rgba(210,190,140,.0)'); gr.addColorStop(1, 'rgba(150,125,80,.55)'); x.fillStyle = gr; x.fillRect(bx - br * 2, bz - br * 2, br * 4, br * 4); x.strokeStyle = 'rgba(160,140,95,.3)'; x.lineWidth = .05 * u; for (let q = -6; q < 7; q++) { x.beginPath(); x.arc(bx - br * 3, bz + q * .22 * u, br * 3.2, -.5, .5); x.stroke(); } });
      });
    }
    // the practice green
    { const [gx, gz, ga, gb] = PG; x2.beginPath(); x2.ellipse(gx, gz, ga + .5 * u, gb + .5 * u, .3, 0, 6.2832); x2.fillStyle = '#62a640'; x2.fill();
      layer(P, [gx - ga, gz - ga, gx + ga, gz + ga], x => { x.beginPath(); x.ellipse(gx, gz, ga, gb, .3, 0, 6.2832); x.fillStyle = '#fff'; x.fill(); }, x => { stripes(x, gx, gz, ga, .5, .3 * u, GRN[0], GRN[1]); stripes(x, gx, gz, ga, -1.07, .3 * u, 'rgba(255,255,255,.1)', 'rgba(0,60,0,.06)'); });
      for (const [a, b] of [[-.9, .2], [.2, -.4], [1.0, .3]]) { x2.fillStyle = '#2a3a22'; x2.beginPath(); x2.arc(gx + a * u, gz + b * u, .06 * u, 0, 6.2832); x2.fill(); } }
    // the board's own collar: a mown apron hugging its outline, a first cut round that; the shade at its foot
    { const U = (r, fillStyle) => { x2.fillStyle = fillStyle; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.9, 'rgba(34,84,34,.22)'); U(tr * 3.65, '#559838');
      const br = Math.hypot(HW, HD) + tr * 5;
      layer(P, [-HW - tr * 4.5, -HD - tr * 4.5, HW + tr * 4.5, HD + tr * 4.5], x => { x.fillStyle = '#fff'; x.beginPath(); for (const [tx, tz] of tiles) { x.moveTo(tx + tr * 3.2, tz); x.arc(tx, tz, tr * 3.2, 0, 6.2832); } x.fill(); }, x => { stripes(x, 0, 0, br, .7854, .6 * u, lo ? '#5ca23c' : '#5fa63e', lo ? '#68ae42' : '#72b84a'); stripes(x, 0, 0, br, -.7854, .6 * u, 'rgba(255,255,255,.1)', 'rgba(0,45,0,.1)'); });
      for (const [k, a] of [[1.5, .08], [1.36, .1], [1.24, .13], [1.12, .2]]) U(tr * k, `rgba(18,50,20,${a})`); }   // (the shade at the board's foot: a few soft steps)
    // under the paths: worn earth at the edges
    for (const [pp, wd] of [[PATH, .4 * u], [BR, .32 * u]]) { x2.lineCap = x2.lineJoin = 'round'; pathOf(x2, pp); x2.strokeStyle = 'rgba(70,95,45,.35)'; x2.lineWidth = wd + .5 * u; x2.stroke(); pathOf(x2, pp); x2.strokeStyle = 'rgba(190,170,125,.55)'; x2.lineWidth = wd + .16 * u; x2.stroke(); }
    // the pond's bank; flower beds before the clubhouse; the gazebo's lawn
    x2.beginPath(); x2.ellipse(POND[0], POND[1], POND[2] + .35 * u, POND[3] + .35 * u, 0, 0, 6.2832); x2.fillStyle = 'rgba(50,95,45,.5)'; x2.fill();
    x2.beginPath(); x2.ellipse(POND[0], POND[1], POND[2] + .1 * u, POND[3] + .1 * u, 0, 0, 6.2832); x2.fillStyle = '#6f6248'; x2.fill();
    x2.beginPath(); x2.arc(GAZ[0], GAZ[1], 1.25 * u, 0, 6.2832); x2.fillStyle = '#62aa40'; x2.fill();
    x2.beginPath(); x2.arc(CH[0], CH[1], 2.9 * u, 0, 6.2832); x2.fillStyle = 'rgba(98,170,64,.6)'; x2.fill();
    // the shade under everything that stands
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.25); gr.addColorStop(0, `rgba(18,50,22,${aa})`); gr.addColorStop(1, 'rgba(18,50,22,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    { x2.save(); x2.translate(CH[0], CH[1]); x2.rotate(-CHry); for (const [k, a] of [[.5, .1], [.3, .14], [.12, .2]]) { x2.fillStyle = `rgba(20,50,20,${a})`; x2.fillRect((-2.9 - k) * o, (-1.9 - k) * o, (6.4 + 2 * k) * o, (4.9 + 2 * k) * o); } x2.restore(); }
    x2.setTransform(1, 0, 0, 1, 0, 0);

    /* --- the land --- */
    const NR = lo ? 32 : 38, NS = lo ? 80 : 96, RMAX = 330, r0 = rIn * .7, pos = [], uv = [], cl = [], idx = [], c0 = new TT.Color(), c1 = new TT.Color();
    const farCol = (x, z, y, out) => {
      const sv = sd(x, z) / u, r = Math.hypot(x, z);
      out.copy(col(BASE)).lerp(col('#3f7c34'), fbm(N1, x / (8 * u), z / (8 * u), 2) * .7).lerp(col('#3f7f38'), hillK(x, z) * sstep(.42, .6, fbm(N2, x / 34, z / 34, 2)) * .8);
      if (sv > -3.6) { c1.copy(col('#e8d8aa')); if (sv > .25) c1.lerp(col('#46aab0'), sstep(.25, 3, sv) * .5).lerp(col('#1c6e96'), sstep(2.2, 12, sv)); out.lerp(c1, sstep(-3.5, -2.5, sv)); }
      for (const [ix, iz, ir] of ISL) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.5) out.lerp(col(y > SEA + .8 ? '#5c9c3c' : '#e8d8aa'), 1 - sstep(1.1, 1.5, q)); }
      return out.lerp(col('#d5e9f6'), sstep(120, 320, r) * .6);
    };
    pos.push(0, 0, 0); uv.push(.5, .5); cl.push(1, 1, 1);
    for (let i = 0; i <= NR; i++) { const r = i === 0 ? r0 : r0 * Math.pow(RMAX / r0, i / NR); for (let j = 0; j < NS; j++) { const a = j / NS * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z); pos.push(x, y, z); uv.push(x / (2 * RN) + .5, 1 - (z / (2 * RN) + .5)); farCol(x, z, y, c0); cl.push(c0.r, c0.g, c0.b); } }
    for (let j = 0; j < NS; j++) idx.push(0, 1 + (j + 1) % NS, 1 + j);
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + i * NS + j, b = 1 + i * NS + (j + 1) % NS, c = a + NS, e = b + NS; idx.push(a, b, c, b, e, c); }
    const lg = new TT.BufferGeometry(); lg.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); lg.setAttribute('color', new TT.Float32BufferAttribute(cl, 3)); lg.setIndex(idx); lg.computeVertexNormals();
    const land = new TT.Mesh(lg, groundMat(texOf(cv), 2 * RN / (1.15 * u), 2 * RN / (7.3 * u))); land.receiveShadow = true; g.add(land);

    /* --- the water: the sea (clear over the sand, so the shallows are turquoise of themselves), the pond --- */
    const WM = X.golf && X.golf.waterize, white = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 4); return texOf(c, true); })();
    const waterMat = (hex, op) => { const m = new TT.MeshStandardMaterial({ color: col(hex), map: white, roughness: .12, metalness: .05, transparent: op < 1, opacity: op, depthWrite: op >= 1 }); if (WM) WM(m, false); LIVE.push(m); return m; };
    // the sea: its own shader. How far each point lies from the shore is baked into a texture, and from that come
    // the colour of the depth, the surf that rolls in, the lace of the wash at the edge and the calm of the shallows.
    { const n = lo ? 320 : 512, dc = document.createElement('canvas'); dc.width = dc.height = n; const dx2 = dc.getContext('2d'), im = dx2.createImageData(n, n), dd = im.data;
      for (let jj = 0; jj < n; jj++) for (let ii = 0; ii < n; ii++) { const wx = (ii + .5) / n * 700 - 350, wz = (jj + .5) / n * 700 - 350, v = Math.sqrt(clamp((sd(wx, wz) / u + 3) / 43, 0, 1)) * 255, k = (jj * n + ii) * 4; dd[k] = dd[k + 1] = dd[k + 2] = v; dd[k + 3] = 255; }
      dx2.putImageData(im, 0, 0); const dt = new TT.CanvasTexture(dc); dt.flipY = false; dt.generateMipmaps = false; dt.minFilter = dt.magFilter = TT.LinearFilter; if ('colorSpace' in dt) dt.colorSpace = TT.NoColorSpace || ''; LIVE.push(dt);
      const sm = new TT.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uD: { value: dt }, uT: (X.golf && X.golf.WT) || { value: 0 }, uU: { value: u }, uSun: { value: new TT.Vector3(.5, .4, -.62).normalize() } },
        vertexShader: `varying vec3 vV; varying vec2 vL; varying float vDist;
          void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vL = position.xz; vDist = length(mv.xyz); vV = transpose(mat3(modelViewMatrix)) * (-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uD; uniform float uT, uU; uniform vec3 uSun; varying vec3 vV; varying vec2 vL; varying float vDist;
          float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
          float fb(vec2 p) { return vn(p) * .5 + vn(p * 2.03 + 7.) * .3 + vn(p * 4.1 + 13.) * .2; }
          void main() {
            vec2 p = vL / uU; float t = uT, r = texture2D(uD, vL / 700. + .5).r, d = r * r * 43. - 3.;   // d: how far out from the shore (in things' units)
            float rad = length(vL), far = smoothstep(50., 190., rad);                                                   // (far off the fine waves would only shimmer: they fade)
            vec2 g = vec2(0.); float hgt = 0.;
            #define WV(dir, k, sp, a) { float ph = dot(p, dir) * k + t * sp; g += dir * cos(ph) * a * k; hgt += sin(ph) * a; }
            WV(vec2(-.62, .78), .9, 1.1, .34)
            WV(vec2(-.82, .57), 1.7, 1.5, .17)
            WV(vec2(-.30, .95), 2.6, 1.9, .10)
            WV(vec2(.25, .97), 4.3, 2.5, .05 * (1. - far))
            WV(vec2(-.96, .28), 6.4, 3.0, .034 * (1. - far))
            vec2 q = p * 1.6 + vec2(t * .22, -t * .17); float n0 = fb(q); g += (vec2(fb(q + vec2(.3, 0.)), fb(q + vec2(0., .3))) - n0) / .3 * .55 * (1. - far * .8);
            float calm = .25 + .75 * smoothstep(0., 3.5, d);
            vec3 n = normalize(vec3(-g.x * calm * .34, 1., -g.y * calm * .34)), V = normalize(vV);
            float fr = .04 + .6 * pow(1. - clamp(dot(n, V) * 3.2, 0., 1.), 3.);   // (the camera looks from far off, so the angle is always low: the fresnel is eased)
            // the body of the water: turquoise over the sand, blue beyond, navy in the deep; patches of current and cloud shadow
            vec3 c = mix(vec3(.42, .88, .80), vec3(.06, .62, .80), smoothstep(.2, 4.5, d)); c = mix(c, vec3(.05, .42, .74), smoothstep(3.5, 15., d)); c = mix(c, vec3(.04, .31, .64), smoothstep(13., 42., d));
            c *= .84 + .32 * fb(p * .07 + vec2(t * .008, 0.)); c += vec3(.04, .09, .08) * hgt * calm * (1. - far);
            vec3 sky = mix(vec3(.74, .88, .98), vec3(.30, .58, .92), clamp(reflect(-V, n).y * 1.6, 0., 1.)), o = mix(c, sky, fr * .8);
            // the sun on the water: one sharp glint, and a broad field of sparkles that come and go
            vec3 H = normalize(uSun + V); float nh = max(dot(n, H), 0.), sp = pow(nh, 260.) * 1.6, tw = vn(p * 7. + vec2(t * 1.3, 0.)) * vn(p * 11. - vec2(0., t * 1.1)); sp += pow(nh, 36.) * smoothstep(.34, .62, tw) * .9 * (1. - far * .6);
            o += vec3(1., .97, .86) * sp;
            // foam: lines of surf rolling in over the shallows, the lace of the wash at the edge, a few white horses far out
            float lace = fb(p * 3.3 + vec2(t * .05, t * .12)), bend = fb(p * .3) * 6.;
            float crest = smoothstep(.74, .97, sin(d * 1.15 + t * .85 + bend)), band = smoothstep(8.5, 2., d) * smoothstep(.15, .9, d);
            float foam = crest * band * smoothstep(.34, .6, lace + crest * .25);
            float w = .55 + .3 * sin(t * .65 + bend); foam += smoothstep(w, w * .25, d) * smoothstep(.3, .52, lace + .35 * (1. - d / w));
            foam += smoothstep(w + 1.1, w, d) * smoothstep(.56, .7, lace) * .5;
            foam += smoothstep(.8, .9, fb(p * .8 + vec2(t * .1, -t * .08))) * smoothstep(.5, .72, vn(p * 4.6 + t * .35)) * smoothstep(7., 16., d) * .55 * (1. - far);
            foam = clamp(foam, 0., 1.); o = mix(o, vec3(1.), foam * .95);
            float al = max(mix(.3, .97, smoothstep(0., 4., d)), foam);
            o = mix(o, vec3(.86, .94, .99), smoothstep(120., 345., rad) * .92);                         // the haze of the horizon
            gl_FragColor = vec4(pow(o, vec3(2.2)), al);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` });
      LIVE.push(sm); const sea = new TT.Mesh(new TT.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), sm); sea.position.y = SEA; sea.renderOrder = 1; g.add(sea); live = true; }
    { const n = 28, P2 = [0, 0, 0], U2 = [0, 0], I2 = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, rr = 1 + (fbm(N1, Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, 2) - .5) * .28, x = Math.cos(a) * POND[2] * rr, z = Math.sin(a) * POND[3] * rr; P2.push(x, 0, z); U2.push(x / (4 * u), z / (4 * u)); I2.push(0, 1 + (k + 1) % n, 1 + k); }
      const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); q2.setAttribute('uv', new TT.Float32BufferAttribute(U2, 2)); q2.setIndex(I2); q2.computeVertexNormals(); const pm = new TT.Mesh(q2, waterMat('#2f8fb8', 1)); pm.position.set(POND[0], height(POND[0], POND[1]) + .015 * u, POND[1]); g.add(pm);
      for (let k = 0; k < 22; k++) { const a = R() * 6.283, x = POND[0] + Math.cos(a) * (POND[2] + .05 * u), z = POND[1] + Math.sin(a) * (POND[3] + .05 * u); if (segD(x, z, BR) < .6 * u) continue; if (k % 3) SC.put('reed', x, 0, z, (.5 + R() * .4) * o, R() * 6, tint(.95 + R() * .1)); else { const sz = (.14 + R() * .2) * o; SC.put('rock', x, 0, z, sz, R() * 6, tint(.95)); } }
      for (let k = 0; k < 9; k++) { const a = R() * 6.283, dd = Math.sqrt(R()) * .7; SC.put('lily', POND[0] + Math.cos(a) * POND[2] * dd, .02 * u, POND[1] + Math.sin(a) * POND[3] * dd, (.1 + R() * .08) * o, R() * 6, tint(.9 + R() * .2)); } }

    /* --- the paths (paved, kerbed), the fence beside the first stretch --- */
    const pavT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d'), Rp = rng(8); q.fillStyle = '#d9caa6'; q.fillRect(0, 0, 64, 128);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) { const ox = (j & 1) * 10 - 5; q.fillStyle = ['#dccfae', '#d2c29c', '#e3d7b8', '#cdbd97'][(Rp() * 4) | 0]; q.fillRect(6 + i * 18 + ox, j * 16 + 1, 16.5, 14); }
      q.fillStyle = '#b3a482'; q.fillRect(0, 0, 5, 128); q.fillRect(59, 0, 5, 128); q.fillStyle = '#e9dfc6'; q.fillRect(1, 0, 2, 128); q.fillRect(60, 0, 2, 128); return texOf(c, true); })();
    const pavM = new TT.MeshStandardMaterial({ map: pavT, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); LIVE.push(pavM);
    const ribbon = (pts, wd) => { const P2 = [], U2 = [], I2 = []; let acc = 0; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * wd / 2, nz = dx / L * wd / 2; if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        P2.push(pts[i][0] + nx, height(pts[i][0] + nx, pts[i][1] + nz) + .012 * u, pts[i][1] + nz, pts[i][0] - nx, height(pts[i][0] - nx, pts[i][1] - nz) + .012 * u, pts[i][1] - nz); U2.push(0, acc / (wd * 2), 1, acc / (wd * 2)); if (i) { const q = (i - 1) * 2; I2.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
      const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); q2.setAttribute('uv', new TT.Float32BufferAttribute(U2, 2)); q2.setIndex(I2); q2.computeVertexNormals(); const me = new TT.Mesh(q2, pavM); me.receiveShadow = true; g.add(me); };
    ribbon(PATH, .38 * u); ribbon(BR.slice(0, 5), .3 * u); ribbon(BR.slice(-6), .3 * u);
    for (let i = 2; i + 2 < PATH.length && i < 40; i += 2) { const [x, z] = PATH[i], [x1, z1] = PATH[i + 2], dx = x1 - x, dz = z1 - z, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, sgn = (x + nx) ** 2 + (z + nz) ** 2 > x * x + z * z ? 1 : -1, fx = x + nx * sgn * .36 * u, fz = z + nz * sgn * .36 * u; if (Math.hypot(fx - CH[0], fz - CH[1]) < 2.6 * u) continue; SC.put('fence', fx, height(fx, fz), fz, L / 1, -Math.atan2(dz, dx), null, o); }

    /* --- the vignettes --- */
    { const m = one(g, 'club', clubhouse, CH[0], height(CH[0], CH[1]), CH[1], o, CHry); m.receiveShadow = true; }
    { const c = Math.cos(CHry), sn = Math.sin(CHry), L = (lx, lz) => [CH[0] + (lx * c + lz * sn) * o, CH[1] + (-lx * sn + lz * c) * o]; for (const [lx, lz, kind, sc] of [[-3.6, 3.6, 'bushF', .5], [4.2, 3.5, 'bushF', .5], [-3.4, -1.6, 'bush', .6], [4.0, -1.8, 'bush', .55], [.3, 3.9, 'fl1', .2], [-1.2, 3.8, 'fl2', .2], [1.8, 3.8, 'fl0', .2], [-2.4, 3.7, 'fl3', .2], [3.1, 3.8, 'fl1', .2]]) { const [x, z] = L(lx, lz); plant(kind, x, z, sc * o, tint(1)); } }
    for (const [a, b] of [[-.9, .2], [.2, -.4], [1.0, .3]]) SC.put('pin' + ((a + 2) | 0) % 3, PG[0] + a * u, height(PG[0], PG[1]), PG[1] + b * u, o * .8, R() * 6);
    for (const f of FW) SC.put('pin0', f.gr[0] + .3 * u, height(f.gr[0], f.gr[1]), f.gr[1] - .2 * u, o * 1.4, R() * 6);
    { const bp = BR[BR.length >> 1], a = Math.atan2(BR[(BR.length >> 1) + 1][1] - bp[1], BR[(BR.length >> 1) + 1][0] - bp[0]); one(g, 'bridge', bridge, POND[0], .0, POND[1], (POND[2] * 2 + .5 * u) / 1.9, -a); void bp; }
    one(g, 'gazebo', gazebo, GAZ[0], height(GAZ[0], GAZ[1]), GAZ[1], o * 1.25, .4); shade(GAZ[0], GAZ[1], .9 * o);
    // by the tee: the cart on the path, a bench, the hole's sign
    { const i = PATH.findIndex(p => p[1] > HD + 1.6 * u && p[0] > -HW * .2), p = PATH[Math.max(1, i)], q = PATH[Math.max(1, i) + 1] || p; one(g, 'cart', cart, p[0], height(p[0], p[1]) + .02 * u, p[1], o * 1.05, -Math.atan2(q[1] - p[1], q[0] - p[0]));
      let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; }
      one(g, 'bench', bench, tx - 1.9 * u, 0, tz + .9 * u, o * 1.1, .5); one(g, 'sign', sign, tx + 1.7 * u, 0, tz + 1.0 * u, o * 1.1, -.35); }
    // the beach: parasols and loungers, huts in a row, the pier and its boats
    { const along = (t, back) => { let dd = D0 - 30; for (let it = 0; it < 80; it++) { if (sd(NX * dd + TX * t, NZ * dd + TZ * t) > -back) break; dd += .4; } return [NX * dd + TX * t, NZ * dd + TZ * t]; };
      for (let k = 0, t = -34 * u; t < 30 * u; t += (1.9 + R() * 1.6) * u, k++) { const [x, z] = along(t, (1.0 + R() * .9) * u); if (Math.hypot(x - pierAt[0], z - pierAt[1]) < 1.6 * u || dBoard(x, z) < 2 * u) continue; SC.put('beach' + (k % 5), x, height(x, z), z, o * 1.1, R() * 6); shade(x, z, .34 * o, .22); }
      for (let k = 0; k < 6; k++) { const [x, z] = along(-13 * u - k * 1.05 * u, 3.0 * u); SC.put('hut' + (k % 4), x, height(x, z), z, o * 1.25, Math.atan2(NX, NZ)); shade(x, z, .4 * o, .3); }
      const pa = Math.atan2(NZ, NX); one(g, 'pier', () => pier(4.2), pierAt[0], SEA, pierAt[1], o * 1.3, -pa);
      for (const [f, sgn] of [[2.2, 1], [3.6, -1]]) SC.put('rowboat', pierAt[0] + NX * f * o * 1.3 - NZ * sgn * .55 * o, SEA + .01 * u, pierAt[1] + NZ * f * o * 1.3 + NX * sgn * .55 * o, o * 1.3, -pa + .2 * sgn);
      for (let k = 0; k < (lo ? 5 : 9); k++) { const t = (R() - .5) * 200, dd = D0 + 12 + R() * 110, x = NX * dd + TX * t, z = NZ * dd + TZ * t; if (sd(x, z) < 6 * u) continue; SC.put('sail' + (k % 3), x, SEA - .02 * u, z, o * (1.5 + dd / 60), R() * 6.28, hz(tint(1), x, z)); } }
    // the lighthouse on its headland; villas on the slopes; islands with palms
    { const y = height(LH[0], LH[1]); one(g, 'light', lighthouse, LH[0], y - .1, LH[1], o * 2.6, 2.2, false); }
    for (let k = 0, n = 0; k < 400 && n < (lo ? 4 : 6); k++) { const a = R() * 6.283, r = rIn + (20 + R() * 60) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (sd(x, z) > -5 * u || fwD(x, z) < 3 * u || !free(x, z, 3 * u)) continue; const y = Math.min(height(x, z), height(x + o, z + o), height(x - o, z - o)); SC.put('villa' + (n % 3), x, y, z, o * (1.2 + r / 110), Math.atan2(NX * (D0) - x, NZ * D0 - z), hz(tint(1), x, z)); keep(x, z, 3.2 * u); n++; }
    for (const [ix, iz, ir] of ISL) for (let k = 0; k < 7; k++) { const a = R() * 6.283, dd = R() * ir * .5, x = ix + Math.cos(a) * dd, z = iz + Math.sin(a) * dd; SC.put('palm' + (k % 3), x, height(x, z), z, o * (4 + R() * 2), R() * 6, hz(tint(1), x, z)); }

    /* --- far off: ranges of hills in the haze, clouds --- */
    { const P2 = [], C2 = [], I2 = [], n = 96; for (const [rr, h0, h1, lowC, topC, sdv] of [[300, 26, 70, '#bcd6ea', '#9dbdd8', 3], [250, 12, 40, '#b4d2c8', '#8fb8a2', 7]]) { const b = P2.length / 3; for (let k = 0; k <= n; k++) { const a = k / n * 6.2832, x = Math.cos(a) * rr, z = Math.sin(a) * rr, land2 = sstep(30, -60, x * NX + z * NZ - D0), hh = (h0 + (h1 - h0) * Math.pow(fbm(N2, Math.cos(a) * 3 + sdv, Math.sin(a) * 3 + sdv, 3), 1.4) * 1.6) * land2; P2.push(x, -6, z, x, hh, z); const cA = col(lowC), cB = col(topC); C2.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b); if (k) { const q = b + (k - 1) * 2; I2.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
      const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); q2.setAttribute('color', new TT.Float32BufferAttribute(C2, 3)); q2.setIndex(I2); const mm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false, side: TT.DoubleSide }); LIVE.push(mm); g.add(new TT.Mesh(q2, mm)); }
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 9 : 14); k++) { const a = k / 14 * 6.283 + R() * .3, r = 170 + R() * 110, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 62 + R() * 46, Math.sin(a) * r); m.scale.setScalar(13 + R() * 12); m.rotation.y = -a + Math.PI / 2; g.add(m); } }

    SC.flush({
      oakA: { geo: geo('oakA', () => oak(1, 1)), cast: true }, oakB: { geo: geo('oakB', () => oak(2, 1)), cast: true }, oakL: { geo: geo('oakL', () => oak(3, 0)) }, oakF: { geo: geo('oakF', () => oak(4, -1)) },
      pineA: { geo: geo('pineA', () => stonePine(1, 1)), cast: true }, pineB: { geo: geo('pineB', () => stonePine(2, 1)), cast: true }, pineL: { geo: geo('pineL', () => stonePine(3, 0)) },
      cyp: { geo: geo('cyp', () => cypress(1)), cast: true }, palm0: { geo: geo('palm0', () => palm(1)), two: true, cast: true }, palm1: { geo: geo('palm1', () => palm(2)), two: true, cast: true }, palm2: { geo: geo('palm2', () => palm(3)), two: true, cast: true },
      bush: { geo: geo('bush', () => bush(1)), cast: true }, bushF: { geo: geo('bushF', () => bush(2, ['#ff5a8a', '#ffffff', '#ff8ab0'])), cast: true },
      tuft: { geo: geo('tuft', () => tuft(1)), two: true }, fl0: { geo: geo('fl0', () => flowers(1, ['#ffffff', '#fff3c0'])), two: true }, fl1: { geo: geo('fl1', () => flowers(2, ['#ff6f9c', '#ff9ab8'])), two: true }, fl2: { geo: geo('fl2', () => flowers(3, ['#ffd23f', '#ffb020'])), two: true }, fl3: { geo: geo('fl3', () => flowers(4, ['#b58aff', '#8a6aff'])), two: true },
      rock: { geo: geo('rock', () => rock(1)), cast: true }, reed: { geo: geo('reed', () => reeds(1)), two: true },
      lily: { geo: geo('lily', () => { const mb = new MB(); mb.add(new TT.CylinderGeometry(1, 1, .04, 7, 1, false, .5, 5.6), null, '#3f9a4a'); mb.add(new TT.OctahedronGeometry(.3, 0), mat(.2, .2, .1, 0, 1, .7, 1), '#ffb0d0'); return mb.geo(); }), two: true },
      fence: { geo: geo('fence', fence) }, pin0: { geo: geo('pin0', () => pinFlag('#e8323a')), two: true }, pin1: { geo: geo('pin1', () => pinFlag('#ffd23f')), two: true }, pin2: { geo: geo('pin2', () => pinFlag('#3a6ea8')), two: true },
      beach0: { geo: geo('beach0', () => beachSet(0)), two: true }, beach1: { geo: geo('beach1', () => beachSet(1)), two: true }, beach2: { geo: geo('beach2', () => beachSet(2)), two: true }, beach3: { geo: geo('beach3', () => beachSet(3)), two: true }, beach4: { geo: geo('beach4', () => beachSet(4)), two: true },
      hut0: { geo: geo('hut0', () => hut(0)), two: true }, hut1: { geo: geo('hut1', () => hut(1)), two: true }, hut2: { geo: geo('hut2', () => hut(2)), two: true }, hut3: { geo: geo('hut3', () => hut(3)), two: true },
      rowboat: { geo: geo('rowboat', rowboat) }, sail0: { geo: geo('sail0', () => sailboat(0)), two: true }, sail1: { geo: geo('sail1', () => sailboat(1)), two: true }, sail2: { geo: geo('sail2', () => sailboat(2)), two: true },
      villa0: { geo: geo('villa0', () => villa(0)), two: true }, villa1: { geo: geo('villa1', () => villa(1)), two: true }, villa2: { geo: geo('villa2', () => villa(2)), two: true },
    });
    g.userData.dbg = { rIn, u, made: 'scene', TM };
    return g;
  }

  const MAKE = { hills };
  let live = false;   // (a scene with water that moves: the table keeps drawing)
  X.golfScene = {
    live: () => live,
    has: th => !!MAKE[th],
    rest() { live = false; },
    build(th, K, w, d, ex) { live = false; LIVE.forEach(o => { try { o.dispose(); } catch (e) {} }); LIVE = []; const t0 = performance.now(), g = MAKE[th](K, w, d, ex); g.userData.dbg.ms = Math.round(performance.now() - t0); return g; },
  };
})();
