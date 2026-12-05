/* アトラモ（ボス）の体 — チャトラジ（chaturaji）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：名前は 12-04 にユーザーが承認した5体のまま、体をチャトラジの道具に —
     パサカリス＝4面の長いサイコロ（パーシャカ）/ マユラン＝孔雀の舳先の舟の駒（ルールの案内役も）/ アシュヴァリエ＝旋盤で挽いた馬の駒 /
     ビルニクロウ＝アル＝ビールーニーの写本（開いたページが翼）/ ジャンボラジャ（UR）＝象の駒（ハウダーの天蓋）と王の傘蓋（チャトラ）。
   駒は大百科の駒（atlas/models/chaturaji.js）と同じ「旋盤の胴」。Lv で白檀 → ラック塗り → ビドリ（黒地に銀象嵌）→ 金。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  // the wood of the tier: N sandalwood, R red lac, SR bidri (black with silver), SSR / UR gold; the bands of the turned body
  const WOOD = t => t >= 2 ? fixed(0x26262e, { rough: .35 }) : t === 1 ? pl(0xc0301f, { rough: .4 }) : pl(0xd8b07a, { rough: .55 });
  const BAND = t => t >= 3 ? goldM() : t === 2 ? fixed(0xdfe4ec, { rough: .25 }) : t === 1 ? pl(0xe0ac22, { rough: .4 }) : pl(0x9a6a3a, { rough: .55 });
  // a turned base (stacked rings like the pieces): bottom disc, a bead, a waist; returns its top y
  const turned = (g, t, r = .6, h = .5) => { const w = WOOD(t), b = BAND(t);
    put(g, cyl(r, r * 1.04, .12, w, 40), [0, .06, 0]); put(g, tor(r * .98, .035, b), [0, .12, 0], [Math.PI / 2, 0, 0]);
    put(g, cyl(r * .78, r * .92, h * .36, w, 40), [0, .12 + h * .18, 0]); put(g, tor(r * .8, .03, b), [0, .12 + h * .36, 0], [Math.PI / 2, 0, 0]);
    put(g, cyl(r * .62, r * .74, h * .3, w, 40), [0, .12 + h * .51, 0]); put(g, tor(r * .66, .028, b), [0, .12 + h * .66, 0], [Math.PI / 2, 0, 0]);
    if (t >= 2) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, gm = t >= 3 && i % 4 === 0 ? gemM(i % 8 ? 0x46c8a0 : 0xd8283c) : b; blob(g, gm, [Math.sin(a) * r * .86, .3, Math.cos(a) * r * .86], i % 2 ? [.03, .03, .02] : [.045, .07, .02], [0, a, 0]); }   // SR bidri's silver vine; SSR the same vine in gold (koftgari) set with rubies and emeralds
    return .12 + h * .66; };

  /* パサカリス (Lv.1–3): the long die (pāśaka) — a bone bar with four long faces of 2·3·4·5 pips (no 1 or 6), the squirrel's ears and
     bushy tail; it lies awake in a small dice bowl at R. R a turban, SR a gold-thread sash (zari), SSR gold pips */
  const pipTex = (n, gold) => K.decal('cj-pip' + n + (gold ? 'g' : ''), 96, 320, (x, W, H) => { x.clearRect(0, 0, W, H);
    const pos = { 2: [.3, .7], 3: [.2, .5, .8], 4: [.14, .38, .62, .86], 5: [.12, .31, .5, .69, .88] }[n];
    pos.forEach(v => { x.fillStyle = gold ? '#a86a10' : '#3a2a20'; x.beginPath(); x.arc(W / 2, H * v, W * .2, 0, 7); x.fill(); x.fillStyle = gold ? '#ffd65a' : '#c0301f'; x.beginPath(); x.arc(W / 2, H * v, W * .09, 0, 7); x.fill(); }); });
  function pasaka(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), bone = pl(0xf2e6cc, { under: 0xd8c8a8, uk: .4, rough: .55 }), fur = pl(0x9a7a5a), cream = pl(0xf4e6d0);
    const W = .78, H = 1.9, cy = 1.06; K.sq(g, bone, [0, cy, 0], [W, H, W], .22);
    // pips on the visible faces: 4 at the front below the face, 2 on the left, 3 on the right, 5 at the back
    const fz = W / 2 + .003; [[4, [0, cy - .44, fz], [0, 0, 0], 1.0], [3, [W / 2 + .003, cy, 0], [0, Math.PI / 2, 0], 1.6], [2, [-W / 2 - .003, cy, 0], [0, -Math.PI / 2, 0], 1.6]].forEach(([n, p, r, h]) => { const d = noShadow(mesh(new T.PlaneGeometry(.26, .86 * h * .6), pipTex(n, false))); d.position.set(...p); d.rotation.set(...r); g.add(d); });
    [cy + H / 2 - .02, cy - H / 2 + .02].forEach(y => put(g, mesh(new T.BoxGeometry(W * .9, .04, W * .9), pl(0xd8c8a8)), [0, y, 0]));
    // the squirrel: ears, little paws, feet and the big tail curling up behind
    [-1, 1].forEach(s => { const e = put(g, cone(.13, .3, fur, 12), [s * .26, cy + H / 2 + .1, -.02], [0, 0, -s * .25]); blob(g, pl(0xffb6cc), [s * .26, cy + H / 2 + .08, .06], [.06, .1, .02]);
      blob(g, fur, [s * .48, cy - .1, .12], [.1, .18, .1], [0, 0, s * .5]); blob(g, fur, [s * .22, .06, .16], [.15, .07, .18]); });
    const tl = new T.Group(); blob(tl, fur, [0, .5, 0], [.32, .62, .3], [-.25, 0, 0]); blob(tl, cream, [0, 1.0, .08], [.2, .22, .2]); tl.position.set(-.42, .3, -.5); tl.rotation.z = .35; g.add(tl);
    const surf = flatS(0, cy + .42, fz + .004);
    const eyes = face(g, surf, { er: .12, gap: .2, v: 0, eyes: 'bead', mouth: 'w', mw: .08, my: .19, by: .12, bx: .12 });
    blob(g, fixed(INK), [0, cy + .32, fz + .02], [.04, .03, .02]);
    if (R1) hat(g, 'turban', [0xe0ac22, 0xc0301f], L, [0, cy + H / 2 + .02, -.02], .66);
    if (R2) { const z = pl(0xe0ac22, { rough: .35 }); const sh = put(g, mesh(new T.BoxGeometry(W + .1, .14, W + .1), z), [0, cy - .06, 0], [0, 0, -.35]); blob(g, pl(0xc0301f), [W / 2 + .06, cy - .24, .3], [.06, .16, .04], [0, 0, .3]); blob(g, pl(0xc0301f), [W / 2 + .1, cy - .26, .2], [.06, .14, .04], [0, 0, -.2]); }
    if (L) { const gm = goldM(); [1, -1].forEach(k => put(g, mesh(new T.BoxGeometry(W + .06, .12, W + .06), gm), [0, cy + k * (H / 2 - .02), 0])); [cy + H / 2 - .06, cy - H / 2 + .06].forEach(y => { [[0, W / 2 + .01, W + .04, .06, .02], [0, -W / 2 - .01, W + .04, .06, .02]].forEach(([x0, z0, a, b, c]) => put(g, mesh(new T.BoxGeometry(a, b, c), gm), [x0, y, z0])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.02, .06, W + .04), gm), [s * (W / 2 + .01), y, 0])); }); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, c], i) => blob(g, gemM([0xff3d6e, 0x46c8a0][i % 2]), [a * W / 2, cy + H / 2 - .06, c * W / 2], .05)); stars(g, cy + H / 2 + .3, 1.2); }   // SSR: an ivory die banded in gold, gems at the corners
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, cy + H / 2 + (R1 ? .5 : .3), 0, 0];
    return alive(g, eyes);
  }

  /* マユラン (Lv.4–6, and the rules' guide): the boat (nauka) piece — a hull on a turned foot, its prow a peacock (the face on the peacock's
     head), the tail fanned at the stern with eye-spots. R a roofed canopy (the boat's chhatri) over the deck, SR a sail of patterned cloth
     and bells, SSR gold */
  function boat(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), blue = pl(0x1d5fb8), teal = pl(0x2f9e7a), gold = goldM();
    const y0 = turned(g, Math.min(tier, 3), .52, .42);
    // the hull: a long rounded boat (across the body), lac stripes on its side
    const hull = WOOD(tier === 0 ? 0 : tier), hy = y0 + .2; K.sq(g, hull, [0, hy, 0], [1.5, .34, .62], .45);
    [.06, -.06].forEach(d => put(g, mesh(new T.BoxGeometry(1.42, .03, .64), BAND(tier)), [0, hy + d, 0]));
    blob(g, hull, [-.72, hy + .12, 0], [.12, .14, .26]);   // the stern
    // the peacock prow: a long neck curving up from the front of the hull to the head with the face
    const cv = new T.CatmullRomCurve3([V3(.55, hy + .1, .05), V3(.62, hy + .5, .1), V3(.5, hy + .9, .14), V3(.36, hy + 1.18, .16)]); g.add(mesh(new T.TubeGeometry(cv, 24, .12, 14, false), blue));
    const hc = V3(.32, hy + 1.32, .2), HR = [.32, .3, .3]; blob(g, blue, [hc.x, hc.y, hc.z], HR);
    put(g, cone(.05, .14, pl(0xe0ac22), 10), [.32, hy + 1.28, .52], [Math.PI / 2, 0, 0]);
    [-.2, 0, .2].forEach(a => { put(g, cyl(.01, .01, .2, teal, 6), [.32 + Math.sin(a) * .08, hy + 1.68, .16], [0, 0, -a]); blob(g, gold, [.32 + Math.sin(a) * .12, hy + 1.79, .16], .035); });
    const eyes = face(g, ell(hc, HR), { er: .07, gap: .13, v: .04, mouth: 'none', by: .08, bx: .1 });
    // the tail: a fan of eyed feathers at the stern
    for (let i = 0; i < 9; i++) { const a = -1.15 + i * (2.3 / 8), len = .9; const f = new T.Group(); blob(f, teal, [0, len / 2, 0], [.09, len / 2, .03]);
      blob(f, gold, [0, len * .9, .02], [.07, .08, .02]); blob(f, pl(0x1d3a8a), [0, len * .9, .035], [.04, .05, .01]); f.position.set(-.7, hy + .1, -.12); f.rotation.set(-.35, 0, a); g.add(f); }
    if (R1) { const cm = pl(0xe0ac22, { rough: .4 }); [-1, 1].forEach(s => [-1, 1].forEach(k => put(g, cyl(.02, .02, .52, cm, 8), [-.2 + s * .22, hy + .42, k * .18])));
      put(g, cone(.42, .3, pl(0xc0301f, { rough: .5 }), 8), [-.2, hy + .82, 0]); blob(g, cm, [-.2, hy + 1.0, 0], .05); }
    if (R2) { const sail = new T.Group(); put(sail, cyl(.02, .02, 1.1, pl(0x8a5a38), 8), [0, .55, 0]);
      const cl = noShadow(mesh(new T.PlaneGeometry(.6, .7), K.decal('cj-sail', 128, 150, (x, W2, H2) => { x.clearRect(0, 0, W2, H2); x.fillStyle = '#f4e6cc'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#c0301f'; for (let i = 0; i < 4; i++) x.fillRect(0, i * H2 / 4 + 6, W2, 8);
        x.fillStyle = '#2f9e7a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(20 + j * 44, 24 + i * 37, 7, 0, 7); x.fill(); } })));
      cl.material.side = T.DoubleSide; cl.position.set(.32, .7, 0); sail.add(cl); sail.position.set(-.45, hy + .1, -.05); g.add(sail);
      [-.4, .1, .5].forEach(x0 => blob(g, gold, [x0, hy - .14, .32], .04)); }
    if (L) { [-.4, .1, .5].forEach((x0, i) => blob(g, gemM([0xff3d6e, 0x46c8a0, 0x4a8aff][i]), [x0, hy, .33], .055)); stars(g, hy + 1.6, 1.3); }
    let lift = 0;
    if (sp.m.board) {   // the rules' guide: マユラン sails on the chaturaji board itself (8×8, the four armies' colours in the corners)
      lift = .26; g.children.forEach(ch => { ch.position.y += lift; });
      const bt = noShadow(mesh(new T.PlaneGeometry(2.0, 2.0), K.decal('cj-board', 192, 192, (x, W2) => { const c = W2 / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#e8d4a8' : '#f6ead0'; x.fillRect(i * c, j * c, c, c); }
        [['#c0301f', 0, 0], ['#2f9e7a', 6, 0], ['#e0ac22', 6, 6], ['#1d1d22', 0, 6]].forEach(([col, i0, j0]) => { x.fillStyle = col; x.globalAlpha = .55; x.fillRect(i0 * c, j0 * c, 2 * c, 2 * c); x.globalAlpha = 1; }); x.strokeStyle = '#8a5a38'; x.lineWidth = 3; x.strokeRect(1, 1, W2 - 2, W2 - 2); })));
      bt.rotation.x = -Math.PI / 2; bt.position.set(0, lift + .002, 0); g.add(bt); K.sq(g, pl(0x8a5a38, { rough: .5 }), [0, lift / 2, 0], [2.08, lift, 2.08], .1);
      [[-.75, -.75, 0xc0301f], [.75, -.75, 0x2f9e7a], [.75, .75, 0xe0ac22], [-.75, .75, 0x1d1d22]].forEach(([x0, z0, col]) => { put(g, cyl(.09, .11, .16, pl(col, { rough: .4 }), 16), [x0, lift + .08, z0]); blob(g, pl(col, { rough: .4 }), [x0, lift + .2, z0], .07); });
    }
    g.userData.head = [1.1, .7 + lift, .1]; g.userData.top = [.3, hy + 1.85 + lift, .1, 0];
    return alive(g, eyes);
  }

  /* アシュヴァリエ (Lv.7–9): chaturanga's horse (ashva) piece — a turned body with the horse's neck and head on top, a mane in the band
     colour, the face on the horse's head. R a knight's helmet, SR the red caparison with a fringe and a lance, SSR gold */
  function horse(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), w = WOOD(Math.min(tier, 3)), b = BAND(Math.min(tier, 3));
    const y0 = turned(g, Math.min(tier, 3), .58, .52);
    if (R2) { const cp = pl(0xc0301f, { rough: .6 }); put(g, cyl(.5, .62, .4, cp, 40, true), [0, y0 - .02, 0]); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; blob(g, pl(0xe0ac22), [Math.sin(a) * .6, y0 - .24, Math.cos(a) * .6], [.03, .06, .03]); } }
    // the chest and the neck rising, the head turned toward us
    blob(g, w, [0, y0 + .26, 0], [.46, .36, .42]);
    const cv = new T.CatmullRomCurve3([V3(0, y0 + .3, -.06), V3(0, y0 + .7, -.02), V3(0, y0 + 1.0, .04)]); g.add(mesh(new T.TubeGeometry(cv, 16, .26, 18, false), w));
    const hc = V3(0, y0 + 1.16, .1), HR = [.36, .36, .38]; blob(g, w, [hc.x, hc.y, hc.z], HR);
    K.sq(g, w, [0, y0 + 1.02, .4], [.38, .32, .4], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .08, y0 + 1.04, .6], [.03, .025, .015]));
    [-1, 1].forEach(s => { put(g, cone(.09, .26, w, 10), [s * .2, y0 + 1.5, .02], [0, 0, -s * .25]); });
    for (let i = 0; i < 6; i++) blob(g, b, [0, y0 + 1.42 - i * .17, -.2 - i * .03], [.07, .1, .1]);
    [-1, 1].forEach(s => blob(g, w, [s * .5, y0 + .2, .16], [.1, .2, .1], [0, 0, s * .5]));
    const surf = ell(hc, HR);
    const eyes = face(g, surf, { er: .075, gap: .17, v: .06, mouth: 'none', by: .1, bx: .12 }); if (sp.rank >= .5) brows(g, surf, .17, .16, .25);
    if (R1) hat(g, 'helmet', [0xc0301f, L ? 0xffd65a : 0xc8ccd8], L, [0, y0 + 1.42, .04], .62);
    if (R2) { const ln = new T.Group(); put(ln, cyl(.025, .025, 1.6, pl(0x8a5a38), 8), [0, .5, 0]); put(ln, cone(.05, .2, fixed(0xdfe4ec, { rough: .25 }), 10), [0, 1.4, 0]); blob(ln, pl(0xc0301f), [.08, 1.2, 0], [.1, .06, .02]); ln.position.set(-.7, .1, .3); ln.rotation.z = .12; g.add(ln); }
    if (L) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(g, gemM(i % 2 ? 0x46c8a0 : 0xff3d6e), [Math.sin(a) * .5, y0 - .1, Math.cos(a) * .5], .045); } stars(g, y0 + 1.6, 1.3); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, y0 + (R1 ? 1.9 : 1.7), 0, 0];
    return alive(g, eyes);
  }

  /* ビルニクロウ (Lv.10–12): al-Bīrūnī's book on India (c. 1030), where the game is written down — a bound manuscript standing up, its
     open pages spread as the owl's wings (lines of script and a little board diagram), the face on the leather cover with a gilt
     medallion round the eyes, feather tufts. R a turban and a reed pen (qalam), SR a scholar's long robe and an astrolabe, SSR gold */
  const pageTex = K.decal('cj-page', 200, 260, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#f4e6c4'; x.fillRect(0, 0, W, H); x.strokeStyle = '#8a5a2a'; x.lineWidth = 4; x.strokeRect(8, 8, W - 16, H - 16);
    x.strokeStyle = '#3a2a20'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); let px = W - 24; x.moveTo(px, 30 + i * 18); while (px > 24) { px -= 8 + Math.random() * 10; x.quadraticCurveTo(px + 4, 30 + i * 18 - 5 * Math.random(), px, 30 + i * 18); } x.stroke(); }
    const s = 12, x0 = W / 2 - s * 4, y0 = 150; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#c8a070' : '#f4e6c4'; x.fillRect(x0 + i * s, y0 + j * s, s, s); }
    x.strokeStyle = '#3a2a20'; x.lineWidth = 2; x.strokeRect(x0, y0, s * 8, s * 8); [['#c0301f', 0, 7], ['#2f6b4a', 7, 7], ['#e0ac22', 7, 0], ['#26262e', 0, 0]].forEach(([c, i, j]) => { x.fillStyle = c; x.beginPath(); x.arc(x0 + i * s + s / 2, y0 + j * s + s / 2, s * .38, 0, 7); x.fill(); }); });
  function book(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), lea = pl(0x7a3a20, { rough: .6 }), gilt = L ? fixed(0xfff2b0) : goldM(), paper = pl(0xf4e6c4, { rough: .9 }), feath = pl(0x8a6a48);
    const by = R2 ? 1.3 : 1.12;
    if (R2) { const st = pl(0x6a3a20, { rough: .5 }); [-1, 1].forEach(s => { put(g, mesh(new T.BoxGeometry(.12, .9, .5), st), [0, .42, 0], [0, 0, s * .6]); }); put(g, mesh(new T.BoxGeometry(.9, .06, .56), st), [0, .38, 0]);
      const cl = pl(0x2f6b4a, { rough: .7 }); K.sq(g, cl, [0, by - .2, .26], [1.12, .3, .06], .3); [-1, 1].forEach(s => blob(g, gilt, [s * .5, by - .36, .3], [.04, .1, .03])); }
    // the codex: a thick book standing, spine at the back; the face on the front cover
    K.sq(g, paper, [0, by, -.02], [1.0, 1.44, .5], .2); K.sq(g, lea, [0, by, .2], [1.06, 1.5, .1], .2); K.sq(g, lea, [0, by, -.26], [1.06, 1.5, .1], .2);
    put(g, tor(.36, .03, gilt), [0, by + .2, .26]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, gilt, [Math.sin(a) * .44, by + .2 + Math.cos(a) * .44, .26], .025); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => blob(g, gilt, [a * .44, by + c * .66, .26], [.06, .06, .02]));
    // the open pages as wings
    [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2].forEach(i => { const pg = mesh(new T.PlaneGeometry(.62, .82), i ? M({ color: 0xece0c0, roughness: .9 }) : pageTex); pg.material.side = T.DoubleSide; pg.position.set(s * .31, 0, -i * .015); pg.rotation.y = s * i * .1; wg.add(pg); });
      wg.position.set(s * .5, by - .05, -.02); wg.rotation.set(0, -s * .55, s * .35); g.add(wg); });
    // owl: tufts, beak, feet
    [-1, 1].forEach(s => { put(g, cone(.1, .3, feath, 8), [s * .4, by + .86, -.02], [0, 0, -s * .4]); put(g, cyl(.03, .03, .2, pl(0xf0a030), 8), [s * .22, .2, .1]); blob(g, pl(0xf0a030), [s * .22, .06, .18], [.11, .04, .12]); });
    put(g, cone(.06, .14, pl(0xf0a030), 4), [0, by + .06, .3], [Math.PI, 0, 0]).scale.z = .5;
    const surf = flatS(0, by + .2, .26);
    [-1, 1].forEach(s => put(g, cyl(.15, .15, .01, fixed(0xf8efd8), 32), [s * .17, by + .22, .255], [Math.PI / 2, 0, 0]));
    const eyes = face(g, flatS(0, by + .22, .262), { er: .08, gap: .17, v: 0, mouth: 'none', by: .16, bx: .12 }); if (sp.rank >= .55) brows(g, flatS(0, by + .22, .27), .17, .18, .2);
    if (R1) { hat(g, 'turban', [0xfbfaf4, 0x2f6b4a], L, [0, by + .78, -.02], .7);
      const qa = new T.Group(); put(qa, cyl(.025, .02, .5, pl(0xc8a060), 8), [0, 0, 0]); put(qa, cone(.025, .08, fixed(0x3a2a20), 8), [0, -.29, 0], [Math.PI, 0, 0]); qa.position.set(-.86, .9, .36); qa.rotation.z = -.5; qa.scale.setScalar(1.6); g.add(qa); const ip = new T.Group(); put(ip, cyl(.12, .14, .18, fixed(0x1d2a4a, { rough: .3 }), 16), [0, 0, 0]); put(ip, tor(.1, .02, goldM()), [0, .09, 0], [Math.PI / 2, 0, 0]); ip.position.set(.82, .1, .4); g.add(ip); }   // a bigger quill and the inkpot
    if (R2) { const as = new T.Group(); put(as, cyl(.2, .2, .03, fixed(0xc8962a, { rough: .35 }), 32), [0, 0, 0], [Math.PI / 2, 0, 0]); put(as, tor(.17, .01, fixed(0x5a3a18)), [0, 0, .02]); put(as, mesh(new T.BoxGeometry(.34, .02, .01), fixed(0x5a3a18)), [0, 0, .025], [0, 0, .5]); put(as, tor(.04, .012, goldM()), [0, .24, 0]);
      as.position.set(.88, .8, .34); as.scale.setScalar(1.6); g.add(as);
      const rb = pl(0x2f6b4a, { rough: .7 }); K.sq(g, rb, [0, by - .1, -.42], [1.7, 1.9, .1], .3); [-1, 1].forEach(s => K.sq(g, pl(0xfbfaf4, { rough: .7 }), [s * .8, by - .1, -.36], [.1, 1.86, .08], .2)); }   // the scholar's green robe behind
    if (L) { const gm = goldM(); [[0, by + .74, 1.08, .07], [0, by - .74, 1.08, .07]].forEach(([x0, y0, w, h]) => put(g, mesh(new T.BoxGeometry(w, h, .05), gm), [x0, y0, .26])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.07, 1.5, .05), gm), [s * .53, by, .26]));   /* SSR: the cover's own edges gilded */
      [[0, .62], [0, -.22], [-.36, .2], [.36, .2]].forEach(([x0, dy], i) => blob(g, gemM([0xff3d6e, 0x4a8aff, 0x46c8a0, 0x46c8a0][i]), [x0, by + dy, .28], .06)); stars(g, by + 1.2, 1.35); }
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, by + (R1 ? 1.25 : 1.0), 0, 0];
    return alive(g, eyes);
  }

  /* ジャンボラジャ (Lv.13–15, UR): the elephant (gaja) piece of the raja — a turned body, an elephant's head with big ears and the trunk,
     a howdah canopy on top like a crown, the king's parasol (chatra) held over it. The wood climbs with the tier: sandalwood (N), red lac (R),
     bidri black-and-silver with a caparison (SR), gold with the stars and a cape (SSR / UR) */
  function elephant(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, t = Math.min(tier, 3), g = new T.Group(), w = WOOD(t), b = BAND(t), skin = t >= 2 ? fixed(0x3a3a46, { rough: .4 }) : pl(t === 1 ? 0xc84a3a : 0xc8a070, { rough: .55 });
    const y0 = turned(g, t, .66, .5);
    if (R2) { const cp = pl(0x7a2453, { rough: .6 }); put(g, cyl(.56, .7, .44, cp, 40, true), [0, y0 - .04, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; blob(g, b, [Math.sin(a) * .68, y0 - .28, Math.cos(a) * .68], [.04, .08, .04]); } }
    // the head
    const hc = V3(0, y0 + .62, .06), HR = [.6, .54, .54]; blob(g, skin, [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => { blob(g, skin, [s * .66, y0 + .66, -.04], [.14, .42, .36], [0, s * .35, 0]); blob(g, b, [s * .7, y0 + .66, .02], [.06, .3, .24], [0, s * .35, 0]); });
    for (let i = 0; i < 5; i++) blob(g, skin, [0, y0 + .38 - i * .11, .5 + i * .05 - (i > 3) * .06], [.13 - i * .012, .12, .13]);
    [-1, 1].forEach(s => put(g, cone(.04, .22, fixed(0xfff8ea), 8), [s * .22, y0 + .36, .48], [Math.PI * .6, 0, -s * .3]));
    put(g, tor(.18, .03, b), [0, y0 + .96, .5], [0, 0, 0]); blob(g, R1 ? gemM(0xc0301f) : b, [0, y0 + .96, .52], [.06, .06, .03]);   // the forehead jewel
    // the howdah canopy on top (the crown)
    const cy = y0 + 1.12; put(g, cyl(.42, .46, .14, w, 8), [0, cy, -.02]); [-1, 1].forEach(s => [-1, 1].forEach(k => put(g, cyl(.025, .025, .34, b, 8), [s * .3, cy + .24, k * .3 - .02])));
    put(g, cone(.5, .36, w, 8), [0, cy + .58, -.02]); blob(g, b, [0, cy + .8, -.02], .06);
    const surf = ell(hc, HR);
    const eyes = face(g, surf, { er: .085, gap: .24, v: .12, mouth: 'none', by: .12, bx: .14 }); brows(g, surf, .24, .3, .22);
    // the chatra (royal parasol): from R, held up beside the howdah
    if (R1) { const pr = new T.Group(); put(pr, cyl(.022, .022, 1.7, pl(0x8a5a38), 8), [0, .85, 0]); put(pr, cone(.46, .2, pl(0xe0ac22, { rough: .4 }), 24), [0, 1.74, 0]);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(pr, pl(0xc0301f), [Math.sin(a) * .45, 1.6, Math.cos(a) * .45], [.03, .06, .03]); } blob(pr, b, [0, 1.86, 0], .05); pr.position.set(-.82, .05, .2); g.add(pr); }
    if (L) { const np = new T.Group(), gm = goldM(); for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) { const x0 = (k - r / 2) * .1; blob(np, gm, [x0, -r * .1, 0], .045); } blob(np, gemM(0xd8283c), [0, -.15, .03], .055); np.position.set(0, hc.y - .12, hc.z + HR[2] + .02); g.add(np); }   /* SSR: a gold nettipattam on the brow, a ruby at its heart */
    if (L) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(g, gemM(i % 2 ? 0x46c8a0 : 0xff3d6e), [Math.sin(a) * .44, cy, Math.cos(a) * .44 - .02], .04); } stars(g, cy + 1.0, 1.5); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, cy + .9, 0, 0];
    return alive(g, eyes);
  }

  // Lv by the body itself (2026-12-05 方針：共通のマント・光輪・台座はやめ、道具そのものの格上げで) — R: the craftsman's additions each body
  // already has; SR: the body's own materials take a lacquered finish (glossier, same colours); SSR/UR: a treasure — the body's own small
  // pattern pieces (pores, spots, studs, beads, pips…) turn to gold, mother-of-pearl and gems where they are, so the original pattern stays.
  const treasure = (g, tier) => {
    if (tier >= 2) g.traverse(o => { if (!o.isMesh || o.userData.fx || o.userData.face || !o.material || o.material.transparent || !(o.material.roughness > .2)) return; const m = o.material.clone(); m.roughness = Math.max(.08, m.roughness * .3); if ('clearcoat' in m) { m.clearcoat = 1; m.clearcoatRoughness = .08; } o.material = m; });
    if (tier >= 3) { const mats = [goldM(), fixed(0xf2eefa, { rough: .12 }), gemM(0xff3d6e), goldM(), fixed(0xf2eefa, { rough: .12 }), gemM(0x46c8a0)]; let k = 0;
      g.traverse(o => { if (!o.isMesh || o.userData.fx || o.userData.face || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const sc = Math.max(o.scale.x, o.scale.y, o.scale.z), r = o.geometry.boundingSphere.radius * sc;
        const c = o.material && o.material.color; if (r < .09 && !(o.material && o.material.transparent) && !(c && c.r + c.g + c.b < .45)) o.material = mats[k++ % mats.length]; }); }   // (not the dark bits: noses, holes)
    return g; };
  const BODIES = { pasaka, boat, horse, book, elephant };
  AtlasBoss3D.body('chaturaji', (sp, tier) => { const b = (BODIES[sp.m.body] || pasaka)(sp, tier); return b; });
  AtlasBoss3D.guide('mayuran', 'chaturaji', { body: 'boat', board: 1, c: [0x1d5fb8, 0x2f9e7a, 0xe0ac22] });   // the rules' guide (2026-12-05): マユラン on the board
})();
