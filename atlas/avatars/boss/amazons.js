/* アトラモ（ボス）の体 — アマゾンズ（amazons）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：8体（天上のアルテミジカは今のまま）がそれぞれアマゾンズの別の要素そのもの —
     ジャイオッタ＝アマゾンの駒（クイーン形）/ ユミザル＝弓 / オオハシャン＝矢（くちばしが矢じり）/ ヤドクケロ＝矢筒 / オウギーグル＝燃える矢の炎 /
     ジャガウォー＝矢でふさがれて焦げたマス（燠火が斑点）/ ペンテシレイア＝鎧のアマゾンの駒（トロイア）/ ヒッポリュテ（UR）＝10×10の盤の盾と黄金の帯。
   ルールの案内役ケロ＝体がまるごと10×10の盤のカエル。R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  const LEAF = 0x3aa86a, WOOD = 0x9a6a40;
  // the material ladder (2026-12-05 方針：Lv は体の素材の格上げ): N plain wood → R oiled and polished → SR ebony (black, mirror-glossy) →
  // SSR/UR ebony with gold and gems; the bronze queen: bronze → polished → silvered steel → gold
  const woodL = (tier, base) => tier >= 2 ? fixed(0x1a1412, { rough: .06 }) : pl(base, { rough: tier >= 1 ? .22 : .5 });
  // a 10×10 board face (light / dark squares, a few burnt squares and amazons), for a plane
  const boardTex = (key, gold) => K.decal('am-board-' + key + (gold ? 'g' : ''), 220, 220, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 10;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { x.fillStyle = (i + j) % 2 ? (gold ? '#c8962a' : '#4a8a4a') : (gold ? '#fff0c0' : '#e8dcb0'); x.fillRect(i * s, j * s, s, s); }
    [[2, 3], [5, 5], [7, 2], [3, 7], [6, 8], [8, 6]].forEach(([i, j]) => { x.fillStyle = '#2a2420'; x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); x.fillStyle = '#ff7a2a'; x.beginPath(); x.arc(i * s + s / 2, j * s + s / 2, s * .14, 0, 7); x.fill(); });
    [[0, 3, '#fbfaf4'], [3, 0, '#fbfaf4'], [9, 6, '#2a2a30'], [6, 9, '#2a2a30']].forEach(([i, j, c]) => { x.fillStyle = c; x.beginPath(); x.arc(i * s + s / 2, j * s + s / 2, s * .36, 0, 7); x.fill(); x.strokeStyle = '#888'; x.lineWidth = 1.5; x.stroke(); }); });
  // a queen-like amazon piece body (turned, with the crown points), returns the top y
  const queenBody = (g, m, band, s = 1) => { put(g, cyl(.62 * s, .68 * s, .16 * s, m, 40), [0, .08 * s, 0]); put(g, tor(.64 * s, .04 * s, band), [0, .16 * s, 0], [Math.PI / 2, 0, 0]);
    put(g, cyl(.3 * s, .56 * s, .7 * s, m, 40), [0, .5 * s, 0]); put(g, tor(.33 * s, .04 * s, band), [0, .86 * s, 0], [Math.PI / 2, 0, 0]); return .86 * s; };
  const arrow = (len, L, flame) => { const g = new T.Group(); put(g, cyl(.025, .025, len, L ? goldM() : pl(0xc8a070), 8), [0, len / 2, 0]); put(g, cone(.07, .18, L ? gemM(0xff3d6e) : fixed(0xd8dce6, { rough: .3 }), 12), [0, len + .08, 0]);
    if (flame) { const fm = fixed(0xff7a2a, { glow: .7 }); fm.emissive && fm.emissive.set(0xff5a1a); blob(g, fm, [0, len + .1, 0], [.07, .12, .07]); }
    [0, 1, 2].forEach(i => { const f = blob(g, pl(0xd83a4a), [Math.cos(i * 2.09) * .04, .08, Math.sin(i * 2.09) * .04], [.012, .1, .06]); f.rotation.y = i * Math.PI * 2 / 3; }); return g; };

  // SSR/UR treasure work on the body itself: gold inlay set with mother-of-pearl and gems
  const nacreM = () => fixed(0xf2eefa, { rough: .12 }), GEMS = [0xff3d6e, 0x46c8a0, 0x4a8aff];
  const inlay = (g, p, r, k = 1, flat = true, n = 10) => { const gr = new T.Group(); put(gr, tor(r, .035, goldM()), [0, 0, 0]);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(gr, i % 2 ? gemM(GEMS[(i >> 1) % 3]) : nacreM(), [Math.cos(a) * r, Math.sin(a) * r, .02], i % 2 ? .055 : .045); }
    gr.scale.set(1, k, 1); if (flat) gr.rotation.x = Math.PI / 2; gr.position.set(...p); g.add(gr); return gr; };
  const frame = (g, x, y, z, w, h) => { const gm = goldM(); [h / 2, -h / 2].forEach(dy => put(g, mesh(new T.BoxGeometry(w + .06, .06, .05), gm), [x, y + dy, z])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.06, h, .05), gm), [x + s * w / 2, y, z]));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => blob(g, i % 2 ? gemM(GEMS[i % 3]) : nacreM(), [x + a * w / 2, y + b * h / 2, z + .03], .06)); };
  /* ジャイオッタ (Lv.1–3): an amazon piece — a turned queen in rainforest green, the crown's points on top; the giant otter's round ears,
     whiskers and flat tail (the Amazon river's swimmer). R a leaf-and-flower crown, SR a feather necklace and an arrow, SSR gold */
  function queen(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), m = woodL(tier, 0x7a5238), band = pl(LEAF), cream = pl(0xf0d8b8);
    const y0 = queenBody(g, m, band);
    // (2026-12-05) the piece swims in its square: a board square (light wood rim) filled with river water up to the piece's waist —
    // so it reads apart from ペンテシレイア (the armoured queen piece on dry ground)
    { const rim = L ? fixed(0xf2eefa, { rough: .12 }) : pl(0xe8dcb0, { rough: .6 }), S = 1.6, wy = .4;   /* SSR: the square's rim in mother-of-pearl, its corners gold */ [[0, S / 2], [0, -S / 2]].forEach(([x0, z0]) => put(g, mesh(new T.BoxGeometry(S + .12, .5, .12), rim), [x0, .25, z0])); [[S / 2, 0], [-S / 2, 0]].forEach(([x0, z0]) => put(g, mesh(new T.BoxGeometry(.12, .5, S + .12), rim), [x0, .25, z0]));
      [[S / 2, S / 2], [-S / 2, S / 2], [S / 2, -S / 2], [-S / 2, -S / 2]].forEach(([x0, z0]) => put(g, mesh(new T.BoxGeometry(.16, .54, .16), L ? goldM() : pl(LEAF)), [x0, .27, z0]));
      const wm = M({ color: 0x3aa0c8, transparent: true, opacity: .78, roughness: .15 }); const w = put(g, mesh(new T.BoxGeometry(S, .02, S), wm), [0, wy, 0]); noShadow(w);
      [.72, .9].forEach(r => put(g, tor(r, .015, M({ color: 0xffffff, transparent: true, opacity: .6, roughness: .2 })), [0, wy + .015, 0], [Math.PI / 2, 0, 0])); }
    const hc = V3(0, y0 + .48, .02), HR = [.5, .46, .46]; blob(g, m, [hc.x, hc.y, hc.z], HR);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(g, cone(.07, .2, L ? goldM() : m, 8), [Math.sin(a) * .36, y0 + .88, Math.cos(a) * .32 - .06]); blob(g, L ? gemM(GEMS[i % 3]) : band, [Math.sin(a) * .36, y0 + .99, Math.cos(a) * .32 - .06], L ? .06 : .04); }   // SSR: the crown's points in gold, gem-tipped
    blob(g, cream, [0, y0 + .38, .34], [.3, .2, .16]); blob(g, fixed(INK), [0, y0 + .46, .5], [.06, .04, .03]);
    [-1, 1].forEach(s => { blob(g, m, [s * .44, y0 + .78, 0], [.12, .12, .07]); [0, 1].forEach(i => put(g, cyl(.006, .006, .26, fixed(0x9aa0b0), 4), [s * .28, y0 + .36 - i * .05, .46], [0, 0, Math.PI / 2 + s * (i ? -.12 : .12)])); blob(g, m, [s * .46, .5, .2], [.1, .2, .1], [0, 0, s * .5]); });
    blob(g, m, [0, .2, -.7], [.22, .05, .34]);
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .17, v: .08, mouth: 'none', by: .1, bx: .12 });
    if (R1) { for (let i = 0; i < 9; i++) { const a = -1.4 + i * .35; blob(g, pl(i % 3 ? LEAF : 0xff6b8a), [Math.sin(a) * .42, y0 + .82, Math.cos(a) * .36], [.08, .04, .12], [0, a, 0]); } for (let i = 0; i < 7; i++) { const a = -.9 + i * .3; blob(g, pl([0xd83a4a, 0xffd030, 0x2a6ad8][i % 3]), [Math.sin(a) * .4, y0 + 1.12, -.12 - Math.cos(a) * .06], [.06, .26, .03], [0, 0, -a * .8]); } }
    if (R2) { put(g, tor(.38, .03, pl(0x8a5a2a)), [0, y0 + .02, .04], [Math.PI / 2 - .25, 0, 0]); [-.6, -.2, .2, .6].forEach((a, i) => blob(g, pl([0xff8a2a, LEAF, 0x2a6ad8, 0xffd030][i]), [Math.sin(a) * .36, y0 - .14, .24 + Math.cos(a) * .1], [.04, .1, .02], [0, 0, a]));
      const ar = arrow(.9, L, true); ar.position.set(-.62, .3, .3); ar.rotation.z = .2; g.add(ar); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; blob(g, L && i % 4 === 0 ? goldM() : pl(i % 2 ? LEAF : 0x4aa84a), [Math.sin(a) * .64, .3, Math.cos(a) * .6], [.08, .26, .03], [0, -a, 0]); } }   // a skirt of leaves
    if (L) { inlay(g, [0, .17, 0], .66, 1, true, 14); inlay(g, [0, y0, 0], .35, 1, true, 8); stars(g, y0 + 1.3, 1.25); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, y0 + 1.1, 0, 0];
    return alive(g, eyes);
  }

  /* ユミザル (Lv.4–6): the bow — the monkey's body IS a bow: the wooden limbs curving up and down from the grip (the head at the grip),
     the string in front, an arrow nocked. R a feather headdress, SR a quiver strap and painted stripes, SSR gold limbs */
  function bow(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), wd = woodL(tier, WOOD), fur = pl(0xd8a048), cream = pl(0xfff0d8);
    const cy = 1.15, R = 1.0, A = Math.PI * .7; const lim = put(g, tor(R, .14, wd, A), [-.55, cy, 0], [0, 0, -A / 2]); [-.5, .5].forEach(k => put(g, tor(R, .145, L ? goldM() : pl(0x5a3a20), .06), [-.55, cy, 0], [0, 0, k * A * .8 - .03]));
    if (L) for (let i = 0; i < 9; i++) { const a = -A / 2 + (i + .5) / 9 * A; blob(g, i % 2 ? gemM(GEMS[(i >> 1) % 3]) : nacreM(), [-.55 + Math.cos(a) * R, cy + Math.sin(a) * R, .13], .05); }   // SSR: gold bindings, the limbs studded with pearl and gems   // thick limbs with dark bindings
    [1, -1].forEach(s => { const a = s * A / 2, p = [-.55 + Math.cos(a) * R, cy + Math.sin(a) * R, 0]; blob(g, wd, p, .1); put(g, cone(.06, .14, wd, 8), [p[0] - .04, p[1] + s * .1, 0], [0, 0, s > 0 ? .5 : Math.PI - .5]); });
    const tp = [-.55 + Math.cos(A / 2) * R, cy + Math.sin(A / 2) * R], bt = [tp[0], cy - (tp[1] - cy)];
    put(g, cyl(.022, .022, tp[1] - bt[1], fixed(0xfffaf0), 6), [tp[0], cy, .02]);
    // the monkey: head at the grip, arms reaching out to the string, little feet at the bottom tip, a curling tail
    const hc = V3(.36, cy, .08), HR = [.42, .4, .38]; blob(g, fur, [hc.x, hc.y, hc.z], HR); blob(g, cream, [.36, cy - .04, .32], [.3, .26, .16]);
    [-1, 1].forEach(s => { blob(g, fur, [.36 + s * .42, cy + .08, 0], [.12, .12, .06]); blob(g, cream, [.36 + s * .42, cy + .08, .04], [.07, .07, .03]); });
    blob(g, fur, [.0, cy - .3, .16], [.08, .24, .08], [0, 0, .9]); blob(g, fur, [.0, cy + .3, .16], [.08, .22, .08], [0, 0, -.9]);
    [-1, 1].forEach(s => blob(g, fur, [bt[0] + .14 + s * .14, bt[1] - .06, .1], [.12, .07, .14]));
    for (let i = 0; i < 6; i++) blob(g, fur, [.7 + Math.sin(i * .7) * .16, cy - .5 - i * .1, -.2], [.05, .07, .05]);
    const ar = arrow(1.1, L, true); ar.rotation.z = -Math.PI / 2; ar.position.set(tp[0] + .02, cy, .1); g.add(ar);
    const eyes = face(g, ell(hc, HR), { er: .075, gap: .14, v: .06, mouth: 'w', mw: .05, my: .16, by: .08, bx: .1 });
    if (R1) { [-.75, -.5, -.25, 0, .25, .5, .75].forEach((a, i) => blob(g, pl([LEAF, 0xffd65a, 0xd83a4a][i % 3]), [.36 + Math.sin(a) * .4, cy + .5 + Math.cos(a) * .12, -.1], [.06, .32, .03], [0, 0, -a])); put(g, tor(.38, .05, pl(0xd83a4a)), [.36, cy + .32, .02], [Math.PI / 2 - .2, 0, 0]); }
    if (R2) { put(g, mesh(new T.BoxGeometry(.06, 1.0, .03), pl(0x8a5a2a)), [.36, cy - .3, .3], [0, 0, .6]); [-1, 1].forEach(s => blob(g, pl(0xd83a4a), [.36 + s * .18, cy - .02, .4], [.08, .015, .01]));
      const qv = new T.Group(); put(qv, cyl(.16, .13, .8, pl(0x8a5a2a, { rough: .8 }), 16), [0, 0, 0]); [0xd83a4a, 0xffd030, LEAF].forEach((c, i) => blob(qv, pl(c), [-.06 + i * .06, .48, 0], [.04, .14, .03])); put(qv, tor(.165, .025, pl(0xffd030)), [0, .2, 0], [Math.PI / 2, 0, 0]); qv.position.set(.9, cy - .2, -.2); qv.rotation.z = -.4; g.add(qv); }
    if (L) { [tp, bt].forEach(p => { blob(g, goldM(), [p[0], p[1], 0], .14); blob(g, gemM(GEMS[0]), [p[0], p[1], .1], .06); }); stars(g, cy + 1.1, 1.3); }
    g.userData.head = [1.1, .7, .1]; g.userData.top = [.2, tp[1] + .2, 0, 0];
    return alive(g, eyes);
  }

  /* オオハシャン (Lv.7–9): the arrow — standing up on its fletching (the red feathers its feet and tail), the shaft its body, the toucan's
     head on top with the big beak as the arrowhead. R a feather band and a little trade pouch, SR a woven poncho, SSR a gold head */
  function arrowB(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), sh = woodL(tier, 0xc8a070), blk = pl(0x2a2a30), red = pl(0xd83a4a);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .3; const f = blob(g, red, [Math.cos(a) * .18, .36, Math.sin(a) * .18], [.04, .34, .26]); f.rotation.y = -a; }
    put(g, cyl(.32, .3, 1.1, sh, 32), [0, .95, 0]); [.5, 1.4].forEach(y => put(g, tor(.31, .03, pl(0x8a5a2a)), [0, y, 0], [Math.PI / 2, 0, 0]));
    if (R2) { put(g, cyl(.46, .58, .6, pl(0xd83a4a, { rough: .8 }), 6), [0, 1.2, 0]); [0, 1, 2].forEach(i => put(g, cyl(.47 + i * .04, .5 + i * .04, .05, pl([0xffd030, LEAF, 0x2a2a30][i]), 6), [0, 1.36 - i * .14, 0])); }
    const hc = V3(0, 1.82, 0), HR = [.42, .4, .4]; blob(g, blk, [hc.x, hc.y, hc.z], HR); blob(g, pl(0xfff2d0), [0, 1.66, .3], [.3, .2, .14]);
    // the beak: the arrowhead (steel at the tip, orange like the toucan's)
    const bk = new T.Group(); put(bk, cone(.3, .9, pl(0xffa020, { rough: .35 }), 4), [0, .45, 0]); put(bk, cone(.12, .3, fixed(0xd8dce6, { rough: .3 }), 4), [0, .86, 0]); put(bk, mesh(new T.BoxGeometry(.04, .5, .02), pl(0xd83a1a)), [0, .3, .1]); bk.rotation.x = Math.PI / 2 - .15; bk.position.set(0, 0, .2); bk.scale.set(1, 1, .7); const bkw = new T.Group(); bkw.add(bk); bkw.position.set(-.05, 1.74, .1); bkw.rotation.y = -.9; g.add(bkw);
    [-1, 1].forEach(s => blob(g, blk, [s * .4, 1.1, .02], [.08, .26, .14], [0, 0, s * .4]));
    const eyes = face(g, ell(hc, HR), { er: .07, gap: .2, v: .1, mouth: 'none', by: .1, bx: .1 });
    [-1, 1].forEach(s => { const p = ell(hc, HR)(s * .2, .1); put(g, tor(.1, .02, pl(0x46c8e8)), [p.p.x, p.p.y, p.p.z - .005]); });
    if (R1) { put(g, tor(.4, .05, pl(LEAF)), [0, 2.0, -.02], [Math.PI / 2 - .2, 0, 0]); [-.3, 0, .3].forEach(a => blob(g, pl(0xffd030), [Math.sin(a) * .3, 2.2, -.3], [.04, .18, .03], [-.5, 0, a])); blob(g, pl(0x8a5a2a), [.36, .82, .26], [.12, .14, .08]); }
    if (L) { [.5, 1.4].forEach(y => inlay(g, [0, y, 0], .33, 1, true, 10)); if (R2) inlay(g, [0, .92, 0], .6, 1, true, 14); put(g, cone(.1, .2, goldM(), 12), [0, 1.74, .62], [Math.PI / 2, 0, 0]); stars(g, 2.4, 1.3); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 2.3, 0, 0];
    return alive(g, eyes);
  }

  /* ヤドクケロ (Lv.10–12): the quiver — a leather tube full of arrows (their fletchings for hair), painted like the blue poison-dart frog
     with black spots, the frog's eyes on its rim. R a flower crown, SR a strap with beads and a fringe, SSR gold */
  function quiver(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), q = tier >= 2 ? fixed(0x1e5ad8, { rough: .06 }) : pl(0x2a7ae8, { rough: tier >= 1 ? .2 : .35 }), blk = fixed(0x1a1a22, { rough: .4 }), yel = tier >= 2 ? fixed(0xe8c050, { rough: .15 }) : pl(0xffd030);
    const spotM = i => L ? (i % 2 ? gemM(GEMS[(i >> 1) % 3]) : goldM()) : blk;   /* SSR: the frog's spots set with gold and gems */
    put(g, cyl(.52, .44, 1.5, q, 36), [0, .9, 0]); put(g, tor(.52, .06, yel), [0, 1.62, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.46, .46, .1, pl(0x8a5a2a), 36), [0, .12, 0]);
    [[-.3, 1.2], [.2, .9], [-.1, .5], [.32, 1.38], [.36, .55], [-.38, .76]].forEach(([x0, y0]) => { const z = Math.sqrt(Math.max(0, .25 - x0 * x0)); blob(g, spotM(Math.round((x0 + 1) * 10 + y0 * 3)), [x0 * 1.02, y0, z], [.07, .07, .02]).lookAt(x0 * 3, y0, z * 3); });
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const ar = arrow(.6, L, false); ar.rotation.set(Math.PI, 0, 0); ar.position.set(Math.cos(a) * .26, 1.56 + .66, Math.sin(a) * .22 - .08); ar.rotation.z = Math.cos(a) * .25; g.add(ar); }
    [-1, 1].forEach(s => { blob(g, q, [s * .26, 1.72, .26], [.17, .16, .16]); blob(g, pl(0xffffff), [s * .26, 1.74, .36], [.1, .1, .07]); blob(g, q, [s * .58, .9, .1], [.09, .24, .09], [0, 0, s * .5]); blob(g, q, [s * .28, .06, .18], [.18, .06, .2]); });
    const eyes = face(g, flatS(0, 1.74, .43), { er: .085, gap: .26, v: 0, mouth: 'none', blush: false });
    const e2 = face(g, (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .5))); return { p: V3(Math.sin(a) * .5, 1.36 + v, Math.cos(a) * .5), n: V3(Math.sin(a), 0, Math.cos(a)) }; }, { er: .01, gap: .2, eyes: 'none', mouth: 'smile', mw: .08, my: 0, by: .02, bx: .2 });
    if (R1) for (let i = 0; i < 6; i++) { const a = -1.2 + i * .48; blob(g, pl([0xff6b8a, 0xffd030, 0xffffff][i % 3]), [Math.sin(a) * .44, 1.68, Math.cos(a) * .44], .08); }
    if (R1) for (let i = 0; i < 7; i++) { const a = -.9 + i * .3; blob(g, pl([0xd83a4a, 0xffd030, 0x2a6ad8][i % 3]), [Math.sin(a) * .42, 1.98, -.1 - Math.cos(a) * .04], [.07, .28, .03], [0, 0, -a * .8]); }   // R: a fan of feathers on the rim
    if (R2) { put(g, mesh(new T.BoxGeometry(.1, 1.6, .03), pl(0x8a5a2a)), [0, .9, .46], [0, 0, .6]); for (let i = 0; i < 5; i++) blob(g, pl([0xd83a4a, 0xffd030, LEAF][i % 3]), [-.36 + i * .18, .5 + i * .2, .5], .04); for (let i = 0; i < 10; i++) put(g, mesh(new T.BoxGeometry(.03, .2, .01), pl(0x8a5a2a)), [-.36 + i * .08, .1, .44], [0, 0, 0]); }
    if (L) { inlay(g, [0, .3, 0], .47, 1, true, 12); put(g, tor(.52, .06, goldM()), [0, 1.62, 0], [Math.PI / 2, 0, 0]); stars(g, 2.6, 1.3); }
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 2.5, 0, 0];
    return alive(g, eyes.concat(e2));
  }

  /* オウギーグル (Lv.13–15): the flame of the burning arrow — a body of flame (red at the root, orange, yellow at the tips) rising from an
     arrow's head, the harpy eagle's grey face in the fire and its crest as flame tongues. R a warrior's helmet, SR a cape of dark feathers
     with the flame pattern, SSR a golden fire */
  function flame(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    const fm = (c, gl) => { const m = fixed(c, { glow: gl, rough: .5 }); if (m.emissive) m.emissive.set(c); m.emissiveIntensity = gl; return m; };
    const red = fm(R2 ? 0xff6a2a : 0xe83a1a, .25), org = fm(L ? 0xffe060 : R2 ? 0xffd040 : 0xff8a2a, .35), yel = fm(L ? 0xfff6c0 : R2 ? 0xe8f4ff : 0xffd040, .5);   /* SR: the flame burns hotter (a white-hot core) */
    put(g, cone(.16, .4, fixed(0xd8dce6, { rough: .3 }), 4), [0, .2, 0]);
    blob(g, red, [0, .9, 0], [.7, .66, .62]); blob(g, org, [0, 1.12, .06], [.56, .62, .5]); blob(g, yel, [0, 1.3, .14], [.36, .4, .34]);
    for (let i = 0; i < 7; i++) { const a = -1.1 + i * (2.2 / 6); put(g, cone(.14, .56 - Math.abs(a) * .12, i % 2 ? org : red, 12), [Math.sin(a) * .46, 1.6 + Math.cos(a) * .3, -.1], [0, 0, -a * .7]); }
    put(g, cone(.12, .6, yel, 12), [0, 2.0, 0]);
    const hc = V3(0, 1.2, .32), HR = [.36, .34, .3]; blob(g, pl(0x8a8e96), [hc.x, hc.y, hc.z], HR); blob(g, pl(0xf4f4f0), [0, 1.1, .5], [.24, .16, .12]);
    put(g, cone(.08, .22, pl(0x2a2a30), 12), [0, 1.1, .66], [Math.PI / 2 + .6, 0, 0]);
    [-1, 1].forEach(s => { blob(g, red, [s * .74, .9, .06], [.12, .28, .12], [0, 0, s * .4]); put(g, cone(.05, .14, fixed(0x2a2a30), 8), [s * .2, .12, .36], [Math.PI / 2, 0, 0]); });
    const eyes = face(g, ell(hc, HR), { er: .07, gap: .13, v: .06, mouth: 'none', by: .08, bx: .1, blush: false }); brows(g, ell(hc, HR), .13, .16, .35);
    if (R1) hat(g, 'helmet', [0xd83a4a, L ? 0xffd65a : 0xc8ccd8], L, [0, 1.5, .26], .55);
    if (L) { [[-.3, 1.0, .5], [.32, .95, .5], [0, 1.5, .4], [-.12, .7, .62], [.2, 1.25, .5]].forEach(([x0, y0, z0], i) => put(g, cone(.06, .2, gemM(GEMS[i % 3]), 6), [x0, y0, z0], [.2, 0, (i - 2) * .2])); stars(g, 2.4, 1.4); }   // UR: crystals in the flame
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, 2.3, 0, 0];
    return alive(g, eyes);
  }

  /* ジャガウォー (Lv.16–18): the burnt square — the body IS a square an arrow has blocked: a charred black block with the arrow still in
     it, glowing embers on its sides for the jaguar's rosettes, the jaguar's ears and face. R a warrior's feathered helmet, SR armour
     of woven cane, SSR gold embers */
  function burnt(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), ch = tier >= 2 ? fixed(0x0e0c10, { rough: .06 }) : fixed(0x2a2420, { rough: tier >= 1 ? .6 : .9 }), ash = pl(0x5a5048, { rough: .9 });
    const em = fixed(L ? 0xffd65a : 0xff7a2a, { glow: .7 }); if (em.emissive) em.emissive.set(L ? 0xffc040 : 0xff5a1a); em.emissiveIntensity = .7;
    K.sq(g, ch, [0, .95, 0], [1.4, 1.5, 1.2], .2); K.sq(g, ash, [0, 1.72, 0], [1.3, .1, 1.1], .3);
    const sp2 = [[-.5, .6], [.4, .5], [-.3, 1.3], [.5, 1.25], [-.55, 1.0], [0, .4], [.2, 1.5]];
    sp2.forEach(([x0, y0]) => { put(g, tor(.08, .025, em), [x0, y0, .605]); blob(g, em, [x0, y0, .6], [.03, .03, .01]); });
    [[.705, .7], [.705, 1.2], [-.705, .9], [-.705, 1.4]].forEach(([x0, y0]) => { const t = put(g, tor(.08, .025, em), [x0, y0, .1]); t.rotation.y = Math.PI / 2; });
    const ar = arrow(1.0, L, false); ar.position.set(.18, 1.72, -.1); ar.rotation.set(-.3, 0, .25); ar.scale.setScalar(1.1); g.add(ar);
    [0, 1, 2].forEach(i => { const sm = M({ color: 0x9a9a9a, transparent: true, opacity: .35 - i * .08, roughness: 1, depthWrite: false }); const b = blob(g, sm, [.3 + i * .08, 2.0 + i * .22, -.1], .12 + i * .04); noShadow(b); });
    const fur = pl(0xe8b058); [-1, 1].forEach(s => { blob(g, ch, [s * .5, 1.84, .1], [.16, .16, .1]); blob(g, em, [s * .5, 1.84, .16], [.07, .07, .03]); blob(g, ch, [s * .76, .9, .1], [.12, .26, .12], [0, 0, s * .5]); K.sq(g, ch, [s * .34, .1, .14], [.32, .14, .34], .4); });
    K.sq(g, fur, [0, 1.12, .6], [.4, .24, .1], .5); blob(g, fixed(INK), [0, 1.18, .66], [.06, .04, .02]);
    const surf = flatS(0, 1.38, .61);
    const eyes = face(g, surf, { er: .09, gap: .26, v: 0, mouth: 'none', by: .1, bx: .14 }); brows(g, surf, .26, .17, .35);
    if (R1) hat(g, 'feathers', [0xd83a4a, 0xffd65a, LEAF], L, [0, 1.8, -.02], .8);
    if (R2) { const cn = pl(0xc8a060, { rough: .8 }); for (let i = 0; i < 6; i++) put(g, mesh(new T.BoxGeometry(1.44, .05, 1.24), i % 2 ? cn : pl(0x8a6030)), [0, .45 + i * .08, 0]); }
    if (L) { frame(g, 0, .95, .61, 1.4, 1.5); stars(g, 2.5, 1.45); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 2.3, 0, 0];
    return alive(g, eyes);
  }

  /* ペンテシレイア (Lv.19–21): the queen who rode to Troy — an amazon piece armoured in bronze: the turned
     queen as a cuirass, a Greek helmet with the horse-hair crest (her horse), the crescent pelta shield. R the crest and spear, SR the red
     cloak and greaves, SSR gold */
  function warqueen(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), br = tier >= 3 ? goldM() : tier >= 2 ? fixed(0xc8d0dc, { rough: .1 }) : fixed(0xc8963a, { rough: tier >= 1 ? .2 : .35 }), red = pl(0xb83a3a);
    const y0 = queenBody(g, br, pl(0xb83a3a), 1.05);
    for (let i = 0; i < 6; i++) { const a = -1 + i * .4; put(g, mesh(new T.BoxGeometry(.12, .3, .03), pl(0x8a5a2a)), [Math.sin(a) * .5, .24, Math.cos(a) * .52], [0, a, 0]); }
    const hc = V3(0, y0 + .5, .02), HR = [.46, .44, .44]; blob(g, pl(0xf4ecdc), [hc.x, hc.y, hc.z], HR);
    // the helmet (a Corinthian bowl) and the horse-hair crest
    blob(g, br, [0, y0 + .66, -.04], [.5, .36, .5]); [-1, 1].forEach(s => blob(g, br, [s * .4, y0 + .4, .1], [.1, .26, .22]));
    const crest = pl(R1 ? 0xb83a3a : 0xf4f0e8, { rough: .8 }); for (let i = 0; i < 9; i++) blob(g, crest, [0, y0 + 1.0 + Math.sin(i / 8 * Math.PI) * .18, .3 - i * .1], [.07, .16, .08]);
    const pel = new T.Group(); const pm = fixed(0x8a5a2a, { rough: .5 }); const sh = new T.Shape(); sh.absarc(0, 0, .4, 0, Math.PI * 2, false); const hole = new T.Path(); hole.absarc(0, .42, .3, 0, Math.PI * 2, true); sh.holes.push(hole);
    put(pel, mesh(new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false }), pm), [0, 0, 0]); blob(pel, br, [0, -.08, .06], [.08, .08, .03]); pel.position.set(.78, .9, .2); pel.rotation.y = -.5; g.add(pel);
    if (R1) { const sp = new T.Group(); put(sp, cyl(.04, .04, 2.0, pl(0x8a5a2a), 8), [0, 1.0, 0]); put(sp, cone(.1, .34, br, 4), [0, 2.16, 0]); put(sp, tor(.06, .02, pl(0xd83a4a)), [0, 1.9, 0], [Math.PI / 2, 0, 0]); sp.position.set(-.7, 0, .2); g.add(sp); }
    if (R2) [-1, 1].forEach(s => K.sq(g, br, [s * .3, .2, .5], [.2, .3, .1], .4));
    [-1, 1].forEach(s => blob(g, br, [s * .52, .7, .18], [.11, .22, .11], [0, 0, s * .5]));
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .17, v: .02, mouth: 'smile', mw: .06, my: .16, by: .1, bx: .12 }); brows(g, ell(hc, HR), .17, .16, .3);
    if (L) { inlay(g, [0, .17, 0], .7, 1, true, 14); inlay(g, [0, y0, 0], .37, 1, true, 8); stars(g, y0 + 1.5, 1.3); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, y0 + 1.3, 0, 0];
    return alive(g, eyes);
  }

  /* ヒッポリュテ (Lv.22–23, UR): the queen of the Amazons — her body IS the 10×10 board raised as a shield, girt with her golden girdle (the girdle
     of Hippolyta), a queen's crown above, the jaguar's ears and paws, arrows and amazons painted on the board. R the crown, SR the girdle
     and a cloak, UR gold, gems and the stars */
  function shield(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), fr = woodL(tier, 0x6a4a2a), fur = pl(0xf0b850);
    K.sq(g, fr, [0, 1.05, 0], [1.6, 1.6, .2], .15); const bd = noShadow(mesh(new T.PlaneGeometry(1.46, 1.46), boardTex('ur', false))); bd.position.set(0, 1.05, .105); g.add(bd);
    [-1, 1].forEach(s => { blob(g, fur, [s * .56, 1.96, -.02], [.18, .18, .1]); blob(g, fur, [s * .9, 1.0, .06], [.12, .26, .12], [0, 0, s * .5]); blob(g, fur, [s * .34, .12, .1], [.18, .12, .2]); });
    K.sq(g, pl(0xfff4dc), [0, 1.1, .14], [.62, .52, .06], .5);
    const surf = flatS(0, 1.2, .175);
    blob(g, fixed(INK), [0, 1.04, .18], [.05, .035, .02]);
    const eyes = face(g, surf, { er: .085, gap: .17, v: .02, mouth: 'none', by: .08, bx: .1 }); brows(g, surf, .17, .19, .25);
    if (R1) for (let i = 0; i < 16; i++) { const k = i % 4, sd = i >> 2, t0 = -.7 + k * .467; const p = sd === 0 ? [t0, 1.85] : sd === 1 ? [t0, .25] : sd === 2 ? [-.8, t0 + 1.05] : [.8, t0 + 1.05]; blob(g, pl(0xd8b070, { rough: .3 }), [p[0], p[1], .12], .045); }   /* R: the craftsman's studs round the board's frame */
    if (R1) { const hg = new T.Group(); HATS.crown(hg, [0xffd65a, 0xffffff], L); hg.scale.setScalar(.7); hg.position.set(0, 1.9, .0); g.add(hg); }
    if (R2) { const gd = goldM(); put(g, mesh(new T.BoxGeometry(1.66, .16, .26), gd), [0, .54, 0]); blob(g, gemM(0xff3d6e), [0, .54, .14], [.1, .1, .04]); [-.5, .5].forEach(x0 => blob(g, gemM(0x46c8a0), [x0, .54, .14], [.05, .05, .03])); }
    if (L) { frame(g, 0, 1.05, .12, 1.6, 1.6); }
    if (L) { const n0 = g.children.length; for (let i = 0; i < 4; i++) blob(g, gemM([0xff3d6e, 0x46c8a0, 0x5ec8ff, 0xffd65a][i]), [(i % 2 ? .76 : -.76), 1.05 + (i < 2 ? .76 : -.76), .12], .07); stars(g, 2.5, 1.5); }
    g.userData.head = [1.4, .9, .1]; g.userData.top = [0, R1 ? 2.3 : 2.0, 0, 0];
    return alive(g, eyes);
  }

  /* ケロ — the rules' guide (2026-12-05): a frog whose body IS a little 10×10 board — the board on top (with the amazons and the burnt
     squares), its wooden sides, the frog's big eyes on the far edge, little webbed feet */
  function kerodan(sp, tier) {
    const g = new T.Group(), sk = pl(0x2a7ae8), wd = pl(WOOD, { rough: .5 });
    K.sq(g, wd, [0, .5, 0], [1.6, .6, 1.4], .25);
    const bd = noShadow(mesh(new T.PlaneGeometry(1.36, 1.2), boardTex('guide', false))); bd.rotation.x = -Math.PI / 2; bd.position.set(0, .805, .02); g.add(bd);
    K.sq(g, sk, [0, .5, .66], [1.4, .44, .12], .5);
    [-1, 1].forEach(s => { blob(g, sk, [s * .38, .98, .5], [.24, .22, .22]); blob(g, pl(0xffffff), [s * .38, 1.0, .64], [.15, .15, .09]); blob(g, sk, [s * .8, .3, .4], [.16, .08, .2]); blob(g, sk, [s * .6, .12, -.5], [.18, .08, .22]); });
    const eyes = face(g, flatS(0, 1.0, .73), { er: .1, gap: .38, v: 0, mouth: 'none', blush: false });
    const e2 = face(g, flatS(0, .52, .725), { er: .01, gap: .4, eyes: 'none', mouth: 'w', mw: .14, my: 0, by: .05, bx: .4 });
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 1.4, 0, 0];
    return alive(g, eyes.concat(e2));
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
  const BODIES = { queen, bow, arrow: arrowB, quiver, flame, burnt, warqueen, shield, kerodan };
  AtlasBoss3D.body('amazons', (sp, tier) => { const b = (BODIES[sp.m.body] || queen)(sp, tier); return b; });
  AtlasBoss3D.guide('kerodan', 'amazons', { body: 'kerodan', c: [0x2a7ae8, WOOD, LEAF] });
})();
