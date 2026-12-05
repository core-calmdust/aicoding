/* アトラモ（ボス）の体 — ファノロナ（fanorona）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/fanorona-spec.md「アトラモ」）。
   7体の体はどれもファノロナの道具・盤・取り方そのもの（アカシアの一枚板の盤、焦がした溝の線と点、白いゴムの木と黒檀のつや消しの球。atlas/models/fanorona.js）：
     white    ワオッコ（Lv.1–3）       白い球の駒、ワオキツネザルの目元と耳、白黒の球を連ねたしまのしっぽ。R ヤシの葉の帽子、SR ランバ（肩布）
     node     ゼブモー（Lv.4–6）       8方向に線が交わる「強い点」を彫ったアカシアの木の塊、コブウシの角とこぶ。R 麦わら帽、SR 首の鈴と布
     black    イタズラメレオン（Lv.7–9）黒檀の球の駒（ところどころ緑に色が変わる）、カメレオンの目と巻いたしっぽ。R 葉の帽子、SR しまのスカーフ
     approach アイアイン（Lv.10–12）   「近づいて取る」を示す矢印の道しるべ（アカシア、先に白い球）、アイアイの大きな耳と長い指。R めがね、SR 学者のローブ
     chain    フォッサンン（Lv.13–15） 一列に並んだ黒い球（1手でまとめて取られる列）がしなやかな胴、フォッサの頭と長いしっぽ。R バンダナ、SR スカーフ
     egg      エピオルン（Lv.16–18）   エピオルニス（象鳥）の大きな卵（ひびから顔）、鳥の頭と脚。R 羽飾り、SR 卵のかけらの鎧
     board    インドリオ（Lv.19–20, UR）5×9の盤そのもの（アカシアの板に焦げた線と点、白黒の球の初形）、インドリの白黒の顔と耳。UR 金と星
   案内役 akashiamo（アカシアモ）：生きたアカシアの盤（平たい板に焦げた5×9の線、上に白黒の球、球の手）。 */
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
  const WHc = 0xefe2c8, BKc = 0x2a2220;
  const acacia = key => M({ map: K.X.canvasTex('fnb-ac-' + key, 128, 128, (x, W) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#c08a4a', '#a8723a', '#d09a58', '#8a5a2a'][i % 4]; x.fillRect(i * 16, 0, 16, W); } x.strokeStyle = 'rgba(60,30,10,.25)'; for (let i = 0; i < 20; i++) { x.beginPath(); const u = (i * 37) % W; x.moveTo(u, 0); x.bezierCurveTo(u + 6, W * .3, u - 6, W * .6, u + 3, W); x.stroke(); } }), roughness: .75 });
  const ball = (g, r, col, p, L) => blob(g, fixed(col, { rough: .8 }), p, r);
  // the board's lines: n×m points, orthogonals and the diagonals through every other point, burnt dark
  const lines = (key, cols, rows, field) => K.decal('fnb-ln-' + key, 288, 160, (x, W, H) => { x.clearRect(0, 0, W, H); if (field) { x.fillStyle = field; x.fillRect(0, 0, W, H); }
    const px = c => 16 + c * (W - 32) / (cols - 1), py = r => 16 + r * (H - 32) / (rows - 1); x.strokeStyle = '#3a1e0e'; x.lineWidth = 3.5;
    for (let r = 0; r < rows; r++) { x.beginPath(); x.moveTo(px(0), py(r)); x.lineTo(px(cols - 1), py(r)); x.stroke(); }
    for (let c = 0; c < cols; c++) { x.beginPath(); x.moveTo(px(c), py(0)); x.lineTo(px(c), py(rows - 1)); x.stroke(); }
    for (let c = 0; c < cols - 1; c++) for (let r = 0; r < rows - 1; r++) if ((c + r) % 2 === 0) { x.beginPath(); x.moveTo(px(c), py(r)); x.lineTo(px(c + 1), py(r + 1)); x.stroke(); } else { x.beginPath(); x.moveTo(px(c + 1), py(r)); x.lineTo(px(c), py(r + 1)); x.stroke(); }
    x.fillStyle = '#2a1408'; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { x.beginPath(); x.arc(px(c), py(r), 4, 0, 7); x.fill(); } });
  // ゲーム専用の帽子：ヤシの葉の帽子
  HATS.fnpalm = (g, c, L) => { const m = pl(c[0] || 0x6aa850, { rough: .9 }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(g, m, [Math.cos(a) * .28, .1, Math.sin(a) * .28], [.24, .04, .08], [0, -a, .2]); } blob(g, pl(0xc8a060), [0, .16, 0], [.22, .14, .22]); };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    const lamba = (col, y, R) => { const sm = pl(col, { rough: .9 }); put(g, tor(R, .09, sm), [0, y, .02], [Math.PI / 2 - .15, 0, 0]); K.sq(g, sm, [.22, y - .3, R * .9], [.18, .5, .05], .5, [0, 0, .25]); };
    if (k === 'white') {
      // ワオッコ: a matte white ball piece (rubberwood) — the ring-tailed lemur's dark eye patches and ears on it, a tail of white and black balls
      const W_ = fixed(WHc, { rough: .8 }), cy = .9, r = .78; blob(g, W_, [0, cy, 0], r);
      const hs = ell(V3(0, cy, 0), [r, r, r]);
      [-1, 1].forEach(s => { const p = hs(s * .24, .14); blob(g, fixed(0x3a3438, { rough: .6 }), [p.p.x, p.p.y, p.p.z - .03], [.16, .14, .06], [0, 0, s * .3]); });
      [-1, 1].forEach(s => { blob(g, fixed(0x5a5458), [s * .5, cy + .62, -.06], [.14, .16, .08]); });
      blob(g, fixed(INK), [0, cy - .04, r * .99], [.05, .035, .03]);
      for (let i = 0; i < 9; i++) { const a = i / 8; ball(g, .1 - a * .02, i % 2 ? BKc : WHc, [.6 + Math.sin(a * 2.4) * .3, .3 + a * 1.4, -.5 - Math.cos(a * 2.4) * .2], false); }
      [-1, 1].forEach(s => { blob(g, W_, [s * .3, .06, .3], [.15, .07, .2]); blob(g, W_, [s * .78, cy - .2, .1], [.1, .16, .1], [0, 0, s * .5]); });
      eyes = face(g, hs, { er: .085, gap: .24, v: .14, mouth: 'smile', mw: .06, my: .28, by: .12, bx: .12 });
      if (R1) hat(g, 'fnpalm', m.hc || [0x6aa850], L, [0, cy + .76, -.04], .8);
      if (R2) lamba(m.sc || 0xff8a3a, cy - .52, .5);
      head = [1.1, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'node') {
      // ゼブモー: a strong point of the board — an acacia block with the eight burnt grooves meeting at its centre; the zebu's horns, hump and ears
      const AC = acacia('node'), cy = .9, S = [1.24, 1.3, 1.0]; K.sq(g, AC, [0, cy, 0], S, .2);
      const st = K.decal('fnb-star', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#3a1e0e'; x.lineWidth = 8; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(W / 2 - Math.cos(a) * 56, W / 2 - Math.sin(a) * 56); x.lineTo(W / 2 + Math.cos(a) * 56, W / 2 + Math.sin(a) * 56); x.stroke(); } x.fillStyle = '#2a1408'; x.beginPath(); x.arc(W / 2, W / 2, 12, 0, 7); x.fill(); });
      const sp_ = put(g, mesh(new T.PlaneGeometry(.9, .9), st), [0, cy - .18, S[2] / 2 + .004]); noShadow(sp_);
      ball(g, .1, WHc, [0, cy - .18, S[2] / 2 + .06], L);
      blob(g, pl(0xe8e0d8), [0, cy + .72, -.26], [.4, .26, .3]);
      [-1, 1].forEach(s => { put(g, cone(.08, .4, fixed(0xf4ecdc), 12), [s * .44, cy + .82, -.04], [0, 0, -s * .9]); blob(g, pl(0xe8e0d8), [s * .7, cy + .5, -.02], [.18, .07, .1], [0, 0, s * .3]); });
      K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy + .38, S[2] / 2 - .01], [.8, .36, .04], .4);
      const fs = flatF(0, cy + .38, S[2] / 2 + .015);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'none', by: .06, bx: .13 });
      blob(g, pl(0xd8a8a0), [0, cy + .26, S[2] / 2 + .04], [.18, .07, .04]);
      [-1, 1].forEach(s => { blob(g, AC, [s * .3, .07, .3], [.15, .08, .2]); });
      if (R1) hat(g, 'straw', m.hc || [0xd8c080, 0xd83a4a], L, [0, cy + .7, .06], .8, -.08);
      if (R2) { lamba(m.sc || 0xd83a4a, cy - .36, .62); blob(g, goldM(), [0, cy - .7, .55], .07); }
      head = [1.2, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'black') {
      // イタズラメレオン: a matte ebony ball piece that keeps changing colour (green patches creeping over it); chameleon turret eyes, a crest,
      // a curled tail
      const B_ = fixed(BKc, { rough: .8 }), cy = .9, r = .74; blob(g, B_, [0, cy, 0], r);
      const gr = pl(0x6ad070, { rough: .6 }); [[-.4, .3, .5], [.45, -.1, .5], [.1, .55, .4], [-.2, -.35, .6]].forEach(([x0, y0, z0]) => blob(g, gr, [x0, cy + y0, z0], [.2, .16, .08]));
      const hs = ell(V3(0, cy, 0), [r, r, r]);
      [-1, 1].forEach(s => { const p = hs(s * .3, .18); blob(g, gr, [p.p.x, p.p.y, p.p.z - .04], [.17, .17, .13]); });
      [0, 1, 2].forEach(i => put(g, cone(.06, .18, pl(0xff6b9a), 6), [0, cy + .72 - i * .04, -.1 - i * .2], [-.4 - i * .3, 0, 0]));
      for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI * 1.6; blob(g, gr, [.55 + Math.cos(a) * (.3 - i * .015), .4 + Math.sin(a) * (.3 - i * .015), -.5], .07 - i * .003); }
      [-1, 1].forEach(s => { blob(g, gr, [s * .3, .06, .3], [.14, .06, .18]); });
      eyes = face(g, (u, v) => { const p = hs(u, v); p.p.addScaledVector(p.n, .1); return p; }, { er: .07, gap: .3, v: .18, mouth: 'w', mw: .06, my: .34, by: .12, bx: .06 });
      if (R1) hat(g, 'fnpalm', m.hc || [0x6ad070], L, [0, cy + .7, -.04], .76);
      if (R2) { const sm = pl(0xff6b9a); put(g, tor(.5, .08, sm), [0, cy - .5, .02], [Math.PI / 2 - .15, 0, 0]); [0, 1, 2].forEach(i => blob(g, i % 2 ? gr : sm, [.25, cy - .65 - i * .12, .5], [.08, .06, .05])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'approach') {
      // アイアイン: the signpost of the approach capture — an acacia arrow pointing forward, a white ball at its tip; the aye-aye's huge ears,
      // round eyes, and its long thin finger pointing the same way
      const AC = acacia('arrow'), cy = 1.1;
      post(g, AC, [0, 0, 0], [0, cy + .2, 0], .07);
      const ar = new T.Shape(); ar.moveTo(-.6, -.18); ar.lineTo(.3, -.18); ar.lineTo(.3, -.36); ar.lineTo(.7, 0); ar.lineTo(.3, .36); ar.lineTo(.3, .18); ar.lineTo(-.6, .18); ar.closePath();
      const am = put(g, mesh(new T.ExtrudeGeometry(ar, { depth: .12, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), AC), [0, cy - .3, -.06]);
      ball(g, .14, WHc, [.86, cy - .3, 0], L);
      const hc = V3(0, cy + .5, .02), GY = pl(0x5a4a40); blob(g, GY, [0, cy + .5, .02], [.4, .36, .36]);
      [-1, 1].forEach(s => { blob(g, GY, [s * .46, cy + .82, -.04], [.26, .32, .06], [0, 0, -s * .3]); blob(g, pl(0x3a2a24), [s * .46, cy + .82, .0], [.16, .22, .03], [0, 0, -s * .3]); });
      blob(g, pl(0xc8b8a8), [0, cy + .4, .3], [.2, .14, .1]);
      const hs = ell(hc, [.4, .36, .36]);
      [-1, 1].forEach(s => { const p = hs(s * .17, .08); blob(g, fixed(0xffc840), [p.p.x, p.p.y, p.p.z - .005], [.1, .1, .03]).lookAt(p.p.x + p.n.x, p.p.y + p.n.y, p.p.z + p.n.z); });
      eyes = face(g, hs, { er: .065, gap: .17, v: .08, mouth: 'none', by: .06, bx: .14, blush: false });
      held = new T.Group(); post(held, GY, [0, 0, 0], [.3, 0, 0], .035); post(held, GY, [.3, 0, 0], [.7, .04, .1], .012); held.position.set(.32, cy + .14, .28); held.rotation.y = -.2;
      [-1, 1].forEach(s => blob(g, AC, [s * .26, .05, .2], [.16, .05, .16]));
      if (R1) [-1, 1].forEach(s => put(g, tor(.11, .015, fixed(L ? 0xffd65a : 0x2a2233)), [s * .17, cy + .58, .38]));
      if (R1) hat(g, 'mortar', m.hc || [0x2a2233, 0xd83a4a], L, [0, cy + .86, 0], .62, -.1);
      if (R2) { const sc = pl(0xf4ead0, { rough: .8 }); K.sq(g, sc, [-.42, cy - .02, .1], [.34, .6, .03], .3); [-1, 1].forEach(t => put(g, cyl(.04, .04, .42, pl(0x8a5a2a), 10), [-.42, cy - .02 + t * .31, .11], [0, 0, Math.PI / 2])); }
      if (R2) { const rb = pl(0x5a3a7a, { rough: .9 }); K.sq(g, rb, [0, cy - .1, .02], [.5, .5, .4], .5); blob(g, goldM(), [0, cy + .05, .22], .05); }
      head = [1.2, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'chain') {
      // フォッサンン: a line of black balls — the row a single approach or withdrawal takes all at once — as the fossa's sleek long body;
      // its head at the front, a long tail of the same balls
      const B_ = fixed(BKc, { rough: .8 }), FX = pl(0xb07040);
      const at = i => [-.62 + i * .38, .48 + Math.sin(i * .8) * .04, -.05 + i * .06];
      [0, 1, 2, 3].forEach(i => ball(g, .24, BKc, at(i), L));
      put(g, cyl(.02, .02, 1.3, fixed(0xd8402c, { rough: .4 }), 8), [-.04, .48, .04], [0, 0, Math.PI / 2]);
      const hc = V3(.74, .86, .22); blob(g, FX, [.74, .86, .22], [.34, .3, .32]); blob(g, pl(0xf0d8c0), [.78, .78, .48], [.16, .1, .12]); blob(g, fixed(INK), [.8, .82, .6], [.04, .03, .02]);
      [-1, 1].forEach(s => blob(g, FX, [.74 + s * .24, 1.14, .16], [.1, .1, .06]));
      for (let i = 0; i < 6; i++) ball(g, .09 - i * .006, i % 2 ? BKc : 0x6a4a30, [-.8 - Math.sin(i * .5) * .22, .56 + i * .17, -.12 - i * .03], false);
      [[-.55, .1], [-.2, -.1], [.2, .12], [.48, -.08]].forEach(([x0, z0]) => { put(g, cyl(.05, .06, .3, FX, 10), [x0, .15, z0]); });
      const hs = ell(hc, [.34, .3, .32]);
      eyes = face(g, hs, { er: .065, gap: .15, v: .08, mouth: 'none', by: .06, bx: .11 }); brows(g, hs, .15, .18);
      if (R1) hat(g, 'bandana', m.hc || [0x2a2a38], L, [.74, 1.1, .2], .6, -.1);
      if (R2) { const sm = pl(m.sc || 0x2a2a38); put(g, tor(.28, .06, sm), [.54, .78, .16], [Math.PI / 2, .3, 0]); blob(g, sm, [.36, .66, .3], [.08, .16, .05]); }
      if (R2) { const lf = pl(0x4a7a3a, { rough: .9 }); for (let i = 0; i < 4; i++) blob(g, lf, [-.5 + i * .3, .78 - Math.abs(i - 1.5) * .03, -.02], [.2, .05, .26], [0, 0, (i - 1.5) * .12]); }
      head = [1.3, .8, .1]; top = [.9, 1.6, 0, 0];
    } else if (k === 'egg') {
      // エピオルン: a great egg of the elephant bird, cracked open at the front for its face; a stubby bird head with a crest on top, thick legs
      const EG = pl(0xf0e6d0, { rough: .7 }), cy = 1.0;
      blob(g, EG, [0, cy, 0], [.7, .92, .66]);
      const ck = K.decal('fnb-crack', 128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#8a7a60'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(i * W / 10, H / 2 + (i % 2 ? -14 : 14)); x.stroke(); });
      const cm = put(g, mesh(new T.CylinderGeometry(.69, .69, .2, 32, 1, true, -.9, 1.8), ck), [0, cy + .36, 0]); noShadow(cm);
      blob(g, pl(0x8a7a60), [0, cy + .9, -.02], [.3, .24, .28]); put(g, cone(.06, .18, fixed(0x8a8a8a), 10), [0, cy + .88, .3], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(0x6a9a5a), [(i - 1) * .08, cy + 1.14, -.06], [.04, .14, .04], [0, 0, (i - 1) * .4]));
      [-1, 1].forEach(s => { put(g, cyl(.08, .1, .3, pl(0x8a7a60), 10), [s * .24, .15, .1]); blob(g, pl(0x8a7a60), [s * .24, .03, .22], [.14, .04, .16]); });
      K.sq(g, fixed(0xfaf6ec, { rough: .6 }), [0, cy + .06, .62], [.66, .4, .06], .5);
      const fs = flatF(0, cy + .06, .66);
      eyes = face(g, fs, { er: .08, gap: .18, v: .04, mouth: 'open', mw: .06, my: .14, by: .06, bx: .13 }); brows(g, fs, .18, .16);
      if (R1) [0, 1, 2].forEach(i => blob(g, pl([0xd8402c, 0xf0c040, 0x2f8ac8][i]), [(i - 1) * .14, cy + 1.26, -.1], [.04, .2, .04], [0, 0, (i - 1) * .3]));
      if (R2) { const AR = pl(0xb08a5a, { rough: .6 }); [-1, 1].forEach(s => { K.sq(g, AR, [s * .5, cy - .2, .46], [.34, .5, .1], .5, [0, s * .6, s * .15]); put(g, tor(.16, .03, goldM()), [s * .54, cy - .2, .5], [0, s * .6, 0]); }); K.sq(g, AR, [0, cy - .58, .56], [.56, .2, .1], .5, [-.3, 0, 0]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'board' || k === 'akashiamo') {
      const guide = k === 'akashiamo', AC = acacia(guide ? 'g' : 'b');
      if (!guide) {
        // インドリオ (UR): the 5×9 board itself, stood up — the acacia slab with its burnt lines and points and the balls in the starting
        // position (White below, Black above, the middle row alternating); the indri's black-and-white face and round ears on top
        const cy = 1.0, S = [1.9, 1.2, .2]; K.sq(g, AC, [0, cy, 0], S, .15);
        const ln = put(g, mesh(new T.PlaneGeometry(1.72, .98), lines('b', 9, 5, null)), [0, cy, S[2] / 2 + .004]); noShadow(ln);
        for (let c2 = 0; c2 < 9; c2++) for (let r = 0; r < 5; r++) { if (r === 2 && c2 === 4) continue; const col = r < 2 ? BKc : r > 2 ? WHc : ((c2 % 2 === 0) !== (c2 > 4) ? BKc : WHc); ball(g, .065, col, [-.86 + c2 * .215, cy + .45 - r * .225, S[2] / 2 + .05], L); }
        [-1, 1].forEach(a => put(g, cyl(.06, .08, .4, AC, 10), [a * .7, .2, 0]));
        const hc = V3(0, cy + .92, .02), BK = pl(0x2a2a33), WH = pl(0xfbfaf4); blob(g, BK, [0, cy + .92, .02], [.42, .38, .38]); blob(g, WH, [0, cy + .86, .2], [.3, .26, .22]);
        [-1, 1].forEach(s => { blob(g, BK, [s * .4, cy + 1.2, -.02], [.14, .14, .08]); blob(g, WH, [s * .4, cy + 1.2, .03], [.07, .07, .04]); });
        blob(g, fixed(INK), [0, cy + .8, .42], [.06, .04, .03]);
        const hs = ell(V3(0, cy + .86, .2), [.3, .26, .22]);
        eyes = face(g, hs, { er: .07, gap: .13, v: .06, mouth: 'none', by: .06, bx: .1 }); brows(g, hs, .13, .16);
        [-1, 1].forEach(s => blob(g, BK, [s * 1.0, cy + .1, .04], [.1, .2, .1], [0, 0, s * .5]));
        if (R1) hat(g, 'bigcrown', m.hc || [0xffd65a], L, [0, cy + 1.24, .02], .5, -.05);
        if (R2) capeOn(g, pl(m.cape || 0xd83a4a));
        head = [1.4, .9, .1]; top = [0, cy + 1.7, 0, 0];
      } else {
        // アカシアモ, the rules guide: a living acacia board — a flat slab with the burnt 5×9 lines, a few balls on it, balls for hands
        const cy = .36, S = [2.0, .5, 1.3]; K.sq(g, AC, [0, cy, 0], S, .2);
        const ln = put(g, mesh(new T.PlaneGeometry(1.8, 1.0), lines('g', 9, 5, null)), [0, cy + .255, 0], [-Math.PI / 2, 0, 0]); noShadow(ln);
        [[-.6, -.2, 1], [-.2, .2, 2], [.4, 0, 1], [.6, -.3, 2], [0, -.25, 2]].forEach(([x0, z0, w]) => ball(g, .09, w === 1 ? WHc : BKc, [x0, cy + .34, z0], false));
        K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy, S[2] / 2 - .01], [.9, .3, .04], .4);
        const fs = flatF(0, cy, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .08, gap: .26, v: .03, mouth: 'open', mw: .07, my: .13, by: .08, bx: .15 });
        [-1, 1].forEach(s => ball(g, .16, s < 0 ? WHc : BKc, [s * 1.12, .34, .3], false));
        head = [1.2, .8, .1]; top = [0, 1.3, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'board' && k !== 'akashiamo') blob(g, goldM(), k === 'white' || k === 'black' ? [0, .36, .6] : k === 'node' ? [0, .4, .52] : k === 'egg' ? [0, .4, .6] : k === 'chain' ? [.6, .8, .5] : [0, 1.2, .3], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'board' || k === 'chain' ? 1.6 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('fanorona', body);
  // アカシアモ: the rules course's guide (images/atlas/av/akashiamo-1.webp — node tools/boss-render.js --id akashiamo-1)
  AtlasBoss3D.guide('akashiamo', 'fanorona', { body: 'akashiamo', c: [0xc08a4a, 0xefe2c8, 0x2a2220] });
})();
