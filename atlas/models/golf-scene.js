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
   This file holds what the lands share (the makers, the ground, the sky, the scatter); each land is its own file in golf-scene/
   (2026-12-12), fetched when its course is played: need(th) → Promise, ready(th).
   Table3D.golfScene = { has(th), need(th), ready(th), build(th, K, w, d, ex) } — ex: { hw, hd, tiles: [[x, z], …] (the board's tiles in the land's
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
    if (flower) for (let k = 0; k < 5; k++) { const a = R() * 6.28, b = .3 + R() * 1.0, r = .52; mb.add(new (T().OctahedronGeometry)(.055, 0), mat(Math.cos(a) * Math.sin(b) * r * (1 + (R() - .5) * .5), .45 + Math.cos(b) * r * .88, Math.sin(a) * Math.sin(b) * r), flower[k % flower.length]); }
    return mb.geo();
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
  function door(mb, x, y, w, h, o) {
    o = o || {}; const f = '#fbf7ee', t = .035, wd = o.col || '#7a4f2e';
    mb.box(w + t * 2, t, .06, x, y + h, 0, f); mb.box(t, h, .06, x - w / 2 - t / 2, y, 0, f); mb.box(t, h, .06, x + w / 2 + t / 2, y, 0, f);
    mb.box(w, h, .025, x, y, .002, grad(wd, o.col2 || '#96663c', y, y + h));
    for (const s of o.dbl ? [-1, 1] : [0]) { const dw = o.dbl ? w / 2 : w, cx = x + s * dw / 2; mb.box(dw * .62, h * .34, .012, cx, y + h * .56, .02, '#4f86a8'); mb.box(dw * .62, h * .3, .012, cx, y + h * .1, .02, o.col2 || '#96663c'); mb.box(.022, .022, .03, cx - (s || 1) * dw * .34 * (o.dbl ? -1 : 1), y + h * .47, .025, '#e2c15a'); }
    mb.box(w + .3, .05, .22, x, y - .05, .12, '#cfc3ab'); mb.box(w + .5, .05, .2, x, y - .1, .3, '#c5b89e');
  }
  function parasol(mb, x, y, z, r, h, c1, c2) {
    mb.cyl(.012, .012, h, 3, x, y, z, '#f4f0e6', true);
    const n = 6, yt = y + h, yb = y + h - r * .42;
    for (let k = 0; k < n; k++) { const a0 = k / n * 6.283, a1 = (k + 1) / n * 6.283; mb.tri([x + Math.cos(a0) * r, yb, z + Math.sin(a0) * r], [x, yt, z], [x + Math.cos(a1) * r, yb, z + Math.sin(a1) * r], k & 1 ? c1 : c2); mb.tri([x + Math.cos(a0) * r, yb, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, yb, z + Math.sin(a1) * r], [x, yt - .04, z], '#d8d2c4'); }
    mb.add(new (T().OctahedronGeometry)(.025, 0), mat(x, yt + .01, z), c1);
  }
  function bench() { const mb = new MB(), w = grad('#6a4628', '#a87a4c', 0, .3); for (const s of [-1, 1]) { mb.box(.03, .14, .16, s * .2, 0, 0, '#3a3a3a'); mb.box(.03, .16, .03, s * .2, .14, -.07, '#3a3a3a'); } for (let k = 0; k < 3; k++) mb.box(.5, .018, .045, 0, .14, -.05 + k * .052, w); for (let k = 0; k < 2; k++) mb.box(.5, .045, .016, 0, .19 + k * .06, -.085, w); return mb.geo(); }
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
  // (2026-12-07 ユーザー：光の感じが雑（半透明の板を並べてるだけ）) a shaft of light is not a pane: brightest along its middle and fading to nothing at
  // both sides, strong where the light comes in and thinning out along its way. quads: [[A, B, C, D] …], A–B the end the light comes from
  // (D under A, C under B). The brightness is in the vertex colours (the material adds them to the picture: vertexColors + additive).
  function softShafts(quads, reach) {
    const TT = T(), NU = 8, NV = 6, p = [], c = [], L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const P = (q, u, v) => L(L(q[0], q[1], u), L(q[3], q[2], u), v), Wt = (u, v) => Math.pow(Math.sin(Math.PI * u), 2) * Math.pow(1 - v * (reach == null ? .9 : reach), 1.3) * Math.min(1, v / .06 + .35);
    for (const q of quads) for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
      for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]]) { const x = P(q, u, v), w = Wt(u, v); p.push(x[0], x[1], x[2]); c.push(w, w, w); } }
    const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(p, 3)); ge.setAttribute('color', new TT.Float32BufferAttribute(c, 3)); LIVE.push(ge); return ge;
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
  function duck() { const mb = new MB(), y = grad('#f3b61a', '#ffe36a', 0, 1.5); mb.add(lump(1, 3, .03), mat(0, .55, 0, 0, .8, .55, 1.0), y); mb.add(lump(1, 5, .03), mat(0, 1.2, .45, 0, .46, .46, .46), y); mb.add(lump(0, 7, .05), mat(0, .8, -.9, 0, .3, .3, .4, -.5), y);
    mb.box(.3, .1, .34, 0, 1.08, .8, '#ff8a1f'); for (const s of [-1, 1]) { mb.add(new (T().OctahedronGeometry)(.06, 0), mat(s * .25, 1.34, .78), '#1d1a18'); mb.add(lump(0, 9, .05), mat(s * .7, .62, -.1, 0, .16, .34, .6), '#f0ac10'); } return mb.geo(); }

  /* ---------- shared by the lands made after the first: the mesh of the ground (flat under the board, a painted picture near, vertex colours far) ---------- */
  function landOf(g, o) {   // o: { rIn, RN, cv, height(x, z), farCol(x, z, y, out), rep1, rep2, lo }
    // (2026-12-06) rings that add nothing are left out: a ring whose every point lies on the straight line between the ring kept before it
    // and the ring after it (height, and colour beyond the picture) is not built — a flat floor costs a few hundred triangles, not six thousand
    const TT = T(), NR = o.lo ? 30 : 36, NS = o.lo ? 72 : 88, RMAX = 330, r0 = o.rIn * .7, pos = [0, 0, 0], uv = [.5, .5], cl = [1, 1, 1], idx = [], c0 = new TT.Color();
    const RG = []; for (let i = 0; i <= NR; i++) { const r = i === 0 ? r0 : r0 * Math.pow(RMAX / r0, i / NR), Y = new Float32Array(NS), C = new Float32Array(NS * 3); for (let j = 0; j < NS; j++) { const a = j / NS * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r, y = o.height(x, z); Y[j] = y; o.farCol(x, z, y, c0); C[j * 3] = c0.r; C[j * 3 + 1] = c0.g; C[j * 3 + 2] = c0.b; } RG.push({ r, Y, C }); }
    const keep = [0], eps = o.rIn * .004; for (let i = 1; i < NR; i++) { const A = RG[keep[keep.length - 1]], B = RG[i + 1]; let ok = B.r / A.r < 2.6; for (let m = keep[keep.length - 1] + 1; m <= i && ok; m++) { const M = RG[m], t = (M.r - A.r) / (B.r - A.r); for (let j = 0; j < NS && ok; j++) { if (Math.abs(M.Y[j] - (A.Y[j] + (B.Y[j] - A.Y[j]) * t)) > eps * (1 + M.r / o.RN)) ok = false; for (let q = 0; q < 3 && ok; q++) if (Math.abs(M.C[j * 3 + q] - (A.C[j * 3 + q] + (B.C[j * 3 + q] - A.C[j * 3 + q]) * t)) > .03) ok = false; } } if (!ok) keep.push(i); } keep.push(NR);
    for (const i of keep) { const { r, Y, C } = RG[i]; for (let j = 0; j < NS; j++) { const a = j / NS * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, Y[j], z); uv.push(x / (2 * o.RN) + .5, 1 - (z / (2 * o.RN) + .5)); cl.push(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); } }
    for (let j = 0; j < NS; j++) idx.push(0, 1 + (j + 1) % NS, 1 + j);
    for (let i = 0; i < keep.length - 1; i++) for (let j = 0; j < NS; j++) { const a = 1 + i * NS + j, b = 1 + i * NS + (j + 1) % NS, c = a + NS, e = b + NS; idx.push(a, b, c, b, e, c); }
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
  // cars that drive round a closed path (pts), one lane each way; → the function that moves them
  // (2026-12-05 ユーザー：水がある場所は水表現に) still water lying on the land — a pond, puddles, wet hollows: every outline in one mesh, with the
  // courses' own water material (ripples, the sky in it). polys: [[x, z] …] outlines, or [cx, cz, r, rot, squash] ellipses
  function pools(g, polys, yOf, hex, op, night) {
    if (!polys.length) return null; const TT = T(), pos = [], uv = [], nr = [], idx = [];
    for (const P of polys) { let ring = P; if (typeof P[0] === 'number') { const [cx, cz, r, ro, sq] = P, c = Math.cos(ro), sn = Math.sin(ro); ring = []; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.2832, lx = Math.cos(a) * r, lz = Math.sin(a) * r * sq; ring.push([cx + lx * c - lz * sn, cz + lx * sn + lz * c]); } }
      let mx = 0, mz = 0; for (const q of ring) { mx += q[0]; mz += q[1]; } mx /= ring.length; mz /= ring.length; const y = yOf(mx, mz), b = pos.length / 3; pos.push(mx, y, mz); uv.push(mx * .1, mz * .1); nr.push(0, 1, 0); for (const q of ring) { pos.push(q[0], y, q[1]); uv.push(q[0] * .1, q[1] * .1); nr.push(0, 1, 0); }
      for (let k = 0; k < ring.length; k++) idx.push(b, b + 1 + (k + 1) % ring.length, b + 1 + k); }
    const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); ge.setAttribute('normal', new TT.Float32BufferAttribute(nr, 3)); ge.setIndex(idx);
    const wc = document.createElement('canvas'); wc.width = wc.height = 4; { const q = wc.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 4, 4); } const wm = new TT.MeshStandardMaterial({ color: col(hex), map: texOf(wc, true), roughness: .12, metalness: .05, transparent: true, opacity: op, depthWrite: false }), WM = X.golf && X.golf.waterize; if (WM) WM(wm, false, !!night); LIVE.push(wm);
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

  /* ---------- the lands, one file each (2026-12-12: was one 690 KB file — only the course played is fetched now) ----------
     golf-scene/<land>.js registers its maker with add(); need(th) fetches it (a Promise; false when it could not be had, and the
     old land of models/golf.js stands in: has(th) goes false). Change a land's file → raise its ?v= below. */
  const S = { live: false, ANIM: null };   // (a scene with something that moves — water, the toy cars: the table keeps drawing; ANIM(t) moves it)
  const PART = { hills: 'golf-scene/hills.js?v=1', toy: 'golf-scene/toy.js?v=1', canyon: 'golf-scene/canyon.js?v=1', city: 'golf-scene/city.js?v=1', snow: 'golf-scene/snow.js?v=1', jungle: 'golf-scene/jungle.js?v=1', factory: 'golf-scene/factory.js?v=1', moon: 'golf-scene/moon.js?v=1', volcano: 'golf-scene/volcano.js?v=1', haunt: 'golf-scene/haunt.js?v=1', reef: 'golf-scene/reef.js?v=1', sky: 'golf-scene/sky.js?v=1', candy: 'golf-scene/candy.js?v=1', galaxy: 'golf-scene/galaxy.js?v=1', clock: 'golf-scene/clock.js?v=1', crystal: 'golf-scene/crystal.js?v=1', giant: 'golf-scene/giant.js?v=1' };
  const fileOf = th => th === 'links' ? 'hills' : th;
  const BASE = ((document.currentScript && document.currentScript.src) || 'models/golf-scene.js').replace(/[^/]*$/, '');
  const MAKE = {}, WAIT = {}, BAD = {};
  function need(th) {
    const f = fileOf(th); if (MAKE[th]) return Promise.resolve(true); if (!PART[f] || BAD[f]) return Promise.resolve(false);
    return WAIT[f] || (WAIT[f] = new Promise(res => {
      const s = document.createElement('script'); s.src = BASE + PART[f]; s.async = true;
      s.onload = () => { if (!MAKE[th]) BAD[f] = 1; res(!!MAKE[th]); };
      s.onerror = () => { BAD[f] = 1; delete WAIT[f]; res(false); };
      document.head.appendChild(s);
    }));
  }
  X.golfScene = {
    kit: { S, CC, LIVE, LO, MB, MESA, STRATA, SZ, Scatter, T, bench, bush, clamp, cloud, col, detailTex, door, duck, fbm, gableRoof, geo, grad, groundMat, landOf, layer, lerp, lump, mat, noise2, oak, one, palm, parasol, pathOf, pools, ringCars, rng, segD, skyDome, softShafts, spline, sstep, stripes, texOf, toyKit, trunk, vegMat },
    add(th, make) { MAKE[th] = make; },
    need, ready: th => !!MAKE[th],
    live: () => S.live,
    tick(t) { if (S.ANIM) try { S.ANIM(t); } catch (e) { S.ANIM = null; try { console.error('golfScene.tick', e); } catch (e2) { } } },
    has: th => !!MAKE[th] || (!!PART[fileOf(th)] && !BAD[fileOf(th)]),
    rest() { S.live = false; S.ANIM = null; },
    build(th, K, w, d, ex) { S.live = false; S.ANIM = null; LIVE.forEach(o => { try { o.dispose(); } catch (e) {} }); LIVE.length = 0; const TT = T(); if (!MAKE[th]) { const g = new TT.Group(); g.userData.dbg = { made: 'wait' }; need(th); return g; } const t0 = performance.now(), g = MAKE[th](K, w, d, ex); g.userData.dbg.ms = Math.round(performance.now() - t0); return g; },
  };
})();
