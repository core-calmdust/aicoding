/* アトラモ（ボス）の体 — ライアーダイス（liarsdice）。2026-12-05 新設のボス7体をゴルフ水準で（手順は claude/atlamo-howto.md、表は claude/liarsdice-spec.md）。
   7体の体はどれもこのゲームの卓の道具そのもの：
     die    コロピヨ（Lv.1–3）          骨のダイス1個（前の面が顔、上と横に目）。R 赤い帽子、SR ラシャのスカーフ
     cup    カップリャマ（Lv.4–6）      伏せた革のダイスカップ（シボ・ステッチ・巻いた縁）、リャマの耳と毛。R チュヨ（アンデスの耳当て帽）、SR アワヨ織りの帯
     hand   ドゥードコン（Lv.7–9）      開けた手の5個（赤い樹脂のダイス：足2・胴・頭・しっぽ）、狐の耳。R 持ち上げたカップ、SR 目元の仮面とマント
     bid    カルザル（Lv.10–12）        卓の真ん中の宣言の札（「4×⚄」と履歴、胡桃の枠のイーゼル）、猿の耳としっぽ。R 帳場のバイザーと鉛筆、SR ベストと蝶ネクタイ
     ace    アスピューマ（Lv.13–15）    黒檀のダイスで、どの面も赤い1（ワイルド）。前の面の大きな赤い1の目が顔、黒豹の耳としっぽ。R 星の帽子、SR スカーフと星のブローチ
     plate  パリフィコンドル（Lv.16–18）席の名札（胡桃の台・真鍮の札、残りの粒が1つだけ光る）、コンドルの白い襟・とさか・黒い翼。R 羽根の冠、SR 赤いポンチョ
     tower  ブラフラミンゴ（Lv.19–20, UR）5人ぶんの革のカップを積んだ塔、フラミンゴの片脚とくちばし。R 王冠、SR マント、UR インカの太陽の金の円盤
   案内役 rashamo（ラシャモ）：生きた卓（緑のラシャのドーム、胡桃の縁、上にカップとダイス、ダイスの手）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  // the four dice sets of the game (atlas/models/liarsdice.js): bone, ebony, boxwood, red resin — [body, pips]
  const SET = { bone: [0xf6efe0, 0x2a2420], ebony: [0x2a2420, 0xd8283c], boxwood: [0xe8b860, 0x3a2410], resin: [0xc8283a, 0xfff6ea] };
  const LEATHER = { brown: 0x8a5230, black: 0x2e2a2a, oxblood: 0x6e1e22, tan: 0xc89660, chestnut: 0x9a4e2a, pink: 0xe88aa8 };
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
  const PIPS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
  // a die: a rounded cube s across, centre c; faces = { top, right, left, front, back } → number (0 / missing = blank); pips sunk dots
  const die = (g, s, bodyM, pipM, c, faces = {}, big1) => { K.sq(g, bodyM, c, [s, s, s], .3);
    const h = s / 2, step = s * .27, r = s * .085;
    const axes = { top: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], right: [[0, 0, -1], [0, 1, 0], [1, 0, 0]], left: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], front: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], back: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] };
    Object.keys(faces).forEach(f => { const n = faces[f]; if (!n) return; const [u, v, w] = axes[f];
      PIPS[n].forEach(([a, b]) => { const rr = n === 1 && big1 ? r * 2.2 : r, p = [c[0] + (u[0] * a + v[0] * b) * step + w[0] * h * .985, c[1] + (u[1] * a + v[1] * b) * step + w[1] * h * .985, c[2] + (u[2] * a + v[2] * b) * step + w[2] * h * .985];
        const d = blob(g, pipM, p, [w[0] ? rr * .3 : rr, w[1] ? rr * .3 : rr, w[2] ? rr * .3 : rr]); noShadow(d); }); }); };
  const dieFront = (c, s) => (u, v) => ({ p: V3(c[0] + u, c[1] + v, c[2] + s / 2 + .004), n: V3(0, 0, 1) });
  // a stitched leather cup standing mouth down (the body of カップリャマ, the tower of ブラフラミンゴ): r0 at the mouth (floor), r1 at the top
  const cup = (g, L, col, y0, h, r0, r1, glow) => { const m = pl(col, { rough: .7 }), st = fixed(0xf4e6c8, { rough: .6 });
    put(g, cyl(r1, r0, h, m, 40), [0, y0 + h / 2, 0]); put(g, tor(r0 + .01, .055, m), [0, y0 + .05, 0], [Math.PI / 2, 0, 0]);
    blob(g, m, [0, y0 + h, 0], [r1, .06, r1]);
    [.28, .78].forEach(t => { const y = y0 + h * t, r = r0 + (r1 - r0) * t + .012, n = Math.round(r * 30); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.cos(a) < -.2) continue; const d = blob(g, st, [Math.sin(a) * r, y, Math.cos(a) * r], [.035, .012, .012], [0, a + Math.PI / 2, 0]); noShadow(d); } });
    return m; };
  const cylS = (cy, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(Math.sin(a) * r, cy + v, Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  // the bid card's face: "4 ×" and a die showing 5, the round's earlier bids below, the calza "=" mark
  const bidTex = gold => K.decal('ldb-bid' + (gold ? 'g' : ''), 200, 260, (x, W, H) => { x.clearRect(0, 0, W, H);
    x.fillStyle = gold ? '#fff2c8' : '#fbf6ea'; x.fillRect(0, 0, W, H); x.strokeStyle = gold ? '#c8962a' : '#2f6a4a'; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, H - 12);
    x.fillStyle = '#2a2420'; x.font = 'bold 74px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('4×', W * .36, H * .3);
    const dx = W * .74, dy = H * .3, ds = 56; x.fillStyle = '#fffaf0'; x.strokeStyle = '#2a2420'; x.lineWidth = 4; x.beginPath(); x.roundRect ? x.roundRect(dx - ds / 2, dy - ds / 2, ds, ds, 10) : x.rect(dx - ds / 2, dy - ds / 2, ds, ds); x.fill(); x.stroke();
    x.fillStyle = '#2a2420'; [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]].forEach(([a, b]) => { x.beginPath(); x.arc(dx + a * 15, dy + b * 15, 6, 0, 7); x.fill(); });
    x.fillStyle = '#8a7a66'; x.font = 'bold 30px Arial,sans-serif'; ['3× ⚃', '2× ⚄'].forEach((t, i) => x.fillText(t, W / 2, H * (.58 + i * .14)));
    x.fillStyle = '#d8283c'; x.font = 'bold 34px Arial,sans-serif'; x.fillText('= ?', W / 2, H * .88); });
  // the name plate's face: a line for the name and the five dice spots, only one left lit (palifico)
  const plateTex = gold => K.decal('ldb-plate' + (gold ? 'g' : ''), 256, 120, (x, W, H) => { x.clearRect(0, 0, W, H);
    x.fillStyle = gold ? '#ffe9a0' : '#e8c86a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#9a7020'; x.lineWidth = 6; x.strokeRect(4, 4, W - 8, H - 8);
    for (let i = 0; i < 5; i++) { const cx = W * (.18 + i * .16), cy = H * .62; x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fillStyle = i === 2 ? '#d8283c' : 'rgba(110,80,30,.28)'; x.fill(); }
    x.fillStyle = 'rgba(110,80,30,.45)'; x.fillRect(W * .15, H * .2, W * .7, 8); });
  // ゲーム専用の帽子：チュヨ（アンデスの耳当てつき毛糸帽、ぼんぼんと房）
  HATS.ldchullo = (g, c, L) => { const a = pl(c[0] || 0xd8283c, { rough: .9 }), b = pl(c[1] || 0xf0c040, { rough: .9 }), w = pl(0xfaf4ea, { rough: .9 });
    blob(g, a, [0, .14, 0], [.54, .4, .54]); [0, 1, 2].forEach(i => put(g, tor(.53 - i * .06, .03, i === 1 ? w : b), [0, .06 + i * .12, 0], [Math.PI / 2, 0, 0]));
    blob(g, b, [0, .56, 0], .1); [-1, 1].forEach(s => { blob(g, a, [s * .5, -.18, .04], [.12, .26, .2], [0, 0, s * .15]); put(g, cyl(.018, .018, .3, b, 6), [s * .52, -.52, .06]); blob(g, b, [s * .52, -.68, .06], .05); }); };
  // the cup lifted to reveal (ドゥードコン R): a small leather cup held mouth down
  const liftCup = (L) => { const g = new T.Group(); cup(g, L, LEATHER.tan, 0, .42, .24, .2); return g; };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'die') {
      // コロピヨ: one bone die, the face on its front, five on top and three on the side; a chick's tuft, beak, wings and feet
      const S = 1.1, cc = [0, .82, 0], B = fixed(SET.bone[0], { rough: .45 }), P = fixed(SET.bone[1], { rough: .5 });
      die(g, S, B, P, cc, { top: 5, right: 3, left: 4 });
      const fs = dieFront(cc, S);
      eyes = face(g, fs, { er: .1, gap: .22, v: .1, mouth: 'none', by: .13, bx: .13 });
      put(g, cone(.08, .18, pl(0xff9a3a), 16), [0, cc[1] - .06, S / 2 + .08], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(0xffd65a), [(i - 1) * .08, cc[1] + S / 2 + .1, -.05], [.05, .14, .05], [0, 0, (i - 1) * .5]));
      [-1, 1].forEach(s => { blob(g, pl(0xffe27a), [s * .62, cc[1] - .05, .1], [.08, .2, .14], [0, 0, s * .5]); blob(g, pl(0xffa94a), [s * .24, .08, .3], [.14, .07, .2]); });
      if (R1) hat(g, 'cap', m.hc || [0xd8283c, 0xffffff], L, [0, cc[1] + S / 2 + .02, -.04], .78, -.1);
      if (R2) { const sm = pl(0x2f7a4a, { rough: .9 }); put(g, tor(.5, .08, sm), [0, .3, 0], [Math.PI / 2, 0, 0]); blob(g, sm, [.22, .2, .5], [.1, .16, .05], [0, 0, .3]); blob(g, pl(0xffd65a), [0, .3, .56], .06); }
      head = [1.1, .8, .1]; top = [0, cc[1] + 1.0, 0, 0];
    } else if (k === 'cup') {
      // カップリャマ: the stitched leather dice cup turned down, the face on the leather; a llama's long ears and a tuft of wool on top
      const A = cup(g, L, LEATHER.tan, 0, 1.55, .78, .62), w = pl(0xfaf4ea, { rough: .95 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(g, w, [Math.cos(a) * .16, 1.66 + (i % 2) * .04, Math.sin(a) * .16], .12); } blob(g, w, [0, 1.74, .04], .14);
      [-1, 1].forEach(s => { const e = blob(g, A, [s * .32, 1.86, -.04], [.09, .26, .07], [0, 0, -s * .2]); blob(g, pl(0x6a3a20), [s * .32, 1.86, .01], [.05, .18, .03], [0, 0, -s * .2]); });
      [-1, 1].forEach(s => { blob(g, A, [s * .74, .8, .1], [.1, .2, .1], [0, 0, s * .5]); });
      const fs = cylS(1.05, .7);
      eyes = face(g, fs, { er: .09, gap: .22, v: .02, eyes: 'bead', mouth: 'w', mw: .08, by: .12, bx: .14 });
      blob(g, pl(0x5a3420), [0, 1.0, .71], [.07, .05, .03]);
      held = PROPS.die ? PROPS.die(c, L) : null; if (held) { held.position.set(-.82, .62, .4); held.scale.setScalar(.9); }
      if (R1) hat(g, 'ldchullo', m.hc || [0xd8283c, 0xf0c040], L, [0, 1.6, -.02], .9, -.05);
      if (R2) { const cols = [0xd8283c, 0xf0c040, 0x2f7a4a, 0x2a4aa0, 0xff7aa8]; cols.forEach((col, i) => put(g, cyl(.785 - .01 * i, .785 - .01 * i, .055, L && i === 2 ? goldM() : pl(col, { rough: .9 }), 40), [0, .44 + i * .055, 0]));
        for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.6; put(g, cyl(.02, .01, .16, pl(cols[i % 5]), 6), [Math.sin(a) * .79, .34, Math.cos(a) * .79]); } }
      head = [1.2, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'hand') {
      // ドゥードコン: the hand of five revealed — red resin dice (a red fox): two feet, the body, the head with fox ears and snout, the tail
      const B = fixed(SET.resin[0], { rough: .3 }), P = fixed(SET.resin[1], { rough: .45 });
      [-1, 1].forEach(s => die(g, .42, B, P, [s * .26, .21, .06], { front: s < 0 ? 2 : 3 }));
      die(g, .72, B, P, [0, .8, 0], { front: 5 });
      const hc = [0, 1.55, .04], S = .8; die(g, S, B, P, hc, { right: 2, left: 2 });
      [-1, 1].forEach(s => { put(g, cone(.15, .34, B, 4), [s * .27, hc[1] + .52, hc[2] - .1], [0, Math.PI / 4, -s * .25], [1, 1, .55]); put(g, cone(.08, .2, fixed(0xfff4e6), 4), [s * .27, hc[1] + .5, hc[2] - .06], [0, Math.PI / 4, -s * .25], [1, 1, .4]); });
      K.sq(g, fixed(0xfff4e6, { rough: .5 }), [0, hc[1] - .18, hc[2] + S / 2 + .06], [.34, .2, .16], .4); blob(g, fixed(INK), [0, hc[1] - .14, hc[2] + S / 2 + .15], [.05, .035, .03]);
      die(g, .36, B, P, [.52, .5, -.42], { right: 4 }); blob(g, fixed(0xfff4e6), [.66, .7, -.56], [.12, .14, .12]);
      [-1, 1].forEach(s => blob(g, B, [s * .46, .86, .06], [.08, .16, .08], [0, 0, s * .6]));
      const fs = dieFront(hc, S);
      eyes = face(g, fs, { er: .085, gap: .2, v: .1, mouth: 'none', by: .1, bx: .12 }); if (rank >= .4) brows(g, fs, .2, .26);
      if (R1) { held = liftCup(L); held.position.set(-.66, 1.1, .3); held.rotation.z = .5; }
      if (R2) { const mk = fixed(0x2a2a30, { rough: .4 }); K.sq(g, mk, [0, hc[1] + .1, hc[2] + S / 2 + .02], [.66, .2, .04], .5); [-1, 1].forEach(s => put(g, tor(.07, .018, fixed(0x2a2a30)), [s * .2, hc[1] + .1, hc[2] + S / 2 + .045])); capeOn(g, pl(m.cape || 0x2f6fb8)); }
      head = [1.2, .8, .1]; top = [0, hc[1] + .9, 0, 0];
    } else if (k === 'bid') {
      // カルザル: the bid card from the middle of the table on a walnut easel — "4 × ⚄", the round's earlier bids, the calza "= ?";
      // a monkey's round ears and curling tail, the face at the top of the card
      const W = pl(0x6a4028, { rough: .55 }), cy = 1.22, S = [1.1, 1.66, .14];
      K.sq(g, W, [0, cy, 0], S, .2);
      const card = put(g, mesh(new T.PlaneGeometry(.92, 1.16), bidTex(L)), [0, cy - .2, S[2] / 2 + .006]); noShadow(card);
      K.sq(g, fixed(0xfbf6ea, { rough: .5 }), [0, cy + .57, S[2] / 2], [.92, .4, .04], .4);
      [-1, 1].forEach(s => post3(g, W, [s * .42, 0, .24], [s * .3, cy - .3, .02])); post3(g, W, [0, 0, -.5], [0, cy, -.06]);
      [-1, 1].forEach(s => { blob(g, pl(0x8a5a3a), [s * .62, cy + .6, -.02], [.17, .17, .08]); blob(g, pl(0xffc8a8), [s * .62, cy + .6, .03], [.1, .1, .04]); });
      [0, 1, 2, 3].forEach(i => blob(g, pl(0x8a5a3a), [.5 + Math.sin(i * .8) * .25, .3 + i * .18, -.32 - Math.cos(i * .8) * .1], [.07, .07, .07]));
      [-1, 1].forEach(s => blob(g, pl(0x8a5a3a), [s * .66, cy - .2, .06], [.1, .2, .1], [0, 0, s * .5]));
      const fs = (u, v) => ({ p: V3(u, cy + .56 + v, S[2] / 2 + .025), n: V3(0, 0, 1) });
      eyes = face(g, fs, { er: .08, gap: .2, v: .03, mouth: 'smile', mw: .07, my: .12, by: .08, bx: .14 });
      if (R1) { const vz = blob(g, M({ color: 0x3aa860, transparent: true, opacity: .75, roughness: .3 }), [0, cy + .8, .34], [.4, .025, .26], [.35, 0, 0]); noShadow(vz); put(g, tor(.46, .025, pl(0x2a2a30)), [0, cy + .84, .02], [Math.PI / 2 - .15, 0, 0], [1, 1, .5]);
        const pc = new T.Group(); put(pc, cyl(.03, .03, .4, pl(0xffc83a), 6), [0, 0, 0]); put(pc, cone(.03, .08, fixed(0xf0d8b0), 6), [0, -.24, 0], [Math.PI, 0, 0]); pc.position.set(.62, cy + .74, .02); pc.rotation.z = -.9; g.add(pc); }
      if (R2) { const vm = pl(0xb8283a, { rough: .6 }); K.sq(g, vm, [-.33, cy - .56, S[2] / 2 + .03], [.3, .5, .04], .4); K.sq(g, vm, [.33, cy - .56, S[2] / 2 + .03], [.3, .5, .04], .4);
        [0, 1, 2].forEach(i => blob(g, goldM(), [-.2, cy - .4 - i * .14, S[2] / 2 + .06], .028));
        [-1, 1].forEach(s => blob(g, pl(0x2a2a30), [s * .1, cy + .3, S[2] / 2 + .06], [.1, .06, .04], [0, 0, s * .3])); blob(g, pl(0x2a2a30), [0, cy + .3, S[2] / 2 + .08], .04); }
      head = [1.2, .7, .1]; top = [0, cy + 1.1, 0, 0];
    } else if (k === 'ace') {
      // アスピューマ: an ebony die whose every face is the red one (the wild ace); the great red pip on the front is its face;
      // a black panther's ears and long tail
      const S = 1.2, cc = [0, .9, 0], B = fixed(SET.ebony[0], { rough: .35 }), Pr = fixed(0xd8283c, { rough: .4 });
      die(g, S, B, Pr, cc, { top: 1, right: 1, left: 1 }, true);
      const fz = S / 2; K.sq(g, fixed(0xe8303c, { rough: .45 }), [0, cc[1], fz - .02], [.82, .82, .08], .9);
      [-1, 1].forEach(s => { put(g, cone(.16, .3, B, 12), [s * .38, cc[1] + S / 2 + .1, -.1], [0, 0, -s * .3], [1, 1, .6]); put(g, cone(.08, .16, Pr, 12), [s * .38, cc[1] + S / 2 + .08, -.05], [0, 0, -s * .3], [1, 1, .4]); });
      [0, 1, 2, 3, 4].forEach(i => blob(g, B, [.5 + i * .1, .3 + i * .22 + Math.sin(i) * .05, -.6 - i * .05], [.08, .1, .08]));
      [-1, 1].forEach(s => { blob(g, B, [s * .7, cc[1] - .1, .1], [.1, .2, .1], [0, 0, s * .5]); blob(g, B, [s * .3, .1, .3], [.16, .08, .2]); });
      const fs = (u, v) => ({ p: V3(u, cc[1] + v, fz + .025), n: V3(0, 0, 1) });
      eyes = face(g, fs, { er: .09, gap: .2, v: .06, mouth: 'smile', mw: .07, by: .1, bx: .14 });
      blob(g, fixed(0x2a1a1a), [0, cc[1] - .06, fz + .04], [.06, .04, .02]); brows(g, fs, .2, .22);
      const star = sz => { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? sz * .42 : sz; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return mesh(new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }), fixed(0xffd23a, { rough: .3 })); };
      if (R1) { hat(g, 'cap', m.hc || [0x2a2a38, 0xffffff], L, [0, cc[1] + S / 2 + .02, -.04], .82, -.1); const st = star(.1); st.position.set(0, cc[1] + S / 2 + .16, .42); g.add(st); }
      if (R2) { const sm = pl(m.sc || 0xd8283c); put(g, tor(.5, .08, sm), [0, .32, 0], [Math.PI / 2, 0, 0]); blob(g, sm, [.24, .22, .52], [.1, .18, .05], [0, 0, .3]); const st = star(.11); st.position.set(-.14, .32, .58); g.add(st); }
      head = [1.2, .8, .1]; top = [0, cc[1] + 1.0, 0, 0];
    } else if (k === 'plate') {
      // パリフィコンドル: a seat's name plate — a walnut wedge with a brass plate, the five dice spots with only one left lit (palifico);
      // a condor's white ruff, its comb, black wings with white edges, a hooked beak
      const W = pl(0x5a3420, { rough: .55 }), cy = .9;
      const wedge = new T.Shape(); wedge.moveTo(-.55, 0); wedge.lineTo(.55, 0); wedge.lineTo(.3, 1.5); wedge.lineTo(-.3, 1.5); wedge.closePath();
      const wd = put(g, mesh(new T.ExtrudeGeometry(wedge, { depth: .8, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3 }), W), [0, .06, -.4]); wd.scale.set(1.1, 1, 1);
      const pt = put(g, mesh(new T.PlaneGeometry(.92, .43), plateTex(L)), [0, .42, .47]); noShadow(pt);
      K.sq(g, fixed(0xf4ecdc, { rough: .5 }), [0, 1.08, .44], [.62, .5, .05], .4);
      const ruff = pl(0xfbfaf6, { rough: .95 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, ruff, [Math.cos(a) * .36, 1.58, Math.sin(a) * .3], [.13, .1, .13]); }
      const hc = V3(0, 1.86, .02); blob(g, pl(0x3a3436), [0, 1.86, .02], [.3, .26, .28]);
      blob(g, pl(0xc84a4a), [0, 2.1, .1], [.06, .09, .14]);
      put(g, cone(.06, .2, fixed(0xf0e0b8), 12), [0, 1.8, .34], [Math.PI / 2 + .5, 0, 0]);
      [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2, 3].forEach(i => blob(wg, i ? pl(0x2a2628) : pl(0xfbfaf6), [0, -i * .02, -i * .08], [.08, .5 - i * .06, .2], [0, 0, 0])); wg.position.set(s * .68, 1.0, -.1); wg.rotation.set(0, 0, s * .35); g.add(wg); });
      const fs = (u, v) => ({ p: V3(u, 1.1 + v, .47 + .005), n: V3(0, 0, 1) });
      eyes = face(g, fs, { er: .08, gap: .17, v: .04, mouth: 'smile', mw: .07, my: .14, by: .08, bx: .12 }); brows(g, fs, .17, .18);
      if (R1) hat(g, 'feathers', m.hc || [0x2a2628, 0xfbfaf6, 0xd8283c], L, [hc.x, hc.y + .14, hc.z - .04], .62, -.1);
      if (R2) { const pm = pl(m.cape || 0xd8283c, { rough: .9 }); [-1, 1].forEach(s => { K.sq(g, pm, [s * .42, .95, .2], [.44, .9, .5], .5, [0, 0, s * .12]); }); [0, 1, 2, 3].forEach(i => put(g, tor(.6 - i * .01, .02, pl([0xf0c040, 0x2f7a4a, 0xfbfaf6, 0x2a4aa0][i])), [0, .62 + i * .05, .02], [Math.PI / 2, 0, 0])); }
      head = [1.1, .7, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'tower') {
      // ブラフラミンゴ (UR): the tower of the five players' cups stacked mouth down, pink leather; a flamingo's long leg (the other one
      // tucked up), the face on the top cup with the flamingo's black-tipped bill. UR: the gold sun disc of the Inca behind (Inti)
      const PK = LEATHER.pink, legM = pl(0xff8fb0);
      put(g, cyl(.04, .05, .62, legM, 10), [-.12, .31, .05]); blob(g, legM, [-.12, .64, .05], .07); blob(g, legM, [-.12, .03, .14], [.14, .03, .18]);
      put(g, cyl(.035, .035, .34, legM, 10), [.18, .62, .05], [0, 0, 1.2]); blob(g, legM, [.3, .56, .05], .06);
      let y = .66; const rs = [[.62, .54], [.56, .48], [.5, .43], [.45, .38]]; rs.forEach(([r0, r1], i) => { cup(g, L, PK, y, .3, r0, r1); y += .27; });
      const hcY = y + .28; cup(g, L, PK, y, .56, .44, .36);
      const fs = cylS(hcY, .42);
      eyes = face(g, fs, { er: .085, gap: .18, v: .08, mouth: 'none', by: .1, bx: .13 }); brows(g, fs, .18, .26);
      const bill = new T.Group(); put(bill, cyl(.07, .05, .22, fixed(0xfff4e6), 12), [0, 0, 0], [Math.PI / 2, 0, 0]); put(bill, cone(.05, .16, fixed(0x2a2a30), 12), [0, -.07, .14], [Math.PI / 2 + .9, 0, 0]); bill.position.set(0, hcY - .1, .52); g.add(bill);
      [-1, 1].forEach(s => { const wg = new T.Group(); [0, 1, 2].forEach(i => blob(wg, pl(i === 2 ? 0x2a2a30 : 0xff9ab8), [0, -i * .1, -i * .06], [.07, .34 - i * .06, .16])); wg.position.set(s * .64, y - .5, -.04); wg.rotation.z = s * .35; g.add(wg); });
      if (R1) hat(g, 'crown', m.hc || [0xffd65a], L, [0, y + .58, -.02], .72, -.06);
      if (R2) capeOn(g, pl(m.cape || 0x8a2f72));
      if (L) { const sun = new T.Group(), gm = goldM(); put(sun, cyl(.5, .5, .06, gm, 40), [0, 0, 0], [Math.PI / 2, 0, 0]); put(sun, tor(.42, .03, fixed(0xffb020, { rough: .3 })), [0, 0, .04]);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; put(sun, cone(.06, i % 2 ? .22 : .34, gm, 4), [Math.cos(a) * (i % 2 ? .62 : .68), Math.sin(a) * (i % 2 ? .62 : .68), 0], [0, 0, a - Math.PI / 2]); }
        sun.position.set(0, hcY + .1, -.5); sun.scale.setScalar(1.25); g.add(sun); }
      head = [1.2, .8, .1]; top = [0, y + 1.0, 0, 0];
    } else if (k === 'rashamo') {
      // ラシャモ, the rules guide: a living table — a dome of green baize with a stitched walnut rim, a cup and three dice on top,
      // dice for hands, the table's walnut legs for feet
      const hc = V3(0, .9, 0), HR = [1.0, .78, .92];
      blob(g, pl(0x2f7a4a, { rough: .95 }), [0, .9, 0], HR);
      const rim = pl(0x6a4028, { rough: .5 }); put(g, tor(.94, .12, rim), [0, .4, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; if (Math.cos(a) < -.3) continue; blob(g, fixed(0xf4e6c8), [Math.sin(a) * .88, .55, Math.cos(a) * .82], [.03, .012, .012], [0, a + Math.PI / 2, 0]); }
      const cg = new T.Group(); cup(cg, false, LEATHER.brown, 0, .5, .26, .22); cg.position.set(-.28, 1.6, -.1); cg.rotation.z = .15; g.add(cg);
      const B = fixed(SET.bone[0], { rough: .45 }), P = fixed(SET.bone[1], { rough: .5 });
      die(g, .2, B, P, [.26, 1.68, .05], { top: 5, front: 2 }); die(g, .2, B, P, [.46, 1.6, -.15], { top: 1, front: 3 });
      [-1, 1].forEach(s => { die(g, .3, B, P, [s * 1.02, .78, .28], { front: s < 0 ? 4 : 6, top: 1 }); put(g, cyl(.08, .1, .3, rim, 12), [s * .38, .15, .32]); });
      eyes = face(g, ell(hc, HR), { er: .1, gap: .3, v: .12, mouth: 'open', mw: .1, by: .12, bx: .17 });
      head = [1.2, .8, .1]; top = [0, 2.3, 0, 0];
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'tower' && k !== 'rashamo') blob(g, goldM(), k === 'die' ? [0, .36, .58] : k === 'cup' ? [0, .7, .76] : k === 'bid' ? [0, .52, .12] : k === 'plate' ? [0, 1.6, .38] : k === 'ace' ? [0, .42, .62] : [0, .8, .38], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'tower' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  // a stick between two points (the easel's legs)
  function post3(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('liarsdice', body);
  // ラシャモ: the rules course's guide (images/atlas/av/rashamo-1.webp — node tools/boss-render.js --id rashamo-1)
  AtlasBoss3D.guide('rashamo', 'liarsdice', { body: 'rashamo', c: [0x2f7a4a, 0x6a4028, 0xf6efe0] });
})();
