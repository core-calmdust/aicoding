/* アトラモの体 — カーリングリバーシ（icereversi）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する
   （手順は claude/atlamo-howto.md）。2026-12-09 ユーザー「相手のアトラモを用意して」：7体それぞれの体がこのゲームの別の要素そのもの —
     1 イシラッコ＝白黒の石（ラッコは石を持ち歩く）／2 フロペン＝堀に浮かぶ流氷のかけら／3 ティーホー＝的（ハウス）を抱えた丸いフクロウ／
     4 マスクマ＝8×8のマス目のクッションの体に丸い頭／5 ホリッカク＝盤を囲む堀の水（流氷を背に乗せたイッカク）／6 カベイウチ＝種目「氷河の壁」の壁から顔を出すセイウチ／
     7 エイルサフィン（UR）＝エイルサ・クレイグ島の花崗岩のカーリングストーン（島はニシツノメドリの繁殖地）。
   段階：N 素の姿、R 職人の品・持ち物、SR 素材の格上げ（漆・銀の霜）、SSR/UR 金と宝石（頭の後ろに金の石の弧）。
   ルールの案内役ハウザラシ（下の seal）：
   ハウザラシ / Housel：氷の盤に住むアザラシ。座っている流氷がカーリングの的（ハウス：青い輪と赤い円）で、ヒレで白黒の石を
   掲げている。カーリングの故郷スコットランドのタータンのベレー（タム）とマフラー。
   画像は node tools/boss-render.js --id hauzarashi-1。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, noShadow, pl, fixed, cyl, tor, put } = AtlasBoss3D.kit;
  // a tartan cloth (the curling homeland's): navy and green checks with red and white lines
  const tartan = () => {
    const tex = K.X && K.X.canvasTex ? K.X.canvasTex('ir-tartan', 128, 128, (c, W) => {
      c.fillStyle = '#1f3f7a'; c.fillRect(0, 0, W, W);
      c.fillStyle = 'rgba(30,110,70,.85)'; [0, 64].forEach(o => { c.fillRect(o + 8, 0, 36, W); c.fillRect(0, o + 8, W, 36); });
      c.fillStyle = 'rgba(16,30,60,.55)'; [0, 64].forEach(o => { c.fillRect(o + 20, 0, 12, W); c.fillRect(0, o + 20, W, 12); });
      c.fillStyle = '#d8333a'; [0, 64].forEach(o => { c.fillRect(o + 54, 0, 4, W); c.fillRect(0, o + 54, W, 4); });
      c.fillStyle = 'rgba(255,255,255,.8)'; [0, 64].forEach(o => { c.fillRect(o + 2, 0, 2, W); c.fillRect(0, o + 2, W, 2); });
    }) : null;
    if (tex) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(2, 2); }
    return tex ? M({ map: tex, roughness: .9 }) : pl(0x1f3f7a, { rough: .9 });
  };
  const { gemM, cone, tierUp, craftRing, nacreM, GOLDM, shade, INK, HATS } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR): a deep gold (the kit's goldM is pale); SR: lacquer and frosted silver; R: the craftsman's brass
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o));
  const BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 });
  const SILVER = () => fixed(0xdfe8f2, { under: 0x8a9ab0, uk: .45, sheen: 0xffffff, sheenK: .7, rough: .2 });
  const ICE = (hex = 0xbfe6fb, o) => fixed(hex, Object.assign({ under: 0x6ab4e0, uk: .55, sheen: 0xffffff, sheenK: .7, rough: .16 }, o));
  const BLACK = 0x17181c, WHITE = 0xf6f4ee;
  const hatOn = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .25); noShadow(b); g.add(b); });
  // a reversi disc lying flat (radius r): black below, the given colour up; gold at the treasure grade
  const stone = (r, up, gold) => { const d = new T.Group(), h = r * .2; put(d, cyl(r, r, h, gold ? goldM() : fixed(up === 'b' ? WHITE : BLACK, { rough: .3 }), 28), [0, -h / 2, 0]); put(d, cyl(r, r, h, gold ? goldM() : fixed(up === 'b' ? BLACK : WHITE, { rough: .3 }), 28), [0, h / 2, 0]); return d; };
  // the house (curling's target) painted on a round face: the blue twelve-foot ring, white, the red four-foot circle, the tee in the middle
  const houseTex = gold => K.decal('irhouse' + (gold ? 'g' : ''), 256, 256, (x, W) => { const c = W / 2; x.clearRect(0, 0, W, W);
    [[.5, gold ? '#e8b440' : '#2f6fc8'], [.43, '#f6fafd'], [.3, gold ? '#fff0c0' : '#f6fafd'], [.22, gold ? '#c8282e' : '#e0463c'], [.1, '#f6fafd'], [.035, gold ? '#8a5a1a' : '#1f3f7a']].forEach(([k, col]) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, W * k, 0, 7); x.fill(); });
    x.strokeStyle = 'rgba(20,50,100,.35)'; x.lineWidth = 2; [.5, .3, .22, .1].forEach(k => { x.beginPath(); x.arc(c, c, W * k - 1, 0, 7); x.stroke(); }); });
  // the 8 × 8 ice with a few discs on it (the front of マスクマ)
  const gridTex = gold => K.decal('irgrid' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.fillStyle = gold ? '#fff2c8' : '#eef6fb'; x.fillRect(0, 0, W, W);
    const c = W / 2; x.fillStyle = gold ? 'rgba(232,180,64,.35)' : 'rgba(60,130,215,.22)'; x.beginPath(); x.arc(c, c, W * .32, 0, 7); x.fill(); x.fillStyle = gold ? 'rgba(200,40,40,.35)' : 'rgba(226,70,60,.28)'; x.beginPath(); x.arc(c, c, W * .13, 0, 7); x.fill();
    x.strokeStyle = gold ? '#b8862a' : '#8fb8d8'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { const q = i * W / 8; x.beginPath(); x.moveTo(q, 0); x.lineTo(q, W); x.stroke(); x.beginPath(); x.moveTo(0, q); x.lineTo(W, q); x.stroke(); }
    [[2, 6, 1], [5, 6, 0], [6, 5, 1], [1, 5, 0], [6, 6, 1]].forEach(([i, j, b]) => { const u = (i + .5) * W / 8, v = (j + .5) * W / 8; x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(u + 2, v + 3, W / 19, 0, 7); x.fill(); x.fillStyle = b ? '#17181c' : '#fbfaf6'; x.beginPath(); x.arc(u, v, W / 19, 0, 7); x.fill(); }); });
  // the glacier wall's strata: bands of blue ice with bubbles
  const strataTex = (gold, silver) => K.decal('irstrata2' + (gold ? 'g' : silver ? 's' : ''), 256, 256, (x, W) => {
    // (2026-12-09 glacier: wavy, uneven bands of old blue ice, darker crevasses running down, bubbles — not ruled stripes)
    const cols = gold ? ['#f6d27a', '#e8b440', '#fff0c0', '#d8a030'] : silver ? ['#eef4fa', '#cfdcea', '#ffffff', '#b8c8da'] : ['#d8f0fb', '#86c4e8', '#bfe4f6', '#5fa8d8'];
    let q = 777; const rn = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    x.fillStyle = cols[0]; x.fillRect(0, 0, W, W);
    let y = -10, i = 0; while (y < W + 20) { const h = 14 + rn() * 30, a = 3 + rn() * 7, f = .02 + rn() * .03, ph = rn() * 9; x.fillStyle = cols[i % 4]; x.beginPath(); x.moveTo(0, W + 40);
      for (let u = 0; u <= W; u += 8) x.lineTo(u, y + Math.sin(u * f + ph) * a + Math.sin(u * f * 2.7 + ph) * a * .4); x.lineTo(W, W + 40); x.closePath(); x.fill(); y += h; i++; }
    if (!gold && !silver) { x.strokeStyle = 'rgba(30,90,150,.35)'; for (let k = 0; k < 6; k++) { let u = rn() * W, v = rn() * W * .4; x.lineWidth = 1 + rn() * 2.5; x.beginPath(); x.moveTo(u, v); for (let j = 0; j < 6; j++) { u += (rn() - .5) * 14; v += 12 + rn() * 18; x.lineTo(u, v); } x.stroke(); } }
    x.fillStyle = 'rgba(255,255,255,.6)'; for (let k = 0; k < 40; k++) { x.beginPath(); x.arc((k * 71) % W, (k * 131) % W, 1.5 + (k % 3), 0, 7); x.fill(); } });
  // SSR / UR: the halo's ornaments are gold discs, each half black (a reversi stone mid-flip)
  const MOTIF = (g, gm, p, a, i) => { const d = new T.Group(); put(d, cyl(.16, .16, .05, gm, 24), [0, 0, 0]); put(d, cyl(.165, .165, .02, fixed(i % 2 ? BLACK : WHITE, { rough: .3 }), 24), [0, .035, 0]); d.position.set(p[0], p[1], p[2] + .04); d.rotation.set(Math.PI / 2, 0, a); d.traverse(q => { if (q.isMesh) q.castShadow = false; }); g.add(d); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .1, ring: false, dais: 0, arc: [Math.PI * .16, Math.PI * .84] }, o));
  // SSR / UR: a mother-of-pearl band set with gems round a round face (radius r at p, facing +z)
  const gemBand = (g, p, r, n = 14) => { put(g, tor(r, .07, nacreM()), p); put(g, tor(r + .075, .015, GOLDM()), p); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0][i % 3]), [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + .06], .045); } };
  const feet = (g, col, x = .3, y = .07, z = .16) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, z], [.17, .08, .2]));
  // glacier pieces (2026-12-09 user 「アトラモ：もうちょっと氷河とかそういう要素を取り入れたい」 for ティーホー・マスクマ・カベイウチ):
  // a faceted floe of glacier ice with a snow crust to stand on, a row of icicles, a cluster of ice crystals, a snow cap
  const SNOW = () => pl(0xfbfdff, { rough: .95 });
  const floe = (g, r, y = .02, gold) => { const o = mesh(new T.DodecahedronGeometry(1, 0), gold ? goldM() : ICE(0x9fd6f2, { rough: .12 })); o.scale.set(r, .16, r * .8); o.position.set(0, y - .06, .05); o.rotation.y = .4; g.add(o);
    const cr = mesh(new T.DodecahedronGeometry(1, 1), SNOW()); cr.scale.set(r * .88, .05, r * .7); cr.position.set(0, y + .06, .05); cr.rotation.y = 1.1; noShadow(cr); g.add(cr); return o; };
  const icicles = (g, x0, x1, y, z, n, m) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, h = .09 + ((i * 7) % 5) * .035; put(g, cone(.026 + ((i * 3) % 2) * .01, h, m || ICE(0xd8f2ff, { rough: .1 }), 6), [x0 + (x1 - x0) * t, y - h / 2, z], [Math.PI, 0, 0]); } };
  const crystals = (g, p, s, m) => { [[0, 1, 0, 0], [-.42, .7, .1, .5], [.4, .62, -.08, -.55], [.12, .5, .3, -.2]].forEach(([x, h, z, a], i) => { const o = mesh(new T.OctahedronGeometry(1, 0), m || ICE(i % 2 ? 0xbfeafc : 0x8fd0f0, { rough: .08 })); o.scale.set(.1 * s, .32 * h * s, .1 * s); o.position.set(p[0] + x * .22 * s, p[1] + .3 * h * s, p[2] + z * .22 * s); o.rotation.z = a; o.rotation.y = i; g.add(o); }); };
  const snowCap = (g, p, sc) => { const o = blob(g, SNOW(), p, sc); noShadow(o); return o; };
  function body(sp, tier) {
    const m = sp.m, k = m.body;
    if (k !== 'seal') return bossBody(sp, tier);
    const g = new T.Group(), c = m.c || [0xdfe5ee, 0x2f86c8, 0xe0463c];
    // the ice floe: a chunky, faceted slab of clear blue ice, snow on top, the house painted on it
    const ice = fixed(0xbfe6fb, { under: 0x6ab4e0, uk: .55, sheen: 0xffffff, sheenK: .7, rough: .18 });
    const fl = new T.Group();
    put(fl, cyl(1.12, 1.0, .34, ice, 9), [0, 0, 0], [0, .2, 0]);
    put(fl, cyl(1.1, 1.12, .06, pl(0xfbfdff, { rough: .95 }), 9), [0, .19, 0], [0, .2, 0]);
    const ring = (r0, r1, hex, y) => { const geo = new T.RingGeometry(r0, r1, 48); geo.rotateX(-Math.PI / 2); const o = mesh(geo, fixed(hex, { rough: .6 })); o.position.y = y; noShadow(o); fl.add(o); };
    ring(.5, .86, 0x3a7fd0, .224); ring(.86, .9, 0x1f5aa8, .225); ring(0, .36, 0xe0463c, .224); ring(.36, .39, 0xb02a26, .225); ring(0, .05, 0xffffff, .226);
    fl.position.set(0, .17, 0); fl.rotation.x = .16; fl.scale.set(.95, 1, .95); g.add(fl);
    const sg = new T.Group(); sg.scale.setScalar(1.22); sg.position.set(0, -.04, -.3); g.add(sg);
    // the seal: a plump grey-white body with a few darker speckles, sitting up on the floe
    const FUR = c[0], SPOT = 0x9aa6b8;
    blob(sg, pl(FUR, { rough: .95 }), [0, .78, -.05], [.66, .5, .56]);
    blob(sg, pl(0xf6f8fb, { rough: .95 }), [0, .72, .3], [.46, .38, .28]);
    [[-.42, .9, -.32, .07], [.36, 1.02, -.38, .06], [.5, .74, -.2, .05], [-.2, 1.1, -.46, .05], [.1, .6, -.56, .06]].forEach(([x0, y0, z0, r]) => noShadow(blob(sg, pl(SPOT), [x0, y0, z0], [r, r, r * .4])));
    // the rear flippers fanned out behind, on the ice
    [-1, 1].forEach(s => blob(sg, pl(0xb8c2d0), [s * .2, .42, -.66], [.14, .05, .24], [0, s * .5, 0]));
    // the head: round, with the big dark eyes and the whiskered muzzle of a harbour seal
    const hc = V3(0, 1.46, .1), HR = [.46, .42, .42];
    blob(sg, pl(FUR, { rough: .95 }), [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => blob(sg, pl(0xffffff, { rough: .95 }), [s * .1, 1.31, .45], [.13, .1, .1]));
    blob(sg, fixed(0x2a2233, { rough: .35 }), [0, 1.39, .53], [.07, .05, .04]);
    [-1, 1].forEach(s => [.08, -.04].forEach(dy => { const w = mesh(new T.CylinderGeometry(.006, .006, .26, 5), fixed(0x6a7280)); w.position.set(s * .24, 1.31 + dy, .5); w.rotation.set(0, 0, Math.PI / 2 + s * dy * 1.6); noShadow(w); sg.add(w); }));
    const eyes = face(sg, ell(hc, HR), { er: .095, gap: .17, v: .07, mouth: 'none', by: .12, bx: .12 });
    // the knitted scarf (tartan) round the neck, one end hanging down the front
    const tm = tartan();
    put(sg, tor(.4, .09, tm), [0, 1.08, .04], [Math.PI / 2 + .1, 0, 0]);
    blob(sg, tm, [.2, .82, .4], [.09, .22, .04], [0, 0, .15]);
    // the tam o' shanter (a tartan beret with a red pompom), tipped to one side
    const hat = new T.Group();
    blob(hat, tm, [0, .08, 0], [.42, .12, .4]); put(hat, tor(.3, .04, pl(0x1f3f7a)), [0, 0, 0], [Math.PI / 2, 0, 0]);
    blob(hat, pl(c[2], { rough: 1 }), [0, .22, 0], .09);
    hat.position.set(.06, 1.82, .02); hat.rotation.set(-.1, 0, -.22); sg.add(hat);
    // the front flippers: the left one on the belly, the right one up, holding a disc — black below, white on top
    blob(sg, pl(0xb8c2d0), [-.5, .76, .28], [.1, .22, .1], [.3, 0, .7]);
    blob(sg, pl(0xb8c2d0), [.6, 1.02, .2], [.1, .24, .1], [0, 0, -.5]);
    const dk = new T.Group();
    put(dk, cyl(.2, .2, .04, fixed(0x1b1c1f, { rough: .3 }), 32), [0, -.02, 0]);
    put(dk, cyl(.2, .2, .04, fixed(0xf6f4ee, { rough: .3 }), 32), [0, .02, 0]);
    dk.position.set(.74, 1.3, .3); dk.rotation.set(1.15, 0, -.35); sg.add(dk);
    K.sparkle(sg, [.98, 1.52, .32], .05);
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 2.35, 0, 0];
    return alive(g, eyes);
  }
  function bossBody(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.2, .8, .1], top = [0, 2.1, 0, 0], held = null;
    if (k === 'disc') {
      // (イシラッコ) a reversi disc standing on its edge — the white face in front, black behind — with the sea otter's round ears,
      // whiskered muzzle, paws and tail (otters carry a favourite stone). R: a brass rim and a little stone in its paws,
      // SR: black lacquer and a silver rim, SSR / UR: gold set with mother-of-pearl
      const fm = L ? goldM() : R2 ? LAC(0xfbfaf6) : fixed(WHITE, { rough: .3 }), bm = L ? goldM() : R2 ? LAC(0x07080c) : fixed(BLACK, { rough: .3 });
      put(g, cyl(.8, .8, .2, fm, 48), [0, .98, .1], [Math.PI / 2, 0, 0]); put(g, cyl(.8, .8, .2, bm, 48), [0, .98, -.1], [Math.PI / 2, 0, 0]);
      if (R1 && !L) put(g, tor(.8, .035, R2 ? SILVER() : BRASS()), [0, .98, 0]);
      if (L) gemBand(g, [0, .98, .2], .7);
      const fur = pl(0x8a6248, { rough: .95 }), pale = pl(0xe8d8c4, { rough: .95 });
      [-1, 1].forEach(s => { blob(g, fur, [s * .5, 1.7, .02], [.14, .13, .09]); blob(g, pale, [s * .5, 1.7, .08], [.07, .07, .03]); });
      blob(g, pale, [0, .82, .2], [.24, .15, .06]); blob(g, fixed(0x2a2026), [0, .9, .25], [.07, .05, .03]);
      [-1, 1].forEach(s => [.04, -.04].forEach(dy => { const w = mesh(new T.CylinderGeometry(.006, .006, .26, 5), fixed(0x6a6060)); w.position.set(s * .26, .84 + dy, .24); w.rotation.set(0, 0, Math.PI / 2 + s * dy * 2); noShadow(w); g.add(w); }));
      const tl = blob(g, fur, [.0, .3, -.5], [.16, .1, .42]); tl.rotation.x = -.5;
      [-1, 1].forEach(s => blob(g, fur, [s * .3, .52, .32], [.12, .1, .14]));
      feet(g, 0x6a4a36, .32, .07, .05);
      const fs = flatS(0, .98, .201);
      eyes = face(g, fs, { er: .09, gap: .22, v: .14, mouth: 'none', by: .06, bx: .14 });
      if (R1) { held = stone(.16, 'b', L); held.rotation.set(1.3, 0, 0); held.position.set(0, .5, .42); }
      head = [1.1, .8, .1]; top = [0, 1.85, 0, 0];
    } else if (k === 'floe') {
      // (フロペン) a chunk of drift ice from the moat — faceted, clear blue, snow on top — with the penguin's beak, flippers and
      // feet. R: a red knitted scarf, SR: the ice cut like crystal with a silver frost crown, SSR / UR: gold-veined ice and gems
      const im = L ? fixed(0xd8f0ff, { under: 0xe2a62a, uk: .6, sheen: 0xfff0b0, sheenK: .8, rough: .1 }) : R2 ? ICE(0xcdeeff, { sheenK: .9, rough: .06 }) : ICE();
      const ch = mesh(new T.DodecahedronGeometry(.82, 0), im); ch.scale.set(1, 1.18, .9); ch.position.set(0, .98, 0); ch.rotation.set(.1, .3, .05); g.add(ch);
      const sn = mesh(new T.DodecahedronGeometry(.62, 0), pl(0xfbfdff, { rough: .95 })); sn.scale.set(1.1, .34, .95); sn.position.set(0, 1.86, -.02); sn.rotation.y = .5; g.add(sn);
      blob(g, pl(0x1d2430), [0, 1.0, -.56], [.56, .7, .16]);   // the penguin's dark back seen through the ice
      [-1, 1].forEach(s => blob(g, pl(0x1d2430), [s * .82, 1.0, 0], [.09, .34, .16], [0, 0, s * .5]));
      put(g, cone(.09, .3, fixed(0xf4a020, { rough: .4 }), 12), [0, 1.2, .82], [Math.PI / 2, 0, 0]);
      feet(g, 0xf4a020, .28, .05, .2);
      const fs = ell(V3(0, 1.1, 0), [.8, .9, .76]);
      eyes = face(g, fs, { er: .085, gap: .2, v: .2, mouth: 'none', by: .06, bx: .14 });
      if (R1) { const sc = pl(R2 ? 0x1f3f7a : 0xd8333a, { rough: .95 }); put(g, tor(.6, .08, sc), [0, .62, .04], [Math.PI / 2 + .1, 0, 0]); blob(g, sc, [.3, .4, .62], [.09, .2, .04], [0, 0, .2]); }
      if (R2) for (let i = 0; i < 7; i++) { const a = Math.PI * (.15 + i / 6 * .7), sp2 = mesh(new T.ConeGeometry(.05, .18 + (i % 2) * .1, 5), L ? goldM() : SILVER()); sp2.position.set(Math.cos(a) * .42, 2.0 + Math.sin(a) * .08, Math.sin(a) * .1 - .05); sp2.rotation.z = a - Math.PI / 2; noShadow(sp2); g.add(sp2); }
      if (L) for (let i = 0; i < 6; i++) blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0][i % 3]), [Math.cos(i) * .55, .7 + i * .16, .62], .05);
      head = [1.1, .8, .1]; top = [0, 2.15, 0, 0];
    } else if (k === 'house') {
      // (ティーホー) a round little owl — owls wear a round facial disc, this one hugs the house (curling's target: the blue ring,
      // the red circle, the tee) to its tummy in both wings like a big round badge. 2026-12-09 user 「もっと可愛い方面で」: a plump
      // egg of soft feathers with a big pale face instead of the stiff target-shield. R: a brass rim and a little brush,
      // SR: a lacquered rim and the judge's mortarboard, SSR / UR: gold feathers and a gem-set badge
      // glacier (2026-12-09): a snowy owl (white with soft blue-grey bars) standing on a floe, ice crystals at its side, frost on the tufts
      const fw = L ? goldM() : pl(R2 ? 0xc6dcee : 0xe4ecf4, { rough: .95 }), cr = pl(0xffffff, { rough: .95 });
      blob(g, fw, [0, 1.0, 0], [.8, .9, .74]);
      blob(g, cr, [0, .78, .28], [.58, .58, .48]);
      if (!L) [[-.62, 1.1, .36], [.64, 1.04, .34], [-.74, .78, .24], [.76, .72, .22], [-.5, 1.56, .36], [.52, 1.58, .34], [-.8, 1.3, -.02], [.8, 1.26, 0], [-.3, 1.78, .2], [.32, 1.8, .2], [-.66, .5, .34], [.68, .46, .32]].forEach(([x, y, z], i) => { const d = V3(x / .8, (y - 1) / .9, z / .74).normalize(), p = V3(d.x * .8, 1 + d.y * .9, d.z * .74), n = V3(d.x / .8, d.y / .9, d.z / .74).normalize(); const o = blob(g, pl(R2 ? 0x56769a : 0x8aa2bc, { rough: .95 }), [p.x, p.y, p.z], [.085, .03, .012]); o.position.addScaledVector(n, -.004); o.lookAt(o.position.clone().add(n)); o.rotateZ(i % 2 ? .25 : -.25); noShadow(o); });
      floe(g, .9, .02, L);
      crystals(g, [.84, .06, .2], 1.5);
      const fc = V3(0, 1.34, .36), FR = [.54, .38, .36];
      blob(g, cr, [fc.x, fc.y, fc.z], FR);
      [-1, 1].forEach(s => { const tf = blob(g, fw, [s * .44, 1.8, .02], [.13, .22, .1]); tf.rotation.z = -s * .5; const ic = mesh(new T.OctahedronGeometry(1, 0), ICE(0xbfeafc, { rough: .08 })); ic.scale.set(.05, .11, .05); ic.position.set(s * .53, 2.0, .02); ic.rotation.z = -s * .5; g.add(ic); });
      put(g, cone(.075, .18, fixed(0xf0a830, { rough: .4 }), 12), [0, 1.2, .74], [Math.PI / 2 + .5, 0, 0]);
      const rm = L ? goldM() : R2 ? LAC(0x1f3f7a) : R1 ? BRASS() : fixed(0xdfe8f2, { rough: .4 });
      const hb = new T.Group(); put(hb, cyl(.46, .46, .08, rm, 48), [0, 0, 0], [Math.PI / 2, 0, 0]);
      const hd = noShadow(mesh(new T.CircleGeometry(.42, 48), houseTex(L))); hd.position.z = .042; hb.add(hd);
      if (L) gemBand(hb, [0, 0, .045], .46, 12);
      hb.position.set(0, .7, .74); hb.rotation.x = -.14; g.add(hb);
      [-1, 1].forEach(s => { const w = blob(g, fw, [s * .62, .8, .46], [.17, .34, .2]); w.rotation.set(.2, 0, s * .55); });
      feet(g, 0x6a6e76, .26, .1, .24);
      const fs = ell(fc, FR);
      eyes = face(g, fs, { er: .12, gap: .2, v: .03, mouth: 'none', by: .07, bx: .09 });
      if (R2) hatOn(g, 'mortar', [L ? 0xe2a62a : 0x1d2133, 0xe0463c], L, [0, 1.9, 0], .74);
      if (R1) { held = new T.Group(); put(held, cyl(.025, .025, .8, fixed(0x6a4a30), 8), [0, .4, 0]); K.sq(held, pl(R2 ? 0x1f3f7a : 0xd8333a, { rough: .95 }), [0, .02, 0], [.3, .1, .12], .4); held.position.set(-1.0, .3, .3); held.rotation.z = .3; }
      head = [1.2, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'board') {
      // (マスクマ) a chubby polar bear whose body is a soft cushion of the 8 × 8 ice board (the grid, the house, a few discs), with
      // a round bear head on top and paws hugging the board's sides. 2026-12-09 user 「もっと可愛い方面で」: the face moved off the
      // grid onto its own round head. R: brass corner caps and an ushanka, SR: the board in a lacquered (glacier-blue) frame,
      // SSR / UR: a gold frame with gems
      const sm = L ? goldM() : R2 ? LAC(0x2f6fa8) : ICE(0xcfeefc);
      K.sq(g, sm, [0, .74, 0], [1.44, 1.3, .76], .22);
      const gt = noShadow(mesh(new T.PlaneGeometry(1.2, 1.08), gridTex(L))); gt.position.set(0, .74, .382); g.add(gt);
      if (R1 && !L) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => K.sq(g, R2 ? SILVER() : BRASS(), [sx * .66, .74 + sy * .58, .3], [.16, .16, .16], .3));
      if (L) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0, 0xe0463c][i]), [sx * .66, .74 + sy * .58, .4], .07));
      const fur = pl(0xfbf9f4, { rough: .95 }), pink = pl(0xf4c4c4, { rough: .95 });
      const hc = V3(0, 1.74, .06), HR = [.6, .52, .5];
      blob(g, fur, [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => { blob(g, fur, [s * .42, 2.14, 0], [.16, .15, .11]); blob(g, pink, [s * .42, 2.14, .07], [.08, .08, .04]); });
      blob(g, pl(0xf2ece2, { rough: .95 }), [0, 1.6, .5], [.22, .15, .12]); blob(g, fixed(0x26262e, { rough: .35 }), [0, 1.67, .6], [.08, .055, .045]);
      [-1, 1].forEach(s => { blob(g, fur, [s * .76, .98, .26], [.17, .22, .18]); blob(g, fur, [s * .42, .14, .3], [.2, .1, .22]); blob(g, pink, [s * .42, .14, .5], [.08, .05, .03]); });
      const fs = ell(hc, HR);
      eyes = face(g, fs, { er: .1, gap: .2, v: .1, mouth: 'none', by: .1, bx: .1 });
      if (R1) hatOn(g, 'ushanka', [L ? 0xe2a62a : R2 ? 0x2f6fa8 : 0x8a6a4a, 0xf6f4ee], L, [0, 2.18, 0], .72);
      // glacier (2026-12-09): snow drifted on the slab's shoulders, icicles under its top edge, a floe underfoot, crystals beside
      [-1, 1].forEach(s => { snowCap(g, [s * .5, 1.4, .02], [.3, .07, .4]); icicles(g, s * .44, s * .7, 1.36, .39, 3); });
      snowCap(g, [.06, 2.2, .06], [.26, .06, .22]);
      floe(g, 1.0, .02, L);
      crystals(g, [-.92, .06, .12], 1.15);
      head = [1.3, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'moat') {
      // (ホリッカク) the moat's water round the board, made a narwhal: a glossy deep-blue body with the moat's ripples, drift ice
      // riding on its back, the spiral tusk; a ring of water round its foot. R: a brass-banded tusk, SR: lacquered navy with silver
      // foam, SSR / UR: a gold tusk and gems in the ice
      const wm = L ? LAC(0x0e3a6a, { sheen: 0xfff0b0 }) : R2 ? LAC(0x0a2a5a) : fixed(0x14507e, { under: 0x0a2a4a, uk: .4, sheen: 0x9fe3ff, sheenK: .5, rough: .2 });
      blob(g, wm, [0, .95, 0], [.78, .82, .7]);
      blob(g, pl(0xd8e4ee, { rough: .8 }), [0, .82, .42], [.5, .52, .3]);
      for (let i = 0; i < 9; i++) noShadow(blob(g, fixed(0xbfe6fb, { rough: .3 }), [Math.cos(i * 1.9) * .55, .9 + Math.sin(i * 2.3) * .5, -.2 - (i % 3) * .1], [.05, .02, .02]));
      const fl = (x, y, z, s) => { const o = mesh(new T.DodecahedronGeometry(s, 0), ICE()); o.scale.y = .45; o.position.set(x, y, z); o.rotation.y = x * 3; g.add(o); };
      fl(-.3, 1.72, -.15, .22); fl(.28, 1.66, -.3, .17); fl(.05, 1.76, -.42, .13);
      const tusk = new T.Group(), tm = L ? goldM() : fixed(0xf4ecd8, { rough: .4 }); put(tusk, cone(.07, 1.0, tm, 12), [0, .5, 0]);
      for (let i = 0; i < 6; i++) put(tusk, tor(.06 - i * .009, .012, R1 && !L ? BRASS() : tm), [0, .1 + i * .15, 0], [Math.PI / 2, 0, i * .4]);
      tusk.position.set(.12, 1.42, .55); tusk.rotation.set(.9, 0, -.35); g.add(tusk);
      [-1, 1].forEach(s => blob(g, wm, [s * .8, .78, .1], [.1, .26, .16], [0, 0, s * .6]));
      const fk = new T.Group(); [-1, 1].forEach(s => blob(fk, wm, [s * .2, 0, 0], [.24, .06, .14], [0, s * .4, 0])); fk.position.set(0, .3, -.74); g.add(fk);
      put(g, tor(.86, .07, R2 ? SILVER() : fixed(0x3a8fc8, { sheen: 0xffffff, sheenK: .6, rough: .2 })), [0, .1, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, o = mesh(new T.OctahedronGeometry(.08, 0), ICE()); o.position.set(Math.cos(a) * .9, .16, Math.sin(a) * .9); g.add(o); }
      if (L) for (let i = 0; i < 3; i++) blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0][i]), [[-.3, .28, .05][i], [1.78, 1.72, 1.82][i], [-.15, -.3, -.42][i] + .1], .05);
      const fs = ell(V3(0, .95, 0), [.78, .82, .7]);
      eyes = face(g, fs, { er: .08, gap: .26, v: .16, mouth: 'none', by: .06, bx: .14 });
      if (rank >= .6) brows(g, fs, .26, .3);
      head = [1.1, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'wall') {
      // (カベイウチ) a plump walrus peeking over the glacier wall of the 氷河の壁 event — its body is the wall (banded blue glacier
      // ice, snow on top), its round head and flippers rest on the top, the short tusks hang over the edge; a corner hole of dark
      // water at its foot. 2026-12-09 user 「もっと可愛い方面で」: the face moved off the wall onto its own round head.
      // R: a horned helmet of the north, SR: frosted silver ice with crenels, SSR / UR: gold strata and gems
      K.sq(g, L ? goldM() : R2 ? SILVER() : ICE(0xa8dcf4), [0, .66, 0], [1.6, 1.2, .8], .14);
      const st = noShadow(mesh(new T.PlaneGeometry(1.46, 1.08), strataTex(L, R2 && !L))); st.position.set(0, .66, .402); g.add(st);
      K.sq(g, pl(0xfbfdff, { rough: .95 }), [0, 1.28, 0], [1.68, .12, .86], .3);
      // glacier (2026-12-09): a lumpy snow cornice with icicles over the front, ice spires behind, faceted blocks calved at the foot,
      // the dark water with drift ice
      [[-.62, .12], [-.3, .1], [.3, .1], [.64, .13]].forEach(([x, h]) => snowCap(g, [x, 1.34, .3], [.2, h, .16]));
      icicles(g, -.74, -.3, 1.24, .44, 4); icicles(g, .3, .74, 1.24, .44, 4);
      if (!R2) [[-.62, .34, -.2, .2], [.66, .28, -.25, -.2], [-.3, .22, -.32, .1]].forEach(([x, h, z, a]) => { const o = mesh(new T.OctahedronGeometry(1, 0), ICE(0x8fd0f0, { rough: .1 })); o.scale.set(.14, h, .12); o.position.set(x, 1.34 + h * .7, z); o.rotation.z = a; g.add(o); });
      if (R2) [-1, 1].forEach(s => K.sq(g, L ? goldM() : SILVER(), [s * .66, 1.42, 0], [.26, .2, .78], .2));
      [[-.86, .14, .3, .2], [-.72, .1, .5, .14], [.86, .16, .1, .18]].forEach(([x, y, z, r], i) => { const o = mesh(new T.DodecahedronGeometry(r, 0), ICE(i % 2 ? 0xbfeafc : 0x9fd6f2, { rough: .1 })); o.position.set(x, y, z); o.rotation.set(i, i * 2, 0); g.add(o); });
      { const wg = new T.CircleGeometry(1, 20); const pa = wg.attributes.position; for (let i = 1; i < pa.count; i++) { const f = 1 + .07 * Math.sin(i * 1.3) + .04 * Math.cos(i * 2.9); pa.setXY(i, pa.getX(i) * f, pa.getY(i) * f); } wg.rotateX(-Math.PI / 2); const w = mesh(wg, fixed(0x14537e, { sheen: 0x9fe3ff, sheenK: .6, rough: .05 })); w.scale.set(.4, 1, .3); w.position.set(.56, .02, .72); noShadow(w); g.add(w); }
      [[.46, .74, .08], [.7, .64, .06]].forEach(([x, z, r]) => { const o = mesh(new T.DodecahedronGeometry(r, 0), ICE(0xe6f7ff, { rough: .2 })); o.scale.y = .45; o.position.set(x, .05, z); o.rotation.y = x * 5; g.add(o); });
      const sk = pl(0xbf8a68, { rough: .9 }), lt = pl(0xe2b896, { rough: .9 });
      const hc = V3(0, 1.72, .08), HR = [.6, .5, .5];
      blob(g, sk, [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => blob(g, lt, [s * .15, 1.56, .5], [.2, .16, .14]));
      blob(g, fixed(0x4a2c24, { rough: .4 }), [0, 1.66, .6], [.08, .05, .04]);
      [-1, 1].forEach(s => [[.2, 1.6], [.26, 1.53], [.15, 1.5]].forEach(([x, y]) => noShadow(blob(g, fixed(0x7a5040), [s * x, y, .62], .014))));
      [-1, 1].forEach(s => put(g, cone(.045, .3, L ? goldM() : fixed(0xfbf4e4, { rough: .4 }), 10), [s * .1, 1.3, .62], [Math.PI, 0, 0]));
      [-1, 1].forEach(s => { const f = blob(g, sk, [s * .62, 1.4, .3], [.24, .08, .16]); f.rotation.y = s * .4; });
      if (L) for (let i = 0; i < 5; i++) blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0][i % 3]), [-.56 + i * .28, .9, .42], .05);
      const fs = ell(hc, HR);
      eyes = face(g, fs, { er: .1, gap: .22, v: .16, mouth: 'none', by: .12, bx: .12 });
      if (R1) hatOn(g, 'viking', [L ? 0xe2a62a : 0x8a8e98, 0xf4ecd8], L, [0, 2.14, 0], .72);
      head = [1.3, .9, .1]; top = [0, 2.35, 0, 0];
    } else if (k === 'ailsa') {
      // (エイルサフィン, UR) a curling stone of Ailsa Craig granite — the Scottish island whose granite makes the stones, and a
      // breeding ground of puffins: the speckled stone with its running band and handle, the puffin's white face, bright beak,
      // orange feet. R: the handle in the club's red and a tartan sash, SR: polished blue hone granite with silver, SSR / UR: gold
      const gm = L ? goldM() : R2 ? fixed(0x6a7a8a, { under: 0x3a4652, uk: .4, sheen: 0xffffff, sheenK: .7, rough: .12 }) : M({ map: K.decal('irgranite', 256, 256, (x, W) => { x.fillStyle = '#8a8e94'; x.fillRect(0, 0, W, W); let q = 12345; const rn = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; for (let i = 0; i < 2200; i++) { x.fillStyle = ['#5a5e66', '#b8bcc2', '#3a3e46', '#a89a8a', '#d0d2d6'][i % 5]; x.beginPath(); x.arc(rn() * W, rn() * W, .8 + rn() * 1.8, 0, 7); x.fill(); } }).map, roughness: .55 });
      const sg = new T.Group(); put(sg, cyl(.82, .9, .5, gm, 48), [0, .55, 0]); put(sg, cyl(.9, .74, .3, gm, 48), [0, .15, 0]); put(sg, cyl(.82, .7, .18, gm, 48), [0, .89, 0]);
      put(sg, tor(.9, .04, L ? nacreM() : R2 ? SILVER() : fixed(0x5a5e66)), [0, .3, 0], [Math.PI / 2, 0, 0]);
      g.add(sg);
      const hc = R1 ? (L ? goldM() : LAC(R2 ? 0x1f3f7a : 0xc8282e)) : fixed(0xd8d8dc, { rough: .3 });
      put(g, cyl(.12, .16, .3, hc, 16), [0, 1.12, 0]); K.sq(g, hc, [.08, 1.3, .25], [.16, .12, .6], .5);   // the handle (gooseneck) on top
      blob(g, pl(0x1d1d22), [0, 1.66, -.02], [.56, .52, .5]); blob(g, pl(0x1d1d22), [0, 1.18, -.1], [.5, .3, .4]);
      blob(g, pl(0xf6f4ee), [0, 1.62, .2], [.44, .36, .32]);
      const bk = new T.Group(); blob(bk, fixed(0xf07020, { rough: .35 }), [0, 0, 0], [.1, .16, .16]); blob(bk, fixed(0x4a6a8a, { rough: .4 }), [0, .04, -.08], [.11, .14, .08]); blob(bk, fixed(0xf4c020), [0, .02, .06], [.06, .1, .06]); bk.position.set(0, 1.52, .5); bk.rotation.x = .3; bk.scale.setScalar(1.2); g.add(bk);
      [-1, 1].forEach(s => blob(g, pl(0x1d1d22), [s * .56, 1.3, -.05], [.09, .3, .16], [0, 0, s * .5]));
      feet(g, 0xf07020, .34, .05, .7);
      const fs = ell(V3(0, 1.62, .2), [.44, .36, .32]);
      eyes = face(g, fs, { er: .075, gap: .18, v: .1, mouth: 'none', by: .05, bx: .1 });
      [-1, 1].forEach(s => { const p = fs(s * .18, .1); put(g, cone(.02, .1, fixed(0x8a8e94), 6), [p.p.x + s * .05, p.p.y + .02, p.p.z], [0, 0, s * 1.2]); });   // the grey stripe behind each eye
      brows(g, fs, .18, .22);
      if (R1) { const tm = K.decal('irtartan2', 128, 128, (x, W) => { x.fillStyle = '#1f3f7a'; x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(30,110,70,.85)'; [0, 64].forEach(o => { x.fillRect(o + 8, 0, 36, W); x.fillRect(0, o + 8, W, 36); }); x.fillStyle = '#d8333a'; [0, 64].forEach(o => { x.fillRect(o + 54, 0, 4, W); x.fillRect(0, o + 54, W, 4); }); });
        const sh = mesh(new T.TorusGeometry(.9, .07, 8, 40), tm); sh.position.set(0, .56, 0); sh.rotation.set(Math.PI / 2, .35, 0); g.add(sh); }
      if (L) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; blob(g, gemM([0x2f86c8, 0xe0463c, 0x46c8a0][i % 3]), [Math.cos(a) * .9, .3, Math.sin(a) * .9], .05); }
      head = [1.2, .9, .1]; top = [0, 2.25, 0, 0];
    }
    if (held) g.add(held);
    TU(g, tier, { y: top[1] - 1.12, r: .88, z: -.7, out: .06, arc: [Math.PI * .04, Math.PI * .96], n: 8 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('icereversi', body);
  // ハウザラシ: the rules course's guide (images/atlas/av/hauzarashi-1.webp)
  AtlasBoss3D.guide('hauzarashi', 'icereversi', { body: 'seal', c: [0xdfe5ee, 0x2f86c8, 0xe0463c] });
})();
