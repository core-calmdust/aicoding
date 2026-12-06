/* アトラモ（ボス）の体 — ブレイクスルー（breakthrough）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものがブレイクスルーの道具・場所 — 柘植のポーン（Lv.1–3、前にしか進めない駒）、ゲームの入ったソフトの箱と CD（4–6、2000年に
   Zillions of Games のファイルとして公開）、生まれの7×7の盤（7–9、W. ダン・トロイカ）、2001年の8×8ゲームデザインコンテストの優勝カップ
   （10–12）、ネット対戦のノートPC（13–15）、ポーン2列が並ぶ銅のレンガ壁（16–18、壁を破る作戦）、8×8の盤の胴とポーン16個のたてがみ
   （UR、小さな盤はコンピューターで解かれた：6×5は後手必勝）。R：帽子や道具、SR：衣装、SSR / UR：金と星。
   案内役ゴールタン＝生きたゴールの段（最終列の8マス、ゴールの旗）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const BOX = 0xf0d49a, EBONY = 0x3a2a24, WAL = 0x7a4a2a, MAPLE = 0xe8c890, COP = 0xc25f37, BRASS = 0xe9b07c;
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  const woodM = (hex, o = {}) => pl(hex, Object.assign({ rough: .55 }, o));

  // a board drawn on a canvas: n×n squares (light maple / dark walnut), pawns as discs on the first rows (rows: pawns of each side)
  const boardTex = (key, n, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? (o.dark || '#7a4a2a') : (o.light || '#e8c890'); x.fillRect(i * s, j * s, s + 1, s + 1); }
    const pawn = (i, j, white) => { const u = (i + .5) * s, v = (j + .5) * s; x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(u + 2, v + 3, s * .34, 0, 7); x.fill();
      x.fillStyle = white ? (o.gold ? '#ffd65a' : '#f6e2b0') : '#3a2a24'; x.beginPath(); x.arc(u, v, s * .33, 0, 7); x.fill(); x.fillStyle = white ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(u - s * .08, v - s * .08, s * .12, 0, 7); x.fill(); };
    (o.pcs || []).forEach(([i, j, w]) => pawn(i, j, w));
    if (o.frame) { x.strokeStyle = o.frame; x.lineWidth = W * .03; x.strokeRect(0, 0, W, W); } });

  // a turned pawn (foot, waist, collar, ball head), h tall, foot at the origin
  const pawn = (h, m) => { const g = new T.Group(), k = h / 1.0;
    put(g, cyl(.3 * k, .34 * k, .1 * k, m, 28), [0, .05 * k, 0]); put(g, cyl(.16 * k, .27 * k, .4 * k, m, 28), [0, .3 * k, 0]); put(g, cyl(.2 * k, .2 * k, .05 * k, m, 28), [0, .53 * k, 0]); blob(g, m, [0, .74 * k, 0], .2 * k); return g; };
  HATS.btkettle = (g, c, L) => { const m = L ? goldM() : pl(c[0] || BRASS, { rough: .35 }); blob(g, m, [0, .1, 0], [.5, .3, .5]); put(g, cyl(.74, .74, .04, m, 40), [0, .02, 0]); blob(g, pl(c[1] || COP), [0, .38, 0], .07); };
  HATS.btheadset = (g, c, L) => { const m = L ? goldM() : fixed(0x2a2e36, { rough: .4 }); put(g, tor(.55, .05, m, Math.PI), [0, 0, 0], [0, 0, 0]);
    [-1, 1].forEach(s => { put(g, cyl(.16, .16, .1, m, 20), [s * .56, -.05, 0], [0, 0, Math.PI / 2]); blob(g, pl(c[0] || 0x3a8ad8), [s * .62, -.05, 0], [.04, .12, .12]); });
    const mic = put(g, cyl(.015, .015, .44, m, 6), [-.5, -.24, .22], [Math.PI / 2 - .3, 0, .5]); blob(g, pl(c[0] || 0x3a8ad8), [-.36, -.3, .42], .05); };
  const compass = L => { const g = new T.Group(), m = L ? goldM() : fixed(0xc8ced8, { rough: .25 }); [-1, 1].forEach(s => put(g, cyl(.016, .008, .5, m, 6), [s * .07, -.24, 0], [0, 0, s * .28])); blob(g, m, [0, 0, 0], .04); put(g, cyl(.012, .012, .1, m, 6), [0, .06, 0]); return g; };

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 黄楊と胡桃の象嵌 → 象牙と黒檀・銀 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set(['btkettle', 'btheadset']);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'breakthrough' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const n = 4, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { x.fillStyle = A; x.globalAlpha = .55; x.fillRect(i * s, j * s, s, s); x.globalAlpha = 1; } x.strokeStyle = B; x.lineWidth = W * .02; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, W); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'breakthrough' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const n = 4, s = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { x.fillStyle = A; x.globalAlpha = .55; x.fillRect(i * s, j * s, s, s); x.globalAlpha = 1; } x.strokeStyle = B; x.lineWidth = W * .02; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, W); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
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
      else if (tier === 2) base = new T.Color(hsl.l > .55 ? 0xfff2dc : 0x1e1618).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#5a3a24' : '#d8dde6', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#d8dde6'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(), pm = L ? goldM() : i % 2 ? fixed(sr ? 0x1a1416 : 0x3a2a24, { rough: sr ? .2 : .6 }) : fixed(sr ? 0xfff6e8 : 0xe8c890, { rough: sr ? .2 : .6 }); put(pg, cyl(.13, .15, .06, pm, 20), [0, .03, 0]); put(pg, cyl(.06, .1, .16, pm, 20), [0, .14, 0]); blob(pg, pm, [0, .26, 0], .08); if (L) blob(pg, AtlasBoss3D.kit.gemM(i % 2 ? 0x3ab0ff : 0xff3d6e), [0, .26, .07], .035); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); put(q, cyl(.08, .1, .06, mt, 16), [0, -.1, 0]); put(q, cyl(.04, .07, .12, mt, 16), [0, -.01, 0]); blob(q, mt, [0, .09, 0], .065); return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xd8dde6).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'breakthrough' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
        if (tier === 3) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = k % 2 ? '#fff6e0' : fr; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .455, W / 2 + Math.sin(a) * W * .455, W * .03, 0, 7); x.fill(); } }).map, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1 });
    const c0 = surf(0, v - er * .7), n0 = surf(-w * .4, v - er * .7), n1 = surf(w * .4, v - er * .7), ang = Math.acos(Math.min(1, n0.n.dot(n1.n))), Rc = ang > .01 ? n0.p.distanceTo(n1.p) / ang : 50;
    const geo = new T.SphereGeometry(Rc, 64, 40, Math.PI / 2 - w / Rc / 2, w / Rc, Math.PI / 2 - h / Rc / 2, h / Rc); geo.translate(0, 0, -Rc);   // (a fine mesh: the coarse one sank into the head)
    const dm = mesh(geo, mt); noShadow(dm); dm.userData.cart = true; K.stick(g, dm, c0, .007);
    g.traverse(q => { const mm = q.material; if (q !== dm && mm && mm.transparent && mm.map && mm.depthWrite === false) q.translateZ(.008); });   // (the blush in front of it)
  };
  const forms = (g, tier, V) => { const bb = bodyBox(g), L = tier >= 3, mt = L ? fixed(V.pearl, { rough: .15, sheen: 0xe8d8ff, sheenK: .6 }) : fixed(0xd8dde6, { rough: .22, sheen: 0xfff4d0, sheenK: .5 }); mt.clearcoat = 1;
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
    if (k === 'pawn') {
      // ススムリス: a boxwood pawn — foot with an arrow pointing forward, waist, collar, the ball head is the face; a bushy tail behind
      const bx = woodM(BOX, { under: 0xd8b070 });
      put(g, cyl(.6, .66, .22, bx, 40), [0, .11, 0]); put(g, tor(.6, .04, woodM(0xd8b070)), [0, .22, 0], [Math.PI / 2, 0, 0]);
      put(g, cyl(.3, .52, .7, bx, 40), [0, .56, 0]); put(g, cyl(.42, .42, .1, bx, 40), [0, .94, 0]);
      const ar = new T.Shape(); ar.moveTo(-.07, -.16); ar.lineTo(.07, -.16); ar.lineTo(.07, 0); ar.lineTo(.16, 0); ar.lineTo(0, .16); ar.lineTo(-.16, 0); ar.lineTo(-.07, 0); ar.closePath();
      const am = put(g, mesh(new T.ShapeGeometry(ar), fixed(COP)), [0, .12, .665]); noShadow(am);
      const hc = V3(0, 1.42, 0), r = .5; blob(g, bx, [0, 1.42, 0], r);
      const tl = new T.Group(); [0, 1, 2, 3, 4].forEach(i => blob(tl, woodM(0xc8864a, { rough: .9 }), [0, i * .26, -Math.sin(i * .7) * .25], [.26 + i * .02, .24, .22])); tl.position.set(.1, .3, -.62); tl.rotation.x = -.15; g.add(tl);
      [-1, 1].forEach(s => { blob(g, bx, [s * .42, .72, .12], [.1, .17, .1], [0, 0, s * .5]); blob(g, bx, [s * .3, .16, .5], [.13, .07, .15]); });
      [-1, 1].forEach(s => { const e = put(g, cone(.11, .24, woodM(0xc8864a), 12), [s * .26, 1.88, -.02], [0, 0, -s * .3]); });
      eyes = face(g, ell(hc, [r, r, r]), { er: .085, gap: .17, v: 0, mouth: 'w', mw: .06, by: .1, bx: .1 });
      if (R1) hatOn(g, 'btkettle', m.hc, L, [0, 1.84, 0], .8);
      if (R2 && OUTFIT) { // the outfit: a round copper shield and a sash
        const sh = new T.Group(); put(sh, cyl(.3, .3, .06, L ? goldM() : pl(COP, { rough: .4 }), 32), [0, 0, 0], [Math.PI / 2, 0, 0]); put(sh, tor(.3, .03, L ? goldM() : pl(BRASS, { rough: .35 })), [0, 0, .02]);
        const p0 = pawn(.3, pl(BOX)); p0.position.set(0, -.12, .04); sh.add(p0); sh.position.set(.58, .66, .3); sh.rotation.y = -.4; g.add(sh);
        const sa = put(g, tor(.46, .05, pl(m.sc || 0xd8433b), Math.PI * 2), [0, .66, .02], [Math.PI / 2 - .2, .55, 0]); sa.scale.set(1, 1.05, 1); }
      head = [1.42, .7, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'box') {
      // ジリオンワン: the software box the game first came in, its CD peeking out of the top, floppy ears
      const bxm = pl(m.c[0], { rough: .5 }), c0 = V3(0, 1.0, 0), S = [1.3, 1.6, .34];
      K.sq(g, bxm, [0, 1.0, 0], S, .16);
      const fz = S[2] / 2 + .004;
      plane(g, 1.1, .74, boardTex('bt-cover', 8, { pcs: [[0, 6, 1], [1, 6, 1], [2, 7, 1], [3, 6, 1], [4, 5, 1], [5, 6, 1], [6, 7, 1], [7, 6, 1], [1, 1, 0], [2, 0, 0], [3, 1, 0], [4, 1, 0], [5, 0, 0], [6, 1, 0], [3, 3, 0], [4, 4, 1]] }), [0, .62, fz], [0, 0, 0]);
      K.sq(g, pl(0xfff4dc), [0, 1.36, fz - .01], [1.04, .5, .04], .3);
      const cd = new T.Group(); put(cd, cyl(.42, .42, .02, M({ color: 0xdfe6f0, metalness: .6, roughness: .2 }), 48), [0, 0, 0], [Math.PI / 2, 0, 0]);
      put(cd, cyl(.42, .42, .021, M({ color: 0xffffff, transparent: true, opacity: .25, roughness: .1 }), 48, 1, false), [0, 0, .002], [Math.PI / 2, 0, 0]);
      put(cd, cyl(.08, .08, .03, fixed(0xffffff), 24), [0, 0, 0], [Math.PI / 2, 0, 0]); put(cd, tor(.3, .01, fixed(0xff9ad8)), [0, 0, .012]); put(cd, tor(.22, .01, fixed(0x8ae0ff)), [0, 0, .012]);
      cd.position.set(.1, 1.9, -.02); g.add(cd);
      [-1, 1].forEach(s => { blob(g, pl(m.c[1] || 0xc8864a), [s * .62, 1.66, .04], [.1, .26, .07], [0, 0, s * .25]); });
      [-1, 1].forEach(s => { blob(g, bxm, [s * .72, 1.0, .03], [.1, .17, .1], [0, 0, s * .5]); blob(g, bxm, [s * .3, .1, .05], [.17, .09, .2]); });
      eyes = face(g, flatS(0, 1.36, fz + .03), { er: .085, gap: .2, v: 0, mouth: 'w', mw: .07, by: .09, bx: .13 });
      blob(g, fixed(0x3a2a24), [0, 1.3, fz + .04], [.035, .025, .02]);
      if (R1) hatOn(g, 'tophat', m.hc, L, [-.22, 2.02, -.02], .62, .15);
      if (R2 && OUTFIT) { // the outfit: a bow tie and the shop's paper sash round the box
        [-1, 1].forEach(s => blob(g, pl(m.sc || COP), [s * .1, 1.08, fz + .04], [.1, .06, .03], [0, 0, s * .3])); blob(g, pl(m.sc || COP), [0, 1.08, fz + .05], .04);
        const band = K.sq(g, L ? goldM() : pl(0xffd23a), [0, .22, 0], [1.34, .16, .38], .2); }
      head = [1.3, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'board7') {
      // トロイカホー: the board it was born on — a 7×7 board standing up, an owl's facial disc in the middle, ear tufts on its corners
      const wal = woodM(WAL), S = [1.6, 1.6, .22];
      K.sq(g, wal, [0, 1.04, 0], S, .14);
      plane(g, 1.44, 1.44, boardTex('bt-b7', 7, { pcs: [[0, 6, 1], [1, 6, 1], [2, 6, 1], [4, 6, 1], [5, 6, 1], [6, 6, 1], [0, 0, 0], [1, 0, 0], [5, 0, 0], [6, 0, 0], [6, 1, 0], [0, 5, 1]] }), [0, 1.04, .114]);
      blob(g, pl(0xfff2dc, { rough: .8 }), [0, 1.08, .12], [.5, .4, .06]);
      [-1, 1].forEach(s => put(g, cone(.14, .4, wal, 4), [s * .62, 1.98, 0], [0, Math.PI / 4, -s * .35]));
      blob(g, fixed(0xf0a030), [0, 1.0, .19], [.06, .05, .05]);
      [-1, 1].forEach(s => { blob(g, wal, [s * .88, 1.0, -.02], [.1, .34, .2], [0, 0, s * .3]); put(g, cyl(.06, .07, .3, wal, 12), [s * .4, .15, 0]); blob(g, fixed(0xf0a030), [s * .4, .04, .1], [.16, .06, .18]); });
      eyes = face(g, flatS(0, 1.14, .185), { er: .1, gap: .2, v: 0, mouth: 'none', by: .1, bx: .17 });
      if (rank >= .25) brows(g, flatS(0, 1.14, .186), .2, .17);
      held = compass(L); held.position.set(-.96, 1.0, .3); held.rotation.z = .3;
      if (R1) hatOn(g, 'mortar', m.hc, L, [0, 1.92, 0], .9);
      if (R2 && OUTFIT) { // the outfit: a blueprint gown (a cape drawn with the 7×7 plan) and a pencil behind the tuft
        const cp = mesh(new T.SphereGeometry(1, 32, 16, Math.PI * 1.1, Math.PI * .8, Math.PI * .3, Math.PI * .5), M({ map: K.decal('bt-blue', 128, 128, (x, W) => { x.fillStyle = '#2a5a9a'; x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(220,240,255,.7)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, W); x.stroke(); x.beginPath(); x.moveTo(0, i * W / 8); x.lineTo(W, i * W / 8); x.stroke(); } }).map, roughness: .8, side: T.DoubleSide }));
        cp.scale.set(.85, 1.1, .4); cp.position.set(0, 1.3, -.14); g.add(cp); }
      head = [1.1, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'trophy') {
      // トロフィニャ: the cup of the 2001 8×8 Game Design Competition — a brass cup (the face), cat's ears on the rim, handles for arms,
      // a stem and a plinth with a little 8×8 plaque
      const br = L ? goldM() : pl(BRASS, { under: 0xc08040, uk: .5, rough: .35, sheenK: .5 }), dk = woodM(0x3a2a24);
      const cup = put(g, mesh(new T.LatheGeometry([[0, 0], [.2, .02], [.42, .14], [.56, .4], [.6, .72], [.62, .9], [.58, .92]].map(([a, b]) => new T.Vector2(a, b)), 40), br), [0, .92, 0]);
      put(g, tor(.6, .04, br), [0, 1.83, 0], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { put(g, tor(.2, .05, br, Math.PI * 1.2), [s * .62, 1.42, 0], [0, 0, s > 0 ? -Math.PI * .6 : Math.PI * 1.6]); put(g, cone(.14, .28, br, 4), [s * .42, 1.98, 0], [0, Math.PI / 4, -s * .3]); blob(g, pl(0xffb0c0), [s * .41, 1.95, .06], [.05, .08, .02]); });
      put(g, cyl(.08, .12, .3, br, 20), [0, .78, 0]); put(g, cyl(.26, .3, .1, br, 32), [0, .6, 0]);
      K.sq(g, dk, [0, .3, 0], [.84, .5, .64], .2);
      plane(g, .34, .34, boardTex('bt-plaque', 8, { light: '#f0d080', dark: '#8a5a20' }), [0, .3, .325]);
      eyes = face(g, cylS(V3(0, 1.42, 0), .565), { er: .09, gap: .19, v: 0, mouth: 'w', mw: .06, by: .1, bx: .13 });
      [-1, 1].forEach(s => blob(g, br, [s * .24, .06, .2], [.14, .06, .16]));
      if (R1) { // a rosette ribbon
        const ro = new T.Group(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(ro, pl(m.hc ? m.hc[0] : 0x8a3a5a), [Math.cos(a) * .1, Math.sin(a) * .1, 0], [.06, .06, .02]); } blob(ro, pl(0xffffff), [0, 0, .02], .07);
        [-1, 1].forEach(s => put(ro, mesh(new T.BoxGeometry(.06, .22, .01), pl(m.hc ? m.hc[0] : 0x8a3a5a)), [s * .05, -.18, 0], [0, 0, s * .2])); ro.position.set(.36, 1.18, .5); ro.rotation.y = .5; ro.scale.setScalar(1.5); g.add(ro);
        hatOn(g, 'laurel', [0x5aa040], L, [0, 1.96, 0], 1.0); }   // (2nd pass: the winner's laurel on the rim — R read the same as N)
      if (R2 && OUTFIT) { // the outfit: a velvet dress — the plinth grows into a tiered red velvet skirt, a pearl necklace round the rim
        put(g, cyl(.5, .66, .34, pl(m.sc || 0x8a3a5a, { rough: .9, sheenK: .7 }), 40), [0, .17, 0]); put(g, tor(.66, .04, L ? goldM() : pl(BRASS)), [0, .02, 0], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 14; i++) { const a = Math.PI * (.15 + i / 13 * .7); blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(a) * .6, 1.72 - Math.sin(a) * .1, Math.sin(a) * .22 + .38], .035); } }
      head = [1.4, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'laptop') {
      // ネットホーク: a laptop for playing online — the keyboard below, the screen with a game on it is the face, a hawk's wings
      const sh = pl(m.c[0], { rough: .4 }), c0 = V3(0, 1.1, 0);
      K.sq(g, sh, [0, .22, .3], [1.6, .14, 1.0], .2); plane(g, 1.36, .7, K.decal('bt-keys', 200, 100, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a2e36'; for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) x.fillRect(4 + i * 19.5, 4 + j * 17, 16, 13); x.fillRect(50, 72, 100, 13); x.fillStyle = '#3a3e48'; x.fillRect(70, 88, 60, 10); }), [0, .296, .32], [-Math.PI / 2, 0, 0]);
      const scr = new T.Group(); K.sq(scr, sh, [0, .62, 0], [1.6, 1.12, .1], .2); K.sq(scr, fixed(0x1a2030, { rough: .2 }), [0, .64, .045], [1.44, .96, .02], .2);
      plane(scr, .5, .5, boardTex('bt-scr', 8, { pcs: [[1, 6, 1], [2, 6, 1], [3, 5, 1], [5, 6, 1], [2, 1, 0], [4, 1, 0], [5, 2, 0], [6, 1, 0]] }), [.42, .64, .058]);
      plane(scr, .66, .84, K.decal('bt-scrbg', 64, 80, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5aa8f0'); gr.addColorStop(1, '#3a7ad8'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }), [-.34, .64, .057]);
      scr.position.set(0, .26, -.2); scr.rotation.x = -.12; g.add(scr);
      [-1, 1].forEach(s => { const w = new T.Group(); for (let i = 0; i < 5; i++) { const a = (.15 + i * .2) * s; const f = blob(w, pl(i % 2 ? (m.c[1] || 0x7a5a40) : 0x9a7a58, { rough: .8 }), [Math.sin(a) * .26, Math.cos(a) * .26 - .1, -i * .01], [.07, .26 - i * .025, .03]); f.rotation.z = -a; }
        blob(w, pl(m.c[1] || 0x7a5a40, { rough: .8 }), [0, -.06, 0], [.12, .12, .05]); w.scale.setScalar(1.55); w.position.set(s * .84, .88, -.26); w.rotation.z = -s * .55; g.add(w); });   // (4th pass: bigger wings, rooted at the screen's edge — they looked small and loose)
      [-1, 1].forEach(s => blob(g, fixed(0xf0a030), [s * .4, .08, .55], [.16, .06, .14]));
      blob(g, fixed(0xf0a030), [-.34, .82, -.08], [.06, .045, .04]);
      eyes = face(g, flatS(-.34, 1.0, -.11), { er: .085, gap: .14, v: .02, mouth: 'none', by: .1, bx: .1, blush: true });
      brows(g, flatS(-.34, 1.0, -.105), .14, .16);
      if (R1) hatOn(g, 'btheadset', m.hc, L, [0, 1.48, -.24], .9);
      if (R2 && OUTFIT) { // the outfit: a scarf of network cable round the hinge, its plug swinging
        put(g, tor(.6, .05, pl(m.sc || 0x3a8ad8), Math.PI), [0, .34, -.18], [Math.PI / 2, 0, Math.PI]); K.sq(g, L ? goldM() : fixed(0xd8dde6, { rough: .3 }), [.7, .3, .2], [.12, .1, .16], .3);
        const ant = put(g, cyl(.02, .02, .4, fixed(0x2a2e36), 6), [.68, 1.62, -.26], [0, 0, -.3]); blob(g, pl(m.sc || 0x3a8ad8), [.74, 1.82, -.26], .05); }
      head = [1.0, .9, .0]; top = [0, 2.0, 0, 0];
    } else if (k === 'wall') {
      // カベヤブリ: the wall a side builds — copper bricks with two rows of pawns along its top, a crack it charges through, bull's horns
      const cp = pl(COP, { rough: .7 }), c0 = V3(0, .86, 0), S = [1.7, 1.4, .7];
      K.sq(g, cp, [0, .86, 0], S, .16);
      plane(g, 1.62, 1.32, K.decal('bt-brick' + (L ? 'g' : ''), 256, 208, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = L ? 'rgba(255,214,90,.9)' : 'rgba(250,224,190,.85)'; x.lineWidth = 6;
        for (let j = 0; j <= 5; j++) { x.beginPath(); x.moveTo(0, j * H / 5); x.lineTo(W, j * H / 5); x.stroke(); for (let i = 0; i <= 4; i++) { const u = i * W / 4 + (j % 2) * W / 8; x.beginPath(); x.moveTo(u, j * H / 5); x.lineTo(u, (j + 1) * H / 5); x.stroke(); } }
        x.strokeStyle = 'rgba(60,30,20,.75)'; x.lineWidth = 5; x.beginPath(); x.moveTo(W * .66, 0); x.lineTo(W * .6, H * .2); x.lineTo(W * .72, H * .34); x.lineTo(W * .64, H * .55); x.stroke(); }), [0, .86, S[2] / 2 + .004]);
      const bxm = woodM(BOX), ebm = woodM(EBONY); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const p0 = pawn(.3, R2 && r ? ebm : bxm); p0.position.set(-.62 + i * .25, 1.56, .16 - r * .3); g.add(p0); }
      [-1, 1].forEach(s => { const h = put(g, cone(.11, .52, L ? goldM() : fixed(0xf4ead0, { rough: .5 }), 16), [s * .96, 1.6, .1], [0, 0, -s * 1.0]); });
      [-1, 1].forEach(s => { blob(g, cp, [s * .98, .78, .1], [.18, .28, .18], [0, 0, s * .3]); blob(g, fixed(0x5a3a2a), [s * .4, .08, .2], [.22, .1, .26]); });
      const front = flatS(0, 1.0, S[2] / 2 + .02);
      eyes = face(g, front, { er: .1, gap: .3, v: 0, mouth: 'open', mw: .1, my: .3, by: .12, bx: .17 });
      brows(g, flatS(0, 1.0, S[2] / 2 + .025), .3, .17);
      if (R1) { // the iron helmet the horns come through, and a dent of the charge
        hatOn(g, 'helmet', [0x6a6e78, 0xa8aeb8], L, [0, 1.88, -.1], .7); }
      if (R2 && OUTFIT) { // the outfit: riveted iron bands round the wall and a dark row of ebony pawns behind
        [.36, 1.36].forEach(y => { K.sq(g, L ? goldM() : fixed(0x7a808c, { rough: .35 }), [0, y, 0], [1.76, .12, .76], .2); for (let i = 0; i < 6; i++) blob(g, L ? goldM() : fixed(0xa8aeb8), [-.75 + i * .3, y, .39], .03); }); }
      head = [1.0, .95, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'goal') {
      // ゴールタン, the rules course's guide: the goal row come alive — eight squares of the board in a row, a pawn that just reached it,
      // the chequered goal flag on two poles
      for (let i = 0; i < 8; i++) K.sq(g, woodM(i % 2 ? WAL : MAPLE), [-.98 + i * .28, .78, 0], [.28, .62, .3], .2);
      K.sq(g, woodM(0x3a2a24), [0, .44, 0], [2.32, .1, .34], .3);
      [-1, 1].forEach(s => { put(g, cyl(.06, .07, .36, woodM(0x3a2a24), 12), [s * .8, .2, 0]); blob(g, fixed(COP), [s * .8, .04, .1], [.16, .06, .18]); });
      [-1, 1].forEach(s => put(g, cyl(.025, .025, 1.1, fixed(0xc8ced8, { rough: .3 }), 8), [s * 1.06, 1.4, -.05]));
      const fl = plane(g, 2.1, .36, K.decal('bt-flag', 256, 44, (x, W, H) => { for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#2a2a30' : '#ffffff'; x.fillRect(i * W / 24, j * H / 4, W / 24 + 1, H / 4 + 1); } }), [0, 1.78, -.05]); fl.material.side = T.DoubleSide;
      const pw = pawn(.62, woodM(BOX)); pw.position.set(.84, 1.09, .02); g.add(pw); [-1, 1].forEach(s => blob(g, woodM(BOX), [.84 + s * .16, 1.62, .02], [.05, .1, .05], [0, 0, -s * .6]));
      blob(g, pl(0xfff2dc, { rough: .8 }), [0, .82, .16], [.36, .24, .04]);
      [-1, 1].forEach(s => blob(g, woodM(MAPLE), [s * 1.2, .88, .05], [.09, .16, .09], [0, 0, s * .6]));
      eyes = face(g, flatS(0, .86, .2), { er: .085, gap: .14, v: 0, mouth: 'open', mw: .06, by: .1, bx: .12 });
      head = [.9, .9, .1]; top = [0, 2.1, 0, 0];
    } else {
      // ヨミキリオン (UR): a lion whose body is the 8×8 board with both armies on it, its mane sixteen pawns (boxwood and ebony);
      // R a crown, SR the cape and an orb, SSR / UR gold and the stars
      const wal = woodM(WAL), mn = L ? goldM() : woodM(COP, { rough: .7 });
      K.sq(g, wal, [0, .7, 0], [1.24, 1.2, .6], .18);
      plane(g, 1.1, 1.06, boardTex('bt-lion' + (L ? 'g' : ''), 8, { gold: L, frame: L ? '#ffd65a' : null, pcs: [[0, 7, 1], [1, 6, 1], [2, 7, 1], [3, 6, 1], [5, 7, 1], [6, 6, 1], [7, 7, 1], [4, 4, 1], [3, 2, 1], [0, 0, 0], [1, 1, 0], [2, 0, 0], [5, 1, 0], [6, 0, 0], [7, 1, 0]] }), [0, .7, .305]);
      const hc = V3(0, 1.72, .05), HR = [.52, .48, .44];
      for (let i = 0; i < 16; i++) { if (R1 && i >= 3 && i <= 5) continue;   // (from R the top of the mane opens for the crown: it was hidden in it)
        const a = i / 16 * Math.PI * 2, p0 = pawn(.42, L && i % 2 === 0 ? goldM() : woodM(i % 2 ? EBONY : BOX)); p0.position.set(Math.cos(a) * .7, 1.72 + Math.sin(a) * .68, -.14); p0.rotation.z = a - Math.PI / 2; g.add(p0); }
      blob(g, mn, [0, 1.72, -.06], [.76, .72, .32]);
      blob(g, woodM(0xf8dcae), [0, 1.72, .05], HR); blob(g, woodM(0xfff0d8), [0, 1.58, .4], [.24, .16, .12]); blob(g, fixed(0x5a3a2a), [0, 1.66, .5], [.06, .045, .03]);
      [-1, 1].forEach(s => { blob(g, woodM(0xf8dcae), [s * .38, 2.1, .06], [.12, .12, .07]); blob(g, pl(0xffb0a0), [s * .38, 2.1, .11], [.06, .06, .02]); });
      [-1, 1].forEach(s => { blob(g, woodM(0xf0c890), [s * .72, .86, .1], [.14, .24, .14], [0, 0, s * .4]); blob(g, woodM(0xf0c890), [s * .34, .08, .22], [.2, .1, .26]); });
      const tl = put(g, cyl(.04, .04, .7, woodM(0xf0c890), 8), [.6, .5, -.4], [.6, 0, -.8]); blob(g, mn, [.9, .74, -.62], .1);
      eyes = face(g, ell(hc, HR), { er: .09, gap: .19, v: .08, mouth: 'w', mw: .06, by: .12, bx: .14 });
      brows(g, ell(hc, HR), .19, .24);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xf0c040], L, [0, 2.26, .2], .62, 0, -.12);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || COP)); const o = PROPS.orb(c, L); o.position.set(-.86, .9, .3); g.add(o); }
      head = [1.72, .75, .1]; top = [0, 2.6, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'lion') blob(g, goldM(), k === 'pawn' ? [0, .94, .44] : k === 'trophy' ? [0, .3, .34] : k === 'wall' ? [-.5, .5, .38] : k === 'laptop' ? [.6, .3, .82] : [.44, 1.62, .2], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('breakthrough', body);
  // ゴールタン: the rules course's guide (images/atlas/av/goaltan-1.webp — node tools/boss-render.js --id goaltan-1)
  AtlasBoss3D.guide('goaltan', 'breakthrough', { guide: 1, body: 'goal', c: [MAPLE, WAL, COP] });
})();
