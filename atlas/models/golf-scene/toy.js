/* Flick Links — the land of the course 'toy': split out of ../golf-scene.js (2026-12-12), which loads it when the course is played.
   The shared makers (MB, mat, lump, landOf …) come from Table3D.golfScene.kit; S.live / S.ANIM are the scene's moving parts. */
(function () {
  'use strict';
  const X = window.Table3D, GS = X && X.golfScene; if (!GS || !GS.kit) return;
  const { LIVE, LO, MB, Scatter, T, col, detailTex, duck, geo, grad, lump, mat, pathOf, rng, segD, spline, texOf, toyKit } = GS.kit, S = GS.kit.S;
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
      drive(0); S.ANIM = drive; S.live = true;
      const verge = (x, z) => Math.abs(Math.abs(x) - RX) > RW * .8 || Math.abs(z) > RZ ? 1 : 0;
      for (let i = 0; i < 110; i++) { const x = (R() * 2 - 1) * (MX - 1.1 * u), z = (R() * 2 - 1) * (MZ - 1.1 * u), dr = segD(x, z, RING); if (dr < RW * .5 + .7 * u || dBoard(x, z) < 1.9 * u || Math.abs(x) < RW && Math.abs(z) > RZ || Math.abs(z) < RW && Math.abs(x) > RX || !free(x, z, .8 * u) || !verge(x, z)) continue;
        const inside = Math.abs(x) < RX && Math.abs(z) < RZ; if (inside && dBoard(x, z) < 2.1 * u) continue; keep(x, z, (inside ? 1.5 : .9) * u);
        if (R() < .34 && !inside) { put('house' + (R() * 4 | 0), x, z, (.95 + R() * .2) * u, (R() * 4 | 0) * Math.PI / 2 + (R() - .5) * .2, null); shade(x, z, .8 * u, .7 * u, 0); }
        else put(R() < .5 ? 'treeA' : 'treeB', x, z, (.8 + R() * .5) * u, R() * 6.28, null, .42); }
      for (const [a, b] of SP) { const dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]); put(dx ? 'light' : 'sign', a[0] + dx * (RW / 2 + .3 * u) + (dz ? RW * .66 : 0), a[1] + dz * (RW / 2 + .3 * u) + (dx ? RW * .66 : 0), .8 * u, Math.atan2(-dx, -dz), null, .2); } }
    keep(0, 0, 0); const onMat = (x, z, m) => Math.abs(x) < MX + m && Math.abs(z) < MZ + m;

    // the big toys round the mat (the near side stays low)
    const big = (key, f, x, z, s, ry, sr, srz) => { const m = new TT.Mesh(geo('ty_' + key, f), toyM2); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry || 0; m.castShadow = true; g.add(m); keep(x, z, (sr || 2) * s); shade(x, z, sr * s, (srz || sr) * s, -(ry || 0)); return m; };
    // (2026-12-06) the floor close to the course, which was bare: marbles that rolled there, crayons, small blocks, jacks, a duck or two; tops still spinning
    const TOPS = []; { const Rn = rng(Math.round(HW * 37 + HD * 91 + tiles.length) + 91), KP2 = [], OK = (x, z, r) => dBoard(x, z) > r + .35 * u && free(x, z, r) && !KP2.some(k => Math.hypot(x - k[0], z - k[1]) < r + k[2]), spot = (lo2, hi2, r, f) => { for (let t = 0; t < 16; t++) { const tl = tiles[(Rn() * tiles.length) | 0], a = Rn() * 6.283, dd = tr + (lo2 + Rn() * (hi2 - lo2)) * u, x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd, dB = dBoard(x, z); if (dB < lo2 * u || dB > hi2 * u || !OK(x, z, r)) continue; f(x, z); return true; } return false; }, kp = (x, z, r) => KP2.push([x, z, r]), TCL = ['#e8323a', '#2f8fe0', '#ffd23f', '#3fb86a', '#ff8ab0', '#8a6aff', '#ff9a3a'].map(h => col(h).clone());
      for (let i = 0; i < (lo ? 10 : 18); i++) spot(.5, 2.0, .12 * u, (x, z) => { put('marble', x, z, (.2 + Rn() * .12) * u, Rn() * 6.28, TCL[i % 7], .55); kp(x, z, .2 * u); });
      for (let i = 0; i < (lo ? 5 : 8); i++) spot(.6, 2.0, .3 * u, (x, z) => { SC.put('crayon', x, .014 * u, z, .9 * u, Rn() * 6.28, TCL[(i * 3) % 7]); shade(x, z, .35 * u, .12 * u, 0, .6); kp(x, z, .4 * u); });
      for (let i = 0; i < (lo ? 4 : 7); i++) spot(.7, 2.0, .25 * u, (x, z) => { put('cube', x, z, (.26 + Rn() * .1) * u, Rn() * 6.28, TCL[(i * 2 + 1) % 7], .75); kp(x, z, .3 * u); if (i % 3 === 0) SC.put('cube', x + .02 * u, .014 * u + .27 * u, z, .22 * u, Rn() * 6, TCL[(i + 4) % 7]); });
      for (let i = 0; i < (lo ? 6 : 12); i++) spot(.5, 2.0, .12 * u, (x, z) => { put('jack', x, z, (.3 + Rn() * .1) * u, Rn() * 6.28, TCL[(i + 2) % 7], .5); kp(x, z, .2 * u); });
      for (let i = 0; i < 2; i++) spot(.9, 2.0, .3 * u, (x, z) => { put('duck', x, z, .7 * u, Math.atan2(-x, -z) + (Rn() - .5), null, .5); kp(x, z, .4 * u); });
      for (let i = 0; i < 3; i++) spot(.9, 2.0, .35 * u, (x, z) => { TOPS.push([x, z, i]); shade(x, z, .3 * u, .3 * u, 0, .8); kp(x, z, .6 * u); }); }
    if (TOPS.length) { const TM = TOPS.map(([x, z, i]) => { const c = ['#e8323a', '#2f8fe0', '#3fb86a'][i], m = new TT.Mesh(geo('tyTop' + i, () => { const mb = new MB(); mb.add(new TT.ConeGeometry(.3, .34, 12), mat(0, .2, 0, 0, 1, -1, 1), (px, py, pz, out) => out.copy(col(Math.floor((Math.atan2(pz, px) + 3.1416) / 1.0472) & 1 ? c : '#fffaf0'))); mb.cyl(.3, .3, .05, 12, 0, .37, 0, '#ffd23f'); mb.add(new TT.SphereGeometry(.3, 12, 4, 0, 6.2832, 0, Math.PI / 2), mat(0, .42, 0, 0, 1, .5, 1), c); mb.cyl(.03, .03, .22, 6, 0, .56, 0, '#fffaf0'); mb.add(new TT.SphereGeometry(.05, 6, 4), mat(0, .8, 0), '#e8323a'); return mb.geo(); }), toyM); m.scale.setScalar(.8 * u); m.castShadow = true; g.add(m); return [m, x, z, i]; }), prev = S.ANIM, run = t => { if (prev) prev(t); for (const [m, x, z, i] of TM) { const w = t * (.5 + i * .13) + i * 2; m.position.set(x + Math.cos(w) * .12 * u, .014 * u, z + Math.sin(w) * .12 * u); m.rotation.set(Math.sin(w) * .16, t * (9 + i * 2), Math.cos(w) * .16); } }; run(0); S.ANIM = run; S.live = true; }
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
    { const D = { jack: { geo: geo('tyJack', () => { const mb = new MB(); for (const [rx, rz] of [[0, 0], [1.5708, 0], [0, 1.5708]]) { mb.add(new TT.CylinderGeometry(.04, .04, .7, 5), mat(0, .3, 0, 0, 1, 1, 1, rx + .5, rz + .3), (x, y, z, out) => out.setRGB(1, 1, 1)); } for (const [x, y, z] of [[.2, .58, .1], [-.2, .02, -.1], [.28, .2, -.2], [-.28, .4, .2], [.02, .22, .34], [-.02, .38, -.34]]) mb.add(new TT.SphereGeometry(.07, 6, 4), mat(x, y, z), (px, py, pz, out) => out.setRGB(1.1, 1.1, 1.1)); return mb.geo(); }), cast: true, mat: toyM }, duck: { geo: geo('tyDuck', () => { const mb = new MB(); mb.add(new TT.SphereGeometry(.4, 12, 8), mat(0, .3, 0, 0, 1.1, .75, .85), '#ffd23f'); mb.add(new TT.SphereGeometry(.24, 10, 8), mat(.3, .72, 0), '#ffd23f'); mb.add(new TT.ConeGeometry(.09, .2, 6), mat(.56, .68, 0, 0, 1, .5, 1, 0, -1.5708), '#ff8a1f'); mb.add(new TT.ConeGeometry(.16, .3, 5), mat(-.46, .44, 0, 0, 1, 1, .6, 0, .9), '#ffd23f'); for (const sg of [-1, 1]) mb.add(new TT.SphereGeometry(.035, 5, 4), mat(.44, .8, sg * .14), '#1a1a1a'); return mb.geo(); }), cast: true, mat: toyM } }; for (const k of ['house0', 'house1', 'house2', 'house3', 'treeA', 'treeB', 'cube', 'cylb', 'wedge', 'arch', 'brickA', 'brickB', 'brickC', 'marble', 'domino', 'crayon', 'sign', 'light']) D[k] = { geo: GK(k), cast: true, mat: k.startsWith('house') || k === 'wedge' ? toyM2 : toyM }; SC.flush(D); }
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(50,28,10,.7)'); gr.addColorStop(.5, 'rgba(50,28,10,.42)'); gr.addColorStop(1, 'rgba(60,35,15,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const sm = new TT.MeshBasicMaterial({ map: texOf(c), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); LIVE.push(sm);
      const im = new TT.InstancedMesh(new TT.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), sm, SH.length), m4 = new TT.Matrix4(), q = new TT.Quaternion(), up = new TT.Vector3(0, 1, 0);
      SH.forEach((a, i) => { q.setFromAxisAngle(up, a[4]); m4.compose(new TT.Vector3(a[0], .02 * u, a[1]), q, new TT.Vector3(a[2], 1, a[3])); im.setMatrixAt(i, m4); im.setColorAt(i, new TT.Color(a[5], a[5], a[5])); }); im.frustumCulled = false; im.renderOrder = 2; g.add(im); }
    g.userData.dbg = { rIn, u, made: 'scene' };
    return g;
  }

  GS.add('toy', toy);
})();
