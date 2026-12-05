/* アトラモ（ボス）の体 — アゴン（agon、クイーンズ・ガード）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものがアゴンの駒・盤・きまり — 骨の衛兵の駒（Lv.1–3）、黒檀の衛兵の駒（4–6）、六角の女王の駒（7–9）、1842年ロンドンの刷り物の箱（10–12）、
   女王を囲む6つの衛兵の陣形（13–15、「クイーンズ・ガード」）、6重の輪の盤の扇（16–18）、取られた駒を外の輪へ押し出す六角のマス（19–21、ジョン・ブル）、
   ヴィクトリア朝の盤そのもの（UR 22–23）。天上ヘクセラフはそのまま。R：帽子や道具、SR：衣装、SSR / UR：金と星。
   案内役ヘクスロン＝盤の中心の玉座のマス（緑に金の六芒星）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const BONE = 0xf2e8d2, EBONY = 0x2a2226, OX = 0x7a2a2a, IVO = 0xf4ecd8, MAH = 0x6a3a22, THR = 0x2f6a4a, GILT = 0xd8b050;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  const polish = (c, o = {}) => fixed(c, Object.assign({ rough: .3, rim: .2 }, o));
  // the board: concentric hexagonal rings (oxblood and ivory), the green throne with a gilt hexagram in the middle
  const hexPath = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, u = cx + Math.cos(a) * r, v = cy + Math.sin(a) * r; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); };
  const boardTex = (key, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2, step = W * .034;
    for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) { const s = -q - r; if (Math.abs(s) > 5) continue; const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
      const u = c + step * Math.sqrt(3) * (q + r / 2), v = c + step * 1.5 * r; hexPath(x, u, v, step * .98);
      x.fillStyle = ring === 0 ? (o.gold ? '#ffd65a' : '#2f6a4a') : o.gold ? (ring % 2 ? '#e8c060' : '#fff2c8') : (ring % 2 ? '#7a2a2a' : '#f4ecd8'); x.fill(); x.strokeStyle = o.gold ? '#a07020' : '#3a1a14'; x.lineWidth = 1.2; x.stroke(); }
    x.strokeStyle = '#ffd65a'; x.lineWidth = 2; [0, Math.PI / 3].forEach(a0 => { x.beginPath(); for (let i = 0; i < 3; i++) { const a = a0 + Math.PI / 6 + i * 2 * Math.PI / 3, u = c + Math.cos(a) * step * .8, v = c + Math.sin(a) * step * .8; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); x.stroke(); });
    (o.pcs || []).forEach(([q, r, col]) => { const u = c + step * Math.sqrt(3) * (q + r / 2), v = c + step * 1.5 * r; x.fillStyle = col; x.beginPath(); x.arc(u, v, step * .62, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke(); }); });
  // a turned disc piece (bone or ebony with lathe rings), r across, standing on edge facing +z
  const disc = (g, r, h, bone, L, p) => { const pg = new T.Group(); put(pg, cyl(r, r, h, L ? goldM() : polish(bone ? BONE : EBONY), 40), [0, 0, 0], [Math.PI / 2, 0, 0]);
    [.75, .5].forEach(k => put(pg, tor(r * k, h * .06, L ? goldM() : fixed(bone ? 0xc8402a : 0xd8a840)), [0, 0, h / 2])); pg.position.set(...p); g.add(pg); return pg; };
  // the hexagonal queen piece with a carved crown on its face
  const queenPiece = (g, r, h, L, p) => { const pg = new T.Group(); const hx = put(pg, cyl(r, r, h, L ? goldM() : polish(EBONY), 6), [0, 0, 0], [Math.PI / 2, 0, 0]); hx.rotation.y = Math.PI / 6;
    plane(pg, r * 1.2, r * 1.2, K.decal('ag-crown', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#f2e8d2'; x.beginPath(); x.moveTo(12, 44); x.lineTo(10, 18); x.lineTo(22, 30); x.lineTo(32, 12); x.lineTo(42, 30); x.lineTo(54, 18); x.lineTo(52, 44); x.closePath(); x.fill(); x.fillRect(12, 46, 40, 6); }), [0, 0, h / 2 + .004]); pg.position.set(...p); g.add(pg); return pg; };

  /* ---- Lv の段階（2026-12-05 三巡目）：その体（ゲームの道具）そのものの格上げで表す — N 普段使いの素材 → R 付属品と道具（帽子・道具）→
     SR 素材の格上げ（漆・磁器・真鍮のつや：クリアコート、深い色）と形の発展（体ごとの衣装・特注品の飾り）→ SSR / UR 宝物の格（金・宝石、
     元の模様は残す）と、頭の後ろにこのゲームの紋（共通の光輪・マント・台座はやめた）。紋は枠合わせから外し、体の幅に収める ---- */
  const TU = {};   // per body: hx (the emblem's centre x), er (its radius)
  const GOLD = new T.Color(0xf0b838);
  const upgrade = (g, L) => { const seen = new Set(); g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || seen.has(mt) || mt.map || o.userData.fx || !mt.color || mt.transparent) return; seen.add(mt);
    const hsl = {}; mt.color.getHSL(hsl); if (hsl.l < .16 && hsl.s < .4) return;   // (eyes, ink)
    mt.clearcoat = 1; mt.clearcoatRoughness = L ? .04 : .08; mt.roughness = Math.min(mt.roughness, L ? .3 : .38);
    if (L) { if (hsl.s < .15) mt.color.lerp(GOLD, .78); else mt.color.setHSL(hsl.h, Math.min(1, hsl.s + .12), hsl.l); mt.metalness = .3; if (mt.userData.u) mt.userData.u.uUnder.value.copy(new T.Color(0xffa040).convertSRGBToLinear()); if (mt.sheen) mt.sheen.set(0xfff3c0).multiplyScalar(.3); }   // treasure: gilded, the pattern (decals) kept
    else if (hsl.s > .12) mt.color.setHSL(hsl.h, Math.min(1, hsl.s + .16), Math.max(.12, hsl.l - .08)); }); };   // lacquer / porcelain: a clear coat, a little deeper
  const emblem = (r) => { const e = new T.Group(), G = () => goldM(); put(e, tor(r, .045, G(), Math.PI * 2), [0, 0, -.01]); const dk = put(e, mesh(new T.CircleGeometry(r, 48), M({ color: 0xffe08a, transparent: true, opacity: .32, roughness: .4, depthWrite: false })), [0, 0, -.05]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, h = put(e, cyl(.15, .15, .04, i % 2 ? fixed(0x7a2a2a, { rough: .3 }) : G(), 6), [Math.sin(a) * r, Math.cos(a) * r, 0], [Math.PI / 2, 0, 0]); h.rotation.y = Math.PI / 6; }   // six cells of the hexagonal rings
    return e; };
  const tierUp = (g, tier, head, top, m, o = {}) => {
    if (tier < 2) return;
    const L = tier >= 3; upgrade(g, L); if (!L) return;
    g.updateMatrixWorld(true); const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx) bb.expandByObject(ch); });
    const half = (bb.max.x - bb.min.x) / 2, r = o.er || Math.max(.45, Math.min(head[1] + .16, half * .78));
    const e = emblem(r); e.position.set(o.hx || 0, Math.min(head[0], bb.max.y - r * .55), bb.min.z - .08); e.traverse(ch => { if (ch.isMesh) noShadow(ch); }); e.userData.fx = true; g.add(e);
    stars(g, top[1] - .1, Math.max(1.4, half + .5), 1.3);
  };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'bone' || k === 'ebony') {
      // ボンネチュー / ジェントワン: a guard — a turned disc of bone (red lathe rings, a mouse's round ears) or of ebony (mustard rings,
      // the gentleman's floppy ears); the face in its middle
      const B = k === 'bone', r = .76;
      put(g, cyl(r, r, .4, L ? goldM() : polish(B ? BONE : EBONY), 48), [0, .9, 0], [Math.PI / 2, 0, 0]);
      [.92].forEach(kk => put(g, tor(r * kk, .03, L ? goldM() : fixed(B ? 0xc8402a : 0xd8a840)), [0, .9, .2]));
      K.sq(g, pl(B ? 0xfff6f0 : 0xf0e6d8, { rough: .6 }), [0, .88, .2], [.8, .62, .04], .4);
      if (B) [-1, 1].forEach(s => { blob(g, polish(BONE), [s * .54, 1.58, 0], [.2, .2, .08]); blob(g, pl(0xff8fb0), [s * .54, 1.58, .05], [.12, .12, .03]); });
      else [-1, 1].forEach(s => blob(g, pl(0x8a6a50), [s * .74, 1.2, .04], [.1, .28, .14], [0, 0, s * .2]));
      [-1, 1].forEach(s => { blob(g, polish(B ? EBONY : BONE), [s * .3, .1, .1], [.15, .08, .17]); blob(g, polish(B ? BONE : EBONY), [s * .84, .9, .04], [.1, .17, .1], [0, 0, s * .5]); });
      if (!B) { blob(g, fixed(0x1a1414), [0, .82, .24], [.05, .04, .02]); [-1, 1].forEach(s => blob(g, fixed(0x5a4a40), [s * .06, .76, .24], [.06, .02, .015], [0, 0, s * .3])); }
      eyes = face(g, flatS(0, .94, .225), { er: .09, gap: .18, v: 0, mouth: B ? 'smile' : 'none', mw: .05, by: .08, bx: .14 });
      if (B) { held = new T.Group(); disc(held, .14, .08, false, L, [0, 0, 0]); held.position.set(-.9, .8, .3); }
      else { held = new T.Group(); put(held, cyl(.02, .025, .9, fixed(0x2a2226), 8), [0, 0, 0]); blob(held, L ? goldM() : fixed(0xd8a840, { rough: .3 }), [0, .45, 0], .05); held.position.set(-.88, .7, .3); held.rotation.z = .15; }
      if (R1) hatOn(g, B ? 'bonnet' : 'tophat', B ? (m.hc || [0xfff4f8, 0xff8fb0]) : (m.hc || [0x2a2a38, 0xd8a840]), L, [0, 1.66, -.02], B ? .7 : .6);
      if (R2) { if (B) { const ap = plane(g, .6, .46, K.decal('ag-pinafore', 64, 50, (x, W, H) => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); x.strokeStyle = '#ff8fb0'; x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8); }), [0, .44, .24]); [-1, 1].forEach(s => blob(g, pl(0xff8fb0), [s * .16, 1.3, .22], [.1, .06, .03], [0, 0, s * .4])); }
        else { put(g, cyl(.06, .06, .02, L ? goldM() : fixed(0xd8a840, { rough: .2 }), 16), [.22, .98, .24], [Math.PI / 2, 0, 0]); put(g, cyl(.004, .004, .3, fixed(0xd8a840), 4), [.32, .84, .24], [0, 0, .3]); [-1, 1].forEach(s => blob(g, pl(0x8a2a2a), [s * .1, .54, .24], [.1, .06, .03], [0, 0, s * .4])); } }
      head = [1.0, .85, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'queen') {
      // レディニャン: the queen — a hexagonal ebony piece with a carved bone crown, standing on edge, a cat's ears; the face above the crown
      const r = .8; const hx = put(g, cyl(r, r, .42, L ? goldM() : polish(EBONY), 6), [0, .92, 0], [Math.PI / 2, 0, 0]); hx.rotation.y = Math.PI / 6;
      put(g, cyl(r * .86, r * .86, .43, L ? goldM() : polish(0x3a3036), 6), [0, .92, .005], [Math.PI / 2, Math.PI / 6, 0]);
      plane(g, .6, .5, K.decal('ag-crownbig', 128, 100, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#f2e8d2'; x.beginPath(); x.moveTo(16, 80); x.lineTo(12, 26); x.lineTo(40, 54); x.lineTo(64, 14); x.lineTo(88, 54); x.lineTo(116, 26); x.lineTo(112, 80); x.closePath(); x.fill(); x.fillRect(16, 84, 96, 10); }), [0, .66, .22]);
      K.sq(g, pl(0xfaf6f2, { rough: .6 }), [0, 1.16, .22], [.56, .34, .04], .4);
      [-1, 1].forEach(s => { put(g, cone(.14, .32, polish(EBONY), 4), [s * .4, 1.74, 0], [0, Math.PI / 4, -s * .3]); blob(g, pl(0xffb0c0), [s * .4, 1.72, .06], [.06, .1, .02]); blob(g, polish(BONE), [s * .3, .1, .1], [.14, .07, .16]); blob(g, polish(EBONY), [s * .86, .92, .04], [.09, .16, .09], [0, 0, s * .5]); });
      eyes = face(g, flatS(0, 1.18, .245), { er: .075, gap: .15, v: 0, mouth: 'w', mw: .04, by: .06, bx: .1 });
      held = PROPS.fan(c, L); held.scale.setScalar(.7); held.position.set(-.9, .8, .3);
      if (R1) hatOn(g, 'tiara', [0xffd65a], L, [0, 1.66, .06], .55, 0, -.15);
      if (R2) { capeOn(g, pl(m.c[2] || 0x8a5ad8)); for (let i = 0; i < 9; i++) blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(Math.PI * (.15 + i * .0875)) * .4, .5 - Math.sin(Math.PI * (.15 + i * .0875)) * .1, .26], .03); }
      head = [1.1, .85, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'box') {
      // ミュージホー: the game as it was sold in London in 1842 — a printed box with the hexagon rings on its lid, the title band; an
      // owl's tufts and the scholar's monocle
      const S = [1.5, 1.5, .4]; K.sq(g, pl(0x3a5a3a, { rough: .6 }), [0, 1.0, 0], S, .14);
      plane(g, .86, .86, boardTex('ag-lid'), [0, .74, .204]);
      K.sq(g, pl(0xf4ecd8, { rough: .7 }), [0, 1.62, .2], [1.2, .2, .04], .3);
      plane(g, 1.1, .16, K.decal('ag-title', 256, 36, (x, W, H) => { x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, W, H); x.fillStyle = '#7a2a2a'; x.font = 'bold 22px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AGON · 1842', W / 2, H / 2 + 1); }), [0, 1.62, .224]);
      [-1, 1].forEach(s => { put(g, cone(.12, .3, pl(0x8a7a6a), 4), [s * .6, 1.92, 0], [0, Math.PI / 4, -s * .35]); put(g, cyl(.05, .06, .3, pl(0x3a5a3a), 10), [s * .4, .15, 0]); blob(g, fixed(0xf0a030), [s * .4, .04, .1], [.15, .06, .17]); blob(g, pl(0x8a7a6a), [s * .86, 1.0, .02], [.08, .16, .08]); });
      // (3rd pass: an owl's facial disc above the lid's board — the pale patch on the rings read as a skull)
      [-1, 1].forEach(s2 => { blob(g, pl(0xd8b07a, { rough: .8 }), [s2 * .2, 1.28, .21], [.27, .25, .04]); blob(g, pl(0xfff4e0, { rough: .8 }), [s2 * .2, 1.28, .235], [.19, .18, .03]); });
      eyes = face(g, flatS(0, 1.28, .27), { er: .1, gap: .2, v: 0, mouth: 'none', blush: false, by: .07, bx: .14 });
      put(g, cone(.06, .14, fixed(0xf0a030), 4), [0, 1.13, .27], [Math.PI, 0, 0]);
      held = new T.Group(); K.sq(held, pl(0x3a2a24), [0, 0, 0], [.3, .4, .06], .3); held.position.set(-.92, .9, .3);
      if (R1) hatOn(g, 'mortar', m.hc || [0x2a2a38, GILT], L, [0, 2.06, 0], .7);
      if (R2) { const r0 = put(g, tor(.13, .016, L ? goldM() : fixed(GILT, { rough: .2 })), [.2, 1.28, .28]); put(g, cyl(.004, .004, .4, fixed(GILT), 4), [.34, 1.06, .28], [0, 0, .3]); K.sq(g, pl(0x7a2a2a), [0, .36, .22], [1.2, .14, .04], .3); }
      head = [1.2, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'guard') {
      // ベアスキン: the Queen's Guard — the winning ring of six guards round the throne, the queen in the middle; the face on the queen,
      // the guardsman's bearskin
      const r = .3; for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; disc(g, r, .2, i % 2 === 0, L && i % 2 === 0, [Math.cos(a) * .66, 1.0 + Math.sin(a) * .66, 0]); }
      const qp = new T.Group(); queenPiece(qp, .5, .3, L, [0, 0, 0]); qp.position.set(0, 1.0, .08); g.add(qp);
      K.sq(g, pl(0xfaf0e0, { rough: .6 }), [0, 1.08, .26], [.66, .44, .05], .4);   // (2nd pass: a bigger face plate — the face read small)
      [-1, 1].forEach(s => { put(g, cyl(.07, .08, .4, polish(0xd83a4a), 10), [s * .3, .2, 0]); blob(g, polish(EBONY), [s * .3, .04, .1], [.15, .06, .18]); });
      eyes = face(g, flatS(0, 1.1, .29), { er: .1, gap: .18, v: 0, mouth: 'w', mw: .045, by: .08, bx: .14 });
      held = PROPS.sword ? PROPS.sword(c, L) : null; if (held) { held.position.set(-1.0, .9, .3); held.scale.setScalar(.8); }
      if (R1) hatOn(g, 'bearskin', m.hc || [0x1e1e26, 0xffd65a], L, [0, 1.62, 0], .55);
      if (R2) { const sa = put(g, tor(.7, .05, pl(0xd83a4a), Math.PI * 2), [0, 1.0, .02]); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; blob(g, L ? goldM() : fixed(0xffd65a, { rough: .3 }), [Math.cos(a) * .7, 1.0 + Math.sin(a) * .7, .1], .045); } }
      head = [1.0, .95, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'fan') {
      // クリスタジャク: the six rings of the board spread like a peacock's fan (the Great Exhibition's glass and colour), the body is the throne
      const fanG = new T.Group();
      for (let i = 6; i >= 1; i--) { const ring = mesh(new T.CircleGeometry(.22 + i * .17, 6, 0, Math.PI), L ? goldM() : pl(i % 2 ? OX : IVO, { rough: .5 })); ring.position.z = -i * .01; ring.rotation.z = 0; fanG.add(ring); }
      fanG.position.set(0, .7, -.2); g.add(fanG);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (.06 + i * .11); blob(g, gemM([0x2a8ad8, 0x46c890, 0xffd65a][i % 3]), [Math.cos(a) * 1.18, .7 + Math.sin(a) * 1.18, -.14], [.07, .07, .03]); }
      const hx = put(g, cyl(.46, .5, .9, L ? goldM() : polish(THR), 6), [0, .6, 0]); hx.rotation.y = Math.PI / 6;
      const hc = V3(0, 1.3, .05); blob(g, polish(0x2a8ad8), [0, 1.3, .05], [.3, .28, .28]); blob(g, fixed(0x5a5a6a), [0, 1.24, .34], [.06, .04, .06]);
      [0, 1, 2].forEach(i => { put(g, cyl(.01, .01, .2, fixed(0x46c890), 4), [-.06 + i * .06, 1.66, 0], [0, 0, (i - 1) * .3]); blob(g, fixed(0x46c890), [-.12 + i * .12, 1.78, 0], .03); });
      [-1, 1].forEach(s => { put(g, cyl(.04, .05, .3, fixed(0x5a5a6a), 8), [s * .2, .15, 0]); blob(g, polish(THR), [s * .56, .7, .1], [.1, .16, .1], [0, 0, s * .5]); });
      plane(g, .5, .5, K.decal('ag-hexrings', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#ffd65a'; x.lineWidth = 3; [24, 15, 6].forEach(r => { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, u = 32 + Math.cos(a) * r, v = 32 + Math.sin(a) * r; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); }); }), [0, .6, .45]);
      eyes = face(g, ell(hc, [.3, .28, .28]), { er: .065, gap: .12, v: .04, mouth: 'none', by: .06, bx: .1 });
      if (R1) hatOn(g, 'crown', [0x9ad8ff], L, [0, 1.7, .06], .8, 0, -.1);   // (2nd pass: a crystal crown — the glass hexagon read as nothing)
      if (R2) { put(g, tor(.34, .05, L ? goldM() : pl(0x46c890)), [0, 1.04, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) blob(g, gemM(0x2a8ad8), [-.24 + i * .12, 1.0, .32], .03); }
      head = [1.3, .7, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'cell') {
      // ジョン・ブル: a cell of the outer ring where captured pieces are sent — an oxblood hexagonal tile standing, the bull's horns, a captured
      // piece being shoved out to the rim
      const hx = put(g, cyl(.82, .82, .3, L ? goldM() : pl(OX, { rough: .5 }), 6), [0, 1.0, 0], [Math.PI / 2, 0, 0]); hx.rotation.y = Math.PI / 6;
      put(g, cyl(.7, .7, .31, L ? goldM() : pl(0x8a3434, { rough: .5 }), 6), [0, 1.0, .004], [Math.PI / 2, Math.PI / 6, 0]);
      [-1, 1].forEach(s => put(g, cone(.1, .44, fixed(0xf4ead0, { rough: .4 }), 16), [s * .76, 1.72, 0], [0, 0, -s * 1.0]));
      K.sq(g, pl(0xf4dcc0, { rough: .6 }), [0, 1.0, .16], [.6, .5, .04], .4);
      blob(g, pl(0xffc8b0), [0, .86, .2], [.2, .1, .05]); [-1, 1].forEach(s => blob(g, fixed(0x5a3a3a), [s * .07, .86, .24], [.025, .02, .01]));
      const pk = new T.Group(); disc(pk, .22, .14, true, false, [0, 0, 0]); pk.position.set(.92, .5, .2); pk.rotation.z = -.4; g.add(pk);
      const ar = new T.Shape(); ar.moveTo(0, -.05); ar.lineTo(.2, -.05); ar.lineTo(.2, -.12); ar.lineTo(.34, 0); ar.lineTo(.2, .12); ar.lineTo(.2, .05); ar.lineTo(0, .05); ar.closePath(); const am = put(g, mesh(new T.ShapeGeometry(ar), fixed(0xffd65a)), [.48, .62, .3]); am.rotation.z = -.4;
      [-1, 1].forEach(s => { put(g, cyl(.06, .07, .3, pl(0x3a3a48), 10), [s * .3, .15, 0]); blob(g, pl(0x2a2a30), [s * .3, .04, .1], [.15, .06, .18]); blob(g, pl(OX), [s * .86, 1.0, .02], [.09, .17, .09], [0, 0, s * .5]); });
      eyes = face(g, flatS(0, 1.08, .186), { er: .08, gap: .16, v: 0, mouth: 'none', by: .06, bx: .2 }); brows(g, flatS(0, 1.08, .188), .16, .14);
      if (R1) hatOn(g, 'tophat', m.hc || [0x3a3a48, 0xd83a4a], L, [0, 1.84, 0], .6);
      if (R2) { const fl = plane(g, .5, .3, K.decal('ag-union', 100, 60, (x, W, H) => { x.fillStyle = '#2a3a8a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); x.strokeStyle = '#d83a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); }), [0, .52, .19]); put(g, tor(.36, .05, pl(m.sc || 0x3a6ad8)), [0, .34, .1], [Math.PI / 2, 0, 0]); }
      head = [1.0, .95, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'seraph') {
      // ヘクセラフ (天上): a seraph seated at the heart of the board — its body the green throne cell itself (a hexagonal prism with the
      // gilt rings), six wings of hexagonal cells of the rings (oxblood and ivory), a fleece of wool round its face (the lamb of the old
      // design). R the tiara and a sceptre topped with a hexagon, SR the white robe, SSR / UR gold, the halo and the stars
      const thr = polish(THR), hc = V3(0, 1.0, .3);
      const hx = put(g, cyl(.62, .66, .9, thr, 6), [0, .74, 0]); hx.rotation.y = Math.PI / 6;
      [.3, .76].forEach(y => { const t = put(g, cyl(.665, .665, .05, L ? goldM() : fixed(GILT, { rough: .3 }), 6), [0, y, 0]); t.rotation.y = Math.PI / 6; });
      const wool = pl(0xfffaf2, { rough: 1 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, wool, [Math.cos(a) * .58, 1.5 + Math.sin(a) * .5, .12], [.17, .17, .13]); }
      blob(g, pl(0xfff4ea, { rough: .7 }), [0, 1.5, .34], [.5, .44, .26]);
      [-1, 1].forEach(s => blob(g, pl(0xfff4ea), [s * .6, 1.46, .16], [.17, .08, .1], [0, 0, s * .3]));
      [-1, 1].forEach(s => { [0, 1, 2].forEach(row => [0, 1].forEach(j => { if (row === 2 && j === 1) return; const c = put(g, cyl(.17, .17, .06, polish((row + j) % 2 ? OX : IVO), 6), [s * (.78 + j * .32 + row * .1), 1.3 + row * .26 - j * .1 - row * row * .02, -.3], [Math.PI / 2, 0, 0]); c.rotation.z = s * row * .25; }));
        put(g, cyl(.05, .06, .26, polish(THR), 8), [s * .26, .14, 0]); blob(g, polish(GILT), [s * .26, .04, .1], [.13, .06, .16]); });
      // (天上 is gacha-only, always SSR/UR: the body keeps its colours — gold only on the trims, or the game's things vanish in gold)
      eyes = face(g, ell(V3(0, 1.5, .34), [.5, .44, .26]), { er: .12, gap: .21, v: .02, mouth: 'smile', mw: .07, by: .12, bx: .18 });   // (3rd pass: a bigger face, the fleece pushed back)
      if (R1) { hatOn(g, 'tiara', m.hc || [0xffd65a], L, [0, 2.0, .1], .55, 0, -.1); held = new T.Group(); put(held, cyl(.025, .025, 1.0, L ? goldM() : fixed(GILT, { rough: .3 }), 8), [0, 0, 0]); const h6 = put(held, cyl(.14, .14, .05, gemM(0xb88aff), 6), [0, .55, 0], [Math.PI / 2, 0, 0]); held.position.set(-.9, .8, .3); }
      if (R2) { const rb = mesh(new T.CylinderGeometry(.5, .78, .7, 6, 1, true), pl(0xf4eeff, { rough: .8 })); rb.material.side = T.DoubleSide; rb.position.y = .45; rb.rotation.y = Math.PI / 6; g.add(rb); put(g, tor(.5, .05, L ? goldM() : fixed(GILT)), [0, .8, 0], [Math.PI / 2, 0, 0]); }
      head = [1.5, .65, .2]; top = [0, 2.3, 0, 0];
    } else if (k === 'throne') {
      // ヘクスロン, the rules course's guide: the throne in the middle of the board — a green hexagonal cell with the gilt hexagram,
      // the inner ring round it; the queen's goal
      const ring = put(g, cyl(.9, .9, .26, pl(IVO, { rough: .5 }), 6), [0, 1.0, -.04], [Math.PI / 2, 0, 0]); ring.rotation.y = Math.PI / 6;
      const th = put(g, cyl(.66, .66, .32, pl(THR, { rough: .4 }), 6), [0, 1.0, 0], [Math.PI / 2, 0, 0]); th.rotation.y = Math.PI / 6;
      plane(g, 1.1, 1.1, K.decal('ag-throne', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#ffd65a'; x.lineWidth = 5; [0, Math.PI / 3].forEach(a0 => { x.beginPath(); for (let i = 0; i < 3; i++) { const a = a0 - Math.PI / 2 + i * 2 * Math.PI / 3, u = W / 2 + Math.cos(a) * W * .4, v = W / 2 + Math.sin(a) * W * .4; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); x.stroke(); }); }), [0, 1.0, .165]);
      blob(g, pl(0xe8f4e8, { rough: .7 }), [0, 1.0, .17], [.34, .26, .02]);
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, pl(MAH), 10), [s * .3, .15, 0]); blob(g, pl(MAH), [s * .3, .04, .1], [.15, .06, .18]); blob(g, pl(IVO), [s * .96, 1.0, .02], [.08, .16, .08]); });
      const qp = new T.Group(); queenPiece(qp, .2, .14, false, [0, 0, 0]); qp.position.set(.94, 1.66, .1); g.add(qp);
      eyes = face(g, flatS(0, 1.03, .19), { er: .075, gap: .13, v: 0, mouth: 'open', mw: .05, by: .08, bx: .11 });
      head = [1.0, .9, .1]; top = [0, 2.0, 0, 0];
    } else {
      // ヴィクトリオン (UR): the Victorian board itself — the lithographed rings in a polished mahogany frame, the gilt hexagram on the throne,
      // a lion's head with a mane; R crown, SR cape, SSR / UR gilt and stars
      const S = [1.4, 1.4, .32]; K.sq(g, L ? goldM() : pl(MAH, { rough: .35 }), [0, .82, 0], S, .2);
      plane(g, 1.26, 1.26, boardTex('ag-board' + (L ? 'g' : ''), { gold: L, pcs: [[0, 0, '#2a2226'], [1, -1, '#f2e8d2'], [-1, 0, '#2a2226'], [0, 1, '#f2e8d2'], [3, -4, '#f2e8d2'], [-4, 3, '#2a2226']] }), [0, .82, .164]);
      const hc = V3(0, 1.82, .05), HR = [.46, .42, .4];
      blob(g, pl(0xd8a850), [0, 1.82, -.06], [.66, .62, .28]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, pl(i % 2 ? 0xc89040 : 0xe8b860), [Math.cos(a) * .58, 1.82 + Math.sin(a) * .54, -.08], [.16, .16, .1]); }
      blob(g, pl(0xf8dcae), [0, 1.82, .05], HR); blob(g, pl(0xfff0d8), [0, 1.68, .36], [.2, .14, .1]); blob(g, fixed(0x5a3a2a), [0, 1.76, .46], [.06, .045, .03]);
      [-1, 1].forEach(s => { blob(g, pl(0xf8dcae), [s * .74, .9, .1], [.13, .22, .13], [0, 0, s * .4]); blob(g, pl(0xf8dcae), [s * .34, .08, .2], [.2, .1, .24]); });
      eyes = face(g, ell(hc, HR), { er: .085, gap: .17, v: .08, mouth: 'w', mw: .05, by: .1, bx: .13 }); brows(g, ell(hc, HR), .17, .22);
      held = PROPS.staff ? PROPS.staff(c, L) : null; if (held) held.position.set(-.86, .8, .3);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xd8a020], L, [0, 2.22, .04], .55);
      if (R2) { capeOn(g, pl(m.cape || 0x6a3ad8)); put(g, tor(.34, .08, pl(0xfaf6f0, { rough: 1 })), [0, 1.36, .04], [Math.PI / 2, 0, 0]); }
      head = [1.82, .7, .1]; top = [0, 2.6, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'board') blob(g, goldM(), k === 'guard' ? [0, .5, .1] : k === 'fan' ? [0, .3, .46] : [0, .4, .26], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('agon', body);
  // ヘクスロン: the rules course's guide (images/atlas/av/hexthrone-1.webp — node tools/boss-render.js --id hexthrone-1)
  AtlasBoss3D.guide('hexthrone', 'agon', { body: 'throne', c: [THR, IVO, GILT] });
})();
