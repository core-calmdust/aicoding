/* アトラモの体 — カーリングリバーシ（icereversi）。今はルールの案内役だけ（ボスはまだいない）。
   ハウザラシ / Housel：氷の盤に住むアザラシ。座っている流氷がカーリングの的（ハウス：青い輪と赤い円）で、ヒレで白黒の石を
   掲げている。カーリングの故郷スコットランドのタータンのベレー（タム）とマフラー。
   roster にボスがないので sp-boss.js はこのファイルを自動では読まない：画像は tools/boss-render.js の代わりに
   ページへこのファイルを足して描く（claude/icereversi-spec.md「3D版」の案内役）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, noShadow, pl, fixed, cyl, tor, put } = AtlasBoss3D.kit;
  // a tartan cloth (the curling homeland's): navy and green checks with red and white lines
  const tartan = () => {
    const tex = K.X && K.X.canvasTex ? K.X.canvasTex('ir-tartan', 128, 128, (c, W) => {
      c.fillStyle = '#1f3f7a'; c.fillRect(0, 0, W, W);
      c.fillStyle = 'rgba(30,110,70,.85)'; [0, 64].forEach(o => { c.fillRect(o + 8, 0, 36, W); c.fillRect(0, o + 8, W, 36); });
      c.fillStyle = 'rgba(16,30,60,.55)'; [0, 64].forEach(o => { c.fillRect(o + 20, 0, 12, W); c.fillRect(0, o + 20, W, 12); });
      c.fillStyle = '#d8333a'; [0, 64].forEach(o => { c.fillRect(o + 54, 0, 4, W); c.fillRect(0, o + 54, W, 4); });
      c.fillStyle = 'rgba(255,255,255,.8)'; [0, 64].forEach(o => { c.fillRect(o + 2, 0, 2, W); c.fillRect(0, o + 2, W, 2); });
    }) : null;
    if (tex) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(2, 2); }
    return tex ? M({ map: tex, roughness: .9 }) : pl(0x1f3f7a, { rough: .9 });
  };
  function body(sp, tier) {
    const m = sp.m, g = new T.Group(), c = m.c || [0xdfe5ee, 0x2f86c8, 0xe0463c];
    if (m.body !== 'seal') return alive(g, []);
    // the ice floe: a chunky, faceted slab of clear blue ice, snow on top, the house painted on it
    const ice = fixed(0xbfe6fb, { under: 0x6ab4e0, uk: .55, sheen: 0xffffff, sheenK: .7, rough: .18 });
    const fl = new T.Group();
    put(fl, cyl(1.12, 1.0, .34, ice, 9), [0, 0, 0], [0, .2, 0]);
    put(fl, cyl(1.1, 1.12, .06, pl(0xfbfdff, { rough: .95 }), 9), [0, .19, 0], [0, .2, 0]);
    const ring = (r0, r1, hex, y) => { const geo = new T.RingGeometry(r0, r1, 48); geo.rotateX(-Math.PI / 2); const o = mesh(geo, fixed(hex, { rough: .6 })); o.position.y = y; noShadow(o); fl.add(o); };
    ring(.5, .86, 0x3a7fd0, .224); ring(.86, .9, 0x1f5aa8, .225); ring(0, .36, 0xe0463c, .224); ring(.36, .39, 0xb02a26, .225); ring(0, .05, 0xffffff, .226);
    fl.position.set(0, .17, 0); fl.rotation.x = .16; fl.scale.set(.95, 1, .95); g.add(fl);
    const sg = new T.Group(); sg.scale.setScalar(1.22); sg.position.set(0, -.04, -.3); g.add(sg);
    // the seal: a plump grey-white body with a few darker speckles, sitting up on the floe
    const FUR = c[0], SPOT = 0x9aa6b8;
    blob(sg, pl(FUR, { rough: .95 }), [0, .78, -.05], [.66, .5, .56]);
    blob(sg, pl(0xf6f8fb, { rough: .95 }), [0, .72, .3], [.46, .38, .28]);
    [[-.42, .9, -.32, .07], [.36, 1.02, -.38, .06], [.5, .74, -.2, .05], [-.2, 1.1, -.46, .05], [.1, .6, -.56, .06]].forEach(([x0, y0, z0, r]) => noShadow(blob(sg, pl(SPOT), [x0, y0, z0], [r, r, r * .4])));
    // the rear flippers fanned out behind, on the ice
    [-1, 1].forEach(s => blob(sg, pl(0xb8c2d0), [s * .2, .42, -.66], [.14, .05, .24], [0, s * .5, 0]));
    // the head: round, with the big dark eyes and the whiskered muzzle of a harbour seal
    const hc = V3(0, 1.46, .1), HR = [.46, .42, .42];
    blob(sg, pl(FUR, { rough: .95 }), [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => blob(sg, pl(0xffffff, { rough: .95 }), [s * .1, 1.31, .45], [.13, .1, .1]));
    blob(sg, fixed(0x2a2233, { rough: .35 }), [0, 1.39, .53], [.07, .05, .04]);
    [-1, 1].forEach(s => [.08, -.04].forEach(dy => { const w = mesh(new T.CylinderGeometry(.006, .006, .26, 5), fixed(0x6a7280)); w.position.set(s * .24, 1.31 + dy, .5); w.rotation.set(0, 0, Math.PI / 2 + s * dy * 1.6); noShadow(w); sg.add(w); }));
    const eyes = face(sg, ell(hc, HR), { er: .095, gap: .17, v: .07, mouth: 'none', by: .12, bx: .12 });
    // the knitted scarf (tartan) round the neck, one end hanging down the front
    const tm = tartan();
    put(sg, tor(.4, .09, tm), [0, 1.08, .04], [Math.PI / 2 + .1, 0, 0]);
    blob(sg, tm, [.2, .82, .4], [.09, .22, .04], [0, 0, .15]);
    // the tam o' shanter (a tartan beret with a red pompom), tipped to one side
    const hat = new T.Group();
    blob(hat, tm, [0, .08, 0], [.42, .12, .4]); put(hat, tor(.3, .04, pl(0x1f3f7a)), [0, 0, 0], [Math.PI / 2, 0, 0]);
    blob(hat, pl(c[2], { rough: 1 }), [0, .22, 0], .09);
    hat.position.set(.06, 1.82, .02); hat.rotation.set(-.1, 0, -.22); sg.add(hat);
    // the front flippers: the left one on the belly, the right one up, holding a disc — black below, white on top
    blob(sg, pl(0xb8c2d0), [-.5, .76, .28], [.1, .22, .1], [.3, 0, .7]);
    blob(sg, pl(0xb8c2d0), [.6, 1.02, .2], [.1, .24, .1], [0, 0, -.5]);
    const dk = new T.Group();
    put(dk, cyl(.2, .2, .04, fixed(0x1b1c1f, { rough: .3 }), 32), [0, -.02, 0]);
    put(dk, cyl(.2, .2, .04, fixed(0xf6f4ee, { rough: .3 }), 32), [0, .02, 0]);
    dk.position.set(.74, 1.3, .3); dk.rotation.set(1.15, 0, -.35); sg.add(dk);
    K.sparkle(sg, [.98, 1.52, .32], .05);
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 2.35, 0, 0];
    return alive(g, eyes);
  }
  AtlasBoss3D.body('icereversi', body);
  // ハウザラシ: the rules course's guide (images/atlas/av/hauzarashi-1.webp)
  AtlasBoss3D.guide('hauzarashi', 'icereversi', { body: 'seal', c: [0xdfe5ee, 0x2f86c8, 0xe0463c] });
})();
