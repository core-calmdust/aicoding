/* アトラモ（ボス・ステージの仲間）の体 — ヒット＆ブロー（hitblow）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものがヒット＆ブローの道具 — ガラスのカボションの宝石の駒（Lv.1–3、ルールの案内役も）、紙とえんぴつの『ブルズ・アンド・カウズ』の記録表
   （4–6）、答えを隠す？の蓋のケース（7–9）、暗号機のローター（10–12、ブレッチリー・パーク）、ヒット・ブローの答えピンの板（13–15）、
   答えを絞る決定木（16–18、1977年 クヌースの「5回以内」）、盤そのもの（UR、1970年 郵便局長メイロヴィッツのマスターマインド）。
   ステージの仲間4体（atlas/avatars/sp-hb.js が同じ体を使う）：ジェムニャン＝カットした宝石、ピンペン＝答えピン、ナゾヌキ＝虫めがね、
   キンコパン＝金庫のダイヤル。R：帽子や道具、SR：衣装、SSR / UR：金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: kface, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const face = (g, surf, o = {}) => { if (o.eyes !== 'none') g.userData.faceAt = { surf, o }; return kface(g, surf, o); };   // (remembered for the face's cartouche)
  const NAVY = 0x22285a, HIT = 0xa6e81f, BLOW = 0xf4f4f0;
  const COL = [0xff4f5e, 0xffcc33, 0x3fd97a, 0x3ea0ff, 0xa97cff, 0xff76c4, 0xff9940, 0x38e0e6];
  const ICONS = ['M12 2.6c.7 3.4 4.4 5.1 4.4 9.6a4.4 4.4 0 0 1-8.8 0c0-2 .9-3.3 2.1-4.4-.1 1.8.6 2.9 1.8 3.2-.6-2.8-.2-5.7.5-8.4z', 'M13.6 2 5 13.4h6.1L10 22l9-12.6h-6.2z', '', 'M12 2.4c3.6 4.7 6.6 8.4 6.6 12.1a6.6 6.6 0 0 1-13.2 0c0-3.7 3-7.4 6.6-12.1z',
    'M15.2 2.8a9 9 0 1 0 6 15.4 7.4 7.4 0 0 1-6-15.4z', 'M12 20.6 4.3 13a4.7 4.7 0 0 1 6.6-6.6L12 7.5l1.1-1.1a4.7 4.7 0 0 1 6.6 6.6z', 'M12 2.6l2.8 5.8 6.3.8-4.6 4.3 1.2 6.3L12 16.8l-5.7 3 1.2-6.3-4.6-4.3 6.3-.8z', ''];
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); hg.userData.hat = true; g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  const glass = (c, o = {}) => M(Object.assign({ color: c, roughness: .12, metalness: 0, transparent: true, opacity: .9, emissive: c, emissiveIntensity: .12 }, o));
  // a glass cabochon of the game (dome), r across, the picture (icon k) inside, flat side on the origin facing +z
  const iconTex = (k, col) => K.decal('hb-ic' + k + col, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); if (!ICONS[k]) return; x.save(); x.translate(W * .14, W * .14); x.scale(W * .72 / 24, W * .72 / 24); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill(new Path2D(ICONS[k])); x.restore(); });
  const cabochon = (r, c, k, L) => { const g = new T.Group(); const d = mesh(new T.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), L ? goldM() : glass(c)); d.rotation.x = Math.PI / 2; d.scale.y = .5; g.add(d);
    put(g, cyl(r, r, .03, L ? goldM() : pl(c), 40), [0, 0, -.01], [Math.PI / 2, 0, 0]); if (k != null && ICONS[k]) plane(g, r * 1.1, r * 1.1, iconTex(k, c), [0, 0, r * .52]); return g; };
  const pin = (h, hit, L) => { const g = new T.Group(), m = L ? goldM() : fixed(hit ? HIT : BLOW, { rough: .35, glow: hit ? .25 : .05 }); put(g, cyl(h * .14, h * .14, h * .7, m, 16), [0, h * .35, 0]); blob(g, m, [0, h * .74, 0], [h * .2, h * .12, h * .2]); return g; };
  // the record of Bulls and Cows (a guess and its bulls / cows per line) and the Mastermind board's face
  const sheetTex = gold => K.decal('hb-sheet' + (gold ? 'g' : ''), 200, 256, (x, W, H) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(80,140,220,.4)'; x.lineWidth = 2; for (let j = 1; j < 9; j++) { x.beginPath(); x.moveTo(0, j * H / 9); x.lineTo(W, j * H / 9); x.stroke(); }
    x.strokeStyle = 'rgba(220,60,60,.6)'; x.beginPath(); x.moveTo(W * .64, 0); x.lineTo(W * .64, H); x.stroke();
    x.font = 'bold 24px "Comic Sans MS","Segoe Print",sans-serif'; x.fillStyle = '#2a3a6a'; x.textBaseline = 'middle';
    [['1234', '0B 2C'], ['5612', '1B 1C'], ['3478', '1B 0C'], ['5293', '2B 1C'], ['5390', '4B 0C']].forEach(([a, b], j) => { x.fillText(a, 12, (j + 4.5) * H / 9); x.fillStyle = j === 4 ? '#d83a4a' : '#2a3a6a'; x.fillText(b, W * .67, (j + 4.5) * H / 9); x.fillStyle = '#2a3a6a'; });
    x.strokeStyle = '#d83a4a'; x.lineWidth = 3; x.beginPath(); x.ellipse(W * .82, 8.5 * H / 9, 34, 13, 0, 0, 7); x.stroke(); });
  HATS.hbdeer = (g, c, L) => { const m = pl(c[0] || 0x8a6a48, { rough: .9 }); blob(g, m, [0, .12, 0], [.52, .3, .54]); blob(g, m, [0, .04, .5], [.3, .04, .18]); blob(g, m, [0, .04, -.5], [.3, .04, .18]);
    [-1, 1].forEach(s => blob(g, m, [s * .5, .02, 0], [.06, .2, .18], [0, 0, s * .3])); blob(g, L ? goldM() : pl(c[1] || 0x6a4a30), [0, .44, 0], .05);
    const ck = K.decal('hb-tweed', 64, 64, (x, W) => { x.fillStyle = 'rgba(60,40,20,.35)'; for (let i = 0; i < W; i += 8) { x.fillRect(i, 0, 2, W); x.fillRect(0, i, W, 2); } }); const o = mesh(new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), ck); o.scale.set(.525, .31, .545); o.position.y = .12; g.add(o); };
  HATS.hbpost = (g, c, L) => { const m = pl(c[0] || 0x2b3683, { rough: .6 }); put(g, cyl(.46, .5, .3, m, 32), [0, .15, 0]); blob(g, m, [0, .3, 0], [.48, .06, .48]); blob(g, fixed(0x1a1a22), [0, .03, .46], [.36, .03, .2]);
    put(g, cyl(.5, .5, .06, L ? goldM() : pl(c[1] || 0xffd65a), 32), [0, .08, 0]); K.sq(g, L ? goldM() : pl(c[1] || 0xffd65a), [0, .2, .48], [.18, .14, .03], .3); };
  HATS.hbphones = (g, c, L) => { const m = L ? goldM() : fixed(0x2a2e36, { rough: .4 }); put(g, tor(.55, .05, m, Math.PI), [0, 0, 0]);
    [-1, 1].forEach(s => { put(g, cyl(.17, .17, .12, m, 20), [s * .56, -.05, 0], [0, 0, Math.PI / 2]); blob(g, pl(c[0] || 0x3a8ad8), [s * .63, -.05, 0], [.04, .13, .13]); }); };
  const loupe = L => { const g = new T.Group(); put(g, tor(.13, .025, L ? goldM() : fixed(0xc89a4a, { rough: .3 })), [0, .2, 0]); const ln = put(g, mesh(new T.CircleGeometry(.12, 24), M({ color: 0xcfe8ff, transparent: true, opacity: .35, roughness: .05 })), [0, .2, .005]); put(g, cyl(.025, .03, .26, fixed(0x5a3a2a), 8), [0, -.05, 0]); return g; };
  // a combination dial (numbers round the rim), r across, facing +z
  const dialFace = (r, L, dark) => { const g = new T.Group(); put(g, cyl(r, r, .1, L ? goldM() : fixed(dark ? 0x2a2a30 : 0xc8ced8, { rough: .25 }), 40), [0, 0, 0], [Math.PI / 2, 0, 0]);
    plane(g, r * 1.9, r * 1.9, K.decal('hb-dial' + (dark ? 'd' : ''), 160, 160, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = dark ? '#e8e8ee' : '#2a2a30'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 - Math.PI / 2, rr = i % 5 ? W * .44 : W * .42; x.fillRect(W / 2 + Math.cos(a) * rr - 1, W / 2 + Math.sin(a) * rr - 1, 2, i % 5 ? 4 : 7); if (i % 10 === 0) x.fillText(i, W / 2 + Math.cos(a) * W * .34, W / 2 + Math.sin(a) * W * .34); } }), [0, 0, .052]);
    return g; };
  // a rotor of the cipher machine: a thick disc, letters round its rim, a toothed ring on one side
  const rotor = (r, L, w = .3) => { const g = new T.Group(), m = L ? goldM() : fixed(0x2a2a30, { rough: .4 });
    put(g, cyl(r, r, w, m, 48), [0, 0, 0], [Math.PI / 2, 0, 0]);
    const rim = mesh(new T.CylinderGeometry(r * 1.005, r * 1.005, w * .6, 48, 1, true), M({ map: K.decal('hb-alpha', 512, 40, (x, W, H) => { x.fillStyle = '#e8e2d0'; x.fillRect(0, 0, W, H); x.fillStyle = '#2a2a30'; x.font = 'bold 26px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 26; i++) x.fillText(String.fromCharCode(65 + i), (i + .5) * W / 26, H / 2); }).map, roughness: .5 }));
    rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; put(g, mesh(new T.BoxGeometry(.06, .08, .08), L ? goldM() : fixed(0x8a8e98, { rough: .3 })), [Math.cos(a) * r, Math.sin(a) * r, -w / 2 - .02], [0, 0, a]); }
    return g; };

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — プラスチックのおもちゃ → ビロードと色ガラス → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set(['hbdeer', 'hbphones', 'hbpost']);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'hitblow' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); const cols = ['#ff3d5a', '#ffe14a', '#3ab0ff', '#4ad86a']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const u = (i + .5) * W / 4 + (j % 2) * W / 8, v = (j + .5) * W / 4; x.fillStyle = B; x.beginPath(); x.arc(u, v, W * .075, 0, 7); x.fill(); x.fillStyle = cols[(i + j) % 4]; x.beginPath(); x.arc(u, v, W * .05, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint, rep = 1.5) => { const mt = K.decal('pearl-' + 'hitblow' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } const cols = ['#ff3d5a', '#ffe14a', '#3ab0ff', '#4ad86a']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const u = (i + .5) * W / 4 + (j % 2) * W / 8, v = (j + .5) * W / 4; x.fillStyle = B; x.beginPath(); x.arc(u, v, W * .075, 0, 7); x.fill(); x.fillStyle = cols[(i + j) % 4]; x.beginPath(); x.arc(u, v, W * .05, 0, 7); x.fill(); } }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; return t; };
  const hexS = c => '#' + new T.Color(c).getHexString();
  const craft = (g, tier, V = { i: 0, pearl: 0xf6f0ff, rep: 1.5 }) => { g.updateMatrixWorld(true); const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx) bb.expandByObject(ch); }); const big = bb.getSize(new T.Vector3()).length() * .1;
    const size = new Map(), sp = new T.Sphere(); g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || mt.map || o.userData.fx || o.userData.cart || !mt.color || mt.transparent || !o.geometry.attributes.uv) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); size.set(mt, Math.max(size.get(mt) || 0, sp.radius)); });
    const FA = g.userData.faceAt, fc = FA ? FA.surf(0, FA.o.v || 0).p : null, fr = FA ? (FA.o.gap || .3) + (FA.o.er || .1) * 3 : 0, near = new Set();
    if (fc) g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || !o.geometry.boundingSphere) return; sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.center.distanceTo(fc) < fr && sp.radius < fr * .7) near.add(mt); });
    let n = 0; size.forEach((r, mt) => { if (near.has(mt)) return;   // (the face's own plate / muzzle stays plain)
 const hsl = {}; mt.color.getHSL(hsl); if (hsl.l < .16 && hsl.s < .4 && r < big * .3) return; const ex = mt.userData.u; n++;   // (eyes and ink stay; a large black part — the rotor's tyre — is upgraded too)
      const isGold = hsl.h > .1 && hsl.h < .16 && hsl.s > .6 && hsl.l > .5;
      let base;
      if (tier === 1) base = new T.Color().setHSL(hsl.h, Math.min(1, hsl.s + .18), Math.max(.12, hsl.l - .12));
      else if (tier === 2) base = new T.Color(hsl.l > .7 ? 0xc8d0ff : 0x1e2a6a).lerp(mt.color, .1);
      else base = new T.Color(n % 2 ? V.pearl : PEARL[(n + V.i) % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString() + V.i, '#' + new T.Color(GEMS[(V.i + n) % GEMS.length]).getHexString(), '#d8a840', hexS(isGold ? 0xfff4fa : mt.color), V.rep) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#2a2a40' : '#ffd65a', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#ffd65a'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(), col = [0xff3d5a, 0xffe14a, 0x3ab0ff, 0x4ad86a][i % 4]; put(pg, cyl(.04, .04, .16, fixed(0x2a2a30), 10), [0, .08, 0]); blob(pg, L ? AtlasBoss3D.kit.gemM(col) : sr ? fixed(col, { rough: .05, glow: .2 }) : pl(col, { rough: .5 }), [0, .2, 0], sr ? [.12, .1, .12] : .1); return pg; };
  /* ---- 六巡目（2026-12-05）：顔は模様をかけない（顔のまわりは元の色のカルトゥーシュ＝絵付けの白抜き、R は色の縁、SR は金属の縁、SSR は宝石の縁）。
     体ごとに：R の駒（数・左右・積み・倒し）、SR の形の発展（このゲームの模様の冠飾り・腕木・脚の組み合わせ）、SSR の螺鈿の色・宝石・模様の細かさ ---- */
  const hashK = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const motif = (i, mt) => { const q = new T.Group(); put(q, cyl(.025, .025, .16, mt, 8), [0, -.06, 0]); blob(q, mt, [0, .06, 0], .085); return q; };
  const GEMS = [0xff3d6e, 0x3ab0ff, 0x4ad86a, 0xa86aff, 0xffb02a, 0x2ad8c8, 0xff6a3a];
  const bodyBox = g => { const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx && !ch.userData.hat) bb.expandByObject(ch); }); return bb; };
  const cartouche = (g, tier, V) => { const F = g.userData.faceAt; if (!F) return; const { surf, o } = F, er = o.er || .1, gap = o.gap || .3, v = o.v || 0, s0 = surf(0, v - er * .7);
    const col = new T.Color(0xfff6ea), hl = {}; col.getHSL(hl); hl.h = .08;   // (a plain ivory reserve, as a cartouche left white in a painted ground)
    const fr = tier === 1 ? '#' + new T.Color().setHSL(hl.h, .5, .45).getHexString() : tier === 2 ? '#' + new T.Color(0xe8c050).getHexString() : '#' + new T.Color(GEMS[V.i % GEMS.length]).getHexString();
    const w = 2 * (gap + er * 2.3), h = er * 5.6, mt = M({ map: K.decal('cart-' + 'hitblow' + tier + col.getHexString() + V.i, 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = fr; x.beginPath(); x.ellipse(W / 2, W / 2, W * .49, W * .49, 0, 0, 7); x.fill(); x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.ellipse(W / 2, W / 2, W * (tier === 1 ? .46 : .42), W * (tier === 1 ? .46 : .42), 0, 0, 7); x.fill();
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
    if (k === 'gem') {
      // ピョンロック: a glass cabochon of the game (the heart inside) standing on its setting, long ears pressed to the case to listen
      const gc = L ? 0xffd65a : c[0], hc = V3(0, 1.1, 0), R = [.66, .66, .42];
      blob(g, glass(gc, { opacity: .82 }), [0, 1.1, 0], R);
      blob(g, fixed(0xffffff, { glow: .6 }), [-.26, 1.42, .3], [.1, .06, .03]);
      plane(g, .5, .5, iconTex(5, gc), [0, .82, .43]);
      put(g, tor(.6, .06, L ? goldM() : fixed(0xc8ced8, { rough: .25 })), [0, .62, 0], [Math.PI / 2, 0, 0]);
      put(g, cyl(.5, .58, .16, L ? goldM() : pl(NAVY), 32), [0, .5, 0]);
      [-1, 1].forEach(s => { blob(g, glass(gc, { opacity: .85 }), [s * .26, 2.04, -.05], [.12, .4, .08], [0, 0, -s * .18]); blob(g, pl(0xffc0d0), [s * .26, 2.0, .02], [.06, .28, .02], [0, 0, -s * .18]); });
      [-1, 1].forEach(s => { blob(g, pl(NAVY), [s * .3, .2, .1], [.16, .1, .2]); put(g, cyl(.06, .07, .2, pl(NAVY), 12), [s * .3, .34, 0]); blob(g, glass(gc), [s * .7, 1.0, .06], [.1, .17, .1], [0, 0, s * .5]); });
      eyes = face(g, ell(hc, R), { er: .09, gap: .2, v: .12, mouth: 'w', mw: .06, by: .1, bx: .14 });
      held = loupe(L); held.position.set(-.82, .96, .3); held.rotation.z = .3;
      if (R1) hatOn(g, 'hbdeer', m.hc, L, [0, 1.72, -.02], .82);
      if (R2 && OUTFIT) { // the outfit: a tweed Inverness cape over the setting, a gold-rimmed badge
        const cp = mesh(new T.SphereGeometry(1, 32, 16, Math.PI * 1.05, Math.PI * .9, Math.PI * .25, Math.PI * .55), M({ map: K.decal('hb-inv', 64, 64, (x, W) => { x.fillStyle = '#8a6a48'; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(60,40,20,.4)'; for (let i = 0; i < W; i += 8) { x.fillRect(i, 0, 2, W); x.fillRect(0, i, W, 2); } }).map, roughness: .9, side: T.DoubleSide }));
        cp.scale.set(.82, .9, .7); cp.position.set(0, 1.1, -.08); g.add(cp); blob(g, L ? goldM() : pl(0xffd65a), [.4, .7, .4], [.07, .07, .03]); }
      head = [1.1, .8, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'sheet') {
      // ブルカウ: the paper-and-pencil game the board came from — a pad of Bulls and Cows guesses, a cow's horns and ears on top
      const pad = pl(0xfffdf4, { rough: .8 }), c0 = V3(0, 1.0, 0), S = [1.28, 1.64, .16];
      K.sq(g, pl(0x8a5a38), [0, 1.0, -.06], [1.32, 1.68, .08], .2);
      K.sq(g, pad, [0, 1.0, 0], S, .16);
      plane(g, 1.16, 1.5, sheetTex(L), [0, .96, .083]);
      K.sq(g, L ? goldM() : fixed(0xc8ced8, { rough: .3 }), [0, 1.82, .02], [.6, .14, .24], .3);
      [-1, 1].forEach(s => { put(g, cone(.1, .42, L ? goldM() : fixed(0xf4ead0, { rough: .5 }), 12), [s * .5, 2.04, 0], [0, 0, -s * .75]); blob(g, pl(0x3a2a24), [s * .72, 1.72, 0], [.18, .08, .06], [0, 0, s * .3]); });
      [[-.36, 1.5], [.4, .38], [-.3, .2]].forEach(([x0, y0]) => blob(g, pl(0x2a2a30, { rough: .9 }), [x0, y0, .09], [.12, .09, .012]));
      [-1, 1].forEach(s => { blob(g, pad, [s * .7, 1.0, .03], [.1, .17, .1], [0, 0, s * .5]); blob(g, pl(0x3a2a24), [s * .3, .1, .05], [.17, .09, .2]); });
      // (2nd pass: a broad cow's muzzle — the small pink snout read as a pig's) — wide and low, nostrils far apart, a brass ring
      blob(g, pl(0xf2c9b4, { rough: .6 }), [0, 1.2, .1], [.42, .2, .07]); [-1, 1].forEach(s => blob(g, fixed(0x5a3030), [s * .2, 1.22, .165], [.035, .055, .012], [0, 0, s * .3]));
      put(g, tor(.07, .018, L ? goldM() : fixed(0xd8a83a, { rough: .25 })), [0, 1.08, .18], [0, 0, 0]);
      eyes = face(g, flatS(0, 1.55, .096), { er: .085, gap: .22, v: 0, mouth: 'none', by: .06, bx: .3 });
      held = new T.Group(); const pc = new T.Group(); put(pc, cyl(.03, .03, .4, pl(0xffc83a), 6), [0, 0, 0]); put(pc, cone(.03, .08, fixed(0xf0d8b0), 6), [0, -.24, 0], [Math.PI, 0, 0]); pc.rotation.z = -.6; held.add(pc); held.position.set(-.74, .96, .2);
      if (R1) hatOn(g, 'cap', m.hc, L, [0, 1.98, -.02], .62);
      if (R2 && OUTFIT) { // the outfit: farm overalls — two straps and a bib pocket — and a cowbell
        [-1, 1].forEach(s => K.sq(g, pl(0x3a6ab8), [s * .3, 1.2, .1], [.12, .8, .03], .4)); K.sq(g, pl(0x3a6ab8), [0, .5, .1], [1.0, .5, .04], .3);
        put(g, cone(.1, .16, L ? goldM() : fixed(0xd8a83a, { rough: .3 }), 16), [0, 1.04, .16]); }
      head = [1.2, .9, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'case') {
      // ピンカクコン: the jewel case at the far end that hides the code — the ？ lid (its hat), the four gems peeping under it, fox ears
      const nv = pl(NAVY, { rough: .4 }), c0 = V3(0, .86, 0), S = [1.4, 1.1, .9];
      K.sq(g, nv, [0, .86, 0], S, .2);
      const lid = new T.Group(); K.sq(lid, pl(m.c[0], { rough: .35 }), [0, .1, .3], [1.44, .2, .94], .3); plane(lid, .44, .44, K.decal('hb-q', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#fff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('？', W / 2, W / 2 + 2); }), [0, .205, .3], [-Math.PI / 2, 0, 0]);
      lid.position.set(0, 1.38, -.3); lid.rotation.x = R1 ? -.42 : -.22; g.add(lid);
      for (let i = 0; i < 4; i++) { const cb = cabochon(.13, COL[[0, 3, 2, 6][i]], null, false); cb.position.set(-.42 + i * .28, 1.36, .2); cb.rotation.x = -1.2; g.add(cb); }
      [-1, 1].forEach(s => { put(g, cone(.16, .4, pl(0xff9a4a), 4), [s * .5, 1.86, -.3], [0, Math.PI / 4, -s * .3]); });
      K.sq(g, pl(0xfff4e6), [0, .78, .44], [.8, .5, .04], .3);
      put(g, tor(.06, .02, L ? goldM() : fixed(0xffd65a, { rough: .3 })), [0, .44, .46]);
      [-1, 1].forEach(s => { blob(g, nv, [s * .8, .86, .06], [.11, .18, .11], [0, 0, s * .5]); blob(g, nv, [s * .32, .08, .2], [.18, .09, .22]); });
      const tl = new T.Group(); [0, 1, 2].forEach(i => blob(tl, pl(i === 2 ? 0xfff4e6 : 0xff9a4a), [0, i * .22, -i * .1], [.2 - i * .03, .2, .2])); tl.position.set(.7, .3, -.5); tl.rotation.z = -.5; g.add(tl);
      eyes = face(g, flatS(0, .82, .464), { er: .085, gap: .2, v: 0, mouth: 'w', mw: .06, by: .09, bx: .14 });
      held = new T.Group(); const hg = cabochon(.14, COL[4], 6, L); hg.rotation.y = .4; held.add(hg); held.position.set(-.84, .74, -.2);
      if (R1) hatOn(g, 'tophat', m.hc, L, [.36, 1.9, -.3], .55, -.2);
      if (R2 && OUTFIT) { capeOn(g, pl(m.c[0])); [-1, 1].forEach(s => blob(g, pl(m.c[0]), [s * .1, 1.18, .48], [.1, .06, .03], [0, 0, s * .3])); }
      head = [.9, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'rotor') {
      // ブレッチブサ: a rotor of the cipher machine broken at Bletchley Park — the lettered rim, the toothed ring, the face on its hub
      const r = .72, ro = rotor(r, L, .34); ro.position.set(0, 1.04, 0); g.add(ro);
      put(g, cyl(.38, .38, .02, fixed(0xe8e2d0, { rough: .6 }), 40), [0, 1.04, .18], [Math.PI / 2, 0, 0]);
      put(g, cyl(.08, .08, .5, fixed(0x8a8e98, { rough: .3 }), 16), [0, 1.04, 0], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { const w = new T.Group(); for (let i = 0; i < 4; i++) { const f = blob(w, pl(i % 2 ? 0x8a7a6a : 0x6a5a4a), [s * i * .1, -i * .06, 0], [.06, .26 - i * .03, .03]); f.rotation.z = s * (.3 + i * .2); } w.position.set(s * .8, 1.3, -.1); g.add(w); });
      blob(g, fixed(0xffc040), [0, .96, .21], [.05, .04, .04]);
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, fixed(0x5a5e68), 12), [s * .3, .2, 0]); blob(g, fixed(0xffc040), [s * .3, .04, .1], [.15, .05, .16]); });
      eyes = face(g, flatS(0, 1.12, .195), { er: .08, gap: .16, v: 0, mouth: 'none', by: .08, bx: .12 });
      brows(g, flatS(0, 1.12, .196), .16, .14);
      held = new T.Group(); K.sq(held, fixed(0xf4ead0, { rough: .8 }), [0, 0, 0], [.32, .4, .02], .3); plane(held, .28, .34, K.decal('hb-crib', 64, 80, (x, W, H) => { x.fillStyle = '#2a2a30'; x.font = 'bold 11px monospace'; ['QWERT', 'ZUIOA', 'SDFGH', 'PYXCV'].forEach((t, j) => x.fillText(t, 6, 16 + j * 18)); }), [0, 0, .012]); held.position.set(-.86, .9, .3); held.rotation.z = .2;
      if (R1) hatOn(g, 'hbphones', [m.hc ? m.hc[0] : 0x2b3683], L, [0, 1.62, 0], .9);
      if (R2 && OUTFIT) { // the outfit: two more rotors on the spindle behind and a striped scarf
        [-.3, -.6].forEach((z, i) => { const r2 = rotor(r * .96, L, .26); r2.position.set(0, 1.04, z); g.add(r2); }); put(g, tor(.3, .07, pl(m.sc || NAVY)), [0, .36, .1], [Math.PI / 2, 0, 0]); blob(g, pl(m.sc || NAVY), [.2, .22, .3], [.08, .18, .05]); }
      head = [1.1, .9, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'pins') {
      // アテズッケロ: the answer pins of a row — a 2×2 plate with two yellow-green hits and two white blows, a frog's eyes on top
      const pt = pl(0x3ac85a, { rough: .6 }), c0 = V3(0, .9, 0), S = [1.5, 1.2, .9];
      K.sq(g, pt, [0, .9, 0], S, .26);
      [[-.36, .36, 1], [.36, .36, 1], [-.36, -.36, 0], [.36, -.36, 0]].forEach(([x0, z0, h]) => { put(g, cyl(.13, .13, .04, fixed(0x1e2a24), 20), [x0, 1.5, z0]); const p0 = pin(.5, h, L && h); p0.position.set(x0, 1.5, z0); g.add(p0); });
      [-1, 1].forEach(s => { blob(g, pt, [s * .36, 1.42, .32], [.2, .18, .18]); });
      K.sq(g, pl(0xd8f8c8), [0, .62, .44], [.7, .4, .04], .3);
      [-1, 1].forEach(s => { blob(g, pt, [s * .84, .86, .1], [.12, .2, .12], [0, 0, s * .5]); blob(g, pt, [s * .44, .08, .26], [.24, .08, .26]); });
      eyes = face(g, ell(V3(0, 1.42, .32), [.56, .2, .2]), { er: .095, gap: .36, v: .02, blush: false, mouth: 'none' });
      face(g, flatS(0, .66, .465), { eyes: 'none', blush: false, mouth: 'open', mw: .1, mv: 0, msurf: flatS(0, .66, .465), gap: .36, er: .1, by: -.02, bx: .0 });
      held = null;
      if (R1) { // (2nd pass: R read the same as N) a lily-pad parasol and a bow tie
        held = new T.Group(); put(held, cyl(.025, .025, 1.1, pl(0x6a9a3a), 8), [0, 0, 0]); const lf = blob(held, L ? goldM() : pl(0x2f8a3a, { rough: .7 }), [0, .56, 0], [.5, .1, .5]); put(held, cone(.12, .12, pl(0x2f8a3a), 3), [0, .62, .4], [0, 0, 0]); blob(held, fixed(0xff8fc0), [.1, .68, .1], [.1, .07, .1]); held.position.set(-.98, .9, .3); held.rotation.z = .2;
        [-1, 1].forEach(s => blob(g, pl(m.hc ? m.hc[0] : 0xf5c518), [s * .14, .92, .48], [.13, .09, .05], [0, 0, s * .3])); blob(g, pl(m.hc ? m.hc[0] : 0xf5c518), [0, .92, .5], .05); }
      if (R2 && OUTFIT) { // the outfit: a sash of the answer pins' colours and a pair of pom-poms
        const sa = put(g, tor(.78, .06, pl(HIT), Math.PI * 2), [0, .9, 0], [Math.PI / 2 - .25, .5, 0]); sa.scale.set(1, .62, 1);
        [-1, 1].forEach(s => { for (let i = 0; i < 10; i++) blob(g, fixed(i % 2 ? HIT : BLOW), [s * 1.0 + Math.cos(i) * .1, .66 + Math.sin(i * 1.7) * .1, .3], [.06, .06, .06]); }); }
      head = [1.1, .95, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'tree') {
      // クヌースホー: the decision tree that finds any code in five guesses (Knuth, 1977) — the root node is the face, branches down to
      // the leaves (gems), owl tufts on the root
      const wd = pl(0xe8e0d0, { rough: .6 }), ink = fixed(0x4a4a5a, { rough: .6 });
      const hc = V3(0, 1.62, 0), R = [.52, .48, .4]; blob(g, wd, [0, 1.62, 0], R); put(g, tor(.5, .04, L ? goldM() : pl(NAVY)), [0, 1.62, 0], [0, 0, 0], [1, .94, 1]);
      [-1, 1].forEach(s => put(g, cone(.1, .26, wd, 4), [s * .3, 2.12, 0], [0, Math.PI / 4, -s * .4]));
      const kids = [[-.7, .9], [0, .86], [.7, .9]];
      kids.forEach(([x0, y0], i) => { const d = V3(x0, y0 - 1.62 + .42, 0), len = d.length(); const b = put(g, cyl(.035, .035, len, ink, 8), [x0 / 2, (1.2 + y0) / 2, 0]); b.rotation.z = Math.atan2(-d.x, d.y);
        const n = cabochon(.18, COL[i * 2 + 1], null, L); n.position.set(x0, y0, .02); g.add(n);
        [-1, 1].forEach(s => { const ex = x0 + s * .22, ey = y0 - .5; const d2 = V3(ex - x0, ey - y0, 0), l2 = d2.length(); const b2 = put(g, cyl(.025, .025, l2, ink, 8), [(x0 + ex) / 2, (y0 + ey) / 2, 0]); b2.rotation.z = Math.atan2(-d2.x, d2.y);
          const lf = cabochon(.1, COL[(i * 2 + s + 8) % 8], null, L); lf.position.set(ex, ey, .02); g.add(lf); }); });
      blob(g, pl(NAVY), [0, .08, 0], [.6, .07, .3]);
      eyes = face(g, ell(hc, R), { er: .1, gap: .19, v: .04, mouth: 'none', by: .1, bx: .14 });
      blob(g, fixed(0xf0a030), [0, 1.52, .4], [.06, .05, .05]);
      held = new T.Group(); K.sq(held, pl(NAVY), [0, 0, 0], [.34, .44, .08], .3); plane(held, .26, .3, K.decal('hb-5', 64, 80, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#ffd65a'; x.font = 'bold 56px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('5', W / 2, H / 2 + 4); }), [0, 0, .045]); held.position.set(.86, 1.4, .3); held.rotation.z = -.2;
      if (R1) hatOn(g, 'mortar', m.hc, L, [0, 2.06, 0], .78);
      if (R2 && OUTFIT) { [-1, 1].forEach(s => { const p = ell(hc, R)(s * .19, .04); const r0 = put(g, tor(.11, .014, L ? goldM() : fixed(0x3a3a48)), [p.p.x, p.p.y, p.p.z + .03]); r0.lookAt(r0.position.clone().add(p.n)); });
        blob(g, pl(0xf4f0e8), [0, 1.18, .2], [.14, .22, .06]); }
      if (L || rank >= .9) {}
      head = [1.62, .7, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'board') {
      // メイロヴィオン (UR): the board itself — the deep-blue slab with its rows of gems and answer pins, a lion's head maned with gems,
      // the postmaster's cap (Mordecai Meirowitz, 1970). SR the cape and the satchel of letters, SSR / UR gold and the stars
      const nv = L ? goldM() : pl(NAVY, { rough: .4 }), c0 = V3(0, .8, 0), S = [1.1, 1.36, .3];
      K.sq(g, nv, [0, .8, 0], S, .2);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const cb = cabochon(.085, COL[(i * 3 + j * 5) % 8], null, false); cb.position.set(-.33 + i * .2, 1.3 - j * .23, .16); g.add(cb); }
      for (let j = 0; j < 5; j++) [0, 1, 2, 3].forEach(q => { const p0 = pin(.12, (q + j) % 3 === 0, false); p0.position.set(.43 + (q % 2) * .06, 1.26 - j * .23 + Math.floor(q / 2) * .06, .17); p0.rotation.x = Math.PI / 2; g.add(p0); });
      const hc = V3(0, 1.82, .05), HR = [.5, .46, .42];
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, cb = cabochon(.15, COL[i % 8], i % 8, false); cb.position.set(Math.cos(a) * .62, 1.82 + Math.sin(a) * .58, -.1); g.add(cb); }
      blob(g, pl(0xd8a850), [0, 1.82, -.08], [.7, .66, .3]);
      blob(g, pl(0xf8dcae), [0, 1.82, .05], HR); blob(g, pl(0xfff0d8), [0, 1.68, .38], [.22, .15, .11]); blob(g, fixed(0x5a3a2a), [0, 1.76, .48], [.06, .045, .03]);
      [-1, 1].forEach(s => { blob(g, pl(0xf8dcae), [s * .7, .9, .1], [.13, .22, .13], [0, 0, s * .4]); blob(g, pl(0xf8dcae), [s * .3, .08, .2], [.2, .1, .24]); });
      eyes = face(g, ell(hc, HR), { er: .09, gap: .18, v: .08, mouth: 'w', mw: .06, by: .12, bx: .14 });
      brows(g, ell(hc, HR), .18, .24);
      if (R1) { hatOn(g, 'hbpost', m.hc, L, [0, 2.24, .04], .8); held = held || new T.Group(); if (!held.children.length) { K.sq(held, pl(0xf4ead0, { rough: .8 }), [0, 0, 0], [.36, .26, .04], .3); put(held, cone(.06, .1, fixed(0xd83a3a), 3), [0, .02, .03], [Math.PI / 2, 0, 0]); held.position.set(-.86, .9, .3); held.rotation.z = .2; } }   // (2nd pass: a bigger postman's cap and a letter — R read close to N)
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0x2b3683)); const bag = new T.Group(); K.sq(bag, pl(0x8a5a38), [0, 0, 0], [.4, .32, .14], .3); K.sq(bag, fixed(0xfffaf0), [0, .17, 0], [.3, .1, .02], .3); bag.position.set(-.78, .6, .2); g.add(bag); put(g, tor(.5, .025, pl(0x6a4a30), Math.PI), [-.4, .9, .1], [0, 0, .8]); }
      head = [1.82, .75, .1]; top = [0, 2.65, 0, 0];
    } else if (k === 'cut') {
      // ジェムニャン (stage friend): a cut jewel — facets, a crown of a girdle — on a little setting, cat's ears
      const gc = L ? 0xffd65a : c[2] || 0x7df3d2, hc = V3(0, 1.08, 0);
      const crown = put(g, mesh(new T.CylinderGeometry(.42, .7, .4, 8), glass(gc, { flatShading: true })), [0, 1.38, 0]);
      const pav = put(g, mesh(new T.ConeGeometry(.7, .9, 8), glass(gc, { flatShading: true })), [0, .73, 0], [Math.PI, 0, 0]);
      put(g, cyl(.71, .71, .06, L ? goldM() : fixed(0xc8ced8, { rough: .25 }), 8), [0, 1.18, 0]);
      [-1, 1].forEach(s => put(g, cone(.14, .3, glass(gc, { flatShading: true }), 4), [s * .28, 1.7, 0], [0, Math.PI / 4, -s * .3]));
      [-1, 1].forEach(s => { blob(g, pl(c[0] || 0x3a4a9a), [s * .24, .14, .1], [.13, .07, .15]); put(g, cyl(.05, .06, .18, pl(c[0] || 0x3a4a9a), 10), [s * .24, .26, 0]); blob(g, glass(gc), [s * .74, 1.1, .06], [.09, .15, .09], [0, 0, s * .5]); });
      const fs = (u, v) => { const r0 = .7 - (v + .16) * .7; return { p: V3(u, 1.32 + v, Math.max(.3, r0 * .92) + .02), n: V3(0, .35, 1).normalize() }; };
      eyes = face(g, fs, { er: .08, gap: .16, v: 0, mouth: 'w', mw: .05, by: .08, bx: .12 });
      if (R1) hatOn(g, 'cap', [m.c[2] || 0x7df3d2], L, [0, 1.66, -.02], .6);
      if (R2 && OUTFIT) { put(g, tor(.5, .06, pl(m.c[0] || 0x3a4a9a)), [0, 1.18, 0], [Math.PI / 2, 0, 0]); blob(g, pl(m.c[0] || 0x3a4a9a), [.2, 1.06, .5], [.08, .2, .04], [0, 0, -.3]); }
      head = [1.1, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'pin') {
      // ピンペン (stage friend): an answer pin — a tall pin, dark coat and a white front like a penguin, the hit pin's yellow-green on its head
      const dk = pl(c[0] || 0x22284a, { rough: .4 }), wt = fixed(BLOW, { rough: .35 });
      put(g, cyl(.36, .46, 1.3, dk, 32), [0, .8, 0]); blob(g, dk, [0, 1.5, 0], [.48, .32, .48]);
      blob(g, wt, [0, .9, .2], [.32, .6, .28]); blob(g, fixed(HIT, { glow: .25 }), [0, 1.78, 0], [.3, .12, .3]);
      [-1, 1].forEach(s => { blob(g, dk, [s * .46, .9, .02], [.08, .32, .14], [0, 0, s * .3]); blob(g, fixed(0xffa040), [s * .2, .06, .18], [.14, .05, .18]); });
      blob(g, fixed(0xffa040), [0, 1.36, .48], [.07, .05, .08]);
      eyes = face(g, ell(V3(0, 1.48, 0), [.48, .32, .48]), { er: .075, gap: .17, v: .03, mouth: 'none', by: .06, bx: .12 });
      if (R1) hatOn(g, 'bandana', [m.c[2] || HIT], L, [0, 1.62, 0], .88);
      if (R2 && OUTFIT) { for (let i = 0; i < 9; i++) blob(g, fixed(i % 2 ? HIT : BLOW, { rough: .2 }), [Math.cos(Math.PI * (.15 + i * .088)) * .44, 1.24 - Math.sin(Math.PI * (.15 + i * .088)) * .1, .3], .045); }
      if (L) put(g, tor(.38, .04, goldM()), [0, .3, 0], [Math.PI / 2, 0, 0]);
      head = [1.4, .7, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'lens') {
      // ナゾヌキ (stage friend): a magnifying glass — the lens is its face (a tanuki's dark mask round the eyes), the handle its tail
      const rimM = L ? goldM() : fixed(0xc89a4a, { rough: .3 }), hc = V3(0, 1.22, 0);
      put(g, tor(.6, .1, rimM), [0, 1.22, 0]);
      put(g, mesh(new T.CircleGeometry(.58, 40), M({ color: 0xdff0ff, transparent: true, opacity: .45, roughness: .05 })), [0, 1.22, -.01]);
      blob(g, pl(0xf4e6d0, { rough: .8 }), [0, 1.22, -.04], [.54, .54, .05]);
      [-1, 1].forEach(s => blob(g, pl(0x5a4a3a), [s * .17, 1.26, .0], [.16, .12, .02]));
      [-1, 1].forEach(s => { put(g, cone(.13, .2, pl(c[0] || 0x8a6a4a), 12), [s * .38, 1.84, 0], [0, 0, -s * .3]); });
      put(g, cyl(.09, .1, .9, pl(c[0] || 0x8a6a4a, { rough: .6 }), 16), [.36, .38, 0], [0, 0, .5]);
      [-1, 1].forEach(s => { blob(g, pl(c[0] || 0x8a6a4a), [s * .22, .08, .16], [.15, .07, .18]); blob(g, pl(c[0] || 0x8a6a4a), [s * .74, .86, .06], [.1, .17, .1], [0, 0, s * .5]); });
      eyes = face(g, flatS(0, 1.26, .03), { er: .085, gap: .17, v: 0, mouth: 'w', mw: .06, by: .12, bx: .14 });
      if (R1) hatOn(g, 'beret', m.hc || [0x6a5a48], L, [0, 1.84, -.04], .7);
      if (R2 && OUTFIT) { capeOn(g, pl(0x6a5a48)); const nb = new T.Group(); K.sq(nb, pl(0x2b3683), [0, 0, 0], [.3, .38, .06], .3); nb.position.set(-.78, .8, .2); g.add(nb); }
      head = [1.22, .75, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'safe') {
      // キンコパン (stage friend): a safe — white body with a panda's dark ears, the combination dial on its front, a handle
      const wt = pl(c[0] || 0xf4f2ee, { rough: .5 }), bk = pl(0x2a2a30, { rough: .6 }), c0 = V3(0, .9, 0), S = [1.36, 1.36, 1.1];
      K.sq(g, wt, [0, .9, 0], S, .2);
      [-1, 1].forEach(s => blob(g, bk, [s * .48, 1.62, 0], [.18, .16, .14]));
      const dl = dialFace(.28, L, true); dl.position.set(0, .66, .56); g.add(dl);
      put(g, cyl(.04, .04, .3, L ? goldM() : fixed(0xc8ced8, { rough: .25 }), 10), [.46, .66, .6], [0, 0, 0]);
      [-1, 1].forEach(s => { blob(g, bk, [s * .2, 1.12, .56], [.15, .12, .02]); blob(g, bk, [s * .3, .08, .3], [.18, .08, .22]); blob(g, bk, [s * .76, .9, .1], [.12, .2, .12], [0, 0, s * .5]); });
      eyes = face(g, flatS(0, 1.12, .575), { er: .08, gap: .2, v: 0, mouth: 'w', mw: .05, by: .12, bx: .14 });
      if (R1) hatOn(g, 'flowers', [m.c[2] || 0xc38bff], L, [0, 1.6, 0], .7);
      if (R2 && OUTFIT) { put(g, tor(.3, .04, pl(m.c[2] || 0xc38bff)), [0, .66, .58]); for (let i = 0; i < 3; i++) { const cb = cabochon(.1, COL[i * 3], null, L); cb.position.set(-.3 + i * .3, 1.62, .4); cb.rotation.x = -.6; g.add(cb); } }
      head = [1.0, .85, .1]; top = [0, 2.0, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'board' && k !== 'pin') blob(g, goldM(), k === 'gem' ? [0, .5, .58] : k === 'case' ? [-.5, .4, .46] : k === 'rotor' ? [0, .26, .2] : k === 'pins' ? [.6, .4, .46] : k === 'safe' ? [-.46, .3, .56] : [.4, k === 'cut' ? 1.18 : 1.0, .5], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('hitblow', body);
  // the four friends of the stage map (atlas/avatars/sp-hb.js builds the same bodies; these make them renderable by tools/boss-render.js --id hbgem-0 …)
  [['hbgem', 'cut', [0x3a4a9a, 0xf4f0ff, 0x7df3d2]], ['hbpin', 'pin', [0x22284a, 0xfbfaf4, 0xa6e81f]], ['hbsleuth', 'lens', [0x8a6a4a, 0xf4e6d0, 0x2b3683]], ['hbvault', 'safe', [0xf4f2ee, 0xffffff, 0xc38bff]]]
    .forEach(([id, b, c]) => AtlasBoss3D.guide(id, 'hitblow', { body: b, c, hc: [c[2]] }));
})();
