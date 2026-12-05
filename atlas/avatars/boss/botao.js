/* アトラモ（ボス）の体 — フチボウ・ジ・ボタン（botao）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：7体がそれぞれボタン・サッカーの別の要素そのもの —
     ハマコウラ＝2つ穴のボタン（甲羅）/ タマリーノ＝ボール / ドリブケロ＝はじく板（パレタ）/ ワニーパー＝ネット付きのゴール /
     ブンバ・メウ・ボイ＝祭りの牛の衣装（刺繍がボタンの選手）/ マカウリン＝コーナーフラッグ / ジャガルティスタ（UR）＝フェルトのピッチ（1930年に最初のルールを書いた画家）。
   ルールの案内役タンピーニャ＝びんのフタ（tampinha）そのもの。R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  const GRN = 0x1d8a3c, YEL = 0xf5c518, BLU = 0x2a4aa8;
  // the material ladder of the buttons (2026-12-05 方針：Lv は体の素材の格上げ): N moulded plastic → R polished → SR galalith / Bakelite (the
  // old players' prized buttons: deep glossy colour with marbled swirls) → SSR/UR mother-of-pearl (madrepérola) with gold
  const marble = (key, c1, c2) => { const d = K.decal('bt-gal-' + key, 128, 128, (x, W) => { x.fillStyle = c1; x.fillRect(0, 0, W, W); x.strokeStyle = c2; x.globalAlpha = .55; for (let i = 0; i < 14; i++) { x.lineWidth = 3 + (i % 4) * 3; x.beginPath(); x.moveTo(0, i * 10); x.bezierCurveTo(W * .3, i * 10 - 30, W * .6, i * 10 + 30, W, i * 10); x.stroke(); } x.globalAlpha = 1; }); return M({ map: d.map, roughness: .08 }); };
  const nacreBody = () => M({ color: 0xeef6f2, roughness: .08, metalness: .3 });
  const ladB = (tier, base, key, c1, c2) => tier >= 3 ? nacreBody() : tier >= 2 ? marble(key, c1, c2) : pl(base, { rough: tier >= 1 ? .18 : .45 });
  const scarfBR = (g, y, r, L) => { put(g, tor(r, .08, pl(GRN)), [0, y, .02], [Math.PI / 2 - .1, 0, 0]); blob(g, pl(YEL), [r * .5, y - .22, r * .8], [.08, .2, .04], [0, 0, .25]); blob(g, pl(GRN), [r * .5 + .06, y - .26, r * .8 - .04], [.07, .18, .04], [0, 0, -.1]); };
  // the felt pitch (green with white lines), for a plane
  const pitchTex = gold => K.decal('bt-pitch' + (gold ? 'g' : ''), 260, 180, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? '#c8a840' : '#2a9a4a'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 10; i++) x.fillRect(i * W / 10, 0, W / 20, H);
    x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20); x.beginPath(); x.moveTo(W / 2, 10); x.lineTo(W / 2, H - 10); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, H * .18, 0, 7); x.stroke();
    [10, W - 10].forEach((u, i) => { x.strokeRect(i ? u - 40 : u, H / 2 - 42, 40, 84); x.strokeRect(i ? u - 16 : u, H / 2 - 22, 16, 44); }); });

  // SSR/UR treasure work on the body itself — collectors' buttons: mother-of-pearl (madrepérola), gold inlay and gems
  const nacreM = () => fixed(0xf2eefa, { rough: .12 }), GEMS = [0xff3d6e, 0x46c8a0, 0x4a8aff];
  const inlay = (g, p, r, k = 1, flat = true, n = 10) => { const gr = new T.Group(); put(gr, tor(r, .035, goldM()), [0, 0, 0]);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(gr, i % 2 ? gemM(GEMS[(i >> 1) % 3]) : nacreM(), [Math.cos(a) * r, Math.sin(a) * r, .02], i % 2 ? .055 : .045); }
    gr.scale.set(1, k, 1); if (flat) gr.rotation.x = Math.PI / 2; gr.position.set(...p); g.add(gr); return gr; };
  const frame = (g, x, y, z, w, h) => { const gm = goldM(); [h / 2, -h / 2].forEach(dy => put(g, mesh(new T.BoxGeometry(w + .06, .06, .05), gm), [x, y + dy, z])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.06, h, .05), gm), [x + s * w / 2, y, z]));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => blob(g, i % 2 ? gemM(GEMS[i % 3]) : nacreM(), [x + a * w / 2, y + b * h / 2, z + .03], .06)); };
  /* ハマコウラ (Lv.1–3): a two-hole button lying like a turtle's shell — the button's rim and its two holes on top, the turtle's head, legs
     and tail poking out. R a straw hat, SR the green-and-yellow scarf, SSR a gold button */
  function button(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), bm = ladB(tier, 0x3aa860, 'g', '#1e7a3e', '#8adca0'), skin = pl(0x8ac070);   // SSR: a mother-of-pearl button
    const sg = new T.Group(); g.add(sg); const y0 = .5; put(sg, cyl(.86, .9, .36, bm, 48), [0, y0, -.1]); blob(sg, bm, [0, y0 + .16, -.1], [.82, .2, .82]);
    put(sg, tor(.84, .06, L ? fixed(0xfff2b0) : pl(0x2a8a50, { rough: .35 })), [0, y0 + .2, -.1], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => { put(sg, cyl(.13, .13, .06, fixed(0x1a3a24), 20), [s * .24, y0 + .3, -.5]); put(sg, tor(.13, .03, bm), [s * .24, y0 + .32, -.5], [Math.PI / 2, 0, 0]); });
    put(sg, cyl(.014, .014, .56, pl(0xfffaf0), 6), [0, y0 + .36, -.5], [0, 0, Math.PI / 2]); sg.position.set(0, .35, -.25); sg.rotation.x = .5;   // the thread through the holes
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => blob(g, skin, [a * .62, .14, b * .46 - .1], [.18, .14, .2]));
    blob(g, skin, [0, .4, -1.0], [.1, .08, .16]);
    const hc = V3(0, .9, .72), HR = [.46, .42, .42]; blob(g, skin, [0, .58, .58], [.24, .2, .26]); blob(g, skin, [hc.x, hc.y, hc.z], HR);
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .16, v: .04, eyes: 'sleepy', mouth: 'smile', mw: .06, my: .14, by: .1, bx: .12 });
    if (R1) hat(g, 'straw', [0xf0d080, GRN], L, [0, 1.28, .68], .68);
    if (R2) { put(sg, tor(.9, .06, pl(YEL)), [0, y0 - .02, -.1], [Math.PI / 2, 0, 0]); put(sg, tor(.92, .035, pl(BLU)), [0, y0 + .08, -.1], [Math.PI / 2, 0, 0]); scarfBR(g, .6, .3, L); }
    if (L) { inlay(g, [0, .5, -.1], .9, 1, true, 16); stars(g, 1.7, 1.3); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 1.5, .5, 0];
    return alive(g, eyes);
  }

  /* タマリーノ (Lv.4–6): the ball — a small cork-and-felt ball for the body, the tamarin's golden mane round the face, long arms and tail.
     R a cap, SR the yellow-and-green jersey with the number, SSR a gold ball */
  function ball(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), bw = pl(0xfbfaf4, { rough: .5 }), dk = fixed(0x2a2a30, { rough: .5 }), fur = pl(0xf0a030);
    const hc = V3(0, 1.0, 0), r = .78; blob(g, R2 ? pl(YEL, { rough: .6 }) : bw, [0, 1.0, 0], r);
    if (!R2) { const pent = (n) => { const p = n.clone().normalize().multiplyScalar(r * .985).add(hc); const d = blob(g, dk, [p.x, p.y, p.z], [.16, .16, .03]); d.lookAt(p.clone().add(n)); };
      [[0, 1, 0], [.95, .3, 0], [-.95, .3, 0], [.5, -.3, -.8], [-.5, -.3, -.8], [0, -1, .2], [.6, .2, -.75], [-.6, .2, -.75]].forEach(v => pent(V3(...v))); }
    else { const nb = noShadow(mesh(new T.PlaneGeometry(.3, .3), K.decal('bt-n10', 96, 96, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#1d8a3c'; x.font = '900 70px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('10', W / 2, W / 2 + 4); }))); nb.position.set(0, .56, .64); nb.rotation.x = -.6; g.add(nb); put(g, tor(r * .78, .04, pl(GRN)), [0, .52, 0], [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 16; i++) { const a = -Math.PI * .15 + i / 15 * Math.PI * 1.3; blob(g, i % 2 ? fur : pl(0xf8c050), [Math.cos(a) * .52, 1.08 + Math.sin(a) * .48, .44], [.11, .2, .08], [0, 0, a - Math.PI / 2]); }   // the golden mane: tufts fanning out round the face (a lion tamarin's)
    blob(g, pl(0xf0d0b0), [0, 1.04, .62], [.36, .32, .16]);
    [-1, 1].forEach(s => { blob(g, pl(0x3a2a20), [s * .8, .9, .1], [.09, .3, .09], [0, 0, s * .5]); blob(g, pl(0x3a2a20), [s * .3, .2, .2], [.12, .14, .14]); });
    const tl = new T.Group(); for (let i = 0; i < 8; i++) blob(tl, pl(0x3a2a20), [Math.sin(i * .4) * .2, i * .14, -i * .04], [.06, .08, .06]); tl.position.set(-.5, .4, -.6); g.add(tl);
    const fs = (u, v) => ({ p: V3(u, 1.06 + v, .78 - (u * u + v * v) * .6), n: V3(u * .8, v * .8, 1).normalize() });
    const eyes = face(g, fs, { er: .08, gap: .14, v: .04, mouth: 'smile', mw: .05, my: .14, by: .08, bx: .1 });
    if (R1) { const cp = new T.Group(), m = pl(GRN); blob(cp, m, [0, .1, 0], [.42, .22, .4]); blob(cp, m, [0, .02, .36], [.28, .03, .2]); blob(cp, pl(YEL), [0, .3, 0], .05); cp.position.set(0, 1.74, 0); g.add(cp); }
    if (L) { inlay(g, [0, .55, 0], .76, 1, true, 14); stars(g, 2.0, 1.3); }
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, R1 ? 2.0 : 1.8, 0, 0];
    return alive(g, eyes);
  }

  /* ドリブケロ (Lv.7–9): the flicking card (palheta) — a flat rounded card standing up, its bevelled edge, the frog's bulging eyes on top,
     webbed hands and feet. R a bandana, SR a wristband and the club's sash, SSR gold */
  function paleta(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), pm = ladB(tier, 0x2a8ae8, 'b', '#1a5ab0', '#8ac8ff'), skin = pl(0x2a8ae8), belly = pl(0xc8e8ff);
    K.sq(g, pm, [0, 1.0, 0], [1.2, 1.5, .18], .5); K.sq(g, M({ color: 0xbfe0ff, transparent: true, opacity: .5, roughness: .1 }), [0, 1.0, 0], [1.26, 1.56, .12], .5);
    const lab = noShadow(mesh(new T.PlaneGeometry(.7, .3), K.decal('bt-pal', 200, 86, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#ffd23c'; x.font = '900 46px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GOL!', W / 2, H / 2 + 3); }))); lab.position.set(0, .62, .1); g.add(lab);
    [-1, 1].forEach(s => { blob(g, skin, [s * .28, 1.82, .02], [.22, .2, .2]); blob(g, pl(0xffffff), [s * .28, 1.84, .14], [.13, .13, .08]);
      blob(g, skin, [s * .7, 1.0, .06], [.1, .24, .1], [0, 0, s * .5]); blob(g, skin, [s * .3, .1, .14], [.2, .06, .22]); });
    const eyes = face(g, flatS(0, 1.84, .23), { er: .1, gap: .28, v: 0, mouth: 'none', blush: false });
    const mouthS = flatS(0, 1.36, .1); const eyes2 = face(g, mouthS, { er: .01, gap: .3, v: 0, eyes: 'none', mouth: 'w', mw: .12, my: 0, blush: false });
    if (R1) { hat(g, 'bandana', [YEL], L, [0, 1.98, 0], .82); const bt = new T.Group(), bm = pl(0xe83a3a, { rough: .3 }); put(bt, cyl(.24, .24, .07, bm, 32), [0, 0, 0], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => put(bt, cyl(.035, .035, .08, fixed(0x2a2a30), 10), [s * .07, 0, .01], [Math.PI / 2, 0, 0])); bt.position.set(-.95, .8, .3); g.add(bt); }   // a button player held up
    if (R2) { [-1, 1].forEach(s => put(g, tor(.1, .04, pl(s < 0 ? GRN : YEL)), [s * .76, .86, .1], [Math.PI / 2, 0, s * .5])); put(g, mesh(new T.BoxGeometry(1.5, .14, .04), pl(GRN)), [0, 1.0, .12], [0, 0, -.65]); }
    if (L) { frame(g, 0, 1.0, .1, 1.22, 1.52); stars(g, 2.2, 1.3); }
    if (sp.rank >= .45) brows(g, flatS(0, 1.84, .26), .28, .16, .25);
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, R1 ? 2.2 : 2.05, 0, 0];
    return alive(g, eyes.concat(eyes2));
  }

  /* ワニーパー (Lv.10–12): the goal with its net — white posts and crossbar, the net box behind; the caiman lies along the crossbar (its
     eyes and snout on top), its tail along the ground. R the goalkeeper's cap and gloves on the posts, SR the keeper's jersey stretched
     as the net's side panels, SSR gold posts */
  function goal(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), post = L ? goldM() : tier >= 2 ? fixed(0x5a3a20, { rough: .1 }) :   /* SR: the old varnished wooden goalposts */ pl(0xfbfaf4, { rough: tier >= 1 ? .2 : .35 }), cro = pl(0x4a7a3a), belly = pl(0xd8e8b0);
    const W = 1.5, H = 1.2;
    [-1, 1].forEach(s => put(g, cyl(.06, .06, H, post, 12), [s * W / 2, H / 2, .2])); put(g, cyl(.06, .06, W + .12, post, 12), [0, H, .2], [0, 0, Math.PI / 2]);
    const net = M({ color: 0xffffff, transparent: true, opacity: .55, roughness: .9, side: T.DoubleSide }); const nb = mesh(new T.BoxGeometry(W, H, .6, 10, 8, 4), net); nb.material.wireframe = true; nb.position.set(0, H / 2, -.12); g.add(nb);
    if (R2) [-1, 1].forEach(s => K.sq(g, pl(YEL, { rough: .7 }), [s * W / 2, H / 2, -.12], [.06, H, .6], .3));
    // the caiman over the crossbar: snout to the front, eyes on top, the back ridged, tail down behind
    K.sq(g, cro, [0, H + .2, .05], [1.3, .34, .5], .5); K.sq(g, cro, [0, H + .14, .5], [.5, .2, .5], .5); K.sq(g, belly, [0, H + .06, .52], [.44, .08, .46], .5);
    [-1, 1].forEach(s => { blob(g, cro, [s * .2, H + .42, .3], [.13, .12, .12]); [0, 1, 2].forEach(i => put(g, cone(.025, .07, fixed(0xffffff), 6), [s * .2, H + .03, .5 + i * .1], [Math.PI, 0, 0])); blob(g, fixed(INK), [s * .08, H + .26, .74], [.025, .02, .015]); });
    for (let i = 0; i < 5; i++) put(g, cone(.05, .12, pl(0x3a6a2a), 6), [-.5 + i * .25, H + .4, -.05]);
    for (let i = 0; i < 6; i++) blob(g, cro, [W / 2 + .1 + i * .02, H - i * .2, -.3 - i * .04], [.12 - i * .012, .12, .12]);
    [-1, 1].forEach(s => blob(g, cro, [s * .7, H + .02, .2], [.1, .08, .14]));
    const surf = (u, v) => ({ p: V3(u * 1.2, H + .44 + v, .41), n: V3(0, .3, 1).normalize() });
    const eyes = face(g, (u, v) => { const r = surf(u, v); return r; }, { er: .08, gap: .17, v: 0, mouth: 'none', blush: false });
    if (R1) { const cp = new T.Group(), m = pl(YEL); blob(cp, m, [0, .08, 0], [.32, .14, .3]); blob(cp, m, [0, .02, .3], [.2, .03, .14]); cp.position.set(0, H + .5, .1); g.add(cp);
      [-1, 1].forEach(s => { const gl = new T.Group(), gm = pl(s < 0 ? GRN : YEL, { rough: .6 }); K.sq(gl, gm, [0, 0, 0], [.34, .4, .16], .5); [-.1, 0, .1].forEach(x0 => K.sq(gl, gm, [x0, .26, 0], [.08, .18, .12], .5)); K.sq(gl, pl(0xffffff), [0, -.24, 0], [.36, .1, .18], .4); gl.position.set(s * (W / 2 + .1), .7, .34); gl.rotation.z = s * -.2; g.add(gl); }); }   // the keeper's big gloves
    if (L) { [-1, 1].forEach(s => blob(g, gemM(GEMS[s > 0 ? 0 : 2]), [s * .75, 1.2, .2], .09)); stars(g, H + 1.0, 1.4); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, H + .8, 0, 0];
    return alive(g, eyes);
  }

  /* ブンバ・メウ・ボイ (Lv.13–15): the festival bull of the North-East — the costume itself: a bull shaped of embroidered black velvet with
     sequins, the embroidery a little team of buttons on a pitch, a fringe of coloured ribbons, a horned white head with a star on its brow.
     R a crown of ribbons and flowers, SR the long satin skirt with the beads, SSR gold sequins */
  function bumba(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), vel = tier >= 2 ? fixed(0x2a0e3a, { rough: .35 }) : fixed(0x18181e, { rough: .6 }), wht = pl(0xfbfaf4);
    K.sq(g, vel, [0, .9, -.1], [1.3, .9, 1.3], .5);
    const emb = noShadow(mesh(new T.PlaneGeometry(1.0, .7), K.decal('bt-emb' + (L ? 'g' : ''), 220, 150, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a9a4a'; x.beginPath(); x.ellipse(W / 2, H / 2, W * .46, H * .42, 0, 0, 7); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, H * .1); x.lineTo(W / 2, H * .9); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, 16, 0, 7); x.stroke();
      [[.3, .3, '#e83a6a'], [.3, .7, '#e83a6a'], [.42, .5, '#e83a6a'], [.7, .3, '#2a6ad8'], [.7, .7, '#2a6ad8'], [.58, .5, '#2a6ad8']].forEach(([u, v, c]) => { x.fillStyle = c; x.beginPath(); x.arc(W * u, H * v, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; [-3, 3].forEach(d => { x.beginPath(); x.arc(W * u + d, H * v, 1.6, 0, 7); x.fill(); }); });
      x.fillStyle = L ? '#ffd65a' : '#ffffff'; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; x.beginPath(); x.arc(W / 2 + Math.cos(a) * W * .48, H / 2 + Math.sin(a) * H * .46, 2.5, 0, 7); x.fill(); } }))); emb.position.set(0, .92, .56); g.add(emb);
    const seq = fixed(0xffd65a, { rough: .2 }); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; blob(g, seq, [Math.sin(a) * .66, 1.34, Math.cos(a) * .66 - .1], .035); }
    // the ribbons (fringe)
    const cols = [0xe83a6a, YEL, 0x2a6ad8, GRN, 0xff8a2a, 0xffffff]; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; put(g, mesh(new T.BoxGeometry(.06, .5, .01), pl(cols[i % 6])), [Math.sin(a) * .68, .3, Math.cos(a) * .68 - .1], [0, a, 0]); }
    if (R2) { put(g, cyl(.7, .9, .5, pl(0x2a6ad8, { rough: .4 }), 40), [0, .28, -.1]); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; blob(g, seq, [Math.sin(a) * .9, .06, Math.cos(a) * .9 - .1], .03); } }
    const hc = V3(0, 1.62, .4), HR = [.42, .38, .38]; blob(g, wht, [hc.x, hc.y, hc.z], HR); K.sq(g, pl(0xf4d8d8), [0, 1.46, .74], [.34, .2, .14], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .07, 1.48, .82], [.025, .02, .01]));
    [-1, 1].forEach(s => { put(g, tor(.2, .05, pl(0xfff4dc), Math.PI * .6), [s * .38, 1.94, .3], [0, 0, s > 0 ? 0 : Math.PI * .4]); blob(g, wht, [s * .44, 1.7, .3], [.14, .07, .1]); });
    const star = new T.Shape(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? .05 : .11; k ? star.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : star.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    put(g, mesh(new T.ExtrudeGeometry(star, { depth: .02, bevelEnabled: false }), seq), [0, 1.86, .7], [-.3, 0, 0]);
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .18, v: .06, mouth: 'none', by: .1, bx: .12 }); brows(g, ell(hc, HR), .18, .2, .3);
    if (R1) { const cr = new T.Group(); put(cr, cyl(.42, .36, .3, pl(0x2a2a30, { rough: .4 }), 24, false), [0, 0, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (Math.cos(a) > .6) continue; put(cr, mesh(new T.BoxGeometry(.035, .9, .01), pl([0xe83a3a, 0xffd030, 0x2a6ad8, 0x2a9a4a, 0xff8fb0, 0xffffff][i % 6])), [Math.sin(a) * .4, -.5, Math.cos(a) * .4], [0, -a, 0]); } blob(cr, pl(0xffd030), [0, .2, 0], .08); cr.position.set(0, 2.08, .3); g.add(cr); }   // R: the boi-bumbá dancer's ribbon hat
    if (R1) { for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; blob(g, pl(cols[i % 6]), [Math.sin(a) * .34, 2.0 + Math.cos(a) * .05, .4 - Math.cos(a) * .1], .07); } for (let i = 0; i < 6; i++) put(g, mesh(new T.BoxGeometry(.04, .5, .01), pl(cols[i])), [-.3 + i * .12, 1.7, .02], [.2, 0, 0]); }
    if (L) { inlay(g, [0, .5, -.1], .82, 1, true, 18); frame(g, 0, .9, .56, 1.04, .74); stars(g, 2.3, 1.4); }
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, 2.2, .3, 0];
    return alive(g, eyes);
  }

  /* マカウリン (Lv.16–18): the corner flag — the striped post on the quarter circle of the corner, the flag at its top in the macaw's
     red, blue and yellow (it flutters like the crest), the face on the post's head with the hooked beak. R the rule book and glasses,
     SR a cape of macaw feathers, SSR gold */
  function flag(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), red = pl(0xe83a3a), blu = pl(0x2a6ad8), yel = pl(0xffe060);
    const turf = pl(0x2a9a4a, { rough: .8 }); put(g, cyl(.9, .9, .08, turf, 40, false), [0, .04, 0]); put(g, tor(.6, .025, pl(0xffffff), Math.PI / 2), [-.0, .085, 0], [Math.PI / 2, 0, Math.PI]);
    if (R2) { for (let i = 0; i < 13; i++) { const a = -1.7 + i * .283; blob(g, [red, blu, yel][i % 3], [Math.sin(a) * .66, .9, -.15 - Math.cos(a) * .22], [.13, .6, .08], [-.15, a, 0]); } }
    const P = L ? nacreBody() : tier >= 2 ? fixed(0xdcb45a, { rough: .15 }) : pl(0xfbfaf4, { rough: .4 }); put(g, cyl(.36, .42, 1.3, P, 32), [0, .73, 0]); [.4, .8, 1.2].forEach((y, i) => put(g, cyl(.425 - y * .04, .43 - y * .04, .14, i % 2 ? yel : blu, 32), [0, y, 0]));
    const hc = V3(0, 1.56, 0), HR = [.42, .4, .42]; blob(g, red, [hc.x, hc.y, hc.z], HR); blob(g, pl(0xfff6e8), [0, 1.56, .3], [.3, .24, .16]);
    put(g, cone(.1, .26, fixed(0x2a2a30), 12), [0, 1.44, .48], [Math.PI / 2 + .5, 0, 0]);
    // the flag: a little pole on the head with the triangle in the macaw's colours
    put(g, cyl(.02, .02, .7, P, 8), [0, 2.2, -.1]); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.5, -.14); sh.lineTo(0, -.3); sh.closePath();
    [[red, 0], [yel, -.1], [blu, -.2]].forEach(([m, dy], i) => { const f = mesh(new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false }), m); f.scale.setScalar(1 - i * .25); f.position.set(.02, 2.5 + dy * .3, -.1); f.rotation.y = -.3; g.add(f); });
    [-1, 1].forEach(s => blob(g, blu, [s * .46, .9, .08], [.1, .26, .1], [0, 0, s * .5]));
    const eyes = face(g, ell(hc, HR), { er: .075, gap: .16, v: .08, mouth: 'none', by: .1, bx: .12 }); if (sp.rank >= .55) brows(g, ell(hc, HR), .16, .22, .22);
    if (R1) { [-1, 1].forEach(s => put(g, tor(.11, .015, fixed(L ? 0xffd65a : 0x2a2233)), [s * .16, 1.65, .38])); const bk = new T.Group(); K.sq(bk, blu, [0, 0, 0], [.34, .44, .1], .3); K.sq(bk, fixed(0xfff8e8), [.03, 0, 0], [.3, .4, .08], .3); bk.position.set(-.72, .85, .4); bk.rotation.set(-.2, .3, .2); bk.scale.setScalar(1.7); g.add(bk); hat(g, 'cap', [0x2a2a38, YEL], L, [0, 1.9, 0], .62); }
    if (L) { [.4, .8, 1.2].forEach(y => put(g, tor(.43 - y * .04, .03, goldM()), [0, y, 0], [Math.PI / 2, 0, 0])); blob(g, gemM(GEMS[0]), [0, 2.58, -.1], .08); stars(g, 2.6, 1.3); }
    g.userData.head = [1.1, .7, .1]; g.userData.top = [.1, 2.8, 0, 0];
    return alive(g, eyes);
  }

  /* ジャガルティスタ (Lv.19–20, UR): the felt pitch itself (the painter who wrote the first rules, 1930) — a framed green felt pitch
     standing like a canvas, the goals at its ends, the jaguar's ears and spots on the wooden frame, the face above the centre circle.
     R a beret and a brush, SR a painter's smock and the palette, UR a gold frame, the cape and the stars */
  function pitch(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), fr = tier >= 2 ? fixed(0x5a2a18, { rough: .08 }) : pl(0xe8b048, { rough: tier >= 1 ? .3 : .5 }), sp2 = pl(0x7a4a18);
    const W = 1.7, H = 1.2, cy = 1.0;
    if (R2) { const sm = pl(0xf4f0e6, { rough: .8 }); blob(g, sm, [0, .4, -.1], [.6, .42, .4]); [[.2, .3, 0xe83a3a], [-.25, .45, 0x2a6ad8], [.05, .55, YEL]].forEach(([x0, y0, c]) => blob(g, pl(c), [x0, y0, .28], [.07, .05, .02])); }
    K.sq(g, fr, [0, cy, 0], [W + .16, H + .16, .16], .2); const pt = noShadow(mesh(new T.PlaneGeometry(W - .04, H - .04), pitchTex(false))); pt.position.set(0, cy, .085); g.add(pt);
    [-1, 1].forEach(s => { K.sq(g, fixed(0xfbfaf4), [s * (W / 2 + .02), cy, .12], [.06, .3, .1], .3);
      blob(g, fr, [s * .64, cy + H / 2 + .14, 0], [.18, .18, .1]); blob(g, pl(0xffd0b0), [s * .64, cy + H / 2 + .14, .06], [.1, .1, .05]);
      blob(g, fr, [s * .4, .2, .06], [.17, .18, .18]); blob(g, fr, [s * 1.0, cy - .1, .06], [.1, .22, .1], [0, 0, s * .5]); });
    [[-.8, .5], [.8, .3], [-.5, -.6], [.6, -.62], [0, .66], [-.84, -.2], [.86, -.34]].forEach(([u, v]) => blob(g, sp2, [u * (W / 2 + .02), cy + v * (H / 2 + .02), .09], [.05, .04, .02]));
    const tl = new T.Group(); for (let i = 0; i < 7; i++) blob(tl, i % 2 ? sp2 : fr, [i * .1, Math.sin(i * .6) * .12, -i * .02], [.07, .07, .07]); tl.position.set(W / 2 - .1, .4, -.2); g.add(tl);
    const surf = flatS(0, cy + .18, .09);
    K.sq(g, pl(0xfff0d0), [0, cy + .05, .1], [.36, .2, .06], .5); blob(g, fixed(INK), [0, cy + .1, .14], [.05, .035, .02]);
    const eyes = face(g, surf, { er: .085, gap: .2, v: .02, mouth: 'none', by: .14, bx: .14 }); brows(g, surf, .2, .2, .25);
    if (R1) { hat(g, 'beret', [0x2a2a38], L, [0, cy + H / 2 + .08, 0], .6, -.15); const br = new T.Group(); put(br, cyl(.025, .02, .6, pl(0x8a5a38), 8), [0, 0, 0]); put(br, cone(.04, .12, pl(0xe83a3a), 8), [0, .36, 0]); br.position.set(-1.1, cy - .2, .3); br.rotation.z = .5; g.add(br); }
    if (R2) { const pa = new T.Group(); blob(pa, pl(0xd8b07a), [0, 0, 0], [.3, .03, .22]); [[0xe83a3a, -.12, -.06], [YEL, .02, -.12], [0x2a6ad8, .14, -.04], [GRN, .1, .1]].forEach(([c, x0, z0]) => blob(pa, pl(c), [x0, .03, z0], [.05, .02, .05])); pa.position.set(1.12, cy - .3, .3); pa.rotation.set(.9, 0, -.2); g.add(pa); }
    if (L) { frame(g, 0, cy, .1, W + .12, H + .12); stars(g, cy + H / 2 + .6, 1.6); }
    g.userData.head = [1.4, .9, .1]; g.userData.top = [0, cy + H / 2 + (R1 ? .5 : .35), 0, 0];
    return alive(g, eyes);
  }

  /* タンピーニャ — the rules' guide: a bottle cap (tampinha, the oldest "button" of the game) — the crimped crown cork standing up, the
     face on its painted top, little hands and feet */
  function tampinha(sp, tier) {
    const g = new T.Group(), cap = fixed(YEL, { rough: .25 }), cy = .9, R = .66;
    put(g, cyl(R, R, .3, cap, 42), [0, cy, -.05], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 21; i++) { const a = i / 21 * Math.PI * 2; put(g, cyl(.07, .1, .32, cap, 6), [Math.cos(a) * (R + .03), cy + Math.sin(a) * (R + .03), -.08], [Math.PI / 2, 0, 0]); }
    const top = noShadow(mesh(new T.CircleGeometry(R * .96, 42), K.decal('bt-cap', 200, 200, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#1d8a3c'; x.beginPath(); x.arc(W / 2, W / 2, W * .48, 0, 7); x.fill(); x.fillStyle = '#f5c518'; x.beginPath(); x.moveTo(W / 2, W * .12); x.lineTo(W * .9, W / 2); x.lineTo(W / 2, W * .88); x.lineTo(W * .1, W / 2); x.closePath(); x.fill(); x.fillStyle = '#2a4aa8'; x.beginPath(); x.arc(W / 2, W / 2, W * .22, 0, 7); x.fill(); })));
    top.position.set(0, cy, .105); g.add(top);
    [-1, 1].forEach(s => { blob(g, cap, [s * .74, cy - .2, .02], [.1, .16, .1], [0, 0, s * .5]); blob(g, cap, [s * .26, .12, .06], [.16, .1, .18]); });
    const eyes = face(g, flatS(0, cy + .02, .12), { er: .09, gap: .17, v: 0, mouth: 'open', mw: .07, my: .16, by: .1, bx: .12 });
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 1.7, 0, 0];
    return alive(g, eyes);
  }

  // Lv by the body itself (2026-12-05 方針：共通のマント・光輪・台座はやめ、道具そのものの格上げで) — R: the craftsman's additions each body
  // already has; SR: the body's own materials take a lacquered finish (glossier, same colours); SSR/UR: a treasure — the body's own small
  // pattern pieces (pores, spots, studs, beads, pips…) turn to gold, mother-of-pearl and gems where they are, so the original pattern stays.
  const treasure = (g, tier) => {
    if (tier >= 2) g.traverse(o => { if (!o.isMesh || o.userData.fx || o.userData.face || !o.material || o.material.transparent || !(o.material.roughness > .2)) return; const m = o.material.clone(); m.roughness = Math.max(.08, m.roughness * .3); if ('clearcoat' in m) { m.clearcoat = 1; m.clearcoatRoughness = .08; } o.material = m; });
    if (tier >= 3) { const mats = [goldM(), fixed(0xf2eefa, { rough: .12 }), gemM(0xff3d6e), goldM(), fixed(0xf2eefa, { rough: .12 }), gemM(0x46c8a0)]; let k = 0;
      g.traverse(o => { if (!o.isMesh || o.userData.fx || o.userData.face || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const sc = Math.max(o.scale.x, o.scale.y, o.scale.z), r = o.geometry.boundingSphere.radius * sc;
        const c = o.material && o.material.color; if (r < .09 && !(o.material && o.material.transparent) && !(c && c.r + c.g + c.b < .45)) o.material = mats[k++ % mats.length]; }); }   // (not the dark bits: noses, holes)
    return g; };
  const BODIES = { button, ball, paleta, goal, bumba, flag, pitch, tampinha };
  AtlasBoss3D.body('botao', (sp, tier) => { const b = (BODIES[sp.m.body] || button)(sp, tier); return b; });
  AtlasBoss3D.guide('tampinha', 'botao', { body: 'tampinha', c: [YEL, GRN, BLU] });
})();
