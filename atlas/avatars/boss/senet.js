/* アトラモ（ボス）の体 — セネト（senet）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/senet-spec.md「アトラモ」）。
   7体の体はどれもセネトの道具・盤・それを伝える物そのもの（盤は3×10、駒は糸巻きと円錐、投げ棒4本。atlas/models/senet.js）：
     cone    ナイニャン（Lv.1–3）     円錐の駒（青いファイアンス）、猫の耳としっぽ。R ハスの花、SR ビーズの襟
     spool   ナイポタ（Lv.4–6）       糸巻きの駒（青いファイアンス、ハスの絵）、カバの耳と鼻。R パピルスの冠、SR 襟
     sticks  トトキ（Lv.7–9）         4本の投げ棒（片面が白・片面が黒）を束ねた体、トキの頭とくちばし（トト神）。R 書記のパレット、SR 襟と腰布
     panel   ネフェルタニャ（Lv.10–12）王妃がセネトを遊ぶ姿の壁画の板（漆喰に彩色）、黒猫の耳。R ハゲワシの冠、SR 宝石の襟
     water   アヌビッカル（Lv.13–15） 27番「水の家」のマス（象牙のマスに青いジグザグの水）、ジャッカルの耳と鼻。R 頭巾、SR 金の襟とからざお
     board   セベクロコ（Lv.16–18）   背中が3×10の盤になったワニ（マスがうろこ、26番「美の家」の印）、セベク神。R 太陽円盤の冠、SR 襟
     box     ツタンクス（Lv.19–20, UR）ツタンカーメンのセネト箱そのもの（黒檀に金の縁、象牙のマス、引き出し、獅子の脚）、ネメス頭巾の獅子の顔。UR 金と星
   案内役 senetta（セネッタ）：生きたセネトの盤（3×10の象牙と黒檀のマスの平たい台、上に駒、投げ棒の手）。 */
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
  const cylS = (cy, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(Math.sin(a) * r, cy + v, Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const FAI = 0x2f8ac8, GOLD = () => goldM(), EB = 0x1b110b, IVc = 0xf0e4c8;
  // a broad beaded collar (wesekh) on the front: rows of colours in a half ring
  const collar = (g, y, R, L, z = .1) => { [[0x2f8ac8, 0], [0xd8402c, 1], [0x2fa060, 2], [0xf0c040, 3]].forEach(([col, i]) => { const m = L && i === 3 ? goldM() : pl(col, { rough: .6 }); put(g, tor(R + i * .06, .035, m, Math.PI), [0, y - i * .015, z], [Math.PI / 2 - .25, 0, Math.PI]); }); };
  // the 3×10 board picture (ivory and ebony squares, hieroglyph marks on 15 and 26–30); along x
  const boardTex = (key, gold) => K.decal('snb-' + key, 400, 120, (x, W, H) => { const s = W / 10; x.fillStyle = gold ? '#c8962a' : '#1b110b'; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) { x.fillStyle = gold ? '#fff2c8' : '#efe2c0'; x.fillRect(c * s + 2, r * (H / 3) + 2, s - 4, H / 3 - 4); }
    x.fillStyle = '#2a477a'; x.strokeStyle = '#2a477a'; x.lineWidth = 3; const cell = (c, r) => [c * s + s / 2, r * (H / 3) + H / 6];
    [[5, 1, 'ankh'], [5, 2, 'nfr'], [6, 2, 'water'], [7, 2, 'iii'], [8, 2, 'ii'], [9, 2, 'i']].forEach(([c, r, k]) => { const [u, v] = cell(9 - c + (r === 1 ? 0 : 0), r);
      if (k === 'water') { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(u - 14 + i * 5.6, v + (i % 2 ? -5 : 5)); x.stroke(); }
      else if (k === 'nfr') { x.beginPath(); x.arc(u, v + 4, 7, 0, 7); x.stroke(); x.beginPath(); x.moveTo(u, v - 3); x.lineTo(u, v - 14); x.stroke(); }
      else if (k === 'ankh') { x.beginPath(); x.ellipse(u, v - 7, 5, 6, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(u, v - 1); x.lineTo(u, v + 13); x.moveTo(u - 8, v + 1); x.lineTo(u + 8, v + 1); x.stroke(); }
      else { const n = k.length; for (let i = 0; i < n; i++) x.fillRect(u - 3 * n + i * 6, v - 9, 3, 18); } }); });
  // a throwing stick (flat, one face light with bands, the other dark), l long
  const stick = (m1, m2, l = 1.1) => { const g = new T.Group(); K.sq(g, m1, [0, 0, .015], [.14, l, .03], .3); K.sq(g, m2, [0, 0, -.015], [.14, l, .03], .3); [-.3, 0, .3].forEach(y => blob(g, fixed(0xd8402c), [0, y * l, .032], [.06, .015, .004])); return g; };
  // ゲーム専用の帽子：ハスの花・ハゲワシの冠・太陽円盤
  HATS.snlotus = (g, c, L) => { const m = pl(c[0] || 0x6ab0e8); for (let i = 0; i < 7; i++) { const a = (i - 3) * .32; blob(g, m, [Math.sin(a) * .18, .22 + Math.cos(a) * .08, -.02], [.07, .22, .04], [0, 0, -a]); } blob(g, pl(0xf0c040), [0, .12, .02], .06); };
  HATS.snvulture = (g, c, L) => { const m = pl(c[0] || 0x2f8ac8), w = goldM(); blob(g, m, [0, .1, -.04], [.6, .3, .6]); [-1, 1].forEach(s => blob(g, w, [s * .44, -.08, .2], [.14, .34, .06], [0, s * .3, s * .1])); blob(g, w, [0, .3, .52], [.06, .1, .06]); };
  HATS.snsun = (g, c, L) => { const m = pl(0xd8402c, { rough: .4 }); put(g, cyl(.32, .32, .06, m, 32), [0, .44, -.06], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => put(g, cone(.06, .5, goldM(), 12), [s * .18, .2, -.08], [0, 0, -s * .2])); blob(g, goldM(), [0, .16, .3], [.05, .14, .04]); };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'cone') {
      // ナイニャン: the cone piece in blue faience, a ball on top for the head, a black ring at the foot; a cat's ears and tail
      const F = fixed(FAI, { rough: .3, rim: .25 }), BK = fixed(0x1b1a24, { rough: .4 });
      put(g, cone(.62, 1.3, F, 40), [0, .75, 0]); put(g, cyl(.64, .66, .12, BK, 40), [0, .06, 0]); put(g, tor(.5, .03, BK), [0, .55, 0], [Math.PI / 2, 0, 0]);
      const hc = V3(0, 1.52, .02), r = .46; blob(g, F, [0, 1.52, .02], [r, r * .92, r]);
      [-1, 1].forEach(s => { put(g, cone(.14, .28, F, 4), [s * .3, 1.92, -.02], [0, Math.PI / 4, -s * .35], [1, 1, .5]); put(g, cone(.07, .15, pl(0xffc8d0), 4), [s * .3, 1.9, .02], [0, Math.PI / 4, -s * .35], [1, 1, .4]); });
      [0, 1, 2, 3].forEach(i => blob(g, F, [.55 + i * .08, .3 + i * .18, -.32], [.07, .09, .07]));
      const hs = ell(hc, [r, r * .92, r]);
      eyes = face(g, hs, { er: .085, gap: .18, v: .04, mouth: 'w', mw: .06, by: .1, bx: .12 });
      if (R1) hat(g, 'snlotus', m.hc || [0x6ab0e8], L, [0, 1.92, .04], .9, -.1);
      if (R2) collar(g, 1.1, .32, L);
      head = [1.1, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'spool') {
      // ナイポタ: the spool piece (a reel: flared top and foot, slim waist) in blue faience with lotus drawn on it; hippo ears and nostrils
      const F = fixed(FAI, { rough: .3, rim: .25 }), BK = fixed(0x1b1a24, { rough: .4 });
      put(g, cyl(.6, .34, .6, F, 40), [0, .3, 0]); put(g, cyl(.34, .62, .7, F, 40), [0, .95, 0]); put(g, cyl(.62, .62, .08, F, 40), [0, 1.34, 0]);
      const lt = K.decal('snb-lotus', 128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#141a3a'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { const u = 16 + i * 32; x.beginPath(); x.moveTo(u, H - 8); x.quadraticCurveTo(u - 10, H / 2, u, 10); x.quadraticCurveTo(u + 10, H / 2, u, H - 8); x.stroke(); } });
      const lw = put(g, mesh(new T.CylinderGeometry(.47, .47, .2, 32, 1, true, -1, 2), lt), [0, .62, 0]); noShadow(lw);
      blob(g, F, [0, 1.6, 0], [.5, .34, .42]); const hc = V3(0, 1.6, 0);
      [-1, 1].forEach(s => { blob(g, F, [s * .32, 1.92, -.06], [.08, .07, .05]); blob(g, BK, [s * .1, 1.72, .38], [.04, .03, .02]); });
      [-1, 1].forEach(s => { blob(g, F, [s * .7, .9, .06], [.09, .16, .09], [0, 0, s * .5]); });
      const hs = ell(hc, [.5, .34, .42]);
      eyes = face(g, hs, { er: .07, gap: .2, v: .14, mouth: 'smile', mw: .07, my: .2, by: .06, bx: .12 });
      if (R1) { const pm = pl(0x6aa850); [-.2, 0, .2].forEach((x0, i) => { put(g, cyl(.015, .015, .4, pm, 6), [x0, 2.05, -.04], [0, 0, -x0]); blob(g, pm, [x0 * 1.6, 2.28, -.04], [.08, .1, .04]); }); }
      if (R2) collar(g, 1.28, .5, L, .04);
      head = [1.1, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'sticks') {
      // トトキ: the four throwing sticks bound together into a body (light faces and dark), two more for legs; an ibis head with its
      // long curved beak on a neck — Thoth, god of writing
      const W_ = fixed(0xf2e6c8, { rough: .5 }), D_ = fixed(0x3a2418, { rough: .5 });
      [-.22, -.07, .08, .23].forEach((x0, i) => { const s = stick(i % 2 ? D_ : W_, i % 2 ? W_ : D_, 1.2); s.position.set(x0, 1.0, .05 - Math.abs(x0) * .3); s.rotation.set(0, (i - 1.5) * .25, (i - 1.5) * .06); g.add(s); });
      put(g, tor(.3, .04, pl(0xd8402c)), [0, .8, .02], [Math.PI / 2, 0, 0]); put(g, tor(.3, .04, pl(0xd8402c)), [0, 1.3, .02], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { const lg = stick(W_, D_, .5); lg.position.set(s * .14, .24, 0); lg.rotation.z = s * .1; g.add(lg); blob(g, D_, [s * .16, .02, .1], [.1, .03, .14]); });
      put(g, cyl(.06, .08, .4, pl(0xfbfaf4), 12), [0, 1.78, 0], [.2, 0, 0]);
      const hc = V3(0, 2.05, .04); blob(g, pl(0xfbfaf4, { rough: .6 }), [0, 2.05, .04], [.32, .3, .32]); blob(g, fixed(0x1b1a24, { rough: .5 }), [0, 2.0, .24], [.14, .14, .12]);
      const bk = new T.Group(); put(bk, cyl(.05, .012, .7, fixed(0x1b1a24), 10), [0, -.35, 0]); bk.position.set(0, 1.98, .34); bk.rotation.x = -1.9; g.add(bk);
      const hs = ell(hc, [.32, .3, .32]);
      eyes = face(g, hs, { er: .065, gap: .15, v: .1, mouth: 'none', by: .06, bx: .1 });
      if (R1) { held = new T.Group(); K.sq(held, pl(0xd8c8a0), [0, 0, 0], [.16, .5, .04], .3); [[-.03, .18, 0x1b1a24], [.03, .18, 0xd8402c]].forEach(([x0, y0, col]) => blob(held, fixed(col), [x0, y0, .025], [.02, .02, .006])); held.position.set(-.55, 1.0, .3); held.rotation.z = .3; }
      if (R2) { collar(g, 1.62, .24, L); K.sq(g, pl(0xfbfaf4, { rough: .9 }), [0, .62, .14], [.6, .3, .1], .4); }
      head = [1.0, .8, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'panel') {
      // ネフェルタニャ: a panel of the tomb painting where the queen plays senet (painted plaster in a frame), a black cat's ears; the face on top
      const FR = pl(0x8a6a48, { rough: .7 }), cy = 1.08, S = [1.2, 1.6, .16];
      K.sq(g, FR, [0, cy, 0], S, .12);
      const pt = put(g, mesh(new T.PlaneGeometry(1.04, .9), K.decal('snb-nefer', 208, 180, (x, W, H) => { x.fillStyle = '#f4e8cc'; x.fillRect(0, 0, W, H);
        x.fillStyle = '#c8783a'; x.beginPath(); x.ellipse(70, 60, 16, 20, 0, 0, 7); x.fill(); x.fillStyle = '#141414'; x.fillRect(52, 40, 34, 26);
        x.fillStyle = '#fbfaf4'; x.beginPath(); x.moveTo(50, 80); x.lineTo(92, 80); x.lineTo(100, 160); x.lineTo(44, 160); x.closePath(); x.fill(); x.strokeStyle = '#c8783a'; x.lineWidth = 6; x.beginPath(); x.moveTo(90, 100); x.lineTo(126, 104); x.stroke();
        x.fillStyle = '#3a2418'; x.fillRect(118, 104, 70, 14); x.fillStyle = '#efe2c0'; for (let i = 0; i < 5; i++) x.fillRect(122 + i * 13, 106, 10, 10); x.fillStyle = '#2f8ac8'; [126, 152, 178].forEach(u => { x.beginPath(); x.moveTo(u, 102); x.lineTo(u - 4, 92); x.lineTo(u + 4, 92); x.fill(); });
        x.fillStyle = '#1b3a6a'; x.font = 'bold 20px serif'; x.fillText('𓋹 𓂀', 130, 40); })), [0, cy - .28, S[2] / 2 + .005]); noShadow(pt);
      K.sq(g, fixed(0x2a2830, { rough: .5 }), [0, cy + .5, S[2] / 2 - .02], [.86, .44, .06], .4);
      [-1, 1].forEach(s => { put(g, cone(.16, .32, fixed(0x2a2830, { rough: .5 }), 4), [s * .42, cy + .92, 0], [0, Math.PI / 4, -s * .3], [1, 1, .5]); put(g, cone(.08, .18, pl(0xffc8d0), 4), [s * .42, cy + .9, .04], [0, Math.PI / 4, -s * .3], [1, 1, .4]); });
      const fs = flatF(0, cy + .5, S[2] / 2 + .015);
      [-1, 1].forEach(s => { const e = put(g, mesh(new T.CircleGeometry(.09, 20), fixed(0xf0d040)), [s * .17, cy + .52, S[2] / 2 + .012]); });
      eyes = face(g, fs, { er: .07, gap: .17, v: .02, mouth: 'w', mw: .05, by: .06, bx: .12 });
      [-1, 1].forEach(s => { blob(g, FR, [s * .7, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, fixed(0x2a2830), [s * .26, .08, .2], [.14, .07, .2]); post(g, fixed(0x2a2830), [s * .26, .1, .1], [s * .26, cy - .74, 0]); });
      if (R1) hat(g, 'snvulture', m.hc || [0x2f8ac8], L, [0, cy + .82, -.02], .74, -.05);
      if (R2) collar(g, cy - .08, .42, L, S[2] / 2 + .02);
      head = [1.2, .8, .1]; top = [0, cy + 1.3, 0, 0];
    } else if (k === 'water') {
      // アヌビッカル: square 27, the "house of water" — an ivory square block with the blue zigzag of water on its face, a black jackal's
      // head and ears rising from its top
      const IV = fixed(IVc, { rough: .45 }), cy = .72, S = 1.2;
      K.sq(g, IV, [0, cy, 0], [S, S, S * .8], .2); K.sq(g, fixed(EB, { rough: .35 }), [0, cy, 0], [S * 1.04, S * 1.04, S * .72], .2);
      const wv = K.decal('snb-water', 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.strokeStyle = '#2a5aa8'; x.lineWidth = 7; for (let r = 0; r < 3; r++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(10 + i * 13.5, 34 + r * 30 + (i % 2 ? -9 : 9)); x.stroke(); } });
      const wp = put(g, mesh(new T.PlaneGeometry(.9, .9), wv), [0, cy - .04, S * .4 + .004]); noShadow(wp);
      const BJ = fixed(0x26242a, { rough: .4 }), hc = V3(0, 1.66, .02); blob(g, BJ, [0, 1.66, .02], [.42, .36, .38]); blob(g, BJ, [0, 1.58, .36], [.16, .12, .22]); blob(g, fixed(INK), [0, 1.62, .58], [.04, .03, .03]);
      [-1, 1].forEach(s => { put(g, cone(.1, .44, BJ, 4), [s * .2, 2.1, -.06], [0, Math.PI / 4, -s * .1], [1, 1, .55]); });
      [-1, 1].forEach(s => { blob(g, BJ, [s * .72, cy, .06], [.1, .2, .1], [0, 0, s * .5]); blob(g, BJ, [s * .3, .06, .2], [.14, .07, .2]); });
      const hs = ell(hc, [.42, .36, .38]);
      [-1, 1].forEach(s => { const p = hs(s * .16, .06); blob(g, fixed(0xf6efe0), [p.p.x, p.p.y, p.p.z - .005], [.08, .07, .02]).lookAt(p.p.x + p.n.x, p.p.y + p.n.y, p.p.z + p.n.z); });
      eyes = face(g, hs, { er: .055, gap: .16, v: .06, mouth: 'none', blush: false }); brows(g, hs, .16, .16);
      if (R1) { const hd = pl(0x2f8ac8); [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) blob(g, i % 2 ? goldM() : hd, [s * .4, 1.5 - i * .14, .08], [.1, .07, .14]); }); }
      if (R2) { collar(g, 1.36, .34, L); held = new T.Group(); post(held, goldM(), [0, -.4, 0], [0, .4, 0], .025); blob(held, pl(0x2f8ac8), [0, .45, 0], [.05, .05, .05]); [-1, 0, 1].forEach(i => blob(held, goldM(), [.06 + i * .04, .4, .02], [.015, .12, .015], [0, 0, -.3])); held.position.set(-.8, .9, .3); held.rotation.z = .3; }
      head = [1.2, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'board') {
      // セベクロコ: a crocodile whose long back is the senet board — 3×10 squares for its scutes (26, the house of beauty, marked) — on four
      // short legs, its snout to the front: Sobek
      const GR = pl(0x5a9a5a, { rough: .6 }), cy = .62;
      K.sq(g, GR, [0, cy, -.3], [1.0, .5, 2.2], .35);
      const bt = put(g, mesh(new T.PlaneGeometry(2.0, .66), boardTex('croc', L)), [0, cy + .255, -.3], [-Math.PI / 2, 0, Math.PI / 2]); noShadow(bt);
      [[-1, .5], [1, .5], [-1, -1.1], [1, -1.1]].forEach(([a, z0]) => blob(g, GR, [a * .48, .2, z0], [.16, .22, .2]));
      [0, 1, 2].forEach(i => blob(g, GR, [0, cy - .05, -1.5 - i * .32], [.28 - i * .07, .2 - i * .04, .26]));
      const hc = V3(0, 1.1, .74); blob(g, GR, [0, 1.1, .74], [.46, .4, .42]); K.sq(g, GR, [0, .94, 1.18], [.44, .2, .64], .45);
      [-1, 1].forEach(s => { [0, 1, 2].forEach(i => put(g, cone(.025, .07, fixed(0xffffff), 6), [s * .18, .86, 1.0 + i * .14], [Math.PI, 0, 0])); blob(g, fixed(INK), [s * .08, 1.02, 1.5], [.03, .02, .02]); });
      const hs = ell(hc, [.46, .4, .42]);
      eyes = face(g, hs, { er: .075, gap: .2, v: .14, mouth: 'none', by: .06, bx: .14 }); brows(g, hs, .2, .26);
      if (R1) hat(g, 'snsun', m.hc || [0xd8402c], L, [0, 1.46, .7], .8, -.05);
      if (R2) collar(g, .86, .4, L, .7);
      head = [1.3, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'box' || k === 'senetta') {
      const guide = k === 'senetta';
      if (!guide) {
        // ツタンクス (UR): Tutankhamun's senet box itself — an ebony casket with gilded edges, the 30 ivory squares on its top tilted to the
        // front, the drawer for the pieces, four lion legs; a lion's face in the nemes headdress on top. SSR / UR gold and the stars
        const EBm = fixed(EB, { rough: .35, rim: .2 }), cy = .9;
        K.sq(g, EBm, [0, cy, 0], [1.5, .7, 1.0], .15); [-.5, .5].forEach(z0 => put(g, mesh(new T.BoxGeometry(1.52, .04, .04), goldM()), [0, cy + .34, z0 * .98]));
        const bt = put(g, mesh(new T.PlaneGeometry(1.36, .46), boardTex('box', L)), [0, cy + .1, .505]); noShadow(bt);
        K.sq(g, EBm, [.55, cy - .22, .52], [.36, .18, .06], .3); blob(g, goldM(), [.55, cy - .22, .56], [.04, .04, .02]);
        [-1, 1].forEach(a => [-1, 1].forEach(b => { put(g, cyl(.06, .08, .5, EBm, 12), [a * .62, .28, b * .38]); blob(g, goldM(), [a * .62, .04, b * .38 + .04], [.1, .05, .12]); }));
        const hc = V3(0, 1.72, .04), LN = pl(0xf0c070); blob(g, LN, [0, 1.72, .04], [.46, .4, .42]);
        blob(g, pl(0xfff4e0), [0, 1.6, .38], [.2, .14, .12]); blob(g, fixed(INK), [0, 1.66, .5], [.05, .035, .03]);
        hat(g, 'nemes', m.hc || [0x2f8ac8, 0xffd65a], L, [0, 1.92, -.02], .74, -.05);
        const hs = ell(hc, [.46, .4, .42]);
        eyes = face(g, hs, { er: .075, gap: .18, v: .1, mouth: 'none', by: .06, bx: .13 }); brows(g, hs, .18, .22);
        [0, 1].forEach(i => { const p = put(g, cone(.08, .18, fixed(FAI, { rough: .3 }), 20), [-.5 + i * .18, cy + .44, -.2], [0, 0, 0]); blob(g, fixed(FAI), [-.5 + i * .18, cy + .56, -.2], .05); });
        if (R1) { held = new T.Group(); const gm = goldM(), bm = pl(0x2f8ac8); put(held, cyl(.025, .025, .7, gm, 8), [0, 0, 0]); for (let i = 0; i < 5; i++) put(held, tor(.03, .012, i % 2 ? bm : gm), [0, -.2 + i * .1, 0], [Math.PI / 2, 0, 0]); put(held, tor(.06, .02, gm, Math.PI), [.06, .36, 0], [0, 0, Math.PI / 2]); held.position.set(-.86, 1.1, .4); held.rotation.z = .3; }
        if (R2) { capeOn(g, pl(m.cape || 0x2f8ac8)); collar(g, 1.36, .34, L, .1); }
        head = [1.3, .9, .1]; top = [0, 2.5, 0, 0];
      } else {
        // セネッタ, the rules guide: a living senet board — a low ivory-and-ebony slab with the 3×10 squares on top, a few pieces on it,
        // throwing sticks for hands, the face on the front edge
        const EBm = fixed(EB, { rough: .35, rim: .2 }), cy = .4, S = [2.0, .6, 1.0];
        K.sq(g, EBm, [0, cy, 0], S, .2);
        const bt = put(g, mesh(new T.PlaneGeometry(1.86, .7), boardTex('guide', false)), [0, cy + .305, 0], [-Math.PI / 2, 0, 0]); noShadow(bt);
        [[-.6, -.2, 1], [-.2, .2, 0], [.4, -.2, 1], [.6, 0, 0]].forEach(([x0, z0, sp]) => { if (sp) { put(g, cyl(.08, .05, .1, fixed(FAI, { rough: .3 }), 16), [x0, cy + .36, z0]); put(g, cyl(.05, .08, .1, fixed(FAI, { rough: .3 }), 16), [x0, cy + .46, z0]); } else put(g, cone(.08, .2, fixed(0xf0e4c8, { rough: .4 }), 16), [x0, cy + .4, z0]); });
        K.sq(g, fixed(IVc, { rough: .5 }), [0, cy, S[2] / 2 - .01], [.9, .34, .04], .4);
        const fs = flatF(0, cy, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .085, gap: .26, v: .03, mouth: 'open', mw: .07, my: .14, by: .08, bx: .15 });
        [-1, 1].forEach(s => { const st = stick(fixed(0xf2e6c8), fixed(0x3a2418), .6); st.position.set(s * 1.12, .42, .2); st.rotation.z = s * .4; g.add(st); });
        head = [1.2, .8, .1]; top = [0, 1.4, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'box' && k !== 'senetta') blob(g, goldM(), k === 'cone' ? [0, .5, .52] : k === 'spool' ? [0, .95, .5] : k === 'sticks' ? [0, 1.05, .2] : k === 'board' ? [0, .7, .9] : k === 'water' ? [0, .3, .5] : [0, .32, .12], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'board' || k === 'box' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('senet', body);
  // セネッタ: the rules course's guide (images/atlas/av/senetta-1.webp — node tools/boss-render.js --id senetta-1)
  AtlasBoss3D.guide('senetta', 'senet', { body: 'senetta', c: [0x1b110b, 0xf0e4c8, 0x2f8ac8] });
})();
