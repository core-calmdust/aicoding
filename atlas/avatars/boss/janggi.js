/* アトラモ（ボス）の体 — チャンギ（janggi）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：7体がそれぞれチャンギの別の駒そのもの（八角形の駒、強さで大きさがちがう）—
     ホランギー＝卒 / シジャンピョン＝馬 / ソンビヅル＝象 / チンドワン＝包 / カッチー＝車 / タングンベア＝士 / ヘチオー（UR）＝將（宮の上に立つ）。
   駒の字は漢（赤）と楚（青）。R＝帽子や道具、SR＝衣装（韓服）、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = () => {};   // (2026-12-05 レビュー：頭の後ろのキラキラの弧は実質の光輪なので出さない。格は体の素材で)
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  const RED = '#c8202e', BLU = '#1e5ab0';
  const SERIF = '"Noto Serif CJK KR","Noto Serif CJK SC","Noto Serif CJK JP",serif';
  // the piece's face: a wood disc with the octagon ring and the hanja in the side's colour (low on the face; the eyes go above)
  const pieceTex = (ch, col, gold) => K.decal('jg-' + ch + col + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W);
    x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4, u = W / 2 + Math.cos(a) * W * .44, v = W / 2 + Math.sin(a) * W * .44; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); x.stroke();
    x.fillStyle = col; x.font = `900 98px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, W / 2, W * .66); });
  // an octagonal piece standing up: radius r, thickness d, centre y; returns the front z
  // the material ladder (2026-12-05 方針：Lv は体の素材の格上げ): N plain wood (tinted to the animal) → R the same, oiled, with a carved rim
  // → SR rosewood (紫檀, deep red-brown, glossy) → SSR/UR rosewood with najeon (mother-of-pearl) and silver
  const piece = (g, r, d, y, ch, col, L, wood, t = 0) => { const m = t >= 2 ? fixed(0x5a1e14, { rough: .07 }) : t >= 1 ? fixed(mix(wood || 0xf0d8a8, 0x8a5a20, .45), { rough: .25 }) : pl(wood || 0xf0d8a8, { rough: .5 });
    const o = put(g, cyl(r, r, d, m, 8), [0, y, 0], [Math.PI / 2, 0, 0]); o.rotation.y = Math.PI / 8; o.rotation.order = 'XYZ';
    const rim = put(g, tor(r * .98, t >= 1 ? .045 : .03, t >= 3 ? fixed(0xe8eef4, { rough: .08 }) : t >= 2 ? fixed(0xc8a060, { rough: .2 }) : pl(t >= 1 ? 0x8a5a30 : 0xd8b878)), [0, y, d / 2], [0, 0, Math.PI / 8]);
    if (t >= 1) put(g, tor(r * .8, .03, fixed(t >= 3 ? 0xe8eef4 : t >= 2 ? 0xc8a060 : 0x5a3412, { rough: .2 })), [0, y, d / 2 + .006], [0, 0, Math.PI / 8]);   // R: a second carved ring inside the rim
    if (t >= 2) { const disc = put(g, cyl(r * .7, r * .7, .01, fixed(0xf6ecd6, { rough: .4 }), 8), [0, y, d / 2 - .004], [Math.PI / 2, 0, 0]); disc.rotation.y = Math.PI / 8; disc.rotation.order = 'XYZ'; }   // a light inlaid face so the hanja still reads on the dark rosewood
    const f = noShadow(mesh(new T.PlaneGeometry(r * 1.9, r * 1.9), pieceTex(ch, col, false))); f.position.set(0, y, d / 2 + .004); f.rotation.z = 0; g.add(f);
    return d / 2 + .006; };

  // each piece's wood is tinted a little toward its animal's colour, so the seven read apart at a glance (still a wooden piece)
  const mix = (a, b, k) => { const ch = sh => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
  function mk(o) {
    return function (sp, tier) {
      const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), r = o.r, d = .5, y = r + .14;
      if (o.base) o.base(g, L);
      const fz = piece(g, r, d, y + (o.lift || 0), o.ch, o.col, L, o.wood || mix(0xf0d8a8, o.tint != null ? o.tint : o.fur, o.tk || .45), tier);
      const yy = y + (o.lift || 0), surf = flatS(0, yy + r * .3, fz);
      const fur = pl(o.fur);
      o.feat(g, { r, y: yy, fz, fur, L, R1, R2, d });
      [-1, 1].forEach(s => { blob(g, fur, [s * (r + .06), yy - r * .1, .1], [.11, .22, .11], [0, 0, s * .5]); if (!o.noFeet) blob(g, fur, [s * r * .42, .08, .12], [.16, .08, .18]); });
      const eyes = face(g, surf, { er: .08 + r * .02, gap: r * .3, v: 0, mouth: o.mouth || 'none', mw: .06, my: .14, by: .1, bx: .12 });
      if (o.brow) brows(g, surf, r * .3, .16, .3);
      if (R1 && o.hat && o.keepHat) o.hat(g, { r, y: yy, L });   /* (2026-12-05 レビュー：汎用の帽子と SR の韓服は使わない。段は駒の素材で) */
      if (L) { const nacre = fixed(0xf2eefa, { rough: .12 }); put(g, tor(r * 1.0, .04, fixed(0xe8eef4, { rough: .08 })), [0, yy, fz - .01], [0, 0, Math.PI / 8]); put(g, tor(r * 1.0, .04, fixed(0xe8eef4, { rough: .08 })), [0, yy, -fz + .01], [0, 0, Math.PI / 8]);
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; blob(g, i % 6 === 0 ? gemM([0xff3d6e, 0x46c8a0, 0x4a8aff][(i / 6) % 3]) : nacre, [Math.cos(a) * r * .9, yy + Math.sin(a) * r * .9, fz + .01], i % 6 === 0 ? .05 : [.04, .025, .01], [0, 0, a]); }
        stars(g, yy + r + .5, r + .5); }   // SSR/UR: najeon (Korean mother-of-pearl inlay) round the face, the rims in gold, gems
      g.userData.head = [r + .5, .8, .1]; g.userData.top = [0, yy + r + .4, 0, 0];
      return alive(g, eyes);
    };
  }
  // the hanbok jacket (jeogori) and its ribbon (goreum), the SR outfit for most
  const jeogori = (g, r, y, col, L, col2) => { const m = pl(col, { rough: .7 }), m2 = pl(col2 || 0xfbfaf4, { rough: .7 });
    put(g, tor(r * .78, .07, m2), [0, y + r * .55, -.05], [Math.PI / 2 - .3, 0, 0]); [-1, 1].forEach(s => blob(g, m, [s * (r + .28), y - r * .2, 0], [.26, .36, .22], [0, 0, s * .7]));   // the collar (dongjeong) and the wide sleeves — no box behind
    [-1, 1].forEach(s => { blob(g, m, [s * (r + .1), y - r * .1, .1], [.15, .27, .15], [0, 0, s * .5]); put(g, tor(.13, .035, m2), [s * (r + .2), y - r * .32, .14], [Math.PI / 2, 0, s * .5]); });
    blob(g, pl(0xd8283c), [r * .74, y - r * .62, .3], [.09, .34, .03], [0, 0, .5]); blob(g, pl(0xd8283c), [r * .82, y - r * .7, .28], [.08, .3, .03], [0, 0, .1]); blob(g, pl(0xd8283c), [r * .66, y - r * .4, .3], [.08, .06, .04]); };

  /* チャンギパンダ — the rules' guide: a living janggi board (장기판) — the wooden board with its 9×10 lines and the palace's diagonals on
     top, a few pieces on it, the panda's ears and eye patches on the front edge, little black paws */
  const boardTex = K.decal('jg-board', 220, 240, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#e8c890'; x.fillRect(0, 0, W, H); x.strokeStyle = '#5a3a1a'; x.lineWidth = 2.5;
    const m = 14, sx = (W - 2 * m) / 8, sy = (H - 2 * m) / 9; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(m + i * sx, m); x.lineTo(m + i * sx, H - m); x.stroke(); } for (let j = 0; j <= 9; j++) { x.beginPath(); x.moveTo(m, m + j * sy); x.lineTo(W - m, m + j * sy); x.stroke(); }
    [[0, 2], [7, 9]].forEach(([a, b]) => { x.beginPath(); x.moveTo(m + 3 * sx, m + a * sy); x.lineTo(m + 5 * sx, m + b * sy); x.moveTo(m + 5 * sx, m + a * sy); x.lineTo(m + 3 * sx, m + b * sy); x.stroke(); }); });
  function board(sp, tier) {
    const g = new T.Group(), wd = pl(0xd8a868, { rough: .55 }), blk = pl(0x26262e, { rough: .7 });
    K.sq(g, wd, [0, .55, 0], [1.6, .7, 1.5], .2);
    const bd = noShadow(mesh(new T.PlaneGeometry(1.36, 1.3), boardTex)); bd.rotation.x = -Math.PI / 2; bd.position.set(0, .905, 0); g.add(bd);
    [[-.3, -.4, '楚', BLU], [.25, -.5, '車', BLU], [.0, .42, '漢', RED], [-.4, .3, '馬', RED]].forEach(([x0, z0, ch, col]) => { const pc = new T.Group(); put(pc, cyl(.11, .11, .06, pl(0xf0d8a8), 8), [0, 0, 0]); const f = noShadow(mesh(new T.CircleGeometry(.1, 8), pieceTex(ch, col, false))); f.rotation.x = -Math.PI / 2; f.position.y = .031; pc.add(f); pc.position.set(x0, .94, z0); g.add(pc); });
    [-1, 1].forEach(s => { blob(g, blk, [s * .58, .98, .58], [.16, .16, .1]); blob(g, blk, [s * .34, .66, .76], [.14, .12, .03], [0, 0, s * -.4]); blob(g, blk, [s * .86, .55, .3], [.12, .2, .12], [0, 0, s * .5]); blob(g, blk, [s * .5, .1, .4], [.18, .1, .2]); });
    const eyes = face(g, flatS(0, .68, .795), { er: .09, gap: .34, v: 0, mouth: 'smile', mw: .07, my: .2, by: .14, bx: .14 });
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 1.4, 0, 0];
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
  const BODIES = {
    board,
    // ホランギー: 卒 (the soldier, a small piece) with a tiger's ears, stripes and tail. R a scarf, SR the striped saekdong jacket
    pawn: mk({ r: .62, ch: '卒', col: BLU, fur: 0xffa040, mouth: 'smile',
      feat: (g, p) => { [-1, 1].forEach(s => { blob(g, p.fur, [s * .38, p.y + p.r * .86, 0], [.15, .15, .1]); blob(g, pl(0xfff4e6), [s * .38, p.y + p.r * .86, .05], [.08, .08, .04]); [0, 1].forEach(i => blob(g, pl(0x2a2a30), [s * (p.r - .02), p.y + .1 - i * .2, .1], [.03, .08, .12])); });
        for (let i = 0; i < 7; i++) { const a = i / 6 * 1.6; blob(g, i % 2 ? pl(0x2a2a30) : p.fur, [.62 + Math.sin(a) * .28, .2 + (1 - Math.cos(a)) * .4, -.32], [.1, .1, .1]); }
        for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4 + .2; const b = blob(g, pl(0x2a2a30), [Math.cos(a) * p.r * .97, p.y + Math.sin(a) * p.r * .97, 0], [.03, .1, .2]); b.rotation.z = a; } },
      hat: (g, p) => { put(g, tor(.34, .07, pl(0x3a6ad8)), [0, p.y - p.r * .82, .1], [Math.PI / 2, 0, 0]); },
      sr: (g, p) => { jeogori(g, p.r, p.y, 0xffffff, p.L, 0xd8283c); [-1, 1].forEach(s => [0, 1, 2, 3, 4].forEach(i => put(g, tor(.15 - i * .005, .02, pl([0xd8283c, 0xffd030, 0x2a9a4a, 0x3a6ad8, 0xff8fb0][i])), [s * (p.r + .1), p.y - .3 + i * .06, .1], [Math.PI / 2, 0, s * .5]))); } }),
    // シジャンピョン: 馬 with the rabbit's long ears; R a straw hat of the market, SR a merchant's vest and a bundle
    horse: mk({ r: .72, ch: '馬', col: RED, fur: 0xfaf6f2, mouth: 'w', lift: .16, noFeet: true,
      base: (g, L) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { put(g, cyl(.05, .06, .22, pl(0xfaf6f2), 10), [a * .26, .11, c * .1]); put(g, cyl(.065, .07, .06, pl(0x4a3a30), 10), [a * .26, .03, c * .1]); }),   // the horse piece trots on four little hooves
      feat: (g, p) => { [-1, 1].forEach(s => { blob(g, p.fur, [s * .2, p.y + p.r + .3, -.04], [.1, .34, .08], [0, 0, -s * .15]); blob(g, pl(0xffb6cc), [s * .2, p.y + p.r + .3, .02], [.05, .26, .03], [0, 0, -s * .15]); }); },
      hat: (g, p) => hat(g, 'straw', [0xe8c878, 0xe83a5a], p.L, [0, p.y + p.r - .02, 0], .7),
      sr: (g, p) => { jeogori(g, p.r, p.y, 0x8a5a38, p.L, 0xfbfaf4); if (p.L) { const nr = new T.Group(); put(nr, tor(.1, .025, goldM()), [0, 0, 0]); blob(nr, gemM(0x46c8a0), [0, -.16, 0], [.07, .09, .05]); for (let i = 0; i < 5; i++) put(nr, cyl(.012, .012, .3, pl(0xd8283c), 4), [-.06 + i * .03, -.38, 0]); nr.position.set(p.r * .62, p.y - p.r * .55, .32); g.add(nr); }   /* SSR: a jade norigae with its red tassel */ const b = blob(g, pl(0x3a6ad8), [-.6, p.y + .5, -.4], [.3, .26, .24]); put(g, tor(.1, .03, pl(0xd8283c)), [-.6, p.y + .76, -.4], [0, 0, 0]); } }),
    // ソンビヅル: 象 with the crane's red crown, white wings and long beak — the scholar (seonbi); R the gat, SR the white dopo robe
    elephant: mk({ r: .72, ch: '象', col: BLU, fur: 0xfbfaf4, lift: .45, noFeet: true,
      base: (g, L) => [-1, 1].forEach(s => { put(g, cyl(.035, .035, .62, pl(0x2a2a30), 8), [s * .2, .31, .05]); put(g, cyl(.04, .04, .06, pl(0x2a2a30), 8), [s * .2, .46, .05]); [-.5, 0, .5].forEach(a => put(g, cyl(.02, .02, .2, pl(0x2a2a30), 6), [s * .2 + Math.sin(a) * .08, .02, .05 + Math.cos(a) * .08], [Math.PI / 2, 0, -a])); }),   // the crane's long legs
      feat: (g, p) => { blob(g, pl(0xd8283c), [0, p.y + p.r - .04, .04], [.14, .08, .1]); put(g, cone(.05, .36, pl(0x5a5a6a), 10), [0, p.y + p.r * .1, p.fz + .16], [Math.PI / 2 + .4, 0, 0]);
        [-1, 1].forEach(s => { blob(g, p.fur, [s * (p.r + .3), p.y + .2, -.1], [.12, .56, .3], [0, 0, s * .9]); blob(g, pl(0x2a2a30), [s * (p.r + .62), p.y + .44, -.1], [.08, .2, .24], [0, 0, s * .9]); }); [-1, 1].forEach(s => put(g, cyl(.025, .025, .3, pl(0x5a5a6a), 6), [s * .2, .0, .0])); },
      hat: (g, p) => hat(g, 'gat', [0x8a5a3a], p.L, [0, p.y + p.r - .02, 0], .8),
      sr: (g, p) => { jeogori(g, p.r, p.y, 0xfbfaf4, p.L, 0x2a2a38); put(g, cyl(.012, .012, .7, pl(0x1e5ab0), 6), [p.r + .02, p.y - p.r * .5, .2]); blob(g, pl(0x1e5ab0), [p.r + .02, p.y - p.r * .5 - .36, .2], [.04, .08, .04]); } }),
    // チンドワン: 包 (the cannon) with the Jindo dog's pointed ears and curled tail — the loyal guard; R a helmet, SR the armour
    cannon: mk({ r: .72, ch: '包', col: RED, fur: 0xf0e0c8, brow: true, mouth: 'smile',
      base: (g, L) => { const bm = fixed(0x3a3d48, { rough: .35 }); put(g, cyl(.13, .17, 1.2, bm, 16), [-.55, 1.2, -.42], [0, 0, .7]); put(g, tor(.14, .03, pl(0xc8962a)), [-.92, 1.62, -.42], [0, Math.PI / 2, .7]); },   // the cannon's barrel over the shoulder
      feat: (g, p) => { [-1, 1].forEach(s => put(g, cone(.14, .3, p.fur, 10), [s * .32, p.y + p.r + .06, 0], [0, 0, -s * .2])); blob(g, fixed(INK), [0, p.y + .02, p.fz + .02], [.05, .035, .02]);
        put(g, tor(.22, .1, p.fur, Math.PI * 1.6), [.9, .62, -.2], [0, Math.PI / 2 - .7, .3]); },
      hat: (g, p) => hat(g, 'helmet', [0x3a6ad8, p.L ? 0xffd65a : 0xc8ccd8], p.L, [0, p.y + p.r - .02, 0], .75),
      sr: (g, p) => { jeogori(g, p.r, p.y, 0x3a6ad8, p.L, 0xffd65a); for (let i = 0; i < 9; i++) { const a = Math.PI / 8 + i * Math.PI / 4; blob(g, pl(0xffd65a), [Math.cos(a) * p.r * 1.0, p.y + Math.sin(a) * p.r * 1.0, .27], .035); } } }),
    // カッチー: 車 (the chariot) with the magpie's black-and-white wings and long tail — the bringer of good news; R a scroll, SR a courier's vest
    chariot: mk({ r: .72, ch: '車', col: BLU, fur: 0x26262e, lift: .1, noFeet: true,
      base: (g, L) => [-1, 1].forEach(s => { const wm = pl(0x8a5a38, { rough: .5 }); put(g, tor(.3, .05, wm), [s * .62, .32, .05], [0, Math.PI / 2, 0]); for (let i = 0; i < 6; i++) put(g, mesh(new T.BoxGeometry(.03, .56, .03), wm), [s * .62, .32, .05], [i * Math.PI / 6, 0, 0]); put(g, cyl(.06, .06, .1, pl(0x3a6ad8), 10), [s * .62, .32, .05], [0, 0, Math.PI / 2]); }),   // the chariot's wheels
      feat: (g, p) => { put(g, cone(.07, .22, pl(0x3a3a48), 10), [0, p.y + p.r * .12, p.fz + .1], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => { blob(g, p.fur, [s * (p.r + .1), p.y + .05, -.05], [.1, .36, .24], [0, 0, s * .3]); blob(g, pl(0xfbfaf4), [s * (p.r + .14), p.y - .1, 0], [.06, .18, .14], [0, 0, s * .3]); });
        const tl = new T.Group(); blob(tl, p.fur, [0, 0, 0], [.1, .7, .05]); blob(tl, pl(0x3a6ad8), [0, .55, .01], [.08, .24, .04]); tl.position.set(1.0, .55, -.25); tl.rotation.z = -.9; g.add(tl); },
      keepHat: true, hat: (g, p) => { const sc = new T.Group(); put(sc, cyl(.07, .07, .42, pl(0xfff4dc), 16), [0, 0, 0], [0, 0, Math.PI / 2]); [-1, 1].forEach(s => put(sc, cyl(.05, .05, .08, pl(0x8a5a3a), 10), [s * .25, 0, 0], [0, 0, Math.PI / 2])); sc.position.set(-p.r - .2, p.y - .2, .3); g.add(sc); },
      sr: (g, p) => { jeogori(g, p.r, p.y, 0x3a6ad8, p.L, 0xfbfaf4); } }),
    // タングンベア: 士 (the guard of the palace, a small piece) with the bear's round ears — the bear of the founding myth; R the garlic and
    // mugwort of the hundred days, SR the shaman's robe and a bronze mirror
    guard: mk({ r: .62, ch: '士', col: RED, fur: 0x7a5a46, mouth: 'smile', lift: .14,
      base: (g, L) => { const st = pl(0xc8a878, { rough: .6 }); put(g, mesh(new T.BoxGeometry(1.2, .08, .8), st), [0, .04, 0]); put(g, mesh(new T.BoxGeometry(.9, .08, .6), st), [0, .12, 0]); },   // the guard stands on the palace's stone steps
      feat: (g, p) => { [-1, 1].forEach(s => { blob(g, p.fur, [s * .42, p.y + p.r * .82, 0], [.15, .15, .1]); blob(g, pl(0xf0dcc8), [s * .42, p.y + p.r * .82, .05], [.08, .08, .04]); }); blob(g, fixed(INK), [0, p.y + .02, p.fz + .02], [.05, .035, .02]); },
      keepHat: true, hat: (g, p) => { const gar = new T.Group(); blob(gar, pl(0xfbfaf4), [0, 0, 0], [.12, .1, .12]); put(gar, cone(.04, .12, pl(0xd8e0b0), 8), [0, .12, 0]); gar.position.set(-p.r - .16, p.y - .1, .3); g.add(gar);
        const mug = new T.Group(); [-.3, 0, .3].forEach(a => blob(mug, pl(0x6a9a5a), [Math.sin(a) * .08, .1, 0], [.04, .14, .02], [0, 0, a])); mug.position.set(p.r + .14, p.y - .2, .3); g.add(mug); },
      sr: (g, p) => { jeogori(g, p.r, p.y, 0xd8283c, p.L, 0xfbfaf4); const mr = put(g, cyl(.16, .16, .03, fixed(0xc8962a, { rough: .35 }), 24), [-p.r - .14, p.y - .5, .32], [Math.PI / 2, 0, 0]); put(g, tor(.16, .02, pl(0xd8283c)), [-p.r - .14, p.y - .5, .34]); } }),
    // ヘチオー (UR): 將 (the general, the biggest piece) standing in the palace (the diagonal lines on its base), with the haechi's horn and
    // green scales — the guardian beast of Seoul; R a crown, SR the royal red robe with the dragon roundel, UR gold, the cape, the stars
    general: mk({ r: .86, ch: '楚', col: BLU, fur: 0x5ac8a0, brow: true, lift: .08,
      base: (g, L) => { const bm = pl(0xe8d0a0, { rough: .6 }); put(g, mesh(new T.BoxGeometry(1.6, .08, 1.2), bm), [0, .04, 0]); const ln = pl(0x8a5a38); [[1, .6], [-1, .6]].forEach(([s]) => { const l = put(g, mesh(new T.BoxGeometry(1.9, .015, .03), ln), [0, .085, 0]); l.rotation.y = s * .64; }); put(g, mesh(new T.BoxGeometry(1.6, .015, .03), ln), [0, .085, .58]); put(g, mesh(new T.BoxGeometry(1.6, .015, .03), ln), [0, .085, -.58]); },
      feat: (g, p) => { put(g, cone(.08, .36, pl(0xfff4dc), 12), [0, p.y + p.r + .14, 0]); for (let i = 0; i < 10; i++) { const a = -1.3 + i * .29; blob(g, p.fur, [Math.sin(a) * (p.r + .02), p.y + Math.cos(a) * (p.r + .02), -.12], [.1, .1, .1]); }
        blob(g, fixed(INK), [0, p.y, p.fz + .02], [.06, .04, .02]); },
      hat: (g, p) => { const hg = new T.Group(); HATS.crown(hg, [0xffd65a, 0xffffff], p.L); hg.scale.setScalar(.9); hg.position.set(0, p.y + p.r + .12, .02); g.add(hg); },
      sr: (g, p) => { jeogori(g, p.r, p.y, 0xb8202e, p.L, 0xffd65a); const rd = put(g, cyl(.2, .2, .02, pl(0xffd65a), 24), [0, p.y - .1, -.26], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => put(g, cyl(.17, .17, .02, pl(0xffd65a), 24), [s * (p.r + .2), p.y + .1, .12], [Math.PI / 2, 0, s * .5])); } }),
  };
  AtlasBoss3D.body('janggi', (sp, tier) => { const b = (BODIES[sp.m.body] || BODIES.pawn)(sp, tier); return b; });
  AtlasBoss3D.guide('jangpanda', 'janggi', { body: 'board', c: [0xd8a868, 0x26262e, 0xc8202e] });
})();
