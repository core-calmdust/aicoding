/* アトラモ（ボス）の体 — アルケルケ（alquerque）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/alquerque-spec.md「アトラモ」）。
   7体の体はどれもアルケルケの道具・盤・取り方・記録そのもの（atlas/models/alquerque.js と同じダマスカス象嵌の盤：くるみ材、
   螺鈿の線、真鍮の鋲、8つの角の星。駒は8角星を彫った真鍮の円盤と、コバルト七宝の青銅の円盤）。
     brass    パティオニャン（Lv.1–3）     8角星を彫った真鍮の円盤の駒（立てたコイン）、ネコの耳と顔。R ジャスミンの花冠、SR タイルの襟とスカーフ
     carpet   ジュータンダ（Lv.4–6）       アルケルケの盤の柄を織ったじゅうたんの巻き（前に垂れた部分が盤）、ラクダの頭とこぶ。R ターバン、SR 房飾りの帯
     book     イスファホー（Lv.7–9）       10世紀の『歌の書』の写本（立てた本、表紙に顔）、フクロウの耳とひげ。R ターバン、SR 葦ペンとインク壺
     jump     ファルコネロ（Lv.10–12）     跳び越えて取る形：青い駒が真鍮の駒を弧を描いて跳ぶ、ハヤブサの頭と翼。R 鷹匠の頭巾、SR 革の籠手と足緒
     shield   カバジェリート（Lv.13–15）   5×5の盤を描いた騎士の盾、ウマの頭と脚。R かぶと、SR 羽根飾りと肩当て
     zellige  アルハンゼル（Lv.16–18）     アルハンブラの8角星のタイル（ゼリージュ）の板、ガゼルの顔と角。R ティアラ、SR 首飾りと扇
     libro    アルフォンレオ（Lv.19–20, UR）1283年の『遊戯の書』の見開き（アルケルケの図）、ライオンの顔とたてがみ。R 王冠、SR マント、UR 金と星
   案内役 linemo（ラインモ）：生きた5×5の盤（平たいくるみ材の板に螺鈿の線と真鍮の鋲、上に真鍮と青の駒）。 */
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
  const BRc = 0xd8b04a, COc = 0x2a4aa8, WNc = 0x5a3a24, BONEc = 0xf0e6d0;
  // an eight-pointed khatam star (two squares) on a canvas
  const star8 = (x, cx, cy, R, fill, stroke) => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R * .62 : R; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = R * .08; x.stroke(); } };
  // the alquerque board's lines: 5×5 points, orthogonals and the diagonals of every other square (mother-of-pearl edged in ebony, brass studs)
  const lines = (key, field, n = 5) => K.decal('aqb-ln-' + key, 192, 192, (x, W, H) => { x.clearRect(0, 0, W, H); if (field) { x.fillStyle = field; x.fillRect(0, 0, W, H); }
    const p = i => 16 + i * (W - 32) / (n - 1); const seg = (a, b, c, d) => { x.strokeStyle = '#1a120c'; x.lineWidth = 6; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.strokeStyle = '#eef2f0'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
    for (let i = 0; i < n; i++) { seg(p(0), p(i), p(n - 1), p(i)); seg(p(i), p(0), p(i), p(n - 1)); }
    for (let c = 0; c < n - 1; c++) for (let r = 0; r < n - 1; r++) if ((c + r) % 2 === 0) seg(p(c), p(r), p(c + 1), p(r + 1)); else seg(p(c + 1), p(r), p(c), p(r + 1));
    for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) { x.fillStyle = '#c89a3a'; x.beginPath(); x.arc(p(c), p(r), 5, 0, 7); x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(p(c) - 1.5, p(r) - 1.5, 2, 0, 7); x.fill(); } });
  const walnut = key => M({ map: K.X.canvasTex('aqb-wn-' + key, 128, 128, (x, W) => { x.fillStyle = '#5a3a24'; x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(30,16,8,.35)'; for (let i = 0; i < 18; i++) { x.beginPath(); const u = (i * 29) % W; x.moveTo(u, 0); x.bezierCurveTo(u + 8, W * .3, u - 8, W * .6, u + 4, W); x.stroke(); } }), roughness: .6 });
  // a piece: a disc stood on edge facing +z, the star engraved / enamelled on its face
  const disc = (g, r, th, col, p, L, key) => {
    const m = L ? goldM() : fixed(col, { rough: col === BRc ? .35 : .5, mat: { metalness: col === BRc ? .6 : .2  }});
    const d = put(g, cyl(r, r, th, m, 40), p, [Math.PI / 2, 0, 0]);
    const blue = col === COc;
    const dc = put(g, mesh(new T.CircleGeometry(r * .86, 40), K.decal('aqb-pc-' + (blue ? 'b' : 'y'), 128, 128, (x, W) => { x.clearRect(0, 0, W, W); if (blue) { x.fillStyle = '#2a4aa8'; x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.fill(); }
      x.strokeStyle = blue ? '#ffd65a' : 'rgba(110,70,10,.7)'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 6, 0, 7); x.stroke(); star8(x, W / 2, W / 2, W * .3, blue ? '#ffd65a' : null, blue ? null : 'rgba(110,70,10,.75)'); })), [p[0], p[1], p[2] + th / 2 + .004]); noShadow(dc);
    return d;
  };
  // ゲーム専用の帽子：ジャスミンの花冠
  HATS.aqjasmine = (g, c, L) => { const lf = pl(0x5a9a4a, { rough: .9 }), fl = pl(0xfffaf0, { rough: .7 }); put(g, tor(.36, .05, lf), [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let k = 0; k < 5; k++) { const b = a + k / 5 * Math.PI * 2 / 8 * 0 + k * 1.256; blob(g, fl, [Math.cos(a) * .36 + Math.cos(b) * .07, .06, Math.sin(a) * .36 + Math.sin(b) * .07], [.06, .03, .06]); } blob(g, pl(0xffd65a), [Math.cos(a) * .36, .07, Math.sin(a) * .36], .02); } };
  // ゲーム専用の帽子：鷹匠の頭巾（革のフード、頭に房）
  HATS.aqhood = (g, c, L) => { const lm = pl(c[0] || 0x7a4a2a, { rough: .7 }); const h = blob(g, lm, [0, 0, 0], [.42, .3, .42]); blob(g, pl(c[1] || 0xd8402c), [0, .3, 0], [.06, .1, .06]); [-1, 1].forEach(s => blob(g, lm, [s * .3, -.12, .08], [.06, .14, .1])); return h; };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group();
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    if (k === 'brass') {
      // パティオニャン: a brass piece stood on edge, the eight-pointed star engraved on its face; the courtyard cat's ears and face on it
      const cy = .86, r = .74; disc(g, r, .26, BRc, [0, cy, 0], L);
      const BR = fixed(BRc, { rough: .35, mat: { metalness: .6  }});
      [-1, 1].forEach(s => { put(g, cone(.2, .34, BR, 12), [s * .44, cy + .7, 0], [0, 0, -s * .35]); put(g, cone(.11, .2, pl(0xffb0c0), 12), [s * .43, cy + .68, .09], [0, 0, -s * .35]); });
      const fs = flatF(0, cy - .04, .14); K.sq(g, fixed(0xfff8ee, { rough: .6 }), [0, cy - .12, .13], [.62, .36, .03], .5);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'w', mw: .06, my: .12, by: .1, bx: .14 });
      [-1, 1].forEach(s => [0, 1].forEach(i => put(g, cyl(.006, .006, .26, fixed(INK), 4), [s * .34, cy - .14 + i * .05, .15], [0, 0, Math.PI / 2 + s * (i ? .12 : -.08)])));
      [-1, 1].forEach(s => { blob(g, BR, [s * .26, .06, .12], [.15, .07, .2]); blob(g, BR, [s * .8, cy - .2, .04], [.1, .16, .1], [0, 0, s * .5]); });
      const tl = pl(0xf0dcc0); for (let i = 0; i < 6; i++) blob(g, tl, [.7 + Math.sin(i * .5) * .12, .3 + i * .14, -.2], .07);
      if (R1) hat(g, 'aqjasmine', [], L, [0, cy + .64, .1], 1.15, .55);
      if (R2) capeOn(g, pl(m.sc || COc));
      if (R2) { const sc = pl(m.sc || COc); put(g, tor(.4, .07, sc), [0, cy - .7, .02], [Math.PI / 2 - .1, 0, 0]); for (let i = 0; i < 5; i++) K.sq(g, i % 2 ? fixed(0xf4ecdc) : pl(0x2a8a7a), [-.24 + i * .12, cy - .76, .38], [.1, .1, .03], .2, [0, 0, Math.PI / 4]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'carpet') {
      // ジュータンダ: a rolled carpet woven with the alquerque board — the roll is the body, the end hangs down in front showing the board;
      // the camel's head and hump on top
      const CR = pl(0x9a2a24, { rough: .9 }), cy = .9;
      const roll = put(g, cyl(.56, .56, 1.5, CR, 32), [0, cy, -.1], [0, 0, Math.PI / 2]);
      [-1, 1].forEach(s => { if (R1) put(g, tor(.5, .07, pl(0xffd65a)), [s * .76, cy, -.1], [0, Math.PI / 2, 0]); put(g, mesh(new T.CircleGeometry(.5, 32), K.decal('aqb-rl', 64, 64, (x, W) => { x.fillStyle = '#7a1e1a'; x.fillRect(0, 0, W, W); x.strokeStyle = '#e8c070'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(W / 2, W / 2, 4 + i * 4.5, 0, 7); x.stroke(); } })), [s * .755, cy, -.1], [0, s * Math.PI / 2, 0]); });
      const flap = put(g, mesh(new T.PlaneGeometry(1.1, .9), lines('cp', '#9a2a24')), [0, cy - .38, .47], [-.12, 0, 0]);
      const fr = pl(0xf0dcb0); for (let i = 0; i < 11; i++) put(g, cyl(.012, .012, .12, fr, 4), [-.5 + i * .1, cy - .88, .52]);
      const CM = pl(0xd8b080); blob(g, CM, [0, cy + .62, -.3], [.3, .24, .26]);
      const hc = V3(.0, cy + .88, .2); blob(g, CM, [0, cy + .88, .2], [.32, .3, .3]); blob(g, pl(0xe8c8a0), [0, cy + .8, .44], [.2, .14, .12]);
      [-1, 1].forEach(s => blob(g, CM, [s * .24, cy + 1.14, .12], [.06, .1, .05]));
      const hs = ell(hc, [.32, .3, .3]);
      eyes = face(g, hs, { er: .065, gap: .14, v: .1, mouth: 'smile', mw: .05, my: .26, by: .06, bx: .12 });
      [-1, 1].forEach(s => put(g, cyl(.06, .07, .4, CM, 10), [s * .5, .18, .05]));
      if (R1) hat(g, 'turban', m.hc || [0x9a2a24, 0xffd65a], L, [0, cy + 1.12, .18], .55, -.1);
      if (R2) { const sm = pl(m.sc || 0x2a6a6a); put(g, tor(.58, .06, sm), [-.3, cy, -.1], [0, Math.PI / 2, 0]); put(g, tor(.58, .06, sm), [.3, cy, -.1], [0, Math.PI / 2, 0]); [-1, 1].forEach(s => { put(g, cyl(.02, .02, .3, goldM(), 6), [s * .3, cy - .62, .5]); blob(g, goldM(), [s * .3, cy - .8, .5], [.07, .12, .07]); }); const sd = pl(0x2a6a6a, { rough: .9 }); blob(g, sd, [0, cy + .56, -.3], [.4, .12, .34]); for (let i = 0; i < 7; i++) blob(g, goldM(), [-.33 + i * .11, cy + .46, -.02], .03); }
      head = [1.2, .8, .1]; top = [0, cy + 1.5, 0, 0];
    } else if (k === 'book') {
      // イスファホー: a manuscript of the 10th-century Book of Songs (Kitab al-Aghani), standing; a calligraphic cover with the owl's
      // round face, ear tufts on the top corners, a long white beard spilling over the spine
      const cy = 1.0, LT = pl(0x2a6a6a, { rough: .7 });
      K.sq(g, LT, [0, cy, 0], [1.1, 1.4, .3], .1);
      K.sq(g, fixed(0xf4ead0, { rough: .9 }), [.03, cy, 0], [1.02, 1.34, .26], .05);
      put(g, mesh(new T.PlaneGeometry(1.0, 1.32), K.decal('aqb-cv', 128, 168, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#ffd65a'; x.lineWidth = 3; x.strokeRect(8, 8, W - 16, H - 16); star8(x, W / 2, H * .78, 18, null, '#ffd65a'); x.strokeStyle = '#ffd65a'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo(24, H * .9 - 0 + 0); } x.stroke(); })), [0, cy, .155]);
      const hs = ell(V3(0, cy + .22, .1), [.38, .32, .08]); blob(g, fixed(0xf4eadc, { rough: .7 }), [0, cy + .22, .12], [.4, .32, .06]);
      eyes = face(g, hs, { er: .1, gap: .17, v: .02, mouth: 'none', by: .1, bx: .14 });
      put(g, cone(.06, .14, fixed(0xffc040), 8), [0, cy + .14, .22], [Math.PI, 0, 0]);
      [-1, 1].forEach(s => put(g, cone(.1, .26, LT, 8), [s * .46, cy + .8, 0], [0, 0, -s * .3]));
      [-1, 1].forEach(s => { blob(g, pl(0x9a8070), [s * .64, cy - .1, .05], [.1, .26, .1], [0, 0, s * .3]); blob(g, LT, [s * .28, .05, .1], [.16, .06, .18]); });
      if (R1) hat(g, 'turban', m.hc || [0x2a6a6a, 0xffd65a], L, [0, cy + .82, 0], .66, -.05);
      if (R2) { const bw = pl(0xfaf6ee, { rough: .9 }); blob(g, bw, [0, cy - .22, .2], [.24, .22, .06]); blob(g, bw, [0, cy - .42, .2], [.14, .14, .05]);
        held = new T.Group(); put(held, cyl(.02, .015, .6, pl(0xc8a060), 6), [0, 0, 0], [0, 0, -.5]); put(held, cone(.02, .08, fixed(INK), 6), [.15, -.27, 0], [0, 0, Math.PI - .5]); held.position.set(.72, cy - .1, .2);
        put(g, cyl(.1, .12, .16, fixed(0x1a1a24, { rough: .3 }), 14), [-.66, .1, .3]); }
      head = [1.2, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'jump') {
      // ファルコネロ: the jump capture itself — a cobalt piece arcing over a brass piece to the empty point beyond (the arc a dotted trail);
      // the falcon's head on the jumping piece, its wings spread from it
      const cy = 1.1;
      disc(g, .3, .12, BRc, [0, .32, .2], false);
      const blue = disc(g, .6, .2, COc, [0, cy, 0], L);
      // the line it jumps along: a mother-of-pearl strip with three brass studs (start, the captured piece, the landing point), the arc in front
      K.sq(g, fixed(0xeef2f0, { rough: .4 }), [0, .03, .2], [2.3, .03, .07], .3); [-1.05, 1.05].forEach(x0 => blob(g, fixed(0xc89a3a, { rough: .3 }), [x0, .05, .2], [.07, .03, .07]));
      put(g, tor(.2, .025, fixed(0x5ec8ff)), [1.05, .06, .2], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 11; i++) { const a = Math.PI * (1 - i / 10); if (i > 3 && i < 7) continue; blob(g, fixed(0xffffff, { rough: .4 }), [Math.cos(a) * 1.05, .14 + Math.sin(a) * 1.25, .55], .05); }
      put(g, cone(.09, .2, fixed(0xffffff), 10), [1.0, .26, .55], [0, 0, Math.PI - .35]);
      const FH = pl(0x9a7a5a); blob(g, FH, [0, cy + .74, .14], [.34, .3, .3]);
      const hs = ell(V3(0, cy + .74, .14), [.34, .3, .3]); blob(g, pl(0xf4e6d0), [0, cy + .66, .32], [.2, .16, .12]);
      [-1, 1].forEach(s => blob(g, fixed(0x3a2a24), [s * .2, cy + .64, .32], [.05, .12, .04]));
      put(g, cone(.07, .18, fixed(0xffc040), 8), [0, cy + .66, .46], [Math.PI / 2 + .5, 0, 0]);
      eyes = face(g, hs, { er: .07, gap: .15, v: .08, mouth: 'none', by: .06, bx: .12, blush: false }); brows(g, hs, .15, .18);
      const WG = pl(0x8a6a4a, { rough: .8 }); [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) blob(g, WG, [s * (.68 + i * .14), cy + .18 + i * .08, -.08], [.12, .3 - i * .04, .05], [0, 0, -s * (.5 + i * .12)]); });
      [-1, 1].forEach(s => put(g, cyl(.03, .03, .26, fixed(0xffc040), 6), [s * .12, cy - .66, 0]));
      if (R1) hat(g, 'aqhood', m.hc || [0x7a4a2a, 0xd8402c], L, [0, cy + .9, .12], .82, -.05);
      if (R2) { const lm = pl(0xc89a5a, { rough: .8 }); K.sq(g, lm, [.7, cy - .5, .2], [.24, .34, .2], .5); [-1, 1].forEach(s => put(g, cyl(.012, .012, .5, pl(0xd8402c), 4), [s * .12, cy - .98, .02], [0, 0, s * .2])); }
      head = [1.2, .8, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'shield') {
      // カバジェリート: a Castilian knight's heater shield painted with the 5×5 alquerque board; the horse's head and mane above, legs below
      const cy = 1.0, SH = pl(0xd8a040, { rough: .5, mat: { metalness: .3  }});
      const sh = new T.Shape(); sh.moveTo(-.6, .6); sh.lineTo(.6, .6); sh.lineTo(.6, 0); sh.quadraticCurveTo(.55, -.6, 0, -.85); sh.quadraticCurveTo(-.55, -.6, -.6, 0); sh.closePath();
      put(g, mesh(new T.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }), SH), [0, cy, -.08]);
      put(g, mesh(new T.PlaneGeometry(.92, .92), lines('sh', '#f4ecdc')), [0, cy + .06, .125]);
      const HR = pl(0xe8d8c0); blob(g, HR, [0, cy + .9, .0], [.3, .34, .3]); blob(g, HR, [0, cy + .78, .28], [.2, .16, .16]);
      [-1, 1].forEach(s => put(g, cone(.06, .16, HR, 8), [s * .16, cy + 1.24, -.02], [0, 0, -s * .2]));
      for (let i = 0; i < 5; i++) blob(g, pl(0x8a5a2a), [0, cy + 1.16 - i * .1, -.24 - i * .02], [.06, .08, .08]);
      const hs = ell(V3(0, cy + .9, 0), [.3, .34, .3]);
      eyes = face(g, hs, { er: .065, gap: .15, v: .08, mouth: 'none', by: .05, bx: .11 }); blob(g, fixed(INK), [0, cy + .76, .44], [.06, .03, .02]);
      [-1, 1].forEach(s => { put(g, cyl(.07, .08, .32, HR, 10), [s * .3, .16, .05]); blob(g, pl(0x5a3a24), [s * .3, .02, .1], [.1, .04, .12]); });
      if (R1) hat(g, 'helmet', m.hc || [0xc8ccd8, 0xd8a040], L, [0, cy + 1.1, 0], .62, -.05);
      if (R2) { const pf = pl(0xd83a4a); for (let i = 0; i < 3; i++) blob(g, pf, [0, cy + 1.48 + i * .06, -.14 - i * .1], [.06, .16, .06], [-.6 - i * .2, 0, 0]); [-1, 1].forEach(s => K.sq(g, pl(0xc8ccd8, { mat: { metalness: .6 }, rough: .3 }), [s * .7, cy + .5, 0], [.26, .18, .3], .5, [0, 0, -s * .3])); }
      head = [1.2, .8, .1]; top = [0, cy + 1.6, 0, 0];
    } else if (k === 'zellige') {
      // アルハンゼル: a panel of Alhambra zellige — eight-pointed stars in cobalt, green and white tiles; the gazelle's face and horns on top
      const cy = 1.0, FR = pl(0xf0e6d0, { rough: .6 });
      K.sq(g, FR, [0, cy, 0], [1.3, 1.3, .2], .12);
      put(g, mesh(new T.PlaneGeometry(1.16, 1.16), K.decal('aqb-zl' + (L ? 'L' : ''), 160, 160, (x, W) => { x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, W, W); const cols = ['#2a4aa8', '#2a8a6a', '#c8402a'];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const cx = 27 + i * 53, cy2 = 27 + j * 53; star8(x, cx, cy2, 24, cols[(i + j) % 3], L ? '#ffd65a' : '#1a120c'); star8(x, cx, cy2, 9, L ? '#fff6e0' : '#f4ecdc', L ? '#ffd65a' : null); if (L) { x.fillStyle = ['#e83a6a', '#3a8ae8', '#2ac87a'][(i + j) % 3]; x.beginPath(); x.arc(cx, cy2, 4, 0, 7); x.fill(); } } })), [0, cy, .105]);
      const GZ = pl(0xe0b080); blob(g, GZ, [0, cy + .86, .0], [.32, .3, .28]); blob(g, pl(0xfff4e6), [0, cy + .78, .2], [.2, .16, .12]);
      [-1, 1].forEach(s => { const hn = put(g, cyl(.03, .05, .5, fixed(0x3a2a1a), 8), [s * .14, cy + 1.28, -.06], [-.3, 0, -s * .2]); blob(g, GZ, [s * .36, cy + 1.0, -.02], [.14, .07, .05], [0, 0, s * .4]); });
      const hs = ell(V3(0, cy + .86, 0), [.32, .3, .28]);
      eyes = face(g, hs, { er: .075, gap: .14, v: .06, mouth: 'smile', mw: .04, my: .22, by: .06, bx: .11 });
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .34, GZ, 10), [s * .3, .17, .05]); blob(g, GZ, [s * .76, cy, .05], [.08, .2, .08], [0, 0, s * .4]); });
      if (R1) { hat(g, 'tiara', m.hc || [0xffd65a, 0x3a6ad8], L, [0, cy + 1.1, .06], .8, -.15); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { blob(g, goldM(), [a * .62, cy + b * .62, .12], .07); blob(g, gemM(0x3a6ad8), [a * .62, cy + b * .62, .18], .035); }); }
      if (R2) { put(g, tor(.26, .03, goldM()), [0, cy + .6, .14], [Math.PI / 2 - .3, 0, 0]); blob(g, gemM(0x3a6ad8), [0, cy + .5, .3], .05);
        held = new T.Group(); for (let i = 0; i < 7; i++) blob(held, pl(i % 2 ? 0x2a4aa8 : 0xf4ecdc), [Math.cos(i / 6 * Math.PI) * .22, Math.sin(i / 6 * Math.PI) * .22, 0], [.07, .16, .02], [0, 0, i / 6 * Math.PI - Math.PI / 2]); held.position.set(.86, cy - .2, .2); }
      head = [1.2, .8, .1]; top = [0, cy + 1.6, 0, 0];
    } else if (k === 'libro' || k === 'linemo') {
      const guide = k === 'linemo';
      if (!guide) {
        // アルフォンレオ (UR): the open Book of Games of Alfonso X (1283) — vellum pages, the alquerque diagram on the right page and a
        // painted court scene of two players on the left; the lion's face and mane above the spine, a book stand below
        const cy = 1.05, VL = fixed(0xf6ecd4, { rough: .9 });
        [-1, 1].forEach(s => K.sq(g, VL, [s * .5, cy, 0], [.96, 1.2, .08], .05, [0, -s * .18, 0]));
        K.sq(g, pl(0x6a2a1a), [0, cy, -.08], [2.06, 1.28, .06], .05);
        put(g, mesh(new T.PlaneGeometry(.76, .76), lines('lb', '#f6ecd4')), [.5, cy - .04, .06], [0, -.18, 0]);
        put(g, mesh(new T.PlaneGeometry(.78, 1.0), K.decal('aqb-lbl', 96, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#b03a2a'; x.fillRect(8, 10, W - 16, 60); x.fillStyle = '#2a4aa8'; x.fillRect(12, 14, W - 24, 52);
          x.fillStyle = '#f0d8b0'; [28, 68].forEach(px => { x.beginPath(); x.arc(px, 34, 7, 0, 7); x.fill(); x.fillRect(px - 7, 41, 14, 20); }); x.fillStyle = '#6a4a2a'; x.fillRect(38, 48, 20, 14);
          x.fillStyle = '#3a2a1a'; for (let i = 0; i < 6; i++) x.fillRect(10, 80 + i * 7, W - 20 - (i % 3) * 8, 2.5); x.fillStyle = '#b03a2a'; x.fillRect(10, 78, 8, 10); })), [-.5, cy, .06], [0, .18, 0]);
        put(g, cyl(.04, .04, 1.22, pl(0x6a2a1a), 8), [0, cy, .02]);
        const LN = pl(0xf0c070), MN = pl(0x9a5a2a); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, MN, [Math.cos(a) * .36, cy + 1.0 + Math.sin(a) * .34, -.06], [.16, .16, .12]); }
        blob(g, LN, [0, cy + 1.0, .02], [.34, .32, .3]); blob(g, pl(0xfff4e0), [0, cy + .92, .24], [.18, .13, .1]); blob(g, fixed(INK), [0, cy + .98, .33], [.05, .035, .03]);
        const hs = ell(V3(0, cy + 1.0, .02), [.34, .32, .3]);
        eyes = face(g, hs, { er: .07, gap: .14, v: .08, mouth: 'smile', mw: .05, my: .26, by: .06, bx: .12 }); brows(g, hs, .14, .18);
        post(g, pl(0x5a3a24), [0, 0, -.2], [0, cy - .5, -.1], .05); [-1, 1].forEach(s => post(g, pl(0x5a3a24), [s * .4, 0, -.1], [0, .3, -.15], .04));
        [-1, 1].forEach(s => blob(g, LN, [s * 1.1, cy - .2, .1], [.12, .14, .12]));
        if (R1) hat(g, 'crown', m.hc || [0xffd65a, 0x9a2a24], L, [0, cy + 1.32, .04], .9, -.1);
        if (R2) capeOn(g, pl(m.cape || 0x9a2a24));
        head = [1.4, .9, .1]; top = [0, cy + 1.7, 0, 0];
      } else {
        // ラインモ, the rules guide: a living 5×5 board — a flat walnut slab with the mother-of-pearl lines and brass studs, a few brass and
        // blue pieces on it, pieces for hands
        const cy = .32, S = [1.6, .44, 1.4], WN = walnut('g'); K.sq(g, WN, [0, cy, 0], S, .2);
        const ln = put(g, mesh(new T.PlaneGeometry(1.24, 1.1), lines('g', '#c8a878')), [0, cy + .225, 0], [-Math.PI / 2, 0, 0]); noShadow(ln);
        [[-.31, -.27, 0], [.31, -.27, 1], [0, .0, 0], [.31, .27, 1], [-.62, .27, 1]].forEach(([x0, z0, b]) => { const p = put(g, cyl(.09, .09, .05, fixed(b ? COc : BRc, { rough: .4, mat: { metalness: b ? .2 : .6  }}), 24), [x0, cy + .26, z0]); });
        K.sq(g, fixed(0xf4ecdc, { rough: .6 }), [0, cy, S[2] / 2 - .01], [.8, .28, .04], .4);
        const fs = flatF(0, cy, S[2] / 2 + .015);
        eyes = face(g, fs, { er: .075, gap: .24, v: .03, mouth: 'open', mw: .07, my: .12, by: .08, bx: .14 });
        [-1, 1].forEach(s => put(g, cyl(.15, .15, .08, fixed(s < 0 ? BRc : COc, { rough: .4, mat: { metalness: .4  }}), 24), [s * .96, .32, .3], [Math.PI / 2, 0, 0]));
        head = [1.2, .8, .1]; top = [0, 1.2, 0, 0];
      }
    }
    grade(g, tier);
    if (held) g.add(held);
    if (L && k !== 'libro' && k !== 'linemo') blob(g, goldM(), [0, .4, .62], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'libro' ? 1.6 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('alquerque', body);
  // ラインモ: the rules course's guide (images/atlas/av/linemo-1.webp — node tools/boss-render.js --id linemo-1)
  AtlasBoss3D.guide('linemo', 'alquerque', { body: 'linemo', c: [WNc, BRc, COc] });
})();
