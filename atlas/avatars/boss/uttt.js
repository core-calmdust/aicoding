/* アトラモ（ボス）の体 — アルティメット三目並べ（uttt）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものが三目並べの道具・場所 — チョークの×の体に○の頭（Lv.1–3）、ギンガムのふたが3×3のピクニックかご（4–6、数学者のピクニック）、
   先生のチョーク（7–9）、へたな絵のリングノート（10–12、2013年 Math with Bad Drawings）、送り先を指す矢印の標識（13–15、送り込みのルール）、
   黒板消し（16–18、引き分けの小盤を消してやり直す）、おなかが大盤（9つの小盤）の竜（UR、1952年 EDSAC の OXO：ダイヤルで9マスを選び、
   ブラウン管に盤を映した）。R：帽子や道具、SR：衣装、SSR / UR：金と星。案内役スレートン＝3D卓の既定の盤（オーク枠の石板に9×9）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const CHALK = 0xf6f4ec, PINK = 0xeea6b9, SLATE = 0x3f6457, OAK = 0xc8955a;
  const chalkM = (o = {}) => fixed(CHALK, Object.assign({ under: 0xdcdcd2, uk: .3, rough: .95 }, o));
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v, col) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(col || INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };

  /* ---- chalk drawing on a canvas: a 3×3 grid, × and ○, a little dusty (each stroke twice, the second a hair off and fainter) ---- */
  const chalkLine = (x, a, b, c, d, col, lw) => { x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = lw; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke();
    x.globalAlpha *= .35; x.lineWidth = lw * .6; x.beginPath(); x.moveTo(a + lw * .3, b - lw * .2); x.lineTo(c + lw * .2, d + lw * .3); x.stroke(); x.globalAlpha /= .35; };
  const drawX = (x, cx, cy, r, col, lw) => { chalkLine(x, cx - r, cy - r, cx + r, cy + r, col, lw); chalkLine(x, cx + r, cy - r, cx - r, cy + r, col, lw); };
  const drawO = (x, cx, cy, r, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.globalAlpha *= .35; x.lineWidth = lw * .6; x.beginPath(); x.arc(cx + lw * .3, cy - lw * .2, r, 0, 7); x.stroke(); x.globalAlpha /= .35; };
  // one small board at (x0, y0), s across: the # grid, the marks ('x' 'o' '.', 9 chars), a lit cell (hi), a won board's big mark (big)
  const board3 = (x, x0, y0, s, o = {}) => { const c = s / 3, ink = o.ink || 'rgba(246,244,236,.95)', lw = o.lw || s * .045;
    if (o.hi != null) { x.fillStyle = o.hiCol || 'rgba(255,224,110,.5)'; x.fillRect(x0 + (o.hi % 3) * c, y0 + Math.floor(o.hi / 3) * c, c, c); }
    for (let i = 1; i < 3; i++) { chalkLine(x, x0 + i * c, y0 + c * .1, x0 + i * c, y0 + s - c * .1, ink, lw); chalkLine(x, x0 + c * .1, y0 + i * c, x0 + s - c * .1, y0 + i * c, ink, lw); }
    (o.marks || '').split('').forEach((k, i) => { const u = x0 + (i % 3 + .5) * c, v = y0 + (Math.floor(i / 3) + .5) * c;
      if (k === 'x') drawX(x, u, v, c * .27, o.xc || '#f6f4ec', lw * 1.05); else if (k === 'o') drawO(x, u, v, c * .29, o.oc || '#f2a8bc', lw * 1.05); });
    if (o.big === 'x') drawX(x, x0 + s / 2, y0 + s / 2, s * .36, o.bigX || 'rgba(246,244,236,.92)', lw * 2.2);
    if (o.big === 'o') drawO(x, x0 + s / 2, y0 + s / 2, s * .37, o.bigO || 'rgba(242,168,188,.95)', lw * 2.2); };
  // the big board: 9 small boards, a won one or two, the board the next move is sent to lit; wipe = a pale chalk-dust smudge in the
  // centre board (where a face goes); gold = the gilded lines of the UR
  const bigTex = (key, o = {}) => K.decal(key, 320, 320, (x, W) => { x.clearRect(0, 0, W, W);
    if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, W); }
    const m = W * .04, gp = W * .03, s = (W - 2 * m - 2 * gp) / 3, gold = o.gold, ink = gold ? '#ffd65a' : 'rgba(246,244,236,.95)';
    const B = o.boards || [];
    for (let b = 0; b < 9; b++) { const x0 = m + (b % 3) * (s + gp), y0 = m + Math.floor(b / 3) * (s + gp), d = B[b] || {};
      if (o.wipe && b === 4) { const gr = x.createRadialGradient(x0 + s / 2, y0 + s / 2, s * .1, x0 + s / 2, y0 + s / 2, s * .75); gr.addColorStop(0, 'rgba(236,240,232,.55)'); gr.addColorStop(1, 'rgba(236,240,232,0)'); x.fillStyle = gr; x.fillRect(x0 - s * .2, y0 - s * .2, s * 1.4, s * 1.4); continue; }
      if (o.lit === b) { x.strokeStyle = 'rgba(255,214,90,.9)'; x.lineWidth = W * .012; x.strokeRect(x0 - gp * .3, y0 - gp * .3, s + gp * .6, s + gp * .6); }
      board3(x, x0, y0, s, Object.assign({ ink, lw: s * .05, xc: gold ? '#fff2c0' : '#f6f4ec' }, d)); }
    if (o.line) { const [a, b2] = o.line, cen = k => [m + (k % 3) * (s + gp) + s / 2, m + Math.floor(k / 3) * (s + gp) + s / 2], p = cen(a), q = cen(b2);
      x.save(); x.shadowColor = '#ff6a9a'; x.shadowBlur = 16; chalkLine(x, p[0], p[1], q[0], q[1], '#ff8ab0', W * .03); x.restore(); } });
  const smallTex = (key, o) => K.decal(key, 160, 160, (x, W) => { x.clearRect(0, 0, W, W); if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, W); } board3(x, W * .08, W * .08, W * .84, o); });

  /* ---- little things: a stick of chalk, the yellow school cap, a sandwich, a pencil, a pointer, the OXO dial ---- */
  const chalkStick = (len = .34, col = CHALK, L) => { const g = new T.Group(); put(g, cyl(.045, .045, len, L ? goldM() : fixed(col, { rough: .95 }), 12), [0, 0, 0]); blob(g, fixed(col, { rough: .95 }), [0, len / 2, 0], [.045, .02, .045]); return g; };
  HATS.utttcap = (g, c, L) => { const m = L ? goldM() : pl(c[0] || 0xffd23a, { rough: .7 }); blob(g, m, [0, .1, 0], [.5, .32, .5]); put(g, cyl(.72, .72, .04, m, 40), [0, .02, 0]); put(g, cyl(.505, .505, .1, pl(c[1] || 0xffffff), 40), [0, .1, 0]);
    put(g, tor(.3, .015, fixed(0xd8283c)), [0, -.06, .1], [.3, 0, 0], [1, 1, 1]); };
  PROPS.utttchalk = (c, L) => { const g = new T.Group(), s = chalkStick(.36, c && c[2] || CHALK, L); s.rotation.z = -.5; g.add(s); return g; };
  const sandwich = () => { const g = new T.Group(), sh = new T.Shape(); sh.moveTo(-.16, -.1); sh.lineTo(.16, -.1); sh.lineTo(0, .16); sh.closePath();
    [[0xfff2d8, -.05], [0x7ac65a, 0], [0xfff2d8, .05]].forEach(([col, z]) => { const o = mesh(new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelSize: .015, bevelThickness: .01, bevelSegments: 2 }), pl(col)); o.position.z = z - .02; g.add(o); }); return g; };
  const pencil = (L, col = 0xffc83a) => { const g = new T.Group(); put(g, cyl(.035, .035, .4, L ? goldM() : pl(col), 6), [0, 0, 0]); put(g, cone(.035, .09, fixed(0xf0d8b0), 6), [0, -.245, 0], [Math.PI, 0, 0]); put(g, cone(.012, .03, fixed(0x333333), 6), [0, -.28, 0], [Math.PI, 0, 0]); put(g, cyl(.036, .036, .06, fixed(0xff8fb0), 6), [0, .23, 0]); return g; };
  const pointer = L => { const g = new T.Group(); put(g, cyl(.016, .03, 1.0, L ? goldM() : fixed(0xa87a4a, { rough: .6 }), 8), [0, 0, 0]); blob(g, fixed(0xd8283c), [0, .5, 0], .035); return g; };
  // the dial of 1952: EDSAC's OXO took the player's move from a telephone dial (nine squares)
  const dial = L => { const g = new T.Group(), body = L ? goldM() : fixed(0x23262e, { rough: .35 });
    put(g, cyl(.26, .26, .06, body, 32), [0, 0, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.22, .22, .02, fixed(0xf4f4f0, { rough: .5 }), 32), [0, 0, .035], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.65 + i * .17); put(g, cyl(.035, .035, .03, fixed(0x23262e), 12), [Math.cos(a) * .16, Math.sin(a) * .16, .05], [Math.PI / 2, 0, 0]); }
    blob(g, L ? fixed(0xff6a9a) : fixed(0xd8283c), [0, 0, .05], [.06, .06, .015]); return g; };

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 教室の道具：チョークの絵付け → 漆の石板と真鍮 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set(['utttcap']);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'uttt' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = (i + .5) * s, v = (j + .5) * s, r = s * .22; x.strokeStyle = (i + j) % 2 ? A : B; x.lineWidth = s * .09; x.lineCap = 'round'; if ((i + j) % 2) { x.beginPath(); x.arc(u, v, r, 0, 7); x.stroke(); } else { x.beginPath(); x.moveTo(u - r, v - r); x.lineTo(u + r, v + r); x.moveTo(u + r, v - r); x.lineTo(u - r, v + r); x.stroke(); } } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'uttt' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const s = W / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = (i + .5) * s, v = (j + .5) * s, r = s * .22; x.strokeStyle = (i + j) % 2 ? A : B; x.lineWidth = s * .09; x.lineCap = 'round'; if ((i + j) % 2) { x.beginPath(); x.arc(u, v, r, 0, 7); x.stroke(); } else { x.beginPath(); x.moveTo(u - r, v - r); x.lineTo(u + r, v + r); x.moveTo(u + r, v - r); x.lineTo(u - r, v + r); x.stroke(); } } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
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
      else if (tier === 2) base = new T.Color(hsl.l > .6 ? 0x3f6457 : 0x22302c).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#f2a8bc' : '#e8c060', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#e8c060'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(); put(pg, cyl(.17, .18, .06, L ? goldM() : sr ? fixed(0x2f4f45, { rough: .2 }) : pl(0x46695b, { rough: .9 }), 24), [0, .03, 0]);
      if (i % 2) put(pg, tor(.09, .025, L ? AtlasBoss3D.kit.gemM(0xff6a9a) : fixed(sr ? 0xffd65a : 0xf2a8bc)), [0, .07, 0], [Math.PI / 2, 0, 0]); else [-1, 1].forEach(s => put(pg, mesh(new T.BoxGeometry(.2, .03, .04), L ? AtlasBoss3D.kit.gemM(0x5ad8ff) : fixed(sr ? 0xffd65a : 0xf6f4ec)), [0, .07, 0], [0, s * Math.PI / 4, 0])); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); if (i % 2) put(q, tor(.1, .035, mt), [0, 0, 0]); else [-1, 1].forEach(s => put(q, mesh(new T.BoxGeometry(.26, .06, .06), mt), [0, 0, 0], [0, 0, s * Math.PI / 4])); return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xd8b048).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'uttt' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
        if (tier === 3) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = k % 2 ? '#fff6e0' : fr; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .455, W / 2 + Math.sin(a) * W * .455, W * .03, 0, 7); x.fill(); } }).map, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1 });
    const c0 = surf(0, v - er * .7), n0 = surf(-w * .4, v - er * .7), n1 = surf(w * .4, v - er * .7), ang = Math.acos(Math.min(1, n0.n.dot(n1.n))), Rc = ang > .01 ? n0.p.distanceTo(n1.p) / ang : 50;
    const geo = new T.SphereGeometry(Rc, 64, 40, Math.PI / 2 - w / Rc / 2, w / Rc, Math.PI / 2 - h / Rc / 2, h / Rc); geo.translate(0, 0, -Rc);   // (a fine mesh: the coarse one sank into the head)
    const dm = mesh(geo, mt); noShadow(dm); dm.userData.cart = true; K.stick(g, dm, c0, .007);
    g.traverse(q => { const mm = q.material; if (q !== dm && mm && mm.transparent && mm.map && mm.depthWrite === false) q.translateZ(.008); });   // (the blush in front of it)
  };
  const forms = (g, tier, V) => { const bb = bodyBox(g), L = tier >= 3, mt = L ? fixed(V.pearl, { rough: .15, sheen: 0xe8d8ff, sheenK: .6 }) : fixed(0xd8b048, { rough: .22, sheen: 0xfff4d0, sheenK: .5 }); mt.clearcoat = 1;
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
    if (k === 'mark') {
      // マルバツン: the marks themselves — a chalk × for the body (the ends are its arms and legs) and a pink ○ round its face
      const W = chalkM();
      [-1, 1].forEach(s => K.sq(g, W, [0, .78, 0], [.26, 1.62, .22], .5, [0, 0, s * .62]));
      [-1, 1].forEach(s => { blob(g, W, [s * .52, .08, .06], [.17, .08, .2]); blob(g, W, [s * .5, 1.42, .04], [.11, .11, .11]); });
      const hc = V3(0, 1.84, .02), cream = pl(0xfff6e8, { rough: .8 });
      blob(g, cream, [0, 1.84, .02], [.42, .42, .26]);
      put(g, tor(.44, .1, L ? goldM() : pl(PINK, { rough: .9 }), Math.PI * 2), [0, 1.84, .02]);
      eyes = face(g, ell(hc, [.42, .42, .26]), { er: .085, gap: .15, v: .02, mouth: 'open', mw: .06, by: .1, bx: .1 });
      held = PROPS.utttchalk(c, L); held.position.set(-.56, 1.46, .16);
      if (R1) hatOn(g, 'utttcap', m.hc, L, [0, 2.2, -.02], .78, 0, -.1);
      if (R2 && OUTFIT) { // the outfit: a slate satchel (a small board on its back, worn like a school bag) and a red neckerchief
        K.sq(g, pl(SLATE), [0, 1.0, -.3], [.86, .86, .22], .3); const st = plane(g, .76, .76, smallTex('ut-bag', { marks: 'x.o.x.o..' }), [0, 1.0, -.41], [0, Math.PI, 0]);
        [-1, 1].forEach(s => put(g, tor(.36, .035, pl(0x8a5a38), Math.PI), [s * .2, 1.08, -.1], [0, Math.PI / 2, Math.PI / 2]));
        blob(g, pl(m.sc || 0xd8433b), [0, 1.42, .1], [.24, .08, .14]); put(g, cone(.1, .22, pl(m.sc || 0xd8433b), 3), [0, 1.3, .16], [Math.PI, 0, 0]); }
      head = [1.84, .6, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'basket') {
      // ピクニカゴ: a wicker picnic basket; the gingham cloth on its lid is a 3×3 board with a sandwich ○ and ×
      const wick = pl(0xd9a860, { rough: .9 }), dk = pl(0xb07a3a, { rough: .9 });
      const c0 = V3(0, .7, 0), S = [1.56, 1.02, 1.06]; K.sq(g, wick, [0, .7, 0], S, .26);
      const front = K.sqs(c0, S, .26);
      plane(g, 1.4, .86, K.decal('ut-weave', 256, 160, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(150,96,40,.55)'; x.lineWidth = 5;
        for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { const u = i * W / 12 + (j % 2) * W / 24, v = j * H / 8 + H / 16; x.beginPath(); x.ellipse(u, v, W / 30, H / 26, 0, 0, 7); x.stroke(); } }), [0, .66, S[2] / 2 + .004]);
      put(g, tor(.78, .045, dk), [0, .2, 0], [Math.PI / 2, 0, 0], [1, .7, 1]);
      K.sq(g, wick, [0, 1.25, 0], [1.6, .14, 1.1], .3);
      const gin = K.decal('ut-gingham', 240, 240, (x, W) => { x.clearRect(0, 0, W, W);
        for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { x.fillStyle = (i % 2 && j % 2) ? '#d8433b' : (i % 2 || j % 2) ? '#ec9a90' : '#fff6ee'; x.fillRect(i * W / 12, j * W / 12, W / 12 + 1, W / 12 + 1); }
        board3(x, W * .1, W * .1, W * .8, { marks: 'o.x.x...o', ink: '#ffffff', lw: 10, xc: '#2a6a50', oc: '#2a6a50' }); });
      const cl = plane(g, 1.3, 1.0, gin, [0, 1.33, .06], [-Math.PI / 2 + .55, 0, 0]);
      put(g, tor(.56, .055, dk, Math.PI), [0, 1.3, 0], [0, 0, 0]);
      [-1, 1].forEach(s => { blob(g, wick, [s * .84, .78, .08], [.12, .2, .12], [0, 0, s * .5]); blob(g, dk, [s * .36, .07, .18], [.18, .08, .2]); });
      K.sq(g, pl(0xfff4e0, { rough: .8 }), [0, .7, .52], [.86, .5, .06], .3);   // a cloth label for the face
      eyes = face(g, flatS(0, .72, .556), { er: .095, gap: .24, v: 0, mouth: 'smile', mw: .09, by: .11, bx: .15 });
      held = new T.Group(); const sw = sandwich(); held.add(sw); held.position.set(-.86, .9, .3); held.rotation.z = .3;
      if (R1) hatOn(g, 'straw', m.hc, L, [.34, 1.92, -.06], .62, -.25);
      if (R2 && OUTFIT) { // the outfit: a checked tablecloth skirt round the bottom, a big gingham bow on the handle, a thermos at the side
        const sk = mesh(new T.CylinderGeometry(.9, 1.0, .3, 40, 1, true), M({ map: K.decal('ut-skirt', 256, 32, (x, W, H) => { for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#d8433b' : '#fff6ee'; x.fillRect(i * W / 32, 0, W / 32 + 1, H); } }).map, roughness: .9, side: T.DoubleSide }));
        sk.position.y = .2; sk.scale.z = .72; g.add(sk);
        [-1, 1].forEach(s => blob(g, pl(0xd8433b), [s * .16, 1.9, 0], [.16, .1, .06], [0, 0, s * .4])); blob(g, pl(0xd8433b), [0, 1.9, .02], .06);
        put(g, cyl(.13, .13, .5, L ? goldM() : pl(0x3a8ad8, { rough: .4 }), 20), [.9, .45, .3]); put(g, cyl(.1, .13, .1, pl(0xf4f4f0), 20), [.9, .74, .3]); }
      head = [1.0, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'chalk') {
      // チョークン: a big stick of the teacher's chalk, worn at the top, dust at its feet
      const W = chalkM();
      put(g, cyl(.46, .47, 1.5, W, 40), [0, .86, 0]);
      const tp = blob(g, W, [0, 1.62, 0], [.46, .14, .46]); tp.rotation.z = .12;
      put(g, cyl(.475, .48, .26, pl(m.c[2] || PINK, { rough: .85 }), 40), [0, .34, 0]);   // the paper sleeve
      plane(g, .5, .3, K.decal('ut-dust', 128, 80, (x, W2, H) => { x.clearRect(0, 0, W2, H); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(190,190,180,.25)'; x.beginPath(); x.arc(Math.random() * W2, Math.random() * H, 2 + Math.random() * 5, 0, 7); x.fill(); } }), [.22, 1.36, .45], [0, .45, 0]);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(g, fixed(0xffffff, { rough: 1 }), [Math.sin(a) * .62, .05, Math.cos(a) * .55 + .1], [.12, .06, .12]); }
      [-1, 1].forEach(s => { blob(g, W, [s * .54, .92, .06], [.1, .18, .1], [0, 0, s * .5]); blob(g, W, [s * .22, .06, .2], [.15, .07, .18]); });
      const cs = cylS(V3(0, 1.08, 0), .465);
      eyes = face(g, cs, { er: .09, gap: .19, v: 0, mouth: 'smile', mw: .07, by: .1, bx: .13 });
      held = new T.Group(); const pt = pointer(L); pt.rotation.z = .5; held.add(pt); held.position.set(-.7, 1.0, .25);
      if (rank >= .3) brows(g, cs, .19, .17);
      if (R1) hatOn(g, 'mortar', m.hc, L, [0, 1.72, 0], .9);
      if (R2 && OUTFIT) { // the outfit: a slate-green gown open at the front, white bands and round glasses
        const gw = mesh(new T.CylinderGeometry(.5, .66, 1.1, 40, 1, true, .55, Math.PI * 2 - 1.1), pl(SLATE, { rough: .8 })); gw.material.side = T.DoubleSide; gw.position.y = .62; g.add(gw);
        put(g, tor(.5, .05, pl(SLATE)), [0, 1.17, 0], [Math.PI / 2, 0, 0]);
        [-1, 1].forEach(s => K.sq(g, pl(0xffffff), [s * .07, 1.06, .48], [.1, .22, .03], .4));
        [-1, 1].forEach(s => { const p = cs(s * .19, 0); const r = put(g, tor(.11, .014, L ? goldM() : fixed(0x3a3a48)), [p.p.x, p.p.y, p.p.z + .04]); r.lookAt(r.position.clone().add(p.n)); }); }
      head = [1.1, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'note') {
      // ラクガノート: a spiral notebook; the rings are its fringe, a wobbly hand-drawn board and a stick figure on its cover
      const cov = pl(m.c[0], { rough: .75 }), c0 = V3(0, 1.0, 0), S = [1.3, 1.6, .2];
      K.sq(g, pl(0xfbfaf4, { rough: .8 }), [.03, 1.0, -.05], [1.3, 1.56, .2], .2);
      K.sq(g, cov, [0, 1.0, .03], S, .2);
      const fz = .03 + S[2] / 2 + .004;
      plane(g, 1.12, .7, K.decal('ut-doodle', 256, 160, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#2a3a5a'; x.lineWidth = 4; x.lineCap = 'round';
        const wob = (a, b, c2, d) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c2) / 2 + 6, (b + d) / 2 - 5, c2, d); x.stroke(); };
        wob(40, 20, 44, 140); wob(80, 18, 76, 142); wob(10, 58, 116, 54); wob(8, 98, 118, 102);
        x.strokeStyle = '#d8433b'; wob(18, 28, 32, 46); wob(32, 28, 18, 46); x.strokeStyle = '#2a6ad8'; x.beginPath(); x.arc(98, 78, 12, 0, 7); x.stroke();
        x.strokeStyle = '#2a3a5a'; x.beginPath(); x.arc(186, 46, 16, 0, 7); x.stroke(); wob(186, 62, 186, 108); wob(186, 74, 160, 92); wob(186, 74, 216, 60); wob(186, 108, 168, 140); wob(186, 108, 206, 140);
        x.fillStyle = '#2a3a5a'; x.fillRect(180, 42, 3, 3); x.fillRect(190, 42, 3, 3); }), [0, .6, fz]);
      for (let i = 0; i < 7; i++) put(g, tor(.07, .02, L ? goldM() : fixed(0xb8bcc8, { rough: .3 }), Math.PI * 1.5), [-.48 + i * .16, 1.8, .0], [0, Math.PI / 2, 0]);
      [-1, 1].forEach(s => { blob(g, cov, [s * .7, 1.0, .03], [.1, .17, .1], [0, 0, s * .5]); blob(g, cov, [s * .3, .1, .05], [.17, .09, .2]); });
      const fs = flatS(0, 1.36, fz + .002);
      eyes = face(g, fs, { er: .09, gap: .22, v: 0, mouth: 'smile', mw: .07, by: .1, bx: .14 });
      held = new T.Group(); const pc = pencil(L); pc.rotation.z = -.6; held.add(pc); held.position.set(-.76, 1.0, .2);
      if (R1) hatOn(g, 'beret', m.hc, L, [.08, 1.86, -.02], .75, -.2);
      if (R2 && OUTFIT) { // the outfit: a paint-spattered smock over the lower half, a palette in the other hand
        plane(g, 1.0, .62, K.decal('ut-smock', 200, 124, (x, W, H) => { x.fillStyle = '#f4efe2'; x.beginPath(); x.moveTo(10, 0); x.lineTo(W - 10, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
          [['#d8433b', 40, 40], ['#2a6ad8', 130, 30], ['#ffd23a', 90, 80], ['#2fa84f', 160, 90], ['#eea6b9', 30, 100]].forEach(([col, u, v]) => { x.fillStyle = col; x.beginPath(); x.arc(u, v, 9, 0, 7); x.fill(); x.beginPath(); x.arc(u + 10, v + 6, 4, 0, 7); x.fill(); }); }), [0, .5, fz + .01]);
        [-1, 1].forEach(s => put(g, cyl(.02, .02, .7, pl(0xf4efe2), 6), [s * .4, 1.12, fz + .01], [0, 0, s * .1]));
        const pal = new T.Group(); blob(pal, pl(0xd8b07a), [0, 0, 0], [.26, .2, .03]); [[0xd8433b, -.1, .08], [0x2a6ad8, .04, .12], [0xffd23a, .14, .02], [0x2fa84f, -.02, -.08]].forEach(([col, u, v]) => blob(pal, fixed(col), [u, v, .03], [.04, .04, .015]));
        pal.position.set(.82, .82, .22); pal.rotation.z = .3; g.add(pal); }
      head = [1.3, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'arrow') {
      // ヤジルシン: the signpost of the sending rule — an arrow sign on a post, a little board on it with the cell that sends you lit
      const post = pl(0xa87a4a, { rough: .7 }), sg = pl(m.c[0], { rough: .6 });
      put(g, cyl(.07, .08, 1.9, post, 16), [0, .95, -.1]);
      blob(g, post, [0, .06, -.1], [.36, .08, .3]);
      const sh = new T.Shape(); sh.moveTo(-.8, -.36); sh.lineTo(.42, -.36); sh.lineTo(.42, -.56); sh.lineTo(.96, 0); sh.lineTo(.42, .56); sh.lineTo(.42, .36); sh.lineTo(-.8, .36); sh.closePath();
      const ag = put(g, mesh(new T.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }), sg), [0, 1.42, -.04]);
      const bd = K.sq(g, pl(SLATE), [-.42, 1.42, .14], [.6, .6, .05], .3); plane(g, .54, .54, smallTex('ut-arrowbd', { marks: 'x...o...', hi: 2 }), [-.42, 1.42, .17]);
      const fs = flatS(.22, 1.42, .155);
      eyes = face(g, fs, { er: .085, gap: .14, v: .02, mouth: 'open', mw: .06, by: .1, bx: .11 });
      const sh2 = new T.Shape(); sh2.moveTo(-.4, -.13); sh2.lineTo(.18, -.13); sh2.lineTo(.18, -.24); sh2.lineTo(.42, 0); sh2.lineTo(.18, .24); sh2.lineTo(.18, .13); sh2.lineTo(-.4, .13); sh2.closePath();
      const a2 = put(g, mesh(new T.ExtrudeGeometry(sh2, { depth: .08, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), pl(CHALK)), [-.06, .74, -.04]); a2.rotation.z = Math.PI + .5;
      [-1, 1].forEach(s => blob(g, sg, [s * .62 + .1, 1.0, .06], [.1, .16, .1], [0, 0, s * .6]));
      [-1, 1].forEach(s => blob(g, post, [s * .18, .1, .12], [.13, .07, .16]));
      held = null;
      if (R1) { hatOn(g, 'cap', m.hc, L, [-.1, 1.94, -.04], .62, .1); const f = new T.Group(); put(f, cyl(.012, .012, .6, fixed(0xc8ced8), 6), [0, .3, 0]); const fl = put(f, mesh(new T.PlaneGeometry(.3, .2), pl(m.hc ? m.hc[1] || 0xffd23a : 0xffd23a)), [.15, .5, 0]); fl.material.side = T.DoubleSide; f.position.set(.74, .92, .2); f.rotation.z = -.2; g.add(f); }
      if (R2 && OUTFIT) { // the outfit: a guide's scarf round the post and a whistle
        put(g, tor(.16, .07, pl(m.sc || 0x3a8ad8)), [0, 1.0, -.1], [Math.PI / 2, 0, 0]); blob(g, pl(m.sc || 0x3a8ad8), [.06, .88, .06], [.07, .16, .05], [0, 0, -.3]); blob(g, pl(m.sc || 0x3a8ad8), [-.06, .86, .06], [.07, .14, .05], [0, 0, .3]);
        put(g, cyl(.04, .04, .14, L ? goldM() : fixed(0xc8ced8, { rough: .25 }), 12), [.1, .78, .12], [0, 0, Math.PI / 2]); }
      head = [1.42, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'eraser') {
      // ケシゴリラ: a blackboard eraser — a cloth-covered block on stripes of felt, chalk dust puffing out, burly arms
      const tp = pl(m.c[0], { rough: .8 }), c0 = V3(0, 1.12, 0), S = [1.6, .9, .96];
      K.sq(g, tp, [0, 1.12, 0], S, .3);
      [[.58, 0xece6d6], [.46, 0x9a9aa4], [.34, 0xece6d6]].forEach(([y, col]) => K.sq(g, fixed(col, { rough: 1 }), [0, y, 0], [1.56, .14, .92], .3));
      for (let i = 0; i < 6; i++) blob(g, fixed(0xffffff, { rough: 1 }), [-.8 + i * .32, .3, .5], [.14, .08, .1]);
      const front = K.sqs(c0, S, .3);
      [-1, 1].forEach(s => { blob(g, tp, [s * .92, .82, .1], [.22, .34, .22], [0, 0, s * .35]); blob(g, tp, [s * 1.0, .5, .2], [.17, .15, .17]); blob(g, fixed(0x5a4a44), [s * .34, .1, .18], [.2, .1, .24]); put(g, cyl(.08, .1, .24, fixed(0x5a4a44), 12), [s * .34, .2, .1]); });
      eyes = face(g, (u, v) => { const r = front(u, v); r.p.z += .004; return r; }, { er: .15, gap: .34, v: .02, mouth: 'open', mw: .12, by: .15, bx: .22 });   // (2nd pass: a bigger face — it read small on the wide block)
      brows(g, front, .34, .26);
      held = null;
      if (R1) { hatOn(g, 'bandana', [0xffffff], L, [0, 1.42, 0], .9); const p = pencil(L); p.position.set(.5, 1.68, .3); p.rotation.set(0, 0, 1.3); g.add(p); }
      if (R2 && OUTFIT) { // the outfit: a long ruler across the chest and a set square on one shoulder
        const rl = K.sq(g, L ? goldM() : pl(0xffe28a, { rough: .5 }), [0, 1.02, .52], [1.7, .14, .05], .3); rl.rotation.z = -.32;
        plane(g, 1.6, .12, K.decal('ut-ruler', 256, 20, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#5a4a30'; for (let i = 0; i < 40; i++) x.fillRect(i * W / 40, 0, 2, i % 5 ? H * .35 : H * .7); }), [0, 1.02, .552], [0, 0, -.32]);
        const ts = new T.Shape(); ts.moveTo(0, 0); ts.lineTo(.5, 0); ts.lineTo(0, .5); ts.closePath(); const tq = new T.Path(); tq.moveTo(.1, .08); tq.lineTo(.26, .08); tq.lineTo(.1, .24); tq.closePath(); ts.holes.push(tq);
        const tri = put(g, mesh(new T.ExtrudeGeometry(ts, { depth: .04, bevelEnabled: false }), M({ color: 0x9ad8e8, transparent: true, opacity: .7, roughness: .2 })), [.6, 1.4, .1], [0, 0, -.4]); }
      head = [1.2, .95, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'slate') {
      // スレートン, the rules course's guide: the 3D table's own board — a school slate in its oak frame, the big board in chalk
      // (the centre board wiped for its face), chalk for hands, a sponge on a string as on old school slates
      const oak = pl(OAK, { rough: .7 }), c0 = V3(0, 1.08, 0);
      K.sq(g, oak, [0, 1.08, 0], [1.7, 1.7, .2], .18);
      K.sq(g, pl(0x46695b, { rough: .9 }), [0, 1.08, .03], [1.46, 1.46, .18], .12);
      plane(g, 1.4, 1.4, bigTex('ut-guide', { wipe: 1, boards: [{ marks: 'x...o...x' }, { marks: '..o.x....' }, { big: 'o', marks: 'o.xxo..xo' }, { marks: '.x...o...' }, {}, { marks: 'o...x....', }, { big: 'x', marks: 'x.ooxo..x' }, { marks: '....o.x..' }, { marks: 'x.o......' }] }), [0, 1.08, .125]);
      [-1, 1].forEach(s => { put(g, cyl(.06, .07, .3, oak, 12), [s * .45, .16, 0]); blob(g, oak, [s * .45, .04, .08], [.16, .07, .2]); });
      [-1, 1].forEach(s => { const cs = chalkStick(.44); cs.position.set(s * .98, 1.0, .1); cs.rotation.z = s * .7; g.add(cs); });
      put(g, cyl(.006, .006, .44, fixed(0x8a6a48), 4), [.7, .76, .12]); K.sq(g, pl(0xffd23a, { rough: 1 }), [.7, .48, .14], [.2, .16, .12], .5);
      eyes = face(g, flatS(0, 1.1, .13), { er: .09, gap: .17, v: 0, mouth: 'open', mw: .07, by: .1, bx: .13 });
      head = [1.1, .9, .1]; top = [0, 2.1, 0, 0];
    } else {
      // ココノツドラゴン (UR): a slate-green dragon whose belly is the big board — nine small boards, two already won; chalk-stick horns.
      // R a chalk crown, SR the cape and the dial of 1952 (EDSAC's OXO), SSR / UR gold, the winning line glowing across the boards, stars
      const sk = pl(m.c[0], { rough: .8 }), bl = pl(0x6a9a86, { rough: .8 });
      blob(g, sk, [0, .78, -.05], [.78, .78, .66]);
      K.sq(g, pl(0x46695b, { rough: .9 }), [0, .74, .6], [1.04, 1.04, .12], .2);
      if (L) K.sq(g, goldM(), [0, .74, .57], [1.14, 1.14, .1], .2);
      plane(g, 1.0, 1.0, bigTex('ut-belly' + (L ? 'g' : ''), { gold: L, line: L ? [2, 6] : null, lit: L ? -1 : 5, boards: [{ big: 'x', marks: 'x.ox.o..x' }, { marks: 'o...x....' }, { big: 'x', marks: 'xxx.o.o..' }, { marks: '..x.o....' }, { big: 'x', marks: 'x.o.xo..x' }, { marks: 'o.....x..' }, { big: 'x', marks: 'o.x.x.x.o' }, { marks: '.o..x....' }, { big: 'o', marks: 'o..o..o..' }] }), [0, .74, .665]);
      const hc = V3(0, 1.78, .05), HR = [.62, .54, .56];
      blob(g, sk, [0, 1.78, .05], HR); blob(g, bl, [0, 1.62, .5], [.36, .22, .2]);
      [-1, 1].forEach(s => blob(g, fixed(0x2a3a34), [s * .1, 1.66, .69], [.03, .02, .01]));
      [-1, 1].forEach(s => { const h = chalkStick(.5); h.position.set(s * .36, 2.32, -.05); h.rotation.set(-.25, 0, -s * .45); g.add(h); });
      for (let i = 0; i < 5; i++) { const sp2 = put(g, cone(.1 - i * .01, .26, pl(PINK, { rough: .9 }), 4), [0, 1.36 - i * .22, -.7 + i * .04], [-.7 - i * .2, 0, 0]); }
      const tl = new T.Group(); [0, 1, 2, 3].forEach(i => blob(tl, sk, [0, i * .05, -i * .22], [.24 - i * .045, .2 - i * .035, .24])); put(tl, cone(.1, .24, pl(PINK), 4), [0, .2, -.9], [-1.2, 0, 0]); tl.position.set(.5, .3, -.5); tl.rotation.y = -.7; g.add(tl);
      [-1, 1].forEach(s => { const w = blob(g, pl(0x6a9a86), [s * .78, 1.2, -.3], [.36, .24, .06], [0, s * .4, s * .5]); });
      [-1, 1].forEach(s => { blob(g, sk, [s * .76, .9, .26], [.14, .22, .14], [0, 0, s * .5]); blob(g, sk, [s * .38, .08, .3], [.22, .1, .26]); });
      eyes = face(g, ell(hc, HR), { er: .095, gap: .22, v: .1, mouth: 'smile', mw: .08, by: .12, bx: .16 });
      brows(g, ell(hc, HR), .22, .26);
      if (R1) hatOn(g, 'bigcrown', L ? [0xffd65a] : [CHALK, 0xeea6b9], L, [0, 2.2, 0], .7);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0x1f2b26)); const d = dial(L); d.position.set(-.92, .86, .4); d.rotation.set(0, .5, 0); g.add(d); }
      head = [1.78, .7, .1]; top = [0, 2.75, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'dragon') blob(g, goldM(), k === 'mark' ? [.24, .9, .2] : k === 'eraser' ? [.5, 1.36, .5] : k === 'arrow' ? [-.7, 1.7, .12] : [.42, k === 'basket' ? .98 : 1.62, k === 'basket' ? .56 : .5], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('uttt', body);
  // スレートン: the rules course's guide (images/atlas/av/slaton-1.webp — node tools/boss-render.js --id slaton-1)
  AtlasBoss3D.guide('slaton', 'uttt', { guide: 1, body: 'slate', c: [OAK, CHALK, PINK] });
})();
