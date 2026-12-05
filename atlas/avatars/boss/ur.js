/* アトラモ（ボス）の体 — ウル王朝のゲーム（ur）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がウル王朝のゲームの別の要素そのもの —
     1 シュメメェ＝四面体のサイコロ（白い先端、羊の巻き毛）／2 キャララクダ＝貝と瑠璃の駒（5つの点）／3 ネンドホー＝ルールを刻んだ粘土板（紀元前177年ごろの書記）／
     4 ウーリーワン＝王墓から出た盤の箱（1922〜34年のウーリーの発掘）／5 プアビンビ＝プアビ女王の金の頭飾り／6 タテゴモー＝王墓の牛頭の竪琴／
     7 ウルナンムオン＝ロゼットのマスとジッグラト（UR）。案内役ロゼットン＝盤のロゼットのマス。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel, craftRing, craftFrame, nacreM, GOLDM } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  // the craft ladder round a flat face: R a bone inlay, SR a brass bezel, SSR / UR a gold bezel set with gems
  const ladder = (g, tier, p, w, h, o = {}) => { if (tier < 1) return; bezel(g, p, w, h, Object.assign(tier >= 3 ? { t: .06, gm: goldM(), gem: 0xd8283c, mid: 0x2a6ad8 } : tier >= 2 ? { t: .045, gm: BRASS(), gem: 0x2a6ad8 } : { t: .032, gm: fixed(0xf4ead8, { rough: .5 }), gem: 0xc8a878 }, o)); };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .55 }, o));
  const LAPIS = 0x2a4aa8, SHELL = 0xf6efe0, RED = 0xb8483a;
  // the rosette square: a shell plaque with the eight-petalled rosette inlaid in lapis and red
  const rosetteTex = gold => K.decal('urrose' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2;
    x.fillStyle = gold ? '#fff0b0' : '#f6efe0'; x.fillRect(0, 0, W, W); x.strokeStyle = gold ? '#a8701a' : '#2a4aa8'; x.lineWidth = 8; x.strokeRect(8, 8, W - 16, W - 16);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.fillStyle = gold ? '#c8962a' : '#2a4aa8'; x.save(); x.translate(c, c); x.rotate(a); x.beginPath(); x.ellipse(0, -W * .22, W * .07, W * .17, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = gold ? '#e8b440' : '#b8483a'; x.beginPath(); x.arc(c, c, W * .1, 0, 7); x.fill(); x.fillStyle = gold ? '#fff2b0' : '#f6efe0'; x.beginPath(); x.arc(c, c, W * .045, 0, 7); x.fill(); });
  // the board: 3 × 4, the bridge of 2, 3 × 2 — shell plaques with eyes, dots and rosettes
  const boardTex = gold => K.decal('urboard' + (gold ? 'g' : ''), 512, 192, (x, W, H) => { x.clearRect(0, 0, W, H); const s = W / 8, rose = [[0, 0], [0, 2], [3, 1], [6, 0], [6, 2]];
    for (let c = 0; c < 8; c++) for (let r = 0; r < 3; r++) { if ((c === 4 || c === 5) && r !== 1) continue; const u = c * s, v = r * (H / 3);
      x.fillStyle = gold ? '#fff0b0' : '#f6efe0'; x.fillRect(u + 2, v + 2, s - 4, H / 3 - 4);
      if (rose.some(([a, b]) => a === c && b === r)) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.fillStyle = gold ? '#c8962a' : '#2a4aa8'; x.beginPath(); x.ellipse(u + s / 2 + Math.cos(a) * s * .2, v + H / 6 + Math.sin(a) * s * .2, 5, 9, a + Math.PI / 2, 0, 7); x.fill(); } x.fillStyle = '#b8483a'; x.beginPath(); x.arc(u + s / 2, v + H / 6, 6, 0, 7); x.fill(); }
      else if ((c + r) % 3 === 0) { [[.3, .3], [.7, .3], [.5, .5], [.3, .7], [.7, .7]].forEach(([a, b]) => { x.fillStyle = gold ? '#a8701a' : '#2a4aa8'; x.beginPath(); x.arc(u + s * a, v + H / 3 * b, 5, 0, 7); x.fill(); }); }
      else { x.strokeStyle = gold ? '#a8701a' : '#2a4aa8'; x.lineWidth = 3; x.beginPath(); x.ellipse(u + s / 2, v + H / 6, s * .3, H / 3 * .2, 0, 0, 7); x.stroke(); x.fillStyle = '#b8483a'; x.beginPath(); x.arc(u + s / 2, v + H / 6, 5, 0, 7); x.fill(); } } });
  const cuneiTex = gold => K.decal('urcunei' + (gold ? 'g' : ''), 256, 320, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? 'rgba(120,80,20,.8)' : 'rgba(90,60,40,.75)';
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let r = 0; r < 12; r++) { let u = 18; const v = 40 + r * 22; while (u < W - 20) { const k = rnd(); x.save(); x.translate(u, v); x.rotate(k > .5 ? 0 : Math.PI / 2); x.beginPath(); x.moveTo(0, -6); x.lineTo(8, 0); x.lineTo(0, 6); x.fill(); x.fillRect(6, -1.5, 12, 3); x.restore(); u += 14 + rnd() * 10; } x.fillRect(12, v + 11, W - 24, 1); } });

  // SSR / UR: the halo's ornaments are rosettes — eight lapis petals round a gold heart
  const MOTIF = (g, gm, p, a, i) => { const r = new T.Group(); for (let q = 0; q < 8; q++) { const b = q / 8 * Math.PI * 2; blob(r, gemM(LAPIS), [Math.cos(b) * .1, Math.sin(b) * .1, 0], [.06, .035, .02], [0, 0, b]); } blob(r, gm, [0, 0, .02], .05); blob(r, fixed(0xf6efe0), [0, 0, -.015], [.17, .17, .015]);
    r.position.set(...p); r.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(r); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  // the eye square (the most common square of the board: five eyes in a cross) and the bridge's squares, for 5 and 6
  const eyeTex = (bg = '#f6efe0', ink = '#2a2233') => K.decal('ureye' + bg + ink, 256, 256, (x, W) => { x.fillStyle = bg; x.fillRect(0, 0, W, W); x.strokeStyle = '#2a4aa8'; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, W - 12);
    [[.5, .5], [.24, .24], [.76, .24], [.24, .76], [.76, .76]].forEach(([u, v]) => { x.fillStyle = ink; x.beginPath(); x.ellipse(W * u, W * v, W * .1, W * .06, 0, 0, 7); x.fill(); x.fillStyle = '#b8483a'; x.beginPath(); x.arc(W * u, W * v, W * .035, 0, 7); x.fill(); }); });
  const bridgeTex = (bg = '#2a4aa8', sq = '#f6efe0') => K.decal('urbridge' + bg + sq, 128, 256, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H);
    [0, 1].forEach(r => { const v = r * H / 2; x.fillStyle = sq; x.fillRect(6, v + 6, W - 12, H / 2 - 12); [[.3, .3], [.7, .3], [.3, .7], [.7, .7]].forEach(([a, b]) => { for (let q = 0; q < 5; q++) { x.fillStyle = q === 4 ? '#b8483a' : '#2a4aa8'; x.beginPath(); x.arc(W * a + (q % 2 - .5) * 8 * (q < 4), v + H / 2 * b + (Math.floor(q / 2) - .5) * 8 * (q < 4), 4, 0, 7); x.fill(); } }); }); });
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    const G3 = [0xd8283c, LAPIS, 0x2aa868];
    const urPiece = (dark, r = .14, mat) => { const o = new T.Group(); put(o, cyl(r, r, r * .4, mat || fixed(dark ? 0x2a2230 : SHELL, { rough: .4 }), 24), [0, 0, 0]); [[0, 0], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]].forEach(([a, b]) => blob(o, fixed(LAPIS), [a * r, r * .21, b * r], [r * .13, r * .03, r * .13])); return o; };
    if (k === 'tetra') {
      // (シュメメェ) the four-sided die: bone, two of its tips white; the lamb's fleece round the waist. R a second die beside it and the
      // tips inlaid with lapis dots; SR blue faience; SSR / UR a lapis die with mother-of-pearl tips set with gems
      const dm = L ? nacreM() : R2 ? LAC(0x2a5ab8) : fixed(0xc8a878, { rough: .5 });
      const tt = mesh(new T.TetrahedronGeometry(1.0, 0), dm); tt.rotation.set(-Math.atan(1 / Math.SQRT2) + Math.PI, Math.PI / 4, 0); tt.position.y = .9; g.add(tt);
      const tipM = L ? gemM(LAPIS) : fixed(0xfbfaf4, { rough: .3 });
      [[0, 1.9, 0], [.82, .45, .47]].forEach(p => { blob(g, tipM, p, .14); if (R1) blob(g, L ? gemM(0xd8283c) : gemM(LAPIS), [p[0], p[1], p[2] + .12], .05); });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, pl(0xfffaf2, { rough: 1 }), [Math.cos(a) * .58, .5 + (i % 2) * .05, Math.sin(a) * .5], [.16, .14, .16]); }
      [-1, 1].forEach(s => blob(g, pl(0xf0e4d4), [s * .44, 1.36, .1], [.06, .16, .1], [0, 0, s * 1.0]));
      blob(g, pl(0xfff4ea), [0, 1.08, .36], [.3, .26, .14]);
      eyes = face(g, ell(V3(0, 1.08, .36), [.3, .26, .14]), { er: .06, gap: .11, v: .03, mouth: 'w', mw: .05, by: .1, bx: .08 });
      feet(0x8a7a6a, .3);
      if (R1) { const d2 = mesh(new T.TetrahedronGeometry(.36, 0), dm); d2.rotation.set(-Math.atan(1 / Math.SQRT2) + Math.PI, .3, 0); d2.position.set(-.95, .3, .3); g.add(d2); blob(g, tipM, [-.95, .66, .3], .06); }
      head = [1.0, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'piece') {
      // (キャララクダ) a gaming piece of shell with five lapis dots, on its edge; the camel's hump of a second piece, its neck and head.
      // R a red-limestone ring inlaid round the face and the hump piece's dots in lapis; SR carnelian; SSR / UR mother-of-pearl, gems
      const pm = L ? nacreM() : R2 ? LAC(0xa83a24) : fixed(0xf0e2c0, { rough: .75, under: 0xd8c8a0, uk: .3 });
      put(g, cyl(.7, .7, .28, pm, 40), [0, .92, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.705, .705, .2, fixed(0x8a6a48, { rough: .6 }), 40, true), [0, .92, 0], [Math.PI / 2, 0, 0]);
      craftRing(g, tier, { p: [0, .92, .142], r: .7, w: .12, col: 0xf6efe0, ri: 0xb8483a, n: 10 });
      [[0, 0], [.42, .42], [-.42, .42], [.42, -.42], [-.42, -.42]].forEach(([a, b], i) => blob(g, L ? gemM(G3[i % 3]) : fixed(LAPIS, { rough: .3 }), [a * .7, .92 + b * .7, .145], [.09, .09, .02]));
      const hp = urPiece(true, .3, R2 ? LAC(0x1a1420) : null); hp.position.set(.1, 1.66, -.05); hp.rotation.z = .2; g.add(hp);
      [[-.4, -.1], [.4, -.1], [-.3, .1], [.3, .1]].forEach(([x0, z0]) => put(g, cyl(.06, .05, .3, pl(c[0]), 10), [x0, .15, z0]));
      const nk = new T.Group(); blob(nk, pl(c[0]), [0, .25, 0], [.11, .3, .11], [.35, 0, 0]); blob(nk, pl(c[0]), [0, .56, .18], [.19, .16, .24]); blob(nk, pl(shade(c[0], -.06)), [0, .52, .38], [.1, .09, .08]); [-1, 1].forEach(s => blob(nk, pl(c[0]), [s * .12, .7, .08], [.035, .07, .03])); nk.position.set(-.66, 1.22, .2); nk.rotation.set(0, .5, .25); g.add(nk);
      const fsh = ell(V3(-.66 - .1, 1.78, .44), [.19, .16, .24]);
      eyes = face(g, fsh, { er: .05, gap: .09, v: .03, mouth: 'smile', mw: .04, my: .11, by: .09, bx: .06 });
      if (rank >= .15) brows(g, fsh, .09, .09);
      if (R1) { const p2 = urPiece(false, .2, R2 ? LAC(0xa83a24) : null); p2.position.set(.82, .25, .3); p2.rotation.x = 1.2; g.add(p2); }
      head = [1.3, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'tablet') {
      // (ネンドホー) the clay tablet with the rules in cuneiform (c. 177 BC): R a carved bone frame and a reed stylus; SR fired and
      // glazed; SSR / UR a lapis-glazed tablet in a mother-of-pearl frame with gems
      const tm = L ? LAC(0x1a2a6a) : R2 ? LAC(0x8a4a2a) : fixed(0xc89868, { rough: .85 });
      K.sq(g, tm, [0, 1.04, 0], [1.1, 1.5, .3], .45);
      craftFrame(g, tier, { p: [0, 1.04, .152], w: 1.08, h: 1.46, b: .09, col: 0xb8483a, ri: 0xf6efe0 });
      const ct = noShadow(mesh(new T.PlaneGeometry(.86, 1.2), cuneiTex(false))); ct.position.set(0, .98, .154); g.add(ct);
      [-1, 1].forEach(s => put(g, cone(.08, .24, tm, 10), [s * .34, 1.88, 0], [0, 0, -s * .35]));
      arms(0xa87850, .64, .96); feet(0x8a6040, .3);
      blob(g, fixed(0xd8b080, { rough: .7 }), [0, 1.5, .16], [.34, .17, .04]);
      const fs = flatS(0, 1.52, .2);
      eyes = face(g, fs, { er: .07, gap: .15, v: .0, mouth: 'none', by: .05, bx: .1 });
      blob(g, pl(0xe8a040, { rough: .4 }), [0, 1.44, .21], [.04, .05, .03]);
      if (rank >= .3) brows(g, fs, .15, .1);
      if (R1) { held = new T.Group(); put(held, cyl(.03, .02, .8, wood(0xc8b070), 6), [0, 0, 0], [0, 0, .4]); held.position.set(-.82, .9, .3); }
      head = [1.2, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'box') {
      // (ウーリーワン) the board from the royal tomb (Woolley's dig, 1922–34), a box on legs: R bone inlay round the field; SR the box in
      // lapis-blue lacquer; SSR / UR a mother-of-pearl band with gems (the plaques kept as they were)
      const bm = L ? LAC(0x0e0a14) : R2 ? LAC(0xb8483a) : wood(0x3a2a20); K.sq(g, bm, [0, 1.1, 0], [1.9, .78, .3], .2);
      craftFrame(g, tier, { p: [0, 1.1, .152], w: 1.9, h: .78, b: .12, col: 0xb8483a, ri: 0xb8483a });
      const bt = noShadow(mesh(new T.PlaneGeometry(1.66, .54), boardTex(L))); bt.position.set(0, 1.1, .154); g.add(bt);
      [-1, 1].forEach(s => blob(g, pl(c[0]), [s * .44, 1.62, .02], [.12, .26, .08], [0, 0, s * .3]));
      blob(g, pl(c[0]), [0, 1.64, .06], [.36, .26, .2]);
      const fsh = ell(V3(0, 1.64, .06), [.36, .26, .2]);
      eyes = face(g, fsh, { er: .055, gap: .12, v: .04, mouth: 'w', mw: .05, by: .08, bx: .08 });
      blob(g, fixed(0x2a2230), [0, 1.58, .26], [.05, .035, .03]);
      if (rank >= .45) brows(g, fsh, .12, .1);
      [[-.7, 0], [.7, 0]].forEach(([x0]) => put(g, cyl(.07, .06, .7, bm, 10), [x0, .36, 0]));
      arms(c[0], 1.02, 1.0); feet(c[0], .7);
      if (R1) [[-.55, 1.62], [.55, 1.62]].forEach(([x0, y0], i) => { const pc = urPiece(i % 2 === 1, .14); pc.position.set(x0, y0 - .14, .1); g.add(pc); });
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'bridge') {
      // (プアビンビ) the bridge — the narrow strip of two squares between the board's two blocks, where the pieces of both sides meet and
      // fight (the board comes from the royal cemetery where Queen Puabi lay). A tall strip of two shell squares on the deer's long legs,
      // the face on the top square, small antlers. R lapis strips inlaid down both sides; SR the frame in red lacquer; SSR / UR
      // mother-of-pearl with gems
      const fm = L ? LAC(0x0e0a14) : R2 ? LAC(0x6a1a10) : wood(0x5a3a24); K.sq(g, fm, [0, 1.2, 0], [.86, 1.66, .26], .2);
      const bt = noShadow(mesh(new T.PlaneGeometry(.74, 1.5), L ? bridgeTex('#1a1420', '#e8eefa') : R2 ? bridgeTex('#b8483a') : bridgeTex())); bt.position.set(0, 1.2, .132); g.add(bt);
      craftFrame(g, tier, { p: [0, 1.2, .134], w: .86, h: 1.66, b: .1, col: 0x1a1420, ri: 0xb8483a, n: 4 });
      [-1, 1].forEach(s => { put(g, cyl(.05, .04, .5, pl(c[0]), 10), [s * .26, .2, 0]); blob(g, fixed(0x3a2a20), [s * .26, .03, .04], [.07, .04, .08]); });
      [-1, 1].forEach(s => { const an = new T.Group(); put(an, cyl(.025, .03, .34, pl(0xa87850), 6), [0, .17, 0], [0, 0, -s * .3]); put(an, cyl(.02, .02, .16, pl(0xa87850), 6), [s * .12, .3, 0], [0, 0, -s * 1.1]); an.position.set(s * .24, 2.02, 0); g.add(an);
        blob(g, pl(c[0]), [s * .5, 1.96, 0], [.12, .05, .06], [0, 0, -s * .3]); });
      blob(g, fixed(0xf6efe0, { rough: .6 }), [0, 1.62, .14], [.32, .22, .02]);
      const fs = flatS(0, 1.64, .156);
      eyes = face(g, fs, { er: .065, gap: .14, v: .02, mouth: 'smile', mw: .05, my: .12, by: .1, bx: .1 });
      blob(g, fixed(0x2a2230), [0, 1.56, .16], [.035, .025, .015]);
      if (R1) [-1, 1].forEach(s => { const pc = urPiece(s > 0, .13); pc.position.set(s * .62, .9, .2); pc.rotation.x = 1.2; g.add(pc); });
      head = [1.2, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'eye') {
      // (メダマモー) the eye square — the commonest square of the board, five eyes in a cross — with the bull's head: horns, ears, a
      // muzzle under the middle eye. R carved red-limestone corners; SR the plaque on a lapis-lacquered block; SSR / UR mother-of-pearl
      const bk = L ? LAC(0x0e0a14) : R2 ? LAC(0x14204a) : fixed(0x3a2a20, { rough: .7 }); K.sq(g, bk, [0, 1.0, -.08], [1.4, 1.4, .3], .2);
      K.sq(g, fixed(SHELL, { rough: .5 }), [0, 1.0, .04], [1.24, 1.24, .12], .2);
      const et = noShadow(mesh(new T.PlaneGeometry(1.2, 1.2), L ? eyeTex('#dce8f6', '#1a2a6a') : R2 ? eyeTex('#b8483a', '#f6efe0') : eyeTex())); et.position.set(0, 1.0, .102); g.add(et);
      craftFrame(g, tier, { p: [0, 1.0, .104], w: 1.3, h: 1.3, b: .12, col: 0x14204a, ri: 0xf6efe0 });
      [-1, 1].forEach(s => { put(g, cone(.08, .5, fixed(0xf6efe0, { rough: .4 }), 10), [s * .66, 1.86, -.04], [0, 0, -s * 1.0]); blob(g, pl(0x6a4a3a), [s * .78, 1.52, -.04], [.16, .08, .06], [0, 0, s * .4]); });
      blob(g, pl(0x8a5a40), [0, .62, .14], [.24, .14, .08]); [-1, 1].forEach(s => blob(g, fixed(0x2a2230), [s * .08, .62, .22], [.03, .03, .02]));
      [-1, 1].forEach(s => { blob(g, pl(0x6a4a3a), [s * .32, .06, .16], [.16, .07, .2]); blob(g, pl(0x6a4a3a), [s * .82, .9, .06], [.1, .2, .1], [0, 0, s * .5]); });
      if (R1) [-1, 1].forEach(s => put(g, cone(.085, .16, R2 ? gemM(LAPIS) : fixed(0xb8483a, { rough: .4 }), 10), [s * .9, 2.02, -.04], [0, 0, -s * 1.0]));   // R: red-limestone horn tips (lapis at SR)
      const fs = flatS(0, 1.24, .112);
      eyes = face(g, fs, { er: .06, gap: .3, v: .02, mouth: 'none', by: .07, bx: .09 });
      if (rank >= .8) brows(g, fs, .3, .13);
      head = [1.2, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'ziggurat') {
      // (ウルナンムオン, UR) the rosette square set on the ziggurat that Ur-Nammu raised, the lion's mane round it. R shell-and-lapis
      // inlay round the rosette and on the terraces; SR glazed blue brick, a red band; SSR / UR black bitumen terraces, mother-of-pearl, gems
      const zm = L ? LAC(0x120c0a) : R2 ? LAC(0x2a5ab8) : fixed(c[0], { rough: .8 }), zm2 = L ? LAC(0x1e1612) : R2 ? LAC(0x1a3a8a) : fixed(shade(c[0], -.1), { rough: .8 });
      [[1.8, .5, 0], [1.4, .45, .5], [1.0, .4, .95]].forEach(([w, h, y0], i) => { K.sq(g, i % 2 ? zm2 : zm, [0, y0 + h / 2, 0], [w, h, w * .8], .15); craftFrame(g, tier, { p: [0, y0 + h / 2, w * .4 + .004], w: w - .02, h: h - .02, b: .1, col: 0xb8483a, ri: 0x2a4aa8, n: 4 }); });
      K.sq(g, fixed(0x8a6a4a, { rough: .8 }), [0, .5, .76], [.32, 1.0, .1], .2, [-.5, 0, 0]);
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; blob(g, pl(i % 2 ? 0xc8602a : 0xa84a24), [Math.sin(a) * .62, 1.74 + Math.cos(a) * .55, -.05], [.14, .18, .08], [0, 0, -a]); }
      K.sq(g, fixed(SHELL, { rough: .5 }), [0, 1.74, .02], [.82, .82, .16], .2);
      const rt = noShadow(mesh(new T.PlaneGeometry(.76, .76), rosetteTex(false))); rt.position.set(0, 1.74, .102); g.add(rt);
      craftFrame(g, tier, { p: [0, 1.74, .104], w: .82, h: .82, b: .07, col: 0xb8483a, ri: 0x2a4aa8, n: 4 });
      blob(g, pl(0xfff0d8), [0, 1.76, .14], [.2, .16, .04]);
      const fs = flatS(0, 1.78, .18);
      eyes = face(g, fs, { er: .055, gap: .1, v: .03, mouth: 'w', mw: .04, by: .06, bx: .07 });
      brows(g, fs, .1, .1);
      head = [1.4, .9, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'rosette') {
      // ロゼットン (the rules guide): a rosette square itself — the shell plaque with its eight lapis petals, a piece resting on it
      // (land here and you throw again); little feet, the face on the plaque
      const pm = fixed(SHELL, { rough: .5 }); K.sq(g, pm, [0, .9, 0], [1.3, 1.3, .3], .2);
      const rt = noShadow(mesh(new T.PlaneGeometry(1.22, 1.22), rosetteTex(false))); rt.position.set(0, .9, .152); g.add(rt);
      const pc = urPiece(false, .26); pc.position.set(0, 1.62, 0); g.add(pc);
      [-1, 1].forEach(s => { blob(g, pl(0xc8b898), [s * .74, .9, .1], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(LAPIS), [s * .3, .06, .16], [.17, .08, .2]); });
      blob(g, fixed(0xffffff, { rough: .6 }), [0, .9, .16], [.24, .2, .03]);
      const fs = flatS(0, .92, .19);
      eyes = face(g, fs, { er: .08, gap: .12, v: .03, mouth: 'open', mw: .06, by: .1, bx: .1 });
      head = [1.1, .8, .1]; top = [0, 1.9, 0, 0];
    }
    if (held) g.add(held);
    if (L) stars(g, top[1] - .2, k === 'ziggurat' || k === 'box' ? 1.55 : 1.35);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('ur', body);
  // ロゼットン: the rules course's guide (images/atlas/av/rosetton-1.webp — node tools/boss-render.js --id rosetton-1)
  AtlasBoss3D.guide('rosetton', 'ur', { body: 'rosette', c: [0xf6efe0, 0xffffff, 0x2a4aa8] });
})();
