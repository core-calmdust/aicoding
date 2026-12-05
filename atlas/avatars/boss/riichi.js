/* アトラモ（ボス）の体 — 麻雀（riichi）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：4体がそれぞれ麻雀の別の要素そのもの —
     スズメチュン＝索子の竹でできた一索の鳥 / バブコニャン＝五筒の牌（2026-11-28 の合格作をそのまま移した）/
     キクチホー＝雀卓（緑の羅紗・四方の山・前板が顔、目は一筒の輪）/ サンゲンドラ（UR）＝三元牌の竜（頭が白・胴が發・尾が中）。
   R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const IVORY = 0xf6f1e4, BACK = 0x2a5aa8, RED = '#d8283c', GRN = '#1e8a50', BLU = '#2a477a';
  /* ---- tile faces (canvas): 中 發 白, 一索 (the bird), 五筒 (red five at SR), 一筒, 東南西北 ---- */
  const FACES = {};
  const faceTex = (f, gold) => { const key = f + (gold ? 'g' : ''); if (FACES[key]) return FACES[key];
    const W = 160, H = 212, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = gold ? '#fff4d6' : '#f8f4e8'; x.fillRect(0, 0, W, H);
    const ring = (cx, cy, r, col, c2) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#f8f4e8'; x.beginPath(); x.arc(cx, cy, r * .64, 0, 7); x.fill(); x.fillStyle = c2 || col; x.beginPath(); x.arc(cx, cy, r * .3, 0, 7); x.fill(); };
    const glyph = (ch, col, sz) => { x.fillStyle = col; x.font = `900 ${sz || 128}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, W / 2, H / 2 + 8); };
    if (f === 'chun') glyph('中', RED);
    else if (f === 'hatsu') glyph('發', GRN);
    else if (f === 'haku') { x.strokeStyle = BLU; x.lineWidth = 7; x.strokeRect(12, 14, W - 24, H - 28); }
    else if (f === 'p5' || f === 'p5r') { const o = f === 'p5r' ? RED : '#2f6fd0'; [[.27, .22], [.73, .22], [.27, .78], [.73, .78]].forEach(([u, v]) => ring(W * u, H * v, W * .18, f === 'p5r' ? o : (u < .5) === (v < .5) ? o : GRN)); ring(W * .5, H * .5, W * .2, RED); }
    else if (f === 'p1') { ring(W / 2, H / 2, W * .38, BLU, RED); }
    else if (f === 's1') {   // 一索: the little bird
      x.fillStyle = GRN; x.beginPath(); x.ellipse(80, 118, 36, 44, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(50, 148); x.lineTo(20, 186); x.lineTo(62, 162); x.fill(); x.beginPath(); x.moveTo(110, 148); x.lineTo(140, 186); x.lineTo(98, 162); x.fill();
      x.fillStyle = RED; x.beginPath(); x.arc(80, 66, 22, 0, 7); x.fill(); x.beginPath(); x.moveTo(98, 62); x.lineTo(122, 70); x.lineTo(98, 76); x.fill();
      x.fillStyle = '#f8f4e8'; x.beginPath(); x.arc(85, 62, 6, 0, 7); x.fill(); x.fillStyle = BLU; x.fillRect(56, 104, 48, 9); x.fillRect(56, 126, 48, 9); }
    else if ('ESWN'.includes(f) && f.length === 1) glyph({ E: '東', S: '南', W: '西', N: '北' }[f], '#1a1a22');
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (FACES[key] = t); };
  // a standing tile w × h (depth d), the face toward +z, centre at the origin; back = the table's blue (or gold)
  const tile = (f, w, h, d, o = {}) => { const g = new T.Group(); d = d || w * .62;
    // the tile's material ladder (2026-12-05): N/R bone-white face (R polished) on the blue back → SR the old bone-and-bamboo tile: an ivory-toned face
    // dovetailed onto caramel bamboo → SSR/UR an ivory face on a back of real polished jade, a gold seam between them
    const t = o.t || 0, faceM = t >= 3 ? fixed(0x8ad6aa, { rough: .05 }) : t >= 2 ? fixed(0xe8c68a, { rough: .1 }) : fixed(IVORY, { rough: t >= 1 ? .2 : .35 }), backM = t >= 3 ? fixed(0x1e8a5a, { rough: .05 }) : t >= 2 ? fixed(0xc08a44, { rough: .12 }) : fixed(o.back || BACK, { rough: .3 });
    K.sq(g, faceM, [0, 0, d * .16], [w, h, d * .68], .28); K.sq(g, backM, [0, 0, -d * .3], [w * .985, h * .985, d * .42], .28);
    if (t >= 3) put(g, mesh(new T.BoxGeometry(w * 1.0, h * 1.0, d * .06), goldM()), [0, 0, -d * .08]);
    if (f) { const pf = mesh(new T.PlaneGeometry(w * .86, h * .88), M({ map: faceTex(f, o.goldFace), roughness: .45, color: TINT[o.t || 0] })); pf.position.z = d * .5 + .004; noShadow(pf); g.add(pf); }
    return g; };
  const TINT = [0xffffff, 0xffffff, 0xe8c68a, 0x96dcb4];   // the face's tone per tier: bone, bone, aged ivory, jade
  const mjT = (f, s = .4, o) => tile(f, s * .75, s, s * .55, o);
  // the bamboo of 索子: a green stick with two joints (gold at SSR)
  const bamboo = (len, L, r = .05) => { const g = new T.Group(), m = pl(0x2f9a5a, { rough: .55 }), j = L ? fixed(0xd8a03a) : pl(0x1e6a3c);
    put(g, cyl(r, r, len, m, 12), [0, len / 2, 0]); blob(g, m, [0, len, 0], [r, r * .6, r]); blob(g, m, [0, 0, 0], [r, r * .6, r]); [.32, .68].forEach(k => put(g, tor(r * 1.04, r * .28, j), [0, len * k, 0], [Math.PI / 2, 0, 0])); return g; };
  // a 点棒 (point stick): ivory, its dots (1,000 = one red dot; the riichi stick)
  const tenbou = (len, L, dots = 1) => { const g = new T.Group(); K.sq(g, fixed(IVORY, { rough: .35 }), [0, len / 2, 0], [.08, len, .05], .3);
    if (dots === 1) [-1, 1].forEach(s => blob(g, fixed(0xd8283c), [0, len * .5, s * .026], [.026, .026, .006]));
    else for (let i = 0; i < dots; i++) [-1, 1].forEach(s => blob(g, fixed(0x2a2a38), [0, len * (.25 + i * .5 / Math.max(1, dots - 1)), s * .026], [.016, .016, .005]));
    return g; };
  const stars = () => {};   // (2026-12-05 レビュー：頭の後ろのキラキラの弧は実質の光輪なので出さない。格は体の素材で)
  const brows = (g, surf, gap, v, k = .32) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };

  /* バブコニャン (2026-11-28, 合格): the cat IS a 五筒 tile — cat's ears, whiskers, a 千点棒 tail. R the merchant's top hat, SR the red five
     (赤五筒, the dora), SSR a gilded back. (Moved here from sp-boss.js unchanged.) */
  const pinFace = red => K.decal('mjb-p5' + (red ? 'r' : ''), 160, 200, (x, W, H) => { x.clearRect(0, 0, W, H);
    const ring = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#fffefa'; x.beginPath(); x.arc(cx, cy, r * .64, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r * .3, 0, 7); x.fill(); };
    const o = red ? '#d8283c' : '#2f6fd0', ce = '#d8283c';
    [[.27, .24], [.73, .24], [.27, .78], [.73, .78]].forEach(([u, v]) => ring(W * u, H * v, W * .19, red ? o : (u < .5) === (v < .5) ? o : '#1e8a50')); ring(W * .5, H * .51, W * .21, ce); });
  function neko(sp, tier) {
    const L = tier >= 3, g = new T.Group();
    const Tw = L ? fixed(0x8ad6aa, { rough: .05 }) : tier >= 2 ? fixed(0xe8c68a, { rough: .1 }) : pl(0xfffefa, { under: 0xe8eef0, uk: .35, rough: .5 }), Tb = L ? fixed(0x1e8a5a, { rough: .05 }) : tier >= 2 ? fixed(0xc08a44, { rough: .12 }) : pl(0x2a5aa8, { under: 0x4a7ad0, uk: .4, rough: .6 }), pink = pl(0xffb0c0);   // (SR: ivory face on caramel bamboo; SSR: a jade back)
    const c = V3(0, 1.0, 0), S = [1.2, 1.56, .6];
    K.sq(g, Tw, [c.x, c.y, c.z + .07], S, .34); K.sq(g, Tb, [c.x, c.y, c.z - .3], [1.16, 1.52, .34], .34);
    const front = K.sqs(c, S, .34), fz = c.z + S[2] / 2 + .072;
    const pf = noShadow(mesh(new T.PlaneGeometry(.66, .82), pinFace(tier >= 2))); pf.position.set(0, c.y - .28, fz); g.add(pf); if (tier >= 2) { pf.material = pf.material.clone(); pf.material.color.set(TINT[tier]); }
    [-1, 1].forEach(s => { const e = put(g, cone(.2, .36, Tw, 4), [s * .4, 1.86, .06], [0, Math.PI / 4, -s * .28]); e.scale.z = .5;
      const ei = put(g, cone(.11, .2, pink, 4), [s * .39, 1.84, .14], [0, Math.PI / 4, -s * .28]); ei.scale.z = .35; });
    [-1, 1].forEach(s => [0, 1].forEach(i => put(g, cyl(.008, .008, .3, fixed(0x9aa0b0), 6), [s * .44, 1.18 - i * .07, fz + .02], [0, 0, Math.PI / 2 + s * (i ? -.12 : .12)])));
    [-1, 1].forEach(s => { blob(g, Tb, [s * .68, .98, .1], [.13, .2, .13], [0, 0, s * .5]); blob(g, Tb, [s * .3, .1, .08], [.18, .1, .2]); });
    const tl = new T.Group(); K.sq(tl, fixed(0xf6f1e4, { rough: .35 }), [0, .45, 0], [.12, .95, .07], .3); blob(tl, fixed(0xd8283c), [0, .62, .04], [.04, .04, .01]); blob(tl, fixed(0xd8283c), [0, .62, -.04], [.04, .04, .01]);
    tl.position.set(.5, .3, -.5); tl.rotation.set(-.35, 0, -.7); g.add(tl);
    const eyes = face(g, (u, v) => { const r = front(u, v + .32); r.p.z += .07; return r; }, { er: .09, gap: .22, v: .06, mouth: 'w', mw: .1, by: .12, bx: .16 });
    if (tier >= 2) { const sb = new T.Group(), fr = pl(0x6a3a20, { rough: .5 }); K.sq(sb, fr, [0, 0, 0], [.7, .34, .06], .2); for (let i = 0; i < 5; i++) { put(sb, cyl(.008, .008, .3, fixed(0x3a2a20), 6), [-.26 + i * .13, 0, .04]); [-1, 1].forEach(k => blob(sb, pl(0xd8283c), [-.26 + i * .13, k * .06, .05], [.05, .03, .04])); } sb.position.set(-.86, .62, .3); sb.rotation.set(0, .4, 1.2); g.add(sb); }   // SR: the merchant's soroban
    if (tier >= 1) { const hg = new T.Group(); HATS.tophat(hg, [0x2a2a38, 0xd8283c], L); hg.scale.setScalar(.72); hg.position.set(0, 1.78, -.04); hg.rotation.z = -.1; g.add(hg); }
    g.userData.head = [1.3, .62, .1]; g.userData.top = [0, 2.0, .1, 0];
    return alive(g, eyes);
  }

  /* スズメチュン (Lv.1–3): the bird of 一索 built of 索子 — a body that IS a fat bamboo joint, wings and tail fanned from bamboo sticks,
     a crest of three sprouts; the head painted like the tile's bird (a red cap, the cream face). R a woven bamboo 笠 with a 一索 tile
     pinned on, SR a ruff of little 索子 tiles and the red scarf, SSR / UR gold bamboo and the stars */
  function sou(sp, tier) {
    const m = sp.m, L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    const bam = L ? fixed(0x2aa86a, { rough: .05 }) : tier >= 2 ? M({ map: K.decal('mj-spotbam', 64, 64, (x, W) => { x.fillStyle = '#b89050'; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(90,45,20,.8)'; [[10, 12], [40, 8], [26, 30], [50, 40], [12, 48], [36, 56]].forEach(([u, v]) => { x.beginPath(); x.ellipse(u, v, 6, 4, .4, 0, 7); x.fill(); }); }).map, roughness: .12 }) : pl(0x3aa860, { rough: tier >= 1 ? .3 : .55 }),   /* SR: spotted bamboo (湘妃竹), the prized one */ joint = L ? fixed(0xd8a03a) : pl(0x1e6a3c), cream = pl(0xfff4e0), red = pl(0xd8283c), brown = pl(0xb8865a);
    // the body: one thick joint of bamboo (a little barrel), the node rings, a cut top
    put(g, cyl(.5, .54, .96, bam, 40), [0, .62, 0]); [.16, 1.08].forEach(y => put(g, tor(.53 - (y > 1) * .04, .05, joint), [0, y, 0], [Math.PI / 2, 0, 0]));
    blob(g, cream, [0, .66, .46], [.3, .32, .1]);   // the breast
    [[-.18, .35], [.12, .82], [-.05, .55]].forEach(([x0, y0]) => blob(g, pl(0x7ac890), [x0, y0, .5], [.05, .02, .02]));   // the bamboo's streaks
    // the head: the tile bird's — red cap, cream face, little beak
    const hc = V3(0, 1.62, .02), HR = [.6, .54, .54];
    blob(g, brown, [hc.x, hc.y, hc.z], HR); blob(g, red, [0, 1.86, -.06], [.5, .3, .46]); blob(g, pl(0xd8a878), [0, 1.5, .3], [.36, .26, .26]);
    put(g, cone(.09, .22, pl(0xffa83a), 16), [0, 1.5, .66], [Math.PI / 2, 0, 0]);
    // the crest: three bamboo sprouts
    [-.35, 0, .35].forEach(a => { const b = bamboo(a ? .3 : .38, L, .035); b.position.set(Math.sin(a) * .1, 2.06, -.08); b.rotation.set(-.2, 0, -a); g.add(b); });
    // the wings: fans of bamboo sticks; the tail: three long sticks
    [-1, 1].forEach(s => [0, 1, 2].forEach(i => { const b = bamboo(.62 - i * .08, L, .045); b.position.set(s * .5, .62, .1 - i * .14); b.rotation.set(-.15, 0, -s * (.85 + i * .38)); g.add(b); }));
    [-.45, 0, .45].forEach(a => { const b = bamboo(.78, L, .05); b.position.set(0, .4, -.42); b.rotation.set(-1.0, 0, a); g.add(b); });
    [-1, 1].forEach(s => { put(g, cyl(.03, .03, .12, pl(0xffa83a), 8), [s * .2, .1, .18]); blob(g, pl(0xffa83a), [s * .2, .04, .26], [.12, .04, .12]); });
    const eyes = face(g, ell(hc, HR), { er: .09, gap: .2, v: .04, mouth: 'none', by: .1, bx: .13 });
    if (R1) {   // a woven bamboo 笠 with a little 一索 tile pinned on the front
      const km = pl(0xd8b870, { rough: .95 }); const kc = put(g, cone(.74, .34, km, 36), [0, 2.2, -.02]); put(g, tor(.72, .025, L ? fixed(0xd8a03a) : pl(0xa8884a)), [0, 2.04, -.02], [Math.PI / 2, 0, 0]);
      const t = mjT('s1', .3, { t: tier }); t.position.set(0, 2.14, .52); t.rotation.x = -.5; g.add(t); }
    if (R2) {   // SR: a ruff of little 索子 tiles round the neck (more pieces of the game)
      for (let i = 0; i < 7; i++) { const a = -1.3 + i * (2.6 / 6), t = mjT(null, .2, { t: tier }); t.position.set(Math.sin(a) * .5, 1.12, Math.cos(a) * .44); t.rotation.set(-.35, a, 0); g.add(t);
        const st = put(g, cyl(.012, .012, .1, pl(0x2f9a5a), 6), [Math.sin(a) * .5 + Math.sin(a) * .04, 1.12, Math.cos(a) * .44 + Math.cos(a) * .04]); st.rotation.set(-.35, a, 0); }
    }   /* (SR: the ruff of 索子 tiles only — no scarf or coat: the body itself is the spotted bamboo) */
    if (L) { blob(g, goldM(), [0, .86, .55], [.09, .09, .04]); [.16, 1.08].forEach(y => { put(g, tor(.55 - (y > 1) * .04, .04, goldM()), [0, y, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(g, i % 2 ? gemM(0x46c8a0) : fixed(0xf2eefa, { rough: .12 }), [Math.sin(a) * .56, y, Math.cos(a) * .52], .045); } }); stars(g, 2.1); }   // SSR: the bamboo's nodes in gold set with jade and pearl
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, R1 ? 2.4 : 2.25, 0, 0];
    return alive(g, eyes);
  }

  /* キクチホー (Lv.7–9): the mahjong table itself (菊池寛 and the 日本麻雀連盟, 1929) — a square table, green felt on top with the four
     walls of tiles and the dice, the front board is the face with 一筒 rings for the owl's eyes, ear tufts, little wooden wings and legs.
     R the tufts become 点棒 and a riichi stick lies on the felt, a fountain pen in the wing; SR an indigo 羽織 cloth round the table with a
     white chrysanthemum crest (菊), round glasses; SSR / UR a gold frame, the stars */
  function table(sp, tier) {
    const m = sp.m, L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    // the table's ladder: N plain wood → R polished → SR black urushi lacquer (the crest inlaid in white) → UR the urushi with gold maki-e edges
    const wood = tier >= 2 ? fixed(0x1a1214, { rough: .06 }) : pl(0x8a5a38, { rough: tier >= 1 ? .3 : .6 }), dark = tier >= 2 ? fixed(0x2a1a14, { rough: .08 }) : pl(0x5a3a24, { rough: .6 }), felt = pl(0x1f7a4a, { rough: .95 });
    const W = 1.5, D = 1.3, y0 = .32, H = .9;
    // the legs
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { put(g, cyl(.07, .06, y0 + .1, dark, 10), [a * .6, (y0 + .1) / 2, b * .5]); blob(g, dark, [a * .6, .04, b * .5 + .04], [.12, .05, .14]); });
    // the box: the apron (the face) and the top
    K.sq(g, wood, [0, y0 + H / 2, 0], [W, H, D], .2);
    const top = y0 + H; K.sq(g, wood, [0, top + .02, 0], [W + .1, .1, D + .1], .25);
    put(g, mesh(new T.BoxGeometry(W - .1, .02, D - .1), felt), [0, top + .07, 0]);
    // the four walls (山): two rows of face-down tiles along each side of the felt
    const back = fixed(BACK, { rough: .3 }), wallT = (x0, z0, ry) => { const t = new T.Group(); K.sq(t, fixed(IVORY, { rough: .35 }), [0, .02, 0], [.1, .04, .14], .3); K.sq(t, back, [0, .065, 0], [.1, .05, .14], .3); t.position.set(x0, top + .08, z0); t.rotation.y = ry; return t; };
    for (let i = 0; i < 9; i++) { const u = -.48 + i * .12; g.add(wallT(u, -.46, 0)); g.add(wallT(u, .46, 0)); g.add(wallT(-.6, u * .78, Math.PI / 2)); g.add(wallT(.6, u * .78, Math.PI / 2)); }
    // the dice in the middle and the round's 起家 marker
    [[-.08, .02, .3], [.08, -.04, -.2]].forEach(([x0, z0, r]) => { const d = new T.Group(); K.sq(d, fixed(0xfffcf6), [0, 0, 0], [.1, .1, .1], .3); blob(d, fixed(0xd8283c), [0, .052, 0], [.022, .006, .022]); d.position.set(x0, top + .13, z0); d.rotation.y = r; g.add(d); });
    // the owl: ear tufts (feathers, or 点棒 from R), little wooden wings, a beak; the face on the front board, 一筒 rings round the eyes
    [-1, 1].forEach(s => { if (R1) { const t = tenbou(.5, L); t.position.set(s * .58, top + .02, -.38); t.rotation.set(-.15, 0, -s * .35); g.add(t); }
      else put(g, cone(.12, .38, dark, 8), [s * .6, top + .2, -.4], [-.1, 0, -s * .4]);
      blob(g, wood, [s * .86, y0 + .52, .02], [.1, .3, .36], [0, 0, s * .25]); });
    const fz = D / 2 + .004, surf = flatS(0, y0 + H * .52, fz);
    [-1, 1].forEach(s => { const at = (r, w, col, d) => put(g, tor(r, w, fixed(col, { rough: .4 })), [s * .3, y0 + H * .58, fz + d]); at(.2, .035, L ? 0xffd65a : 0x2a477a, .01); at(.15, .022, 0xd8283c, .015); at(.25, .02, 0x1e8a50, .008);
      put(g, cyl(.19, .19, .01, fixed(0xf8f4e8), 32), [s * .3, y0 + H * .58, fz], [Math.PI / 2, 0, 0]); });
    put(g, cone(.07, .16, pl(0xf0b030), 4), [0, y0 + H * .44, fz + .05], [Math.PI, 0, 0]).scale.z = .6;
    const eyes = face(g, flatS(0, y0 + H * .58, fz + .012), { er: .1, gap: .3, v: 0, mouth: 'none', blush: true, by: .2, bx: .12 });
    if (sp.rank >= .55) brows(g, flatS(0, y0 + H * .58, fz + .02), .3, .25, .25);
    if (R1) { const r = tenbou(.6, L); r.position.set(-.3, top + .12, .22); r.rotation.set(Math.PI / 2, 0, 1.3); g.add(r);
      const pen = new T.Group(); put(pen, cyl(.035, .035, .4, fixed(0x1a1a22, { rough: .3 }), 12), [0, 0, 0]); put(pen, cone(.035, .1, goldM(), 12), [0, -.25, 0], [Math.PI, 0, 0]); pen.position.set(-.95, y0 + .5, .3); pen.rotation.z = -.5; g.add(pen); }
    if (R2) {   // SR: the 菊 crest inlaid on the lacquered table, and round glasses (the writer)
      const mon = noShadow(mesh(new T.PlaneGeometry(.3, .3), K.decal('mjr-kiku', 128, 128, (x, Wd) => { x.clearRect(0, 0, Wd, Wd); x.fillStyle = '#fbfaf4';
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.save(); x.translate(Wd / 2, Wd / 2); x.rotate(a); x.beginPath(); x.ellipse(0, -Wd * .27, Wd * .06, Wd * .2, 0, 0, 7); x.fill(); x.restore(); }
        x.beginPath(); x.arc(Wd / 2, Wd / 2, Wd * .12, 0, 7); x.fill(); x.fillStyle = '#2a3a6a'; x.beginPath(); x.arc(Wd / 2, Wd / 2, Wd * .06, 0, 7); x.fill(); }))); mon.position.set(0, y0 + .2, D / 2 + .012); g.add(mon);
      [-1, 1].forEach(s => put(g, tor(.27, .018, fixed(L ? 0xffd65a : 0x2a2233)), [s * .3, y0 + H * .58, fz + .04])); put(g, cyl(.01, .01, .12, fixed(L ? 0xffd65a : 0x2a2233), 6), [0, y0 + H * .6, fz + .04], [0, 0, Math.PI / 2]); }
    if (L) { const lamp = new T.Group(); put(lamp, cyl(.012, .012, .14, fixed(0x2a2233), 6), [0, .02, 0]); put(lamp, cone(.4, .26, goldM(), 24, true), [0, -.08, 0]); blob(lamp, fixed(0xfff6c8, { glow: .6 }), [0, -.18, 0], .1); lamp.position.set(0, top + .7, 0); g.add(lamp); stars(g, top + .9, 1.5); }
    g.userData.head = [1.5, .9, .1]; g.userData.top = [0, top + (R1 ? .6 : .4), 0, 0];
    return alive(g, eyes);
  }

  /* サンゲンドラ (Lv.10, UR): the dragon of the three dragon tiles (三元牌, the 大三元 yakuman) — the head IS 白 (the blank tile: its frame
     holds the face), the body IS 發, the tail a chain ending in 中; horns, whiskers, claws and a row of little tiles down the back.
     R the horns become 点棒 and it holds the dragon's pearl (a 一筒), SR a red robe with the gold collar, SSR / UR gilded backs, the crown
     of the three dragons and the stars */
  function sangen(sp, tier) {
    const m = sp.m, L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    const scale = tier >= 2 ? fixed(0x0c5a3a, { rough: .07 }) : pl(0x2f8a5a, { rough: tier >= 1 ? .3 : .55 }), belly = pl(0xf0f8e8), redM = pl(0xd8283c);
    // the body: a big 發 tile, a little leaning back; feet and claws
    const body = tile('hatsu', .92, 1.16, .5, { t: tier }); body.position.set(0, .72, -.02); body.rotation.x = -.06; g.add(body);
    [-1, 1].forEach(s => { blob(g, scale, [s * .32, .1, .12], [.18, .1, .22]); [-1, 0, 1].forEach(k => put(g, cone(.035, .1, fixed(0xfffaf0), 8), [s * .32 + k * .08, .08, .34], [Math.PI / 2, 0, 0]));
      blob(g, scale, [s * .58, .86, .14], [.12, .22, .12], [0, 0, s * .6]); [-1, 1].forEach(k => put(g, cone(.03, .09, fixed(0xfffaf0), 8), [s * .68 + k * .04, .66, .2], [Math.PI * .8, 0, 0])); });
    // the tail: smaller tiles curling away behind to the right, ending in 中
    [['', .5, .5, .34, -.42, -.3], ['', .4, .78, .26, -.62, -.7], ['chun', .44, 1.0, .5, -.66, -1.2]].forEach(([f, s, x0, y1, z0, ry]) => { const t = mjT(f || null, s, { t: tier }); t.position.set(x0, y1, z0); t.rotation.set(0, ry, -.2); g.add(t); });
    put(g, cone(.08, .2, redM, 8), [1.12, .6, -.86], [0, 0, -.6]);
    // the head: a big 白 tile, the face inside its frame; a snout below, horns, whiskers and a mane of little spines
    const hy = 1.72, head = tile('haku', 1.04, 1.12, .52, { t: tier }); head.position.set(0, hy, .08); g.add(head);
    const fz = .08 + .26 + .006, surf = flatS(0, hy + .02, fz);
    K.sq(g, belly, [0, hy - .34, fz + .02], [.46, .22, .2], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .08, hy - .3, fz + .12], [.025, .018, .012]));
    [-1, 1].forEach(s => { put(g, cyl(.012, .006, .42, redM, 6), [s * .42, hy - .38, fz + .1], [0, 0, s * 1.35]);
      if (R1) { const t = tenbou(.44, L); t.position.set(s * .32, hy + .5, -.02); t.rotation.set(-.3, 0, -s * .4); g.add(t); }
      else put(g, cone(.07, .32, fixed(0xfff4dc), 12), [s * .32, hy + .66, -.02], [-.3, 0, -s * .4]);
      [0, 1, 2].forEach(i => put(g, cone(.07, .2, scale, 8), [s * .56, hy + .3 - i * .28, -.04], [0, 0, -s * (1.3 + i * .15)])); });
    [0, 1, 2].forEach(i => { const t = mjT(null, .24 - i * .03, { t: tier }); t.position.set(0, hy - .5 - i * .3, -.34 - i * .04); t.rotation.set(-.4, Math.PI / 2, 0); g.add(t); });
    const eyes = face(g, surf, { er: .1, gap: .22, v: .08, mouth: 'none', by: .14, bx: .1 }); brows(g, surf, .22, .3, .14);
    if (R1) { const pearl = new T.Group(); blob(pearl, fixed(0xf8f4e8, { rough: .3 }), [0, 0, 0], .22); [[.16, 0x2a477a, .03], [.1, 0xd8283c, .028]].forEach(([r, c, w]) => put(pearl, tor(r, w, fixed(c)), [0, 0, .2 - r * .4])); blob(pearl, fixed(0x1e8a50), [0, 0, .215], [.04, .04, .01]); pearl.position.set(-.8, .6, .34); g.add(pearl); }
    if (L) {   /* UR: no generic crown — the three dragon tiles themselves crown it, the tiles jade-backed with gold seams */
      [['haku', -.55], ['chun', 0], ['hatsu', .55]].forEach(([f, a]) => { const t = mjT(f, f === 'chun' ? .3 : .26); t.position.set(Math.sin(a) * .3, hy + .82 + (f === 'chun') * .06, .1 + Math.cos(a) * .2); t.rotation.y = a; g.add(t); });
      stars(g, hy + .9, 1.45); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, hy + (L ? 1.1 : .75), 0, 0];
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
  const BODIES = { sou, neko, table, sangen };
  AtlasBoss3D.body('riichi', (sp, tier) => { const b = (BODIES[sp.m.body] || sou)(sp, tier); return b; });
})();
