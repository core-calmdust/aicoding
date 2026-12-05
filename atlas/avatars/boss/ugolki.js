/* アトラモ（ボス）の体 — ウゴルキ（ugolki）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものがウゴルキの駒・盤・きまり — 白磁に藍の花の駒（Lv.1–3）、藍に白の花の駒（4–6）、グジェリ焼きの絵付けの入れ子人形（7–9、盤の意匠）、
   親戚のハルマの盤（10–12、1883年ごろの外科医モンクス）、3つ並んで跳ぶ連続ジャンプ（13–15、トロイカ）、相手の陣をふさぐ通せんぼの小屋（16–18）、
   12枚の陣が城壁になった勇者（19–21、出発の陣と40手のきまり）、グジェリ焼きの盤そのもの（UR 22–23、不死身のコシチェイ）。天上ジャルプティはそのまま。
   R：帽子や道具、SR：衣装、SSR / UR：金と星。案内役グジェリン＝盤の釉のかかったタイル（藍の花）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const POR = 0xf8f8fa, COB = 0x1d3f9a, COB2 = 0x2c56c8;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  const glaze = (c, o = {}) => fixed(c, Object.assign({ rough: .18, rim: .25 }, o));
  // a Gzhel flower painted in cobalt (or white) — petals, leaves and curls
  const flower = (x, cx, cy, r, col) => { x.fillStyle = col; x.strokeStyle = col; x.lineWidth = r * .1; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .45, cy + Math.sin(a) * r * .45, r * .36, r * .18, a, 0, 7); x.fill(); }
    x.beginPath(); x.arc(cx, cy, r * .16, 0, 7); x.fill(); [[-1, 1], [1, 1]].forEach(([s]) => { x.beginPath(); x.arc(cx + s * r * .9, cy + r * .9, r * .45, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0); x.stroke(); }); };
  const flowerTex = (key, bg, col) => K.decal(key, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); if (bg) { x.fillStyle = bg; x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.fill(); } flower(x, W / 2, W * .46, W * .3, col); });
  // the board (n × n glazed tiles, a cobalt rim), corners filled with pieces (camps)
  const boardTex = (key, n, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = o.gold ? ((i + j) % 2 ? '#ffe9a0' : '#fff6d8') : ((i + j) % 2 ? '#e8eef8' : '#ffffff'); x.fillRect(i * s, j * s, s + 1, s + 1); }
    x.strokeStyle = o.gold ? 'rgba(200,150,40,.6)' : 'rgba(29,63,154,.35)'; x.lineWidth = 1.5; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, W); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
    (o.camps || []).forEach(([i0, j0, w, h, col]) => { for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + h; j++) { x.fillStyle = col; x.beginPath(); x.arc((i + .5) * s, (j + .5) * s, s * .36, 0, 7); x.fill(); } });
    (o.stairs || []).forEach(([corner, col]) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i + j <= 4 && !(i + j === 4 && (i === 0 || j === 0))) { const ii = corner % 2 ? n - 1 - i : i, jj = corner > 1 ? n - 1 - j : j; x.fillStyle = col; x.fillRect(ii * s + 1, jj * s + 1, s - 2, s - 2); } });
    x.strokeStyle = o.gold ? '#c8962a' : '#1d3f9a'; x.lineWidth = W * .025; x.strokeRect(0, 0, W, W); });
  // a porcelain puck (piece), r across, h thick, facing +z (standing up), a flower painted on its face
  const puck = (g, r, h, white, L, p, rot, plain) => { const pg = new T.Group(); put(pg, cyl(r, r, h, L ? goldM() : glaze(white ? POR : COB), 40), [0, 0, 0], [Math.PI / 2, 0, 0]);
    put(pg, tor(r * .96, h * .3, L ? goldM() : glaze(white ? 0xe8ecf4 : 0x16337e)), [0, 0, h * .3]);
    if (!plain) plane(pg, r * 1.7, r * 1.7, flowerTex('ug-fl' + (white ? 'w' : 'c'), null, white ? '#1d3f9a' : '#f4f6ff'), [0, 0, h / 2 + .004]); pg.position.set(...p); if (rot) pg.rotation.set(...rot); g.add(pg); return pg; };

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 白磁にコバルトの絵付け → コバルトと金彩 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set([]);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'ugolki' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const s = W / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = (i + .5) * s, cy = (j + .5) * s; x.fillStyle = A; for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * .17, cy + Math.sin(a) * s * .17, s * .14, s * .07, a, 0, 7); x.fill(); } x.fillStyle = B; x.beginPath(); x.arc(cx, cy, s * .06, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'ugolki' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const s = W / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const cx = (i + .5) * s, cy = (j + .5) * s; x.fillStyle = A; for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * .17, cy + Math.sin(a) * s * .17, s * .14, s * .07, a, 0, 7); x.fill(); } x.fillStyle = B; x.beginPath(); x.arc(cx, cy, s * .06, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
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
      else if (tier === 2) base = new T.Color(hsl.l > .6 ? 0x9ab4f0 : 0x0f2a78).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#1d3f9a' : '#ffd65a', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#ffd65a'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(); put(pg, cyl(.15, .15, .08, L ? goldM() : fixed(i % 2 ? 0x1d3f9a : 0xf8f8fa, { rough: sr ? .12 : .4 }), 24), [0, .04, 0]); put(pg, tor(.13, .018, L ? AtlasBoss3D.kit.gemM(0x5ad8ff) : sr ? fixed(0xffd65a, { rough: .2 }) : fixed(i % 2 ? 0xf8f8fa : 0x1d3f9a)), [0, .085, 0], [Math.PI / 2, 0, 0]); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; blob(q, mt, [Math.cos(a) * .07, Math.sin(a) * .07, 0], [.055, .035, .03], [0, 0, a]); } return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xe8c050).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'ugolki' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
        if (tier === 3) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = k % 2 ? '#fff6e0' : fr; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .455, W / 2 + Math.sin(a) * W * .455, W * .03, 0, 7); x.fill(); } }).map, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1 });
    const c0 = surf(0, v - er * .7), n0 = surf(-w * .4, v - er * .7), n1 = surf(w * .4, v - er * .7), ang = Math.acos(Math.min(1, n0.n.dot(n1.n))), Rc = ang > .01 ? n0.p.distanceTo(n1.p) / ang : 50;
    const geo = new T.SphereGeometry(Rc, 64, 40, Math.PI / 2 - w / Rc / 2, w / Rc, Math.PI / 2 - h / Rc / 2, h / Rc); geo.translate(0, 0, -Rc);   // (a fine mesh: the coarse one sank into the head)
    const dm = mesh(geo, mt); noShadow(dm); dm.userData.cart = true; K.stick(g, dm, c0, .007);
    g.traverse(q => { const mm = q.material; if (q !== dm && mm && mm.transparent && mm.map && mm.depthWrite === false) q.translateZ(.008); });   // (the blush in front of it)
  };
  const forms = (g, tier, V) => { const bb = bodyBox(g), L = tier >= 3, mt = L ? fixed(V.pearl, { rough: .15, sheen: 0xe8d8ff, sheenK: .6 }) : fixed(0xe8c050, { rough: .22, sheen: 0xfff4d0, sheenK: .5 }); mt.clearcoat = 1;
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
    if (k === 'white' || k === 'cobalt') {
      // ウシャンクマ / コバルツネ: the two pieces — a glazed porcelain puck standing on edge, a cobalt flower on white (bear's round ears)
      // or a white flower on cobalt (fox's pointed ears); the face above the flower
      const W = k === 'white', r = .78, c0 = V3(0, .9, 0);
      put(g, cyl(r, r, .44, L ? goldM() : glaze(W ? POR : COB), 48), [0, .9, 0], [Math.PI / 2, 0, 0]);
      put(g, tor(r * .97, .1, L ? goldM() : glaze(W ? 0xe8ecf4 : 0x16337e)), [0, .9, .14]);
      plane(g, .9, .9, flowerTex('ug-big' + (W ? 'w' : 'c'), null, W ? '#1d3f9a' : '#f4f6ff'), [0, .7, .224]);
      if (W) [-1, 1].forEach(s => { blob(g, glaze(POR), [s * .52, 1.56, 0], [.18, .16, .12]); blob(g, glaze(COB), [s * .52, 1.56, .08], [.09, .08, .04]); });
      else [-1, 1].forEach(s => { put(g, cone(.16, .4, glaze(COB), 4), [s * .44, 1.68, 0], [0, Math.PI / 4, -s * .3]); blob(g, glaze(POR), [s * .44, 1.66, .07], [.06, .12, .03]); });
      [-1, 1].forEach(s => { blob(g, glaze(W ? COB : POR), [s * .3, .1, .1], [.15, .08, .17]); blob(g, glaze(W ? POR : COB), [s * .84, .9, .04], [.1, .17, .1], [0, 0, s * .5]); });
      if (!W) { const tl = new T.Group(); [0, 1, 2].forEach(i => blob(tl, glaze(i === 2 ? POR : COB), [0, i * .2, -i * .1], [.17, .19, .17])); tl.position.set(.6, .3, -.4); tl.rotation.z = -.6; g.add(tl); }
      eyes = face(g, flatS(0, 1.12, .226), { er: .09, gap: .2, v: 0, mouth: W ? 'smile' : 'w', mw: .06, by: .1, bx: .16 });
      if (R1) hatOn(g, 'ushanka', m.hc || (W ? [0x6a5040, 0xfff4e6] : [0xd83a4a, 0xfff4e6]), L, [0, 1.66, 0], .72);
      if (R2 && OUTFIT) { // the outfit: a red embroidered scarf (W) or a Pavlovo Posad shawl (cobalt)
        const sc = mesh(new T.SphereGeometry(1, 32, 12, Math.PI * 1.1, Math.PI * .8, Math.PI * .35, Math.PI * .4), M({ map: K.decal('ug-shawl', 64, 64, (x, W2) => { x.fillStyle = '#d83a4a'; x.fillRect(0, 0, W2, W2); x.fillStyle = '#ffd65a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 16 + 8, j * 16 + 8, 4, 0, 7); x.fill(); } x.fillStyle = '#2a8a4a'; x.fillRect(0, 56, W2, 8); }).map, roughness: .85, side: T.DoubleSide }));
        sc.scale.set(.9, .9, .6); sc.position.set(0, 1.0, .0); g.add(sc); put(g, cone(.2, .3, pl(0xd83a4a), 3), [0, .36, .3], [Math.PI, 0, 0]); [-1, 1].forEach(s2 => blob(g, pl(0xd83a4a), [s2 * .14, .48, .28], [.12, .07, .05], [0, 0, s2 * .4])); }
      held = W ? new T.Group() : null; if (W) { puck(held, .14, .08, false, L, [0, 0, 0]); held.position.set(-.9, .8, .3); }
      head = [1.0, .85, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'doll') {
      // マトリョピョン: the Gzhel painting of the board on a nesting doll — white glaze, cobalt flowers; her belly is a tile with a piece,
      // and a smaller doll (a piece-shaped one) peeps out; rabbit ears
      const bd = glaze(POR); blob(g, bd, [0, .66, 0], [.62, .66, .56]); blob(g, bd, [0, 1.52, 0], [.44, .42, .42]);
      plane(g, .8, .8, flowerTex('ug-doll', null, '#1d3f9a'), [0, .52, .58]);
      blob(g, pl(0xfff0e4), [0, 1.52, .26], [.3, .28, .2]);
      const sc = blob(g, glaze(COB), [0, 1.62, -.02], [.46, .44, .44]); sc.scale.z = .42; sc.position.z = -.06;
      [-1, 1].forEach(s => { blob(g, glaze(POR), [s * .2, 2.06, -.04], [.08, .26, .06], [0, 0, -s * .15]); blob(g, glaze(COB), [s * .2, 2.04, 0], [.04, .18, .02], [0, 0, -s * .15]); });
      const mini = new T.Group(); blob(mini, glaze(COB), [0, .14, 0], [.13, .14, .12]); blob(mini, glaze(COB), [0, .34, 0], [.09, .09, .09]); blob(mini, pl(0xfff0e4), [0, .34, .06], [.06, .06, .04]); mini.position.set(.66, .2, .3); g.add(mini);
      [-1, 1].forEach(s => blob(g, bd, [s * .62, .96, .06], [.1, .16, .1], [0, 0, s * .5]));
      eyes = face(g, ell(V3(0, 1.52, .26), [.3, .28, .2]), { er: .07, gap: .12, v: .02, mouth: 'smile', mw: .04, by: .06, bx: .1 });
      held = PROPS.fan(c, L); held.scale.setScalar(.7); held.position.set(-.76, .8, .3);
      if (R1) hatOn(g, 'kokoshnik', m.hc || [COB], L, [0, 1.86, -.02], .62);
      if (R2 && OUTFIT) { put(g, tor(.6, .05, L ? goldM() : pl(0xd83a4a)), [0, 1.1, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) blob(g, fixed(0xd83a4a, { rough: .2 }), [Math.cos(Math.PI * (.2 + i * .1)) * .34, 1.16 - Math.sin(Math.PI * (.2 + i * .1)) * .06, .3 + Math.sin(Math.PI * (.2 + i * .1)) * .12], .035); }
      head = [1.52, .65, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'halma') {
      // モンクスワン: the board of Halma, Ugolki's cousin (George Howard Monks, about 1883) — 16 × 16 with stepped camps in the
      // corners; a dog's ears and the doctor's mustache
      const S = [1.6, 1.6, .2]; K.sq(g, pl(0x8a5a38, { rough: .5 }), [0, 1.0, 0], S, .14);
      plane(g, 1.48, 1.48, boardTex('ug-halma' + (L ? 'g' : ''), 16, { gold: L, stairs: [[0, 'rgba(216,58,74,.55)'], [3, 'rgba(29,63,154,.5)'], [1, 'rgba(58,170,90,.45)'], [2, 'rgba(240,180,40,.5)']] }), [0, 1.0, .104]);
      K.sq(g, pl(0xfff6ea, { rough: .8 }), [0, 1.08, .12], [.62, .46, .04], .4);
      [-1, 1].forEach(s => { blob(g, pl(0xb08a60), [s * .76, 1.6, .04], [.1, .28, .14], [0, 0, s * .25]); put(g, cyl(.05, .06, .3, pl(0x8a5a38), 10), [s * .4, .15, 0]); blob(g, pl(0x3a2a24), [s * .4, .04, .1], [.15, .06, .18]); blob(g, pl(0x8a5a38), [s * .9, 1.0, .02], [.08, .16, .08]); });
      [-1, 1].forEach(s => blob(g, pl(0x6a4a30), [s * .07, .98, .15], [.08, .025, .02], [0, 0, s * .3]));
      eyes = face(g, flatS(0, 1.14, .142), { er: .07, gap: .14, v: 0, mouth: 'none', by: .06, bx: .2 });
      held = new T.Group(); K.sq(held, pl(0x3a2a24), [0, 0, 0], [.34, .26, .16], .3); put(held, tor(.07, .015, pl(0x3a2a24), Math.PI), [0, .14, 0]); held.position.set(.94, .5, .3);
      if (R1) hatOn(g, 'tophat', m.hc || [0x2a2a38, COB], L, [0, 1.98, -.02], .6);
      if (R2 && OUTFIT) { [-1, 1].forEach(s => { const r0 = put(g, tor(.07, .012, L ? goldM() : fixed(0x3a3a48)), [s * .14, 1.14, .16]); }); put(g, cyl(.006, .006, .3, fixed(0xc8a040), 4), [.3, 1.0, .17], [0, 0, .8]); }
      head = [1.1, .9, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'troika') {
      // トロイカッポ: the chain jump — three pieces abreast under a painted duga (the troika's arch), leaping one after another; the
      // middle puck carries the face, a horse's mane and ears
      const dg = put(g, tor(.62, .07, L ? goldM() : pl(0xd83a4a, { rough: .5 }), Math.PI), [0, 1.0, -.1]);
      plane(g, .3, .3, flowerTex('ug-duga', null, '#ffd65a'), [0, 1.6, -.02]);
      [[-.72, .5, 0, true], [0, .9, .1, false], [.72, .5, 0, true]].forEach(([x0, y0, z0, w], i) => { puck(g, i === 1 ? .5 : .34, i === 1 ? .3 : .22, true, L && i === 1, [x0, y0 + (i === 1 ? .1 : 0), z0], null, i === 1); });
      for (let i = 0; i < 3; i++) put(g, tor(.18, .02, pl(0x8a8e98), Math.PI), [-.36 + i * .36, 1.48 + Math.sin(i) * .02, .1], [0, 0, 0]);
      for (let i = 0; i < 5; i++) blob(g, pl(0xfbfaf4, { rough: 1 }), [0, 1.52 - i * .02, -.1 - i * .08], [.12, .12, .1]);
      [-1, 1].forEach(s => { put(g, cone(.08, .2, glaze(POR), 8), [s * .2, 1.56, .08], [0, 0, -s * .3]); blob(g, glaze(COB), [s * .26, .08, .2], [.12, .06, .14]); });
      eyes = face(g, flatS(0, 1.12, .27), { er: .08, gap: .15, v: 0, mouth: 'open', mw: .05, by: .08, bx: .12 });
      held = null;
      if (R1) { // (2nd pass: R read the same as N) the coachman's bells hung from the duga and a red plume on top
        [-1, 1].forEach(s => { const b = new T.Group(); put(b, cone(.16, .26, L ? goldM() : fixed(0xffd65a, { rough: .25 }), 20), [0, 0, 0]); put(b, tor(.16, .025, L ? goldM() : fixed(0xd8a020)), [0, -.13, 0], [Math.PI / 2, 0, 0]); blob(b, fixed(0x5a3a1c), [0, -.15, 0], .04); b.position.set(s * .62, 1.12, -.02); g.add(b); });
        put(g, cone(.1, .5, pl(0xd83a4a, { rough: .9 }), 12), [0, 1.86, -.1]); blob(g, L ? goldM() : fixed(0xffd65a), [0, 1.62, -.1], [.08, .06, .08]); }
      if (R2 && OUTFIT) { put(g, tor(.3, .05, pl(m.sc || COB)), [0, .66, .14], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) blob(g, fixed(0xffd65a, { rough: .3 }), [s * (.4 + i * .12), .32 - i * .04, .2], .035); }); }
      head = [1.1, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'hut') {
      // ババヤニャン: the blockade — a hut walled with pieces squatting in the other side's corner, on chicken legs; a cat's ears and a
      // broom; the face in the hut's window
      const wd = pl(0x6a5040, { rough: .8 });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) puck(g, .22, .14, (i + j) % 2 === 0, false, [-.48 + i * .48, .78 + j * .44, .14]);
      K.sq(g, wd, [0, 1.22, -.08], [1.5, 1.36, .4], .18);
      const rf = new T.Group(); [-1, 1].forEach(s => { const r0 = K.sq(rf, pl(0x3a3440, { rough: .7 }), [s * .42, 0, 0], [.96, .1, .6], .3); r0.rotation.z = s * -.6; }); rf.position.set(0, 2.06, -.08); g.add(rf);
      [-1, 1].forEach(s => put(g, cone(.12, .28, pl(0x3a3440), 4), [s * .4, 2.42, -.08], [0, Math.PI / 4, -s * .3]));
      K.sq(g, pl(0xfff2c0, { glow: .3 }), [0, 1.22, .3], [.62, .52, .04], .3);
      [-1, 1].forEach(s => { const lg = put(g, cyl(.05, .07, .5, fixed(0xf0b030), 8), [s * .3, .3, 0], [0, 0, s * .15]); [-1, 0, 1].forEach(t => put(g, cyl(.02, .02, .2, fixed(0xf0b030), 6), [s * .3 + t * .07, .05, .08], [Math.PI / 2 - .3, t * .5, 0])); });
      eyes = face(g, flatS(0, 1.25, .322), { er: .08, gap: .14, v: 0, mouth: 'w', mw: .05, by: .08, bx: .12 });
      held = PROPS.broom ? PROPS.broom(c, L) : null; if (held) held.position.set(-.9, .9, .3);
      if (!held) { held = new T.Group(); put(held, cyl(.025, .025, 1.0, pl(0x8a6a4a), 8), [0, 0, 0]); put(held, cone(.12, .3, pl(0xd8b070, { rough: 1 }), 12), [0, -.6, 0], [Math.PI, 0, 0]); held.position.set(-.92, .9, .3); held.rotation.z = .3; }
      if (R1) { put(g, cyl(.08, .1, .4, pl(0x8a8e98), 12), [.46, 2.36, -.2]); for (let i = 0; i < 3; i++) blob(g, pl(0xe8e8ee, { rough: 1 }), [.5 + i * .08, 2.66 + i * .16, -.2], .08 + i * .03); }
      if (R2 && OUTFIT) { capeOn(g, pl(m.hc ? m.hc[0] : 0x8a3ad8)); for (let i = 0; i < 4; i++) blob(g, fixed(0xffffff, { glow: .6 }), [-.6 + i * .4, 2.0 + (i % 2) * .2, .3], .05); }
      head = [1.3, .95, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'firebird') {
      // ジャルプティ (天上): the Firebird of the Russian tales, flying corner to corner — its body a porcelain piece painted with a fire
      // bird in gold and red, its wings fans of the board's tiles glowing like embers, its tail the path of a jump: a trail of pieces
      // arcing up behind. R the kokoshnik and the golden apple it steals from the Tsar's garden (the tale of Ivan Tsarevich), SR the
      // cape and a collar of flame feathers, SSR / UR gold, the halo and the stars
      const FIRE = [0xff3d3d, 0xff7a3a, 0xffd65a], r = .66;
      put(g, cyl(r, r, .42, glaze(POR), 48), [0, .86, 0], [Math.PI / 2, 0, 0]);
      put(g, tor(r * .97, .09, goldM()), [0, .86, .14]);
      plane(g, .96, .96, K.decal('ug-firebird', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); for (let i = 0; i < 7; i++) { const a = Math.PI * (.15 + i * .12); x.fillStyle = ['#ff3d3d', '#ff7a3a', '#ffb03a', '#ffd65a'][i % 4]; x.beginPath(); x.ellipse(64 + Math.cos(a) * 30, 74 + Math.sin(a) * 26, 18, 7, a, 0, 7); x.fill(); }
        x.fillStyle = '#1d3f9a'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(30 + i * 17, 112, 4, 0, 7); x.fill(); } }), [0, .74, .216]);
      const hc = V3(0, 1.52, .08), HR = [.4, .38, .36]; blob(g, glaze(0xffc070), [0, 1.52, .08], HR);   // (3rd pass: a fire-gold head with a cobalt collar — the white head melted into the white piece)
      put(g, tor(.3, .05, glaze(COB)), [0, 1.18, .06], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => blob(g, glaze(0xff5a2a), [s * .3, 1.62, .1], [.12, .2, .08], [0, 0, s * .6]));
      blob(g, fixed(0xffe08a), [0, 1.44, .46], [.1, .07, .12]);
      [0, 1, 2].forEach(i => put(g, cone(.06, .34 - Math.abs(i - 1) * .08, fixed(FIRE[i], { glow: .3 }), 8), [(i - 1) * .14, (R1 ? 2.24 : 1.94) - Math.abs(i - 1) * .04, R1 ? -.2 : 0], [0, 0, (1 - i) * .35]));
      [-1, 1].forEach(s => { const wg = new T.Group(); for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) K.sq(wg, fixed(FIRE[(i + j) % 3], { glow: .25, rough: .3 }), [j * .2 + .1, i * .2, 0], [.18, .18, .06], .3);
        wg.position.set(s * .6, .8, -.12); wg.scale.x = s; wg.rotation.z = s * -.5; g.add(wg); });
      for (let i = 0; i < 5; i++) { const t = i / 4; puck(g, .2 - i * .025, .1, i % 2 === 0, false, [.62 + t * .5, .7 + t * 1.1, .05 - t * .2], [0, -.4, 0], true); }   // (rising at its side, in front of the cape)
      [-1, 1].forEach(s => blob(g, fixed(0xffb03a), [s * .24, .08, .14], [.14, .06, .16]));
      // (天上 is gacha-only, always SSR/UR: the body keeps its colours — gold only on the trims, or the game's things vanish in gold)
      eyes = face(g, ell(hc, HR), { er: .075, gap: .15, v: .06, mouth: 'none', by: .07, bx: .12 });
      if (R1) { hatOn(g, 'kokoshnik', m.hc || [0xffd65a, 0xff3d6e], L, [0, 1.84, -.04], .55); held = new T.Group(); blob(held, goldM(), [0, 0, 0], .16); put(held, cyl(.015, .015, .1, pl(0x6a4a2a), 6), [0, .17, 0]); blob(held, pl(0x3aa040), [.06, .2, 0], [.07, .03, .04]); held.position.set(-.86, .8, .3); }
      if (R2 && OUTFIT) { for (let i = 0; i < 9; i++) { const a = Math.PI * (.12 + i / 8 * .76); put(g, cone(.06, .26, fixed(FIRE[i % 3], { glow: .3 }), 8), [Math.cos(a) * .36, 1.18 - Math.sin(a) * .1, .2 + Math.sin(a) * .12], [Math.PI / 2 + .3, 0, Math.PI / 2 - a]); } }
      head = [1.5, .65, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'camp') {
      // ボガトベア: the camp a side starts from — twelve pieces (3 × 4) built up into a kremlin wall round a bear-faced tower; the
      // bogatyr's helmet; the forty-move rule's banner (leave the camp by move 40)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) puck(g, .2, .14, false, L, [-.6 + i * .4, .4 + j * .38, .3]);
      K.sq(g, pl(0xd8433b, { rough: .6 }), [0, .8, 0], [1.7, 1.3, .5], .14);
      for (let i = 0; i < 5; i++) K.sq(g, pl(0xd8433b, { rough: .6 }), [-.68 + i * .34, 1.52, 0], [.2, .2, .5], .3);
      const hc = V3(0, 1.86, .05); blob(g, pl(0x7a5a46), [0, 1.86, .05], [.42, .38, .36]); blob(g, pl(0xf0dcc8), [0, 1.76, .34], [.18, .13, .1]); blob(g, fixed(0x2a1a18), [0, 1.8, .44], [.05, .04, .03]);
      [-1, 1].forEach(s => { blob(g, pl(0x7a5a46), [s * .32, 2.18, 0], [.1, .1, .07]); blob(g, pl(0x7a5a46), [s * .96, .9, .1], [.14, .24, .14], [0, 0, s * .4]); put(g, cyl(.08, .1, .2, pl(0x3a2a24), 12), [s * .5, .1, .1]); });
      eyes = face(g, ell(hc, [.42, .38, .36]), { er: .075, gap: .15, v: .06, mouth: 'none', by: .06, bx: .12 }); brows(g, ell(hc, [.42, .38, .36]), .15, .18);
      const bn = new T.Group(); put(bn, cyl(.02, .02, .9, pl(0x8a6a4a), 6), [0, .45, 0]); plane(bn, .36, .26, K.decal('ug-40', 64, 48, (x, W, H) => { x.fillStyle = '#ffd65a'; x.fillRect(0, 0, W, H); x.fillStyle = '#d8433b'; x.font = 'bold 32px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('40', W / 2, H / 2 + 2); }), [.2, .76, 0]); bn.position.set(.9, 1.2, -.1); g.add(bn);
      if (R1) hatOn(g, 'helmet', m.hc || [0xd83a4a, 0xffd65a], L, [0, 2.2, .02], .62);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0xd83a4a)); const sh = new T.Group(); put(sh, cyl(.28, .28, .06, L ? goldM() : pl(0xd83a4a, { rough: .4 }), 24), [0, 0, 0], [Math.PI / 2, 0, 0]); put(sh, tor(.28, .03, L ? goldM() : fixed(0xffd65a)), [0, 0, .03]); sh.position.set(-.96, .9, .4); g.add(sh); }
      head = [1.86, .7, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'tile') {
      // グジェリン, the rules course's guide: a glazed tile of the board — white porcelain, a cobalt flower, the double cobalt rim
      const S = [1.4, 1.4, .3]; K.sq(g, glaze(POR), [0, 1.0, 0], S, .26);
      plane(g, 1.2, 1.2, K.decal('ug-tile', 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#1d3f9a'; x.lineWidth = 8; x.strokeRect(10, 10, W - 20, W - 20); x.lineWidth = 3; x.strokeRect(24, 24, W - 48, W - 48);
        [[50, 50], [W - 50, 50], [50, W - 50], [W - 50, W - 50]].forEach(([u, v]) => flower(x, u, v, 16, '#1d3f9a')); flower(x, W / 2, W * .74, 34, '#2c56c8'); }), [0, 1.0, .152]);
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, glaze(COB), 10), [s * .32, .15, 0]); blob(g, glaze(COB), [s * .32, .04, .1], [.15, .06, .17]); blob(g, glaze(POR), [s * .82, 1.0, .02], [.08, .16, .08]); });
      eyes = face(g, flatS(0, 1.14, .158), { er: .09, gap: .19, v: 0, mouth: 'open', mw: .06, by: .1, bx: .14 });
      const pk = new T.Group(); puck(pk, .2, .12, false, false, [0, 0, 0]); pk.position.set(-.86, .9, .3); g.add(pk);
      head = [1.0, .9, .1]; top = [0, 2.0, 0, 0];
    } else {
      // コシェルフ (UR): the Gzhel board itself — 8 × 8 glazed tiles, the two camps in opposite corners — the deathless Koschei's body, a
      // wolf's head; his death hidden in a needle in an egg (his prop). R crown, SR cape, SSR / UR gold and stars
      const S = [1.36, 1.36, .3]; K.sq(g, glaze(POR), [0, .82, 0], S, .2);
      plane(g, 1.24, 1.24, boardTex('ug-board' + (L ? 'g' : ''), 8, { gold: L, camps: [[0, 0, 4, 3, '#1d3f9a'], [4, 5, 4, 3, '#f4f6ff']] }), [0, .82, .154]);
      if (!L) for (let i = 4; i < 8; i++) for (let j = 5; j < 8; j++) blob(g, glaze(COB), [-.62 + (i + .5) * .155, .82 + .62 - (j + .5) * .155, .16], [.045, .045, .012]);
      const sk = pl(m.c[0] || 0x5a5a6a, { rough: .7 }), hc = V3(0, 1.82, .05), HR = [.46, .4, .4];
      blob(g, sk, [0, 1.82, .05], HR); blob(g, pl(0xc8c8d8), [0, 1.7, .36], [.2, .14, .14]); blob(g, fixed(0x2a1a18), [0, 1.76, .5], [.05, .04, .03]);
      [-1, 1].forEach(s => { put(g, cone(.13, .32, sk, 4), [s * .26, 2.22, 0], [0, Math.PI / 4, -s * .25]); blob(g, sk, [s * .76, .9, .1], [.13, .22, .13], [0, 0, s * .5]); blob(g, sk, [s * .34, .08, .2], [.18, .09, .22]); });
      eyes = face(g, ell(hc, HR), { er: .085, gap: .18, v: .08, mouth: 'smile', mw: .06, by: .1, bx: .13 }); brows(g, ell(hc, HR), .18, .22);
      held = new T.Group(); blob(held, L ? goldM() : glaze(POR), [0, 0, 0], [.13, .17, .13]); plane(held, .18, .18, flowerTex('ug-egg', null, '#1d3f9a'), [0, 0, .132]); put(held, cyl(.006, .006, .3, fixed(0xc8ced8, { rough: .2 }), 6), [.1, .1, .1], [0, 0, -.6]); held.position.set(-.86, .9, .3);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0x46e0a0], L, [0, 2.2, .04], .55);
      if (R2 && OUTFIT) capeOn(g, pl(m.cape || 0x2a2a38));
      head = [1.82, .7, .1]; top = [0, 2.6, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'board') blob(g, goldM(), k === 'white' || k === 'cobalt' ? [0, .32, .24] : k === 'camp' ? [0, 1.28, .3] : k === 'hut' ? [0, .62, .25] : [.42, .5, .5], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('ugolki', body);
  // グジェリン: the rules course's guide (images/atlas/av/gzhelin-1.webp — node tools/boss-render.js --id gzhelin-1)
  AtlasBoss3D.guide('gzhelin', 'ugolki', { guide: 1, body: 'tile', c: [POR, COB, COB2] });
})();
