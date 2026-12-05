/* アトラモ（ボス）の体 — クロキノール（crokinole）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がクロキノールの別の要素そのもの —
     1 ログビバー＝木の駒を積んだ塔（丸太小屋のように）／2 カンジキピョン＝ゴムを巻いたペグ／3 メプルコン＝盤の外周の溝（リング）／
     4 ジャッジホー＝5・10・15点の得点圏の的／5 ムースケ＝盤の4分の1の扇（ペグが角）／6 ルーニー＝黒の駒（アビの白黒の模様）／
     7 ウェットラベア＝八角形の盤そのもの（1876年の盤、UR）。案内役ニジュッポ＝真ん中の20点の穴。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .5 }, o));
  const MAPLE = 0xf0d8a8, RED = 0xc8282e;
  // a crokinole disc lying flat (radius r): the turned edge and the shallow dish of its top
  const disc = (col, r = .14, L) => { const g = new T.Group(), m = L ? goldM() : wood(col); put(g, cyl(r, r, r * .55, m, 28), [0, 0, 0]); put(g, tor(r * .7, r * .06, fixed(shade(col, -.18))), [0, r * .28, 0], [Math.PI / 2, 0, 0]); return g; };
  // a peg with its rubber sleeve (height h)
  const peg = (h, L) => { const g = new T.Group(); put(g, cyl(.035, .035, h, L ? goldM() : wood(0xc8a070), 10), [0, h / 2, 0]); put(g, cyl(.05, .05, h * .5, fixed(0x1a1a1e, { rough: .7 }), 12), [0, h * .55, 0]); return g; };
  // the board's face (radius 1 → W): the 5 / 10 / 15 rings, the four quadrant lines, the 8 pegs round the 15 ring, the 20 hole
  const boardTex = (gold, oct) => K.decal('crboard' + (gold ? 'g' : '') + (oct ? 'o' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2;
    if (oct) { x.fillStyle = gold ? '#e8b440' : '#2a1a14'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; x.lineTo(c + Math.cos(a) * W * .5, c + Math.sin(a) * W * .5); } x.fill(); }
    x.fillStyle = '#1e4a2e'; x.beginPath(); x.arc(c, c, W * .44, 0, 7); x.fill();   // the ditch
    x.fillStyle = gold ? '#fff0c0' : '#f0d8a8'; x.beginPath(); x.arc(c, c, W * .38, 0, 7); x.fill();
    x.strokeStyle = 'rgba(160,110,60,.16)'; x.lineWidth = 1; for (let i = 0; i < W; i += 6) { x.beginPath(); x.moveTo(c - W * .38, i); x.lineTo(c + W * .38, i + 4); x.stroke(); }
    x.strokeStyle = '#2a1a10'; x.lineWidth = 2.5; [.38, .26, .14].forEach(k => { x.beginPath(); x.arc(c, c, W * k, 0, 7); x.stroke(); });
    [[1, 1], [1, -1]].forEach(([sx, sy]) => { x.beginPath(); x.moveTo(c - sx * W * .27 * .707, c - sy * W * .27 * .707); x.lineTo(c - sx * W * .38 * .707, c - sy * W * .38 * .707); x.moveTo(c + sx * W * .27 * .707, c + sy * W * .27 * .707); x.lineTo(c + sx * W * .38 * .707, c + sy * W * .38 * .707); x.stroke(); });
    x.fillStyle = '#c8282e'; x.beginPath(); x.arc(c, c, W * .035, 0, 7); x.fill(); x.fillStyle = '#140a06'; x.beginPath(); x.arc(c, c, W * .024, 0, 7); x.fill();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; x.fillStyle = '#1a1a1e'; x.beginPath(); x.arc(c + Math.cos(a) * W * .14, c + Math.sin(a) * W * .14, 4.5, 0, 7); x.fill(); } });
  const numTex = gold => K.decal('crnums' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = gold ? '#8a5a1a' : '#c8282e'; x.font = '900 26px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [['5', .38, [[0, 1], [-.8, .6], [.8, .6]]], ['10', .26, [[0, 1]]]].forEach(([t, k, P]) => { P.forEach(([u, v]) => x.fillText(t, W / 2 + u * W * (k - .055), W / 2 + v * W * (k - .055))); }); });
  // a red maple leaf (SR outfits)
  const leaf = (g, p, s, L, rz = 0) => { const sh = new T.Shape(); const P = [[0, 1], [.18, .6], [.5, .78], [.42, .4], [.78, .3], [.5, .08], [.6, -.18], [.18, -.06], [.06, -.5], [-.06, -.5], [-.18, -.06], [-.6, -.18], [-.5, .08], [-.78, .3], [-.42, .4], [-.5, .78], [-.18, .6]];
    P.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
    const o = mesh(new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false }), L ? goldM() : pl(RED)); o.scale.setScalar(s); o.position.set(...p); o.rotation.z = rz; g.add(o); return o; };

  const plaidM = (L, a = '#c8282e') => { const mm = K.decal('crplaid2' + a + (L ? 'g' : ''), 128, 128, (x, W) => { x.fillStyle = L ? '#e8b440' : a; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(20,20,24,.85)'; for (let i = 0; i < W; i += 32) { x.fillRect(i, 0, 14, W); x.fillRect(0, i, W, 14); } }); mm.transparent = false; mm.polygonOffset = false; return mm; };
  // SSR / UR: the halo's ornaments are gold maple leaves
  const MOTIF = (g, gm, p, a, i) => { const o = leaf(g, [p[0], p[1], p[2] + .06], .3, true, a - Math.PI / 2); o.material = gm; o.castShadow = false; };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  // SR / SSR: the board's rim upgraded — red lacquer studded with brass (SR), gold set with gems (SSR / UR)
  const rimUp = (g, tier, p, r, n = 16, rz = 0) => { if (tier < 2) return; const L = tier >= 3; put(g, tor(r, .085, L ? goldM() : LAC(0xb0101c)), p, [0, 0, rz]);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(g, L ? gemM([0xd8283c, 0x2a6ad8, 0x46c890][i % 3]) : BRASS(), [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + .07], L ? .05 : .04); } };
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    if (k === 'stack') {
      // (ログビバー) three crokinole discs stacked like a log cabin's logs (natural, red, natural): the dish of each top, the face
      // on the middle one; the beaver's flat tail, ears and teeth. R a cap, SR a red-checked lumberjack scarf
      const cols = [MAPLE, RED, MAPLE];
      cols.forEach((col, i) => { const m0 = L ? goldM() : R2 ? LAC(col === RED ? 0x9a0a14 : 0x5a2a14) : wood(col, { under: shade(col, -.12), uk: .3 }), dx = [0, .05, -.04][i]; put(g, cyl(.7, .72, .38, m0, 40), [dx, .24 + i * .46, 0]); put(g, tor(.69, .05, m0), [dx, .43 + i * .46, 0], [Math.PI / 2, 0, 0]); put(g, tor(.5, .02, fixed(shade(col, -.22))), [dx, .44 + i * .46, 0], [Math.PI / 2, 0, 0]); put(g, tor(.69, .05, m0), [dx, .05 + i * .46, 0], [Math.PI / 2, 0, 0]); });
      put(g, cyl(.56, .62, .06, wood(shade(MAPLE, -.08)), 40), [0, 1.42, 0]);
      const tl = new T.Group(); blob(tl, pl(0x6a4a30, { rough: .6 }), [0, 0, 0], [.32, .06, .5]); for (let i = 0; i < 4; i++) put(tl, tor(.2 - i * .02, .006, fixed(0x4a3020)), [0, .05, -.1 + i * .1], [Math.PI / 2, 0, 0]); tl.position.set(0, .14, -.9); tl.rotation.x = -.2; g.add(tl);
      [-1, 1].forEach(s => blob(g, pl(0x8a5a3a), [s * .44, 1.48, .04], [.12, .1, .08]));
      arms(0x8a5a3a, .8, .9); feet(0x8a5a3a, .3, .07);
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .74))); return { p: V3(Math.sin(a) * .735, .98 + v, Math.cos(a) * .735), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      eyes = face(g, fs, { er: .085, gap: .22, v: .08, mouth: 'none', by: .06, bx: .14 });
      K.sq(g, fixed(0xffffff), [-.04, .8, .74], [.07, .1, .03], .4); K.sq(g, fixed(0xffffff), [.04, .8, .74], [.07, .1, .03], .4); blob(g, fixed(0x3a2a20), [0, .87, .75], [.06, .03, .02]);
      if (R1) hat(g, 'cap', m.hc || [RED], L, [0, 1.48, -.02], .74, -.15);
      if (R2) { const pv = mesh(new T.CylinderGeometry(.745, .765, .4, 40, 1, true), plaidM(L)); pv.position.set(0, .24, 0); g.add(pv); [.62, .42].forEach(y0 => blob(g, fixed(0x1a1a1e), [0, y0 - .3, .77], .03)); }
      if (R2) { const sc = pl(m.sc || RED, { rough: .8 }); put(g, tor(.68, .09, sc), [0, .5, .06], [Math.PI / 2 - .12, 0, 0]); blob(g, sc, [.3, .3, .66], [.09, .2, .04], [0, 0, .3]); [0, 1, 2].forEach(i => blob(g, fixed(0x1a1a1e), [.3, .36 - i * .07, .7], [.06, .02, .01])); }
      head = [1.2, .8, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'peg') {
      // (カンジキピョン) a peg of the board in its black rubber sleeve, standing in a maple base; the rabbit's long ears on top and
      // the snowshoes (カンジキ) on its feet. R a toque, SR a red scarf with a maple leaf
      const pm = L ? goldM() : R2 ? BRASS() : wood(0xd8b080), rb = L ? gemM(0x1a1a2e) : fixed(0x1e1e24, { rough: .75 });
      put(g, cyl(.5, .58, .2, wood(MAPLE), 40), [0, .1, 0]);
      put(g, cyl(.32, .32, 1.6, pm, 32), [0, 1.0, 0]); blob(g, pm, [0, 1.8, 0], [.32, .14, .32]);
      put(g, cyl(.38, .38, .74, rb, 32), [0, 1.18, 0]); [.84, 1.52].forEach(y => put(g, tor(.38, .025, fixed(0x3a3a42)), [0, y, 0], [Math.PI / 2, 0, 0]));
      [-1, 1].forEach(s => { blob(g, pm, [s * .14, 2.18, -.04], [.09, .36, .07], [0, 0, -s * .12]); blob(g, pl(0xffc0d0), [s * .14, 2.18, .02], [.05, .26, .03], [0, 0, -s * .12]); });
      [-1, 1].forEach(s => { const sh = new T.Group(); put(sh, tor(.2, .02, wood(0x8a6a40)), [0, 0, 0], [Math.PI / 2, 0, 0]).scale.set(.7, 1.3, 1); for (let i = -1; i <= 1; i++) put(sh, cyl(.006, .006, .3, fixed(0xc8b890), 4), [i * .07, 0, 0], [Math.PI / 2, 0, 0]); sh.position.set(s * .44, .03, .32); g.add(sh); blob(g, pl(0xf4f0ea), [s * .44, .1, .3], [.12, .07, .14]); });
      arms(0xf4f0ea, .42, 1.2);
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .385))); return { p: V3(Math.sin(a) * .385, 1.24 + v, Math.cos(a) * .385), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      const skin = fixed(0xfaf6f0, { rough: .6 }); blob(g, skin, [0, 1.24, .26], [.3, .26, .14]);
      const fsk = ell(V3(0, 1.24, .26), [.3, .26, .14]);
      eyes = face(g, fsk, { er: .065, gap: .13, v: .03, mouth: 'w', mw: .06, by: .1, bx: .09 });
      if (R1) { const tq = new T.Group(); put(tq, cyl(.36, .34, .22, pl(m.hc ? m.hc[0] : RED), 28), [0, .11, 0]); put(tq, tor(.36, .06, pl(0xffffff)), [0, 0, 0], [Math.PI / 2, 0, 0]); blob(tq, pl(0xffffff), [0, .3, 0], .09); tq.position.set(0, 1.86, 0); g.add(tq); held = disc(MAPLE, .16, L); held.rotation.x = 1.2; held.position.set(-.6, 1.0, .3); }
      if (R2) [-1, 1].forEach((s2, j) => { const sc2 = pl(RED, { rough: .8 }); K.sq(g, sc2, [.12 + j * .14, 1.22 - j * .04, .42], [.14, .5 - j * .08, .04], .3, [0, 0, .12 + j * .1]); [0, 1].forEach(q => K.sq(g, fixed(0xffffff, { rough: .8 }), [.12 + j * .14 - q * .01, 1.08 + q * .12 - j * .04, .445], [.145, .035, .02], .1, [0, 0, .12 + j * .1])); });
      if (R2) { const sc = pl(RED, { rough: .8 }); put(g, tor(.4, .08, sc), [0, 1.56, .02], [Math.PI / 2, 0, 0]); blob(g, sc, [.22, 1.36, .36], [.08, .2, .04], [0, 0, .3]); leaf(g, [-.2, 1.5, .44], .13, L); }
      head = [1.1, .8, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'ditch') {
      // (メプルコン) the ditch round the board: a padded green ring standing up, the fox's face on a maple disc caught in it, the
      // ears on top of the ring, a bushy tail. R a cap, SR a scarf and a ring of maple leaves
      const dm = L ? goldM() : R2 ? LAC(0x0e3a22) : fixed(0x1e5a34, { rough: .9 }), rim = R2 ? BRASS() : wood(0x6a3a20);
      put(g, tor(.68, .2, dm), [0, 1.1, -.04]); put(g, tor(.9, .06, rim), [0, 1.1, -.04]);
      put(g, cyl(.48, .48, .12, wood(0xe8742a, { under: 0xc85a1a, uk: .3 }), 40), [0, 1.1, 0], [Math.PI / 2, 0, 0]);
      blob(g, wood(0xfff4e6), [0, .96, .07], [.26, .18, .04]);
      [-1, 1].forEach(s => { put(g, cone(.16, .32, pl(0xe8742a), 4), [s * .4, 1.98, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .5]); put(g, cone(.08, .18, pl(0x3a2a20), 4), [s * .4, 2.0, .02], [0, Math.PI / 4, -s * .3], [1, 1, .3]); });
      const tl = new T.Group(); blob(tl, pl(0xe8742a), [0, 0, 0], [.2, .45, .2]); blob(tl, pl(0xfff4e6), [0, .4, 0], [.14, .16, .14]); tl.position.set(.7, .5, -.5); tl.rotation.z = -.8; g.add(tl);
      [0, 1].forEach(i => { const d = disc(i ? 0x1a1a1e : MAPLE, .1, L); d.position.set(i ? .55 : -.6, .55 + i * .9, .14); d.rotation.set(1.3, 0, i ? -.8 : .7); g.add(d); });
      feet(0x3a2a20, .3);
      const fs = flatS(0, 1.12, .066);
      eyes = face(g, fs, { er: .075, gap: .17, v: .04, mouth: 'w', mw: .07, my: .2, by: .1, bx: .11 });
      blob(g, fixed(0x2a1a14), [0, 1.0, .1], [.04, .03, .02]);
      if (rank >= .3) brows(g, fs, .17, .15);
      if (R1) hat(g, 'cap', m.hc || [RED], L, [0, 1.94, -.04], .95, -.1);
      if (R2) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2; leaf(g, [Math.cos(a) * .92, 1.1 + Math.sin(a) * .92, .14], .2, L, a); }
      head = [1.2, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'target') {
      // (ジャッジホー) the scoring zones as a round target standing up — the 5 / 10 / 15 rings with their numbers, the quadrant
      // lines, the 20 hole for the owl's beak. A referee's whistle at R with spectacles, the striped referee's shirt at SR
      const bm = L ? goldM() : R2 ? LAC(0x5a2a14) : wood(MAPLE);
      put(g, cyl(.9, .9, .2, bm, 56), [0, 1.12, -.02], [Math.PI / 2, 0, 0]); rimUp(g, tier, [0, 1.12, .06], .92); put(g, tor(.9, .04, wood(0x6a3a20)), [0, 1.12, .08]);
      const bt = noShadow(mesh(new T.CircleGeometry(.88, 56), boardTex(L))); bt.position.set(0, 1.12, .082); bt.scale.setScalar(1.2); g.add(bt);
      const nt = noShadow(mesh(new T.PlaneGeometry(2.1, 2.1), numTex(L))); nt.position.set(0, 1.12, .084); g.add(nt);   // (5 and 10 only: the face sits in the 15 ring)
      [-1, 1].forEach(s => put(g, cone(.1, .3, pl(0x5a5a62), 10), [s * .36, 2.02, 0], [0, 0, -s * .3]));
      blob(g, pl(0xffb040, { rough: .4 }), [0, 1.08, .12], [.05, .06, .04]);
      arms(0x5a5a62, .92, .9); feet(0x5a5a62, .32);
      put(g, cyl(.06, .08, .2, wood(0x6a3a20), 10), [0, .14, 0]);
      blob(g, fixed(0xf6ead2, { rough: .7 }), [0, 1.2, .1], [.52, .36, .02]);
      const fs = flatS(0, 1.12, .125);
      eyes = face(g, fs, { er: .085, gap: .2, v: .18, mouth: 'none', by: .06, bx: .13 });
      brows(g, fs, .2, .32);
      if (R1) { held = new T.Group(); K.sq(held, L ? goldM() : fixed(0xc8ced8, { rough: .25 }), [0, 0, 0], [.18, .1, .1], .4); put(held, cyl(.006, .006, .3, fixed(RED), 4), [-.1, .12, 0], [0, 0, .6]); held.position.set(-1.0, .9, .3); [-1, 1].forEach(s => put(g, tor(.13, .02, L ? goldM() : fixed(0x2a2a30)), [s * .2, 1.3, .14])); hat(g, 'cap', [0x1a1a1e], L, [0, 1.98, -.02], .8, -.15); }
      if (R2) { const st = K.decal('crref', 128, 128, (x, W) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#1a1a1e' : '#f8f8f4'; x.fillRect(i * W / 8, 0, W / 8, W); } }); const sh = mesh(new T.CylinderGeometry(.42, .5, .5, 32, 1, true), Object.assign(st, { side: T.DoubleSide })); sh.position.set(0, .3, 0); g.add(sh); blob(g, pl(0x1a1a1e), [0, .56, .3], [.12, .05, .04]); }
      head = [1.3, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'quarter') {
      // (ムースケ) a quarter of the board: the fan from the 20 hole out to the ditch with its zone arcs, point down, the pegs of the
      // 15 ring standing up along its top as the moose's antlers. R a toque, SR a red-and-black plaid vest
      const bm = L ? goldM() : R2 ? LAC(0x5a2a14) : wood(MAPLE), sh = new T.Shape(), R0 = 1.42;
      sh.moveTo(0, 0); for (let i = 0; i <= 24; i++) { const a = Math.PI / 4 + i / 24 * Math.PI / 2; sh.lineTo(Math.cos(a) * R0, Math.sin(a) * R0); } sh.closePath();
      const q = mesh(new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 20 }), bm); q.position.set(0, .2, -.15); g.add(q);
      [.42, .78].forEach((r, i) => { const t = put(g, tor(r, .01, fixed(0x8a6040), Math.PI / 2), [0, .2, .195], [0, 0, Math.PI / 4]); noShadow(t); });
      put(g, tor(R0 - .1, .07, fixed(0x1e5a34, { rough: .9 }), Math.PI / 2), [0, .2, .17], [0, 0, Math.PI / 4]);
      blob(g, fixed(RED), [0, .34, .19], [.07, .07, .01]); blob(g, fixed(0x140a06), [0, .34, .2], [.045, .045, .01]);
      [-.3, -.16, 0, .16, .3].forEach((x0, i) => { const p = peg(.34 + (i === 2 ? .08 : 0), L); p.position.set(x0 * 1.9, 1.3 + Math.cos(x0 * 2.2) * .16, 0); p.rotation.z = -x0 * 1.6; g.add(p); });
      [-1, 1].forEach(s => { blob(g, pl(0x6a4a30), [s * .7, .68, .08], [.1, .18, .1], [0, 0, s * .6]); blob(g, pl(0x3a2a1a), [s * .18, .06, .1], [.14, .07, .17]); });
      put(g, cyl(.08, .06, .16, pl(0x3a2a1a), 10), [0, .14, 0]);
      blob(g, pl(0x8a6a4a), [0, 1.02, .2], [.18, .11, .06]); [-1, 1].forEach(s => blob(g, fixed(0x2a1a14), [s * .06, 1.04, .25], [.02, .025, .01]));
      const fs = flatS(0, 1.2, .196);
      eyes = face(g, fs, { er: .08, gap: .2, v: .0, mouth: 'none', by: .06, bx: .13 });
      if (rank >= .55) brows(g, fs, .2, .14);
      if (R1) { held = disc(MAPLE, .16, L); held.rotation.x = 1.2; held.position.set(-.86, .8, .3); const tq = new T.Group(); put(tq, cyl(.3, .28, .2, pl(0x2a6ad8), 28), [0, .1, 0]); put(tq, tor(.3, .05, pl(0xffffff)), [0, 0, 0], [Math.PI / 2, 0, 0]); blob(tq, pl(0xffffff), [0, .28, 0], .08); tq.position.set(0, 1.62, -.05); g.add(tq); }
      if (R2) { const pd = K.decal('crplaid', 128, 128, (x, W) => { x.fillStyle = '#c8282e'; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(20,20,24,.85)'; for (let i = 0; i < W; i += 32) { x.fillRect(i, 0, 14, W); x.fillRect(0, i, W, 14); } });
        [-1, 1].forEach(s => { const v = mesh(new T.PlaneGeometry(.5, .66), pd); v.position.set(s * .3, .58, .17); v.rotation.z = s * .5; noShadow(v); g.add(v); }); }
      head = [1.3, .8, .1]; top = [0, 1.8, 0, 0];
    } else if (k === 'black') {
      // (ルーニー) a black disc on its edge, painted with the loon's white checks and necklace: the bird's head, beak and red eyes
      // above, a little wing; R a loonie coin in the wing, SR a necklace of white beads
      const dm = L ? goldM() : R2 ? LAC(0x0a0a10) : wood(0x1a1a1e, { under: 0x2a2a30, uk: .3 });
      put(g, cyl(.72, .72, .46, dm, 44), [0, .9, 0], [Math.PI / 2, 0, 0]); rimUp(g, tier, [0, .9, .2], .74); put(g, tor(.5, .03, fixed(0x3a3a42)), [0, .9, .232]);
      const ck = K.decal('crloon', 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#f4f4f0'; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { if ((i + j) % 2) continue; const u = W * (.14 + i * .09), v = W * (.5 + j * .07); if (Math.hypot(u - W / 2, v - W / 2) > W * .44) continue; x.fillRect(u - 5, v - 4, 10, 8); } });
      const cd = noShadow(mesh(new T.CircleGeometry(.7, 44), ck)); cd.position.set(0, .9, .233); g.add(cd);
      const hm = pl(0x1a1a1e); blob(g, hm, [0, 1.82, 0], [.36, .34, .32]); for (let i = 0; i < 9; i++) { const a = Math.PI * (.15 + i / 8 * .7); blob(g, fixed(0xf4f4f0), [Math.cos(a) * .36, 1.58 - Math.sin(a) * .02 + .02, .1 + Math.sin(a) * .22], [.04, .03, .02]); }
      put(g, cone(.06, .3, fixed(0x2a2a30, { rough: .3 }), 12), [0, 1.78, .46], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => blob(g, pl(0x1a1a1e), [s * .74, .92, -.04], [.08, .26, .18], [0, 0, s * .4])); feet(0x2a2a30, .3);
      const fsh = ell(V3(0, 1.82, 0), [.36, .34, .32]);
      eyes = face(g, fsh, { er: .07, gap: .17, v: .06, mouth: 'none', by: .06, bx: .12 });
      [-1, 1].forEach(s => { const p = fsh(s * .17, .06); put(g, tor(.07, .012, fixed(0xd82828)), [p.p.x, p.p.y, p.p.z + .01]); });
      if (rank >= .8) brows(g, fsh, .17, .18);
      if (R1) hat(g, 'crown', [0xffd65a], L, [0, 1.98, -.02], .9);
      if (R1) { held = new T.Group(); const cn = put(held, cyl(.16, .16, .03, L ? goldM() : fixed(0xd8b040, { rough: .3, sheen: 0xffffff, sheenK: .3 }), 11), [0, 0, 0], [Math.PI / 2, 0, 0]); held.position.set(-.86, .66, .3); }
      if (R2) { K.sq(g, pl(0x2a4ad8, { rough: .6 }), [0, .78, .5], [1.2, .18, .05], .3, [0, 0, .6]); blob(g, goldM(), [.25, .95, .55], [.1, .1, .03]); }
      if (R2) for (let i = 0; i < 13; i++) { const a = Math.PI * (.12 + i / 12 * .76); blob(g, L ? goldM() : fixed(0xfaf8f2, { rough: .2 }), [Math.cos(a) * .5, 1.42 - Math.sin(a) * .06, .3 + Math.sin(a) * .06], .045); }
      head = [1.1, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'octagon') {
      // (ウェットラベア, UR) the octagonal board itself — the oldest known one was made in 1876 in Ontario: the dark octagon, the
      // green ditch, the maple field with its rings, pegs and 20 hole, on legs; the bear's round ears, the long white beard of
      // its maker at R with a top hat, SR the cape, SSR / UR gold and stars
      const om = L ? goldM() : R2 ? LAC(0x2a0a06) : wood(0x3a2014, { under: 0x5a3020, uk: .3 }), oc = cyl(1.0, 1.0, .2, om, 8); oc.rotation.set(Math.PI / 2, Math.PI / 8, 0); oc.position.set(0, 1.18, -.02); g.add(oc); rimUp(g, tier, [0, 1.18, .08], .95, 16);
      const bt = noShadow(mesh(new T.PlaneGeometry(2.0, 2.0), boardTex(L, true))); bt.position.set(0, 1.18, .082); bt.rotation.z = Math.PI / 8; g.add(bt);
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4, p = peg(.08, L); p.rotation.x = Math.PI / 2; p.position.set(Math.cos(a) * .28, 1.18 + Math.sin(a) * .28, .08); g.add(p); }
      [-1, 1].forEach(s => { blob(g, pl(0x7a5a3a), [s * .64, 2.08, -.04], [.18, .18, .1]); blob(g, pl(0xf0dcc0), [s * .64, 2.08, .02], [.1, .1, .04]); put(g, cyl(.05, .04, .5, om, 10), [s * .5, .25, 0], [0, 0, s * .12]); });
      const fs = flatS(0, 1.18, .086);
      blob(g, pl(0xf0dcc0), [0, 1.08, .1], [.14, .08, .04]); blob(g, fixed(0x3a2a20), [0, 1.12, .14], [.05, .035, .02]);
      eyes = face(g, fs, { er: .08, gap: .2, v: .14, mouth: 'none', by: .05, bx: .13 });
      brows(g, fs, .2, .28);
      if (R1) { hat(g, 'tophat', m.hc || [0x2a2a38, RED], L, [0, 2.16, -.04], .66); const bd = pl(m.bc || 0xe8e0d8, { rough: .9 }); blob(g, bd, [0, .86, .14], [.22, .26, .06]); held = new T.Group(); put(held, cyl(.025, .025, .5, wood(0x8a6a40), 8), [0, 0, 0]); K.sq(held, L ? goldM() : fixed(0x6a6e78, { rough: .3 }), [0, .27, 0], [.24, .1, .1], .4); held.position.set(-1.1, .9, .3); held.rotation.z = .4; }
      if (R2) { leaf(g, [.6, .5, .14], .14, L); K.sq(g, pl(RED, { rough: .6 }), [0, .62, .2], [1.6, .2, .05], .3, [0, 0, .45]); blob(g, goldM(), [.38, .82, .24], [.12, .12, .03]); blob(g, gemM(0x2a6ad8), [.38, .82, .27], .05); }
      if (L) { const n0 = 0; }
      head = [1.4, .9, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'twenty') {
      // ニジュッポ (the rules guide): the 20 hole in the middle of the board — a round maple boss with the red-rimmed hole on top,
      // a disc just dropping in, the rings of the board round its foot; the face on its front
      const bm = wood(MAPLE, { under: 0xd8b880, uk: .3 });
      put(g, cyl(1.0, 1.06, .16, wood(MAPLE), 48), [0, .08, 0]); [.62, .86].forEach(r => put(g, tor(r, .012, fixed(0x2a1a10)), [0, .165, 0], [Math.PI / 2, 0, 0]));
      put(g, cyl(.56, .6, 1.0, bm, 40), [0, .66, 0]); put(g, tor(.56, .05, fixed(RED)), [0, 1.16, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.3, .26, .06, fixed(0x140a06), 32), [0, 1.15, 0]);
      const d = disc(MAPLE, .22, false); d.position.set(.05, 1.42, 0); d.rotation.set(.3, 0, .2); g.add(d);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, p = peg(.22, false); p.position.set(Math.cos(a) * .82, .16, Math.sin(a) * .82); g.add(p); }
      arms(MAPLE, .64, .7);
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .58))); return { p: V3(Math.sin(a) * .585, .7 + v, Math.cos(a) * .585), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      eyes = face(g, fs, { er: .1, gap: .2, v: .06, mouth: 'open', mw: .08, by: .12, bx: .14 });
      const nm = K.decal('cr20', 128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#c8282e'; x.font = '900 44px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('20', W / 2, H / 2 + 2); });
      const nd = K.hugDecal(fs, 0, -.32, .32, .16, nm, .005); K.stick(g, nd.m, nd.s, nd.lift);
      head = [1.1, .8, .1]; top = [0, 1.8, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'octagon') blob(g, goldM(), k === 'target' ? [.5, .6, .12] : k === 'quarter' ? [.4, .5, .17] : [.4, .7, .4], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'octagon' ? 1.55 : 1.35);
    if (k !== 'twenty') TU(g, tier, k === 'octagon' || k === 'ditch' || k === 'target' ? { y: 1.15, r: 1.2 } : { y: 1.05, r: 1.05 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('crokinole', body);
  // ニジュッポ: the rules course's guide (images/atlas/av/nijuppo-1.webp — node tools/boss-render.js --id nijuppo-1)
  AtlasBoss3D.guide('nijuppo', 'crokinole', { body: 'twenty', c: [0xf0d8a8, 0xffffff, 0xc8282e] });
})();
