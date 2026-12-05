/* アトラモ（ボス）の体 — ダイヤモンドゲーム（diamond）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：8体それぞれの体がダイヤモンドゲームの別の要素そのもの（年代順の歴史）—
     1 ピョンダマ＝ガラスのビー玉（駒）／2 ハルマン＝ハルマ（1883〜84年）の16×16盤の階段形の陣地／3 プレスカン＝1928年の米国のブリキの盤の缶／
     4 シュテルンホー＝1892年の Stern-Halma の六芒星の盤／5 ソーテニャ＝フランスのスーパージャンプの弧／6 ダイヤヌキ＝日本のダイヤモンドゲームの王駒／
     7 ティアオパン＝中国の跳棋の三角の陣地（白黒の穴）／8 ダイヤモンブル＝星の盤を抱えたビー玉の王（UR）。案内役ホシアナ＝星の盤の穴。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .55 }, o));
  const COL = [0xd8283c, 0xf0b81a, 0x2aa058, 0x2f6fd0, 0x8a4ad8, 0xf07a1a];   // the six camps
  // a glass marble (radius r): the clear colour with a cat's-eye vane and a highlight
  const glass = (hex, o) => pl(hex, Object.assign({ under: shade(hex, -.18), uk: .5, rough: .22, sheen: 0xffffff, sheenK: .55 }, o));
  const marble = (r, hex, L) => { const g = new T.Group(); blob(g, L ? goldM() : glass(hex), [0, 0, 0], r);
    const v = put(g, tor(r * .7, r * .1, pl(0xffffff, { rough: .3 }), Math.PI * .7), [0, 0, 0], [0, .6, .5]); v.scale.z = .5;
    blob(g, fixed(0xffffff, { rough: .1, glow: .4 }), [-r * .38, r * .45, r * .62], [r * .18, r * .1, r * .05], [0, 0, .5]); return g; };
  const hole = (r) => { const m = fixed(0x2a1a10, { rough: .9 }); const o = cyl(r, r * .8, .02, m, 16); return o; };
  // a six-pointed star (outer radius R, inner r) as a Shape, point up
  // SSR / UR: the halo's ornaments are gold marbles and little six-pointed stars (the star board)
  const MOTIF = (g, gm, p, a, i) => { if (i % 2) { const b = blob(g, gm, p, .1); b.castShadow = false; blob(g, fixed(0xffffff, { glow: .5 }), [p[0] - .03, p[1] + .03, p[2] + .08], .025); return; }
    const st = mesh(new T.ExtrudeGeometry(starShape(.17, .1), { depth: .04, bevelEnabled: false }), gm); st.position.set(...p); st.castShadow = false; g.add(st); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  const starShape = (R, r) => { const sh = new T.Shape(); for (let k = 0; k < 12; k++) { const a = Math.PI / 2 + k * Math.PI / 6, q = k % 2 ? r : R; const x = Math.cos(a) * q, y = Math.sin(a) * q; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); return sh; };
  // the star board's face: the six coloured points, the holes in their triangular grid
  const starTex = gold => K.decal('dmstar' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W);
    const R = W * .48, r = R / Math.sqrt(3), cx = W / 2, cy = W / 2, cols = ['#d8283c', '#f0b81a', '#2aa058', '#2f6fd0', '#8a4ad8', '#f07a1a'];
    for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, a0 = a - Math.PI / 6, a1 = a + Math.PI / 6; x.fillStyle = gold ? '#e8b440' : cols[i];
      x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); x.lineTo(cx + Math.cos(a0) * r, cy - Math.sin(a0) * r); x.lineTo(cx + Math.cos(a1) * r, cy - Math.sin(a1) * r); x.fill(); }
    const s = r / 4 * Math.sqrt(3) / 1.5;
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const px = cx + (i + j / 2) * s * 1.15, py = cy + j * s; const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy); if (d > R * .93) continue;
      // inside the star?
      let inside = false; for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3; const rx = Math.cos(a), ry = -Math.sin(a); const along = dx * rx + dy * ry, side = Math.abs(-dx * ry + dy * rx); if (along > 0 && side < (R - along) * Math.tan(Math.PI / 6) + .5) inside = true; }
      if (d < r * .98) inside = true; if (!inside) continue;
      x.fillStyle = 'rgba(40,24,14,.75)'; x.beginPath(); x.arc(px, py, 3.6, 0, 7); x.fill(); } });

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'marble') {
      // (ピョンダマ) a glass marble with long glass rabbit ears, little marble feet. R a cap, SR a starry scarf
      const hc = V3(0, .98, 0), r = .78, gm = L ? goldM() : R2 ? glass(0x3a7ae8, { sheenK: .85 }) : glass(c[0]); blob(g, gm, [hc.x, hc.y, hc.z], r);
      [-1, 1].forEach(s => { const v = put(g, tor(.74, .05, pl(c[1], { rough: .3 }), Math.PI * .5), [0, .98, 0], [0, s * 1.2 + (s > 0 ? Math.PI : 0), Math.PI * .2]); v.scale.z = .96; });
      blob(g, fixed(0xffffff, { rough: .1, glow: .4 }), [-.3, 1.42, .5], [.12, .07, .04], [0, 0, .5]);
      [-1, 1].forEach(s => { blob(g, gm, [s * .26, 1.98, -.06], [.13, .42, .09], [0, 0, -s * .18]); blob(g, pl(0xffc0d0, { rough: .3 }), [s * .26, 1.98, .01], [.07, .3, .04], [0, 0, -s * .18]);
        const f = marble(.15, c[0], L); f.position.set(s * .3, .13, .26); g.add(f); const h = marble(.12, c[0], L); h.position.set(s * .76, .92, .2); g.add(h); });
      eyes = face(g, ell(hc, [r, r, r]), { er: .1, gap: .26, v: .04, mouth: 'w', mw: .1, by: .12, bx: .16 });
      if (R1) hat(g, 'cap', m.hc || [c[2], 0xffffff], L, [.34, 1.58, .12], .78, -.1, -.55);
      if (R2) { const sm2 = pl(m.sc || 0x2a3a8a, { rough: .7 }); put(g, tor(.66, .16, sm2), [0, .5, .02], [Math.PI / 2 - .25, 0, 0]); [0, 1, 2].forEach(q => blob(g, sm2, [-.36 - q * .06, .3 - q * .2, .62 - q * .04], [.16, .14, .07], [0, 0, -.3])); for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; blob(g, fixed(0xffe066, { glow: .4 }), [Math.sin(a) * .7, .56 + Math.cos(a) * .05, Math.cos(a) * .56 + .06], .045); } }
      if (R2) { const sm = pl(m.sc || 0x2a3a8a); put(g, tor(.6, .1, sm), [0, .46, .02], [Math.PI / 2 - .25, 0, 0]); blob(g, sm, [.26, .26, .62], [.1, .22, .05], [0, 0, .3]);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; blob(g, L ? goldM() : fixed(0xffe066, { glow: .3 }), [Math.sin(a) * .66, .46 - Math.cos(a) * .15, Math.cos(a) * .66 + .02], [.045, .045, .045]); } }
      head = [1.0, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'camp') {
      // (ハルマン) the corner camp of Halma's 16×16 board: a staircase of checkered squares (19 of them for two players), the
      // Halma pawns stood on its steps for hair. R a top hat, SR the tailcoat and a bow tie
      const chk = K.decal('dmhalchk' + (L ? 'g' : ''), 128, 128, (x, W) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? (L ? '#e8b440' : '#2a2a38') : (L ? '#fff2c0' : '#f4ead8'); x.fillRect(i * W / 4, j * W / 4, W / 4, W / 4); } });
      const steps = [[1.5, .5, 0], [1.2, .5, .5], [.84, .44, 1.0]], bm = L ? goldM() : R2 ? LAC(0x8a1a14) : wood(c[0]);
      steps.forEach(([w, h, y0], i) => { K.sq(g, bm, [0, y0 + h / 2, -i * .04], [w, h, .9 - i * .08], .2); const tp = noShadow(mesh(new T.PlaneGeometry(w * .94, (.9 - i * .08) * .94), chk)); tp.rotation.x = -Math.PI / 2; tp.position.set(0, y0 + h + .004, -i * .04); g.add(tp); });
      const front = (u, v) => ({ p: V3(u, .62 + v, .46 + .004), n: V3(0, 0, 1) });
      const pawn = (col, x0, y0, z0) => { const p = new T.Group(); put(p, cyl(.09, .11, .05, pl(col), 16), [0, .025, 0]); put(p, cyl(.04, .08, .2, pl(col), 16), [0, .14, 0]); blob(p, pl(col), [0, .28, 0], .075); p.position.set(x0, y0, z0); g.add(p); };
      [[-.25, -.12], [0, -.08], [.25, -.12]].forEach(([x0, z0], i) => pawn(c[2], x0, 1.44, z0)); [[-.45, .22], [.45, .22]].forEach(([x0, z0]) => pawn(c[2], x0, .94, z0)); [[-.6, .3], [.6, .3]].forEach(([x0, z0]) => pawn(c[2], x0, .5, z0 + .05));
      [-1, 1].forEach(s => { blob(g, bm, [s * .82, .58, .06], [.1, .18, .1], [0, 0, s * .5]); blob(g, wood(shade(c[0], -.2)), [s * .4, .06, .2], [.18, .07, .2]); });
      // the face on the front of the lowest step; a white moustache for the Victorian gentleman
      eyes = face(g, (u, v) => front(u, v + .02), { er: .085, gap: .26, v: .0, mouth: 'smile', mw: .07, by: .1, bx: .15 });
      [-1, 1].forEach(s => blob(g, fixed(0xf4f0e8), [s * .09, .5, .47], [.1, .035, .02], [0, 0, s * -.25]));
      if (rank >= .1) brows(g, front, .26, .14);
      if (R1) { hat(g, 'tophat', m.hc || [0x2a2a38, 0xd8433b], L, [0, 1.62, -.08], .62); held = new T.Group(); put(held, cyl(.02, .02, .9, fixed(0x2a2230), 8), [0, -.2, 0]); blob(held, L ? goldM() : fixed(0xc8a050), [0, .27, 0], [.05, .05, .05]); held.position.set(-.92, .7, .3); held.rotation.z = .15; }
      if (R2) { const tc = pl(m.rc || 0x2a2a48, { rough: .7 }); [-1, 1].forEach(s => { K.sq(g, tc, [s * .64, .3, .42], [.2, .56, .05], .4); }); blob(g, pl(0xd8433b), [0, .36, .48], [.1, .06, .03]); [-1, 1].forEach(s => blob(g, pl(0xd8433b), [s * .1, .36, .48], [.08, .07, .03])); }
      if (R2) { const sa = pl(0xd8283c, { rough: .6 }); [-1, 1].forEach(s2 => K.sq(g, sa, [s2 * .1, .62, .47], [.08, .36, .03], .2, [0, 0, s2 * .35])); blob(g, goldM(), [0, .42, .5], [.14, .14, .04]); blob(g, gemM(0x2a6ad8), [0, .42, .54], .06); [-1, 1].forEach(s2 => blob(g, pl(0xd8283c), [s2 * .2, 1.38, .4], [.18, .1, .06], [0, 0, s2 * .3])); }
      head = [1.4, .8, .1]; top = [0, 1.9, 0, 0];
    } else if (k === 'tin') {
      // (プレスカン) the lithographed tin of 1928's New York: a round tin box, the star board printed on the lid, a striped label
      // round the side (the face on it). R the lid tipped up like a hat; SR a ribbon and a price tag
      const tm = L ? goldM() : R2 ? fixed(0xd8dce6, { under: 0x8a90a0, uk: .5, sheen: 0xffffff, sheenK: .7, rough: .2 }) : fixed(c[0], { rough: .35, sheen: 0xffffff, sheenK: .3 }); 
      put(g, cyl(.74, .74, 1.2, tm, 48), [0, .7, 0]); put(g, tor(.74, .03, fixed(0xc8ced8, { rough: .3 })), [0, .1, 0], [Math.PI / 2, 0, 0]);
      const lab = K.decal('dmtinlab' + (L ? 'g' : ''), 512, 128, (x, W, H) => { x.fillStyle = L ? '#fff2c0' : '#f8f0dc'; x.fillRect(0, 0, W, H); x.fillStyle = L ? '#e8b440' : '#d8283c'; x.fillRect(0, 0, W, 14); x.fillRect(0, H - 14, W, 14);
        for (let i = 0; i < 16; i++) { const cx = (i + .5) * W / 16; x.fillStyle = ['#d8283c', '#f0b81a', '#2aa058', '#2f6fd0'][i % 4]; x.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? 4 : 9; x.lineTo(cx + Math.cos(a) * rr, H - 30 + Math.sin(a) * rr); } x.fill(); } });
      const lb = mesh(new T.CylinderGeometry(.745, .745, .5, 48, 1, true), Object.assign(lab, { side: T.FrontSide })); lb.position.y = .62; lb.rotation.y = -Math.PI / 2; noShadow(lb); g.add(lb);
      const lid = new T.Group(); put(lid, cyl(.78, .78, .14, tm, 48), [0, 0, 0]); const sf = noShadow(mesh(new T.PlaneGeometry(1.36, 1.36), starTex(L))); sf.rotation.x = -Math.PI / 2; sf.position.y = .072; lid.add(sf);
      if (R1) { lid.position.set(-.08, 1.62, -.24); lid.rotation.set(-.42, 0, .12); } else lid.position.set(0, 1.36, 0);
      g.add(lid);
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .75))); return { p: V3(Math.sin(a) * .75, 1.02 + v, Math.cos(a) * .75), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      eyes = face(g, fs, { er: .09, gap: .24, v: .0, mouth: 'smile', mw: .08, by: .1, bx: .15 });
      if (rank >= .2) brows(g, fs, .24, .15);
      [-1, 1].forEach(s => { blob(g, tm, [s * .82, .78, .06], [.1, .2, .1], [0, 0, s * .5]); blob(g, fixed(0xc8ced8, { rough: .3 }), [s * .32, .06, .26], [.17, .07, .2]); });
      if (R1) { held = marble(.16, COL[3], L); held.position.set(-.86, .54, .34); }
      if (R2) { const rb = pl(m.rc || 0xd8283c); put(g, tor(.76, .05, rb), [0, .36, 0], [Math.PI / 2, 0, 0]); blob(g, rb, [.3, .36, .72], [.12, .08, .05], [0, 0, .5]); blob(g, rb, [.44, .36, .66], [.12, .08, .05], [0, 0, -.5]);
      if (R2) { const rb2 = pl(m.rc || 0xd8283c, { rough: .5 }); K.sq(g, rb2, [0, .7, .76], [.2, 1.24, .04], .3); [-1, 1].forEach(s2 => { blob(g, rb2, [s2 * .26, 1.42, .66], [.26, .16, .08], [0, 0, s2 * .45]); blob(g, rb2, [s2 * .12, 1.2, .74], [.06, .18, .04], [0, 0, s2 * .3]); }); blob(g, rb2, [0, 1.42, .7], .1); }
        const tag = new T.Group(); K.sq(tag, L ? goldM() : pl(0xffe8a0), [0, 0, 0], [.22, .14, .02], .4); put(tag, cyl(.005, .005, .2, fixed(0x8a7a60), 4), [-.06, .14, 0], [0, 0, .5]); tag.position.set(.66, .5, .48); tag.rotation.z = -.3; g.add(tag); }
      head = [1.3, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'star') {
      // (シュテルンホー) Stern-Halma's six-pointed star board standing up (1892): the coloured points, the holes, the owl's face in
      // the middle hexagon; the top point bears the ear tufts, the side points are the wings. R mortarboard and spectacles; SR the
      // star-chart gown
      const bm = L ? goldM() : R2 ? LAC(0x8a1a14) : wood(c[0]), sh = starShape(1.0, .58);
      const st = mesh(new T.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 6 }), bm); st.position.set(0, 1.1, -.1); g.add(st);
      const sf = noShadow(mesh(new T.PlaneGeometry(2.0, 2.0), starTex(L))); sf.position.set(0, 1.1, .1 + .002); g.add(sf);
      const hm = fixed(0xf6ead0, { rough: .6 }), hx = mesh(new T.CircleGeometry(.36, 6), hm); hx.rotation.z = Math.PI / 6; hx.position.set(0, 1.12, .104); noShadow(hx); g.add(hx);
      [-1, 1].forEach(s => { put(g, cone(.08, .26, pl(0x8a6a4a), 10), [s * .13, 2.18, 0], [0, 0, -s * .35]); blob(g, pl(0x8a6a4a), [s * .32, .1, .1], [.16, .07, .18]); });
      put(g, cyl(.05, .07, .14, wood(shade(c[0], -.2)), 8), [0, .1, 0]);
      blob(g, pl(0xffb040, { rough: .4 }), [0, 1.08, .14], [.05, .06, .04]);
      const fs = flatS(0, 1.12, .108);
      eyes = face(g, fs, { er: .09, gap: .16, v: .07, mouth: 'none', by: .06, bx: .12 });
      if (rank >= .35) brows(g, fs, .16, .2);
      if (R1) { [-1, 1].forEach(s => put(g, tor(.12, .018, L ? goldM() : fixed(0x3a2a20)), [s * .16, 1.19, .13])); hat(g, 'mortar', m.hc || [0x2a2a38, 0xffd65a], L, [0, 2.12, -.04], .6); }
      if (R2) { const gw = pl(m.rc || 0x1e2a5a, { rough: .75 }); capeOn(g, gw); for (let i = 0; i < 9; i++) { const a = -1.1 + i * .27; blob(g, fixed(0xffe066, { glow: .4 }), [Math.sin(a) * .76, .9 + Math.cos(a * 1.3) * .2, -.42 - Math.cos(a) * .1], .03); } }
      head = [1.3, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'arc') {
      // (ソーテニャ) the super jump of France: a piece hops over a far-off piece to the hole as far beyond. The body is the arch of the
      // jump — a ∩ of wood with a row of holes and marbles along it, cat's ears on top, a marble flying over on its dotted arc.
      // R a beret, SR a ribbon bow and a pearl necklace
      const bm = L ? goldM() : R2 ? LAC(0x2a1612) : wood(c[0]), sh = new T.Shape(), Ro = .92, Ri = .42;
      sh.moveTo(-Ro, 0); sh.lineTo(-Ro, .7); sh.absarc(0, .7, Ro, Math.PI, 0, true); sh.lineTo(Ro, 0); sh.lineTo(Ri, 0); sh.lineTo(Ri, .7); sh.absarc(0, .7, Ri, 0, Math.PI, false); sh.lineTo(-Ri, 0); sh.closePath();
      const ar = mesh(new T.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 3, curveSegments: 24 }), bm); ar.position.set(0, .06, -.17); g.add(ar);
      const Rm = (Ro + Ri) / 2;
      for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, x0 = Math.cos(a) * Rm, y0 = .76 + Math.sin(a) * Rm; if (i >= 3 && i <= 5) continue; const h = hole(.075); h.rotation.x = Math.PI / 2; h.position.set(x0, y0, .245); g.add(h); if (i === 1 || i === 7 || i === 2 || i === 6) { const mb = marble(.085, COL[i % 6], L); mb.position.set(x0, y0, .29); g.add(mb); } }
      const band = mesh(new T.TorusGeometry(Rm, .1, 6, 40, Math.PI), wood(shade(c[0], -.12))); band.scale.z = .08; band.position.set(0, .76, .235); g.add(band); [-1, 1].forEach(s => K.sq(g, wood(shade(c[0], -.12)), [s * Rm, .42, .235], [.2, .7, .02], .4));
      [0, 1, 2].forEach(i => { const lg = new T.Group(); blob(lg, wood(shade(c[0], -.15)), [0, 0, 0], [.2, .08, .22]); lg.position.set((i ? 1 : -1) * Rm, .05, .1); if (i < 2) g.add(lg); });
      // the apex: the face, cat's ears
      const fs = flatS(0, 1.56, .24);
      [-1, 1].forEach(s => { put(g, cone(.16, .3, bm, 4), [s * .36, 1.86, .0], [0, Math.PI / 4, -s * .3], [1, 1, .5]); put(g, cone(.08, .18, pl(0xffb6cc), 4), [s * .35, 1.84, .1], [0, Math.PI / 4, -s * .3], [1, 1, .3]); });
      eyes = face(g, fs, { er: .085, gap: .2, v: .0, mouth: 'w', mw: .08, by: .1, bx: .13 });
      if (rank >= .45) brows(g, fs, .2, .14);
      // the flying marble and its dotted path
      const fl = marble(.13, COL[2], L); fl.position.set(.62, 2.02, .2); fl.userData.fx = true; g.add(fl);
      for (let i = 0; i < 6; i++) { const t = i / 6, d = blob(g, fixed(0xffd65a, { glow: .5 }), [-.9 + t * 1.4, 1.1 + Math.sin(t * Math.PI) * 1.0, .32], .035); noShadow(d); }
      if (R1) hat(g, 'beret', m.hc || [c[2]], L, [0, 1.98, -.02], .62, 0, -.15);
      if (R2) { const rb = pl(c[2]); blob(g, rb, [-.66, 1.2, .26], [.13, .09, .05], [0, 0, .6]); blob(g, rb, [-.5, 1.32, .26], [.13, .09, .05], [0, 0, -.4]); blob(g, AC, [-.58, 1.26, .28], .05);
      if (R2) { for (let i2 = 0; i2 <= 14; i2++) { const a = Math.PI * i2 / 14; blob(g, pl(i2 % 2 ? 0xfbfaf4 : 0xd8283c, { rough: .8 }), [Math.cos(a) * 1.0, .76 + Math.sin(a) * 1.0, .12], [.16, .16, .22]); } [0, 1, 2].forEach(q => blob(g, pl(q % 2 ? 0xfbfaf4 : 0xd8283c, { rough: .8 }), [1.08, .62 - q * .2, .22], [.14, .12, .1])); }
        for (let i = 0; i < 9; i++) { const a = Math.PI * (.62 + i * .045); blob(g, L ? goldM() : fixed(0xfffaf0, { rough: .2, sheen: 0xffffff, sheenK: .6 }), [Math.cos(a) * Ro * 1.05, .76 + Math.sin(a) * Ro * 1.05 - .05, .28], .045); } }
      head = [1.2, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'king') {
      // (ダイヤヌキ) the king piece (王駒) of Japan's Diamond Game — a tall piece that leaps a whole straight line of pieces:
      // a big pawn with 王 on its front, a ball head (the face), a tanuki's tail. R a kabuto, SR the jinbaori
      const pm = L ? goldM() : R2 ? LAC(0x7a0a1a) : pl(c[0], { rough: .35, sheen: 0xffffff, sheenK: .3 });
      put(g, cyl(.62, .7, .2, pm, 40), [0, .1, 0]); put(g, tor(.62, .06, pm), [0, .22, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.32, .56, .9, pm, 40), [0, .66, 0]); put(g, tor(.36, .08, pm), [0, 1.12, 0], [Math.PI / 2, 0, 0]);
      const hc = V3(0, 1.58, 0), r = .52; blob(g, pm, [hc.x, hc.y, hc.z], r);
      const kt = K.decal('dmking' + (L ? 'g' : ''), 128, 128, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = L ? '#a8701a' : '#fff4dc'; x.font = '900 96px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('王', W / 2, W / 2 + 6); });
      const kp = noShadow(mesh(new T.PlaneGeometry(.42, .42), kt)); kp.position.set(0, .66, .45); kp.rotation.x = -.26; g.add(kp);
      const tl = new T.Group(); blob(tl, pl(0x8a6040), [0, 0, 0], [.18, .36, .18]); blob(tl, pl(0x3a2a20), [0, .3, 0], [.12, .12, .12]); tl.position.set(.36, .5, -.5); tl.rotation.set(-.6, 0, -.5); g.add(tl);
      [-1, 1].forEach(s => { blob(g, pm, [s * .56, .76, .08], [.1, .2, .1], [0, 0, s * .5]); });
      eyes = face(g, ell(hc, [r, r, r]), { er: .085, gap: .2, v: .02, mouth: 'smile', mw: .07, by: .12, bx: .13 });
      const mask = fixed(0x3a2a20, { rough: .6 }); [-1, 1].forEach(s => { const p = ell(hc, [r, r, r])(s * .2, .02); const d = blob(new T.Group(), mask, [0, 0, 0], [.12, .09, .015]); K.stick(g, d, p, -.006); noShadow(d); });
      if (rank >= .6) brows(g, ell(hc, [r, r, r]), .2, .16);
      if (R1) { hat(g, 'kabuto', m.hc || [0x2a2a38, 0xe9b72c], L, [0, 2.0, -.02], .95); held = marble(.16, COL[1], L); held.position.set(-.72, .66, .32); }
      if (R2) { const jb2 = pl(m.rc || 0x2f6a44, { rough: .75 }), wt = fixed(0xf4f0e8, { rough: .8 }); [-1, 1].forEach(s2 => { K.sq(g, jb2, [s2 * .44, .7, .2], [.34, .9, .08], .3, [-.15, 0, s2 * .18]); K.sq(g, wt, [s2 * .29, .7, .26], [.05, .9, .06], .2, [-.15, 0, s2 * .18]); blob(g, jb2, [s2 * .5, 1.12, .0], [.26, .14, .3]); }); }
      if (R2) { const jb = pl(m.rc || 0x2f6a44, { rough: .75 }); blob(g, jb, [0, .7, -.08], [.6, .5, .5]); [-1, 1].forEach(s => blob(g, AC, [s * .26, .98, .36], [.05, .05, .05])); blob(g, fixed(0xf4f0e8), [0, .92, .4], [.18, .04, .03]); }
      head = [1.2, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'tiao') {
      // (ティアオパン) a point of the tiaoqi star (跳棋, 'jump game'): a thick triangle, point down, with its ten holes — black and
      // white marbles in them for the panda's coat; black ears, eye patches, arms and feet. R a conical hat, SR a scarf and sash
      const tm = L ? goldM() : R2 ? LAC(0x8ac8b0, { sheenK: .7 }) : wood(c[0], { under: 0xd8c8a8, uk: .3 }), sh = new T.Shape(), W = 1.0;
      sh.moveTo(-W, .9); sh.lineTo(W, .9); sh.lineTo(0, -.85); sh.closePath();
      const tr = mesh(new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .08, bevelSize: .1, bevelSegments: 3 }), tm); tr.position.set(0, 1.1, -.15); g.add(tr);
      const rows = [[.32, [-.42, -.14, .14, .42].slice(1, 3)], [.0, [-.28, 0, .28]], [-.3, [-.14, .14]], [-.58, [0]]];
      rows.forEach(([dy, xs], ri) => xs.forEach((x0, i) => { const y0 = 1.1 + dy, h = hole(.07); h.rotation.x = Math.PI / 2; h.position.set(x0, y0, .24); g.add(h);
        const mb = marble(.07, (ri + i) % 2 ? 0x1e1c24 : 0xf8f8f4, L); mb.position.set(x0, y0, .26); g.add(mb); }));
      const pk = fixed(0x1e1c24, { rough: .6 });
      [-1, 1].forEach(s => { blob(g, pk, [s * .78, 2.1, -.02], [.18, .18, .1]); blob(g, pk, [s * .72, 1.4, .02], [.12, .24, .12], [0, 0, s * .6]); blob(g, pk, [s * .2, .12, .1], [.17, .1, .2]); });
      put(g, cyl(.06, .1, .2, pk, 10), [0, .2, -.02]);
      const fs = flatS(0, 1.78, .25);
      [-1, 1].forEach(s => { const d = blob(new T.Group(), pk, [0, 0, 0], [.13, .095, .012]); d.position.set(s * .22, 1.76, .246); d.rotation.z = s * -.5; g.add(d); noShadow(d); });
      eyes = face(g, (u, v) => { const r = fs(u, v); r.p.z += .012; return r; }, { er: .07, gap: .22, v: .0, mouth: 'smile', mw: .06, by: .13, bx: .1 });
      blob(g, pk, [0, 1.66, .26], [.05, .035, .02]);
      if (rank >= .75) brows(g, fs, .22, .14);
      if (R1) { hat(g, 'kasa', m.hc || [0xe8c878], L, [0, 2.14, -.04], 1.08); held = marble(.16, 0xf8f8f4, L); held.position.set(-1.0, 1.24, .3); }
      if (R2) { const sc = pl(m.sc || 0xd8433b); put(g, tor(.5, .07, sc), [0, .74, .02], [Math.PI / 2 - .3, 0, 0]); blob(g, sc, [.22, .54, .3], [.08, .22, .04], [0, 0, .3]); K.sq(g, sc, [0, 1.98, .2], [1.6, .1, .06], .4); blob(g, AC, [.6, 1.98, .24], .05); }
      if (R2) { const sc2 = pl(m.sc || 0xd8433b, { rough: .6 }); [-1, 1].forEach(s2 => blob(g, sc2, [s2 * .24, 1.0, .3], [.24, .15, .08], [0, 0, s2 * .35])); blob(g, sc2, [0, 1.0, .34], .1); [-1, 1].forEach(s2 => blob(g, sc2, [s2 * .14, .74, .3], [.07, .2, .04], [0, 0, s2 * .3])); }
      head = [1.3, .8, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'diamarble') {
      // (ダイヤモンブル, UR) the marble king who carries the star board: a big glass marble with a cat's-eye vane, the gold star on
      // its belly; R a crown, SR the board itself as a halo of six coloured points behind, SSR / UR gold, a cape and the stars
      const gm = L ? goldM() : glass(c[0]), sw = pl(c[1], { rough: .3 }), gold = L ? goldM() : pl(c[2], { rough: .35 });
      const hc = V3(0, .95, 0), HR = [.86, .86, .82];
      blob(g, gm, [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => { const t = put(g, tor(.84, .045, sw, Math.PI * .55), [0, .95, 0], [0, s * 1.15 + (s > 0 ? Math.PI : 0), Math.PI * .22]); t.scale.set(1, 1, .97); });
      blob(g, fixed(0xffffff, { rough: .1, glow: .4 }), [-.34, 1.42, .55], [.12, .07, .04], [0, 0, .5]);
      const st = mesh(new T.ExtrudeGeometry(starShape(.26, .15), { depth: .04, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }), gold); st.scale.setScalar(1.25); st.position.set(0, .5, .7); st.rotation.x = -.55; g.add(st);
      [-1, 1].forEach(s => { blob(g, gm, [s * .3, .08, .3], [.17, .11, .2]); blob(g, sw, [s * .86, .9, .2], [.15, .15, .15]); });
      if (R1) { const hg = new T.Group(); HATS.crown(hg, [c[2], 0xffffff], L); hg.scale.setScalar(1.15); hg.position.set(0, 1.72, 0); g.add(hg); }
      if (R2) { const bd = new T.Group(), sh = starShape(1.25, .72); const sb = mesh(new T.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1 }), L ? goldM() : wood(0xe8d0a0)); bd.add(sb);
        const sf = noShadow(mesh(new T.PlaneGeometry(2.5, 2.5), starTex(false))); sf.position.z = .085; bd.add(sf); bd.position.set(0, 1.1, -.62); g.add(bd); }
      eyes = face(g, ell(hc, HR), { er: .1, gap: .3, v: .3, mouth: 'w', mw: .12, by: .12, bx: .17 });
      brows(g, ell(hc, HR), .3, .48);
      if (L) capeOn(g, pl(m.cape || 0x2f6fd0));
      head = [1.0, .8, .1]; top = [0, 2.0, .1, 0];
    } else if (k === 'starhole') {
      // ホシアナ (the rules guide): a hole of the star board itself — a round block of the board's wood with a red point painted on
      // the front (the face), a hole in the top with a big marble sitting in it like a hat
      const bm = wood(0xe8cfa0, { under: 0xc8a878, uk: .3 }); put(g, cyl(.74, .78, 1.0, bm, 48), [0, .56, 0]); put(g, tor(.74, .05, wood(0xc8a878)), [0, 1.06, 0], [Math.PI / 2, 0, 0]);
      put(g, cyl(.36, .3, .06, fixed(0x3a2414, { rough: .9 }), 32), [0, 1.04, 0]);
      const big = marble(.4, COL[0], false); big.position.set(0, 1.36, 0); g.add(big);
      const tri = K.decal('dmguidetri', 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); ['#d8283c', '#2aa058', '#2f6fd0'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); const cx = W * (.2 + i * .3); x.moveTo(cx, H * .2); x.lineTo(cx + 22, H * .8); x.lineTo(cx - 22, H * .8); x.fill(); }); });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .76))); return { p: V3(Math.sin(a) * .765, .62 + v, Math.cos(a) * .765), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      const td = K.hugDecal(fs, 0, -.3, .9, .3, tri, .004); K.stick(g, td.m, td.s, td.lift);
      [-1, 1].forEach(s => { blob(g, bm, [s * .84, .66, .08], [.1, .2, .1], [0, 0, s * .5]); const f = marble(.13, COL[3 + (s > 0 ? 0 : 1)], false); f.position.set(s * .9, .44, .2); g.add(f); blob(g, wood(0xc8a878), [s * .34, .06, .26], [.18, .07, .2]); });
      eyes = face(g, fs, { er: .1, gap: .25, v: .06, mouth: 'open', mw: .09, by: .12, bx: .16 });
      head = [1.2, .8, .1]; top = [0, 1.9, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'diamarble') blob(g, goldM(), k === 'camp' ? [.36, .3, .47] : k === 'arc' ? [0, 1.32, .27] : k === 'tiao' ? [.5, 1.6, .26] : k === 'star' ? [0, .62, .12] : [.36, .4, .6], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'diamarble' || k === 'star' ? 1.5 : 1.3);
    if (k !== 'starhole') TU(g, tier, k === 'star' || k === 'diamarble' ? { y: 1.2, r: 1.35 } : k === 'camp' || k === 'arc' ? { y: 1.1, r: 1.2 } : { y: 1.1, r: 1.05 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('diamond', body);
  // ホシアナ: the rules course's guide (images/atlas/av/starhole-1.webp — node tools/boss-render.js --id starhole-1)
  AtlasBoss3D.guide('starhole', 'diamond', { body: 'starhole', c: [0xe8cfa0, 0xffffff, 0xd8283c] });
})();
