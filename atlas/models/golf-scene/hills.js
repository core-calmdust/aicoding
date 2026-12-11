/* Flick Links — the land of the course 'hills' (and of the links): split out of ../golf-scene.js (2026-12-12), which loads it when the course is played.
   The shared makers (MB, mat, lump, landOf …) come from Table3D.golfScene.kit; S.live / S.ANIM are the scene's moving parts. */
(function () {
  'use strict';
  const X = window.Table3D, GS = X && X.golfScene; if (!GS || !GS.kit) return;
  const { LIVE, LO, MB, SZ, Scatter, T, bench, bush, clamp, cloud, col, door, fbm, gableRoof, geo, grad, groundMat, layer, lerp, lump, mat, noise2, oak, one, palm, parasol, pathOf, rng, segD, skyDome, spline, sstep, stripes, texOf, trunk, vegMat } = GS.kit, S = GS.kit.S;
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
  const post = (mb, x, z, y, h, r, c) => { mb.box(r * 2.6, .04, r * 2.6, x, y, z, c); mb.cyl(r * .85, r, h - .08, 6, x, y + .04, z, c, true); mb.box(r * 2.6, .04, r * 2.6, x, y + h - .04, z, c); };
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
  function heather(seed) { const mb = new MB(), R = rng(seed); for (let k = 0; k < 4; k++) { const x = (R() - .5) * .8, z = (R() - .5) * .8, r = .2 + R() * .12; mb.add(new (T().OctahedronGeometry)(1.25, 0), mat(x, r * .5, z, R() * 6, r, r * .7, r, R() * .5, R() * .5), k % 3 ? '#9a5fb0' : '#c08ad0'); } return mb.geo(); }   // (2026-12-06: eight faces a tuft, not twenty)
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
  const blob = (x, cx, cz, r, seed, n) => { const R = rng(seed); x.beginPath(); for (let k = 0; k < (n || 5); k++) { const a = R() * 6.28, d = R() * r * .55, rr = r * (.45 + R() * .4); x.moveTo(cx + Math.cos(a) * d + rr, cz + Math.sin(a) * d * .8); x.arc(cx + Math.cos(a) * d, cz + Math.sin(a) * d * .8, rr, 0, 6.2832); } };

  /* =====================================================================
     グリーンヒルズ — a resort course on a southern coast
     ===================================================================== */

  // (2026-12-06) リンクス: a sheep at graze (head down), and one looking up
  function lkSheep(up) { const mb = new MB(), wool = (x, y, z, out) => out.copy(col('#cfc9b8')).lerp(col('#fbf8ee'), clamp((y - .2) / .45, 0, 1)); mb.add(lump(1, 7, .16), mat(0, .46, 0, 0, .3, .24, .42), wool); for (const [x, z] of [[-.13, -.24], [.13, -.24], [-.13, .24], [.13, .24]]) mb.box(.06, .26, .06, x, 0, z, '#2a2622'); const hy = up ? .62 : .3, hz2 = up ? .46 : .52; mb.box(.14, .16, .2, 0, hy, hz2, '#2a2622', 0, up ? -.3 : .7); mb.box(.3, .03, .06, 0, hy + .13, hz2 - .04, '#2a2622'); mb.add(lump(0, 3, .1), mat(0, .5, -.42, 0, .07, .07, .07), '#fbf8ee'); return mb.geo(); }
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
      // (2026-12-07: the islands are meshes of their own now — see islandOf — and the sea bed only shoals under them)
      for (const [ix, iz, ir] of ISL) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.6) h += (1 - sstep(0, 1.6, q)) * ir * .12; }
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

    // (2026-12-06) the links' own, close about the course: sheep at graze in flocks, heather and gorse in drifts at the collar's edge, pot bunkers cut in the turf, lengths of dry-stone wall
    const POTS = [], HEATHP = [];
    if (LK) { const Rl = rng(seed + 79), ring = (lo2, hi2, r, f) => { for (let t = 0; t < 14; t++) { const tl = tiles[(Rl() * tiles.length) | 0], a = Rl() * 6.283, dd = tr + (lo2 + Rl() * (hi2 - lo2)) * u, x = tl[0] + Math.cos(a) * dd, z = tl[1] + Math.sin(a) * dd, dB = dBoard(x, z); if (dB < lo2 * u || dB > hi2 * u || !okLand(x, z, r)) continue; f(x, z); return true; } return false; };
      for (let k = 0; k < (lo ? 4 : 6); k++) ring(1.2, 3.6, .4 * u, (x, z) => { const r = (.42 + Rl() * .3) * u; POTS.push([x, z, r, Rl() * 3]); keep(x, z, r * 1.3); });
      for (let f = 0; f < (lo ? 3 : 5); f++) ring(1.4, 5, .3 * u, (cx, cz) => { for (let k = 0; k < 4 + (Rl() * 4 | 0); k++) { const a = Rl() * 6.283, dd = (.3 + Rl() * 1.2) * u, x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd; if (!okLand(x, z, .1 * u)) continue; const sc = (.95 + Rl() * .35) * o; SC.put(Rl() < .3 ? 'sheepU' : 'sheep', x, height(x, z), z, sc, Rl() * 6.28, tint(.94 + Rl() * .1)); shade(x, z, sc * .5, .3); keep(x, z, .22 * u); } });
      for (let d2 = 0; d2 < (lo ? 8 : 12); d2++) ring(.7, 3.2, .3 * u, (cx, cz) => { HEATHP.push([cx, cz, (.7 + Rl() * .8) * u, d2 & 1]); for (let k = 0; k < 4 + (Rl() * 3 | 0); k++) { const a = Rl() * 6.283, dd = Math.sqrt(Rl()) * 1.0 * u, x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd; if (dBoard(x, z) < .3 * u || !free(x, z, .1 * u) || segD(x, z, PATH) < .4 * u) continue; const gor = d2 % 3 === 0 && k < 2 && !behind(x, z); SC.put(gor ? 'gorse' : 'heath', x, height(x, z) - .02 * o, z, (gor ? .45 + Rl() * .25 : .2 + Rl() * .16) * o, Rl() * 6.28, hz(tint(.92 + Rl() * .16), x, z)); if (gor) shade(x, z, .3 * o, .3); } });
      for (let k = 0; k < 3; k++) ring(2.2, 4.6, .3 * u, (cx, cz) => { if (behind(cx, cz)) return; const a0 = Math.atan2(cz, cx) + 1.5708 + (Rl() - .5) * .5; for (let q = -2; q <= 2; q++) { const x = cx + Math.cos(a0) * q * .78 * o * 1.5, z = cz + Math.sin(a0) * q * .78 * o * 1.5; if (dBoard(x, z) < .5 * u) continue; SC.put('wall', x, height(x, z), z, o * 1.5, -a0, hz(tint(.95 + Rl() * .1), x, z)); keep(x, z, .3 * u); } shade(cx, cz, 1.2 * o, .25); }); }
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
    // (2026-12-06) the links' paint: heather in purple drifts with the turf showing through, pot bunkers (a wall of stacked sods, a floor of raked sand, the lip's shade), sheep tracks from one to the next
    if (LK) { const Rq = rng(seed + 81);
      for (const [hx, hz3, hr, alt] of HEATHP) { for (let k = 0; k < 26; k++) { const a = Rq() * 6.283, dd = Math.sqrt(Rq()) * hr, px = hx + Math.cos(a) * dd, pz = hz3 + Math.sin(a) * dd, r = (.1 + Rq() * .2) * u, gr = x2.createRadialGradient(px, pz, 0, px, pz, r); gr.addColorStop(0, alt ? 'rgba(150,84,150,.5)' : 'rgba(120,70,130,.45)'); gr.addColorStop(1, 'rgba(120,70,130,0)'); x2.fillStyle = gr; x2.fillRect(px - r, pz - r, 2 * r, 2 * r); } for (let k = 0; k < 40; k++) { const a = Rq() * 6.283, dd = Math.sqrt(Rq()) * hr; x2.fillStyle = k % 3 ? 'rgba(196,120,190,.8)' : 'rgba(70,90,50,.6)'; x2.fillRect(hx + Math.cos(a) * dd, hz3 + Math.sin(a) * dd, .035 * u, .035 * u); } }
      for (let k = 0; k + 1 < POTS.length; k++) { const A = POTS[k], B = POTS[k + 1], mx = (A[0] + B[0]) / 2 + (Rq() - .5) * 2 * u, mz = (A[1] + B[1]) / 2 + (Rq() - .5) * 2 * u; if (dBoard(mx, mz) < 1.0 * u) continue; x2.strokeStyle = 'rgba(150,140,90,.3)'; x2.lineWidth = .1 * u; x2.setLineDash([.14 * u, .1 * u]); x2.beginPath(); x2.moveTo(A[0], A[1]); x2.quadraticCurveTo(mx, mz, B[0], B[1]); x2.stroke(); x2.setLineDash([]); }
      for (const [px, pz, pr, rot] of POTS) { x2.save(); x2.translate(px, pz); x2.rotate(rot); x2.scale(1, .78); let gr = x2.createRadialGradient(0, 0, pr * .9, 0, 0, pr * 1.7); gr.addColorStop(0, 'rgba(30,50,24,.4)'); gr.addColorStop(1, 'rgba(30,50,24,0)'); x2.fillStyle = gr; x2.fillRect(-pr * 1.7, -pr * 1.7, pr * 3.4, pr * 3.4); for (let k = 0; k < 5; k++) { x2.fillStyle = k & 1 ? '#5a4a30' : '#6e5a38'; x2.beginPath(); x2.arc(0, 0, pr * (1.24 - k * .05), 0, 6.2832); x2.fill(); x2.strokeStyle = 'rgba(40,60,30,.7)'; x2.lineWidth = .02 * u; x2.stroke(); } gr = x2.createRadialGradient(pr * .2, pr * .2, 0, 0, 0, pr); gr.addColorStop(0, '#f2e4b8'); gr.addColorStop(1, '#d9c690'); x2.fillStyle = gr; x2.beginPath(); x2.arc(0, 0, pr, 0, 6.2832); x2.fill(); x2.save(); x2.clip(); x2.strokeStyle = 'rgba(160,130,70,.35)'; x2.lineWidth = .02 * u; for (let k = -6; k <= 6; k++) { x2.beginPath(); x2.moveTo(-pr, k * pr * .16); x2.quadraticCurveTo(0, k * pr * .16 + pr * .08, pr, k * pr * .16); x2.stroke(); } gr = x2.createLinearGradient(0, -pr, 0, -pr * .3); gr.addColorStop(0, 'rgba(50,36,14,.55)'); gr.addColorStop(1, 'rgba(50,36,14,0)'); x2.fillStyle = gr; x2.fillRect(-pr, -pr, 2 * pr, pr); x2.restore(); x2.restore(); } }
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
      LIVE.push(sm); const sea = new TT.Mesh(new TT.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), sm); sea.position.y = SEA; sea.renderOrder = 1; g.add(sea); S.live = true; }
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
    // (2026-12-07 ユーザー：奥の島をもう少しリアルに) an island is its own piece of land: a beach all round, a hill with a second shoulder, a cliff of
    // grey rock on its weather side, rocks standing off it, surf at the water's edge; the palms stand on its ground (they hung over the old cone)
    ISL.forEach(([ix, iz, ir], n) => { const Ni = noise2(31 + n * 7), NA = 28, NRr = 9, ca = 1.1 + n * 2.3, hzc = hz(tint(1), ix, iz), mb = new MB(), c1 = new TT.Color(), HZC = col('#b9d3e6'), far = c => c.multiply(hzc).lerp(HZC, .34);   // (2026-12-07 ユーザー：遠くのものなのに主張が強い → 低く、霞ませて、茂みと岩は控えめに)
      const rimOf = a => 1 + (fbm(Ni, Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, 2) - .5) * .5, cliff = a => { let d = Math.abs(((a - ca + 9.4248) % 6.2832) - 3.1416); return 1 - sstep(.5, 1.1, d); };
      const hOf = (a, q) => { const cl = cliff(a), bx = Math.cos(a) * q - .34 * Math.cos(ca + 2.6), bz = Math.sin(a) * q - .34 * Math.sin(ca + 2.6), q2 = Math.hypot(bx, bz) / .5, beach = sstep(1.02, .8, q) * .035, hill = Math.pow(Math.max(0, 1 - Math.pow(q / (.8 - cl * .02), 2)), 1.1 - cl * .5) * .24, sh = Math.max(0, 1 - q2 * q2) * .2, rough = (fbm(Ni, bx * 3, bz * 3, 2) - .5) * .09 * sstep(.95, .5, q); return q > 1.02 ? -.03 : beach + hill + sh + rough; };
      const P = (a, k) => { const q = k / (NRr - 1) * 1.1, rr = q * rimOf(a) * ir; return [ix + Math.cos(a) * rr, SEA + hOf(a, q) * ir * 1.05, iz + Math.sin(a) * rr, q, a]; };
      const cOf = (p0, p1, p2) => { const q = (p0[3] + p1[3] + p2[3]) / 3, a = p0[4], y = ((p0[1] + p1[1] + p2[1]) / 3 - SEA) / ir, slope = Math.max(Math.abs(p0[1] - p1[1]), Math.abs(p1[1] - p2[1]), Math.abs(p0[1] - p2[1])) / ir, v = fbm(Ni, p0[0] * .5, p0[2] * .5, 2);
        if (q > .86 || y < .03) c1.copy(col('#f0e2b4')).lerp(col('#d9c48e'), v); else if (slope > .09 && cliff(a) > .12) c1.copy(col('#8a8478')).lerp(col('#b8b0a0'), v); else c1.copy(col('#3f8a3a')).lerp(col('#7dbb4c'), clamp(y * 2.4 + (v - .5) * .6, 0, 1)); return far(c1.clone()); };
      for (let j = 0; j < NA; j++) { const a0 = j / NA * 6.2832, a1 = (j + 1) / NA * 6.2832; for (let k = 0; k < NRr - 1; k++) { const A = P(a0, k), B = P(a1, k), C = P(a1, k + 1), D2 = P(a0, k + 1); if (k === 0) mb.tri(A, C, D2, cOf(A, C, D2)); else { mb.tri(A, C, B, cOf(A, C, B)); mb.tri(A, D2, C, cOf(A, D2, C)); } } }
      for (let k = 0; k < 4; k++) { const a = ca + (R() - .5) * 2.6, dd = ir * (1.0 + R() * .3), rs = ir * (.04 + R() * .05); mb.add(lump(0, n * 9 + k, .3), mat(ix + Math.cos(a) * dd, SEA + rs * .25, iz + Math.sin(a) * dd, R() * 6, rs, rs * (.7 + R() * .8), rs), far(col('#8f887c').clone())); }
      for (let k = 0; k < 10; k++) { const a = R() * 6.283, q = .12 + R() * .55; if (cliff(a) > .4 && q > .4) continue; const p = P(a, q / 1.1 * (NRr - 1)), rs = ir * (.07 + R() * .07); mb.add(lump(0, n * 5 + k + 40, .25), mat(p[0], p[1] - rs * .1, p[2], R() * 6, rs * 1.3, rs * .5, rs * 1.3), far(col(k % 3 ? '#3f8a3e' : '#4a9644').clone())); }
      const im = new TT.Mesh(mb.geo(), vegMat(true)); im.castShadow = false; g.add(im); LIVE.push(im.geometry);
      { const fm = new TT.MeshBasicMaterial({ color: new TT.Color('#ffffff'), transparent: true, opacity: .3, depthWrite: false, fog: false }), fb = new MB(); for (let j = 0; j < NA; j++) { const a0 = j / NA * 6.2832, a1 = (j + 1) / NA * 6.2832, r0 = rimOf(a0) * ir, r1 = rimOf(a1) * ir, w0 = 1.0 + .05 * Math.sin(j * 2.1), w1 = 1.0 + .05 * Math.sin((j + 1) * 2.1); fb.quad([ix + Math.cos(a0) * r0 * w0, SEA + .06, iz + Math.sin(a0) * r0 * w0], [ix + Math.cos(a0) * r0 * (w0 + .07), SEA + .06, iz + Math.sin(a0) * r0 * (w0 + .07)], [ix + Math.cos(a1) * r1 * (w1 + .07), SEA + .06, iz + Math.sin(a1) * r1 * (w1 + .07)], [ix + Math.cos(a1) * r1 * w1, SEA + .06, iz + Math.sin(a1) * r1 * w1], '#ffffff'); } const fmh = new TT.Mesh(fb.geo(), fm); fmh.renderOrder = 2; LIVE.push(fm, fmh.geometry); g.add(fmh); }
      for (let k = 0; k < 12; k++) { const a = R() * 6.283, q = .15 + R() * .68; if (cliff(a) > .5 && q > .5) continue; const p = P(a, q / 1.1 * (NRr - 1)); SC.put('palm' + (k % 3), p[0], p[1] - .1, p[2], o * (2.4 + R() * 1.4) * (ir / 11), R() * 6, hz(tint(.95 + R() * .1), ix, iz).clone().lerp(HZC, .3).multiplyScalar(1.25)); } });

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
      cott0: { geo: geo('cott0', () => cottage(0)), two: true }, cott1: { geo: geo('cott1', () => cottage(1)), two: true }, cott2: { geo: geo('cott2', () => cottage(2)), two: true }, wall: { geo: geo('wall', stoneWall) }, sheep: { geo: geo('lkSheep0', () => lkSheep(false)), cast: true }, sheepU: { geo: geo('lkSheep1', () => lkSheep(true)), cast: true },
      villa0: { geo: geo('villa0', () => villa(0)), two: true }, villa1: { geo: geo('villa1', () => villa(1)), two: true }, villa2: { geo: geo('villa2', () => villa(2)), two: true },
    });
    g.userData.dbg = { rIn, u, made: 'scene', TM };
    return g;
  }

  GS.add('hills', hills);
  GS.add('links', (K, w, d, ex) => hills(K, w, d, ex, 'links'));
})();
