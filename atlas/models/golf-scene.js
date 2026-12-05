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

  function clubhouse(pal) {
    pal = pal || {}; const mb = new MB(), wall = pal.wall || grad('#e4dccb', '#fffaf0', .08, 1.7), stone = pal.stone || '#cbbda3', RL = pal.RL || '#a9482a', RH = pal.RH || '#e08a58', teal = pal.sh || '#2f7f86', teal2 = pal.sh2 || '#245f66', fl = ['#ff5a8a', '#ffd23f', '#ff8a5a', '#ffffff'];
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

  /* ---------- a links by a northern sea: what grows and stands there ---------- */
  function thorn(seed, lite) {   // a hawthorn bent by the wind: the trunk leans, the crown is swept flat to leeward
    const mb = new MB(), R = rng(seed), leaf = grad('#27482a', '#6f8f46', .45, 1.0), bark = '#4a3a2c';
    for (let i = 0; i < 4; i++) { const t0 = i / 4, t1 = (i + 1) / 4, x0 = .5 * t0 * t0, x1 = .5 * t1 * t1; mb.add(new (T().CylinderGeometry)(.035 - i * .005, .045 - i * .005, .2, lite ? 3 : 5, 1, true).translate(0, .1, 0), mat(x0, t0 * .62, 0, 0, 1, 1, 1, 0, -Math.atan2(x1 - x0, .155)), bark); }
    [[.55, .78, 0, .34, .2], [.95, .74, .06, .3, .17], [.25, .8, -.05, .24, .16], [1.3, .66, -.04, .22, .13], [.75, .9, .02, .2, .12]].slice(0, lite ? 3 : 5).forEach(([x, y, z, r, ry], i) => mb.add(lump(i || lite ? 0 : 1, seed + i * 3, .16), mat(x, y, z, R() * 6, r * (lite ? 1.15 : 1), ry * (lite ? 1.15 : 1), r * .8), leaf));
    if (!lite) mb.add(new (T().CylinderGeometry)(.012, .02, .4, 3, 1, true).translate(0, .2, 0), mat(.3, .55, 0, 0, 1, 1, 1, 0, -1.1), bark); return mb.geo();
  }
  function gorse(seed) {   // a dark thicket spotted with yellow
    const mb = new MB(), R = rng(seed), leaf = grad('#22402a', '#4f7a3c', 0, .8);
    [[0, .36, 0, .46], [.4, .3, .1, .34], [-.38, .28, -.12, .36], [.05, .26, .4, .3]].slice(0, 3).forEach(([x, y, z, r], i) => mb.add(lump(0, seed + i * 5, .2), mat(x, y, z, R() * 6, r, r * .78, r), leaf));
    for (let k = 0; k < 14; k++) { const a = R() * 6.28, rr = .2 + R() * .5, y = .4 + R() * .34, x = Math.cos(a) * rr, z = Math.sin(a) * rr, e = .07; mb.tri([x - e, y, z], [x + e, y, z + e * .4], [x, y + e * 1.3, z - e * .3], k % 4 ? '#ffd23f' : '#ffe97a'); } return mb.geo();
  }
  function marram(seed) {   // dune grass: a sheaf of long pale blades leaning with the wind
    const mb = new MB(), R = rng(seed), g = grad('#7f8a4a', '#e6dc9a', 0, 1);
    for (let k = 0; k < 8; k++) { const a = R() * 6.28, r = R() * .16, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + R() * .5, lx = .18 + R() * .3, lz = (R() - .5) * .3, w = .03; mb.tri([x - w, 0, z], [x + w, 0, z], [x + lx * .5, h * .62, z + lz * .5], g); mb.tri([x - w * .6 + lx * .5, h * .6, z + lz * .5], [x + w * .6 + lx * .5, h * .6, z + lz * .5], [x + lx, h, z + lz], g); } return mb.geo();
  }
  function heather(seed) { const mb = new MB(), R = rng(seed); for (let k = 0; k < 4; k++) { const x = (R() - .5) * .8, z = (R() - .5) * .8, r = .2 + R() * .12; mb.add(lump(0, seed + k, .25), mat(x, r * .6, z, R() * 6, r, r * .7, r), k % 3 ? '#9a5fb0' : '#c08ad0'); } return mb.geo(); }
  function cottage(seed) {   // a stone cottage: thick grey walls, a slate roof, a chimney at each gable, a small porch
    const mb = new MB(), R = rng(seed + 3), wall = (x, y, z, out) => out.copy(col('#8f8a80')).lerp(col('#c9c4b8'), clamp(y / .9, 0, 1)).multiplyScalar(.93 + .14 * (Math.sin(x * 37 + y * 53 + z * 29) * .5 + .5));
    mb.box(2.2, .9, 1.3, 0, 0, 0, wall); mb.box(2.26, .1, 1.36, 0, 0, 0, '#6f6a62'); gableRoof(mb, 2.2, 1.3, .7, .9, '#3e4852', '#77848f', wall, 6);
    for (const s of [-1, 1]) { mb.box(.3, .5, .3, s * .95, 1.3, 0, wall); mb.box(.36, .05, .36, s * .95, 1.8, 0, '#6f6a62'); mb.box(.14, .1, .14, s * .95, 1.85, 0, '#a9482a'); }
    mb.push(mat(0, 0, .65)); door(mb, 0, .1, .3, .56, { col: seed & 1 ? '#3a6ea8' : '#a23a2e' }); for (const x of [-.7, .7]) wnd(mb, x, .34, .26, .32, { lite: 1 }); mb.pop();
    mb.box(.5, .04, .3, 0, .7, .8, '#3e4852', 0, .25); for (const s of [-1, 1]) mb.box(.04, .6, .04, s * .2, .1, .92, '#f4efe2');
    mb.push(mat(0, 0, -.65, Math.PI)); for (const x of [-.6, .6]) wnd(mb, x, .34, .26, .32, { lite: 1 }); mb.pop();
    mb.box(.9, .7, .8, 1.5, 0, -.1, wall); { const A = [1.05, .7, .3], B = [1.95, .7, .3], C = [1.95, .7, -.5], D = [1.05, .7, -.5], E = [1.05, 1.0, -.5], F = [1.95, 1.0, -.5]; mb.quad(A, B, F, E, '#55616c'); mb.tri(B, C, F, wall); mb.tri(D, A, E, wall); }
    for (let k = 0; k < 5; k++) mb.add(lump(0, k + seed, .25), mat(-1.3 + R() * .2, .16, .5 - k * .22, k, .14 + R() * .06), grad('#6a665e', '#b0aa9c', 0, .3)); return mb.geo();
  }
  function stoneWall() {   // a run of dry-stone wall, one unit long
    const mb = new MB(), R = rng(5), c = (x, y, z, out) => out.copy(col('#6a665e')).lerp(col('#b8b2a4'), clamp(y / .3, 0, 1)); mb.box(1.02, .2, .14, .5, 0, 0, c);
    for (let k = 0; k < 6; k++) mb.add(lump(0, k, .3), mat(.08 + k * .17, .22, (R() - .5) * .03, R() * 6, .1, .075, .085), c); return mb.geo();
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
  function groundMat(map, rep1, rep2, dk) {   // dk: how strongly the fine grain is laid over the picture (grass .85; smooth made floors less)
    dk = dk == null ? .85 : dk;
    const TT = T(), m = new TT.MeshStandardMaterial({ color: 0xffffff, map, vertexColors: true, roughness: 1, metalness: 0 }), det = detailTex();
    m.onBeforeCompile = sh => {
      sh.uniforms.uDet = { value: det };
      sh.fragmentShader = 'uniform sampler2D uDet;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `vec4 gT = texture2D(map, vMapUv);
          float gd = texture2D(uDet, vMapUv * ${rep1.toFixed(1)}).r * 2.0, gd2 = texture2D(uDet, vMapUv * ${rep2.toFixed(1)} + vec2(.37, .11)).r * 2.0;
          float gk = smoothstep(.41, .495, length(vMapUv - .5));
          diffuseColor.rgb *= mix(gT.rgb, vColor.rgb, gk) * mix(1.0, gd * gd2, ${dk.toFixed(2)});`)
        .replace('#include <color_fragment>', '');
    };
    m.customProgramCacheKey = () => 'gfground' + rep1.toFixed(0) + '_' + rep2.toFixed(0) + '_' + dk.toFixed(2); LIVE.push(m); return m;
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
          im.castShadow = !!d.cast; im.receiveShadow = false; im.frustumCulled = false; im.name = k; g.add(im); }
      },
    };
  }
  const one = (g, geoK, f, x, y, z, s, ry, cast) => { const m = new (T().Mesh)(geo(geoK, f), vegMat()); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry || 0; m.castShadow = cast !== false; g.add(m); return m; };

  /* =====================================================================
     グリーンヒルズ — a resort course on a southern coast
     ===================================================================== */
  function hills(K, w, d, ex, V) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36, LK = V === 'links';   // (LK: シーサイドリンクス — the same coast under a northern sky: dunes, fescue, gorse, stone)
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u;
    const tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 5), N1 = noise2(11), N2 = noise2(23), N3 = noise2(37);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    const TM = {}, t00 = performance.now(), tm = k => { TM[k] = Math.round(performance.now() - t00); };
    skyDome(g, LK ? [[0, '#5d8fc4'], [.5, '#86aed6'], [.74, '#b3cde4'], [.86, '#d6e3ee'], [.915, '#eef2f4'], [1, '#eef2f4']] : [[0, '#2a78d2'], [.5, '#4c98e4'], [.74, '#7dbcf0'], [.86, '#b4dbf8'], [.915, '#e4f3fd'], [1, '#e4f3fd']]);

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
      h += hillK(x, z) * (fbm(N2, x / 70, z / 70, 3) * (LK ? 15 : 46) + fbm(N1, x / 22, z / 22, 2) * 6);
      if (LK) { const dn = sstep(-13 * u, -6 * u, s) * sstep(-2.4 * u, -4.2 * u, s) * sstep(rIn + 1.5 * u, rIn + 6 * u, r); h += dn * (.35 + Math.abs(fbm(N3, x / (3.2 * u), z / (3.2 * u), 2) - .5) * 3.4) * 1.5 * u; }   // (the dunes: a broken ridge behind the beach)
      h *= 1 - sstep(-3.2 * u, -.2 * u, s);                                                    // the beach falls gently to the water
      h -= sstep(-1.6 * u, 3 * u, s) * .9 * u + sstep(3 * u, 40, s) * 6;
      for (const [ix, iz, ir] of ISL) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.6) h += (1 - sstep(0, 1.6, q)) * ir * .9; }
      return h;
    }

    /* --- what stands where (decided first: the paint needs to know, for the shade under things) --- */
    const SC = Scatter(g), AO = [], KEEP = [];
    if (LK) { const put0 = SC.put, Rk = rng(seed + 77);   // the same places, other things: no palms nor parasols; thorn, gorse, marram, cottages, stone walls
      SC.put = (kind, x, y, z, s2, ...a) => { const far = Math.hypot(x, z) > rIn + 24 * u, k = Rk();
        if (/^palm/.test(kind)) { kind = 'marram'; s2 *= .62; } else if (kind === 'cyp') { kind = 'gorse'; s2 *= .3; } else if (/^(beach|hut)/.test(kind)) return; else if (/^villa/.test(kind)) kind = 'cott' + (k * 3 | 0);
        else if (/^(oak|pine)[AB]$/.test(kind)) { kind = 'thorn' + (k < .5 ? 0 : 1); s2 *= .8; } else if (/^(oak|pine)[LF]$/.test(kind)) { if (far && k < .72) return; kind = k < .4 || far ? 'thornL' : k < .75 ? 'gorse' : 'marram'; s2 *= kind === 'gorse' ? .5 : kind === 'marram' ? .5 : .8; }
        else if (kind === 'bushF' || kind === 'bush') kind = 'gorse'; else if (kind === 'tuft') { if (k < .55) { kind = 'marram'; s2 *= 1.5; } } else if (kind === 'fl1' || kind === 'fl3') { kind = 'heath'; s2 *= 1.6; } else if (kind === 'fence') kind = 'wall';
        put0(kind, x, y, z, s2, ...a); }; }
    const keep = (x, z, r) => KEEP.push([x, z, r]);
    const free = (x, z, r) => { for (let i = 0; i < KEEP.length; i++) if (Math.hypot(x - KEEP[i][0], z - KEEP[i][1]) < r + KEEP[i][2]) return false; return true; };
    const tint = (k, warm) => new TT.Color(1, 1, 1).multiplyScalar(k == null ? 1 : k).lerp(new TT.Color(1.12, 1.02, .78), warm || 0).lerp(new TT.Color(1.08, 1.0, .74), LK ? .3 : 0);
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
    if (LK) { x2.globalCompositeOperation = 'color'; x2.fillStyle = 'rgba(168,160,88,.5)'; x2.fillRect(0, 0, W, W); x2.globalCompositeOperation = 'soft-light'; x2.fillStyle = 'rgba(255,236,170,.35)'; x2.fillRect(0, 0, W, W); x2.globalCompositeOperation = 'source-over'; }   // (fescue: the whole picture turned towards straw and olive)

    /* --- the land --- */
    const NR = lo ? 32 : 38, NS = lo ? 80 : 96, RMAX = 330, r0 = rIn * .7, pos = [], uv = [], cl = [], idx = [], c0 = new TT.Color(), c1 = new TT.Color();
    const farCol = (x, z, y, out) => {
      const sv = sd(x, z) / u, r = Math.hypot(x, z);
      out.copy(col(BASE)).lerp(col('#3f7c34'), fbm(N1, x / (8 * u), z / (8 * u), 2) * .7).lerp(col('#3f7f38'), hillK(x, z) * sstep(.42, .6, fbm(N2, x / 34, z / 34, 2)) * .8);
      if (sv > -3.6) { c1.copy(col('#e8d8aa')); if (sv > .25) c1.lerp(col('#46aab0'), sstep(.25, 3, sv) * .5).lerp(col('#1c6e96'), sstep(2.2, 12, sv)); out.lerp(c1, sstep(-3.5, -2.5, sv)); }
      for (const [ix, iz, ir] of ISL) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.5) out.lerp(col(y > SEA + .8 ? '#5c9c3c' : '#e8d8aa'), 1 - sstep(1.1, 1.5, q)); }
      if (LK && sv < -1) out.lerp(col('#9a9a5a'), .5);
      return out.lerp(col(LK ? '#dfe6ea' : '#d5e9f6'), sstep(120, 320, r) * .6);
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
      const sm = new TT.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uD: { value: dt }, uT: (X.golf && X.golf.WT) || { value: 0 }, uU: { value: u }, uSun: { value: new TT.Vector3(.5, .4, -.62).normalize() }, uSat: { value: LK ? .55 : 1 } },
        vertexShader: `varying vec3 vV; varying vec2 vL; varying float vDist;
          void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vL = position.xz; vDist = length(mv.xyz); vV = transpose(mat3(modelViewMatrix)) * (-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D uD; uniform float uT, uU, uSat; uniform vec3 uSun; varying vec3 vV; varying vec2 vL; varying float vDist;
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
            o = mix(vec3(dot(o, vec3(.3, .59, .11))) * vec3(.94, .99, 1.04), o, uSat);   // (a northern sea: greyer)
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
    { const m = LK ? one(g, 'clubL', () => clubhouse({ wall: grad('#a8a297', '#d8d3c6', .08, 1.7), stone: '#7d786e', RL: '#3e4852', RH: '#7b8893', sh: '#2f5a3e', sh2: '#234a31' }), CH[0], height(CH[0], CH[1]), CH[1], o, CHry) : one(g, 'club', clubhouse, CH[0], height(CH[0], CH[1]), CH[1], o, CHry); m.receiveShadow = true; }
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
      thorn0: { geo: geo('thorn0', () => thorn(1)), cast: true }, thorn1: { geo: geo('thorn1', () => thorn(2)), cast: true }, thornL: { geo: geo('thornL', () => thorn(3, 1)), two: true }, gorse: { geo: geo('gorse', () => gorse(1)), two: true, cast: true }, marram: { geo: geo('marram', () => marram(1)), two: true }, heath: { geo: geo('heath', () => heather(1)) },
      cott0: { geo: geo('cott0', () => cottage(0)), two: true }, cott1: { geo: geo('cott1', () => cottage(1)), two: true }, cott2: { geo: geo('cott2', () => cottage(2)), two: true }, wall: { geo: geo('wall', stoneWall) },
      villa0: { geo: geo('villa0', () => villa(0)), two: true }, villa1: { geo: geo('villa1', () => villa(1)), two: true }, villa2: { geo: geo('villa2', () => villa(2)), two: true },
    });
    g.userData.dbg = { rIn, u, made: 'scene', TM };
    return g;
  }

  /* =====================================================================
     おもちゃ箱 — the floor of a child's room: the course is a toy set out on a town play-mat, the other toys round it
     ===================================================================== */
  function toyKit() {
    const TT = T(), K = {};
    const wheel = (mb, x, y, z, r, wd) => { mb.add(new TT.CylinderGeometry(r, r, wd, 10).rotateZ(Math.PI / 2), mat(x, y, z), '#2a2c33'); mb.add(new TT.CylinderGeometry(r * .5, r * .5, wd * 1.08, 6).rotateZ(Math.PI / 2), mat(x, y, z), '#d9dde4'); };
    // a toy car, nose to +z: a rounded body (white: tinted where it is put), a dark band of windows, lamps, four wheels
    K.car = () => { const mb = new MB(), W = '#ffffff';
      mb.box(.52, .2, 1, 0, .1, 0, grad('#d8d8d8', '#ffffff', .1, .3)); mb.box(.46, .19, .5, 0, .3, -.06, W); mb.box(.4, .03, .44, 0, .49, -.06, '#f2f2f2');
      for (const s of [-1, 1]) { mb.quad([s * .232, .33, -.27], [s * .232, .33, .15], [s * .232, .45, .15], [s * .232, .45, -.27], '#27364a'); mb.box(.1, .06, .02, s * .17, .19, .495, '#fff6c8'); mb.box(.1, .05, .02, s * .17, .2, -.515, '#e8323a'); }
      mb.quad([-.2, .33, .192], [.2, .33, .192], [.2, .45, .192], [-.2, .45, .192], '#3a5876'); mb.quad([.2, .33, -.312], [-.2, .33, -.312], [-.2, .45, -.312], [.2, .45, -.312], '#27364a');
      mb.box(.56, .05, .06, 0, .1, .49, '#9aa0aa'); mb.box(.56, .05, .06, 0, .1, -.55, '#9aa0aa');
      for (const [x, z] of [[-.27, .3], [.27, .3], [-.27, -.32], [.27, -.32]]) wheel(mb, x, .12, z, .12, .1); return mb.geo(); };
    K.bus = () => { const mb = new MB();
      mb.box(.6, .62, 1.6, 0, .12, 0, grad('#dcdcdc', '#ffffff', .12, .5)); mb.box(.56, .04, 1.5, 0, .74, 0, '#f4f4f4');
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) mb.quad([s * .302, .42, -.62 + k * .34], [s * .302, .42, -.38 + k * .34], [s * .302, .62, -.38 + k * .34], [s * .302, .62, -.62 + k * .34], '#27364a');
      mb.quad([-.24, .4, .802], [.24, .4, .802], [.24, .64, .802], [-.24, .64, .802], '#3a5876'); for (const s of [-1, 1]) mb.box(.1, .06, .02, s * .2, .2, .8, '#fff6c8');
      for (const [x, z] of [[-.31, .5], [.31, .5], [-.31, -.5], [.31, -.5]]) wheel(mb, x, .14, z, .14, .1); return mb.geo(); };
    // a wooden house: a block with a painted door and windows, a prism roof (the roof takes the tint; the walls stay pale)
    const house = (rf, rf2) => () => { const mb = new MB(), wall = grad('#f1e3c4', '#fff8e6', 0, .7);
      mb.box(1, .7, .8, 0, 0, 0, wall); mb.box(1.04, .06, .84, 0, 0, 0, '#d9c8a3');
      const A = [-.56, .7, .46], B = [.56, .7, .46], C = [.56, .7, -.46], D = [-.56, .7, -.46], E = [0, 1.2, .46], F = [0, 1.2, -.46];
      mb.quad(A, [0, 1.2, .46], F, D, rf); mb.quad([0, 1.2, .46], B, C, F, rf2); mb.tri(A, B, E, '#fff3d6'); mb.tri(C, D, F, '#fff3d6');
      mb.quad([-.1, .06, .402], [.1, .06, .402], [.1, .4, .402], [-.1, .4, .402], '#b5532f'); mb.box(.03, .03, .02, .06, .22, .41, '#ffd23f');
      for (const x of [-.32, .32]) { mb.quad([x - .11, .3, .402], [x + .11, .3, .402], [x + .11, .52, .402], [x - .11, .52, .402], '#7cc4ee'); mb.box(.24, .025, .02, x, .4, .4, '#fffdf4'); mb.box(.025, .24, .02, x, .29, .4, '#fffdf4'); }
      for (const s of [-1, 1]) mb.quad([s * .502, .3, -.14], [s * .502, .3, .14], [s * .502, .52, .14], [s * .502, .52, -.14], '#7cc4ee');
      mb.tri([-.09, .84, .462], [.09, .84, .462], [0, 1.0, .462], '#7cc4ee'); mb.box(.14, .32, .14, .26, .86, -.14, '#c96a4a'); return mb.geo(); };
    K.house0 = house('#e8323a', '#c9252d'); K.house1 = house('#3a8fe0', '#2c74c0'); K.house2 = house('#ff8a1f', '#e07010'); K.house3 = house('#35b86a', '#2a9a56');
    // wooden trees: a dowel and stacked cones / a ball
    K.treeA = () => { const mb = new MB(); mb.cyl(.07, .08, .5, 6, 0, 0, 0, '#c99a62'); mb.cyl(.3, .34, .05, 10, 0, 0, 0, '#d8b27c');
      for (let k = 0; k < 3; k++) mb.add(new TT.ConeGeometry(.42 - k * .1, .5, 8).translate(0, .25, 0), mat(0, .4 + k * .28, 0), grad('#2f9a4a', '#7fd66a', .4 + k * .28, .9 + k * .28)); return mb.geo(); };
    K.treeB = () => { const mb = new MB(); mb.cyl(.07, .08, .6, 6, 0, 0, 0, '#c99a62'); mb.cyl(.3, .34, .05, 10, 0, 0, 0, '#d8b27c'); mb.add(new TT.IcosahedronGeometry(.42, 1), mat(0, .92, 0), grad('#3aa652', '#9be07a', .55, 1.3));
      for (const [x, y, z] of [[.3, 1.0, .2], [-.25, .8, .3], [.1, 1.2, -.28], [-.3, 1.1, -.1]]) mb.add(new TT.OctahedronGeometry(.07, 0), mat(x, y, z), '#ff5a5a'); return mb.geo(); };
    // building blocks (white: tinted where put). A cube with a sunk panel on every face; a cylinder; an arch; a wedge
    K.cube = () => { const mb = new MB(); mb.box(1, 1, 1, 0, 0, 0, '#f2f2f2'); const a = .36, e = .502;
      for (const [nx, ny, nz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const q = (s, t) => nx ? [nx * e, .5 + t * a, s * a * -nx] : nz ? [s * a * nz, .5 + t * a, nz * e] : [s * a, 1.002, -t * a]; mb.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), '#ffffff'); const b = a * .55; const p = (s, t) => nx ? [nx * (e + .002), .5 + t * b, s * b * -nx] : nz ? [s * b * nz, .5 + t * b, nz * (e + .002)] : [s * b, 1.004, -t * b]; mb.tri(p(-1, -1), p(1, -1), p(0, 1), '#c9c9c9'); }
      return mb.geo(); };
    K.cylb = () => { const mb = new MB(); mb.cyl(.5, .5, 1, 14, 0, 0, 0, '#f4f4f4'); mb.cyl(.34, .34, .01, 14, 0, 1, 0, '#ffffff'); return mb.geo(); };
    K.wedge = () => { const mb = new MB(), c = '#f4f4f4', c2 = '#dadada'; const A = [-.5, 0, .5], B = [.5, 0, .5], C = [.5, 0, -.5], D = [-.5, 0, -.5], E = [-.5, .6, 0], F = [.5, .6, 0]; mb.quad(A, B, F, E, c); mb.quad(C, D, E, F, c2); mb.tri(B, C, F, '#ffffff'); mb.tri(D, A, E, '#ffffff'); return mb.geo(); };
    K.arch = () => { const mb = new MB(), c = '#f4f4f4'; mb.box(.3, 1, 1, -.85, 0, 0, c); mb.box(.3, 1, 1, .85, 0, 0, c); mb.box(2, .3, 1, 0, 1, 0, c);
      const n = 6; for (let k = 0; k < n; k++) { const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n, r = .7; for (const z of [.5, -.5]) { const P0 = [Math.cos(a0) * r, .3 + Math.sin(a0) * r * 1.0, z], P1 = [Math.cos(a1) * r, .3 + Math.sin(a1) * r, z], T0 = [P0[0], 1, z], T1 = [P1[0], 1, z]; z > 0 ? mb.quad(P0, T0, T1, P1, c) : mb.quad(P1, T1, T0, P0, c); }
        mb.quad([Math.cos(a1) * r, .3 + Math.sin(a1) * r, .5], [Math.cos(a1) * r, .3 + Math.sin(a1) * r, -.5], [Math.cos(a0) * r, .3 + Math.sin(a0) * r, -.5], [Math.cos(a0) * r, .3 + Math.sin(a0) * r, .5], '#d6d6d6'); }
      return mb.geo(); };
    // studded bricks (white: tinted)
    const brick = (nx, nz) => () => { const mb = new MB(); mb.box(nx * .5, .32, nz * .5, 0, 0, 0, grad('#dedede', '#ffffff', 0, .32)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) mb.cyl(.15, .15, .09, 7, (i - (nx - 1) / 2) * .5, .32, (j - (nz - 1) / 2) * .5, '#ffffff'); return mb.geo(); };
    K.brickA = brick(2, 4); K.brickB = brick(2, 2); K.brickC = brick(1, 2);
    K.marble = () => { const mb = new MB(); mb.add(new TT.IcosahedronGeometry(.5, 1), mat(0, .5, 0), (x, y, z, out) => out.copy(col(Math.sin(x * 9 + y * 5) > .2 ? '#ffffff' : '#d0d0d0'))); return mb.geo(); };
    K.domino = () => { const mb = new MB(); mb.box(.5, 1, .16, 0, 0, 0, grad('#eeeae0', '#fffdf6', 0, 1)); mb.box(.4, .02, .005, 0, .5, .082, '#2a2c33'); for (const [x, y] of [[-.12, .25], [.12, .25], [0, .75], [-.12, .62], [.12, .88]]) mb.box(.07, .07, .005, x, y - .035, .082, '#2a2c33'); return mb.geo(); };
    K.crayon = () => { const mb = new MB(); mb.add(new TT.CylinderGeometry(.09, .09, 1, 7).rotateX(Math.PI / 2), mat(0, .09, 0), '#ffffff'); mb.add(new TT.CylinderGeometry(.093, .093, .5, 7).rotateX(Math.PI / 2), mat(0, .09, -.05), '#e9e9e9'); mb.add(new TT.ConeGeometry(.085, .22, 7).rotateX(Math.PI / 2), mat(0, .09, .61), '#f6f6f6'); return mb.geo(); };
    // a road sign and a traffic light for the mat
    K.sign = () => { const mb = new MB(); mb.cyl(.03, .03, .8, 5, 0, 0, 0, '#cfd3da'); mb.cyl(.16, .2, .05, 8, 0, 0, 0, '#9aa0aa'); mb.add(new TT.CylinderGeometry(.24, .24, .04, 8).rotateX(Math.PI / 2), mat(0, .9, 0), '#e8323a'); mb.box(.3, .07, .05, 0, .865, 0, '#ffffff'); return mb.geo(); };
    K.light = () => { const mb = new MB(); mb.cyl(.035, .035, .9, 5, 0, 0, 0, '#3b3f48'); mb.cyl(.16, .2, .05, 8, 0, 0, 0, '#2a2c33'); mb.box(.2, .5, .16, 0, .9, 0, '#2a2c33'); [['#ff4a4a', 1.26], ['#ffd23f', 1.11], ['#4ade80', .96]].forEach(([c, y]) => mb.add(new TT.OctahedronGeometry(.07, 0), mat(0, y, .08, 0, 1, 1, .5), c)); return mb.geo(); };
    return K;
  }
  // the big toys, each its own mesh (units: about 1 = a block's side)
  function teddy() {
    const mb = new MB(), fur = grad('#a9713f', '#e2b07a', 0, 3.4), pale = '#f3dcb8', L = (x, y, z, sx, sy, sz, c, d) => mb.add(lump(d == null ? 1 : d, x * 7 + y * 3, .04), mat(x, y, z, 0, sx, sy, sz), c || fur);
    L(0, 1.05, 0, 1.0, 1.1, .9); L(0, .95, .62, .62, .7, .4, pale); L(0, 2.55, .05, .82, .78, .78); L(0, 2.38, .7, .36, .3, .3, pale); mb.add(new (T().OctahedronGeometry)(.11, 0), mat(0, 2.5, 1.0), '#3a2a20');
    for (const s of [-1, 1]) { L(s * .6, 3.2, 0, .3, .3, .16, null, 0); L(s * .6, 3.2, .1, .17, .17, .1, pale, 0); mb.add(new (T().OctahedronGeometry)(.08, 0), mat(s * .3, 2.72, .72), '#1d1a18');
      L(s * 1.0, 1.5, .25, .32, .62, .32); L(s * 1.12, .98, .55, .3, .3, .3, null, 0); L(s * .62, .32, .85, .4, .36, .7); L(s * .66, .36, 1.5, .34, .36, .2, pale, 0); }
    mb.box(.9, .16, .1, 0, 1.95, .62, '#e8323a'); mb.tri([-.1, 2.0, .7], [-.6, 2.3, .66], [-.6, 1.75, .66], '#e8323a'); mb.tri([.1, 2.0, .7], [.6, 1.75, .66], [.6, 2.3, .66], '#c9252d'); return mb.geo();
  }
  function robot() {
    const mb = new MB(), body = grad('#5b86c9', '#9cc2f2', .9, 2.4);
    for (const s of [-1, 1]) { mb.box(.36, .9, .46, s * .34, 0, 0, '#d9dde4'); mb.box(.44, .16, .6, s * .34, 0, .06, '#e8323a'); mb.box(.26, .9, .3, s * .98, 1.3, 0, '#d9dde4', 0, 0, s * .16); mb.add(new (T().OctahedronGeometry)(.2, 0), mat(s * 1.12, 1.18, 0), '#ffd23f'); }
    mb.box(1.5, 1.5, .9, 0, .9, 0, body); mb.box(.9, .56, .04, 0, 1.5, .46, '#1f2a44'); [['#ff4a4a', -.26], ['#ffd23f', 0], ['#4ade80', .26]].forEach(([c, x]) => mb.box(.16, .16, .03, x, 1.7, .49, c)); mb.box(.7, .08, .03, 0, 1.56, .49, '#7cc4ee');
    mb.box(.3, .16, .3, 0, 2.4, 0, '#9aa0aa'); mb.box(1.1, .86, .8, 0, 2.56, 0, '#d9dde4'); mb.box(.84, .34, .04, 0, 2.94, .41, '#1f2a44'); for (const s of [-1, 1]) { mb.box(.2, .2, .03, s * .22, 3.0, .44, '#7cf0ff'); mb.box(.1, .3, .3, s * .6, 2.86, 0, '#e8323a'); }
    mb.box(.5, .06, .03, 0, 2.7, .41, '#e8323a'); mb.cyl(.03, .03, .4, 5, 0, 3.42, 0, '#9aa0aa'); mb.add(new (T().OctahedronGeometry)(.12, 0), mat(0, 3.9, 0), '#ff4a4a'); return mb.geo();
  }
  function stacker() {
    const mb = new MB(); mb.cyl(.95, 1.0, .16, 14, 0, 0, 0, '#f1d9a8'); mb.cyl(.1, .12, 2.3, 7, 0, .16, 0, '#e9c98f');
    ['#e8323a', '#ff8a1f', '#ffd23f', '#4ade80', '#3a8fe0', '#a66bd6'].forEach((c, k) => { const r = .9 - k * .11, y = .16 + k * .34; mb.cyl(r * .86, r, .1, 14, 0, y, 0, c); mb.cyl(r, r, .14, 14, 0, y + .1, 0, c, true); mb.cyl(r * .86, r, .1, 14, 0, y + .34, 0, c, false, Math.PI); });
    mb.add(new (T().IcosahedronGeometry)(.22, 0), mat(0, 2.5, 0), '#e8323a'); return mb.geo();
  }
  function xylo() {
    const mb = new MB(); for (const s of [-1, 1]) mb.box(3.4, .22, .16, 0, 0, s * .5, '#e9c98f', s * .1);
    ['#e8323a', '#ff8a1f', '#ffd23f', '#9be07a', '#4ade80', '#3ac4e0', '#3a8fe0', '#a66bd6'].forEach((c, k) => { const L = 1.7 - k * .11; mb.box(.34, .1, L, -1.42 + k * .405, .22, 0, c); for (const s of [-1, 1]) mb.cyl(.045, .045, .03, 6, -1.42 + k * .405, .32, s * (L / 2 - .14), '#f4f4f4'); });
    mb.add(new (T().CylinderGeometry)(.04, .04, 1.9, 6).rotateZ(Math.PI / 2), mat(.3, .08, 1.3, .5), '#d8b27c'); mb.add(new (T().IcosahedronGeometry)(.17, 0), mat(1.13, .17, .84), '#e8323a'); return mb.geo();
  }
  function ballToy() { const cs = ['#e8323a', '#ffffff', '#3a8fe0', '#ffffff', '#ffd23f', '#ffffff']; const mb = new MB(); mb.add(new (T().IcosahedronGeometry)(1, 2), mat(0, 1, 0), (x, y, z, out) => out.copy(col(cs[Math.floor((Math.atan2(z, x) / 6.2832 + .5) * 6) % 6])).multiplyScalar(Math.abs(y - 1) > .93 ? .9 : 1)); return mb.geo(); }
  function duck() { const mb = new MB(), y = grad('#f3b61a', '#ffe36a', 0, 1.5); mb.add(lump(1, 3, .03), mat(0, .55, 0, 0, .8, .55, 1.0), y); mb.add(lump(1, 5, .03), mat(0, 1.2, .45, 0, .46, .46, .46), y); mb.add(lump(0, 7, .05), mat(0, .8, -.9, 0, .3, .3, .4, -.5), y);
    mb.box(.3, .1, .34, 0, 1.08, .8, '#ff8a1f'); for (const s of [-1, 1]) { mb.add(new (T().OctahedronGeometry)(.06, 0), mat(s * .25, 1.34, .78), '#1d1a18'); mb.add(lump(0, 9, .05), mat(s * .7, .62, -.1, 0, .16, .34, .6), '#f0ac10'); } return mb.geo(); }
  function spinTop() { const mb = new MB(); mb.add(new (T().ConeGeometry)(.8, 1, 12).rotateX(Math.PI).translate(0, .5, 0), null, (x, y, z, out) => out.copy(col(['#e8323a', '#ffd23f', '#3a8fe0'][Math.floor(y * 5.9) % 3])));
    mb.cyl(.8, .8, .16, 12, 0, 1, 0, '#ffffff', true); mb.cyl(.3, .8, .26, 12, 0, 1.16, 0, '#4ade80'); mb.cyl(.06, .08, .7, 6, 0, 1.4, 0, '#d8b27c'); mb.add(new (T().IcosahedronGeometry)(.13, 0), mat(0, 2.14, 0), '#e8323a'); return mb.geo(); }
  function sorter() { const mb = new MB(); mb.box(2, 2, 2, 0, 0, 0, grad('#f3b61a', '#ffe07a', 0, 2)); const e = 1.003, hole = '#7a4d12';
    mb.quad([-.5, 2.002, .5], [.5, 2.002, .5], [.5, 2.002, -.5], [-.5, 2.002, -.5], hole); mb.tri([-.4, .6, e], [.4, .6, e], [0, 1.4, e], hole); mb.quad([e, .6, .4], [e, .6, -.4], [e, 1.4, -.4], [e, 1.4, .4], hole);
    mb.add(new (T().CylinderGeometry)(.42, .42, .01, 12).rotateZ(Math.PI / 2), mat(-e, 1, 0), hole); mb.cyl(.38, .38, .7, 12, 1.9, 0, 1.3, '#e8323a'); mb.box(.7, .7, .7, -.6, 0, 2.0, '#3a8fe0', .5);
    { const A = [2.2, 0, -.3], B = [3.0, 0, -.3], C = [2.6, 0, -1.0], h = .6; mb.tri([A[0], h, A[2]], [B[0], h, B[2]], [C[0], h, C[2]], '#4ade80'); for (const [p, q] of [[A, B], [B, C], [C, A]]) mb.quad(p, q, [q[0], h, q[2]], [p[0], h, p[2]], '#35c26c'); } return mb.geo(); }
  function castle() {   // a keep of building blocks: towers of cubes and cylinders, an arched gate, wedge roofs, a flag
    const mb = new MB(), C = ['#e8323a', '#3a8fe0', '#ffd23f', '#4ade80', '#ff8a1f', '#a66bd6', '#f3ead8'], Rr = rng(8), pick = () => C[Rr() * C.length | 0], bl = (x, y, z, sx, sy, sz, c, ry) => { mb.box(sx, sy, sz, x, y, z, c || pick(), ry || 0); mb.box(sx * .7, .012, sz * .7, x, y + sy, z, '#ffffff', ry || 0); };
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) bl(s * 2.6, k, 0, 1, 1, 1, null, (Rr() - .5) * .12); mb.cyl(.5, .5, 1, 12, s * 2.6, 4, 0, pick()); mb.add(new (T().ConeGeometry)(.66, 1.1, 12).translate(0, .55, 0), mat(s * 2.6, 5, 0), s > 0 ? '#e8323a' : '#3a8fe0');
      for (let k = 0; k < 2; k++) bl(s * 1.55, k, .1, 1, 1, 1, null, (Rr() - .5) * .1); bl(s * 1.55, 2, .1, 1, .5, 1); for (let k = 0; k < 3; k++) bl(s * 2.5, k, -1.9, 1, 1, 1, null, (Rr() - .5) * .14); { const x = s * 2.5, y = 3, z = -1.9; mb.quad([x - .5, y, z + .5], [x + .5, y, z + .5], [x + .5, y + .6, z], [x - .5, y + .6, z], '#ffd23f'); mb.quad([x + .5, y, z - .5], [x - .5, y, z - .5], [x - .5, y + .6, z], [x + .5, y + .6, z], '#e0b420'); mb.tri([x + .5, y, z + .5], [x + .5, y, z - .5], [x + .5, y + .6, z], '#ffe07a'); mb.tri([x - .5, y, z - .5], [x - .5, y, z + .5], [x - .5, y + .6, z], '#ffe07a'); } }
    mb.box(.6, 1.6, 1, -.75, 0, .1, '#f3ead8'); mb.box(.6, 1.6, 1, .75, 0, .1, '#f3ead8'); mb.box(2.1, .5, 1, 0, 1.6, .1, '#4ade80'); mb.box(2.1, .5, 1, 0, 2.1, .1, '#ff8a1f', .04);
    for (let k = -1; k <= 1; k++) mb.box(.5, .5, .5, k * .8, 2.6, .1, k ? '#3a8fe0' : '#e8323a'); for (let k = 0; k < 4; k++) bl(-1.5 + k, 0, -1.9, 1, 1, 1); for (let k = 0; k < 3; k++) bl(-1 + k, 1, -1.9, 1, 1, 1, null, (Rr() - .5) * .1);
    mb.cyl(.03, .03, 1.6, 5, 0, 3.1, .1, '#d8b27c'); mb.tri([0, 4.7, .1], [0, 4.2, .1], [.8, 4.45, .14], '#ffd23f'); mb.tri([0, 4.2, .1], [0, 4.7, .1], [.8, 4.45, .14], '#ffd23f');
    bl(3.9, 0, 1.2, 1, 1, 1, '#a66bd6', .5); bl(-4.0, 0, .9, 1, 1, 1, '#ffd23f', -.3); mb.cyl(.5, .5, 1, 12, 3.6, 0, -.6, '#4ade80'); return mb.geo();
  }
  function trainOf() {   // a wooden engine and three wagons in a gentle curve (nose to +x)
    const mb = new MB(), wh = (x, z) => { mb.add(new (T().CylinderGeometry)(.2, .2, .1, 10).rotateX(Math.PI / 2), mat(x, .2, z), '#e8323a'); mb.add(new (T().CylinderGeometry)(.08, .08, .12, 6).rotateX(Math.PI / 2), mat(x, .2, z), '#ffd23f'); };
    const car = (x, z, ry, f) => { mb.push(mat(x, 0, z, ry)); mb.box(1.5, .2, .7, 0, .22, 0, '#e9c98f'); for (const a of [-.48, .48]) for (const b of [-.4, .4]) wh(a, b); f(); mb.add(new (T().CylinderGeometry)(.05, .05, .5, 5).rotateZ(Math.PI / 2), mat(-.95, .32, 0), '#9aa0aa'); mb.pop(); };
    car(0, 0, 0, () => { mb.add(new (T().CylinderGeometry)(.3, .3, .9, 12).rotateZ(Math.PI / 2), mat(.26, .72, 0), '#3a8fe0'); mb.add(new (T().CylinderGeometry)(.31, .31, .1, 12).rotateZ(Math.PI / 2), mat(.66, .72, 0), '#ffd23f'); mb.box(.6, .8, .66, -.45, .42, 0, '#e8323a'); mb.box(.72, .08, .76, -.45, 1.22, 0, '#ffd23f'); mb.cyl(.09, .12, .36, 8, .42, 1.0, 0, '#2a2c33'); mb.cyl(.15, .1, .1, 8, .42, 1.36, 0, '#2a2c33'); mb.cyl(.1, .1, .12, 8, .02, 1.0, 0, '#ffd23f'); for (const s of [-1, 1]) mb.quad([-.3, .78, s * .332], [-.6, .78, s * .332], [-.6, 1.08, s * .332], [-.3, 1.08, s * .332], '#fff6c8'); });
    car(-1.95, .12, .1, () => { mb.box(1.3, .5, .6, 0, .42, 0, '#4ade80'); for (let k = 0; k < 3; k++) mb.add(lump(0, k, .2), mat(-.35 + k * .35, .98, (k - 1) * .06, k, .26, .2, .24), '#3b3f48'); });
    car(-3.85, .46, .22, () => { mb.box(1.3, .12, .6, 0, .42, 0, '#ffd23f'); for (let k = 0; k < 3; k++) mb.add(new (T().CylinderGeometry)(.15, .15, 1.2, 8).rotateZ(Math.PI / 2), mat(0, .68 + (k === 2 ? .26 : 0), k === 2 ? 0 : (k - .5) * .32), '#c99a62'); });
    car(-5.65, 1.05, .36, () => { mb.box(1.2, .7, .6, 0, .42, 0, '#e8323a'); mb.box(1.3, .08, .7, 0, 1.12, 0, '#f3ead8'); for (const s of [-1, 1]) mb.quad([-.3, .62, s * .302], [.3, .62, s * .302], [.3, .96, s * .302], [-.3, .96, s * .302], '#fff6c8'); }); return mb.geo();
  }
  function furniture(RM, u) {   // against the walls, far off and big: a toy chest, a bookcase, a bed, a window with curtains
    const mb = new MB(), R = rng(31), bk = ['#e8323a', '#3a8fe0', '#ffd23f', '#4ade80', '#ff8a1f', '#a66bd6', '#f3ead8', '#2f7f86', '#ff7aa8'];
    // the chest (back left), its lid up, things looking out
    mb.push(mat(-RM * .52, 0, -RM + 6 * u, .0, u, u, u)); mb.box(15, 6.4, 7.4, 0, 0, 0, grad('#c7402e', '#ef6a4d', 0, 6.4)); for (const x of [-7.2, 7.2]) mb.box(.8, 6.6, 7.6, x, 0, 0, '#ffd23f'); mb.box(15.4, .8, 7.6, 0, 0, 0, '#ffd23f'); mb.box(15.2, .6, 7.2, 0, 6.2, -3.9, '#d94f38', 0, -1.25);
    mb.add(new (T().IcosahedronGeometry)(2.2, 1), mat(-3.6, 6.6, .4), (x, y, z, out) => out.copy(col(Math.sin(x * .9 / u) > 0 ? '#3a8fe0' : '#ffffff'))); mb.box(2.4, 2.4, 2.4, 2.2, 5.6, .6, '#4ade80', .5, .3); mb.cyl(.3, .3, 6, 6, 5.2, 4.4, 1, '#d8b27c', false, .3, -.4); mb.pop();
    // the bookcase (left wall)
    mb.push(mat(-RM + 3.2 * u, 0, RM * .05, Math.PI / 2, u, u, u)); mb.box(26, 30, 5.6, 0, 0, 0, '#f1e3c4'); mb.box(24.8, 28.6, .2, 0, .8, 2.72, '#b98e5c');
    for (let s = 0; s < 4; s++) { const y = 1 + s * 7; mb.box(25, .5, 5.4, 0, y - .5, .1, '#fff8e6'); let x = -12; while (x < 11) { const wd = .7 + R() * .9, h = 4 + R() * 2.2, lean = R() < .12 ? .22 : 0; mb.box(wd, h, 3.8, x + wd / 2, y, .8, bk[R() * bk.length | 0], 0, 0, -lean); x += wd + .06 + lean * 1.4; if (R() < .1) { mb.add(new (T().IcosahedronGeometry)(1.4, 1), mat(x + 1.6, y + 1.4, 1), bk[R() * 6 | 0]); x += 3.4; } } }
    mb.pop();
    // the bed (right wall): legs, a mattress, a patchwork quilt hanging over the side, a pillow
    mb.push(mat(RM - 9 * u, 0, -RM * .3, 0, u, u, u)); for (const [x, z] of [[-8, -15], [8, -15], [-8, 15], [8, 15]]) mb.box(1.4, 7, 1.4, x, 0, z, '#f1e3c4'); mb.box(17.4, 2, 31.4, 0, 6, 0, '#f1e3c4'); mb.box(16.6, 2.6, 30.6, 0, 8, 0, '#ffffff'); mb.box(17.4, 9, 1.2, 0, 6, -15.6, '#f1e3c4');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const c = bk[(i * 3 + j * 5 + (i * j) % 3) % 6]; mb.box(2.86, .12, 2.86, -7.15 + i * 2.86, 10.6, -9.6 + j * 2.86, c); if (!i) mb.box(.12, 5 + ((j * 7) % 3) * .5, 2.86, -8.72, 5.7 - ((j * 7) % 3) * .5, -9.6 + j * 2.86, c); }
    mb.add(lump(1, 4, .05), mat(0, 11.4, -12.6, 0, 5.4, 1.5, 2.4), '#fff8e6'); mb.pop();
    return mb.geo();
  }
  function toy(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const R = rng(Math.round(HW * 37 + HD * 91 + tiles.length) + 3), RM = rIn + 44 * u, WH = 46 * u;
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    const KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const toyM = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .5, flatShading: true }), toyM2 = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .5, flatShading: true, side: TT.DoubleSide }); LIVE.push(toyM, toyM2);
    const C7 = ['#e8323a', '#3a8fe0', '#ffd23f', '#4ade80', '#ff8a1f', '#a66bd6', '#ff7aa8'].map(h => col(h).clone()), tintOf = () => C7[R() * C7.length | 0];
    const noiseOn = (x, W, H, a) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'overlay'; x.globalAlpha = a; x.fillStyle = x.createPattern(detailTex().image, 'repeat'); x.fillRect(0, 0, W, H); x.restore(); };

    /* --- the room: wallpaper over a white dado, a skirting board; seen from inside only (the camera stands outside) --- */
    { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 4; i++) { x.fillStyle = ['#f6e2c8', '#f9ead6'][i & 1]; x.fillRect(i * 64 + 20, 0, 24, 330); }
      const star = (cx, cy, r, c2) => { x.fillStyle = c2; x.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k & 1 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
      [[64, 60, '#ffd98a'], [192, 120, '#ffc2c2'], [64, 200, '#bfe3ff'], [192, 270, '#ffd98a'], [128, 30, '#c9efc0'], [0, 150, '#ffc2c2'], [128, 235, '#bfe3ff']].forEach(([a, b, c2]) => { star(a, b, 11, c2); if (!a) star(256, b, 11, c2); });
      x.fillStyle = '#e9cfa6'; x.fillRect(0, 330, 256, 10); x.fillStyle = '#fffaf0'; x.fillRect(0, 340, 256, 172); x.strokeStyle = '#eadfca'; x.lineWidth = 4; for (let i = 0; i < 2; i++) x.strokeRect(i * 128 + 14, 356, 100, 118); x.fillStyle = '#f3e8d2'; x.fillRect(0, 488, 256, 24); noiseOn(x, 256, 512, .25);
      const t = texOf(c, true); t.repeat.set(2 * RM / (12 * u), 1); const wm = new TT.MeshStandardMaterial({ map: t, roughness: .95, side: TT.BackSide }); LIVE.push(wm);
      const box = new TT.Mesh(new TT.CylinderGeometry(RM * Math.SQRT2, RM * Math.SQRT2, WH, 4, 1, true).rotateY(Math.PI / 4).translate(0, WH / 2, 0), wm); g.add(box); }
    /* --- the floor: oak boards --- */
    { const W = 512, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), Rf = rng(6), tones = ['#d9a868', '#e2b47a', '#cf9c5c', '#e6bc86', '#d4a364', '#dcae72'];
      for (let r = 0; r < 8; r++) { let px = -Rf() * 200; while (px < W) { const len = 180 + Rf() * 240; x.fillStyle = tones[Rf() * tones.length | 0]; x.fillRect(px, r * 64, len, 64);
          for (let k = 0; k < 16; k++) { x.strokeStyle = `rgba(${Rf() < .5 ? '120,70,20' : '255,235,190'},${.05 + Rf() * .08})`; x.lineWidth = .6 + Rf(); const y0 = r * 64 + 3 + Rf() * 58; x.beginPath(); x.moveTo(px, y0); x.bezierCurveTo(px + len * .3, y0 + (Rf() - .5) * 7, px + len * .6, y0 + (Rf() - .5) * 7, px + len, y0 + (Rf() - .5) * 4); x.stroke(); }
          if (Rf() < .35) { const kx = px + 20 + Rf() * (len - 40), ky = r * 64 + 14 + Rf() * 36; for (let q = 4; q > 0; q--) { x.strokeStyle = `rgba(110,62,20,${.1 + q * .04})`; x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, q * 2.2, q * 1.3, 0, 0, 6.2832); x.stroke(); } }
          x.fillStyle = 'rgba(70,38,10,.5)'; x.fillRect(px + len - 1, r * 64, 2, 64); for (const ox of [-W, W]) { x.drawImage(c, Math.max(0, px), r * 64, Math.min(len, W - Math.max(0, px)), 64, Math.max(0, px) + ox, r * 64, Math.min(len, W - Math.max(0, px)), 64); } px += len; }
        x.fillStyle = 'rgba(70,38,10,.55)'; x.fillRect(0, r * 64, W, 1.5); x.fillStyle = 'rgba(255,240,205,.25)'; x.fillRect(0, r * 64 + 2, W, 1); }
      noiseOn(x, W, W, .3); const t = texOf(c, true); t.repeat.set(2 * RM / (9.6 * u), 2 * RM / (9.6 * u));
      const fm = new TT.MeshStandardMaterial({ map: t, roughness: .62 }); LIVE.push(fm); const fl = new TT.Mesh(new TT.PlaneGeometry(2 * RM, 2 * RM).rotateX(-Math.PI / 2), fm); fl.receiveShadow = true; g.add(fl); }

    /* --- the play-mat: a little town drawn from above. A ring road round the course, streets to the edges, parks, a pond, a car park --- */
    const MX = HW + 7.4 * u, MZ = HD + 6.4 * u, RX = HW + 3.9 * u, RZ = HD + 3.3 * u, RC = 2.6 * u, RW = 1.5 * u;
    const rrect = (hx, hz, r, step) => { const P = [], arc = (cx, cz, a0) => { for (let k = 0; k <= 8; k++) { const a = a0 + k / 8 * Math.PI / 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; arc(hx - r, hz - r, 0); arc(-hx + r, hz - r, Math.PI / 2); arc(-hx + r, -hz + r, Math.PI); arc(hx - r, -hz + r, Math.PI * 1.5); P.push(P[0]); return spline(P, step || .5 * u); };
    const RING = rrect(RX, RZ, RC);
    const SP = [[[RX, 0], [MX, 0]], [[-RX, 0], [-MX, 0]], [[0, RZ], [0, MZ]], [[0, -RZ], [0, -MZ]]];
    { const s = (lo ? 1024 : 2048) / (2 * Math.max(MX, MZ)), CW = Math.round(2 * MX * s), CH = Math.round(2 * MZ * s), c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d'), Rp = rng(12);
      x.setTransform(s, 0, 0, s, CW / 2, CH / 2); x.lineCap = 'round'; x.lineJoin = 'round';
      const rr = (hx, hz, r) => { x.beginPath(); x.moveTo(-hx + r, -hz); x.arcTo(hx, -hz, hx, hz, r); x.arcTo(hx, hz, -hx, hz, r); x.arcTo(-hx, hz, -hx, -hz, r); x.arcTo(-hx, -hz, hx, -hz, r); x.closePath(); };
      rr(MX, MZ, 1.2 * u); x.fillStyle = '#f6ead0'; x.fill(); rr(MX - .5 * u, MZ - .5 * u, .9 * u); x.fillStyle = '#93d17e'; x.fill();
      for (let i = 0; i < 260; i++) { const px = (Rp() * 2 - 1) * MX, pz = (Rp() * 2 - 1) * MZ, r = (.6 + Rp() * 2.4) * u, gr = x.createRadialGradient(px, pz, 0, px, pz, r), t = Rp() < .5 ? 'rgba(120,200,110,' : 'rgba(170,225,140,'; gr.addColorStop(0, t + '.35)'); gr.addColorStop(1, t + '0)'); x.fillStyle = gr; x.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // plots: a park with a pond, a pitch, a car park, a sand pit, flower beds
      const plot = (cx, cz, hw2, hz2, f) => { x.save(); x.translate(cx, cz); f(hw2, hz2); x.restore(); };
      const SX = (MX + RX) / 2 + .2 * u, SZ2 = (MZ + RZ) / 2 + .15 * u, sw = (MX - RX - RW / 2 - .9 * u) / 2, sz2 = (MZ - RZ - RW / 2 - .9 * u) / 2;
      plot(-MX * .5, -SZ2, MX * .32, sz2, (a, b) => { x.fillStyle = '#74c267'; x.beginPath(); x.roundRect(-a, -b, 2 * a, 2 * b, .5 * u); x.fill(); x.fillStyle = '#e9f7ff'; x.beginPath(); x.ellipse(-a * .3, 0, a * .42, b * .62, .1, 0, 6.2832); x.fill(); x.fillStyle = '#6cc3f0'; x.beginPath(); x.ellipse(-a * .3, 0, a * .38, b * .52, .1, 0, 6.2832); x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = .05 * u; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(-a * .3 + (k - 1) * a * .16, (k - 1) * b * .14, .22 * u, .2, 2.2); x.stroke(); } x.fillStyle = '#f4dfa4'; x.beginPath(); x.ellipse(a * .55, b * .1, a * .26, b * .5, 0, 0, 6.2832); x.fill(); });
      plot(MX * .5, -SZ2, MX * .3, sz2, (a, b) => { x.fillStyle = '#5fb85a'; x.fillRect(-a, -b, 2 * a, 2 * b); for (let k = 0; k < 6; k++) if (k & 1) { x.fillStyle = '#6cc466'; x.fillRect(-a + k * a / 3, -b, a / 3, 2 * b); } x.strokeStyle = '#fff'; x.lineWidth = .07 * u; x.strokeRect(-a + .15 * u, -b + .15 * u, 2 * a - .3 * u, 2 * b - .3 * u); x.beginPath(); x.moveTo(0, -b + .15 * u); x.lineTo(0, b - .15 * u); x.stroke(); x.beginPath(); x.arc(0, 0, b * .36, 0, 6.2832); x.stroke(); for (const sg of [-1, 1]) x.strokeRect(sg > 0 ? a - .15 * u - b * .4 : -a + .15 * u, -b * .45, b * .4, b * .9); });
      plot(MX * .52, SZ2, MX * .3, sz2, (a, b) => { x.fillStyle = '#8b919b'; x.beginPath(); x.roundRect(-a, -b, 2 * a, 2 * b, .3 * u); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = .06 * u; const n = Math.max(3, Math.floor(2 * a / (.9 * u))); for (let k = 0; k <= n; k++) { const px = -a + .2 * u + k * (2 * a - .4 * u) / n; x.beginPath(); x.moveTo(px, -b + .1 * u); x.lineTo(px, -b * .1); x.stroke(); } x.fillStyle = '#3a8fe0'; x.fillRect(a - 1.0 * u, b * .25, .7 * u, .7 * u * .9); x.fillStyle = '#fff'; x.font = `900 ${.6 * u}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', a - .65 * u, b * .25 + .34 * u); });
      plot(-MX * .5, SZ2, MX * .3, sz2, (a, b) => { x.fillStyle = '#74c267'; x.beginPath(); x.roundRect(-a, -b, 2 * a, 2 * b, .5 * u); x.fill(); const fc = ['#ff6f9c', '#ffd23f', '#ffffff', '#ff8a5a', '#c9a0ff']; for (let k = 0; k < 5; k++) { const cx = -a * .75 + k * a * .375; x.fillStyle = '#8a5a34'; x.beginPath(); x.ellipse(cx, 0, a * .14, b * .6, 0, 0, 6.2832); x.fill(); for (let q = 0; q < 26; q++) { x.fillStyle = fc[(k + q) % 5]; x.beginPath(); x.arc(cx + (Rp() - .5) * a * .22, (Rp() - .5) * b * 1.0, .07 * u, 0, 6.2832); x.fill(); } } });
      for (const sg of [-1, 1]) plot(sg * SX, 0, sw, RZ * .62, (a, b) => { x.fillStyle = sg > 0 ? '#f4dfa4' : '#74c267'; x.beginPath(); x.roundRect(-a, -b, 2 * a, 2 * b, .4 * u); x.fill(); if (sg > 0) { x.fillStyle = 'rgba(190,150,80,.35)'; for (let q = 0; q < 60; q++) { x.beginPath(); x.arc((Rp() * 2 - 1) * a * .9, (Rp() * 2 - 1) * b * .9, .05 * u + Rp() * .05 * u, 0, 6.2832); x.fill(); } } else { x.strokeStyle = '#f6ead0'; x.lineWidth = .3 * u; x.beginPath(); x.moveTo(0, -b); x.bezierCurveTo(a * .8, -b * .4, -a * .8, b * .4, 0, b); x.stroke(); } });
      // the streets: kerb, tarmac, edge lines, a broken centre line; zebra crossings where the streets leave the ring
      const road = (wd, st, dash) => { x.strokeStyle = st; x.lineWidth = wd; x.setLineDash(dash || []); pathOf(x, RING); x.stroke(); for (const [a, b] of SP) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } x.setLineDash([]); };
      x.lineCap = 'butt'; road(RW + .3 * u, '#e9e2d0'); road(RW, '#5d626b'); road(RW - .2 * u, '#676c76'); road(RW - .26 * u, '#fdfdfd'); road(RW - .38 * u, '#676c76'); road(.09 * u, '#ffd23f', [.5 * u, .45 * u]);
      for (const [a, b] of SP) { const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]), cx = a[0] + dx * (RW / 2 + .55 * u), cz = a[1] + dz * (RW / 2 + .55 * u); x.fillStyle = '#676c76'; x.fillRect(cx - (dz ? RW / 2 : .4 * u), cz - (dx ? RW / 2 : .4 * u), dz ? RW : .8 * u, dx ? RW : .8 * u); x.fillStyle = '#fdfdfd'; for (let k = 0; k < 5; k++) { const t = -RW / 2 + .12 * u + k * (RW - .24 * u) / 4.6; dx ? x.fillRect(cx - .32 * u, cz + t, .64 * u, .16 * u) : x.fillRect(cx + t, cz - .32 * u, .16 * u, .64 * u); } }
      // on the green between the square and the ring: footpaths to the crossings, round shrubs, daisies
      x.lineCap = 'round'; x.strokeStyle = '#f1e2bd'; x.lineWidth = .34 * u; x.setLineDash([.02 * u, .5 * u]); for (const [a] of SP) { x.beginPath(); x.moveTo(a[0] * .97, a[1] * .97); x.lineTo(a[0] * .35, a[1] * .35); x.stroke(); } x.setLineDash([]);
      for (let i = 0; i < 90; i++) { const px = (Rp() * 2 - 1) * (RX - RW), pz = (Rp() * 2 - 1) * (RZ - RW), r = (.22 + Rp() * .3) * u; if (i < 34) { x.fillStyle = 'rgba(60,140,70,.35)'; x.beginPath(); x.arc(px + .05 * u, pz + .07 * u, r * 1.1, 0, 6.2832); x.fill(); x.fillStyle = '#5fb760'; x.beginPath(); x.arc(px, pz, r, 0, 6.2832); x.fill(); x.fillStyle = '#84d27c'; x.beginPath(); x.arc(px - r * .25, pz - r * .25, r * .5, 0, 6.2832); x.fill(); }
        else { const fc = ['#ffffff', '#fff3a0', '#ffc2d6'][i % 3]; for (let q = 0; q < 5; q++) { x.fillStyle = fc; x.beginPath(); x.arc(px + (Rp() - .5) * u, pz + (Rp() - .5) * u, .055 * u, 0, 6.2832); x.fill(); } } }
      // the square the course stands on: paving hugging its outline, the shade at its foot
      const U = (r, f) => { x.fillStyle = f; x.beginPath(); for (const [tx, tz] of tiles) { x.moveTo(tx + r, tz); x.arc(tx, tz, r, 0, 6.2832); } x.fill(); };
      U(tr * 3.4, '#e9dcc0'); U(tr * 3.15, '#f7ecd4'); x.save(); x.beginPath(); for (const [tx, tz] of tiles) { x.moveTo(tx + tr * 3.15, tz); x.arc(tx, tz, tr * 3.15, 0, 6.2832); } x.clip(); x.strokeStyle = 'rgba(190,165,120,.5)'; x.lineWidth = .04 * u; for (let k = -40; k <= 40; k++) { x.beginPath(); x.moveTo(k * .8 * u - 30 * u, -30 * u); x.lineTo(k * .8 * u + 30 * u, 30 * u); x.stroke(); x.beginPath(); x.moveTo(k * .8 * u + 30 * u, -30 * u); x.lineTo(k * .8 * u - 30 * u, 30 * u); x.stroke(); } x.restore();
      for (const [k, a] of [[1.6, .07], [1.42, .09], [1.26, .12], [1.12, .18]]) U(tr * k, `rgba(90,60,30,${a})`);
      // the hem: a line of stitches
      x.strokeStyle = '#e8323a'; x.lineWidth = .08 * u; x.setLineDash([.3 * u, .22 * u]); rr(MX - .25 * u, MZ - .25 * u, 1.05 * u); x.stroke(); x.setLineDash([]);
      noiseOn(x, CW, CH, .5);
      // (2026-12-05 ユーザー：回転すると低いタイルが出たり消えたりする) no mat under the course itself: a tile lying as low as the floor fought with it
      x.globalCompositeOperation = 'destination-out'; U(tr * .93, '#000'); x.globalCompositeOperation = 'source-over';
      const mm = new TT.MeshStandardMaterial({ map: texOf(c), roughness: 1, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); LIVE.push(mm);
      const me = new TT.Mesh(new TT.PlaneGeometry(2 * MX, 2 * MZ).rotateX(-Math.PI / 2), mm); me.position.y = .012 * u; me.receiveShadow = true; g.add(me); }

    /* --- soft shade under whatever stands on the floor: one blurred disc, placed and sized per thing --- */
    const SH = []; const shade = (x, z, rx, rz, ry, a) => SH.push([x, z, rx, rz || rx, ry || 0, a == null ? 1 : a]);
    const SC = Scatter(g), KIT = toyKit(), GK = k => geo('ty_' + k, KIT[k]);
    const put = (kind, x, z, s, ry, tn, sr) => { SC.put(kind, x, .014 * u, z, s, ry, tn); if (sr) shade(x, z, sr * s, sr * s, 0); };

    // on the mat: cars going round, houses and trees on the verges, signs at the crossings
    {   // (2026-12-05 ユーザー：車が道路をぐるぐる動くと良い) the cars drive round the ring road: one lane each way, keeping their distance
      const N = RING.length, cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.hypot(RING[i][0] - RING[i - 1][0], RING[i][1] - RING[i - 1][1])); const LEN = cum[N - 1];
      const at = (sd) => { sd = ((sd % LEN) + LEN) % LEN; let lo2 = 0, hi = N - 1; while (hi - lo2 > 1) { const m = (lo2 + hi) >> 1; cum[m] <= sd ? lo2 = m : hi = m; } const p = RING[lo2], q = RING[hi], t = (sd - cum[lo2]) / ((cum[hi] - cum[lo2]) || 1), dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [p[0] + dx * t, p[1] + dz * t, dx / L, dz / L]; };
      const cols = C7.slice(0, 6), CARS = [], nA = lo ? 4 : 5, nB = lo ? 3 : 4;
      for (let i = 0; i < nA + nB; i++) { const fw = i < nA, k = fw ? i : i - nA, bus = fw ? k === 2 : k === 1; CARS.push({ bus, dir: fw ? 1 : -1, s0: (k + (fw ? 0 : .37)) / (fw ? nA : nB) * LEN, col: bus ? col('#ffd23f') : cols[(i * 5 + 1) % 6] }); }
      const mk = (kind, n) => { const im = new TT.InstancedMesh(GK(kind), toyM, Math.max(1, n)); im.castShadow = true; im.frustumCulled = false; g.add(im); return im; };
      const nBus = CARS.filter(c => c.bus).length, imC = mk('car', CARS.length - nBus), imB = mk('bus', nBus);
      const sc0 = document.createElement('canvas'); sc0.width = sc0.height = 32; { const x = sc0.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(20,20,25,.6)'); gr.addColorStop(.6, 'rgba(20,20,25,.35)'); gr.addColorStop(1, 'rgba(20,20,25,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
      const shm = new TT.MeshBasicMaterial({ map: texOf(sc0), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); LIVE.push(shm); const imS = new TT.InstancedMesh(new TT.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shm, CARS.length); imS.frustumCulled = false; imS.renderOrder = 2; g.add(imS);
      { let a = 0, b = 0; CARS.forEach(c => { c.im = c.bus ? imB : imC; c.i = c.bus ? b++ : a++; c.im.setColorAt(c.i, c.col); }); }
      const m4 = new TT.Matrix4(), q4 = new TT.Quaternion(), up = new TT.Vector3(0, 1, 0), v3 = new TT.Vector3(), s3 = new TT.Vector3(), SPD = 1.5 * u;
      const drive = t => { CARS.forEach((c, k) => { const [x, z, tx, tz] = at(c.s0 + c.dir * t * SPD), sx = x + tz * c.dir * RW * .24, sz = z - tx * c.dir * RW * .24, a = Math.atan2(tx * c.dir, tz * c.dir), s = (c.bus ? .62 : .86) * u;
          q4.setFromAxisAngle(up, a); m4.compose(v3.set(sx, .014 * u, sz), q4, s3.set(s, s, s)); c.im.setMatrixAt(c.i, m4); m4.compose(v3.set(sx, .02 * u, sz), q4, s3.set(c.bus ? .5 * u : .4 * u, 1, c.bus ? .8 * u : .58 * u)); imS.setMatrixAt(k, m4); });
        imC.instanceMatrix.needsUpdate = imB.instanceMatrix.needsUpdate = imS.instanceMatrix.needsUpdate = true; };
      drive(0); ANIM = drive; live = true;
      const verge = (x, z) => Math.abs(Math.abs(x) - RX) > RW * .8 || Math.abs(z) > RZ ? 1 : 0;
      for (let i = 0; i < 110; i++) { const x = (R() * 2 - 1) * (MX - 1.1 * u), z = (R() * 2 - 1) * (MZ - 1.1 * u), dr = segD(x, z, RING); if (dr < RW * .5 + .7 * u || dBoard(x, z) < 1.9 * u || Math.abs(x) < RW && Math.abs(z) > RZ || Math.abs(z) < RW && Math.abs(x) > RX || !free(x, z, .8 * u) || !verge(x, z)) continue;
        const inside = Math.abs(x) < RX && Math.abs(z) < RZ; if (inside && dBoard(x, z) < 2.1 * u) continue; keep(x, z, (inside ? 1.5 : .9) * u);
        if (R() < .34 && !inside) { put('house' + (R() * 4 | 0), x, z, (.95 + R() * .2) * u, (R() * 4 | 0) * Math.PI / 2 + (R() - .5) * .2, null); shade(x, z, .8 * u, .7 * u, 0); }
        else put(R() < .5 ? 'treeA' : 'treeB', x, z, (.8 + R() * .5) * u, R() * 6.28, null, .42); }
      for (const [a, b] of SP) { const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]); put(dx ? 'light' : 'sign', a[0] + dx * (RW / 2 + .3 * u) + (dz ? RW * .66 : 0), a[1] + dz * (RW / 2 + .3 * u) + (dx ? RW * .66 : 0), .8 * u, Math.atan2(-dx, -dz), null, .2); } }
    keep(0, 0, 0); const onMat = (x, z, m) => Math.abs(x) < MX + m && Math.abs(z) < MZ + m;

    // the big toys round the mat (the near side stays low)
    const big = (key, f, x, z, s, ry, sr, srz) => { const m = new TT.Mesh(geo('ty_' + key, f), toyM2); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry || 0; m.castShadow = true; g.add(m); keep(x, z, (sr || 2) * s); shade(x, z, sr * s, (srz || sr) * s, -(ry || 0)); return m; };
    big('teddy', teddy, -(MX + 4.2 * u), -(MZ * .55), 1.5 * u, .9, 1.5);
    big('castle', castle, MX + 5.4 * u, -(MZ * .7), .92 * u, -.5, 4.3, 3);
    big('stacker', stacker, MX + 2.6 * u, MZ * .42, 1.0 * u, .3, 1.05);
    big('xylo', xylo, -(MX + 3.4 * u), MZ * .5, .9 * u, 1.2, 1.9, 1.1);
    big('robot', robot, MX * .45, -(MZ + 4.4 * u), 1.15 * u, -.25, 1.1);
    big('ball', ballToy, -MX * .5, -(MZ + 4.8 * u), 1.9 * u, .7, 1.0);
    big('sorter', sorter, MX + 8.5 * u, MZ * .1, .8 * u, .6, 1.7);
    big('duck', duck, -(MX + 8.2 * u), MZ * .05, 1.3 * u, 2.2, 1.0);
    big('top', spinTop, MX * .2, MZ + 3.6 * u, .62 * u, 0, .8).rotation.z = .5;
    big('train', trainOf, -MX * .1, -(MZ + 9.5 * u), 1.05 * u, .15, 3.6, 1.2);
    // a wooden track under the train, running off both ways in a long curve
    { const P = spline([[-MX - 16 * u, -MZ - 2 * u], [-MX - 6 * u, -MZ - 8.2 * u], [-MX * .1 - 3 * u, -MZ - 10.2 * u], [MX * .5, -MZ - 9.2 * u], [MX + 8 * u, -MZ - 11 * u], [MX + 18 * u, -MZ - 6 * u]], .7 * u), mb = new MB(), hw2 = .52 * u, y = .1 * u;
      for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], c = P[Math.min(P.length - 1, i + 2)], n0 = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; }, na = n0(a, b), nb = n0(P[i], c), p = P[i], q = P[i + 1];
        const at = (pt, n, t, yy) => [pt[0] + n[0] * t * hw2, yy, pt[1] + n[1] * t * hw2]; const cs = ['#e9c98f', '#b98e5c', '#f1d9a8', '#b98e5c', '#e9c98f'], ts = [-1, -.62, -.42, .42, .62, 1];
        for (let k = 0; k < 5; k++) mb.quad(at(p, na, ts[k], k & 1 ? y * .6 : y), at(q, nb, ts[k], k & 1 ? y * .6 : y), at(q, nb, ts[k + 1], k & 1 ? y * .6 : y), at(p, na, ts[k + 1], k & 1 ? y * .6 : y), i % 9 === 8 ? '#a67c4c' : cs[k]);
        for (const sg of [-1, 1]) sg > 0 ? mb.quad(at(p, na, sg, 0), at(p, na, sg, y), at(q, nb, sg, y), at(q, nb, sg, 0), '#c9a26a') : mb.quad(at(q, nb, sg, 0), at(q, nb, sg, y), at(p, na, sg, y), at(p, na, sg, 0), '#c9a26a'); }
      const m = new TT.Mesh(mb.geo(), toyM2); m.receiveShadow = true; g.add(m); for (let i = 0; i < P.length; i += 2) { keep(P[i][0], P[i][1], 1.1 * u); if (i % 6 === 0) shade(P[i][0], P[i][1], 1.6 * u, 1.6 * u, 0, .45); } }
    // a line of dominoes set up in a curve near the front, the last few fallen
    { const P = spline([[-MX - 1.5 * u, MZ + 2.2 * u], [-MX * .55, MZ + 3.6 * u], [-MX * .1, MZ + 2.6 * u], [MX * .12, MZ + 3.9 * u]], .34 * u); P.forEach((p, i) => { if (i >= P.length - 1) return; const q = P[i + 1], a = Math.atan2(q[0] - p[0], q[1] - p[1]); SC.put('domino', p[0], .014 * u, p[1], .62 * u, a, null); if (i % 2 === 0) shade(p[0], p[1], .3 * u, .3 * u, 0, .7); keep(p[0], p[1], .5 * u); }); }
    // paper and crayons (front right): a child's drawing left where it was made
    { const px = MX * .62, pz = MZ + 3.4 * u, c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 256, 192); x.lineCap = 'round'; x.lineWidth = 7; x.strokeStyle = '#ffd23f'; x.beginPath(); x.arc(206, 44, 20, 0, 6.2832); x.stroke(); for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(206 + Math.cos(k * .785) * 28, 44 + Math.sin(k * .785) * 28); x.lineTo(206 + Math.cos(k * .785) * 38, 44 + Math.sin(k * .785) * 38); x.stroke(); }
      x.strokeStyle = '#e8323a'; x.strokeRect(60, 96, 70, 56); x.beginPath(); x.moveTo(52, 98); x.lineTo(95, 58); x.lineTo(138, 98); x.stroke(); x.strokeStyle = '#3a8fe0'; x.strokeRect(86, 122, 18, 30); x.strokeStyle = '#4ade80'; x.lineWidth = 9; x.beginPath(); for (let k = 0; k < 13; k++) x.lineTo(8 + k * 20, 166 + (k & 1) * 12); x.stroke(); x.strokeStyle = '#a66bd6'; x.lineWidth = 6; x.beginPath(); x.arc(176, 128, 13, 0, 6.2832); x.moveTo(176, 141); x.lineTo(176, 160); x.stroke();
      const pm = new TT.MeshStandardMaterial({ map: texOf(c), roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); LIVE.push(pm); const pp = new TT.Mesh(new TT.PlaneGeometry(3.6 * u, 2.7 * u).rotateX(-Math.PI / 2), pm); pp.position.set(px, .01 * u, pz); pp.rotation.y = -.22; pp.receiveShadow = true; g.add(pp); keep(px, pz, 2.6 * u); shade(px, pz, 2.2 * u, 1.7 * u, .22, .5);
      [[-2.4, -.4, 1.2, 0], [-2.7, .5, .9, 1], [2.2, -1.3, 2.0, 2], [2.5, .2, -.4, 3], [1.0, 1.7, 1.6, 5], [-.4, 1.9, .2, 6]].forEach(([dx, dz, ry, ci]) => SC.put('crayon', px + dx * u, .014 * u, pz + dz * u, 1.1 * u, ry, C7[ci])); }
    // strewn about the floor: bricks in little heaps, loose blocks, marbles
    for (let h = 0; h < (lo ? 7 : 11); h++) { const a = R() * 6.283, r = Math.max(MX, MZ) + (2 + R() * 16) * u, cx = Math.cos(a) * r, cz = Math.sin(a) * r * .8; if (onMat(cx, cz, 1.6 * u) || !free(cx, cz, 2 * u) || Math.abs(cx) > RM - 14 * u || Math.abs(cz) > RM - 10 * u) continue; keep(cx, cz, 1.6 * u); shade(cx, cz, 1.8 * u, 1.8 * u, 0, .5);
      const n = 4 + (R() * 5 | 0); for (let i = 0; i < n; i++) { const b = R() * 6.283, dd = Math.sqrt(R()) * 1.5 * u, k = ['brickA', 'brickB', 'brickC', 'brickA'][R() * 4 | 0]; SC.put(k, cx + Math.cos(b) * dd, .014 * u + (i < 2 ? .32 * .62 * u * (R() < .5 ? 1 : 0) : 0), cz + Math.sin(b) * dd, .62 * u, R() * 6.28, tintOf()); } }
    for (let i = 0; i < (lo ? 16 : 28); i++) { const a = R() * 6.283, r = Math.max(MX, MZ) * .9 + (1 + R() * 22) * u, x = Math.cos(a) * r, z = Math.sin(a) * r * .85; if (onMat(x, z, .9 * u) || !free(x, z, .9 * u) || Math.abs(x) > RM - 12 * u || Math.abs(z) > RM - 10 * u) continue; keep(x, z, .8 * u);
      const k = R(); if (k < .4) put('cube', x, z, (.8 + R() * .3) * u, R() * 6.28, tintOf(), .75); else if (k < .55) put('cylb', x, z, .9 * u, 0, tintOf(), .7); else if (k < .68) put('wedge', x, z, .95 * u, R() * 6.28, tintOf(), .7); else if (k < .76) put('arch', x, z, .7 * u, R() * 6.28, tintOf(), 1.1); else put('marble', x, z, (.28 + R() * .12) * u, R() * 6.28, tintOf(), .55); }
    // a tower of blocks someone was building (back left of the mat), one fallen beside it
    { const x = -(MX + 1.7 * u), z = -(MZ + 1.2 * u); for (let k = 0; k < 4; k++) SC.put(k === 3 ? 'wedge' : 'cube', x + (R() - .5) * .12 * u, .014 * u + k * .92 * u, z + (R() - .5) * .12 * u, .92 * u, (R() - .5) * .5, C7[(k * 2 + 1) % 7]); shade(x, z, .9 * u, .9 * u, 0); put('cylb', x + 1.5 * u, z + .5 * u, .8 * u, 0, C7[3], .7); keep(x, z, 2 * u); }

    /* --- against the walls: the furniture; the window and its light on the floor --- */
    { const m = new TT.Mesh(geo('ty_furn' + Math.round(RM * 10), () => furniture(RM, u)), toyM); m.castShadow = false; g.add(m); shade(-RM * .52, -RM + 6 * u, 9 * u, 5.4 * u, 0, .8); shade(RM - 9 * u, -RM * .3, 10 * u, 17 * u, 0, .8); shade(-RM + 3.2 * u, RM * .05, 4 * u, 14 * u, 0, .8); }
    { const wx = RM * .22, wy = 14 * u, ww = 26 * u, wh = 22 * u, z = -RM + .2 * u, mb = new MB(), fr = '#fffaf0';
      mb.box(ww + 2.4 * u, 1.2 * u, 1.4 * u, wx, wy - 1.2 * u, z + .4 * u, fr); mb.box(ww + 2 * u, 1 * u, .6 * u, wx, wy + wh, z, fr); for (const s of [-1, 0, 1]) mb.box(s ? 1 * u : .6 * u, wh, .6 * u, wx + s * ww / 2, wy, z, fr); mb.box(ww, .6 * u, .6 * u, wx, wy + wh * .5, z, fr);
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x0 = wx + s * (ww / 2 + 1 * u + k * 1.0 * u), x1 = x0 + s * 1.0 * u, zz = z + (k & 1 ? 1.3 : .7) * u, z1 = z + (k & 1 ? .7 : 1.3) * u, c = k & 1 ? '#ff9db0' : '#ffb7c4', A = [x0, wy - 4 * u, zz], B = [x1, wy - 4 * u, z1], C = [x1, wy + wh + 1.4 * u, z1], D = [x0, wy + wh + 1.4 * u, zz]; s > 0 ? mb.quad(A, B, C, D, c) : mb.quad(B, A, D, C, c); }
      mb.add(new TT.CylinderGeometry(.3 * u, .3 * u, ww + 18 * u, 6).rotateZ(Math.PI / 2), mat(wx, wy + wh + 1.8 * u, z + 1 * u), '#d8b27c'); const m = new TT.Mesh(mb.geo(), toyM2); g.add(m);
      const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#6db6f2'); gr.addColorStop(.6, '#bfe3fb'); gr.addColorStop(.61, '#9fd08a'); gr.addColorStop(1, '#7cc070'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128); x.fillStyle = 'rgba(255,255,255,.9)'; for (const [a, b, r] of [[14, 30, 9], [24, 26, 11], [36, 32, 8], [50, 52, 7], [42, 50, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 6.2832); x.fill(); }
      const sm = new TT.MeshBasicMaterial({ map: texOf(c), fog: false, toneMapped: false }); LIVE.push(sm); const sk = new TT.Mesh(new TT.PlaneGeometry(ww, wh), sm); sk.position.set(wx, wy + wh / 2, z + .05 * u); g.add(sk);
      // the sun through the panes, lying on the boards
      const lm = new TT.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .16, blending: TT.AdditiveBlending, depthWrite: false, fog: false }); LIVE.push(lm); const P = [], sh = -.42, z0 = -RM + 9 * u, L = 30 * u;
      for (const s of [-1, 1]) for (const t of [0, 1]) { const xa = wx + (s < 0 ? -ww / 2 + .8 * u : .5 * u), xb = wx + (s < 0 ? -.5 * u : ww / 2 - .8 * u), za = z0 + t * (L / 2 + .5 * u), zb = za + L / 2 - .5 * u; P.push(xa + za * sh, .02 * u, za, xb + za * sh, .02 * u, za, xb + zb * sh, .02 * u, zb, xa + za * sh, .02 * u, za, xb + zb * sh, .02 * u, zb, xa + zb * sh, .02 * u, zb); }
      const lg = new TT.BufferGeometry(); lg.setAttribute('position', new TT.Float32BufferAttribute(P, 3)); const lmesh = new TT.Mesh(lg, lm); lmesh.renderOrder = 3; g.add(lmesh); }

    /* --- flush: the small things instanced, the shade under everything --- */
    { const D = {}; for (const k of ['house0', 'house1', 'house2', 'house3', 'treeA', 'treeB', 'cube', 'cylb', 'wedge', 'arch', 'brickA', 'brickB', 'brickC', 'marble', 'domino', 'crayon', 'sign', 'light']) D[k] = { geo: GK(k), cast: true, mat: k.startsWith('house') || k === 'wedge' ? toyM2 : toyM }; SC.flush(D); }
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(50,28,10,.7)'); gr.addColorStop(.5, 'rgba(50,28,10,.42)'); gr.addColorStop(1, 'rgba(60,35,15,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const sm = new TT.MeshBasicMaterial({ map: texOf(c), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); LIVE.push(sm);
      const im = new TT.InstancedMesh(new TT.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), sm, SH.length), m4 = new TT.Matrix4(), q = new TT.Quaternion(), up = new TT.Vector3(0, 1, 0);
      SH.forEach((a, i) => { q.setFromAxisAngle(up, a[4]); m4.compose(new TT.Vector3(a[0], .02 * u, a[1]), q, new TT.Vector3(a[2], 1, a[3])); im.setMatrixAt(i, m4); im.setColorAt(i, new TT.Color(a[5], a[5], a[5])); }); im.frustumCulled = false; im.renderOrder = 2; g.add(im); }
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  /* ---------- shared by the lands made after the first: the mesh of the ground (flat under the board, a painted picture near, vertex colours far) ---------- */
  function landOf(g, o) {   // o: { rIn, RN, cv, height(x, z), farCol(x, z, y, out), rep1, rep2, lo }
    const TT = T(), NR = o.lo ? 30 : 36, NS = o.lo ? 72 : 88, RMAX = 330, r0 = o.rIn * .7, pos = [0, 0, 0], uv = [.5, .5], cl = [1, 1, 1], idx = [], c0 = new TT.Color();
    for (let i = 0; i <= NR; i++) { const r = i === 0 ? r0 : r0 * Math.pow(RMAX / r0, i / NR); for (let j = 0; j < NS; j++) { const a = j / NS * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r, y = o.height(x, z); pos.push(x, y, z); uv.push(x / (2 * o.RN) + .5, 1 - (z / (2 * o.RN) + .5)); o.farCol(x, z, y, c0); cl.push(c0.r, c0.g, c0.b); } }
    for (let j = 0; j < NS; j++) idx.push(0, 1 + (j + 1) % NS, 1 + j);
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + i * NS + j, b = 1 + i * NS + (j + 1) % NS, c = a + NS, e = b + NS; idx.push(a, b, c, b, e, c); }
    const lg = new TT.BufferGeometry(); lg.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); lg.setAttribute('color', new TT.Float32BufferAttribute(cl, 3)); lg.setIndex(idx); lg.computeVertexNormals();
    const land = new TT.Mesh(lg, groundMat(texOf(o.cv), o.rep1, o.rep2, o.det)); land.receiveShadow = true; g.add(land); return land;
  }

  /* =====================================================================
     キャニオン — red rock country: buttes and mesas in bands of stone, a dry wash, saguaros, a camp by a windpump
     ===================================================================== */
  const STRATA = ['#a8442a', '#c05c34', '#b5502e', '#d07a48', '#b85630', '#9c3e28', '#cf6e40', '#e09a66'];
  // a mesa: a many-sided footprint drawn up in steps — the scree skirt, the cliff in bands, the ledge under the cap, the flat top
  function mesa(seed, n, prof, crack) {
    const mb = new MB(), R = rng(seed), rad = [], band = (x, y, z, out) => { const k = Math.floor(y * 11 + Math.sin(Math.atan2(z, x) * 3 + seed) * .35 + 40) % STRATA.length; return out.copy(col(STRATA[k])).multiplyScalar(.9 + .2 * ((Math.sin(x * 9.1 + z * 7.3 + y * 31) + 1) / 2)); };
    for (let k = 0; k < n; k++) rad.push((.82 + R() * .3) * (k & 1 ? 1 - crack : 1));
    const P = (k, r, y) => { const a = k / n * 6.2832; return [Math.cos(a) * rad[k % n] * r, y, Math.sin(a) * rad[k % n] * r]; };
    for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], scree = i === 0; for (let k = 0; k < n; k++) { const c = scree ? grad('#b9683c', '#c9824e', 0, prof[1][1]) : band; mb.quad(P(k, r0, y0), P(k, r1, y1), P(k + 1, r1, y1), P(k + 1, r0, y0), c); } }
    const [rt, yt] = prof[prof.length - 1]; for (let k = 0; k < n; k++) mb.tri([0, yt, 0], P(k + 1, rt, yt), P(k, rt, yt), '#d99a68');
    for (let k = 0; k < 5; k++) { const a = R() * 6.28, rr = 1.25 + R() * .3; mb.add(lump(0, seed + k, .3), mat(Math.cos(a) * rr, .06, Math.sin(a) * rr, R() * 6, .1 + R() * .12, .08 + R() * .06, .1 + R() * .1), grad('#9c4a2c', '#cf8a58', 0, .2)); }
    return mb.geo();
  }
  const MESA = { butte: s => mesa(s, 11, [[1.5, 0], [1.02, .34], [.9, .44], [.84, 1.5], [.9, 1.56], [.8, 1.72], [.74, 2.0]], .1), table: s => mesa(s, 14, [[1.45, 0], [1.05, .22], [.98, .3], [.94, .78], [1.0, .82], [.93, .92], [.9, 1.0]], .07), spire: s => mesa(s, 8, [[1.6, 0], [.8, .5], [.62, .7], [.5, 2.2], [.56, 2.3], [.4, 2.7], [.3, 3.3]], .14) };
  function rockArch(seed) {   // a natural arch: two legs of banded stone and the span between them
    const mb = new MB(), band = (x, y, z, out) => out.copy(col(STRATA[Math.floor(y * 9 + 40 + Math.sin(x * 2) * .4) % STRATA.length]));
    const blk = (x, y, z, sx, sy, sz, s) => mb.add(lump(1, s, .1), mat(x, y, z, s, sx, sy, sz), band);
    blk(-1.05, .55, 0, .42, .75, .4, 1); blk(-1.0, 1.25, 0, .4, .4, .38, 2); blk(1.1, .5, 0, .5, .7, .46, 3); blk(1.02, 1.2, 0, .44, .42, .4, 4);
    blk(-.55, 1.62, 0, .5, .26, .36, 5); blk(0, 1.74, 0, .56, .22, .34, 6); blk(.55, 1.64, 0, .52, .26, .36, 7); blk(1.7, .2, .1, .4, .3, .36, 8); return mb.geo();
  }
  function saguaro(seed, arms) {
    const mb = new MB(), R = rng(seed), rib = (x, y, z, out) => out.copy(col('#3f7a3e')).lerp(col('#7fb060'), clamp(y / 1.2, 0, 1)).multiplyScalar(Math.sin(Math.atan2(z, x) * 9) > 0 ? 1 : .8);
    const col1 = (x, y, z, r, h) => { mb.add(new (T().CylinderGeometry)(r, r, h, 8, 1, true).translate(0, h / 2, 0), mat(x, y, z), rib); mb.add(new (T().IcosahedronGeometry)(r, 0), mat(x, y + h, z, 0, 1, .8, 1), '#86b868'); };
    col1(0, 0, 0, .1, 1.05);
    for (let k = 0; k < arms; k++) { const a = k * 2.6 + R() * 1.2, y = .36 + R() * .3, L = .2 + R() * .08, h = .3 + R() * .32, dx = Math.cos(a), dz = Math.sin(a);
      mb.add(new (T().CylinderGeometry)(.065, .065, L, 6, 1, true).rotateZ(Math.PI / 2).translate(L / 2, 0, 0), mat(dx * .08, y, dz * .08, -a), rib); mb.add(new (T().IcosahedronGeometry)(.07, 0), mat(dx * (L + .08), y, dz * (L + .08)), '#5d9650'); col1(dx * (L + .08), y, dz * (L + .08), .065, h); }
    mb.add(new (T().OctahedronGeometry)(.035, 0), mat(.04, 1.15, 0), '#fff3c0'); return mb.geo();
  }
  function pricklyPear(seed) { const mb = new MB(), R = rng(seed), g = grad('#4f8a4a', '#9cc878', 0, .7); [[0, .2, 0, 0], [.2, .42, .02, .5], [-.18, .4, -.03, -.4], [.3, .7, .05, .9], [-.06, .66, 0, -.1], [-.32, .62, -.04, -.9]].forEach(([x, y, z, rz], i) => { mb.add(lump(0, seed + i, .08), mat(x, y, z, R() * .6, .16, .2, .05, 0, rz), g); if (i > 2) mb.add(new (T().OctahedronGeometry)(.04, 0), mat(x + Math.sin(rz) * -.16, y + .2, z), i & 1 ? '#e8508a' : '#ffd23f'); }); return mb.geo(); }
  function barrelCactus(seed) { const mb = new MB(); mb.add(new (T().IcosahedronGeometry)(.3, 1), mat(0, .26, 0, 0, 1, .95, 1), (x, y, z, out) => out.copy(col('#3f7a3e')).lerp(col('#8cbc64'), clamp(y / .55, 0, 1)).multiplyScalar(Math.sin(Math.atan2(z, x) * 11) > 0 ? 1 : .78)); for (let k = 0; k < 5; k++) mb.add(new (T().OctahedronGeometry)(.05, 0), mat(Math.cos(k * 1.257) * .08, .56, Math.sin(k * 1.257) * .08), k & 1 ? '#ffd23f' : '#ff9a3a'); return mb.geo(); }
  function agave(seed) { const mb = new MB(), R = rng(seed), g = grad('#4f8f7a', '#a8d8b8', 0, .6); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + R() * .3, up = .25 + (k % 3) * .22, L = .5 + R() * .15, dx = Math.cos(a), dz = Math.sin(a), px = -dz * .07, pz = dx * .07, tip = [dx * L * (1 - up * .5), L * up + .12, dz * L * (1 - up * .5)]; mb.tri([px, .02, pz], [-px, .02, -pz], tip, g); mb.tri([-px, .02, -pz], [px, .02, pz], [tip[0], tip[1] - .06, tip[2]], '#3f7a66'); } return mb.geo(); }
  function dryBush(seed) { const mb = new MB(), R = rng(seed); mb.add(lump(0, seed, .3), mat(0, .2, 0, 0, .34, .22, .3), grad('#8a7a40', '#cdbf78', 0, .4)); for (let k = 0; k < 9; k++) { const a = R() * 6.28, r = .2 + R() * .2, h = .3 + R() * .22; mb.tri([Math.cos(a) * .05, .05, Math.sin(a) * .05], [Math.cos(a + .25) * .05, .05, Math.sin(a + .25) * .05], [Math.cos(a) * r, h, Math.sin(a) * r], k & 1 ? '#a89858' : '#7a6a38'); } return mb.geo(); }
  function deadTree(seed) { const mb = new MB(), R = rng(seed), bark = grad('#5a4636', '#a89078', 0, 1.2), br = (x, y, z, L, r, ry, rz) => mb.add(new (T().CylinderGeometry)(r * .5, r, L, 5, 1, true).translate(0, L / 2, 0), mat(x, y, z, ry, 1, 1, 1, 0, rz), bark);
    br(0, 0, 0, .7, .07, 0, .12); br(-.08, .66, 0, .5, .045, .4, .7); br(-.06, .6, 0, .46, .04, 2.6, -.8); br(-.04, .4, 0, .34, .03, 4.4, .9); br(-.36, .98, .14, .26, .02, 1.0, 1.3); br(.26, .9, -.1, .24, .02, 3.3, -.3); return mb.geo(); }
  function redRock(seed) { const mb = new MB(); mb.add(lump(0, seed, .24), mat(0, .26, 0, 0, 1, .55, .8), grad('#8e4226', '#d58a56', -.1, .7)); mb.add(lump(0, seed + 9, .3), mat(.7, .12, .25, 1, .42, .26, .36), grad('#8e4226', '#c97848', -.1, .4)); return mb.geo(); }
  function camp() {   // a tent, a ring of stones with a fire, a jeep, a couple of crates
    const mb = new MB(), cv = grad('#c9b48a', '#f1e3bd', 0, .9);
    { const A = [-.7, 0, .9], B = [.7, 0, .9], C = [.7, 0, -.9], D = [-.7, 0, -.9], E = [0, .9, .9], F = [0, .9, -.9]; mb.quad(A, E, F, D, cv); mb.quad(E, B, C, F, '#e2d2a6'); mb.tri(C, D, F, cv); mb.tri(A, [-.12, 0, .9], E, cv); mb.tri([.12, 0, .9], B, E, cv); mb.tri([-.12, 0, .9], [.12, 0, .9], E, '#4a3a2c'); mb.cyl(.02, .02, 1.0, 4, 0, 0, .92, '#8a6a48'); for (const s of [-1, 1]) mb.tri([s * .7, 0, 0], [s * 1.0, 0, 0], [s * .5, .25, 0], '#8a6a48'); }
    mb.push(mat(1.8, 0, 1.0)); for (let k = 0; k < 8; k++) mb.add(lump(0, k, .2), mat(Math.cos(k * .785) * .3, .05, Math.sin(k * .785) * .3, k, .09, .07, .09), '#8a8078'); for (let k = 0; k < 3; k++) mb.add(new (T().CylinderGeometry)(.035, .035, .44, 5).rotateZ(Math.PI / 2), mat(0, .06, 0, k * 1.05), '#5a4030'); mb.add(new (T().ConeGeometry)(.13, .4, 6).translate(0, .2, 0), mat(0, .06, 0), '#ff7a1a'); mb.add(new (T().ConeGeometry)(.07, .28, 5).translate(0, .14, 0), mat(.02, .1, .02), '#ffd23f'); mb.pop();
    mb.push(mat(-2.3, 0, .6, .5)); mb.box(.9, .32, 1.7, 0, .26, 0, grad('#59683a', '#8b9a5c', .26, .6)); mb.box(.86, .34, .7, 0, .58, -.35, '#6b7a48'); mb.box(.8, .02, .66, 0, .92, -.35, '#d9cfae'); mb.quad([-.4, .6, .01], [.4, .6, .01], [.4, .88, -.04], [-.4, .88, -.04], '#9fc4d8'); mb.box(.92, .1, .12, 0, .22, .86, '#3b3f48'); for (const s of [-1, 1]) { mb.add(new (T().OctahedronGeometry)(.07, 0), mat(s * .3, .46, .86, 0, 1, 1, .4), '#fff6c8'); for (const z of [.55, -.55]) { mb.add(new (T().CylinderGeometry)(.24, .24, .16, 10).rotateZ(Math.PI / 2), mat(s * .48, .24, z), '#2a2c33'); mb.add(new (T().CylinderGeometry)(.1, .1, .18, 6).rotateZ(Math.PI / 2), mat(s * .48, .24, z), '#b9bcc4'); } } mb.add(new (T().CylinderGeometry)(.24, .24, .14, 10).rotateX(Math.PI / 2), mat(0, .6, -.92), '#2a2c33'); mb.pop();
    mb.box(.4, .3, .4, 1.0, 0, -.6, '#a67c4c', .3); mb.box(.34, .26, .34, 1.05, .3, -.58, '#b98e5c', .6); mb.cyl(.16, .16, .44, 8, .55, 0, -.9, '#4f7fa8'); return mb.geo();
  }
  function windpump() {   // the lattice tower with its fan and vane, the wooden tank on its stand, the trough
    const mb = new MB(), st = '#8a8f98', H = 3.2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mb.add(new (T().CylinderGeometry)(.03, .03, H * 1.02, 4).translate(0, H / 2, 0), mat(sx * .5, 0, sz * .5, 0, 1, 1, 1, sz * .13, -sx * .13), st);
    for (let k = 1; k < 5; k++) { const y = k * H / 5, r = .5 * (1 - y / H * .85); for (const [ry] of [[0], [Math.PI / 2]]) for (const s of [-1, 1]) mb.box(2 * r, .025, .025, 0, y, 0, st, ry, 0, 0), mb.add(new (T().BoxGeometry)(.02, .02, 2 * r), mat(s * r * (ry ? 0 : 1), y, s * r * (ry ? 1 : 0), ry ? Math.PI / 2 : 0), st); }
    mb.push(mat(0, H + .1, .16)); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, c = Math.cos(a), sn = Math.sin(a); mb.quad([c * .14 - sn * .03, sn * .14 + c * .03, 0], [c * .62 - sn * .12, sn * .62 + c * .12, .05], [c * .62 + sn * .12, sn * .62 - c * .12, -.02], [c * .14 + sn * .03, sn * .14 - c * .03, 0], k & 1 ? '#c9ced6' : '#e6e9ee'); } mb.add(new (T().CylinderGeometry)(.07, .07, .1, 8).rotateX(Math.PI / 2), null, '#e8323a'); mb.pop();
    mb.box(.03, .03, .9, 0, H + .08, -.4, st); mb.quad([0, H - .1, -.75], [0, H + .3, -.75], [0, H + .38, -1.25], [0, H - .18, -1.25], '#e8323a');
    mb.push(mat(1.9, 0, .2)); for (const [x, z] of [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]]) mb.box(.09, 1.0, .09, x, 0, z, '#7a5a3a'); mb.box(1.2, .08, 1.2, 0, 1.0, 0, '#8a6a48'); mb.cyl(.62, .58, .9, 12, 0, 1.08, 0, (x, y, z, out) => out.copy(col('#9a6f44')).multiplyScalar(Math.sin(Math.atan2(z, x - 1.9) * 12) > 0 ? 1 : .86)); for (const y of [1.25, 1.75]) mb.cyl(.635, .635, .05, 12, 0, y, 0, '#4a4f58', true); mb.add(new (T().ConeGeometry)(.7, .3, 12).translate(0, .15, 0), mat(0, 1.98, 0), '#6b7078'); mb.pop();
    mb.box(1.5, .26, .5, .4, 0, 1.3, '#7a5a3a'); mb.box(1.36, .02, .36, .4, .24, 1.3, '#5fa8c8'); return mb.geo();
  }
  function canyon(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 15), N1 = noise2(41), N2 = noise2(53);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#3a86d6'], [.55, '#6fb0ea'], [.78, '#b9d6ee'], [.87, '#f4dcc2'], [.915, '#f9e7d2'], [1, '#f9e7d2']]);
    // the dry wash: a pale bed winding past the back of the board and away; a track from the camp to the edge of the world
    const WASH = spline([[-(HW + 40 * u), -HD - 4 * u], [-(HW + 16 * u), -HD - 8 * u], [-HW * .3, -HD - 4.6 * u], [HW + 5 * u, -HD - 6.5 * u], [HW + 14 * u, -HD + 2 * u], [HW + 30 * u, HD + 8 * u], [HW + 60 * u, HD + 6 * u]], .8 * u), WW = 1.5 * u;
    const CAMP = [-(HW + 6 * u), HD * .05], PUMP = [HW + 6.4 * u, -HD * .5];
    const TRACK = spline([[CAMP[0] - 1.2 * u, CAMP[1] + .6 * u], [-(HW + 9 * u), HD + 3 * u], [-(HW + 3 * u), HD + 6.5 * u], [HW * .6, HD + 7.5 * u], [HW + 9 * u, HD + 5 * u], [HW + 22 * u, HD + 12 * u], [HW + 50 * u, HD + 14 * u]], .8 * u);
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(rIn + .5 * u, rIn + 9 * u, r); let h = e * (fbm(N1, x / (9 * u), z / (9 * u), 3) - .5) * 1.0 * u; h -= sstep(WW * 1.5, WW * .3, segD(x, z, WASH)) * .3 * u * e; h += sstep(rIn + 40 * u, 250, r) * (10 + fbm(N2, x / 60, z / 60, 2) * 26); return h; };
    const SC = Scatter(g), AO = [], KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const hz = (c, x, z) => c.lerp(col('#f3dcc6'), sstep(100, 300, Math.hypot(x, z)) * .6), tint = k => new TT.Color(k, k, k);
    const ok = (x, z, r) => dBoard(x, z) > r + .4 * u && segD(x, z, WASH) > WW * .7 + r && segD(x, z, TRACK) > .5 * u + r && free(x, z, r);
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .36 : a]);
    const put = (kind, x, z, s, sr, tn, ry) => { SC.put(kind, x, height(x, z) - .02 * s, z, s, ry == null ? R() * 6.28 : ry, hz(tn || tint(.94 + R() * .12), x, z)); if (sr) shade(x, z, sr * s); };
    keep(CAMP[0], CAMP[1], 3 * u); keep(PUMP[0], PUMP[1], 2.6 * u);
    // the great rocks: a few near (never between the camera and the board), more behind, a far ring in the haze
    const ROCKS = [];
    { const spots = [[-(HW + 13 * u), -HD - 3 * u, 'butte', 4.6], [HW + 15 * u, -HD - 12 * u, 'table', 7.5], [-HW * .4, -HD - 15 * u, 'spire', 3.0], [HW + 21 * u, HD * .2, 'butte', 5.4], [-(HW + 24 * u), HD + 4 * u, 'table', 8.5], [-(HW + 9 * u), -HD - 17 * u, 'table', 6], [HW * .9, -HD - 24 * u, 'butte', 6.5]];
      for (const [x, z, k, s] of spots) { const sc = s * u; ROCKS.push([x, z, sc]); keep(x, z, sc * 1.5); SC.put(k + (ROCKS.length % 2), x, height(x, z) - .1 * u, z, sc, R() * 6.28, hz(tint(1), x, z), sc * (.8 + R() * .3)); shade(x, z, sc * 1.25, .42); }
      for (let i = 0; i < (lo ? 22 : 34); i++) { const a = R() * 6.283, r = rIn + (44 + R() * 190) * u * .8, x = Math.cos(a) * r, z = Math.sin(a) * r, sc = (7 + R() * 16) * u * (1 + r / 300), k = ['butte', 'table', 'table', 'spire'][R() * 4 | 0]; SC.put(k + (i % 2), x, height(x, z) - 1, z, sc, R() * 6.28, hz(tint(1), x, z), sc * (.6 + R() * .5)); }
      const ax = -(HW + 4.5 * u), az = -HD - 8.5 * u; if (free(ax, az, 3 * u)) { keep(ax, az, 3.2 * u); SC.put('arch', ax, height(ax, az) - .05 * u, az, 2.3 * u, .5, null); shade(ax - 1.2 * u, az, 1.6 * u); shade(ax + 1.3 * u, az + .4 * u, 1.7 * u); } }
    // what grows: saguaros standing apart, clumps of pear and barrel, agaves, dry brush, a dead tree or two
    for (let i = 0; i < (lo ? 90 : 150); i++) { const near = i < 46, a = R() * 6.283, r = near ? Math.hypot(HW, HD) * (.7 + R() * .5) + (1 + R() * 5) * u : rIn + (5 + R() * 40) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .5 * u)) continue;
      if (behind(x, z) && R() < .8) { put(R() < .5 ? 'agave' : 'dry', x, z, (.6 + R() * .4) * o, .34); keep(x, z, .5 * u); continue; }
      keep(x, z, .9 * u); const k = R(); if (k < .5) put('sag' + (R() * 3 | 0), x, z, (1.5 + R() * 1.1) * o, .22); else if (k < .62) put('dead', x, z, (1.4 + R() * .6) * o, .2); else put('rockR', x, z, (.7 + R() * .9) * o, .7);
      for (let q = 0; q < 2 + (R() * 3 | 0); q++) { const b = R() * 6.28, dd = (.5 + R() * .9) * u, px = x + Math.cos(b) * dd, pz = z + Math.sin(b) * dd; if (dBoard(px, pz) < .5 * u || segD(px, pz, WASH) < WW * .7 || segD(px, pz, TRACK) < .5 * u) continue; const kk = R(); put(kk < .3 ? 'pear' : kk < .5 ? 'barrel' : kk < .75 ? 'agave' : 'dry', px, pz, (.55 + R() * .5) * o, .36); } }
    for (let i = 0; i < (lo ? 120 : 220); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.3 + R() * 2.4), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .3 * u || segD(x, z, TRACK) < .4 * u) continue; const k = R(); put(k < .5 ? 'dry' : k < .7 ? 'agave' : k < .85 ? 'barrel' : 'rockR', x, z, (k < .85 ? .3 + R() * .25 : .22 + R() * .2) * o, .3); }
    for (let i = 0; i < WASH.length; i += 2) for (let q = 0; q < 2; q++) { const p = WASH[i], x = p[0] + (R() - .5) * WW * 1.6, z = p[1] + (R() - .5) * WW * 1.6; if (dBoard(x, z) > 1 * u && Math.hypot(x, z) < rIn + 40 * u) put('rockR', x, z, (.2 + R() * .5) * o, .6, tint(1.15)); }

    // (2026-12-05 作り込み) the near ground furnished, low so the board stays clear: boulders in families, straw grass, tumbleweeds caught
    // on things, a steer's skull, a covered wagon left by the track, a signpost at the tee
    for (let i = 0; i < (lo ? 16 : 26); i++) { const a = R() * 6.283, r = Math.hypot(HW, HD) * (.75 + R() * .4) + (1.6 + R() * 4) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .7 * u)) continue; const lowB = behind(x, z), sc = (lowB ? .9 + R() * .7 : 1.5 + R() * 1.6) * o; put('rockR', x, z, sc, .75, tint(.9 + R() * .2)); keep(x, z, .5 * u);
      for (let q = 0; q < 3; q++) { const b = R() * 6.28, dd = sc * (1.0 + R() * .8), px = x + Math.cos(b) * dd, pz = z + Math.sin(b) * dd; if (dBoard(px, pz) > .5 * u && segD(px, pz, TRACK) > .5 * u) put(q ? 'rockR' : 'tumble', px, pz, q ? sc * (.3 + R() * .3) : (.4 + R() * .3) * o, .6); } }
    for (let i = 0; i < (lo ? 150 : 300); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.4 + R() * R() * 9), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .35 * u || segD(x, z, TRACK) < .4 * u || segD(x, z, WASH) < WW * .6) continue; put('straw', x, z, (.4 + R() * .5) * o, 0, tint(.85 + R() * .3)); }
    for (let i = 0; i < 10; i++) { const a = R() * 6.283, r = Math.hypot(HW, HD) * (.8 + R() * .3) + (1 + R() * 5) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (dBoard(x, z) > .7 * u) put(i < 3 ? 'skull' : 'tumble', x, z, (i < 3 ? .7 : .45 + R() * .4) * o, .4); }
    { const wx = HW + 3.4 * u, wz = HD * .1; if (free(wx, wz, 1.2 * u)) { put('wagon', wx, wz, o * 1.5, .5, null, -.5); keep(wx, wz, 1.6 * u); } let bx = 0, bz = -1e9; for (const t of tiles) if (t[1] > bz) { bz = t[1]; bx = t[0]; } put('wsign', bx - 1.7 * u, bz + .9 * u, o * 1.1, .3, null, .5); }

    /* --- the picture of the ground --- */
    const RN = rIn + 30 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), BASE = '#c9783f';
    x2.fillStyle = BASE; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 19), tones = ['rgba(226,160,100,', 'rgba(168,88,46,', 'rgba(214,132,78,', 'rgba(150,74,40,', 'rgba(236,184,128,', 'rgba(196,104,66,'];
      for (let i = 0; i < 900; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.5 + Rp() * Rp() * 5.5) * u, t = tones[(Rp() * tones.length) | 0], gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.14 + Rp() * .22) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // the wind's ripples in the sand; patches of cracked clay
      for (let i = 0; i < 1500; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, L = (.5 + Rp() * 1.6) * u, a = .5 + (Rp() - .5) * .5; x2.strokeStyle = Rp() < .5 ? `rgba(120,56,28,${.06 + Rp() * .1})` : `rgba(255,214,160,${.08 + Rp() * .12})`; x2.lineWidth = (.04 + Rp() * .06) * u; x2.beginPath(); x2.moveTo(px, pz); x2.quadraticCurveTo(px + Math.cos(a) * L * .5 + (Rp() - .5) * .3 * u, pz + Math.sin(a) * L * .5 + (Rp() - .5) * .3 * u, px + Math.cos(a) * L, pz + Math.sin(a) * L); x2.stroke(); }
      for (let c = 0; c < 9; c++) { const cx = (Rp() * 2 - 1) * RN * .7, cz = (Rp() * 2 - 1) * RN * .7, rr = (2 + Rp() * 3) * u; if (Math.hypot(cx, cz) < rIn * .8) continue; const gr = x2.createRadialGradient(cx, cz, 0, cx, cz, rr); gr.addColorStop(0, 'rgba(206,150,104,.75)'); gr.addColorStop(.7, 'rgba(206,150,104,.5)'); gr.addColorStop(1, 'rgba(206,150,104,0)'); x2.fillStyle = gr; x2.fillRect(cx - rr, cz - rr, 2 * rr, 2 * rr);
        x2.strokeStyle = 'rgba(110,60,34,.45)'; x2.lineWidth = .035 * u; for (let k = 0; k < 70; k++) { const a = Rp() * 6.28, dd = Math.sqrt(Rp()) * rr * .8, px = cx + Math.cos(a) * dd, pz = cz + Math.sin(a) * dd; x2.beginPath(); x2.moveTo(px, pz); let qx = px, qz = pz, b = Rp() * 6.28; for (let q = 0; q < 3; q++) { b += (Rp() - .5) * 1.6; qx += Math.cos(b) * .28 * u; qz += Math.sin(b) * .28 * u; x2.lineTo(qx, qz); } x2.stroke(); } } }
    // (2026-12-05 ユーザー：グリーンヒルズの水準まで作り込む) the ground itself, as worked as the links' mown grass: slickrock in swirling bands
    // of red and cream, drifts of pale sand in the lee of things, fields of pebbles each with its shadow, straw tufts, dark desert varnish
    { const Rp = rng(seed + 61);
      for (let c = 0; c < 26; c++) { const a0 = Rp() * 6.283, rr0 = rIn * (.55 + Rp() * 1.5) + Rp() * 14 * u, cx = Math.cos(a0) * rr0, cz = Math.sin(a0) * rr0, n = 5 + (Rp() * 5 | 0), ph = Rp() * 6, el = .5 + Rp() * .5, rot = Rp() * 3;
        for (let k = 0; k < n; k++) { const rr = (.8 + k * (.5 + Rp() * .25)) * u; x2.beginPath(); for (let q = 0; q <= 40; q++) { const a = q / 40 * 6.2832, w = 1 + Math.sin(a * 3 + ph + k * .4) * .12 + Math.sin(a * 5 + ph * 2) * .06, lx = Math.cos(a) * rr * w, lz = Math.sin(a) * rr * w * el, x = cx + lx * Math.cos(rot) - lz * Math.sin(rot), z = cz + lx * Math.sin(rot) + lz * Math.cos(rot); q ? x2.lineTo(x, z) : x2.moveTo(x, z); }
          x2.strokeStyle = k & 1 ? `rgba(250,206,156,${.3 - k * .02})` : `rgba(138,56,26,${.34 - k * .02})`; x2.lineWidth = (.1 + Rp() * .14) * u; x2.stroke(); } }
      for (let i = 0; i < 46; i++) { const a0 = Rp() * 6.283, rr0 = rIn * (.6 + Rp() * 1.3) + Rp() * 10 * u, px = Math.cos(a0) * rr0, pz = Math.sin(a0) * rr0, L = (1.2 + Rp() * 2.6) * u, wd = (.4 + Rp() * .7) * u; x2.save(); x2.translate(px, pz); x2.rotate(.5 + (Rp() - .5) * .4); const gr = x2.createRadialGradient(0, 0, 0, 0, 0, L); gr.addColorStop(0, i % 3 ? 'rgba(246,216,170,.6)' : 'rgba(126,50,26,.42)'); gr.addColorStop(1, i % 3 ? 'rgba(246,216,170,0)' : 'rgba(126,50,26,0)'); x2.scale(1, wd / L); x2.fillStyle = gr; x2.fillRect(-L, -L, 2 * L, 2 * L); x2.restore(); }
      for (let i = 0; i < 3600; i++) { const a0 = Rp() * 6.283, rr0 = rIn * .5 + Math.pow(Rp(), 1.5) * 18 * u, px = Math.cos(a0) * rr0, pz = Math.sin(a0) * rr0, rx = (.03 + Rp() * Rp() * .13) * u, ry = rx * (.55 + Rp() * .4), ro = Rp() * 3; x2.fillStyle = 'rgba(80,30,14,.3)'; x2.beginPath(); x2.ellipse(px + rx * .35, pz + rx * .4, rx, ry, ro, 0, 6.2832); x2.fill(); x2.fillStyle = ['#b9744c', '#8e4a2e', '#e2b48a', '#a85c3a', '#f0d2ac', '#7a3a24'][i % 6]; x2.beginPath(); x2.ellipse(px, pz, rx, ry, ro, 0, 6.2832); x2.fill(); }
      for (let i = 0; i < 1300; i++) { const a0 = Rp() * 6.283, rr0 = rIn * .5 + Math.pow(Rp(), 1.3) * 20 * u, px = Math.cos(a0) * rr0, pz = Math.sin(a0) * rr0; x2.lineWidth = .028 * u; for (let k = 0; k < 4; k++) { const a = -1.57 + (k - 1.5) * .5 + (Rp() - .5) * .3, L = (.1 + Rp() * .14) * u; x2.strokeStyle = k & 1 ? 'rgba(236,210,130,.8)' : 'rgba(176,150,84,.8)'; x2.beginPath(); x2.moveTo(px, pz); x2.lineTo(px + Math.cos(a) * L, pz + Math.sin(a) * L); x2.stroke(); } } }
    // the wash: its banks, the pale bed, the braids of the last water, pebbles
    pathOf(x2, WASH); x2.strokeStyle = 'rgba(120,58,30,.4)'; x2.lineWidth = WW * 2 + .9 * u; x2.stroke(); pathOf(x2, WASH); x2.strokeStyle = '#d9a878'; x2.lineWidth = WW * 2 + .3 * u; x2.stroke(); pathOf(x2, WASH); x2.strokeStyle = '#ecd2a6'; x2.lineWidth = WW * 1.7; x2.stroke();
    { const Rp = rng(seed + 23); for (const [off, wd, c] of [[-.4, .5, 'rgba(250,236,200,.7)'], [.35, .34, 'rgba(214,170,120,.6)'], [.05, .2, 'rgba(250,240,214,.6)']]) { x2.beginPath(); WASH.forEach((p, i) => { const q = WASH[Math.min(WASH.length - 1, i + 1)], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, wob = Math.sin(i * .7 + off * 9) * .3; const x = p[0] - dz / L * (off + wob) * WW, z = p[1] + dx / L * (off + wob) * WW; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.strokeStyle = c; x2.lineWidth = wd * u; x2.stroke(); }
      for (let i = 0; i < 700; i++) { const p = WASH[(Rp() * WASH.length) | 0], x = p[0] + (Rp() - .5) * WW * 2, z = p[1] + (Rp() - .5) * WW * 2; x2.fillStyle = ['#b98a62', '#8e6a50', '#e6d2b2', '#a0563a'][i % 4]; x2.beginPath(); x2.ellipse(x, z, (.04 + Rp() * .08) * u, (.03 + Rp() * .05) * u, Rp() * 3, 0, 6.2832); x2.fill(); } }
    // the track: two ruts worn pale, a darker crown between
    pathOf(x2, TRACK); x2.strokeStyle = 'rgba(150,82,44,.5)'; x2.lineWidth = 1.1 * u; x2.stroke(); for (const off of [-.3, .3]) { x2.beginPath(); TRACK.forEach((p, i) => { const q = TRACK[Math.min(TRACK.length - 1, i + 1)], pp = TRACK[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * off * u, z = p[1] + dx / L * off * u; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.strokeStyle = '#e4bc8c'; x2.lineWidth = .24 * u; x2.stroke(); }
    // the camp's trodden ground, the pump's yard
    for (const [p, rr] of [[CAMP, 3.0 * u], [PUMP, 2.4 * u]]) { const gr = x2.createRadialGradient(p[0], p[1], rr * .2, p[0], p[1], rr); gr.addColorStop(0, 'rgba(226,186,140,.85)'); gr.addColorStop(1, 'rgba(226,186,140,0)'); x2.fillStyle = gr; x2.fillRect(p[0] - rr, p[1] - rr, 2 * rr, 2 * rr); }
    // the board's own apron: packed pale earth hugging its outline, a rim of small stones, the shade at its foot
    { const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); }, Rp = rng(seed + 29);
      U(tr * 3.0, 'rgba(120,58,30,.3)'); U(tr * 2.8, 'rgba(226,176,128,.9)'); U(tr * 2.45, 'rgba(236,194,146,.9)');
      for (let i = 0; i < 500; i++) { const tl = tiles[(Rp() * tiles.length) | 0], a = Rp() * 6.283, dd = tr * (1.2 + Rp() * 1.7), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .1 * u) continue; const edge = dBoard(x, z) > tr * 1.5; x2.fillStyle = edge ? ['#a86a48', '#8e5236', '#c99a74'][i % 3] : `rgba(${Rp() < .5 ? '255,226,180' : '150,84,50'},.35)`; x2.beginPath(); x2.ellipse(x, z, (edge ? .07 + Rp() * .1 : .05 + Rp() * .2) * u, (edge ? .05 + Rp() * .07 : .03 + Rp() * .06) * u, Rp() * 3, 0, 6.2832); x2.fill(); }
      for (const [k, a] of [[1.6, .08], [1.42, .1], [1.26, .13], [1.12, .2]]) U(tr * k, `rgba(90,36,16,${a})`); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.25); gr.addColorStop(0, `rgba(86,34,16,${aa})`); gr.addColorStop(1, 'rgba(86,34,16,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, height, lo, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => { out.copy(col(BASE)).lerp(col('#a85a30'), fbm(N1, x / (8 * u), z / (8 * u), 2) * .7).lerp(col('#e2a070'), fbm(N2, x / 30, z / 30, 2) * .5); if (segD(x, z, WASH) < WW * 1.2) out.lerp(col('#ecd2a6'), .8); return out.lerp(col('#f3dcc6'), sstep(110, 320, Math.hypot(x, z)) * .65); } });

    /* --- the vignettes --- */
    { const m = one(g, 'cyCamp', camp, CAMP[0], height(CAMP[0], CAMP[1]), CAMP[1], o * 1.25, 1.2); m.receiveShadow = true; }
    one(g, 'cyPump', windpump, PUMP[0], height(PUMP[0], PUMP[1]), PUMP[1], o * 1.15, -.6);
    // fence posts down the track, leaning
    for (let i = 3; i < TRACK.length - 2 && i < 60; i += 2) { const p = TRACK[i], q = TRACK[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * .85 * u, z = p[1] + dx / L * .85 * u; if (dBoard(x, z) > .8 * u && free(x, z, .2 * u)) SC.put('post', x, height(x, z), z, o * .8, R() * 6.28, hz(tint(1), x, z)); }
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 5 : 8); k++) { const a = k / 8 * 6.283 + R() * .5, r = 180 + R() * 100, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 70 + R() * 40, Math.sin(a) * r); m.scale.set(26 + R() * 20, 9 + R() * 5, 14 + R() * 8); m.rotation.y = R() * 6; g.add(m); } }
    const straw = () => { const mb = new MB(); for (let k = 0; k < 5; k++) { const a = k * 1.257, c = Math.cos(a), sn = Math.sin(a); mb.tri([c * .05 - sn * .05, 0, sn * .05 + c * .05], [c * .05 + sn * .05, 0, sn * .05 - c * .05], [c * .26, .42 + (k % 2) * .14, sn * .26], k & 1 ? '#e6cf86' : '#c9ac5e'); } return mb.geo(); };
    const tumble = () => { const mb = new MB(); mb.add(lump(1, 31, .22), mat(0, .22, 0, 0, .24, .22, .24), (x, y, z, out) => out.copy(col(Math.sin(x * 60 + y * 47 + z * 53) > .1 ? '#c2a268' : '#7a5f38'))); return mb.geo(); };
    const skull = () => { const mb = new MB(), bone = grad('#cfc4a6', '#f6efdc', 0, .3); mb.add(lump(0, 5, .1), mat(0, .1, 0, 0, .13, .1, .2), bone); mb.box(.1, .07, .16, 0, .02, .2, bone); for (const sg of [-1, 1]) { mb.add(new TT.CylinderGeometry(.012, .035, .34, 5).translate(0, .17, 0), mat(sg * .1, .14, -.06, 0, 1, 1, 1, 0, -sg * 1.1), '#e9dfc6'); mb.add(new TT.IcosahedronGeometry(.03, 0), mat(sg * .06, .13, .1), '#2a1c14'); } return mb.geo(); };
    const wagon = () => { const mb = new MB(), wood = grad('#6a4a30', '#a67c52', .2, .7), wheel = (x, z, r) => { mb.add(new TT.CylinderGeometry(r, r, .05, 12, 1, true).rotateZ(Math.PI / 2), mat(x, r, z), '#4a3424'); for (let k = 0; k < 4; k++) mb.add(new TT.BoxGeometry(.03, r * 1.9, .04), mat(x, r, z, 0, 1, 1, 1, k * .785), '#8a6a48'); mb.add(new TT.CylinderGeometry(.05, .05, .09, 6).rotateZ(Math.PI / 2), mat(x, r, z), '#3a2a1c'); };
      mb.box(.7, .26, 1.4, 0, .36, 0, wood); mb.box(.74, .04, 1.44, 0, .34, 0, '#5a3e28'); for (const sx of [-1, 1]) { wheel(sx * .42, .46, .3); wheel(sx * .42, -.46, .36); }
      for (let k = 0; k < 6; k++) { const z0 = -.7 + k * .233, z1 = z0 + .233; for (let q = 0; q < 6; q++) { const a0 = q / 6 * Math.PI, a1 = (q + 1) / 6 * Math.PI, p = a => [Math.cos(a) * .37, .62 + Math.sin(a) * .5]; const A = p(a0), B = p(a1); mb.quad([A[0], A[1], z1], [A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], (k + q) & 1 ? '#f2ead8' : '#e2d8c0'); } }
      mb.add(new TT.BoxGeometry(.05, .05, 1.0).translate(0, 0, .5), mat(0, .4, .7, 0, 1, 1, 1, .32), '#6a4a30'); mb.box(.3, .2, .2, .5, 0, .9, '#8a6a48'); mb.cyl(.13, .13, .3, 8, -.55, 0, .75, '#7a5a3c', true); return mb.geo(); };
    const wsign = () => { const mb = new MB(); mb.box(.07, 1.0, .07, 0, 0, 0, grad('#6a4a30', '#a67c52', 0, 1)); mb.box(.6, .18, .04, .16, .78, 0, '#c9a26a', 0, 0, .06); mb.box(.5, .16, .04, -.14, .56, 0, '#b98e58', 0, 0, -.08); mb.tri([.46, .76, .03], [.46, .98, .03], [.62, .87, .03], '#c9a26a'); mb.add(lump(0, 9, .2), mat(.1, .05, .08, 0, .14, .07, .12), '#a85c3a'); return mb.geo(); };
    const D = { straw: { geo: geo('cyStraw', straw), two: true }, tumble: { geo: geo('cyTumble', tumble) }, skull: { geo: geo('cySkull', skull), cast: true }, wagon: { geo: geo('cyWagon', wagon), two: true, cast: true }, wsign: { geo: geo('cyWsign', wsign), cast: true }, arch: { geo: geo('cyArch', () => rockArch(1)), cast: true }, dead: { geo: geo('cyDead', () => deadTree(1)), cast: true }, pear: { geo: geo('cyPear', () => pricklyPear(1)), two: true }, barrel: { geo: geo('cyBarrel', () => barrelCactus(1)) }, agave: { geo: geo('cyAgave', () => agave(1)), two: true }, dry: { geo: geo('cyDry', () => dryBush(1)), two: true }, rockR: { geo: geo('cyRock', () => redRock(1)), cast: true },
      post: { geo: geo('cyPost', () => { const mb = new MB(); mb.box(.07, .55, .07, 0, 0, 0, grad('#6a5642', '#a89078', 0, .55), 0, .08, .06); mb.box(.02, .02, .5, 0, .4, .25, '#5a4a3a'); return mb.geo(); }) } };
    for (let k = 0; k < 3; k++) D['sag' + k] = { geo: geo('cySag' + k, () => saguaro(k + 1, k + 1)), cast: true }; for (const k of ['butte', 'table', 'spire']) for (let v = 0; v < 2; v++) D[k + v] = { geo: geo('cy' + k + v, () => MESA[k](v * 7 + 3)), two: true, cast: true };
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  /* =====================================================================
     ダウンタウン — the course laid out in a city park: streets round it with traffic, blocks of buildings, a far skyline
     ===================================================================== */
  // a building: storeys of windows over a ground floor of shops, a cornice, things on the roof. Units: a bay .5 wide, a storey .5 high
  function building(seed, bx, bz, fl, style, lite) {
    const mb = new MB(), R = rng(seed * 13 + 7), W = bx * .5, Dp = bz * .5, G = .72, H = G + fl * .5;
    const pal = [['#a8563e', '#8a4632', '#f1e6d2'], ['#d9cdb6', '#bfb39c', '#fffaf0'], ['#7f8fa3', '#66768a', '#dfe7ef'], ['#c9a27a', '#a8845e', '#fff3dc'], ['#8e6f8a', '#735a70', '#f3e6f0']][style % 5], glass = ['#27405a', '#2f4d6a', '#3b5f80', '#1f3348'], lit = ['#ffe9a8', '#ffd98a'];
    const wallC = (x, y, z, out) => out.copy(col(pal[0])).lerp(col(pal[1]), clamp(1 - y / H, 0, 1) * .6);
    mb.box(W, H, Dp, 0, 0, 0, wallC); mb.box(W + .06, .1, Dp + .06, 0, 0, 0, '#5a5650'); mb.box(W + .1, .08, Dp + .1, 0, H - .04, 0, pal[2]); mb.box(W + .04, .06, Dp + .04, 0, G - .03, 0, pal[2]);
    mb.box(W - .12, .12, Dp - .12, 0, H + .04, 0, '#6b6a66');
    if (lite) {   // far off: a band of glass to a storey, no more
      for (const [ry, wd, dp] of [[0, W, Dp], [Math.PI, W, Dp], [Math.PI / 2, Dp, W], [-Math.PI / 2, Dp, W]]) { mb.push(mat(0, 0, 0, ry)); const z = dp / 2 + .004; for (let f = 0; f < fl; f++) { const y = G + f * .5 + .12; mb.quad([-wd / 2 + .08, y, z], [wd / 2 - .08, y, z], [wd / 2 - .08, y + .27, z], [-wd / 2 + .08, y + .27, z], glass[(f + seed) % 4]); } mb.pop(); }
      mb.box(.34, .26, .3, -W * .22, H + .16, Dp * .1, pal[1]); return mb.geo(); }
    const face = (ry, wd, dp, n, front) => { mb.push(mat(0, 0, 0, ry)); const z = dp / 2 + .004, bw = wd / n;
      for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const x = -wd / 2 + (k + .5) * bw, y = G + f * .5 + .11, ww = style % 5 === 2 ? bw * .46 : bw * .3, wh = style % 5 === 2 ? .34 : .28, c = R() < .12 ? lit[R() * 2 | 0] : glass[(R() * 4) | 0];
        mb.quad([x - ww, y, z], [x + ww, y, z], [x + ww, y + wh, z], [x - ww, y + wh, z], c); if (style % 5 !== 2 && front) mb.quad([x - ww - .02, y - .04, z], [x + ww + .02, y - .04, z], [x + ww + .02, y - .005, z], [x - ww - .02, y - .005, z], pal[2]); }
      if (front) { const aw = ['#e8323a', '#2f7f86', '#ffd23f', '#3a6ea8', '#4ade80'][seed % 5]; for (let k = 0; k < n; k++) { const x = -wd / 2 + (k + .5) * bw, door = k === (n >> 1); mb.quad([x - bw * .4, .08, z], [x + bw * .4, .08, z], [x + bw * .4, door ? .56 : .5, z], [x - bw * .4, door ? .56 : .5, z], door ? '#4a3a2c' : '#8fc4e0'); if (!door) mb.quad([x - bw * .4, .08, z + .002], [x + bw * .4, .08, z + .002], [x + bw * .4, .16, z + .002], [x - bw * .4, .16, z + .002], pal[1]); }
        for (let k = 0; k < n * 2; k++) { const x0 = -wd / 2 + k * bw / 2, x1 = x0 + bw / 2; mb.quad([x0, .52, z + .22], [x1, .52, z + .22], [x1, .64, z], [x0, .64, z], k & 1 ? '#fffaf0' : aw); mb.quad([x0, .46, z + .22], [x1, .46, z + .22], [x1, .52, z + .22], [x0, .52, z + .22], k & 1 ? '#fffaf0' : aw); } }
      else for (let k = 0; k < n; k++) { const x = -wd / 2 + (k + .5) * bw; mb.quad([x - bw * .3, .14, z], [x + bw * .3, .14, z], [x + bw * .3, .5, z], [x - bw * .3, .5, z], glass[k % 4]); }
      mb.pop(); };
    face(0, W, Dp, bx, true); face(Math.PI, W, Dp, bx, false); face(Math.PI / 2, Dp, W, bz, false); face(-Math.PI / 2, Dp, W, bz, false);
    // the roof: a water tank on legs, a stair head, air units
    const ry = H + .16; if (seed % 3 !== 1) { const tx = W * .2, tz = -Dp * .15; for (const [a, b] of [[-.1, -.1], [.1, -.1], [.1, .1], [-.1, .1]]) mb.box(.025, .22, .025, tx + a, ry, tz + b, '#4a4f58'); mb.cyl(.16, .16, .26, 9, tx, ry + .22, tz, '#9a6f44'); mb.add(new (T().ConeGeometry)(.19, .12, 9).translate(0, .06, 0), mat(tx, ry + .48, tz), '#5a4636'); }
    mb.box(.34, .26, .3, -W * .22, ry, Dp * .1, pal[1]); mb.box(.38, .03, .34, -W * .22, ry + .26, Dp * .1, '#55585e'); for (let k = 0; k < 2; k++) mb.box(.2, .1, .14, W * .1 + k * .26 - W * .3, ry, -Dp * .3, '#c9ced6');
    if (style % 5 === 3 && fl > 7) { mb.box(W * .6, .5, Dp * .6, 0, ry, 0, wallC); mb.box(W * .34, .5, Dp * .34, 0, ry + .5, 0, pal[1]); mb.add(new (T().ConeGeometry)(.12, .7, 6).translate(0, .35, 0), mat(0, ry + 1, 0), '#c9ced6'); }
    return mb.geo();
  }
  function lampPost() { const mb = new MB(), c = '#3b3f48'; mb.cyl(.03, .045, 1.5, 4, 0, 0, 0, c, true); mb.box(.4, .03, .03, .18, 1.48, 0, c); mb.box(.2, .04, .1, .34, 1.43, 0, '#55585e'); mb.box(.16, .015, .07, .34, 1.418, 0, '#fff3c0'); return mb.geo(); }
  function cityTree() { const mb = new MB(), leaf = grad('#2f7a34', '#8fd060', .5, 1.5); mb.box(.5, .04, .5, 0, 0, 0, '#5a5650'); mb.box(.4, .045, .4, 0, 0, 0, '#6b4a30'); mb.add(new (T().CylinderGeometry)(.03, .045, .6, 5, 1, true).translate(0, .3, 0), null, '#5a4230');
    [[0, .98, 0, .38], [.2, .82, .1, .26], [-.2, .86, -.08, .27], [.02, 1.26, -.02, .24]].slice(0, 3).forEach(([x, y, z, r], i) => mb.add(lump(0, 7 + i * 3, .16), mat(x, y, z, i, r * 1.1, r, r * 1.1), leaf)); return mb.geo(); }
  function hydrant() { const mb = new MB(); mb.cyl(.05, .06, .2, 7, 0, 0, 0, '#e8323a'); mb.add(new (T().IcosahedronGeometry)(.055, 0), mat(0, .22, 0), '#e8323a'); mb.box(.18, .04, .04, 0, .12, 0, '#c9252d'); return mb.geo(); }
  function busStop() { const mb = new MB(), fr = '#3b3f48'; for (const x of [-.5, .5]) for (const z of [-.16, .16]) mb.box(.03, .7, .03, x, 0, z, fr); mb.box(1.1, .04, .44, 0, .7, 0, '#2f7f86'); mb.quad([-.5, .1, -.16], [.5, .1, -.16], [.5, .66, -.16], [-.5, .66, -.16], '#a8d4e8'); mb.box(.7, .04, .14, 0, .2, -.05, '#8a6a48'); mb.cyl(.02, .02, .9, 5, .8, 0, .1, fr); mb.box(.2, .2, .02, .8, .8, .1, '#3a6ea8'); return mb.geo(); }
  function fountain() { const mb = new MB(), st = grad('#b9b3a6', '#eee8da', 0, .5); mb.cyl(1.0, 1.06, .2, 16, 0, 0, 0, st); mb.cyl(.9, .9, .02, 16, 0, .16, 0, '#5ab8e0'); mb.cyl(.2, .26, .5, 10, 0, .16, 0, st); mb.cyl(.46, .2, .1, 12, 0, .64, 0, st); mb.cyl(.42, .42, .02, 12, 0, .72, 0, '#7cc8ea'); mb.cyl(.07, .1, .3, 8, 0, .72, 0, st);
    for (let k = 0; k < 6; k++) { const a = k * 1.047; mb.tri([Math.cos(a) * .05, 1.0, Math.sin(a) * .05], [Math.cos(a + .5) * .05, 1.0, Math.sin(a + .5) * .05], [Math.cos(a) * .38, .76, Math.sin(a) * .38], '#d8f0fb'); mb.tri([Math.cos(a) * .44, .7, Math.sin(a) * .44], [Math.cos(a + .3) * .44, .7, Math.sin(a + .3) * .44], [Math.cos(a) * .78, .2, Math.sin(a) * .78], '#c4e6f6'); } mb.add(new (T().ConeGeometry)(.05, .3, 6).translate(0, .15, 0), mat(0, 1.0, 0), '#eaf7fd'); return mb.geo(); }
  function foodCart() { const mb = new MB(); mb.box(.6, .34, .36, 0, .14, 0, '#f4efe2'); mb.box(.62, .05, .38, 0, .48, 0, '#c9ced6'); mb.box(.6, .1, .37, 0, .2, 0, '#e8323a'); for (const s of [-1, 1]) mb.add(new (T().CylinderGeometry)(.1, .1, .04, 8).rotateX(Math.PI / 2), mat(.18, .1, s * .19), '#2a2c33'); parasol(mb, -.1, .5, 0, .46, .7, '#ffd23f', '#e8323a'); mb.box(.03, .3, .03, -.34, .2, 0, '#3b3f48'); return mb.geo(); }
  // cars that drive round a closed path (pts), one lane each way; → the function that moves them
  // (2026-12-05 ユーザー：水がある場所は水表現に) still water lying on the land — a pond, puddles, wet hollows: every outline in one mesh, with the
  // courses' own water material (ripples, the sky in it). polys: [[x, z] …] outlines, or [cx, cz, r, rot, squash] ellipses
  function pools(g, polys, yOf, hex, op) {
    if (!polys.length) return null; const TT = T(), pos = [], uv = [], nr = [], idx = [];
    for (const P of polys) { let ring = P; if (typeof P[0] === 'number') { const [cx, cz, r, ro, sq] = P, c = Math.cos(ro), sn = Math.sin(ro); ring = []; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.2832, lx = Math.cos(a) * r, lz = Math.sin(a) * r * sq; ring.push([cx + lx * c - lz * sn, cz + lx * sn + lz * c]); } }
      let mx = 0, mz = 0; for (const q of ring) { mx += q[0]; mz += q[1]; } mx /= ring.length; mz /= ring.length; const y = yOf(mx, mz), b = pos.length / 3; pos.push(mx, y, mz); uv.push(mx * .1, mz * .1); nr.push(0, 1, 0); for (const q of ring) { pos.push(q[0], y, q[1]); uv.push(q[0] * .1, q[1] * .1); nr.push(0, 1, 0); }
      for (let k = 0; k < ring.length; k++) idx.push(b, b + 1 + (k + 1) % ring.length, b + 1 + k); }
    const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); ge.setAttribute('normal', new TT.Float32BufferAttribute(nr, 3)); ge.setIndex(idx);
    const wc = document.createElement('canvas'); wc.width = wc.height = 4; { const q = wc.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 4); } const wm = new TT.MeshStandardMaterial({ color: col(hex), map: texOf(wc, true), roughness: .12, metalness: .05, transparent: true, opacity: op, depthWrite: false }), WM = X.golf && X.golf.waterize; if (WM) WM(wm, false); LIVE.push(wm);
    const m = new TT.Mesh(ge, wm); m.renderOrder = 1; m.receiveShadow = true; g.add(m); return m;
  }
  function ringCars(g, pts, lane, u, list, geoCar, geoBus, m) {
    const TT = T(), N = pts.length, cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const LEN = cum[N - 1];
    const at = sd => { sd = ((sd % LEN) + LEN) % LEN; let a = 0, b = N - 1; while (b - a > 1) { const q = (a + b) >> 1; cum[q] <= sd ? a = q : b = q; } const p = pts[a], q = pts[b], t = (sd - cum[a]) / ((cum[b] - cum[a]) || 1), dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [p[0] + dx * t, p[1] + dz * t, dx / L, dz / L]; };
    const nB = list.filter(c => c.bus).length, mk = (ge, n) => { const im = new TT.InstancedMesh(ge, m, Math.max(1, n)); im.count = n; im.castShadow = true; im.frustumCulled = false; g.add(im); return im; }, imC = mk(geoCar, list.length - nB), imB = mk(geoBus, nB);
    const sc0 = document.createElement('canvas'); sc0.width = sc0.height = 32; { const x = sc0.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(10,10,14,.6)'); gr.addColorStop(.6, 'rgba(10,10,14,.35)'); gr.addColorStop(1, 'rgba(10,10,14,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
    const shm = new TT.MeshBasicMaterial({ map: texOf(sc0), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); LIVE.push(shm); const imS = new TT.InstancedMesh(new TT.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shm, list.length); imS.frustumCulled = false; imS.renderOrder = 2; g.add(imS);
    { let a = 0, b = 0; list.forEach((c, k) => { c.im = c.bus ? imB : imC; c.i = c.bus ? b++ : a++; c.im.setColorAt(c.i, c.col); c.s0 = c.f * LEN; }); }
    const m4 = new TT.Matrix4(), q4 = new TT.Quaternion(), up = new TT.Vector3(0, 1, 0), v3 = new TT.Vector3(), s3 = new TT.Vector3();
    return t => { list.forEach((c, k) => { const [x, z, tx, tz] = at(c.s0 + c.dir * t * c.sp), sx = x + tz * c.dir * lane, sz = z - tx * c.dir * lane, a = Math.atan2(tx * c.dir, tz * c.dir), s = c.s;
        q4.setFromAxisAngle(up, a); m4.compose(v3.set(sx, .012 * u, sz), q4, s3.set(s, s, s)); c.im.setMatrixAt(c.i, m4); m4.compose(v3.set(sx, .02 * u, sz), q4, s3.set(s * (c.bus ? .8 : .5), 1, s * (c.bus ? 1.3 : .7))); imS.setMatrixAt(k, m4); });
      imC.instanceMatrix.needsUpdate = imB.instanceMatrix.needsUpdate = imS.instanceMatrix.needsUpdate = true; };
  }
  function city(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 21), N1 = noise2(61);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#1f78e0'], [.55, '#4fa2f0'], [.8, '#9fd0f8'], [.88, '#d6ecfb'], [.915, '#eef6fb'], [1, '#eef6fb']]);   // (2026-12-05 ユーザー：天気が良い方がいい — a clear blue day)
    // the park the course lies in; the streets round it (and on, as avenues, to the edge of the picture)
    const PX = HW + 4.6 * u, PZ = HD + 4.2 * u, SWK = .7 * u, SW = 1.7 * u, AX = PX + SWK + SW / 2, AZ = PZ + SWK + SW / 2, BLK = SW / 2 + SWK;
    const RN = rIn + 30 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), P = { x: x2, s, scratch: document.createElement('canvas') }; P.scratch.width = P.scratch.height = W;
    const SC = Scatter(g), AO = [], shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .32 : a]), hz = (c, x, z) => c.lerp(col('#dcecf8'), sstep(110, 320, Math.hypot(x, z)) * .45), tint = k => new TT.Color(k, k, k);
    const put = (kind, x, z, sc, ry, sr, tn) => { SC.put(kind, x, 0, z, sc, ry || 0, hz(tn || tint(1), x, z)); if (sr) shade(x, z, sr); };
    let POND = null, PLAY = null; const RUGS = [];
    // --- paint ---
    x2.fillStyle = '#b9b4aa'; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = 'butt';
    { const Rp = rng(seed + 31);   // the blocks' paving: big slabs, tone by tone
      for (let i = 0; i < 500; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (1 + Rp() * 4) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r), t = Rp() < .5 ? 'rgba(150,146,138,' : 'rgba(214,210,200,'; gr.addColorStop(0, t + (.15 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      x2.strokeStyle = 'rgba(110,104,96,.35)'; x2.lineWidth = .03 * u; for (let k = -Math.ceil(RN / (.7 * u)); k <= RN / (.7 * u); k++) { x2.beginPath(); x2.moveTo(k * .7 * u, -RN); x2.lineTo(k * .7 * u, RN); x2.stroke(); x2.beginPath(); x2.moveTo(-RN, k * .7 * u); x2.lineTo(RN, k * .7 * u); x2.stroke(); }
      // the streets: kerb, tarmac with patches, the yellow centre lines, lane dashes, zebra crossings, stop lines, manholes
      const lines = [[-AX, 0, 1], [AX, 0, 1], [0, -AZ, 0], [0, AZ, 0]];   // (x, z, vertical?)
      const each = f => { for (const [lx, lz, v] of lines) { x2.save(); if (v) { x2.translate(lx, 0); x2.rotate(Math.PI / 2); } else x2.translate(0, lz); f(); x2.restore(); } };
      each(() => { x2.fillStyle = '#8f8a80'; x2.fillRect(-RN * 1.5, -SW / 2 - .09 * u, RN * 3, SW + .18 * u); }); each(() => { x2.fillStyle = '#4b4f57'; x2.fillRect(-RN * 1.5, -SW / 2, RN * 3, SW); });
      for (let i = 0; i < 260; i++) { const [lx, lz, v] = lines[i % 4], t = (Rp() * 2 - 1) * RN, q = (Rp() - .5) * SW * .9, px = v ? lx + q : t, pz = v ? t : lz + q, r = (.2 + Rp() * .7) * u; x2.fillStyle = Rp() < .5 ? 'rgba(40,42,48,.25)' : 'rgba(110,114,122,.2)'; x2.beginPath(); x2.ellipse(px, pz, v ? r * .5 : r, v ? r : r * .5, 0, 0, 6.2832); x2.fill(); }
      each(() => { x2.fillStyle = '#f2c230'; x2.fillRect(-RN * 1.5, -.07 * u, RN * 3, .045 * u); x2.fillRect(-RN * 1.5, .025 * u, RN * 3, .045 * u); x2.fillStyle = '#e9e9e4'; x2.fillRect(-RN * 1.5, -SW / 2 + .1 * u, RN * 3, .04 * u); x2.fillRect(-RN * 1.5, SW / 2 - .14 * u, RN * 3, .04 * u); });
      // the crossings (where street meets street): the tarmac square, then zebras on its four sides
      for (const cx of [-AX, AX]) for (const cz of [-AZ, AZ]) { x2.fillStyle = '#4b4f57'; x2.fillRect(cx - SW / 2, cz - SW / 2, SW, SW);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ox = cx + dx * (SW / 2 + .45 * u), oz = cz + dz * (SW / 2 + .45 * u); x2.fillStyle = '#4b4f57'; x2.fillRect(ox - (dx ? .4 * u : SW / 2), oz - (dz ? .4 * u : SW / 2), dx ? .8 * u : SW, dz ? .8 * u : SW); x2.fillStyle = '#f4f4ee'; for (let k = 0; k < 6; k++) { const t = -SW / 2 + .12 * u + k * (SW - .24 * u) / 5.6; dx ? x2.fillRect(ox - .3 * u, oz + t, .6 * u, .15 * u) : x2.fillRect(ox + t, oz - .3 * u, .15 * u, .6 * u); }
          x2.fillRect(cx + dx * (SW / 2 + 1.0 * u) - (dx ? .04 * u : SW / 2), cz + dz * (SW / 2 + 1.0 * u) - (dz ? .04 * u : SW / 2), dx ? .08 * u : SW / 2, dz ? .08 * u : SW / 2); } }
      for (let i = 0; i < 26; i++) { const [lx, lz, v] = lines[i % 4], t = (Rp() * 2 - 1) * RN * .8, q = (Rp() < .5 ? -1 : 1) * SW * .22, px = v ? lx + q : t, pz = v ? t : lz + q; x2.fillStyle = '#3a3d44'; x2.beginPath(); x2.arc(px, pz, .16 * u, 0, 6.2832); x2.fill(); x2.strokeStyle = '#6a6e76'; x2.lineWidth = .03 * u; x2.beginPath(); x2.arc(px, pz, .11 * u, 0, 6.2832); x2.stroke(); }
      // the park: a lawn mown in stripes inside a low kerb, beds of flowers in its corners, paths from the four gates to the course
      x2.fillStyle = '#7d776c'; x2.fillRect(-PX - .1 * u, -PZ - .1 * u, 2 * PX + .2 * u, 2 * PZ + .2 * u);
      layer(P, [-PX, -PZ, PX, PZ], x => { x.fillStyle = '#fff'; x.fillRect(-PX, -PZ, 2 * PX, 2 * PZ); }, x => { stripes(x, 0, 0, Math.hypot(PX, PZ), .5, .55 * u, '#5fa843', '#6fb84e'); });
      for (let i = 0; i < 120; i++) { const px = (Rp() * 2 - 1) * PX, pz = (Rp() * 2 - 1) * PZ, r = (.5 + Rp() * 1.6) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r), t = Rp() < .5 ? 'rgba(50,120,50,' : 'rgba(150,200,90,'; gr.addColorStop(0, t + '.22)'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const bx = sx * (PX - 1.4 * u), bz = sz * (PZ - 1.2 * u); x2.fillStyle = '#6b4a30'; x2.beginPath(); x2.ellipse(bx, bz, 1.0 * u, .7 * u, 0, 0, 6.2832); x2.fill(); const fc = ['#ff6f9c', '#ffd23f', '#ffffff', '#ff8a5a', '#c9a0ff']; for (let q = 0; q < 70; q++) { const a = Rp() * 6.28, dd = Math.sqrt(Rp()); x2.fillStyle = fc[(q + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)) % 5]; x2.beginPath(); x2.arc(bx + Math.cos(a) * dd * .9 * u, bz + Math.sin(a) * dd * .6 * u, .06 * u, 0, 6.2832); x2.fill(); } }
      x2.lineCap = 'round'; for (const [gx, gz] of [[0, -PZ], [0, PZ], [-PX, 0], [PX, 0]]) { const mx = gx * .55 + (gz ? .8 * u : 0), mz = gz * .55 + (gx ? .7 * u : 0); for (const [wd, c] of [[.95 * u, '#a39a88'], [.8 * u, '#e2d6bc']]) { x2.strokeStyle = c; x2.lineWidth = wd; x2.beginPath(); x2.moveTo(gx, gz); x2.quadraticCurveTo(mx, mz, gx * .2, gz * .2); x2.stroke(); } }
      // (2026-12-05 ユーザー：グリーンヒルズの水準まで作り込む) the park furnished: a pond with a stone rim and lily pads, a playground on
      // soft red ground, flower borders down the paths, picnic rugs, daisies in the grass, the mower's darker ring round each tree
      { const Rq = rng(seed + 81); const C4 = [[-PX * .6, PZ * .5], [PX * .6, PZ * .5], [-PX * .6, -PZ * .5], [PX * .6, -PZ * .5]].filter(c => dBoard(c[0], c[1]) > 2.3 * u);
        POND = C4[0] || null; PLAY = C4[1] || null;
        for (let i = 0; i < 900; i++) { const px = (Rq() * 2 - 1) * PX, pz = (Rq() * 2 - 1) * PZ; x2.fillStyle = i % 5 ? '#ffffff' : '#ffe14a'; x2.beginPath(); x2.arc(px, pz, .035 * u, 0, 6.2832); x2.fill(); }
        for (let i = 0; i < 40; i++) { const px = (Rq() * 2 - 1) * PX, pz = (Rq() * 2 - 1) * PZ, r = (.5 + Rq() * .9) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, 'rgba(40,110,50,.4)'); gr.addColorStop(1, 'rgba(40,110,50,0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); for (let q = 0; q < 14; q++) { x2.fillStyle = 'rgba(236,244,236,.9)'; x2.beginPath(); x2.arc(px + (Rq() - .5) * r, pz + (Rq() - .5) * r, .04 * u, 0, 6.2832); x2.fill(); } }
        // flower borders along the kerb, in drifts of one colour
        { const fc = ['#ff6f9c', '#ffd23f', '#ffffff', '#ff8a5a', '#c9a0ff', '#ff4a4a']; for (const [x0, z0, x1, z1] of [[-PX, -PZ, PX, -PZ], [-PX, PZ, PX, PZ], [-PX, -PZ, -PX, PZ], [PX, -PZ, PX, PZ]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / (1.3 * u)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t, ix = -Math.sign(cx) * (x0 === x1 ? .5 * u : 0), iz = -Math.sign(cz) * (z0 === z1 ? .5 * u : 0); if (Math.abs(x0 === x1 ? cz : cx) < 1.1 * u) continue; x2.fillStyle = '#5a3e28'; x2.beginPath(); x2.ellipse(cx + ix, cz + iz, x0 === x1 ? .3 * u : .55 * u, x0 === x1 ? .55 * u : .3 * u, 0, 0, 6.2832); x2.fill(); const c = fc[(k + (x0 === x1 ? 2 : 0)) % fc.length]; for (let q = 0; q < 26; q++) { x2.fillStyle = q % 6 ? c : '#3f8a34'; x2.beginPath(); x2.arc(cx + ix + (Rq() - .5) * (x0 === x1 ? .5 : .95) * u, cz + iz + (Rq() - .5) * (x0 === x1 ? .95 : .5) * u, (.05 + Rq() * .04) * u, 0, 6.2832); x2.fill(); } } } }
        if (POND) { const [px, pz] = POND, blob2 = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (let q = 0; q <= 40; q++) { const a = q / 40 * 6.2832, w = 1 + Math.sin(a * 2 + 1) * .16 + Math.sin(a * 3) * .08; q ? x2.lineTo(px + Math.cos(a) * r * 1.35 * w, pz + Math.sin(a) * r * w) : x2.moveTo(px + Math.cos(a) * r * 1.35 * w, pz + Math.sin(a) * r * w); } x2.fill(); };
          blob2(1.55 * u, 'rgba(40,90,40,.35)'); blob2(1.42 * u, '#b8b0a0'); blob2(1.3 * u, '#8a8478'); blob2(1.22 * u, '#3f8fb8'); blob2(.95 * u, '#58a8cf'); blob2(.55 * u, '#74bfe0');
          for (let q = 0; q < 16; q++) { const a = Rq() * 6.283, r = Rq() * 1.0 * u, lx = px + Math.cos(a) * r * 1.3, lz = pz + Math.sin(a) * r; x2.fillStyle = q % 4 ? '#4f9a3a' : '#6fbf4a'; x2.beginPath(); x2.moveTo(lx, lz); x2.arc(lx, lz, (.1 + Rq() * .07) * u, .4, 6.0); x2.fill(); if (q % 5 === 0) { x2.fillStyle = '#ffb0d0'; x2.beginPath(); x2.arc(lx, lz, .045 * u, 0, 6.2832); x2.fill(); } }
          x2.strokeStyle = 'rgba(255,255,255,.5)'; x2.lineWidth = .03 * u; for (let q = 0; q < 6; q++) { x2.beginPath(); x2.ellipse(px + (Rq() - .5) * 1.8 * u, pz + (Rq() - .5) * 1.2 * u, (.15 + Rq() * .2) * u, .06 * u, 0, 0, 6.2832); x2.stroke(); } }
        if (PLAY) { const [px, pz] = PLAY; x2.fillStyle = '#a39a88'; x2.beginPath(); x2.ellipse(px, pz, 2.0 * u, 1.45 * u, 0, 0, 6.2832); x2.fill(); x2.fillStyle = '#d98a5a'; x2.beginPath(); x2.ellipse(px, pz, 1.88 * u, 1.33 * u, 0, 0, 6.2832); x2.fill(); x2.fillStyle = '#e8cf9a'; x2.beginPath(); x2.ellipse(px + .9 * u, pz + .35 * u, .7 * u, .5 * u, 0, 0, 6.2832); x2.fill(); x2.strokeStyle = '#fff'; x2.lineWidth = .05 * u; x2.beginPath(); x2.arc(px - .8 * u, pz + .3 * u, .5 * u, 0, 6.2832); x2.stroke(); for (let q = 0; q < 8; q++) { x2.fillStyle = ['#ff6f9c', '#ffd23f', '#58a8cf', '#6fbf4a'][q % 4]; x2.fillRect(px - 1.2 * u + q * .22 * u, pz + .85 * u, .2 * u, .2 * u); } }
        for (let q = 0; q < 5; q++) { const px = (Rq() * 2 - 1) * (PX - 1.5 * u), pz = (Rq() * 2 - 1) * (PZ - 1.5 * u); if (dBoard(px, pz) < 1.8 * u || (POND && Math.hypot(px - POND[0], pz - POND[1]) < 2.4 * u) || (PLAY && Math.hypot(px - PLAY[0], pz - PLAY[1]) < 2.6 * u)) continue; RUGS.push([px, pz]); x2.save(); x2.translate(px, pz); x2.rotate(Rq() * 3); const c = ['#e8323a', '#3a8fe0', '#ff8a1f'][q % 3]; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { x2.fillStyle = (a + b) & 1 ? c : '#fffaf0'; x2.fillRect((a - 2.5) * .2 * u, (b - 2) * .2 * u, .2 * u, .2 * u); } x2.restore(); } }
      // the square the course stands on: brick paving hugging its outline, the shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.5, '#a39a88'); U(tr * 3.25, '#e2d6bc'); x2.save(); x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + tr * 3.25, tz); x2.arc(tx, tz, tr * 3.25, 0, 6.2832); } x2.clip(); x2.strokeStyle = 'rgba(150,130,100,.5)'; x2.lineWidth = .03 * u; for (let k = -60; k <= 60; k++) { x2.beginPath(); x2.moveTo(-40 * u, k * .34 * u); x2.lineTo(40 * u, k * .34 * u); x2.stroke(); for (let q = -50; q <= 50; q++) { x2.beginPath(); x2.moveTo((q + (k & 1) * .5) * .7 * u, k * .34 * u); x2.lineTo((q + (k & 1) * .5) * .7 * u, (k + 1) * .34 * u); x2.stroke(); } } x2.restore();
      for (const [k, a] of [[1.6, .07], [1.42, .09], [1.26, .12], [1.12, .18]]) U(tr * k, `rgba(40,40,50,${a})`);
      // across the near street: a square with a fountain (left), a ball court (right)
      { const fx = -AX * .45, fz = AZ + BLK + 3.2 * u; for (let q = 5; q > 0; q--) { x2.fillStyle = q & 1 ? '#d9cfb8' : '#c4b8a0'; x2.beginPath(); x2.arc(fx, fz, q * .56 * u, 0, 6.2832); x2.fill(); }
        const cx = AX * .5, cz = AZ + BLK + 3.0 * u, cw = 3.2 * u, ch = 1.9 * u; x2.fillStyle = '#3f8a6a'; x2.fillRect(cx - cw - .3 * u, cz - ch - .3 * u, 2 * cw + .6 * u, 2 * ch + .6 * u); x2.fillStyle = '#c96a4a'; x2.fillRect(cx - cw, cz - ch, 2 * cw, 2 * ch); x2.strokeStyle = '#fff'; x2.lineWidth = .06 * u; x2.strokeRect(cx - cw, cz - ch, 2 * cw, 2 * ch); x2.beginPath(); x2.moveTo(cx, cz - ch); x2.lineTo(cx, cz + ch); x2.stroke(); x2.beginPath(); x2.arc(cx, cz, .5 * u, 0, 6.2832); x2.stroke(); for (const sg of [-1, 1]) { x2.beginPath(); x2.arc(cx + sg * cw, cz, 1.2 * u, sg > 0 ? Math.PI / 2 : -Math.PI / 2, sg > 0 ? Math.PI * 1.5 : Math.PI / 2); x2.stroke(); x2.strokeRect(sg > 0 ? cx + cw - .9 * u : cx - cw, cz - .5 * u, .9 * u, 1.0 * u); } } }

    /* --- what stands --- */
    const KT = toyKit(), toyM = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .45, flatShading: true }); LIVE.push(toyM);
    // the buildings: along the far street and the two side streets (never on the camera's side), taller further back; the far skyline
    const BK = []; for (let k = 0; k < 8; k++) BK.push([3 + (k * 7) % 4, 3 + (k * 5) % 3, [4, 6, 8, 5, 10, 7, 12, 9][k], k]);
    const sB = o * 1.75, place = (k, x, z, ry, sc) => { const [bx, bz] = BK[k]; SC.put((Math.abs(x) > AX + 9 * u ? 'sky' : 'bld') + k, x, 0, z, sc || sB, ry, hz(tint(.96 + R() * .08), x, z)); shade(x, z, Math.max(bx, bz) * .5 * (sc || sB) * .75, .38); };
    { const row = (x0, x1, z, ry, back) => { let x = x0; while (x < x1) { const k = (R() * 8) | 0, [bx, bz] = BK[k], wd = (ry ? bz : bx) * .5 * sB, dp = (ry ? bx : bz) * .5 * sB; if (x + wd > x1) break; place(k, back ? x + wd / 2 : z, back ? z - dp / 2 : x + wd / 2, ry); x += wd + (.15 + R() * .5) * u; } };
      row(-AX + BLK, AX - BLK, -AZ - BLK, 0, true); row(-AX - BLK - 30 * u, -AX - BLK, -AZ - BLK, 0, true); row(AX + BLK, AX + BLK + 30 * u, -AZ - BLK, 0, true);
      for (const sg of [-1, 1]) { let z = -AZ + BLK; while (z < AZ * .1) { const k = (R() * 8) | 0, [bx, bz] = BK[k], wd = bx * .5 * sB, dp = bz * .5 * sB; place(k, sg * (AX + BLK + dp / 2), z + wd / 2, sg > 0 ? -Math.PI / 2 : Math.PI / 2); z += wd + (.2 + R() * .5) * u; } }
      for (let i = 0; i < (lo ? 36 : 60); i++) { const a = R() * 6.283, r = rIn + (26 + R() * 150) * u * .8, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > -AZ - 8 * u && Math.abs(x) < AX + 26 * u && z < AZ + 40 * u && r < rIn + 46 * u) continue; const k = (R() * 8) | 0, sc = sB * (1.6 + R() * 2.2 + r / 60); SC.put('sky' + k, x, -.2, z, sc, (R() * 4 | 0) * Math.PI / 2, hz(tint(.9 + R() * .1), x, z), sc * (.8 + R() * 1.4)); } }
    // the streets' furniture: lamps and trees down the pavements, hydrants, a bus stop, lights at the crossings
    for (const sg of [-1, 1]) { for (let t = -AX - 22 * u; t < AX + 22 * u; t += 2.5 * u) { for (const z of [-AZ - SW / 2 - .28 * u, AZ + SW / 2 + .28 * u]) { if (Math.abs(Math.abs(t) - AX) < SW) continue; const far = z < 0; if (sg > 0) put('lamp', t, z, o * 1.25, far ? -Math.PI / 2 : Math.PI / 2, .2 * u); else if (Math.abs(t) < AX + 20 * u) put('ctree', t + .9 * u, z + (far ? -.1 : .1) * u, o * (1.5 + R() * .4), R() * 6, .5 * u); } }
      for (let t = -AZ - 16 * u; t < AZ + 16 * u; t += 2.5 * u) { const x = sg * (AX + SW / 2 + .28 * u); if (Math.abs(Math.abs(t) - AZ) < SW) continue; put('lamp', x, t, o * 1.25, sg > 0 ? Math.PI : 0, .2 * u); put('ctree', x + sg * .1 * u, t + .9 * u, o * (1.5 + R() * .4), R() * 6, .5 * u); } }
    for (const cx of [-AX, AX]) for (const cz of [-AZ, AZ]) put('light', cx + Math.sign(cx) * (SW / 2 + .25 * u), cz + Math.sign(cz) * (SW / 2 + .25 * u), o * 1.5, Math.atan2(-cx, -cz), .2 * u);
    put('stop', AX * .3, -AZ - SW / 2 - .5 * u, o * 1.5, 0, .5 * u); for (const [x, z] of [[-AX * .6, -AZ - SW / 2 - .22 * u], [AX + SW / 2 + .22 * u, AZ * .4], [-AX - SW / 2 - .22 * u, -AZ * .5]]) put('hyd', x, z, o * 1.3, 0, .12 * u);
    // in the park: trees round its edge (low on the camera's side), benches by the paths, a cart at the gate; the fountain over the road
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.cos(a) * (PX - .9 * u) * (1 + (R() - .5) * .1), z = Math.sin(a) * (PZ - .8 * u) * (1 + (R() - .5) * .1); if (dBoard(x, z) < 2.2 * u || (Math.abs(x) < 1.4 * u) || (Math.abs(z) < 1.2 * u) || (z > 0 && Math.abs(x) < HW + 3 * u)) continue; put('ctree2', x, z, o * (1.8 + R() * .8), R() * 6, .55 * u, tint(.92 + R() * .14)); }
    for (const [x, z, ry] of [[1.6 * u, -PZ + 1.2 * u, 1.57], [-1.6 * u, PZ - 1.2 * u, -1.57], [-PX + 1.4 * u, 1.3 * u, 0], [PX - 1.4 * u, -1.3 * u, Math.PI]]) if (dBoard(x, z) > 1.5 * u) put('bench', x, z, o * 1.1, ry, .4 * u);
    put('cart', -PX + .9 * u, -1.5 * u, o * 1.5, .6, .4 * u); put('fount', -AX * .45, AZ + BLK + 3.2 * u, o * 2.0, 0, 1.6 * u, null);
    // low houses beyond the square on the near side, far enough not to stand in the way
    for (let i = 0; i < 9; i++) { const x = -AX - 6 * u + i * 3.4 * u + R() * u, z = AZ + BLK + 9.5 * u + R() * 2 * u; SC.put('sky' + (i % 4), x, 0, z, sB * .9, Math.PI, hz(tint(1), x, z), sB * .45); shade(x, z, 1.4 * u, .3); }
    // (2026-12-05 作り込み) the park's furniture
    { if (POND) { for (let q = 0; q < 4; q++) SC.put('duck', POND[0] + (R() - .5) * 1.8 * u, .02 * u, POND[1] + (R() - .5) * 1.0 * u, o * .7, R() * 6, null); for (let q = 0; q < 3; q++) { const a = 2.2 + q * .9; put('pbench', POND[0] + Math.cos(a) * 2.3 * u, POND[1] + Math.sin(a) * 1.8 * u, o * 1.1, Math.atan2(-Math.cos(a), -Math.sin(a)), .4 * u); } for (let q = 0; q < 7; q++) { const a = q * .9 + .3; put('reedC', POND[0] + Math.cos(a) * 1.7 * u, POND[1] + Math.sin(a) * 1.25 * u, o * (.7 + R() * .4), R() * 6, 0); } }
      if (PLAY) { put('slide', PLAY[0] - .2 * u, PLAY[1] - .5 * u, o * 1.3, .5, .6 * u); put('swing', PLAY[0] - .9 * u, PLAY[1] + .35 * u, o * 1.3, -.4, .5 * u); put('pbench', PLAY[0] + 1.5 * u, PLAY[1] - 1.1 * u, o * 1.1, -2.4, .4 * u); }
      for (const [x, z] of RUGS) { SC.put('basket', x + .3 * u, 0, z + .1 * u, o * .8, R() * 6, null); SC.put('person', x - .25 * u, 0, z, o * .5, R() * 6, col('#ff7aa8').clone(), o * .34); }
      for (const [gx, gz] of [[0, -PZ], [0, PZ], [-PX, 0], [PX, 0]]) for (const sg of [-1, 1]) { const x = gx * .8 + (gz ? sg * 1.0 * u : 0), z = gz * .8 + (gx ? sg * 1.0 * u : 0); if (dBoard(x, z) > 1.4 * u) put('pbench', x, z, o * 1.1, gz ? (sg > 0 ? -1.57 : 1.57) : (sg > 0 ? 3.14 : 0), .4 * u); } }
    // (2026-12-05 ユーザー：背景が寂しい) more of a town: a second, taller rank behind the far street; cars parked at the kerbs; people on the
    // pavements and in the park; stalls under parasols in the square; balloons over the roofs
    { let x = -AX - 26 * u; while (x < AX + 26 * u) { const k = (R() * 8) | 0, [bx] = BK[k], sc = sB * (1.5 + R() * .7), wd = bx * .5 * sc; SC.put('sky' + k, x + wd / 2, 0, -AZ - BLK - 6.2 * u - R() * 1.5 * u, sc, 0, hz(tint(.92 + R() * .1), x, -AZ - 10 * u), sc * (1.2 + R() * .9)); x += wd + (.2 + R() * .6) * u; }
      const PC = ['#e8323a', '#3a6ea8', '#f4f4f4', '#2a2c33', '#4ade80', '#f2c230', '#c9ced6', '#ff8a1f'].map(h => col(h).clone());
      for (let t = -AX - 18 * u; t < AX + 18 * u; t += (1.0 + R() * 1.4) * u) { if (Math.abs(Math.abs(t) - AX) < SW * 1.3 || R() < .25) continue; for (const z of [-AZ - SW / 2 + .2 * u, AZ + SW / 2 - .2 * u]) if (R() < .6) SC.put('pcar', t, .012 * u, z, .56 * u, Math.PI / 2 + (z < 0 ? 0 : Math.PI), PC[(R() * PC.length) | 0]); }
      for (let t = -AZ - 12 * u; t < AZ + 12 * u; t += (1.0 + R() * 1.4) * u) { if (Math.abs(Math.abs(t) - AZ) < SW * 1.3 || R() < .3) continue; for (const x2b of [-AX - SW / 2 + .2 * u, AX + SW / 2 - .2 * u]) if (R() < .55) SC.put('pcar', x2b, .012 * u, t, .56 * u, x2b < 0 ? 0 : Math.PI, PC[(R() * PC.length) | 0]); }
      const PEO = ['#e8323a', '#3a8fe0', '#ffd23f', '#4ade80', '#ff8a1f', '#a66bd6', '#f4f4f4', '#2f7f86', '#ff7aa8'].map(h => col(h).clone());
      for (let i = 0; i < (lo ? 40 : 66); i++) { let x, z; const k = R(); if (k < .5) { const v = R() < .5, sg = R() < .5 ? -1 : 1, t = (R() * 2 - 1) * (v ? AZ + 10 * u : AX + 14 * u), q = sg * ((v ? AX : AZ) + SW / 2 + (.2 + R() * .35) * u) * (R() < .5 ? 1 : 1) - (R() < .5 ? 0 : sg * (SW + .75 * u)); x = v ? q : t; z = v ? t : q; } else if (k < .85) { x = (R() * 2 - 1) * (PX - .6 * u); z = (R() * 2 - 1) * (PZ - .6 * u); if (dBoard(x, z) < 1.4 * u) continue; } else { x = -AX * .45 + (R() - .5) * 5 * u; z = AZ + BLK + 3.2 * u + (R() - .5) * 4 * u; }
        SC.put('person', x, 0, z, o * (.62 + R() * .12), R() * 6.28, PEO[(R() * PEO.length) | 0]); }
      for (let k = 0; k < 6; k++) { const x = -AX * .45 + Math.cos(k * 1.047) * 2.9 * u, z = AZ + BLK + 3.2 * u + Math.sin(k * 1.047) * 2.4 * u; put('stall' + (k % 3), x, z, o * 1.5, -k * 1.047 + Math.PI / 2, .5 * u); }
      for (const [bx, by, bz, sc, c] of [[-AX - 9 * u, 15 * u, -AZ - 18 * u, 3.4, '#e8323a'], [AX + 4 * u, 20 * u, -AZ - 30 * u, 4.2, '#ffd23f'], [AX + 22 * u, 13 * u, -AZ - 8 * u, 3.0, '#3a8fe0'], [-AX * .2, 26 * u, -AZ - 46 * u, 5, '#ff8a1f']]) SC.put('balloon', bx, by, bz, sc * u, R() * 6, col(c).clone()); }
    // the traffic
    { const pts = (() => { const Pp = [], r = 1.2 * u, arc = (cx, cz, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; Pp.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; arc(AX - r, AZ - r, 0); arc(-AX + r, AZ - r, Math.PI / 2); arc(-AX + r, -AZ + r, Math.PI); arc(AX - r, -AZ + r, Math.PI * 1.5); Pp.push(Pp[0]); return spline(Pp, .6 * u); })();
      const cols = ['#f2c230', '#f2c230', '#e8323a', '#3a6ea8', '#f4f4f4', '#2a2c33', '#4ade80', '#f2c230', '#c9ced6'].map(h => col(h).clone()), list = [], nA = lo ? 4 : 6, nB = lo ? 3 : 5;
      for (let i = 0; i < nA + nB; i++) { const fw = i < nA, k = fw ? i : i - nA, bus = (fw && k === 3) || (!fw && k === 1); list.push({ bus, dir: fw ? 1 : -1, f: (k + (fw ? 0 : .4)) / (fw ? nA : nB), col: bus ? col('#3a8fe0').clone() : cols[(i * 4 + 1) % cols.length], sp: 1.7 * u, s: (bus ? .5 : .62) * u }); }
      const drive = ringCars(g, pts, SW * .24, u, list, geo('ty_car', KT.car), geo('ty_bus', KT.bus), toyM); drive(0); ANIM = drive; live = true; }

    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.25); gr.addColorStop(0, `rgba(30,32,40,${aa})`); gr.addColorStop(1, 'rgba(30,32,40,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, lo, height: () => 0, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => out.copy(col('#b9b4aa')).lerp(col('#8f8a80'), fbm(N1, x / 20, z / 20, 2) * .6).lerp(col('#e6ecf0'), sstep(110, 320, Math.hypot(x, z)) * .7) });
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 6 : 10); k++) { const a = k / 10 * 6.283 + R() * .5, r = 180 + R() * 100, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 80 + R() * 40, Math.sin(a) * r); m.scale.set(26 + R() * 20, 9 + R() * 5, 14 + R() * 8); m.rotation.y = R() * 6; g.add(m); } }
    const pbench = () => { const mb = new MB(); for (let k = 0; k < 3; k++) mb.box(.9, .03, .1, 0, .26, -.12 + k * .12, k & 1 ? '#b98e58' : '#a67c4c'); for (let k = 0; k < 2; k++) mb.box(.9, .09, .03, 0, .36 + k * .13, -.2, '#b98e58'); for (const sx of [-.38, .38]) { mb.box(.05, .26, .34, sx, 0, 0, '#3b3f48'); mb.box(.05, .34, .04, sx, .26, -.2, '#3b3f48'); } return mb.geo(); };
    const duck = () => { const mb = new MB(); mb.add(lump(0, 3, .08), mat(0, .1, 0, 0, .14, .1, .2), '#ffffff'); mb.add(new TT.IcosahedronGeometry(.07, 0), mat(0, .24, .14), '#ffffff'); mb.add(new TT.ConeGeometry(.03, .09, 4).rotateX(Math.PI / 2), mat(0, .23, .23), '#ff9a1f'); return mb.geo(); };
    const reedC = () => { const mb = new MB(); for (let k = 0; k < 5; k++) { const a = k * 1.3, c = Math.cos(a) * .08, sn = Math.sin(a) * .08; mb.tri([c - .02, 0, sn], [c + .02, 0, sn], [c * 2.2, .5 + (k % 2) * .16, sn * 2.2], k & 1 ? '#4f9a3a' : '#6fbf4a'); } mb.cyl(.025, .025, .14, 5, .04, .5, .02, '#6a4a30', true); return mb.geo(); };
    const slide = () => { const mb = new MB(); for (const [x, z] of [[-.2, -.5], [.2, -.5], [-.2, -.2], [.2, -.2]]) mb.box(.05, .8, .05, x, 0, z, '#3a8fe0'); mb.box(.5, .05, .4, 0, .8, -.35, '#ffd23f'); for (const sx of [-.22, .22]) mb.box(.04, .3, .4, sx, .85, -.35, '#e8323a'); mb.add(new TT.BoxGeometry(.4, .04, 1.25).translate(0, 0, .62), mat(0, .82, -.15, 0, 1, 1, 1, .62), '#e8323a'); for (const sx of [-.21, .21]) mb.add(new TT.BoxGeometry(.03, .12, 1.25).translate(0, .05, .62), mat(sx, .82, -.15, 0, 1, 1, 1, .62), '#ffd23f'); for (let k = 0; k < 4; k++) mb.box(.4, .03, .04, 0, .16 + k * .17, -.56 - .0, '#c9ced6'); return mb.geo(); };
    const swing = () => { const mb = new MB(); for (const sx of [-.6, .6]) for (const sz of [-1, 1]) mb.add(new TT.BoxGeometry(.05, 1.25, .05).translate(0, .62, 0), mat(sx, 0, sz * .3, 0, 1, 1, 1, -sz * .25), '#4ade80'); mb.add(new TT.BoxGeometry(1.3, .05, .05), mat(0, 1.2, 0), '#4ade80'); for (const x of [-.25, .25]) { for (const dx of [-.09, .09]) mb.box(.012, .85, .012, x + dx, .34, 0, '#c9ced6'); mb.box(.24, .03, .12, x, .32, 0, x < 0 ? '#e8323a' : '#3a8fe0'); } return mb.geo(); };
    const basket = () => { const mb = new MB(); mb.box(.3, .16, .2, 0, 0, 0, '#c9a26a'); mb.box(.32, .02, .22, 0, .16, 0, '#a67c4c'); for (let k = 0; k < 3; k++) mb.add(new TT.IcosahedronGeometry(.05, 0), mat(-.28 + k * .08, .05, .18), ['#ff5a3a', '#ffd23f', '#6fdc3c'][k]); return mb.geo(); };
    const person = () => { const mb = new MB(); mb.cyl(.1, .13, .42, 5, 0, .22, 0, '#ffffff'); mb.box(.17, .24, .09, 0, 0, 0, '#3b3f48'); mb.add(new TT.IcosahedronGeometry(.1, 0), mat(0, .76, 0), (x, y, z, out) => out.copy(col(y > .8 || z < -.05 ? '#4a3626' : '#f1c9a5'))); return mb.geo(); };
    const pcar = () => { const mb = new MB(); mb.box(.86, .2, .42, 0, .07, 0, '#ffffff'); mb.box(.46, .15, .38, -.04, .27, 0, (x, y, z, out) => out.copy(col(y > .4 ? '#ffffff' : '#9fc2de'))); for (const a of [-.26, .26]) mb.box(.16, .15, .46, a, 0, 0, '#25262b'); return mb.geo(); };
    const stallOf = k => () => { const mb = new MB(), c = [['#e8323a', '#fffaf0'], ['#3a8fe0', '#fffaf0'], ['#ffd23f', '#ff8a5a']][k]; mb.box(.9, .34, .5, 0, 0, 0, '#c9a26a'); mb.box(.94, .04, .54, 0, .34, 0, '#f4efe2'); for (let q = 0; q < 6; q++) mb.add(new TT.IcosahedronGeometry(.07, 0), mat(-.3 + (q % 3) * .3, .44, -.1 + (q / 3 | 0) * .2), ['#ff5a3a', '#ffd23f', '#6fdc3c', '#ff8a1f'][(q + k) % 4]); for (const sx of [-.42, .42]) mb.box(.03, .9, .03, sx, 0, -.22, '#8a6a48'); for (let q = 0; q < 6; q++) mb.quad([-.5 + q * .167, .86, .34], [-.5 + (q + 1) * .167, .86, .34], [-.5 + (q + 1) * .167, 1.02, -.3], [-.5 + q * .167, 1.02, -.3], c[q & 1]); return mb.geo(); };
    const balloon = () => { const mb = new MB(); mb.add(new TT.IcosahedronGeometry(1, 2), mat(0, 0, 0, 0, 1, 1.15, 1), (x, y, z, out) => out.copy(col(Math.floor((Math.atan2(z, x) / 6.2832 + .5) * 8) % 2 ? '#ffffff' : '#dddddd')).multiplyScalar(y < -.7 ? .8 : 1)); mb.add(new TT.CylinderGeometry(.42, .2, .5, 8, 1, true), mat(0, -1.25, 0), '#e0e0e0'); mb.box(.34, .28, .34, 0, -1.95, 0, '#a67c4c'); for (const [a, b] of [[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]]) mb.box(.015, .3, .015, a, -1.68, b, '#6a4e34'); return mb.geo(); };
    if (POND) { const ring = []; for (let q = 0; q < 40; q++) { const a = q / 40 * 6.2832, wv = 1 + Math.sin(a * 2 + 1) * .16 + Math.sin(a * 3) * .08; ring.push([POND[0] + Math.cos(a) * 1.22 * u * 1.35 * wv, POND[1] + Math.sin(a) * 1.22 * u * wv]); } pools(g, [ring], () => .03 * u, '#3f9fd0', .72); }
    const D = { pbench: { geo: geo('ctBench', pbench), cast: true }, duck: { geo: geo('ctDuck', duck) }, reedC: { geo: geo('ctReed', reedC), two: true }, slide: { geo: geo('ctSlide', slide), two: true, cast: true }, swing: { geo: geo('ctSwing', swing), cast: true }, basket: { geo: geo('ctBasket', basket) }, person: { geo: geo('ctPerson', person), cast: true }, pcar: { geo: geo('ctPcar', pcar), cast: true }, stall0: { geo: geo('ctStall0', stallOf(0)), two: true }, stall1: { geo: geo('ctStall1', stallOf(1)), two: true }, stall2: { geo: geo('ctStall2', stallOf(2)), two: true }, balloon: { geo: geo('ctBalloon', balloon), two: true }, lamp: { geo: geo('ctLamp', lampPost) }, ctree: { geo: geo('ctTree', cityTree), cast: true }, ctree2: { geo: geo('oakA', () => oak(1, 1)), cast: true }, hyd: { geo: geo('ctHyd', hydrant) }, stop: { geo: geo('ctStop', busStop), two: true }, fount: { geo: geo('ctFount', fountain), two: true }, cart: { geo: geo('ctCart', foodCart), two: true }, bench: { geo: geo('bench', bench) }, light: { geo: geo('ty_light', KT.light) } };
    BK.forEach(([bx, bz, fl, st], k) => { D['bld' + k] = { geo: geo('ctB' + k, () => building(k + 1, bx, bz, fl, st)), two: true, cast: true }; D['sky' + k] = { geo: geo('ctS' + k, () => building(k + 1, bx, bz, fl, st, 1)), two: true }; });
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  /* =====================================================================
     スノーピーク — a village under the peaks: firs heavy with snow, log chalets, a frozen pond, a chair lift, falling snow
     ===================================================================== */
  function fir(seed, detail) {   // tiers of boughs, each with its load of snow
    const mb = new MB(), R = rng(seed), n = detail ? 5 : 3; mb.add(new (T().CylinderGeometry)(.04, .06, .3, 5, 1, true).translate(0, .15, 0), null, '#4a3626');
    for (let k = 0; k < n; k++) { const t = k / n, r = .46 * (1 - t * .78), h = .42 - t * .1, y = .2 + t * .95, sd = detail ? 8 : 6;
      mb.add(new (T().ConeGeometry)(r, h, sd, 1, true).translate(0, h / 2, 0), mat(0, y, 0, R() * 6), (x, yy, z, out) => out.copy(col('#173f2a')).lerp(col('#2f6a44'), clamp((yy - y) / h, 0, 1)));
      mb.add(new (T().ConeGeometry)(r * .8, h * .62, sd, 1, true).translate(0, h * .31, 0), mat((R() - .5) * .03, y + h * .4, (R() - .5) * .03, R() * 6), (x, yy, z, out) => out.copy(col('#cfe0f0')).lerp(col('#ffffff'), clamp((yy - y - h * .4) / (h * .5), 0, 1))); }
    return mb.geo();
  }
  function peakOf(seed) {   // a mountain: rock below, snow above, the line between them ragged
    const mb = new MB(), R = rng(seed), n = 9, L = 4, rad = [], P = (k, i) => { const a = k / n * 6.2832, t = i / L, r = (1 - t) * (1 - t * .25) * rad[(k % n) + (i % 2) * n] + (i === L ? 0 : .02); return [Math.cos(a) * r, t * (1 + (i === L ? 0 : (rad[(k % n)] - 1) * .3)), Math.sin(a) * r]; };
    for (let k = 0; k < n * 2; k++) rad.push(.8 + R() * .45);
    const cf = (x, y, z, out) => { const sn = y > .42 + Math.sin(Math.atan2(z, x) * 4 + seed) * .1; return out.copy(col(sn ? '#f4f8fc' : '#6f7c8c')).multiplyScalar(sn ? .92 + .08 * Math.sin(x * 7 + z * 5) : .85 + .3 * ((Math.sin(x * 11 + y * 17 + z * 13) + 1) / 2)); };
    for (let i = 0; i < L; i++) for (let k = 0; k < n; k++) { const a = P(k, i), b = P(k + 1, i), c = P(k + 1, i + 1), d2 = P(k, i + 1); if (i === L - 1) mb.tri(a, c, b, cf); else { mb.tri(a, d2, b, cf); mb.tri(b, d2, c, cf); } }
    return mb.geo();
  }
  function chalet(seed) {   // logs on a stone footing, a deep roof under snow, a balcony, lit windows, the chimney smoking
    const mb = new MB(), logs = (x, y, z, out) => out.copy(col('#7a4e2c')).lerp(col('#a8703e'), clamp(y / 1.2, 0, 1)).multiplyScalar(Math.sin(y * 42) > 0 ? 1 : .86), warm = '#ffd98a';
    mb.box(2.3, .22, 1.6, 0, 0, 0, grad('#7f7a72', '#b0aaa0', 0, .22)); mb.box(2.2, 1.0, 1.5, 0, .22, 0, logs);
    gableRoof(mb, 2.2, 1.5, .9, 1.22, '#dfeaf4', '#ffffff', logs, 4); mb.box(2.5, .1, .5, 0, 1.2, .62, '#ffffff', 0, .7); mb.box(2.5, .1, .5, 0, 1.2, -.62, '#f1f6fb', 0, -.7);
    mb.push(mat(0, 0, .75)); mb.quad([-.16, .24, .004], [.16, .24, .004], [.16, .8, .004], [-.16, .8, .004], '#4a2e1a'); mb.box(.04, .04, .02, .1, .5, .01, '#ffd23f');
    for (const x of [-.72, .72]) { mb.quad([x - .2, .5, .004], [x + .2, .5, .004], [x + .2, .86, .004], [x - .2, .86, .004], warm); mb.box(.44, .03, .03, x, .66, .01, '#f4efe2'); mb.box(.03, .38, .03, x, .49, .01, '#f4efe2'); mb.box(.5, .05, .1, x, .44, .03, '#ffffff'); for (const s of [-1, 1]) mb.box(.1, .38, .02, x + s * .27, .49, .008, '#2f6a44'); }
    mb.quad([-.14, 1.36, .004], [.14, 1.36, .004], [.14, 1.6, .004], [-.14, 1.6, .004], warm);
    for (let k = 0; k < 8; k++) { const a = k * .785; mb.add(new (T().IcosahedronGeometry)(.035, 0), mat(Math.cos(a) * .09, .64 + Math.sin(a) * .09, .03), '#2f8a44'); } mb.box(.07, .05, .02, 0, .55, .05, '#e8323a');
    for (let k = 0; k < 13; k++) { const x = -1.2 + k * .2; mb.add(new (T().OctahedronGeometry)(.03, 0), mat(x, 1.16 - Math.abs(Math.sin(k * 1.57)) * .04, .14), ['#ff3a3a', '#ffd23f', '#4ade80', '#3a8fe0'][k % 4]); } mb.pop();
    mb.box(1.5, .05, .34, 0, 1.2, .92, '#8a5a34'); for (let k = 0; k <= 6; k++) mb.box(.04, .22, .04, -.72 + k * .24, 1.25, 1.07, '#8a5a34'); mb.box(1.5, .04, .05, 0, 1.47, 1.07, '#ffffff');
    for (const s of [-1, 1]) for (const z of [-.3, .3]) mb.quad([s * 1.104, .5, z - .16 * s], [s * 1.104, .5, z + .16 * s], [s * 1.104, .84, z + .16 * s], [s * 1.104, .84, z - .16 * s], seed & 1 ? warm : '#3b5f80');
    mb.box(.3, .9, .3, .6, 1.5, -.25, grad('#7f7a72', '#b0aaa0', 1.5, 2.4)); mb.box(.36, .08, .36, .6, 2.4, -.25, '#ffffff'); for (let k = 0; k < 3; k++) mb.add(lump(0, k + seed, .2), mat(.62 + k * .12, 2.66 + k * .26, -.25 + k * .05, k, .14 + k * .05), '#eef2f6');
    for (let k = 0; k < 6; k++) mb.add(new (T().CylinderGeometry)(.07, .07, .5, 6).rotateZ(Math.PI / 2), mat(-1.42, .09 + (k / 3 | 0) * .13, -.3 + (k % 3) * .15 + ((k / 3 | 0) & 1) * .07), k & 1 ? '#a8703e' : '#8a5a34'); mb.box(.56, .05, .52, -1.42, .36, -.15, '#ffffff');
    for (const s of [-.08, .08]) mb.box(.05, 1.0, .02, 1.3 + s, .1, .5, s > 0 ? '#e8323a' : '#3a8fe0', 0, -.16); return mb.geo();
  }
  function snowman() { const mb = new MB(), sn = grad('#cfdceb', '#ffffff', 0, 1.4); mb.add(lump(1, 1, .03), mat(0, .38, 0, 0, .42), sn); mb.add(lump(1, 2, .03), mat(0, .92, 0, 0, .3), sn); mb.add(lump(1, 3, .03), mat(0, 1.32, 0, 0, .21), sn);
    mb.add(new (T().ConeGeometry)(.04, .2, 5).rotateX(Math.PI / 2), mat(0, 1.32, .28), '#ff8a1f'); for (const s of [-1, 1]) { mb.add(new (T().OctahedronGeometry)(.03, 0), mat(s * .08, 1.4, .18), '#1d1a18'); mb.add(new (T().CylinderGeometry)(.012, .016, .5, 4).translate(0, .25, 0), mat(s * .26, .95, 0, 0, 1, 1, 1, 0, -s * 1.0), '#5a4030'); }
    mb.cyl(.16, .16, .2, 8, 0, 1.5, 0, '#2a2c33'); mb.cyl(.24, .24, .03, 8, 0, 1.49, 0, '#2a2c33'); mb.cyl(.165, .165, .05, 8, 0, 1.53, 0, '#e8323a', true); mb.cyl(.22, .24, .09, 8, 0, 1.12, 0, '#e8323a', true); mb.box(.09, .3, .04, .14, .86, .2, '#e8323a', 0, 0, .2); for (let k = 0; k < 3; k++) mb.add(new (T().OctahedronGeometry)(.03, 0), mat(0, .78 + k * .14, .29 - k * .012), '#1d1a18'); return mb.geo(); }
  function igloo() { const mb = new MB(), ic = (x, y, z, out) => out.copy(col('#b9d2e8')).lerp(col('#ffffff'), clamp(y / .8, 0, 1)).multiplyScalar(Math.sin(y * 20) > .6 || Math.sin(Math.atan2(z, x) * 9 + Math.floor(y * 6.4)) > .9 ? .9 : 1); const g = new (T().SphereGeometry)(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2); mb.add(g, mat(0, 0, 0, 0, 1, .82, 1), ic);
    mb.add(new (T().CylinderGeometry)(.36, .36, .7, 8, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), mat(0, 0, 1.1), ic); mb.quad([-.24, 0, 1.452], [.24, 0, 1.452], [.2, .26, 1.452], [-.2, .26, 1.452], '#1f2a3a'); return mb.geo(); }
  function liftPylon() { const mb = new MB(), st = '#6f7782'; mb.cyl(.06, .1, 2.6, 6, 0, 0, 0, st); mb.box(1.5, .08, .1, 0, 2.56, 0, st); for (const s of [-1, 1]) { mb.box(.3, .05, .05, s * .7, 2.5, 0, '#3b3f48', Math.PI / 2); for (const d of [-.12, .12]) mb.add(new (T().CylinderGeometry)(.06, .06, .03, 8).rotateZ(Math.PI / 2), mat(s * .7, 2.46, d), '#2a2c33'); } mb.add(lump(0, 3, .2), mat(0, .1, 0, 0, .3, .12, .3), '#ffffff'); return mb.geo(); }
  function liftChair() { const mb = new MB(), st = '#3b3f48'; mb.box(.03, .6, .03, 0, -.6, 0, st); mb.box(.5, .03, .03, 0, -.6, 0, st); mb.box(.5, .04, .2, 0, -.86, .06, '#e8323a'); mb.box(.5, .22, .03, 0, -.84, -.04, '#e8323a'); for (const s of [-1, 1]) mb.box(.03, .28, .03, s * .24, -.86, 0, st); mb.box(.5, .02, .02, 0, -.98, .22, st); return mb.geo(); }
  function snowRock(seed) { const mb = new MB(); mb.add(lump(0, seed, .24), mat(0, .24, 0, 0, 1, .5, .8), grad('#59626e', '#9aa6b4', 0, .5)); mb.add(lump(0, seed + 4, .16), mat(0, .42, 0, 0, .86, .2, .7), '#ffffff'); return mb.geo(); }
  function snowFence() { const mb = new MB(), c = '#7a5a3a'; mb.box(.06, .34, .06, 0, 0, 0, c); mb.box(1, .04, .03, .5, .12, 0, c); mb.box(1, .04, .03, .5, .24, 0, c); mb.box(.1, .04, .1, 0, .34, 0, '#ffffff'); mb.box(.9, .03, .05, .5, .28, 0, '#ffffff'); return mb.geo(); }
  function sled() { const mb = new MB(); for (const s of [-1, 1]) { mb.box(.03, .03, .8, s * .16, 0, 0, '#c9252d'); mb.box(.03, .1, .03, s * .16, .03, .25, '#c9252d'); mb.box(.03, .1, .03, s * .16, .03, -.25, '#c9252d'); } for (let k = 0; k < 4; k++) mb.box(.07, .025, .7, -.13 + k * .087, .13, 0, '#c99a62'); return mb.geo(); }

  // (2026-12-05 ユーザー：サンタのモチーフなどを足してゴージャスに) Christmas at the village
  function xmasTree() {   // the big tree in the square: garlands, baubles, lights, a gold star
    const mb = new MB(), R = rng(12), C = ['#e8323a', '#ffd23f', '#3a8fe0', '#ff7aa8', '#ffffff', '#ff8a1f']; mb.cyl(.09, .12, .4, 6, 0, 0, 0, '#4a3626'); mb.cyl(.3, .34, .16, 8, 0, 0, 0, '#c9252d');
    for (let k = 0; k < 6; k++) { const t = k / 6, r = .78 * (1 - t * .82), h = .56 - t * .12, y = .3 + t * 1.5; mb.add(new (T().ConeGeometry)(r, h, 10, 1, true).translate(0, h / 2, 0), mat(0, y, 0, k), (x, yy, z, out) => out.copy(col('#17502c')).lerp(col('#3f8a4c'), clamp((yy - y) / h, 0, 1)));
      mb.add(new (T().ConeGeometry)(r * .7, h * .5, 10, 1, true).translate(0, h * .25, 0), mat(0, y + h * .5, 0, k), '#f4f9fd'); const n = 9 - k; for (let q = 0; q < n; q++) { const a = q / n * 6.283 + k * .6, rr = r * .86, yy = y + .06; mb.add(new (T().IcosahedronGeometry)(.055, 0), mat(Math.cos(a) * rr, yy, Math.sin(a) * rr), C[(q + k) % C.length]); const a2 = a + 3.14 / n; mb.add(new (T().OctahedronGeometry)(.03, 0), mat(Math.cos(a2) * rr * .96, yy + .1, Math.sin(a2) * rr * .96), '#fff6c8'); } }
    { const y = 2.24, pt = []; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k & 1 ? .07 : .18; pt.push([Math.cos(a) * r, y + Math.sin(a) * r]); } for (let k = 0; k < 10; k++) { const a = pt[k], b = pt[(k + 1) % 10]; mb.tri([0, y, .04], [a[0], a[1], 0], [b[0], b[1], 0], '#ffd23f'); mb.tri([0, y, -.04], [b[0], b[1], 0], [a[0], a[1], 0], '#f2b020'); } }
    for (let k = 0; k < 7; k++) { const a = k * .9, r = .5 + (k % 3) * .16, s2 = .13 + (k % 3) * .04; mb.box(s2 * 1.3, s2, s2 * 1.3, Math.cos(a) * r, 0, Math.sin(a) * r, C[k % 4], a); mb.box(s2 * 1.34, s2 * 1.02, s2 * .3, Math.cos(a) * r, 0, Math.sin(a) * r, '#ffffff', a); mb.add(new (T().OctahedronGeometry)(s2 * .3, 0), mat(Math.cos(a) * r, s2 * 1.1, Math.sin(a) * r), '#ffd23f'); } return mb.geo();
  }
  function sleigh() {   // the sleigh with its sack, two reindeer in harness before it (nose to +z), the driver in red
    const mb = new MB(), red = grad('#b01c24', '#e8323a', .1, .6), gold = '#ffd23f';
    for (const s of [-1, 1]) { mb.box(.04, .04, 1.3, s * .3, 0, -.1, gold); mb.add(new (T().BoxGeometry)(.04, .04, .3).translate(0, 0, .15), mat(s * .3, .02, .55, 0, 1, 1, 1, -.9), gold); mb.box(.03, .14, .03, s * .3, .04, .25, gold); mb.box(.03, .14, .03, s * .3, .04, -.45, gold); }
    mb.box(.7, .32, 1.0, 0, .18, -.15, red); mb.box(.74, .05, 1.04, 0, .5, -.15, gold); mb.box(.7, .36, .08, 0, .5, -.66, red); mb.add(new (T().BoxGeometry)(.7, .3, .08).translate(0, .15, 0), mat(0, .44, .34, 0, 1, 1, 1, .5), red); mb.box(.56, .08, .3, 0, .5, -.2, '#6a3a1c');
    mb.add(lump(1, 5, .1), mat(0, .86, -.42, 0, .3, .36, .26), grad('#7a4e2c', '#c99a62', .5, 1.2)); for (let k = 0; k < 3; k++) mb.box(.14, .14, .14, -.14 + k * .14, 1.12 + (k & 1) * .06, -.4, ['#3a8fe0', '#ffd23f', '#4ade80'][k], k);
    mb.add(lump(0, 7, .05), mat(0, .82, -.02, 0, .2, .24, .18), '#e8323a'); mb.add(new (T().IcosahedronGeometry)(.11, 0), mat(0, 1.14, 0), '#f1c9a5'); mb.add(lump(0, 9, .1), mat(0, 1.08, .08, 0, .1, .1, .06), '#ffffff'); mb.add(new (T().ConeGeometry)(.11, .24, 6).translate(0, .12, 0), mat(0, 1.2, -.02, 0, 1, 1, 1, -.3), '#e8323a'); mb.add(new (T().IcosahedronGeometry)(.04, 0), mat(0, 1.4, -.1), '#ffffff'); mb.cyl(.115, .115, .05, 8, 0, 1.19, 0, '#ffffff', true);
    const deer = (x, z, nose) => { const br = grad('#7a4e2c', '#b98558', .3, .8); mb.add(lump(0, 3, .06), mat(x, .58, z, 0, .16, .17, .3), br); mb.add(lump(0, 4, .06), mat(x, .86, z + .3, 0, .1, .12, .14), br); mb.add(new (T().CylinderGeometry)(.06, .08, .3, 5, 1, true).translate(0, .15, 0), mat(x, .62, z + .2, 0, 1, 1, 1, .6), br); for (const [a, b] of [[-.09, .2], [.09, .2], [-.09, -.2], [.09, -.2]]) mb.cyl(.025, .03, .44, 4, x + a, 0, z + b, '#5a3a22'); mb.add(new (T().IcosahedronGeometry)(.035, 0), mat(x, .84, z + .45), nose ? '#ff2a2a' : '#2a1a12'); mb.add(lump(0, 5, .1), mat(x, .62, z - .3, 0, .05), '#ffffff');
      for (const s of [-1, 1]) { mb.add(new (T().CylinderGeometry)(.012, .016, .24, 4).translate(0, .12, 0), mat(x + s * .05, .95, z + .26, 0, 1, 1, 1, -.2, -s * .5), '#e6d2a8'); mb.add(new (T().CylinderGeometry)(.01, .012, .12, 4).translate(0, .06, 0), mat(x + s * .13, 1.1, z + .23, 0, 1, 1, 1, .5, -s * .2), '#e6d2a8'); } mb.box(.2, .03, .04, x, .7, z + .12, '#e8323a'); mb.add(new (T().OctahedronGeometry)(.025, 0), mat(x, .62, z + .2), gold); };
    deer(-.18, 1.3, false); deer(.18, 1.3, false); deer(0, 2.1, true); for (const s of [-1, 1]) { mb.add(new (T().BoxGeometry)(.012, .012, 1.0), mat(s * .18, .64, .85), '#6a3a1c'); mb.add(new (T().BoxGeometry)(.012, .012, .85), mat(s * .09, .64, 1.7, s * -.2), '#6a3a1c'); } return mb.geo();
  }
  function candyCane() { const mb = new MB(), c = (x, y, z, out) => out.copy(col(Math.sin(y * 26 + x * 20) > 0 ? '#e8323a' : '#ffffff')); mb.add(new (T().CylinderGeometry)(.035, .035, .6, 6, 4, true).translate(0, .3, 0), null, c); for (let k = 0; k < 4; k++) { const a0 = k / 4 * Math.PI, a1 = (k + 1) / 4 * Math.PI; mb.add(new (T().CylinderGeometry)(.035, .035, .12, 6, 1, true).rotateZ(Math.PI / 2 - (a0 + a1) / 2), mat(.1 - Math.cos((a0 + a1) / 2) * .1, .6 + Math.sin((a0 + a1) / 2) * .1, 0), k & 1 ? '#e8323a' : '#ffffff'); } mb.box(.1, .08, .02, 0, .36, .04, '#3f9a4a'); mb.add(new (T().IcosahedronGeometry)(.025, 0), mat(0, .4, .06), '#e8323a'); return mb.geo(); }
  function snow(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 25), N1 = noise2(71), N2 = noise2(83);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#1f6fd4'], [.55, '#4f9eea'], [.8, '#a4cef4'], [.88, '#dcebf8'], [.915, '#f2f7fb'], [1, '#f2f7fb']]);
    const VIL = [-(HW + 7 * u), -HD * .45], POND = [HW + 5.6 * u, HD * .35, 2.3 * u, 1.5 * u], LIFT0 = [HW + 4 * u, -HD - 3.5 * u], LDX = .5, LDZ = -.87;
    const PATH = spline([[VIL[0] + 1.6 * u, VIL[1] + 1.2 * u], [-(HW + 3 * u), HD * .3], [-(HW * .5 + 1.5 * u), HD + 2.2 * u], [HW * .4 + 1 * u, HD + 2.4 * u], [HW + 2.6 * u, HD * .6], [POND[0] - POND[2] - .4 * u, POND[1] + .2 * u]], .6 * u);
    const PISTE = spline([[LIFT0[0] + 2.6 * u, LIFT0[1] + 1 * u], [LIFT0[0] + 7 * u, LIFT0[1] - 9 * u], [LIFT0[0] + 6 * u, LIFT0[1] - 22 * u], [LIFT0[0] + 14 * u, LIFT0[1] - 40 * u]], 1 * u);
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(rIn + .5 * u, rIn + 9 * u, r); let h = e * (fbm(N1, x / (9 * u), z / (9 * u), 3) - .45) * 1.3 * u * (1 - sstep(3.2 * u, 1.2 * u, Math.hypot(x - VIL[0], z - VIL[1]) - 2 * u)) * (1 - sstep(1.4, .9, Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3])));
      h += sstep(rIn + 6 * u, rIn + 60 * u, r) * sstep(.2, -.6, z / (r || 1)) * (8 + fbm(N2, x / 50, z / 50, 3) * 40); h += sstep(rIn + 30 * u, 260, r) * 14; return h; };
    const SC = Scatter(g), AO = [], KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const hz = (c, x, z) => c.lerp(col('#e6f0f8'), sstep(100, 300, Math.hypot(x, z)) * .6), tint = k => new TT.Color(k, k, k), shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .3 : a]);
    const ok = (x, z, r) => dBoard(x, z) > r + .4 * u && segD(x, z, PATH) > .45 * u + r && segD(x, z, PISTE) > 2.2 * u + r && free(x, z, r) && Math.hypot((x - POND[0]) / (POND[2] + r), (z - POND[1]) / (POND[3] + r)) > 1.1;
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const put = (kind, x, z, s, sr, ry, tn) => { SC.put(kind, x, height(x, z) - .02 * s, z, s, ry == null ? R() * 6.28 : ry, hz(tn || tint(.95 + R() * .1), x, z)); if (sr) shade(x, z, sr * s); };
    keep(VIL[0], VIL[1], 3.4 * u); keep(LIFT0[0], LIFT0[1], 1.6 * u);
    // Christmas: the great tree in the square, the sleigh drawn up by the tee, candy canes down the path, lights strung between the houses
    { const tx = -HW * .55, tz = -HD - 2.6 * u; SC.put('xtree', tx, height(tx, tz), tz, o * 2.7, .4, null); shade(tx, tz, 1.6 * u, .36); keep(tx, tz, 2.0 * u);
      let bx = 0, bz = -1e9; for (const t of tiles) if (t[1] > bz) { bz = t[1]; bx = t[0]; } const sx = HW * .5 + .6 * u, sz = -HD - 2.7 * u; SC.put('sleigh', sx, height(sx, sz), sz, o * 1.6, -1.25, null); shade(sx - .6 * u, sz - .3 * u, 1.0 * u, .3); keep(sx, sz, 1.6 * u);
      const mb = new MB(), L = [[VIL[0], VIL[1]], [tx, tz], [VIL[0] - 2.6 * u, VIL[1] - 2.2 * u], [VIL[0], VIL[1]], [VIL[0] + 2.2 * u, VIL[1] - 2.9 * u]], CL = ['#ff3a3a', '#ffd23f', '#4ade80', '#3a8fe0', '#ff7aa8'];
      for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], n = 12; for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = height(x, z) + (i === 0 ? 1.35 + t * .6 : 1.3) * o * 1.5 - Math.sin(t * Math.PI) * .22 * u; mb.add(new TT.OctahedronGeometry(.05 * u, 0), mat(x, y, z), CL[(k + i) % 5]); if (k < n) { const t1 = (k + 1) / n, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1, y1 = height(x1, z1) + (i === 0 ? 1.35 + t1 * .6 : 1.3) * o * 1.5 - Math.sin(t1 * Math.PI) * .22 * u; mb.quad([x, y + .012 * u, z], [x1, y1 + .012 * u, z1], [x1, y1 + .03 * u, z1], [x, y + .03 * u, z], '#2a2c33'); } } }
      const lm = new TT.MeshBasicMaterial({ vertexColors: true, side: TT.DoubleSide }); LIVE.push(lm); g.add(new TT.Mesh(mb.geo(), lm)); }
    // the village: three chalets about a little square
    [[0, 0, .9, 1.5], [-2.6, -2.2, .2, 1.3], [2.2, -2.9, -.4, 1.25]].forEach(([dx, dz, ry, sc], i) => { const x = VIL[0] + dx * u, z = VIL[1] + dz * u; SC.put('chalet' + (i % 2), x, height(x, z) - .04 * u, z, sc * o, ry, null); shade(x, z, 1.4 * sc * o, .34); keep(x, z, 1.7 * u); });
    // the lift: pylons marching up the mountain, the cable over them, chairs on it
    { const P = []; for (let k = 0; k < 9; k++) { const dd = k * 6.5 * u, x = LIFT0[0] + LDX * dd, z = LIFT0[1] + LDZ * dd, y = height(x, z); P.push([x, y, z]); SC.put('pylon', x, y, z, o * 1.5, Math.atan2(LDX, LDZ), hz(tint(1), x, z)); shade(x, z, .3 * u); keep(x, z, 1 * u); }
      const mb = new MB(), top = 2.5 * o * 1.5, px = -LDZ * .7 * o * 1.5, pz = LDX * .7 * o * 1.5; for (let k = 0; k < P.length - 1; k++) for (const sg of [-1, 1]) { const a = P[k], b = P[k + 1], sag = .5 * u, m = [(a[0] + b[0]) / 2 + sg * px, (a[1] + b[1]) / 2 + top - sag, (a[2] + b[2]) / 2 + sg * pz], A = [a[0] + sg * px, a[1] + top, a[2] + sg * pz], B = [b[0] + sg * px, b[1] + top, b[2] + sg * pz], t = .025 * u; for (const [p, q] of [[A, m], [m, B]]) mb.quad([p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], [q[0], q[1] + t, q[2]], [p[0], p[1] + t, p[2]], '#2a2c33');
          for (const f of [.25, .75]) { const yy = a[1] + (b[1] - a[1]) * f + top - sag * (1 - Math.abs(f - .5) * 2) * 1.0 - sag * .0; SC.put('chair', a[0] + (b[0] - a[0]) * f + sg * px, yy, a[2] + (b[2] - a[2]) * f + sg * pz, o * 1.5, Math.atan2(LDX, LDZ) + (sg > 0 ? 0 : Math.PI), hz(tint(1), a[0], a[2])); } }
      const cm = new TT.Mesh(mb.geo(), vegMat(true)); g.add(cm); one(g, 'snLiftHut', () => { const b2 = new MB(); b2.box(1.6, .9, 1.2, 0, 0, 0, (x, y, z, out) => out.copy(col('#7a4e2c')).multiplyScalar(Math.sin(y * 40) > 0 ? 1 : .86)); b2.box(1.9, .16, 1.5, 0, .9, 0, '#ffffff'); b2.quad([-.4, .3, .604], [.4, .3, .604], [.4, .7, .604], [-.4, .7, .604], '#ffd98a'); b2.box(.4, .3, .04, 0, 1.06, .7, '#e8323a'); return b2.geo(); }, LIFT0[0] - 1.5 * u, height(LIFT0[0] - 1.5 * u, LIFT0[1]), LIFT0[1] + .4 * u, o * 1.2, .5); shade(LIFT0[0] - 1.5 * u, LIFT0[1] + .4 * u, 1 * u); }
    // the firs: clumps round the board (low on the camera's side), woods on the slopes
    for (let i = 0; i < (lo ? 26 : 40); i++) { const a = i / 40 * 6.283 + R() * .3, r = Math.hypot(HW, HD) * (.75 + R() * .5) + (1.2 + R() * 5) * u, cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (!ok(cx, cz, .6 * u)) continue; keep(cx, cz, 1.2 * u);
      if (behind(cx, cz)) { put(R() < .5 ? 'rockS' : 'firL', cx, cz, (R() < .5 ? .7 : .9) * o, .5); continue; }
      put('firA', cx, cz, (2.2 + R() * 1.2) * o, .32); for (let q = 0; q < 2 + (R() * 3 | 0); q++) { const b = R() * 6.28, dd = (.6 + R() * .8) * u, x = cx + Math.cos(b) * dd, z = cz + Math.sin(b) * dd; if (ok(x, z, .2 * u)) put(R() < .7 ? 'firL' : 'rockS', x, z, (1.2 + R() * 1.0) * o, .32); } }
    for (let i = 0; i < (lo ? 200 : 330); i++) { const a = R() * 6.283, r = rIn + (8 + Math.pow(R(), 1.2) * 150) * u * .8, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .5 * u) || behind(x, z) || fbm(N2, x / 26, z / 26, 2) < .45 || height(x, z) > 46) continue; put('firL', x, z, (2 + R() * 1.6) * o * (1 + r / 120), .3); }
    // snowmen by the tee and the village, an igloo, a sled, the fence along the path
    { let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; } put('snowman', tx - 2.0 * u, tz + .6 * u, o * 1.0, .4, .5); put('sled', tx + 2.0 * u, tz + .9 * u, o * 1.1, .3, -.6); put('snowman', VIL[0] + 1.7 * u, VIL[1] + 1.9 * u, o * 1.15, .4, 1.0); put('igloo', -(HW + 3.4 * u), HD + 4.2 * u, o * 1.3, .9, -.7); keep(-(HW + 3.4 * u), HD + 4.2 * u, 1.6 * u); }
    for (let i = 1; i + 2 < PATH.length; i += 2) { const [x, z] = PATH[i], [x1, z1] = PATH[i + 2], dx = x1 - x, dz = z1 - z, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, sg = (x + nx) ** 2 + (z + nz) ** 2 > x * x + z * z ? 1 : -1, fx = x + nx * sg * .5 * u, fz = z + nz * sg * .5 * u; if (dBoard(fx, fz) > .8 * u && Math.hypot(fx - VIL[0], fz - VIL[1]) > 2.4 * u) { SC.put('sfence', fx, height(fx, fz), fz, L, -Math.atan2(dz, dx), null, o); SC.put('cane', x - nx * sg * .5 * u, height(x, z), z - nz * sg * .5 * u, o * 1.3, R() * 6, null); } }
    for (let i = 0; i < (lo ? 30 : 60); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.3 + R() * 2.2), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .35 * u || segD(x, z, PATH) < .5 * u) continue; put('rockS', x, z, (.25 + R() * .3) * o, .5); }

    // (2026-12-05 作り込み) the near snow furnished, low: bushes bowed under their caps, a snow fort with its flag and a heap of snowballs,
    // a family of small snowmen, skis stuck upright, lanterns down the path, parcels left by the sleigh
    const BALLS = [];
    for (let i = 0; i < (lo ? 40 : 80); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (2.6 + R() * R() * 10), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (!ok(x, z, .3 * u)) continue; put('sbush', x, z, (.6 + R() * .7) * o, .5); }
    { let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; }
      for (const [fx, fz] of [[HW + 2.4 * u, HD * .25], [-(HW + 2.6 * u), HD * .2], [HW + 2.6 * u, -HD * .3], [tx + 3.6 * u, tz - .6 * u]]) if (ok(fx, fz, 1.0 * u)) { SC.put('fort', fx, height(fx, fz), fz, o * 1.5, -.5, null); shade(fx, fz, 1.2 * u, .3); keep(fx, fz, 1.5 * u); for (const [dx, dz, sc] of [[-1.3, .5, .62], [-1.75, .1, .45], [-1.0, 1.0, .36]]) { put('snowman', fx + dx * u, fz + dz * u, o * sc, .45, .6 + dx); BALLS.push([fx + dx * u, fz + dz * u]); } break; }
      BALLS.push([tx - 2.0 * u, tz + .6 * u]); put('skis', -(HW + 1.5 * u), HD * .55, o * 1.1, .2, .3); put('gifts', HW + 1.3 * u, HD * .7, o * .9, .4, .8); }
    for (let i = 2; i + 1 < PATH.length; i += 5) { const [x, z] = PATH[i], [x1, z1] = PATH[i + 1], dx = x1 - x, dz = z1 - z, L = Math.hypot(dx, dz) || 1, lx = x + dz / L * .62 * u, lz = z - dx / L * .62 * u; if (dBoard(lx, lz) > .7 * u && free(lx, lz, .2 * u)) put('lantern', lx, lz, o * 1.0, .2, 0, tint(1)); }

    /* --- the picture of the ground: snow, and what has been written on it --- */
    const RN = rIn + 30 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), BASE = '#eef4fa';
    x2.fillStyle = BASE; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 39);
      for (let i = 0; i < 700; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.6 + Rp() * Rp() * 5) * u, t = Rp() < .55 ? 'rgba(150,185,225,' : 'rgba(255,255,255,', gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.14 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // drifts: long soft crescents of blue shade the wind has cut
      for (let i = 0; i < 300; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, L = (1 + Rp() * 3) * u; x2.strokeStyle = `rgba(140,175,215,${.1 + Rp() * .14})`; x2.lineWidth = (.1 + Rp() * .25) * u; x2.beginPath(); x2.moveTo(px, pz); x2.quadraticCurveTo(px + L * .5, pz + (Rp() - .3) * .8 * u, px + L, pz + (Rp() - .5) * .3 * u); x2.stroke(); }
      // the piste: groomed corduroy, its edge poles' shadow; ski tracks curling down it
      pathOf(x2, PISTE); x2.strokeStyle = 'rgba(160,190,225,.35)'; x2.lineWidth = 4.6 * u; x2.stroke(); pathOf(x2, PISTE); x2.strokeStyle = '#f8fbfe'; x2.lineWidth = 4.1 * u; x2.stroke();
      for (let k = -9; k <= 9; k++) { x2.beginPath(); PISTE.forEach((p, i) => { const q = PISTE[Math.min(PISTE.length - 1, i + 1)], pp = PISTE[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * k * .21 * u, z = p[1] + dx / L * k * .21 * u; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.strokeStyle = 'rgba(170,198,230,.5)'; x2.lineWidth = .05 * u; x2.stroke(); }
      for (let k = 0; k < 5; k++) { x2.beginPath(); PISTE.forEach((p, i) => { const q = PISTE[Math.min(PISTE.length - 1, i + 1)], pp = PISTE[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, off = Math.sin(i * .55 + k * 1.9) * (1.1 + k * .12) * u, x = p[0] - dz / L * off, z = p[1] + dx / L * off; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.strokeStyle = 'rgba(120,160,210,.55)'; x2.lineWidth = .07 * u; x2.stroke(); }
      // the path trodden between village, tee and pond: packed snow, boot prints along it
      pathOf(x2, PATH); x2.strokeStyle = 'rgba(150,180,215,.5)'; x2.lineWidth = .95 * u; x2.stroke(); pathOf(x2, PATH); x2.strokeStyle = '#dfe9f3'; x2.lineWidth = .7 * u; x2.stroke();
      PATH.forEach((p, i) => { if (!i) return; const q = PATH[i - 1], a = Math.atan2(p[1] - q[1], p[0] - q[0]); for (const sg of [-1, 1]) { x2.save(); x2.translate(p[0] - Math.sin(a) * sg * .1 * u + (sg > 0 ? Math.cos(a) * .2 * u : 0), p[1] + Math.cos(a) * sg * .1 * u + (sg > 0 ? Math.sin(a) * .2 * u : 0)); x2.rotate(a); x2.fillStyle = 'rgba(120,155,200,.6)'; x2.beginPath(); x2.ellipse(0, 0, .09 * u, .045 * u, 0, 0, 6.2832); x2.fill(); x2.restore(); } });
      // the pond: a bank of blue shade, the ice, skaters' loops scored in it, a crack, snow swept off in a rink
      x2.beginPath(); x2.ellipse(POND[0], POND[1], POND[2] + .4 * u, POND[3] + .4 * u, 0, 0, 6.2832); x2.fillStyle = 'rgba(130,170,215,.5)'; x2.fill();
      { const gr = x2.createRadialGradient(POND[0] - POND[2] * .3, POND[1] - POND[3] * .3, 0, POND[0], POND[1], POND[2]); gr.addColorStop(0, '#d9f1fb'); gr.addColorStop(.6, '#a9d8ee'); gr.addColorStop(1, '#7fbcdc'); x2.beginPath(); x2.ellipse(POND[0], POND[1], POND[2], POND[3], 0, 0, 6.2832); x2.fillStyle = gr; x2.fill(); x2.save(); x2.clip();
        x2.strokeStyle = 'rgba(255,255,255,.75)'; x2.lineWidth = .035 * u; for (let k = 0; k < 16; k++) { const cx = POND[0] + (Rp() - .5) * POND[2] * 1.3, cz = POND[1] + (Rp() - .5) * POND[3] * 1.3, rr = (.3 + Rp() * .7) * u; x2.beginPath(); x2.ellipse(cx, cz, rr, rr * (.5 + Rp() * .5), Rp() * 3, Rp() * 3, Rp() * 3 + 2 + Rp() * 3); x2.stroke(); }
        x2.strokeStyle = 'rgba(60,110,160,.5)'; x2.lineWidth = .03 * u; x2.beginPath(); let qx = POND[0] - POND[2] * .6, qz = POND[1] + POND[3] * .2; x2.moveTo(qx, qz); for (let k = 0; k < 9; k++) { qx += (.2 + Rp() * .3) * u; qz += (Rp() - .5) * .4 * u; x2.lineTo(qx, qz); } x2.stroke();
        for (let k = 0; k < 9; k++) { const cx = POND[0] + (Rp() - .5) * POND[2] * 1.8, cz = POND[1] + (Rp() - .5) * POND[3] * 1.8, gr2 = x2.createRadialGradient(cx, cz, 0, cx, cz, .7 * u); gr2.addColorStop(0, 'rgba(255,255,255,.7)'); gr2.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr2; x2.fillRect(cx - u, cz - u, 2 * u, 2 * u); } x2.restore(); }
      // the village square: swept flags showing through
      { const gr = x2.createRadialGradient(VIL[0], VIL[1] + 1.2 * u, .3 * u, VIL[0], VIL[1] + 1.2 * u, 2.6 * u); gr.addColorStop(0, 'rgba(176,170,160,.8)'); gr.addColorStop(.6, 'rgba(200,205,212,.5)'); gr.addColorStop(1, 'rgba(220,230,240,0)'); x2.fillStyle = gr; x2.fillRect(VIL[0] - 3 * u, VIL[1] - 2 * u, 6 * u, 6 * u); }
      // (2026-12-05 ユーザー：グリーンヒルズの水準まで作り込む) the snow written on, as the links' grass is mown: wind-cut crescents with a
      // crisp lit edge, a hare's and a fox's line of prints wandering off, sled runs in pairs, snow angels, the furrow a rolled snowball
      // left, glints where the sun catches the crust
      { const Rq = rng(seed + 91), near = () => { const a = Rq() * 6.283, r = rIn * .5 + Math.pow(Rq(), 1.3) * 17 * u; return [Math.cos(a) * r, Math.sin(a) * r]; };
        for (let i = 0; i < 150; i++) { const [px, pz] = near(), L = (.8 + Rq() * 2.2) * u, a = .45 + (Rq() - .5) * .3; x2.save(); x2.translate(px, pz); x2.rotate(a); const gr = x2.createLinearGradient(0, -.1 * u, 0, .5 * u); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.18, 'rgba(120,160,210,.42)'); gr.addColorStop(1, 'rgba(120,160,210,0)'); x2.fillStyle = gr; x2.beginPath(); x2.moveTo(-L, 0); x2.quadraticCurveTo(0, -.34 * u, L, 0); x2.quadraticCurveTo(0, .5 * u, -L, 0); x2.fill(); x2.restore(); }
        for (let t = 0; t < 7; t++) { let [px, pz] = near(), a = Rq() * 6.283; const fox = t % 2; for (let k = 0; k < 46; k++) { a += (Rq() - .5) * .5; px += Math.cos(a) * (fox ? .3 : .42) * u; pz += Math.sin(a) * (fox ? .3 : .42) * u; if (dBoard(px, pz) < .7 * u) { a += 1.2; continue; } x2.fillStyle = 'rgba(96,136,190,.75)'; if (fox) { x2.beginPath(); x2.ellipse(px + Math.sin(a) * (k & 1 ? .04 : -.04) * u, pz - Math.cos(a) * (k & 1 ? .04 : -.04) * u, .05 * u, .035 * u, a, 0, 6.2832); x2.fill(); } else for (const [f, sd, r] of [[0, -.06, .035], [0, .06, .035], [-.14, 0, .028], [-.22, .02, .028]]) { x2.beginPath(); x2.arc(px + Math.cos(a) * f * u - Math.sin(a) * sd * u, pz + Math.sin(a) * f * u + Math.cos(a) * sd * u, r * u, 0, 6.2832); x2.fill(); } } }
        for (let t = 0; t < 5; t++) { let [px, pz] = near(), a = Rq() * 6.283; const A = [[], []]; for (let k = 0; k < 26; k++) { a += (Rq() - .5) * .25; px += Math.cos(a) * .5 * u; pz += Math.sin(a) * .5 * u; if (dBoard(px, pz) < 1.0 * u) break; for (const sg of [0, 1]) A[sg].push([px - Math.sin(a) * (sg ? .16 : -.16) * u, pz + Math.cos(a) * (sg ? .16 : -.16) * u]); } for (const L of A) if (L.length > 3) { pathOf(x2, L); x2.strokeStyle = 'rgba(110,150,205,.6)'; x2.lineWidth = .07 * u; x2.stroke(); pathOf(x2, L); x2.strokeStyle = 'rgba(255,255,255,.7)'; x2.lineWidth = .025 * u; x2.stroke(); } }
        for (let t = 0; t < 4; t++) { const [px, pz] = near(); if (dBoard(px, pz) < 1.3 * u) continue; x2.save(); x2.translate(px, pz); x2.rotate(Rq() * 6); x2.fillStyle = 'rgba(120,160,212,.55)'; for (const sg of [-1, 1]) { x2.beginPath(); x2.moveTo(0, -.1 * u); x2.arc(0, -.1 * u, .42 * u, sg > 0 ? -.9 : Math.PI - .4, sg > 0 ? .4 : Math.PI + .9); x2.fill(); x2.beginPath(); x2.moveTo(0, .2 * u); x2.arc(0, .2 * u, .46 * u, sg > 0 ? .9 : Math.PI - 1.4, sg > 0 ? 1.4 : Math.PI - .9); x2.fill(); } x2.beginPath(); x2.ellipse(0, .05 * u, .12 * u, .3 * u, 0, 0, 6.2832); x2.fill(); x2.beginPath(); x2.arc(0, -.36 * u, .11 * u, 0, 6.2832); x2.fill(); x2.restore(); }
        for (const [bx, bz] of BALLS) { let px = bx, pz = bz, a = Rq() * 6.283; const L = [[px, pz]]; for (let k = 0; k < 16; k++) { a += (Rq() - .5) * .7; px += Math.cos(a) * .4 * u; pz += Math.sin(a) * .4 * u; if (dBoard(px, pz) < .8 * u) break; L.push([px, pz]); } pathOf(x2, L); x2.strokeStyle = 'rgba(120,158,208,.55)'; x2.lineWidth = .34 * u; x2.stroke(); pathOf(x2, L); x2.strokeStyle = 'rgba(214,228,242,.9)'; x2.lineWidth = .22 * u; x2.stroke(); }
        for (let i = 0; i < 2200; i++) { const [px, pz] = near(), r = (.02 + Rq() * .03) * u; x2.fillStyle = i % 4 ? 'rgba(255,255,255,.95)' : 'rgba(170,215,255,.9)'; x2.fillRect(px - r, pz - r * .3, 2 * r, r * .6); x2.fillRect(px - r * .3, pz - r, r * .6, 2 * r); } }
      // the board's own apron: snow shovelled back from it — a trodden ring, the bank thrown up round that, the blue shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.9, 'rgba(140,175,215,.35)'); U(tr * 3.6, '#ffffff'); U(tr * 3.0, 'rgba(150,182,220,.5)'); U(tr * 2.85, '#dde8f3');
      for (let i = 0; i < 260; i++) { const tl = tiles[(Rp() * tiles.length) | 0], a = Rp() * 6.283, dd = tr * (1.2 + Rp() * 1.6), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .1 * u) continue; x2.fillStyle = Rp() < .5 ? 'rgba(125,160,205,.45)' : 'rgba(255,255,255,.7)'; x2.beginPath(); x2.ellipse(x, z, .09 * u, .045 * u, Rp() * 3, 0, 6.2832); x2.fill(); }
      for (const [k, a] of [[1.6, .08], [1.42, .1], [1.26, .13], [1.12, .2]]) U(tr * k, `rgba(70,110,170,${a})`); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.3); gr.addColorStop(0, `rgba(80,120,180,${aa})`); gr.addColorStop(1, 'rgba(80,120,180,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, height, lo, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => out.copy(col(BASE)).lerp(col('#c4d8ec'), fbm(N1, x / (9 * u), z / (9 * u), 2) * .6).lerp(col('#8fa2b8'), sstep(30, 60, y) * sstep(.5, .7, fbm(N2, x / 14, z / 14, 2)) * .7).lerp(col('#e6f0f8'), sstep(110, 320, Math.hypot(x, z)) * .6) });
    // the peaks beyond, the clouds, the snow coming down
    for (let i = 0; i < (lo ? 16 : 26); i++) { const a = i / 26 * 6.283 + R() * .2, r = 200 + R() * 90, x = Math.cos(a) * r, z = Math.sin(a) * r, sc = 50 + R() * 50; SC.put('peak' + (i % 3), x, -4, z, sc, R() * 6.28, hz(tint(1), x, z).lerp(col('#dfeaf5'), .35), sc * (1.0 + R() * .9)); }
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 5 : 8); k++) { const a = k / 8 * 6.283 + R() * .5, r = 170 + R() * 90, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 95 + R() * 40, Math.sin(a) * r); m.scale.set(26 + R() * 20, 9 + R() * 5, 14 + R() * 8); m.rotation.y = R() * 6; g.add(m); } }
    // falling snow (2026-12-05 ユーザー：雪が降っている演出も欲しい — the first try was too small and white-on-white to see): soft round flakes in
    // two layers, a fine far fall and big slow flakes near the eye, each with a faint blue rim so they read against the snow too
    if (TT.Points && TT.PointsMaterial) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.95)'); gr.addColorStop(.7, 'rgba(170,196,226,.5)'); gr.addColorStop(1, 'rgba(150,180,215,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); const ft = new TT.CanvasTexture(cv); LIVE.push(ft);
      const mk = (n, SX, SY, size, op, sp, sway) => { const p = new Float32Array(n * 3), b = []; for (let i = 0; i < n; i++) b.push([(R() * 2 - 1) * SX, R() * SY, (R() * 2 - 1) * SX, .6 + R() * .8, R() * 6.28]);
        const pg = new TT.BufferGeometry(); pg.setAttribute('position', new TT.BufferAttribute(p, 3)); const pm = new TT.PointsMaterial({ color: 0xffffff, map: ft, size, sizeAttenuation: true, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false }); LIVE.push(pm); const pts = new TT.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 5; g.add(pts);
        return t => { for (let i = 0; i < n; i++) { const q = b[i], y = SY - ((t * q[3] * sp * u + q[1]) % SY); p[i * 3] = q[0] + Math.sin(t * .8 + q[4]) * sway * u + (SY - y) * .12; p[i * 3 + 1] = y; p[i * 3 + 2] = q[2] + Math.cos(t * .6 + q[4]) * sway * u; } pg.attributes.position.needsUpdate = true; }; };
      const f1 = mk(lo ? 700 : 1500, rIn + 7 * u, 12 * u, .2 * u, .95, 1.5, .3), f2 = mk(lo ? 110 : 240, rIn + 3 * u, 13 * u, .4 * u, .8, 2.0, .55), fall = t => { f1(t); f2(t); }; fall(0); ANIM = fall; live = true; }
    const sbush = () => { const mb = new MB(); for (let k = 0; k < 6; k++) { const a = k * 1.05; mb.add(new TT.CylinderGeometry(.008, .02, .4, 4).translate(0, .2, 0), mat(0, 0, 0, a, 1, 1, 1, .5), '#4a3626'); } mb.add(lump(1, 3, .25), mat(0, .2, 0, 0, .3, .14, .3), (x, y, z, out) => out.copy(col('#3f6a48')).lerp(col('#f6fafd'), sstep(.15, .22, y))); mb.add(lump(0, 5, .2), mat(.14, .12, .12, 0, .16, .08, .16), '#f6fafd'); return mb.geo(); };
    const fort = () => { const mb = new MB(), sn = (x, y, z, out) => out.copy(col('#c8dcf0')).lerp(col('#ffffff'), clamp(y / .5, 0, 1)); for (let k = 0; k < 9; k++) { const a = -2.2 + k * .5, r = .9; for (let h = 0; h < 2; h++) { if (h && (k % 2)) continue; mb.box(.42, .24, .26, Math.cos(a + h * .0) * r, h * .24, Math.sin(a) * r, sn, -a + 1.57); } }
      mb.box(.03, 1.1, .03, 0, 0, -.85, '#6a4a30'); mb.tri([0, 1.1, -.85], [0, .86, -.85], [.34, .98, -.85], '#e8323a'); mb.tri([0, .86, -.85], [0, 1.1, -.85], [.34, .98, -.85], '#c9252d'); for (let k = 0; k < 7; k++) mb.add(new TT.IcosahedronGeometry(.08, 0), mat(.1 + (k % 3) * .15, .07 + (k > 5 ? .26 : k > 2 ? .13 : 0), .1 + (k % 2) * .13 + (k > 2 ? .06 : 0)), '#ffffff'); return mb.geo(); };
    const skis = () => { const mb = new MB(); for (const [x, c, rz] of [[-.07, '#e8323a', .06], [.07, '#e8323a', -.05]]) { mb.add(new TT.BoxGeometry(.07, 1.2, .015).translate(0, .6, 0), mat(x, 0, 0, 0, 1, 1, 1, -.08, rz), c); mb.add(new TT.BoxGeometry(.07, .12, .015).translate(0, .06, 0), mat(x + rz * -1.2, 1.19, -.095, 0, 1, 1, 1, -.7, rz), '#ffffff'); } for (const x of [-.26, .28]) { mb.add(new TT.CylinderGeometry(.01, .01, .95, 4).translate(0, .47, 0), mat(x, 0, .05, 0, 1, 1, 1, .1, x * .3), '#3b3f48'); mb.add(new TT.CylinderGeometry(.05, .05, .01, 6), mat(x, .12, .06), '#ffd23f'); } mb.add(lump(0, 4, .2), mat(0, .04, 0, 0, .3, .07, .2), '#f6fafd'); return mb.geo(); };
    const gifts = () => { const mb = new MB(), C = ['#e8323a', '#3a8fe0', '#4ade80', '#ffd23f', '#a66bd6']; for (let k = 0; k < 5; k++) { const a = k * 1.3, r = k ? .28 : 0, s2 = .2 + (k % 3) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r; mb.box(s2 * 1.2, s2, s2 * 1.2, x, 0, z, C[k], a); mb.box(s2 * 1.24, s2 * 1.02, s2 * .26, x, 0, z, '#ffffff', a); mb.box(s2 * .26, s2 * 1.02, s2 * 1.24, x, 0, z, '#ffffff', a); mb.add(new TT.OctahedronGeometry(s2 * .26, 0), mat(x, s2 * 1.1, z), '#ffd23f'); } return mb.geo(); };
    const lanternS = () => { const mb = new MB(); mb.box(.05, .7, .05, 0, 0, 0, '#3b3f48'); mb.box(.2, .03, .2, 0, .7, 0, '#3b3f48'); mb.box(.15, .2, .15, 0, .73, 0, '#ffd98a'); mb.add(new TT.ConeGeometry(.16, .12, 4).rotateY(.785).translate(0, .06, 0), mat(0, .93, 0), '#2a2c33'); mb.add(new TT.ConeGeometry(.17, .07, 4).rotateY(.785).translate(0, .035, 0), mat(0, 1.0, 0), '#f6fafd'); return mb.geo(); };
    const D = { firA: { geo: geo('snFirA', () => fir(1, 1)), cast: true }, firL: { geo: geo('snFirL', () => fir(2, 0)), cast: true }, snowman: { geo: geo('snMan', snowman), cast: true }, igloo: { geo: geo('snIgloo', igloo), two: true }, pylon: { geo: geo('snPylon', liftPylon) }, chair: { geo: geo('snChair', liftChair), two: true }, rockS: { geo: geo('snRock', () => snowRock(1)) }, sfence: { geo: geo('snFence', snowFence) }, sled: { geo: geo('snSled', sled) }, sbush: { geo: geo('snBush', sbush), cast: true }, fort: { geo: geo('snFort', fort), cast: true }, skis: { geo: geo('snSkis', skis), cast: true }, gifts: { geo: geo('snGifts', gifts), cast: true }, lantern: { geo: geo('snLantern', lanternS), cast: true }, xtree: { geo: geo('snXtree', xmasTree), cast: true }, sleigh: { geo: geo('snSleigh', sleigh), two: true, cast: true }, cane: { geo: geo('snCane', candyCane), cast: true },
      chalet0: { geo: geo('snCh0', () => chalet(0)), two: true, cast: true }, chalet1: { geo: geo('snCh1', () => chalet(1)), two: true, cast: true }, peak0: { geo: geo('snPk0', () => peakOf(1)), two: true }, peak1: { geo: geo('snPk1', () => peakOf(2)), two: true }, peak2: { geo: geo('snPk2', () => peakOf(3)), two: true } };
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  /* =====================================================================
     ジャングル — rain forest over old stones: a stepped temple, idols, a river and its falls, a rope bridge
     ===================================================================== */
  function kapok(seed, detail) {   // a forest giant: buttressed foot, a long bare trunk, a broad crown, lianas hanging from it
    const mb = new MB(), R = rng(seed), bark = grad('#5a4634', '#9a8468', 0, 1.6), leaf = grad('#1d5a2a', '#62b04a', 1.2, 2.3), leaf2 = grad('#236a30', '#86c858', 1.3, 2.2), lean = (R() - .5) * .2;
    mb.add(new (T().CylinderGeometry)(.075, .12, 1.6, detail ? 7 : 5, 1, true).translate(0, .8, 0), mat(0, 0, 0, 0, 1, 1, 1, 0, lean * .3), bark);
    if (detail) for (let k = 0; k < 5; k++) { const a = k * 1.257 + R() * .3; mb.tri([Math.cos(a) * .1, .5, Math.sin(a) * .1], [Math.cos(a) * .42, 0, Math.sin(a) * .42], [Math.cos(a + .25) * .12, 0, Math.sin(a + .25) * .12], '#6a543e'); mb.tri([Math.cos(a) * .1, .5, Math.sin(a) * .1], [Math.cos(a - .25) * .12, 0, Math.sin(a - .25) * .12], [Math.cos(a) * .42, 0, Math.sin(a) * .42], '#4f3e2e'); }
    const tx = -lean * .5, L = [[0, 1.85, 0, .62, .3], [.5, 1.7, .15, .42, .24], [-.48, 1.74, -.18, .44, .24], [.1, 1.72, .5, .38, .22], [-.1, 1.7, -.5, .38, .22], [0, 2.08, 0, .36, .2]];
    L.slice(0, detail ? 6 : 3).forEach(([x, y, z, r, ry], i) => mb.add(lump(detail && !i ? 1 : 0, seed + i * 5, .13), mat(x + tx, y, z, R() * 6, r * (detail ? 1 : 1.2), ry * (detail ? 1 : 1.2), r * (detail ? 1 : 1.2)), i & 1 ? leaf2 : leaf));
    if (detail) for (let k = 0; k < 6; k++) { const a = R() * 6.28, rr = .25 + R() * .35, x = tx + Math.cos(a) * rr, z = Math.sin(a) * rr, len = .5 + R() * .7; mb.quad([x - .012, 1.7, z], [x + .012, 1.7, z], [x + .012 + (R() - .5) * .1, 1.7 - len, z], [x - .012 + (R() - .5) * .1, 1.7 - len, z], '#3f7a34'); }
    return mb.geo();
  }
  function banana(seed) { const mb = new MB(), R = rng(seed); mb.add(new (T().CylinderGeometry)(.05, .07, .5, 6, 1, true).translate(0, .25, 0), null, grad('#6f8a3a', '#a8c060', 0, .5));
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + R() * .4, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, len = .55 + R() * .2, rise = .5 + (k % 3) * .12, g1 = k & 1 ? '#3f9a3a' : '#57b548', g2 = k & 1 ? '#2f7a2e' : '#3f9a3a'; let prev = null;
      for (let i = 0; i <= 3; i++) { const t = i / 3, d = len * t, y = .45 + rise * Math.sin(t * 2.0) - .3 * t * t, wd = .16 * Math.sin(Math.PI * (.1 + .9 * t)) + .005, c = [dx * d, y + .02, dz * d], l = [c[0] + px * wd, y - .02, c[2] + pz * wd], r = [c[0] - px * wd, y - .02, c[2] - pz * wd]; if (prev) { mb.quad(prev[0], c, l, prev[1], g1); mb.quad(prev[0], prev[2], r, c, g2); } prev = [c, l, r]; } }
    if (seed & 1) for (let k = 0; k < 4; k++) mb.add(new (T().OctahedronGeometry)(.045, 0), mat(.1 + k * .02, .34 - k * .05, .06, 0, 1, 1.6, 1), '#ffd23f'); return mb.geo(); }
  function fern(seed) { const mb = new MB(), R = rng(seed); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + R() * .3, dx = Math.cos(a), dz = Math.sin(a), px = -dz * .09, pz = dx * .09, L = .5 + R() * .25, m = [dx * L * .55, .3 + R() * .1, dz * L * .55], tip = [dx * L, .08, dz * L], c = k & 1 ? '#2f8a34' : '#4aa846'; mb.tri([px * .3, .02, pz * .3], [-px * .3, .02, -pz * .3], m, c); mb.quad([m[0] + px, m[1], m[2] + pz], [m[0] - px, m[1], m[2] - pz], tip, tip, '#3f9a3c'); mb.tri([px * .3, .02, pz * .3], [m[0] + px, m[1], m[2] + pz], m, '#277a2e'); mb.tri([-px * .3, .02, -pz * .3], m, [m[0] - px, m[1], m[2] - pz], '#277a2e'); } return mb.geo(); }
  function heliconia(seed) { const mb = new MB(), R = rng(seed); for (let k = 0; k < 4; k++) { const x = (R() - .5) * .5, z = (R() - .5) * .5, h = .5 + R() * .4; mb.tri([x - .02, 0, z], [x + .02, 0, z], [x, h, z], '#3f8a34'); for (let q = 0; q < 3; q++) mb.add(new (T().OctahedronGeometry)(.06, 0), mat(x + (q & 1 ? .05 : -.05), h - q * .1, z, 0, 1.4, .7, .6), q & 1 ? '#ffb020' : '#ff3a3a'); mb.tri([x, .1, z], [x + .3, .4, z + .1], [x + .05, .12, z + .05], '#4aa846'); } return mb.geo(); }
  function mossRock(seed) { const mb = new MB(); mb.add(lump(0, seed, .22), mat(0, .26, 0, 0, 1, .55, .8), (x, y, z, out) => out.copy(col(y > .34 ? '#5a9a3e' : '#6f6a60')).multiplyScalar(.88 + .2 * ((Math.sin(x * 9 + z * 7) + 1) / 2))); return mb.geo(); }
  const stoneC = (y0, y1) => (x, y, z, out) => out.copy(col('#6f6a5e')).lerp(col('#b0a88e'), clamp((y - y0) / (y1 - y0), 0, 1)).multiplyScalar(.9 + .16 * ((Math.sin(x * 23 + y * 31 + z * 17) + 1) / 2));
  function temple() {   // a stepped pyramid: five tiers, a stair up the front between carved balustrades, a shrine on top; moss on every ledge
    const mb = new MB(), n = 5; for (let k = 0; k < n; k++) { const sz = 4.4 - k * .78, y = k * .55; mb.box(sz, .55, sz, 0, y, 0, stoneC(y, y + .55)); mb.box(sz + .06, .06, sz + .06, 0, y + .5, 0, '#8f8a74');
      for (let q = 0; q < 9; q++) { const a = (q * 2.39 + k) % 4 | 0, t = ((q * .37 + k * .21) % 1 - .5) * sz * .9, e = sz / 2 + .03, [x, z] = a === 0 ? [t, e] : a === 1 ? [e, t] : a === 2 ? [t, -e] : [-e, t]; if (a === 0 && Math.abs(t) < .7) continue; mb.add(lump(0, q + k * 9, .3), mat(x, y + .54, z, q, .22, .07, .22), q & 1 ? '#4f9a3a' : '#3f8a34'); } }
    for (let k = 0; k < 14; k++) mb.box(1.0, .2, .2, 0, k * .196, 2.42 - k * .14, stoneC(0, 2.8)); for (const s of [-1, 1]) { mb.box(.2, .3, 2.4, s * .62, 1.3, 1.5, stoneC(0, 2.8), 0, -.95); mb.add(lump(0, s + 3, .15), mat(s * .62, .3, 2.6, 0, .22, .28, .26), '#8f8a74'); }
    mb.box(1.5, .9, 1.3, 0, 2.75, 0, stoneC(2.75, 3.65)); mb.box(1.8, .2, 1.6, 0, 3.65, 0, '#8f8a74'); mb.box(1.3, .22, 1.1, 0, 3.85, 0, stoneC(3.8, 4.1)); mb.quad([-.28, 2.76, .652], [.28, 2.76, .652], [.28, 3.4, .652], [-.28, 3.4, .652], '#1a1410');
    for (const s of [-1, 1]) { mb.box(.16, .7, .1, s * .42, 2.76, .66, '#9a947c'); mb.add(new (T().ConeGeometry)(.07, .22, 5).translate(0, .11, 0), mat(s * .95, 2.9, .9), '#ff8a1a'); mb.cyl(.06, .08, .16, 6, s * .95, 2.75, .9, '#4a4a48'); }
    for (let k = 0; k < 8; k++) { const x = -2.0 + k * .57; mb.quad([x, 2.2, 2.215 - .78 * 0], [x + .02, 2.2, 2.215], [x + .03, 1.2 - (k % 3) * .3, 2.215], [x - .01, 1.2 - (k % 3) * .3, 2.215], '#3f8a34'); } return mb.geo();
  }
  function idol(seed) {   // a stone head: brow, deep eyes, a broad nose, moss on its crown
    const mb = new MB(), st = stoneC(0, 1.6); mb.box(.8, 1.4, .7, 0, 0, 0, st, 0, 0, seed & 1 ? .06 : -.04); mb.box(.86, .16, .76, 0, 1.06, .02, '#8f8a74'); mb.box(.2, .5, .2, 0, .5, .36, st); for (const s of [-1, 1]) { mb.box(.2, .12, .06, s * .22, .86, .34, '#1a1410'); mb.box(.12, .5, .1, s * .44, .5, 0, st); } mb.box(.44, .08, .06, 0, .3, .35, '#3a342c'); mb.add(lump(0, seed, .25), mat(0, 1.42, 0, 0, .42, .12, .36), '#4f9a3a'); return mb.geo();
  }
  function ruinColumn(seed) { const mb = new MB(), st = stoneC(0, 1.4), h = seed & 1 ? 1.4 : .8; mb.cyl(.2, .2, h, 8, 0, 0, 0, st); mb.cyl(.26, .26, .1, 8, 0, 0, 0, '#8f8a74'); if (seed & 1) mb.box(.56, .12, .56, 0, h, 0, '#9a947c'); else { mb.add(new (T().CylinderGeometry)(.2, .2, .5, 8).rotateZ(Math.PI / 2), mat(.5, .2, .2, .6), st); } mb.quad([-.2, h, .2], [-.18, h, .2], [-.16, h - .6, .21], [-.2, h - .6, .21], '#3f8a34'); return mb.geo(); }
  function gateArch() { const mb = new MB(), st = stoneC(0, 2); for (const s of [-1, 1]) { mb.box(.4, 1.6, .4, s * .7, 0, 0, st); mb.box(.5, .12, .5, s * .7, 1.6, 0, '#8f8a74'); } mb.box(2.1, .34, .46, 0, 1.72, 0, st); mb.box(1.2, .26, .4, 0, 2.06, 0, '#9a947c'); for (let k = 0; k < 6; k++) mb.quad([-.9 + k * .36, 1.72, .232], [-.88 + k * .36, 1.72, .232], [-.86 + k * .36, 1.0 - (k % 3) * .25, .24], [-.9 + k * .36, 1.0 - (k % 3) * .25, .24], '#3f8a34'); mb.add(lump(0, 4, .25), mat(.6, 2.36, 0, 0, .4, .1, .26), '#4f9a3a'); return mb.geo(); }
  function fallsRock() {   // the cliff the river comes over: tiers of dark wet rock, ferns in its cracks
    const mb = new MB(), rk = (x, y, z, out) => out.copy(col('#4a4f48')).lerp(col('#8a9080'), clamp(y / 3.2, 0, 1)).multiplyScalar(.85 + .25 * ((Math.sin(x * 5 + y * 9 + z * 7) + 1) / 2));
    [[-1.5, 1.1, 0, 1.3, 1.2, 1.0], [1.5, 1.2, 0, 1.4, 1.3, 1.0], [-2.6, .6, .3, 1.0, .8, .9], [2.7, .7, .3, 1.1, .9, .9], [0, .9, -.6, 1.4, 1.0, .8], [-.9, 2.4, -.3, 1.0, .8, .8], [1.0, 2.5, -.3, 1.1, .8, .8], [0, 2.3, -.8, 1.2, .8, .7]].forEach(([x, y, z, sx, sy, sz], i) => mb.add(lump(1, i + 3, .16), mat(x, y, z, i, sx, sy, sz), rk));
    for (let k = 0; k < 10; k++) mb.add(lump(0, k + 20, .3), mat(-2.8 + k * .62, 3.0 + Math.sin(k) * .3, -.3, k, .5, .22, .5), k & 1 ? '#2f7a2e' : '#4a9a3a'); return mb.geo();
  }
  function ropeBridge() {   // planks slung between posts, sagging in the middle
    const mb = new MB(), n = 12, L = 2.0; for (let k = 0; k <= n; k++) { const t = k / n, x = (t - .5) * L, y = .34 - Math.sin(t * Math.PI) * .16; mb.box(.13, .03, .56, x, y, 0, k & 1 ? '#8a6a48' : '#a67c4c'); if (k < n) { const x1 = (t + 1 / n - .5) * L, y1 = .34 - Math.sin((t + 1 / n) * Math.PI) * .16; for (const s of [-1, 1]) { mb.quad([x, y + .3, s * .3], [x1, y1 + .3, s * .3], [x1, y1 + .325, s * .3], [x, y + .325, s * .3], '#c9a26a'); if (k % 2 === 0) mb.quad([x, y, s * .3], [x + .015, y, s * .3], [x + .015, y + .3, s * .3], [x, y + .3, s * .3], '#c9a26a'); } } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mb.cyl(.045, .055, .8, 6, sx * (L / 2 + .06), 0, sz * .3, '#6a4e34'); mb.add(lump(0, 3, .2), mat(sx * (L / 2 + .06), .82, sz * .3, 0, .06), '#4a3626'); } return mb.geo();
  }
  function canopyHill(seed) { const mb = new MB(), R = rng(seed); for (let k = 0; k < 9; k++) { const a = R() * 6.28, r = R() * .7; mb.add(lump(0, seed + k, .2), mat(Math.cos(a) * r, .2 + (1 - r) * .5 + R() * .1, Math.sin(a) * r, k, .5, .34, .5), grad('#1d5a2a', '#5aa644', 0, 1)); } return mb.geo(); }

  // (2026-12-05 ユーザー：アンコールワットのような、分かりやすいものを) the great temple: terraces walled with pillared galleries, a lotus-bud tower at each
  // corner and the tallest over the middle, a causeway between naga balustrades up to its gate
  function angkor() {
    const mb = new MB(), sand = (y0, y1) => (x, y, z, out) => out.copy(col('#6f6850')).lerp(col('#c2b58c'), clamp((y - y0) / (y1 - y0), 0, 1)).multiplyScalar(.9 + .16 * ((Math.sin(x * 19 + y * 37 + z * 23) + 1) / 2)), moss = '#4f8a3a';
    const prasat = (x, z, s, y0) => { mb.push(mat(x, y0, z, 0, s, s, s)); mb.box(1.0, .5, 1.0, 0, 0, 0, sand(y0, y0 + 3 * s)); for (const [dx, dz] of [[0, .52], [0, -.52], [.52, 0], [-.52, 0]]) { mb.box(dx ? .08 : .44, .44, dz ? .08 : .44, dx, .02, dz, '#8f866a'); mb.quad(...(dz ? [[-.12, .04, dz * 1.09], [.12, .04, dz * 1.09], [.12, .34, dz * 1.09], [-.12, .34, dz * 1.09]] : [[dx * 1.09, .04, .12], [dx * 1.09, .04, -.12], [dx * 1.09, .34, -.12], [dx * 1.09, .34, .12]]), '#1a1410'); }
      const n = 8; for (let k = 0; k < 6; k++) { const r0 = .56 * Math.cos(k / 6 * 1.35), r1 = .56 * Math.cos((k + 1) / 6 * 1.35) * .96, ya = .5 + k * .3, yb = ya + .3; mb.add(new (T().CylinderGeometry)(r1, r0, .3, n, 1, true).translate(0, ya + .15, 0), mat(0, 0, 0, Math.PI / 8), sand(y0 + ya * s - s, y0 + 3 * s)); mb.cyl(r0 * 1.08, r0 * 1.08, .04, n, 0, ya, 0, '#8f866a'); if (k < 5) for (let q = 0; q < 4; q++) { const a = q * 1.5708; mb.tri([Math.cos(a - .3) * r0, ya + .04, Math.sin(a - .3) * r0], [Math.cos(a + .3) * r0, ya + .04, Math.sin(a + .3) * r0], [Math.cos(a) * r0 * 1.05, ya + .26, Math.sin(a) * r0 * 1.05], '#a89c78'); } }
      mb.add(new (T().ConeGeometry)(.13, .34, 8).translate(0, .17, 0), mat(0, 2.3, 0), '#a89c78'); mb.add(lump(0, x * 3 + z, .3), mat(.2, 1.3, .3, 0, .22, .08, .2), moss); mb.pop(); };
    const gallery = (hx, hz, y, h) => { for (const [ry, len, off] of [[0, hx * 2, hz], [Math.PI, hx * 2, hz], [Math.PI / 2, hz * 2, hx], [-Math.PI / 2, hz * 2, hx]]) { mb.push(mat(0, y, 0, ry)); mb.box(len, h * .25, .3, 0, 0, off, sand(y, y + h)); const n = Math.round(len / .34); for (let k = 0; k <= n; k++) mb.box(.09, h * .6, .09, -len / 2 + k * len / n, h * .25, off + .08, '#b0a47e'); mb.box(len, h * .6, .06, 0, h * .25, off - .08, '#5a543e');
        for (const zz of [off + .12, off - .12]) mb.add(new (T().BoxGeometry)(len + .1, .04, .26).translate(0, 0, 0), mat(0, h * .92 + (zz > off ? -.04 : .04) * 0, zz, 0, 1, 1, 1, zz > off ? .5 : -.5), '#7f7658'); mb.box(len + .1, .05, .06, 0, h * .98, off, '#8f866a'); mb.pop(); } };
    mb.box(7.2, .4, 6.2, 0, 0, 0, sand(0, .4)); gallery(3.4, 2.9, .4, .8); mb.box(5.2, .7, 4.4, 0, .4, 0, sand(.4, 1.1)); gallery(2.4, 2.0, 1.1, .7); mb.box(3.4, .7, 3.0, 0, 1.1, 0, sand(1.1, 1.8)); gallery(1.5, 1.3, 1.8, .6);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { prasat(sx * 1.5, sz * 1.3, .85, 1.8); prasat(sx * 3.4, sz * 2.9, .6, .4); } prasat(0, 0, 1.45, 1.8);
    // the stair up the front through three gates, the causeway and its balustrades
    for (let k = 0; k < 10; k++) mb.box(.9, .18, .2, 0, k * .18, 3.75 - k * .2, '#b0a47e'); for (const [z, y, s] of [[3.0, .4, .7], [2.1, 1.1, .6], [1.4, 1.8, .5]]) { for (const sx of [-1, 1]) mb.box(.22 * s * 2, .9 * s * 1.6, .3, sx * .55, y, z, sand(y, y + 1.4)); mb.box(1.6 * s + .6, .2, .34, 0, y + .9 * s * 1.6, z, '#8f866a'); mb.tri([-.6, y + .9 * s * 1.6 + .2, z + .17], [.6, y + .9 * s * 1.6 + .2, z + .17], [0, y + .9 * s * 1.6 + .75, z + .17], '#a89c78'); mb.tri([.6, y + .9 * s * 1.6 + .2, z - .17], [-.6, y + .9 * s * 1.6 + .2, z - .17], [0, y + .9 * s * 1.6 + .75, z - .17], '#8f866a'); }
    mb.box(1.5, .16, 5.2, 0, 0, 6.3, sand(0, .16)); for (const sx of [-1, 1]) { mb.box(.1, .16, 5.2, sx * .8, .16, 6.3, '#a89c78'); for (let k = 0; k < 9; k++) mb.box(.08, .16, .08, sx * .8, .16, 3.9 + k * .6, '#8f866a'); for (let q = 0; q < 5; q++) mb.tri([sx * .8, .3, 8.9], [sx * .8 + (q - 2) * .09, .78 - Math.abs(q - 2) * .08, 8.96], [sx * .8 + (q - 2) * .09 + .06, .3, 8.9], '#b0a47e'); }
    for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 2.6 + (k % 4) * .5; mb.add(lump(0, k, .3), mat(Math.cos(a) * r * 1.2, .44 + (k % 3) * .35, Math.sin(a) * r, k, .3, .08, .3), k & 1 ? moss : '#3f7a30'); } return mb.geo();
  }
  function faceTower(seed) {   // a tower with a calm stone face to each side, as at the Bayon
    const mb = new MB(), st = stoneC(0, 2.6); mb.box(1.2, .5, 1.2, 0, 0, 0, st); mb.box(1.0, 1.2, 1.0, 0, .5, 0, st);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { mb.push(mat(0, 0, 0, ry)); mb.box(.2, .34, .12, 0, .86, .5, st); for (const s of [-1, 1]) { mb.box(.22, .05, .05, s * .22, 1.28, .5, '#3a342c'); mb.box(.2, .06, .08, s * .22, 1.36, .5, st); mb.box(.1, .4, .08, s * .46, .9, .44, st); } mb.box(.46, .05, .05, 0, .72, .5, '#3a342c'); mb.box(.62, .1, .1, 0, 1.52, .5, '#8f8a74'); mb.pop(); }
    for (let k = 0; k < 4; k++) mb.cyl(.5 - k * .1, .56 - k * .1, .22, 8, 0, 1.7 + k * .22, 0, k & 1 ? '#8f8a74' : st); mb.add(new (T().ConeGeometry)(.14, .3, 8).translate(0, .15, 0), mat(0, 2.58, 0), '#9a947c'); mb.add(lump(0, seed, .3), mat(.3, 1.76, .3, 0, .3, .1, .3), '#4f9a3a');
    for (let k = 0; k < 4; k++) mb.quad([-.5 + k * .3, 1.6, .51], [-.48 + k * .3, 1.6, .51], [-.46 + k * .3, .9 - (k % 2) * .3, .52], [-.5 + k * .3, .9 - (k % 2) * .3, .52], '#3f8a34'); return mb.geo();
  }
  function jlog() { const mb = new MB(), TT = T(); mb.add(new TT.CylinderGeometry(.2, .24, 1.7, 8, 3, true).rotateZ(Math.PI / 2), mat(0, .2, 0), (x, y, z, out) => out.copy(col('#5a4230')).lerp(col('#4f9a3a'), sstep(.22, .34, y) * (.6 + .4 * Math.sin(x * 9)))); for (const sx of [-.85, .85]) mb.add(new TT.CylinderGeometry(.21, .21, .01, 8).rotateZ(Math.PI / 2), mat(sx, .2, 0), '#c9a26a'); mb.add(new TT.CylinderGeometry(.06, .09, .4, 5).translate(0, .2, 0), mat(.3, .3, 0, 0, 1, 1, 1, .9), '#5a4230');
    for (let k = 0; k < 5; k++) mb.add(new TT.CylinderGeometry(.1, .02, .04, 6, 1), mat(-.5 + k * .22, .26 + (k % 2) * .08, .2, 0, 1, 1, 1, .5), k & 1 ? '#f2b23a' : '#e88a2a'); mb.add(lump(0, 7, .3), mat(-.3, .38, 0, 0, .3, .08, .2), '#5fae3f'); return mb.geo(); }
  function jblock() { const mb = new MB(), st = stoneC(0, .6); mb.box(.7, .4, .5, 0, 0, 0, st, .3, 0, .12); mb.box(.5, .34, .44, .5, 0, .3, st, -.5, .1, 0); mb.box(.36, .26, .36, -.2, .36, .05, st, .9, 0, -.1); for (let k = 0; k < 3; k++) mb.box(.3, .03, .03, -.1 + k * .02, .12 + k * .09, .26, '#5a5444', .3); mb.add(lump(0, 9, .3), mat(.1, .42, -.1, 0, .3, .07, .24), '#4f9a3a'); mb.add(lump(0, 4, .3), mat(.55, .34, .3, 0, .2, .06, .2), '#5fae3f'); return mb.geo(); }
  function jsnag() { const mb = new MB(), TT = T(); mb.add(new TT.CylinderGeometry(.06, .13, 1.3, 6, 2, true).translate(0, .65, 0), null, grad('#4a3626', '#8a7458', 0, 1.3)); mb.add(new TT.CylinderGeometry(.025, .05, .6, 5).translate(0, .3, 0), mat(0, .9, 0, 0, 1, 1, 1, 0, -1.1), '#6a5642');
    mb.push(mat(.42, 1.14, 0)); mb.add(lump(0, 3, .05), mat(0, .1, 0, 0, .09, .13, .1), '#e8323a'); mb.add(new TT.IcosahedronGeometry(.07, 0), mat(.02, .26, 0), '#e8323a'); mb.add(new TT.ConeGeometry(.035, .1, 4).rotateZ(-Math.PI / 2), mat(.11, .25, 0), '#ffd23f'); mb.tri([-.04, .14, .09], [-.04, .02, .09], [-.2, -.1, .1], '#3a8fe0'); mb.tri([-.04, .14, -.09], [-.2, -.1, -.1], [-.04, .02, -.09], '#3a8fe0'); mb.tri([-.05, .04, 0], [-.3, -.28, .04], [-.3, -.28, -.04], '#ffd23f'); mb.add(new TT.IcosahedronGeometry(.018, 0), mat(.06, .29, .05), '#17181c'); mb.pop(); return mb.geo(); }
  function jshroom() { const mb = new MB(), TT = T(); for (const [x, z, s2, c] of [[0, 0, 1, '#e8323a'], [.16, .08, .65, '#ffb23f'], [-.1, .14, .5, '#e8323a']]) { mb.add(new TT.CylinderGeometry(.03 * s2, .045 * s2, .2 * s2, 5).translate(0, .1 * s2, 0), mat(x, 0, z), '#f4ecd8'); mb.add(new TT.ConeGeometry(.14 * s2, .1 * s2, 7).translate(0, .05 * s2, 0), mat(x, .19 * s2, z), (px, py, pz, out) => out.copy(col(Math.sin(px * 90) * Math.sin(pz * 90) > .5 ? '#ffffff' : c))); } return mb.geo(); }
  function jorchid() { const mb = new MB(); for (let k = 0; k < 4; k++) { const a = k * 1.57, c = Math.cos(a), sn = Math.sin(a); mb.tri([c * .03, 0, sn * .03], [c * .3 - sn * .07, .1, sn * .3 + c * .07], [c * .3 + sn * .07, .1, sn * .3 - c * .07], k & 1 ? '#3f8a34' : '#5fae3f'); } mb.box(.015, .4, .015, 0, 0, 0, '#5fae3f'); for (let k = 0; k < 3; k++) for (let q = 0; q < 5; q++) { const a = q * 1.257, y = .26 + k * .09, x0 = (k - 1) * .05; mb.tri([x0, y, 0], [x0 + Math.cos(a) * .08, y + .03, Math.sin(a) * .08], [x0 + Math.cos(a + .9) * .08, y + .03, Math.sin(a + .9) * .08], q & 1 ? '#ff7ad0' : '#ffffff'); } return mb.geo(); }
  function jbfly() { const mb = new MB(); for (const sg of [-1, 1]) { mb.tri([0, 0, 0], [sg * .3, .14, .16], [sg * .26, .1, -.04], '#ffffff'); mb.tri([0, 0, 0], [sg * .22, .06, -.06], [sg * .16, .02, -.2], '#dddddd'); } mb.box(.03, .03, .2, 0, -.01, -.1, '#2a1c14'); return mb.geo(); }
  function jungle(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 33), N1 = noise2(91), N2 = noise2(97);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#3c96c8'], [.55, '#7cc0d8'], [.8, '#b8e0dc'], [.88, '#dcefe0'], [.915, '#e8f4e4'], [1, '#e8f4e4']]);
    const FALL = [HW + 9 * u, -HD - 9 * u], TEMPLE = [-(HW + 6.4 * u), -HD - 2.6 * u], RW = 1.1 * u;
    const RIVER = spline([FALL, [HW + 6.5 * u, -HD - 4 * u], [HW + 4.6 * u, -HD * .2], [HW + 5.5 * u, HD * .6], [HW + 3.5 * u, HD + 4 * u], [HW * .2, HD + 6.5 * u], [-(HW + 4 * u), HD + 7.5 * u], [-(HW + 16 * u), HD + 12 * u], [-(HW + 40 * u), HD + 14 * u]], .7 * u);
    const BRI = (() => { let b = 0, bd = 1e9; RIVER.forEach((p, i) => { const dd = Math.hypot(p[0] - (HW + 5 * u), p[1] - HD * .25); if (dd < bd) { bd = dd; b = i; } }); return b; })(), BP = RIVER[BRI], BA = Math.atan2(RIVER[BRI + 1][1] - BP[1], RIVER[BRI + 1][0] - BP[0]);
    const TRAIL = spline([[TEMPLE[0] + 2.4 * u, TEMPLE[1] + 2.6 * u], [-(HW + 3.2 * u), -HD * .2], [-(HW + 2.6 * u), HD * .6], [-HW * .3, HD + 2.4 * u], [HW * .6, HD + 2.2 * u], [HW + 2.6 * u, HD * .5], [BP[0] - Math.sin(BA) * 1.3 * u, BP[1] + Math.cos(BA) * 1.3 * u]], .6 * u);
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(rIn + .5 * u, rIn + 9 * u, r); let h = e * (fbm(N1, x / (8 * u), z / (8 * u), 3) - .45) * 1.2 * u * (1 - sstep(4 * u, 1.5 * u, Math.hypot(x - TEMPLE[0], z - TEMPLE[1]) - 2.5 * u)); h -= sstep(RW * 1.6, RW * .5, segD(x, z, RIVER)) * .42 * u * sstep(rIn * .6, rIn, r + 2 * u); h += sstep(rIn + 16 * u, 220, r) * (6 + fbm(N2, x / 46, z / 46, 3) * 44); return h; };
    const SC = Scatter(g), AO = [], KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const hz = (c, x, z) => c.lerp(col('#d2ecdc'), sstep(80, 280, Math.hypot(x, z)) * .65), tint = k => new TT.Color(k, k, k), shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .38 : a]);
    const ok = (x, z, r) => dBoard(x, z) > r + .4 * u && segD(x, z, RIVER) > RW + r && segD(x, z, TRAIL) > .45 * u + r && free(x, z, r);
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const put = (kind, x, z, s, sr, ry, tn) => { SC.put(kind, x, height(x, z) - .02 * s, z, s, ry == null ? R() * 6.28 : ry, hz(tn || tint(.92 + R() * .16), x, z)); if (sr) shade(x, z, sr * s); };
    keep(TEMPLE[0], TEMPLE[1], 5.6 * u); keep(TEMPLE[0] + Math.sin(.7) * 5 * u, TEMPLE[1] + Math.cos(.7) * 5 * u, 2.0 * u); keep(FALL[0], FALL[1], 3.4 * u); keep(BP[0], BP[1], 1.6 * u);
    // the old stones: the temple, idols along the trail, a gate where the trail leaves the clearing, fallen columns
    one(g, 'jgAngkor', angkor, TEMPLE[0], height(TEMPLE[0], TEMPLE[1]) - .05 * u, TEMPLE[1], o * 1.9, .7).receiveShadow = true; shade(TEMPLE[0], TEMPLE[1], 5.2 * u, .42);
    { const px = HW * .1 + 2 * u, pz = -HD - 10.5 * u; one(g, 'jgTemple', temple, px, height(px, pz) - .05 * u, pz, o * 1.2, 1.2); shade(px, pz, 2.6 * u, .4); keep(px, pz, 3.2 * u); const fx = HW + 2.6 * u, fz = -HD - 3.4 * u; if (segD(fx, fz, RIVER) > RW + 1.2 * u) { put('face', fx, fz, o * 1.9, .5, -.6); keep(fx, fz, 1.4 * u); } put('face', -(HW + 4.2 * u), HD * .55, o * 1.7, .5, 1.3); keep(-(HW + 4.2 * u), HD * .55, 1.3 * u); }
    { const gi = 6, p = TRAIL[gi], q = TRAIL[gi + 1]; put('gate', p[0], p[1], o * 1.5, 1.1, Math.PI / 2 - Math.atan2(q[1] - p[1], q[0] - p[0])); keep(p[0], p[1], 1.2 * u);
      for (const [i, sg] of [[12, 1], [20, -1], [30, 1]]) { if (i + 1 >= TRAIL.length) continue; const a = TRAIL[i], b = TRAIL[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, x = a[0] - dz / L * sg * 1.1 * u, z = a[1] + dx / L * sg * 1.1 * u; if (dBoard(x, z) > 1.2 * u && !behind(x, z)) { put('idol' + (i & 1), x, z, o * 1.5, .6, Math.atan2(-(x - a[0]), -(z - a[1])) + Math.PI); keep(x, z, 1 * u); } }
      for (let k = 0; k < 6; k++) { const a = R() * 6.28, x = TEMPLE[0] + Math.cos(a) * (3.4 + R() * 1.6) * u, z = TEMPLE[1] + Math.sin(a) * (3.4 + R() * 1.6) * u; if (ok(x, z, .4 * u) || free(x, z, -3 * u)) { put('col' + (k & 1), x, z, o * 1.4, .4); } } }
    // the falls at the head of the river; the bridge over it
    { const y = height(FALL[0], FALL[1]); one(g, 'jgFalls', fallsRock, FALL[0], y - .1 * u, FALL[1] - 1.2 * u, o * 2.2, -.5); shade(FALL[0], FALL[1] - 1 * u, 3 * u, .4);
      const mb = new MB(), wd = .8 * u, top = 3.0 * o * 2.2, f0 = [FALL[0] + .2 * u, y + top, FALL[1] - 1.6 * u], f1 = [FALL[0] - .5 * u, y - .2 * u, FALL[1] + .5 * u], px = .86, pz = .5; for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, A = [f0[0] + (f1[0] - f0[0]) * t0 * t0, f0[1] + (f1[1] - f0[1]) * t0, f0[2] + (f1[2] - f0[2]) * t0 * t0], B = [f0[0] + (f1[0] - f0[0]) * t1 * t1, f0[1] + (f1[1] - f0[1]) * t1, f0[2] + (f1[2] - f0[2]) * t1 * t1]; for (let q = 0; q < 4; q++) { const a = (q / 4 - .5) * wd, b = ((q + 1) / 4 - .5) * wd, c = q & 1 ? '#e8f7fd' : '#bfe6f6'; mb.quad([A[0] + px * a, A[1], A[2] + pz * a], [A[0] + px * b, A[1], A[2] + pz * b], [B[0] + px * b, B[1], B[2] + pz * b], [B[0] + px * a, B[1], B[2] + pz * a], c); } }
      for (let k = 0; k < 7; k++) mb.add(lump(0, k, .3), mat(f1[0] + (R() - .5) * 1.2 * u, y - .05 * u + R() * .3 * u, f1[2] + (R() - .3) * .8 * u, k, (.3 + R() * .3) * u), '#f4fbfe');
      const fm = new TT.MeshBasicMaterial({ vertexColors: true, side: TT.DoubleSide, transparent: true, opacity: .92 }); LIVE.push(fm); g.add(new TT.Mesh(mb.geo(), fm));
      one(g, 'jgBridge', ropeBridge, BP[0], height(BP[0], BP[1]) + .28 * u, BP[1], (RW * 2 + 1.0 * u) / 2.0, -BA + Math.PI / 2); }
    // the forest: giants in clumps with banana, fern and flower at their feet (nothing tall on the camera's side), then the wall of trees
    for (let i = 0; i < (lo ? 30 : 46); i++) { const a = i / 46 * 6.283 + R() * .3, r = Math.hypot(HW, HD) * (.75 + R() * .5) + (1.2 + R() * 6) * u, cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (!ok(cx, cz, .6 * u)) continue; keep(cx, cz, 1.1 * u); const low = behind(cx, cz);
      if (!low) put(R() < .75 ? 'kapA' : 'jpalm' + (i % 2), cx, cz, (2.0 + R() * 1.3) * o, .34); else put('mrock', cx, cz, (.6 + R() * .5) * o, .7);
      for (let q = 0; q < 4 + (R() * 4 | 0); q++) { const b = R() * 6.28, dd = (.4 + R() * 1.1) * u, x = cx + Math.cos(b) * dd, z = cz + Math.sin(b) * dd; if (dBoard(x, z) < .5 * u || segD(x, z, RIVER) < RW || segD(x, z, TRAIL) < .45 * u) continue; const k = R(); put(k < .22 && !low ? 'banana' + (q & 1) : k < .62 ? 'fern' : k < .8 ? 'heli' : 'mrock', x, z, (k < .22 && !low ? 1.2 + R() * .5 : .5 + R() * .4) * o, .34); } }
    for (let i = 0; i < (lo ? 150 : 230); i++) { const a = R() * 6.283, r = rIn + (7 + Math.pow(R(), 1.2) * 60) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .5 * u) || behind(x, z)) continue; put(R() < .8 ? 'kapL' : 'jpalm' + (i % 2), x, z, (2.2 + R() * 1.6) * o * (1 + r / 150), .3); }
    for (let i = 0; i < (lo ? 22 : 36); i++) { const a = R() * 6.283, r = rIn + (70 + R() * 130) * u * .8, x = Math.cos(a) * r, z = Math.sin(a) * r, sc = (9 + R() * 12) * u; SC.put('chill', x, height(x, z) - sc * .1, z, sc, R() * 6.28, hz(tint(1), x, z), sc * (.6 + R() * .5)); }
    for (let i = 0; i < (lo ? 110 : 190); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.3 + R() * 2.4), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .3 * u || segD(x, z, TRAIL) < .4 * u || segD(x, z, RIVER) < RW) continue; const k = R(); put(k < .6 ? 'fern' : k < .82 ? 'heli' : 'mrock', x, z, (.28 + R() * .26) * o, .3); }
    for (let i = 0; i < RIVER.length - 1; i += 2) for (const sg of [-1, 1]) { const p = RIVER[i], q = RIVER[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * sg * (RW + .25 * u) + (R() - .5) * .3 * u, z = p[1] + dx / L * sg * (RW + .25 * u); if (dBoard(x, z) > .8 * u && Math.hypot(x, z) < rIn + 30 * u && Math.hypot(x - BP[0], z - BP[1]) > 1.4 * u) put(R() < .5 ? 'mrock' : 'fern', x, z, (.4 + R() * .5) * o, .5); }

    // (2026-12-05 作り込み) the near floor furnished, low: fallen trunks under moss and bracket fungus, toadstools in rings, fallen blocks
    // of the ruin, orchids, a parrot on a snag; butterflies over the clearing
    const ROOTS = [], HOLLOW = [];
    for (let i = 0; i < (lo ? 8 : 14); i++) { const a = R() * 6.283, r = Math.hypot(HW, HD) * (.8 + R() * .35) + (1.4 + R() * 3.6) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .8 * u)) continue; keep(x, z, 1.0 * u); const k = i % 4; put(k === 0 ? 'log' : k === 1 ? 'block' : k === 2 ? 'snag' : 'log', x, z, (k === 2 ? 1.2 : 1.0 + R() * .5) * o, .6); ROOTS.push([x, z]); for (let q = 0; q < 4; q++) { const b = R() * 6.28, dd = (.5 + R() * .6) * u, px = x + Math.cos(b) * dd, pz = z + Math.sin(b) * dd; if (ok(px, pz, .1 * u)) put(q & 1 ? 'shroom' : 'orchid', px, pz, (.5 + R() * .4) * o, 0); } }
    for (let i = 0; i < (lo ? 30 : 60); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (2.2 + R() * R() * 8), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (!ok(x, z, .15 * u)) continue; put(i % 3 ? 'shroom' : 'orchid', x, z, (.4 + R() * .4) * o, 0); }
    for (let i = 0; i < 16; i++) { const a = R() * 6.283, r = Math.hypot(HW, HD) * R() * 1.2 + R() * 3 * u, x = Math.cos(a) * r, z = Math.sin(a) * r; SC.put('bfly', x, (1.2 + R() * 2.2) * u, z, o * (.35 + R() * .2), R() * 6.28, col(['#ffd23f', '#3a8fe0', '#ff7aa8', '#ffffff', '#ff8a1f'][i % 5]).clone()); }

    /* --- the picture of the ground --- */
    const RN = rIn + 30 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), BASE = '#2f6e2c';
    x2.fillStyle = BASE; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 43), tones = ['rgba(24,74,30,', 'rgba(86,150,56,', 'rgba(40,96,40,', 'rgba(120,150,60,', 'rgba(70,58,34,', 'rgba(58,128,52,'];
      for (let i = 0; i < 1000; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.5 + Rp() * Rp() * 4.5) * u, t = tones[(Rp() * tones.length) | 0], gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.16 + Rp() * .24) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // the litter of the forest floor: fallen leaves, each a small stroke
      for (let i = 0; i < 3200; i++) { const px = (Rp() * 2 - 1) * RN * .8, pz = (Rp() * 2 - 1) * RN * .8; x2.fillStyle = ['rgba(150,120,50,.5)', 'rgba(190,150,60,.45)', 'rgba(110,170,70,.45)', 'rgba(90,60,30,.4)', 'rgba(200,90,50,.4)'][i % 5]; x2.beginPath(); x2.ellipse(px, pz, (.05 + Rp() * .07) * u, (.025 + Rp() * .03) * u, Rp() * 3, 0, 6.2832); x2.fill(); }
      // the river: the dark of its banks, the wet mud, the green water with pale shallows (the moving water lies over this)
      pathOf(x2, RIVER); x2.strokeStyle = 'rgba(20,50,24,.5)'; x2.lineWidth = RW * 2 + 1.2 * u; x2.stroke(); pathOf(x2, RIVER); x2.strokeStyle = '#6a5a38'; x2.lineWidth = RW * 2 + .5 * u; x2.stroke(); pathOf(x2, RIVER); x2.strokeStyle = '#8fb89a'; x2.lineWidth = RW * 2 + .1 * u; x2.stroke(); pathOf(x2, RIVER); x2.strokeStyle = '#2f8a80'; x2.lineWidth = RW * 1.5; x2.stroke();
      // the trail: beaten earth, old flagstones showing here and there
      pathOf(x2, TRAIL); x2.strokeStyle = 'rgba(40,34,20,.45)'; x2.lineWidth = 1.0 * u; x2.stroke(); pathOf(x2, TRAIL); x2.strokeStyle = '#8a6e44'; x2.lineWidth = .72 * u; x2.stroke();
      TRAIL.forEach((p, i) => { if (i % 2) return; x2.save(); x2.translate(p[0] + (Rp() - .5) * .2 * u, p[1] + (Rp() - .5) * .2 * u); x2.rotate(Rp() * 3); x2.fillStyle = Rp() < .5 ? '#a8a08a' : '#8f8a74'; x2.beginPath(); x2.roundRect(-.2 * u, -.14 * u, .4 * u, .28 * u, .05 * u); x2.fill(); x2.restore(); });
      // the temple's court: flagstones under moss
      { x2.save(); x2.translate(TEMPLE[0], TEMPLE[1]); x2.rotate(-.7); const cs = 5.2 * u; x2.fillStyle = 'rgba(20,44,22,.5)'; x2.fillRect(-cs - .4 * u, -cs - .4 * u, 2 * cs + .8 * u, 2 * cs + .8 * u); for (let i = -7; i < 7; i++) for (let j = -7; j < 7; j++) { x2.fillStyle = Rp() < .3 ? '#6f8a54' : ['#9a947c', '#8a846e', '#a8a08a'][(i * 3 + j * 5 + 100) % 3]; x2.fillRect(i * cs / 7 + .03 * u, j * cs / 7 + .03 * u, cs / 7 - .06 * u, cs / 7 - .06 * u); } x2.restore(); }
      // (2026-12-05 ユーザー：グリーンヒルズの水準まで作り込む) the forest floor worked: sunlight falling through the canopy in pools, fallen
      // leaves in drifts, roots snaking out from the trunks, old flagstones half sunk, petals under the flowering trees, wet hollows
      { const Rq = rng(seed + 95), near = k => { const a = Rq() * 6.283, r = rIn * .5 + Math.pow(Rq(), k || 1.3) * 18 * u; return [Math.cos(a) * r, Math.sin(a) * r]; };
        for (let i = 0; i < 90; i++) { const [px, pz] = near(), r = (.5 + Rq() * 1.3) * u; x2.save(); x2.translate(px, pz); x2.rotate(Rq() * 3); x2.scale(1, .55 + Rq() * .4); const gr = x2.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(214,240,120,.5)'); gr.addColorStop(.6, 'rgba(170,220,90,.28)'); gr.addColorStop(1, 'rgba(170,220,90,0)'); x2.fillStyle = gr; x2.beginPath(); x2.arc(0, 0, r, 0, 6.2832); x2.fill(); x2.restore(); }
        for (let i = 0; i < 26; i++) { const [px, pz] = near(); if (dBoard(px, pz) < 1.2 * u || segD(px, pz, RIVER) < RW + .6 * u || segD(px, pz, TRAIL) < 1.3 * u) continue; const r = (.4 + Rq() * .7) * u, ro = Rq() * 3; HOLLOW.push([px, pz, r * .82, ro, .6]); x2.save(); x2.translate(px, pz); x2.rotate(ro); x2.scale(1, .6); const gr = x2.createRadialGradient(0, 0, r * .2, 0, 0, r); gr.addColorStop(0, 'rgba(60,110,120,.8)'); gr.addColorStop(.75, 'rgba(50,80,60,.65)'); gr.addColorStop(1, 'rgba(60,50,30,0)'); x2.fillStyle = gr; x2.beginPath(); x2.arc(0, 0, r, 0, 6.2832); x2.fill(); x2.fillStyle = 'rgba(210,240,230,.45)'; x2.beginPath(); x2.ellipse(-r * .2, -r * .2, r * .3, r * .08, .2, 0, 6.2832); x2.fill(); x2.restore(); }
        for (let i = 0; i < 40; i++) { const [px, pz] = near(); if (dBoard(px, pz) < 1.0 * u) continue; x2.save(); x2.translate(px, pz); x2.rotate(Rq() * 6); const wd = (.5 + Rq() * .5) * u, dp = (.4 + Rq() * .4) * u; x2.fillStyle = 'rgba(40,60,30,.5)'; x2.fillRect(-wd / 2 - .04 * u, -dp / 2 - .04 * u, wd + .08 * u, dp + .08 * u); x2.fillStyle = ['#9a9684', '#8a8672', '#a8a48e'][i % 3]; x2.fillRect(-wd / 2, -dp / 2, wd, dp); x2.fillStyle = 'rgba(70,130,50,.7)'; x2.beginPath(); x2.arc(-wd / 2, dp / 2, wd * .35, 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(60,56,44,.6)'; x2.lineWidth = .025 * u; x2.beginPath(); x2.moveTo(-wd * .2, -dp / 2); x2.lineTo(wd * .1, dp * .1); x2.lineTo(wd * .4, dp * .2); x2.stroke(); x2.restore(); }
        for (const [rx, rz] of ROOTS) for (let k = 0; k < 6; k++) { let a = k * 1.05 + Rq(), px = rx, pz = rz; x2.beginPath(); x2.moveTo(px, pz); for (let q = 0; q < 6; q++) { a += (Rq() - .5) * .8; px += Math.cos(a) * .22 * u; pz += Math.sin(a) * .22 * u; x2.lineTo(px, pz); } x2.strokeStyle = 'rgba(70,50,30,.75)'; x2.lineWidth = .09 * u; x2.stroke(); x2.strokeStyle = 'rgba(130,100,66,.6)'; x2.lineWidth = .03 * u; x2.stroke(); }
        const LC = ['#d9b23a', '#b8742a', '#8a5a26', '#c9d24a', '#e07a2a', '#6a4a22'];
        for (let i = 0; i < 4200; i++) { const [px, pz] = near(1.6), L = (.06 + Rq() * .07) * u, a = Rq() * 6.283; x2.save(); x2.translate(px, pz); x2.rotate(a); x2.fillStyle = LC[(Rq() * LC.length) | 0]; x2.beginPath(); x2.moveTo(-L, 0); x2.quadraticCurveTo(0, -L * .55, L, 0); x2.quadraticCurveTo(0, L * .55, -L, 0); x2.fill(); x2.restore(); }
        for (let c = 0; c < 14; c++) { const [cx, cz] = near(), pc = ['#ff5a7a', '#ffb23f', '#ffffff', '#ff7ad0'][c % 4]; for (let q = 0; q < 60; q++) { const a = Rq() * 6.283, r = Math.sqrt(Rq()) * 1.0 * u; x2.fillStyle = pc; x2.beginPath(); x2.arc(cx + Math.cos(a) * r, cz + Math.sin(a) * r, .035 * u, 0, 6.2832); x2.fill(); } } }
      // the board's own apron: a clearing floored with old paving, moss in its joints; the shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.8, 'rgba(18,48,22,.45)'); U(tr * 3.5, '#5f8a48'); U(tr * 3.1, '#8f8a74'); x2.save(); x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + tr * 3.1, tz); x2.arc(tx, tz, tr * 3.1, 0, 6.2832); } x2.clip();
      for (let i = -50; i < 50; i++) for (let j = -60; j < 60; j++) { const px = (i + (j & 1) * .5) * .62 * u, pz = j * .44 * u; if (dBoard(px, pz) > tr * 2.4 || dBoard(px, pz) < -tr) continue; x2.fillStyle = Rp() < .22 ? '#6f9a50' : ['#a8a08a', '#9a947c', '#b4ac94', '#8f8a74'][(Rp() * 4) | 0]; x2.fillRect(px + .03 * u, pz + .03 * u, .56 * u, .38 * u); } x2.restore();
      for (const [k, a] of [[1.6, .1], [1.42, .12], [1.26, .15], [1.12, .22]]) U(tr * k, `rgba(10,30,14,${a})`); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.3); gr.addColorStop(0, `rgba(8,30,14,${aa})`); gr.addColorStop(1, 'rgba(8,30,14,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, height, lo, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => out.copy(col(BASE)).lerp(col('#1d5a2a'), fbm(N1, x / (8 * u), z / (8 * u), 2) * .7).lerp(col('#4f9a44'), fbm(N2, x / 30, z / 30, 2) * .4).lerp(col('#d2ecdc'), sstep(90, 300, Math.hypot(x, z)) * .65) });
    pools(g, HOLLOW, (x, z) => height(x, z) + .035 * u, '#1f7a70', .8);
    // the water moving in the river's bed
    { const WM = X.golf && X.golf.waterize, wc = document.createElement('canvas'); wc.width = wc.height = 4; { const q = wc.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 4); } const wm = new TT.MeshStandardMaterial({ color: col('#2a9a8a'), map: texOf(wc, true), roughness: .12, metalness: .05, transparent: true, opacity: .78, depthWrite: false }); if (WM) WM(wm, false); LIVE.push(wm);
      const Pp = [], Uu = [], Ii = []; let acc = 0; RIVER.forEach((p, i) => { const a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(RIVER.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, y = height(p[0], p[1]) + .16 * u; if (i) acc += Math.hypot(p[0] - RIVER[i - 1][0], p[1] - RIVER[i - 1][1]); Pp.push(p[0] - nx * RW * .95, y, p[1] - nz * RW * .95, p[0] + nx * RW * .95, y, p[1] + nz * RW * .95); Uu.push(0, acc / (4 * u), .5, acc / (4 * u)); if (i) { const q = (i - 1) * 2; Ii.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } });
      const rg = new TT.BufferGeometry(); rg.setAttribute('position', new TT.Float32BufferAttribute(Pp, 3)); rg.setAttribute('uv', new TT.Float32BufferAttribute(Uu, 2)); rg.setIndex(Ii); rg.computeVertexNormals(); const rm = new TT.Mesh(rg, wm); rm.renderOrder = 1; g.add(rm); live = true; }
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 5 : 8); k++) { const a = k / 8 * 6.283 + R() * .5, r = 170 + R() * 90, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 80 + R() * 40, Math.sin(a) * r); m.scale.set(28 + R() * 20, 9 + R() * 5, 15 + R() * 8); m.rotation.y = R() * 6; g.add(m); } }
    const D = { kapA: { geo: geo('jgKapA', () => kapok(1, 1)), two: true, cast: true }, kapL: { geo: geo('jgKapL', () => kapok(2, 0)), cast: true }, jpalm0: { geo: geo('palm0', () => palm(1)), two: true, cast: true }, jpalm1: { geo: geo('palm1', () => palm(2)), two: true, cast: true }, banana0: { geo: geo('jgBan0', () => banana(2)), two: true, cast: true }, banana1: { geo: geo('jgBan1', () => banana(3)), two: true, cast: true },
      fern: { geo: geo('jgFern', () => fern(1)), two: true }, heli: { geo: geo('jgHeli', () => heliconia(1)), two: true }, mrock: { geo: geo('jgRock', () => mossRock(1)), cast: true }, gate: { geo: geo('jgGate', gateArch), two: true, cast: true }, face: { geo: geo('jgFace', () => faceTower(1)), cast: true }, log: { geo: geo('jgLog', jlog), cast: true }, block: { geo: geo('jgBlock', jblock), cast: true }, snag: { geo: geo('jgSnag', jsnag), cast: true }, shroom: { geo: geo('jgShroom', jshroom) }, orchid: { geo: geo('jgOrchid', jorchid), two: true }, bfly: { geo: geo('jgBfly', jbfly), two: true }, idol0: { geo: geo('jgIdol0', () => idol(0)), cast: true }, idol1: { geo: geo('jgIdol1', () => idol(1)), cast: true }, col0: { geo: geo('jgCol0', () => ruinColumn(0)), two: true, cast: true }, col1: { geo: geo('jgCol1', () => ruinColumn(1)), two: true, cast: true }, chill: { geo: geo('jgHill', () => canopyHill(1)) } };
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  /* =====================================================================
     ファクトリー — a works yard: sheds with saw-tooth roofs, tanks and pipes, chimneys, a container stack under a gantry, fork-lifts about
     ===================================================================== */
  const stripeC = (a, b, k, ax) => (x, y, z, out) => out.copy(col(Math.sin((ax === 'y' ? y : ax === 'a' ? Math.atan2(z, x) : x + z) * k) > 0 ? a : b));
  function silo(seed) { const mb = new MB(), R = rng(seed), body = (x, y, z, out) => out.copy(col('#b9c0c8')).lerp(col('#e6eaee'), clamp(y / 3, 0, 1)).multiplyScalar(Math.abs(Math.sin(y * 5.2)) < .12 ? .78 : (Math.sin(Math.atan2(z, x) * 14) > .9 ? .9 : 1));
    mb.cyl(.9, .9, 2.8, 16, 0, .3, 0, body, true); mb.cyl(1.0, 1.0, .3, 16, 0, 0, 0, '#6f747c'); mb.add(new (T().ConeGeometry)(.92, .45, 16).translate(0, .225, 0), mat(0, 3.1, 0), '#c9ced6'); mb.cyl(.12, .12, .3, 8, 0, 3.5, 0, '#8a9098');
    mb.box(.9, .22, .03, 0, 1.6, .9, seed & 1 ? '#e8323a' : '#3a8fe0'); for (let k = 0; k < 14; k++) mb.box(.22, .02, .02, .7, .4 + k * .2, .62, '#4a4f58', -.8); for (const s of [-.1, .1]) mb.box(.02, 2.8, .02, .7 + s * .7, .35, .62 - s * .7, '#4a4f58');
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; mb.box(.02, .2, .02, Math.cos(a) * .86, 3.1, Math.sin(a) * .86, '#f2c230'); } mb.cyl(.88, .88, .02, 12, 0, 3.3, 0, '#f2c230', true); return mb.geo(); }
  function hall() {   // a long shed: brick below, glazing above, a saw-tooth roof with north lights, roller doors, a loading dock
    const mb = new MB(), L = 9, Dp = 4, H = 1.9, brick = (x, y, z, out) => out.copy(col('#8e4a36')).lerp(col('#b0644a'), clamp(y / H, 0, 1)).multiplyScalar(Math.sin(y * 34) > .8 ? .82 : 1);
    mb.box(L, H, Dp, 0, 0, 0, brick); mb.box(L + .1, .14, Dp + .1, 0, 0, 0, '#5a5650'); mb.box(L + .06, .08, Dp + .06, 0, H - .04, 0, '#d9d2c4');
    for (let k = 0; k < 6; k++) { const x0 = -L / 2 + k * L / 6, x1 = x0 + L / 6, zf = Dp / 2, zb = -Dp / 2; mb.quad([x0, H, zf], [x0, H, zb], [x0, H + .7, zb], [x0, H + .7, zf], '#9fd0e6'); mb.quad([x0, H + .7, zf], [x0, H + .7, zb], [x1, H, zb], [x1, H, zf], k & 1 ? '#6f747c' : '#7d838b'); for (const z of [zf, zb]) z > 0 ? mb.tri([x0, H, z], [x1, H, z], [x0, H + .7, z], brick) : mb.tri([x1, H, z], [x0, H, z], [x0, H + .7, z], brick); for (let q = 1; q < 4; q++) mb.box(.03, .7, .03, x0 + .005, H, zb + q * Dp / 4, '#4a4f58'); }
    for (let k = 0; k < 4; k++) { const x = -3.3 + k * 2.2; mb.quad([x - .7, .1, Dp / 2 + .004], [x + .7, .1, Dp / 2 + .004], [x + .7, 1.2, Dp / 2 + .004], [x - .7, 1.2, Dp / 2 + .004], stripeC('#c9ced6', '#aab0b8', 46, 'y')); mb.box(1.5, .08, .06, x, 1.2, Dp / 2, '#f2c230'); mb.box(.4, .26, .03, x, 1.42, Dp / 2 + .01, '#1f2a3a'); }
    for (let k = 0; k < 14; k++) { const x = -L / 2 + .45 + k * .62; mb.quad([x - .2, 1.36 - (k % 4 === 1 ? 2 : 0) * 0, -Dp / 2 - .004], [x - .2, 1.7, -Dp / 2 - .004], [x + .2, 1.7, -Dp / 2 - .004], [x + .2, 1.36, -Dp / 2 - .004], k % 5 === 2 ? '#ffe9a8' : '#3b5f80'); }
    mb.box(L * .7, .3, .9, 0, 0, Dp / 2 + .45, '#8a8f98'); for (let k = 0; k < 9; k++) mb.box(.3, .31, .02, -L * .33 + k * .76, 0, Dp / 2 + .9, k & 1 ? '#f2c230' : '#2a2c33'); for (const s of [-1, 1]) { mb.cyl(.2, .2, 1.1, 8, s * 3.6, H + .7, -.8, '#8a9098'); mb.add(new (T().ConeGeometry)(.3, .2, 8).translate(0, .1, 0), mat(s * 3.6, H + 1.8, -.8), '#6f747c'); } return mb.geo(); }
  function stack(seed) { const mb = new MB(); mb.add(new (T().CylinderGeometry)(.34, .5, 6, 12, 1, true).translate(0, 3, 0), null, (x, y, z, out) => out.copy(col(Math.floor(y / .75) % 2 ? '#e8e4dc' : '#c9453a')).multiplyScalar(.9 + .1 * Math.sin(Math.atan2(z, x) * 2))); mb.cyl(.56, .6, .3, 12, 0, 0, 0, '#6f6a62'); mb.cyl(.38, .38, .08, 12, 0, 6, 0, '#4a4f58', true);
    for (let k = 0; k < 6; k++) mb.add(lump(0, k + seed, .25), mat(.2 + k * .34, 6.3 + k * .34, k * .1, k, .34 + k * .13), k < 2 ? '#d9dde2' : '#eef1f4'); return mb.geo(); }
  function coolTower() { const mb = new MB(), n = 14, prof = [[1.3, 0], [1.05, .8], [.9, 1.6], [.86, 2.2], [.92, 2.8], [1.0, 3.2]], c = (x, y, z, out) => out.copy(col('#b0aca4')).lerp(col('#dedad2'), clamp(y / 3.2, 0, 1)).multiplyScalar(Math.sin(y * 9) > .9 ? .9 : 1);
    for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; mb.quad([Math.cos(a0) * r0, y0, Math.sin(a0) * r0], [Math.cos(a0) * r1, y1, Math.sin(a0) * r1], [Math.cos(a1) * r1, y1, Math.sin(a1) * r1], [Math.cos(a1) * r0, y0, Math.sin(a1) * r0], c); }
    for (let k = 0; k < 7; k++) mb.add(lump(0, k, .25), mat((k % 3 - 1) * .3 + k * .12, 3.4 + k * .3, (k % 2) * .3, k, .5 + k * .1), '#f4f6f8'); return mb.geo(); }
  function container() { const mb = new MB(); mb.box(2.4, 1.0, 1.0, 0, 0, 0, (x, y, z, out) => out.copy(col('#ffffff')).multiplyScalar(Math.sin(x * 26) > 0 ? 1 : .84)); mb.box(2.44, .06, 1.04, 0, 0, 0, '#d0d0d0'); mb.box(2.44, .06, 1.04, 0, .97, 0, '#d8d8d8'); for (const s of [-1, 1]) for (const k of [-.25, .25]) mb.box(.02, .8, .03, 1.205, .1, s * k, '#bdbdbd'); mb.box(.01, .9, .02, 1.21, .05, 0, '#9a9a9a'); return mb.geo(); }
  function gantry() { const mb = new MB(), y = '#f2c230', d = '#3b3f48'; for (const sx of [-1, 1]) { for (const sz of [-1, 1]) mb.add(new (T().BoxGeometry)(.16, 4.2, .16).translate(0, 2.1, 0), mat(sx * 3.6, 0, sz * .9, 0, 1, 1, 1, sz * -.16, 0), y); mb.box(.2, .2, 2.6, sx * 3.6, 0, 0, d); mb.box(.14, .14, 1.4, sx * 3.6, 2.0, 0, y); }
    mb.box(8.4, .5, .5, 0, 4.1, 0, y); for (let k = 0; k < 14; k++) mb.box(.3, .51, .02, -3.9 + k * .6, 4.1, .25, k & 1 ? y : d); mb.box(.9, .4, .8, 1.2, 3.7, 0, d); mb.box(.6, .5, .5, 1.2, 3.2, .5, '#e8e4dc'); mb.quad([.92, 3.3, .752], [1.48, 3.3, .752], [1.48, 3.6, .752], [.92, 3.6, .752], '#3b5f80');
    for (const s of [-.2, .2]) mb.box(.02, 1.5, .02, 1.2 + s, 2.2, 0, d); mb.box(.7, .1, .5, 1.2, 2.1, 0, y); return mb.geo(); }
  function forklift() { const mb = new MB(), y = '#ffffff'; mb.box(.5, .3, .8, 0, .12, -.1, y); mb.box(.5, .2, .3, 0, .42, -.36, '#2a2c33'); for (const s of [-1, 1]) { mb.box(.03, .6, .03, s * .22, .42, .2, '#2a2c33'); mb.box(.03, .6, .03, s * .22, .42, -.2, '#2a2c33'); mb.box(.04, 1.0, .05, s * .16, .1, .34, '#3b3f48'); mb.box(.06, .03, .5, s * .14, .14, .6, '#8a9098'); for (const z of [.18, -.32]) mb.add(new (T().CylinderGeometry)(.13, .13, .1, 9).rotateZ(Math.PI / 2), mat(s * .27, .13, z), '#2a2c33'); }
    mb.box(.5, .03, .46, 0, 1.02, 0, '#2a2c33'); mb.box(.4, .3, .4, 0, .16, .66, '#a67c4c'); mb.box(.46, .03, .46, 0, .14, .66, '#c9a26a'); mb.add(new (T().OctahedronGeometry)(.05, 0), mat(0, 1.08, -.1), '#ff8a1f'); return mb.geo(); }
  function barrel() { const mb = new MB(); mb.cyl(.2, .2, .56, 10, 0, 0, 0, (x, y, z, out) => out.copy(col('#ffffff')).multiplyScalar(Math.abs(y - .19) < .025 || Math.abs(y - .38) < .025 ? .7 : 1)); mb.cyl(.17, .17, .01, 10, 0, .56, 0, '#d0d0d0'); return mb.geo(); }
  function pallet() { const mb = new MB(); mb.box(.8, .08, .8, 0, 0, 0, '#c9a26a'); mb.box(.36, .34, .36, -.2, .08, -.2, '#b98e5c'); mb.box(.36, .34, .36, .2, .08, -.18, '#a67c4c', .1); mb.box(.36, .34, .36, -.18, .08, .2, '#a67c4c'); mb.box(.36, .34, .36, 0, .42, -.05, '#c9a26a', .3); return mb.geo(); }
  function barrier() { const mb = new MB(); mb.box(1, .16, .34, .5, 0, 0, '#b9b4aa'); mb.box(1, .3, .16, .5, .16, 0, (x, y, z, out) => out.copy(col(Math.floor(x * 5 + 100) % 2 ? '#f2c230' : '#2a2c33'))); return mb.geo(); }
  function floodlight() { const mb = new MB(); mb.cyl(.05, .08, 4, 6, 0, 0, 0, '#6f747c'); mb.box(.9, .4, .1, 0, 4, 0, '#3b3f48'); for (let k = 0; k < 6; k++) mb.box(.22, .14, .02, -.28 + (k % 3) * .28, 4.04 + (k / 3 | 0) * .18, .06, '#fff6c8'); return mb.geo(); }
  function tankWagon() { const mb = new MB(); mb.add(new (T().CylinderGeometry)(.42, .42, 2.2, 12).rotateZ(Math.PI / 2), mat(0, .78, 0), (x, y, z, out) => out.copy(col('#ffffff')).multiplyScalar(Math.abs(Math.sin(x * 3.4)) < .1 ? .75 : 1)); mb.box(2.4, .1, .7, 0, .3, 0, '#3b3f48'); mb.cyl(.14, .14, .16, 8, 0, 1.2, 0, '#8a9098'); for (const x of [-.8, .8]) for (const s of [-1, 1]) mb.add(new (T().CylinderGeometry)(.16, .16, .08, 9).rotateX(Math.PI / 2), mat(x, .16, s * .3), '#2a2c33'); return mb.geo(); }
  function factory(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 41), N1 = noise2(101);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#5f8fb4'], [.55, '#8fb0c8'], [.8, '#bcccd4'], [.88, '#d6d8d2'], [.915, '#e2ddd0'], [1, '#e2ddd0']]);
    const AX = HW + 4.6 * u, AZ = HD + 4.0 * u, RWD = 1.5 * u;
    const RN = rIn + 18 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN);
    const SC = Scatter(g), AO = [], KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .34 : a]), hz = (c, x, z) => c.lerp(col('#d9dad4'), sstep(80, 280, Math.hypot(x, z)) * .65), tint = k => new TT.Color(k, k, k);
    const put = (kind, x, z, sc, ry, sr, tn, sy) => { SC.put(kind, x, 0, z, sc, ry || 0, hz(tn || tint(1), x, z), sy); if (sr) shade(x, z, sr); };
    const CC = ['#c9453a', '#2f6fb0', '#e0a020', '#3f9a5a', '#e8e4dc', '#7a4a8a', '#d86a2a'].map(h => col(h).clone());
    const pts = (() => { const Pp = [], r = 1.3 * u, arc = (cx, cz, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; Pp.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; arc(AX - r, AZ - r, 0); arc(-AX + r, AZ - r, Math.PI / 2); arc(-AX + r, -AZ + r, Math.PI); arc(AX - r, -AZ + r, Math.PI * 1.5); Pp.push(Pp[0]); return spline(Pp, .6 * u); })();
    // (2026-12-05 作り込み) storage bays outside the road on both sides and along the near side; keep-clear boxes at the road's outer corners
    const BAYS = [], HATCH = [], PUD = [];
    for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) BAYS.push([sg * (AX + RWD / 2 + 2.0 * u), -AZ * .7 + k * AZ * .45, (sg < 0 ? 'A' : 'B') + (k + 1), sg * Math.PI / 2]);
    for (let k = 0; k < 5; k++) { const x = -AX * .8 + k * AX * .4; if (Math.abs(x - AX * .45) > 2.6 * u) BAYS.push([x, AZ + RWD / 2 + 2.0 * u, 'C' + (k + 1), 0]); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) HATCH.push([sx * (AX + RWD / 2 + 1.6 * u), sz * (AZ + RWD / 2 + 1.5 * u)]);
    // --- the yard's floor ---
    x2.fillStyle = '#a7a59c'; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2);
    { const Rp = rng(seed + 51);
      for (let i = 0; i < 700; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.8 + Rp() * 4) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r), t = Rp() < .5 ? 'rgba(120,118,110,' : 'rgba(200,198,188,'; gr.addColorStop(0, t + (.15 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      x2.strokeStyle = 'rgba(70,68,62,.5)'; x2.lineWidth = .05 * u; for (let k = -Math.ceil(RN / (3 * u)); k <= RN / (3 * u); k++) { x2.beginPath(); x2.moveTo(k * 3 * u, -RN); x2.lineTo(k * 3 * u, RN); x2.stroke(); x2.beginPath(); x2.moveTo(-RN, k * 3 * u); x2.lineTo(RN, k * 3 * u); x2.stroke(); }
      for (let i = 0; i < 60; i++) { const px = (Rp() * 2 - 1) * RN * .7, pz = (Rp() * 2 - 1) * RN * .7, r = (.3 + Rp() * 1.1) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, `rgba(30,28,26,${.3 + Rp() * .3})`); gr.addColorStop(1, 'rgba(30,28,26,0)'); x2.fillStyle = gr; x2.beginPath(); x2.ellipse(px, pz, r, r * (.5 + Rp() * .5), Rp() * 3, 0, 6.2832); x2.fill(); }
      for (let i = 0; i < 40; i++) { let px = (Rp() * 2 - 1) * RN * .7, pz = (Rp() * 2 - 1) * RN * .7, a = Rp() * 6.28; x2.strokeStyle = 'rgba(60,58,52,.5)'; x2.lineWidth = .03 * u; x2.beginPath(); x2.moveTo(px, pz); for (let q = 0; q < 7; q++) { a += (Rp() - .5) * 1.2; px += Math.cos(a) * .4 * u; pz += Math.sin(a) * .4 * u; x2.lineTo(px, pz); } x2.stroke(); }
      // the fork-lifts' road round the course: darker, worn, yellow at its edges, arrows; a green walkway inside it
      x2.lineJoin = 'round'; pathOf(x2, pts); x2.strokeStyle = '#7d7c76'; x2.lineWidth = RWD; x2.stroke(); for (const off of [-1, 1]) { x2.beginPath(); pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], pp = pts[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * off * RWD / 2, z = p[1] + dx / L * off * RWD / 2; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.strokeStyle = '#f2c230'; x2.lineWidth = .09 * u; x2.stroke(); }
      x2.setLineDash([.5 * u, .5 * u]); pathOf(x2, pts); x2.strokeStyle = 'rgba(255,255,255,.7)'; x2.lineWidth = .06 * u; x2.stroke(); x2.setLineDash([]);
      for (let i = 4; i < pts.length - 2; i += 9) { const p = pts[i], q = pts[i + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]); x2.save(); x2.translate(p[0] + Math.sin(a) * RWD * .24, p[1] - Math.cos(a) * RWD * .24); x2.rotate(a); x2.fillStyle = '#f4f4ee'; x2.beginPath(); x2.moveTo(.4 * u, 0); x2.lineTo(.1 * u, -.16 * u); x2.lineTo(.1 * u, -.06 * u); x2.lineTo(-.3 * u, -.06 * u); x2.lineTo(-.3 * u, .06 * u); x2.lineTo(.1 * u, .06 * u); x2.lineTo(.1 * u, .16 * u); x2.fill(); x2.restore(); }
      // loading bays along the far side: numbered boxes; a helipad-like turning circle on the near side
      for (let k = 0; k < 6; k++) { const x = -AX + 1.2 * u + k * (2 * AX - 2.4 * u) / 5, z = -AZ - RWD / 2 - 1.5 * u; x2.strokeStyle = '#f2c230'; x2.lineWidth = .08 * u; x2.strokeRect(x - .9 * u, z - 1.1 * u, 1.8 * u, 2.2 * u); x2.fillStyle = 'rgba(242,194,48,.85)'; x2.font = `900 ${.9 * u}px sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(String(k + 1), x, z); }
      { const cx = AX * .45, cz = AZ + RWD / 2 + 3.2 * u; x2.strokeStyle = '#f4f4ee'; x2.lineWidth = .12 * u; x2.beginPath(); x2.arc(cx, cz, 1.9 * u, 0, 6.2832); x2.stroke(); x2.fillStyle = '#f4f4ee'; x2.font = `900 ${2.0 * u}px sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('H', cx, cz + .1 * u); }
      // (2026-12-05 ユーザー：グリーンヒルズの水準まで作り込む) a worked floor: slabs each its own grey, a green walkway with zebra crossings,
      // hatched keep-clear boxes, storage bays lettered on the concrete, tyre marks on the road, puddles holding the sky, drains and manholes
      { const Rq = rng(seed + 71), G3 = 3 * u, n = Math.ceil(RN / G3);
        for (let ix = -n; ix < n; ix++) for (let iz = -n; iz < n; iz++) { if (Math.hypot(ix * G3, iz * G3) > rIn + 22 * u) continue; const k = Rq(); x2.fillStyle = k < .33 ? `rgba(60,60,58,${.05 + Rq() * .09})` : k < .66 ? `rgba(240,238,228,${.05 + Rq() * .1})` : `rgba(150,140,120,${.04 + Rq() * .08})`; x2.fillRect(ix * G3 + .03 * u, iz * G3 + .03 * u, G3 - .06 * u, G3 - .06 * u); if (Rq() < .1) { x2.fillStyle = 'rgba(86,84,78,.55)'; x2.fillRect(ix * G3 + .03 * u, iz * G3 + .03 * u, G3 - .06 * u, G3 - .06 * u); } }
        const walk = pts.map((p, i2) => { const q = pts[Math.min(pts.length - 1, i2 + 1)], pp = pts[Math.max(0, i2 - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1; return [p[0] - dz / L * (RWD / 2 + .62 * u), p[1] + dx / L * (RWD / 2 + .62 * u)]; });
        pathOf(x2, walk); x2.strokeStyle = '#f4f4ee'; x2.lineWidth = .72 * u; x2.stroke(); pathOf(x2, walk); x2.strokeStyle = '#3f9a5a'; x2.lineWidth = .6 * u; x2.stroke(); pathOf(x2, walk); x2.strokeStyle = 'rgba(30,70,40,.25)'; x2.lineWidth = .2 * u; x2.stroke();
        for (let i2 = 6; i2 < pts.length - 2; i2 += 14) { const p = pts[i2], q = pts[i2 + 1], a2 = Math.atan2(q[1] - p[1], q[0] - p[0]); x2.save(); x2.translate(p[0], p[1]); x2.rotate(a2); x2.fillStyle = '#f4f4ee'; for (let k = -3; k <= 3; k++) x2.fillRect(-.34 * u, k * .2 * u - .06 * u, .68 * u, .12 * u); x2.restore(); }
        for (let i2 = 0; i2 < 70; i2++) { const k0 = (Rq() * (pts.length - 12)) | 0, off = (Rq() - .5) * RWD * .7; x2.beginPath(); for (let k = 0; k < 4 + (Rq() * 7 | 0); k++) { const p = pts[k0 + k], q = pts[k0 + k + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * off, z = p[1] + dx / L * off; k ? x2.lineTo(x, z) : x2.moveTo(x, z); } x2.strokeStyle = `rgba(28,26,24,${.14 + Rq() * .2})`; x2.lineWidth = (.07 + Rq() * .05) * u; x2.stroke(); }
        const bay = (cx, cz, wd, dp, lab, rot) => { x2.save(); x2.translate(cx, cz); x2.rotate(rot); x2.strokeStyle = '#f4f4ee'; x2.lineWidth = .07 * u; x2.strokeRect(-wd / 2, -dp / 2, wd, dp); x2.fillStyle = 'rgba(244,244,238,.85)'; x2.font = `900 ${.5 * u}px sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(lab, 0, dp / 2 - .36 * u); x2.restore(); };
        for (const [bx, bz, lab, rot] of BAYS) bay(bx, bz, 1.5 * u, 1.9 * u, lab, rot);
        for (const [cx, cz] of HATCH) { x2.save(); x2.translate(cx, cz); x2.beginPath(); x2.rect(-1.0 * u, -.8 * u, 2.0 * u, 1.6 * u); x2.clip(); x2.strokeStyle = '#f2c230'; x2.lineWidth = .09 * u; for (let k = -8; k < 9; k++) { x2.beginPath(); x2.moveTo(k * .4 * u - 1 * u, -1 * u); x2.lineTo(k * .4 * u + 1 * u, 1 * u); x2.stroke(); } x2.restore(); x2.strokeStyle = '#f2c230'; x2.lineWidth = .1 * u; x2.strokeRect(cx - 1.0 * u, cz - .8 * u, 2.0 * u, 1.6 * u); }
        for (let i2 = 0; i2 < 34; i2++) { const a0 = Rq() * 6.283, rr0 = rIn * .55 + Rq() * 16 * u, px = Math.cos(a0) * rr0, pz = Math.sin(a0) * rr0, r = (.35 + Rq() * .9) * u; if (dBoard(px, pz) < 1.3 * u) continue; const ro = Rq() * 3, sq = .45 + Rq() * .4; PUD.push([px, pz, r * .8, ro, sq]); x2.save(); x2.translate(px, pz); x2.rotate(ro); x2.scale(1, sq); const gr = x2.createRadialGradient(0, 0, r * .2, 0, 0, r); gr.addColorStop(0, 'rgba(96,128,156,.75)'); gr.addColorStop(.8, 'rgba(70,84,98,.6)'); gr.addColorStop(1, 'rgba(60,62,66,0)'); x2.fillStyle = gr; x2.beginPath(); x2.arc(0, 0, r, 0, 6.2832); x2.fill(); x2.fillStyle = 'rgba(226,238,246,.5)'; x2.beginPath(); x2.ellipse(-r * .25, -r * .2, r * .3, r * .1, .3, 0, 6.2832); x2.fill(); x2.restore(); }
        for (let i2 = 0; i2 < 40; i2++) { const px = Math.round((Rq() * 2 - 1) * 7) * G3 + G3 / 2, pz = Math.round((Rq() * 2 - 1) * 7) * G3 + G3 / 2; if (dBoard(px, pz) < 1.2 * u || segD(px, pz, pts) < RWD * .6) continue; if (i2 % 3) { x2.fillStyle = 'rgba(110,60,30,.22)'; x2.fillRect(px - .12 * u, pz, .24 * u, 1.3 * u); x2.fillStyle = '#3a3c42'; x2.fillRect(px - .3 * u, pz - .2 * u, .6 * u, .4 * u); x2.fillStyle = '#17181c'; for (let k = 0; k < 5; k++) x2.fillRect(px - .26 * u + k * .11 * u, pz - .16 * u, .06 * u, .32 * u); } else { x2.fillStyle = '#4a4c52'; x2.beginPath(); x2.arc(px, pz, .32 * u, 0, 6.2832); x2.fill(); x2.strokeStyle = '#2a2c30'; x2.lineWidth = .05 * u; x2.beginPath(); x2.arc(px, pz, .22 * u, 0, 6.2832); x2.moveTo(px - .2 * u, pz); x2.lineTo(px + .2 * u, pz); x2.moveTo(px, pz - .2 * u); x2.lineTo(px, pz + .2 * u); x2.stroke(); } } }
      // the board's own apron: a plinth of smooth screed hugging its outline, a hazard band round it; the shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [tx, tz] of tiles) { x2.moveTo(tx + r, tz); x2.arc(tx, tz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.7, '#2a2c33'); layer({ x: x2, s, scratch: (() => { const c = document.createElement('canvas'); c.width = c.height = W; return c; })() }, [-HW - tr * 4.4, -HD - tr * 4.4, HW + tr * 4.4, HD + tr * 4.4], x => { x.fillStyle = '#fff'; x.beginPath(); for (const [tx, tz] of tiles) { x.moveTo(tx + tr * 3.6, tz); x.arc(tx, tz, tr * 3.6, 0, 6.2832); } x.fill(); }, x => stripes(x, 0, 0, Math.hypot(HW, HD) + tr * 5, .7854, .34 * u, '#f2c230', '#2a2c33'));
      U(tr * 3.2, '#8f8e88'); U(tr * 3.1, '#bcbab2');
      // (2026-12-05 作り込み) the plinth is plated: steel floor plates bolted down in courses, every third one worn bright, a gutter round the board
      layer({ x: x2, s, scratch: (() => { const c = document.createElement('canvas'); c.width = c.height = W; return c; })() }, [-HW - tr * 4.4, -HD - tr * 4.4, HW + tr * 4.4, HD + tr * 4.4], x => { x.fillStyle = '#fff'; x.beginPath(); for (const [tx, tz] of tiles) { x.moveTo(tx + tr * 3.05, tz); x.arc(tx, tz, tr * 3.05, 0, 6.2832); } x.fill(); }, x => { const Rq = rng(seed + 77), G = .5 * u, n = Math.ceil((Math.hypot(HW, HD) + tr * 5) / G); x.fillStyle = '#9ea2a6'; x.fillRect(-n * G, -n * G, 2 * n * G, 2 * n * G);
        for (let ix = -n; ix < n; ix++) for (let iz = -n; iz < n; iz++) { const ox = (iz & 1) * G / 2, k = Rq(); x.fillStyle = k < .3 ? '#b4b8bc' : k < .6 ? '#8c9096' : k < .7 ? '#c8ccd0' : '#a2a6aa'; x.fillRect(ix * G + ox + .03 * u, iz * G + .03 * u, G - .06 * u, G - .06 * u); x.fillStyle = 'rgba(40,42,48,.7)'; for (const [dx, dz] of [[.1, .1], [.9, .1], [.1, .9], [.9, .9]]) { x.beginPath(); x.arc(ix * G + ox + dx * G, iz * G + dz * G, .028 * u, 0, 6.2832); x.fill(); }
          if (k > .82) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = .03 * u; for (let q = 0; q < 4; q++) { x.beginPath(); x.moveTo(ix * G + ox + (.25 + q * .15) * G, iz * G + .25 * G); x.lineTo(ix * G + ox + (.35 + q * .15) * G, iz * G + .75 * G); x.stroke(); } } } });
      for (let i = 0; i < 300; i++) { const tl = tiles[(Rp() * tiles.length) | 0], a = Rp() * 6.283, dd = tr * (1.2 + Rp() * 1.8), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .1 * u) continue; x2.fillStyle = Rp() < .5 ? 'rgba(90,88,82,.3)' : 'rgba(230,228,220,.35)'; x2.beginPath(); x2.ellipse(x, z, (.08 + Rp() * .2) * u, (.04 + Rp() * .08) * u, Rp() * 3, 0, 6.2832); x2.fill(); }
      for (const [k, a] of [[1.6, .08], [1.42, .1], [1.26, .13], [1.12, .2]]) U(tr * k, `rgba(20,22,28,${a})`); }

    /* --- what stands --- */
    // far side: the shed, chimneys and a cooling tower behind it, floodlights
    { const hx = -AX * .15, hz2 = -AZ - RWD / 2 - 7.6 * u, sc = o * 3.0; one(g, 'fcHall', hall, hx, 0, hz2, sc, 0).receiveShadow = true; shade(hx, hz2, 5.2 * sc * .6, .4); keep(hx, hz2, 9.2 * sc * .5);
      for (const [dx, dz, s2] of [[-6, -6, 1.5], [-2.5, -7.5, 1.9], [9, -5.5, 1.6]]) { const x = hx + dx * u, z = hz2 + dz * u; SC.put('stack', x, 0, z, o * s2, 0, hz(tint(1), x, z)); shade(x, z, .8 * u); }
      SC.put('cool', hx + 14 * u, 0, hz2 - 3 * u, o * 5, 0, hz(tint(1), hx + 14 * u, hz2)); SC.put('cool', hx + 19.5 * u, 0, hz2 - 6 * u, o * 5.6, 1, hz(tint(1), hx + 19 * u, hz2)); shade(hx + 14 * u, hz2 - 3 * u, 2.6 * u); }
    // right: the tank farm, pipes running from it on trestles round the back of the course
    { const tx = AX + RWD / 2 + 3.4 * u, tz = -AZ * .5; for (const [dx, dz, s2] of [[0, 0, 1.5], [2.7, .6, 1.3], [1.2, -2.6, 1.7], [3.6, -2.2, 1.2]]) { const x = tx + dx * u, z = tz + dz * u; SC.put('silo' + ((dx * 3 | 0) & 1), x, 0, z, o * s2, R() * 6, hz(tint(.96 + R() * .08), x, z)); shade(x, z, 1.0 * o * s2 * 1.1, .4); keep(x, z, 1.2 * u); }
      const mb = new MB(), run = spline([[tx - .6 * u, tz + .4 * u], [AX + RWD / 2 + .9 * u, -AZ * .2], [AX + RWD / 2 + .8 * u, -AZ - RWD / 2 - .9 * u], [AX * .3, -AZ - RWD / 2 - 3.3 * u], [-AX - RWD / 2 - 1 * u, -AZ - RWD / 2 - 3.1 * u], [-AX - RWD / 2 - 5 * u, -AZ * .6]], .9 * u);
      run.forEach((p, i) => { if (!i) return; const q = run[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], L = Math.hypot(dx, dz), a = Math.atan2(dx, dz); for (const [off, yy, r, c] of [[-.14, .62, .07, '#c9453a'], [.02, .62, .09, '#d9dde2'], [.2, .62, .06, '#3f9a5a']]) mb.add(new TT.CylinderGeometry(r * u, r * u, L * 1.04, 6, 1, true).rotateX(Math.PI / 2), mat((p[0] + q[0]) / 2 + Math.cos(a) * off * u, yy * u, (p[1] + q[1]) / 2 - Math.sin(a) * off * u, a), c); if (i % 2 === 0) { mb.push(mat(p[0], 0, p[1], a)); for (const sx of [-.3, .34]) mb.box(.05 * u, .56 * u, .05 * u, sx * u, 0, 0, '#4a4f58'); mb.box(.74 * u, .05 * u, .07 * u, .02 * u, .5 * u, 0, '#4a4f58'); mb.pop(); if (i % 4 === 0) shade(p[0], p[1], .5 * u, .25); } });
      const pm = new TT.Mesh(mb.geo(), vegMat()); pm.castShadow = true; g.add(pm); run.forEach(p => keep(p[0], p[1], .7 * u)); }
    // left: containers stacked under the gantry; a rail siding with tank wagons beyond
    { const cx = -AX - RWD / 2 - 4.6 * u, cz = -AZ * .1, cs = o * 1.5; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < (i === 1 ? 3 : 2) - (j === 3 ? 1 : 0); k++) { if (R() < .12 && k) continue; SC.put('cont', cx + (i - 1) * 1.15 * cs, k * 1.0 * cs, cz + (j - 1.5) * 2.5 * cs, cs, Math.PI / 2 + (R() - .5) * .03, hz(CC[(i * 5 + j * 3 + k * 2) % CC.length].clone(), cx, cz)); }
      shade(cx, cz, 3.6 * u, .42); keep(cx, cz, 4.6 * u); one(g, 'fcGantry', gantry, cx, 0, cz + .4 * u, o * 1.25, 0); for (const sx of [-1, 1]) shade(cx + sx * 3.6 * o * 1.25, cz + .4 * u, .9 * u, .3);
      for (let k = 0; k < 5; k++) { const x = cx - 5.4 * u, z = cz - 6 * u + k * 2.75 * u; SC.put('wagon', x, .06 * u, z, o * 1.5, Math.PI / 2, hz(CC[(k * 3 + 1) % CC.length].clone().lerp(new TT.Color(1, 1, 1), .5), x, z)); shade(x, z, 1.3 * u, .3); } }
    // about the yard: barrels (some of them the green stuff), pallets, barriers along the road, the lights
    for (let i = 0; i < (lo ? 26 : 44); i++) { const a = R() * 6.283, r = Math.hypot(AX, AZ) * (.75 + R() * 1.0), cx = Math.cos(a) * r, cz = Math.sin(a) * r; if (segD(cx, cz, pts) < RWD * .5 + 1.1 * u || dBoard(cx, cz) < 2.2 * u || !free(cx, cz, 1.3 * u) || (cz > 0 && Math.abs(cx) < AX && cz < AZ + 2 * u && R() < .5)) continue; keep(cx, cz, 1.4 * u); shade(cx, cz, 1.0 * u, .3);
      if (R() < .5) { const n = 3 + (R() * 5 | 0), c = R() < .4 ? col('#6fdc3c').clone() : CC[(R() * CC.length) | 0]; for (let q = 0; q < n; q++) { const b = q * 2.4 + R(), dd = (q ? .28 + (q % 3) * .16 : 0) * u; SC.put('barrel', cx + Math.cos(b) * dd, q > 3 && R() < .5 ? .56 * o * 1.2 : 0, cz + Math.sin(b) * dd, o * 1.2, R() * 6, c); } }
      else for (let q = 0; q < 1 + (R() * 3 | 0); q++) SC.put('pallet', cx + (q - .5) * .95 * u * (q ? 1 : 0), 0, cz + (R() - .5) * .3 * u, o * 1.3, (R() - .5) * .3, null); }
    // (2026-12-05 作り込み) the bays stocked: crates and sacks on pallets, cable drums, gas bottles in their cage, a hand truck left where
    // it stood; cones along the walkway; bollards at the keep-clear boxes. Inside the road, low things only: the board stays clear
    BAYS.forEach(([x, z, lab, rot], bi) => { if (!free(x, z, .9 * u)) return; keep(x, z, 1.3 * u); const kind = bi % 4; shade(x, z, .9 * u, .3);
      if (kind === 0) { for (let q = 0; q < 2; q++) { SC.put('pallet', x + (q - .5) * .85 * u, 0, z, o * 1.2, rot, null); for (let y = 0; y < 2 - q; y++) SC.put('crate', x + (q - .5) * .85 * u, (.12 + y * .52) * o * 1.2, z, o * 1.2, rot + (R() - .5) * .2, CC[(R() * CC.length) | 0].clone().lerp(new TT.Color(.8, .7, .5), .6)); } }
      else if (kind === 1) { for (let q = 0; q < 3; q++) SC.put('drum', x + (q - 1) * .55 * u, 0, z + (q & 1) * .3 * u, o * (1.1 + (q & 1) * .3), rot + q * .3, null); }
      else if (kind === 2) { SC.put('cage', x, 0, z, o * 1.3, rot, null); }
      else { SC.put('pallet', x, 0, z, o * 1.2, 0, null); for (let q = 0; q < 5; q++) SC.put('sack', x + ((q % 2) - .5) * .4 * u, (.12 + (q / 2 | 0) * .2) * o * 1.2, z + (R() - .5) * .15 * u, o * 1.2, (q & 1) * 1.57 + (R() - .5) * .3, null); SC.put('truck', x + .8 * u, 0, z + .5 * u, o * 1.2, R() * 6, null); } });
    for (let i = 3; i < pts.length - 2; i += 4) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * (RWD / 2 + 1.05 * u), z = p[1] + dx / L * (RWD / 2 + 1.05 * u); if (dBoard(x, z) > .9 * u) SC.put('cone', x, 0, z, o * .8, R() * 6, null); }
    for (const [cx, cz] of HATCH) for (const [dx, dz] of [[-1, -.8], [1, -.8], [1, .8], [-1, .8]]) SC.put('bollard', cx + dx * u, 0, cz + dz * u, o, 0, null);
    for (let i = 0; i < (lo ? 10 : 18); i++) { const tl = tiles[(R() * tiles.length) | 0], a2 = R() * 6.283, dd = tr * (3.6 + R() * 2.2), x = tl[0] + Math.cos(a2) * dd, z = tl[1] + Math.sin(a2) * dd; if (dBoard(x, z) < tr * 3.2 || segD(x, z, pts) < RWD / 2 + 1.3 * u) continue; const k = R(); if (k < .4) { SC.put('pallet', x, 0, z, o * 1.1, R() * 6, null); if (R() < .6) SC.put('sack', x, .13 * o * 1.1, z, o * 1.1, R() * 6, null); } else if (k < .7) SC.put('cone', x, 0, z, o * .8, R() * 6, null); else SC.put('barrel', x, 0, z, o * 1.1, R() * 6, CC[(R() * CC.length) | 0]); shade(x, z, .5 * u, .26); }
    for (let i = 2; i < pts.length - 2; i += 3) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; if ((i / 3 | 0) % 4 === 3) continue; const x = p[0] + dz / L * (RWD / 2 + .3 * u), z = p[1] - dx / L * (RWD / 2 + .3 * u); if (z > AZ * .5 && Math.abs(x) < AX * .8) continue; SC.put('barr', x, 0, z, L * 3 * .95, -Math.atan2(dz, dx), null, o * 1.2); }
    for (const [x, z] of [[-AX - 1.4 * u, -AZ - 1.4 * u], [AX + 1.4 * u, -AZ - 1.4 * u], [AX + 1.6 * u, AZ * .5], [-AX - 1.6 * u, AZ * .5]]) { put('flood', x, z, o * 1.25, Math.atan2(-x, -z), .3 * u); }
    // the far works: more sheds and stacks in the haze
    for (let i = 0; i < (lo ? 14 : 24); i++) { const a = R() * 6.283, r = rIn + (40 + R() * 150) * u * .8, x = Math.cos(a) * r, z = Math.sin(a) * r, k = R(); SC.put(k < .4 ? 'stack' : k < .7 ? 'cool' : 'silo' + (i & 1), x, 0, z, o * (k < .4 ? 3 + R() * 3 : k < .7 ? 8 + R() * 8 : 5 + R() * 5) * (1 + r / 200), R() * 6, hz(tint(.9), x, z)); }
    // the fork-lifts
    { const fm = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .5, flatShading: true }); LIVE.push(fm); const list = [], nA = lo ? 2 : 3, nB = 2; for (let i = 0; i < nA + nB; i++) { const fw = i < nA, k = fw ? i : i - nA; list.push({ bus: false, dir: fw ? 1 : -1, f: (k + (fw ? 0 : .3)) / (fw ? nA : nB), col: col(i % 2 ? '#ff8a1f' : '#f2c230').clone(), sp: 1.1 * u, s: .78 * u }); }
      const drive = ringCars(g, pts, RWD * .24, u, list, geo('fcFork', forklift), geo('fcFork', forklift), fm); drive(0); ANIM = drive; live = true; }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.25); gr.addColorStop(0, `rgba(24,24,30,${aa})`); gr.addColorStop(1, 'rgba(24,24,30,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, lo, det: .4, height: () => 0, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => out.copy(col('#a7a59c')).lerp(col('#7d7c76'), fbm(N1, x / 20, z / 20, 2) * .6).lerp(col('#d9dad4'), sstep(100, 300, Math.hypot(x, z)) * .7) });
    pools(g, PUD, () => .02 * u, '#6f8fa8', .6);
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false }); LIVE.push(cm); for (let k = 0; k < (lo ? 7 : 12); k++) { const a = k / 12 * 6.283 + R() * .5, r = 170 + R() * 100, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 70 + R() * 40, Math.sin(a) * r); m.scale.set(34 + R() * 24, 9 + R() * 5, 18 + R() * 10); m.rotation.y = R() * 6; g.add(m); } }
    const crate = () => { const mb = new MB(); mb.box(.6, .5, .6, 0, 0, 0, (x, y, z, out) => out.setRGB(1, 1, 1).multiplyScalar(.82 + .18 * (y / .5))); for (const sx of [-.27, .27]) for (const sz of [-.31, .31]) mb.box(.07, .5, .02, sx, 0, sz, '#8a7a5a'); mb.box(.62, .05, .62, 0, .46, 0, '#9a8a66'); return mb.geo(); };
    const drum = () => { const mb = new MB(); for (const sx of [-.2, .2]) mb.add(new TT.CylinderGeometry(.42, .42, .05, 14).rotateZ(Math.PI / 2), mat(sx, .42, 0), '#b98e58'); mb.add(new TT.CylinderGeometry(.26, .26, .36, 12, 1, true).rotateZ(Math.PI / 2), mat(0, .42, 0), (x, y, z, out) => out.copy(col(Math.sin(x * 70) > 0 ? '#22242a' : '#3a3c44'))); mb.add(new TT.CylinderGeometry(.07, .07, .46, 6).rotateZ(Math.PI / 2), mat(0, .42, 0), '#5a4a3a'); return mb.geo(); };
    const cage = () => { const mb = new MB(); mb.box(1.0, .06, .6, 0, 0, 0, '#5a5c62'); for (const [x, z] of [[-.48, -.28], [.48, -.28], [.48, .28], [-.48, .28]]) mb.box(.04, .9, .04, x, 0, z, '#f2c230'); for (const y of [.3, .6, .88]) { mb.box(1.0, .03, .03, 0, y, -.28, '#f2c230'); mb.box(1.0, .03, .03, 0, y, .28, '#f2c230'); mb.box(.03, .03, .6, -.48, y, 0, '#f2c230'); mb.box(.03, .03, .6, .48, y, 0, '#f2c230'); }
      for (let q = 0; q < 6; q++) { const x = -.34 + (q % 3) * .34, z = -.12 + (q / 3 | 0) * .24, c = ['#c9453a', '#2f6fb0', '#3f9a5a'][q % 3]; mb.cyl(.09, .09, .6, 8, x, .06, z, c, true); mb.add(new TT.IcosahedronGeometry(.09, 0), mat(x, .66, z, 0, 1, .6, 1), c); } return mb.geo(); };
    const sack = () => { const mb = new MB(); mb.add(lump(0, 3, .12), mat(0, .1, 0, 0, .32, .1, .2), grad('#b9a076', '#e6d6b0', 0, .2)); return mb.geo(); };
    const htruck = () => { const mb = new MB(); mb.box(.4, .03, .3, 0, .08, .1, '#c9453a'); for (const sx of [-.18, .18]) { mb.add(new TT.BoxGeometry(.03, 1.0, .03).translate(0, .5, 0), mat(sx, .08, -.05, 0, 1, 1, 1, -.25), '#c9453a'); mb.add(new TT.CylinderGeometry(.09, .09, .05, 8).rotateZ(Math.PI / 2), mat(sx * 1.2, .09, -.05), '#22242a'); } mb.add(new TT.BoxGeometry(.4, .03, .03), mat(0, 1.02, -.3), '#22242a'); mb.box(.34, .3, .26, 0, .11, .1, '#c9a26a'); return mb.geo(); };
    const cone = () => { const mb = new MB(); mb.box(.3, .03, .3, 0, 0, 0, '#22242a'); mb.add(new TT.CylinderGeometry(.03, .12, .44, 8, 3, true).translate(0, .25, 0), null, (x, y, z, out) => out.copy(col(y > .2 && y < .34 ? '#ffffff' : '#ff6a1f'))); return mb.geo(); };
    const bollard = () => { const mb = new MB(); mb.add(new TT.CylinderGeometry(.07, .08, .6, 8, 4, true).translate(0, .3, 0), null, (x, y, z, out) => out.copy(col(Math.floor(y / .15) & 1 ? '#22242a' : '#f2c230'))); mb.add(new TT.IcosahedronGeometry(.075, 0), mat(0, .6, 0, 0, 1, .6, 1), '#f2c230'); return mb.geo(); };
    SC.flush({ crate: { geo: geo('fcCrate', crate), cast: true }, drum: { geo: geo('fcDrum', drum), cast: true }, cage: { geo: geo('fcCage', cage), cast: true }, sack: { geo: geo('fcSack', sack) }, truck: { geo: geo('fcTruck', htruck), cast: true }, cone: { geo: geo('fcCone', cone), cast: true }, bollard: { geo: geo('fcBollard', bollard), cast: true }, silo0: { geo: geo('fcSilo0', () => silo(0)), cast: true }, silo1: { geo: geo('fcSilo1', () => silo(1)), cast: true }, stack: { geo: geo('fcStack', () => stack(1)), cast: true }, cool: { geo: geo('fcCool', coolTower), two: true }, cont: { geo: geo('fcCont', container), cast: true }, barrel: { geo: geo('fcBarrel', barrel), cast: true }, pallet: { geo: geo('fcPallet', pallet), cast: true }, barr: { geo: geo('fcBarr', barrier) }, flood: { geo: geo('fcFlood', floodlight) }, wagon: { geo: geo('fcWagon', tankWagon), cast: true } });
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }


  /* =====================================================================
     ムーン — a base on the Moon (2026-12-05: made to the Green Hills standard). The course stands on packed regolith inside the rovers'
     ring track; domes joined by tubes and a mast behind on the left, a rocket on its pad behind on the right, a field of solar panels
     between, the old lander with its flag to the left, a great dish to the right; astronauts about; the Earth low over the far rim.
     The ground is the picture: craters with their bright rims, rays and shadowed walls, tread marks, boot prints, the pad's markings.
     ===================================================================== */
  function mnDomes() {
    const mb = new MB(), TT = T(), hull = (x, y, z, out) => out.copy(col('#c9ccd2')).lerp(col('#f6f7f9'), clamp(y / 1.2, 0, 1)).multiplyScalar(Math.abs(Math.sin(Math.atan2(z, x) * 6)) < .08 || Math.abs(Math.sin(y * 9)) < .06 ? .78 : 1);
    const dome = (x, z, r, ry) => { mb.push(mat(x, 0, z, ry)); mb.cyl(r, r * 1.04, .22 * r, 14, 0, 0, 0, '#8d9198', true); mb.add(new TT.SphereGeometry(r, 14, 6, 0, 6.2832, 0, Math.PI / 2), mat(0, .22 * r, 0), (px, py, pz, out) => { const lx = px - x, lz = pz - z; out.copy(col('#c9ccd2')).lerp(col('#f6f7f9'), clamp(py / (r * 1.2), 0, 1)); const a = Math.atan2(lz, lx); if (Math.abs(Math.sin(a * 7)) < .07 || Math.abs(Math.sin(py / r * 7)) < .07) out.multiplyScalar(.8); return out; });
      for (let k = 0; k < 7; k++) { const a = -1.2 + k * .4; mb.box(.18 * r, .12 * r, .03, Math.sin(a) * r * 1.01, .34 * r, Math.cos(a) * r * 1.01, '#ffe08a', a); }
      mb.box(.5 * r, .5 * r, .4 * r, 0, 0, r * 1.05, '#aeb2b8'); mb.box(.3 * r, .36 * r, .03, 0, .04, r * 1.26, '#3b3f48'); mb.box(.34 * r, .04, .1, 0, .44 * r, r * 1.27, '#f2c230'); mb.pop(); };
    dome(0, 0, 1.3, .5); dome(-2.5, -.9, .95, 1.1); dome(2.2, -1.3, 1.05, -.3); dome(.3, -2.6, .8, 0);
    const tube = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz); mb.add(new TT.CylinderGeometry(.24, .24, L, 8, 4, true).rotateX(Math.PI / 2), mat((x0 + x1) / 2, .3, (z0 + z1) / 2, a), (px, py, pz, out) => out.copy(col(Math.sin((px * dx + pz * dz) / L * 14) > .6 ? '#8d9198' : '#dfe2e6'))); };
    tube(-.9, -.3, -1.8, -.7); tube(1.0, -.5, 1.5, -.9); tube(.1, -1.0, .25, -2.0);
    // the mast: lattice, a dish, a red light at its head; tanks by the wall
    mb.push(mat(-1.2, 0, -2.4)); for (let k = 0; k < 6; k++) { mb.box(.05, .5, .05, -.12, k * .5, -.12, '#b9bdc4'); mb.box(.05, .5, .05, .12, k * .5, .12, '#b9bdc4'); mb.add(new TT.BoxGeometry(.36, .03, .03), mat(0, k * .5 + .25, 0, .785, 1, 1, 1, 0, k & 1 ? .9 : -.9), '#8d9198'); } mb.add(new TT.ConeGeometry(.5, .2, 10, 1, true).rotateX(-1.1), mat(.2, 2.6, .25), '#f6f7f9'); mb.add(new TT.IcosahedronGeometry(.08, 0), mat(0, 3.08, 0), '#ff3a3a'); mb.pop();
    for (let k = 0; k < 3; k++) { mb.add(new TT.CylinderGeometry(.26, .26, 1.0, 8).rotateZ(Math.PI / 2), mat(3.0, .36, .4 + k * .62), k === 1 ? '#f2c230' : '#e6e8ec'); mb.box(.08, .1, .5, 2.7, 0, .4 + k * .62, '#5a5e66'); mb.box(.08, .1, .5, 3.3, 0, .4 + k * .62, '#5a5e66'); }
    return mb.geo();
  }
  function mnRocket() {
    const mb = new MB(), TT = T(); mb.add(new TT.CylinderGeometry(.42, .5, 3.6, 12, 8, true).translate(0, 2.3, 0), null, (x, y, z, out) => out.copy(col(y > 3.5 && y < 3.75 ? '#e8323a' : y > 1.2 && y < 1.36 ? '#22242a' : (y < 1.2 && Math.sin(Math.atan2(z, x) * 2) > 0) ? '#22242a' : '#f6f7f9')));
    mb.add(new TT.ConeGeometry(.42, 1.1, 12, 1, true).translate(0, .55, 0), mat(0, 4.1, 0), grad('#e8323a', '#ff6a5a', 4.1, 5.2)); mb.add(new TT.CylinderGeometry(.015, .015, .5, 4).translate(0, .25, 0), mat(0, 5.2, 0), '#c9ced6');
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .785; mb.push(mat(0, 0, 0, a)); mb.quad([.48, .5, 0], [1.0, .25, 0], [1.0, .9, 0], [.46, 1.9, 0], '#e8323a'); mb.quad([.46, 1.9, 0], [1.0, .9, 0], [1.0, .25, 0], [.48, .5, 0], '#c9252d'); mb.pop(); mb.add(new TT.CylinderGeometry(.1, .17, .34, 8, 1, true).translate(0, .17, 0), mat(Math.cos(a) * .24, .2, Math.sin(a) * .24), '#3b3f48'); }
    mb.add(new TT.IcosahedronGeometry(.12, 0), mat(0, 3.0, .43, 0, 1, 1, .3), '#58a8cf');
    // the gantry beside it: a lattice tower, two arms across, a lift cage
    mb.push(mat(-1.25, 0, 0)); for (let k = 0; k < 9; k++) { for (const [a, b] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) mb.box(.05, .5, .05, a, k * .5, b, '#c9453a'); mb.add(new TT.BoxGeometry(.56, .03, .03), mat(0, k * .5 + .25, .2, 0, 1, 1, 1, 0, k & 1 ? .75 : -.75), '#a8382e'); mb.add(new TT.BoxGeometry(.03, .03, .56), mat(.2, k * .5 + .25, 0, 0, 1, 1, 1, k & 1 ? .75 : -.75), '#a8382e'); } mb.box(.5, .06, .5, 0, 4.5, 0, '#8d9198'); for (const y of [2.6, 3.9]) mb.box(.9, .08, .16, .55, y, 0, '#8d9198'); mb.box(.3, .4, .3, 0, 1.4, .36, '#f2c230'); mb.pop();
    return mb.geo();
  }
  function mnPanel() { const mb = new MB(); mb.box(.06, .5, .06, 0, 0, 0, '#8d9198'); mb.add(new (T().BoxGeometry)(1.5, .04, .9), mat(0, .62, 0, 0, 1, 1, 1, -.6), (x, y, z, out) => out.copy(col(Math.abs(Math.sin(x * 12.6)) < .12 || Math.abs(Math.sin((y + z) * 9)) < .1 ? '#c9ced6' : y > .7 ? '#3f6fd0' : '#24489a'))); mb.box(.5, .05, .3, 0, 0, 0, '#5a5e66'); return mb.geo(); }
  function mnLander() {
    const mb = new MB(), TT = T(), gold = (x, y, z, out) => out.copy(col('#b98a2a')).lerp(col('#ffe08a'), (Math.sin(x * 23 + y * 31 + z * 17) + 1) / 2);
    mb.add(new TT.CylinderGeometry(.62, .62, .5, 8).translate(0, .25, 0), mat(0, .55, 0, .39), gold); mb.add(new TT.CylinderGeometry(.1, .2, .25, 8, 1, true).translate(0, .12, 0), mat(0, .3, 0), '#3b3f48');
    for (let k = 0; k < 4; k++) { const a = k * 1.5708; mb.push(mat(0, 0, 0, a)); mb.add(new TT.CylinderGeometry(.025, .025, 1.0, 5).translate(0, .5, 0), mat(.55, .0, 0, 0, 1, 1, 1, 0, -.75), '#c9ced6'); mb.add(new TT.CylinderGeometry(.02, .02, .7, 5).translate(0, .35, 0), mat(.5, .55, 0, 0, 1, 1, 1, 0, -1.25), '#c9ced6'); mb.cyl(.16, .2, .05, 8, 1.16, 0, 0, '#d9c27a'); mb.pop(); }
    mb.add(lump(0, 3, .08), mat(0, 1.38, 0, 0, .44, .36, .44), (x, y, z, out) => out.copy(col('#aeb2b8')).lerp(col('#eef0f3'), clamp((y - 1.1) / .6, 0, 1))); mb.box(.18, .14, .02, 0, 1.36, .43, '#22242a'); mb.add(new TT.ConeGeometry(.22, .1, 10, 1, true).rotateX(-.9), mat(.35, 1.9, 0), '#f6f7f9'); mb.box(.02, .3, .02, .35, 1.6, 0, '#8d9198');
    for (let k = 0; k < 5; k++) mb.box(.22, .02, .03, 0, .12 + k * .16, .66 + k * .05, '#c9ced6'); for (const sx of [-.11, .11]) mb.add(new TT.BoxGeometry(.02, .95, .02).translate(0, .47, 0), mat(sx, .06, .64, 0, 1, 1, 1, .3), '#c9ced6'); return mb.geo();
  }
  function mnFlag() { const mb = new MB(); mb.cyl(.012, .012, 1.3, 5, 0, 0, 0, '#c9ced6'); mb.box(.5, .012, .012, .25, 1.28, 0, '#c9ced6'); for (let k = 0; k < 5; k++) { const x0 = k * .1, x1 = x0 + .1, z0 = Math.sin(k * 1.3) * .02, z1 = Math.sin((k + 1) * 1.3) * .02; mb.quad([x0, .96, z0], [x1, .96, z1], [x1, 1.28, z1], [x0, 1.28, z0], '#f6f7f9'); mb.quad([x1, .96, z1], [x0, .96, z0], [x0, 1.28, z0], [x1, 1.28, z1], '#e6e8ec'); } mb.add(new (T().IcosahedronGeometry)(.09, 0), mat(.25, 1.12, .03, 0, 1, 1, .15), '#3a8fe0'); mb.add(new (T().IcosahedronGeometry)(.09, 0), mat(.25, 1.12, -.01, 0, 1, 1, .15), '#3a8fe0'); return mb.geo(); }
  function mnAstro(pose) {   // 0 standing, 1 one arm up (waving)
    const mb = new MB(), TT = T(), suit = grad('#c9ccd2', '#ffffff', 0, .9); for (const sx of [-.08, .08]) { mb.box(.11, .34, .13, sx, 0, 0, suit); mb.box(.13, .06, .18, sx, 0, .02, '#8d9198'); } mb.box(.32, .36, .2, 0, .32, 0, suit); mb.box(.26, .34, .12, 0, .36, -.15, '#dfe2e6'); mb.box(.12, .08, .03, 0, .5, .11, '#e8323a');
    mb.add(new TT.IcosahedronGeometry(.15, 1), mat(0, .82, 0), '#ffffff'); mb.add(new TT.IcosahedronGeometry(.11, 1), mat(0, .82, .07, 0, 1, .85, .8), '#e0a020');
    mb.add(new TT.BoxGeometry(.09, .32, .1).translate(0, -.14, 0), mat(-.21, .64, 0, 0, 1, 1, 1, 0, -.2), suit); mb.add(new TT.BoxGeometry(.09, .32, .1).translate(0, pose ? .14 : -.14, 0), mat(.21, pose ? .62 : .64, 0, 0, 1, 1, 1, 0, pose ? -.5 : .2), suit); return mb.geo();
  }
  function mnDish() { const mb = new MB(), TT = T(); for (let k = 0; k < 3; k++) { const a = k * 2.094; mb.add(new TT.CylinderGeometry(.04, .05, 1.3, 5).translate(0, .65, 0), mat(Math.cos(a) * .5, 0, Math.sin(a) * .5, 0, 1, 1, 1, Math.sin(a) * -.4, Math.cos(a) * .4), '#b9bdc4'); } mb.cyl(.14, .16, .3, 8, 0, 1.15, 0, '#8d9198'); mb.push(mat(0, 1.6, 0, 0, 1, 1, 1, -.7)); mb.add(new TT.ConeGeometry(1.25, .45, 16, 2, true).rotateX(Math.PI).translate(0, .22, 0), null, (x, y, z, out) => out.copy(col('#e6e8ec')).multiplyScalar(Math.abs(Math.sin(Math.atan2(z, x) * 8)) < .1 ? .75 : 1)); for (let k = 0; k < 3; k++) { const a = k * 2.094; mb.add(new TT.CylinderGeometry(.015, .015, 1.1, 4).translate(0, .55, 0), mat(Math.cos(a) * .9, .4, Math.sin(a) * .9, 0, 1, 1, 1, Math.sin(a) * -.75, Math.cos(a) * .75), '#8d9198'); } mb.add(new TT.IcosahedronGeometry(.09, 0), mat(0, 1.15, 0), '#f2c230'); mb.pop(); return mb.geo(); }
  function mnRover() {   // nose to +z; six wheels, a gold-wrapped body, a mast camera, a small dish, a panel on its back
    const mb = new MB(), TT = T(); for (const sx of [-.3, .3]) for (const z of [-.34, 0, .34]) { mb.add(new TT.CylinderGeometry(.13, .13, .1, 8).rotateZ(Math.PI / 2), mat(sx, .13, z), (x, y, z2, out) => out.copy(col(Math.sin(Math.atan2(y - .13, z2 - z) * 8) > 0 ? '#3b3f48' : '#6a6e76'))); mb.add(new TT.BoxGeometry(.03, .16, .03), mat(sx * .8, .22, z), '#b9bdc4'); }
    mb.box(.44, .16, .8, 0, .26, 0, (x, y, z, out) => out.copy(col('#ffffff'))); mb.box(.4, .1, .4, 0, .42, -.12, '#e0a020'); mb.add(new TT.BoxGeometry(.5, .02, .44), mat(0, .56, -.14, 0, 1, 1, 1, .12), '#24489a'); mb.box(.03, .4, .03, .12, .42, .3, '#b9bdc4'); mb.box(.16, .08, .08, .12, .8, .3, '#22242a'); mb.add(new TT.ConeGeometry(.14, .07, 8, 1, true).rotateX(-1), mat(-.14, .62, .3), '#f6f7f9'); for (const sx of [-.1, .1]) mb.add(new TT.IcosahedronGeometry(.03, 0), mat(sx, .34, .41), '#ffe08a'); return mb.geo();
  }
  function mnBoulder(seed) { const mb = new MB(); mb.add(lump(1, seed, .3), mat(0, .32, 0, 0, .6, .42, .5), (x, y, z, out) => out.copy(col('#5a5a5e')).lerp(col('#c2c1bc'), clamp(y / .6, 0, 1))); mb.add(lump(0, seed + 2, .3), mat(.5, .12, .25, 0, .22, .16, .2), '#8d8c88'); return mb.geo(); }
  function mnHill(seed) { const mb = new MB(); mb.add(lump(2, seed, .16), mat(0, 0, 0, 0, 1, .34, 1), (x, y, z, out) => out.copy(col('#77767a')).lerp(col('#d6d5ce'), clamp(y / .34, 0, 1) * (.6 + .4 * Math.sin(x * 5 + z * 3)))); return mb.geo(); }
  function moon(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 57), N1 = noise2(131), N2 = noise2(137);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#000004'], [.7, '#02030a'], [.9, '#070912'], [1, '#070912']]);
    const AX = HW + 4.4 * u, AZ = HD + 3.8 * u, RWD = 1.2 * u;
    const pts = (() => { const Pp = [], r = 2.2 * u, arc = (cx, cz, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; Pp.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } }; arc(AX - r, AZ - r, 0); arc(-AX + r, AZ - r, Math.PI / 2); arc(-AX + r, -AZ + r, Math.PI); arc(AX - r, -AZ + r, Math.PI * 1.5); Pp.push(Pp[0]); return spline(Pp, .6 * u); })();
    const BASE = [-(HW + 7.6 * u), -HD - 4.4 * u], PAD = [HW + 8.2 * u, -HD - 6.2 * u], SOLAR = [HW * .1, -HD - 8.6 * u], LAND = [-(HW + 7.2 * u), HD * .0], DISH = [HW + 7.0 * u, -HD * .1];
    // craters: small ones anywhere outside the track; great ones far out (those are dug into the mesh as well)
    const CR = [], KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    keep(BASE[0], BASE[1], 5 * u); keep(PAD[0], PAD[1], 3.6 * u); keep(SOLAR[0], SOLAR[1], 4.2 * u); keep(LAND[0], LAND[1], 2.2 * u); keep(DISH[0], DISH[1], 1.8 * u);
    for (let i = 0; i < 400 && CR.length < (lo ? 40 : 64); i++) { const a = R() * 6.283, far = i > 200, r0 = far ? rIn + (11 + R() * 26) * u : rIn * .6 + R() * 12 * u, x = Math.cos(a) * r0, z = Math.sin(a) * r0, r = far ? (1.6 + R() * R() * 5) * u : (.35 + R() * R() * 1.5) * u; if (dBoard(x, z) < r + 1.1 * u || segD(x, z, pts) < r + RWD || !free(x, z, r * 1.2)) continue; let hit = false; for (const c of CR) if (Math.hypot(x - c[0], z - c[1]) < (r + c[2]) * 1.15) { hit = true; break; } if (hit) continue; CR.push([x, z, r, far]); }
    const FLAT = Math.hypot(AX, AZ) - .2 * u;
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(FLAT, FLAT + 6 * u, r); let h = e * (fbm(N1, x / (8 * u), z / (8 * u), 3) - .5) * .9 * u; for (const c of CR) if (c[3]) { const dd = Math.hypot(x - c[0], z - c[1]) / c[2]; if (dd < 1.5) h += e * c[2] * (dd < 1 ? -.3 * (1 - dd * dd) + .1 * dd * dd : .1 * (1 - (dd - 1) / .5)); } h += sstep(rIn + 46 * u, 260, r) * (6 + fbm(N2, x / 60, z / 60, 3) * 40); return h; };
    const SC = Scatter(g), AO = [], shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .5 : a]), tint = k => new TT.Color(k, k, k);
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const put = (kind, x, z, sc, ry, sr, tn) => { SC.put(kind, x, height(x, z), z, sc, ry == null ? R() * 6.28 : ry, tn || tint(.9 + R() * .2)); if (sr) shade(x, z, sr); };

    /* --- the picture of the ground --- */
    const RN = rIn + 26 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), GROUND = '#9c9b97';
    x2.fillStyle = GROUND; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 59), SUNA = -2.4, sx0 = Math.cos(SUNA), sz0 = Math.sin(SUNA);   // (the sun stands back-left: rims are bright on that side, walls dark)
      for (let i = 0; i < 900; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.6 + Rp() * Rp() * 5) * u, t = Rp() < .5 ? 'rgba(70,70,74,' : 'rgba(214,213,206,', gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.14 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      for (let i = 0; i < 7; i++) { const a = Rp() * 6.283, r0 = rIn + (6 + Rp() * 18) * u, px = Math.cos(a) * r0, pz = Math.sin(a) * r0, r = (5 + Rp() * 7) * u, gr = x2.createRadialGradient(px, pz, r * .3, px, pz, r); gr.addColorStop(0, 'rgba(58,58,64,.5)'); gr.addColorStop(1, 'rgba(58,58,64,0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // the craters: a pale apron of thrown dust and rays, the rim lit on the sun's side, the far wall bright and the near wall in shadow
      const crater = (cx, cz, r, rays) => { const gr = x2.createRadialGradient(cx, cz, r * .9, cx, cz, r * 2.3); gr.addColorStop(0, 'rgba(226,225,218,.55)'); gr.addColorStop(1, 'rgba(226,225,218,0)'); x2.fillStyle = gr; x2.fillRect(cx - r * 2.4, cz - r * 2.4, r * 4.8, r * 4.8);
        if (rays) { x2.strokeStyle = 'rgba(232,231,224,.4)'; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + Rp() * .3, L = r * (2 + Rp() * 2.6); x2.lineWidth = r * (.05 + Rp() * .1); x2.beginPath(); x2.moveTo(cx + Math.cos(a) * r * 1.05, cz + Math.sin(a) * r * 1.05); x2.lineTo(cx + Math.cos(a) * L, cz + Math.sin(a) * L); x2.stroke(); } }
        x2.fillStyle = '#6f6e6c'; x2.beginPath(); x2.arc(cx, cz, r, 0, 6.2832); x2.fill(); x2.save(); x2.beginPath(); x2.arc(cx, cz, r, 0, 6.2832); x2.clip();
        { const g2 = x2.createRadialGradient(cx + sx0 * r * .55, cz + sz0 * r * .55, r * .1, cx + sx0 * r * .3, cz + sz0 * r * .3, r * 1.25); g2.addColorStop(0, 'rgba(14,14,20,.95)'); g2.addColorStop(.55, 'rgba(40,40,48,.7)'); g2.addColorStop(1, 'rgba(210,209,202,.9)'); x2.fillStyle = g2; x2.fillRect(cx - r, cz - r, 2 * r, 2 * r); const g3 = x2.createRadialGradient(cx, cz, 0, cx, cz, r * .45); g3.addColorStop(0, 'rgba(150,149,144,.5)'); g3.addColorStop(1, 'rgba(150,149,144,0)'); x2.fillStyle = g3; x2.fillRect(cx - r, cz - r, 2 * r, 2 * r); } x2.restore();
        x2.lineWidth = Math.max(.05 * u, r * .12); x2.strokeStyle = 'rgba(244,243,236,.95)'; x2.beginPath(); x2.arc(cx, cz, r, SUNA - 1.5, SUNA + 1.5); x2.stroke(); x2.strokeStyle = 'rgba(60,60,66,.6)'; x2.beginPath(); x2.arc(cx, cz, r * 1.04, SUNA + Math.PI - 1.3, SUNA + Math.PI + 1.3); x2.stroke(); };
      for (const [cx, cz, r, far] of CR) crater(cx, cz, r, r > 1.0 * u);
      for (let i = 0; i < 1500; i++) { const a = Rp() * 6.283, r0 = rIn * .5 + Math.pow(Rp(), 1.2) * 24 * u, px = Math.cos(a) * r0, pz = Math.sin(a) * r0, r = (.05 + Rp() * Rp() * .2) * u; x2.fillStyle = 'rgba(40,40,46,.6)'; x2.beginPath(); x2.arc(px, pz, r, 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(240,239,232,.8)'; x2.lineWidth = r * .4; x2.beginPath(); x2.arc(px, pz, r, SUNA - 1.3, SUNA + 1.3); x2.stroke(); }
      for (let i = 0; i < 3000; i++) { const a = Rp() * 6.283, r0 = rIn * .5 + Math.pow(Rp(), 1.4) * 20 * u, px = Math.cos(a) * r0, pz = Math.sin(a) * r0, rx = (.025 + Rp() * Rp() * .1) * u; x2.fillStyle = 'rgba(16,16,22,.6)'; x2.beginPath(); x2.ellipse(px - sx0 * rx * .9, pz - sz0 * rx * .9, rx * 1.3, rx * .7, SUNA, 0, 6.2832); x2.fill(); x2.fillStyle = ['#c9c8c2', '#8a8986', '#deddd6', '#6c6b68'][i % 4]; x2.beginPath(); x2.ellipse(px, pz, rx, rx * .75, Rp() * 3, 0, 6.2832); x2.fill(); }
      // the rovers' ring: dust packed darker, two treads of cleat marks each way
      pathOf(x2, pts); x2.strokeStyle = 'rgba(96,95,92,.55)'; x2.lineWidth = RWD * 1.15; x2.stroke(); pathOf(x2, pts); x2.strokeStyle = 'rgba(132,131,127,.6)'; x2.lineWidth = RWD * .5; x2.stroke();
      for (const off of [-.42, -.2, .2, .42]) { x2.beginPath(); pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], pp = pts[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * off * RWD, z = p[1] + dx / L * off * RWD; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.setLineDash([.07 * u, .07 * u]); x2.strokeStyle = 'rgba(40,40,46,.7)'; x2.lineWidth = .16 * u; x2.lineCap = 'butt'; x2.stroke(); x2.setLineDash([]); x2.lineCap = 'round'; }
      // older wheel tracks wandering off to the works; boot prints between lander, base and tee
      const wander = (a, b, n) => { const P = [a]; for (let k = 1; k < n; k++) { const t = k / n; P.push([a[0] + (b[0] - a[0]) * t + Math.sin(t * 9 + a[0]) * .7 * u, a[1] + (b[1] - a[1]) * t + Math.cos(t * 7 + a[1]) * .7 * u]); } P.push(b); return spline(P, .4 * u); };
      for (const [a, b] of [[[-AX, -AZ * .4], BASE], [[AX, -AZ * .5], PAD], [[AX * .2, -AZ], SOLAR], [[AX, AZ * .1], DISH], [[-AX, AZ * .2], LAND]]) { const P = wander(a, b, 5); for (const off of [-.2, .2]) { x2.beginPath(); P.forEach((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], pp = P[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, x = p[0] - dz / L * off * u, z = p[1] + dx / L * off * u; i ? x2.lineTo(x, z) : x2.moveTo(x, z); }); x2.setLineDash([.06 * u, .06 * u]); x2.strokeStyle = 'rgba(50,50,56,.55)'; x2.lineWidth = .13 * u; x2.lineCap = 'butt'; x2.stroke(); x2.setLineDash([]); x2.lineCap = 'round'; } }
      let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; }
      for (const [a, b] of [[LAND, [tx - 1.4 * u, tz + .4 * u]], [LAND, [BASE[0] + 1.5 * u, BASE[1] + 2.5 * u]], [[tx + 1.5 * u, tz + .3 * u], DISH]]) { const P = wander(a, b, 4); P.forEach((p, i) => { if (!i || dBoard(p[0], p[1]) < .5 * u) return; const q = P[i - 1], an = Math.atan2(p[1] - q[1], p[0] - q[0]), sg = i & 1 ? 1 : -1; x2.save(); x2.translate(p[0] - Math.sin(an) * sg * .1 * u, p[1] + Math.cos(an) * sg * .1 * u); x2.rotate(an); x2.fillStyle = 'rgba(36,36,42,.75)'; x2.beginPath(); x2.ellipse(0, 0, .11 * u, .055 * u, 0, 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(200,199,192,.6)'; x2.lineWidth = .015 * u; for (let k = -2; k <= 2; k++) { x2.beginPath(); x2.moveTo(k * .035 * u, -.04 * u); x2.lineTo(k * .035 * u, .04 * u); x2.stroke(); } x2.restore(); }); }
      // the pad: sintered dark, a hazard rim, the cross and ring in white, scorch thrown outwards
      { const [px, pz] = PAD, r = 3.0 * u; for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283 + Rp() * .1, L = r * (1.1 + Rp() * .8); x2.strokeStyle = `rgba(30,28,30,${.12 + Rp() * .2})`; x2.lineWidth = (.2 + Rp() * .4) * u; x2.beginPath(); x2.moveTo(px + Math.cos(a) * r * .9, pz + Math.sin(a) * r * .9); x2.lineTo(px + Math.cos(a) * L, pz + Math.sin(a) * L); x2.stroke(); }
        x2.fillStyle = '#f2c230'; x2.beginPath(); x2.arc(px, pz, r, 0, 6.2832); x2.fill(); x2.fillStyle = '#22242a'; for (let k = 0; k < 24; k++) { x2.beginPath(); x2.moveTo(px, pz); x2.arc(px, pz, r, k / 12 * 3.1416, (k + .5) / 12 * 3.1416); x2.fill(); } x2.fillStyle = '#4a4b50'; x2.beginPath(); x2.arc(px, pz, r * .9, 0, 6.2832); x2.fill();
        x2.strokeStyle = 'rgba(244,244,238,.9)'; x2.lineWidth = .12 * u; x2.beginPath(); x2.arc(px, pz, r * .62, 0, 6.2832); x2.stroke(); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .785; x2.beginPath(); x2.moveTo(px + Math.cos(a) * r * .3, pz + Math.sin(a) * r * .3); x2.lineTo(px + Math.cos(a) * r * .84, pz + Math.sin(a) * r * .84); x2.stroke(); } const gr = x2.createRadialGradient(px, pz, 0, px, pz, r * .5); gr.addColorStop(0, 'rgba(10,10,12,.7)'); gr.addColorStop(1, 'rgba(10,10,12,0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // the base's yard: plates laid on the dust; cables from the panels and the dish
      { x2.save(); x2.translate(BASE[0], BASE[1]); x2.rotate(-.5); x2.fillStyle = 'rgba(70,70,76,.5)'; x2.fillRect(-3.3 * u, -2.5 * u, 6.6 * u, 4.6 * u); const G = .6 * u; for (let ix = -5; ix < 5; ix++) for (let iz = -4; iz < 3; iz++) { x2.fillStyle = ['#b4b8bc', '#a2a6aa', '#c2c6ca'][(ix * 7 + iz * 3 + 40) % 3]; x2.fillRect(ix * G + .03 * u, iz * G + .03 * u, G - .06 * u, G - .06 * u); } x2.restore();
        for (const [a, b, c] of [[SOLAR, BASE, '#22242a'], [DISH, [AX, 0], '#22242a'], [PAD, SOLAR, '#3a2a1c']]) { const P = wander(a, b, 6); pathOf(x2, P); x2.strokeStyle = 'rgba(20,20,26,.5)'; x2.lineWidth = .12 * u; x2.stroke(); pathOf(x2, P); x2.strokeStyle = c; x2.lineWidth = .05 * u; x2.stroke(); } }
      // the board's own apron: dust trodden dark and smooth round it, a rim where it was scraped back; boot prints all about; the shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [bx, bz] of tiles) { x2.moveTo(bx + r, bz); x2.arc(bx, bz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.3, 'rgba(226,225,218,.6)'); U(tr * 3.05, '#84837f'); U(tr * 2.8, '#908f8b');
      for (let i = 0; i < 520; i++) { const tl = tiles[(Rp() * tiles.length) | 0], a = Rp() * 6.283, dd = tr * (1.2 + Rp() * 1.7), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (dBoard(x, z) < .1 * u) continue; x2.save(); x2.translate(x, z); x2.rotate(Rp() * 6.283); x2.fillStyle = 'rgba(40,40,46,.6)'; x2.beginPath(); x2.ellipse(0, 0, .1 * u, .05 * u, 0, 0, 6.2832); x2.fill(); x2.fillStyle = 'rgba(190,189,182,.5)'; x2.fillRect(-.07 * u, -.008 * u, .14 * u, .016 * u); x2.restore(); }
      for (const [k, a] of [[1.6, .1], [1.42, .13], [1.26, .17], [1.12, .26]]) U(tr * k, `rgba(8,8,14,${a})`); }

    /* --- what stands --- */
    one(g, 'mnDomes', mnDomes, BASE[0], height(BASE[0], BASE[1]), BASE[1], o * 2.3, .5).receiveShadow = true; shade(BASE[0], BASE[1], 3.6 * u, .5);
    one(g, 'mnRocket', mnRocket, PAD[0], height(PAD[0], PAD[1]), PAD[1], o * 2.9, -.6);
    for (let i = 0; i < 3; i++) for (let j = 0; j < (lo ? 4 : 6); j++) { const x = SOLAR[0] + (j - 2.5) * 1.25 * u, z = SOLAR[1] + (i - 1) * 1.7 * u; SC.put('panel', x, height(x, z), z, o * 1.9, 0, null); shade(x, z + .3 * u, .7 * u, .45); }
    SC.put('lander', LAND[0], height(LAND[0], LAND[1]), LAND[1], o * 1.9, .6, null); shade(LAND[0], LAND[1], 1.3 * u, .55); SC.put('flag', LAND[0] + 1.5 * u, height(LAND[0] + 1.5 * u, LAND[1] + .9 * u), LAND[1] + .9 * u, o * 1.6, .4, null);
    SC.put('dish', DISH[0], height(DISH[0], DISH[1]), DISH[1], o * 2.0, 2.4, null); shade(DISH[0], DISH[1], 1.2 * u, .5);
    // the crew: two by the lander, one waving by the tee, one at the pad, two by the base
    { let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; }
      for (const [x, z, ry, k] of [[LAND[0] + 1.0 * u, LAND[1] + 1.3 * u, 1.2, 0], [LAND[0] + 2.0 * u, LAND[1] + .4 * u, -1.0, 1], [-(HW + 1.6 * u), HD * .5, 1.0, 1], [HW + 1.7 * u, HD * .2, -1.2, 0], [BASE[0] + 2.6 * u, BASE[1] + 2.8 * u, .6, 0], [PAD[0] - 2.6 * u, PAD[1] + 2.6 * u, .9, 1], [DISH[0] - 1.1 * u, DISH[1] + .9 * u, 2.6, 0]]) { SC.put('astro' + k, x, height(x, z), z, o * .95, ry, null); shade(x - .15 * u, z - .1 * u, .3 * u, .6); } }
    // boulders in families, more of them behind and to the sides; crates and tanks left by the track; beacons along it
    for (let i = 0; i < (lo ? 50 : 90); i++) { const a = R() * 6.283, r0 = rIn * .7 + R() * 22 * u, x = Math.cos(a) * r0, z = Math.sin(a) * r0; if (dBoard(x, z) < 1.3 * u || segD(x, z, pts) < RWD || !free(x, z, .6 * u)) continue; const low = behind(x, z), sc = (low ? .5 + R() * .5 : .8 + R() * 1.8) * o; put('rock' + (i % 3), x, z, sc, null, sc * .8); for (let q = 0; q < 2; q++) { const b = R() * 6.28, dd = sc * (1 + R()); if (dBoard(x + Math.cos(b) * dd, z + Math.sin(b) * dd) > .6 * u) put('rock' + ((i + q) % 3), x + Math.cos(b) * dd, z + Math.sin(b) * dd, sc * (.25 + R() * .3), null, 0); } }
    for (let i = 3; i < pts.length - 2; i += 5) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; for (const sg of [-1, 1]) { const x = p[0] + dz / L * sg * (RWD * .5 + .25 * u), z = p[1] - dx / L * sg * (RWD * .5 + .25 * u); if (dBoard(x, z) > .7 * u) SC.put('beacon', x, 0, z, o * .8, 0, col(sg > 0 ? '#ff4a4a' : '#4ade80').clone()); } }
    for (const [x, z] of [[-AX - 1.6 * u, -AZ * .2], [AX + 1.5 * u, -AZ * .55], [AX * .5, -AZ - 1.6 * u], [-AX * .5, -AZ - 1.5 * u], [AX + 1.4 * u, AZ * .45]]) if (free(x, z, .8 * u)) { for (let q = 0; q < 3; q++) SC.put('crate', x + (q - 1) * .5 * u, q === 2 ? .42 * o : 0, z + (q & 1) * .35 * u - (q === 2 ? .35 * u : 0), o * (1 - q * .1), R() * .6, col(['#e6e8ec', '#f2c230', '#c9ced6'][q]).clone()); shade(x, z, .8 * u, .5); }
    // the far rim: worn hills in a ring, pale where the sun takes them
    for (let i = 0; i < (lo ? 18 : 30); i++) { const a = i / 30 * 6.283 + R() * .2, r0 = 170 + R() * 110, x = Math.cos(a) * r0, z = Math.sin(a) * r0, sc = 40 + R() * 60; SC.put('hill' + (i % 2), x, -2, z, sc, R() * 6.28, tint(.8 + R() * .3), sc * (.6 + R() * .7)); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax + ar * .25, az + ar * .2, ar * .15, ax + ar * .25, az + ar * .2, ar * 1.25); gr.addColorStop(0, `rgba(6,6,12,${aa})`); gr.addColorStop(1, 'rgba(6,6,12,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.9, ar * 2.9); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, lo, det: .6, height, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => { out.copy(col(GROUND)).multiplyScalar(.62 + fbm(N1, x / (7 * u), z / (7 * u), 2) * .4 + fbm(N2, x / 40, z / 40, 2) * .3); for (const c of CR) if (c[3]) { const dd = Math.hypot(x - c[0], z - c[1]) / c[2]; if (dd < 1) out.multiplyScalar(.6 + dd * .3); else if (dd < 1.3) out.multiplyScalar(1.25); } return out; } });
    // the rovers on their round
    { const fm = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .55, flatShading: true }); LIVE.push(fm); const list = [{ bus: false, dir: 1, f: .1, col: col('#ffffff').clone(), sp: .7 * u, s: .95 * u }, { bus: false, dir: 1, f: .62, col: col('#ffe9b0').clone(), sp: .7 * u, s: .95 * u }, { bus: false, dir: -1, f: .35, col: col('#dfe8ff').clone(), sp: .55 * u, s: .95 * u }];
      const drive = ringCars(g, pts, RWD * .26, u, list, geo('mnRover', mnRover), geo('mnRover', mnRover), fm); drive(0); ANIM = drive; live = true; }
    // the sky: stars, and the Earth low over the rim, three-quarters lit
    if (TT.Points && TT.PointsMaterial) { const n = lo ? 500 : 1100, p = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.283, el = Math.asin(R() * .96) , r = 318; p[i * 3] = Math.cos(a) * Math.cos(el) * r; p[i * 3 + 1] = Math.sin(el) * r * .98 + 2; p[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r; const k = .5 + R() * .5, w = R(); c[i * 3] = k * (w < .2 ? 1 : .92); c[i * 3 + 1] = k * .95; c[i * 3 + 2] = k * (w > .8 ? 1 : .9); }
      const pg = new TT.BufferGeometry(); pg.setAttribute('position', new TT.BufferAttribute(p, 3)); pg.setAttribute('color', new TT.BufferAttribute(c, 3)); const pm = new TT.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, toneMapped: false }); LIVE.push(pm); const st = new TT.Points(pg, pm); st.frustumCulled = false; st.renderOrder = -4; g.add(st); }
    { const ec = document.createElement('canvas'); ec.width = ec.height = 256; const e = ec.getContext('2d'), Re = rng(77); e.beginPath(); e.arc(128, 128, 120, 0, 6.2832); e.clip(); const og = e.createRadialGradient(100, 96, 10, 128, 128, 124); og.addColorStop(0, '#3f8fe0'); og.addColorStop(.7, '#1f5fc0'); og.addColorStop(1, '#0f2f80'); e.fillStyle = og; e.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 9; k++) { const cx = 40 + Re() * 180, cy = 40 + Re() * 180; e.fillStyle = k % 3 ? '#4f9a4a' : '#c2a66a'; e.beginPath(); for (let q = 0; q <= 14; q++) { const a = q / 14 * 6.2832, r = (16 + Re() * 26) * (1 + Math.sin(a * 3 + k) * .3); q ? e.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r) : e.moveTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r); } e.fill(); }
      e.strokeStyle = 'rgba(255,255,255,.85)'; e.lineCap = 'round'; for (let k = 0; k < 26; k++) { const cx = 20 + Re() * 216, cy = 20 + Re() * 216, r = 14 + Re() * 34, a0 = Re() * 6.283; e.lineWidth = 3 + Re() * 7; e.beginPath(); e.arc(cx, cy, r, a0, a0 + .6 + Re() * 1.4); e.stroke(); } e.fillStyle = 'rgba(255,255,255,.9)'; e.beginPath(); e.ellipse(128, 12, 60, 14, 0, 0, 6.2832); e.fill(); e.beginPath(); e.ellipse(128, 246, 50, 12, 0, 0, 6.2832); e.fill();
      const sh = e.createLinearGradient(40, 40, 230, 220); sh.addColorStop(0, 'rgba(0,0,8,0)'); sh.addColorStop(.55, 'rgba(0,0,8,0)'); sh.addColorStop(.8, 'rgba(0,0,8,.92)'); sh.addColorStop(1, 'rgba(0,0,8,1)'); e.fillStyle = sh; e.fillRect(0, 0, 256, 256); const rim = e.createRadialGradient(128, 128, 104, 128, 128, 122); rim.addColorStop(0, 'rgba(140,200,255,0)'); rim.addColorStop(1, 'rgba(140,200,255,.55)'); e.fillStyle = rim; e.fillRect(0, 0, 256, 256);
      const et = texOf(ec), em = new TT.MeshBasicMaterial({ map: et, transparent: true, fog: false, toneMapped: false, depthWrite: false }); LIVE.push(em); const earth = new TT.Mesh(new TT.CircleGeometry(30, 48), em); earth.position.set(-95, 62, -285); earth.lookAt(0, 30, 200); earth.renderOrder = -3; g.add(earth); }
    const crate = () => { const mb = new MB(); mb.box(.6, .42, .5, 0, 0, 0, (x, y, z, out) => out.setRGB(1, 1, 1).multiplyScalar(.8 + .2 * (y / .42))); for (const sx of [-.26, .26]) mb.box(.05, .44, .52, sx, 0, 0, '#5a5e66'); mb.box(.2, .1, .01, 0, .2, .26, '#e8323a'); return mb.geo(); };
    const beacon = () => { const mb = new MB(); mb.cyl(.02, .03, .34, 5, 0, 0, 0, '#5a5e66'); mb.add(new TT.IcosahedronGeometry(.06, 0), mat(0, .38, 0), '#ffffff'); return mb.geo(); };
    const D = { panel: { geo: geo('mnPanel', mnPanel), cast: true }, lander: { geo: geo('mnLander', mnLander), cast: true }, flag: { geo: geo('mnFlag', mnFlag), two: true, cast: true }, dish: { geo: geo('mnDish', mnDish), two: true, cast: true }, astro0: { geo: geo('mnAstro0', () => mnAstro(0)), cast: true }, astro1: { geo: geo('mnAstro1', () => mnAstro(1)), cast: true }, crate: { geo: geo('mnCrate', crate), cast: true }, beacon: { geo: geo('mnBeacon', beacon) }, hill0: { geo: geo('mnHill0', () => mnHill(3)) }, hill1: { geo: geo('mnHill1', () => mnHill(8)) } };
    for (let k = 0; k < 3; k++) D['rock' + k] = { geo: geo('mnRock' + k, () => mnBoulder(k * 5 + 2)), cast: true };
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }


  /* =====================================================================
     ボルケーノ — the foot of a live volcano at dusk (2026-12-05: made to the Green Hills standard). The cone stands behind, its crater
     alight, streams running down its flank under a column of smoke; a river of lava comes past the right of the course and a lake of
     it lies to the left, both flowing (the tiles' own lava material). Basalt columns in stepped clusters, obsidian, burnt trees,
     vents steaming yellow with sulphur, the ribs of something very large; embers rise everywhere. The ground is the picture:
     ropy lava, cracks that glow, ash, the paving of column-tops round the board.
     ===================================================================== */
  function vcBasalt(seed) { const mb = new MB(), TT = T(), R = rng(seed); for (let k = 0; k < 13; k++) { const q = k % 4, rr = (k / 4 | 0), x = (q - 1.5) * .3 + (rr & 1) * .15, z = (rr - 1.2) * .26, h = .25 + Math.pow(R(), 1.4) * 1.5 * (1 - Math.abs(q - 1.5) * .18); mb.add(new TT.CylinderGeometry(.17, .17, h, 6).translate(0, h / 2, 0), mat(x, 0, z, .52), (px, py, pz, out) => out.copy(col('#17141a')).lerp(col(py > h - .02 ? '#6a6068' : '#3c3640'), clamp(py / h, 0, 1))); } return mb.geo(); }
  function vcShard(seed) { const mb = new MB(), TT = T(), R = rng(seed); for (let k = 0; k < 5; k++) { const a = k * 1.3, r = k ? .22 : 0, h = (k ? .5 : 1.2) + R() * .5; mb.add(new TT.ConeGeometry(.16, h, 4).translate(0, h / 2, 0), mat(Math.cos(a) * r, 0, Math.sin(a) * r, R() * 3, 1, 1, 1, (R() - .5) * .5, (R() - .5) * .5), (x, y, z, out) => out.copy(col('#0c0a12')).lerp(col('#6a5a8a'), Math.pow(clamp(y / 1.4, 0, 1), 2))); } return mb.geo(); }
  function vcTree(seed) { const mb = new MB(), TT = T(), R = rng(seed), br = (x, y, z, L, r, ry, rz) => mb.add(new TT.CylinderGeometry(r * .5, r, L, 5).translate(0, L / 2, 0), mat(x, y, z, ry, 1, 1, 1, 0, rz), (px, py, pz, out) => out.copy(col('#0e0c0e')).lerp(col('#ff6a1a'), sstep(1.25, 1.7, py))); br(0, 0, 0, 1.1, .1, 0, .06); for (let k = 0; k < 5; k++) br(0, .5 + k * .13, 0, .5 + R() * .3, .04, k * 1.4, .7 + R() * .4); return mb.geo(); }
  function vcVent() { const mb = new MB(), TT = T(); mb.add(new TT.CylinderGeometry(.16, .6, .34, 9, 2, true).translate(0, .17, 0), null, (x, y, z, out) => out.copy(col('#2a2426')).lerp(col('#e6c83a'), sstep(.1, .34, y) * (.5 + .5 * Math.sin(Math.atan2(z, x) * 5)))); mb.cyl(.15, .15, .01, 9, 0, .3, 0, '#ff8a2a'); for (let k = 0; k < 4; k++) mb.add(lump(0, k + 3, .25), mat(Math.sin(k * 2) * .1, .62 + k * .42, Math.cos(k * 3) * .08, k, .2 + k * .09, .18 + k * .06, .2 + k * .09), k < 1 ? '#f2e6c2' : '#dcdcdc'); return mb.geo(); }
  function vcBones() {   // nose to +z: the spine along the ground, ribs standing in pairs, the long skull with its horns
    const mb = new MB(), TT = T(), bone = grad('#b8ac90', '#f2ead6', 0, 1.3); for (let k = 0; k < 9; k++) mb.add(lump(0, k, .12), mat(0, .16 - Math.abs(k - 4) * .012, -1.6 + k * .4, 0, .11, .11, .2), bone);
    for (let k = 0; k < 6; k++) { const z = -1.3 + k * .42, h = 1.25 - Math.abs(k - 2.2) * .2; for (const sg of [-1, 1]) for (let q = 0; q < 5; q++) { const a0 = q / 5 * 1.9, a1 = (q + 1) / 5 * 1.9, x0 = sg * Math.sin(a0) * .75, y0 = .18 + (1 - Math.cos(a0)) * h * .62, x1 = sg * Math.sin(a1) * .75, y1 = .18 + (1 - Math.cos(a1)) * h * .62, L = Math.hypot(x1 - x0, y1 - y0); mb.add(new TT.CylinderGeometry(.04 - q * .005, .045 - q * .005, L, 5).translate(0, L / 2, 0), mat(x0, y0, z, 0, 1, 1, 1, 0, -Math.atan2(x1 - x0, y1 - y0)), bone); } }
    mb.push(mat(0, .3, 2.25, 0, 1, 1, 1, -.2)); mb.add(lump(1, 5, .1), mat(0, .1, 0, 0, .34, .26, .5), bone); mb.add(lump(0, 6, .1), mat(0, 0, .5, 0, .22, .16, .36), bone); for (const sg of [-1, 1]) { mb.add(new TT.ConeGeometry(.07, .7, 5).translate(0, .35, 0), mat(sg * .2, .26, -.3, 0, 1, 1, 1, -.9, -sg * .4), '#e6dcc0'); mb.add(new TT.IcosahedronGeometry(.08, 0), mat(sg * .2, .14, .14), '#17141a'); for (let k = 0; k < 4; k++) mb.add(new TT.ConeGeometry(.025, .1, 4).rotateX(Math.PI), mat(sg * .14, -.12, .4 + k * .11), '#f6f0e0'); } mb.pop(); return mb.geo();
  }
  function vcCamp() { const mb = new MB(), TT = T(); mb.box(1.5, .7, 1.0, 0, .12, 0, (x, y, z, out) => out.copy(col('#c9ced6')).multiplyScalar(Math.abs(Math.sin(x * 10)) < .1 ? .8 : 1)); for (const [x, z] of [[-.7, -.45], [.7, -.45], [.7, .45], [-.7, .45]]) mb.box(.08, .14, .08, x, 0, z, '#5a5e66'); mb.box(1.6, .06, 1.1, 0, .82, 0, '#e8641a'); mb.box(.3, .44, .02, -.3, .14, .51, '#3b3f48'); mb.box(.34, .2, .02, .35, .44, .51, '#ffd98a'); mb.cyl(.012, .012, 1.4, 4, .6, .88, -.3, '#c9ced6'); mb.add(new TT.ConeGeometry(.26, .1, 9, 1, true).rotateX(-1), mat(-.4, 1.05, -.2), '#f6f7f9'); mb.box(.02, .2, .02, -.4, .88, -.2, '#8d9198');
    mb.push(mat(1.5, 0, .5, .5)); mb.tri([-.5, 0, .4], [.5, 0, .4], [0, .6, 0], '#e8641a'); mb.tri([.5, 0, -.4], [-.5, 0, -.4], [0, .6, 0], '#c9521a'); mb.tri([-.5, 0, -.4], [-.5, 0, .4], [0, .6, 0], '#ff8a3a'); mb.tri([.5, 0, .4], [.5, 0, -.4], [0, .6, 0], '#ff8a3a'); mb.pop(); for (let k = 0; k < 3; k++) mb.box(.3, .24, .3, -1.3 + k * .34, 0, .7 - k * .1, k & 1 ? '#f2c230' : '#8d9198', k * .3); return mb.geo(); }
  function volcano(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 67), N1 = noise2(151), N2 = noise2(157);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#120a12'], [.5, '#2a1218'], [.75, '#5a1e18'], [.87, '#b8481c'], [.915, '#e8782a'], [1, '#e8782a']]);
    const CONE = [HW * .2 + 6 * u, -HD - 52 * u, 34 * u, 30 * u], RW = 1.0 * u;
    const RIVER = spline([[CONE[0] + 6 * u, CONE[1] + 30 * u], [HW + 13 * u, -HD - 15 * u], [HW + 6.6 * u, -HD - 4 * u], [HW + 5.2 * u, HD * .15], [HW + 8 * u, HD + 6 * u], [HW + 20 * u, HD + 13 * u], [HW + 52 * u, HD + 18 * u]], .8 * u);
    const LAKE = [-(HW + 6.4 * u), -HD * .35, 2.5 * u, 1.7 * u], FEED = spline([[CONE[0] - 10 * u, CONE[1] + 30 * u], [-(HW + 12 * u), -HD - 14 * u], [-(HW + 8.6 * u), -HD - 5 * u], [LAKE[0] - .2 * u, LAKE[1] - 1.2 * u]], .8 * u), FW = .55 * u;
    const inLake = (x, z, m) => Math.hypot((x - LAKE[0]) / (LAKE[2] + m), (z - LAKE[1]) / (LAKE[3] + m)) < 1;
    const KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(rIn + .5 * u, rIn + 8 * u, r); let h = e * (fbm(N1, x / (7 * u), z / (7 * u), 3) - .45) * 1.2 * u; const dr = Math.min(segD(x, z, RIVER) / RW, segD(x, z, FEED) / FW); h = h * sstep(.9, 2.6, dr) - sstep(1.6, .8, dr) * .12 * u * e; if (inLake(x, z, 1.2 * u)) h *= .0; h += sstep(rIn + 44 * u, 260, r) * (8 + fbm(N2, x / 60, z / 60, 3) * 34); return h; };
    const SC = Scatter(g), AO = [], shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .5 : a]), tint = k => new TT.Color(k, k, k);
    const ok = (x, z, r) => dBoard(x, z) > r + .4 * u && segD(x, z, RIVER) > RW + .5 * u + r && segD(x, z, FEED) > FW + .4 * u + r && !inLake(x, z, .5 * u + r) && free(x, z, r);
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const put = (kind, x, z, sc, sr, ry, tn) => { SC.put(kind, x, height(x, z) - .02 * sc, z, sc, ry == null ? R() * 6.28 : ry, tn || tint(.9 + R() * .2)); if (sr) shade(x, z, sr * sc); };
    const CAMP = [-(HW + 3.6 * u), -HD - 3.6 * u], BONES = [-(HW + 2.5 * u), HD * .5]; keep(CAMP[0], CAMP[1], 2.4 * u); keep(BONES[0], BONES[1], 2.0 * u);
    // what stands: basalt in stepped families (taller behind), obsidian, burnt trees, vents
    for (let i = 0; i < (lo ? 34 : 56); i++) { const a = R() * 6.283, near = i < 30, r = near ? Math.hypot(HW, HD) * (.75 + R() * .4) + (1.4 + R() * 5) * u : rIn + (7 + R() * 30) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .8 * u)) continue; const low = behind(x, z); keep(x, z, 1.0 * u); const sc = (low ? .7 + R() * .4 : 1.3 + R() * 1.5) * o * (near ? 1 : 1.6); put('basalt' + (i % 3), x, z, sc, .8); for (let q = 0; q < 3; q++) { const b = R() * 6.28, dd = sc * (1.2 + R() * .9), px = x + Math.cos(b) * dd, pz = z + Math.sin(b) * dd; if (ok(px, pz, .2 * u)) put(q ? 'basalt' + ((i + q) % 3) : 'shard' + (i % 2), px, pz, sc * (q ? .5 + R() * .3 : .6), .6); } }
    for (let i = 0; i < (lo ? 30 : 54); i++) { const a = R() * 6.283, r = rIn * .8 + R() * 26 * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .5 * u) || behind(x, z)) continue; keep(x, z, .7 * u); const k = R(); put(k < .45 ? 'tree' + (i % 2) : k < .7 ? 'shard' + (i % 2) : 'vent', x, z, (k < .45 ? 1.6 + R() * .9 : k < .7 ? 1.0 + R() * .8 : 1.0 + R() * .4) * o, .45); }
    for (let i = 0; i < (lo ? 90 : 170); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.4 + R() * R() * 9), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (!ok(x, z, .1 * u)) continue; put(i % 4 ? 'cinder' : 'shard' + (i % 2), x, z, (i % 4 ? .25 + R() * .45 : .22 + R() * .2) * o, .5); }
    put('bones', BONES[0], BONES[1], o * 1.5, .55, 2.2, tint(1)); put('camp', CAMP[0], CAMP[1], o * 1.3, .8, .5, tint(1));
    // the far ring: dark crags, a few of them small cones alight
    for (let i = 0; i < (lo ? 20 : 32); i++) { const a = i / 32 * 6.283 + R() * .2, r = 150 + R() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - CONE[0], z - CONE[1]) < CONE[2] * 1.2) continue; const sc = (9 + R() * 16) * u; SC.put(['butte', 'spire', 'table'][i % 3] + (i % 2), x, -1, z, sc, R() * 6.28, new TT.Color(.2, .15, .17), sc * (.6 + R() * .6)); }

    /* --- the picture of the ground --- */
    const RN = rIn + 26 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), GROUND = '#2c2628';
    x2.fillStyle = GROUND; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 69), near = k => { const a = Rp() * 6.283, r = rIn * .5 + Math.pow(Rp(), k || 1.3) * 22 * u; return [Math.cos(a) * r, Math.sin(a) * r]; };
      for (let i = 0; i < 800; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.6 + Rp() * Rp() * 5) * u, t = ['rgba(12,10,14,', 'rgba(84,72,76,', 'rgba(70,40,36,', 'rgba(110,104,108,'][i % 4], gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.16 + Rp() * .22) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // ropy lava: lobes that ran and froze, each wrinkled in arcs across its flow
      for (let c = 0; c < 44; c++) { const [cx, cz] = near(), rot = Rp() * 6.283, L = (1.6 + Rp() * 3) * u, wd = (.8 + Rp() * 1.3) * u; x2.save(); x2.translate(cx, cz); x2.rotate(rot); x2.fillStyle = 'rgba(14,12,16,.55)'; x2.beginPath(); x2.ellipse(0, 0, L, wd, 0, 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(120,108,114,.5)'; x2.lineWidth = .06 * u; x2.beginPath(); x2.ellipse(0, 0, L, wd, 0, -1.2, 1.2); x2.stroke(); x2.save(); x2.beginPath(); x2.ellipse(0, 0, L, wd, 0, 0, 6.2832); x2.clip(); for (let k = 0; k < 16; k++) { const xx = -L + k * L / 7.5; x2.strokeStyle = k & 1 ? 'rgba(96,86,92,.5)' : 'rgba(6,5,8,.55)'; x2.lineWidth = .07 * u; x2.beginPath(); x2.arc(xx - wd * 1.3, 0, wd * 1.5, -.75, .75); x2.stroke(); } x2.restore(); x2.restore(); }
      // ash in drifts, sulphur about the vents, scorched rings
      for (let i = 0; i < 70; i++) { const [px, pz] = near(), L = (1 + Rp() * 2.4) * u; x2.save(); x2.translate(px, pz); x2.rotate(.4 + (Rp() - .5) * .4); x2.scale(1, .3 + Rp() * .2); const gr = x2.createRadialGradient(0, 0, 0, 0, 0, L); gr.addColorStop(0, i % 5 ? 'rgba(150,144,146,.4)' : 'rgba(226,196,60,.4)'); gr.addColorStop(1, 'rgba(150,144,146,0)'); x2.fillStyle = gr; x2.fillRect(-L, -L, 2 * L, 2 * L); x2.restore(); }
      // cracks: most cold and black, those near the melt alight
      for (let c = 0; c < 150; c++) { let [px, pz] = near(), a = Rp() * 6.283; const hot = Math.min(segD(px, pz, RIVER), segD(px, pz, FEED)) < 4.5 * u || inLake(px, pz, 3 * u) || Rp() < .22, P = [[px, pz]]; for (let k = 0; k < 6 + (Rp() * 9 | 0); k++) { a += (Rp() - .5) * 1.5; px += Math.cos(a) * .36 * u; pz += Math.sin(a) * .36 * u; if (dBoard(px, pz) < .5 * u) break; P.push([px, pz]); } if (P.length < 3) continue;
        const draw = () => { x2.beginPath(); P.forEach((q, i) => i ? x2.lineTo(q[0], q[1]) : x2.moveTo(q[0], q[1])); x2.stroke(); }; if (hot) { x2.strokeStyle = 'rgba(255,80,10,.22)'; x2.lineWidth = .34 * u; draw(); x2.strokeStyle = 'rgba(255,110,20,.5)'; x2.lineWidth = .12 * u; draw(); x2.strokeStyle = '#ffc24a'; x2.lineWidth = .04 * u; draw(); } else { x2.strokeStyle = 'rgba(100,90,96,.4)'; x2.lineWidth = .1 * u; draw(); x2.strokeStyle = '#08070a'; x2.lineWidth = .05 * u; draw(); } }
      for (let i = 0; i < 2600; i++) { const [px, pz] = near(1.5), rx = (.025 + Rp() * Rp() * .1) * u; x2.fillStyle = ['#0c0a0e', '#5a5056', '#3a3236', '#7a4a3a'][i % 4]; x2.beginPath(); x2.ellipse(px, pz, rx, rx * .7, Rp() * 3, 0, 6.2832); x2.fill(); if (i % 9 === 0) { x2.fillStyle = '#ff8a2a'; x2.beginPath(); x2.arc(px, pz, rx * .5, 0, 6.2832); x2.fill(); } }
      // the melt's banks: the glow thrown on the ground, then the black levee
      for (const [P, hw] of [[RIVER, RW], [FEED, FW]]) for (const [wd, c] of [[hw * 2 + 5 * u, 'rgba(255,70,10,.1)'], [hw * 2 + 2.8 * u, 'rgba(255,90,16,.18)'], [hw * 2 + 1.3 * u, 'rgba(255,120,30,.3)'], [hw * 2 + .5 * u, '#120e10'], [hw * 2, '#ff7a1a']]) { pathOf(x2, P); x2.strokeStyle = c; x2.lineWidth = wd; x2.stroke(); }
      for (const [m, c] of [[2.6 * u, 'rgba(255,70,10,.1)'], [1.5 * u, 'rgba(255,90,16,.18)'], [.7 * u, 'rgba(255,120,30,.3)'], [.26 * u, '#120e10'], [0, '#ff7a1a']]) { x2.fillStyle = c; x2.beginPath(); x2.ellipse(LAKE[0], LAKE[1], LAKE[2] + m, LAKE[3] + m, 0, 0, 6.2832); x2.fill(); }
      // the board's own apron: the tops of basalt columns, six-sided, worn to a pavement; the shade at its foot, lit a little from the lava tiles
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [bx, bz] of tiles) { x2.moveTo(bx + r, bz); x2.arc(bx, bz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.4, 'rgba(8,6,10,.6)');
      layer({ x: x2, s, scratch: (() => { const c = document.createElement('canvas'); c.width = c.height = W; return c; })() }, [-HW - tr * 4.4, -HD - tr * 4.4, HW + tr * 4.4, HD + tr * 4.4], x => { x.fillStyle = '#fff'; x.beginPath(); for (const [bx, bz] of tiles) { x.moveTo(bx + tr * 3.15, bz); x.arc(bx, bz, tr * 3.15, 0, 6.2832); } x.fill(); }, x => { const Rq = rng(seed + 73), hs = .2 * u, n = Math.ceil((Math.hypot(HW, HD) + tr * 5) / hs); x.fillStyle = '#17141a'; x.fillRect(-n * hs, -n * hs, 2 * n * hs, 2 * n * hs);
        for (let ix = -n; ix < n; ix++) for (let iz = -Math.ceil(n / .866); iz < n / .866; iz++) { const cx = (ix + (iz & 1) * .5) * hs * 1.732, cz = iz * hs * 1.5, k = Rq(); x.fillStyle = k < .3 ? '#4a444c' : k < .6 ? '#3a343c' : k < .85 ? '#575058' : '#2c262e'; x.beginPath(); for (let q = 0; q < 6; q++) { const a = q * 1.0472 + .5236; q ? x.lineTo(cx + Math.cos(a) * hs * .9, cz + Math.sin(a) * hs * .9) : x.moveTo(cx + Math.cos(a) * hs * .9, cz + Math.sin(a) * hs * .9); } x.fill(); if (k > .93) { x.fillStyle = 'rgba(255,120,30,.5)'; x.beginPath(); x.arc(cx, cz, hs * .25, 0, 6.2832); x.fill(); } } });
      for (const [k, a] of [[1.6, .1], [1.42, .13], [1.26, .17], [1.12, .26]]) U(tr * k, `rgba(4,2,6,${a})`); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax, az, ar * .15, ax, az, ar * 1.25); gr.addColorStop(0, `rgba(4,2,6,${aa})`); gr.addColorStop(1, 'rgba(4,2,6,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 2.6, ar * 2.6); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, lo, det: .7, height, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => { out.copy(col(GROUND)).multiplyScalar(.7 + fbm(N1, x / (7 * u), z / (7 * u), 2) * .6); const dr = Math.min(segD(x, z, RIVER) / RW, segD(x, z, FEED) / FW); if (dr < 1) out.copy(col('#ff7a1a')); else out.lerp(col('#a8320e'), sstep(5, 1, dr) * .5); return out.lerp(col('#5a2218'), sstep(120, 320, Math.hypot(x, z)) * .6); } });

    /* --- the melt: river, feeder and lake, flowing --- */
    { const LZ = X.golf && X.golf.lavaize, lm = new TT.MeshStandardMaterial({ color: col('#ff5a12'), emissive: col('#ff3a00'), emissiveIntensity: 1.2, roughness: .5 }); if (LZ) LZ(lm, .4); LIVE.push(lm);
      const pos = [], idx = [], nr = [], uv = [], strip = (P, hw) => { const b = pos.length / 3; P.forEach((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], pp = P[Math.max(0, i - 1)], dx = q[0] - pp[0], dz = q[1] - pp[1], L = Math.hypot(dx, dz) || 1, y = height(p[0], p[1]) + .06 * u; for (const sg of [-1, 1]) { pos.push(p[0] - dz / L * sg * hw, y, p[1] + dx / L * sg * hw); nr.push(0, 1, 0); uv.push(sg, i); } if (i) { const a = b + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); };
      strip(RIVER.filter(p => Math.hypot(p[0], p[1]) < 300), RW); strip(FEED, FW); { const b = pos.length / 3, y = .05 * u; pos.push(LAKE[0], y, LAKE[1]); nr.push(0, 1, 0); uv.push(0, 0); for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832; pos.push(LAKE[0] + Math.cos(a) * LAKE[2], y, LAKE[1] + Math.sin(a) * LAKE[3]); nr.push(0, 1, 0); uv.push(Math.cos(a), Math.sin(a)); } for (let k = 0; k < 28; k++) idx.push(b, b + 1 + (k + 1) % 28, b + 1 + k); }
      const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new TT.Float32BufferAttribute(nr, 3)); ge.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); const m = new TT.Mesh(ge, lm); m.renderOrder = 1; g.add(m); }
    // the cone: its flanks, the crater alight, three streams down the side that faces us, the smoke standing over it
    { const mb = new MB(), [cx, cz, R0, H] = CONE, NS = 22, NK = 9, P = (k, j) => { const t = k / NK, a = j / NS * 6.2832, r = (R0 * (1 - t) + R0 * .16 * t) * (1 + (fbm(N2, Math.cos(a) * 3 + t * 2, Math.sin(a) * 3, 2) - .5) * .3 * (1 - t * .5)); return [cx + Math.cos(a) * r, H * Math.pow(t, 1.7) - 2, cz + Math.sin(a) * r]; }, cf = (x, y, z, out) => out.copy(col('#17121a')).lerp(col('#3a2428'), clamp(y / (H * .6), 0, 1)).lerp(col('#c23a12'), sstep(H * .8, H, y + 2));
      for (let k = 0; k < NK; k++) for (let j = 0; j < NS; j++) mb.quad(P(k, j), P(k, j + 1), P(k + 1, j + 1), P(k + 1, j), cf);
      const cm = new TT.Mesh(mb.geo(), vegMat(true)); g.add(cm);
      const hot = new MB(); { const top = []; for (let j = 0; j < NS; j++) top.push(P(NK, j)); for (let j = 0; j < NS; j++) hot.tri([cx, H - 5, cz], top[(j + 1) % NS], top[j], (x, y, z, out) => out.copy(col(y < H - 3 ? '#ffe07a' : '#ff6a1a'))); }
      for (const [a0, wd] of [[1.3, .018], [1.72, .026], [2.15, .014]]) for (let k = NK * 4; k > 3; k--) { const t0 = k / (NK * 4), t1 = (k - 1) / (NK * 4), at = t => { const a = a0 + Math.sin(t * 9 + a0 * 3) * .06, r = (R0 * (1 - t) + R0 * .16 * t) * 1.02 + .3; return [a, r, H * Math.pow(t, 1.7) - 1.6]; }, [aa, ra, ya] = at(t0), [ab, rb, yb] = at(t1), w0 = wd * (1.6 - t0), w1 = wd * (1.6 - t1); hot.quad([cx + Math.cos(aa - w0) * ra, ya, cz + Math.sin(aa - w0) * ra], [cx + Math.cos(aa + w0) * ra, ya, cz + Math.sin(aa + w0) * ra], [cx + Math.cos(ab + w1) * rb, yb, cz + Math.sin(ab + w1) * rb], [cx + Math.cos(ab - w1) * rb, yb, cz + Math.sin(ab - w1) * rb], (x, y, z, out) => out.copy(col('#ff4a0a')).lerp(col('#ffd060'), clamp(y / H, 0, 1))); }
      const hm = new TT.MeshBasicMaterial({ vertexColors: true, side: TT.DoubleSide, fog: false, toneMapped: false }); LIVE.push(hm); g.add(new TT.Mesh(hot.geo(), hm));
      const sm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false, color: new TT.Color(.42, .3, .3) }); LIVE.push(sm); for (let k = 0; k < (lo ? 6 : 10); k++) { const m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), sm); m.position.set(cx + k * 5 + Math.sin(k * 2) * 6, H + 6 + k * 7, cz + Math.cos(k * 3) * 5); const sc = 12 + k * 4; m.scale.set(sc, sc * .6, sc * .8); m.rotation.y = k; g.add(m); }
      const gm = new TT.MeshBasicMaterial({ color: new TT.Color(1, .5, .16), fog: false, transparent: true, opacity: .55, depthWrite: false }); LIVE.push(gm); const gl = new TT.Mesh(geo('cloud1', () => cloud(2)), gm); gl.position.set(cx, H + 3, cz); gl.scale.set(11, 5, 9); g.add(gl); }
    // embers rising over everything
    if (TT.Points && TT.PointsMaterial) { const ec = document.createElement('canvas'); ec.width = ec.height = 32; const e2 = ec.getContext('2d'), gr = e2.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(.4, 'rgba(255,140,40,.9)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); e2.fillStyle = gr; e2.fillRect(0, 0, 32, 32); const et = new TT.CanvasTexture(ec); LIVE.push(et);
      const n = lo ? 220 : 480, SX = rIn + 8 * u, SY = 11 * u, p = new Float32Array(n * 3), b = []; for (let i = 0; i < n; i++) b.push([(R() * 2 - 1) * SX, R() * SY, (R() * 2 - 1) * SX, .5 + R() * .9, R() * 6.28]);
      const pg = new TT.BufferGeometry(); pg.setAttribute('position', new TT.BufferAttribute(p, 3)); const pm = new TT.PointsMaterial({ color: 0xffffff, map: et, size: .16 * u, sizeAttenuation: true, transparent: true, opacity: .95, depthWrite: false, fog: false, toneMapped: false, blending: TT.AdditiveBlending || 2 }); LIVE.push(pm); const pts = new TT.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 5; g.add(pts);
      const rise = t => { for (let i = 0; i < n; i++) { const q = b[i], y = (t * q[3] * .9 * u + q[1]) % SY; p[i * 3] = q[0] + Math.sin(t * 1.1 + q[4] + y * .5) * .4 * u; p[i * 3 + 1] = y; p[i * 3 + 2] = q[2] + Math.cos(t * .9 + q[4]) * .4 * u; } pg.attributes.position.needsUpdate = true; }; rise(0); ANIM = rise; }
    live = true;
    const cinder = () => { const mb = new MB(); mb.add(lump(0, 4, .3), mat(0, .2, 0, 0, .5, .34, .44), (x, y, z, out) => out.copy(col('#0e0c10')).lerp(col('#5a5056'), clamp(y / .4, 0, 1))); return mb.geo(); };
    const D = { bones: { geo: geo('vcBones', vcBones), cast: true }, camp: { geo: geo('vcCamp', vcCamp), two: true, cast: true }, vent: { geo: geo('vcVent', vcVent), two: true }, cinder: { geo: geo('vcCinder', cinder), cast: true } };
    for (let k = 0; k < 3; k++) D['basalt' + k] = { geo: geo('vcBasalt' + k, () => vcBasalt(k * 7 + 3)), cast: true }; for (let k = 0; k < 2; k++) { D['shard' + k] = { geo: geo('vcShard' + k, () => vcShard(k * 5 + 2)), cast: true }; D['tree' + k] = { geo: geo('vcTree' + k, () => vcTree(k * 3 + 1)), cast: true }; }
    for (const k of ['butte', 'table', 'spire']) for (let v = 0; v < 2; v++) D[k + v] = { geo: geo('cy' + k + v, () => MESA[k](v * 7 + 3)), two: true };
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }


  /* =====================================================================
     ホーンテッド — the grounds of a haunted manor by night (2026-12-05: made to the Green Hills standard). The house stands on its mound
     behind, every other window alight, bats about its tower, a great moon beyond; a cobbled drive winds up to it between lanterns.
     A graveyard inside iron railings to the right, a pumpkin patch with its scarecrow to the left, a black pond holding the moon
     (water, as everywhere water lies), dead trees with crows in them, ghosts drifting over the grass. What glows, glows: windows,
     lantern flames, the pumpkins' faces, toadstools in their rings.
     ===================================================================== */
  function hnManor(glow) {   // glow: only the lit panes (drawn unlit by the dark, in their own material)
    const mb = new MB(), TT = T(), wall = (y0, y1) => (x, y, z, out) => out.copy(col('#2a2434')).lerp(col('#5a5068'), clamp((y - y0) / (y1 - y0), 0, 1)).multiplyScalar(Math.abs(Math.sin(y * 14)) < .12 ? .86 : 1), roofC = (x, y, z, out) => out.copy(col('#17141f')).lerp(col('#3a3448'), (Math.sin(x * 19 + y * 23) + 1) / 4 + .2), R = rng(5);
    const win = (x, y, z, ry, w2, h2) => { const lit = R() < .55; mb.push(mat(x, y, z, ry)); if (glow) { if (lit) { mb.quad([-w2, 0, .012], [w2, 0, .012], [w2, h2, .012], [-w2, h2, .012], '#ffc24a'); mb.tri([-w2, h2, .012], [w2, h2, .012], [0, h2 + w2 * .9, .012], '#ffd87a'); } } else { mb.box(w2 * 2 + .06, h2 + .05, .03, 0, -.02, 0, '#17141f'); if (!lit) { mb.quad([-w2, 0, .02], [w2, 0, .02], [w2, h2, .02], [-w2, h2, .02], '#0e0c16'); } mb.box(.02, h2, .03, 0, 0, .012, '#17141f'); mb.box(w2 * 2, .02, .03, 0, h2 * .5, .012, '#17141f'); } mb.pop(); };
    const block = (x, z, w2, d2, h, floors, n) => { if (!glow) mb.box(w2, h, d2, x, 0, z, wall(0, h)); for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const wx = x - w2 / 2 + (k + .5) * w2 / n, wy = .28 + f * (h - .2) / floors; win(wx, wy, z + d2 / 2, 0, .1, .3); win(wx, wy, z - d2 / 2, Math.PI, .1, .3); } for (let f = 0; f < floors; f++) for (const sg of [-1, 1]) win(x + sg * w2 / 2, .28 + f * (h - .2) / floors, z, sg * Math.PI / 2, .1, .3); };
    const gable = (x, z, w2, d2, y, h) => { if (glow) return; const a = w2 / 2 + .08, b = d2 / 2 + .08; mb.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y + h, z], [x - a, y + h, z], roofC); mb.quad([x + a, y, z - b], [x - a, y, z - b], [x - a, y + h, z], [x + a, y + h, z], roofC); mb.tri([x - a + .08, y, z - b + .08], [x - a + .08, y, z + b - .08], [x - a + .08, y + h, z], wall(y, y + h)); mb.tri([x + a - .08, y, z + b - .08], [x + a - .08, y, z - b + .08], [x + a - .08, y + h, z], wall(y, y + h)); };
    block(0, 0, 2.6, 1.5, 2.1, 3, 5); gable(0, 0, 2.6, 1.5, 2.1, 1.0); block(-2.0, .2, 1.5, 1.2, 1.5, 2, 3); gable(-2.0, .2, 1.5, 1.2, 1.5, .8); block(2.0, .2, 1.5, 1.2, 1.5, 2, 3); gable(2.0, .2, 1.5, 1.2, 1.5, .8);
    // the tower with its witch's-hat roof; a turret on the far corner; chimneys; the porch and steps
    if (!glow) { mb.box(.9, 3.6, .9, .7, 0, .5, wall(0, 3.6)); mb.add(new TT.ConeGeometry(.78, 1.5, 4).rotateY(.785).translate(0, .75, 0), mat(.7, 3.6, .5), roofC); mb.cyl(.012, .012, .4, 4, .7, 5.1, .5, '#8a8498'); mb.add(new TT.CylinderGeometry(.34, .34, 2.9, 8).translate(0, 1.45, 0), mat(-1.3, 0, -.75), wall(0, 2.9)); mb.add(new TT.ConeGeometry(.44, 1.0, 8).translate(0, .5, 0), mat(-1.3, 2.9, -.75), roofC);
      for (const [x, z, h] of [[-.6, -.3, 3.5], [1.9, .1, 2.7], [-2.3, .1, 2.6]]) { mb.box(.22, h, .22, x, 0, z, '#3a3040'); mb.box(.28, .08, .28, x, h, z, '#17141f'); } mb.box(.9, .08, .7, 0, 0, 1.05, '#4a4458'); mb.box(.7, .06, .5, 0, .08, .98, '#4a4458'); for (const sx of [-.34, .34]) mb.box(.07, .9, .07, sx, .14, 1.15, '#3a3448'); mb.quad([-.5, 1.04, 1.3], [.5, 1.04, 1.3], [.5, 1.2, .76], [-.5, 1.2, .76], roofC); mb.box(.36, .7, .04, 0, .14, .76, '#1a121a'); }
    for (const y of [1.2, 2.2, 3.0]) win(.7, y, .96, 0, .12, .36); win(.7, 2.4, .5 + .0, 0, 0, 0); win(1.16, 2.2, .5, Math.PI / 2, .12, .36); if (glow) mb.quad([-.14, .2, .79], [.14, .2, .79], [.14, .74, .79], [-.14, .74, .79], '#ff9a2a');
    return mb.geo();
  }
  function hnTomb(k) { const mb = new MB(), TT = T(), st = (x, y, z, out) => out.copy(col('#3a3a46')).lerp(col('#9a9aa8'), clamp(y / .8, 0, 1)); if (k === 0) { mb.box(.4, .5, .1, 0, 0, 0, st, 0, -.08); mb.add(new TT.CylinderGeometry(.2, .2, .1, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 0), mat(0, .5, -.04, 0, 1, 1, 1, -.08), st); } else if (k === 1) { mb.box(.12, .9, .1, 0, 0, 0, st, 0, 0, .07); mb.box(.5, .12, .1, .05, .56, 0, st, 0, 0, .07); mb.box(.34, .08, .22, 0, 0, 0, '#4a4a56'); } else { mb.box(.34, .14, .34, 0, 0, 0, '#4a4a56'); mb.add(new TT.CylinderGeometry(.07, .15, 1.0, 4).rotateY(.785).translate(0, .5, 0), mat(0, .14, 0), st); mb.add(new TT.ConeGeometry(.1, .16, 4).rotateY(.785).translate(0, .08, 0), mat(0, 1.14, 0), '#aaaab8'); } mb.add(lump(0, k + 2, .3), mat(.1, .03, .1, 0, .24, .05, .2), '#3f5a3a'); return mb.geo(); }
  function hnCrypt() { const mb = new MB(), st = (x, y, z, out) => out.copy(col('#34343f')).lerp(col('#8a8a98'), clamp(y / 1.3, 0, 1)); mb.box(1.5, .12, 1.9, 0, 0, 0, '#4a4a56'); mb.box(1.3, .95, 1.7, 0, .12, 0, st); for (const sx of [-.5, .5]) mb.cyl(.07, .08, .95, 6, sx, .12, .92, '#9a9aa8'); mb.box(1.5, .1, 1.95, 0, 1.07, 0, '#5a5a66'); mb.tri([-.75, 1.17, .97], [.75, 1.17, .97], [0, 1.6, .97], st); mb.tri([.75, 1.17, -.97], [-.75, 1.17, -.97], [0, 1.6, -.97], st); mb.quad([-.75, 1.17, .97], [0, 1.6, .97], [0, 1.6, -.97], [-.75, 1.17, -.97], '#3a3448'); mb.quad([0, 1.6, .97], [.75, 1.17, .97], [.75, 1.17, -.97], [0, 1.6, -.97], '#2a2434'); mb.box(.5, .74, .03, 0, .12, .86, '#0e0c16'); mb.box(.08, .3, .06, 0, 1.6, .9, '#9a9aa8'); mb.box(.22, .07, .06, 0, 1.72, .9, '#9a9aa8'); return mb.geo(); }
  function hnFence() { const mb = new MB(); for (let k = 0; k < 7; k++) { const x = -.5 + k / 6; mb.box(.02, .78, .02, x, 0, 0, '#0e0c14'); mb.add(new (T().ConeGeometry)(.03, .1, 4).translate(0, .05, 0), mat(x, .78, 0), '#17141f'); } for (const y of [.14, .62]) mb.box(1.0, .025, .025, 0, y, 0, '#0e0c14'); mb.box(.06, .92, .06, -.5, 0, 0, '#17141f'); return mb.geo(); }
  function hnTree(seed, dep0) { const mb = new MB(), TT = T(), R = rng(seed), bark = (x, y, z, out) => out.copy(col('#17121a')).lerp(col('#4a3e4a'), clamp(y / 2, 0, 1)), br = (m, L, r, dep) => { mb.push(m); mb.add(new TT.CylinderGeometry(r * .55, r, L, 4, 1, true).translate(0, L / 2, 0), null, bark); if (dep > 0) for (let k = 0; k < 2 + (dep > 1 ? 1 : 0); k++) br(mat(0, L * (.7 + R() * .3), 0, R() * 6.28, 1, 1, 1, 0, (.5 + R() * .5) * (k & 1 ? 1 : -1)), L * (.55 + R() * .15), r * .55, dep - 1); mb.pop(); }; br(mat(0, 0, 0, 0, 1, 1, 1, 0, .08), 1.1, .13, dep0);
    if (seed % 2) { mb.push(mat(.34, 1.62, .1)); mb.add(lump(0, 3, .05), mat(0, .06, 0, 0, .07, .07, .12), '#0a0810'); mb.add(new TT.IcosahedronGeometry(.05, 0), mat(0, .14, .1), '#0a0810'); mb.add(new TT.ConeGeometry(.02, .07, 4).rotateX(Math.PI / 2), mat(0, .14, .17), '#e0a020'); mb.pop(); } return mb.geo(); }
  function hnPumpkin(glow) { const mb = new MB(), TT = T(); if (glow) { for (const sx of [-.09, .09]) mb.tri([sx - .05, .2, .235], [sx + .05, .2, .235], [sx, .28, .22], '#ffd24a'); mb.tri([-.12, .13, .24], [.12, .13, .24], [0, .07, .245], '#ffd24a'); mb.tri([-.03, .16, .245], [.03, .16, .245], [0, .2, .24], '#ffb02a'); return mb.geo(); }
    mb.add(new TT.SphereGeometry(.25, 10, 6), mat(0, .19, 0, 0, 1, .78, 1), (x, y, z, out) => out.copy(col('#b8480e')).lerp(col('#ff8a1f'), clamp(y / .36, 0, 1)).multiplyScalar(Math.abs(Math.sin(Math.atan2(z, x) * 5)) < .2 ? .78 : 1)); mb.cyl(.02, .035, .1, 5, 0, .36, 0, '#3f6a34', false, 0, .3); return mb.geo(); }
  function hnScarecrow() { const mb = new MB(), TT = T(); mb.box(.06, 1.5, .06, 0, 0, 0, '#5a4632'); mb.box(1.2, .06, .06, 0, 1.05, 0, '#5a4632'); mb.box(.4, .5, .16, 0, .66, 0, '#6a3a2a'); for (const sg of [-1, 1]) { mb.box(.4, .14, .14, sg * .36, .98, 0, '#6a3a2a'); for (let k = 0; k < 3; k++) mb.tri([sg * .56, 1.02, 0], [sg * (.7 + k * .02), .92 + k * .08, .04], [sg * (.7 + k * .02), .96 + k * .08, -.04], '#d9b04a'); } mb.add(new TT.SphereGeometry(.2, 8, 6), mat(0, 1.36, 0, 0, 1, .85, 1), '#e07a1a'); mb.add(new TT.ConeGeometry(.3, .34, 8).translate(0, .17, 0), mat(0, 1.5, 0, 0, 1, 1, 1, 0, .2), '#2a2030'); mb.cyl(.36, .36, .02, 10, 0, 1.5, 0, '#2a2030'); for (const sx of [-.07, .07]) mb.tri([sx - .04, 1.38, .19], [sx + .04, 1.38, .19], [sx, 1.44, .18], '#17101a'); return mb.geo(); }
  function hnLantern(glow) { const mb = new MB(); if (glow) { mb.box(.11, .14, .11, .22, .92, 0, '#ffc24a'); return mb.geo(); } mb.box(.05, 1.3, .05, 0, 0, 0, '#17141f'); mb.box(.3, .04, .04, .12, 1.26, 0, '#17141f'); mb.box(.02, .14, .02, .22, 1.1, 0, '#17141f'); mb.box(.16, .03, .16, .22, 1.07, 0, '#17141f'); mb.box(.16, .03, .16, .22, .89, 0, '#17141f'); for (const [a, b] of [[-.07, -.07], [.07, -.07], [.07, .07], [-.07, .07]]) mb.box(.015, .16, .015, .22 + a, .91, b, '#17141f'); return mb.geo(); }
  function hnGhost() { const mb = new MB(), TT = T(); mb.add(new TT.SphereGeometry(.3, 10, 6, 0, 6.2832, 0, Math.PI / 2), mat(0, .5, 0), '#f4f6ff'); for (let k = 0; k < 10; k++) { const a0 = k / 10 * 6.2832, a1 = (k + 1) / 10 * 6.2832, y0 = (k & 1) ? -.02 : .1, y1 = (k & 1) ? .1 : -.02; mb.quad([Math.cos(a0) * .34, y0, Math.sin(a0) * .34], [Math.cos(a1) * .34, y1, Math.sin(a1) * .34], [Math.cos(a1) * .3, .5, Math.sin(a1) * .3], [Math.cos(a0) * .3, .5, Math.sin(a0) * .3], (x, y, z, out) => out.copy(col('#b8c4ee')).lerp(col('#f4f6ff'), clamp(y / .5, 0, 1))); } for (const sx of [-.1, .1]) mb.add(new TT.IcosahedronGeometry(.045, 0), mat(sx, .58, .26, 0, 1, 1.4, .5), '#1a1830'); mb.add(new TT.IcosahedronGeometry(.05, 0), mat(0, .44, .28, 0, 1, 1.3, .5), '#1a1830'); for (const sg of [-1, 1]) mb.add(lump(0, 3, .1), mat(sg * .34, .4, .08, 0, .12, .07, .08), '#e6eaff'); return mb.geo(); }
  function hnBat() { const mb = new MB(); for (const sg of [-1, 1]) { mb.tri([0, 0, .06], [sg * .34, .06, 0], [sg * .18, 0, -.1], '#120e1a'); mb.tri([sg * .34, .06, 0], [sg * .52, 0, -.06], [sg * .18, 0, -.1], '#1a1626'); mb.tri([0, 0, .06], [sg * .18, 0, -.1], [0, 0, -.08], '#120e1a'); } mb.box(.06, .05, .16, 0, -.02, 0, '#0a0810'); return mb.geo(); }
  function haunt(K, w, d, ex) {
    const TT = T(), g = new TT.Group(), lo = LO(), u = K / .05, o = u * .36;
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(HW, HD) + 1.2 * u, tr = ex && ex.tr || .44 * u, tiles = ex && ex.tiles && ex.tiles.length ? ex.tiles : [[0, 0]];
    const seed = Math.round(HW * 37 + HD * 91 + tiles.length), R = rng(seed + 77), N1 = noise2(171), N2 = noise2(173);
    const dBoard = (x, z) => { let b = 1e9; for (let i = 0; i < tiles.length; i++) { const dx = x - tiles[i][0], dz = z - tiles[i][1], q = dx * dx + dz * dz; if (q < b) b = q; } return Math.sqrt(b) - tr; };
    skyDome(g, [[0, '#070614'], [.5, '#14102e'], [.78, '#2c1e4e'], [.88, '#4a2c62'], [.915, '#5a3468'], [1, '#5a3468']]);
    const MANOR = [-(HW * .3 + 3.0 * u), -HD - 6.6 * u], GRAVE = [HW + 5.8 * u, -HD * .45, 3.4 * u, 4.4 * u], PATCH = [-(HW + 5.6 * u), HD * .05], POND = [HW + 5.4 * u, HD + 1.6 * u, 2.2 * u, 1.3 * u];
    const DRIVE = spline([[-HW * .2, HD + 12 * u], [-(HW * .5 + 1 * u), HD + 3.4 * u], [-(HW + 2.8 * u), HD * .5], [-(HW + 3.2 * u), -HD * .6], [-(HW + 2.4 * u), -HD - 2.6 * u], [MANOR[0] + .3 * u, MANOR[1] + 2.9 * u]], .5 * u), DW = .55 * u;
    const inPond = (x, z, m) => Math.hypot((x - POND[0]) / (POND[2] + m), (z - POND[1]) / (POND[3] + m)) < 1, inGrave = (x, z, m) => Math.abs(x - GRAVE[0]) < GRAVE[2] + m && Math.abs(z - GRAVE[1]) < GRAVE[3] + m;
    const KEEP = [], keep = (x, z, r) => KEEP.push([x, z, r]), free = (x, z, r) => { for (const k of KEEP) if (Math.hypot(x - k[0], z - k[1]) < r + k[2]) return false; return true; };
    const height = (x, z) => { const r = Math.hypot(x, z), e = sstep(rIn + .5 * u, rIn + 8 * u, r); let h = e * (fbm(N1, x / (8 * u), z / (8 * u), 3) - .45) * 1.0 * u * (inGrave(x, z, 1 * u) || inPond(x, z, 1.5 * u) ? .15 : 1); h += sstep(4.6 * u, 1.8 * u, Math.hypot(x - MANOR[0], z - MANOR[1])) * 1.0 * u * e; h += sstep(rIn + 40 * u, 250, r) * (6 + fbm(N2, x / 60, z / 60, 3) * 30); return h; };
    const SC = Scatter(g), AO = [], shade = (x, z, r, a) => AO.push([x, z, r, a == null ? .5 : a]), tint = k => new TT.Color(k, k, k);
    const ok = (x, z, r) => dBoard(x, z) > r + .4 * u && segD(x, z, DRIVE) > DW + r && !inPond(x, z, r + .3 * u) && !inGrave(x, z, r) && free(x, z, r);
    const behind = (x, z) => z > HD * .15 && Math.abs(x) < HW + 7 * u && Math.hypot(x, z) < rIn + 14 * u;
    const put = (kind, x, z, sc, sr, ry, tn, sy) => { SC.put(kind, x, height(x, z) - .02 * sc, z, sc, ry == null ? R() * 6.28 : ry, tn || tint(.9 + R() * .2), sy); if (sr) shade(x, z, sr * sc); };
    keep(MANOR[0], MANOR[1], 4.4 * u); keep(PATCH[0], PATCH[1], 2.4 * u);
    const TOMBS = [], GLOWS = [];   // GLOWS: [x, z, r, 'r,g,b'] — light thrown on the ground by what glows
    // the graveyard: rows of stones leaning each its own way, a crypt at the back, railings round it with a gap for the gate
    { const [gx, gz, gw, gd] = GRAVE; for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) { if (R() < .16 || (i === 1 && j < -1)) continue; const x = gx + i * 1.15 * u + (R() - .5) * .3 * u, z = gz + j * 1.1 * u + (R() - .5) * .25 * u; put('tomb' + ((R() * 3) | 0), x, z, o * (1.0 + R() * .35), .5, Math.PI + (R() - .5) * .5); TOMBS.push([x, z]); }
      put('crypt', gx + 1.3 * u, gz - 2.9 * u, o * 1.5, .9, Math.PI - .2, tint(1));
      const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / (1.0 * u)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; SC.put('fence', x, height(x, z), z, L / n, -Math.atan2(z1 - z0, x1 - x0), null, o * 1.3); } };
      rail(gx - gw, gz - gd, gx + gw, gz - gd); rail(gx + gw, gz - gd, gx + gw, gz + gd); rail(gx + gw, gz + gd, gx - gw, gz + gd); rail(gx - gw, gz + gd, gx - gw, gz + 1.0 * u); rail(gx - gw, gz - 1.0 * u, gx - gw, gz - gd); }
    // the pumpkin patch and its keeper
    { for (let i = 0; i < 16; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 2.0 * u, x = PATCH[0] + Math.cos(a) * r, z = PATCH[1] + Math.sin(a) * r * .8, sc = o * (.7 + R() * .8), ry = Math.atan2(-x, 6 * u - z) + (R() - .5) * .8; SC.put('pump', x, height(x, z), z, sc, ry, tint(.85 + R() * .3)); if (i % 2 === 0) { SC.put('pglow', x, height(x, z), z, sc, ry, null); GLOWS.push([x, z, .7 * u, '255,150,40']); } shade(x, z, .3 * u, .5); }
      put('scare', PATCH[0] - .4 * u, PATCH[1] - .9 * u, o * 1.5, .4, .7, tint(1)); }
    // lanterns up the drive; pumpkins at the tee; trees, bare, some with a crow
    for (let i = 3; i + 1 < DRIVE.length; i += 5) { const [x, z] = DRIVE[i], [x1, z1] = DRIVE[i + 1], dx = x1 - x, dz = z1 - z, L = Math.hypot(dx, dz) || 1, sg = (i / 5 | 0) & 1 ? 1 : -1, lx = x - dz / L * sg * (DW + .3 * u), lz = z + dx / L * sg * (DW + .3 * u); if (dBoard(lx, lz) < .7 * u || Math.hypot(lx, lz) > rIn + 14 * u) continue; const ry = Math.atan2(-dz * sg, dx * sg) + Math.PI / 2; SC.put('lantern', lx, height(lx, lz), lz, o * 1.25, ry, null); SC.put('lglow', lx, height(lx, lz), lz, o * 1.25, ry, null); GLOWS.push([lx, lz, 1.5 * u, '255,180,70']); keep(lx, lz, .4 * u); }
    { let tx = 0, tz = -1e9; for (const t of tiles) if (t[1] > tz) { tz = t[1]; tx = t[0]; } for (const [dx, dz, sc] of [[-1.6, .5, 1.0], [1.7, .6, .8], [2.1, .2, .55]]) { const x = tx + dx * u, z = tz + dz * u; SC.put('pump', x, 0, z, o * sc, -dx * .3, null); SC.put('pglow', x, 0, z, o * sc, -dx * .3, null); GLOWS.push([x, z, .8 * u, '255,150,40']); } }
    for (let i = 0; i < (lo ? 34 : 60); i++) { const a = R() * 6.283, near = i < 22, r = near ? Math.hypot(HW, HD) * (.8 + R() * .4) + (1.6 + R() * 5) * u : rIn + (8 + R() * 60) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok(x, z, .7 * u) || behind(x, z)) continue; keep(x, z, 1.1 * u); put((near ? 'tree' : 'treeF') + (i % 4), x, z, (1.7 + R() * 1.3) * o * (near ? 1 : 1.5), .3); }
    for (let i = 0; i < (lo ? 80 : 150); i++) { const tl = tiles[(R() * tiles.length) | 0], a = R() * 6.283, dd = tr * (1.5 + R() * R() * 9), x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd; if (!ok(x, z, .1 * u)) continue; const k = i % 5; if (k === 0) { SC.put('shroomG', x, height(x, z), z, o * (.4 + R() * .3), R() * 6, null); GLOWS.push([x, z, .45 * u, '120,255,160']); } else put(k < 3 ? 'weed' : 'stone', x, z, (.3 + R() * .4) * o, 0); }
    // the far woods: black trees on the rises
    for (let i = 0; i < (lo ? 60 : 110); i++) { const a = R() * 6.283, r = 60 + R() * 170, x = Math.cos(a) * r, z = Math.sin(a) * r; SC.put('treeF' + (i % 4), x, height(x, z) - 1, z, (5 + R() * 6) * u * .36 * (1 + r / 120), R() * 6.28, new TT.Color(.5, .45, .6)); }

    /* --- the picture of the ground --- */
    const RN = rIn + 26 * u, W = SZ(lo ? 1024 : 2048), cv = document.createElement('canvas'); cv.width = cv.height = W; const x2 = cv.getContext('2d'), s = W / (2 * RN), GROUND = '#2c3a34';
    x2.fillStyle = GROUND; x2.fillRect(0, 0, W, W); x2.setTransform(s, 0, 0, s, W / 2, W / 2); x2.lineCap = x2.lineJoin = 'round';
    { const Rp = rng(seed + 79), near = k => { const a = Rp() * 6.283, r = rIn * .5 + Math.pow(Rp(), k || 1.3) * 22 * u; return [Math.cos(a) * r, Math.sin(a) * r]; };
      for (let i = 0; i < 800; i++) { const px = (Rp() * 2 - 1) * RN, pz = (Rp() * 2 - 1) * RN, r = (.6 + Rp() * Rp() * 5) * u, t = ['rgba(14,18,26,', 'rgba(70,96,72,', 'rgba(58,44,84,', 'rgba(96,110,96,'][i % 4], gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, t + (.16 + Rp() * .2) + ')'); gr.addColorStop(1, t + '0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); }
      // moonlight lying in pools between the trees' long shadows; mist in the hollows
      for (let i = 0; i < 60; i++) { const [px, pz] = near(), r = (1 + Rp() * 2.4) * u; x2.save(); x2.translate(px, pz); x2.rotate(.6); x2.scale(1, .4 + Rp() * .3); const gr = x2.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, i % 3 ? 'rgba(150,180,230,.24)' : 'rgba(210,220,240,.2)'); gr.addColorStop(1, 'rgba(150,180,230,0)'); x2.fillStyle = gr; x2.fillRect(-r, -r, 2 * r, 2 * r); x2.restore(); }
      // rank grass in tufts, dead leaves blown into drifts, bare earth
      for (let i = 0; i < 3200; i++) { const [px, pz] = near(1.5); x2.lineWidth = .03 * u; for (let k = 0; k < 3; k++) { const a = -1.57 + (k - 1) * .5 + (Rp() - .5) * .3, L = (.09 + Rp() * .12) * u; x2.strokeStyle = ['rgba(96,130,96,.8)', 'rgba(60,90,70,.8)', 'rgba(130,150,110,.7)'][(i + k) % 3]; x2.beginPath(); x2.moveTo(px, pz); x2.lineTo(px + Math.cos(a) * L, pz + Math.sin(a) * L); x2.stroke(); } }
      { const LC = ['#8a4a1e', '#b86a22', '#5a3418', '#a8842a', '#6a2a1a']; for (let i = 0; i < 2600; i++) { const [px, pz] = near(1.6), L = (.05 + Rp() * .06) * u; x2.save(); x2.translate(px, pz); x2.rotate(Rp() * 6.283); x2.fillStyle = LC[(Rp() * LC.length) | 0]; x2.beginPath(); x2.moveTo(-L, 0); x2.quadraticCurveTo(0, -L * .6, L, 0); x2.quadraticCurveTo(0, L * .6, -L, 0); x2.fill(); x2.restore(); } }
      // the drive: cobbles laid one by one, weeds between, its edges sunk
      pathOf(x2, DRIVE); x2.strokeStyle = 'rgba(8,8,14,.6)'; x2.lineWidth = DW * 2 + .3 * u; x2.stroke(); pathOf(x2, DRIVE); x2.strokeStyle = '#3a3a44'; x2.lineWidth = DW * 2; x2.stroke();
      DRIVE.forEach((p, i) => { const q = DRIVE[Math.min(DRIVE.length - 1, i + 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k < 9; k++) { const off = (Rp() * 2 - 1) * DW * .9, al = (Rp() - .5) * .5 * u; x2.save(); x2.translate(p[0] - Math.sin(a) * off + Math.cos(a) * al, p[1] + Math.cos(a) * off + Math.sin(a) * al); x2.rotate(a + (Rp() - .5) * .4); x2.fillStyle = ['#6a6a78', '#55555f', '#7c7c8a', '#4a4a56', '#62586a'][(Rp() * 5) | 0]; const rw = (.08 + Rp() * .05) * u, rh = (.06 + Rp() * .03) * u; x2.beginPath(); x2.ellipse(0, 0, rw, rh, 0, 0, 6.2832); x2.fill(); x2.fillStyle = 'rgba(190,200,230,.25)'; x2.beginPath(); x2.ellipse(-rw * .2, -rh * .3, rw * .5, rh * .35, 0, 0, 6.2832); x2.fill(); x2.restore(); } });
      // the graveyard's ground: paler, a gravel walk down the middle, a mound of turned earth before each stone
      { const [gx, gz, gw, gd] = GRAVE; x2.fillStyle = 'rgba(70,84,80,.6)'; x2.fillRect(gx - gw, gz - gd, 2 * gw, 2 * gd); x2.fillStyle = 'rgba(120,118,130,.6)'; x2.fillRect(gx - gw, gz - .45 * u, 2 * gw, .9 * u); for (let i = 0; i < 500; i++) { x2.fillStyle = ['#8a8a98', '#5a5a66', '#a2a2b0'][i % 3]; x2.beginPath(); x2.arc(gx + (Rp() * 2 - 1) * gw, gz + (Rp() - .5) * .8 * u, .035 * u, 0, 6.2832); x2.fill(); }
        for (const [tx, tz] of TOMBS) { x2.save(); x2.translate(tx, tz + .55 * u); x2.fillStyle = 'rgba(10,8,14,.5)'; x2.beginPath(); x2.ellipse(0, 0, .36 * u, .56 * u, 0, 0, 6.2832); x2.fill(); x2.fillStyle = '#4a3a30'; x2.beginPath(); x2.ellipse(0, 0, .3 * u, .5 * u, 0, 0, 6.2832); x2.fill(); x2.fillStyle = 'rgba(110,90,70,.6)'; x2.beginPath(); x2.ellipse(-.06 * u, -.1 * u, .16 * u, .3 * u, 0, 0, 6.2832); x2.fill(); if (Rp() < .35) for (let q = 0; q < 5; q++) { x2.fillStyle = q ? '#e8e0f0' : '#c94a6a'; x2.beginPath(); x2.arc((Rp() - .5) * .2 * u, -.4 * u + (Rp() - .5) * .1 * u, .04 * u, 0, 6.2832); x2.fill(); } x2.restore(); } }
      // the patch: dug earth in rows, vines
      { x2.save(); x2.translate(PATCH[0], PATCH[1]); x2.fillStyle = 'rgba(52,38,30,.85)'; x2.beginPath(); x2.ellipse(0, 0, 2.5 * u, 2.0 * u, 0, 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(24,16,14,.7)'; x2.lineWidth = .1 * u; for (let k = -6; k <= 6; k++) { const hw2 = Math.sqrt(Math.max(0, 1 - (k / 6.6) ** 2)) * 2.4 * u; x2.beginPath(); x2.moveTo(-hw2, k * .3 * u); x2.lineTo(hw2, k * .3 * u); x2.stroke(); } x2.strokeStyle = '#3f6a34'; x2.lineWidth = .045 * u; for (let k = 0; k < 14; k++) { let px = (Rp() - .5) * 3.6 * u, pz = (Rp() - .5) * 2.8 * u, a = Rp() * 6.28; x2.beginPath(); x2.moveTo(px, pz); for (let q = 0; q < 7; q++) { a += (Rp() - .5) * 1.4; px += Math.cos(a) * .25 * u; pz += Math.sin(a) * .25 * u; x2.lineTo(px, pz); } x2.stroke(); x2.fillStyle = '#4f8a3a'; x2.beginPath(); x2.arc(px, pz, .08 * u, 0, 6.2832); x2.fill(); } x2.restore(); }
      // the pond's bank: black mud, reeds' shadows (the water itself is laid over it)
      for (const [m, c] of [[.7 * u, 'rgba(10,12,18,.4)'], [.35 * u, '#1a1c20'], [0, '#0c1220']]) { x2.fillStyle = c; x2.beginPath(); x2.ellipse(POND[0], POND[1], POND[2] + m, POND[3] + m, 0, 0, 6.2832); x2.fill(); }
      // what glows throws its light on the ground
      for (const [gx, gz, gr0, c] of GLOWS) { const gr = x2.createRadialGradient(gx, gz, 0, gx, gz, gr0); gr.addColorStop(0, `rgba(${c},.5)`); gr.addColorStop(1, `rgba(${c},0)`); x2.fillStyle = gr; x2.fillRect(gx - gr0, gz - gr0, 2 * gr0, 2 * gr0); }
      // the board's own apron: old flagstones, cracked, moss and dead leaves in the joints; the shade at its foot
      const U = (r, f) => { x2.fillStyle = f; x2.beginPath(); for (const [bx, bz] of tiles) { x2.moveTo(bx + r, bz); x2.arc(bx, bz, r, 0, 6.2832); } x2.fill(); };
      U(tr * 3.4, 'rgba(8,8,14,.55)');
      layer({ x: x2, s, scratch: (() => { const c = document.createElement('canvas'); c.width = c.height = W; return c; })() }, [-HW - tr * 4.4, -HD - tr * 4.4, HW + tr * 4.4, HD + tr * 4.4], x => { x.fillStyle = '#fff'; x.beginPath(); for (const [bx, bz] of tiles) { x.moveTo(bx + tr * 3.15, bz); x.arc(bx, bz, tr * 3.15, 0, 6.2832); } x.fill(); }, x => { const Rq = rng(seed + 83), G = .3 * u, n = Math.ceil((Math.hypot(HW, HD) + tr * 5) / G); x.fillStyle = '#23262a'; x.fillRect(-n * G, -n * G, 2 * n * G, 2 * n * G);
        for (let ix = -n; ix < n; ix++) for (let iz = -n; iz < n; iz++) { const ox = (iz & 1) * G * .5, k = Rq(), wd = G * (k < .2 ? 2 : 1) - .05 * u; x.fillStyle = ['#4c4c56', '#3e3e48', '#585866', '#46444e', '#3c454a'][(Rq() * 5) | 0]; x.fillRect(ix * G + ox + .025 * u, iz * G + .025 * u, wd, G - .05 * u); if (k > .8) { x.strokeStyle = 'rgba(14,14,20,.7)'; x.lineWidth = .02 * u; x.beginPath(); x.moveTo(ix * G + ox + G * .2, iz * G + .03 * u); x.lineTo(ix * G + ox + G * .5, iz * G + G * .5); x.lineTo(ix * G + ox + G * .4, iz * G + G - .03 * u); x.stroke(); } if (k < .12) { x.fillStyle = 'rgba(70,110,70,.75)'; x.beginPath(); x.arc(ix * G + ox, iz * G, G * .3, 0, 6.2832); x.fill(); } } });
      for (const [k, a] of [[1.6, .1], [1.42, .13], [1.26, .17], [1.12, .26]]) U(tr * k, `rgba(4,4,10,${a})`); }
    for (const [ax, az, ar, aa] of AO) { const gr = x2.createRadialGradient(ax + ar * .3, az + ar * .2, ar * .15, ax + ar * .3, az + ar * .2, ar * 1.25); gr.addColorStop(0, `rgba(4,4,10,${aa})`); gr.addColorStop(1, 'rgba(4,4,10,0)'); x2.fillStyle = gr; x2.fillRect(ax - ar * 1.3, az - ar * 1.3, ar * 3, ar * 2.8); }
    x2.setTransform(1, 0, 0, 1, 0, 0);
    landOf(g, { rIn, RN, cv, lo, height, rep1: 2 * RN / (1.15 * u), rep2: 2 * RN / (7.3 * u), farCol: (x, z, y, out) => out.copy(col(GROUND)).multiplyScalar(.6 + fbm(N1, x / (7 * u), z / (7 * u), 2) * .7).lerp(col('#2c1e4e'), sstep(110, 320, Math.hypot(x, z)) * .7) });
    pools(g, [[POND[0], POND[1], POND[2], 0, POND[3] / POND[2]]], () => .03 * u, '#1c2c4e', .86);

    /* --- the house; the moon; what moves --- */
    const glowM = new TT.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: TT.DoubleSide }); LIVE.push(glowM);
    { const y = height(MANOR[0], MANOR[1]) - .1 * u, sc = o * 2.2; one(g, 'hnManor', () => hnManor(false), MANOR[0], y, MANOR[1], sc, .12).receiveShadow = true; const gm = new TT.Mesh(geo('hnManorG', () => hnManor(true)), glowM); gm.position.set(MANOR[0], y, MANOR[1]); gm.scale.setScalar(sc); gm.rotation.y = .12; g.add(gm); }
    { const mc = document.createElement('canvas'); mc.width = mc.height = 256; const e = mc.getContext('2d'), Re = rng(31), gl = e.createRadialGradient(128, 128, 60, 128, 128, 128); gl.addColorStop(0, 'rgba(255,244,214,.55)'); gl.addColorStop(.5, 'rgba(230,220,255,.16)'); gl.addColorStop(1, 'rgba(230,220,255,0)'); e.fillStyle = gl; e.fillRect(0, 0, 256, 256); e.fillStyle = '#fff6dc'; e.beginPath(); e.arc(128, 128, 70, 0, 6.2832); e.fill(); e.save(); e.beginPath(); e.arc(128, 128, 70, 0, 6.2832); e.clip(); for (let k = 0; k < 16; k++) { e.fillStyle = `rgba(190,180,160,${.2 + Re() * .25})`; e.beginPath(); e.arc(70 + Re() * 116, 70 + Re() * 116, 5 + Re() * 20, 0, 6.2832); e.fill(); } e.restore();
      const mm = new TT.MeshBasicMaterial({ map: texOf(mc), transparent: true, fog: false, toneMapped: false, depthWrite: false }); LIVE.push(mm); const moonM = new TT.Mesh(new TT.PlaneGeometry(120, 120), mm); moonM.position.set(MANOR[0] + 50, 66, -280); moonM.lookAt(0, 20, 200); moonM.renderOrder = -3; g.add(moonM); }
    if (TT.Points && TT.PointsMaterial) { const n = lo ? 300 : 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.283, el = Math.asin(.1 + R() * .86), r = 318; p[i * 3] = Math.cos(a) * Math.cos(el) * r; p[i * 3 + 1] = Math.sin(el) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r; } const pg = new TT.BufferGeometry(); pg.setAttribute('position', new TT.BufferAttribute(p, 3)); const pm = new TT.PointsMaterial({ color: 0xdcd8ff, size: 1.8, sizeAttenuation: false, fog: false, depthWrite: false, toneMapped: false, transparent: true, opacity: .8 }); LIVE.push(pm); const st = new TT.Points(pg, pm); st.frustumCulled = false; st.renderOrder = -4; g.add(st); }
    { const cm = new TT.MeshBasicMaterial({ vertexColors: true, fog: false, color: new TT.Color(.2, .16, .32) }); LIVE.push(cm); for (let k = 0; k < (lo ? 5 : 8); k++) { const a = k / 8 * 6.283 + R() * .5, r = 180 + R() * 90, m = new TT.Mesh(geo('cloud' + (k % 4), () => cloud(k % 4 + 1)), cm); m.position.set(Math.cos(a) * r, 60 + R() * 40, Math.sin(a) * r); m.scale.set(34 + R() * 20, 7 + R() * 4, 16 + R() * 8); m.rotation.y = R() * 6; g.add(m); } }
    { const ghM = new TT.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .82, fog: false, depthWrite: false, side: TT.DoubleSide }); LIVE.push(ghM); const GH = [], BT = [], spots = [[GRAVE[0] - 1 * u, GRAVE[1] + 1 * u], [GRAVE[0] + 1.2 * u, GRAVE[1] - 1.6 * u], [-(HW + 2.4 * u), -HD - 1.6 * u], [PATCH[0] + 1.4 * u, PATCH[1] + 1.6 * u], [HW + 2.2 * u, -HD - 2.4 * u], [MANOR[0] + 3.4 * u, MANOR[1] + 2.6 * u]];
      spots.forEach(([x, z], i) => { const m = new TT.Mesh(geo('hnGhost', hnGhost), ghM); m.scale.setScalar(o * (1.5 + (i % 3) * .3)); m.renderOrder = 4; g.add(m); GH.push([m, x, z, i * 1.7, .5 + (i % 3) * .2]); GLOWS.push([x, z, 0, '']); });
      const btM = new TT.MeshBasicMaterial({ vertexColors: true, side: TT.DoubleSide, fog: false }); LIVE.push(btM); for (let i = 0; i < (lo ? 5 : 9); i++) { const m = new TT.Mesh(geo('hnBat', hnBat), btM); m.scale.setScalar(o * 1.1); g.add(m); BT.push([m, i * .7, 2.2 + (i % 4) * .9, 5.5 + (i % 3) * 1.4, i % 2 ? 1 : -1]); }
      const my = height(MANOR[0], MANOR[1]);
      const hauntA = t => { for (const [m, x, z, ph, rr] of GH) { const a = t * .35 + ph, px = x + Math.cos(a) * rr * u, pz = z + Math.sin(a * 1.3) * rr * u; m.position.set(px, height(px, pz) + (.7 + Math.sin(t * 1.3 + ph) * .22) * u, pz); m.rotation.y = Math.sin(a) * .8; }
        for (const [m, ph, rr, hh, dir] of BT) { const a = t * .8 * dir + ph; m.position.set(MANOR[0] + .6 * u + Math.cos(a) * rr * u, my + hh * u + Math.sin(t * 2 + ph) * .3 * u, MANOR[1] + Math.sin(a) * rr * u * .7); m.rotation.y = -a + (dir > 0 ? 0 : Math.PI); m.rotation.z = Math.sin(t * 14 + ph) * .5; } };
      hauntA(0); ANIM = hauntA; live = true; }
    const weed = () => { const mb = new MB(); for (let k = 0; k < 5; k++) { const a = k * 1.257, c = Math.cos(a), sn = Math.sin(a); mb.tri([c * .04 - sn * .04, 0, sn * .04 + c * .04], [c * .04 + sn * .04, 0, sn * .04 - c * .04], [c * .24, .36 + (k % 2) * .16, sn * .24], k & 1 ? '#4a6a4a' : '#2f4a3a'); } return mb.geo(); };
    const stone = () => { const mb = new MB(); mb.add(lump(0, 6, .3), mat(0, .16, 0, 0, .4, .28, .34), (x, y, z, out) => out.copy(col('#22222c')).lerp(col('#6a6a7a'), clamp(y / .35, 0, 1))); return mb.geo(); };
    const shroomG = () => { const mb = new MB(); for (let k = 0; k < 6; k++) { const a = k * 1.047, x = Math.cos(a) * .3, z = Math.sin(a) * .3; mb.cyl(.02, .03, .1, 4, x, 0, z, '#d8ffe0', true); mb.add(new TT.ConeGeometry(.07, .06, 6).translate(0, .03, 0), mat(x, .1, z), '#7dffa8'); } return mb.geo(); };
    const D = { crypt: { geo: geo('hnCrypt', hnCrypt), cast: true }, fence: { geo: geo('hnFence', hnFence), two: true }, pump: { geo: geo('hnPump', () => hnPumpkin(false)), cast: true }, pglow: { geo: geo('hnPumpG', () => hnPumpkin(true)), mat: glowM }, scare: { geo: geo('hnScare', hnScarecrow), two: true, cast: true }, lantern: { geo: geo('hnLantern', () => hnLantern(false)), cast: true }, lglow: { geo: geo('hnLanternG', () => hnLantern(true)), mat: glowM }, weed: { geo: geo('hnWeed', weed), two: true }, stone: { geo: geo('hnStone', stone) }, shroomG: { geo: geo('hnShroomG', shroomG), mat: glowM } };
    for (let k = 0; k < 3; k++) D['tomb' + k] = { geo: geo('hnTomb' + k, () => hnTomb(k)), cast: true }; for (let k = 0; k < 4; k++) { D['tree' + k] = { geo: geo('hnTree' + k, () => hnTree(k * 3 + 2, 2)), cast: true }; D['treeF' + k] = { geo: geo('hnTreeF' + k, () => hnTree(k * 3 + 2, 1)) }; }
    SC.flush(D);
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  const MAKE = { haunt, volcano, moon, hills, toy, links: (K, w, d, ex) => hills(K, w, d, ex, 'links'), canyon, city, snow, jungle, factory };
  let live = false, ANIM = null;   // (a scene with something that moves — water, the toy cars: the table keeps drawing; ANIM(t) moves it)
  X.golfScene = {
    live: () => live,
    tick(t) { if (ANIM) try { ANIM(t); } catch (e) { ANIM = null; } },
    has: th => !!MAKE[th],
    rest() { live = false; ANIM = null; },
    build(th, K, w, d, ex) { live = false; ANIM = null; LIVE.forEach(o => { try { o.dispose(); } catch (e) {} }); LIVE = []; const t0 = performance.now(), g = MAKE[th](K, w, d, ex); g.userData.dbg.ms = Math.round(performance.now() - t0); return g; },
  };
})();
