/* アトラモ（ボス）の体 — ウル王朝のゲーム（ur）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がウル王朝のゲームの別の要素そのもの —
     1 シュメメェ＝四面体のサイコロ（白い先端、羊の巻き毛）／2 キャララクダ＝貝と瑠璃の駒（5つの点）／3 ネンドホー＝ルールを刻んだ粘土板（紀元前177年ごろの書記）／
     4 ウーリーワン＝王墓から出た盤の箱（1922〜34年のウーリーの発掘）／5 プアビンビ＝プアビ女王の金の頭飾り／6 タテゴモー＝王墓の牛頭の竪琴／
     7 ウルナンムオン＝ロゼットのマスとジッグラト（UR）。案内役ロゼットン＝盤のロゼットのマス。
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
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const feet = (col, x = .3, y = .07) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .16], [.17, .08, .2]));
    const arms = (col, x, y) => [-1, 1].forEach(s => blob(g, pl(col), [s * x, y, .1], [.1, .18, .1], [0, 0, s * .5]));
    const urPiece = (dark, r = .14) => { const o = new T.Group(); put(o, cyl(r, r, r * .4, fixed(dark ? 0x2a2230 : SHELL, { rough: .4 }), 24), [0, 0, 0]); [[0, 0], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]].forEach(([a, b]) => blob(o, fixed(LAPIS), [a * r, r * .21, b * r], [r * .13, r * .03, r * .13])); return o; };
    if (k === 'tetra') {
      // (シュメメェ) the four-sided die of Ur: a tetrahedron of bone with two of its four tips inlaid white; the lamb's woolly fleece
      // round the waist and floppy ears; R a necklace of lapis beads, SR a woollen kaunakes skirt
      const dm = L ? goldM() : R2 ? LAC(0x2a5ab8) : fixed(0xc8a878, { rough: .5 });  const tt = mesh(new T.TetrahedronGeometry(1.0, 0), dm); tt.rotation.set(-Math.atan(1 / Math.SQRT2) + Math.PI, Math.PI / 4, 0); tt.position.y = .9; g.add(tt);
      [[0, 1.9, 0], [.82, .45, .47]].forEach(p => blob(g, fixed(0xfbfaf4, { rough: .3 }), p, .12));
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, pl(0xfffaf2, { rough: 1 }), [Math.cos(a) * .58, .5 + (i % 2) * .05, Math.sin(a) * .5], [.16, .14, .16]); }
      [-1, 1].forEach(s => blob(g, pl(0xf0e4d4), [s * .44, 1.36, .1], [.06, .16, .1], [0, 0, s * 1.0]));
      blob(g, pl(0xfff4ea), [0, 1.08, .36], [.3, .26, .14]);
      const fs = ell(V3(0, 1.08, .36), [.3, .26, .14]);
      eyes = face(g, fs, { er: .06, gap: .11, v: .03, mouth: 'w', mw: .05, by: .1, bx: .08 });
      feet(0x8a7a6a, .3);
      if (R1) { for (let i = 0; i < 11; i++) { const a = Math.PI * (.1 + i / 10 * .8); blob(g, i % 2 ? (L ? goldM() : gemM(LAPIS)) : fixed(0xd8a040), [Math.cos(a) * .38, .84 - Math.sin(a) * .06, .26 + Math.sin(a) * .2], .06); put(g, cone(.16, .26, L ? goldM() : fixed(0xe8b440, { rough: .3 }), 3), [0, 1.86, 0]); } }
      if (R1) { held = new T.Group(); put(held, cyl(.025, .025, 1.3, wood(0x8a6a40), 8), [0, 0, 0]); put(held, tor(.14, .025, wood(0x8a6a40), Math.PI), [.14, .65, 0]); held.position.set(-.9, .75, .3); }
      if (R2) { const kc = [0xc89a60, 0xe8d0a8, 0xc89a60]; for (let r = 0; r < 3; r++) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; blob(g, pl(kc[r], { rough: 1 }), [Math.cos(a) * (.82 - r * .06), .12 + r * .16, Math.sin(a) * (.72 - r * .06)], [.12, .1, .07], [0, -a, 0]); } }
      head = [1.0, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'piece') {
      // (キャララクダ) a gaming piece of shell with five lapis dots, on its edge; the camel's hump of a second piece stacked on top,
      // its long neck and head; R a turban, SR a caravan saddle bag
      const pm = L ? goldM() : R2 ? LAC(0xa83a24) : fixed(0xf0e2c0, { rough: .75, under: 0xd8c8a0, uk: .3 });  put(g, cyl(.7, .7, .28, pm, 40), [0, .92, 0], [Math.PI / 2, 0, 0]); put(g, cyl(.705, .705, .2, fixed(0x8a6a48, { rough: .6 }), 40, true), [0, .92, 0], [Math.PI / 2, 0, 0]); put(g, tor(.68, .035, fixed(0x8a6a48)), [0, .92, .145]);
      [[0, 0], [.42, .42], [-.42, .42], [.42, -.42], [-.42, -.42]].forEach(([a, b]) => blob(g, L ? gemM(LAPIS) : fixed(LAPIS, { rough: .3 }), [a * .7, .92 + b * .7, .145], [.09, .09, .02]));
      const hp = urPiece(true, .3); hp.position.set(.1, 1.66, -.05); hp.rotation.z = .2; g.add(hp);
      [[-.4, -.1], [.4, -.1], [-.3, .1], [.3, .1]].forEach(([x0, z0]) => put(g, cyl(.06, .05, .3, pl(c[0]), 10), [x0, .15, z0]));
      const nk = new T.Group(); blob(nk, pl(c[0]), [0, .25, 0], [.11, .3, .11], [.35, 0, 0]); blob(nk, pl(c[0]), [0, .56, .18], [.19, .16, .24]); blob(nk, pl(shade(c[0], -.06)), [0, .52, .38], [.1, .09, .08]); [-1, 1].forEach(s => blob(nk, pl(c[0]), [s * .12, .7, .08], [.035, .07, .03])); nk.position.set(-.66, 1.22, .2); nk.rotation.set(0, .5, .25); g.add(nk);
      const fsh = ell(V3(-.66 - .1, 1.78, .44), [.19, .16, .24]);
      eyes = face(g, fsh, { er: .05, gap: .09, v: .03, mouth: 'smile', mw: .04, my: .11, by: .09, bx: .06 });
      if (rank >= .15) brows(g, fsh, .09, .09);
      if (R1) hat(g, 'turban', m.hc || [0xd83a4a, 0xffd65a], L, [-.76, 1.96, .4], .52);
      if (R2) [-1, 1].forEach(s => { K.sq(g, pl(m.rc || 0xa8472c, { rough: .9 }), [s * .72, .62, -.04], [.18, .4, .36], .4); blob(g, AC, [s * .8, .62, .12], [.03, .03, .03]); });
      head = [1.3, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'tablet') {
      // (ネンドホー) the clay tablet with the rules in cuneiform, written c. 177 BC by the scribe Itti-Marduk-balāṭu: a pillowy slab
      // of baked clay, the wedges in rows, the board drawn on its back; the owl's tufts. R a reed stylus, SR a scribe's fringed robe
      const tm = L ? goldM() : R2 ? LAC(0x8a4a2a) : fixed(0xc89868, { rough: .85 });  K.sq(g, tm, [0, 1.04, 0], [1.1, 1.5, .3], .45);
      ladder(g, tier, [0, 1.04, .155], 1.04, 1.44, { t: tier >= 3 ? .05 : .03 });
      const ct = noShadow(mesh(new T.PlaneGeometry(.96, 1.3), cuneiTex(L))); ct.position.set(0, .98, .152); g.add(ct);
      [-1, 1].forEach(s => put(g, cone(.08, .24, tm, 10), [s * .34, 1.88, 0], [0, 0, -s * .35]));
      arms(0xa87850, .64, .96); feet(0x8a6040, .3);
      blob(g, fixed(0xd8b080, { rough: .7 }), [0, 1.5, .14], [.34, .17, .04]);
      const fs = flatS(0, 1.52, .18);
      eyes = face(g, fs, { er: .07, gap: .15, v: .0, mouth: 'none', by: .05, bx: .1 });
      blob(g, pl(0xe8a040, { rough: .4 }), [0, 1.44, .19], [.04, .05, .03]);
      if (rank >= .3) brows(g, fs, .15, .1);
      if (R1) { held = new T.Group(); put(held, cyl(.03, .02, .8, wood(0xc8b070), 6), [0, 0, 0], [0, 0, .4]); held.position.set(-.82, .9, .3); K.sq(g, L ? goldM() : fixed(0xe8b440, { rough: .3 }), [0, 1.74, 0], [1.16, .12, .34], .3); blob(g, gemM(LAPIS), [0, 1.74, .18], [.09, .07, .03]); }
      if (R2) { const rb = pl(m.rc || 0x5a6ab8, { rough: .8 }); blob(g, rb, [0, .5, -.05], [.62, .44, .3]); for (let i = 0; i < 11; i++) blob(g, rb, [-.5 + i * .1, .1, .2], [.03, .08, .03]); }
      head = [1.2, .8, .1]; top = [0, 2.1, 0, 0];
    } else if (k === 'box') {
      // (ウーリーワン) the gaming board from the royal tomb that Leonard Woolley dug up (1922–34): a box board standing on end, its
      // shell plaques with rosettes, eyes and dots, inlaid with lapis and red; the dog's ears, a pith helmet at R, a field jacket at SR
      const bm = L ? goldM() : R2 ? LAC(0x14204a) : wood(0x3a2a20); K.sq(g, bm, [0, 1.1, 0], [1.9, .78, .3], .2);
      ladder(g, tier, [0, 1.1, .155], 1.88, .76);
      const bt = noShadow(mesh(new T.PlaneGeometry(1.84, .7), boardTex(L))); bt.position.set(0, 1.1, .152); g.add(bt);
      [-1, 1].forEach(s => blob(g, pl(c[0]), [s * .44, 1.62, .02], [.12, .26, .08], [0, 0, s * .3]));
      blob(g, pl(c[0]), [0, 1.64, .06], [.36, .26, .2]);
      const fsh = ell(V3(0, 1.64, .06), [.36, .26, .2]);
      eyes = face(g, fsh, { er: .055, gap: .12, v: .04, mouth: 'w', mw: .05, by: .08, bx: .08 });
      blob(g, fixed(0x2a2230), [0, 1.58, .26], [.05, .035, .03]);
      if (rank >= .45) brows(g, fsh, .12, .1);
      [[-.7, 0], [.7, 0]].forEach(([x0]) => put(g, cyl(.07, .06, .7, bm, 10), [x0, .36, 0]));
      arms(c[0], 1.02, 1.0); feet(c[0], .7);
      if (R1) { const hh = new T.Group(); blob(hh, pl(0xe8dcc0), [0, .12, 0], [.36, .18, .4]); put(hh, cyl(.46, .46, .02, pl(0xe8dcc0), 28), [0, .02, 0]); put(hh, tor(.33, .025, pl(0x8a6a40)), [0, .06, 0], [Math.PI / 2, 0, 0]); hh.position.set(0, 1.82, 0); g.add(hh); held = new T.Group(); put(held, cyl(.02, .02, .5, wood(0x8a6a40), 6), [0, 0, 0]); K.sq(held, fixed(0x8a8a92, { rough: .3 }), [0, .27, 0], [.16, .08, .05], .4); held.position.set(-1.12, .7, .2); }
      if (R2) { const nk = pl(0xd8283c, { rough: .7 }); put(g, cone(.3, .3, nk, 3), [0, 1.36, .24], [Math.PI, 0, 0]).scale.set(1, 1, .3); K.sq(g, pl(0x7a4a28, { rough: .7 }), [0, .9, .2], [2.0, .1, .04], .3, [0, 0, -.3]); K.sq(g, pl(0x8a5a30, { rough: .7 }), [.82, .56, .24], [.34, .3, .1], .3); }
      if (R2) { const jk = pl(m.rc || 0xa8946a, { rough: .85 }); K.sq(g, jk, [0, .64, .12], [.7, .3, .16], .4); [-1, 1].forEach(s => K.sq(g, jk, [s * .22, .62, .2], [.14, .12, .04], .4)); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'headdress') {
      // (プアビンビ) Queen Puabi's gold headdress: a crown of gold leaves on ribbons, the tall comb of gold flowers rising behind,
      // great gold hoop earrings, the lapis-and-carnelian beads — the deer's face beneath; R more flowers, SR the bead cape
      const gm = L ? goldM() : fixed(0xe8b440, { rough: .35, sheen: 0xfff3c0, sheenK: .5 });
      const hc = V3(0, 1.3, 0), HR = [.48, .46, .44]; blob(g, pl(c[0]), [hc.x, hc.y, hc.z], HR); blob(g, pl(0xfff4e6), [0, 1.18, .3], [.24, .2, .14]);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) { const t = (i / 13 - .5) * Math.PI * .95, rr = .5 + r * .03; blob(g, gm, [Math.sin(t) * rr, 1.48 + r * .08, Math.cos(t) * rr - .02], [.07, .04, .02], [0, t, 0]); }
      const comb = new T.Group(); put(comb, cyl(.02, .02, .7, gm, 6), [0, .35, 0]); [-1, 0, 1].forEach(s => { put(comb, cyl(.015, .015, .6, gm, 6), [s * .2, .35, 0], [0, 0, -s * .3]); const fl = new T.Group(); for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; blob(fl, gm, [Math.cos(a) * .07, Math.sin(a) * .07, 0], [.05, .03, .01], [0, 0, a]); } blob(fl, gemM(LAPIS), [0, 0, .01], .03); fl.scale.setScalar(1.9); fl.position.set(s * .32, .72 - Math.abs(s) * .05, 0); comb.add(fl); }); comb.position.set(0, 1.62, -.24); g.add(comb);
      [-1, 1].forEach(s => { put(g, tor(.12, .03, gm), [s * .5, 1.08, .02], [0, Math.PI / 2, 0]); put(g, cone(.07, .3, pl(c[0]), 10), [s * .36, 1.68, -.1], [0, 0, -s * .6]); });
      blob(g, pl(c[0]), [0, .58, 0], [.42, .4, .36]); for (let i = 0; i < 4; i++) put(g, tor(.36 - i * .02, .03, i % 2 ? gemM(LAPIS) : fixed(0xc84a30, { rough: .3 })), [0, .9 - i * .04, .05], [Math.PI / 2 - .3, 0, 0]);
      feet(c[0], .26);
      eyes = face(g, ell(hc, HR), { er: .07, gap: .17, v: .02, mouth: 'smile', mw: .05, my: .17, by: .1, bx: .11 });
      if (R1) { put(g, tor(.47, .045, gm), [0, 1.42, .02], [Math.PI / 2 - .15, 0, 0]); for (let q = 0; q < 9; q++) { const a = -.9 + q * .225; put(g, cyl(.006, .006, .12, gm, 4), [Math.sin(a) * .46, 1.34, Math.cos(a) * .44], [.2, 0, 0]); blob(g, gemM(q % 2 ? 0xc84a30 : LAPIS), [Math.sin(a) * .47, 1.27, Math.cos(a) * .45], .04); } }
      if (R1) { [-1, 1].forEach(s => { const fl = new T.Group(); for (let p = 0; p < 8; p++) { const a = p / 8 * Math.PI * 2; blob(fl, gm, [Math.cos(a) * .09, Math.sin(a) * .09, 0], [.06, .035, .01], [0, 0, a]); } blob(fl, gemM(0xc84a30), [0, 0, .01], .035); fl.scale.setScalar(2.4); fl.position.set(s * .52, 1.5, .18); fl.rotation.y = s * .5; g.add(fl); }); for (let q = 0; q < 9; q++) { const a = -.9 + q * .225; blob(g, q % 2 ? gemM(0xc84a30) : (L ? goldM() : fixed(0xe8b440, { rough: .3 })), [Math.sin(a) * .36, .98, Math.cos(a) * .32 + .02], .055); } }
      if (R2) { for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = -.8 + i * .2; blob(g, (r + i) % 3 ? gemM(LAPIS) : (L ? goldM() : fixed(0xc84a30)), [Math.sin(a) * .46, .7 - r * .1, Math.cos(a) * .4], .04); } }
      head = [1.1, .8, .1]; top = [0, 2.45, 0, 0];
    } else if (k === 'lyre') {
      // (タテゴモー) the bull-headed lyre of the royal tomb: the sound box with its shell-inlaid front, the two uprights and the
      // crossbar with its strings, the golden bull's head with the lapis beard at the front (the face); R the plectrum, SR inlay panels
      const bx = L ? goldM() : R2 ? LAC(0x2a0a06) : wood(0x4a3020); K.sq(g, bx, [0, .56, -.1], [1.3, .6, .4], .25);
      [-1, 1].forEach(s => put(g, cyl(.05, .05, 1.6, bx, 10), [s * .52, 1.35, -.18], [0, 0, s * -.08]));
      put(g, cyl(.05, .05, 1.3, bx, 10), [0, 2.12, -.18], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 8; i++) put(g, cyl(.006, .006, 1.3, fixed(0xe8dcc0), 4), [-.4 + i * .114, 1.4, -.14], [0, 0, (i - 3.5) * -.012]);
      const pan = K.decal('urlyre' + (L ? 'g' : ''), 128, 64, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f6efe0' : '#e8dcc0'; x.fillRect(i * W / 4 + 2, 2, W / 4 - 4, H - 4); x.strokeStyle = '#2a2233'; x.lineWidth = 2; x.beginPath(); x.arc(i * W / 4 + W / 8, H / 2, 8, 0, 7); x.stroke(); } });
      const pd = noShadow(mesh(new T.PlaneGeometry(.9, .44), pan)); pd.position.set(.12, .56, .102); g.add(pd);
      const gh = L ? goldM() : fixed(0xe8b440, { rough: .3, sheen: 0xfff3c0, sheenK: .5 }); const hc = V3(-.52, 1.0, .18), HR = [.3, .28, .3]; blob(g, gh, [hc.x, hc.y, hc.z], HR); blob(g, gh, [-.52, .9, .42], [.17, .13, .12]);
      [-1, 1].forEach(s => { put(g, cone(.05, .36, gemM(LAPIS), 10), [-.52 + s * .26, 1.3, .1], [0, 0, -s * .7]); blob(g, gh, [-.52 + s * .3, 1.12, .12], [.07, .04, .05]); });
      const bd = new T.Group(); for (let i = 0; i < 5; i++) put(bd, cone(.035, .3, gemM(LAPIS), 8), [(i - 2) * .05, -.15, 0], [Math.PI, 0, 0]); bd.position.set(-.52, .74, .4); g.add(bd);
      feet(0x4a3020, .4);
      const fs = ell(hc, HR);
      eyes = face(g, fs, { er: .055, gap: .11, v: .06, mouth: 'none', by: .06, bx: .08 });
      if (rank >= .8) brows(g, fs, .11, .13);
      if (R1) { held = new T.Group(); K.sq(held, fixed(0xf6efe0), [0, 0, 0], [.22, .28, .05], .4); blob(held, gemM(LAPIS), [0, 0, .03], [.06, .06, .02]); held.position.set(.85, 1.0, .3); put(g, tor(.2, .04, gemM(LAPIS)), [-.52, 1.24, .14], [Math.PI / 2 - .2, 0, 0]); put(g, tor(.27, .045, L ? goldM() : fixed(0xe8b440, { rough: .3 })), [-.52, .82, .24], [Math.PI / 2 - .5, 0, 0]); for (let q = 0; q < 6; q++) { blob(g, pl(q % 2 ? 0xfbfaf4 : 0xc8283a, { rough: .8 }), [-.5 + q * .2, 2.12, -.08], [.07, .06, .06]); put(g, cone(.04, .2, pl(q % 2 ? 0xfbfaf4 : 0xc8283a), 6), [-.5 + q * .2, 1.98, -.08], [Math.PI, 0, 0]); } }
      if (R2) { [-1, 1].forEach(s => { K.sq(g, gemM(LAPIS), [s * .66, .56, 0], [.04, .5, .36], .4); }); const cl = pl(0xc8283a, { rough: .8 }); K.sq(g, cl, [.12, .9, -.1], [1.4, .08, .5], .2); K.sq(g, cl, [.12, .76, .16], [1.4, .3, .04], .2); for (let i = 0; i < 9; i++) put(g, cone(.035, .14, goldM(), 6), [-.52 + i * .16, .56, .17], [Math.PI, 0, 0]); }
      head = [1.1, .7, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'ziggurat') {
      // (ウルナンムオン, UR) the ziggurat of Ur — the stepped temple king Ur-Nammu built — with the rosette square as its face and the
      // lion's mane round the top terrace; R a crown, SR the stairway banners, SSR / UR gold, a cape and the stars
      const zm = L ? goldM() : R2 ? LAC(0x2a5ab8) : fixed(c[0], { rough: .8 }), zm2 = L ? goldM() : R2 ? LAC(0x1a3a8a) : fixed(shade(c[0], -.1), { rough: .8 }); 
      [[1.8, .5, 0], [1.4, .45, .5], [1.0, .4, .95]].forEach(([w, h, y0], i) => K.sq(g, i % 2 ? zm2 : zm, [0, y0 + h / 2, 0], [w, h, w * .8], .15));
      K.sq(g, fixed(0x8a6a4a, { rough: .8 }), [0, .5, .76], [.32, 1.0, .1], .2, [-.5, 0, 0]);
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; blob(g, pl(i % 2 ? 0xe8a040 : 0xc87a30), [Math.sin(a) * .62, 1.74 + Math.cos(a) * .55, -.05], [.14, .18, .08], [0, 0, -a]); }
      K.sq(g, fixed(SHELL, { rough: .5 }), [0, 1.74, .02], [.82, .82, .16], .2);
      const rt = noShadow(mesh(new T.PlaneGeometry(.76, .76), rosetteTex(L))); rt.position.set(0, 1.74, .102); g.add(rt);
      blob(g, pl(0xfff0d8), [0, 1.76, .14], [.2, .16, .04]);
      const fs = flatS(0, 1.78, .18);
      eyes = face(g, fs, { er: .055, gap: .1, v: .03, mouth: 'w', mw: .04, by: .06, bx: .07 });
      brows(g, fs, .1, .1);
      if (R1) hat(g, 'bigcrown', m.hc || [0xffd65a, 0xffffff], L, [0, 2.22, -.02], .56);
      if (R2) [-1, 1].forEach(s => { put(g, cyl(.03, .03, 1.5, AC, 6), [s * .92, 1.25, .5]); const fl = mesh(new T.PlaneGeometry(.36, .56), pl(s > 0 ? LAPIS : RED)); fl.material.side = T.DoubleSide; fl.position.set(s * .92 + s * .19, 1.7, .5); g.add(fl); blob(g, goldM(), [s * .92, 2.02, .5], .05); });
      if (R2) K.sq(g, pl(RED, { rough: .8 }), [0, .52, .8], [.24, .98, .04], .1, [-.5, 0, 0]);
      if (L) capeOn(g, pl(m.cape || LAPIS));
      head = [1.4, .9, .1]; top = [0, 2.6, 0, 0];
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
    if (L && k !== 'ziggurat') blob(g, goldM(), k === 'box' ? [.5, .6, .16] : [.4, .5, .3], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'ziggurat' || k === 'box' ? 1.55 : 1.35);
    if (k !== 'rosette') TU(g, tier, k === 'ziggurat' || k === 'box' ? { y: 1.2, r: 1.3 } : { y: 1.1, r: 1.1 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('ur', body);
  // ロゼットン: the rules course's guide (images/atlas/av/rosetton-1.webp — node tools/boss-render.js --id rosetton-1)
  AtlasBoss3D.guide('rosetton', 'ur', { body: 'rosette', c: [0xf6efe0, 0xffffff, 0x2a4aa8] });
})();
