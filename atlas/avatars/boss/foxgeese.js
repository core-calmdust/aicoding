/* アトラモ（ボス）の体 — 狐とガチョウ（foxgeese）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する。
   2026-12-05 ユーザー「新しく作ったゲーム全てのアトラモを、もっとゲームの要素や特性を反映させたキャラに（ゴルフの水準で）」：
   体そのものが狩りのゲームの駒・盤・記録 — ガチョウの駒（Lv.1–3）、「狐とめんどり」のめんどりの駒（4–6）、ハラタフルを記した『グレティルのサガ』の
   羊皮紙の写本（7–9、遅くとも14世紀）、エドワード4世が買った「猟犬26匹」の猟犬の駒（10–12）、市松の盤で遊ぶ「狼と羊」の狼の駒（13–15）、
   ヴィクトリア女王のお気に入りの丸い大理石の盤（16–18）、王冠の狐の駒（UR、エドワード4世の「狐2匹」）。
   R：帽子や道具、SR：衣装、SSR / UR：金と星。案内役ジュウジカ＝十字の盤そのもの（33の点と線、鹿の角）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const GRASS = 0x8cc46a, WOOD = 0xd8b07a, FOX = 0xe8782e;
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hatOn = (g, kind, hc, L, p, s = .8, rz = 0, rx = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const plane = (g, w, h, m, p, rot) => { const o = put(g, mesh(new T.PlaneGeometry(w, h), m), p, rot); noShadow(o); return o; };
  // a game token: a thick rounded disc (the piece's base), r across, its top at y = h
  const token = (g, r, h, m, rim) => { put(g, cyl(r, r * 1.04, h, m, 40), [0, h / 2, 0]); put(g, tor(r, h * .18, rim || m), [0, h, 0], [Math.PI / 2, 0, 0]); };
  // the cross board's lines and 33 points (the board's default meadow: grass, wooden pegs' points), drawn on a canvas
  const crossTex = (key, o = {}) => K.decal(key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const s = W / 7, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4);
    x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s;
      if (i < 6 && inC(i + 1, j)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + s, v); x.stroke(); }
      if (j < 6 && inC(i, j + 1)) { x.beginPath(); x.moveTo(u, v); x.lineTo(u, v + s); x.stroke(); }
      if ((i + j) % 2 === 0) { [[1, 1], [-1, 1]].forEach(([a, b]) => { if (inC(i + a, j + b) && i + a >= 0 && i + a < 7 && j + b < 7) { x.beginPath(); x.moveTo(u, v); x.lineTo(u + a * s, v + b * s); x.stroke(); } }); } }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j)) { const u = (i + .5) * s, v = (j + .5) * s, k = o.pcs && o.pcs[j * 7 + i];
      if (o.wipe && i === 3 && j >= 2 && j <= 3) continue;
      x.fillStyle = k === 'g' ? '#ffffff' : k === 'f' ? '#e8782e' : (o.dot || '#8a6a3a'); x.beginPath(); x.arc(u, v, k ? s * .3 : s * .12, 0, 7); x.fill(); if (k) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.stroke(); x.strokeStyle = o.ink || '#6a4a2a'; x.lineWidth = 4; } } });
  // a goose / hen / hound / wolf / fox figure (local: standing on the origin, about 1.3 tall, facing +z), cute-set style
  function bird(g, col, beak, L, hen) { const m = L ? goldM() : pl(col, { rough: .7 });
    blob(g, m, [0, .5, -.05], [.5, .42, .55]); blob(g, m, [0, .95, .18], [.17, .34, .17], [.35, 0, 0]); const hc = V3(0, 1.32, .28); blob(g, m, [0, 1.32, .28], [.3, .28, .28]);
    blob(g, fixed(beak), [0, 1.24, .58], [.12, .06, .12]); [-1, 1].forEach(s => { blob(g, m, [s * .46, .58, -.05], [.1, .26, .34], [.2, 0, s * .3]); blob(g, fixed(beak), [s * .18, .06, .14], [.12, .04, .14]); });
    if (hen) { [0, 1, 2].forEach(i => blob(g, fixed(0xe8302a), [0, 1.6 + Math.sin(i) * .02, .18 + i * .1], [.06, .1, .06])); blob(g, fixed(0xe8302a), [0, 1.12, .52], [.05, .08, .03]); blob(g, m, [0, .72, -.62], [.14, .26, .1], [-.6, 0, 0]); }
    return { hc, R: [.3, .28, .28] }; }
  function canine(g, col, belly, L, fox, ear) { const m = L ? goldM() : pl(col, { rough: .7 }), bm = pl(belly, { rough: .7 });
    blob(g, m, [0, .55, 0], [.38, .45, .36]); blob(g, bm, [0, .5, .22], [.24, .32, .18]);
    const hc = V3(0, 1.22, .05); blob(g, m, [0, 1.22, .05], [.38, .34, .34]); blob(g, bm, [0, 1.12, .34], [.17, .13, .16]); blob(g, fixed(0x2a2228), [0, 1.17, .5], [.05, .04, .03]);
    [-1, 1].forEach(s => { if (ear === 'floppy') blob(g, pl(col === belly ? 0x8a5a30 : col, { rough: .7 }), [s * .36, 1.18, 0], [.09, .24, .12], [0, 0, s * .2]); else { put(g, cone(.13, .32, m, 4), [s * .22, 1.56, 0], [0, Math.PI / 4, -s * .25]); blob(g, pl(0x2a2a30), [s * .22, 1.62, .03], [.05, .08, .03]); }
      blob(g, m, [s * .36, .62, .12], [.09, .2, .09], [0, 0, s * .3]); blob(g, m, [s * .18, .08, .14], [.11, .07, .14]); });
    const tl = new T.Group(); [0, 1, 2].forEach(i => blob(tl, i === 2 && fox ? pl(0xfff4e6) : m, [0, i * .2, -i * .12], [.16 + (fox ? .04 : 0), .2, .16])); tl.position.set(.24, .3, -.38); tl.rotation.set(-.5, 0, -.4); g.add(tl);
    return { hc, R: [.38, .34, .34] }; }

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.1, .1, 0], held = null;
    const piece = (h, fn) => { const tk = new T.Group(); token(tk, .62, .22, L ? goldM() : pl(m.c[1] || WOOD, { rough: .5 }), L ? goldM() : pl(m.c[2] || 0xa87a4a)); g.add(tk); const f = new T.Group(); f.position.y = .22; g.add(f); const r = fn(f); r.hc = r.hc.clone().add(V3(0, .22, 0)); return r; };
    if (k === 'goose') {
      // ネボガチョ: a goose piece — the white goose figure of the default set on its token, half asleep
      const r = piece(.22, f => bird(f, 0xfbf8f0, 0xf0a030, L));
      eyes = face(g, ell(r.hc, r.R), { eyes: rank < .1 && !R1 ? 'sleepy' : 'bead', er: .065, gap: .13, v: .04, mouth: 'none', by: .06, bx: .1 });
      if (R1) hatOn(g, 'cap', [0x6a9ad8, 0xffffff], L, [0, 1.8, .26], .5, 0, -.15);
      if (R2) { put(g, tor(.2, .05, pl(m.sc || 0x6a9ad8)), [0, 1.18, .24], [Math.PI / 2 + .3, 0, 0]); blob(g, pl(m.sc || 0x6a9ad8), [.08, 1.04, .42], [.06, .14, .04], [0, 0, -.3]); }
      head = [1.5, .6, .2]; top = [0, 2.0, 0, 0];
    } else if (k === 'hen') {
      // ハタケッコ: the hen piece of Fox and Hens (the game's farmyard form) with her egg on the token
      const r = piece(.22, f => bird(f, m.c[0] || 0xc87a3a, 0xf0b030, L, true));
      const egg = blob(g, fixed(0xfff4e0), [.42, .36, .36], [.11, .14, .11]);
      eyes = face(g, ell(r.hc, r.R), { er: .065, gap: .13, v: .04, mouth: 'none', by: .06, bx: .1 });
      held = null;
      if (R1) hatOn(g, 'bonnet', [0xf4d8a8, 0xd83a3a], L, [0, 1.74, .22], .55, 0, -.2);
      if (R2) { const ap = plane(g, .46, .4, K.decal('fg-apron', 64, 56, (x, W, H) => { x.fillStyle = '#fff8ee'; x.beginPath(); x.moveTo(8, 0); x.lineTo(W - 8, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); x.fillStyle = '#d83a3a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 16, 40 + j * 4, 16, 4); }), [0, .68, .52], [-.15, 0, 0]);
        const bk = new T.Group(); put(bk, cyl(.16, .12, .14, pl(0xd8a860, { rough: .9 }), 16), [0, 0, 0]); put(bk, tor(.12, .015, pl(0xb07a3a), Math.PI), [0, .08, 0]); [0, 1].forEach(i => blob(bk, fixed(0xfff4e0), [-.04 + i * .08, .08, 0], [.05, .06, .05])); bk.position.set(-.6, .5, .3); g.add(bk); }
      head = [1.5, .6, .2]; top = [0, 2.0, 0, 0];
    } else if (k === 'saga') {
      // サガメェ: the vellum manuscript of Grettis saga, where halatafl is played — an open codex of sheepskin, the sheep's wool
      // round its binding and its curled horns; runes and the cross board drawn in the margin
      const vel = pl(0xf2e6c8, { rough: .9 }), wool = pl(0xf6f2ea, { rough: 1 });
      [-1, 1].forEach(s => { const pg = K.sq(g, vel, [s * .44, 1.0, 0], [.86, 1.24, .1], .2); pg.rotation.y = -s * .28; });
      [-1, 1].forEach(s => { const p = plane(g, .74, 1.08, K.decal('fg-saga' + (s > 0 ? 'r' : 'l'), 128, 188, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#5a3a2a'; x.font = '14px serif';
          for (let j = 0; j < 9; j++) { let t = ''; for (let i = 0; i < 9; i++) t += 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'[(i * 7 + j * 3 + (s > 0 ? 5 : 0)) % 24]; x.fillText(t, 8, 22 + j * 18); }
          if (s > 0) { x.strokeStyle = '#a8302a'; x.lineWidth = 2; const o = 44, q = 12; [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4]].forEach(([a, b]) => x.strokeRect(o + a * q - 18, 112 + b * q - 18, q * 3 - 12, q * 3 - 12)); } }), [s * .44, 1.0, .056], [0, -s * .28, 0]); p.position.z += Math.abs(s) * .02; });
      put(g, cyl(.06, .06, 1.24, pl(0x8a5a38), 12), [0, 1.0, -.02]);
      for (let i = 0; i < 9; i++) blob(g, wool, [-.86 + (i % 3) * .02 + (i < 5 ? 0 : 1.72), .5 + (i % 5) * .25, -.06], [.16, .16, .12]);
      blob(g, wool, [0, 1.74, -.04], [.42, .22, .2]);
      [-1, 1].forEach(s => { const h = put(g, tor(.13, .05, L ? goldM() : pl(0xc8a878, { rough: .5 }), Math.PI * 1.5), [s * .44, 1.76, .04], [0, s * .4, s > 0 ? 0 : Math.PI]); });
      blob(g, pl(0x4a4048), [0, 1.62, .14], [.3, .22, .1]);
      [-1, 1].forEach(s => { blob(g, pl(0x4a4048), [s * .2, .1, .1], [.13, .08, .16]); put(g, cyl(.05, .06, .3, pl(0x4a4048), 10), [s * .2, .26, 0]); });
      eyes = face(g, flatS(0, 1.66, .24), { er: .065, gap: .12, v: 0, mouth: 'w', mw: .05, by: .06, bx: .1 });
      held = new T.Group(); const qd = put(held, mesh(new T.ConeGeometry(.04, .5, 8), pl(0xf4f0e8)), [0, 0, 0]); qd.rotation.z = -.4; blob(held, pl(0xf4f0e8), [.08, .16, 0], [.06, .2, .02], [0, 0, -.4]); held.position.set(.96, 1.0, .2);
      if (R1) hatOn(g, 'viking', [0x3a6a9a, 0xc0c4d0], L, [0, 1.86, 0], .5);
      if (R2) { [-1, 1].forEach(s => { K.sq(g, L ? goldM() : pl(0xc8a040, { rough: .4 }), [s * .78, 1.0, .1], [.08, 1.1, .06], .4); [.6, 1.0, 1.4].forEach(y => blob(g, gemM([0x3a6ad8, 0xd83a4a, 0x3ac87a][Math.round(y * 2) % 3]), [s * .78, y, .14], [.05, .05, .03])); }); }
      head = [1.4, .9, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'hound') {
      // ロイヤルワン: one of the twenty-six hounds Edward IV bought for the game — a silver hound piece on its token
      const r = piece(.22, f => canine(f, m.c[0] || 0xd8dce4, 0xf4f4f8, L, false, 'floppy'));
      eyes = face(g, ell(r.hc, r.R), { er: .075, gap: .15, v: .06, mouth: 'none', by: .06, bx: .12 });
      put(g, tor(.3, .04, pl(0xc83a3a)), [0, 1.06, .02], [Math.PI / 2, 0, 0]);
      plane(g, .28, .28, K.decal('fg-26', 64, 64, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#c83a3a'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('26', 32, 34); }), [0, .14, .66]);
      if (R1) { put(g, tor(.3, .05, L ? goldM() : fixed(0xffd65a, { rough: .3 })), [0, 1.06, .02], [Math.PI / 2, 0, 0]); blob(g, L ? goldM() : fixed(0xffd65a), [0, .98, .32], .06); }
      if (R2) { // the outfit: a royal tabard in red and blue with a little crown
        const tb = plane(g, .5, .56, K.decal('fg-tabard', 64, 72, (x, W, H) => { x.fillStyle = '#c83a3a'; x.fillRect(0, 0, W / 2, H / 2); x.fillRect(W / 2, H / 2, W / 2, H / 2); x.fillStyle = '#2a4a9a'; x.fillRect(W / 2, 0, W / 2, H / 2); x.fillRect(0, H / 2, W / 2, H / 2); x.fillStyle = '#ffd65a'; x.font = 'bold 22px serif'; x.textAlign = 'center'; x.fillText('♛', W / 2, H / 2 + 8); }), [0, .76, .4], [-.1, 0, 0]); }
      head = [1.45, .6, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'wolf') {
      // オイカケガミ: the wolf piece of Wolf and Sheep, played on the dark squares of a chequered board — the base is a square of it
      const sq = new T.Group(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K.sq(sq, pl((i + j) % 2 ? 0x3a2a24 : 0xe8d4b0, { rough: .6 }), [(i - 1) * .44, .1, (j - 1) * .44], [.44, .2, .44], .2); g.add(sq);
      const f = new T.Group(); f.position.y = .2; g.add(f); const r = canine(f, m.c[0] || 0x6a6a74, 0xe6e2dc, L, false, 'point'); r.hc.add(V3(0, .2, 0));
      for (let i = 0; i < 2; i++) { const sh = new T.Group(); blob(sh, pl(0xfaf6ee, { rough: 1 }), [0, .2, 0], [.16, .14, .18]); blob(sh, pl(0x3a3a40), [0, .26, .16], [.07, .07, .07]); sh.position.set(i ? .5 : -.5, .2, .46); g.add(sh); }
      eyes = face(g, ell(r.hc, r.R), { er: .075, gap: .15, v: .06, mouth: 'none', by: .06, bx: .12 }); brows(g, ell(r.hc, r.R), .15, .16);
      if (R1) hatOn(g, 'ushanka', m.hc, L, [0, 1.74, .04], .62);
      if (R2) { capeOn(g, pl(0x3a2a24)); put(g, tor(.3, .06, pl(0xe8dcc8, { rough: 1 })), [0, 1.04, .04], [Math.PI / 2, 0, 0]); }
      head = [1.4, .6, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'marble') {
      // マジェスグース: Queen Victoria's favourite, on a Victorian round board of marble — glass marbles in its holes, a goose's head
      // and neck rising from the rim
      const mb = L ? goldM() : pl(0xf0ece6, { rough: .3, sheenK: .4 }), c0 = V3(0, .9, 0);
      put(g, cyl(.86, .9, .2, mb, 48), [0, .9, 0], [Math.PI / 2, 0, 0]);
      const s = .2, inC = (i, j) => (i >= 2 && i <= 4) || (j >= 2 && j <= 4); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (inC(i, j) && !(i === 3 && j === 3)) {
        put(g, cyl(.065, .065, .02, fixed(0x9a8a7a), 12), [(i - 3) * s, .9 - (j - 3) * s, .1], [Math.PI / 2, 0, 0]);
        if ((i * 5 + j * 3) % 4) blob(g, M({ color: [0x3a7ae8, 0xe83a5a, 0x3ac87a, 0xf5c518][(i + j) % 4], roughness: .1, transparent: true, opacity: .85 }), [(i - 3) * s, .9 - (j - 3) * s, .14], .07); }
      put(g, tor(.88, .05, L ? goldM() : pl(0x8a5ac8, { rough: .5 })), [0, .9, .02]);
      const nk = pl(0xfaf6ee, { rough: .7 }); blob(g, nk, [0, 1.84, -.02], [.14, .2, .14], [.2, 0, 0]); const hc = V3(0, 2.1, .08), HR = [.34, .3, .3]; blob(g, nk, [0, 2.1, .08], HR); blob(g, fixed(0xe9902a), [0, 2.02, .4], [.11, .06, .11]);
      [-1, 1].forEach(s2 => { blob(g, mb, [s2 * .3, .1, .12], [.15, .08, .18]); put(g, cyl(.06, .07, .3, mb, 12), [s2 * .3, .24, 0]); blob(g, nk, [s2 * .92, .96, .06], [.1, .2, .1], [0, 0, s2 * .5]); });
      eyes = face(g, ell(hc, HR), { er: .075, gap: .14, v: .05, mouth: 'none', by: .06, bx: .1 });
      held = PROPS.fan(c, L); held.scale.setScalar(.7); held.position.set(-.96, .7, .3);
      if (R1) hatOn(g, 'tiara', [0xffd65a], L, [0, 2.34, .06], .5, 0, -.2);
      if (R2) { capeOn(g, pl(m.cape || 0x8a5ac8)); for (let i = 0; i < 9; i++) { const a = Math.PI * (.2 + i / 8 * .6); blob(g, fixed(0xfffaf0, { rough: .2 }), [Math.cos(a) * .2, 1.52 - Math.sin(a) * .06, .14 + Math.sin(a) * .1], .03); } }
      head = [2.0, .55, .1]; top = [0, 2.6, 0, 0];
    } else if (k === 'cross') {
      // ジュウジカ, the rules course's guide: the cross board itself — the meadow board's 33 points and lines, the face at its centre, a
      // deer's antlers on its top arm
      const gr = pl(0x9ccf6e, { rough: .85 }), wd = pl(0xb07a4a, { rough: .6 });
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, wd, [x0, y0, -.02], [w + .08, h + .08, .14], .2));
      [[0, 1.0, .6, 1.68], [0, 1.0, 1.68, .6]].forEach(([x0, y0, w, h]) => K.sq(g, gr, [x0, y0, .02], [w, h, .12], .2));
      plane(g, 1.68, 1.68, crossTex('fg-guide', { wipe: 1, pcs: { 3: 'g', 10: 'g', 21: 'g', 28: 'g', 22: 'g', 27: 'g', 45: 'g', 17: 'f' } }), [0, 1.0, .085]);
      blob(g, pl(0xd8f0c0, { rough: .8 }), [0, 1.04, .09], [.28, .3, .02]);
      [-1, 1].forEach(s => { const a = new T.Group(); put(a, cyl(.03, .04, .44, wd, 8), [0, .22, 0]); put(a, cyl(.025, .03, .2, wd, 8), [s * .08, .32, 0], [0, 0, -s * .7]); put(a, cyl(.025, .03, .16, wd, 8), [s * .06, .44, 0], [0, 0, -s * .5]); a.position.set(s * .18, 1.84, 0); a.rotation.z = -s * .35; g.add(a); });
      [-1, 1].forEach(s => { put(g, cyl(.05, .06, .3, wd, 10), [s * .2, .12, 0]); blob(g, wd, [s * .2, .03, .1], [.13, .06, .16]); blob(g, gr, [s * .92, 1.0, .02], [.07, .1, .07]); });
      eyes = face(g, flatS(0, 1.08, .112), { er: .08, gap: .12, v: 0, mouth: 'open', mw: .055, by: .09, bx: .12 });
      head = [1.0, .9, .1]; top = [0, 2.3, 0, 0];
    } else {
      // エドワツネ (UR): the fox piece — Edward IV bought "two foxes and twenty-six hounds" for the game; a crowned fox on its token
      // with a little hound at its feet. R the crown, SR the ermine cape and orb, SSR / UR gold and the stars
      const r = piece(.22, f => canine(f, m.c[0] || FOX, 0xfff2e0, false, true, 'point'));
      eyes = face(g, ell(r.hc, r.R), { er: .075, gap: .15, v: .06, mouth: 'w', mw: .05, by: .06, bx: .12 }); brows(g, ell(r.hc, r.R), .15, .18);
      const hd = new T.Group(); canine(hd, 0xd8dce4, 0xf4f4f8, false, false, 'floppy'); hd.scale.setScalar(.34); hd.position.set(.5, .22, .42); hd.rotation.y = -.5; g.add(hd);
      if (R1) hatOn(g, 'bigcrown', [L ? 0xffd65a : 0xd8a020], L, [0, 1.86, .06], .52);
      if (R2) { capeOn(g, pl(m.cape || 0xb02a3a)); put(g, tor(.34, .08, pl(0xfaf6f0, { rough: 1 })), [0, 1.24, .04], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) blob(g, fixed(0x1a1a20), [-.24 + i * .12, 1.24, .34], .025); const o = PROPS.orb(c, L); o.position.set(-.62, .84, .3); g.add(o); }
      head = [1.45, .6, .1]; top = [0, 2.3, 0, 0];
    }
    if (held) g.add(held);
    if (L && k !== 'fox') blob(g, goldM(), k === 'saga' ? [0, .44, .12] : k === 'marble' ? [0, .26, .34] : k === 'wolf' ? [-.5, .22, .5] : [-.42, .24, .58], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'marble' || k === 'saga' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes);
  }
  AtlasBoss3D.body('foxgeese', body);
  // ジュウジカ: the rules course's guide (images/atlas/av/jujika-1.webp — node tools/boss-render.js --id jujika-1)
  AtlasBoss3D.guide('jujika', 'foxgeese', { body: 'cross', c: [0x9ccf6e, WOOD, FOX] });
})();
