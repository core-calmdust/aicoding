/* さんすうクロス — the original characters ("さんすうの子たち"), built in the same soft-plush 3D idiom as the atlas's アトラモ
   (Icons3D.KIT: wrap-lit felt materials, bead eyes, blush, felt accessories). Rendered once to WebP by tools/mathcross-chars.js;
   the game only shows the images. 100 characters, each its own body (numbers 0–9, the operators, stationery, shapes and the
   symbols of maths), never a recolour of another. Rarity shows in the build: N plain felt · R a small accessory · SR a hat and a
   prop, velvet sheen · SSR special finish, crown or tiara, sparkles, a number-tile plinth · UR gold, halo, a ring of stars and a
   glowing plinth. */
(function () {
'use strict';
const K = Icons3D.KIT, T = K.T, V3 = K.V3, soft = K.soft, blob = K.blob, mesh = K.mesh, M = K.M, ell = K.ell, face = K.face, sq = K.sq, sqs = K.sqs, puck = K.puck, stick = K.stick, noShadow = K.noShadow, INK = K.INK;
const A3 = window.Avatars3D;
const pl = (hex, under, o) => soft(hex, Object.assign({ under: under ?? hex, uk: .45 }, o || {}));
const shiny = (hex, under) => soft(hex, { under, uk: .45, sheen: 0xffffff, sheenK: .7, rim: .3, rough: .6 });
const goldM = () => soft(0xffd65a, { under: 0xffa040, uk: .4, sheen: 0xfff3c0, sheenK: .8, glow: .08, rough: .5, mat: { metalness: .2 } });
const inkSoft = () => soft(INK, { rough: .45, rim: .05 });
// surfaces for faces
const cylS = (c, r) => (u, v) => { const a = u / r; return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
const flatS = (c) => (u, v) => ({ p: V3(c.x + u, c.y + v, c.z), n: V3(0, 0, 1) });
function capsule(g, mat, a, b, r) {     // a soft tube between two points with round ends
  const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length();
  const cy = mesh(new T.CylinderGeometry(r, r, L, 32, 1, true), mat); cy.position.copy(A).add(B).multiplyScalar(.5);
  cy.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); g.add(cy);
  blob(g, mat, a, r); blob(g, mat, b, r); return cy;
}
function tube(g, mat, pts, r, closed) {  // a plush stroke along points (x, y) in the front plane
  const curve = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2] || 0)), !!closed, 'catmullrom', .5);
  const m = mesh(new T.TubeGeometry(curve, 96, r, 20, !!closed), mat); g.add(m);
  if (!closed) { blob(g, mat, pts[0], r); blob(g, mat, pts[pts.length - 1], r); }
  return m;
}
function extr(shape, depth, mat, bevel) { const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 32 }); geo.center(); return mesh(geo, mat); }
const starShape = (R, r, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return s; };
const heartShape = (k) => { const s = new T.Shape(); s.moveTo(0, -k * .9); s.bezierCurveTo(-k * 1.25, -k * .1, -k * 1.05, k * .95, 0, k * .45); s.bezierCurveTo(k * 1.05, k * .95, k * 1.25, -k * .1, 0, -k * .9); return s; };
const polyShape = (n, R, rot = 0) => { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rot; i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(Math.cos(a) * R, Math.sin(a) * R); } return s; };
function decalText(key, txt, col, w = 256, h = 256, font = 'bold 180px Fredoka, sans-serif') {
  return K.decal('mx-' + key, w, h, (c, W, H) => { c.clearRect(0, 0, W, H || W); c.fillStyle = col; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, (H || W) / 2 + 8); });
}

/* ---------------- the bodies: each returns where the face goes and the anchors ---------------- */
// the 10 digits as plush strokes; f = face spot [x, y], fr = face pad radius
const DIG = {
  0: { pts: [[0, 1.55], [.55, 1.25], [.62, .7], [.5, .2], [0, 0], [-.5, .2], [-.62, .7], [-.55, 1.25]], closed: 1, f: [0, .78], fr: [.46, .5] },
  1: { pts: [[-.4, 1.22], [-.05, 1.6], [0, .8], [0, .05]], f: [0, 1.0], fr: [.42, .44] },
  2: { pts: [[-.5, 1.2], [-.25, 1.55], [.25, 1.55], [.5, 1.2], [.3, .75], [-.55, 0], [.55, 0]], f: [0, 1.28], fr: [.46, .4] },
  3: { pts: [[-.45, 1.45], [.1, 1.6], [.5, 1.32], [.15, .85], [.55, .45], [.1, 0], [-.48, .15]], f: [.12, 1.3], fr: [.42, .38] },
  4: { pts: [[.25, 1.6], [-.55, .45], [.62, .45]], f: [-.08, .95], fr: [.4, .4], bar: [[.3, 1.3], [.3, 0]] },
  5: { pts: [[.5, 1.55], [-.4, 1.55], [-.45, .95], [.25, 1.0], [.55, .55], [.25, .05], [-.45, .15]], f: [.12, .55], fr: [.44, .42] },
  6: { pts: [[.4, 1.55], [-.25, 1.25], [-.55, .55], [-.25, .02], [.35, .1], [.5, .55], [.15, .85], [-.45, .6]], f: [0, .45], fr: [.48, .44] },
  7: { pts: [[-.55, 1.55], [.55, 1.55], [.1, .6], [-.05, 0]], f: [.05, 1.3], fr: [.42, .36] },
  8: { pts: [[0, .85], [.45, 1.2], [0, 1.6], [-.45, 1.2], [0, .85], [.55, .45], [0, 0], [-.55, .45]], closed: 1, f: [0, .45], fr: [.46, .42] },
  9: { pts: [[.45, .95], [-.15, .72], [-.5, 1.1], [-.25, 1.58], [.3, 1.55], [.5, 1.05], [.3, .35], [-.35, 0]], f: [0, 1.15], fr: [.46, .42] },
};
const B = {
  digit(g, P, o) {
    const D = DIG[o.n], m = P.main, r = .25;
    const sc = .9; const pts = D.pts.map(([x, y]) => [x * sc, y * sc + .25]);
    tube(g, m, pts, r, D.closed);
    if (D.bar) capsule(g, m, [D.bar[0][0] * sc, D.bar[0][1] * sc + .25, 0], [D.bar[1][0] * sc, D.bar[1][1] * sc + .25, 0], r);
    if (D.base) capsule(g, m, [D.base[0][0] * sc, .25, 0], [D.base[1][0] * sc, .25, 0], r);
    const fc = V3(D.f[0] * sc, D.f[1] * sc + .25, .1), FR = [D.fr[0] * .78, D.fr[1] * .78, .27];
    blob(g, m, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .075, gap: .14, v: .03, head: [fc.y, D.fr[0], fc.z], top: [fc.x, Math.max(fc.y + FR[1], 1.72), 0, 0], feet: .25, w: .5, flat: 1 };
  },
  op(g, P, o) {   // + − × ÷ = %: capsules round a round face pad
    const m = P.main, c = V3(0, .95, 0), r = .21, L = .62;
    const bar = (ang, dy = 0, len = L) => capsule(g, m, [-Math.cos(ang) * len, c.y + dy - Math.sin(ang) * len, -.02], [Math.cos(ang) * len, c.y + dy + Math.sin(ang) * len, -.02], r);
    const k = o.k;
    if (k === '+') { bar(0); bar(Math.PI / 2); } else if (k === '-') bar(0, 0, .72); else if (k === 'x') { bar(Math.PI / 4); bar(-Math.PI / 4); }
    else if (k === '/') { bar(0, 0, .7); blob(g, P.acc, [0, c.y + .58, 0], .2); blob(g, P.acc, [0, c.y - .58, 0], .2); }
    else if (k === '=') { bar(0, .26, .66); bar(0, -.26, .66); }
    else if (k === '%') { bar(Math.PI / 3, 0, .72); blob(g, P.acc, [-.42, c.y + .42, 0], .18); blob(g, P.acc, [.42, c.y - .42, 0], .18); }
    const FR = [.42, .4, .36]; blob(g, m, [0, c.y, .06], FR);
    return { surf: ell(V3(0, c.y, .06), FR), er: .085, gap: .16, v: .04, head: [c.y, .55, .06], top: [0, c.y + (k === '+' || k === '/' ? .82 : .52), 0, 0], feet: .3, w: .55, arms: k !== '+' && k !== 'x' };
  },
  crest(g, P, o) {   // a round plush that wears its number (or sign) as a big soft crest
    const SH = { ball: [[.66, .6, .58], .66], bean: [[.52, .74, .5], .8], mochi: [[.8, .48, .62], .54] }[o.s || 'ball'];
    const c = V3(0, SH[1], 0), R = SH[0]; blob(g, P.main, [c.x, c.y, c.z], R);
    const cg = new T.Group();
    if (o.n != null) { const D = DIG[o.n]; tube(cg, P.acc, D.pts.map(([x, y]) => [x * .9, y * .9]), .22, D.closed); if (D.bar) capsule(cg, P.acc, [D.bar[0][0] * .9, D.bar[0][1] * .9, 0], [D.bar[1][0] * .9, D.bar[1][1] * .9, 0], .22); if (D.base) capsule(cg, P.acc, [D.base[0][0] * .9, 0, 0], [D.base[1][0] * .9, 0, 0], .22); }
    else { const k = o.k, r = .2, L = .55, bar = (a, dy = 0, len = L) => capsule(cg, P.acc, [-Math.cos(a) * len, dy - Math.sin(a) * len, 0], [Math.cos(a) * len, dy + Math.sin(a) * len, 0], r);
      if (k === '+') { bar(0); bar(Math.PI / 2); } else if (k === '-') bar(0, 0, .6); else if (k === 'x') { bar(Math.PI / 4); bar(-Math.PI / 4); } else if (k === '/') { bar(0, 0, .6); blob(cg, P.acc, [0, .45, 0], .17); blob(cg, P.acc, [0, -.45, 0], .17); } else if (k === '=') { bar(0, .2, .55); bar(0, -.2, .55); } }
    const top = c.y + R[1];
    cg.scale.setScalar(.56); cg.position.set(.04, top + (o.n != null ? -.12 : .3), -.1); cg.rotation.z = -.1; g.add(cg);
    return { surf: ell(c, R), er: .1, gap: Math.min(.24, R[0] * .34), v: .04, head: [c.y, R[1], 0], top: [0, top, 0, 0], feet: .12, w: R[0] * .8, arms: 1, nohat: 1 };
  },
  tile(g, P, o) {   // a marshmallow number tile with its number on the belly
    const c = V3(0, .78, 0), S = [1.15, 1.25, .95]; sq(g, P.main, [c.x, c.y, c.z], S, .38);
    const d = new T.Mesh(new T.PlaneGeometry(.5, .5), decalText('tile' + o.t + P.key, o.t, P.ink || '#4553a6')); d.position.set(0, .38, .48); noShadow(d); g.add(d);
    return { surf: sqs(c, S, .38), er: .1, gap: .22, v: .2, head: [1.0, .62, 0], top: [0, c.y + S[1] / 2, 0, 0], feet: .2, w: .5, arms: 1 };
  },
  pencil(g, P, o) {
    const r = .36, body = mesh(new T.CylinderGeometry(r, r, 1.25, 6), P.main); body.position.y = .92; body.rotation.y = Math.PI / 6; g.add(body);
    const band = mesh(new T.CylinderGeometry(r * 1.02, r * 1.02, .16, 24), soft(0xd8dce8, { sheen: 0xffffff, sheenK: .6 })); band.position.y = 1.62; g.add(band);
    blob(g, P.acc, [0, 1.8, 0], [r * .98, .24, r * .98]);                         // eraser cap
    const cone = mesh(new T.ConeGeometry(r, .5, 6), pl(0xf6d7a6, 0xe0b070)); cone.position.y = .05 + .25 - .5; cone.rotation.set(Math.PI, Math.PI / 6, 0); cone.position.y = .05; g.add(cone);
    blob(g, inkSoft(), [0, -.17, 0], [.08, .1, .08]);
    g.position.y = .25;
    return { surf: cylS(V3(0, 1.2, 0), r * .9), er: .1, gap: .15, v: 0, head: [1.45, .45, .3], top: [0, 2.05, 0, 0], feet: 0, w: .36, arms: 1, raise: .25 };
  },
  crayon(g, P) {
    const r = .4, body = mesh(new T.CylinderGeometry(r, r, 1.1, 32), P.main); body.position.y = .75; g.add(body);
    const wrap = mesh(new T.CylinderGeometry(r * 1.03, r * 1.03, .42, 32), pl(0xfffaf0, 0xe8dcc8)); wrap.position.y = .5; g.add(wrap);
    [-1, 1].forEach(s => { const l = mesh(new T.TorusGeometry(r * 1.04, .025, 8, 40), P.acc); l.rotation.x = Math.PI / 2; l.position.y = .5 + s * .17; g.add(l); });
    const tip = mesh(new T.ConeGeometry(r * .85, .5, 32), P.main); tip.position.y = 1.55; g.add(tip); blob(g, P.main, [0, 1.8, 0], .1);
    return { surf: cylS(V3(0, 1.22, 0), r * .92), er: .09, gap: .15, v: .02, head: [1.2, .45, .3], top: [0, 1.85, 0, 0], feet: .2, w: .4, arms: 1 };
  },
  eraser(g, P) {
    const c = V3(0, .62, 0), S = [1.3, .9, .8]; sq(g, P.main, [c.x, c.y, c.z], S, .3);
    sq(g, P.acc, [.44, .62, 0], [.46, .94, .84], .18);
    return { surf: flatS(V3(-.28, .64, .4)), er: .085, gap: .15, v: .05, head: [.8, .5, 0], top: [-.25, c.y + .45, 0, -.1], feet: .18, w: .55, arms: 1, fx: -.25 };
  },
  ruler(g, P) {
    const c = V3(0, 1.05, 0), S = [.62, 2.0, .2]; sq(g, P.main, [c.x, c.y, c.z], S, .25);
    for (let i = 0; i < 9; i++) blob(g, P.acc, [-.2, .2 + i * .2, .1], [i % 2 ? .06 : .11, .016, .015]);
    return { surf: sqs(c, S, .25), er: .08, gap: .13, v: .48, mx: .06, head: [1.5, .42, .1], top: [0, 2.05, 0, 0], feet: .1, w: .3, arms: 1 };
  },
  triangle(g, P) {
    const s = new T.Shape(); s.moveTo(-.75, 0); s.lineTo(.75, 0); s.lineTo(-.75, 1.5); s.lineTo(-.75, 0);
    const h = new T.Path(); h.moveTo(-.5, .22); h.lineTo(.2, .22); h.lineTo(-.5, .92); h.lineTo(-.5, .22); s.holes.push(h);
    const m = extr(s, .12, P.main, .07); m.position.set(0, .9, 0); g.add(m);
    const fc = V3(-.45, 1.38, .12), FR = [.3, .3, .2]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .07, gap: .13, v: .02, head: [1.4, .4, .1], top: [-.55, 1.75, 0, 0], feet: .17, w: .5 };
  },
  protractor(g, P) {
    const s = new T.Shape(); s.absarc(0, 0, .85, 0, Math.PI, false); s.lineTo(.85, 0);
    const h = new T.Path(); h.absarc(0, .02, .34, 0, Math.PI, false); h.lineTo(.34, .02); s.holes.push(h);
    const m = extr(s, .12, P.main, .06); m.position.set(0, .72, 0); g.add(m);
    for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; blob(g, P.acc, [Math.cos(a) * .72, .55 + Math.sin(a) * .72, .1], [.012, .06, .012], [0, 0, a - Math.PI / 2]); }
    const fc = V3(0, .98, .1), FR = [.36, .3, .2]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .075, gap: .14, v: .03, head: [1.0, .45, .1], top: [0, 1.4, 0, 0], feet: .3, w: .6 };
  },
  notebook(g, P) {
    const c = V3(0, .85, 0), S = [1.2, 1.45, .32]; sq(g, P.main, [c.x, c.y, c.z], S, .18);
    sq(g, pl(0xfffaf0, 0xe6dcc6), [.05, .85, 0], [1.16, 1.38, .36], .12);
    for (let i = 0; i < 5; i++) blob(g, soft(0xd8dce8, { sheen: 0xffffff, sheenK: .6 }), [-.6, .4 + i * .23, 0], [.05, .05, .22]);
    const pc = V3(.05, .78, .2), PS = [1.1, 1.0, .02];
    return { surf: flatS(V3(.05, .85, .19)), er: .1, gap: .2, v: .12, head: [1.0, .6, .2], top: [0, 1.6, 0, 0], feet: .15, w: .5, arms: 1 };
  },
  book(g, P) {   // an open picture book standing like a tent
    [-1, 1].forEach(s => { const c = sq(g, P.main, [s * .38, .7, 0], [.78, 1.2, .14], .2, [0, -s * .55, 0]); });
    const fc = V3(0, 1.05, .25), FR = [.4, .38, .32]; blob(g, P.acc, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .085, gap: .16, v: .02, head: [1.05, .5, .25], top: [0, 1.45, .1, 0], feet: .3, w: .55 };
  },
  sharpener(g, P) {
    const c = V3(0, .6, 0), S = [1.05, .95, .9]; sq(g, P.main, [c.x, c.y, c.z], S, .3);
    const hole = mesh(new T.CylinderGeometry(.16, .16, .1, 24), soft(0x5a4a3a)); hole.rotation.z = Math.PI / 2; hole.position.set(.53, .62, 0); g.add(hole);
    sq(g, soft(0xc9cede, { sheen: 0xffffff, sheenK: .6 }), [0, 1.08, 0], [.6, .08, .5], .3);
    return { surf: sqs(c, S, .3), er: .09, gap: .19, v: .05, head: [.7, .5, 0], top: [0, 1.12, 0, 0], feet: .15, w: .5, arms: 1 };
  },
  glue(g, P) {
    const body = mesh(new T.CylinderGeometry(.42, .42, 1.05, 40), P.main); body.position.y = .72; g.add(body);
    const cap = mesh(new T.CylinderGeometry(.45, .45, .38, 40), P.acc); cap.position.y = 1.42; g.add(cap); blob(g, P.acc, [0, 1.61, 0], [.45, .08, .45]);
    return { surf: cylS(V3(0, .72, 0), .42), er: .09, gap: .16, v: .02, head: [.9, .5, .3], top: [0, 1.68, 0, 0], feet: .2, w: .45, arms: 1 };
  },
  clip(g, P) {   // paper clip as a tall loop
    tube(g, P.main, [[-.25, .2], [-.25, 1.5], [0, 1.72], [.25, 1.5], [.25, .5], [0, .32], [-.12, .5], [-.12, 1.2]], .09);
    const fc = V3(0, 1.0, .05), FR = [.32, .34, .2]; blob(g, P.acc, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .075, gap: .13, v: .03, head: [1.0, .4, .1], top: [0, 1.8, 0, 0], feet: .2, w: .3 };
  },
  pin(g, P) {    // push pin
    blob(g, P.main, [0, 1.1, 0], [.55, .5, .55]); const n = mesh(new T.CylinderGeometry(.24, .32, .3, 32), P.main); n.position.y = .66; g.add(n);
    { const _p = puck(.5, .12, P.acc, .5); _p.position.set(0, .4, 0); g.add(_p); };
    const nd = mesh(new T.CylinderGeometry(.04, .01, .38, 12), soft(0xc9cede, { sheen: 0xffffff, sheenK: .6 })); nd.position.y = .2; g.add(nd);
    return { surf: ell(V3(0, 1.1, 0), [.55, .5, .55]), er: .09, gap: .18, v: .02, head: [1.1, .55, 0], top: [0, 1.6, 0, 0], feet: 0, w: .5 };
  },
  chalk(g, P) {
    const body = mesh(new T.CylinderGeometry(.3, .3, 1.0, 32), P.main); body.position.y = .62; body.rotation.z = .08; g.add(body);
    blob(g, P.main, [-.04, 1.12, 0], [.3, .1, .3]); blob(g, P.main, [.04, .12, 0], [.3, .1, .3]);
    return { surf: cylS(V3(0, .7, 0), .3), er: .075, gap: .12, v: .02, head: [.8, .38, .25], top: [-.04, 1.2, 0, .08], feet: .1, w: .32, arms: 1 };
  },
  bag(g, P) {    // randoseru
    const c = V3(0, .85, 0), S = [1.25, 1.3, .8]; sq(g, P.main, [c.x, c.y, c.z], S, .3);
    sq(g, P.main, [0, 1.12, .3], [1.27, .85, .3], .3);
    blob(g, goldM(), [0, .78, .48], [.12, .08, .05]);
    const fc = V3(0, .5, .38), FR = [.4, .3, .1];
    return { surf: sqs(c, S, .3), er: .09, gap: .2, v: -.18, head: [.85, .55, .4], top: [0, 1.5, 0, 0], feet: .2, w: .55, arms: 1 };
  },
  calc(g, P) {
    const c = V3(0, .9, 0), S = [1.1, 1.55, .38]; sq(g, P.main, [c.x, c.y, c.z], S, .22);
    sq(g, soft(0xd7f0c8, { rough: .5, glow: .06 }), [0, 1.3, .17], [.86, .48, .1], .2);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) sq(g, P.acc, [-.3 + i * .3, .35 + j * .22, .18], [.22, .15, .1], .3);
    return { surf: flatS(V3(0, 1.3, .23)), er: .07, gap: .15, v: 0, head: [1.3, .45, .2], top: [0, 1.68, 0, 0], feet: .15, w: .5, arms: 1 };
  },
  abacus(g, P) {
    const fr = P.acc, rods = soft(0xc9cede, { sheen: 0xffffff, sheenK: .5 });
    sq(g, fr, [0, .2, 0], [1.6, .16, .3], .3); sq(g, fr, [0, 1.3, 0], [1.6, .16, .3], .3); sq(g, fr, [-.78, .75, 0], [.14, 1.24, .3], .3); sq(g, fr, [.78, .75, 0], [.14, 1.24, .3], .3);
    for (let i = 0; i < 4; i++) { const x = -.52 + i * .35; const rd = mesh(new T.CylinderGeometry(.025, .025, 1.0, 8), rods); rd.position.set(x, .75, 0); g.add(rd); [.42, .58, 1.05].forEach((y, k) => blob(g, k === 2 ? P.main : P.main, [x, y + (i % 2) * .08, 0], [.15, .085, .15])); }
    const fc = V3(0, 1.68, 0), FR = [.44, .38, .38]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .085, gap: .16, v: .02, head: [1.68, .5, 0], top: [0, 2.04, 0, 0], feet: .2, w: .7 };
  },
  clock(g, P) {
    const c = V3(0, .95, 0); const d = puck(.72, .5, P.main, .5); d.rotation.x = Math.PI / 2; d.position.set(0, .95, -.25); g.add(d);
    const fcM = pl(0xfffdf6, 0xe6e0d0); const f = mesh(new T.CircleGeometry(.58, 48), fcM); f.position.set(0, .95, .26); g.add(f);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; blob(g, inkSoft(), [Math.sin(a) * .5, .95 + Math.cos(a) * .5, .27], .035); }
    [-1, 1].forEach(s => { blob(g, P.acc, [s * .45, 1.68, -.05], [.22, .14, .22], [0, 0, s * .5]); });
    [-1, 1].forEach(s => capsule(g, P.acc, [s * .4, .3, -.05], [s * .55, .1, -.05], .07));
    return { surf: flatS(V3(0, .95, .27)), er: .075, gap: .17, v: .08, head: [.95, .6, .2], top: [0, 1.72, 0, 0], feet: 0, w: .6 };
  },
  hourglass(g, P) {
    [.25, 1.65].forEach(y => { const _p = puck(.6, .15, P.acc, .5); _p.position.set(0, y - .07, 0); g.add(_p); });
    const gl = soft(0xe8f4ff, { under: 0xc9e0ff, uk: .4, sheen: 0xffffff, sheenK: .9, rim: .5, rough: .3 });
    blob(g, gl, [0, 1.25, 0], [.42, .38, .42]); blob(g, gl, [0, .65, 0], [.42, .38, .42]);
    blob(g, P.main, [0, .55, 0], [.33, .2, .33]);
    return { surf: ell(V3(0, 1.25, 0), [.42, .38, .42]), er: .075, gap: .14, v: 0, head: [1.25, .45, 0], top: [0, 1.82, 0, 0], feet: .1, w: .55 };
  },
  dice(g, P) {
    const c = V3(0, .7, 0), S = [1.2, 1.2, 1.2]; sq(g, P.main, [c.x, c.y, c.z], S, .4);
    [[.25, 1.31, .25], [-.25, 1.31, -.25], [0, 1.31, 0]].forEach(p => blob(g, P.acc, p, [.08, .02, .08]));
    [[.61, .95, .25], [.61, .45, -.25]].forEach(p => blob(g, P.acc, p, [.02, .08, .08]));
    return { surf: sqs(c, S, .4), er: .1, gap: .24, v: .08, head: [.75, .6, 0], top: [0, 1.32, 0, 0], feet: .12, w: .6, arms: 1 };
  },
  coin(g, P) {
    const d = puck(.7, .26, P.main, .5); d.rotation.x = Math.PI / 2; d.position.set(0, .9, -.13); g.add(d);
    const r = mesh(new T.TorusGeometry(.56, .045, 10, 48), P.acc); r.position.set(0, .9, .14); g.add(r);
    return { surf: flatS(V3(0, .9, .14)), er: .085, gap: .17, v: .06, head: [.9, .6, .1], top: [0, 1.6, 0, 0], feet: .2, w: .6, arms: 1 };
  },
  magnifier(g, P) {
    const r = mesh(new T.TorusGeometry(.52, .12, 20, 48), P.main); r.position.set(0, 1.15, 0); g.add(r);
    const gl = soft(0xe8f4ff, { under: 0xc9e0ff, uk: .4, sheen: 0xffffff, sheenK: .9, rim: .5, rough: .3 }); blob(g, gl, [0, 1.15, 0], [.48, .48, .1]);
    capsule(g, P.acc, [.35, .72, 0], [.6, .2, 0], .12);
    return { surf: ell(V3(0, 1.15, 0), [.48, .48, .1]), er: .09, gap: .17, v: .03, head: [1.15, .6, .1], top: [0, 1.75, 0, 0], feet: .1, w: .55, nofeet: 1 };
  },
  scale(g, P) {   // balance
    capsule(g, P.acc, [0, .2, 0], [0, 1.2, 0], .08); { const _p = puck(.4, .14, P.acc, .5); _p.position.set(0, .05, 0); g.add(_p); };
    capsule(g, P.acc, [-.75, 1.25, 0], [.75, 1.25, 0], .06);
    [-1, 1].forEach(s => { const pan = puck(.3, .1, P.main, .5); pan.position.set(s * .75, .8, 0); g.add(pan); blob(g, P.main, [s * .75, .98, 0], s < 0 ? .16 : .12); });
    const fc = V3(0, 1.55, 0), FR = [.42, .38, .36]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .085, gap: .16, v: .02, head: [1.55, .5, 0], top: [0, 1.92, 0, 0], feet: .2, w: .4 };
  },
  icecream(g, P) {   // a wafer cone with a scoop head
    const cone = mesh(new T.ConeGeometry(.46, 1.0, 32), soft(0xf0c27a, { under: 0xd99a4a, uk: .4 })); cone.position.y = .55; cone.rotation.x = Math.PI; g.add(cone);
    for (let i = -2; i <= 2; i++) { const l = mesh(new T.TorusGeometry(.3 - Math.abs(i) * .02, .012, 6, 32, Math.PI * .7), soft(0xc98a3a)); l.position.set(0, .7 + i * .12, .12); l.rotation.z = Math.PI * .15; noShadow(l); g.add(l); }
    const c = V3(0, 1.26, 0), R = [.6, .5, .56]; blob(g, P.main, [c.x, c.y, c.z], R);
    [-.4, -.15, .15, .4].forEach((x, i) => blob(g, P.main, [x, 1.0, .25 + (i % 2) * .05], [.16, .12, .14]));
    blob(g, soft(0xd83a4a, { sheen: 0xffffff, sheenK: .8, rough: .3 }), [.1, 1.8, 0], .1);
    return { surf: ell(c, R), er: .085, gap: .18, v: .02, head: [1.26, .55, 0], top: [0, 1.76, 0, 0], feet: 0, w: .45, nofeet: 1, nohat: 1 };
  },
  ball(g, P) { const c = V3(0, .78, 0), R = [.74, .72, .7]; blob(g, P.main, [c.x, c.y, c.z], R); return { surf: ell(c, R), er: .11, gap: .26, v: .06, head: [.8, .7, 0], top: [0, 1.48, 0, 0], feet: .12, w: .62, arms: 1 }; },
  cube(g, P) { const c = V3(0, .72, 0), S = [1.25, 1.25, 1.25]; sq(g, P.main, [c.x, c.y, c.z], S, .3); return { surf: sqs(c, S, .3), er: .1, gap: .24, v: .06, head: [.75, .62, 0], top: [0, 1.35, 0, 0], feet: .1, w: .6, arms: 1 }; },
  pyramid(g, P) { const m = mesh(new T.ConeGeometry(.9, 1.5, 4, 1), P.main); m.position.y = .82; m.rotation.y = Math.PI / 4; g.add(m); const fc = V3(0, .7, .34), FR = [.36, .3, .1]; return { surf: (u, v) => ({ p: V3(u, .7 + v, .5 - (v + .2) * .3), n: V3(0, .45, 1).normalize() }), er: .08, gap: .17, v: .0, head: [.7, .5, .3], top: [0, 1.58, 0, 0], feet: .07, w: .65 }; },
  cylinder(g, P) { const m = mesh(new T.CylinderGeometry(.55, .55, 1.2, 48), P.main); m.position.y = .72; g.add(m); blob(g, P.acc, [0, 1.32, 0], [.55, .06, .55]); return { surf: cylS(V3(0, .72, 0), .55), er: .095, gap: .2, v: .06, head: [.8, .55, .3], top: [0, 1.36, 0, 0], feet: .12, w: .55, arms: 1 }; },
  cone(g, P) { const m = mesh(new T.ConeGeometry(.66, 1.5, 48), P.main); m.position.y = .82; g.add(m); blob(g, P.main, [0, 1.58, 0], .08); return { surf: (u, v) => ({ p: V3(u, .62 + v, .43 - v * .4), n: V3(0, .4, 1).normalize() }), er: .08, gap: .16, v: 0, head: [.7, .5, .3], top: [0, 1.62, 0, 0], feet: .08, w: .6 }; },
  star(g, P) { const m = extr(starShape(.95, .46), .3, P.main, .16); m.position.set(0, 1.0, 0); g.add(m); return { surf: flatS(V3(0, .98, .32)), er: .09, gap: .18, v: .02, head: [1.0, .6, .3], top: [0, 1.9, 0, 0], feet: .2, w: .5 }; },
  heart(g, P) { const m = extr(heartShape(.8), .32, P.main, .18); m.position.set(0, .95, 0); g.add(m); return { surf: flatS(V3(0, 1.0, .34)), er: .095, gap: .22, v: .02, head: [1.0, .6, .3], top: [0, 1.75, 0, 0], feet: .25, w: .6 }; },
  hexagon(g, P) { const m = extr(polyShape(6, .78, 0), .4, P.main, .14); m.position.set(0, .95, 0); g.add(m); return { surf: flatS(V3(0, .95, .34)), er: .095, gap: .2, v: .04, head: [.95, .6, .3], top: [0, 1.68, 0, 0], feet: .25, w: .6, arms: 1 }; },
  donut(g, P) { const m = mesh(new T.TorusGeometry(.55, .3, 28, 56), P.main); m.position.y = .95; g.add(m); const ic = mesh(new T.TorusGeometry(.55, .31, 28, 56, Math.PI), P.acc); ic.position.set(0, .95, .03); g.add(ic); const fc = V3(0, .5, .2), FR = [.38, .25, .2]; blob(g, P.main, [fc.x, fc.y, fc.z], FR); return { surf: ell(fc, FR), er: .07, gap: .14, v: .03, head: [.6, .45, .2], top: [0, 1.82, 0, 0], feet: .25, w: .6 }; },
  moon(g, P) { const s = new T.Shape(); s.absarc(0, 0, .8, Math.PI * .55, Math.PI * 1.45, false); s.absarc(.3, 0, .62, Math.PI * 1.36, Math.PI * .64, true); const m = extr(s, .36, P.main, .16); m.position.set(.1, 1.0, 0); g.add(m); const fc = V3(-.35, .9, .25), FR = [.26, .32, .2]; return { surf: ell(fc, FR), er: .075, gap: .1, v: .05, head: [.9, .45, .2], top: [-.2, 1.8, 0, 0], feet: .22, w: .45 }; },
  pi(g, P) {
    capsule(g, P.main, [-.6, 1.5, 0], [.62, 1.55, 0], .18); tube(g, P.main, [[-.32, 1.5], [-.3, .8], [-.42, .25]], .17); tube(g, P.main, [[.3, 1.5], [.3, .55], [.5, .25]], .17);
    const fc = V3(0, 1.52, .12), FR = [.38, .3, .28]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .075, gap: .14, v: .02, head: [1.52, .5, .1], top: [0, 1.85, 0, 0], feet: .25, w: .55 };
  },
  infinity(g, P) {
    const pts = []; for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, d = 1 + Math.sin(t) ** 2; pts.push([.85 * Math.cos(t) / d, .85 * Math.sin(t) * Math.cos(t) / d + .62, Math.sin(t * 2) * .05]); }
    tube(g, P.main, pts, .17, true);
    const fc = V3(0, .62, .15), FR = [.34, .3, .26]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .07, gap: .13, v: .02, head: [.62, .5, .1], top: [0, 1.0, 0, 0], feet: .4, w: .7 };
  },
  root(g, P) {   // √
    tube(g, P.main, [[-.7, .9], [-.45, 1.0], [-.15, .25], [.25, 1.6], [.85, 1.6]], .16);
    const fc = V3(.08, 1.0, .1), FR = [.4, .38, .3]; blob(g, P.main, [fc.x, fc.y, fc.z], FR);
    return { surf: ell(fc, FR), er: .08, gap: .15, v: .02, head: [1.0, .5, .1], top: [.08, 1.42, 0, 0], feet: .2, w: .45 };
  },
  half(g, P) {   // ½ on a round plush
    const c = V3(0, .8, 0), R = [.72, .74, .62]; blob(g, P.main, [c.x, c.y, c.z], R);
    const d = new T.Mesh(new T.PlaneGeometry(.4, .4), decalText('half' + P.key, '½', P.ink || '#4553a6')); d.position.set(.42, .45, .5); d.rotation.y = .5; noShadow(d); g.add(d);
    return { surf: ell(c, R), er: .1, gap: .24, v: .12, head: [.85, .7, 0], top: [0, 1.52, 0, 0], feet: .12, w: .6, arms: 1 };
  },
};

/* ---------------- extras: ears, small details, props held, hats ---------------- */
function ears(g, A, kind, P) {
  const t = A.top, hr = A.head[1], x = t[0], y = t[1], z = t[2];
  const m = P.ear || P.main, inner = soft(0xffb6c8, { under: 0xff8fb0 });
  if (kind === 'cat') [-1, 1].forEach(s => { const e = mesh(new T.ConeGeometry(.17, .3, 24), m); e.position.set(x + s * hr * .45, y + .05, z); e.rotation.z = -s * .35; e.scale.z = .6; g.add(e); const ei = mesh(new T.ConeGeometry(.09, .18, 16), inner); ei.position.set(x + s * hr * .45, y + .03, z + .06); ei.rotation.z = -s * .35; ei.scale.z = .4; g.add(ei); });
  else if (kind === 'bunny') [-1, 1].forEach(s => { blob(g, m, [x + s * .16, y + .3, z - .02], [.1, .3, .08], [0, 0, -s * .18]); blob(g, inner, [x + s * .16, y + .3, z + .04], [.05, .21, .03], [0, 0, -s * .18]); });
  else if (kind === 'bear') [-1, 1].forEach(s => { blob(g, m, [x + s * hr * .5, y - .02, z], [.15, .15, .1]); blob(g, inner, [x + s * hr * .5, y - .02, z + .07], [.08, .08, .03]); });
  else if (kind === 'mouse') [-1, 1].forEach(s => { blob(g, m, [x + s * hr * .55, y + .02, z], [.2, .2, .07]); blob(g, inner, [x + s * hr * .55, y + .02, z + .05], [.12, .12, .03]); });
  else if (kind === 'antenna') [-1, 1].forEach(s => { capsule(g, inkSoft(), [x + s * .1, y - .05, z], [x + s * .22, y + .3, z], .025); blob(g, P.acc, [x + s * .22, y + .34, z], .07); });
  else if (kind === 'leaf') { const lf = soft(0x6ad37a, { under: 0x3fb0a0, uk: .4 }); blob(g, lf, [x - .1, y + .12, z], [.15, .055, .08], [0, 0, .6]); blob(g, lf, [x + .1, y + .15, z], [.15, .055, .08], [0, 0, -.6]); capsule(g, soft(0x4fb062), [x, y - .05, z], [x, y + .1, z], .025); }
  else if (kind === 'horn') { const h = mesh(new T.ConeGeometry(.08, .3, 16), goldM()); h.position.set(x, y + .12, z); g.add(h); }
  else if (kind === 'tuft') [-1, 0, 1].forEach(s => blob(g, P.acc, [x + s * .07, y + .05 + (s ? 0 : .05), z], [.06, .14, .05], [0, 0, -s * .5]));
  else if (kind === 'wings') [-1, 1].forEach(s => { const w = blob(g, soft(0xffffff, { under: 0xd6e0ff, uk: .5 }), [s * (A.w + .18), A.head[0] - .1, -.1], [.08, .22, .3], [0, s * .4, s * .5]); });
}
const PROPS = {
  pencil: (P) => { const g = new T.Group(); const b = mesh(new T.CylinderGeometry(.06, .06, .5, 6), soft(0xf2b630)); g.add(b); const c = mesh(new T.ConeGeometry(.06, .12, 6), soft(0xf6d7a6)); c.position.y = -.31; c.rotation.x = Math.PI; g.add(c); blob(g, soft(0xf08aa0), [0, .27, 0], [.06, .05, .06]); return g; },
  flag: (P) => { const g = new T.Group(); capsule(g, soft(0xc99a62), [0, -.3, 0], [0, .35, 0], .025); const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.32, -.09); s.lineTo(0, -.18); const f = extr(s, .02, P.acc, .02); f.position.set(.16, .27, 0); g.add(f); return g; },
  balloon: (P) => { const g = new T.Group(); blob(g, shiny(P.accHex || 0xff8fa8), [0, .55, 0], [.22, .26, .22]); capsule(g, inkSoft(), [0, -.1, 0], [0, .3, 0], .008); return g; },
  star: (P) => { const m = extr(starShape(.17, .08), .05, goldM(), .03); const g = new T.Group(); g.add(m); return g; },
  heart: (P) => { const m = extr(heartShape(.14), .06, soft(0xff7f9e, { under: 0xff5f8a }), .03); const g = new T.Group(); g.add(m); return g; },
  coin: () => { const g = new T.Group(); const d = puck(.14, .05, goldM(), .5); d.rotation.x = Math.PI / 2; g.add(d); return g; },
  book: (P) => { const g = new T.Group(); sq(g, P.acc, [0, 0, 0], [.3, .38, .08], .2); return g; },
  clover: () => { const g = new T.Group(), m = soft(0x6ad37a, { under: 0x3fb0a0 }); [0, 1, 2, 3].forEach(i => blob(g, m, [Math.cos(i * Math.PI / 2) * .07, Math.sin(i * Math.PI / 2) * .07, 0], .07)); capsule(g, soft(0x4fb062), [0, -.05, 0], [0, -.25, 0], .015); return g; },
  ruler: (P) => { const g = new T.Group(); sq(g, soft(0xffe08a, { under: 0xf0b040 }), [0, 0, 0], [.12, .6, .04], .3); return g; },
  cup: () => { const g = new T.Group(); const c = mesh(new T.CylinderGeometry(.1, .08, .16, 24), soft(0xffffff, { under: 0xd6e0ff })); g.add(c); blob(g, soft(0x8a5a3a), [0, .075, 0], [.09, .01, .09]); return g; },
  wand: (P) => { const g = new T.Group(); capsule(g, soft(0xfff6e0), [0, -.3, 0], [0, .2, 0], .02); const s = extr(starShape(.12, .055), .04, goldM(), .02); s.position.y = .3; g.add(s); return g; },
  magnifier: (P) => { const g = new T.Group(); const r = mesh(new T.TorusGeometry(.12, .03, 10, 32), P.acc); g.add(r); capsule(g, soft(0x8a6a4a), [.08, -.1, 0], [.16, -.26, 0], .025); return g; },
};
const HATS = {
  mortarboard: (A, P) => { const g = new T.Group(), m = soft(0x2f2b45, { under: 0x4553a6, uk: .4 }); sq(g, m, [0, .08, 0], [.7, .06, .7], .2, [0, Math.PI / 4, 0]); blob(g, m, [0, 0, 0], [.26, .12, .26]); capsule(g, soft(0xffd65a), [0, .12, 0], [.3, -.15, .1], .015); blob(g, soft(0xffd65a), [.3, -.18, .1], .04); return g; },
  cap: (A, P) => { const g = new T.Group(), m = soft(P.accHex || 0x5b6abf, { under: 0x4553a6, uk: .4 }); blob(g, m, [0, .05, 0], [.32, .2, .3]); blob(g, m, [0, -.02, .28], [.24, .03, .16]); return g; },
  party: (A, P) => { const g = new T.Group(), c = mesh(new T.ConeGeometry(.16, .42, 24), soft(P.accHex || 0xff8fa8, { under: 0xffd06b })); c.position.y = .2; g.add(c); blob(g, soft(0xffe08a), [0, .44, 0], .06); return g; },
  headband: (A, P) => { const g = new T.Group(), r = mesh(new T.TorusGeometry(.26, .035, 8, 40, Math.PI), soft(P.accHex || 0xff7f9e)); g.add(r); blob(g, soft(0xffffff), [.22, .1, 0], .07); return g; },
  straw: (A, P) => { const g = new T.Group(), m = soft(0xf6dd95, { under: 0xd9b25e, uk: .5 }); const br = puck(.5, .05, m, .5); g.add(br); blob(g, m, [0, .1, 0], [.24, .16, .24]); const band = mesh(new T.TorusGeometry(.24, .035, 8, 32), soft(0xe0604a)); band.rotation.x = Math.PI / 2; band.position.y = .06; g.add(band); return g; },
  glasses: null,
};
function glasses(g, A, s) { const f = A.surf, m = soft(0x2f2b45, { rough: .4 }); [-1, 1].forEach(k => { const p = f(k * A.gap, A.v); const r = new T.Mesh(new T.TorusGeometry(A.er * 1.55, A.er * .18, 8, 32), m); stick(g, r, p, .01); }); const b = f(0, A.v); const br = new T.Mesh(new T.CylinderGeometry(A.er * .12, A.er * .12, A.gap * .6, 6), m); br.rotation.z = Math.PI / 2; stick(g, br, b, .02); br.rotation.z += Math.PI / 2; }


/* ---------------- expressions (v10): each character's face follows its personality ---------------- */
const blushM = () => M({ map: K.blushTex(), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 });
function cheek(g, A, k) { const bm = blushM(); [-1, 1].forEach(sd => { const d = K.hugDecal(A.surf, sd * (A.gap + A.er * 1.15), A.v - A.er * 1.4, A.er * 2.6 * k, A.er * 1.7 * k, bm); stick(g, d.m, d.s, d.lift + .002); }); }
function brow(g, A, sd, ang, dy) { const c = capsuleMesh(A.er * .55, A.er * .13, K.inkM()); stick(g, c, A.surf(sd * A.gap, A.v + A.er * (dy || 1.85)), .004); c.rotateZ(ang * sd); return c; }
function capsuleMesh(len, r, m) { const gr = new T.Group(), cy = mesh(new T.CylinderGeometry(r, r, len, 10), m); cy.rotation.z = Math.PI / 2; gr.add(cy); [-1, 1].forEach(k => { const b = mesh(new T.SphereGeometry(r, 10, 8), m); b.position.x = k * len / 2; gr.add(b); }); return noShadow(gr); }
function drop(hex) { const g = new T.Group(); const m = soft(hex, { sheen: 0xffffff, sheenK: .9, rim: .6, rough: .25, glow: .08 }); const b = mesh(new T.SphereGeometry(1, 20, 14), m); b.scale.set(.6, .75, .45); g.add(b); const t = mesh(new T.ConeGeometry(.42, .7, 16), m); t.position.y = .62; t.scale.z = .7; g.add(t); return noShadow(g); }
function zz(g, A) { const mt = decalText('zz', 'z', '#7a6fb8', 128, 128, 'bold 110px Fredoka, sans-serif'); [[.0, .0, .16], [.18, .2, .2], [.4, .44, .26]].forEach(([x, y, k]) => { const d = new T.Mesh(new T.PlaneGeometry(k, k), mt); d.position.set(A.top[0] + A.head[1] * .7 + x, A.top[1] - .05 + y, .25); noShadow(d); g.add(d); }); }
function vein(g, A) { const m = soft(0xff5a6e, { rough: .5 }); const c = V3(A.top[0] + A.head[1] * .72, A.top[1] - .08, .32); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const k = capsuleMesh(.09, .022, m); k.position.set(c.x + a * .06, c.y + b * .06, c.z); k.rotation.z = a * b > 0 ? .9 : -.9; g.add(k); }); }
function starEye(g, A, sd) { const st = extr(starShape(A.er * 1.35, A.er * .6), .02, soft(0xffd65a, { glow: .25, sheen: 0xffffff, sheenK: .8, rough: .4 }), .015); const w = new T.Group(); w.add(st); blob(w, M({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1 }), [-A.er * .3, A.er * .35, .03], A.er * .22); return stick(g, noShadow(w), A.surf(sd * A.gap, A.v), .004); }
function lidEye(g, A, sd) { const e = new T.Group(); const b = K.bead ? null : null; const be = mesh(new T.SphereGeometry(A.er, 24, 16), M({ color: 0x17141d, roughness: .2 })); be.scale.set(.92, .62, .4); be.position.y = -A.er * .25; e.add(be); const lid = capsuleMesh(A.er * 2, A.er * .15, K.inkM()); lid.position.y = A.er * .2; e.add(lid); return stick(g, noShadow(e), A.surf(sd * A.gap, A.v), -A.er * .05); }
function smirk(g, A) { const m = K.arc(A.er * .6, .022, K.inkM(), Math.PI * .7); stick(g, m, A.surf(A.er * .35, A.v - A.er * 1.6), 0); m.rotateZ(Math.PI + .35); }
function frown(g, A) { const m = K.arc(A.er * .55, .022, K.inkM(), Math.PI * .7); stick(g, m, A.surf(0, A.v - A.er * 2.2), 0); }
function tongue(g, A) { const t = blob(g, soft(0xff8a9e, { rough: .6 }), [0, 0, 0], [A.er * .45, A.er * .38, A.er * .2]); const p = A.surf(A.er * .2, A.v - A.er * 2.25); t.position.copy(p.p).addScaledVector(p.n, .02); }
// kinds: smile grin angry tear surprise shy smug sleepy wink yum star calm determined
function expression(g, A, kind) {
  const base = { er: A.er, gap: A.gap, v: A.v, mw: A.er * .75, by: A.er * 1.4, mx: 0 };
  const F = o => face(g, A.surf, Object.assign({}, base, o));
  let eyes = [];
  switch (kind) {
    case 'grin': eyes = F({ eyes: 'happy', mouth: 'open', mw: A.er * .95 }); break;
    case 'angry': eyes = F({ mouth: 'none' }); brow(g, A, -1, .55); brow(g, A, 1, .55); frown(g, A); vein(g, A); cheek(g, A, 1.1); break;
    case 'tear': eyes = F({ mouth: 'none' }); brow(g, A, -1, -.45, 1.75); brow(g, A, 1, -.45, 1.75); frown(g, A); { const d = drop(0x8fd0ff); d.scale.setScalar(A.er * .9); const p = A.surf(A.gap + A.er * .2, A.v - A.er * 1.4); d.position.copy(p.p).addScaledVector(p.n, .03); d.rotation.z = Math.PI; g.add(d); } break;
    case 'surprise': eyes = F({ er: A.er * 1.25, mouth: 'o', mw: A.er * .55, my: A.er * 2.3 }); brow(g, A, -1, 0, 2.5); brow(g, A, 1, 0, 2.5); break;
    case 'shy': eyes = F({ eyes: 'happy', mouth: 'w', mw: A.er * .6 }); cheek(g, A, 1.45); { const d = drop(0xbfe6ff); d.scale.setScalar(A.er * .7); const p = A.surf(-(A.gap + A.er * 2.3), A.v + A.er * 1.3); d.position.copy(p.p).addScaledVector(p.n, .03); g.add(d); } break;
    case 'smug': F({ eyes: 'none', mouth: 'none' }); eyes = [lidEye(g, A, -1), lidEye(g, A, 1)]; smirk(g, A); K.sparkle(g, [A.top[0] - A.head[1] * .8, A.top[1] - .1, .3], .07); break;
    case 'sleepy': eyes = F({ eyes: 'sleepy', mouth: 'o', mw: A.er * .4 }); zz(g, A); break;
    case 'wink': { const e1 = F({ eyes: 'none', mouth: 'open', mw: A.er * .8 }); const b = K.bead(A.er); stick(g, b, A.surf(-A.gap, A.v), -A.er * .12); const a = K.arc(A.er * 1.05, A.er * .22, K.inkM(), Math.PI * .9); stick(g, a, A.surf(A.gap, A.v - A.er * .4), -.002); eyes = [b]; } break;
    case 'yum': eyes = F({ eyes: 'happy', mouth: 'smile', mw: A.er * .8 }); tongue(g, A); break;
    case 'star': F({ eyes: 'none', mouth: 'open', mw: A.er * .85 }); eyes = [starEye(g, A, -1), starEye(g, A, 1)]; break;
    case 'calm': eyes = F({ mouth: 'smile', mw: A.er * .5 }); break;
    case 'determined': eyes = F({ mouth: 'smile', mw: A.er * .65 }); brow(g, A, -1, .3); brow(g, A, 1, .3); break;
    default: eyes = F({ mouth: 'smile' });
  }
  return eyes;
}

/* ---------------- patterns (SR and up): polka dots, stitched seams, little stars; gold embroidery from SSR ---------------- */
function pattern(g, A, kind, hex, R) {
  const m = soft(hex, { rough: .6, sheen: 0xffffff, sheenK: .4 }), pts = [];
  const lo = A.v - A.er * 4.2;
  if (kind === 'dots') for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) pts.push([i * A.er * 2.6 + (j % 2) * A.er * 1.3, lo - j * A.er * 2.2]);
  if (kind === 'stitch') for (let i = -5; i <= 5; i++) pts.push([i * A.er * .9, lo + A.er * .5]);
  if (kind === 'stars') [[-1.8, 0], [1.6, -.6], [0, -1.4]].forEach(([a, b]) => pts.push([a * A.er * 1.5, lo + b * A.er]));
  pts.forEach(([u, v]) => {
    let o; if (kind === 'stars') o = extr(starShape(A.er * .55, A.er * .25), .01, m, .01); else { o = mesh(new T.SphereGeometry(1, 12, 8), m); o.scale.set(kind === 'stitch' ? A.er * .32 : A.er * .36, kind === 'stitch' ? A.er * .1 : A.er * .36, .012); }
    try { const sp = A.surf(u, v); if (!sp || isNaN(sp.p.x)) return; stick(g, noShadow(o), sp, .006); } catch (e) {}
  });
}
/* ---------------- shape-specific decorations ---------------- */
const DECO = {
  gift: (g, A, P) => { const rib = soft(0xff6f8f, { under: 0xd84a7a, sheen: 0xffffff, sheenK: .5 }); const c = A.top; sq(g, rib, [0, .26, 0], [1.29, .14, 1.29], .4); sq(g, rib, [0, c[1] - .05, 0], [.14, .12, 1.29], .4); sq(g, rib, [0, c[1] - .05, 0], [1.29, .12, .14], .4); const b = A3 && A3.ACC ? null : null; [-1, 1].forEach(k => blob(g, rib, [k * .17, c[1] + .08, 0], [.2, .13, .09], [0, 0, k * .35])); blob(g, rib, [0, c[1] + .06, .02], .08); },
  straw: (g, A) => { const m = soft(0xf6dd95, { under: 0xd9b25e, uk: .5 }); const c = A.top; const br = puck(.62, .06, m, .5); br.position.set(c[0], c[1] - .12, c[2]); br.rotation.z = -.12; g.add(br); blob(g, m, [c[0], c[1] - .02, c[2]], [.3, .2, .3]); const band = mesh(new T.TorusGeometry(.3, .04, 8, 32), soft(0xe0604a)); band.rotation.x = Math.PI / 2; band.position.set(c[0], c[1] - .06, c[2]); g.add(band); },
  phone: (g, A, P) => { const cup = mesh(new T.CylinderGeometry(.16, .12, .24, 24), soft(0xffffff, { under: 0xd6e0ff })); cup.position.set(A.w + .35, .95, .2); cup.rotation.z = Math.PI / 2; g.add(cup); tube(g, soft(0xc99a62), [[A.w + .47, .95, .2], [A.w + .8, .6, .1], [A.w + 1.0, .2, 0]], .012); },
  label: (g, A, P) => { const m = soft(0xfffaf0, { under: 0xe8dcc0 }); const b = mesh(new T.CylinderGeometry(.565, .565, .34, 48), m); b.position.y = .5; g.add(b); [-1, 1].forEach(k => { const l = mesh(new T.TorusGeometry(.567, .02, 6, 48), P.acc); l.rotation.x = Math.PI / 2; l.position.y = .5 + k * .15; g.add(l); }); },
  beach: (g, A, P) => { const cols = [0xff7a7a, 0xffe08a, 0x8fc4ff, 0x9fe0b4]; const c = V3(0, .78, 0); cols.forEach((h, i) => { const m = mesh(new T.SphereGeometry(.745, 32, 24, i * Math.PI / 2 + Math.PI / 8, Math.PI / 4.2, .25, Math.PI - .5), soft(h, { under: h })); m.scale.set(1, .97, .95); m.position.copy(c); g.add(m); }); },
  kinako: (g, A) => { const m = soft(0xe7c98f, { rough: .9 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .35 + (i % 4) * .08; blob(g, m, [Math.cos(a) * r, 1.32 + Math.sin(i) * .04, Math.sin(a) * r * .9], .035); } },
  half: (g, A, P) => { const m = mesh(new T.SphereGeometry(.755, 40, 28, 0, Math.PI * 2, 0, Math.PI * .36), P.acc); m.scale.set(1, .98, .97); m.position.set(0, .78, 0); g.add(m); const r = mesh(new T.TorusGeometry(.69, .035, 8, 48), P.acc); r.rotation.x = Math.PI / 2; r.position.y = .78 + .72 * Math.cos(Math.PI * .36); g.add(r); },
  panel: (g, A, P) => { const m = soft(0xffffff, { under: 0xd6e0ff, sheen: 0xffffff, sheenK: .5 }); sq(g, m, [0, .3, .63], [.6, .26, .05], .3); [0xff7a7a, 0xffe08a, 0x8fd88a].forEach((h, i) => blob(g, soft(h, { glow: .15 }), [-.18 + i * .18, .3, .67], .045)); },
  drip: (g, A) => { const m = soft(0xffffff, { under: 0xe6eef8, sheen: 0xffffff, sheenK: .7 }); blob(g, m, [.25, 1.3, .38], [.07, .14, .05]); blob(g, m, [.25, 1.2, .38], .07); },
  dust: (g, A) => { const m = soft(0xffffff, { rough: 1, glow: .05 }); for (let i = 0; i < 6; i++) blob(g, m, [-.5 + Math.sin(i) * .12, .12 + i * .04, .2 + Math.cos(i * 1.7) * .1], .05 + (i % 3) * .015); },
  bell: (g, A) => { const r = A.head[1] * .7, ring = mesh(new T.TorusGeometry(r, .05, 10, 40), soft(0xff6b7a)); ring.rotation.x = Math.PI / 2 - .1; ring.position.y = A.head[0] - A.head[1] * .55; g.add(ring); blob(g, goldM(), [0, A.head[0] - A.head[1] * .7, r], .09); },
  backpack: (g, A) => { const m = soft(0x6f8fd6, { under: 0x4553a6 }); sq(g, m, [0, .7, -.55], [.6, .55, .3], .3); },
  scarf: (g, A, P) => { const r = Math.min(.55, A.w * .9), m = soft(P.accHex || 0xff8f8f); const ring = mesh(new T.TorusGeometry(r, .09, 10, 40), m); ring.rotation.x = Math.PI / 2 - .1; ring.position.y = A.head[0] - A.head[1] * .78; g.add(ring); blob(g, m, [r * .5, A.head[0] - A.head[1] * .95, r * .8], [.08, .2, .05], [0, 0, .3]); },
  sand: (g, A) => { const m = soft(0xf2c06a, { rough: .9 }); blob(g, m, [0, .5, 0], [.32, .14, .32]); },
  scoop: (g, A, P) => {},
};

/* ---------------- one character ---------------- */
function make(D) {
  const g = new T.Group(), R = D.r, key = D.id;
  const rich = R >= 2;
  const mk = (hex, under) => rich ? soft(hex, { under, uk: .45, sheen: 0xffffff, sheenK: R >= 3 ? .8 : .5, rim: R >= 3 ? .3 : .2, glow: R >= 4 ? .05 : .02 }) : pl(hex, under);
  const P = { main: mk(D.c[0], D.c[1]), acc: mk(D.c[2] ?? 0xff8fa8, D.c[3] ?? D.c[2] ?? 0xff8fa8), ear: D.ear ? mk(D.ear, D.ear) : null, accHex: D.c[2], ink: D.ink, key };
  if (R >= 4) P.acc = goldM();
  const A = B[D.b](g, P, D.o || {});
  A.w = A.w || .5;
  // feet and arms (stubby plush limbs)
  const lift = A.raise || 0;
  if (!A.nofeet) [-1, 1].forEach(s => blob(g, D.foot ? mk(D.foot, D.foot) : P.main, [s * A.w * .5, .1 - lift + (A.feet ? 0 : .02), .12], [.17, .11, .2]));
  // arms; from SR up one arm is raised (a pose), holding the prop up
  const armY = (A.head[0] * .55) + .12, raise = R >= 2;
  if (A.arms || D.arms || R >= 2) [-1, 1].forEach(s => { if (raise && s > 0) blob(g, P.main, [A.w + .12, armY + .3, .1], [.1, .18, .1], [0, 0, -.5]); else blob(g, P.main, [s * (A.w + .06), armY, .1], [.1, .16, .1], [0, 0, s * .6]); });
  A.hand = raise ? [A.w + .26, armY + .52, .14] : [A.w + .22, armY - .07, .2];
  // face
  const eyes = expression(g, A, D.x || 'smile');
  (D.deco || []).forEach(k => DECO[k] && DECO[k](g, A, P));
  if (R >= 2 && D.pat) pattern(g, A, D.pat, R >= 3 ? 0xffd65a : 0xffffff, R);
  if (D.gl) glasses(g, A);
  if (D.ears) ears(g, A, D.ears, P);
  g.userData.head = A.head; g.userData.top = A.top; g.userData.neck = A.neck || null;
  // hats / accessories
  const top = A.top;
  const putHat = (h) => { h.position.set(top[0], top[1] - (D.b === 'pyramid' || D.b === 'cone' ? .22 : .02), top[2]); h.rotation.z = (top[3] || 0) - .12; h.scale.setScalar(Math.max(.8, A.head[1] * 1.6)); g.add(h); };
  if (A.nohat) {} else if (D.hat && HATS[D.hat]) putHat(HATS[D.hat](A, P));
  else if (D.hat && A3 && A3.ACC[D.hat]) { const AA = A3.anchors(g); AA.hr = A.head[1]; AA.top = top; A3.ACC[D.hat](g, AA, { c: D.c[2], u: D.c[3], ur: R >= 4 }); }
  if (D.p && PROPS[D.p]) { const pr = PROPS[D.p](P); pr.position.set(...A.hand); pr.rotation.z = raise ? .15 : -.25; pr.scale.setScalar(raise ? 1.55 : 1.4); g.add(pr); }
  if (D.p2 && PROPS[D.p2]) { const pr = PROPS[D.p2](P); pr.position.set(-(A.w + .28), .32, .25); pr.rotation.z = .3; pr.scale.setScalar(1.25); g.add(pr); }
  if (R >= 3) {   // SSR and up: a felt cape behind
    const capeM = soft(R >= 4 ? 0xd8434f : 0x5b6abf, { under: R >= 4 ? 0x9a2a3a : 0x3a4590, uk: .5, sheen: 0xffffff, sheenK: .6 });
    const cw = Math.max(.45, A.w * .95), cy = A.head[0] - .05;
    const cape = blob(g, capeM, [0, cy - .25, -.42], [cw, .62, .08], [-.12, 0, 0]);
    const trim = mesh(new T.TorusGeometry(cw * .55, .05, 8, 32, Math.PI), goldM()); trim.position.set(0, cy + .3, -.34); trim.rotation.set(Math.PI / 2 - .3, 0, Math.PI); g.add(trim);
  }
  // rarity show
  const n0 = g.children.length;
  if (R >= 3) {
    const crownHat = !D.hat && !A.nohat; if (crownHat) { const AA = A3.anchors(g); AA.hr = A.head[1] * (R >= 4 ? 1.5 : 1); AA.top = top; A3.ACC[R >= 4 ? 'crown' : 'tiara'](g, AA, { ur: R >= 4 }); }

    const bb = new T.Box3().setFromObject(g), pr = Math.max(.75, (bb.max.x - bb.min.x) * .5 + .2); if (R >= 4) g.children.forEach(ch => { ch.scale.multiplyScalar(1); });
    const plinth = puck(pr, .22, R >= 4 ? goldM() : soft(0xfffaf0, { under: 0xc9d6ff, uk: .5, sheen: 0xffffff, sheenK: .6 }), .5);
    plinth.position.y = -.22; g.add(plinth);
    if (R >= 4) {   // UR: angel wings of layered felt behind the shoulders (added after the plinth is sized)
      const wm = soft(0xffffff, { under: 0xffe6a8, uk: .5, sheen: 0xfff6d0, sheenK: .8, glow: .06 }), hy = A.head[0], wx = Math.min(.55, (A.w || .5) * .8);
      [-1, 1].forEach(sd => { for (let i = 0; i < 4; i++) { const a = .35 + i * .32; blob(g, wm, [sd * (wx + Math.sin(a) * .32), hy + .05 + Math.cos(a) * .3 - .15, -.38], [.24 - i * .03, .085, .12], [0, 0, sd * (Math.PI / 2 - a)]); } });
    }
    if (R >= 4) { const ring = mesh(new T.TorusGeometry(pr + .05, .035, 8, 64), M({ color: 0xfff2a8, emissive: 0xffe680, emissiveIntensity: .9 })); ring.rotation.x = Math.PI / 2; ring.position.y = -.05; noShadow(ring); g.add(ring); }
    const box = new T.Box3().setFromObject(g), c = box.getCenter(V3()), Rr = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * .5;
    K.sparkle(g, [c.x + Rr * .95, box.max.y - Rr * .15, c.z + Rr * .3], .12); K.sparkle(g, [c.x - Rr * 1.0, c.y + Rr * .2, c.z + Rr * .3], .09); K.sparkle(g, [c.x + Rr * .85, box.min.y + Rr * .45, c.z + Rr * .4], .075);
    if (R >= 4) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; K.sparkle(g, [Math.cos(a) * Rr * 1.1, c.y + Math.sin(a * 2) * Rr * .14, Math.sin(a) * Rr * .65 - Rr * .1], .07 + (i % 3) * .025); } const AA = A3.anchors(g); AA.hr = A.head[1]; AA.top = [top[0], top[1] + .35, top[2], 0]; A3.ACC.halo(g, AA, {}); }
  } else if (R === 2) { const box = new T.Box3().setFromObject(g), c = box.getCenter(V3()), Rr = (box.max.y - box.min.y) * .5; K.sparkle(g, [c.x + Rr * .9, box.max.y - Rr * .2, c.z + Rr * .3], .08); }
  g.children.forEach((ch, i) => { if (i >= n0 && R < 3) ch.userData.fx = true; });
  K.alive(g, eyes);
  return g;
}
window.MathCrossChars3D = { make, B, DIG };
})();
