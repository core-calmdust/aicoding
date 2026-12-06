/* アトラモ（ボス）の体 — アゴン（agon、クイーンズ・ガード）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものがアゴンの駒・盤・きまり — 骨の衛兵の駒（Lv.1–3）、黒檀の衛兵の駒（4–6）、六角の女王の駒（7–9）、1842年ロンドンの刷り物の箱（10–12）、
   女王を囲む6つの衛兵の陣形（13–15、「クイーンズ・ガード」）、6重の輪の盤の扇（16–18）、取られた駒を外の輪へ押し出す六角のマス（19–21、ジョン・ブル）、
   ヴィクトリア朝の盤そのもの（UR 22–23）。天上ヘクセラフはそのまま。R：帽子や道具、SR：衣装、SSR / UR：金と星。
   案内役ヘクスロン＝盤の中心の玉座のマス（緑に金の六芒星）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const BONE = 0xf2e8d2, EBONY = 0x2a2226, OX = 0x7a2a2a, IVO = 0xf4ecd8, MAH = 0x6a3a22, THR = 0x2f6a4a, GILT = 0xd8b050;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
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

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 骨と黒檀 → 黒檀に銀の象嵌 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set([]);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'agon' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const st = W / 6; x.strokeStyle = A; x.lineWidth = W * .025; for (let r = -1; r < 5; r++) for (let q = -1; q < 5; q++) { const u = st * Math.sqrt(3) * (q + (r % 2) / 2), v = st * 1.5 * r; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(u + Math.cos(a) * st * .9, v + Math.sin(a) * st * .9); } x.stroke(); } x.fillStyle = B; x.beginPath(); x.arc(W / 2, W / 2, W * .05, 0, 7); x.fill(); }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'agon' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const st = W / 6; x.strokeStyle = A; x.lineWidth = W * .025; for (let r = -1; r < 5; r++) for (let q = -1; q < 5; q++) { const u = st * Math.sqrt(3) * (q + (r % 2) / 2), v = st * 1.5 * r; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(u + Math.cos(a) * st * .9, v + Math.sin(a) * st * .9); } x.stroke(); } x.fillStyle = B; x.beginPath(); x.arc(W / 2, W / 2, W * .05, 0, 7); x.fill(); }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
  const hexS = c => '#' + new T.Color(c).getHexString();
  const craft = (g, tier, V = { i: 0, pearl: 0xf6f0ff, rep: 1.5 }) => { g.updateMatrixWorld(true); const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx) bb.expandByObject(ch); }); const big = bb.getSize(new T.Vector3()).length() * .1;
    const size = new Map(), sp = new T.Sphere(); g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || mt.map || o.userData.fx || o.userData.cart || !mt.color || mt.transparent || !o.geometry.attributes.uv) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); size.set(mt, Math.max(size.get(mt) || 0, sp.radius)); });
    const FA = g.userData.faceAt, fc = FA ? FA.surf(0, FA.o.v || 0).p : null, fr = FA ? (FA.o.gap || .3) + (FA.o.er || .1) * 3 : 0, near = new Set();
    if (fc) g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || !o.geometry.boundingSphere) return; sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.center.distanceTo(fc) < fr && sp.radius < fr * .7) near.add(mt); });
    let n = 0; size.forEach((r, mt) => { if (near.has(mt)) return;   // (the face's own plate / muzzle stays plain)
 const hsl = {}; mt.color.getHSL(hsl); if (hsl.l < .16 && hsl.s < .4) return; const ex = mt.userData.u; n++;
      const isGold = hsl.h > .1 && hsl.h < .16 && hsl.s > .6 && hsl.l > .5;
      let base;
      if (tier === 1) base = new T.Color().setHSL(hsl.h, Math.min(1, hsl.s + .18), Math.max(.12, hsl.l - .12));
      else if (tier === 2) base = new T.Color(hsl.l > .6 ? 0xf6ecd6 : 0x141012).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#7a2a2a' : '#e8ecf4', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#e8ecf4'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(); const pc = put(pg, cyl(.15, .15, .06, L ? goldM() : fixed(i % 2 ? (sr ? 0x14100e : 0x2a2226) : (sr ? 0xfff8ec : 0xf2e8d2), { rough: sr ? .15 : .4 }), 24), [0, .03, 0]); [.11, .06].forEach(r => put(pg, tor(r, .012, L ? AtlasBoss3D.kit.gemM(0xff5a7a) : fixed(sr ? 0xe8ecf4 : (i % 2 ? 0xd8a840 : 0xc8402a), { rough: .2 })), [0, .065, 0], [Math.PI / 2, 0, 0])); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); const h = put(q, cyl(.11, .11, .05, mt, 6), [0, 0, 0], [Math.PI / 2, 0, 0]); h.rotation.y = Math.PI / 6; return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xe8ecf4).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'agon' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
        if (tier === 3) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = k % 2 ? '#fff6e0' : fr; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .455, W / 2 + Math.sin(a) * W * .455, W * .03, 0, 7); x.fill(); } }).map, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1 });
    const c0 = surf(0, v - er * .7), n0 = surf(-w * .4, v - er * .7), n1 = surf(w * .4, v - er * .7), ang = Math.acos(Math.min(1, n0.n.dot(n1.n))), Rc = ang > .01 ? n0.p.distanceTo(n1.p) / ang : 50;
    const geo = new T.SphereGeometry(Rc, 64, 40, Math.PI / 2 - w / Rc / 2, w / Rc, Math.PI / 2 - h / Rc / 2, h / Rc); geo.translate(0, 0, -Rc);   // (a fine mesh: the coarse one sank into the head)
    const dm = mesh(geo, mt); noShadow(dm); dm.userData.cart = true; K.stick(g, dm, c0, .007);
    g.traverse(q => { const mm = q.material; if (q !== dm && mm && mm.transparent && mm.map && mm.depthWrite === false) q.translateZ(.008); });   // (the blush in front of it)
  };
  const forms = (g, tier, V) => { const bb = bodyBox(g), L = tier >= 3, mt = L ? fixed(V.pearl, { rough: .15, sheen: 0xe8d8ff, sheenK: .6 }) : fixed(0xe8ecf4, { rough: .22, sheen: 0xfff4d0, sheenK: .5 }); mt.clearcoat = 1;
    const gm = AtlasBoss3D.kit.gemM(GEMS[V.i % GEMS.length]), F = g.userData.faceAt, fc = F ? F.surf(0, (F.o.v || 0) - (F.o.er || .1) * .7).p : null, fr = F ? (F.o.gap || .3) + (F.o.er || .1) * 2.6 : 0;
    const tg = []; g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat && !ch.userData.cart) tg.push(ch); }); g.updateMatrixWorld(true);
    const rc = new T.Raycaster(), sc = .75 + (V.h % 4) * .08;
    const at = (x, y, k) => { if (fc && Math.hypot(x - fc.x, y - fc.y) < fr) return; rc.set(new T.Vector3(x, y, 4), new T.Vector3(0, 0, -1)); const h = rc.intersectObjects(tg, true).find(q => q.face && q.object.material && !q.object.material.transparent); if (!h) return;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.z < .35) return; const q = motif(k + V.i, mt); q.scale.setScalar(sc); q.position.copy(h.point).addScaledVector(n, .02); q.lookAt(q.position.clone().add(n)); g.add(q); if (L && k % 3 === 0) { const gb = blob(g, gm, [0, 0, 0], .045); gb.position.copy(h.point).addScaledVector(n, .07); } };
    const x0 = bb.min.x + .12, x1 = bb.max.x - .12, y0 = bb.min.y + .16, y1 = bb.max.y - .12, nx = Math.max(3, Math.round((x1 - x0) / .26)), ny = Math.max(3, Math.round((y1 - y0) / .26));
    if (V.f & 1) for (let k = 0; k <= nx; k++) at(x0 + (x1 - x0) * k / nx, y0, k);   // a frieze along the foot
    if (V.f & 2) for (let k = 0; k <= nx; k++) at(x0 + (x1 - x0) * k / nx, y1, k + 1);   // a cresting along the top edge
    if (V.f & 4) for (let k = 1; k < ny; k++) [x0, x1].forEach((x, s) => at(x, y0 + (y1 - y0) * k / ny, k + s));   // columns down both sides
  };
  const tierUp = (g, tier, head, top, m, o = {}) => {
    if (tier < 1 || m.guide) return;   // (the rules guides keep their plain look)
    const h = hashK((m.body || '') + (m.c ? m.c[0] : 0)), i = h % 7, V = { h, i, f: [3, 5, 6, 1, 2, 4, 7][i], pearl: [0xf6eeff, 0xeefaff, 0xfff0f4, 0xf2fff4, 0xfff8e8, 0xf0f4ff, 0xfff0fa][(h >> 3) % 7], rep: 1.1 + ((h >> 6) % 5) * .25 };
    g.updateMatrixWorld(true); const b0 = bodyBox(g), half = (b0.max.x - b0.min.x) / 2, cx = (b0.max.x + b0.min.x) / 2;
    cartouche(g, tier, V);
    craft(g, tier, V);
    if (tier >= 2) forms(g, tier, V);
    if (o.nopieces) return;
    const np = 1 + (h >> 4) % 3, side = (h >> 7) % 2 ? 1 : -1, mode = (h >> 9) % 3;   // 1–3 pieces; on one side; in a row / stacked / one tipped over
    for (let k = 0; k < np; k++) { const pc = kitPiece(k + i, tier >= 2, tier >= 3); pc.scale.setScalar(1.5);
      if (mode === 1) pc.position.set(cx + side * Math.min(.85, half * .85), k * .1, .1);
      else pc.position.set(cx + side * Math.min(.85, half * .85) - side * k * .32, 0, .1 + k * .12);
      if (mode === 2 && k === np - 1) { pc.rotation.set(1.2, 0, side * .3); pc.position.y += .12; }
      pc.traverse(ch => { ch.userData.fx = true; }); pc.userData.fx = true; g.add(pc); }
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
      if (R2 && OUTFIT) { if (B) { const ap = plane(g, .6, .46, K.decal('ag-pinafore', 64, 50, (x, W, H) => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); x.strokeStyle = '#ff8fb0'; x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8); }), [0, .44, .24]); [-1, 1].forEach(s => blob(g, pl(0xff8fb0), [s * .16, 1.3, .22], [.1, .06, .03], [0, 0, s * .4])); }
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
      if (R2) { // (6th pass, the form of the special order: the queen piece's hexagon edged in silver with a raised silver crown on its top edge — pearl and garnets at SSR)
        const sm = L ? fixed(0xf4eeff, { rough: .15 }) : fixed(0xe8ecf4, { rough: .2, sheen: 0xffffff, sheenK: .5 }), fr = put(g, mesh(new T.TorusGeometry(.78, .05, 8, 6), sm), [0, .92, .22]); fr.rotation.z = Math.PI / 6;
        const cr = new T.Group(); for (let i = 0; i < 5; i++) { put(cr, cone(.07, .26 - Math.abs(i - 2) * .05, sm, 8), [(i - 2) * .13, .1, 0]); blob(cr, L ? AtlasBoss3D.kit.gemM(0xc8284a) : sm, [(i - 2) * .13, .25 - Math.abs(i - 2) * .05, 0], .04); } put(cr, mesh(new T.BoxGeometry(.66, .08, .08), sm), [0, 0, 0]); cr.position.set(0, 1.62, .1); g.add(cr); }
      if (R2 && OUTFIT) { capeOn(g, pl(m.c[2] || 0x8a5ad8)); for (let i = 0; i < 9; i++) blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(Math.PI * (.15 + i * .0875)) * .4, .5 - Math.sin(Math.PI * (.15 + i * .0875)) * .1, .26], .03); }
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
      if (R2 && OUTFIT) { const r0 = put(g, tor(.13, .016, L ? goldM() : fixed(GILT, { rough: .2 })), [.2, 1.28, .28]); put(g, cyl(.004, .004, .4, fixed(GILT), 4), [.34, 1.06, .28], [0, 0, .3]); K.sq(g, pl(0x7a2a2a), [0, .36, .22], [1.2, .14, .04], .3); }
      head = [1.2, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'guard') {
      // ベアスキン: the Queen's Guard — the winning ring of six guards round the throne, the queen in the middle; the face on the queen,
      // the guardsman's bearskin
      const r = .24; for (let i = 1; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; disc(g, r, .16, i % 2 === 0, L && i % 2 === 0, [Math.cos(a) * .74, 1.0 + Math.sin(a) * .7, -.14]); }   // (4th pass: five guards, smaller and set back, the top one gives way to the bearskin — it read cluttered)
      const qp = new T.Group(); queenPiece(qp, .58, .3, L, [0, 0, 0]); qp.position.set(0, 1.0, .08); g.add(qp);
      K.sq(g, pl(0xfaf0e0, { rough: .6 }), [0, 1.08, .26], [.66, .44, .05], .4);   // (2nd pass: a bigger face plate — the face read small)
      [-1, 1].forEach(s => { put(g, cyl(.07, .08, .4, polish(0xd83a4a), 10), [s * .3, .2, 0]); blob(g, polish(EBONY), [s * .3, .04, .1], [.15, .06, .18]); });
      eyes = face(g, flatS(0, 1.1, .29), { er: .1, gap: .18, v: 0, mouth: 'w', mw: .045, by: .08, bx: .14 });
      held = PROPS.sword ? PROPS.sword(c, L) : null; if (held) { held.position.set(-1.0, .9, .3); held.scale.setScalar(.8); }
      if (R1) hatOn(g, 'bearskin', m.hc || [0x1e1e26, 0xffd65a], L, [0, 1.62, 0], .55);
      if (R2 && OUTFIT) { const sa = put(g, tor(.7, .05, pl(0xd83a4a), Math.PI * 2), [0, 1.0, .02]); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; blob(g, L ? goldM() : fixed(0xffd65a, { rough: .3 }), [Math.cos(a) * .7, 1.0 + Math.sin(a) * .7, .1], .045); } }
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
      if (R2 && OUTFIT) { put(g, tor(.34, .05, L ? goldM() : pl(0x46c890)), [0, 1.04, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) blob(g, gemM(0x2a8ad8), [-.24 + i * .12, 1.0, .32], .03); }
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
      if (R2 && OUTFIT) { const fl = plane(g, .5, .3, K.decal('ag-union', 100, 60, (x, W, H) => { x.fillStyle = '#2a3a8a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); x.strokeStyle = '#d83a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); }), [0, .52, .19]); put(g, tor(.36, .05, pl(m.sc || 0x3a6ad8)), [0, .34, .1], [Math.PI / 2, 0, 0]); }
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
      if (R2 && OUTFIT) { const rb = mesh(new T.CylinderGeometry(.5, .78, .7, 6, 1, true), pl(0xf4eeff, { rough: .8 })); rb.material.side = T.DoubleSide; rb.position.y = .45; rb.rotation.y = Math.PI / 6; g.add(rb); put(g, tor(.5, .05, L ? goldM() : fixed(GILT)), [0, .8, 0], [Math.PI / 2, 0, 0]); }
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
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0x6a3ad8)); put(g, tor(.34, .08, pl(0xfaf6f0, { rough: 1 })), [0, 1.36, .04], [Math.PI / 2, 0, 0]); }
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
  AtlasBoss3D.guide('hexthrone', 'agon', { guide: 1, body: 'throne', c: [THR, IVO, GILT] });
})();
