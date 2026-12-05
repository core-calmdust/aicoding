/* アトラモ（ボス）の体 — パトリ（patolli）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/patolli-spec.md「アトラモ」）。
   §0（史料で確かなことだけ）の範囲で、7体の体はどれもこのゲームの道具・記録そのもの。実在の人名・史料にない属性は付けない：
     bean    マメヒロチュン（Lv.1–3）  投げる黒い豆1粒（白い印の面が顔）、ひよこの冠羽と足。R 小さな麦わら帽、SR 豆4つの首飾り
     mat     ゴザアミピョン（Lv.4–6）  巻いたヤシのござ（ペタテ、黒いゴムの線）、ヤシの葉の耳。R 麦わら帽、SR 織りの帯
     pebble  コイシキッキ（Lv.7–9）    赤と青の小石を積んだ体、猿の耳としっぽ。R バンダナ、SR 小石の首飾り
     codex   キロクジカ（Lv.10–12）    豆の数を書きとめた古い記録の本（革表紙・留め金、Xの盤の挿絵）、鹿の角。R 羽ペン、SR 肩掛け
     hide    カキカキホー（Lv.13–15）  ゴムで描いたX形の盤の絵（なめし皮に黒い線）、フクロウの羽角と目。R めがね、SR 色の帯
     book    フクゲンベア（Lv.16–18）  1960年の復元の本（カバー付きの現代の本、Xの盤の図）、熊の耳。R 帽子、SR スカーフ
     xboard  マクイルショチトル（Lv.19–20, UR）X形の盤そのもの（4本の腕が手足、真ん中が顔）、羽と花の冠（遊びの神）。UR 金とトルコ石
   案内役 petaten（ペタテン）：生きたござの盤（平たいペタテ、上にゴムで描いたX、豆5つ、豆の手）。 */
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
  const TQ = 0x12a4b8, RD = 0xd8452c;
  // the X-shaped track: four arms of 2×(n) squares round a centre — drawn on a canvas (line colour, field colour or null)
  const xTrack = (key, line, field, n = 6) => K.decal('ptb-' + key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); if (field) { x.fillStyle = field; x.fillRect(0, 0, W, W); }
    x.strokeStyle = line; x.lineWidth = 4; const c = W / 2, s = W / (2 * n + 3);
    for (let a = 0; a < 4; a++) { x.save(); x.translate(c, c); x.rotate(a * Math.PI / 2 + Math.PI / 4); for (let i = 1; i <= n; i++) for (let j = -1; j <= 0; j++) x.strokeRect(j * s, i * s, s, s); x.restore(); }
    x.strokeRect(c - s, c - s, s * 2, s * 2); x.fillStyle = line; [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([u, v]) => { x.beginPath(); x.arc(c + u * s * n * .72, c + v * s * n * .72, s * .3, 0, 7); x.fill(); }); });
  // a petate weave (palm strips) as a texture
  const weave = (key, base, dark) => M({ map: K.X.canvasTex('ptb-wv-' + key, 128, 128, (x, W) => { x.fillStyle = base; x.fillRect(0, 0, W, W); x.fillStyle = dark; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16); x.strokeStyle = 'rgba(80,50,20,.3)'; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, W); x.stroke(); x.beginPath(); x.moveTo(0, i * 16); x.lineTo(W, i * 16); x.stroke(); } }), roughness: .9 });
  const bean = (g, s, p, rot, L) => { const b = blob(g, fixed(0x1b1410, { rough: .35 }), p, [s * 1.3, s * .8, s], rot); const d = blob(g, fixed(0xfaf4ea, { rough: .5 }), [p[0], p[1] + s * .78, p[2]], [s * .3, s * .06, s * .3]); noShadow(d); return b; };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'bean') {
      // マメヒロチュン: one black bean of the throw, standing on end, its white mark (the scoring face) grown into the face; a chick's crest and feet
      const BN = fixed(0x1b1410, { rough: .35 }), cy = .82; blob(g, BN, [0, cy, 0], [.86, .62, .56], [0, 0, .08]); [-1, 1].forEach(s => blob(g, BN, [s * .5, cy + .08, -.02], [.42, .5, .5]));
      blob(g, fixed(0x8a7a6a, { rough: .5 }), [0, cy - .5, .28], [.18, .04, .06]);
      const wp = blob(g, fixed(0xfaf4ea, { rough: .5 }), [0, cy + .1, .44], [.42, .4, .14]);
      const ff = ell(V3(0, cy + .1, .44), [.42, .4, .14]);
      eyes = face(g, ff, { er: .08, gap: .16, v: .04, mouth: 'none', by: .08, bx: .12 });
      put(g, cone(.06, .16, pl(0xe9902a), 12), [0, cy + .06, .6], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(0xc9a46a), [(i - 1) * .08, cy + .72, -.02], [.04, .14, .04], [0, 0, (i - 1) * .5]));
      [-1, 1].forEach(s => { blob(g, pl(0xe9902a), [s * .22, .06, .22], [.12, .05, .16]); blob(g, BN, [s * .9, cy - .1, .05], [.08, .16, .1], [0, 0, s * .5]); });
      if (R1) hat(g, 'straw', m.hc || [0xd8bd7c, RD], L, [0, cy + .64, -.02], .62, -.15);
      if (R2) { put(g, tor(.4, .025, pl(0x8a5a30)), [0, cy - .3, .02], [Math.PI / 2 - .2, 0, 0]); [-.6, -.2, .2, .6].forEach(a => bean(g, .06, [Math.sin(a) * .42, cy - .36, Math.cos(a) * .38 + .14], [0, a, 0], L)); }
      head = [1.1, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'mat') {
      // ゴザアミピョン: a rolled-up petate — the woven palm mat standing as a roll, a band of black rubber lines showing; palm-leaf ears
      const WV = weave('mat', '#d8bd7c', '#c6a865'), cy = 1.0;
      put(g, cyl(.56, .56, 1.7, WV, 40), [0, cy, 0]); blob(g, pl(0xb89858), [0, cy + .85, 0], [.56, .04, .56]); put(g, tor(.36, .04, pl(0x8a6a3a)), [0, cy + .86, 0], [Math.PI / 2, 0, 0]);
      const lines = put(g, mesh(new T.CylinderGeometry(.565, .565, .5, 40, 1, true, -.8, 1.6), xTrack('mat', '#1b120d', null, 4)), [0, cy - .45, 0]); noShadow(lines);
      put(g, mesh(new T.PlaneGeometry(.56, .7), WV), [.3, cy - .3, .5], [0, .5, 0]);
      [-1, 1].forEach(s => { const e = put(g, cone(.09, .7, pl(0x6a9a3a), 8), [s * .22, cy + 1.2, -.04], [0, 0, -s * .2], [1, 1, .4]); });
      [-1, 1].forEach(s => { blob(g, pl(0xe8d8b8), [s * .6, cy - .1, .08], [.09, .18, .09], [0, 0, s * .5]); blob(g, pl(0xe8d8b8), [s * .24, .06, .34], [.14, .07, .2]); });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .57))); return { p: V3(Math.sin(a) * .57, cy + .32 + v, Math.cos(a) * .57), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy + .32, .54], [.66, .42, .06], .5);
      eyes = face(g, (u, v) => ({ p: V3(u, cy + .32 + v, .58), n: V3(0, 0, 1) }), { er: .08, gap: .17, v: .02, mouth: 'w', mw: .06, by: .08, bx: .12 });
      if (R1) hat(g, 'straw', m.hc || [0xd8bd7c, 0x1b120d], L, [0, cy + .9, -.02], .8, -.08);
      if (R2) { [RD, TQ, 0xf0c040].forEach((col, i) => put(g, cyl(.575, .575, .07, L && i === 1 ? goldM() : pl(col, { rough: .9 }), 40), [0, cy + .02 - i * .07, 0])); }
      head = [1.1, .8, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'pebble') {
      // コイシキッキ: the red and blue pebbles of the two players piled into a body — a big blue pebble, a red one for the head, small ones for
      // hands and feet; monkey ears and a curling tail of pebbles
      const BL = fixed(0x2f6fb8, { rough: .5 }), RE = fixed(0xc8402c, { rough: .5 });
      blob(g, BL, [0, .68, 0], [.6, .56, .52], [0, .3, .1]); const hc = V3(0, 1.48, .02); blob(g, RE, [0, 1.48, .02], [.52, .44, .46], [0, -.2, 0]);
      [-1, 1].forEach(s => { blob(g, s < 0 ? RE : BL, [s * .64, .78, .1], [.16, .14, .14]); blob(g, s < 0 ? BL : RE, [s * .26, .1, .2], [.18, .1, .16]); blob(g, BL, [s * .5, 1.54, -.02], [.16, .16, .08]); blob(g, fixed(0xf4e2c4), [s * .5, 1.54, .03], [.09, .09, .04]); });
      blob(g, fixed(0xf4e2c4, { rough: .6 }), [0, 1.38, .3], [.34, .26, .2]);
      [0, 1, 2, 3, 4].forEach(i => blob(g, i % 2 ? RE : BL, [.5 + Math.sin(i * .9) * .25, .3 + i * .17, -.42 - Math.cos(i * .9) * .12], [.08, .08, .08]));
      const fs = ell(V3(0, 1.38, .3), [.34, .26, .2]);
      eyes = face(g, ell(hc, [.52, .44, .46]), { er: .08, gap: .18, v: .1, mouth: 'none', by: .06, bx: .13, blush: false });
      blob(g, fixed(INK), [0, 1.36, .5], [.04, .03, .02]); put(g, tor(.06, .012, fixed(INK), Math.PI), [0, 1.3, .49], [0, 0, Math.PI]);
      if (R1) hat(g, 'bandana', m.hc || [0xc8402c], L, [0, 1.84, -.02], .8, -.1);
      if (R2) { put(g, tor(.42, .025, pl(0x8a5a30)), [0, 1.08, .02], [Math.PI / 2 - .2, 0, 0]); [-.7, -.35, 0, .35, .7].forEach((a, i) => blob(g, i % 2 ? (fixed(0x46c8a0, { rough: .3 })) : RE, [Math.sin(a) * .44, 1.02 - Math.abs(a) * .06, Math.cos(a) * .4 + .04], .06)); }
      head = [1.1, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'codex' || k === 'book') {
      // キロクジカ: an old book of the record (leather boards, a clasp, the page with an X board and the count of beans);
      // フクゲンベア: the 1960 book of the reconstruction (a modern book in its jacket, the diagram of the track)
      const old = k === 'codex', cv = pl(old ? 0x7a4a2a : 0x2a4a8a, { rough: old ? .8 : .5 }), cy = 1.05, S = [1.2, 1.56, .3];
      K.sq(g, cv, [0, cy, 0], S, .15);
      const pg = put(g, mesh(new T.PlaneGeometry(1.0, 1.36), K.decal('ptb-pg' + (old ? 'o' : 'n'), 200, 272, (x, W, H) => { x.fillStyle = old ? '#efe0b8' : '#fbfaf4'; x.fillRect(0, 0, W, H);
        x.fillStyle = old ? '#5a3a20' : '#2a2a38'; if (old) { for (let i = 0; i < 5; i++) x.fillRect(16, 150 + i * 20, W - 32 - (i % 2) * 30, 5); [0, 1, 2, 3].forEach(i => { x.beginPath(); x.ellipse(40 + i * 40, 250, 9, 6, 0, 0, 7); x.fill(); }); }
        else { x.font = 'bold 22px serif'; x.textAlign = 'center'; x.fillText('1960', W / 2, 260); for (let i = 0; i < 3; i++) x.fillRect(30, 205 + i * 12, W - 60, 4); } })), [0, cy, S[2] / 2 + .005]); noShadow(pg);
      const xt = put(g, mesh(new T.PlaneGeometry(.62, .62), xTrack(old ? 'cdx' : 'bk', old ? '#7a1e10' : '#2a4a8a', null, 5)), [0, cy - .1, S[2] / 2 + .01]); noShadow(xt);
      if (old) { put(g, mesh(new T.BoxGeometry(.12, .3, .36), fixed(0xc8a040, { rough: .3 })), [.62, cy, 0]); } else { K.sq(g, pl(0xf0c040), [0, cy - .6, S[2] / 2 + .012], [1.0, .14, .02], .3); }
      const fs = flatF(0, cy + .46, S[2] / 2 + .015);
      K.sq(g, fixed(old ? 0xf4e8c8 : 0xffffff, { rough: .6 }), [0, cy + .46, S[2] / 2 + .005], [.8, .38, .02], .4);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'smile', mw: .07, my: .12, by: .08, bx: .14 });
      if (old) { [-1, 1].forEach(s => { post(g, pl(0xc89a64), [s * .3, cy + .78, -.05], [s * .55, cy + 1.3, -.1], .04); post(g, pl(0xc89a64), [s * .45, cy + 1.05, -.08], [s * .25, cy + 1.32, -.1], .03); put(g, cone(.1, .24, pl(0xc89a64), 8), [s * .62, cy + .8, -.02], [0, 0, -s * 1.1], [1, 1, .5]); }); }
      else { [-1, 1].forEach(s => { blob(g, pl(0x9a7a5a), [s * .5, cy + .84, -.02], [.17, .17, .1]); blob(g, pl(0xf6e6cc), [s * .5, cy + .84, .04], [.09, .09, .04]); }); [-1, 1].forEach(s => put(g, tor(.12, .018, fixed(0x2a2233)), [s * .2, cy + .48, S[2] / 2 + .03])); }
      const lm = old ? pl(0xc89a64) : pl(0x9a7a5a);
      [-1, 1].forEach(s => { blob(g, lm, [s * .7, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, lm, [s * .26, .08, .2], [.16, .08, .2]); post(g, lm, [s * .26, .1, .1], [s * .26, cy - .7, 0]); });
      if (R1) { if (old) { held = new T.Group(); blob(held, fixed(0xfaf6ee), [0, .25, 0], [.05, .3, .03], [0, 0, -.2]); put(held, cyl(.012, .006, .3, fixed(0x5a4030), 6), [.04, -.08, 0]); held.position.set(-.82, 1.0, .3); } else hat(g, 'cap', m.hc || [0x5a4a3a], L, [0, cy + .82, -.02], .8, -.08); }
      if (R2) { const sm = pl(old ? 0x6a5a4a : (m.sc || TQ), { rough: .9 }); K.sq(g, sm, [.3, cy + .1, S[2] / 2 + .04], [.26, 1.3, .06], .5, [0, 0, -.35]); }
      head = [1.2, .7, .1]; top = [0, cy + (old ? 1.4 : 1.1), 0, 0];
    } else if (k === 'hide') {
      // カキカキホー: the board drawn in rubber — a tanned hide with the X track in black lines, standing; owl tufts and big round eyes on it
      const HD = pl(0xd8b48a, { rough: .9 }), cy = 1.05;
      const sh = new T.Shape(); [[-.6, -.8], [-.2, -.72], [0, -.86], [.2, -.72], [.6, -.8], [.66, -.3], [.74, .1], [.62, .5], [.68, .82], [.3, .76], [0, .86], [-.3, .76], [-.68, .82], [-.62, .5], [-.74, .1], [-.66, -.3]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
      put(g, mesh(new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), HD), [0, cy, -.05]);
      const xt = put(g, mesh(new T.PlaneGeometry(1.1, 1.1), xTrack('hide', '#1b120d', null, 6)), [0, cy - .12, .09]); noShadow(xt);
      [-1, 1].forEach(s => put(g, cone(.1, .3, HD, 4), [s * .52, cy + .94, 0], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      const fs = flatF(0, cy + .5, .1);
      [-1, 1].forEach(s => { put(g, cyl(.15, .15, .02, fixed(0xf4ead8), 24), [s * .2, cy + .5, .095], [Math.PI / 2, 0, 0]); });
      eyes = face(g, fs, { er: .09, gap: .2, v: 0, mouth: 'none', by: .1, bx: .14 });
      put(g, cone(.05, .12, fixed(0xe9902a), 8), [0, cy + .38, .14], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => { blob(g, HD, [s * .78, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, pl(0xe9902a), [s * .24, .06, .2], [.12, .05, .16]); post(g, pl(0x7a6a5a), [s * .24, .1, .1], [s * .24, cy - .82, 0]); });
      if (R1) [-1, 1].forEach(s => put(g, tor(.16, .02, fixed(L ? 0xffd65a : 0x2a2233)), [s * .2, cy + .5, .12]));
      if (R2) { [RD, TQ, 0xf0c040].forEach((col, i) => K.sq(g, L && i === 1 ? goldM() : pl(col, { rough: .9 }), [0, cy - .72 + i * .08, .12], [1.2, .07, .05], .4)); }
      head = [1.2, .7, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'xboard' || k === 'petaten') {
      if (k === 'xboard') {
        // マクイルショチトル (UR): the X-shaped board itself standing up — four arms of squares for its arms and legs, the centre for the face;
        // a crown of feathers and flowers (the god of games); SSR / UR gold and turquoise
        const MB = pl(0xd8bd7c, { rough: .9 }), LN = fixed(0x1b120d), cy = 1.2;
        K.sq(g, MB, [0, cy, 0], [.84, .84, .2], .3);
        const armG = (ang, len, lift) => { const a = new T.Group(); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { K.sq(a, i === 4 ? (pl(RD)) : MB, [(j - .5) * .17, .5 + i * .17, 0], [.16, .16, .14], .4); } a.position.set(0, cy, 0); a.rotation.z = ang; g.add(a); return a; };
        [Math.PI * .75, -Math.PI * .75].forEach(a => armG(a)); [Math.PI * .25, -Math.PI * .25].forEach(a => armG(a));
        const fs = flatF(0, cy, .105);
        K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy, .09], [.62, .62, .04], .4);
        eyes = face(g, fs, { er: .08, gap: .17, v: .05, mouth: 'smile', mw: .06, my: .14, by: .08, bx: .12 }); brows(g, fs, .17, .2);
        const FT = [TQ, 0x2f9a5a, RD, 0xf0c040, TQ, 0x2f9a5a, RD];
        FT.forEach((col, i) => { const a = (i - 3) * .28; blob(g, L ? (i % 2 ? goldM() : gemM(TQ)) : pl(col), [Math.sin(a) * .5, cy + .74 + Math.cos(a) * .3, -.08], [.06, .3, .03], [0, 0, -a]); });
        [-.3, 0, .3].forEach((x0, i) => { blob(g, pl([0xff8fb0, 0xffd65a, 0xff8fb0][i]), [x0, cy + .5, .08], .08); });
        if (R1) { put(g, tor(.36, .05, pl(TQ)), [0, cy + .5, -.02], [Math.PI / 2, 0, 0]); }
        if (R2) capeOn(g, pl(m.cape || RD));
        if (L) [0, 1, 2, 3, 4].forEach(i => blob(g, gemM(TQ), [(i - 2) * .14, cy - .38, .14], .045));
        head = [1.3, .9, .1]; top = [0, cy + 1.3, 0, 0];
      } else {
        // ペタテン, the rules guide: a living petate — a flat woven mat cushion with the X drawn in black rubber on top, five beans on it, beans for hands
        const WV = weave('guide', '#d8bd7c', '#c6a865'), cy = .36, S = [1.8, .5, 1.6];
        K.sq(g, WV, [0, cy, 0], S, .25);
        const xt = put(g, mesh(new T.PlaneGeometry(1.4, 1.4), xTrack('guide', '#1b120d', null, 6)), [0, cy + .26, 0], [-Math.PI / 2, 0, 0]); noShadow(xt);
        [[-.3, .1], [.1, -.2], [.32, .2], [-.05, .35], [.4, -.3]].forEach(([x0, z0], i) => bean(g, .07, [x0, cy + .3, z0], [0, i, 0], false));
        K.sq(g, fixed(0xf4e8cc, { rough: .7 }), [0, cy + .02, S[2] / 2 - .01], [.9, .34, .04], .4);
        const fs = flatF(0, cy + .02, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .085, gap: .26, v: .03, mouth: 'open', mw: .07, my: .14, by: .08, bx: .15 });
        [-1, 1].forEach(s => bean(g, .14, [s * 1.0, .3, .4], [0, 0, s * .6], false));
        head = [1.2, .8, .1]; top = [0, 1.4, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'xboard' && k !== 'petaten') blob(g, goldM(), k === 'bean' ? [0, .5, .5] : k === 'mat' ? [0, .5, .6] : k === 'pebble' ? [0, .7, .52] : [0, .3, .25], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'xboard' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('patolli', body);
  // ペタテン: the rules course's guide (images/atlas/av/petaten-1.webp — node tools/boss-render.js --id petaten-1)
  AtlasBoss3D.guide('petaten', 'patolli', { body: 'petaten', c: [0xd8bd7c, 0x1b120d, 0xd8452c] });
})();
