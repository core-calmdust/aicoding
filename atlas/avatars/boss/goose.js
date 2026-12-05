/* アトラモ（ボス）の体 — ガチョウのゲーム（goose、博物館の遊べる盤）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がガチョウのゲームの別の要素そのもの —
     1 ガーピヨ＝ガチョウの描かれたマス（9マスごとのガチョウ）／2 グジャラクダ＝博物館の盤の裏のチェス面（グジャラートの象嵌、ラクダのこぶ）／
     3 ハンモトホー＝1597年ロンドンの刷り物の盤（木版のらせん）／4 イドケロ＝31番の井戸／5 ゴジュウハチ＝58番の死神のマス（ふりだしへ戻る）／
     6 フェリペオン＝52番の舟（スペイン王の大きな帆船）／7 メディチガチョウ＝らせんの盤そのもの（63のゴールにガチョウ、メディチ家の丸い紋、UR）。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, shade, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  // the craft ladder round a flat face: R a bone inlay, SR a brass bezel, SSR / UR a gold bezel set with gems
  const ladder = (g, tier, p, w, h, o = {}) => { if (tier < 1) return; bezel(g, p, w, h, Object.assign(tier >= 3 ? { t: .06, gm: goldM(), gem: 0xd8283c, mid: 0x2a6ad8 } : tier >= 2 ? { t: .045, gm: BRASS(), gem: 0x2a6ad8 } : { t: .032, gm: fixed(0xf4ead8, { rough: .5 }), gem: 0xc8a878 }, o)); };
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .5 }, o));
  const PAPER = '#f4e8cc', INKC = '#3a2a1a';
  const gooseDraw = (x, cx, cy, s, col) => { x.fillStyle = col || '#ffffff'; x.strokeStyle = INKC; x.lineWidth = Math.max(1.5, s * .06);
    x.beginPath(); x.ellipse(cx, cy + s * .15, s * .42, s * .26, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(cx + s * .25, cy + s * .05); x.quadraticCurveTo(cx + s * .38, cy - s * .35, cx + s * .26, cy - s * .45); x.lineWidth = s * .12; x.strokeStyle = col || '#ffffff'; x.stroke(); x.lineWidth = Math.max(1.5, s * .06); x.strokeStyle = INKC;
    x.beginPath(); x.arc(cx + s * .26, cy - s * .45, s * .12, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#f08a20'; x.beginPath(); x.moveTo(cx + s * .36, cy - s * .48); x.lineTo(cx + s * .52, cy - s * .44); x.lineTo(cx + s * .36, cy - s * .4); x.fill(); };
  // the spiral board: 63 cells wound inward, a goose every 9th, the well, the maze, the boat, death; the goose of 63 in the middle
  const spiralTex = gold => K.decal('gsspiral' + (gold ? 'g' : ''), 512, 512, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2;
    x.fillStyle = gold ? '#f8e6a0' : PAPER; x.beginPath(); x.arc(c, c, W * .49, 0, 7); x.fill();
    const cols = ['#e8c87a', '#f4dca0', '#d8a868', '#f0d090'], N = 63, turns = 3.3;
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, r0 = W * (.47 - t0 * .34), r1 = W * (.47 - t1 * .34), a0 = t0 * turns * Math.PI * 2, a1 = t1 * turns * Math.PI * 2, w = W * .1;
      x.fillStyle = gold ? (i % 2 ? '#e8b440' : '#fff0b0') : cols[i % 4]; x.strokeStyle = INKC; x.lineWidth = 1.5;
      x.beginPath(); x.arc(c, c, r0, a0, a1); x.arc(c, c, r1 - w, a1, a0, true); x.closePath(); x.fill(); x.stroke();
      const am = (a0 + a1) / 2, rm = (r0 + r1) / 2 - w / 2, px = c + Math.cos(am) * rm, py = c + Math.sin(am) * rm;
      if ((i + 1) % 9 === 0) gooseDraw(x, px, py, W * .045);
      else if (i + 1 === 31) { x.fillStyle = '#2a6ad8'; x.beginPath(); x.arc(px, py, W * .016, 0, 7); x.fill(); }
      else if (i + 1 === 58) { x.fillStyle = '#2a2230'; x.beginPath(); x.arc(px, py, W * .016, 0, 7); x.fill(); }
      else if (i + 1 === 52) { x.fillStyle = '#a8472c'; x.fillRect(px - 7, py - 3, 14, 6); } }
    gooseDraw(x, c, c + W * .02, W * .09, gold ? '#ffd65a' : '#ffffff'); });
  // a board square with its goose
  const cellTex = (gold, n, noG) => K.decal('gscell' + n + (gold ? 'g' : '') + (noG ? 'n' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = gold ? '#f8e6a0' : '#f4dca0'; x.fillRect(0, 0, W, W);
    x.strokeStyle = INKC; x.lineWidth = 8; x.strokeRect(6, 6, W - 12, W - 12); if (!noG) gooseDraw(x, W * .5, W * .66, W * .4); x.fillStyle = INKC; x.font = '900 40px Georgia,serif'; x.textAlign = 'left'; x.fillText(String(n), 22, 50); });
  // the printed sheet (a woodcut, hatched)
  const printTex = (gold, red) => K.decal('gsprint' + (gold ? 'g' : '') + (red ? 'r' : ''), 256, 320, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? '#fff0b0' : red ? '#c8302a' : '#f0e2c0'; x.fillRect(0, 0, W, H);
    x.strokeStyle = red ? '#ffd65a' : '#2a1a10'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20); x.lineWidth = 2; x.strokeRect(18, 18, W - 36, H - 36);
    x.beginPath(); for (let i = 0; i < 260; i++) { const t = i / 260, a = t * 3.2 * Math.PI * 2, r = W * (.4 - t * .32); x.lineTo(W / 2 + Math.cos(a) * r, H * .58 + Math.sin(a) * r); } x.stroke();
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; gooseDraw(x, W / 2 + Math.cos(a) * W * .34, H * .58 + Math.sin(a) * W * .34, 18, '#ffffff'); }
    x.fillStyle = '#2a1a10'; x.font = 'italic 900 22px Georgia,serif'; x.textAlign = 'center'; x.fillText('The Game of the Goose', W / 2, 50); x.font = '700 16px Georgia,serif'; x.fillText('London · 1597', W / 2, 74); });
  // the 58: death's square
  const deathTex = gold => K.decal('gs58' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = gold ? '#c8962a' : '#3a3044'; x.fillRect(0, 0, W, W);
    x.strokeStyle = gold ? '#fff2b0' : '#c8b8d8'; x.lineWidth = 8; x.strokeRect(8, 8, W - 16, W - 16);
    x.fillStyle = gold ? '#fff2b0' : '#e8dcf0'; x.font = '900 72px Georgia,serif'; x.textAlign = 'center'; x.fillText('58', W / 2, W * .86);
    x.beginPath(); x.moveTo(W * .38, W * .12); x.lineTo(W * .62, W * .12); x.lineTo(W * .5, W * .3); x.closePath(); x.moveTo(W * .38, W * .48); x.lineTo(W * .62, W * .48); x.lineTo(W * .5, W * .3); x.closePath(); x.fill(); });
  // the chess side of the Gujarat board: ivory and dark wood squares inlaid in a frame of little ivory dots
  const chessTex = gold => K.decal('gschess' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = gold ? '#a8701a' : '#3a2214'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 40; i++) { const t = i / 40; [[t * W, 10], [t * W, W - 10], [10, t * W], [W - 10, t * W]].forEach(([u, v]) => { x.fillStyle = gold ? '#fff2b0' : '#f4ead8'; x.beginPath(); x.arc(u, v, 3, 0, 7); x.fill(); }); }
    const m = 26, s = (W - 2 * m) / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? (gold ? '#c8962a' : '#5a3420') : (gold ? '#fff0b0' : '#f4ead8'); x.fillRect(m + i * s, m + j * s, s, s); } });

  // SSR / UR: the halo's ornaments are gold goose feathers
  const MOTIF = (g, gm, p, a, i) => { const f = new T.Group(); blob(f, gm, [0, 0, 0], [.07, .2, .025]); put(f, cyl(.008, .008, .4, fixed(0x8a5208), 4), [0, -.02, .02]); f.position.set(...p); f.rotation.z = a - Math.PI / 2; f.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(f); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    const die = (L2) => { const d = new T.Group(); K.sq(d, L2 ? goldM() : fixed(0xf8f2e4, { rough: .4 }), [0, 0, 0], [.26, .26, .26], .3); blob(d, fixed(0xd8283c), [0, 0, .132], [.035, .035, .01]); [[-.07, .07], [.07, -.07]].forEach(([u, v]) => blob(d, fixed(INK), [u, .132, v], [.03, .01, .03])); d.rotation.set(.3, .5, .1); return d; };
    if (k === 'cell') {
      // (ガーピヨ) a square of the track with its goose — the ninth square, where a goose lets you move again; a chick's feet,
      // wings and a little tuft of down on top. R a straw hat, SR a blue ribbon scarf
      const S = [1.3, 1.3, .22], cm = L ? goldM() : R2 ? LAC(0x24508a) : wood(0xd8a868); K.sq(g, cm, [0, .96, 0], S, .2);
      const ct = noShadow(mesh(new T.PlaneGeometry(1.2, 1.2), cellTex(L, 9, true))); ct.position.set(0, .96, .112); g.add(ct);
      // the goose of the ninth square, standing out of the square in relief (white, orange beak and feet)
      const gw = fixed(0xfbfaf4, { rough: .5 }), go = pl(0xff8a2a, { rough: .4 }); blob(g, gw, [.08, .62, .2], [.3, .17, .12], [0, 0, -.1]); blob(g, gw, [.36, .72, .18], [.1, .08, .08], [0, 0, .6]);
      put(g, cyl(.05, .06, .3, gw, 10), [-.18, .84, .2], [0, 0, .25]); blob(g, gw, [-.24, 1.0, .2], [.09, .08, .08]); put(g, cone(.035, .12, go, 8), [-.36, .99, .2], [0, 0, Math.PI / 2]);
      blob(g, fixed(INK), [-.25, 1.02, .27], .018); blob(g, fixed(0xe8e2d4), [.12, .66, .3], [.16, .07, .03], [0, 0, -.2]); [-.02, .14].forEach(x0 => put(g, cyl(.012, .012, .1, go, 6), [x0, .42, .2]));
      [-1, 1].forEach(s => blob(g, pl(0xffe07a), [s * .74, 1.0, .02], [.1, .24, .16], [0, 0, s * .6]));
      [-1, 1].forEach(s => { blob(g, pl(0xff9a3a), [s * .28, .06, .18], [.16, .05, .2]); put(g, cyl(.03, .03, .26, pl(0xff9a3a), 8), [s * .28, .2, .06]); });
      [0, -.08, .08].forEach((x0, i) => blob(g, pl(0xffe07a), [x0, 1.66 + (i ? 0 : .04), 0], [.06, .1, .05], [0, 0, x0 * 3]));
      const fs = flatS(0, 1.3, .114);
      eyes = face(g, fs, { er: .08, gap: .2, v: .02, mouth: 'none', by: .06, bx: .13 });
      blob(g, pl(0xff9a3a, { rough: .4 }), [0, 1.22, .15], [.07, .04, .05]);
      if (R1) { hat(g, 'straw', m.hc || [0xf0d080, 0xff9a3a], L, [0, 1.64, -.02], .7); held = die(L); held.position.set(-.86, .7, .3); }
      if (R2) { const vm = pl(m.sc || 0x3a6ad8, { rough: .7 });  [-1, 1].forEach(s2 => blob(g, pl(0xd8283c), [s2 * .14, 1.6, .14], [.14, .08, .06], [0, 0, s2 * .3])); }
      if (R2) { const sc = pl(m.sc || 0x3a6ad8); K.sq(g, sc, [0, .5, .14], [1.0, .14, .06], .4); blob(g, sc, [.3, .36, .16], [.07, .18, .04], [0, 0, .3]); }
      head = [1.2, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'chess') {
      // (グジャラクダ) the back of the museum's board (Gujarat, late 16th century): the inlaid chessboard standing on edge on four
      // camel legs, the hump of the board's carrying cloth on top, the camel's head and neck; R a turban, SR a tasselled saddle cloth
      const bm = L ? goldM() : R2 ? LAC(0x140806) : wood(0x3a2214); K.sq(g, bm, [0, 1.08, 0], [1.4, 1.1, .2], .2);
      ladder(g, tier, [0, 1.08, .11], 1.36, 1.06);
      const ct = noShadow(mesh(new T.PlaneGeometry(1.32, 1.02), chessTex(L))); ct.position.set(0, 1.08, .102); g.add(ct);
      blob(g, pl(c[0]), [0, 1.74, -.04], [.42, .24, .2]);
      [[-.52, -.04], [.52, -.04], [-.36, .02], [.36, .02]].forEach(([x0, z0], i) => put(g, cyl(.06, .05, .58, pl(c[0]), 10), [x0, .3, z0 + (i < 2 ? -.04 : .06)]));
      [-1, 1].forEach(s => blob(g, pl(shade(c[0], -.2)), [s * .44, .04, .1], [.1, .05, .12]));
      const nk = new T.Group(); blob(nk, pl(c[0]), [0, .3, 0], [.12, .36, .12], [.25, 0, 0]); blob(nk, pl(c[0]), [0, .7, .12], [.22, .18, .28]); blob(nk, pl(shade(c[0], -.08)), [0, .66, .36], [.12, .1, .1]); [-1, 1].forEach(s => blob(nk, pl(c[0]), [s * .14, .86, .04], [.04, .08, .03])); nk.position.set(-.78, 1.18, .1); nk.rotation.z = .25; g.add(nk);
      const hc = V3(-.78 - .3 * Math.sin(.25), 1.18 + .7, .22), fsH = ell(V3(-.95, 1.86, .22), [.22, .18, .28]);
      eyes = face(g, fsH, { er: .055, gap: .1, v: .04, mouth: 'smile', mw: .05, my: .14, by: .1, bx: .07 });
      if (rank >= .15) brows(g, fsH, .1, .1);
      if (R1) { const hg = hat(g, 'turban', m.hc || [0x2f7a4c, 0xffd65a], L, [-.95, 2.06, .18], .6); }
      if (R2) { const cl = pl(m.rc || 0xc83a4a, { rough: .8 }); K.sq(g, cl, [0, 1.62, .02], [1.1, .16, .5], .4); for (let i = 0; i < 7; i++) blob(g, AC, [-.45 + i * .15, 1.48, .26], [.03, .06, .03]); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'print') {
      // (ハンモトホー) the printed sheet of 1597 London: a woodcut of the spiral on rag paper, standing, curling at the corners; the
      // owl's ear tufts at the top, a printer's eyes. R a quill and an ink pot, SR a ruff and a printer's apron
      const pm = L ? goldM() : R2 ? LAC(0xe8c47a) : fixed(0xf0e2c0, { rough: .8 }); K.sq(g, pm, [0, 1.06, 0], [1.24, 1.6, .06], .15);
      ladder(g, tier, [0, 1.06, .04], 1.22, 1.58);
      const pt = noShadow(mesh(new T.PlaneGeometry(1.18, 1.52), printTex(L, R2))); pt.position.set(0, 1.06, .032); g.add(pt);
      [-1, 1].forEach(s => { const cu = put(g, cyl(.06, .06, 1.24, pm, 12), [0, s > 0 ? 1.86 : .26, -.03], [0, 0, Math.PI / 2]); });
      [-1, 1].forEach(s => put(g, cone(.08, .26, pl(0x8a7460), 10), [s * .42, 2.0, 0], [0, 0, -s * .35]));
      arms(0x8a7460, .72, 1.0); feet(0x8a7460, .3);
      blob(g, fixed(0xf4eadc, { rough: .7 }), [0, 1.62, .06], [.36, .16, .03]);
      const fs = flatS(0, 1.62, .09);
      eyes = face(g, fs, { er: .07, gap: .16, v: .0, mouth: 'none', by: .05, bx: .1 });
      blob(g, pl(0xe8a040, { rough: .4 }), [0, 1.55, .1], [.04, .05, .03]);
      if (rank >= .3) brows(g, fs, .16, .1);
      if (R1) { const ph = put(g, cone(.5, .5, fixed(0xf8f4ea, { rough: .9 }), 4), [0, 2.16, -.02], [0, Math.PI / 4, 0]); ph.scale.set(1, 1, .45); put(g, cyl(.36, .36, .08, fixed(0xf8f4ea, { rough: .9 }), 4), [0, 1.94, -.02], [0, Math.PI / 4, 0]).scale.set(1, 1, .5); }
      if (R1) { held = new T.Group(); blob(held, fixed(0xffffff, { rough: .9 }), [0, .2, 0], [.04, .26, .02], [0, 0, .2]); put(held, cyl(.008, .008, .5, fixed(0x8a7a60), 4), [0, 0, 0], [0, 0, .2]); put(held, cyl(.08, .1, .12, fixed(0x1a1a22, { rough: .3 }), 14), [-.04, -.36, 0]); held.position.set(-.86, .9, .3); }
      if (R2) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, L ? goldM() : fixed(0xffffff), [Math.cos(a) * .3, 1.86, .06 + Math.sin(a) * .1], [.08, .05, .06], [0, -a, 0]); } K.sq(g, pl(m.rc || 0x5a4a3a, { rough: .85 }), [0, .52, .07], [.9, .56, .03], .4); }
      head = [1.2, .8, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'well') {
      // (イドケロ) the well of square 31 (miss turns until rescued): a round stone well with its little roof and rope, water inside;
      // the frog's face on the stones, its eyes on top of the rim. R a bucket, SR a straw raincoat
      const sm = L ? goldM() : R2 ? LAC(0xf2efe8, { sheenK: .4 }) : fixed(0xa8a090, { rough: .9 }); put(g, cyl(.7, .74, .9, sm, 28), [0, .45, 0]); put(g, tor(.7, .07, sm), [0, .9, 0], [Math.PI / 2, 0, 0]);
      const bk = K.decal('gsbrick', 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(60,50,40,.55)'; x.lineWidth = 3; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * H / 4); x.lineTo(W, r * H / 4); x.stroke(); for (let i = 0; i < 6; i++) { const u = (i + (r % 2) * .5) * W / 6; x.beginPath(); x.moveTo(u, r * H / 4); x.lineTo(u, (r + 1) * H / 4); x.stroke(); } } });
      const bw = mesh(new T.CylinderGeometry(.745, .745, .82, 28, 1, true), Object.assign(bk, { side: T.FrontSide })); bw.position.y = .45; noShadow(bw); g.add(bw);
      put(g, cyl(.6, .6, .02, fixed(0x2a6ad8, { rough: .1 }), 28), [0, .82, 0]);
      [-1, 1].forEach(s => put(g, cyl(.04, .04, .9, wood(0x6a4024), 8), [s * .66, 1.35, 0]));
      const rf = put(g, cone(1.0, .44, wood(c[1] || 0x8a3a24), 4), [0, 1.98, 0], [0, Math.PI / 4, 0]); rf.scale.set(1, 1, .6);
      put(g, cyl(.035, .035, 1.3, wood(0x8a6040), 8), [0, 1.62, 0], [0, 0, Math.PI / 2]); put(g, cyl(.01, .01, .7, fixed(0xc8b890), 4), [0, 1.26, 0]);
      [-1, 1].forEach(s => { blob(g, pl(c[0]), [s * .3, 1.0, .5], [.17, .15, .14]); });
      const fsE = ell(V3(0, 1.0, .5), [.5, .15, .14]);
      eyes = face(g, (u, v) => ell(V3(Math.sign(u) * .3, 1.0, .5), [.17, .15, .14])(u - Math.sign(u) * .3, v), { er: .07, gap: .3, v: .04, mouth: 'none', blush: false });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .75))); return { p: V3(Math.sin(a) * .755, .58 + v, Math.cos(a) * .755), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      const mo = put(g, tor(.18, .02, fixed(INK), Math.PI * .8), [0, .7, .76], [0, 0, Math.PI * 1.1]); noShadow(mo);
      [-1, 1].forEach(s => { blob(g, pl(c[0]), [s * .82, .5, .1], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(c[0]), [s * .3, .05, .32], [.2, .06, .18]); });
      if (R1) { held = new T.Group(); put(held, cyl(.14, .11, .2, wood(0x8a6040), 14), [0, 0, 0]); put(held, tor(.14, .015, fixed(0x5a5a62)), [0, .06, 0], [Math.PI / 2, 0, 0]); put(held, cyl(.12, .12, .01, fixed(0x5ab8e8, { rough: .1 }), 14), [0, .09, 0]); held.position.set(-.96, .7, .3); }
      if (R1) { const lo = new T.Group(); for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2; blob(lo, pl(0xff8ab8), [Math.cos(a) * .12, .06, Math.sin(a) * .12], [.1, .06, .05], [0, -a, .6]); } blob(lo, pl(0xffd65a), [0, .1, 0], .06); lo.scale.setScalar(1.5); lo.position.set(0, 2.22, 0); g.add(lo); }
      if (R2) for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2; blob(g, pl(q % 2 ? 0xffffff : 0xff5a8a, { rough: .7 }), [Math.cos(a) * .76, .94, Math.sin(a) * .76], .1); }
      if (R2) { const st = pl(0xc8a868, { rough: 1 }); for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; blob(g, st, [Math.sin(a) * .8, .66, Math.cos(a) * .8 - .1], [.08, .26, .05], [0, -a, 0]); } }
      head = [1.3, .9, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'death') {
      // (ゴジュウハチ) square 58 — death, which sends you back to the start: a dark tile with the hourglass and its number, a hooded
      // cloak round it, the wolf's ears through the hood, a sickle-shaped staff (a crook of wood). R the staff, SR a cape
      const tm = L ? goldM() : R2 ? LAC(0x3a0a4a) : fixed(c[0], { rough: .6 }); const hood = L ? goldM() : R2 ? LAC(0x4a1a6a) : fixed(0x2a2230, { rough: .7 }); K.sq(g, hood, [0, 1.0, -.06], [1.3, 1.62, .3], .3);
      K.sq(g, tm, [0, 1.0, .02], [1.06, 1.06, .16], .2); const dt = noShadow(mesh(new T.PlaneGeometry(1.0, 1.0), deathTex(L))); dt.position.set(0, 1.0, .102); g.add(dt);
      blob(g, hood, [0, 1.86, -.06], [.66, .34, .4]); if (R2) put(g, tor(.46, .035, L ? gemM(0xd8283c) : fixed(0xe8eef4, { rough: .15, sheen: 0xffffff, sheenK: .8 })), [0, 1.72, .12], [Math.PI / 2 - .3, 0, 0]);
      [-1, 1].forEach(s => put(g, cone(.14, .3, hood, 12), [s * .38, 2.18, -.06], [0, 0, -s * .35]));
      blob(g, fixed(0xf4f0ea, { rough: .6 }), [0, 1.84, .3], [.34, .2, .12]);
      const fs = ell(V3(0, 1.84, .3), [.34, .2, .12]);
      eyes = face(g, fs, { er: .065, gap: .15, v: .02, mouth: 'smile', mw: .05, my: .12, by: .1, bx: .1 });
      if (rank >= .5) brows(g, fs, .15, .12);
      [-1, 1].forEach(s => { blob(g, hood, [s * .7, .9, .1], [.1, .24, .12], [0, 0, s * .4]); blob(g, fixed(0xf4f0ea), [s * .78, .66, .16], [.07, .07, .07]); blob(g, fixed(0x1a1620), [s * .3, .05, .16], [.16, .06, .2]); });
      if (R1) { held = new T.Group(); put(held, cyl(.025, .025, 1.6, wood(0x6a4024), 8), [0, 0, 0]); put(held, tor(.2, .025, wood(0x6a4024), Math.PI), [.2, .8, 0], [0, 0, 0]); held.position.set(-.94, .9, .2); }
      if (R2) { [-1, 1].forEach(s2 => blob(g, goldM(), [s2 * .62, 1.62, .12], .07)); const hg = new T.Group(), gm = L ? goldM() : fixed(0xd8a83a, { rough: .3 }); [-1, 1].forEach(s2 => put(hg, cyl(.2, .2, .05, gm, 16), [0, s2 * .3, 0])); [-1, 1].forEach(s2 => put(hg, cone(.16, .26, fixed(0xf4f0ea, { rough: .1 }), 16), [0, s2 * .14, 0], [s2 > 0 ? Math.PI : 0, 0, 0])); [-1, 1].forEach(s2 => put(hg, cyl(.02, .02, .6, gm, 6), [s2 * .17, 0, 0])); hg.position.set(.9, .7, .3); g.add(hg); }
      head = [1.2, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'ship') {
      // (フェリペオン) the boat of square 52 as the Spanish king's galleon (SR: the red saltire of the Cross of Burgundy on the sails): the hull with its gunports, three masts with sails, the
      // lion figurehead's face at the bow (the king it was given to, Philip II). R a crown on the mainmast, SR the royal banners
      const hm = L ? goldM() : R2 ? LAC(0x6a1a0a) : wood(c[0], { under: shade(c[0], -.2), uk: .3 });
      const hull = new T.Group(); K.sq(hull, hm, [0, 0, 0], [1.7, .5, .7], .3); K.sq(hull, wood(0x8a2a2a), [0, .26, 0], [1.6, .08, .66], .3); K.sq(hull, hm, [.62, .36, 0], [.42, .3, .6], .3); hull.position.set(0, .42, 0); g.add(hull);
      for (let i = 0; i < 3; i++) blob(g, fixed(0x1a1210), [.2 + i * .22, .44, .36], [.04, .04, .01]);
      [[-.4, 1.3], [.1, 1.6], [.5, 1.2]].forEach(([x0, h], i) => { put(g, cyl(.03, .03, h, wood(0x6a4024), 8), [x0, .7 + h / 2, 0]);
        const sl = mesh(new T.PlaneGeometry(.5 - i * .05, .4), fixed(0xf8f0dc, { rough: .9 })); sl.material.side = T.DoubleSide; sl.position.set(x0, .9 + h * .45, .04); sl.rotation.y = .1; g.add(sl);
        const s2 = sl.clone(); s2.scale.set(.8, .7, 1); s2.position.y += .42; g.add(s2);
        if (R2) [sl, s2].forEach(q => { const cm = fixed(0xc8202c); [-.72, .72].forEach(rz => { const cb = mesh(new T.PlaneGeometry(.07 * q.scale.x, .5 * q.scale.y), cm); cb.material.side = T.DoubleSide; cb.position.copy(q.position); cb.position.z += .012; cb.rotation.set(0, .1, rz); noShadow(cb); g.add(cb); }); });
        if (R2) { const fl = mesh(new T.PlaneGeometry(.22, .12), pl(i === 1 ? 0xd8283c : 0xffd65a)); fl.material.side = T.DoubleSide; fl.position.set(x0 + .12, .72 + h, 0); g.add(fl); } });
      // the lion figurehead at the bow (its mane), and the ship's own face on the hull's side
      blob(g, pl(0xe8a04a), [-.98, .66, 0], [.26, .26, .2]); blob(g, pl(0xf4d090), [-1.04, .66, .06], [.16, .16, .14]);
      const fs = flatS(-.3, .5, .356);
      eyes = face(g, fs, { er: .09, gap: .2, v: .02, mouth: 'smile', mw: .07, my: .14, by: .08, bx: .14 });
      if (rank >= .8) brows(g, fs, .2, .14);
      if (R1) { const cr = new T.Group(); HATS.crown(cr, [0xffd65a, 0xffffff], L); cr.scale.setScalar(.62); cr.position.set(.1, 2.36, 0); for (let q = 0; q < 3; q++) put(g, cyl(.05, .06, .3, fixed(0x1a1a20, { rough: .3 }), 10), [.2 + q * .22, .44, .46], [Math.PI / 2, 0, 0]); g.add(cr); held = new T.Group(); put(held, cyl(.02, .02, .5, goldM(), 8), [0, 0, 0]); blob(held, gemM(0xff3d6e), [0, .27, 0], .05); held.position.set(-1.34, .5, .2); held.rotation.z = .4; }
      head = [1.0, .6, .1]; top = [0, 2.5, 0, 0];
    } else if (k === 'spiral') {
      // (メディチガチョウ, UR) the spiral board itself, standing like a great medal: 63 squares wound inward, a goose every ninth,
      // the goose of 63 at the heart; the goose's head and neck rise out of the top, the Medici's round gold balls on the rim at SSR / UR
      const bm = L ? goldM() : R2 ? LAC(0x6a1a0a) : wood(0x8a5a34); put(g, cyl(1.0, 1.0, .18, bm, 56), [0, 1.12, -.02], [Math.PI / 2, 0, 0]);
      const st = noShadow(mesh(new T.CircleGeometry(.98, 56), spiralTex(L))); st.position.set(0, 1.12, .072); g.add(st);
      const nk = new T.Group(); blob(nk, pl(0xfbfaf4), [0, .32, 0], [.12, .36, .12]); blob(nk, pl(0xfbfaf4), [0, .72, .06], [.22, .2, .22]); put(nk, cone(.07, .22, pl(0xff9a3a, { rough: .4 }), 12), [0, .68, .3], [Math.PI / 2, 0, 0]); nk.position.set(0, 1.92, -.04); g.add(nk);
      const hc = V3(0, 2.64, .02), HR = [.22, .2, .22];
      eyes = face(g, ell(hc, HR), { er: .055, gap: .1, v: .05, mouth: 'none', by: .06, bx: .07 });
      brows(g, ell(hc, HR), .1, .13);
      [-1, 1].forEach(s => { blob(g, pl(0xfbfaf4), [s * 1.0, 1.1, -.1], [.12, .3, .2], [0, 0, s * .4]); blob(g, pl(0xff9a3a), [s * .3, .06, .14], [.18, .06, .22]); put(g, cyl(.03, .03, .2, pl(0xff9a3a), 8), [s * .3, .18, .04]); });
      if (R1) { const cr = new T.Group(); HATS.bigcrown(cr, [0xffd65a, 0xffffff], L); cr.scale.setScalar(.5); cr.position.set(0, 2.8, 0); g.add(cr); }
      if (R2) { for (let i = 0; i < 6; i++) { const a = Math.PI * (.2 + i * .12); blob(g, i === 2 ? pl(0x2a5ad8) : (L ? goldM() : pl(0xd8283c)), [Math.cos(a) * 1.06, 1.12 + Math.sin(a) * 1.06, .1], .08); } }
      if (L) { capeOn(g, pl(m.cape || 0xa8472c)); held = new T.Group(); [0, 1].forEach(i => { const d = new T.Group(); K.sq(d, goldM(), [0, 0, 0], [.22, .22, .22], .3); d.position.set(i * .26, 0, 0); d.rotation.set(.3 + i, .5, .1); held.add(d); }); held.position.set(-1.1, .5, .3); }
      head = [1.2, .7, .1]; top = [0, 3.0, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'spiral') blob(g, goldM(), k === 'ship' ? [.2, .5, .38] : k === 'well' ? [.4, .4, .7] : [.42, .5, .14], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'spiral' || k === 'ship' ? 1.6 : 1.35);
    TU(g, tier, k === 'spiral' ? { y: 1.2, r: 1.35 } : k === 'ship' ? { y: 1.3, r: 1.3 } : { y: 1.1, r: 1.15 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('goose', body);
})();
