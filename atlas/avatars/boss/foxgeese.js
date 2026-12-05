/* アトラモ（ボス）の体 — 狐とガチョウ（foxgeese）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものが狩りのゲームの駒・盤・記録 — ガチョウの駒（Lv.1–3）、「狐とめんどり」のめんどりの駒（4–6）、ハラタフルを記した『グレティルのサガ』の
   羊皮紙の写本（7–9、遅くとも14世紀）、エドワード4世が買った「猟犬26匹」の猟犬の駒（10–12）、市松の盤で遊ぶ「狼と羊」の狼の駒（13–15）、
   ヴィクトリア女王のお気に入りの丸い大理石の盤（16–18）、王冠の狐の駒（UR、エドワード4世の「狐2匹」）。
   R：帽子や道具、SR：衣装、SSR / UR：金と星。案内役ジュウジカ＝十字の盤そのもの（33の点と線、鹿の角）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const GRASS = 0x8cc46a, WOOD = 0xd8b07a, FOX = 0xe8782e;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  // a game token: a thick rounded disc (the piece's base), r across, its top at y = h
  const token = (g, r, h, m, rim) => { put(g, cyl(r, r * 1.04, h, m, 40), [0, h / 2, 0]); put(g, tor(r, h * .18, rim || m), [0, h, 0], [Math.PI / 2, 0, 0]); };
  // the cross board's lines and 33 points (the board's default meadow: grass, wooden pegs' points), drawn on a canvas
  const crossTex = (key, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 7, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4);
    x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s;
      if (i < 6 && inC(i + 1, j)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + s, v); x.stroke(); }
      if (j < 6 && inC(i, j + 1)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u, v + s); x.stroke(); }
      if ((i + j) % 2 === 0) { [[1, 1], [-1, 1]].forEach(([a, b]) => { if (inC(i + a, j + b) && i + a >= 0 && i + a < 7 && j + b < 7) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + a * s, v + b * s); x.stroke(); } }); } }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s, k = o.pcs && o.pcs[j * 7 + i];
      if (o.wipe && i === 3 && j >= 2 && j <= 3) continue;
      x.fillStyle = k === 'g' ? '#ffffff' : k === 'f' ? '#e8782e' : (o.dot || '#8a6a3a'); x.beginPath(); x.arc(u, v, k ? s * .3 : s * .12, 0, 7); x.fill(); if (k) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.stroke(); x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; } } });
  // the pieces themselves (2nd pass, 2026-12-05: the bodies were "an animal standing on a token"; now the piece IS the body)
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  // a turned piece (a peg / pin of the peg-board sets): a lathe of (radius, height) pairs
  const turned = (g, pts, m) => { const o = mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 48), m); g.add(o); return o; };
  // a board hole: the cup a marble or peg sits in (the board's wood round it)
  const hole = (g, r, m) => { put(g, cyl(r, r * 1.08, .18, m, 40), [0, .09, 0]); put(g, tor(r * .9, .05, m), [0, .18, 0], [Math.PI / 2, 0, 0]); put(g, cyl(r * .82, r * .82, .02, fixed(0x3a2a1c), 32), [0, .185, 0]); };
  // the silver hound pin (also the little hound at the UR fox's feet): returns its head centre and radius
  const houndPin = (g, col, L) => { const m = L ? goldM() : fixed(col, { rough: .25, sheen: 0xffffff, sheenK: .5 });
    turned(g, [[0, 0], [.5, 0], [.52, .08], [.44, .16], [.3, .3], [.34, .5], [.42, .74], [.36, .98], [.22, 1.12], [.2, 1.2], [0, 1.22]], m);
    const hc = V3(0, 1.5, .02); blob(g, m, [0, 1.5, .02], [.42, .4, .4]);
    [-1, 1].forEach(s => blob(g, fixed(0x8a8e9a, { rough: .4 }), [s * .42, 1.42, -.02], [.11, .3, .14], [0, 0, s * .18]));
    blob(g, fixed(0xf4f4f8, { rough: .5 }), [0, 1.38, .34], [.17, .12, .14]); blob(g, fixed(0x2a2228), [0, 1.44, .48], [.06, .045, .035]);
    return { hc, R: [.42, .4, .4] }; };
  const tail = (g, col, p, rot) => { const tl = new T.Group(); [0, 1, 2].forEach(i => blob(tl, i === 2 ? pl(0xfff4e6, { rough: .9 }) : pl(col, { rough: .8 }), [0, i * .22, -i * .14], [.2, .24, .2])); tl.position.set(...p); tl.rotation.set(...rot); g.add(tl); return tl; };
  const webFeet = (g, y, z, sp = .2) => [-1, 1].forEach(s => blob(g, fixed(0xf0a030), [s * sp, y, z], [.13, .04, .15]));

  /* ---- Lv の段階（2026-12-05 二巡目）：R は帽子と道具を大きく（道具は R から持つ）、SR はマント（体の後ろで左右にはみ出して輪郭が変わる）、
     SSR / UR は金の縁のマント・金の台座・頭の後ろの金の光輪・大きな星。縮小表示で並べても段が分かるように ---- */
  const TU = {};   // per body: cape colour, capeTop, cw (cape width), halo, hx, plinth
  const tierUp = (g, tier, head, top, m, o = {}) => {
    if (tier < 2) return;
    g.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(g), L = tier >= 3;
    const w = Math.max(.62, (bb.max.x - bb.min.x) * .5 * (o.cw || 1)), cx = (bb.max.x + bb.min.x) / 2, zc = Math.min(.1, (bb.max.z + bb.min.z) / 2), d = Math.max(.3, (bb.max.z - bb.min.z) / 2);
    const ct = o.capeTop || Math.min(head[0] - head[1] * .25, bb.max.y * .82), cm = pl(o.cape || m.cape || m.sc || 0x8a2a3a, { rough: .75 });
    const cape = (mat, s, h0) => { const cp = mesh(new T.CylinderGeometry(w * .78 * s, w * 1.12 * s, ct - h0, 40, 1, true, Math.PI * .5, Math.PI), mat); cp.material.side = T.DoubleSide;
      cp.position.set(cx, (ct + h0) / 2, zc); cp.scale.z = (d + .1) / (w * .78); g.add(cp); return cp; };
    cape(cm, 1, .06); [-1, 1].forEach(s => blob(g, cm, [cx + s * w * .74, ct, zc - .02], [.17, .12, .17]));
    if (!L) return;
    cape(goldM(), 1.045, .03); [-1, 1].forEach(s => blob(g, goldM(), [cx + s * w * .74, ct + .04, zc - .02], [.08, .08, .08]));
    const pr = w * .8 + .02, gm = goldM();
    [put(g, cyl(pr, pr + .05, .12, gm, 48), [cx, .0, zc + .1]), put(g, cyl(pr - .1, pr - .1, .13, fixed(o.plinth || 0x7a1f2e, { rough: .5 }), 48), [cx, .005, zc + .1])];
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(g, AtlasBoss3D.kit.gemM(i % 2 ? 0xff5a7a : 0x5ad8ff), [cx + Math.sin(a) * (pr + .01), .0, zc + .1 + Math.cos(a) * (pr + .01)], [.05, .05, .05]).userData.fx = true; }
    const hc = [o.hx || 0, head[0], bb.min.z - .12], hr = head[1] + (o.halo || .2), sb = new T.Group();
    put(sb, tor(hr, .045, goldM(), Math.PI * 2), [0, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, len = i % 2 ? .3 : .5, r = put(sb, cone(.07, len, goldM(), 4), [Math.sin(a) * (hr + len / 2), Math.cos(a) * (hr + len / 2), 0]); r.rotation.z = -a; r.scale.z = .3; }
    sb.position.set(...hc); sb.traverse(ch => { if (ch.isMesh) noShadow(ch); }); sb.userData.fx = true; g.add(sb);   // (fx: left out of the framing, so the body keeps its size)
    stars(g, top[1] - .1, Math.max(1.5, w + .7), 1.6);
  };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'goose') {
      // ネボガチョ: a goose piece IS a white glass marble of the peg-board set, sitting in its hole — an orange swirl in the glass, a beak,
      // a tuft on top, half asleep
      hole(g, .5, pl(WOOD, { rough: .6 }));
      const gm = L ? goldM() : pl(0xfbf8f0, { rough: .12, sheen: 0xffffff, sheenK: .7 }), hc = V3(0, .86, 0), HR = [.66, .66, .66];
      blob(g, gm, [0, .86, 0], HR);
      put(g, tor(.6, .035, fixed(0xf0a030, { glow: .1 }), Math.PI * 1.2), [0, .86, 0], [.4, .9, .3]);
      blob(g, fixed(0xf0a030), [0, .76, .66], [.16, .07, .14]);
      [0, 1, 2].forEach(i => blob(g, gm, [-.06 + i * .06, 1.52 + (i === 1 ? .06 : 0), -.02], [.06, .14, .06], [0, 0, (i - 1) * .4]));
      [-1, 1].forEach(s => blob(g, gm, [s * .64, .82, -.06], [.08, .22, .3], [.2, 0, s * .4]));
      webFeet(g, .2, .52);
      eyes = face(g, ell(hc, HR), { eyes: !R1 ? 'sleepy' : 'bead', er: .08, gap: .19, v: .22, mouth: 'none', by: .08, bx: .14 });
      if (R1) hatOn(g, 'cap', [0x6a9ad8, 0xffffff], L, [0, 1.52, .02], .62, 0, -.15);
      if (R2) { put(g, tor(.52, .07, pl(m.sc || 0x6a9ad8)), [0, .5, 0], [Math.PI / 2, 0, 0]); blob(g, pl(m.sc || 0x6a9ad8), [.18, .4, .5], [.08, .18, .05], [0, 0, -.3]); }
      head = [.9, .7, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'hen') {
      // ハタケッコ: the hen piece of Fox and Hens IS an egg — a brown speckled egg piece with the hen's comb and wattle, in a straw nest
      const nest = pl(0xd8b060, { rough: 1 }); put(g, tor(.5, .16, nest), [0, .16, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; put(g, cyl(.012, .012, .36, nest, 4), [Math.sin(a) * .56, .2, Math.cos(a) * .56], [0, a, .9]); }
      const em = L ? goldM() : pl(m.c[0] || 0xc87a3a, { rough: .55 }), hc = V3(0, .98, 0), HR = [.56, .76, .54];
      blob(g, em, [0, .98, 0], HR);
      if (!L) for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .6 + (i % 7) * .12, r = Math.sqrt(Math.max(0, 1 - ((y - .98) / .76) ** 2)); blob(g, fixed(0x8a4a20), [Math.sin(a) * .55 * r, y, Math.cos(a) * .53 * r], [.03, .03, .03]); }
      [0, 1, 2].forEach(i => blob(g, fixed(0xe8302a), [0, 1.72 + (i === 1 ? .06 : 0), -.1 + i * .12], [.07, .12, .07]));
      blob(g, fixed(0xf0b030), [0, 1.0, .56], [.1, .06, .1]); blob(g, fixed(0xe8302a), [0, .86, .53], [.05, .09, .03]);
      [-1, 1].forEach(s => blob(g, em, [s * .54, .9, -.04], [.08, .24, .28], [.2, 0, s * .4]));
      eyes = face(g, ell(hc, HR), { er: .08, gap: .18, v: .16, mouth: 'none', by: .08, bx: .14 });
      if (R1) hatOn(g, 'bonnet', [0xf4d8a8, 0xd83a3a], L, [0, 1.78, -.02], .6, 0, -.2);
      if (R1) { held = new T.Group(); put(held, cyl(.16, .12, .14, pl(0xd8a860, { rough: .9 }), 16), [0, 0, 0]); put(held, tor(.12, .015, pl(0xb07a3a), Math.PI), [0, .08, 0]); [0, 1].forEach(i => blob(held, fixed(0xfff4e0), [-.04 + i * .08, .08, 0], [.05, .06, .05])); held.position.set(-.72, .62, .3); }
      if (R2) { plane(g, .62, .5, K.decal('fg-apron', 64, 56, (x, W, H) => { x.fillStyle = '#fff8ee'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); x.fillStyle = '#d83a3a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, 40 + j * 4, 16, 4); }), [0, .6, .5], [-.3, 0, 0]); }
      head = [1.0, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'saga') {
      // サガメェ: the vellum manuscript of Grettis saga, where halatafl is played — an open codex of sheepskin, the sheep's wool
      // round its binding and its curled horns; runes and the cross board drawn in the margin
      const vel = pl(0xf2e6c8, { rough: .9 }), wool = pl(0xf6f2ea, { rough: 1 });
      [-1, 1].forEach(s => { const pg = K.sq(g, vel, [s * .44, 1.0, 0], [.86, 1.24, .1], .2); pg.rotation.y = -s * .28; });
      [-1, 1].forEach(s => { const p = plane(g, .74, 1.08, K.decal('fg-saga' + (s > 0 ? 'r' : 'l'), 128, 188, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#5a3a2a'; x.font = '14px serif';
          for (let j = 0; j < 9; j++) { let t = ''; for (let i = 0; i < 9; i++) t += 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'[(i * 7 + j * 3 + (s > 0 ? 5 : 0)) % 24]; x.fillText(t, 8, 22 + j * 18); }
          if (s > 0) { x.strokeStyle = '#a8302a'; x.lineWidth = 2; const o = 44, q = 12; [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4]].forEach(([a, b]) => x.strokeRect(o + a * q - 18, 112 + b * q - 18, q * 3 - 12, q * 3 - 12)); } }), [s * .44, 1.0, .056], [0, -s * .28, 0]); p.position.z += Math.abs(s) * .02; });
      put(g, cyl(.06, .06, 1.24, pl(0x8a5a38), 12), [0, 1.0, -.02]);
      for (let i = 0; i < 9; i++) blob(g, wool, [-.86 + (i % 3) * .02 + (i < 5 ? 0 : 1.72), .5 + (i % 5) * .25, -.06], [.16, .16, .12]);
      blob(g, wool, [0, 1.74, -.04], [.42, .22, .2]);
      [-1, 1].forEach(s => { const h = put(g, tor(.13, .05, L ? goldM() : pl(0xc8a878, { rough: .5 }), Math.PI * 1.5), [s * .44, 1.76, .04], [0, s * .4, s > 0 ? 0 : Math.PI]); });
      blob(g, pl(0x4a4048), [0, 1.62, .14], [.3, .22, .1]);
      [-1, 1].forEach(s => { blob(g, pl(0x4a4048), [s * .2, .1, .1], [.13, .08, .16]); put(g, cyl(.05, .06, .3, pl(0x4a4048), 10), [s * .2, .26, 0]); });
      eyes = face(g, flatS(0, 1.66, .24), { er: .065, gap: .12, v: 0, mouth: 'w', mw: .05, by: .06, bx: .1 });
      held = new T.Group(); const qd = put(held, mesh(new T.ConeGeometry(.04, .5, 8), pl(0xf4f0e8)), [0, 0, 0]); qd.rotation.z = -.4; blob(held, pl(0xf4f0e8), [.08, .16, 0], [.06, .2, .02], [0, 0, -.4]); held.position.set(.96, 1.0, .2);
      if (R1) hatOn(g, 'viking', [0x3a6a9a, 0xc0c4d0], L, [0, 1.86, 0], .5);
      if (R2) { [-1, 1].forEach(s => { K.sq(g, L ? goldM() : pl(0xc8a040, { rough: .4 }), [s * .78, 1.0, .1], [.08, 1.1, .06], .4); [.6, 1.0, 1.4].forEach(y => blob(g, gemM([0x3a6ad8, 0xd83a4a, 0x3ac87a][Math.round(y * 2) % 3]), [s * .78, y, .14], [.05, .05, .03])); }); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'hound') {
      // ロイヤルワン: one of the twenty-six hounds Edward IV bought for the game IS a turned silver pin piece — its knob the head, the
      // ears hanging like a hound's, "26" on its foot
      const r = houndPin(g, m.c[0] || 0xd8dce4, L);
      eyes = face(g, ell(r.hc, r.R), { er: .085, gap: .17, v: .08, mouth: 'none', by: .07, bx: .13 });
      put(g, tor(.22, .045, pl(0xc83a3a)), [0, 1.16, .0], [Math.PI / 2, 0, 0]);
      plane(g, .3, .3, K.decal('fg-26', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#c83a3a'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('26', 32, 34); }), [0, .4, .345], [-.25, 0, 0]);
      tail(g, m.c[0] || 0xd8dce4, [.3, .5, -.3], [-.6, 0, -.5]);
      if (R1) { hatOn(g, 'tricorne', [0x2a5a3a, 0xffd65a], L, [0, 1.84, 0], .55, 0, -.1); held = new T.Group(); put(held, tor(.14, .035, L ? goldM() : fixed(0xd8a020, { rough: .3 }), Math.PI * 1.4), [0, 0, 0]); put(held, cone(.09, .2, L ? goldM() : fixed(0xd8a020, { rough: .3 }), 16), [.16, -.06, 0], [0, 0, -1.3]); held.position.set(-.66, .9, .3); }
      if (R2) { plane(g, .56, .5, K.decal('fg-tabard', 64, 72, (x, W, H) => { x.fillStyle = '#c83a3a'; x.fillRect(0, 0, W / 2, H / 2); x.fillRect(W / 2, H / 2, W / 2, H / 2); x.fillStyle = '#2a4a9a'; x.fillRect(W / 2, 0, W / 2, H / 2); x.fillRect(0, H / 2, W / 2, H / 2); x.fillStyle = '#ffd65a'; x.font = 'bold 22px serif'; x.textAlign = 'center'; x.fillText('♛', W / 2, H / 2 + 8); }), [0, .78, .44], [-.12, 0, 0]); }
      head = [1.5, .6, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'wolf') {
      // オイカケガミ: the wolf of Wolf and Sheep (one dark draughtsman against four light ones, on the dark squares) IS a stack of dark
      // draughtsmen on a square of the chequered board — its face on the stack, ears on the top piece, two light pieces as the sheep
      const sq = new T.Group(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K.sq(sq, pl((i + j) % 2 ? 0x3a2a24 : 0xe8d4b0, { rough: .6 }), [(i - 1) * .48, .1, (j - 1) * .48], [.48, .2, .48], .2); g.add(sq);
      const dm = L ? goldM() : pl(m.c[0] || 0x4a4a54, { rough: .45 }), gr = fixed(0x2a2a30, { rough: .5 });
      for (let i = 0; i < 3; i++) { const y = .24 + i * .34; put(g, cyl(.5, .5, .06, gr, 40), [0, y, 0]); put(g, cyl(.58, .58, .22, dm, 48), [0, y + .16, 0]); [y + .05, y + .27].forEach(yy => put(g, tor(.555, .05, dm), [0, yy, 0], [Math.PI / 2, 0, 0])); }
      put(g, tor(.36, .035, gr), [0, 1.24, 0], [Math.PI / 2, 0, 0]);   // the crown ring on the top piece's face
      const cs = cylS(V3(0, .9, 0), .6);
      plane(g, .62, .44, K.decal('fg-wolfmask', 96, 72, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#e6e2dc'; x.beginPath(); x.ellipse(W / 2, H * .62, W * .44, H * .38, 0, 0, 7); x.fill(); }), [0, .82, .58]);
      blob(g, pl(0xe6e2dc, { rough: .8 }), [0, .74, .6], [.2, .13, .14]); blob(g, fixed(0x1a1a20), [0, .8, .73], [.07, .05, .04]);
      [-1, 1].forEach(s => { put(g, cone(.16, .4, dm, 4), [s * .3, 1.38, 0], [0, Math.PI / 4, -s * .2]); blob(g, pl(0xe6a0a8), [s * .3, 1.38, .06], [.06, .12, .03]); blob(g, dm, [s * .56, .56, .14], [.1, .2, .1], [0, 0, s * .3]); });
      for (let i = 0; i < 2; i++) { const sh = new T.Group(); put(sh, cyl(.2, .2, .1, pl(0xf6efe0, { rough: .5 }), 32), [0, .05, 0]); [[-.08, 0], [.08, 0], [0, .08], [0, -.06]].forEach(([u, v]) => blob(sh, pl(0xffffff, { rough: 1 }), [u, .14, v], .08)); blob(sh, pl(0x3a3a40), [0, .16, .14], [.06, .05, .05]); sh.position.set(i ? .56 : -.56, .2, .5); g.add(sh); }
      eyes = face(g, cs, { er: .085, gap: .2, v: .14, mouth: 'none', by: .07, bx: .13 }); brows(g, cs, .2, .25);
      if (R1) { hatOn(g, 'ushanka', m.hc, L, [0, 1.42, -.06], .5); held = new T.Group(); put(held, cyl(.02, .025, .9, pl(0x8a5a38), 8), [0, 0, 0]); put(held, tor(.1, .025, pl(0x8a5a38), Math.PI), [.1, .45, 0], [0, 0, 0]); held.position.set(-.78, .8, .3); }
      if (R2) { put(g, tor(.6, .09, pl(0xe8dcc8, { rough: 1 })), [0, 1.2, 0], [Math.PI / 2, 0, 0]); }
      head = [.9, .7, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'marble') {
      // マジェスグース: Queen Victoria's favourite, on a Victorian round board of marble — glass marbles in its holes, a goose's head
      // and neck rising from the rim
      const mb = L ? goldM() : pl(0xf0ece6, { rough: .3, sheenK: .4 }), c0 = V3(0, .9, 0);
      put(g, cyl(.86, .9, .2, mb, 48), [0, .9, 0], [Math.PI / 2, 0, 0]);
      const s = .2, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j) && !(i === 3 && j === 3)) {
        put(g, cyl(.065, .065, .02, fixed(0x9a8a7a), 12), [(i - 3) * s, .9 - (j - 3) * s, .1], [Math.PI / 2, 0, 0]);
        if ((i * 5 + j * 3) % 4) blob(g, M({ color: [0x3a7ae8, 0xe83a5a, 0x3ac87a, 0xf5c518][(i + j) % 4], roughness: .1, transparent: true, opacity: .85 }), [(i - 3) * s, .9 - (j - 3) * s, .14], .07); }
      put(g, tor(.88, .05, L ? goldM() : pl(0x8a5ac8, { rough: .5 })), [0, .9, .02]);
      const nk = pl(0xfaf6ee, { rough: .7 }); blob(g, nk, [0, 1.84, -.02], [.14, .2, .14], [.2, 0, 0]); const hc = V3(0, 2.1, .08), HR = [.34, .3, .3]; blob(g, nk, [0, 2.1, .08], HR); blob(g, fixed(0xe9902a), [0, 2.02, .4], [.11, .06, .11]);
      [-1, 1].forEach(s2 => { blob(g, mb, [s2 * .3, .1, .12], [.15, .08, .18]); put(g, cyl(.06, .07, .3, mb, 12), [s2 * .3, .24, 0]); blob(g, nk, [s2 * .92, .96, .06], [.1, .2, .1], [0, 0, s2 * .5]); });
      eyes = face(g, ell(hc, HR), { er: .075, gap: .14, v: .05, mouth: 'none', by: .06, bx: .1 });
      held = PROPS.fan(c, L); held.scale.setScalar(.7); held.position.set(-.96, .7, .3);
      if (R1) hatOn(g, 'tiara', [0xffd65a], L, [0, 2.34, .06], .5, 0, -.2);
      if (R2) { capeOn(g, pl(m.cape || 0x8a5ac8)); for (let i = 0; i < 9; i++) { const a = Math.PI * (.2 + i / 8 * .6); blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(a) * .2, 1.52 - Math.sin(a) * .06, .14 + Math.sin(a) * .1], .03); } }
      head = [2.0, .55, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'cross') {
      // ジュウジカ, the rules course's guide: the cross board itself — the meadow board's 33 points and lines, the face at its centre, a
      // deer's antlers on its top arm
      const gr = pl(0x9ccf6e, { rough: .85 }), wd = pl(0xb07a4a, { rough: .6 });
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, wd, [x0, y0, -.02], [w + .08, h + .08, .14], .2));
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, gr, [x0, y0, .02], [w, h, .12], .2));
      plane(g, 1.68, 1.68, crossTex('fg-guide', { wipe: 1, pcs: { 3: 'g', 10: 'g', 21: 'g', 28: 'g', 22: 'g', 27: 'g', 45: 'g', 17: 'f' } }), [0, 1.0, .085]);
      blob(g, pl(0xd8f0c0, { rough: .8 }), [0, 1.04, .09], [.28, .3, .02]);
      [-1, 1].forEach(s => { const a = new T.Group(); put(a, cyl(.03, .04, .44, wd, 8), [0, .22, 0]); put(a, cyl(.025, .03, .2, wd, 8), [s * .08, .32, 0], [0, 0, -s * .7]); put(a, cyl(.025, .03, .16, wd, 8), [s * .06, .44, 0], [0, 0, -s * .5]); a.position.set(s * .18, 1.84, 0); a.rotation.z = -s * .35; g.add(a); });
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, wd, 10), [s * .2, .12, 0]); blob(g, wd, [s * .2, .03, .1], [.13, .06, .16]); blob(g, gr, [s * .92, 1.0, .02], [.07, .1, .07]); });
      eyes = face(g, flatS(0, 1.08, .112), { er: .08, gap: .12, v: 0, mouth: 'open', mw: .055, by: .09, bx: .12 });
      head = [1.0, .9, .1]; top = [0, 2.3, 0, 0];
    } else {
      // エドワツネ (UR): the fox piece — Edward IV bought "two foxes and twenty-six hounds" for the game. The fox IS a turned orange peg
      // standing in the centre hole of a little cross board (the 33 points), a silver hound pin at its feet. R the crown, SR the ermine
      // cape and orb, SSR / UR gold and the stars
      const gr = pl(0x9ccf6e, { rough: .85 }), wd = pl(0xb07a4a, { rough: .6 });
      [[1.5, .54], [.54, 1.5]].forEach(([w, d]) => { K.sq(g, wd, [0, .08, 0], [w + .06, .16, d + .06], .2); K.sq(g, gr, [0, .12, 0], [w, .12, d], .2); });
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((Math.abs(i) <= 1 || Math.abs(j) <= 1) && (i || j) && Math.abs(i) <= 3 && Math.abs(j) <= 3 && (Math.abs(i) <= 1 ? Math.abs(j) <= 3 : true) && !(Math.abs(i) > 1 && Math.abs(j) > 1)) put(g, cyl(.04, .04, .02, fixed(0x5a3a1c), 10), [i * .2, .185, j * .2]);
      const fm = L ? goldM() : pl(m.c[0] || FOX, { rough: .55 }), wh = pl(0xfff2e0, { rough: .7 });
      turned(g, [[0, .18], [.44, .18], [.46, .26], [.36, .36], [.42, .56], [.5, .76], [.44, .98], [.26, 1.12], [.22, 1.18], [0, 1.2]], fm);
      const hc = V3(0, 1.5, .04), HR = [.44, .4, .4]; blob(g, fm, [0, 1.5, .04], HR);
      plane(g, .5, .5, K.decal('fg-foxbib', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#fff2e0'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W / 2, W); x.closePath(); x.fill(); }), [0, .82, .5], [-.1, 0, 0]);
      blob(g, wh, [0, 1.38, .36], [.2, .13, .16]); blob(g, fixed(0x2a2228), [0, 1.44, .52], [.06, .045, .035]);
      [-1, 1].forEach(s => { put(g, cone(.15, .36, fm, 4), [s * .25, 1.9, 0], [0, Math.PI / 4, -s * .25]); blob(g, pl(0x2a2a30), [s * .25, 1.98, .04], [.06, .09, .03]); });
      tail(g, m.c[0] || FOX, [.36, .5, -.3], [-.5, 0, -.5]);
      eyes = face(g, ell(hc, HR), { er: .085, gap: .17, v: .08, mouth: 'w', mw: .05, by: .07, bx: .13 }); brows(g, ell(hc, HR), .17, .2);
      const hd = new T.Group(); houndPin(hd, 0xd8dce4, false); hd.scale.setScalar(.32); hd.position.set(.62, .18, .5); hd.rotation.y = -.5; g.add(hd);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xd8a020], L, [0, 1.92, .04], .56);
      if (R2) { capeOn(g, pl(m.cape || 0xb02a3a)); put(g, tor(.3, .08, pl(0xfaf6f0, { rough: 1 })), [0, 1.16, .04], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) blob(g, fixed(0x1a1a20), [-.2 + i * .1, 1.16, .32], .025); const o = PROPS.orb(c, L); o.position.set(-.66, .84, .3); g.add(o); }
      head = [1.5, .6, .1]; top = [0, 2.4, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('foxgeese', body);
  // ジュウジカ: the rules course's guide (images/atlas/av/jujika-1.webp — node tools/boss-render.js --id jujika-1)
  AtlasBoss3D.guide('jujika', 'foxgeese', { body: 'cross', c: [0x9ccf6e, WOOD, FOX] });
})();
