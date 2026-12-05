/* アトラモ（ボス）の体 — ドミノ（domino）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がドミノの別の要素そのもの —
     1 ピプルカ＝[0|1] の牌（カフェのイルカ、案内役）／2 パチャロット＝カリブの街角のドミノ卓（オウム）／3 ヴェネニャン＝名前の由来の仮装「ドミノ」（フードとマスク）／
     4 パブワン＝英国パブで点を数えるクリベッジ盤／5 マギンズク＝4方向にのびるスピナー（ダブル）の十字／6 コッパイパンダ＝中国の細長い骨牌／7 ロクレオ＝[6|6] の牌（UR）。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel, craftRing, craftFrame, nacreM, GOLDM } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR, 2026-12-05): a deep, rich gold (the shared goldM is pale) — SR is the body's material upgraded, R its craftsman's details
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o)), BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 }), NACRE = () => fixed(0xf6f2ff, { under: 0xc8d8ff, uk: .5, sheen: 0xa8f0ff, sheenK: .9, rough: .12 });
  /* ---- the pips (the classic layout; the café set's colours at SR / SSR) ---- */
  const DMP = { 0: [], 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]],
    5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]] };
  const DMC = ['#1a1a20', '#2f8ad8', '#2aa058', '#d8283c', '#7a4ad8', '#e07a1a', '#1a1a20'];
  const dmFace = (a, b, col, line) => K.decal('dmb-' + a + b + (col ? 'c' : '') + (line ? 'l' + line : ''), 128, 256, (x, W, H) => { x.clearRect(0, 0, W, H);
    [[a, 0], [b, H / 2]].forEach(([n, y0]) => DMP[n].forEach(([u, v]) => { x.fillStyle = col ? DMC[n] : '#1a1a20'; x.beginPath(); x.arc(W * u, y0 + H / 2 * v, W * .1, 0, 7); x.fill(); }));
    if (line) { x.fillStyle = line; x.fillRect(W * .12, H / 2 - 3, W * .76, 6); } });
  const ivory = () => pl(0xfbf6ea, { under: 0xe8e0cc, uk: .35 });
  // a tile w × h (face toward +z, centre at the origin): ivory front, a dark back, the pips a over b (a = null: blank face, no decal)
  const tileG = (w, h, a, b, o = {}) => { const g = new T.Group(), d = o.d || w * .34;
    K.sq(g, o.front || ivory(), [0, 0, d * .12], [w, h, d * .76], .3); K.sq(g, o.back || fixed(0x1e1a22, { rough: .35 }), [0, 0, -d * .22], [w * .96, h * .97, d * .56], .3);
    if (a != null) { const p = noShadow(mesh(new T.PlaneGeometry(w * .86, h * .9), dmFace(a, b, o.col, o.line === undefined ? '#9a8a70' : o.line))); p.position.z = d * .5 + .006; g.add(p); }
    return g; };
  // a small tile in the paw (c.f 'a|b')
  PROPS.dmtile = (c, L) => { const g = new T.Group(), f = (c && c.f || '6|6').split('|').map(Number);
    K.sq(g, fixed(0xf8f2e4, { rough: .35 }), [0, 0, .02], [.26, .5, .1], .3); K.sq(g, L ? goldM() : fixed(0x1e1a22, { rough: .35 }), [0, 0, -.05], [.26, .5, .06], .3);
    const d = noShadow(mesh(new T.PlaneGeometry(.24, .48), dmFace(f[0], f[1], L, '#8a7a60'))); d.position.set(0, 0, .072); g.add(d); g.rotation.set(-.2, .2, .1); return g; };
  /* ---- shared bits (as golf.js) ---- */
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = 0, rz = 0) => { const hg = new T.Group(); (HATS[kind] || HATS.none)(hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .55 }, o));
  // an English flat cap (pub) and a Chinese skullcap with its knot (骨牌)
  HATS.dmflatcap = (g, c, L) => { const m = pl(c[0]); blob(g, m, [0, .08, -.04], [.56, .18, .56]); blob(g, m, [0, .04, .42], [.4, .05, .22]); blob(g, L ? goldM() : pl(c[1] || c[0]), [0, .2, 0], .05); };
  HATS.dmskull = (g, c, L) => { const m = pl(c[0]); const s = mesh(new T.SphereGeometry(.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); g.add(s); put(g, tor(.5, .035, L ? goldM() : pl(c[1] || 0xd8283c)), [0, .02, 0], [Math.PI / 2, 0, 0]);
    blob(g, L ? goldM() : pl(c[1] || 0xd8283c), [0, .52, 0], [.09, .08, .09]); [0, 1, 2, 3, 4, 5].forEach(i => { const a = i / 6 * Math.PI * 2; put(g, cyl(.006, .006, .48, fixed(0x2a2230), 4), [Math.sin(a) * .26, .36, Math.cos(a) * .26], [Math.cos(a) * -.6, 0, Math.sin(a) * .6]); }); };
  /* ---- textures ---- */
  // the cribbage board's face: three tracks of holes in fives, a brass strip and the 121 hole at the top (the eyes go in the space above)
  const cribTex = gold => K.decal('dmcrib' + (gold ? 'g' : ''), 160, 300, (x, W, H) => { x.clearRect(0, 0, W, H);
    const tr = ['#c8282c', '#2a5aa8', '#2a8a4a'];
    for (let t = 0; t < 3; t++) { const cx = W * (.24 + t * .26);
      for (let i = 0; i < 30; i++) { const cy = H * .2 + i * (H * .76 / 30) + Math.floor(i / 5) * 2.4; x.fillStyle = '#3a2416'; x.beginPath(); x.arc(cx, cy, 2.9, 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,210,.35)'; x.beginPath(); x.arc(cx + .8, cy + 1, 1.2, 0, 7); x.fill(); }
      x.fillStyle = tr[t]; x.fillRect(cx - 7, H * .985 - 8, 14, 6); }
    x.fillStyle = gold ? '#ffd65a' : '#c8a050'; x.fillRect(W * .1, H * .14, W * .8, 5); x.fillStyle = '#3a2416'; x.beginPath(); x.arc(W * .5, H * .1, 5, 0, 7); x.fill(); });
  // the panda's eye patches
  const patchTex = () => K.decal('dmpatch', 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#1a1a20'; [-1, 1].forEach(s => { x.save(); x.translate(W * (.5 + s * .24), H * .5); x.rotate(s * -.5); x.beginPath(); x.ellipse(0, 0, W * .14, H * .38, 0, 0, 7); x.fill(); x.restore(); }); });
  // the long Chinese tile's face: the big red 1 (high in the upper half, under the eyes it is the nose) over the red 4
  const guTex = gold => K.decal('dmgu' + (gold ? 'g' : ''), 128, 320, (x, W, H) => { x.clearRect(0, 0, W, H);
    const red = '#d0202c'; x.fillStyle = red; x.beginPath(); x.arc(W * .5, H * .3, W * .15, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(W * .46, H * .29, W * .05, 0, 7); x.fill();
    x.fillStyle = gold ? '#c8962a' : '#8a7a60'; x.fillRect(W * .12, H * .5 - 3, W * .76, 6);
    [[.3, .64], [.7, .64], [.3, .84], [.7, .84]].forEach(([u, v]) => { x.fillStyle = red; x.beginPath(); x.arc(W * u, H * v, W * .12, 0, 7); x.fill(); }); });
  // the guayabera's pleats (two pairs of tucks and pockets, buttons down the middle)
  const guayTex = () => K.decal('dmguay', 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(160,150,130,.7)'; x.lineWidth = 3;
    [.16, .22, .78, .84].forEach(u => { x.beginPath(); x.moveTo(W * u, 0); x.lineTo(W * u, H); x.stroke(); }); x.fillStyle = 'rgba(160,150,130,.5)'; [[.08, .5], [.7, .5]].forEach(([u, v]) => x.fillRect(W * u, H * v, W * .22, 4)); });

  /* ---- the bodies (2026-12-05, rebuilt to independent review A: every grade upgrades the tile itself — never a hat, a costume, a cape,
     a halo or gold all over). N: plain bone and black wood · R: a craftsman's set (a brass spinner pin through the tile, an inlay border,
     more tiles) · SR: lacquered backs, the coloured café pips, a red lacquer band edged in brass · SSR / UR: a mother-of-pearl band with gems */
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const back = (col) => R2 ? LAC(col) : fixed(0x1e1a22, { rough: .35 });
    const pin = (p) => { if (R1) { blob(g, BRASS(), p, [.07, .07, .03]); } };
    if (k === 'dolphin') {
      // (ピプルカ) the café's [0|1] tile standing up — the dolphin: a snout under the eyes, a dorsal fin on the back, flippers and flukes.
      // R a brass spinner pin and a bone inlay border; SR the navy-lacquered back, the café's coloured pips, a red band; SSR mother-of-pearl
      const c = V3(0, 1.02, 0), S = [1.08, 1.84, .5], Tw = ivory(), Tb = back(0x1a2a5a);
      K.sq(g, Tw, [c.x, c.y, c.z + .06], S, .3); K.sq(g, Tb, [c.x, c.y, c.z - .26], [1.04, 1.8, .3], .3);
      const front = K.sqs(c, S, .3), fz = c.z + S[2] / 2 + .062;
      const pf = noShadow(mesh(new T.PlaneGeometry(.92, 1.7), dmFace(0, R2 ? 5 : 1, R2, '#9a8a70'))); pf.position.set(0, c.y - .02, fz); g.add(pf);
      craftFrame(g, tier, { p: [0, c.y - .02, fz + .004], w: 1.04, h: 1.8, b: .1, col: 0xc8202c, ri: 0x3a2214 });
      pin([0, c.y - .02, fz + .02]);
      blob(g, Tw, [0, 1.38, .42], [.24, .14, .2]); blob(g, pl(0xf0a0a8), [0, 1.33, .58], [.1, .03, .03]);
      const df = put(g, cone(.2, .5, Tb, 4), [0, 1.62, -.42], [-.7, Math.PI / 4, 0]); df.scale.z = .35;
      const fin = pl(0x5a8ac0, { under: 0x3a6a9a }); [-1, 1].forEach(s => blob(g, fin, [s * .62, .9, .02], [.08, .26, .16], [0, 0, s * .7]));
      const fl = new T.Group(); [-1, 1].forEach(s => blob(fl, Tb, [s * .22, 0, 0], [.24, .06, .13], [0, 0, s * .25])); fl.position.set(0, .14, -.56); g.add(fl);
      [-1, 1].forEach(s => blob(g, fin, [s * .28, .08, .06], [.17, .08, .18]));
      eyes = face(g, (u, v) => { const r = front(u, v + .42); r.p.z += .06; return r; }, { er: .09, gap: .22, v: .06, mouth: 'none', by: .12, bx: .16 });
      head = [1.3, .62, .1]; top = [0, 2.1, .1, 0];
    } else if (k === 'table') {
      // (パチャロット) the street-corner domino table of the Caribbean, as a parrot: four legs, the painted apron is the face (a hooked beak),
      // the felt top with the line of play, the crest, a wing slamming a tile down. R corner cup-holders and a bone inlay round the felt;
      // SR the table lacquered, a brass rail round the felt; SSR a mother-of-pearl rail with gems
      const lg = L ? LAC(0x0e0a0c) : R2 ? LAC(0x5a1a10) : wood(0x8a5a30), ap = L ? LAC(0x0e0a0c) : R2 ? LAC(0x1f7a4a) : pl(0x2aa058);   // SSR: black lacquer for the raden
      [[-.56, -.36], [.56, -.36], [-.56, .36], [.56, .36]].forEach(([x0, z0]) => { put(g, cyl(.065, .055, .56, lg, 12), [x0, .28, z0]); blob(g, lg, [x0, .03, z0 + .02], [.09, .04, .1]); });
      const AS = [1.34, .6, .9]; K.sq(g, ap, [0, .86, 0], AS, .32);
      const front = K.sqs(V3(0, .86, 0), AS, .32);
      craftFrame(g, tier, { p: [0, .86, AS[2] / 2 + .004], w: 1.3, h: .56, b: .08, col: 0xc8202c, ri: 0xf4ead8 });
      K.sq(g, L ? LAC(0x0e0a0c) : R2 ? LAC(0x4a140c) : wood(0x6a4024), [0, 1.2, 0], [1.62, .12, 1.18], .25); K.sq(g, fixed(0x1f7a4a, { rough: .95 }), [0, 1.265, 0], [1.46, .03, 1.02], .2);
      craftFrame(g, tier, { p: [0, 1.285, 0], w: 1.6, h: 1.16, b: .09, col: 0xc8202c, ri: 0xf4ead8, rx: -Math.PI / 2 });
      const lay = (a, b, x0, z0, rot) => { const t = tileG(.15, .3, a, b, { d: .06, line: '#9a8a70', col: R2 }); t.rotation.set(-Math.PI / 2, 0, rot); t.position.set(x0, 1.3, z0); g.add(t); };
      lay(3, 5, -.5, .18, Math.PI / 2); lay(5, 5, -.27, .18, 0); lay(5, 2, -.04, .18, Math.PI / 2); lay(2, 6, .27, .18, Math.PI / 2);
      [[0xd8283c, 0, .62, .08], [0xffc83a, -.16, .52, .38], [0x2a6ad8, .16, .52, -.3], [0x2aa058, -.3, .4, .6], [0xd8283c, .3, .4, -.56]].forEach(([col, x0, h, rz]) => blob(g, pl(col), [x0, 1.32 + h * .5, -.42], [.08, h * .5, .06], [-.25, 0, rz]));
      [-1, 1].forEach(s => { [0xd8283c, 0xffc83a, 0x2a6ad8].forEach((col, i) => blob(g, pl(col), [s * (.74 + i * .03), .88 - i * .1, .02 - i * .05], [.07, .26 - i * .04, .16], [0, 0, s * (.4 + i * .18)])); });
      blob(g, pl(0xffc83a, { rough: .4 }), [0, .8, AS[2] / 2 + .06], [.14, .11, .12]); blob(g, pl(0xe8a020, { rough: .4 }), [0, .7, AS[2] / 2 + .1], [.08, .1, .07], [.5, 0, 0]);
      eyes = face(g, (u, v) => { const r = front(u, v); r.p.z += .01; return r; }, { er: .1, gap: .25, v: .14, mouth: 'none', by: .02, bx: .17 });
      if (rank >= .15) brows(g, front, .25, .3);
      const wing = new T.Group(); blob(wing, pl(0x2aa058), [0, 0, 0], [.09, .26, .14], [0, 0, .5]); blob(wing, pl(0xd8283c), [-.08, .2, 0], [.06, .14, .1], [0, 0, .5]); const t = PROPS.dmtile(Object.assign([], { f: '6|4' }), false); t.position.set(-.16, .34, .04); t.rotation.set(-.4, .2, .3); wing.add(t);
      wing.position.set(-.86, 1.42, .2); wing.rotation.z = -.5; g.add(wing);
      if (R1) [[-.74, -.52], [.74, -.52], [-.74, .52], [.74, .52]].forEach(([x0, z0], i) => { put(g, cyl(.08, .07, .1, R2 ? BRASS() : fixed(0xc8ced8, { rough: .3 }), 12), [x0, 1.25, z0]); put(g, cyl(.06, .05, .14, pl([0xff8a3a, 0xffd65a, 0x5ac8e8, 0xff6b9a][i]), 12), [x0, 1.34, z0]); });
      head = [1.4, .9, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'chain') {
      // (ヴェネニャン) the line of play of the European block game (spread from Italy in the 18th century): a chain of tiles laid end to end,
      // turning a corner, standing up as a staircase — the cat's face on the top tile, its ears, a tail curling off the last one.
      // R a fourth tile joins, brass pins; SR lacquered backs and coloured pips, red bands; SSR mother-of-pearl bands with gems
      const chain = R1 ? [[6, 2, -.62, .3, Math.PI / 2], [2, 4, -.2, .62, 0], [4, 4, .26, 1.12, Math.PI / 2], [4, 1, .68, 1.6, 0]] : [[2, 4, -.36, .52, 0], [4, 4, .1, 1.02, Math.PI / 2], [4, 1, .52, 1.5, 0]];
      chain.forEach(([a, b, x0, y0, rz], i) => { const t = tileG(.42, .84, a, b, { back: back(0x16121c), col: R2, d: .2 }); t.rotation.z = rz; t.position.set(x0, y0, 0); g.add(t);
        craftFrame(g, tier, { p: [x0, y0, .102], w: .44, h: .86, b: .06, col: 0xc8202c, ri: 0x3a2214, rz, n: 4 }); if (R1) blob(g, BRASS(), [x0, y0, .12], .04); });
      const hx = chain[chain.length - 1][2], hy = chain[chain.length - 1][3];
      [-1, 1].forEach(s => put(g, cone(.1, .22, pl(0x2a2230), 4), [hx + s * .14, hy + .5, 0], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      put(g, tor(.22, .04, pl(0x2a2230), Math.PI * 1.2), [chain[0][2] - .36, chain[0][3] - .1, -.05], [0, 0, 2.4]);
      [-1, 1].forEach(s => blob(g, pl(0x2a2230), [s * .3 + (R1 ? -.1 : 0), .06, .1], [.16, .07, .18]));
      const fs = flatS(hx, hy + .2, .112);
      eyes = face(g, fs, { er: .065, gap: .1, v: 0, mouth: 'w', mw: .05, by: .08, bx: .08 });
      head = [1.3, .8, .1]; top = [0, hy + .8, 0, 0];
    } else if (k === 'crib') {
      // (パブワン) the cribbage board the British pubs keep Fives and Threes on: a wooden board standing up, three tracks of holes in fives,
      // two pegs in the top for its ears. R brass pegs in every track and an inlay border, a pint beside; SR the board lacquered, a red band;
      // SSR mother-of-pearl with gems
      const wm = R2 ? LAC(0x4a2a18) : wood(0xc8945a, { under: 0x8a5a30, uk: .3 }), S = [1.02, 1.9, .28], cc = V3(0, 1.02, 0);
      K.sq(g, wm, [cc.x, cc.y, cc.z], S, .26); K.sq(g, wood(0x6a4024), [0, 1.02, -.08], [.98, 1.86, .16], .26);
      const front = K.sqs(cc, S, .26), fz = S[2] / 2 + .006;
      const cb = noShadow(mesh(new T.PlaneGeometry(.86, 1.62), cribTex(false))); cb.position.set(0, .9, fz); g.add(cb);
      craftFrame(g, tier, { p: [0, 1.02, fz + .002], w: 1.0, h: 1.88, b: .08, col: 0xc8202c, ri: 0x3a2214 });
      if (R1) [[-.22, .5, 0xc8282c], [.0, .3, 0x2a5aa8], [.22, .7, 0x2a8a4a]].forEach(([x0, y0, col]) => { put(g, cyl(.02, .02, .12, BRASS(), 8), [x0, y0, fz + .05], [Math.PI / 2, 0, 0]); blob(g, pl(col), [x0, y0, fz + .11], .035); });
      [[-1, 0xc8282c], [1, 0x2a5aa8]].forEach(([s, col]) => { const pg = new T.Group(); put(pg, cyl(.035, .03, .4, R2 ? BRASS() : fixed(0xd8c090, { rough: .3 }), 10), [0, .2, 0]); blob(pg, pl(col), [0, .42, 0], [.1, .12, .1]); pg.position.set(s * .3, 1.9, 0); pg.rotation.z = -s * .42; g.add(pg); });
      [-1, 1].forEach(s => { blob(g, wm, [s * .58, 1.08, .04], [.1, .2, .1], [0, 0, s * .5]); blob(g, wood(0x6a4024), [s * .28, .07, .1], [.18, .08, .2]); });
      blob(g, fixed(0x2a2230, { rough: .4 }), [0, 1.53, fz + .03], [.07, .05, .04]);
      eyes = face(g, (u, v) => { const r = front(u, v + .62); r.p.z += .01; return r; }, { er: .085, gap: .22, v: .04, mouth: 'w', mw: .09, by: .14, bx: .14 });
      if (rank >= .3) brows(g, (u, v) => front(u, v + .62), .22, .19);
      if (R1) { const pt = new T.Group(); put(pt, cyl(.13, .11, .34, M({ color: 0xc87a1a, transparent: true, opacity: .85, roughness: .1 }), 18), [0, 0, 0]); put(pt, cyl(.135, .135, .08, fixed(0xfff8e8, { rough: .9 }), 18), [0, .2, 0]); pt.position.set(.82, .7, .3); g.add(pt); }
      head = [1.2, .7, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'spinner') {
      // (マギンズク) the spinner: the first double [5|5] laid crosswise in All Fives, open in four directions — the owl IS the cross of tiles.
      // R brass pins and an inlay border on every tile; SR black-lacquered backs, coloured pips, red bands; SSR mother-of-pearl bands with gems
      const bk = back(0x16121c), col = R2;
      const dbl = tileG(.66, 1.32, 5, 5, { back: bk, col, d: .26 }); dbl.rotation.z = Math.PI / 2; dbl.position.set(0, .82, 0); g.add(dbl);
      craftFrame(g, tier, { p: [0, .82, .136], w: 1.32, h: .66, b: .07, col: 0xc8202c, ri: 0x3a2214 });
      const hd = tileG(.74, 1.14, 0, 5, { back: bk, col, d: .26 }); hd.position.set(0, .82 + .33 + .57, -.01); g.add(hd);
      craftFrame(g, tier, { p: [0, 1.72, .126], w: .74, h: 1.14, b: .07, col: 0xc8202c, ri: 0x3a2214 });
      const hfront = K.sqs(V3(0, 1.72, -.01 + .26 * .12), [.74, 1.14, .26 * .76], .3);
      [-1, 1].forEach(s => { const w = tileG(.28, .56, 5, 1, { back: bk, col, d: .14 }); w.rotation.z = s * (Math.PI / 2 + .75); w.position.set(s * .82, 1.0, -.02); g.add(w);
        blob(g, pl(0x9a7a5a), [s * 1.0, 1.2, -.04], [.05, .1, .06], [0, 0, s * .7]); if (R1) blob(g, BRASS(), [s * .82, 1.0, .06], .035); });
      [-1, 1].forEach(s => { const f = tileG(.22, .4, 5, 1, { back: bk, col, d: .1 }); f.rotation.set(0, 0, s * .12); f.position.set(s * .24, .3, .02); g.add(f); blob(g, pl(0xffb040), [s * .26, .06, .1], [.09, .05, .12]); });
      [-1, 1].forEach(s => { put(g, cone(.1, .3, pl(0x8a6a4a), 10), [s * .3, 2.32, -.02], [0, 0, -s * .35]); put(g, cone(.05, .2, pl(0xc8a878), 10), [s * .3, 2.3, .03], [0, 0, -s * .35]); });
      pin([0, .82, .15]);
      blob(g, pl(0xffb040, { rough: .4 }), [0, 1.85, .16], [.06, .07, .05]);
      const fs = (u, v) => { const r = hfront(u, v + .22); r.p.z += .012; return r; };
      eyes = face(g, fs, { er: .1, gap: .18, v: .02, mouth: 'none', by: .1, bx: .12 });
      if (rank >= .5) brows(g, fs, .18, .17);
      head = [1.2, .9, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'guppai') {
      // (コッパイパンダ) a pair of long Chinese tiles (骨牌, from the Song dynasty on) standing side by side, the way a Pai Gow hand is shown:
      // bone faces with the red and black pips, the panda's ears, eye patches and arms across the two. R a carved bone border and brass pins;
      // SR bamboo-backed tiles (竹骨) lacquered, a red band; SSR mother-of-pearl bands with gems
      const W = .5, H = 1.9, cc = V3(0, 1.08, 0), bone = pl(0xfaf6ec, { under: 0xe8e0cc, uk: .35 }), bk = R2 ? LAC(0x6a8a3a) : fixed(0x1e1c24, { rough: .4 });
      [-1, 1].forEach(s => { K.sq(g, bone, [s * .27, cc.y, .05], [W, H, .2], .2); K.sq(g, bk, [s * .27, cc.y, -.1], [W * .96, H * .97, .16], .2);
        const gp = noShadow(mesh(new T.PlaneGeometry(W * .86, H * .92), guTex(false))); gp.position.set(s * .27, cc.y - .02, .156); g.add(gp);
        craftFrame(g, tier, { p: [s * .27, cc.y, .154], w: W, h: H, b: .06, col: 0xc8202c, ri: 0xc8a878, n: 4 }); pin([s * .27, cc.y - .1, .17]); });
      const pk = pl(0x1a1a20);
      [-1, 1].forEach(s => { blob(g, pk, [s * .48, 2.08, .02], [.13, .13, .1]); blob(g, pk, [s * .66, 1.12, .14], [.1, .24, .12], [0, 0, s * .45]); blob(g, pk, [s * .27, .08, .1], [.17, .08, .2]); });
      const ptx = noShadow(mesh(new T.PlaneGeometry(.9, .4), patchTex())); ptx.position.set(0, 1.62, .162); g.add(ptx);
      const fs = flatS(0, 1.58, .17);
      eyes = face(g, fs, { er: .075, gap: .22, v: .04, mouth: 'w', mw: .06, by: .12, bx: .12 });
      head = [1.3, .7, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'box') {
      // (ロクレオ, UR) the double-six set itself — its 28 tiles in their wooden box with the sliding lid half open, the [6|6] on the lid, the
      // lion's mane of tiles round it. R carved brass corner caps and a lock, the tiles' tops showing; SR a lacquered box, a red band;
      // SSR / UR the treasure box: a mother-of-pearl lid band set with gems
      const bm = L ? LAC(0x0e0a0c) : R2 ? LAC(0x6a0a10) : wood(0x8a5a30, { under: 0x5a3a20, uk: .3 }), BS = [1.3, 1.5, .7], cy = 1.0;
      K.sq(g, bm, [0, cy, 0], BS, .12);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) K.sq(g, ivory(), [-.48 + i * .19, cy + .62 + r * .02, -.18 + r * .22], [.16, .2, .08], .3);
      const lid = new T.Group(); K.sq(lid, L ? nacreM() : bm, [0, 0, 0], [1.26, 1.1, .08], .1); const ld = noShadow(mesh(new T.PlaneGeometry(.5, 1.0), dmFace(6, 6, R2, '#9a8a70'))); ld.position.z = .042; ld.rotation.z = Math.PI / 2; ld.scale.set(1.6, .9, 1); lid.add(ld);
      lid.position.set(0, cy - .18, .39); g.add(lid);
      craftFrame(g, tier, { p: [0, cy - .18, .44], w: 1.26, h: 1.1, b: .1, col: 0xc8202c, ri: 0xf4ead8 });
      if (R1) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => K.sq(g, BRASS(), [sx * .62, cy + sy * .72, .36], [.14, .14, .06], .2));
      for (let i = 0; i < 11; i++) { const a = -1.35 + i * .27, t = new T.Group(); K.sq(t, R2 ? LAC(0xb8401c) : pl(0xc0602a), [0, 0, 0], [.18, .32, .08], .3); t.position.set(Math.sin(a) * .9, cy + .55 + Math.cos(a) * .55, -.3); t.rotation.z = -a; g.add(t); }
      [-1, 1].forEach(s => { blob(g, pl(0xc0602a), [s * .76, cy - .1, .2], [.13, .22, .13], [0, 0, s * .45]); blob(g, pl(0xc0602a), [s * .36, .12, .12], [.18, .1, .2]); });
      const tl = new T.Group(); put(tl, cyl(.03, .03, .8, pl(0xc0602a), 8), [0, .4, 0]); blob(tl, pl(0x8a4a20), [0, .82, 0], [.1, .12, .1]); tl.position.set(.5, .3, -.45); tl.rotation.set(-.4, 0, -.7); g.add(tl);
      const fs = flatS(0, cy + .4, .36);
      blob(g, fixed(0xf6ead2, { rough: .6 }), [0, cy + .42, .355], [.44, .2, .01]);
      eyes = face(g, flatS(0, cy + .42, .37), { er: .075, gap: .2, v: 0, mouth: 'w', mw: .07, by: .1, bx: .13 });
      brows(g, flatS(0, cy + .42, .37), .2, .12);
      head = [1.4, .8, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'boneyard') {
      // ハリヤマ (the rules guide): the boneyard — the face-down tiles everyone draws from, heaped into a dome; the tiles stick out like a
      // hedgehog's spines, its snout and little feet in front
      const bk = fixed(0x1e1a22, { rough: .35 });
      blob(g, pl(0xd8b890), [0, .62, .1], [.62, .5, .56]);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) { const a = -1.3 + i * (2.6 / (8 - r)), y = .7 + r * .26, rr = .66 - r * .12; const t = new T.Group(); K.sq(t, bk, [0, 0, 0], [.2, .36, .07], .3); K.sq(t, ivory(), [0, 0, -.04], [.19, .35, .02], .3);
        t.position.set(Math.sin(a) * rr, y, -.06 + Math.cos(a) * rr * .6 - .2); t.rotation.set(-.5 - r * .2, a, 0); g.add(t); }
      blob(g, pl(0xf4e4c8), [0, .56, .58], [.26, .2, .16]); blob(g, fixed(0x2a2230), [0, .58, .76], [.05, .04, .03]);
      [-1, 1].forEach(s => blob(g, pl(0xb08a60), [s * .3, .06, .3], [.12, .06, .14]));
      held = PROPS.dmtile(Object.assign([], { f: '3|2' }), false); held.position.set(-.66, .5, .44);
      eyes = face(g, ell(V3(0, .72, .36), [.36, .3, .3]), { er: .08, gap: .14, v: .04, mouth: 'open', mw: .06, by: .1, bx: .1 });
      head = [1.1, .7, .1]; top = [0, 1.9, 0, 0];
    }
    if (held) g.add(held);
    if (L) stars(g, top[1] - .2, k === 'table' || k === 'box' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('domino', body);
  // ハリヤマ: the rules course's guide (images/atlas/av/hariyama-1.webp — node tools/boss-render.js domino --id hariyama-1)
  AtlasBoss3D.guide('hariyama', 'domino', { body: 'boneyard', c: [0x1e1a22, 0xfbf6ea, 0xd8283c] });
})();
