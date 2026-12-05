/* アトラモ（ボス）の体 — キャロム（carrom）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がキャロムの別の要素そのもの —
     1 ヤシリン＝白の駒（木の円盤、ヤシリスのしっぽ）／2 ベランパロ＝黒の駒（オウムの冠と翼）／3 ハジキッキ＝ストライカー（大きく重い円盤、はじく指）／
     4 ストライモー＝盤の隅のポケット（網の袋）／5 エースパード＝盤のベースラインと矢印／6 クジャクイーン＝赤いクイーン（クジャクの尾羽）／
     7 マハラジャイオン＝四隅にポケットのある盤そのもの（UR）。案内役パウダン＝盤にまく粉の缶。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel } = AtlasBoss3D.kit;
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
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    if (k === 'white' || k === 'black') {
      // (ヤシリン / ベランパロ) a carrom man on its edge: turned birch-white or ebony-black wood with its rings; the palm squirrel's
      // striped tail and ears (white), or the parrot's crest, beak and wings (black)
      const white = k === 'white', col = white ? W0 : B0, wm = L ? goldM() : R2 ? LAC(white ? 0xf4e6c8 : 0x120e0c) : wood(col, { under: shade(col, white ? -.1 : .1), uk: .3 });
      coin(g, .74, .3, wm, .96, [.82, .56], L ? gemM(white ? 0x2a6ad8 : 0xd8283c) : R2 ? LAC(white ? 0xc8202c : 0x2aa060) : R1 ? BRASS() : fixed(white ? 0xc8a878 : 0x5a4a40, { rough: .6 }));
      if (R2) put(g, tor(.745, .035, L ? gemM(0xd8283c) : BRASS()), [0, .96, 0], [0, 0, 0]);   // R: brass-inlaid rings; SR: lacquer and a brass rim; SSR: gold and gem rings
      const fs = flatS(0, .96, .152);
      if (white) {
        const tl = new T.Group(); blob(tl, pl(0x9a7a5a), [0, 0, 0], [.22, .5, .2]); [-.2, 0, .2].forEach(y => blob(tl, pl(0xf4e6cc), [0, y, .1], [.05, .1, .14])); tl.position.set(.66, 1.15, -.36); tl.rotation.z = -.5; noShadow(tl); g.add(tl);
        [-1, 1].forEach(s => { put(g, cone(.12, .22, pl(0x9a7a5a), 12), [s * .38, 1.72, 0], [0, 0, -s * .3]); });
        arms(0x9a7a5a, .78, .8); feet(0x9a7a5a);
        eyes = face(g, fs, { er: .09, gap: .22, v: .1, mouth: 'w', mw: .08, by: .1, bx: .14 });
        if (R1) { const lf = new T.Group(); for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2, lfm = blob(lf, pl(0x3aa84a, { rough: .7 }), [Math.sin(q) * .26, .1, Math.cos(q) * .26], [.36, .03, .09]); lfm.rotation.set(0, q + Math.PI / 2, -.25); } blob(lf, pl(0x8a6a3a), [0, .04, 0], [.1, .08, .1]); lf.position.set(0, 1.72, 0); g.add(lf);
          held = man(B0, .14); held.rotation.x = 1.3; held.position.set(-.86, .7, .3); }
        if (R2) garland(g, .56, .5, .16, L);
      } else {
        [[0xd83a3a, 0, .5], [0x46c870, -.16, .4], [0x2a8ad8, .16, .4]].forEach(([cc, x0, h]) => blob(g, pl(cc), [x0, 1.7 + h * .3, -.04], [.07, h * .5, .06], [-.2, 0, -x0 * 2]));
        [-1, 1].forEach(s => { blob(g, pl(0x46c870), [s * .8, .92, -.02], [.09, .3, .2], [0, 0, s * .5]); blob(g, pl(0xd83a3a), [s * .84, .74, -.02], [.06, .14, .14], [0, 0, s * .5]); });
        feet(0x3a3430);
        blob(g, pl(0xe8a020, { rough: .4 }), [0, .88, .2], [.1, .08, .08]); blob(g, pl(0xc87010, { rough: .4 }), [0, .8, .22], [.05, .07, .05], [.5, 0, 0]);
        eyes = face(g, (u, v) => { const r = fs(u, v); return r; }, { er: .09, gap: .22, v: .14, mouth: 'none', by: .04, bx: .15 });
        [-1, 1].forEach(s => { const r = fs(s * .22, .14); put(g, tor(.13, .015, fixed(0xf4f0e8)), [r.p.x, r.p.y, r.p.z + .005]); });
        if (R1) hat(g, 'turban', [0xd83a3a, 0xffd65a], L, [0, 1.74, -.04], .62);
        if (R1) { held = new T.Group(); put(held, cyl(.1, .08, .16, fixed(0xf4f0e8, { rough: .4 }), 20), [0, 0, 0]); put(held, cyl(.085, .085, .02, fixed(0xa86a3a), 20), [0, .07, 0]); put(held, tor(.05, .015, fixed(0xf4f0e8)), [.11, 0, 0], [0, 0, 0]); held.position.set(-.92, .7, .3); }
        if (R2) garland(g, .58, .5, .16, L);
      }
      head = [1.3, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'striker') {
      // (ハジキッキ) the striker: bigger, heavier, glossy, a printed star in rings; the monkey's ears and curled tail, a flicking finger
      const sm = L ? goldM() : fixed(0xf8f6f0, { rough: .25, sheen: 0xffffff, sheenK: .4 });
      put(g, cyl(.86, .86, .34, sm, 56), [0, 1.04, 0], [Math.PI / 2, 0, 0]);
      const st = noShadow(mesh(new T.CircleGeometry(.84, 48), strikerTex(L))); st.position.set(0, 1.04, .172); g.add(st);
      [-1, 1].forEach(s => { blob(g, pl(0xb07a50), [s * .82, 1.6, -.02], [.16, .16, .08]); blob(g, pl(0xffd8b8), [s * .82, 1.6, .03], [.1, .1, .04]); });
      const tl = put(g, tor(.3, .05, pl(0xb07a50), Math.PI * 1.4), [.62, .4, -.32], [0, .4, 0]);
      feet(0xb07a50, .34); blob(g, pl(0xb07a50), [.86, .9, .1], [.1, .18, .1], [0, 0, .5]);
      const f = finger(L); f.position.set(-1.0, 1.0, .25); f.rotation.z = .3; g.add(f);
      const fs = flatS(0, 1.24, .176);
      eyes = face(g, fs, { er: .085, gap: .2, v: .0, mouth: 'w', mw: .08, by: .1, bx: .13 });
      if (rank >= .3) brows(g, fs, .2, .14);
      if (R1) hat(g, 'cap', m.hc || [0xff8a3a], L, [0, 1.88, -.02], .74, -.15);
      if (R2) { const jt = K.decal('crjersey' + (L ? 'g' : ''), 256, 128, (x, W, H) => { x.fillStyle = L ? '#e8b440' : '#2a6ad8'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, 10); x.font = '900 84px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('10', W / 2, H / 2 + 8); });
        const jp = noShadow(mesh(new T.PlaneGeometry(1.5, .62), jt)); jp.position.set(0, .62, .18); g.add(jp); [-1, 1].forEach(s => blob(g, pl(0xffffff, { rough: .9 }), [s * .9, .9, .1], [.12, .07, .12])); put(g, tor(.5, .05, pl(0xd8283c)), [0, 1.84, -.02], [Math.PI / 2 - .2, 0, 0]); }
      head = [1.3, .9, .1]; top = [0, 2.15, 0, 0];
    } else if (k === 'pocket') {
      // (ストライモー) a corner pocket of the board: the dark frame's corner with its round hole, the string net bag hanging below
      // with men caught in it (the face on the frame), the bull's horns on the corner. R a bandana, SR a garland and a bell
      const fm = L ? goldM() : R2 ? LAC(0x3a0a08) : wood(0x5a3420, { under: 0x3a2010, uk: .3 }), bm = wood(0xf4dfb0);
      K.sq(g, fm, [0, 1.52, 0], [1.5, .4, .7], .25); K.sq(g, fm, [-.55, 1.0, 0], [.4, 1.0, .7], .25);
      K.sq(g, bm, [.25, 1.12, -.05], [1.0, .36, .56], .2);
      put(g, cyl(.24, .24, .06, fixed(0x140c08), 24), [.3, 1.33, .1], [0, 0, 0]);
      const net = new T.Group(), nm = fixed(0xf0e8d8, { rough: .9 });
      blob(net, M({ color: 0xf0e8d8, transparent: true, opacity: .35, roughness: .9 }), [0, 0, 0], [.34, .42, .3]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const t = put(net, tor(.34, .008, nm, Math.PI), [0, 0, 0], [0, a, Math.PI / 2]); t.scale.set(1, 1.24, .9); }
      [-.2, 0, .2].forEach(y => { const t = put(net, tor(Math.sqrt(Math.max(.01, .34 * .34 * (1 - y * y / .18))), .008, nm), [0, y, 0], [Math.PI / 2, 0, 0]); });
      [[W0, -.1, -.2], [B0, .12, -.25], [Q0, 0, -.08]].forEach(([cc, x0, y0]) => { const mm = man(cc, .1); mm.position.set(x0, y0, 0); mm.rotation.x = 1.2; net.add(mm); });
      net.position.set(.3, .78, .1); g.add(net);
      [-1, 1].forEach(s => put(g, cone(.08, .34, L ? goldM() : fixed(0xfff4dc), 12), [s * .5 - .05, 1.86, -.02], [0, 0, -s * .9]));
      blob(g, pl(0xf4e0d0), [-.4, 1.46, .38], [.16, .1, .06]); [-1, 1].forEach(s => blob(g, fixed(0x5a3a30), [-.4 + s * .06, 1.46, .44], [.02, .025, .01]));
      feet(0x3a2010, .4);
      const fs = flatS(-.15, 1.56, .36);
      eyes = face(g, fs, { er: .085, gap: .22, v: .02, mouth: 'none', by: .06, bx: .13 });
      if (rank >= .45) brows(g, fs, .22, .15);
      if (R1) { hat(g, 'bandana', m.hc || [0xd83a3a], L, [-.1, 1.76, -.02], .72); }
      if (R2) { const vm = pl(0x6a3ad8, { rough: .7 }); K.sq(g, vm, [-.55, .92, .37], [.44, .82, .05], .3); [1.15, .95, .75].forEach(y => blob(g, fixed(0xe8b440, { rough: .3 }), [-.55, y, .41], .04)); garland(g, .7, 1.36, .4, L, .05); put(g, cyl(.08, .1, .12, AC, 16), [-.15, 1.18, .44]); }
      head = [1.3, .9, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'baseline') {
      // (エースパード) a square of the playing field standing up: birch with the baselines, their red circles and the arrows to the
      // pockets (the leopard's spots between), the face above the line — the marksman who always shoots from the line
      const bm = L ? goldM() : R2 ? LAC(0xecc890) : wood(0xf4dfb0), S = [1.5, 1.5, .2];
      K.sq(g, bm, [0, 1.06, 0], S, .2);
      ladder(g, tier, [0, 1.06, .105], 1.46, 1.46);
      const bt = noShadow(mesh(new T.PlaneGeometry(1.42, 1.42), boardTex(L, true))); bt.position.set(0, 1.06, .102); g.add(bt);
      [-1, 1].forEach(s => { put(g, cone(.16, .26, pl(0xf0c060), 4), [s * .5, 1.88, 0], [0, Math.PI / 4, -s * .25], [1, 1, .5]); blob(g, pl(0x2a2420), [s * .5, 1.86, .06], [.05, .06, .02]); });
      [[-.5, .5], [.45, .62], [.55, .1], [-.55, -.05]].forEach(([x0, y0]) => blob(g, fixed(0x5a3a20), [x0, 1.06 + y0 * .6, .11], [.05, .04, .01]));
      feet(0xf0c060, .4); arms(0xf0c060, .84, .9);
      const fs = flatS(0, 1.5, .104);
      eyes = face(g, fs, { er: .085, gap: .22, v: .0, mouth: 'w', mw: .07, by: .1, bx: .14 });
      if (rank >= .6) brows(g, fs, .22, .14);
      held = new T.Group(); put(held, cyl(.2, .2, .07, fixed(0xf8f6f0, { rough: .3 }), 32), [0, 0, 0], [Math.PI / 2 - .3, 0, 0]); held.position.set(-.96, .74, .3);
      if (R1) hat(g, 'beret', m.hc || [0x2a2a38], L, [0, 1.92, -.02], .7, 0, -.2);
      if (R2) garland(g, .62, .5, .16, L);
      if (R2) { const vm = pl(0x1f4a3a, { rough: .7 }); [-1, 1].forEach(s2 => { K.sq(g, vm, [s2 * .6, .72, .13], [.32, 1.0, .05], .3); [1.0, .8, .6].forEach(y => blob(g, goldM(), [s2 * .5, y, .17], .03)); blob(g, pl(0xd8283c), [s2 * .13, 1.3, .14], [.13, .08, .05], [0, 0, s2 * .3]); }); blob(g, pl(0xd8283c), [0, 1.3, .16], .05); }
      if (R2) { const sc = pl(m.sc || 0x2a2a38, { rough: .7 }); K.sq(g, sc, [.1, .66, .13], [1.4, .1, .04], .4, [0, 0, .5]); blob(g, AC, [-.36, .4, .16], [.07, .07, .03]); }
      head = [1.3, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'queen') {
      // (クジャクイーン) the red queen: a crimson man with a gold crown on its face, the peacock's crest and the fan of tail feathers
      // behind (the eyes of the feathers), little blue feet. R a tiara, SR a pearl necklace and a jewelled brooch
      const qm = L ? goldM() : R2 ? LAC(0x8a0814) : wood(Q0, { under: 0xa01828, uk: .3, sheen: 0xffffff, sheenK: .2 });
      for (let i = 0; i < 11; i++) { const a = -1.25 + i * .25, fl = new T.Group(); blob(fl, pl(0x2a9a6a), [0, .5, 0], [.1, .55, .04]); blob(fl, pl(0x2a6ad8), [0, .9, .02], [.08, .1, .02]); blob(fl, L ? goldM() : pl(0xffd65a), [0, .9, .035], [.04, .05, .01]); fl.position.set(0, .96, -.3); fl.rotation.z = a; g.add(fl); }
      coin(g, .72, .3, qm, .96, [.82, .56], fixed(0x901020, { rough: .6 }));
      const cr = noShadow(mesh(new T.PlaneGeometry(.44, .22), crownTex(L))); cr.position.set(0, .66, .156); g.add(cr);
      [0, -.1, .1].forEach((x0, i) => { put(g, cyl(.01, .01, .24, pl(0x2a6ad8), 6), [x0, 1.78, -.02], [0, 0, -x0 * 2]); blob(g, pl(0x2a6ad8), [x0 * 1.4, 1.92, -.02], [.04, .04, .03]); });
      feet(0x2a6ad8); arms(0x2a6ad8, .78, .82);
      blob(g, pl(0x5a5a6a, { rough: .4 }), [0, .96, .2], [.06, .05, .05]);
      const fs = flatS(0, .96, .152);
      eyes = face(g, fs, { er: .085, gap: .22, v: .14, mouth: 'none', by: .05, bx: .15 });
      [-1, 1].forEach(s => { const r = fs(s * .27, .24); const l = put(g, cyl(.006, .006, .08, fixed(INK), 4), [r.p.x, r.p.y, r.p.z + .005], [0, 0, s * .6]); });
      if (R1) hat(g, 'crown', m.hc || [0xffd65a], L, [0, 1.74, -.02], .95);
      if (R2) put(g, tor(.725, .035, L ? gemM(0x2a9a6a) : goldM()), [0, .96, 0]);
      if (R2) { for (let i = 0; i < 13; i++) { const a = Math.PI * (.15 + i / 12 * .7); blob(g, L ? goldM() : fixed(0xfffaf0, { rough: .2, sheen: 0xffffff, sheenK: .6 }), [Math.cos(a) * .5, .7 - Math.sin(a) * .2 + .2, .2], .04); } blob(g, gemM(0x46c890), [0, .5, .2], [.07, .08, .04]); }
      head = [1.3, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'board') {
      // (マハラジャイオン, UR) the whole board: the dark frame with a pocket in each corner, the birch field with its lines, the
      // lion's mane of golden fringe round the frame and its face over the centre circle. R a turban, SR a cape and a jewelled
      // collar, SSR / UR gold and stars
      const fm = L ? goldM() : R2 ? LAC(0x2a0806) : wood(0x6a3a20, { under: 0x4a2410, uk: .3 }), S = [1.8, 1.8, .26];
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; blob(g, R2 && !L ? LAC(i % 2 ? 0xc8202c : 0xe8b440) : pl(i % 2 ? 0xe8a040 : 0xd88030), [Math.sin(a) * 1.08, 1.1 + Math.cos(a) * 1.08, -.14], [.18, .22, .08], [0, 0, -a]); }
      K.sq(g, fm, [0, 1.1, 0], S, .18);
      ladder(g, tier, [0, 1.1, .135], 1.78, 1.78);
      const bt = noShadow(mesh(new T.PlaneGeometry(1.5, 1.5), boardTex(L))); bt.position.set(0, 1.1, .132); g.add(bt);
      [[-1, 0, 0], [1, 0, 0]].forEach(([s]) => blob(g, pl(0xe8a040), [s * .98, .6, .1], [.12, .2, .12], [0, 0, s * .5]));
      feet(0xd88030, .45);
      const fs = flatS(0, 1.1, .134);
      blob(g, pl(0xf4e0c0), [0, .98, .15], [.14, .09, .04]); blob(g, fixed(0x5a3a30), [0, 1.02, .19], [.05, .035, .02]);
      eyes = face(g, fs, { er: .09, gap: .24, v: .12, mouth: 'none', by: .04, bx: .15 });
      brows(g, fs, .24, .27);
      if (R1) hat(g, 'turban', m.hc || [0xd83a4a, 0xffd65a], L, [0, 2.0, -.02], .8);
      if (R1) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => K.sq(g, L ? goldM() : R2 ? BRASS() : wood(0xe8c890), [sx * .8, 1.1 + sy * .8, .15], [.26, .26, .04], .2));   // R: corner plates (wood, brass at SR)
      if (R2) { put(g, tor(.44, .07, AC), [0, .58, .14], [Math.PI / 2 - .3, 0, 0]); blob(g, gemM(0xff3d6e), [0, .46, .3], [.08, .09, .04]); }
      if (L) capeOn(g, pl(m.cape || 0x6a3ad8));
      head = [1.4, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'powder') {
      // パウダン (the rules guide): the tin of powder (boric) dusted on the board so the men slide: a round tin with a shaker lid,
      // a puff of powder on top, a white label with a sliding man drawn on it
      const tm = fixed(0xf4f0e8, { rough: .35, sheen: 0xffffff, sheenK: .3 });
      put(g, cyl(.6, .62, 1.2, tm, 40), [0, .7, 0]); put(g, cyl(.64, .64, .16, fixed(0x2a8ad8, { rough: .3 }), 40), [0, 1.36, 0]); put(g, cyl(.44, .5, .12, fixed(0x2a8ad8, { rough: .3 }), 40), [0, 1.48, 0]);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(g, cyl(.03, .03, .02, fixed(0x1a3a6a), 8), [Math.sin(a) * .26, 1.545, Math.cos(a) * .26]); }
      [[0, 1.82, 0, .28], [-.22, 1.72, .1, .18], [.24, 1.74, -.04, .2]].forEach(([x0, y0, z0, r]) => blob(g, fixed(0xffffff, { rough: 1 }), [x0, y0, z0], [r, r * .7, r]));
      put(g, cyl(.605, .625, .5, fixed(0x2a8ad8, { rough: .5 }), 40, 1, true), [0, .5, 0]);
      const lb = K.decal('cmpowlab', 256, 96, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#ffffff'; x.font = '900 34px Arial,sans-serif'; x.textAlign = 'center'; x.fillText('✦  ✦  ✦', W / 2, H * .62); });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .61))); return { p: V3(Math.sin(a) * .615, .98 + v, Math.cos(a) * .615), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      const ld = K.hugDecal(fs, 0, -.46, .9, .32, lb, .006); K.stick(g, ld.m, ld.s, ld.lift);
      arms(0xf4f0e8, .7, .78); feet(0x2a8ad8, .3);
      held = man(W0, .16); held.rotation.x = 1.3; held.position.set(-.82, .62, .3);
      eyes = face(g, fs, { er: .1, gap: .22, v: .02, mouth: 'open', mw: .08, by: .12, bx: .15 });
      head = [1.1, .8, .1]; top = [0, 2.1, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'board') blob(g, goldM(), k === 'pocket' ? [.4, 1.5, .38] : k === 'baseline' ? [.42, .58, .12] : [.42, .62, .18], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'board' ? 1.5 : 1.35);
    if (k !== 'powder') TU(g, tier, k === 'board' || k === 'pocket' ? { y: 1.1, r: 1.2 } : { y: 1.0, r: 1.05 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('carrom', body);
  // パウダン: the rules course's guide (images/atlas/av/powdan-1.webp — node tools/boss-render.js --id powdan-1)
  AtlasBoss3D.guide('powdan', 'carrom', { body: 'powder', c: [0xf4f0e8, 0xffffff, 0x2a8ad8] });
})();
