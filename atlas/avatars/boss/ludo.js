/* アトラモ（ボス）の体 — ルドー（ludo）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がルドーの別の要素そのもの —
     1 ラングッキー＝駒（ポーンの形、ラングールの尾）／2 ラジャクダ＝サイコロ（ラクダのこぶの鞍）／3 チョウパルニャ＝パチーシの布の十字盤（刺繍）／
     4 トッキョワン＝1896年に英国で売り出され特許をとったルドーの書類（巻物と封蝋）／5 ベンガルガー＝星の安全マス／6 イクサゾウ＝真ん中のゴールの三角／
     7 アクバライオン＝ルドーの盤そのもの（アクバルの宮殿の中庭の盤、UR）。案内役ヤドリン＝駒が出番を待つスタートの陣地。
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
  const CL = ['#d8283c', '#2aa058', '#f0b81a', '#2a6ad8'];
  // the ludo board's face: the four coloured yards, the cross of white squares with the home columns, the triangles in the middle, stars
  const boardTex = (gold, cloth) => K.decal('ldboard' + (gold ? 'g' : '') + (cloth ? 'c' : ''), 300, 300, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 15, ink = '#2a2233';
    x.fillStyle = gold ? '#fff2c0' : (cloth ? '#f4e2c0' : '#ffffff'); x.fillRect(0, 0, W, W);
    const col = i => gold ? ['#e8b440', '#c8962a', '#ffd65a', '#a8701a'][i] : CL[i];
    [[0, 0], [9, 0], [9, 9], [0, 9]].forEach(([u, v], i) => { x.fillStyle = col(i); x.fillRect(u * s, v * s, 6 * s, 6 * s); x.fillStyle = gold ? '#fff2c0' : '#ffffff'; x.fillRect((u + 1) * s, (v + 1) * s, 4 * s, 4 * s); x.fillStyle = col(i); [[1.7, 1.7], [3.3, 1.7], [1.7, 3.3], [3.3, 3.3]].forEach(([a, b]) => { x.beginPath(); x.arc((u + a + .5) * s, (v + b + .5) * s, s * .55, 0, 7); x.fill(); }); });
    x.strokeStyle = ink; x.lineWidth = 1;
    for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const inCross = (i >= 6 && i <= 8) !== (j >= 6 && j <= 8); if (!inCross) continue; x.strokeRect(i * s, j * s, s, s); }
    for (let k = 1; k < 6; k++) { x.fillStyle = col(0); x.fillRect(k * s, 7 * s, s, s); x.fillStyle = col(1); x.fillRect(7 * s, k * s, s, s); x.fillStyle = col(2); x.fillRect((14 - k) * s, 7 * s, s, s); x.fillStyle = col(3); x.fillRect(7 * s, (14 - k) * s, s, s); }
    const c = 7.5 * s; [[0, [6, 6], [6, 9]], [1, [6, 6], [9, 6]], [2, [9, 6], [9, 9]], [3, [6, 9], [9, 9]]].forEach(([i, a, b]) => { x.fillStyle = col(i); x.beginPath(); x.moveTo(a[0] * s, a[1] * s); x.lineTo(b[0] * s, b[1] * s); x.lineTo(c, c); x.fill(); x.stroke(); });
    const star = (cx, cy) => { x.fillStyle = gold ? '#a8701a' : '#5a5a6a'; x.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, r = q % 2 ? s * .18 : s * .4; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); };
    [[2, 8], [6, 2], [12, 6], [8, 12]].forEach(([u, v]) => star((u + .5) * s, (v + .5) * s));
    if (cloth) { x.strokeStyle = 'rgba(160,40,40,.5)'; x.setLineDash([4, 3]); x.lineWidth = 2; x.strokeRect(3, 3, W - 6, W - 6); x.setLineDash([]); } });
  const pawn = (g, col, L, s = 1, p = [0, 0, 0], sr) => { const m = L ? goldM() : sr ? LAC(shade(col, -.25)) : pl(col, { rough: .3, sheen: 0xffffff, sheenK: .3 }), o = new T.Group(); put(o, cyl(.5, .58, .2, m, 32), [0, .1, 0]); put(o, cyl(.24, .44, .7, m, 32), [0, .5, 0]); put(o, tor(.26, .07, m), [0, .86, 0], [Math.PI / 2, 0, 0]); blob(o, m, [0, 1.2, 0], .36); o.scale.setScalar(s); o.position.set(...p); g.add(o); return o; };

  // SSR / UR: the halo's ornaments are little stars in the four colours of the board
  const STAR = (() => { const sh = new T.Shape(); for (let q = 0; q < 10; q++) { const a = Math.PI / 2 + q * Math.PI / 5, r = q % 2 ? .07 : .17; q ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return sh; })();
  const MOTIF = (g, gm, p, a, i) => { const col = [0xd8283c, 0x2aa058, 0xffc020, 0x2a6ad8][i % 4], st = mesh(new T.ExtrudeGeometry(STAR, { depth: .05, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1 }), fixed(col, { rough: .35, rim: .3 })); st.position.set(...p); st.castShadow = false; g.add(st); blob(g, gm, [p[0], p[1], p[2] + .07], .03); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    if (k === 'pawn') {
      // (ラングッキー) a ludo pawn, glossy red: the round head is the langur's face (dark face, pale ruff), the long tail curling up
      // behind. R a scarf and a die, SR a marigold garland and a little crown of the pawn's colour
      pawn(g, c[0], L, 1.3, [0, 0, 0], R2);
      const hc = V3(0, 1.56, 0), HR = [.47, .47, .47];
      blob(g, pl(0x4a4250, { rough: .6 }), [0, 1.52, .3], [.3, .28, .2]); [-1, 1].forEach(s => { const p0 = ell(V3(0, 1.52, .3), [.3, .28, .2])(s * .12, .04); const w = blob(new T.Group(), fixed(0xf4ece0), [0, 0, 0], [.075, .08, .012]); K.stick(g, w, p0, -.004); noShadow(w); });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(g, pl(0xf4ece0), [Math.cos(a) * .44, 1.56 + Math.sin(a) * .44, .08], [.1, .1, .06]); }
      const tl = put(g, tor(.5, .05, pl(0xc8c0b8), Math.PI * 1.4), [.55, 1.0, -.4], [0, .3, 1.0]);
      arms(0xc8c0b8, .66, .76);
      const fs = ell(V3(0, 1.52, .3), [.3, .28, .2]);
      eyes = face(g, fs, { er: .065, gap: .12, v: .04, mouth: 'w', mw: .05, by: .1, bx: .09 });
      if (R1) hat(g, 'turban', [0xffa020, 0xd8283c], L, [0, 2.0, -.02], .62);
      if (R2) { [[.12, .66], [.6, .46], [1.0, .32]].forEach(([y, r]) => put(g, tor(r, .045, L ? goldM() : BRASS()), [0, y, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(g, L ? gemM([0xd8283c, 0x2a6ad8][i % 2]) : BRASS(), [Math.cos(a) * .66, .14, Math.sin(a) * .66], .045); } }
      if (R1) { const sc = pl(m.sc || 0xff8a3a); put(g, tor(.36, .07, sc), [0, 1.12, .02], [Math.PI / 2 - .1, 0, 0]); blob(g, sc, [.18, .96, .3], [.07, .16, .04], [0, 0, .3]); held = new T.Group(); K.sq(held, fixed(0xf8f2e4), [0, 0, 0], [.26, .26, .26], .3); blob(held, fixed(0xd8283c), [0, 0, .132], [.035, .035, .01]); held.rotation.set(.3, .5, .1); held.position.set(-.8, .7, .3); }
      if (R2) { for (let i = 0; i < 13; i++) { const a = Math.PI * (.08 + i / 12 * .84); blob(g, L ? goldM() : pl(i % 2 ? 0xffa020 : 0xffd040, { rough: .9 }), [Math.cos(a) * .55, .66 - Math.sin(a) * .12 + .12, .2 + Math.sin(a) * .25], .06); } }
      head = [1.1, .8, .1]; top = [0, 2.15, 0, 0];
    } else if (k === 'die') {
      // (ラジャクダ) the die: a big ivory cube with its red one, a camel's saddle-hump on top, the neck and head reaching out, four legs.
      // R a turban, SR a mirror-work saddle cloth with tassels
      const dm = L ? goldM() : R2 ? LAC(0x16121c) : fixed(0xfbf6ea, { rough: .45 }); K.sq(g, dm, [0, 1.0, 0], [1.2, 1.2, 1.2], .3);
      blob(g, fixed(0xd8283c), [0, 1.0, .602], [.14, .14, .01]);
      [[-.3, .3], [.3, -.3]].forEach(([u, v]) => blob(g, fixed(INK), [.602, 1.0 + v, u], [.01, .1, .1]));
      [[-.3, -.3], [0, 0], [.3, .3]].forEach(([u, v]) => blob(g, fixed(INK), [u, 1.602, v], [.1, .01, .1]));
      blob(g, pl(c[0]), [0, 1.78, -.1], [.36, .26, .32]);
      [[-.4, -.36], [.4, -.36], [-.4, .36], [.4, .36]].forEach(([x0, z0]) => put(g, cyl(.07, .06, .44, pl(c[0]), 10), [x0, .22, z0]));
      const nk = new T.Group(); blob(nk, pl(c[0]), [0, .25, 0], [.12, .32, .12], [.4, 0, 0]); blob(nk, pl(c[0]), [0, .58, .2], [.2, .17, .26]); blob(nk, pl(shade(c[0], -.06)), [0, .54, .42], [.11, .09, .09]); [-1, 1].forEach(s => blob(nk, pl(c[0]), [s * .13, .74, .1], [.04, .08, .03])); nk.position.set(-.72, 1.4, .3); nk.rotation.set(0, .5, .2); g.add(nk);
      const fsh = ell(V3(-.66, 1.98, .53), [.2, .17, .26]);
      eyes = face(g, (u, v) => { const r = fsh(u, v); return r; }, { er: .05, gap: .09, v: .03, mouth: 'smile', mw: .04, my: .12, by: .09, bx: .06 });
      if (rank >= .15) brows(g, fsh, .09, .09);
      if (R1) hat(g, 'turban', m.hc || [0xe83a5a, 0xffd65a], L, [-.66, 2.16, .5], .56);
      if (R2) { const cl = pl(m.rc || 0xe83a5a, { rough: .8 }); K.sq(g, cl, [0, 1.62, 0], [1.26, .08, 1.26], .3); for (let i = 0; i < 8; i++) blob(g, L ? goldM() : fixed(0xffffff, { rough: .1, sheen: 0xffffff, sheenK: .8 }), [-.5 + i * .14, 1.58, .64], [.03, .03, .01]); for (let i = 0; i < 6; i++) blob(g, AC, [-.5 + i * .2, 1.48, .65], [.03, .06, .03]); }
      head = [1.3, .9, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'cloth') {
      // (チョウパルニャ) the cloth cross board of pachisi / chaupar — an embroidered cross of four arms of squares, standing, soft at
      // the edges; the cat's ears on the top arm, cowrie shells in a paw. R a scarf, SR mirror-work and tassels on the arms
      const cm = L ? goldM() : R2 ? LAC(0x7a0a3a, { sheenK: .4, rough: .3 }) : pl(c[0], { rough: .9 }), sq = (x0, y0, w, h) => K.sq(g, cm, [x0, y0, 0], [w, h, .1], .35);
      sq(0, 1.06, .58, 1.9); sq(0, 1.06, 1.9, .58);
      const cr = K.decal('ldcross' + (L ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 7.6; x.strokeStyle = L ? '#a8701a' : '#fff4d8'; x.lineWidth = 2;
        for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { x.strokeRect(W / 2 - 1.5 * s + j * s, i * s - .2, s, s); x.strokeRect(i * s - .2, W / 2 - 1.5 * s + j * s, s, s); }
        x.fillStyle = L ? '#fff2b0' : '#ffd65a'; [[3.8, .8], [3.8, 6.8], [.8, 3.8], [6.8, 3.8]].forEach(([u, v]) => { x.beginPath(); x.moveTo(u * s - 6, v * s); x.lineTo(u * s, v * s - 8); x.lineTo(u * s + 6, v * s); x.lineTo(u * s, v * s + 8); x.fill(); }); });
      const ct = noShadow(mesh(new T.PlaneGeometry(1.9, 1.9), cr)); ct.position.set(0, 1.06, .052); g.add(ct);
      blob(g, pl(0xd82838, { rough: .9 }), [0, 1.06, .055], [.27, .27, .01]);
      [-1, 1].forEach(s => { put(g, cone(.12, .24, cm, 4), [s * .2, 2.06, 0], [0, Math.PI / 4, -s * .25], [1, 1, .4]); });
      feet(c[0], .2);
      const fs = flatS(0, 1.64, .06);
      eyes = face(g, fs, { er: .07, gap: .13, v: .0, mouth: 'w', mw: .05, by: .09, bx: .08 });
      held = new T.Group(); [0, 1, 2].forEach(i => { const cw = blob(held, fixed(0xf8f0e0, { rough: .3 }), [i * .1 - .1, i % 2 * .05, 0], [.06, .04, .08]); }); held.position.set(-1.05, 1.0, .2);
      if (R1) { const sc = pl(m.sc || 0x3a9a5a); put(g, tor(.3, .06, sc), [0, 1.4, .02], [Math.PI / 2, 0, 0]); hat(g, 'turban', [0x3a9a5a, 0xffd65a], L, [0, 1.98, -.1], .3); }
      if (R2) [[0, 2.06, 0], [0, .06, Math.PI], [-1.0, 1.06, Math.PI / 2], [1.0, 1.06, -Math.PI / 2]].forEach(([x0, y0, rz]) => { const ts = new T.Group(); put(ts, cyl(.03, .03, .12, goldM(), 8), [0, .06, 0]); put(ts, cone(.1, .3, L ? goldM() : pl(0xffc030, { rough: .8 }), 12), [0, -.12, 0], [Math.PI, 0, 0]); ts.position.set(x0 + Math.sin(rz) * -.05, y0, .06); ts.rotation.z = rz + Math.PI; if (y0 > 2) return; g.add(ts); });
      if (R2) [[0, 1.86], [0, .3], [-.76, 1.06], [.76, 1.06], [0, .62], [-.42, 1.06], [.42, 1.06]].forEach(([x0, y0]) => { put(g, cyl(.08, .08, .02, fixed(0xe8eef4, { rough: .05, sheen: 0xffffff, sheenK: .8 }), 16), [x0, y0, .07], [Math.PI / 2, 0, 0]); put(g, tor(.08, .015, goldM()), [x0, y0, .075]); });
      if (R2) { [[0, 2.02], [0, .1], [-.96, 1.06], [.96, 1.06]].forEach(([x0, y0]) => { for (let i = -1; i <= 1; i++) blob(g, AC, [x0 + (y0 === 1.06 ? 0 : i * .14), y0 + (y0 === 1.06 ? i * .14 : 0), .06], [.03, .03, .02]); }); [[-.95, .74], [.95, .74]].forEach(([x0, y0]) => blob(g, pl(0xd82838), [x0, y0, .05], [.04, .12, .04])); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'patent') {
      // (トッキョワン) the papers of 1896, when ludo was sold in England (and later patented): a scroll of paper with the board
      // drawn on it, a red wax seal; the dog's floppy ears, a monocle. R a top hat, SR a frock coat
      const pm = L ? goldM() : R2 ? LAC(0xe8c47a) : fixed(0xf4ead0, { rough: .8 }); K.sq(g, pm, [0, 1.04, 0], [1.1, 1.5, .05], .15);
      ladder(g, tier, [0, 1.04, .03], 1.08, 1.48);
      [-1, 1].forEach(s => put(g, cyl(.09, .09, 1.16, pm, 16), [0, s > 0 ? 1.8 : .28, -.02], [0, 0, Math.PI / 2]));
      const pt = K.decal('ldpatent' + (L ? 'g' : ''), 256, 320, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a2233'; x.font = '900 20px Georgia,serif'; x.textAlign = 'center'; x.fillText('PATENT', W / 2, 36); x.font = 'italic 16px Georgia,serif'; x.fillText('Ludo · 1896', W / 2, 58);
        x.strokeStyle = '#2a2233'; x.lineWidth = 2; const s = W * .055, o = [W / 2 - 7.5 * s, H * .58 - 7.5 * s]; x.strokeRect(o[0], o[1], 15 * s, 15 * s); x.strokeRect(o[0] + 6 * s, o[1], 3 * s, 15 * s); x.strokeRect(o[0], o[1] + 6 * s, 15 * s, 3 * s);
        for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(30, H - 40 + i * 0); x.stroke(); } x.beginPath(); x.moveTo(30, H - 34); x.lineTo(W - 30, H - 34); x.moveTo(30, H - 22); x.lineTo(W * .6, H - 22); x.stroke(); });
      const pd = noShadow(mesh(new T.PlaneGeometry(1.02, 1.3), pt)); pd.position.set(0, .96, .028); g.add(pd);
      put(g, cyl(.14, .14, .04, pl(0xc8202e, { rough: .5 }), 16), [.36, .44, .04], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => blob(g, pl(shade(c[0], -.2)), [s * .5, 1.5, .06], [.1, .32, .08], [0, 0, s * .25]));
      blob(g, pl(c[0]), [0, 1.52, .06], [.3, .22, .06]);
      feet(c[0], .3); arms(c[0], .66, 1.0);
      const fs = flatS(0, 1.54, .12);
      eyes = face(g, fs, { er: .065, gap: .13, v: .02, mouth: 'w', mw: .05, by: .09, bx: .09 });
      blob(g, fixed(0x2a2230), [0, 1.46, .13], [.05, .035, .02]);
      const mo = fs(.13, .02); put(g, tor(.08, .012, L ? goldM() : fixed(0xd8b040)), [mo.p.x, mo.p.y, mo.p.z + .01]);
      if (rank >= .45) brows(g, fs, .13, .1);
      if (R1) hat(g, 'tophat', m.hc || [0x2a2a38, 0x3a6ad8], L, [0, 1.92, -.02], .6);
      if (R2) { const fc = pl(m.rc || 0x2a2a48, { rough: .75 }); [-1, 1].forEach(s => K.sq(g, fc, [s * .48, .66, .06], [.24, 1.0, .05], .4)); [.9, .7, .5].forEach(y => blob(g, AC, [-.36, y, .1], .03)); }
      head = [1.2, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'star') {
      // (ベンガルガー) the star square where no piece can be captured: a five-pointed star with the tiger's stripes, a white face,
      // round ears. R a jewelled necklace, SR a tiger-stripe sash and a gold armlet
      const sm = L ? goldM() : R2 ? BRASS() : pl(c[0], { rough: .5 }), sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .48 : 1.06; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
      const st = mesh(new T.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 3 }), sm); st.position.set(0, 1.08, -.13); g.add(st);
      if (!L) for (let q = 0; q < 5; q++) { const a = Math.PI / 2 + q * Math.PI * 2 / 5; [.62, .8].forEach(r => blob(g, fixed(0x2a2230), [Math.cos(a) * r, 1.08 + Math.sin(a) * r, .2], [.11, .028, .01], [0, 0, a + Math.PI / 2])); }
      blob(g, fixed(0xfff4e6, { rough: .6 }), [0, 1.06, .19], [.38, .3, .04]);
      [-1, 1].forEach(s => { blob(g, sm, [s * .3, 1.42, .05], [.1, .1, .08]); blob(g, pl(0xffc8b0), [s * .3, 1.42, .1], [.05, .05, .04]); });
      const fs = flatS(0, 1.1, .235);
      eyes = face(g, fs, { er: .075, gap: .16, v: .02, mouth: 'w', mw: .06, by: .1, bx: .1 });
      blob(g, pl(0xd86a6a), [0, 1.0, .24], [.05, .035, .02]);
      if (rank >= .6) brows(g, fs, .16, .14);
      if (R1) { hat(g, 'tiara', m.hc || [0xffd65a], L, [0, 1.98, .02], .82); [-1, 1].forEach(s => blob(g, gemM(0x46c8a0), [s * .3, 1.3, .14], [.04, .05, .03])); }
      if (R2) { const sa = pl(m.rc || 0x2a2a38, { rough: .8 }); K.sq(g, sa, [0, .9, .22], [1.5, .1, .04], .4, [0, 0, .55]); [-1, 1].forEach(s => put(g, tor(.07, .02, AC), [s * .86, 1.4, .1], [Math.PI / 2, 0, 0])); }
      head = [1.3, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'home') {
      // (イクサゾウ) the home in the middle — the four coloured triangles where the pieces finish, as a squat square tower; the war
      // elephant's ears, trunk and tusks. R a helmet and shield, SR a howdah canopy and armour
      const hm = L ? goldM() : R2 ? LAC(0x1a1414) : fixed(0xfbf6ea, { rough: .5 }); K.sq(g, hm, [0, .9, 0], [1.3, 1.3, 1.3], .25);
      const tri = K.decal('ldhome' + (L ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c0 = W / 2, col = i => L ? ['#e8b440', '#c8962a', '#ffd65a', '#a8701a'][i] : CL[i]; [[0, 0, W, 0], [W, 0, W, W], [W, W, 0, W], [0, W, 0, 0]].forEach(([a, b, cc, d], i) => { x.fillStyle = col(i); x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.lineTo(c0, c0); x.fill(); }); });
      const tf = noShadow(mesh(new T.PlaneGeometry(1.24, 1.24), tri)); tf.position.set(0, .9, .652); g.add(tf);
      const ttop = noShadow(mesh(new T.PlaneGeometry(1.24, 1.24), tri)); ttop.rotation.x = -Math.PI / 2; ttop.position.set(0, 1.552, 0); g.add(ttop);
      [-1, 1].forEach(s => blob(g, pl(c[0]), [s * .76, 1.06, .1], [.06, .38, .32], [0, s * .3, 0]));
      const tk = new T.Group(); [0, 1, 2, 3].forEach(i => blob(tk, pl(c[0]), [0, -i * .14, i * .03], [.13 - i * .015, .1, .12])); tk.position.set(0, 1.0, .76); g.add(tk);
      [-1, 1].forEach(s => put(g, cone(.05, .26, fixed(0xfff4dc), 10), [s * .22, .92, .78], [-1.2, 0, -s * .3]));
      [[-.4, .4], [.4, .4], [-.4, -.4], [.4, -.4]].forEach(([x0, z0]) => put(g, cyl(.15, .17, .3, pl(c[0]), 14), [x0, .15, z0]));
      blob(g, pl(c[0]), [0, 1.3, .62], [.42, .2, .06]);
      const fs = flatS(0, 1.32, .69);
      eyes = face(g, fs, { er: .07, gap: .18, v: .02, mouth: 'none', by: .06, bx: .1 });
      if (rank >= .7) brows(g, fs, .18, .12);
      if (R1) { hat(g, 'helmet', m.hc || [0xd83a4a, 0xffd65a], L, [0, 1.62, 0], .7); held = PROPS.shield ? PROPS.shield(c, L) : null; if (held) held.position.set(-.95, .7, .3); }
      if (R2) { const cn = pl(m.rc || 0xd83a4a, { rough: .7 }); [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].forEach(([x0, z0]) => put(g, cyl(.025, .025, .5, AC, 6), [x0, 1.82, z0])); const cp = put(g, cone(.82, .36, cn, 4), [0, 2.24, 0], [0, Math.PI / 4, 0]); }
      head = [1.4, .9, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'board') {
      // (アクバライオン, UR) the whole board — the courtyard of red and white squares where Akbar is said to have played pachisi with
      // living pieces: the cross board standing up, a lion's mane round it, the face over the home in the middle. R a turban with a
      // plume, SR a jewelled collar, SSR / UR gold, a cape and the stars
      const fm = L ? goldM() : R2 ? LAC(0x5a0a0a) : wood(0x8a5a34); K.sq(g, fm, [0, 1.16, -.02], [1.9, 1.9, .2], .15);
      ladder(g, tier, [0, 1.16, .085], 1.88, 1.88);
      const bt = noShadow(mesh(new T.PlaneGeometry(1.8, 1.8), boardTex(L))); bt.position.set(0, 1.16, .082); g.add(bt);
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; blob(g, pl(i % 2 ? 0xe8a040 : 0xd88030), [Math.sin(a) * 1.18, 1.16 + Math.cos(a) * 1.18, -.12], [.2, .24, .08], [0, 0, -a]); }
      [-1, 1].forEach(s => { blob(g, pl(0xe8a040), [s * 1.05, .6, .1], [.12, .2, .12], [0, 0, s * .5]); blob(g, pl(0xd88030), [s * .35, .07, .14], [.18, .08, .2]); });
      blob(g, pl(0xfff0d8), [0, 1.16, .1], [.26, .24, .05]);
      const fs = flatS(0, 1.18, .15);
      eyes = face(g, fs, { er: .06, gap: .1, v: .04, mouth: 'w', mw: .04, by: .07, bx: .07 });
      brows(g, fs, .1, .1);
      if (R1) hat(g, 'turban', m.hc || [0xfbfaf4, 0xffd65a], L, [0, 2.2, -.04], .74);
      if (R2) { put(g, tor(.4, .07, AC), [0, .42, .12], [Math.PI / 2 - .3, 0, 0]); blob(g, gemM(0x46c8a0), [0, .3, .3], [.08, .09, .04]); }
      if (L) capeOn(g, pl(m.cape || 0x2a8a4a));
      head = [1.4, .9, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'yard') {
      // ヤドリン (the rules guide): a starting yard — the coloured square with its four round nests, a pawn waiting in one of them;
      // the face on its front
      const ym = pl(0xd8283c, { rough: .5 }); K.sq(g, ym, [0, .55, 0], [1.3, 1.0, 1.3], .25); K.sq(g, fixed(0xffffff, { rough: .5 }), [0, 1.06, 0], [1.0, .04, 1.0], .25);
      [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]].forEach(([x0, z0], i) => { put(g, cyl(.16, .16, .03, ym, 24), [x0, 1.08, z0]); if (i < 3) pawn(g, 0xd8283c, false, .26, [x0, 1.1, z0]); });
      pawn(g, 0xd8283c, false, .34, [.75, 0, .5]);
      [-1, 1].forEach(s => blob(g, ym, [s * .74, .62, .1], [.1, .18, .1], [0, 0, s * .5]));
      const fs = flatS(0, .6, .652);
      eyes = face(g, fs, { er: .1, gap: .22, v: .04, mouth: 'open', mw: .08, by: .12, bx: .15 });
      head = [1.1, .8, .1]; top = [0, 1.8, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'board') blob(g, goldM(), k === 'home' ? [.45, .5, .67] : k === 'die' ? [.4, .6, .62] : [.36, .55, .2], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'board' ? 1.6 : 1.35);
    if (k !== 'yard') TU(g, tier, k === 'board' || k === 'home' || k === 'cloth' ? { y: 1.15, r: 1.3 } : { y: 1.1, r: 1.1 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('ludo', body);
  // ヤドリン: the rules course's guide (images/atlas/av/yadorin-1.webp — node tools/boss-render.js --id yadorin-1)
  AtlasBoss3D.guide('yadorin', 'ludo', { body: 'yard', c: [0xd8283c, 0xffffff, 0xffd65a] });
})();
