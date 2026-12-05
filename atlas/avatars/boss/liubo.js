/* アトラモ（ボス）の体 — 六博（liubo、博物館の所蔵品で遊ぶ）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものが六博の道具・場所・記録 — 立てた駒「梟」（Lv.1–3）、盤のまん中の「水」と魚（4–6）、甲羅が TLV の盤の亀（7–9、博局占）、
   6本の投げ箸の束（10–12）、仙人が六博を打つ画像石（13–15）、博具を並べて西王母を祭った祭壇（16–18）、重い六博の盤の竜（UR、景帝）。
   R：帽子や道具、SR：衣装、SSR / UR：金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const LAC = 0x2a1a18, VER = 0xc8452c, IVORY = 0xf2e6c8, STONE = 0xa89c88;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3, z = 1) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], (.07 + (i % 3) * .025) * z); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { if (!OWNH.has(kind) && kind !== 'bigcrown') return null; const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s * 1.3); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  // the liubo board's face: the TLV marks (T in the middle of each edge, L in the corners and mid-edges, V at the corners), the square
  // "water" in the centre; ink = the marks' colour, bg = the board (or transparent)
  const tlvTex = (key, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, W); }
    const ink = o.ink || '#e8c890', c = W / 2, lw = W * .035; x.strokeStyle = ink; x.lineWidth = lw; x.lineCap = 'square';
    const L = (a, b, c2, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); };
    x.strokeRect(c - W * .14, c - W * .14, W * .28, W * .28); if (o.fish !== false) { x.fillStyle = o.water || 'rgba(110,170,200,.6)'; x.fillRect(c - W * .12, c - W * .12, W * .24, W * .24); }
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const px = c + dx * W * .14, py = c + dy * W * .14; L(px, py, px + dx * W * .07, py + dy * W * .07);
      if (dx) L(px + dx * W * .07, py - W * .06, px + dx * W * .07, py + W * .06); else L(px - W * .06, py + dy * W * .07, px + W * .06, py + dy * W * .07); });
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const px = c + dx * W * .42, py = c + dy * W * .42; if (dx) { L(px, py - W * .06, px, py + W * .06); L(px, py, px - dx * W * .06, py); } else { L(px - W * .06, py, px + W * .06, py); L(px, py, px, py - dy * W * .06); } });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { const px = c + dx * W * .42, py = c + dy * W * .42; L(px, py, px - dx * W * .08, py); L(px, py, px, py - dy * W * .08);
      const vx = c + dx * W * .24, vy = c + dy * W * .24; L(vx - dx * W * .04, vy, vx, vy + dy * W * .04); L(vx, vy - dy * W * .04, vx + dx * W * .04, vy); });
    if (o.dots) { x.fillStyle = ink; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { x.beginPath(); x.arc(c + dx * W * .3, c + dy * W * .3, lw * .7, 0, 7); x.fill(); }); } });
  // a throwing stick: a split half-bamboo (flat face +z), l long
  const stick = (l, L) => { const g = new T.Group(); const s = mesh(new T.CylinderGeometry(.05, .05, l, 12, 1, false, -Math.PI / 2, Math.PI), L ? goldM() : pl(0xd8b070, { rough: .6 })); g.add(s); put(g, mesh(new T.PlaneGeometry(.1, l), pl(0xc89a58, { rough: .8 })), [0, 0, 0], [0, 0, 0]); [-.3, .3].forEach(y => put(g, tor(.05, .008, pl(0x8a5a30), Math.PI), [0, y * l, 0], [Math.PI / 2, 0, -Math.PI / 2])); return g; };
  const fishM = L => L ? goldM() : pl(IVORY, { rough: .4 });
  const fish = (L, s = 1) => { const g = new T.Group(), m = fishM(L); blob(g, m, [0, 0, 0], [.2 * s, .09 * s, .06 * s]); put(g, cone(.08 * s, .12 * s, m, 3), [-.24 * s, 0, 0], [0, 0, Math.PI / 2]); blob(g, fixed(0x2a1a18), [.13 * s, .02 * s, .05 * s], .015 * s); return g; };
  // a liubo piece lying (2.54 × 1.27 × 1.52 in the museum's scale) — here a lacquered block
  const piece = (w, m) => { const g = new T.Group(); K.sq(g, m, [0, 0, 0], [w, w * .6, w * .5], .3); return g; };

  /* ---- Lv の段階（2026-12-05 五巡目、独立レビューのあと — 素木と墨書き → 黒漆と朱漆・金銅の線 → 螺鈿）：段は体そのものの素材で表す。
     全身の金・頭の後ろの紋・飾り板・汎用の帽子・SR の衣装とマントはやめた。
     R：職人の品 — 体にこのゲームの模様の絵付け・象嵌（色も少し深く）、足もとにこのゲームの駒2つ／SR：このゲームの史実の素材に格上げし、模様は金属の線に／
     SSR / UR：宝物 — 金ではなく螺鈿（虹色がかった真珠層）に宝石の色の模様、金は細い線だけ ---- */
  const TU = {};   // per body: nopieces
  const OUTFIT = false, OWNH = new Set(['lbguan']);   // (the SR outfits and the generic hats are off: own hats of this game only, and the UR's crown)
  const PEARL = [0xf6f0ff, 0xf0fbff, 0xfff4f6];
  const patTex = (key, base, A, B) => { const mt = K.decal('pat-' + 'liubo' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); x.strokeStyle = A; x.lineWidth = W * .04; x.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const u = W * (.25 + .5 * k), v = W * (.25 + .5 * j); x.beginPath(); for (let t = 0; t < 30; t++) { const a = t * .5, r = t * W * .007; x.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r); } x.stroke(); } x.strokeStyle = B; x.lineWidth = W * .03; x.strokeRect(W * .05, W * .05, W * .9, W * .9); }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const pearlTex = (key, A, B, tint) => { const mt = K.decal('pearl-' + 'liubo' + key, 128, 128, (x, W) => { const gr = x.createLinearGradient(0, 0, W, W); ['#fbf4ff', '#e8f6ff', '#fff0f4', '#f0fff4', '#fbf4ff'].forEach((c, i) => gr.addColorStop(i / 4, c)); x.fillStyle = gr; x.fillRect(0, 0, W, W); x.globalAlpha = .42; x.fillStyle = tint; x.fillRect(0, 0, W, W); x.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { x.strokeStyle = ['rgba(180,150,255,.28)', 'rgba(120,210,255,.28)', 'rgba(170,255,210,.28)'][i % 3]; x.lineWidth = W * .05; x.beginPath(); x.moveTo(0, i * W / 8); x.bezierCurveTo(W * .3, i * W / 8 - W * .1, W * .7, i * W / 8 + W * .1, W, i * W / 8); x.stroke(); } x.strokeStyle = A; x.lineWidth = W * .04; x.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const u = W * (.25 + .5 * k), v = W * (.25 + .5 * j); x.beginPath(); for (let t = 0; t < 30; t++) { const a = t * .5, r = t * W * .007; x.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r); } x.stroke(); } x.strokeStyle = B; x.lineWidth = W * .03; x.strokeRect(W * .05, W * .05, W * .9, W * .9); }); const t = mt.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; return t; };
  const hexS = c => '#' + new T.Color(c).getHexString();
  const craft = (g, tier) => { g.updateMatrixWorld(true); const bb = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx) bb.expandByObject(ch); }); const big = bb.getSize(new T.Vector3()).length() * .1;
    const size = new Map(), sp = new T.Sphere(); g.traverse(o => { const mt = o.isMesh && o.material; if (!mt || mt.map || o.userData.fx || !mt.color || mt.transparent || !o.geometry.attributes.uv) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); size.set(mt, Math.max(size.get(mt) || 0, sp.radius)); });
    let n = 0; size.forEach((r, mt) => { const hsl = {}; mt.color.getHSL(hsl); if (hsl.l < .16 && hsl.s < .4) return; const ex = mt.userData.u; n++;
      const isGold = hsl.h > .1 && hsl.h < .16 && hsl.s > .6 && hsl.l > .5;
      let base;
      if (tier === 1) base = new T.Color().setHSL(hsl.h, Math.min(1, hsl.s + .18), Math.max(.12, hsl.l - .12));
      else if (tier === 2) base = new T.Color(hsl.l > .45 ? 0xc0301e : 0x161012).lerp(mt.color, .1);
      else base = new T.Color(PEARL[n % 3]).lerp(mt.color, isGold ? .05 : .38);   // (a pale, pearly version of its own colour: the body keeps its identity)
      mt.clearcoat = tier >= 2 ? 1 : .4; mt.clearcoatRoughness = .06; mt.roughness = Math.min(mt.roughness, tier >= 2 ? .3 : .55);
      if (r > big * .5) { mt.map = tier === 3 ? pearlTex(n % 3 + 'x' + mt.color.getHexString(), '#c8301e', '#d8a840', hexS(isGold ? 0xfff4fa : mt.color)) : patTex(tier + 'x' + base.getHexString(), hexS(base), tier === 1 ? '#2a1a14' : '#e0b048', tier === 1 ? hexS(base.clone().offsetHSL(0, 0, -.2)) : '#e0b048'); mt.color.set(0xffffff); }
      else mt.color.copy(tier === 3 ? new T.Color(isGold ? 0xf4ecff : mt.color.clone().offsetHSL(0, .2, 0)) : base);
      if (tier === 3) { mt.metalness = 0; if (mt.sheen) mt.sheen.set(0xe8d8ff).multiplyScalar(.5); }
      if (ex) { ex.uUnder.value.copy(base.clone().offsetHSL(0, 0, -.12)).convertSRGBToLinear(); if (tier === 3) ex.uGlow.value = .06; }
      mt.needsUpdate = true; }); };
  const kitPiece = (i, sr, L) => { const pg = new T.Group(), pm = L ? goldM() : sr ? fixed(i % 2 ? 0xc8301e : 0x1a1414, { rough: .15 }) : pl(i % 2 ? 0x8a5a38 : 0x5a3a24, { rough: .7 }); K.sq(pg, pm, [0, .12, 0], [.16, .24, .16], .3); if (sr || L) put(pg, tor(.09, .015, L ? AtlasBoss3D.kit.gemM(0x4ad8a0) : fixed(0xd8a840, { rough: .2 })), [0, .24, 0], [Math.PI / 2, 0, 0]); return pg; };
  const tierUp = (g, tier, head, top, m, o = {}) => {
    if (tier < 1) return;
    g.updateMatrixWorld(true); const b0 = new T.Box3(); g.children.forEach(ch => { if (!ch.userData.fx) b0.expandByObject(ch); });
    const half = (b0.max.x - b0.min.x) / 2, cx = (b0.max.x + b0.min.x) / 2;
    craft(g, tier);
    if (!o.nopieces) [-1, 1].forEach((s, i) => { const pc = kitPiece(i, tier >= 2, tier >= 3); pc.position.set(cx + s * Math.min(.85, half * .85), 0, .08); pc.scale.setScalar(1.6); pc.traverse(ch => { ch.userData.fx = true; }); pc.userData.fx = true; g.add(pc); });
  };

  // a Han official's cap (jinxian guan): a black gauze cap, its front plate slanting up and back, red cords under the chin
  HATS.lbguan = (g, c, L) => { const k = L ? goldM() : pl(c[0] || 0x2a2226, { rough: .6 }); blob(g, k, [0, .02, 0], [.5, .2, .46]);
    const pt = K.sq(g, k, [0, .34, -.06], [.5, .5, .08], .3); pt.rotation.x = -.5; put(g, cyl(.04, .04, .7, L ? goldM() : fixed(0xc8a040, { rough: .3 }), 8), [0, .22, 0], [0, 0, Math.PI / 2]);
    [-1, 1].forEach(s => put(g, cyl(.015, .015, .5, pl(c[1] || 0xd83a2a), 6), [s * .42, -.24, .1], [0, 0, s * .15])); };
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const lac = L ? goldM() : pl(LAC, { rough: .35 }), ver = L ? goldM() : pl(VER, { rough: .45 });
    if (k === 'owl') {
      // ヒナキョウ: the piece stood on end — the "owl" (梟) — a lacquered block standing up, ear tufts on its top corners, a red band
      const S = [1.0, 1.6, .76]; K.sq(g, pl(m.c[0] || 0x4a3428, { rough: .35 }), [0, .96, 0], S, .26);
      put(g, cyl(.52, .52, .1, ver, 4), [0, .5, 0], [0, Math.PI / 4, 0]); K.sq(g, ver, [0, .5, 0], [1.04, .1, .8], .3);
      K.sq(g, pl(0xf2e2c0, { rough: .7 }), [0, 1.1, .36], [.74, .6, .06], .4);
      [-1, 1].forEach(s => { put(g, cone(.12, .32, pl(m.c[0] || 0x4a3428), 4), [s * .36, 1.86, 0], [0, Math.PI / 4, -s * .3]); blob(g, pl(m.c[0] || 0x4a3428), [s * .56, 1.0, .06], [.08, .28, .16], [0, 0, s * .25]); blob(g, fixed(0xf0a030), [s * .2, .06, .2], [.12, .05, .12]); });
      blob(g, fixed(0xf0a030), [0, 1.0, .4], [.06, .05, .04]);
      eyes = face(g, flatS(0, 1.16, .395), { er: .1, gap: .18, v: 0, mouth: 'none', by: .1, bx: .14 });
      held = new T.Group(); const st = stick(.6, L); st.rotation.z = .4; held.add(st); held.position.set(-.7, .9, .3);
      if (R1) hatOn(g, 'straw', m.hc || [0xe8c878, VER], L, [0, 1.84, -.02], .62);
      if (R2 && OUTFIT) capeOn(g, pl(m.c[2] || VER));
      head = [1.1, .85, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'water') {
      // ウオトリウソ: the "water" in the middle of the board — a square pool framed in lacquer, the ivory fish leaping out; an otter's
      // ears, whiskers and tail
      const S = [1.4, 1.3, .5]; K.sq(g, lac, [0, .8, 0], S, .2);
      K.sq(g, M({ color: 0x6aaac8, roughness: .15, transparent: true, opacity: .85 }), [0, .82, .2], [1.1, 1.0, .14], .2);
      plane(g, 1.0, .9, K.decal('lb-ripple', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; [[40, 90, 14], [90, 40, 10], [70, 100, 8]].forEach(([u, v, r]) => { for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(u, v, r * i, 0, 7); x.stroke(); } }); }), [0, .82, .282]);
      const f1 = fish(L, 1.4); f1.position.set(.42, 1.66, .2); f1.rotation.z = .6; g.add(f1); const f2 = fish(L, 1.1); f2.position.set(-.34, .5, .3); f2.rotation.z = -.2; g.add(f2);
      [-1, 1].forEach(s => { blob(g, pl(0x8a6a4a), [s * .5, 1.5, 0], [.14, .12, .1]); blob(g, pl(0x8a6a4a), [s * .78, .82, .06], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(0x8a6a4a), [s * .32, .08, .14], [.18, .08, .2]); });
      [-1, 1].forEach(s => [0, 1].forEach(i => put(g, cyl(.006, .006, .3, fixed(0xe8e2d8), 4), [s * .3, 1.0 - i * .06, .3], [0, 0, Math.PI / 2 + s * (i ? -.15 : .15)])));
      const tl = put(g, cone(.14, .7, pl(0x8a6a4a), 12), [.6, .3, -.4], [1.6, 0, .9]);
      blob(g, pl(0xf0e2c8), [0, 1.06, .3], [.16, .1, .06]); blob(g, fixed(0x2a1a18), [0, 1.1, .35], [.05, .035, .02]);
      eyes = face(g, flatS(0, 1.2, .3), { er: .085, gap: .2, v: 0, mouth: 'none', by: .06, bx: .3 });
      if (R1) hatOn(g, 'kasa', m.hc || [0xd8b878], L, [0, 1.62, 0], .68);
      if (R2 && OUTFIT) { put(g, tor(.5, .06, pl(m.sc || 0x3a7a9a)), [0, 1.42, 0], [Math.PI / 2, 0, 0], [1.2, .8, 1]); const ct = new T.Group(); for (let i = 0; i < 3; i++) put(ct, cyl(.02, .02, .5, L ? goldM() : pl(0xe8d0a0), 6), [i * .06 - .06, 0, 0]); ct.position.set(-.86, .9, .3); ct.rotation.z = .3; g.add(ct); }
      head = [1.0, .9, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'turtle') {
      // ウラナイガメ: the diviner's turtle — its shell is the board, the TLV marks on a square plate (博局占: fortunes read on the board)
      const sk = pl(m.c[0] || 0x6a8a5a, { rough: .7 });
      blob(g, sk, [0, .5, 0], [.62, .36, .58]);
      const sh = new T.Group(); K.sq(sh, lac, [0, 0, 0], [1.36, 1.36, .22], .2); plane(sh, 1.24, 1.24, tlvTex('lb-shell' + (L ? 'g' : ''), { ink: L ? '#ffd65a' : '#e8c890', dots: true }), [0, 0, .114]); sh.position.set(0, 1.02, -.18); sh.rotation.x = -.18; g.add(sh);
      const hc = V3(0, 1.0, .58), HR = [.34, .3, .3]; blob(g, sk, [0, 1.0, .58], HR); put(g, cyl(.12, .14, .3, sk, 16), [0, .74, .5], [.6, 0, 0]);
      [-1, 1].forEach(s => { blob(g, sk, [s * .5, .16, .3], [.16, .12, .18]); blob(g, sk, [s * .5, .16, -.4], [.14, .1, .16]); });
      eyes = face(g, ell(hc, HR), { er: .07, gap: .13, v: .04, mouth: 'smile', mw: .05, by: .07, bx: .1 });
      held = new T.Group(); [0, 1, 2].forEach(i => { const s = stick(.4, L); s.position.x = i * .08; held.add(s); }); held.position.set(-.76, .6, .5); held.rotation.z = .5;
      if (R1) hatOn(g, 'mortar', m.hc || [0x2a2a38, VER], L, [0, 1.34, .56], .78);
      if (R2 && OUTFIT) { [-1, 1].forEach(s => { const p = ell(hc, HR)(s * .13, .04); const r0 = put(g, tor(.07, .012, L ? goldM() : fixed(0x3a3a48)), [p.p.x, p.p.y, p.p.z + .02]); r0.lookAt(r0.position.clone().add(p.n)); }); K.sq(g, pl(0xf2e6c8), [.66, .7, .5], [.3, .4, .04], .3); }
      head = [1.0, .7, .3]; top = [0, 2.0, 0, 0];
    } else if (k === 'sticks') {
      // バクトザル: the gambler — six split-bamboo throwing sticks bound together with a red cord, the face on the cord's band, a monkey's
      // ears and tail; tally sticks tucked in
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .26, s = stick(1.6, L); s.scale.set(2.4, 1, 2.4); s.position.set(Math.sin(a) * .34, .96, Math.cos(a) * .2 - .05); s.rotation.y = a; g.add(s); }
      put(g, cyl(.5, .5, .5, pl(0xf4dcc0, { rough: .8 }), 32), [0, 1.0, 0]); [.74, 1.26].forEach(y => put(g, tor(.5, .04, ver), [0, y, 0], [Math.PI / 2, 0, 0]));
      [-1, 1].forEach(s => { blob(g, pl(0xa87848), [s * .52, 1.36, 0], [.1, .13, .08]); blob(g, pl(0xf4dcc0), [s * .52, 1.36, .04], [.06, .08, .03]); blob(g, pl(0xa87848), [s * .58, 1.0, .1], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(0xa87848), [s * .24, .08, .2], [.15, .07, .18]); });
      const tl = new T.Group(); for (let i = 0; i < 6; i++) blob(tl, pl(0xa87848), [Math.sin(i * .6) * .3, i * .14, -i * .03], .06); tl.position.set(.4, .3, -.4); g.add(tl);
      const cs = cylS(V3(0, 1.0, 0), .51); eyes = face(g, cs, { er: .085, gap: .17, v: .02, mouth: 'w', mw: .06, by: .09, bx: .12 }); brows(g, cs, .17, .16);
      if (R1) hatOn(g, 'bandana', m.hc || [VER], L, [0, 1.78, 0], .7);
      if (R2 && OUTFIT) { put(g, tor(.56, .06, pl(m.sc || VER)), [0, .62, 0], [Math.PI / 2, 0, 0]); held = new T.Group(); for (let i = 0; i < 4; i++) put(held, cyl(.015, .015, .4, L ? goldM() : pl(0xe8d0a0), 6), [i * .04, 0, 0], [0, 0, (i - 1.5) * .15]); held.position.set(-.76, .9, .3); }
      head = [1.0, .9, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'relief') {
      // センニンジカ: a carved stone of a Han tomb — two winged immortals playing liubo above the clouds, framed in the stone; deer antlers
      const st = pl(STONE, { rough: .95 }), S = [1.5, 1.5, .3]; K.sq(g, st, [0, 1.0, 0], S, .16);
      plane(g, 1.34, 1.34, K.decal('lb-relief', 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const d = 'rgba(70,60,50,.75)', h = 'rgba(255,250,235,.35)';
        x.strokeStyle = d; x.lineWidth = 6; x.strokeRect(8, 8, W - 16, W - 16);
        x.fillStyle = d; x.fillRect(W * .38, W * .5, W * .24, W * .06); x.fillRect(W * .42, W * .56, W * .03, W * .06); x.fillRect(W * .55, W * .56, W * .03, W * .06);
        [[.24, -1], [.76, 1]].forEach(([u, s]) => { x.beginPath(); x.arc(W * u, W * .3, W * .055, 0, 7); x.fill(); x.beginPath(); x.moveTo(W * u, W * .35); x.lineTo(W * (u - .07), W * .62); x.lineTo(W * (u + .07), W * .62); x.closePath(); x.fill();
          x.beginPath(); x.moveTo(W * u, W * .4); x.quadraticCurveTo(W * (u - s * .18), W * .26, W * (u - s * .2), W * .44); x.lineTo(W * u, W * .44); x.fill(); x.beginPath(); x.moveTo(W * (u + s * .03), W * .44); x.lineTo(W * (.5 - s * .08), W * .5); x.lineWidth = 5; x.stroke(); });
        x.strokeStyle = d; x.lineWidth = 4; for (let i = 0; i < 5; i++) { const u = W * (.14 + i * .18); x.beginPath(); x.arc(u, W * .78, W * .06, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(u + W * .06, W * .84, W * .04, Math.PI, 0); x.stroke(); }
        x.strokeStyle = h; x.lineWidth = 2; x.strokeRect(12, 12, W - 24, W - 24); }), [0, 1.0, .154]);
      [-1, 1].forEach(s => { const a = new T.Group(), am = pl(0xb07a4a, { rough: .6 }); put(a, cyl(.035, .045, .5, am, 8), [0, .25, 0]); put(a, cyl(.03, .035, .24, am, 8), [s * .09, .36, 0], [0, 0, -s * .7]); put(a, cyl(.03, .035, .18, am, 8), [s * .06, .5, 0], [0, 0, -s * .5]); a.position.set(s * .4, 1.72, 0); a.rotation.z = -s * .3; g.add(a); });
      put(g, cyl(.36, .36, .12, pl(0xe8dcc0, { rough: .8 }), 32), [0, 1.84, .1], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { put(g, cyl(.06, .07, .3, st, 10), [s * .4, .14, 0]); blob(g, st, [s * .4, .04, .1], [.16, .06, .18]); blob(g, pl(0xffffff, { rough: 1 }), [s * .9, .5 + s * .1, .1], [.26, .12, .1]); blob(g, pl(0xffffff, { rough: 1 }), [s * .8, .4 + s * .1, .2], [.18, .1, .08]); });
      eyes = face(g, flatS(0, 1.86, .165), { er: .08, gap: .14, v: 0, mouth: 'smile', mw: .05, by: .08, bx: .12 });
      if (R1) hatOn(g, 'lbguan', [0x2a2226, VER], L, [0, 2.16, -.02], .62);   // (2nd pass: a Han scholar's cap, the jinxian guan — the little halo read as nothing)
      if (R2 && OUTFIT) { [-1, 1].forEach(s => { const w = blob(g, pl(0xf4f8ff, { rough: .8 }), [s * .9, 1.3, -.2], [.4, .2, .05], [0, s * .3, s * .5]); }); blob(g, pl(m.c[2] || 0x6ab8c8), [0, 1.66, .1], [.3, .08, .06]); }
      head = [1.6, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'altar') {
      // セイオウボトラ: the altar where people set out the gaming boards to worship the Queen Mother of the West — a lacquered table
      // with a board, sticks and a lamp on it, tiger-striped legs, the face on its apron
      const top2 = K.sq(g, lac, [0, 1.2, 0], [1.6, .14, 1.0], .2);
      const ap = K.sq(g, ver, [0, .98, .44], [1.5, .34, .08], .3);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { const lg = put(g, cyl(.08, .1, 1.0, pl(0xf0b050, { rough: .6 }), 12), [a * .64, .55, b * .38]); for (let i = 0; i < 3; i++) put(g, tor(.095, .02, fixed(0x2a1a18)), [a * .64, .3 + i * .22, b * .38], [Math.PI / 2, 0, 0]); });
      const bd = new T.Group(); K.sq(bd, lac, [0, 0, 0], [.7, .7, .08], .2); plane(bd, .64, .64, tlvTex('lb-altarbd' + (L ? 'g' : ''), { ink: L ? '#ffd65a' : '#e8c890' }), [0, 0, .042]); bd.position.set(-.2, 1.5, -.1); bd.rotation.x = -.5; g.add(bd);
      for (let i = 0; i < 6; i++) { const s = stick(.5, L); s.position.set(.5 + (i % 3) * .04, 1.3, .1 + Math.floor(i / 3) * .1); s.rotation.set(Math.PI / 2, 0, .3 + i * .05); g.add(s); }
      put(g, cyl(.08, .12, .2, L ? goldM() : pl(0xb08a4a, { rough: .3 }), 16), [.55, 1.38, -.25]); blob(g, fixed(0xffc040, { glow: .8 }), [.55, 1.56, -.25], [.05, .09, .05]);
      [-1, 1].forEach(s => { blob(g, pl(0xf0b050), [s * .62, 1.2, .46], [.12, .11, .07]); blob(g, fixed(0x2a1a18), [s * .62, 1.2, .52], [.05, .05, .02]); });
      eyes = face(g, flatS(0, .99, .49), { er: .085, gap: .26, v: 0, mouth: 'w', mw: .06, by: .06, bx: .14 });
      held = PROPS.fan(c, L); held.position.set(-.96, .9, .4); held.scale.setScalar(.8);
      if (R1) hatOn(g, 'tiara', [0xffd65a], L, [0, 1.66, .38], .8, 0, -.1);
      if (R2 && OUTFIT) { put(g, tor(.8, .04, L ? goldM() : pl(0xd8a83a, { rough: .3 })), [0, 1.04, .02], [Math.PI / 2, 0, 0], [1, .66, 1]); for (let i = 0; i < 5; i++) blob(g, gemM([0x3ac87a, 0xc8452c, 0x3a6ad8][i % 3]), [-.6 + i * .3, 1.0, .5], .045); }
      head = [1.1, .95, .1]; top = [0, 2.0, 0, 0];
    } else {
      // ケイテイリュウ (UR): the heavy liubo board itself — a lacquered slab with the TLV marks and the water, standing as a dragon's body,
      // the head with the board's corner pieces for horns; R crown, SR cape and a bundle of sticks, SSR / UR gold and stars
      const S = [1.3, 1.3, .34]; K.sq(g, lac, [0, .82, 0], S, .2);
      plane(g, 1.18, 1.18, tlvTex('lb-dragon' + (L ? 'g' : ''), { ink: L ? '#ffd65a' : '#e8c890', water: L ? 'rgba(255,214,90,.5)' : null }), [0, .82, .172]);
      const f1 = fish(L, .8); f1.position.set(0, .82, .2); g.add(f1);
      const sk = pl(m.c[0] || VER, { rough: .6 }); const hc = V3(0, 1.82, .1), HR = [.5, .42, .44];
      blob(g, sk, [0, 1.82, .1], HR); blob(g, pl(0xffe8b0), [0, 1.66, .48], [.28, .16, .14]); [-1, 1].forEach(s => blob(g, fixed(0x2a1a18), [s * .08, 1.7, .6], [.03, .02, .01]));
      [-1, 1].forEach(s => { const p0 = piece(.22, L ? goldM() : pl(IVORY)); p0.position.set(s * .32, 2.3, 0); p0.rotation.set(0, 0, Math.PI / 2 - s * .3); g.add(p0); });
      [-1, 1].forEach(s => { put(g, cyl(.015, .01, .5, fixed(0x2a1a18), 6), [s * .3, 1.62, .54], [0, 0, s * 1.2]); });
      for (let i = 0; i < 4; i++) put(g, cone(.08, .22, pl(0x2a1a18), 4), [0, 1.4 - i * .3, -.22], [-.4, 0, 0]);
      const tl = new T.Group(); [0, 1, 2, 3].forEach(i => blob(tl, sk, [0, i * .05, -i * .2], [.18 - i * .03, .16 - i * .03, .2])); tl.position.set(.5, .3, -.4); tl.rotation.y = -.7; g.add(tl);
      [-1, 1].forEach(s => { blob(g, sk, [s * .74, .9, .1], [.13, .22, .13], [0, 0, s * .5]); blob(g, sk, [s * .36, .08, .2], [.2, .1, .24]); });
      eyes = face(g, ell(hc, HR), { er: .09, gap: .2, v: .1, mouth: 'smile', mw: .07, by: .12, bx: .15 }); brows(g, ell(hc, HR), .2, .24);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xd8a020], L, [0, 2.2, .04], .58);
      if (R2 && OUTFIT) { capeOn(g, pl(m.cape || 0x2a2a38)); held = new T.Group(); for (let i = 0; i < 6; i++) { const s = stick(.6, L); s.position.x = (i - 2.5) * .06; s.rotation.z = (i - 2.5) * .05; held.add(s); } held.position.set(-.86, .9, .3); }
      head = [1.82, .7, .1]; top = [0, 2.6, 0, 0];
    }
    if (held && R1) { held.scale.multiplyScalar(1.3); g.add(held); }
    if (L && k !== 'board') blob(g, goldM(), k === 'owl' ? [0, .5, .42] : k === 'altar' ? [0, .76, .5] : k === 'relief' ? [0, .32, .16] : [.4, .4, .4], [.08, .08, .04]);
    tierUp(g, tier, head, top, m, TU[k] || {});
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('liubo', body);
})();
