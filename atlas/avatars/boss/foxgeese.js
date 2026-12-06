/* アトラモ（ボス）の体 — 狐とガチョウ（foxgeese）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものが狩りのゲームの駒・盤・記録 — ガチョウの駒（Lv.1–3）、「狐とめんどり」のめんどりの駒（4–6）、ハラタフルを記した『グレティルのサガ』の
   羊皮紙の写本（7–9、遅くとも14世紀）、エドワード4世が買った「猟犬26匹」の猟犬の駒（10–12）、市松の盤で遊ぶ「狼と羊」の狼の駒（13–15）、
   ヴィクトリア女王のお気に入りの丸い大理石の盤（16–18）、王冠の狐の駒（UR、エドワード4世の「狐2匹」）。
   R：帽子や道具、SR：衣装、SSR / UR：金と星。案内役ジュウジカ＝十字の盤そのもの（33の点と線、鹿の角）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const GRASS = 0x8cc46a, WOOD = 0xd8b07a, FOX = 0xe8782e;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  // a game token: a thick rounded disc (the piece's base), r across, its top at y = h
  const token = (g, r, h, m, rim) => { put(g, cyl(r, r * 1.04, h, m, 40), [0, h / 2, 0]); put(g, tor(r, h * .18, rim || m), [0, h, 0], [Math.PI / 2, 0, 0]); };
  // the cross board's lines and 33 points (the board's default meadow: grass, wooden pegs' points), drawn on a canvas
  const crossTex = (key, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 7, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4);
    x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s;
      if (i < 6 && inC(i + 1, j)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + s, v); x.stroke(); }
      if (j < 6 && inC(i, j + 1)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u, v + s); x.stroke(); }
      if ((i + j) % 2 === 0) { [[1, 1], [-1, 1]].forEach(([a, b]) => { if (inC(i + a, j + b) && i + a >= 0 && i + a < 7 && j + b < 7) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + a * s, v + b * s); x.stroke(); } }); } }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s, k = o.pcs && o.pcs[j * 7 + i];
      if (o.wipe && i === 3 && j >= 2 && j <= 3) continue;
      x.fillStyle = k === 'g' ? '#ffffff' : k === 'f' ? '#e8782e' : (o.dot || '#8a6a3a'); x.beginPath(); x.arc(u, v, k ? s * .3 : s * .12, 0, 7); x.fill(); if (k) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.stroke(); x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; } } });
  // the pieces themselves (2nd pass, 2026-12-05: the bodies were "an animal standing on a token"; now the piece IS the body)
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  // a turned piece (a peg / pin of the peg-board sets): a lathe of (radius, height) pairs
  const turned = (g, pts, m) => { const o = mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 48), m); g.add(o); return o; };
  // a board hole: the cup a marble or peg sits in (the board's wood round it)
  const hole = (g, r, m) => { put(g, cyl(r, r * 1.08, .18, m, 40), [0, .09, 0]); put(g, tor(r * .9, .05, m), [0, .18, 0], [Math.PI / 2, 0, 0]); put(g, cyl(r * .82, r * .82, .02, fixed(0x3a2a1c), 32), [0, .185, 0]); };
  // the silver hound pin (also the little hound at the UR fox's feet): returns its head centre and radius
  const houndPin = (g, col, L) => { const m = L ? goldM() : fixed(col, { rough: .25, sheen: 0xffffff, sheenK: .5 });
    turned(g, [[0, 0], [.5, 0], [.52, .08], [.44, .16], [.3, .3], [.34, .5], [.42, .74], [.36, .98], [.22, 1.12], [.2, 1.2], [0, 1.22]], m);
    const hc = V3(0, 1.5, .02); blob(g, m, [0, 1.5, .02], [.42, .4, .4]);
    [-1, 1].forEach(s => blob(g, fixed(0x8a8e9a, { rough: .4 }), [s * .42, 1.42, -.02], [.11, .3, .14], [0, 0, s * .18]));
    blob(g, fixed(0xf4f4f8, { rough: .5 }), [0, 1.38, .34], [.17, .12, .14]); blob(g, fixed(0x2a2228), [0, 1.44, .48], [.06, .045, .035]);
    return { hc, R: [.42, .4, .4] }; };
  const tail = (g, col, p, rot) => { const tl = new T.Group(); [0, 1, 2].forEach(i => blob(tl, i === 2 ? pl(0xfff4e6, { rough: .9 }) : pl(col, { rough: .8 }), [0, i * .22, -i * .14], [.2, .24, .2])); tl.position.set(...p); tl.rotation.set(...rot); g.add(tl); return tl; };
  const webFeet = (g, y, z, sp = .2) => [-1, 1].forEach(s => blob(g, fixed(0xf0a030), [s * sp, y, z], [.13, .04, .15]));

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 木のペグ盤 → ヴィクトリア朝のマホガニーと大理石・銀 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set([]);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'foxgeese' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const s = W / 7, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4); x.strokeStyle = B; x.lineWidth = W * .02; [[2, 0, 3, 7], [0, 2, 7, 3]].forEach(([a, b, w, h]) => x.strokeRect(a * s, b * s, w * s, h * s)); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { x.fillStyle = A; x.beginPath(); x.arc((i + .5) * s, (j + .5) * s, s * .2, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'foxgeese' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const s = W / 7, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4); x.strokeStyle = B; x.lineWidth = W * .02; [[2, 0, 3, 7], [0, 2, 7, 3]].forEach(([a, b, w, h]) => x.strokeRect(a * s, b * s, w * s, h * s)); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { x.fillStyle = A; x.beginPath(); x.arc((i + .5) * s, (j + .5) * s, s * .2, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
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
      else if (tier === 2) base = new T.Color(hsl.l > .6 ? 0xf2eee8 : 0x6a2a1c).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#6a4a2a' : '#d8dde6', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#d8dde6'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(); put(pg, cyl(.15, .16, .05, L ? goldM() : sr ? fixed(0x6a2a1c, { rough: .2 }) : pl(0xd8b07a, { rough: .6 }), 20), [0, .025, 0]); blob(pg, L ? AtlasBoss3D.kit.gemM(0xffffff) : M({ color: sr ? 0xf0f6ff : 0xfbf8f0, roughness: .05, clearcoat: 1 }), [0, .15, 0], .1); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); put(q, mesh(new T.BoxGeometry(.24, .08, .05), mt), [0, 0, 0]); put(q, mesh(new T.BoxGeometry(.08, .24, .05), mt), [0, 0, 0]); return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xd8dde6).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'foxgeese' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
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
    if (k === 'goose') {
      // ネボガチョ: a goose piece IS a white glass marble of the peg-board set, sitting in its hole — an orange swirl in the glass, a beak,
      // a tuft on top, half asleep
      hole(g, .5, pl(WOOD, { rough: .6 }));
      // (3rd pass: real glass — a clear shell, a white-and-orange cat's-eye core inside, a window highlight and a soft reflection)
      const gm = L ? goldM() : pl(0xfbf8f0, { rough: .6 }), hc = V3(0, .86, 0), HR = [.66, .66, .66];
      const core = new T.Group(); [0, 1, 2].forEach(i => blob(core, i === 1 ? fixed(0xf0a030, { glow: .15 }) : (L ? goldM() : fixed(0xffffff, { rough: .3 })), [0, 0, 0], [.5, .5, .07], [0, i * Math.PI / 3, .3])); core.position.set(0, .8, -.3); core.scale.setScalar(.62); g.add(core);   // (4th pass: the cat's eye set deeper and smaller, off the face)
      const glass = blob(g, M({ color: L ? 0xffe9a8 : 0xe6f2ff, transparent: true, opacity: .34, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }), [0, .86, 0], HR);
      blob(g, fixed(0xffffff, { glow: 1 }), [-.26, 1.18, .5], [.12, .07, .03], [0, -.4, .6]); blob(g, fixed(0xffffff, { glow: 1 }), [-.13, 1.28, .48], [.04, .03, .02]);
      plane(g, .5, .5, K.decal('fg-glassref', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); const gr = x.createLinearGradient(0, 0, W, W); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.fill(); }), [.28, .62, .6], [0, .4, 0]);
      blob(g, fixed(0xf0a030), [0, .76, .66], [.16, .07, .14]);
      [0, 1, 2].forEach(i => blob(g, gm, [-.06 + i * .06, 1.52 + (i === 1 ? .06 : 0), -.02], [.06, .14, .06], [0, 0, (i - 1) * .4]));
      [-1, 1].forEach(s => blob(g, gm, [s * .64, .82, -.06], [.08, .22, .3], [.2, 0, s * .4]));
      webFeet(g, .2, .52);
      eyes = face(g, ell(hc, HR), { eyes: !R1 ? 'sleepy' : 'bead', er: .08, gap: .19, v: .22, mouth: 'none', by: .08, bx: .14 });
      if (R1) hatOn(g, 'cap', [0x6a9ad8, 0xffffff], L, [0, 1.52, .02], .62, 0, -.15);
      if (R2 && OUTFIT) { put(g, tor(.52, .07, pl(m.sc || 0x6a9ad8)), [0, .5, 0], [Math.PI / 2, 0, 0]); blob(g, pl(m.sc || 0x6a9ad8), [.18, .4, .5], [.08, .18, .05], [0, 0, -.3]); }
      head = [.9, .7, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'hen') {
      // ハタケッコ: the hens of Fox and Hens are pegs of the peg board (20 against one fox) — the body IS a turned, red-stained wooden peg
      // sitting in its hole, its round knob the head with the hen's comb and wattle (3rd pass: the egg had no real set behind it)
      hole(g, .48, pl(WOOD, { rough: .6 }));
      const em = L ? goldM() : pl(0x9a5028, { rough: .4 }), hc = V3(0, 1.3, 0), HR = [.52, .36, .46];   // (4th pass: a flatter peg knob, a darker stained wood — it read as a chick)
      turned(g, [[0, .18], [.32, .18], [.36, .26], [.24, .42], [.24, .7], [.32, .82], [.36, .92], [.22, 1.0], [0, 1.02]], em);
      for (let i = 0; i < 3; i++) put(g, tor(i === 2 ? .33 : .245, .02, L ? goldM() : pl(0x5a2a10)), [0, [.32, .56, .86][i], 0], [Math.PI / 2, 0, 0]);   // the lathe's rings
      blob(g, em, [0, 1.3, 0], HR); put(g, tor(.5, .03, L ? goldM() : pl(0x5a2a10)), [0, 1.18, 0], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, fixed(0xe8302a), [0, 1.68 + (i === 1 ? .05 : 0), -.12 + i * .12], [.06, .1, .06]));
      blob(g, fixed(0xf0b030), [0, 1.24, .48], [.08, .05, .08]); blob(g, fixed(0xe8302a), [0, 1.13, .45], [.04, .07, .03]);
      
      eyes = face(g, ell(hc, HR), { er: .08, gap: .19, v: .04, mouth: 'none', by: .07, bx: .14 });
      if (R1) hatOn(g, 'bonnet', [0xf4d8a8, 0xd83a3a], L, [0, 1.62, -.08], .6, 0, -.2);
      if (R1) { held = new T.Group(); put(held, cyl(.16, .12, .14, pl(0xd8a860, { rough: .9 }), 16), [0, 0, 0]); put(held, tor(.12, .015, pl(0xb07a3a), Math.PI), [0, .08, 0]); [0, 1].forEach(i => blob(held, fixed(0xfff4e0), [-.04 + i * .08, .08, 0], [.05, .06, .05])); held.position.set(-.72, .62, .3); }
      if (R2 && OUTFIT) { plane(g, .62, .5, K.decal('fg-apron', 64, 56, (x, W, H) => { x.fillStyle = '#fff8ee'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); x.fillStyle = '#d83a3a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, 40 + j * 4, 16, 4); }), [0, .62, .36], [-.1, 0, 0]); }
      head = [1.3, .55, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'saga') {
      // サガメェ: the vellum manuscript of Grettis saga, where halatafl is played — an open codex of sheepskin, the sheep's wool
      // round its binding and its curled horns; runes and the cross board drawn in the margin
      const vel = pl(0xf2e6c8, { rough: .9 }), wool = pl(0xf6f2ea, { rough: 1 });
      [-1, 1].forEach(s => { const pg = K.sq(g, vel, [s * .44, 1.0, 0], [.86, 1.24, .1], .2); pg.rotation.y = -s * .14; });   // (3rd pass: less splayed, it reads as a book)
      [-1, 1].forEach(s => { const p = plane(g, .74, 1.08, K.decal('fg-saga' + (s > 0 ? 'r' : 'l'), 128, 188, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#5a3a2a'; x.font = '14px serif';
          for (let j = 0; j < 9; j++) { let t = ''; for (let i = 0; i < 9; i++) t += 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'[(i * 7 + j * 3 + (s > 0 ? 5 : 0)) % 24]; x.fillText(t, 8, 22 + j * 18); }
          if (s > 0) { x.strokeStyle = '#a8302a'; x.lineWidth = 2; const o = 44, q = 12; [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4]].forEach(([a, b]) => x.strokeRect(o + a * q - 18, 112 + b * q - 18, q * 3 - 12, q * 3 - 12)); } }), [s * .44, 1.0, .056], [0, -s * .14, 0]); p.position.z += Math.abs(s) * .02; });
      put(g, cyl(.1, .1, 1.28, pl(0x5a3a24, { rough: .6 }), 16), [0, 1.0, -.2]); [.5, 1.0, 1.5].forEach(y => put(g, tor(.1, .02, L ? goldM() : fixed(0xc8a040, { rough: .3 })), [0, y, -.2], [Math.PI / 2, 0, 0]));   // the leather spine and its bands
      for (let i = 0; i < 9; i++) blob(g, wool, [-.86 + (i % 3) * .02 + (i < 5 ? 0 : 1.72), .5 + (i % 5) * .25, -.06], [.16, .16, .12]);
      blob(g, wool, [0, 1.84, -.04], [.52, .3, .26]);
      [-1, 1].forEach(s => { const h = put(g, tor(.13, .05, L ? goldM() : pl(0xc8a878, { rough: .5 }), Math.PI * 1.5), [s * .5, 1.86, .06], [0, s * .4, s > 0 ? 0 : Math.PI]); });
      blob(g, pl(0x4a4048), [0, 1.74, .16], [.36, .28, .14]);
      [-1, 1].forEach(s => { blob(g, pl(0x4a4048), [s * .44, .1, .1], [.13, .08, .16]); put(g, cyl(.05, .06, .3, pl(0x4a4048), 10), [s * .44, .26, 0]); });   // (feet under the pages, not on a pole)
      eyes = face(g, flatS(0, 1.78, .3), { er: .085, gap: .15, v: 0, mouth: 'w', mw: .05, by: .07, bx: .12 });
      held = new T.Group(); const qd = put(held, mesh(new T.ConeGeometry(.04, .5, 8), pl(0xf4f0e8)), [0, 0, 0]); qd.rotation.z = -.4; blob(held, pl(0xf4f0e8), [.08, .16, 0], [.06, .2, .02], [0, 0, -.4]); held.position.set(.96, 1.0, .2);
      if (R1) hatOn(g, 'viking', [0x3a6a9a, 0xc0c4d0], L, [0, 2.02, 0], .55);
      if (R2 && OUTFIT) { [-1, 1].forEach(s => { K.sq(g, L ? goldM() : pl(0xc8a040, { rough: .4 }), [s * .78, 1.0, .1], [.08, 1.1, .06], .4); [.6, 1.0, 1.4].forEach(y => blob(g, gemM([0x3a6ad8, 0xd83a4a, 0x3ac87a][Math.round(y * 2) % 3]), [s * .78, y, .14], [.05, .05, .03])); }); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'hound') {
      // ロイヤルワン: one of the twenty-six hounds Edward IV bought for the game IS a turned silver pin piece — its knob the head, the
      // ears hanging like a hound's, "26" on its foot
      const r = houndPin(g, m.c[0] || 0xd8dce4, L);
      eyes = face(g, ell(r.hc, r.R), { er: .085, gap: .17, v: .08, mouth: 'none', by: .07, bx: .13 });
      put(g, tor(.22, .045, pl(0xc83a3a)), [0, 1.16, .0], [Math.PI / 2, 0, 0]);
      plane(g, .3, .3, K.decal('fg-26', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#c83a3a'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('26', 32, 34); }), [0, .4, .345], [-.25, 0, 0]);
      tail(g, m.c[0] || 0xd8dce4, [.3, .5, -.3], [-.6, 0, -.5]);
      if (R1) { hatOn(g, 'tricorne', [0x2a5a3a, 0xffd65a], L, [0, 1.84, 0], .55, 0, -.1); held = new T.Group(); put(held, tor(.14, .035, L ? goldM() : fixed(0xd8a020, { rough: .3 }), Math.PI * 1.4), [0, 0, 0]); put(held, cone(.09, .2, L ? goldM() : fixed(0xd8a020, { rough: .3 }), 16), [.16, -.06, 0], [0, 0, -1.3]); held.position.set(-.66, .9, .3); }
      if (R2 && OUTFIT) { plane(g, .56, .5, K.decal('fg-tabard', 64, 72, (x, W, H) => { x.fillStyle = '#c83a3a'; x.fillRect(0, 0, W / 2, H / 2); x.fillRect(W / 2, H / 2, W / 2, H / 2); x.fillStyle = '#2a4a9a'; x.fillRect(W / 2, 0, W / 2, H / 2); x.fillRect(0, H / 2, W / 2, H / 2); x.fillStyle = '#ffd65a'; x.font = 'bold 22px serif'; x.textAlign = 'center'; x.fillText('♛', W / 2, H / 2 + 8); }), [0, .78, .44], [-.12, 0, 0]); }
      head = [1.5, .6, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'wolf') {
      // オイカケガミ: the wolf of Wolf and Sheep (one dark draughtsman against four light ones, on the dark squares) IS a stack of dark
      // draughtsmen on a square of the chequered board — its face on the stack, ears on the top piece, two light pieces as the sheep
      const sq = new T.Group(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K.sq(sq, pl((i + j) % 2 ? 0x3a2a24 : 0xe8d4b0, { rough: .6 }), [(i - 1) * .48, .1, (j - 1) * .48], [.48, .2, .48], .2); g.add(sq);
      const dm = L ? goldM() : pl(m.c[0] || 0x4a4a54, { rough: .45 }), gr = fixed(0x2a2a30, { rough: .5 });
      for (let i = 0; i < 3; i++) { const y = .24 + i * .34; put(g, cyl(.5, .5, .06, gr, 40), [0, y, 0]); put(g, cyl(.58, .58, .22, dm, 48), [0, y + .16, 0]); [y + .05, y + .27].forEach(yy => put(g, tor(.555, .05, dm), [0, yy, 0], [Math.PI / 2, 0, 0])); }
      put(g, tor(.36, .035, gr), [0, 1.24, 0], [Math.PI / 2, 0, 0]);   // the crown ring on the top piece's face
      const cs = cylS(V3(0, .9, 0), .6);
      plane(g, .62, .44, K.decal('fg-wolfmask', 96, 72, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#e6e2dc'; x.beginPath(); x.ellipse(W / 2, H * .62, W * .44, H * .38, 0, 0, 7); x.fill(); }), [0, .82, .58]);
      blob(g, pl(0xe6e2dc, { rough: .8 }), [0, .74, .6], [.2, .13, .14]); blob(g, fixed(0x1a1a20), [0, .8, .73], [.07, .05, .04]);
      [-1, 1].forEach(s => { put(g, cone(.16, .4, dm, 4), [s * .3, 1.38, 0], [0, Math.PI / 4, -s * .2]); blob(g, pl(0xe6a0a8), [s * .3, 1.38, .06], [.06, .12, .03]); blob(g, dm, [s * .56, .56, .14], [.1, .2, .1], [0, 0, s * .3]); });
      for (let i = 0; i < 2; i++) { const sh = new T.Group(); put(sh, cyl(.2, .2, .1, pl(0xf6efe0, { rough: .5 }), 32), [0, .05, 0]); [[-.08, 0], [.08, 0], [0, .08], [0, -.06]].forEach(([u, v]) => blob(sh, pl(0xffffff, { rough: 1 }), [u, .14, v], .08)); blob(sh, pl(0x3a3a40), [0, .16, .14], [.06, .05, .05]); sh.position.set(i ? .56 : -.56, .2, .5); g.add(sh); }
      eyes = face(g, cs, { er: .085, gap: .2, v: .14, mouth: 'none', by: .07, bx: .13 }); brows(g, cs, .2, .25);
      if (R1) { hatOn(g, 'ushanka', m.hc, L, [0, 1.42, -.06], .5); held = new T.Group(); put(held, cyl(.02, .025, .9, pl(0x8a5a38), 8), [0, 0, 0]); put(held, tor(.1, .025, pl(0x8a5a38), Math.PI), [.1, .45, 0], [0, 0, 0]); held.position.set(-.78, .8, .3); }
      if (R2 && OUTFIT) { put(g, tor(.6, .09, pl(0xe8dcc8, { rough: 1 })), [0, 1.2, 0], [Math.PI / 2, 0, 0]); }
      head = [.9, .7, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'marble') {
      // マジェスグース: Queen Victoria's favourite, on a Victorian round board of marble — glass marbles in its holes, a goose's head
      // and neck rising from the rim
      const mb = L ? goldM() : pl(0xf0ece6, { rough: .3, sheenK: .4 }), c0 = V3(0, .9, 0);
      put(g, cyl(.86, .9, .2, mb, 48), [0, .9, 0], [Math.PI / 2, 0, 0]);
      const s = .2, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j) && !(i === 3 && j === 3)) {
        put(g, cyl(.065, .065, .02, fixed(0x9a8a7a), 12), [(i - 3) * s, .9 - (j - 3) * s, .1], [Math.PI / 2, 0, 0]);
        if ((i * 5 + j * 3) % 4) blob(g, M({ color: [0x3a7ae8, 0xe83a5a, 0x3ac87a, 0xf5c518][(i + j) % 4], roughness: .1, transparent: true, opacity: .85 }), [(i - 3) * s, .9 - (j - 3) * s, .14], .07); }
      put(g, tor(.88, .05, L ? goldM() : pl(0x8a5ac8, { rough: .5 })), [0, .9, .02]);
      const nk = pl(0xfaf6ee, { rough: .7 }); blob(g, nk, [0, 1.8, -.02], [.24, .26, .2], [.15, 0, 0]); const hc = V3(0, 2.12, .06), HR = [.42, .38, .36]; blob(g, nk, [0, 2.12, .06], HR); blob(g, fixed(0xe9902a), [0, 2.02, .44], [.14, .07, .13]);   // (3rd pass: a thicker neck, a bigger head)
      [-1, 1].forEach(s2 => { blob(g, mb, [s2 * .3, .1, .12], [.15, .08, .18]); put(g, cyl(.06, .07, .3, mb, 12), [s2 * .3, .24, 0]); blob(g, nk, [s2 * .92, .96, .06], [.1, .2, .1], [0, 0, s2 * .5]); });
      eyes = face(g, ell(hc, HR), { er: .09, gap: .17, v: .06, mouth: 'none', by: .07, bx: .12 });
      held = PROPS.fan(c, L); held.scale.setScalar(.7); held.position.set(-.96, .7, .3);
      if (R1) hatOn(g, 'tiara', [0xffd65a], L, [0, 2.44, .04], .55, 0, -.2);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0x8a5ac8)); for (let i = 0; i < 9; i++) { const a = Math.PI * (.2 + i / 8 * .6); blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(a) * .2, 1.52 - Math.sin(a) * .06, .14 + Math.sin(a) * .1], .03); } }
      head = [2.1, .6, .1]; top = [0, 2.7, 0, 0];
    } else if (k === 'cross') {
      // ジュウジカ, the rules course's guide: the cross board itself — the meadow board's 33 points and lines, the face at its centre, a
      // deer's antlers on its top arm
      const gr = pl(0x9ccf6e, { rough: .85 }), wd = pl(0xb07a4a, { rough: .6 });
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, wd, [x0, y0, -.02], [w + .08, h + .08, .14], .2));
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, gr, [x0, y0, .02], [w, h, .12], .2));
      plane(g, 1.68, 1.68, crossTex('fg-guide', { wipe: 1, pcs: { 3: 'g', 10: 'g', 21: 'g', 28: 'g', 22: 'g', 27: 'g', 45: 'g', 17: 'f' } }), [0, 1.0, .085]);
      blob(g, pl(0xd8f0c0, { rough: .8 }), [0, 1.04, .09], [.28, .3, .02]);
      [-1, 1].forEach(s => { const a = new T.Group(); put(a, cyl(.03, .04, .44, wd, 8), [0, .22, 0]); put(a, cyl(.025, .03, .2, wd, 8), [s * .08, .32, 0], [0, 0, -s * .7]); put(a, cyl(.025, .03, .16, wd, 8), [s * .06, .44, 0], [0, 0, -s * .5]); a.position.set(s * .18, 1.84, 0); a.rotation.z = -s * .35; g.add(a); });
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, wd, 10), [s * .2, .12, 0]); blob(g, wd, [s * .2, .03, .1], [.13, .06, .16]); blob(g, gr, [s * .92, 1.0, .02], [.07, .1, .07]); });
      eyes = face(g, flatS(0, 1.08, .112), { er: .08, gap: .12, v: 0, mouth: 'open', mw: .055, by: .09, bx: .12 });
      head = [1.0, .9, .1]; top = [0, 2.3, 0, 0];
    } else {
      // エドワツネ (UR): the fox piece — Edward IV bought "two foxes and twenty-six hounds" for the game. The fox IS a turned orange peg
      // standing in the centre hole of a little cross board (the 33 points), a silver hound pin at its feet. R the crown, SR the ermine
      // cape and orb, SSR / UR gold and the stars
      const gr = pl(0x9ccf6e, { rough: .85 }), wd = pl(0xb07a4a, { rough: .6 });
      [[1.5, .54], [.54, 1.5]].forEach(([w, d]) => { K.sq(g, wd, [0, .08, 0], [w + .06, .16, d + .06], .2); K.sq(g, gr, [0, .12, 0], [w, .12, d], .2); });
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((Math.abs(i) <= 1 || Math.abs(j) <= 1) && (i || j) && Math.abs(i) <= 3 && Math.abs(j) <= 3 && (Math.abs(i) <= 1 ? Math.abs(j) <= 3 : true) && !(Math.abs(i) > 1 && Math.abs(j) > 1)) put(g, cyl(.04, .04, .02, fixed(0x5a3a1c), 10), [i * .2, .185, j * .2]);
      const fm = L ? goldM() : pl(m.c[0] || FOX, { rough: .55 }), wh = pl(0xfff2e0, { rough: .7 });
      turned(g, [[0, .18], [.44, .18], [.46, .26], [.36, .36], [.42, .56], [.5, .76], [.44, .98], [.26, 1.12], [.22, 1.18], [0, 1.2]], fm);
      const hc = V3(0, 1.5, .04), HR = [.44, .4, .4]; blob(g, fm, [0, 1.5, .04], HR);
      plane(g, .5, .5, K.decal('fg-foxbib', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#fff2e0'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W / 2, W); x.closePath(); x.fill(); }), [0, .82, .5], [-.1, 0, 0]);
      blob(g, wh, [0, 1.38, .36], [.2, .13, .16]); blob(g, fixed(0x2a2228), [0, 1.44, .52], [.06, .045, .035]);
      [-1, 1].forEach(s => { put(g, cone(.15, .36, fm, 4), [s * .25, 1.9, 0], [0, Math.PI / 4, -s * .25]); blob(g, pl(0x2a2a30), [s * .25, 1.98, .04], [.06, .09, .03]); });
      tail(g, m.c[0] || FOX, [.36, .5, -.3], [-.5, 0, -.5]);
      eyes = face(g, ell(hc, HR), { er: .085, gap: .17, v: .08, mouth: 'w', mw: .05, by: .07, bx: .13 }); brows(g, ell(hc, HR), .17, .2);
      const hd = new T.Group(); houndPin(hd, 0xd8dce4, false); hd.scale.setScalar(.32); hd.position.set(.62, .18, .5); hd.rotation.y = -.5; g.add(hd);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xd8a020], L, [0, 1.92, .04], .56);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0xb02a3a)); put(g, tor(.3, .08, pl(0xfaf6f0, { rough: 1 })), [0, 1.16, .04], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) blob(g, fixed(0x1a1a20), [-.2 + i * .1, 1.16, .32], .025); const o = PROPS.orb(c, L); o.position.set(-.66, .84, .3); g.add(o); }
      head = [1.5, .6, .1]; top = [0, 2.4, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('foxgeese', body);
  // ジュウジカ: the rules course's guide (images/atlas/av/jujika-1.webp — node tools/boss-render.js --id jujika-1)
  AtlasBoss3D.guide('jujika', 'foxgeese', { guide: 1, body: 'cross', c: [0x9ccf6e, WOOD, FOX] });
})();
