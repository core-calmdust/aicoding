/* アトラモの体 — モグラたたきリバーシ（molereversi）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する
   （手順は claude/atlamo-howto.md）。2026-12-16 ユーザー「アトラモの整備」：7体それぞれの体がこのゲームの別の要素そのもの —
     1 ハンマスター＝ピコピコハンマーの頭（蛇腹のドラム）のハムスター／2 ヘルマジロ＝白黒半分の炭鉱ヘルメットの甲羅のアルマジロ／
     3 フタケロ＝穴をふさぐ芝のふたを頭にのせたカエル／4 ウラガメ＝甲羅が白黒の石（裏返りかけ）のカメ／5 シバメェ＝体が芝の盤のヒツジ／
     6 ピヨボシ＝ピヨったときに回る星そのもののヒヨコ／7 アーケモグ（UR）＝1970年代のモグラたたき機（ゲームセンターの筐体）から顔を出すホシバナモグラ。
   段階：N 素の姿、R 職人の品・持ち物（真鍮）、SR 素材の格上げ（漆・銀）、SSR/UR 金と宝石（頭の後ろに金のピコピコハンマーの弧）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, ell, face, alive, noShadow, pl, fixed, cyl, tor, put, gemM, cone, tierUp, nacreM, GOLDM } = AtlasBoss3D.kit;
  // the treasure grade (SSR / UR): a deep gold; SR: lacquer and silver; R: the craftsman's brass
  const goldM = () => fixed(0xe2a62a, { under: 0xa8641a, uk: .5, sheen: 0xfff0b0, sheenK: .6, glow: .06, rough: .3 });
  const LAC = (hex, o) => fixed(hex, Object.assign({ rough: .14, sheen: 0xffffff, sheenK: .55 }, o));
  const BRASS = () => fixed(0xc0903a, { under: 0x7a5418, uk: .4, sheen: 0xfff0c0, sheenK: .45, rough: .32 });
  const SILVER = () => fixed(0xdfe8f2, { under: 0x8a9ab0, uk: .45, sheen: 0xffffff, sheenK: .7, rough: .2 });
  const BLACK = 0x1c1d22, WHITE = 0xf4f1e8, RED = 0xf0483c, CREAM = 0xfff6e0, STICK = 0xffd23a;
  const GEMS = [0xe0463c, 0x2f86c8, 0x46c8a0];
  const feet = (g, col, x = .3, y = .07, z = .16, s = 1) => [-1, 1].forEach(q => blob(g, pl(col), [q * x, y, z], [.17 * s, .08 * s, .2 * s]));
  // the lawn of the board (the felt with its blades) — the lids, the board's top
  const lawnTex = (key, n) => K.decal('mrlawn' + key, 256, 256, (x, W) => {
    x.fillStyle = '#5fb04d'; x.fillRect(0, 0, W, W);
    let q = 91; const rn = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 900; i++) { x.strokeStyle = rn() < .5 ? 'rgba(130,205,100,.55)' : 'rgba(40,110,40,.4)'; x.lineWidth = 1 + rn(); const u = rn() * W, v = rn() * W; x.beginPath(); x.moveTo(u, v); x.lineTo(u + (rn() - .5) * 4, v - 4 - rn() * 6); x.stroke(); }
    if (n) { const c = W / n; x.strokeStyle = 'rgba(20,70,20,.75)'; x.lineWidth = 4; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * c, 0); x.lineTo(i * c, W); x.stroke(); x.beginPath(); x.moveTo(0, i * c); x.lineTo(W, i * c); x.stroke(); }
      x.strokeStyle = 'rgba(20,70,20,.28)'; x.lineWidth = 2.5; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.beginPath(); x.arc((i + .5) * c, (j + .5) * c, c * .34, 0, 7); x.stroke(); } }
  });
  const lawnM = (key, n) => { const m = lawnTex(key, n); m.transparent = false; return m; };
  // a reversi disc lying flat (radius r): black below, the given colour up; gold at the treasure grade
  const stone = (r, up, gold) => { const d = new T.Group(), h = r * .2; put(d, cyl(r, r, h, gold ? goldM() : fixed(up === 'b' ? WHITE : BLACK, { rough: .3 }), 28), [0, -h / 2, 0]); put(d, cyl(r, r, h, gold ? goldM() : fixed(up === 'b' ? BLACK : WHITE, { rough: .3 }), 28), [0, h / 2, 0]); return d; };
  // the squeaky toy hammer: a ribbed bellows drum (axis x) with cream caps, on a yellow stick along −z (the grip at the origin)
  const drumGeo = (r, L, ribs) => { const pts = []; for (let i = 0; i <= ribs * 2; i++) { const y = -L / 2 + L * i / (ribs * 2); pts.push(new T.Vector2(r + (i % 2 ? -r * .07 : 0) + (i === 0 || i === ribs * 2 ? -r * .06 : 0), y)); } const geo = new T.LatheGeometry(pts, 40); geo.rotateZ(Math.PI / 2); return geo; };
  const squeaky = (s, hm, cm, sm) => { const h = new T.Group(); put(h, cyl(.05, .06, 1.2, sm || fixed(STICK, { rough: .4 }), 12), [0, 0, -.6], [Math.PI / 2, 0, 0]);
    const d = mesh(drumGeo(.2, .52, 6), hm || fixed(RED, { rough: .35 })); d.position.z = -1.2; h.add(d); [-1, 1].forEach(q => put(h, cyl(.17, .17, .06, cm || fixed(CREAM, { rough: .4 }), 24), [q * .29, 0, -1.2], [0, 0, Math.PI / 2])); h.scale.setScalar(s); return h; };
  // SSR / UR: the halo's ornaments are little gold squeaky hammers, head up
  const MOTIF = (g, gm, p, a, i) => { const s = .36, h = squeaky(s, gm, i % 2 ? fixed(WHITE, { rough: .3 }) : fixed(BLACK, { rough: .3 }), gm), o = new T.Group(); h.rotation.x = Math.PI / 2; h.position.y = -1.2 * s; o.add(h); o.position.set(p[0], p[1], p[2] + .04); o.rotation.z = a - Math.PI / 2; o.traverse(q => { if (q.isMesh) q.castShadow = false; }); g.add(o); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .08, ring: false, dais: 0, arc: [Math.PI * .1, Math.PI * .9] }, o));
  // SSR / UR: a mother-of-pearl band set with gems round a round face (radius r at p, facing +z)
  const gemBand = (g, p, r, n = 14, rx = 0) => { const b = new T.Group(); put(b, tor(r, .06, nacreM()), [0, 0, 0]); put(b, tor(r + .065, .014, GOLDM()), [0, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(b, gemM(GEMS[i % 3]), [Math.cos(a) * r, Math.sin(a) * r, .05], .042); } b.position.set(...p); b.rotation.x = rx; g.add(b); return b; };
  // a point and its normal on the front of a cylinder lying along x (radius r, centre c): (u across, v up)
  const cylS = (c, r) => (u, v) => { const z = Math.sqrt(Math.max(1e-4, r * r - v * v)); return { p: V3(c.x + u, c.y + v, c.z + z), n: V3(0, v / r, z / r) }; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const whisk = (g, x, y, z, col = 0x6a5a50) => [-1, 1].forEach(s => [.03, -.03].forEach(dy => { const w = mesh(new T.CylinderGeometry(.006, .006, .24, 5), fixed(col)); w.position.set(x + s * .2, y + dy, z); w.rotation.set(0, 0, Math.PI / 2 + s * dy * 2.4); noShadow(w); g.add(w); }));

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, g = new T.Group();
    let eyes, head = [1.2, .8, .1], top = [0, 2.1, 0, 0], held = null, tu = {};
    if (k === 'hammer') {
      // (ハンマスター) the squeaky hammer's head — the red bellows drum lying across — is a hamster's round body: the face on the
      // drum's front, the cream caps its cheek pouches, the yellow stick a tail-stand behind. R: brass bands and a sunflower seed,
      // SR: red lacquer with silver caps, SSR / UR: a gold drum, caps of mother-of-pearl set with gems
      const cy = .7, r = .6, hm = L ? goldM() : R2 ? LAC(0xa8142a) : fixed(RED, { rough: .35 });
      const d = mesh(drumGeo(r, 1.5, 7), hm); d.position.set(0, cy, 0); g.add(d);
      const cm = L ? nacreM() : R2 ? SILVER() : fixed(CREAM, { rough: .4 });
      [-1, 1].forEach(s => { put(g, cyl(r * .9, r * .9, .16, cm, 40), [s * .82, cy, 0], [0, 0, Math.PI / 2]); if (L) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; blob(g, gemM(GEMS[i % 3]), [s * .91, cy + Math.cos(a) * .36, Math.sin(a) * .36], .05); } if (R1 && !L) put(g, tor(r * .9, .03, R2 ? SILVER() : BRASS()), [s * .74, cy, 0], [0, Math.PI / 2, 0]); });
      if (R1 && !L) [-1, 1].forEach(s => put(g, tor(r * .97, .025, BRASS()), [s * .36, cy, 0], [0, Math.PI / 2, 0]));
      // the hamster: tan ears on top, a pale muzzle with a pink nose, little paws in front, pink feet
      const fur = pl(0xe8a85a, { rough: .95 }), pale = pl(0xfbeedd, { rough: .95 }), pink = pl(0xf4a6b0, { rough: .9 });
      [-1, 1].forEach(s => { blob(g, fur, [s * .32, cy + .56, .1], [.15, .14, .07], [0, 0, -s * .3]); blob(g, pink, [s * .32, cy + .56, .15], [.08, .08, .03], [0, 0, -s * .3]); });
      const fs = cylS(V3(0, cy, 0), r + .01);
      blob(g, pale, [0, cy - .12, r - .04], [.24, .17, .1]); blob(g, fixed(0xe8707e, { rough: .4 }), [0, cy - .04, r + .05], [.06, .045, .035]);
      whisk(g, 0, cy - .08, r + .03);
      eyes = face(g, fs, { er: .085, gap: .22, v: .1, mouth: 'w', mw: .09, my: .27, by: .1, bx: .1 });
      [-1, 1].forEach(s => blob(g, fur, [s * .2, cy - .42, r - .1], [.1, .08, .1]));
      feet(g, 0xf4a6b0, .3, .06, .3, .9);
      put(g, cyl(.06, .07, .9, L ? goldM() : fixed(STICK, { rough: .4 }), 12), [0, cy + .5, -.55], [-.7, 0, 0]);
      if (R1) { held = new T.Group(); const sd = blob(held, fixed(0x2a2a2e, { rough: .5 }), [0, 0, 0], [.07, .12, .05]); sd.rotation.z = .5; [-1, 0, 1].forEach(i => { const st = mesh(new T.BoxGeometry(.012, .2, .012), fixed(0xf4f1e8)); st.position.set(i * .03, 0, .05); st.rotation.z = .5; held.add(st); }); held.position.set(0, cy - .4, r + .12); }
      head = [1.2, .9, .1]; top = [0, cy + .72, 0, 0]; tu = { y: cy + .1, r: 1.05, z: -.55 };
    } else if (k === 'helmet') {
      // (ヘルマジロ) a miner's helmet — black on the left, white on the right like a half-and-half mole's — is the armadillo's
      // shell, the bands of its armour running over the dome, the lamp on its brow. R: a brass brim and a brighter lamp,
      // SR: lacquered halves and a silver brim, SSR / UR: a gold dome set with gems, the lamp a jewel
      const cy = .5, R = .86, bm = L ? goldM() : R2 ? LAC(0x0c0d12) : fixed(BLACK, { rough: .22 }), wm = L ? goldM() : R2 ? LAC(0xfbfaf6) : fixed(WHITE, { rough: .26 });
      const half = (mat, a) => { const o = mesh(new T.SphereGeometry(R, 32, 16, 0, Math.PI, 0, Math.PI / 2), mat); o.rotation.y = a; o.position.y = cy; o.scale.set(1, .86, 1.05); g.add(o); };
      half(bm, -Math.PI / 2); half(wm, Math.PI / 2);
      const rim = L ? goldM() : R2 ? SILVER() : R1 ? BRASS() : fixed(0x2a2b30, { rough: .3 });
      put(g, tor(R + .02, .07, rim), [0, cy, 0], [Math.PI / 2, 0, 0]);
      [.22, .42, .6].forEach((h, i) => { const rr = R * Math.sqrt(1 - Math.pow(h / (R * .86), 2)); const o = put(g, tor(rr + .005, .022, L ? GOLDM() : R2 ? SILVER() : fixed(0x55565c, { rough: .4 })), [0, cy + h, 0], [Math.PI / 2, 0, 0]); o.scale.y = 1.05; noShadow(o); });
      if (L) for (let i = 0; i < 9; i++) { const a = Math.PI * (.1 + i / 8 * .8); blob(g, gemM(GEMS[i % 3]), [Math.cos(a) * R * .74, cy + .38, Math.sin(a) * R * .8], .05); }
      // the lamp on the brow
      const lg = new T.Group(); put(lg, cyl(.13, .15, .1, L ? goldM() : R1 ? BRASS() : fixed(0x8a8e94, { rough: .35 }), 24), [0, 0, 0], [Math.PI / 2, 0, 0]);
      const lens = L ? gemM(0xffe070) : fixed(R1 ? 0xffe88a : 0xffd34a, { glow: R1 ? .7 : .45, rough: .2 }); put(lg, cyl(.1, .1, .03, lens, 24), [0, 0, .06], [Math.PI / 2, 0, 0]);
      lg.position.set(0, cy + .52, R * .84); lg.rotation.x = -.55; g.add(lg);
      // the armadillo: a long pink-tan head under the brim, upright ears, little legs, a banded tail behind
      const sk = pl(0xe0b4a0, { rough: .9 }), hc = V3(0, .42, .86), HR = [.32, .27, .3];
      blob(g, sk, [hc.x, hc.y, hc.z], HR);
      const sn = blob(g, sk, [0, .36, 1.14], [.13, .1, .2]); sn.rotation.x = .25; blob(g, fixed(0x7a4a40, { rough: .4 }), [0, .38, 1.32], [.06, .045, .03]);
      [-1, 1].forEach(s => { const e = blob(g, sk, [s * .26, .66, .76], [.07, .16, .05], [0, 0, -s * .4]); e.rotation.x = -.2; blob(g, pl(0xf2c4c0), [s * .26, .66, .8], [.04, .1, .02], [0, 0, -s * .4]); });
      eyes = face(g, ell(hc, HR), { er: .07, gap: .14, v: .04, mouth: 'none', by: .05, bx: .08 });
      [[-.5, .5], [.5, .5], [-.5, -.45], [.5, -.45]].forEach(([x, z]) => blob(g, sk, [x, .1, z], [.13, .12, .14]));
      const tl = put(g, cone(.1, .5, L ? goldM() : bm, 12), [0, .25, -1.0], [-Math.PI / 2 - .3, 0, 0]); tl.castShadow = true;
      if (R1) { held = new T.Group(); put(held, cyl(.025, .03, .62, fixed(0x8a5a3a, { rough: .6 }), 8), [0, 0, 0]); const pk = put(held, cone(.035, .36, L ? goldM() : R2 ? SILVER() : fixed(0x9aa0aa, { rough: .35 }), 6), [.16, .3, 0], [0, 0, -Math.PI / 2]); pk.scale.y = 1; put(held, cone(.035, .2, L ? goldM() : R2 ? SILVER() : fixed(0x9aa0aa, { rough: .35 }), 6), [-.09, .3, 0], [0, 0, Math.PI / 2]); held.position.set(.72, .45, .6); held.rotation.set(.2, 0, -.5); }
      head = [1.2, .8, .1]; top = [0, cy + R * .86 + .1, 0, 0]; tu = { y: 1.0, r: 1.05, z: -.7 };
    } else if (k === 'lid') {
      // (フタケロ) a round green frog sitting on a square of the lawn, the grass lid that covers a hole tipped up on its head like a
      // cap (its hinge at the back). R: a daisy on the lid and a brass rim, SR: the lid edged in silver and lacquered spots,
      // SSR / UR: a gold lid set with gems, gold spots
      const gm = pl(0x6cc04a, { rough: .85 }), bel = pl(0xeaf4c8, { rough: .9 });
      K.sq(g, lawnM('t'), [0, .06, .05], [1.7, .12, 1.5], .2);
      const bc = V3(0, .72, 0), BR = [.72, .6, .62];
      blob(g, gm, [bc.x, bc.y, bc.z], BR); blob(g, bel, [0, .58, .34], [.5, .4, .32]);
      const spot = L ? goldM() : R2 ? LAC(0x3a8a34) : pl(0x4f9a3a);
      [[-.5, .98, -.2, .09], [.46, 1.02, -.26, .08], [.58, .7, -.3, .07], [-.18, 1.2, -.36, .07]].forEach(([x, y, z, r]) => noShadow(blob(g, spot, [x, y, z], [r, r * .7, r * .5])));
      [-1, 1].forEach(s => { blob(g, gm, [s * .56, .26, .06], [.24, .18, .34]); blob(g, gm, [s * .3, .14, .5], [.1, .07, .14]); blob(g, gm, [s * .62, .1, .36], [.12, .06, .18]); });
      // the eye bumps (a frog's eyes sit up on top)
      [-1, 1].forEach(s => blob(g, gm, [s * .27, 1.16, .32], [.2, .18, .18]));
      const fs = ell(V3(0, .86, .12), [.62, .52, .54]);
      eyes = face(g, fs, { er: .1, gap: .27, v: .32, mouth: 'smile', mw: .16, my: .5, by: .12, bx: .08 });
      // the lid: a disc of the lawn, hinged at the back of the head, tipped up
      const lid = new T.Group(), lm = L ? goldM() : lawnM('l');
      put(lid, cyl(.5, .5, .08, R2 && !L ? LAC(0x2f7a2a) : lm, 40), [0, 0, .5]);
      put(lid, tor(.5, .02, L ? GOLDM() : R2 ? SILVER() : R1 ? BRASS() : pl(0x3f8a35)), [0, 0, .5], [Math.PI / 2, 0, 0]);
      if (R1) { const fl = new T.Group(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(fl, L ? gemM(GEMS[i % 3]) : fixed(0xffffff, { rough: .6 }), [Math.cos(a) * .07, 0, Math.sin(a) * .07], [.05, .02, .03], [0, -a, 0]); } blob(fl, fixed(0xffd34a, { rough: .5 }), [0, .01, 0], .035); fl.position.set(.18, .05, .62); lid.add(fl); }
      if (L) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(lid, gemM(GEMS[i % 3]), [Math.cos(a) * .44, .05, .5 + Math.sin(a) * .44], .04); }
      lid.position.set(0, 1.26, -.42); lid.rotation.set(-.55, 0, .12); g.add(lid);
      head = [1.2, .8, .1]; top = [0, 1.75, 0, 0]; tu = { y: .95, r: 1.0, z: -.7 };
    } else if (k === 'disc') {
      // (ウラガメ) a turtle whose shell is a reversi disc — black on top, white below — tipping as if it were being turned over.
      // R: a brass rim and a little disc to give, SR: lacquered black and pearl-white, SSR / UR: a gold disc with a band of
      // mother-of-pearl and gems on top
      const sk = pl(0x8ccf7a, { rough: .9 }), sh = new T.Group();
      const tm = L ? goldM() : R2 ? LAC(0x07080c) : fixed(BLACK, { rough: .28 }), bm = L ? goldM() : R2 ? LAC(0xfbfaf6) : fixed(WHITE, { rough: .3 });
      put(sh, cyl(.82, .82, .16, bm, 56), [0, -.08, 0]); put(sh, cyl(.82, .82, .16, tm, 56), [0, .08, 0]);
      if (R1 && !L) put(sh, tor(.82, .035, R2 ? SILVER() : BRASS()), [0, 0, 0], [Math.PI / 2, 0, 0]);
      if (L) gemBand(sh, [0, .17, 0], .55, 12, -Math.PI / 2);
      // a soft dome under the disc (the turtle's back)
      blob(sh, sk, [0, -.1, 0], [.66, .2, .62]);
      sh.position.set(0, .66, -.05); sh.rotation.set(.32, 0, -.18); g.add(sh);
      blob(g, pl(0xe6f0c8, { rough: .9 }), [0, .42, .1], [.58, .18, .58]);
      const hc = V3(0, .82, .78), HR = [.32, .3, .3];
      blob(g, sk, [0, .62, .62], [.16, .2, .2]); blob(g, sk, [hc.x, hc.y, hc.z], HR);
      eyes = face(g, ell(hc, HR), { er: .08, gap: .14, v: .06, mouth: 'smile', mw: .09, my: .2, by: .08, bx: .07 });
      [[-.6, .55], [.6, .55], [-.6, -.5], [.6, -.5]].forEach(([x, z]) => blob(g, sk, [x, .18, z], [.17, .15, .19]));
      const tl = put(g, cone(.08, .26, sk, 10), [0, .32, -.82], [-Math.PI / 2 - .2, 0, 0]); tl.castShadow = true;
      if (R1) { held = stone(.15, 'w', L); held.rotation.set(1.1, 0, -.4); held.position.set(.78, .3, .5); }
      if (R2 && !L) { const ar = new T.Group(), am = SILVER(); put(ar, tor(.34, .045, am, Math.PI * 1.4), [0, 0, 0]); put(ar, cone(.1, .18, am, 12), [.34, -.04, 0], [0, 0, Math.PI]); ar.rotation.x = -Math.PI / 2; ar.position.y = .19; sh.add(ar); }
      head = [1.2, .8, .1]; top = [0, 1.55, 0, 0]; tu = { y: .9, r: 1.08, z: -.75 };
    } else if (k === 'board') {
      // (シバメェ) a sheep whose body is a cushion of the lawn board — its squares and the faint rings of the shut lids — with a
      // cloud of fleece on its back and a woolly head in front. R: brass corner caps and a cowbell, SR: the board in a lacquered
      // wooden frame (the cabinet's), SSR / UR: a gold frame with gems
      const bc = V3(0, .66, 0), BS = [1.5, .86, 1.24];
      K.sq(g, L ? goldM() : R2 ? LAC(0xb0703a) : pl(0x4c9a3d), [bc.x, bc.y, bc.z], BS, .3);
      const front = noShadow(mesh(new T.PlaneGeometry(1.16, .62), lawnM('b', 4))); front.position.set(0, .66, .63); g.add(front);
      [-1, 1].forEach(s => { const sd = noShadow(mesh(new T.PlaneGeometry(.92, .62), lawnM('b', 4))); sd.position.set(s * .76, .66, 0); sd.rotation.y = s * Math.PI / 2; g.add(sd); });
      if (R1 && !L) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => K.sq(g, R2 ? SILVER() : BRASS(), [sx * .7, 1.0, sz * .56], [.16, .14, .16], .3));
      if (L) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => blob(g, gemM(GEMS[i % 3]), [sx * .72, 1.04, sz * .58], .07));
      const wool = pl(0xfbf7ee, { rough: 1 });
      [[0, 1.12, -.1, .42], [-.4, 1.08, .05, .32], [.42, 1.08, -.02, .34], [-.2, 1.16, -.42, .32], [.26, 1.14, -.4, .3], [0, 1.3, -.2, .3]].forEach(([x, y, z, r]) => blob(g, wool, [x, y, z], [r, r * .72, r]));
      const hc = V3(0, 1.42, .58), HR = [.34, .32, .3];
      blob(g, pl(0xf4e6d6, { rough: .9 }), [hc.x, hc.y, hc.z], HR);
      [[0, 1.74, .5, .16], [-.14, 1.7, .46, .12], [.14, 1.7, .46, .12]].forEach(([x, y, z, r]) => blob(g, wool, [x, y, z], r));
      [-1, 1].forEach(s => { blob(g, pl(0xe8d2c0), [s * .4, 1.46, .48], [.16, .07, .09], [0, 0, -s * .3]); blob(g, pl(0xf4b8b8), [s * .4, 1.46, .53], [.1, .04, .03], [0, 0, -s * .3]); });
      eyes = face(g, ell(hc, HR), { er: .08, gap: .14, v: .04, mouth: 'smile', mw: .07, my: .17, by: .08, bx: .07 });
      [[-.56, .44], [.56, .44], [-.56, -.4], [.56, -.4]].forEach(([x, z]) => { put(g, cyl(.08, .07, .26, pl(0x4a3a34), 12), [x, .13, z]); });
      if (R1) { const bl = new T.Group(); put(bl, tor(.26, .03, L ? goldM() : LAC(R2 ? 0x1f3f7a : 0xc8282e)), [0, 0, 0], [Math.PI / 2 - .3, 0, 0]); const b = put(bl, cone(.09, .16, L ? goldM() : BRASS(), 16), [0, -.14, .24]); b.rotation.x = 0; blob(bl, L ? goldM() : BRASS(), [0, -.06, .24], .07); bl.position.set(0, 1.2, .5); g.add(bl); }
      head = [1.2, .9, .1]; top = [0, 1.95, 0, 0]; tu = { y: 1.2, r: 1.05, z: -.75 };
    } else if (k === 'stars') {
      // (ピヨボシ) the dizzy star that spins over a stunned mole, a chick of it: a plump yellow star with the chick's face in the
      // middle, a tuft on its top point, little wings on the side points, orange feet under the lower two; small stars circling.
      // R: a brass edge, SR: a silver-lacquered star, SSR / UR: a gold star with gems at its points
      const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .46 : .95; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
      const sg = new T.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 4, curveSegments: 4 }); sg.translate(0, 0, -.11);
      const smat = L ? goldM() : R2 ? LAC(0xffe070) : pl(0xffd84a, { rough: .55 });
      const st = mesh(sg, smat); st.position.set(0, 1.0, 0); st.rotation.z = .08; g.add(st);
      if (R1 && !L) { const rg = new T.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 3, curveSegments: 4 }); rg.translate(0, 0, -.06); const rm = mesh(rg, R2 ? SILVER() : BRASS()); rm.scale.set(1.12, 1.12, 1); rm.position.set(0, 1.0, -.1); rm.rotation.z = .08; g.add(rm); }
      if (L) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2 + .08; blob(g, gemM(GEMS[i % 3]), [Math.cos(a) * .74, 1.0 + Math.sin(a) * .74, .27], .06); }
      blob(g, pl(0xfff4c0, { rough: .7 }), [0, .86, .24], [.38, .3, .06]);
      const fs = flatS(0, 1.02, .26);
      eyes = face(g, fs, { er: .085, gap: .17, v: .06, mouth: 'none', by: .08, bx: .09 });
      const bk = new T.Group(); put(bk, cone(.08, .14, fixed(0xf49a24, { rough: .4 }), 12), [0, .03, 0], [-.3, 0, 0]); put(bk, cone(.07, .1, fixed(0xe07a14, { rough: .4 }), 12), [0, -.03, 0], [Math.PI + .3, 0, 0]); bk.rotation.x = Math.PI / 2; bk.position.set(0, .94, .34); g.add(bk);
      [[-.06, .16, .3], [.06, .2, -.3], [0, .22, 0]].forEach(([x, h, a]) => put(g, cone(.04, h, pl(0xffd84a), 8), [x, 2.02 + h / 2 - .06, 0], [0, 0, a]));
      [-1, 1].forEach(s => { const w = blob(g, pl(0xffe680, { rough: .6 }), [s * .82, 1.18, .1], [.22, .1, .12]); w.rotation.z = s * .6; });
      [-1, 1].forEach(s => { const f = new T.Group(); [-.4, 0, .4].forEach(a => put(f, cone(.035, .2, fixed(0xf49a24, { rough: .4 }), 8), [Math.sin(a) * .08, 0, Math.cos(a) * .08], [Math.PI / 2, a, 0])); f.position.set(s * .5, .06, .2); g.add(f); put(g, cyl(.03, .03, .2, fixed(0xf49a24, { rough: .4 }), 8), [s * .5, .18, .1]); });
      // the little dizzy stars circling over the top point
      const ss = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .05 : .12; ss[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ss.closePath();
      const sgeo = new T.ExtrudeGeometry(ss, { depth: .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, o = mesh(sgeo, L ? goldM() : fixed(0xffe14a, { glow: .25, rough: .4 })); o.position.set(Math.cos(a) * .62, 2.15 + Math.sin(a * 2) * .05, Math.sin(a) * .36); o.rotation.set(0, -a, .3); noShadow(o); g.add(o); }
      if (R1) { held = new T.Group(); held.add(squeaky(.42, L ? goldM() : R2 ? LAC(0x2f6fd0) : null, null, L ? goldM() : null)); held.position.set(-.95, .6, .4); held.rotation.set(-1.2, .3, .6); }
      head = [1.2, .9, .1]; top = [0, 2.3, 0, 0]; tu = { y: 1.0, r: 1.25, z: -.6 };
    } else if (k === 'arcade') {
      // (アーケモグ, UR) the whack-a-mole machine of the 1970s game halls — a wooden cabinet with its lit marquee, a coin door
      // and three holes in the top (shut with lawn lids but the middle one) — and a star-nosed mole popping out of the middle,
      // its pink star of 22 rays round the nose, its big digging hands on the rim. R: a brass coin door and marquee trim,
      // SR: the cabinet lacquered red with chrome, SSR / UR: a gold cabinet set with gems, a crown on the mole
      const cab = L ? goldM() : R2 ? LAC(0xc8282e) : pl(0xc08048, { rough: .55 }), trim = L ? GOLDM() : R2 ? SILVER() : R1 ? BRASS() : pl(0x6a4426, { rough: .6 });
      K.sq(g, cab, [0, .52, 0], [1.6, 1.0, 1.2], .18);
      const panel = K.decal('mrarcade' + (L ? 'g' : R2 ? 's' : ''), 256, 160, (x, W, H) => { H = H || 160;
        const bands = L ? ['#fff0c0', '#f0c860', '#d89c30'] : ['#ffd060', '#f08a30', '#c8402a']; bands.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, H * (.18 + i * .1), W, H * .1); });
        x.fillStyle = L ? '#7a4a10' : '#3a2412'; x.beginPath(); x.arc(W * .5, H * .72, H * .2, Math.PI, 0); x.fill(); x.fillRect(W * .5 - H * .2, H * .72, H * .4, H * .12);
        x.fillStyle = '#ffd34a'; x.beginPath(); x.arc(W * .46, H * .66, 4, 0, 7); x.arc(W * .54, H * .66, 4, 0, 7); x.fill(); x.fillStyle = '#ff8aa0'; x.beginPath(); x.arc(W * .5, H * .72, 6, 0, 7); x.fill();
        x.strokeStyle = L ? '#7a4a10' : '#3a2412'; x.lineWidth = 6; x.save(); x.translate(W * .76, H * .6); x.rotate(-.6); x.strokeRect(-18, -10, 36, 20); x.beginPath(); x.moveTo(0, 10); x.lineTo(0, 44); x.stroke(); x.restore(); });
      const pf = noShadow(mesh(new T.PlaneGeometry(1.3, .8), panel)); pf.position.set(0, .5, .605); g.add(pf);
      const cd = new T.Group(); K.sq(cd, trim, [0, 0, 0], [.36, .26, .05], .3); put(cd, cyl(.012, .012, .1, fixed(0x111111), 6), [-.06, .02, .03], [0, 0, Math.PI / 2]); blob(cd, fixed(0xe0463c, { glow: .3 }), [.08, .02, .03], .03); cd.position.set(0, .2, .62); g.add(cd);
      // the marquee behind (a lit sign with a squeaky hammer and two discs, no words)
      const mq = new T.Group(); K.sq(mq, trim, [0, 0, 0], [1.5, .34, .14], .3);
      const sign = K.decal('mrmarq' + (L ? 'g' : ''), 256, 64, (x, W, H) => { H = H || 64; x.fillStyle = L ? '#fff6d8' : '#fff2c0'; x.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#e0463c' : '#2f86c8'; x.beginPath(); x.arc(10 + i * 21.5, 7, 3.5, 0, 7); x.arc(10 + i * 21.5, H - 7, 3.5, 0, 7); x.fill(); }
        x.fillStyle = '#1c1d22'; x.beginPath(); x.arc(W * .3, H / 2, 12, 0, 7); x.fill(); x.fillStyle = '#f4f1e8'; x.strokeStyle = '#555'; x.lineWidth = 2; x.beginPath(); x.arc(W * .7, H / 2, 12, 0, 7); x.fill(); x.stroke();
        x.fillStyle = '#f0483c'; x.fillRect(W * .44, H * .3, W * .12, H * .4); x.fillStyle = '#ffd23a'; x.fillRect(W * .495, H * .5, W * .01, H * .4); });
      const sf = noShadow(mesh(new T.PlaneGeometry(1.36, .26), sign)); sf.position.z = .075; mq.add(sf);
      mq.position.set(0, 1.42, -.5); mq.rotation.x = -.15; g.add(mq);
      [-1, 1].forEach(s => put(g, cyl(.04, .04, .5, trim, 8), [s * .68, 1.14, -.52]));
      // the top: lawn, two shut lids, the mole's hole in the middle
      const tp = noShadow(mesh(new T.PlaneGeometry(1.4, 1.0), lawnM('a'))); tp.rotation.x = -Math.PI / 2; tp.position.set(0, 1.025, 0); g.add(tp);
      [-1, 1].forEach(s => { const l = put(g, cyl(.2, .2, .04, lawnM('l'), 28), [s * .48, 1.04, .1]); noShadow(l); put(g, tor(.2, .012, pl(0x3f8a35)), [s * .48, 1.06, .1], [Math.PI / 2, 0, 0]); });
      put(g, cyl(.36, .36, .02, fixed(0x2b1a10, { rough: .9 }), 32), [0, 1.035, .05]);
      // the star-nosed mole
      const fur = pl(0x3a3036, { rough: 1 }), pink = pl(0xf49aae, { rough: .7 }), hc = V3(0, 1.62, .16), HR = [.38, .36, .36];
      blob(g, fur, [0, 1.22, .05], [.36, .3, .32]); blob(g, fur, [hc.x, hc.y, hc.z], HR);
      const nc = V3(0, 1.54, .58); blob(g, pink, [nc.x, nc.y, nc.z - .06], [.08, .07, .1]);
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, rr = .11; const ry = put(g, cone(.022, .12, pink, 6), [nc.x + Math.cos(a) * rr, nc.y + Math.sin(a) * rr, nc.z], [0, 0, a - Math.PI / 2]); ry.rotation.x = .3; noShadow(ry); }
      blob(g, pink, [nc.x, nc.y, nc.z + .01], .05);
      eyes = face(g, ell(hc, HR), { er: .07, gap: .17, v: .12, mouth: 'none', blush: true, by: .14, bx: .08 });
      [-1, 1].forEach(s => { const h = new T.Group(); blob(h, pink, [0, 0, 0], [.17, .06, .14]); for (let i = 0; i < 5; i++) put(h, cone(.02, .1, fixed(0xf6efe8, { rough: .4 }), 6), [(i - 2) * .06, 0, .15], [Math.PI / 2, 0, 0]); h.position.set(s * .42, 1.12, .44); h.rotation.set(.1, s * .2, s * .1); g.add(h); });
      if (L) { const cr = new T.Group(); put(cr, cyl(.2, .17, .14, goldM(), 24, true), [0, .07, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(cr, cone(.035, .1, goldM(), 6), [Math.cos(a) * .18, .19, Math.sin(a) * .18]); blob(cr, gemM(GEMS[i % 3]), [Math.cos(a) * .19, .08, Math.sin(a) * .19], .03); } cr.position.set(0, 1.96, .12); cr.rotation.set(.1, 0, .12); g.add(cr);
        for (let i = 0; i < 6; i++) blob(g, gemM(GEMS[i % 3]), [-.6 + i * .24, .06, .61], .045); }
      if (R1) { held = new T.Group(); held.add(squeaky(.42, L ? goldM() : R2 ? LAC(0xc8282e) : null, null, L ? goldM() : null)); held.position.set(.85, 1.15, .3); held.rotation.set(-1.0, -.4, .4); }
      head = [1.2, .95, .1]; top = [0, 2.05, 0, 0]; tu = { y: 1.45, r: 1.12, z: -.85 };
    }
    if (held) g.add(held);
    TU(g, tier, tu);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('molereversi', body);
})();
