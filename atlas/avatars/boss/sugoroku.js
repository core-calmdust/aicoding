/* アトラモ（ボス）の体 — 盤双六（sugoroku、博物館の木画紫檀双六局で遊ぶ本双六）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/museum-spec.md「本双六のアトラモ」）。
   7体の体はどれも盤双六の道具・それを伝える物そのもの：
     piece   ナラニャン（Lv.1–3）       白黒の平たい駒（白い駒を立てた体、黒い駒の手）、猫の耳としっぽ。R 烏帽子、SR 狩衣の襟
     dice    スゴロクジカ（Lv.4–6）     象牙色の賽2つを重ねた体、鹿の角と耳。R 角に紅白の紐、SR 錦の袋
     tsutsu  ケントウホー（Lv.7–9）     賽を振る筒（黒漆に金の帯）、フクロウの羽角（唐から盤双六を持ち帰った遣唐使）。R 烏帽子、SR 唐風の袍
     soshi   ショウナゴピョン（Lv.10–12）和綴じの草子（『枕草子』、表紙に題箋）、兎の耳。R 花の髪飾り、SR 重ねの襟（十二単の色目）
     sai     サイノメコン（Lv.13–15）   思いどおりにならない「双六の賽」（転がる大きな賽）と賀茂川の波、狐の耳としっぽ。R 山法師の裹頭、SR 波のマント
     azekura ショウソウタカ（Lv.16–18） 正倉院の校倉（三角の木を組んだ壁・高床・寄棟の屋根）、鷹のくちばしと翼。R 屋根の金の飾り、SR 扉の錦
     ban     テンピョウドラ（Lv.19–20, UR）木画紫檀双六局そのもの（紫檀の盤、象牙・木の象嵌の花、両側に12ずつの月形）、竜の角と頭としっぽ。UR 金と星
   博物館の盤双六にはルールの案内役がないので、案内役は作らない。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  // Lv grade of the body's own material (2026-12-05, policy for all workers): N everyday material → R craftwork (inlaid lattice and carved
  // lines) → SR material upgrade (deep lacquer with gold maki-e vines) → SSR/UR treasure (mother-of-pearl sheen, gold inlay, gems).
  // Only the game-tool body changes: the material of its biggest part (and every part sharing it); faces, hats, held tools and decals keep theirs.
  const gradeTex = (key, base, hex, tier) => K.X.canvasTex('atg-' + key + '-' + tier, 128, 128, (x, W) => {
    const c = new T.Color(hex), hsl = {}; c.getHSL(hsl); const css = (h, s, l, a = 1) => `hsla(${Math.round(h * 360)},${Math.round(Math.min(1, s) * 100)}%,${Math.round(Math.max(0, Math.min(1, l)) * 100)}%,${a})`;
    if (base) x.drawImage(base, 0, 0, W, W); else { x.fillStyle = '#' + c.getHexString(); x.fillRect(0, 0, W, W); }
    if (tier === 1) { x.strokeStyle = css(hsl.h, hsl.s, hsl.l - .25, .7); x.lineWidth = 2;
      for (let i = -W; i < W * 2; i += 21) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + W, W); x.stroke(); x.beginPath(); x.moveTo(i + W, 0); x.lineTo(i, W); x.stroke(); }
      x.fillStyle = 'rgba(250,244,230,.85)'; for (let i = 0; i < W; i += 21) for (let j = 0; j < W; j += 21) { x.beginPath(); x.moveTo(i + 10.5, j + 4); x.lineTo(i + 15, j + 10.5); x.lineTo(i + 10.5, j + 17); x.lineTo(i + 6, j + 10.5); x.closePath(); x.fill(); } }
    else if (tier === 2) { x.fillStyle = css(hsl.h, Math.max(.45, hsl.s), .16, .55); x.fillRect(0, 0, W, W); x.strokeStyle = '#f0c860'; x.lineWidth = 2.4;
      for (let k = 0; k < 4; k++) { const y0 = 16 + k * 32; x.beginPath(); for (let i = 0; i <= W; i += 4) x.lineTo(i, y0 + Math.sin(i / 10 + k) * 7); x.stroke();
        for (let i = 8; i < W; i += 24) { x.beginPath(); x.ellipse(i, y0 + Math.sin(i / 10 + k) * 7 - 6, 5, 2.5, -.6, 0, 7); x.fillStyle = '#f0c860'; x.fill(); } } }
    else { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, W, W);
      ['rgba(255,150,210,.3)', 'rgba(130,220,255,.3)', 'rgba(210,170,255,.3)', 'rgba(255,235,150,.3)'].forEach((col, k) => { x.fillStyle = col; for (let i = -W; i < W; i += 64) { x.beginPath(); x.moveTo(i + k * 16, 0); x.lineTo(i + k * 16 + 14, 0); x.lineTo(i + k * 16 + 14 + W, W); x.lineTo(i + k * 16 + W, W); x.fill(); } });
      x.strokeStyle = '#ffd65a'; x.lineWidth = 3; for (let i = 0; i <= W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
      for (let i = 0; i <= W; i += 32) for (let j = 0; j <= W; j += 32) { x.fillStyle = (i + j) % 64 ? '#e83a6a' : '#3a8ae8'; x.beginPath(); x.arc(i, j, 4, 0, 7); x.fill(); x.fillStyle = '#ffd65a'; x.beginPath(); x.arc(i, j, 1.6, 0, 7); x.fill(); } }
  });
  // R: more of the game's own pieces laid out at the feet (a craftsman's set grows)
  const setOut = (g, cols, kind = 'disc') => { for (let i = 0; i < 6; i++) { const a = Math.PI * (.15 + i / 5 * .7), p = [Math.cos(a) * .95, .05, .35 + Math.sin(a) * .45], m = fixed(cols[i % cols.length], { rough: .35 });
    if (kind === 'die') { const d = K.sq(g, m, [p[0], .1, p[2]], [.18, .18, .18], .3, [0, a, 0]); } else put(g, cyl(.11, .11, .07, m, 20), p); } };
  const grade = (g, tier) => {
    if (tier < 1) return; const all = [];
    const walk = o => { if (o.userData.acc || o.userData.fx) return; if (o.isMesh && !/Plane|Circle|Shape/.test(o.geometry.type)) all.push(o); o.children.forEach(walk); };
    g.children.forEach(walk); g.updateMatrixWorld(true);
    const rad = o => { o.geometry.computeBoundingSphere(); const s = new T.Vector3(); o.getWorldScale(s); return o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z); };
    const ok = m => m && !m.transparent && !(m.userData && (m.userData.hex === 0xffd65a || m.userData.hex === INK));
    const keyOf = m => m.map ? 'm' + m.map.uuid : (m.userData && m.userData.hex != null ? 'h' + m.userData.hex : 'c' + m.color.getHexString() + (m.emissive ? m.emissive.getHexString() : ''));
    const area = {}, rep = {};
    all.forEach(o => { const ms = Array.isArray(o.material) ? o.material : [o.material], r = rad(o); ms.forEach(m => { if (!ok(m)) return; const k = keyOf(m); area[k] = (area[k] || 0) + r * r / ms.length; if (!rep[k] || r > rep[k][1]) rep[k] = [o, r]; }); });
    const keys = Object.keys(area).sort((a, b) => area[b] - area[a]); if (!keys.length) return;
    const chosen = keys.filter((k, i) => i < 3 && area[k] >= area[keys[0]] * .3), made = {};   // the tool = the materials covering the most
    const upgrade = m0 => { const k = keyOf(m0); if (!chosen.includes(k)) return m0; if (made[k]) return made[k];
      const hex = m0.userData && m0.userData.hex != null ? m0.userData.hex : m0.color.clone().convertLinearToSRGB().getHex();
      const img = m0.map && m0.map.image && m0.map.image.width > 16 ? m0.map.image : null;
      const m = m0.clone(); m.userData = Object.assign({}, m0.userData); m.onBeforeCompile = m0.onBeforeCompile; m.map = gradeTex(k.replace(/[^a-z0-9]/gi, '').slice(0, 14), img, hex, tier); if (m.bumpMap) m.bumpMap = m.map; m.color.set(0xffffff);
      if (m.emissive && m.emissive.getHex() !== 0) m.emissiveMap = m.map;
      if (tier === 2) { m.roughness = .2; if ('clearcoat' in m) { m.clearcoat = .9; m.clearcoatRoughness = .12; } }
      if (tier >= 3) { m.roughness = .28; if ('clearcoat' in m) { m.clearcoat = .7; m.clearcoatRoughness = .1; } if ('sheen' in m && m.sheenColor) { m.sheen = 1; m.sheenColor.set(0xffe8f4); } }
      m.needsUpdate = true; return made[k] = m; };
    all.forEach(o => { o.material = Array.isArray(o.material) ? o.material.map(upgrade) : upgrade(o.material); });
    if (tier >= 3) {   // gems in gold settings on the front of the body
      const big = rep[chosen[0]][0], P = big.geometry.attributes.position, N = big.geometry.attributes.normal; if (!N) return; const nm = new T.Matrix3().getNormalMatrix(big.matrixWorld), cand = [];
      for (let i = 0; i < P.count; i += 5) { const n = V3(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); if (n.z > .8) cand.push([V3(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(big.matrixWorld), n]); }
      const pick = []; cand.sort((a, b) => b[0].y - a[0].y || a[0].x - b[0].x); for (const cn of cand) { if (pick.every(p => p[0].distanceTo(cn[0]) > .34)) pick.push(cn); if (pick.length >= 5) break; }
      pick.forEach(([p, n], i) => { blob(g, gemM([0xe83a6a, 0x3a8ae8, 0x2ac87a][i % 3]), [p.x + n.x * .03, p.y + n.y * .03, p.z + n.z * .03], .055); const rim = put(g, tor(.06, .016, goldM()), [p.x + n.x * .02, p.y + n.y * .02, p.z + n.z * .02]); rim.lookAt(rim.position.clone().add(n)); });
    }
  };


  const hat = (g, kind, hc, L, p, s = .8, rx = -.08, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.userData.acc = true; hg.scale.setScalar(s * 1.2); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatF = (x, y, z) => (u, v) => ({ p: V3(x + u, y + v, z), n: V3(0, 0, 1) });
  const PIPS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
  // a die (s across, centre c) with pips on the given faces; the 1 red as on Japanese dice
  const die = (g, s, bm, c, faces) => { K.sq(g, bm, c, [s, s, s], .3); const h = s / 2, st = s * .26, r = s * .08, ink = fixed(0x2a2420, { rough: .5 }), red = fixed(0xc8283a, { rough: .5 });
    const ax = { top: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], right: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], left: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], front: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    Object.keys(faces).forEach(f => { const n = faces[f], [u, v, w] = ax[f]; PIPS[n].forEach(([a, b]) => { const rr = n === 1 ? r * 1.8 : r; const p = [0, 1, 2].map(k => c[k] + (u[k] * a + v[k] * b) * st + w[k] * h * .985); const d = blob(g, n === 1 ? red : ink, p, [w[0] ? rr * .3 : rr, w[1] ? rr * .3 : rr, w[2] ? rr * .3 : rr]); noShadow(d); }); }); };
  const lacq = (hex, o = {}) => fixed(hex, Object.assign({ rough: .25, rim: .2 }, o));
  // the board's face: rosewood with ivory flower inlays, the 12 crescent marks on each long side and the centre bar
  const banTex = gold => K.decal('sgb-ban' + (gold ? 'g' : ''), 160, 256, (x, W, H) => { x.fillStyle = gold ? '#e8c060' : '#5a2a1c'; x.fillRect(0, 0, W, H);
    x.strokeStyle = gold ? '#fff0b0' : '#d8c09a'; x.lineWidth = 4; x.strokeRect(6, 6, W - 12, H - 12); x.beginPath(); x.moveTo(8, H / 2); x.lineTo(W - 8, H / 2); x.stroke();
    x.fillStyle = gold ? '#fff6d0' : '#efe2c4'; for (let i = 0; i < 12; i++) { const y = 18 + i * (H - 36) / 11 + (i >= 6 ? 6 : 0) - (i >= 6 ? 0 : 0); [[18, 1], [W - 18, -1]].forEach(([cx, d]) => { x.beginPath(); x.arc(cx, y, 9, -Math.PI / 2, Math.PI / 2, d < 0); x.fill(); }); }
    const flower = (cx, cy, r) => { x.fillStyle = gold ? '#fff' : '#e8d8b0'; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .6, r * .35, a, 0, 7); x.fill(); } x.fillStyle = gold ? '#c8962a' : '#3a8a6a'; x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); };
    flower(W / 2, H * .26, 16); flower(W / 2, H * .74, 16); x.strokeStyle = gold ? '#fff' : '#cdb48a'; x.lineWidth = 2; [[W / 2, H * .26], [W / 2, H * .74]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.stroke(); }); });
  // ゲーム専用の帽子：山法師の裹頭（白い布で頭を包み、目だけ出す）
  HATS.sgkato = (g, c, L) => { const m = pl(0xf4f2ec, { rough: .95 }); blob(g, m, [0, .1, -.04], [.6, .44, .58]); [-1, 1].forEach(s => blob(g, m, [s * .52, -.24, .06], [.16, .3, .26])); blob(g, m, [0, -.46, .3], [.4, .16, .2]); };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'piece') {
      // ナラニャン: a white piece of ban-sugoroku stood on its edge like a wheel — the face on its flat side; black pieces for paws; cat's ears and tail
      const WH = fixed(0xf6f0e2, { rough: .4 }), BK = fixed(0x26242a, { rough: .35 }), cy = 1.0, R = .78;
      put(g, cyl(R, R, .42, WH, 48), [0, cy, 0], [Math.PI / 2, 0, 0]); put(g, tor(R - .02, .04, fixed(0xd8ccb4, { rough: .5 })), [0, cy, .21]);
      [-1, 1].forEach(s => { put(g, cone(.18, .3, WH, 4), [s * .46, cy + .74, 0], [0, Math.PI / 4, -s * .4], [1, 1, .5]); put(g, cone(.09, .16, pl(0xffc8d0), 4), [s * .46, cy + .72, .05], [0, Math.PI / 4, -s * .4], [1, 1, .4]); });
      [-1, 1].forEach(s => { put(g, cyl(.16, .16, .1, BK, 24), [s * .84, cy - .12, .1], [0, 0, Math.PI / 2]); put(g, cyl(.16, .16, .1, BK, 24), [s * .3, .08, .2]); });
      [0, 1, 2, 3].forEach(i => blob(g, WH, [.62 + i * .08, .3 + i * .16, -.3], [.07, .09, .07]));
      const fs = flatF(0, cy, .215);
      eyes = face(g, fs, { er: .09, gap: .24, v: .08, eyes: 'sleepy', mouth: 'w', mw: .07, by: .1, bx: .14 });
      if (R1) hat(g, 'eboshi', m.hc || [0x2a2a38], L, [0, cy + .74, -.1], .8, -.05);
      if (R2) { const cm = pl(m.cc || 0x2f6a44); [-1, 1].forEach(s => K.sq(g, cm, [s * .3, cy - .58, .2], [.4, .2, .1], .5, [0, 0, s * .4])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.4, 0, 0];
    } else if (k === 'dice') {
      // スゴロクジカ: two dice of antler ivory stacked — the lower one the body, the upper one the head; deer antlers and ears
      const IV = fixed(0xf0e4c8, { rough: .45 });
      die(g, .86, IV, [0, .5, 0], { front: 5, right: 3, top: 2 });
      const hc = [0, 1.36, .04], S = .82; die(g, S, IV, hc, { right: 6, left: 4 });
      [-1, 1].forEach(s => { post(g, pl(0xc89a64), [s * .2, hc[1] + .4, hc[2] - .1], [s * .45, hc[1] + .95, hc[2] - .2], .035); post(g, pl(0xc89a64), [s * .36, hc[1] + .74, hc[2] - .16], [s * .16, hc[1] + 1.0, hc[2] - .2], .028); post(g, pl(0xc89a64), [s * .42, hc[1] + .86, hc[2] - .2], [s * .66, hc[1] + 1.04, hc[2] - .22], .025);
        put(g, cone(.1, .24, IV, 8), [s * .5, hc[1] + .3, hc[2] - .04], [0, 0, -s * 1.2], [1, 1, .5]); });
      blob(g, fixed(INK), [0, hc[1] - .14, hc[2] + S / 2 + .02], [.05, .04, .03]);
      [-1, 1].forEach(s => { blob(g, IV, [s * .52, .6, .06], [.08, .16, .08], [0, 0, s * .5]); blob(g, pl(0x8a5a30), [s * .24, .05, .2], [.12, .05, .16]); });
      const fs = flatF(hc[0], hc[1], hc[2] + S / 2 + .004);
      eyes = face(g, fs, { er: .085, gap: .2, v: .08, mouth: 'smile', mw: .06, my: .26, by: .1, bx: .12 });
      if (R1) setOut(g, [0xfaf6ee, 0xfaf6ee, 0xc8283a], 'die');
      if (R1) [-1, 1].forEach(s => { put(g, tor(.06, .02, pl(s < 0 ? 0xc8283a : 0xffffff)), [s * .4, hc[1] + .8, hc[2] - .17], [0, 0, 0]); blob(g, pl(s < 0 ? 0xc8283a : 0xffffff), [s * .44, hc[1] + .62, hc[2] - .15], [.025, .14, .02]); });
      if (R2) { const nb = M({ map: K.X.canvasTex('sgb-nishiki', 64, 64, (x, W) => { x.fillStyle = '#8a2030'; x.fillRect(0, 0, W, W); x.fillStyle = '#e8c060'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 5, 0, 7); x.fill(); } }), roughness: .8 }); held = new T.Group(); blob(held, nb, [0, 0, 0], [.2, .24, .16]); put(held, tor(.1, .025, pl(0xe8c060)), [0, .2, 0], [Math.PI / 2, 0, 0]); held.position.set(-.7, .5, .3); }
      head = [1.1, .8, .1]; top = [0, hc[1] + 1.1, 0, 0];
    } else if (k === 'tsutsu') {
      // ケントウホー: the dice cup (tsutsu) of black lacquer with gold bands — the owl of the envoy who brought the game from Tang
      const LQ = lacq(0x1e1a1e), GB = L ? lacq(0x8a2030) : goldM(), cy = 1.0;
      put(g, cyl(.52, .58, 1.6, LQ, 40), [0, cy, 0]); [.36, 1.0, 1.64].forEach(y => put(g, tor(y > 1.5 ? .53 : y > .9 ? .555 : .575, .03, GB), [0, y, 0], [Math.PI / 2, 0, 0]));
      blob(g, LQ, [0, cy + .8, 0], [.52, .08, .52]); die(g, .24, fixed(0xf0e4c8, { rough: .45 }), [.18, cy + .95, -.05], { top: 1, front: 3 });
      [-1, 1].forEach(s => put(g, cone(.12, .3, LQ, 4), [s * .38, cy + .94, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      const fz = .56; K.sq(g, fixed(0xf6efe0, { rough: .6 }), [0, cy + .38, fz - .02], [.7, .42, .06], .5);
      const fs = flatF(0, cy + .38, fz + .015);
      [-1, 1].forEach(s => put(g, tor(.12, .02, GB), [s * .18, cy + .4, fz + .02]));
      eyes = face(g, fs, { er: .08, gap: .18, v: .02, mouth: 'none', by: .06, bx: .12 });
      put(g, cone(.04, .1, fixed(0xe9a040), 8), [0, cy + .3, fz + .05], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => { blob(g, LQ, [s * .62, cy - .1, .06], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xe9a040), [s * .24, .05, .32], [.12, .05, .16]); });
      if (R1) hat(g, 'eboshi', m.hc || [0x2a2a38], L, [0, cy + .9, -.12], .78, -.05);
      if (R2) { const rb = pl(m.rc || 0x8a3a3a); [-1, 1].forEach(s => K.sq(g, rb, [s * .42, cy - .2, .2], [.3, 1.1, .3], .5, [0, 0, s * .12])); put(g, tor(.6, .04, goldM()), [0, cy - .78, 0], [Math.PI / 2, 0, 0]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.4, 0, 0];
    } else if (k === 'soshi') {
      // ショウナゴピョン: a thread-bound book (the soshi of the Pillow Book) standing — a paper cover with the title slip, the stitching
      // on its spine; rabbit ears
      const CV = pl(0xe8c8d0, { rough: .8 }), cy = 1.08, S = [1.12, 1.56, .28];
      K.sq(g, CV, [0, cy, 0], S, .12); K.sq(g, fixed(0xfbf6ec, { rough: .7 }), [.04, cy, 0], [1.08, 1.5, .24], .1);
      K.sq(g, fixed(0xfaf6ee, { rough: .6 }), [.22, cy + .3, S[2] / 2 + .002], [.26, .9, .02], .3);
      const ts = put(g, mesh(new T.PlaneGeometry(.18, .8), K.decal('sgb-title', 40, 180, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a2233'; x.font = 'bold 30px "Noto Serif CJK JP","Hiragino Mincho ProN",serif'; x.textAlign = 'center'; ['枕', '草', '子'].forEach((ch, i) => x.fillText(ch, W / 2, 40 + i * 50)); })), [.22, cy + .3, S[2] / 2 + .015]); noShadow(ts);
      [-.6, -.2, .2, .6].forEach(y => { blob(g, pl(0x8a2030), [-.5, cy + y, S[2] / 2 + .005], [.03, .03, .01]); put(g, cyl(.008, .008, .2, pl(0x8a2030), 4), [-.5, cy + y, 0], [Math.PI / 2, 0, 0]); });
      [-1, 1].forEach(s => { blob(g, CV, [s * .24, cy + 1.08, -.04], [.12, .36, .08], [0, 0, -s * .12]); blob(g, pl(0xffc8d0), [s * .24, cy + 1.08, .01], [.06, .26, .04], [0, 0, -s * .12]); });
      const fs = flatF(-.14, cy - .36, S[2] / 2 + .004);
      eyes = face(g, fs, { er: .08, gap: .17, v: .04, mouth: 'smile', mw: .06, my: .12, by: .08, bx: .12 });
      [-1, 1].forEach(s => { blob(g, CV, [s * .66, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xfbfaf4), [s * .24, .06, .2], [.14, .07, .2]); post(g, pl(0xfbfaf4), [s * .24, .1, .1], [s * .24, cy - .74, 0]); });
      if (R1) setOut(g, [0x1e1a1e, 0xfaf6ee]);
      if (R1) [[-.3, 0xff8fb0], [0, 0xffd65a], [.3, 0xff8fb0]].forEach(([x0, col]) => blob(g, pl(col), [x0, cy + .84, .1], .07));
      if (R2) { [0xd8607a, 0xf0c040, 0x3a8a6a, 0x6a3a8a, 0xfbfaf4].forEach((col, i) => K.sq(g, pl(col, { rough: .8 }), [0, cy - .82 + i * .06, .02], [1.2 - i * .04, .08, .36], .4)); }
      head = [1.1, .7, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'sai') {
      // サイノメコン: the die that would not obey (the cloistered emperor's "dice of sugoroku") — a big die tumbling on its corner over the
      // waves of the Kamo river; a fox's ears and tail. R: the warrior monk's white head-wrap (the third thing he could not control)
      const IV = fixed(0xf6f0e2, { rough: .45 }), cy = 1.1, S = 1.0;
      const dg = new T.Group(); die(dg, S, IV, [0, 0, 0], { top: 1, right: 3, left: 2 }); dg.position.set(0, cy, 0); dg.rotation.set(.2, .25, .28); g.add(dg);
      const wv = pl(0x3a7ac8, { rough: .5 }), wf = fixed(0xf4f8ff, { rough: .6 });
      for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * Math.PI * 1.3; const x0 = Math.sin(a) * .8, z0 = Math.cos(a) * .55; blob(g, wv, [x0, .22, z0], [.24, .2, .18]); blob(g, wf, [x0 + .04, .38, z0 + .06], [.12, .05, .08]); }
      [-1, 1].forEach(s => { put(g, cone(.14, .32, pl(0xff9a4a), 4), [s * .3, cy + .74, -.06], [0, Math.PI / 4, -s * .3], [1, 1, .5]); });
      [0, 1, 2].forEach(i => blob(g, i === 2 ? pl(0xfff4e6) : pl(0xff9a4a), [.6 + i * .14, .6 + i * .18, -.5], [.17 - i * .03, .2, .15]));
      const fs = flatF(-.02, cy + .02, S / 2 + .09);
      eyes = face(g, fs, { er: .08, gap: .2, v: .12, mouth: 'w', mw: .06, my: .32, by: .1, bx: .12 }); brows(g, fs, .2, .3);
      if (R1) hat(g, 'sgkato', [0xf4f2ec], L, [0, cy + .5, .02], .82, -.05);
      if (R2) { const cm = pl(0x2a5a9a); capeOn(g, cm); }
      head = [1.2, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'azekura') {
      // ショウソウタカ: the Shosoin storehouse — walls of triangular logs (azekura), raised on posts, a hipped tiled roof; the hawk's
      // beak and wings at its sides, the face on the doors
      const WD = pl(0x8a6a48, { rough: .8 }), DK = pl(0x5a4430, { rough: .8 }), RF = pl(0x3a3a42, { rough: .6 }), cy = 1.0;
      [-1, 1].forEach(a => [-1, 1].forEach(b => put(g, cyl(.06, .07, .5, DK, 10), [a * .5, .25, b * .4])));
      for (let i = 0; i < 7; i++) { const y = .58 + i * .14; [[0, .48, 1.2, 0], [0, -.48, 1.2, 0], [.6, 0, .96, Math.PI / 2], [-.6, 0, .96, Math.PI / 2]].forEach(([x0, z0, len, ry]) => { const lg = put(g, cyl(.08, .08, len, i % 2 ? WD : DK, 3), [x0, y, z0], [0, ry, Math.PI / 2]); lg.rotation.x = Math.PI / 6; }); }
      K.sq(g, pl(0x7a5a3a), [0, cy + .06, 0], [1.1, .96, .9], .1);
      const rf = put(g, cone(1.05, .6, RF, 4), [0, 1.86, 0], [0, Math.PI / 4, 0], [1, 1, .85]); 
      K.sq(g, pl(0x5a3420), [0, cy - .2, .6], [.5, .5, .04], .3); put(g, cyl(.02, .02, .48, fixed(0x2a2018), 6), [0, cy - .2, .63]);
      K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy + .26, .6], [.66, .34, .03], .4);
      const fs = flatF(0, cy + .26, .62);
      eyes = face(g, fs, { er: .075, gap: .18, v: .02, mouth: 'none', by: .06, bx: .12 }); brows(g, fs, .18, .14);
      put(g, cone(.06, .16, fixed(0xffc040), 8), [0, cy + .16, .68], [Math.PI / 2 + .6, 0, 0]);
      [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2].forEach(i => blob(wg, i ? pl(0x8a6a4a) : pl(0xf4e6d0), [0, -i * .12, -i * .05], [.08, .4 - i * .06, .18])); wg.position.set(s * .76, 1.1, 0); wg.rotation.z = s * .3; g.add(wg); });
      if (R1) [-1, 1].forEach(s => put(g, cone(.06, .2, fixed(0xd8b040, { rough: .3 }), 8), [s * .5, 2.18, 0], [0, 0, -s * .5]));
      if (R2) { const nb = M({ map: K.X.canvasTex('sgb-nishiki2', 64, 64, (x, W) => { x.fillStyle = '#2f6a44'; x.fillRect(0, 0, W, W); x.fillStyle = '#e8c060'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 5, 0, 7); x.fill(); } }), roughness: .8 }); K.sq(g, nb, [0, cy - .2, .63], [.52, .5, .03], .3); }
      head = [1.3, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'ban') {
      // テンピョウドラ (UR): the marquetry rosewood sugoroku board itself, stood up — rosewood with ivory inlaid flowers and the 12 crescent
      // marks on each side, the dividing bar; the dragon's head on top with horns, its tail behind. SSR / UR gold and the stars
      const RW = lacq(0x4a2018, { rough: .4 }), cy = 1.05, S = [1.0, 1.66, .3];
      K.sq(g, RW, [0, cy, 0], S, .12);
      const bt = put(g, mesh(new T.PlaneGeometry(.92, 1.56), banTex(L)), [0, cy, S[2] / 2 + .004]); noShadow(bt);
      [-1, 1].forEach(a => [-1, 1].forEach(b => put(g, cyl(.06, .08, .14, RW, 12), [a * .38, .07, b * .1])));
      const hc = V3(0, cy + 1.08, .06), GR = pl(0x2f6a44); blob(g, GR, [0, cy + 1.08, .06], [.42, .34, .38]);
      blob(g, GR, [0, cy + .98, .38], [.24, .16, .18]); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .08, cy + 1.02, .55], [.025, .02, .02]));
      [-1, 1].forEach(s => { put(g, cone(.05, .3, L ? fixed(0xfff4dc) : goldM(), 8), [s * .2, cy + 1.42, -.04], [-.3, 0, -s * .3]); blob(g, GR, [s * .4, cy + 1.14, -.02], [.1, .06, .14], [0, 0, s * .4]); });
      [0, 1, 2, 3].forEach(i => blob(g, GR, [.3 + i * .14, .3 + i * .12, -.32 - i * .1], [.12 - i * .02, .12 - i * .02, .14]));
      [-1, 1].forEach(s => blob(g, GR, [s * .6, cy + .3, .06], [.1, .18, .1], [0, 0, s * .5]));
      const hs = ell(hc, [.42, .34, .38]);
      eyes = face(g, hs, { er: .075, gap: .17, v: .06, mouth: 'none', by: .06, bx: .12 }); brows(g, hs, .17, .2);
      if (R1) hat(g, 'bigcrown', m.hc || [0xffd65a], L, [0, cy + 1.36, .02], .55, -.05);
      if (R2) capeOn(g, pl(m.cape || 0x6a3a8a));
      head = [1.3, .9, .1]; top = [0, cy + 1.8, 0, 0];
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'ban') blob(g, goldM(), k === 'piece' ? [0, .5, .24] : k === 'tsutsu' ? [0, .62, .6] : k === 'sai' ? [0, .5, .7] : k === 'azekura' ? [0, .62, .64] : [0, .32, .2], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'azekura' || k === 'ban' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('sugoroku', body);
})();
