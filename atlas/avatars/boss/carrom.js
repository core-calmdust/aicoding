/* アトラモ（ボス）の体 — キャロム（carrom）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がキャロムの別の要素そのもの —
     1 ヤシリン＝白の駒（木の円盤、ヤシリスのしっぽ）／2 ベランパロ＝黒の駒（オウムの冠と翼）／3 ハジキッキ＝ストライカー（大きく重い円盤、はじく指）／
     4 ストライモー＝盤の隅のポケット（網の袋）／5 エースパード＝盤のベースラインと矢印／6 クジャクイーン＝赤いクイーン（クジャクの尾羽）／
     7 マハラジャイオン＝四隅にポケットのある盤そのもの（UR）。案内役パウダン＝盤にまく粉の缶。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel, craftRing, craftFrame, nacreM, GOLDM } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  // the craft ladder round a flat face: R a bone inlay, SR a brass bezel, SSR / UR a gold bezel set with gems
  const ladder = (g, tier, p, w, h, o = {}) => { if (tier < 1) return; bezel(g, p, w, h, Object.assign(tier >= 3 ? { t: .06, gm: goldM(), gem: 0xd8283c, mid: 0x2a6ad8 } : tier >= 2 ? { t: .045, gm: BRASS(), gem: 0x2a6ad8 } : { t: .032, gm: fixed(0xf4ead8, { rough: .5 }), gem: 0xc8a878 }, o)); };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .5 }, o));
  // a carrom man standing on its edge (radius r, thickness d), face toward +z, centre at (0, y, 0): the turned rings on its face
  const coin = (g, r, d, m, y, rings, rm) => { const c = put(g, cyl(r, r, d, m, 48), [0, y, 0], [Math.PI / 2, 0, 0]);
    (rings || [.78, .5]).forEach(k => { const t = put(g, tor(r * k, .012, rm || fixed(shade(m.color ? m.color.getHex() : 0x888888, -.15), { rough: .6 })), [0, y, d / 2 + .002]); noShadow(t); }); return c; };
  // a small man lying in a pocket or on a board (white / black / red)
  const man = (col, r = .12) => { const g = new T.Group(); put(g, cyl(r, r, r * .45, wood(col), 24), [0, 0, 0]); put(g, tor(r * .62, .008, fixed(shade(col, -.2))), [0, r * .23, 0], [Math.PI / 2, 0, 0]); return g; };
  const W0 = 0xf2dcb0, B0 = 0x2a2420, Q0 = 0xd02838;
  // the board's face: birch, the baselines with their red circles, the arrows to the corners, the centre circle and the four pockets
  const boardTex = (gold, frameless) => K.decal('cmboard' + (gold ? 'g' : '') + (frameless ? 'f' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W);
    x.fillStyle = gold ? '#f8e6a0' : '#f4dfb0'; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(160,110,60,.18)'; x.lineWidth = 1; for (let i = 0; i < W; i += 7) { x.beginPath(); x.moveTo(0, i + Math.sin(i) * 2); x.lineTo(W, i + Math.cos(i) * 2); x.stroke(); }
    const ink = '#2a1a10', red = '#c82828'; x.strokeStyle = ink; x.lineWidth = 2;
    const m = W * .16, L = W - 2 * m;
    [[m, m + 8, L, 0], [m, W - m - 8, L, 0]].forEach(([x0, y0, l]) => { x.beginPath(); x.moveTo(x0 + 14, y0 - 5); x.lineTo(x0 + l - 14, y0 - 5); x.moveTo(x0 + 14, y0 + 5); x.lineTo(x0 + l - 14, y0 + 5); x.stroke(); [x0 + 14, x0 + l - 14].forEach(u => { x.fillStyle = red; x.beginPath(); x.arc(u, y0, 6, 0, 7); x.fill(); x.stroke(); }); });
    [[m + 8, m, 0, L], [W - m - 8, m, 0, L]].forEach(([x0, y0, , l]) => { x.beginPath(); x.moveTo(x0 - 5, y0 + 14); x.lineTo(x0 - 5, y0 + l - 14); x.moveTo(x0 + 5, y0 + 14); x.lineTo(x0 + 5, y0 + l - 14); x.stroke(); [y0 + 14, y0 + l - 14].forEach(v => { x.fillStyle = red; x.beginPath(); x.arc(x0, v, 6, 0, 7); x.fill(); x.stroke(); }); });
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => { const cx = W / 2 + sx * W * .2, cy = W / 2 + sy * W * .2, ex = W / 2 + sx * W * .36, ey = W / 2 + sy * W * .36; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke(); x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - sx * 9, ey); x.moveTo(ex, ey); x.lineTo(ex, ey - sy * 9); x.stroke(); });
    x.beginPath(); x.arc(W / 2, W / 2, W * .14, 0, 7); x.stroke(); x.beginPath(); x.arc(W / 2, W / 2, W * .03, 0, 7); x.fillStyle = red; x.fill();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.fillStyle = i % 2 ? ink : red; x.beginPath(); x.ellipse(W / 2 + Math.cos(a) * W * .085, W / 2 + Math.sin(a) * W * .085, 5, 11, a, 0, 7); x.fill(); }
    if (!frameless) [[0, 0], [W, 0], [0, W], [W, W]].forEach(([u, v]) => { x.fillStyle = '#1a1210'; x.beginPath(); x.arc(u + (u ? -16 : 16), v + (v ? -16 : 16), 13, 0, 7); x.fill(); }); });
  // the striker's printed face (a star in rings)
  const strikerTex = gold => K.decal('cmstriker' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2;
    x.strokeStyle = gold ? '#a8701a' : '#2a5aa8'; x.lineWidth = 6; [.46, .38].forEach(k => { x.beginPath(); x.arc(c, c, W * k, 0, 7); x.stroke(); });
    x.fillStyle = gold ? '#c8962a' : '#d82838'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = W * (i % 2 ? .12 : .28); x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r + W * .12); } x.fill(); });
  // the queen's crown on its face
  const crownTex = gold => K.decal('cmcrown' + (gold ? 'g' : ''), 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? '#fff2b0' : '#ffd65a';
    x.beginPath(); x.moveTo(W * .2, H * .85); x.lineTo(W * .16, H * .25); x.lineTo(W * .34, H * .55); x.lineTo(W * .5, H * .12); x.lineTo(W * .66, H * .55); x.lineTo(W * .84, H * .25); x.lineTo(W * .8, H * .85); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; [[.16, .22], [.5, .1], [.84, .22]].forEach(([u, v]) => { x.beginPath(); x.arc(W * u, H * v, 7, 0, 7); x.fill(); }); });
  // a marigold garland (SR outfits)
  const garland = (g, R, y, z0, L, tilt = .2) => { for (let i = 0; i < 15; i++) { const a = Math.PI * (.05 + i / 14 * .9); blob(g, L ? goldM() : pl(i % 2 ? 0xffa020 : 0xffd040, { rough: .9 }), [Math.cos(a) * R, y - Math.sin(a) * R * .55, z0 + Math.sin(a) * tilt], [.06, .06, .06]); } };
  // SR: a sari-like sash across the front, gold borders, the end hanging over the shoulder
  const sash = (g, col, cx, cy, z, len, w, rot, L) => { const sm = pl(col, { rough: .7 }), bm = fixed(0xe8b440, { rough: .35 }); K.sq(g, sm, [cx, cy, z], [len, w, .05], .3, [0, 0, rot]);
    const dx = -Math.sin(rot) * w / 2, dy = Math.cos(rot) * w / 2; [-1, 1].forEach(s => K.sq(g, bm, [cx + s * dx, cy + s * dy, z + .02], [len, .035, .03], .2, [0, 0, rot]));
  };
  // SSR / UR: the halo's ornaments are gold carrom men (and a red queen at the top)
  const MOTIF = (g, gm, p, a, i) => { const d = new T.Group(); put(d, cyl(.12, .12, .06, i === 0 ? fixed(0xd8283c, { rough: .3 }) : gm, 20), [0, 0, 0], [Math.PI / 2, 0, 0]); put(d, tor(.08, .012, fixed(0x8a5208)), [0, 0, .032]); d.position.set(...p); d.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(d); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  // a finger flicking (the striker's)
  const finger = (L) => { const g = new T.Group(), sk = pl(0xe8b088); blob(g, sk, [0, 0, 0], [.16, .12, .14]); blob(g, sk, [.18, .02, 0], [.14, .045, .05], [0, 0, -.1]); blob(g, sk, [.08, -.08, .06], [.06, .04, .04]); if (L) blob(g, goldM(), [.04, .07, .02], [.05, .03, .05]); return g; };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    // the body's own material by grade: N turned wood, R the same (its craftsman's inlay added by craftRing / craftFrame), SR lacquer, SSR / UR the lacquer
    // kept with a mother-of-pearl band and gems (never gold all over — review A, 2026-12-05)
    const mat = (wd, lac, o) => R2 ? LAC(lac) : wood(wd, o);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    const rimS = (r, y, cz = 0) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(Math.sin(a) * (r + .005), y + v, cz + Math.cos(a) * (r + .005)), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
    if (k === 'white') {
      // (ヤシリン) a white carrom man on its edge: turned birch with its rings; the palm squirrel's striped tail and ears.
      // R brass-inlaid rings and a black man in the paw; SR ivory lacquer with a red lacquer band; SSR mother-of-pearl band and gems
      coin(g, .74, .3, mat(W0, 0xf6ead0, { under: shade(W0, -.1), uk: .3 }), .96, [.82, .56], fixed(0xc8a878, { rough: .6 }));
      craftRing(g, tier, { p: [0, .96, .152], r: .74, w: .2, col: 0xc8202c, ri: 0x3a2214, n: 10 });
      const tl = new T.Group(); blob(tl, pl(0x9a7a5a), [0, 0, 0], [.22, .5, .2]); [-.2, 0, .2].forEach(y => blob(tl, pl(0xf4e6cc), [0, y, .1], [.05, .1, .14])); tl.position.set(.66, 1.15, -.36); tl.rotation.z = -.5; noShadow(tl); g.add(tl);
      [-1, 1].forEach(s => put(g, cone(.12, .22, pl(0x9a7a5a), 12), [s * .38, 1.72, 0], [0, 0, -s * .3]));
      arms(0x9a7a5a, .78, .8); feet(0x9a7a5a);
      eyes = face(g, flatS(0, .96, .17), { er: .09, gap: .22, v: .1, mouth: 'w', mw: .08, by: .1, bx: .14 });
      if (R1) { held = man(B0, .16); held.rotation.x = 1.3; held.position.set(-.88, .7, .3); }
    } else if (k === 'black') {
      // (ベランパロ) a stack of black men, as they wait at the side of the board: five ebony discs piled a little askew, the face on the
      // middle one's edge, the parrot's crest on top, wings and beak. R a brass band on every man; SR black lacquer with red lacquer
      // bands; SSR a mother-of-pearl band round the middle man, gems
      const bm = mat(B0, 0x120e0c, { under: shade(B0, .1), uk: .3 }), dx = [0, .05, -.03, .04, -.02];
      for (let i = 0; i < 5; i++) { const y = .2 + i * .27; put(g, cyl(.62, .62, .24, bm, 40), [dx[i], y, 0]);
        if (R1) put(g, tor(.62, R2 ? .045 : .02, R2 ? LAC(0xc8202c) : BRASS()), [dx[i], y + (R2 ? 0 : .08), 0], [Math.PI / 2, 0, 0]); }
      if (L) { const nb = mesh(new T.CylinderGeometry(.635, .635, .2, 48, 1, true), nacreM()); nb.position.set(-.03, .74, 0); g.add(nb);
        [.64, .84].forEach(y => put(g, tor(.635, .016, GOLDM()), [-.03, y, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; blob(g, gemM([0xd8283c, 0x2a6ad8, 0x2aa868][i % 3]), [-.03 + Math.sin(a) * .64, .74, Math.cos(a) * .64], .045); } }
      [[0xd83a3a, 0, .5], [0x46c870, -.16, .4], [0x2a8ad8, .16, .4]].forEach(([cc, x0, h]) => blob(g, pl(cc), [x0, 1.48 + h * .3, -.04], [.07, h * .5, .06], [-.2, 0, -x0 * 2]));
      [-1, 1].forEach(s => { blob(g, pl(0x46c870), [s * .72, .8, -.02], [.09, .3, .2], [0, 0, s * .5]); blob(g, pl(0xd83a3a), [s * .76, .62, -.02], [.06, .14, .14], [0, 0, s * .5]); });
      feet(0x3a3430, .28);
      const fs = rimS(.62, 1.02, .04);
      blob(g, pl(0xe8a020, { rough: .4 }), [.04, .95, .68], [.1, .08, .08]); blob(g, pl(0xc87010, { rough: .4 }), [.04, .88, .7], [.05, .07, .05], [.5, 0, 0]);
      eyes = face(g, fs, { er: .085, gap: .2, v: .1, mouth: 'none', by: .04, bx: .14 });
      head = [1.3, .8, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'striker') {
      // (ハジキッキ) the striker lying flat, as it sits on the baseline before the flick: a wide, heavy disc with the printed star on top,
      // the face on its rim, the monkey's ears and curled tail, a finger behind ready to flick. R brass inlay on the top; SR blue
      // lacquer band; SSR mother-of-pearl band and gems
      put(g, cyl(.95, .95, .56, R2 ? LAC(0x1a2a6a) : fixed(0xf8f6f0, { rough: .25, sheen: 0xffffff, sheenK: .4 }), 56), [0, .5, 0]);
      if (R1) { const rb = mesh(new T.CylinderGeometry(.958, .958, .14, 56, 1, true), L ? nacreM() : R2 ? LAC(0xc8202c) : BRASS()); rb.position.y = .3; g.add(rb); if (L) { [.23, .37].forEach(y => put(g, tor(.958, .014, GOLDM()), [0, y, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 9; i++) { const a = -1.4 + i * .35; blob(g, gemM([0xd8283c, 0x2a6ad8, 0x2aa868][i % 3]), [Math.sin(a) * .96, .3, Math.cos(a) * .96], .045); } } }
      const st = noShadow(mesh(new T.CircleGeometry(.93, 48), strikerTex(false))); st.rotation.x = -Math.PI / 2; st.position.set(0, .785, 0); g.add(st);
      craftRing(g, tier, { p: [0, .79, 0], r: .95, w: .22, col: 0x2a5ad8, n: 12, rx: -Math.PI / 2 });
      [-1, 1].forEach(s => { blob(g, pl(0xb07a50), [s * .98, .62, .1], [.16, .16, .08], [0, s * .6, 0]); blob(g, pl(0xffd8b8), [s * 1.0, .62, .14], [.1, .1, .04], [0, s * .6, 0]); });
      put(g, tor(.3, .05, pl(0xb07a50), Math.PI * 1.4), [.7, 1.0, -.7], [0, .4, 0]);
      const f = finger(false); f.position.set(-.3, 1.0, -.7); f.rotation.z = .3; g.add(f);
      const fs = rimS(.95, .5, 0);
      eyes = face(g, fs, { er: .085, gap: .22, v: 0, mouth: 'w', mw: .08, by: .1, bx: .14 });
      if (rank >= .3) brows(g, fs, .22, .14);
      feet(0xb07a50, .4, .03);
      head = [1.2, .7, .1]; top = [0, 1.4, 0, 0];
    } else if (k === 'pocket') {
      // (ストライモー) a corner pocket of the board: the dark frame's corner with its round hole, the string net bag hanging below
      // with men caught in it (the face on the frame), the bull's horns on the corner. R brass inlay and studs on the frame;
      // SR red lacquer frame and a red silk net; SSR mother-of-pearl strips and gems on the frame
      const fm = mat(0x5a3420, 0x3a0a08, { under: 0x3a2010, uk: .3 }), bm = wood(0xf4dfb0);
      K.sq(g, fm, [0, 1.52, 0], [1.5, .4, .7], .25); K.sq(g, fm, [-.55, 1.0, 0], [.4, 1.0, .7], .25);
      craftFrame(g, tier, { p: [0, 1.52, .352], w: 1.48, h: .38, b: .1, col: 0xc8202c, ri: 0xf4ead8 }); craftFrame(g, tier, { p: [-.55, .96, .352], w: .38, h: .9, b: .1, col: 0xc8202c, ri: 0xf4ead8 });
      K.sq(g, bm, [.25, 1.12, -.05], [1.0, .36, .56], .2);
      put(g, cyl(.24, .24, .06, fixed(0x140c08), 24), [.3, 1.33, .1], [0, 0, 0]);
      const net = new T.Group(), nm = R2 ? fixed(0xd8283c, { rough: .6 }) : fixed(0xf0e8d8, { rough: .9 });
      blob(net, M({ color: R2 ? 0xd8283c : 0xf0e8d8, transparent: true, opacity: .35, roughness: .9 }), [0, 0, 0], [.34, .42, .3]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const t = put(net, tor(.34, R2 ? .014 : .008, nm, Math.PI), [0, 0, 0], [0, a, Math.PI / 2]); t.scale.set(1, 1.24, .9); }
      [-.2, 0, .2].forEach(y => put(net, tor(Math.sqrt(Math.max(.01, .34 * .34 * (1 - y * y / .18))), R2 ? .014 : .008, nm), [0, y, 0], [Math.PI / 2, 0, 0]));
      [[W0, -.1, -.2], [B0, .12, -.25], [Q0, 0, -.08]].forEach(([cc, x0, y0]) => { const mm = man(cc, .1); mm.position.set(x0, y0, 0); mm.rotation.x = 1.2; net.add(mm); });
      net.position.set(.3, .78, .1); g.add(net);
      [-1, 1].forEach(s => put(g, cone(.08, .34, fixed(0xfff4dc), 12), [s * .5 - .05, 1.86, -.02], [0, 0, -s * .9]));
      blob(g, pl(0xf4e0d0), [-.4, 1.46, .4], [.16, .1, .06]); [-1, 1].forEach(s => blob(g, fixed(0x5a3a30), [-.4 + s * .06, 1.46, .46], [.02, .025, .01]));
      feet(0x3a2010, .4);
      const fs = flatS(-.15, 1.56, .38);
      eyes = face(g, fs, { er: .085, gap: .22, v: .02, mouth: 'none', by: .06, bx: .13 });
      if (rank >= .45) brows(g, fs, .22, .15);
      head = [1.3, .9, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'baseline') {
      // (エースパード) a baseline of the field standing up as a long strip: the double line with its red circles at both ends, the arrow
      // to the pocket, the leopard's spots, ears on top, the face above the line — the marksman who always shoots from the line.
      // R brass inlay frame; SR rosewood lacquer with a red band; SSR mother-of-pearl band and gems
      const bm = mat(0xf4dfb0, 0x6a1e10), S = [2.1, .8, .2];
      K.sq(g, bm, [0, .95, 0], S, .2);
      const lt = K.decal('cmbaseline', 512, 192, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#2a1a10'; x.lineWidth = 4;
        [H * .62, H * .8].forEach(y => { x.beginPath(); x.moveTo(W * .12, y); x.lineTo(W * .88, y); x.stroke(); }); [W * .12, W * .88].forEach(u => { x.beginPath(); x.arc(u, H * .71, H * .13, 0, 7); x.stroke(); x.fillStyle = '#c82828'; x.beginPath(); x.arc(u, H * .71, H * .09, 0, 7); x.fill(); });
        x.fillStyle = '#5a3a20'; [[.22, .25], [.34, .4], [.66, .3], [.78, .2], [.5, .14]].forEach(([u, v]) => { x.beginPath(); x.ellipse(W * u, H * v, 10, 7, .3, 0, 7); x.fill(); }); });
      const lp = noShadow(mesh(new T.PlaneGeometry(1.9, .7), lt)); lp.position.set(0, .95, .104); g.add(lp);
      craftFrame(g, tier, { p: [0, .95, .102], w: 2.08, h: .78, b: .12, col: 0xc8202c, ri: 0x3a2214 });
      [-1, 1].forEach(s => { put(g, cone(.16, .26, pl(0xf0c060), 4), [s * .5, 1.46, 0], [0, Math.PI / 4, -s * .25], [1, 1, .5]); blob(g, pl(0x2a2420), [s * .5, 1.44, .06], [.05, .06, .02]); });
      [-.7, .7].forEach(x0 => put(g, cyl(.07, .06, .5, pl(0xf0c060), 10), [x0, .3, 0]));
      feet(0xf0c060, .7); arms(0xf0c060, 1.12, .95);
      const fs = flatS(0, 1.04, .106);
      eyes = face(g, fs, { er: .085, gap: .22, v: .02, mouth: 'w', mw: .07, by: .1, bx: .14 });
      if (rank >= .6) brows(g, fs, .22, .14);
      head = [1.4, .7, .1]; top = [0, 1.8, 0, 0];
    } else if (k === 'queen') {
      // (クジャクイーン) the opening rosette with the red queen at its heart — the queen, six men round her (white and black in turn),
      // the peacock's fan of tail feathers behind. R the twelve outer men join (the full opening); SR the queen in red lacquer with a
      // brass band, the men lacquered; SSR a mother-of-pearl band on the queen and gems on the men
      for (let i = 0; i < 11; i++) { const a = -1.25 + i * .25, fl = new T.Group(); blob(fl, pl(0x2a9a6a), [0, .62, 0], [.1, .66, .04]); blob(fl, pl(0x2a6ad8), [0, 1.12, .02], [.09, .11, .02]); blob(fl, pl(0xffd65a), [0, 1.12, .035], [.04, .05, .01]); fl.position.set(0, 1.0, -.3); fl.rotation.z = a; g.add(fl); }
      const cy = 1.0;
      put(g, cyl(.44, .44, .24, mat(Q0, 0x8a0814, { under: 0xa01828, uk: .3 }), 40), [0, cy, .06], [Math.PI / 2, 0, 0]);
      craftRing(g, tier, { p: [0, cy, .182], r: .44, w: .11, col: 0xffd65a, n: 6 });
      const ring = (n, R, r, z) => { for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * Math.PI * 2, cc = i % 2 ? B0 : W0; put(g, cyl(r, r, .18, R2 ? LAC(i % 2 ? 0x120e0c : 0xf6ead0) : wood(cc), 28), [Math.cos(a) * R, cy + Math.sin(a) * R, z], [Math.PI / 2, 0, 0]);
        if (L) blob(g, gemM([0xd8283c, 0x2a6ad8, 0x2aa868][i % 3]), [Math.cos(a) * R, cy + Math.sin(a) * R, z + .1], .04); else if (R2) put(g, tor(r * .7, .012, BRASS()), [Math.cos(a) * R, cy + Math.sin(a) * R, z + .091]); } };
      ring(6, .66, .2, 0); if (R1) ring(12, 1.06, .19, -.04);
      [0, -.1, .1].forEach((x0) => { put(g, cyl(.01, .01, .24, pl(0x2a6ad8), 6), [x0, R1 ? 2.32 : 1.92, -.02], [0, 0, -x0 * 2]); blob(g, pl(0x2a6ad8), [x0 * 1.4, R1 ? 2.46 : 2.06, -.02], [.04, .04, .03]); });
      feet(0x2a6ad8, .3, .07); [-1, 1].forEach(s => put(g, cyl(.05, .05, R1 ? .02 : .2, pl(0x2a6ad8), 8), [s * .3, R1 ? .02 : .22, 0]));
      const fs = flatS(0, cy, .19);
      eyes = face(g, fs, { er: .08, gap: .17, v: .06, mouth: 'none', by: .05, bx: .12 });
      blob(g, pl(0x5a5a6a, { rough: .4 }), [0, cy - .04, .2], [.05, .04, .04]);
      head = [1.4, .8, .1]; top = [0, R1 ? 2.4 : 2.1, 0, 0];
    } else if (k === 'board') {
      // (マハラジャイオン, UR) the whole board: the dark frame with a pocket in each corner, the birch field with its lines, the lion's
      // mane round the frame and its face over the centre circle. R carved corner plates and a brass-inlaid frame; SR the frame in
      // red lacquer, the mane lacquered; SSR / UR a mother-of-pearl frame band set with gems (the Maharaja's board)
      const fm = mat(0x6a3a20, 0x2a0806, { under: 0x4a2410, uk: .3 }), S = [1.8, 1.8, .26];
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; blob(g, R2 ? LAC(i % 2 ? 0xc8202c : 0xd8602a) : pl(i % 2 ? 0xc8602a : 0xa84a24), [Math.sin(a) * 1.08, 1.1 + Math.cos(a) * 1.08, -.14], [.18, .22, .08], [0, 0, -a]); }
      K.sq(g, fm, [0, 1.1, 0], S, .18);
      craftFrame(g, tier, { p: [0, 1.1, .132], w: 1.78, h: 1.78, b: .16, col: 0xc8202c, ri: 0xf4ead8 });
      const bt = noShadow(mesh(new T.PlaneGeometry(1.46, 1.46), boardTex(false))); bt.position.set(0, 1.1, .134); g.add(bt);
      if (R1) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { put(g, cyl(.13, .13, .05, R2 ? BRASS() : wood(0xe8c890), 20), [sx * .78, 1.1 + sy * .78, .17], [Math.PI / 2, 0, 0]); put(g, cyl(.08, .08, .06, fixed(0x140c08), 16), [sx * .78, 1.1 + sy * .78, .18], [Math.PI / 2, 0, 0]); });
      [-1, 1].forEach(s => blob(g, pl(0xc8602a), [s * .98, .6, .1], [.12, .2, .12], [0, 0, s * .5]));
      feet(0xa84a24, .45);
      const fs = flatS(0, 1.1, .136);
      blob(g, pl(0xf4e0c0), [0, .98, .15], [.14, .09, .04]); blob(g, fixed(0x5a3a30), [0, 1.02, .19], [.05, .035, .02]);
      eyes = face(g, fs, { er: .09, gap: .24, v: .12, mouth: 'none', by: .04, bx: .15 });
      brows(g, fs, .24, .27);
      head = [1.4, .9, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'centre') {
      // マンナカメ (the rules guide): the centre circle of the board, where the queen and the opening rosette are set — a round birch
      // plaque with the double ring and the eight petals, the turtle's head, legs and tail round it (its shell), the red queen on top
      put(g, cyl(.8, .82, .3, wood(0xf4dfb0), 48), [0, .95, 0], [Math.PI / 2, 0, 0]); put(g, tor(.8, .04, wood(0x8a5a30)), [0, .95, .152]);
      const ct = K.decal('cmcentre', 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2; x.strokeStyle = '#2a1a10'; x.lineWidth = 4; [.46, .4].forEach(k2 => { x.beginPath(); x.arc(c, c, W * k2, 0, 7); x.stroke(); });
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.fillStyle = i % 2 ? '#2a1a10' : '#c82828'; x.beginPath(); x.ellipse(c + Math.cos(a) * W * .3, c + Math.sin(a) * W * .3, 10, 22, a + Math.PI / 2, 0, 7); x.fill(); } });
      const cp = noShadow(mesh(new T.CircleGeometry(.78, 48), ct)); cp.position.set(0, .95, .152); g.add(cp);
      const sk = pl(0x7ac08a); blob(g, sk, [0, 1.84, .1], [.24, .2, .2]); [-1, 1].forEach(s => { blob(g, sk, [s * .7, .32, .12], [.16, .1, .2]); blob(g, sk, [s * .84, 1.24, .08], [.16, .1, .14], [0, 0, s * .6]); }); blob(g, sk, [.6, .3, -.3], [.08, .06, .16]);
      held = man(Q0, .17); held.position.set(0, 2.1, .0); held.rotation.x = .3;
      eyes = face(g, flatS(0, .95, .16), { er: .1, gap: .22, v: .02, mouth: 'open', mw: .08, by: .12, bx: .15 });
      head = [1.1, .8, .1]; top = [0, 2.3, 0, 0];
    }
    if (held) g.add(held);
    if (L) stars(g, top[1] - .2, k === 'board' || k === 'queen' ? 1.5 : 1.35);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('carrom', body);
  // マンナカメ: the rules course's guide (images/atlas/av/mannakame-1.webp — node tools/boss-render.js carrom --id mannakame-1)
  AtlasBoss3D.guide('mannakame', 'carrom', { body: 'centre', c: [0xf4dfb0, 0xffffff, 0xc82828] });
})();
