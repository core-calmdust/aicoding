/* アトラモ（ボス）の体 — ペグソリテール（peg）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ゴルフ水準への作り直し：2体の体がペグソリテールの盤そのもの —
     1 スービリン＝フランス式の37穴の丸い盤（ルイ14世の宮廷、スービーズ公妃。盤がドレス）／2 ケプラホー＝玉を積んだピラミッドの盤（ケプラーの積み方、UR）。
   案内役アナポコ＝最初にひとつだけ空いているまん中の穴。段階：N 素の姿、R 帽子や道具、SR 衣装、SSR/UR 金と星。 */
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
  const wood = (hex, o) => fixed(hex, Object.assign({ rough: .5 }, o));
  const glass = (hex, o) => pl(hex, Object.assign({ under: shade(hex, -.18), uk: .5, rough: .22, sheen: 0xffffff, sheenK: .55 }, o));
  const ball = (r, hex, L) => { const g = new T.Group(); blob(g, L ? goldM() : glass(hex), [0, 0, 0], r); blob(g, fixed(0xffffff, { rough: .1, glow: .4 }), [-r * .35, r * .42, r * .62], [r * .18, r * .1, r * .05], [0, 0, .5]); return g; };
  const ruff = (g, R, y, z0, L, n = 16) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(g, L ? goldM() : fixed(0xffffff, { rough: .8 }), [Math.cos(a) * R, y, z0 + Math.sin(a) * R * .7], [.12, .06, .09], [0, -a, 0]); } };

  // SSR / UR: the halo's ornaments are gold marbles, every third a gold peg
  const MOTIF = (g, gm, p, a, i) => { if (i % 3 === 2) { const pg = new T.Group(); put(pg, cyl(.04, .05, .22, gm, 10), [0, 0, 0]); blob(pg, gm, [0, .13, 0], .07); pg.position.set(...p); pg.rotation.z = a - Math.PI / 2; pg.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.add(pg); return; }
    blob(g, gm, p, .1).castShadow = false; blob(g, fixed(0xffffff, { glow: .5 }), [p[0] - .03, p[1] + .03, p[2] + .08], .025); };
  const TU = (g, tier, o) => tierUp(g, tier, Object.assign({ motif: MOTIF, n: 7, out: .05, ring: false, dais: 0, arc: [Math.PI * .18, Math.PI * .82] }, o));
  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'french') {
      // (スービリン) the French board of 37 holes standing up as the princess's gown: the round walnut board, a marble in every hole
      // but the middle, the face above; the squirrel's ears and plume of a tail. R a tiara, SR a lace ruff and a pearl brooch
      const bm = L ? goldM() : R2 ? LAC(0x16100e) : wood(c[0], { under: 0x6a4024, uk: .3 });
      put(g, cyl(.86, .9, .2, bm, 48), [0, .92, 0], [Math.PI / 2, 0, 0]); put(g, tor(.86, .05, wood(shade(c[0], -.2))), [0, .92, .1]);
      const rows = [3, 5, 7, 7, 7, 5, 3], cols = [0x6a5ad8, 0xd8b030, 0x5ab8d8, 0xd85a8a];
      rows.forEach((n, j) => { for (let i = 0; i < n; i++) { const x0 = (i - (n - 1) / 2) * .2, y0 = .92 + (3 - j) * .2; const h = put(g, cyl(.05, .04, .02, fixed(0x2a1408), 12), [x0, y0, .101], [Math.PI / 2, 0, 0]); noShadow(h); if (j === 3 && i === 3) continue; if (j < 2 && Math.abs(i - (n - 1) / 2) < 1.1) continue; const b0 = ball(.065, cols[(i + j) % 4], L); b0.position.set(x0, y0, .15); g.add(b0); } });
      // the red squirrel: a round head, puffed cheeks, tufted ears, two front teeth, and the big bushy tail curling up over the back
      const FUR = 0xc8703a, hc = V3(0, 1.86, .02), HR = [.42, .4, .38]; blob(g, pl(FUR), [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => blob(g, pl(0xfff2e2), [s * .17, 1.72, .27], [.15, .12, .11]));
      blob(g, pl(0xfff2e2), [0, 1.66, .3], [.12, .08, .08]); blob(g, fixed(0x3a2418), [0, 1.76, .38], [.045, .035, .03]);
      [-1, 1].forEach(s => K.sq(g, fixed(0xffffff), [s * .028, 1.62, .37], [.045, .07, .02], .3));
      [-1, 1].forEach(s => { put(g, cone(.11, .3, pl(FUR), 12), [s * .25, 2.28, 0], [0, 0, -s * .2]); put(g, cone(.05, .16, pl(0xffc8b0), 12), [s * .25, 2.24, .05], [0, 0, -s * .2]); put(g, cone(.06, .18, pl(0x7a3a1a), 8), [s * .28, 2.48, 0], [0, 0, -s * .3]); });
      const tl = new T.Group(); [[0, 0, .3], [.12, .42, .34], [.08, .86, .34], [-.14, 1.18, .3], [-.42, 1.26, .24]].forEach(([x0, y0, r0], i) => blob(tl, pl(i === 4 ? 0xe89a5a : FUR, { rough: 1 }), [x0, y0, 0], [r0, r0 * 1.1, r0 * .8]));
      tl.position.set(.78, .5, -.5); tl.rotation.z = -.15; if (R2) { tl.position.set(1.02, .42, -.02); tl.rotation.z = -.3; } g.add(tl);
      [-1, 1].forEach(s => { blob(g, pl(FUR), [s * .9, .9, .1], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(0x8a4a2a), [s * .3, .06, .14], [.16, .07, .2]); });
      eyes = face(g, ell(hc, HR), { er: .075, gap: .16, v: .08, mouth: 'none', by: .1, bx: .1 });
      if (R1) { const ac = new T.Group(); blob(ac, pl(0xb07a3a), [0, 0, 0], [.1, .12, .1]); blob(ac, pl(0x6a4020, { rough: 1 }), [0, .08, 0], [.12, .06, .12]); put(ac, cyl(.012, .012, .06, pl(0x4a2a10), 6), [0, .14, 0]); ac.position.set(.98, 1.1, .2); g.add(ac); }
      if (R2) { put(g, tor(.9, .07, L ? goldM() : BRASS()), [0, .92, .1]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, L ? gemM([0xd8283c, 0x2a6ad8, 0x46c890][i % 3]) : NACRE(), [Math.cos(a) * .9, .92 + Math.sin(a) * .9, .17], .055); } }
      if (R1) hat(g, 'tiara', m.hc || [0xffd65a], L, [0, 2.16, .04], .8);
      if (R2) { ruff(g, .36, 1.5, .02, L); blob(g, gemM(0xff5a8a), [0, 1.42, .34], [.06, .07, .03]); held = new T.Group(); put(held, cyl(.12, .12, .02, L ? goldM() : fixed(0xf4e8d8), 24), [0, 0, 0], [Math.PI / 2 - .3, 0, 0]); held.position.set(-.98, .7, .3); }
      head = [1.0, .7, .1]; top = [0, 2.45, 0, 0];
    } else if (k === 'pyramid') {
      // (ケプラホー, UR) the pyramid board — marbles stacked like a greengrocer's pile (Kepler, 1611): 4 + 9 + 16 glass balls on a
      // square tray, the top ball the owl's head with its ear tufts. R a star-chart wizard's hat, SR a ruff and spectacles,
      // SSR / UR gold, a cape, a telescope and the stars
      const tm = L ? goldM() : R2 ? LAC(0x8a1a14) : wood(c[0], { under: 0x5a4030, uk: .3 }); K.sq(g, tm, [0, .08, 0], [1.7, .16, 1.7], .25);
      const cols = [0x2a3a8a, 0x5ab8d8, 0xd8b030, 0x8a5ad8], R = .19;
      [[4, .3], [3, .3 + R * 1.41], [2, .3 + R * 2.82]].forEach(([n, y], j) => { for (let i = 0; i < n; i++) for (let q = 0; q < n; q++) { const b0 = ball(R, cols[(i + q + j) % 4], L); b0.position.set((i - (n - 1) / 2) * R * 2, y, (q - (n - 1) / 2) * R * 2); g.add(b0); } });
      const hc = V3(0, .3 + R * 4.23 + .16, 0), HR = [.36, .34, .34]; blob(g, L ? goldM() : glass(c[2] || 0xa8c8f0), [hc.x, hc.y, hc.z], HR);
      [-1, 1].forEach(s => put(g, cone(.08, .24, L ? goldM() : pl(0x8a7a6a), 10), [s * .22, hc.y + .34, 0], [0, 0, -s * .35]));
      blob(g, pl(0xffb040, { rough: .4 }), [0, hc.y - .04, .34], [.05, .06, .04]);
      [-1, 1].forEach(s => blob(g, pl(0x8a7a6a), [s * .9, .56, .1], [.1, .2, .14], [0, 0, s * .5]));
      eyes = face(g, ell(hc, HR), { er: .075, gap: .14, v: .06, mouth: 'none', by: .06, bx: .1 });
      brows(g, ell(hc, HR), .14, .16);
      if (R1) hat(g, 'wizard', m.hc || [0x2a3a8a, 0xffd65a], L, [0, hc.y + .26, -.02], .66);
      if (R2) { const cg = new T.Group(); capeOn(cg, pl(m.rc || 0x1e2a6a, { rough: .7 })); cg.scale.set(1.5, 1.1, 1.5); cg.position.set(0, hc.y - 1.25, -.1); g.add(cg); for (let i = 0; i < 6; i++) K.sparkle(g, [-.8 + i * .32, hc.y - .3 - (i % 2) * .3, -.75], .06); }
      if (R2) { ruff(g, .34, hc.y - .34, 0, L, 14); [-1, 1].forEach(s => { const p = ell(hc, HR)(s * .14, .06); put(g, tor(.09, .014, L ? goldM() : fixed(0x3a2a20)), [p.p.x, p.p.y, p.p.z + .02]); }); }
      if (L) { held = new T.Group(); put(held, cyl(.05, .08, .7, goldM(), 16), [0, 0, 0], [0, 0, 1.0]); held.position.set(-1.0, .9, .3); }
      head = [1.1, .8, .1]; top = [0, hc.y + .6, 0, 0];
    } else if (k === 'hole') {
      // アナポコ (the rules guide): the one hole that is empty when a game begins, in the middle of the board — a round block of
      // the board's wood, the hole on top, a marble leaping over it on a dotted arc; little marble hands
      const bm = wood(0xc8945a, { under: 0x8a5a30, uk: .3 }); put(g, cyl(.7, .74, .9, bm, 40), [0, .5, 0]); put(g, tor(.7, .04, wood(0x8a5a30)), [0, .95, 0], [Math.PI / 2, 0, 0]);
      put(g, cyl(.3, .24, .06, fixed(0x2a1408), 28), [0, .95, 0]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(g, cyl(.06, .05, .02, fixed(0x2a1408), 12), [Math.cos(a) * .52, .955, Math.sin(a) * .52]); }
      const b0 = ball(.18, 0x5ab8d8, false); b0.position.set(.3, 1.56, .1); g.add(b0);
      for (let i = 0; i < 5; i++) { const t = i / 5, d = blob(g, fixed(0xffd65a, { glow: .5 }), [-.62 + t * .9, 1.0 + Math.sin(t * Math.PI) * .5, .1], .03); noShadow(d); }
      [-1, 1].forEach(s => { const h = ball(.13, s > 0 ? 0xd85a8a : 0xd8b030, false); h.position.set(s * .86, .58, .14); g.add(h); blob(g, wood(0x8a5a30), [s * .3, .05, .26], [.18, .07, .2]); });
      const fs = (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / .72))); return { p: V3(Math.sin(a) * .725, .52 + v, Math.cos(a) * .725), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
      eyes = face(g, fs, { er: .1, gap: .23, v: .06, mouth: 'o', mw: .09, by: .12, bx: .15 });
      head = [1.1, .8, .1]; top = [0, 1.9, 0, 0];
    }
    if (held) g.add(held);
    if (L) { blob(g, goldM(), k === 'french' ? [.3, .5, .16] : [.5, .2, .9], [.08, .08, .04]); stars(g, top[1] - .2, 1.4); }
    if (k !== 'hole') TU(g, tier, k === 'pyramid' ? { y: 1.2, r: 1.2 } : { y: 1.3, r: 1.2 });
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('peg', body);
  // アナポコ: the rules course's guide (images/atlas/av/anapoko-1.webp — node tools/boss-render.js --id anapoko-1)
  AtlasBoss3D.guide('anapoko', 'peg', { body: 'hole', c: [0xc8945a, 0xffffff, 0x5ab8d8] });
})();
