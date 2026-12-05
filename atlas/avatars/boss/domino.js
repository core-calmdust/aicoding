/* アトラモ（ボス）の体 — ドミノ（domino）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：7体それぞれの体がドミノの別の要素そのもの —
     1 ピプルカ＝[0|1] の牌（カフェのイルカ、案内役）／2 パチャロット＝カリブの街角のドミノ卓（オウム）／3 ヴェネニャン＝名前の由来の仮装「ドミノ」（フードとマスク）／
     4 パブワン＝英国パブで点を数えるクリベッジ盤／5 マギンズク＝4方向にのびるスピナー（ダブル）の十字／6 コッパイパンダ＝中国の細長い骨牌／7 ロクレオ＝[6|6] の牌（UR）。
   段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。m.body で体を選ぶ。m.c = [主色, 第2色, アクセント] */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM: goldM0, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn, tierUp, bezel } = AtlasBoss3D.kit;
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

  /* ---- the dolphin [0|1] and the lion [6|6] (2026-11-30, kept as they were: the two that already were tiles) ---- */
  // SSR / UR: the halo's ornaments are little gold domino tiles
  const MOTIF = (g, gm, p, a, i) => { const t = new T.Group(), pm = fixed(0x4a2a08); K.sq(t, gm, [0, 0, 0], [.17, .32, .06], .25); K.sq(t, pm, [0, 0, .032], [.13, .012, .01], .1);
    const pips = [[1], [2], [3], [4], [5], [6]][i % 6][0], P = { 1: [[0, 0]], 2: [[-.03, .03], [.03, -.03]], 3: [[-.03, .03], [0, 0], [.03, -.03]], 4: [[-.03, .03], [.03, .03], [-.03, -.03], [.03, -.03]], 5: [[-.03, .03], [.03, .03], [0, 0], [-.03, -.03], [.03, -.03]], 6: [[-.03, .04], [.03, .04], [-.03, 0], [.03, 0], [-.03, -.04], [.03, -.04]] };
    [[.08, pips], [-.08, 7 - pips]].forEach(([dy, n]) => (P[n] || []).forEach(([x0, y0]) => blob(t, pm, [x0, dy + y0 * .7, .034], .016)));
    t.position.set(...p); t.rotation.z = a - Math.PI / 2; t.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(t); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  function tileBody(sp, tier) {
    const m = sp.m, L = tier >= 3, g = new T.Group(), lion = m.body === 'lion';
    const Tw = L ? NACRE() : pl(0xfbf6ea, { under: 0xe8e0cc, uk: .35 }), Tb = L ? goldM() : tier >= 2 ? LAC(lion ? 0x16121c : 0x1a2a5a) : pl(lion ? 0x2a2230 : 0x3a6a9a, { under: lion ? 0x4a3a50 : 0x5a8ac0, uk: .4, rough: .55 });
    const fin = pl(lion ? 0xe0a04a : 0x5a8ac0, { under: lion ? 0xc07a30 : 0x3a6a9a }), c = V3(0, 1.02, 0), S = [1.08, 1.84, .5];
    K.sq(g, Tw, [c.x, c.y, c.z + .06], S, .3); K.sq(g, Tb, [c.x, c.y, c.z - .26], [1.04, 1.8, .3], .3);
    const front = K.sqs(c, S, .3), fz = c.z + S[2] / 2 + .062;
    const lo = lion ? 6 : (tier >= 2 ? 5 : 1);
    const pf = noShadow(mesh(new T.PlaneGeometry(.92, 1.7), dmFace(0, lo, tier >= 2, L ? '#d8a03a' : '#9a8a70'))); pf.position.set(0, c.y - .02, fz); g.add(pf);
    if (tier >= 1) blob(g, L ? gemM(0xd8283c) : BRASS(), [0, c.y - .02, fz + .02], [.08, .08, .03]);   // R: the brass spinner rivet in the middle of the tile (a ruby at SSR)
    if (L) bezel(g, [0, c.y - .02, fz + .02], .94, 1.72, { gem: lion ? 0xd8283c : 0x2a6ad8, mid: 0x46c8a0, gm: goldM() });
    if (!lion) {
      // the dolphin: a snout under the eyes, the dorsal fin on the back, flippers and the tail flukes behind
      blob(g, Tw, [0, 1.38, .42], [.24, .14, .2]); blob(g, pl(0xf0a0a8), [0, 1.33, .58], [.1, .03, .03]);
      const df = put(g, cone(.2, .5, Tb, 4), [0, 1.62, -.42], [-.7, Math.PI / 4, 0]); df.scale.z = .35;
      [-1, 1].forEach(s => blob(g, fin, [s * .62, .9, .02], [.08, .26, .16], [0, 0, s * .7]));
      const fl = new T.Group(); [-1, 1].forEach(s => blob(fl, Tb, [s * .22, 0, 0], [.24, .06, .13], [0, 0, s * .25])); fl.position.set(0, .14, -.56); g.add(fl);
      [-1, 1].forEach(s => blob(g, fin, [s * .28, .08, .06], [.17, .08, .18]));
    } else {
      // the lion of the double six: a mane of tiles round the top, paws and a tufted tail
      for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3, t = new T.Group(); K.sq(t, fin, [0, 0, 0], [.16, .3, .08], .3); t.position.set(Math.sin(a) * .62, 1.55 + Math.cos(a) * .42, -.12); t.rotation.set(0, 0, -a); g.add(t); }
      [-1, 1].forEach(s => { blob(g, fin, [s * .6, 1.0, .12], [.13, .22, .13], [0, 0, s * .45]); blob(g, fin, [s * .3, .1, .08], [.18, .1, .2]); });
      const tl = new T.Group(); put(tl, cyl(.03, .03, .8, fin, 8), [0, .4, 0]); blob(tl, pl(0x8a4a20), [0, .82, 0], [.1, .12, .1]); tl.position.set(.45, .3, -.45); tl.rotation.set(-.4, 0, -.7); g.add(tl);
      [-1, 1].forEach(s => { blob(g, fin, [s * .36, 1.92, .02], [.12, .12, .06]); });
    }
    const eyes = face(g, (u, v) => { const r = front(u, v + .42); r.p.z += .06; return r; }, { er: .09, gap: .22, v: .06, mouth: lion ? 'w' : 'none', mw: .1, by: .12, bx: .16 });
    const hk = tier >= 1 ? (lion ? 'bigcrown' : (m.hat || 'none')) : 'none';
    if (hk !== 'none') hat(g, hk, m.hc || [0x2a2a38, 0xd8283c], L, lion ? [0, 2.0, -.06] : [0, 1.92, -.04], lion ? .82 : .9, 0, lion ? 0 : -.1);
    if (!lion && tier >= 2) {
      // SR: a sailor's life ring round the waist and the square sailor collar over the shoulders
      const rg = new T.Group(); for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2, seg = mesh(new T.TorusGeometry(.7, .12, 10, 12, Math.PI / 4 + .01), pl(i % 2 ? 0xfbfaf4 : 0xff6a2a, { rough: .5 })); seg.rotation.z = a0; rg.add(seg); }
      rg.rotation.x = Math.PI / 2; rg.scale.set(1, .62, 1); rg.position.set(0, .52, .02); g.add(rg);
      blob(g, pl(0xd8283c), [.46, 1.1, .4], [.12, .1, .05]); blob(g, pl(0xd8283c), [.5, .92, .4], [.06, .14, .04], [0, 0, .3]);
    }
    if (lion && tier >= 2) {
      // SR: the royal mantle — a red cape with an ermine collar
      capeOn(g, L ? goldM() : pl(0xb01a2a, { rough: .7 })); const er = pl(0xfbfaf4, { rough: 1 });
      const rb = L ? goldM() : pl(0xb01a2a, { rough: .7 }); K.sq(g, rb, [0, .4, .36], [1.16, .7, .12], .3);
      for (let i = 0; i < 9; i++) { blob(g, er, [-.52 + i * .13, .06, .44], [.09, .07, .06]); blob(g, er, [-.56 + i * .14, 1.28, .38], [.1, .09, .07]); if (i % 2 === 0) { blob(g, fixed(0x1a1620), [-.52 + i * .13, .06, .5], [.02, .035, .01]); blob(g, fixed(0x1a1620), [-.56 + i * .14, 1.28, .45], [.02, .035, .01]); } }
      put(g, tor(.36, .03, goldM(), Math.PI), [0, 1.24, .4], [0, 0, Math.PI]); blob(g, gemM(0x2a6ad8), [0, .88, .43], .06);
    }
    TU(g, tier, { y: 1.15, r: 1.1 });
    g.userData.head = [1.3, .62, .1]; g.userData.top = [0, 2.1, .1, 0];
    return alive(g, eyes);
  }

  function body(sp, tier) {
    const m = sp.m, k = m.body;
    if (k === 'dolphin' || k === 'lion') return tileBody(sp, tier);
    const L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const A0 = L ? goldM() : pl(c[0]), A1 = pl(c[1]), AC = L ? gemM(0xd8283c) : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'table') {
      // (パチャロット) the street-corner domino table of the Caribbean, as a parrot: four legs, the painted apron is the face (a hooked
      // beak under the eyes), the felt top with the line of play on it, the crest of feathers, a wing slamming a tile down.
      // R: a bandana round the crest and the corner cup-holders; SR: the apron becomes a white guayabera (pleats, pockets, buttons)
      const lg = L ? goldM() : R2 ? LAC(0x5a1a10) : wood(0x8a5a30), ap = R2 ? pl(0xf8f4ea, { rough: .8 }) : A0;
      [[-.56, -.36], [.56, -.36], [-.56, .36], [.56, .36]].forEach(([x0, z0]) => { put(g, cyl(.065, .055, .56, lg, 12), [x0, .28, z0]); blob(g, lg, [x0, .03, z0 + .02], [.09, .04, .1]); });
      const AS = [1.34, .6, .9]; K.sq(g, ap, [0, .86, 0], AS, .32);
      const front = K.sqs(V3(0, .86, 0), AS, .32);
      if (R2) { const gu = noShadow(mesh(new T.PlaneGeometry(1.2, .54), guayTex())); gu.position.set(0, .84, AS[2] / 2 + .006); g.add(gu);
        [.98, .84, .7].forEach(y => blob(g, fixed(0xc8b890), [0, y - .12, AS[2] / 2 + .01], [.022, .022, .01])); }
      K.sq(g, L ? goldM() : R2 ? LAC(0x4a140c) : wood(0x6a4024), [0, 1.2, 0], [1.62, .12, 1.18], .25); K.sq(g, fixed(0x1f7a4a, { rough: .95 }), [0, 1.265, 0], [1.46, .03, 1.02], .2);
      // the line of play on the felt: [3|5][5|5 crosswise][5|2][2|6]
      const lay = (a, b, x0, z0, rot) => { const t = tileG(.15, .3, a, b, { d: .06, line: '#9a8a70' }); t.rotation.set(-Math.PI / 2, 0, rot); t.position.set(x0, 1.3, z0); g.add(t); };
      if (L) bezel(g, [0, 1.29, 0], 1.48, 1.04, { rx: -Math.PI / 2, gem: 0x2a6ad8, mid: 0xd8283c, gm: goldM() }); else if (R1) bezel(g, [0, 1.285, 0], 1.48, 1.04, { rx: -Math.PI / 2, t: .035, gm: R2 ? BRASS() : wood(0xc8a070), gem: R2 ? 0xd8b040 : 0xc8a070 });
      lay(3, 5, -.5, .18, Math.PI / 2); lay(5, 5, -.27, .18, 0); lay(5, 2, -.04, .18, Math.PI / 2); lay(2, 6, .27, .18, Math.PI / 2);
      // the crest (red, yellow, blue feathers) at the back of the top, the wings on the sides
      [[0xd8283c, 0, .62, .08], [0xffc83a, -.16, .52, .38], [0x2a6ad8, .16, .52, -.3], [0x2aa058, -.3, .4, .6], [0xd8283c, .3, .4, -.56]].forEach(([col, x0, h, rz]) => blob(g, pl(col), [x0, 1.32 + h * .5, -.42], [.08, h * .5, .06], [-.25, 0, rz]));
      [-1, 1].forEach(s => { [0xd8283c, 0xffc83a, 0x2a6ad8].forEach((col, i) => blob(g, pl(col), [s * (.74 + i * .03), .88 - i * .1, .02 - i * .05], [.07, .26 - i * .04, .16], [0, 0, s * (.4 + i * .18)])); });
      blob(g, pl(0xffc83a, { rough: .4 }), [0, .8, AS[2] / 2 + .06], [.14, .11, .12]); blob(g, pl(0xe8a020, { rough: .4 }), [0, .7, AS[2] / 2 + .1], [.08, .1, .07], [.5, 0, 0]);   // the hooked beak
      eyes = face(g, (u, v) => { const r = front(u, v); r.p.z += .004; return r; }, { er: .1, gap: .25, v: .14, mouth: 'none', by: .02, bx: .17 });
      if (rank >= .15) brows(g, front, .25, .3);
      // a wing up high, a tile in it, coming down hard
      const wing = new T.Group(); blob(wing, pl(0x2aa058), [0, 0, 0], [.09, .26, .14], [0, 0, .5]); blob(wing, pl(0xd8283c), [-.08, .2, 0], [.06, .14, .1], [0, 0, .5]); const t = PROPS.dmtile(Object.assign([], { f: '6|4' }), L); t.position.set(-.16, .34, .04); t.rotation.set(-.4, .2, .3); wing.add(t);
      wing.position.set(-.86, 1.42, .2); wing.rotation.z = -.5; g.add(wing);
      if (R1) { [[-.74, -.52], [.74, -.52], [-.74, .52], [.74, .52]].forEach(([x0, z0], i) => { put(g, cyl(.08, .07, .1, L ? goldM() : fixed(0xc8ced8, { rough: .3 }), 12), [x0, 1.25, z0]); put(g, cyl(.06, .05, .14, pl([0xff8a3a, 0xffd65a, 0x5ac8e8, 0xff6b9a][i]), 12), [x0, 1.34, z0]); });
        const bd = pl(m.hc ? m.hc[0] : 0xd8283c); put(g, tor(.13, .04, bd), [0, 1.42, -.42], [Math.PI / 2, 0, 0]); blob(g, bd, [.14, 1.38, -.52], [.05, .12, .03], [0, 0, -.5]);
        hat(g, 'straw', [0xf0d080, 0xd8283c], L, [0, 1.74, -.42], 1.0, -.15); }
      if (R2) { const pole = L ? goldM() : fixed(0xfbfaf4, { rough: .4 }); put(g, cyl(.03, .03, 1.5, pole, 8), [.7, 1.5, -.5]);
        for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2, pc = mesh(new T.ConeGeometry(1.0, .38, 2, 1, true, a0, Math.PI / 4 + .01), pl(i % 2 ? 0xfbfaf4 : (L ? 0xffc83a : 0x2aa0d8), { rough: .6 })); pc.material.side = T.DoubleSide; pc.position.set(.7, 2.34, -.5); g.add(pc); }
        blob(g, pole, [.7, 2.55, -.5], .05); }
      head = [1.4, .9, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'mask') {
      // (ヴェネニャン) the carnival costume the game is named after — the hooded cloak "domino" with its little black eye-mask.
      // The cloak opens on a tall [3|3] tile, the hood has cat's ears, a white face behind the mask. R: a tricorne on the hood and a
      // tile in the paw; SR: the cape and a gold-and-red trim down the opening; SSR: a gold mask
      const ck = pl(c[0], { rough: .7 });
      put(g, cyl(.42, .78, 1.34, ck, 40), [0, .67, 0]); blob(g, ck, [0, 1.32, 0], [.5, .22, .44]);
      const tl = tileG(.5, 1.0, 3, 3, { d: .14, col: R2, line: L ? '#d8a03a' : '#9a8a70' }); tl.position.set(0, .62, .6); tl.rotation.x = -.24; g.add(tl);
      if (L) bezel(g, [0, .62, .68], .52, 1.02, { rx: -.24, t: .05, gem: 0xd8283c, gm: goldM() });
      if (R2) [-1, 1].forEach(s => put(g, cyl(.035, .035, 1.06, AC, 8), [s * .3, .64, .64], [-.24, 0, 0]));
      const hc = V3(0, 1.66, .02); blob(g, ck, [hc.x, hc.y + .02, hc.z - .14], [.6, .58, .5]); put(g, tor(.44, .1, ck), [hc.x, hc.y, hc.z + .24], [0, 0, 0], [1, 1.04, .8]);
      [-1, 1].forEach(s => put(g, cone(.17, .36, ck, 16), [s * .34, 2.16, -.08], [-.1, 0, -s * .4], [1, 1, .6]));
      const skin = L ? fixed(0xfff4e6, { rough: .5 }) : fixed(0xfdf8f0, { rough: .55 });
      blob(g, skin, [hc.x, hc.y, hc.z + .2], [.42, .4, .3]);
      const fsurf = ell(V3(hc.x, hc.y, hc.z + .2), [.42, .4, .3]);
      // the little black eye-mask: a lens round each eye (white inside, so the eyes show), a bridge, pointed outer tips
      const mkM = L ? goldM() : fixed(0x16121c, { rough: .35 }), dk = (u, v, r, z, rz, m2) => { const d = blob(new T.Group(), m2 || mkM, [0, 0, 0], r); K.stick(g, d, fsurf(u, v), z); d.rotateZ(rz || 0); noShadow(d); return d; };
      [-1, 1].forEach(s => { dk(s * .16, .05, [.16, .12, .012], -.004, s * -.12); dk(s * .17, .04, [.072, .068, .008], -.001, 0, fixed(0xfdf8f0, { rough: .55 })); dk(s * .3, .1, [.11, .05, .012], .0, s * .45); });
      dk(0, .08, [.08, .05, .012], .003);
      eyes = face(g, fsurf, { er: .06, gap: .17, v: .04, mouth: 'smile', mw: .07, by: .17, bx: .11 });
      [-1, 1].forEach(s => { blob(g, ck, [s * .66, .86, .08], [.12, .3, .14], [0, 0, s * .32]); blob(g, fixed(0xfdf8f0), [s * .74, .6, .14], [.08, .08, .08]); });
      if (R1) { hat(g, 'tricorne', [L ? 0xffd65a : 0x9a1a2a, 0xffd65a], L, [0, 2.12, -.04], .95); [0, 1, 2].forEach(i => blob(g, pl(0xfbfaf4, { rough: 1 }), [.3 + i * .08, 2.42 + i * .1, -.1], [.07, .16, .05], [0, 0, -.5 - i * .2])); held = PROPS.dmtile(Object.assign(c.slice(), { f: '3|3' }), L); held.position.set(-.78, .62, .32); }
      if (R2) { capeOn(g, pl(0x8a1a2a)); put(g, tor(.44, .05, AC), [0, 1.24, .02], [Math.PI / 2 - .1, 0, 0]);
        const rf = pl(L ? 0xfff0b0 : 0xfbfaf4, { rough: .9 }); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; blob(g, rf, [Math.cos(a) * .5, 1.2, Math.sin(a) * .42 + .02], [.13, .08, .1], [0, -a, (i % 2 ? .4 : -.4)]); } }
      head = [1.1, .7, .1]; top = [0, 2.35, 0, 0];
    } else if (k === 'crib') {
      // (パブワン) the cribbage board the British pubs keep Fives and Threes on: a wooden board standing up, three tracks of holes in fives,
      // two pegs in the top for its ears (and a little dog's nose). R: a flat cap and a tile; SR: the barman's apron and a towel
      const wm = L ? goldM() : R2 ? LAC(0x4a2a18) : wood(c[0], { under: 0x8a5a30, uk: .3 }), S = [1.02, 1.9, .28], cc = V3(0, 1.02, 0);
      K.sq(g, wm, [cc.x, cc.y, cc.z], S, .26); K.sq(g, wood(0x6a4024), [0, 1.02, -.08], [.98, 1.86, .16], .26);
      const front = K.sqs(cc, S, .26), fz = S[2] / 2 + .006;
      const cb = noShadow(mesh(new T.PlaneGeometry(.86, 1.62), cribTex(L))); cb.position.set(0, .9, fz); g.add(cb);
      if (R1) bezel(g, [0, .9, fz + .01], .9, 1.66, { t: .035, gm: R2 ? BRASS() : wood(0x3a2414), gem: R2 ? 0xd8b040 : 0x6a4024 });   // R: a dark wood inlay round the tracks, brass at SR
      if (L) bezel(g, [0, 1.02, fz + .02], .98, 1.86, { gem: 0x46c8a0, mid: 0xd8283c, gm: goldM() });
      [[-1, 0xc8282c], [1, 0x2a5aa8]].forEach(([s, col]) => { const pg = new T.Group(); put(pg, cyl(.035, .03, .4, L ? goldM() : R2 ? BRASS() : fixed(0xd8c090, { rough: .3 }), 10), [0, .2, 0]); blob(pg, pl(col), [0, .42, 0], [.1, .12, .1]); pg.position.set(s * .3, 1.9, 0); pg.rotation.z = -s * .42; g.add(pg); });
      [-1, 1].forEach(s => { blob(g, wm, [s * .58, 1.08, .04], [.1, .2, .1], [0, 0, s * .5]); blob(g, wood(0x6a4024), [s * .28, .07, .1], [.18, .08, .2]); });
      blob(g, fixed(0x2a2230, { rough: .4 }), [0, 1.53, fz + .03], [.07, .05, .04]);   // the nose
      eyes = face(g, (u, v) => { const r = front(u, v + .62); r.p.z += .004; return r; }, { er: .085, gap: .22, v: .04, mouth: 'w', mw: .09, by: .14, bx: .14 });
      if (rank >= .3) brows(g, (u, v) => front(u, v + .62), .22, .19);
      if (R1) { hat(g, 'dmflatcap', m.hc || [0x6a6e5a, 0x3a3a30], L, [0, 2.0, -.02], 1.08, -.08); { const pt = new T.Group(); put(pt, cyl(.13, .11, .34, M({ color: 0xc87a1a, transparent: true, opacity: .85, roughness: .1 }), 18), [0, 0, 0]); put(pt, cyl(.135, .135, .08, fixed(0xfff8e8, { rough: .9 }), 18), [0, .2, 0]); pt.position.set(.82, .7, .3); g.add(pt); }
        held = PROPS.dmtile(Object.assign(c.slice(), { f: '5|0' }), L); held.position.set(-.7, .9, .3); }
      if (R2) { [-1, 1].forEach(s2 => blob(g, pl(0xd8283c), [s2 * .14, 1.36, fz + .06], [.14, .08, .05], [0, 0, s2 * .3])); blob(g, pl(0xd8283c), [0, 1.36, fz + .08], .05); for (let q = 0; q < 3; q++) { const d = new T.Group(); put(d, cyl(.012, .006, .26, fixed(0xc8ced8, { rough: .2 }), 6), [0, 0, 0], [Math.PI / 2, 0, 0]); [0, 1.6].forEach(rz => { const fl = mesh(new T.PlaneGeometry(.1, .08), pl([0xd8283c, 0x2a6ad8, 0xffd65a][q])); fl.material.side = T.DoubleSide; fl.rotation.set(Math.PI / 2, rz, 0); fl.position.z = -.14; d.add(fl); }); d.position.set(-.4 + q * .14, .5 + q * .06, fz + .12); g.add(d); } }
      if (R2) { const apm = pl(m.ac || 0x1f5a3a, { rough: .85 }); K.sq(g, apm, [0, .42, fz + .03], [.9, .6, .05], .4); K.sq(g, apm, [0, .78, fz + .03], [.5, .2, .04], .4); put(g, tor(.5, .02, apm, Math.PI), [0, .78, 0], [Math.PI / 2, 0, 0]);
        K.sq(g, pl(0xf4ead0), [0, .36, fz + .07], [.34, .18, .03], .4); blob(g, fixed(0xffffff, { rough: .9 }), [.6, .86, .2], [.1, .26, .07], [0, 0, -.2]); }
      head = [1.2, .7, .1]; top = [0, 2.3, 0, 0];
    } else if (k === 'spinner') {
      // (マギンズク) the spinner: the first double [5|5] laid crosswise in All Fives, open in four directions — the owl IS the cross of
      // tiles: the double for the body, a [0|5] going up for the head (the face on its blank half, ear tufts), [5|·] tiles out to
      // the sides for wings, two little tiles for feet. Every end shows five: 5+5+5+5 = 20, "Muggins!". R: a mortarboard and the
      // round spectacles; SR: the gown and the stole; SSR: a gold-backed cross
      const back = L ? goldM() : R2 ? LAC(0x16121c) : fixed(c[0], { rough: .4 }), col = R2;
      const dbl = tileG(.66, 1.32, 5, 5, { back, col, d: .26 }); dbl.rotation.z = Math.PI / 2; dbl.position.set(0, .82, 0); g.add(dbl);
      const hd = tileG(.74, 1.14, 0, 5, { back, col, d: .26 }); hd.position.set(0, .82 + .33 + .57, -.01); g.add(hd);
      const hfront = K.sqs(V3(0, 1.72, -.01 + .26 * .12), [.74, 1.14, .26 * .76], .3);
      if (L) { bezel(g, [0, 1.72, .14], .76, 1.16, { gem: 0x2a6ad8, gm: goldM() }); bezel(g, [0, .82, .14], 1.34, .68, { gem: 0xd8283c, mid: 0x46c8a0, gm: goldM() }); }
      [-1, 1].forEach(s => { const w = tileG(.28, .56, 5, 1, { back, col, d: .14 }); w.rotation.z = s * (Math.PI / 2 + .75); w.position.set(s * .82, 1.0, -.02); g.add(w);
        blob(g, pl(0x9a7a5a), [s * 1.0, 1.2, -.04], [.05, .1, .06], [0, 0, s * .7]); });
      [-1, 1].forEach(s => { const f = tileG(.22, .4, 5, 1, { back, col, d: .1 }); f.rotation.set(0, 0, s * .12); f.position.set(s * .24, .3, .02); g.add(f);
        blob(g, pl(0xffb040), [s * .26, .06, .1], [.09, .05, .12]); });
      [-1, 1].forEach(s => { put(g, cone(.1, .3, pl(0x8a6a4a), 10), [s * .3, 2.32, -.02], [0, 0, -s * .35]); put(g, cone(.05, .2, pl(0xc8a878), 10), [s * .3, 2.3, .03], [0, 0, -s * .35]); });
      blob(g, pl(0xffb040, { rough: .4 }), [0, 1.85, .16], [.06, .07, .05]);   // the beak
      const fs = (u, v) => { const r = hfront(u, v + .22); r.p.z += .006; return r; };
      eyes = face(g, fs, { er: .1, gap: .18, v: .02, mouth: 'none', by: .1, bx: .12 });
      if (rank >= .5) brows(g, fs, .18, .17);
      if (R1) { [-1, 1].forEach(s => { const p = fs(s * .18, .02); put(g, tor(.13, .018, L ? goldM() : fixed(0x3a2a20)), [p.p.x, p.p.y, p.p.z + .03]); }); hat(g, 'mortar', m.hc || [0x2a2a38, 0xe07a1a], L, [0, 2.3, -.02], .98); }
      if (R2) { capeOn(g, pl(m.rc || 0x2a2a48)); const gw = pl(m.rc || 0x2a2a48, { rough: .7 }); [-1, 1].forEach(s => { K.sq(g, gw, [s * .5, .62, .12], [.42, 1.0, .06], .3, [0, 0, s * .1]); K.sq(g, L ? goldM() : pl(0xe07a1a), [s * .26, .86, .2], [.12, .9, .03], .2, [0, 0, s * .15]); }); }
      head = [1.2, .9, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'guppai') {
      // (コッパイパンダ) the Chinese domino (骨牌): long and slender, bone-white on a black back, the red pips — the big 1 high up for a
      // nose, the 4 below; black ears, eye patches, arms and feet make the panda. R: the skullcap and a fan; SR: the red robe's wide
      // sleeves and collar; SSR: a gold back
      const S = [.86, 2.0, .34], cc = V3(0, 1.08, 0), bone = pl(0xfaf6ec, { under: 0xe8e0cc, uk: .35 }), blk = L ? goldM() : R2 ? LAC(0x1f6a4a) : fixed(0x1e1c24, { rough: .4 });
      K.sq(g, bone, [cc.x, cc.y, .05], S, .28); K.sq(g, blk, [0, cc.y, -.16], [.83, 1.96, .2], .28);
      const front = K.sqs(V3(0, cc.y, .05), S, .28), fz = .05 + S[2] / 2 + .006;
      const gp = noShadow(mesh(new T.PlaneGeometry(.76, 1.86), guTex(L))); gp.position.set(0, cc.y - .02, fz); g.add(gp);
      if (L) bezel(g, [0, cc.y - .02, fz + .02], .8, 1.9, { gem: 0x46c8a0, mid: 0xd8283c, gm: goldM() });
      const fs = (u, v) => { const r = front(u, v + .62); r.p.z += .004; return r; };
      const pt = K.hugDecal(fs, 0, .03, .6, .3, patchTex(), .004); K.stick(g, pt.m, pt.s, pt.lift);
      eyes = face(g, fs, { er: .075, gap: .15, v: .04, mouth: 'smile', mw: .06, my: .32, by: .17, bx: .1 });
      if (rank >= .7) brows(g, fs, .16, .2);
      [-1, 1].forEach(s => { blob(g, fixed(0x1e1c24, { rough: .6 }), [s * .36, 2.08, -.02], [.16, .16, .1]); });
      const pk = fixed(0x1e1c24, { rough: .7 });
      [-1, 1].forEach(s => { blob(g, R2 ? pl(m.rc || 0xb8202c) : pk, [s * .54, 1.12, .06], R2 ? [.2, .3, .2] : [.12, .24, .13], [0, 0, s * .45]); blob(g, pk, [s * .64, .86, .14], [.09, .09, .09]); blob(g, pk, [s * .26, .08, .12], [.18, .09, .2]); });
      if (R2) { put(g, tor(.4, .05, AC), [0, 1.62, .02], [Math.PI / 2 - .2, 0, 0]); K.sq(g, pl(m.rc || 0xb8202c), [0, .32, fz + .02], [.9, .5, .06], .4); blob(g, AC, [0, .58, fz + .04], [.07, .07, .03]); }
      if (R1) { hat(g, 'dmskull', m.hc || [0x1e1c24, 0xd8283c], L, [0, 2.06, -.02], .7); held = PROPS.fan(c, L); held.position.set(-.7, .9, .32); }
      head = [1.1, .7, .1]; top = [0, 2.5, 0, 0];
    }
    if (held) g.add(held);
    if (L) { blob(g, goldM(), k === 'table' ? [.42, .7, .48] : k === 'spinner' ? [.4, .62, .18] : [.36, k === 'guppai' ? .8 : 1.3, .5], [.08, .08, .04]); stars(g, top[1] - .2, k === 'table' ? 1.5 : 1.3); }
    TU(g, tier, k === 'table' ? { y: 1.3, r: 1.25 } : { y: 1.2, r: 1.05 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('domino', body);
})();
