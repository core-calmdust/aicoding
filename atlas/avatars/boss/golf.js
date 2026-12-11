/* アトラモ（ボス）の体 — フリックリンクス（golf）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   共通の部品は AtlasBoss3D.kit（sp-boss.js の末尾）。ほかのゲームもこの形：atlas/avatars/boss/<game>.js に体の関数を書いて
   AtlasBoss3D.body('<game>', fn)、案内役は AtlasBoss3D.guide('<id>', '<game>', { body: … })。手順は claude/atlamo-howto.md。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  /* ---------------- フリックリンクス (board/golf/, 2026-12-04): the golf parts — dimples, a hex tile of the course, a visor, a club ----------------
     dimples(g, c, R, n, …): little shallow grey dimples over the front of an ellipsoid (centre c, radii R), skipping a box (the face) */
  const DIMPLE = () => fixed(0xd9dee6, { rough: .7 });
  const dimples = (g, c, R, n, o = {}) => { const dm = o.m || DIMPLE(), sz = o.s || .05, skip = o.skip;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, nx = Math.cos(a) * r, nz = Math.sin(a) * r;
      if (nz < (o.zmin == null ? -.15 : o.zmin) || (skip && skip(nx, y, nz))) continue;
      const p = [c[0] + nx * R[0] * .995, c[1] + y * R[1] * .995, c[2] + nz * R[2] * .995], d = blob(g, dm, p, [sz, sz, sz * .3]);
      d.lookAt(p[0] + nx / R[0], p[1] + y / R[1], p[2] + nz / R[2]); noShadow(d); } };
  // a golf ball (radius r, centre at the origin), dimpled all round
  const gBall = (r, L) => { const g = new T.Group(); blob(g, fixed(0xfcfcfa, { under: 0xdfe4ec, uk: .35, rough: .5 }), [0, 0, 0], r); dimples(g, [0, 0, 0], [r, r, r], 34, { s: r * .22, zmin: -1 }); return g; };
  // the face of a course tile (pointy-top hexagon): mown green with the cup and its flag (green), fescue and a pot bunker (links),
  // rust-red rock (canyon), a steel plate with a gear and rivets (gear)
  const hexFace = (k, acc) => K.decal('gfhex-' + k + '-' + (acc || 0), 200, 200, (x, W) => { x.clearRect(0, 0, W, W);
    const hx = (r, fill) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, u = W / 2 + Math.cos(a) * r, v = W / 2 + Math.sin(a) * r; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
    const col = '#' + (acc || 0xd8283c).toString(16).padStart(6, '0');
    if (k === 'gear') {
      hx(W * .48, '#a8b0bc'); x.save(); hx(W * .48); x.clip(); x.strokeStyle = '#8a929e'; x.lineWidth = 3; for (let i = -W; i < W * 2; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + W, W); x.stroke(); } x.restore();
      x.fillStyle = '#f0b020'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = W * (i % 2 ? .25 : .31); const u = W / 2 + Math.cos(a) * r, v = W / 2 + Math.sin(a) * r; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.closePath(); x.fill();
      x.fillStyle = '#a8b0bc'; x.beginPath(); x.arc(W / 2, W / 2, W * .1, 0, 7); x.fill();
      x.fillStyle = '#6a727e'; for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .4, W / 2 + Math.sin(a) * W * .4, 6, 0, 7); x.fill(); }
      return; }
    if (k === 'canyon') { hx(W * .48, '#c8603a'); hx(W * .36, '#d8784a'); hx(W * .22, '#e8956a'); return; }
    hx(W * .48, k === 'links' ? '#a8b85a' : '#4cb24a');
    x.save(); hx(W * .48); x.clip(); x.fillStyle = k === 'links' ? '#b8c66a' : '#5cc458'; for (let i = 0; i < W; i += 40) x.fillRect(i, 0, 20, W); x.restore();
    if (k === 'links') { x.fillStyle = '#efdca0'; x.beginPath(); x.ellipse(W * .32, W * .66, W * .13, W * .09, -.3, 0, 7); x.fill(); }
    x.fillStyle = '#6ed46a'; x.beginPath(); x.arc(W * .56, W * .42, W * .2, 0, 7); x.fill();   // the green
    x.fillStyle = '#1e2420'; x.beginPath(); x.arc(W * .56, W * .46, W * .045, 0, 7); x.fill();   // the cup
    x.fillStyle = '#f4f4f0'; x.fillRect(W * .555, W * .16, 4, W * .3);   // the flagstick and its flag
    x.fillStyle = col; x.beginPath(); x.moveTo(W * .575, W * .16); x.lineTo(W * .72, W * .21); x.lineTo(W * .575, W * .26); x.closePath(); x.fill(); });
  // a tile r across with its side (the soil / rock / steel) and the face toward +z
  const hexTile = (r, k, acc, L) => { const g = new T.Group(), side = k === 'gear' ? 0x6a727e : k === 'canyon' ? 0x9a4428 : 0x8a6038;
    put(g, cyl(r, r, .07, L ? goldM() : fixed(side, { rough: .6 }), 6), [0, 0, -.035], [Math.PI / 2, 0, 0]);
    const f = put(g, mesh(new T.PlaneGeometry(r * 2.08, r * 2.08), hexFace(k, acc)), [0, 0, .002]); noShadow(f); return g; };
  // a flagstick with its little triangle flag (local: foot at the origin, h tall)
  const flagPin = (h, col, L) => { const g = new T.Group(); put(g, cyl(.018, .018, h, L ? goldM() : fixed(0xf4f4f0, { rough: .4 }), 8), [0, h / 2, 0]);
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.34, -.1); sh.lineTo(0, -.2); sh.closePath(); const fm = pl(col); fm.side = T.DoubleSide;
    const f = put(g, mesh(new T.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: false }), fm), [.012, h, -.012]); f.rotation.y = -.25; return g; };
  HATS.visor = (g, c, L) => { const m = pl(c[0]); put(g, tor(.55, .07, m), [0, .06, 0], [Math.PI / 2, 0, 0]); blob(g, m, [0, .04, .56], [.38, .04, .28]);
    blob(g, pl(c[1] || 0xffffff), [0, .1, .6], [.1, .07, .03]); const b = gBall(.1, L); b.position.set(.42, .14, .34); g.add(b); };
  HATS.golfcap = (g, c, L) => { const m = pl(c[0]); blob(g, m, [0, .12, 0], [.52, .3, .52]); blob(g, m, [0, .02, .52], [.34, .04, .26]); blob(g, L ? goldM() : pl(c[1] || 0xffffff), [0, .42, 0], .06);
    const t = put(g, cyl(.12, .12, .02, L ? goldM() : pl(c[1] || 0xffffff), 6), [0, .2, .5], [Math.PI / 2 - .5, 0, 0]); };
  HATS.hardhat = (g, c, L) => { const m = L ? goldM() : pl(c[0] || 0xf0b020, { rough: .35 }); blob(g, m, [0, .14, 0], [.54, .38, .54]); put(g, tor(.56, .06, m), [0, .02, 0], [Math.PI / 2, 0, 0]);
    blob(g, m, [0, .02, .52], [.36, .04, .2]); blob(g, m, [0, .44, 0], [.08, .12, .42]); const h = hexTile(.12, 'green', 0xd8283c, false); h.position.set(0, .22, .52); h.rotation.x = -.5; g.add(h); };
  PROPS.golfball = (c, L) => { const g = new T.Group(); g.add(gBall(.16, L)); put(g, cyl(.05, .015, .14, pl(c && c[2] || 0xff6b7a), 10), [0, -.22, 0]); blob(g, pl(c && c[2] || 0xff6b7a), [0, -.15, 0], [.06, .02, .06]); return g; };
  // a club: grip in the paw, the shaft down and out to the head near the floor (iron: a slanted blade; putter: a flat block)
  const club = putter => (c, L) => { const g = new T.Group(), sh = new T.Group();
    put(sh, cyl(.035, .035, .26, fixed(0x23262e, { rough: .8 }), 10), [0, .05, 0]); put(sh, cyl(.02, .016, .82, fixed(0xc8ced8, { rough: .25 }), 8), [0, -.46, 0]);
    const hm = L ? goldM() : fixed(putter ? 0x9aa2b0 : 0xd8dde6, { rough: .25 });
    if (putter) K.sq(sh, hm, [.1, -.9, 0], [.26, .07, .1], .3); else { const hd = put(sh, mesh(new T.BoxGeometry(.24, .13, .04), hm), [.09, -.9, .01], [0, 0, .25]); put(sh, mesh(new T.BoxGeometry(.2, .006, .045), fixed(0x9aa2b0)), [.09, -.92, .012], [0, 0, .25]); }
    sh.rotation.z = -.38; g.add(sh); return g; };
  PROPS.club = club(false); PROPS.putter = club(true);
  /* フリックリンクス (board/golf/, 2026-12-04 ユーザー「ゴルフをモチーフにしたキャラに」): the bosses ARE golf things (like 麻雀's クジャクパイ) —
     a tee with its ball (Lv.1–3), a scorecard (4–6), a flagstick in the cup (7–9), a hex tile of the course (10–12), a caddie bag
     (13–15), a golf cart (16–18) and the Moon as a golf ball in the green jacket (UR, Alan Shepard 1971). R: + a hat or more kit,
     SR: + the outfit, SSR / UR: gold and the stars. m.body picks the body; m.c = [main, second, accent] */
  const cylS = (c, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(c.x + Math.sin(a) * r, c.y + v, c.z + Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const gfBrows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const gfStars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const gfHat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  const ballMat = () => fixed(0xfcfcfa, { under: 0xdfe4ec, uk: .4, rough: .5 });
  const hexCyl = (r, h, m) => { const o = cyl(r, r, h, m, 6); o.rotation.y = Math.PI / 6; return o; };
  // the scorecard's face: a green header, the holes, par and the boss's own score (a birdie circled, a bogey boxed)
  const cardTex = gold => K.decal('gfcard' + (gold ? 'g' : ''), 256, 200, (x, W, H) => { x.clearRect(0, 0, W, H);
    const gc = gold ? '#c8962a' : '#1f8a3c', cols = 6, cw = W / cols, rh = H / 4;
    x.fillStyle = gc; x.fillRect(0, 0, W, rh); x.strokeStyle = gc; x.lineWidth = 3; for (let i = 0; i <= cols; i++) { x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, H); x.stroke(); }
    for (let j = 1; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * rh); x.lineTo(W, j * rh); x.stroke(); }
    x.font = 'bold 30px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const par = [4, 3, 5, 4, 3, 4], sc = [3, 3, 6, 4, 2, ''];
    for (let i = 0; i < cols; i++) { x.fillStyle = '#fff'; x.fillText(i + 1, (i + .5) * cw, rh * .5); x.fillStyle = '#556'; x.fillText(par[i], (i + .5) * cw, rh * 1.5); x.fillStyle = '#d8283c'; x.fillText(sc[i], (i + .5) * cw, rh * 2.5);
      if (sc[i] !== '' && sc[i] < par[i]) { x.strokeStyle = '#d8283c'; x.lineWidth = 3; x.beginPath(); x.arc((i + .5) * cw, rh * 2.5, rh * .38, 0, 7); x.stroke(); }
      if (sc[i] !== '' && sc[i] > par[i]) { x.strokeStyle = '#2a5a9a'; x.lineWidth = 3; x.strokeRect((i + .5) * cw - rh * .36, rh * 2.14, rh * .72, rh * .72); } }
    x.strokeStyle = '#9aa'; x.lineWidth = 2; x.beginPath(); x.moveTo(cw * .4, rh * 3.6); x.lineTo(W - cw * .4, rh * 3.6); x.stroke(); });
  const pencil = L => { const g = new T.Group(); put(g, cyl(.035, .035, .34, L ? goldM() : pl(0xffc83a), 6), [0, 0, 0]); put(g, cone(.035, .08, fixed(0xf0d8b0), 6), [0, -.21, 0], [Math.PI, 0, 0]); put(g, cyl(.036, .036, .05, fixed(0xff8fb0), 6), [0, .19, 0]); return g; };
  const club2 = (kind, col, L) => { const g = new T.Group(); put(g, cyl(.022, .022, .8, fixed(0xc8ced8, { rough: .25 }), 8), [0, .4, 0]);
    if (kind === 'wood') { blob(g, L ? goldM() : pl(col), [0, .8, 0], [.16, .26, .16]); put(g, tor(.13, .03, L ? goldM() : pl(0xffffff)), [0, .62, 0], [Math.PI / 2, 0, 0]); blob(g, L ? goldM() : pl(0xffffff), [0, 1.08, 0], .07); }   // (a head cover with a pompom)
    else K.sq(g, L ? goldM() : fixed(0xd8dde6, { rough: .25 }), [.06, .84, 0], [.2, .1, .05], .3); return g; };
  function gfBody(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    const A0 = L ? goldM() : pl(c[0]), A1 = pl(c[1]), AC = L ? goldM() : pl(c[2]);
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    if (k === 'tee') {
      // a wooden tee (the body) with a dimpled ball on it (the head)
      put(g, cyl(.38, .16, .2, A0), [0, .98, 0]); put(g, cyl(.16, .06, .82, A0), [0, .47, 0]); blob(g, A0, [0, .06, 0], [.06, .06, .06]);
      [-1, 1].forEach(s => { blob(g, A0, [s * .2, .07, .12], [.13, .07, .17]); blob(g, A0, [s * .42, .9, .05], [.09, .17, .09], [0, 0, s * .6]); });
      const hc = V3(0, 1.6, 0), r = .58; blob(g, ballMat(), [0, 1.6, 0], r);
      dimples(g, [0, 1.6, 0], [r, r, r], 90, { s: .05, zmin: -.3, skip: (x, y, z) => z > .3 && Math.abs(x) < .62 && y > -.62 && y < .42 });
      eyes = face(g, ell(hc, [r, r, r]), { er: .085, gap: .2, v: -.02, mouth: 'smile', mw: .08, by: .1, bx: .12 });
      if (R1) gfHat(g, 'visor', m.hc, L, [0, 1.92, -.02], .74);
      if (R2) { put(g, tor(.3, .035, AC), [0, .82, 0], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => blob(g, AC, [s * .09, .88, .26], [.09, .06, .04], [0, 0, s * .3])); blob(g, AC, [0, .88, .28], .04); }
      held = PROPS.putter(c, L); held.position.set(-.5, .86, .3); held.scale.setScalar(.8);
      head = [1.0, .8, .1]; top = [0, 2.25, 0, 0];
    } else if (k === 'card') {
      // a scorecard on its feet, green back, the grid of holes below the face, a little golf pencil
      const c0 = V3(0, 1.02, 0), S = [1.2, 1.66, .2]; K.sq(g, pl(0xfffaf0, { rough: .7 }), [0, 1.02, .02], S, .3); K.sq(g, A0, [0, 1.02, -.08], [1.16, 1.62, .1], .3);
      const fz = .02 + S[2] / 2 + .004, front = K.sqs(V3(0, 1.02, .02), S, .3);
      const gr = put(g, mesh(new T.PlaneGeometry(.96, .75), cardTex(L)), [0, .62, fz]); noShadow(gr);
      [-1, 1].forEach(s => { blob(g, A0, [s * .64, 1.0, .02], [.1, .17, .1], [0, 0, s * .5]); blob(g, A0, [s * .3, .1, .04], [.17, .09, .2]); });
      eyes = face(g, (u, v) => { const r = front(u, v + .4); r.p.z += .005; return r; }, { er: .09, gap: .24, v: 0, mouth: 'smile', mw: .08, by: .1, bx: .14 });
      const pc = pencil(L); pc.position.set(-.7, .92, .2); pc.rotation.z = -.5; g.add(pc);
      if (R1) gfHat(g, 'golfcap', m.hc, L, [0, 1.84, -.02], .78);
      if (R2) { const p2 = pencil(L); p2.position.set(.5, 1.78, .1); p2.rotation.set(0, 0, 1.1); g.add(p2); K.sq(g, L ? goldM() : fixed(0xc8ced8, { rough: .3 }), [0, 1.86, .04], [.36, .12, .26], .4); }
      head = [1.2, .7, .1]; top = [0, 2.1, .1, 0];
    } else if (k === 'pin') {
      // a flagstick standing in the cup: a white post with red bands, its flag up top, on a round putting green
      const tf = pl(0x4cb24a, { rough: .8 }); put(g, cyl(.78, .84, .14, tf, 40), [0, .07, 0]); put(g, tor(.52, .05, fixed(0x1e2420)), [0, .15, 0], [Math.PI / 2, 0, 0]);
      const W = pl(0xfbfbf8); put(g, cyl(.44, .48, 1.46, W, 40), [0, .88, 0]); blob(g, W, [0, 1.6, 0], [.44, .34, .44]);
      [.38, .6].forEach(y => put(g, cyl(.49 - y * .03, .5 - y * .03, .11, AC, 40), [0, y, 0]));
      const f = flagPin(.62, c[2], L); f.scale.setScalar(1.6); f.position.set(0, 1.84, -.08); g.add(f);
      [-1, 1].forEach(s => blob(g, W, [s * .5, 1.0, .06], [.1, .18, .1], [0, 0, s * .5]));
      eyes = face(g, cylS(V3(0, 1.22, 0), .45), { er: .09, gap: .2, v: 0, mouth: 'smile', mw: .07, by: .1, bx: .13 });
      held = R1 ? PROPS.putter(c, L) : PROPS.golfball(c, L); held.position.set(-.62, .9, .3);
      if (R1) [[.52, .2, .4], [-.3, .2, .62]].forEach(p => { const b = gBall(.09, L); b.position.set(...p); g.add(b); });
      if (R2) { put(g, tor(.84, .05, AC), [0, .14, 0], [Math.PI / 2, 0, 0]); [0, 1, 2].forEach(i => blob(g, pl(0xffffff, { rough: .9 }), [.9 + i * .1, 1.9 + i * .18, -.2], [.18, .025, .025], [0, 0, .1])); }
      head = [1.1, .7, .1]; top = [0, 2.9, 0, 0];
    } else if (k === 'hex') {
      // a hex tile of the course standing up: soil below, a block of turf with the face, a bunker and the green on top
      const soil = pl(0x8a5a38, { rough: .8 }), rock = pl(0xc8603a, { rough: .8 }), side = pl(0x3f9a3e, { rough: .8 }), top_ = pl(0x6ed46a, { rough: .75 });
      if (R2) { const rk = hexCyl(.84, .3, rock); rk.position.y = .15; g.add(rk); }
      const y0 = R2 ? .3 : 0, hx = (r, h, mm, y) => { const o = hexCyl(r, h, mm); o.position.y = y; g.add(o); return o; };
      hx(.8, .5, soil, y0 + .25); hx(.76, .86, side, y0 + .93); hx(.77, .06, top_, y0 + 1.37);
      if (L) [y0 + .5, y0 + 1.36].forEach(y => { const t = hexCyl(.79, .03, goldM()); t.position.y = y; g.add(t); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; blob(g, top_, [Math.sin(a) * .64, y0 + 1.42, Math.cos(a) * .64], [.08, .05, .08]); }
      blob(g, pl(0xefdca0, { rough: .9 }), [-.3, y0 + 1.4, .28], [.26, .05, .2]);   // the bunker
      blob(g, pl(0x8ae684, { rough: .6 }), [.18, y0 + 1.41, -.12], [.32, .04, .3]); put(g, cyl(.05, .05, .02, fixed(0x1e2420), 16), [.2, y0 + 1.45, -.12]);
      const f = flagPin(.6, c[2], L); f.position.set(.2, y0 + 1.42, -.12); g.add(f);
      if (R1) [[-.5, -.36], [.5, .3]].forEach(([x0, z0]) => { put(g, cyl(.04, .05, .24, pl(0x8a5a38), 8), [x0, y0 + 1.52, z0]); blob(g, pl(0x2f8a3a), [x0, y0 + 1.76, z0], [.2, .22, .2]); });
      if (R2) blob(g, pl(0x5ab8f0, { rough: .2 }), [-.36, y0 + 1.405, -.32], [.2, .02, .16]);
      [-1, 1].forEach(s => { blob(g, soil, [s * .3, .06, .3], [.18, .08, .2]); blob(g, side, [s * .82, y0 + .95, .05], [.12, .2, .12], [0, 0, s * .5]); });
      eyes = face(g, flatS(0, y0 + 1.0, .66 + .004), { er: .1, gap: .24, v: 0, mouth: 'smile', mw: .1, by: .11, bx: .15 }); gfBrows(g, flatS(0, y0 + 1.0, .668), .24, .19);
      held = PROPS.club(c, L); held.position.set(-.86, y0 + .9, .3);
      head = [1.4, .9, .1]; top = [0, y0 + 2.1, 0, 0];
    } else if (k === 'bag') {
      // a caddie bag: navy body, leather bottom, a band of the accent, the clubs sticking out of the top like hair
      put(g, cyl(.5, .46, 1.46, A0, 40), [0, .92, 0]); put(g, cyl(.53, .53, .24, pl(c[1]), 40), [0, .18, 0]); put(g, tor(.5, .07, AC), [0, 1.65, 0], [Math.PI / 2, 0, 0]);
      put(g, cyl(.512, .505, .1, pl(0xffffff), 40), [0, 1.42, 0]);
      K.sq(g, pl(c[1]), [0, .58, .44], [.5, .4, .14], .35); put(g, mesh(new T.BoxGeometry(.4, .02, .02), fixed(0xc8ced8)), [0, .74, .52]);   // the pocket
      put(g, tor(.62, .05, pl(c[1]), Math.PI * .8), [.38, 1.0, -.18], [0, Math.PI / 2, 1.2]);   // the strap
      const cols = [c[2], 0xffffff, c[2]];
      [[-.24, .08], [0, -.18], [.24, .08]].forEach(([x0, z0], i) => { const cl = club2('wood', cols[i], L); cl.position.set(x0, 1.16 + (z0 < 0) * .12, z0); cl.rotation.z = -x0 * .5; g.add(cl); });
      if (R1) [[-.12, -.3], [.14, -.3], [-.32, -.14]].forEach(([x0, z0]) => { const cl = club2('iron', 0, L); cl.position.set(x0, 1.32, z0); cl.rotation.set(-.2, x0 * 3, -x0 * .4); g.add(cl); });
      if (R2) { const tag = new T.Group(); put(tag, cyl(.006, .006, .2, fixed(0x9aa0b0), 4), [0, .1, 0]); K.sq(tag, L ? goldM() : pl(0xffd65a), [0, -.06, 0], [.2, .14, .03], .4); tag.position.set(.44, 1.25, .24); tag.rotation.z = .3; g.add(tag);
        [0, 1].forEach(i => put(g, cyl(.505 - i * .005, .5 - i * .005, .04, AC, 40), [0, .42 + i * .12, 0])); }
      [-1, 1].forEach(s => { blob(g, A0, [s * .56, 1.0, .08], [.1, .18, .1], [0, 0, s * .5]); blob(g, pl(c[1]), [s * .26, .06, .2], [.17, .08, .2]); });
      eyes = face(g, cylS(V3(0, 1.13, 0), .49), { er: .09, gap: .21, v: 0, mouth: 'smile', mw: .08, by: .1, bx: .13 }); gfBrows(g, cylS(V3(0, 1.13, 0), .49), .21, .18);
      head = [1.2, .8, .1]; top = [0, 2.4, 0, 0];
    } else if (k === 'cart') {
      // a golf cart: the body is the face, wheels for feet, a roof on four posts, a bag riding on the back
      const S = [1.4, .92, 1.2], c0 = V3(0, .74, 0); K.sq(g, A0, [0, .74, 0], S, .34);
      blob(g, pl(c[1]), [0, .32, .02], [.74, .12, .64]);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { put(g, cyl(.21, .21, .16, fixed(0x23262e, { rough: .8 }), 24), [a * .68, .21, b * .36], [0, 0, Math.PI / 2]); put(g, cyl(.1, .1, .17, R2 ? (L ? goldM() : fixed(0xd8dde6, { rough: .25 })) : fixed(0x9aa0b0), 16), [a * .68, .21, b * .36], [0, 0, Math.PI / 2]); });
      const post = L ? goldM() : fixed(0xc8ced8, { rough: .3 }); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => put(g, cyl(.03, .03, 1.0, post, 8), [a * .6, 1.66, b * (b > 0 ? .34 : .5)], [b > 0 ? -.12 : 0, 0, 0]));
      K.sq(g, AC, [0, 2.16, -.05], [1.5, .1, 1.32], .4);
      const ws = M({ color: 0xcfe8ff, transparent: true, opacity: .32, roughness: .1, depthWrite: false }); const w = put(g, mesh(new T.PlaneGeometry(1.1, .82), ws), [0, 1.68, .36], [-.12, 0, 0]); noShadow(w);
      put(g, cyl(.2, .2, .8, pl(c[1]), 24), [0, 1.48, -.42]); put(g, tor(.2, .04, pl(0xe8303a)), [0, 1.88, -.42], [Math.PI / 2, 0, 0]); [-.08, .08].forEach(x0 => { const cl = club2('wood', x0 < 0 ? 0xffffff : 0xe8303a, L); cl.position.set(x0, 1.3, -.42); cl.scale.setScalar(.7); g.add(cl); });
      [-1, 1].forEach(s => blob(g, fixed(0xfff6c8, { glow: .3, rough: .2 }), [s * .52, .62, .6], [.09, .09, .04]));
      const front = K.sqs(c0, S, .34);
      eyes = face(g, (u, v) => { const r = front(u, v + .12); r.p.z += .003; return r; }, { er: .1, gap: .26, v: 0, mouth: 'smile', mw: .1, by: .1, bx: .16 }); gfBrows(g, front, .26, .32);
      if (R1) { const f = flagPin(.5, c[1], L); f.position.set(.62, 2.2, -.5); g.add(f); }
      if (R2) { K.sq(g, L ? goldM() : fixed(0xd8dde6, { rough: .25 }), [0, .42, .64], [1.36, .1, .1], .4); }
      head = [1.5, .9, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'greenmo') {
      // グリンモ, the guide of フリックリンクス' rules course (2026-12-04 ユーザー「もっとゴルフっぽく、振り切って」): a living putting green — a mown
      // dome with mowing stripes, a shaggy fringe, a bunker on its side, the cup and the flag on its head, golf balls for hands, tees for feet
      const hc = V3(0, .92, 0), HR = [.98, .86, .92];
      blob(g, pl(0x4fb84c, { rough: .8 }), [0, .92, 0], HR);
      const st = mesh(new T.SphereGeometry(1, 48, 32), K.decal('gf-mow', 256, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(170,240,150,.42)'; for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) x.fillRect(i * W / 20, j * H / 10, W / 20, H / 10); }));
      st.scale.set(HR[0] * 1.006, HR[1] * 1.006, HR[2] * 1.006); st.position.copy(hc); noShadow(st); g.add(st);
      const fr = pl(0x2f8a34, { rough: .9 }); put(g, tor(.86, .13, fr), [0, .3, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; put(g, cone(.06, .24, fr, 6), [Math.sin(a) * .94, .36, Math.cos(a) * .9], [Math.cos(a) * .5, 0, -Math.sin(a) * .5]); }
      blob(g, pl(0xefdca0, { rough: .95 }), [-.5, 1.42, .42], [.24, .08, .18], [.5, 0, .45]);   // the bunker
      blob(g, pl(0x7ee07a, { rough: .6 }), [0, 1.74, 0], [.4, .05, .36]); put(g, cyl(.1, .1, .03, fixed(0x1e2420), 20), [.06, 1.78, -.04]);
      const f = flagPin(.72, 0xe8303a, false); f.scale.setScalar(1.35); f.position.set(.06, 1.76, -.04); g.add(f);
      const b0 = gBall(.1, false); b0.position.set(-.24, 1.83, .1); g.add(b0);
      [-1, 1].forEach(s => { const b = gBall(.17, false); b.position.set(s * .98, .78, .28); g.add(b);
        put(g, cyl(.17, .05, .14, pl(0xffc23a), 16), [s * .34, .07, .36]); });
      eyes = face(g, ell(hc, HR), { er: .1, gap: .3, v: .12, mouth: 'open', mw: .1, by: .12, bx: .17 });
      held = PROPS.putter(c, false); held.position.set(-1.0, .86, .4);
      head = [1.2, .8, .1]; top = [0, 2.6, 0, 0];
    } else {
      // (UR) the Moon as a golf ball, dressed for the course: a crater-dimpled grey ball for the head, the space suit's neck ring;
      // SR the green jacket of the champions, SSR / UR a glass helmet, gold and a cape
      const hc = V3(0, 1.38, 0), r = .8, moon = fixed(0xe4e4e8, { under: 0xb8bcc8, uk: .45, rough: .7 });
      blob(g, moon, [0, 1.38, 0], r);
      dimples(g, [0, 1.38, 0], [r, r, r], 120, { s: .065, zmin: -.4, m: fixed(0xc4c6ce, { rough: .8 }), skip: (x, y, z) => z > .3 && Math.abs(x) < .6 && y > -.55 && y < .4 });
      [[-.55, .45, .3, .16], [.5, .5, .25, .12], [.7, -.1, .2, .1], [.15, .78, -.1, .14]].forEach(([x0, y1, z0, rr]) => { const n = V3(x0, y1, z0).normalize(), p = n.clone().multiplyScalar(r * .99).add(hc); const t = put(g, tor(rr, rr * .22, fixed(0xcfd1d8, { rough: .8 })), [p.x, p.y, p.z]); t.lookAt(p.clone().add(n)); });
      const suit = R2 ? pl(0x1e6a3c, { rough: .7 }) : pl(0xf4f4f2, { rough: .7 });
      blob(g, suit, [0, .44, 0], [.52, .42, .46]); put(g, tor(.5, .08, L ? goldM() : fixed(0xc8ced8, { rough: .3 })), [0, .7, 0], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { blob(g, suit, [s * .5, .5, .1], [.13, .2, .13], [0, 0, s * .5]); blob(g, pl(0xf4f4f2), [s * .6, .32, .2], [.1, .1, .1]); blob(g, pl(0xe8e8ec), [s * .24, .08, .2], [.18, .1, .22]); });
      if (R2) { [-1, 1].forEach(s => blob(g, pl(0x17542e), [s * .14, .5, .4], [.1, .26, .05], [0, 0, s * .35])); [.5, .32].forEach(y => blob(g, goldM(), [0, y, .46], .035)); blob(g, goldM(), [-.28, .62, .38], [.07, .07, .02]); }
      else K.sq(g, pl(0xf4f4f2), [0, 1.2, -.86], [.8, .9, .3], .3);   // (the life-support pack)
      eyes = face(g, ell(hc, [r, r, r]), { er: .1, gap: .28, v: .02, mouth: 'smile', mw: .1, by: .11, bx: .16 }); gfBrows(g, ell(hc, [r, r, r]), .28, .22);
      held = PROPS.club(c, L); held.position.set(-.74, .62, .3);
      if (R1) gfHat(g, 'golfcap', m.hc, L, [0, 2.0, -.04], .82);
      if (R2) { const f = flagPin(1.5, c[2], L); f.position.set(.95, 0, .15); g.add(f); }
      if (L) { const gm = M({ color: 0xdff0ff, transparent: true, opacity: .16, roughness: .05, depthWrite: false }); const b = blob(g, gm, [0, 1.45, 0], [1.0, 1.0, .98]); noShadow(b); capeOn(g, pl(m.cape || 0x1e6a3c)); }
      head = [1.0, .8, .1]; top = [0, 2.5, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'moon') { blob(g, goldM(), k === 'tee' ? [0, 1.02, .38] : [.36, k === 'cart' ? 1.0 : k === 'hex' ? 1.7 : 1.6, .5], [.08, .08, .04]); }
    if (L) gfStars(g, top[1] - .2, k === 'cart' || k === 'hex' ? 1.5 : 1.3);
    if (rank >= .55 && k === 'pin') gfBrows(g, cylS(V3(0, 1.22, 0), .45), .2, .17);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('golf', gfBody);
  // グリンモ: the rules course's guide (images/atlas/av/greenmo-1.webp — node tools/boss-render.js --id greenmo-1)
  AtlasBoss3D.guide('greenmo', 'golf', { body: 'greenmo', c: [0x4fb84c, 0xffffff, 0xe8303a] });
})();
