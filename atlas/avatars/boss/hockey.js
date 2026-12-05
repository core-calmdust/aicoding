/* アトラモ（ボス）の体 — テーブルホッケー（hockey）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：7体がそれぞれテーブルホッケーの別の要素そのもの —
     リンクペン＝パック / ゲーセンオッタ＝ゲームセンターの台（コイン投入口）/ パックツネ＝マレット / ゴーリーガミ＝ゴール（口がゴールの穴）/
     スラップモー＝空気穴の盤面 / エアホッホー＝電光の得点板 / マンローベア（UR）＝1932年トロントの卓上ホッケー台（ロッドの選手つき）。
   ルールの案内役フワリンク＝生きたエアホッケー台。R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const hat = (g, kind, hc, L, p, s = .8, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.z = rz; g.add(hg); return hg; };
  const RED = 0xd83a4a, BLUE = 0x2f6fd0, ICE = 0xf4f8fc;
  // the rink's face: white with the red centre line and circle, blue lines, little air holes (top view, for a plane)
  const rinkTex = (key, holes, gold) => K.decal('hk-rink-' + key + (gold ? 'g' : ''), 200, 260, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? '#fff4d0' : '#f4f8fc'; x.fillRect(0, 0, W, H);
    if (holes) { x.fillStyle = '#9ab0c8'; for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) { x.beginPath(); x.arc(14 + i * 21.5, 14 + j * 21.5, 2.6, 0, 7); x.fill(); } }
    x.strokeStyle = '#d83a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, W * .18, 0, 7); x.stroke();
    x.strokeStyle = '#2f6fd0'; x.lineWidth = 5; [H * .28, H * .72].forEach(y => { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); });
    x.fillStyle = '#d83a4a'; [[W / 2, 6], [W / 2, H - 6]].forEach(([u, v]) => { x.beginPath(); x.arc(u, v, W * .16, v < H / 2 ? 0 : Math.PI, v < H / 2 ? Math.PI : Math.PI * 2); x.stroke(); }); });
  // a puck (radius r, thickness h) lying flat at the origin
  const puckM = gold => gold ? goldM() : fixed(0x1d1f26, { rough: .45 });
  // the material ladder (2026-12-05 方針：Lv は体の素材の格上げ): N/R moulded plastic (R a smoother finish) → SR carbon fibre (the pro
  // gear's woven black) → SSR/UR chrome with gold — the body's own prints and markings stay
  const carbonM = () => { const d = K.decal('hk-carbon', 64, 64, (x, W) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2a2d34' : '#16181d'; x.fillRect(i * 8, j * 8, 8, 8); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(i * 8, j * 8, 8, 2); } }); const t = d.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6); return M({ map: t, roughness: .18, metalness: .2 }); };
  const chromeM = () => M({ color: 0xdfe5ee, roughness: .12, metalness: .55 });   // (bright: the boss renders have no environment map, a full metal reads dark)
  const lad = (tier, base) => tier >= 3 ? chromeM() : tier >= 2 ? carbonM() : tier >= 1 ? fixed(base, { rough: .25 }) : pl(base, { rough: .45 });
  const mallet = (col, r = .2, L) => { const g = new T.Group(), m = pl(col, { rough: .4 }); put(g, cyl(r, r * 1.05, r * .3, m, 28), [0, r * .15, 0]); put(g, cyl(r * .6, r * .9, r * .5, m, 28), [0, r * .55, 0]); blob(g, m, [0, r * 1.0, 0], [r * .45, r * .4, r * .45]); return g; };
  const puff = (g, p, s) => { const m = M({ color: 0xffffff, transparent: true, opacity: .55, roughness: 1, depthWrite: false }); [0, 1, 2].forEach(i => { const b = blob(g, m, [p[0] + (i - 1) * s * .5, p[1] + i * s * .3, p[2]], s * (.6 - i * .12)); noShadow(b); }); };

  // SSR/UR treasure work on the body itself (gold inlay set with mother-of-pearl and gems — a championship piece)
  const nacreM = () => fixed(0xf2eefa, { rough: .12 }), GEMS = [0xff3d6e, 0x46c8a0, 0x4a8aff];
  const inlay = (g, p, r, k = 1, flat = true, n = 10) => { const gr = new T.Group(); put(gr, tor(r, .035, goldM()), [0, 0, 0]);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(gr, i % 2 ? gemM(GEMS[(i >> 1) % 3]) : nacreM(), [Math.cos(a) * r, Math.sin(a) * r, .02], i % 2 ? .055 : .045); }
    gr.scale.set(1, k, 1); if (flat) gr.rotation.x = Math.PI / 2; gr.position.set(...p); g.add(gr); return gr; };
  const frame = (g, x, y, z, w, h) => { const gm = goldM(); [[0, h / 2, w + .06, .06], [0, -h / 2, w + .06, .06]].forEach(([dx, dy, a, b]) => put(g, mesh(new T.BoxGeometry(a, b, .05), gm), [x + dx, y + dy, z])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.06, h, .05), gm), [x + s * w / 2, y, z]));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => blob(g, i % 2 ? gemM(GEMS[i % 3]) : nacreM(), [x + a * w / 2, y + b * h / 2, z + .03], .06)); };
  /* リンクペン (Lv.1–3): the puck — a fat black disc standing on its edge, the face on its flat side with a white ring, a penguin's
     flippers, beak and orange feet. R a knitted bobble hat, SR a team scarf and a red stripe round the rim, SSR a gold rim */
  function puck(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), blk = tier >= 3 ? chromeM() : tier >= 2 ? carbonM() : puckM(false), wht = pl(0xffffff);
    const cy = 1.0, R = .82, D = .5; put(g, cyl(R, R, D, blk, 48), [0, cy, 0], [Math.PI / 2, 0, 0]);
    put(g, tor(R, .04, fixed(0x3a3d48, { rough: .4 })), [0, cy, D / 2]); put(g, tor(R, .04, fixed(0x3a3d48, { rough: .4 })), [0, cy, -D / 2]);
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; put(g, mesh(new T.BoxGeometry(.03, .04, D * .9), fixed(0x2a2d36)), [Math.cos(a) * R, cy + Math.sin(a) * R, 0], [0, 0, a]); }   // the knurled edge
    if (R2) put(g, cyl(R + .01, R + .01, .1, pl(RED), 48), [0, cy, 0], [Math.PI / 2, 0, 0]);
    blob(g, wht, [0, cy - .12, D / 2 + .01], [.5, .5, .04]);   // the white belly / logo disc
    put(g, tor(.56, .03, pl(BLUE)), [0, cy - .12, D / 2 + .03]);
    put(g, cone(.07, .18, pl(0xffa83a), 12), [0, cy + .1, D / 2 + .1], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => { blob(g, blk, [s * .86, cy - .1, .06], [.1, .32, .14], [0, 0, s * .5]); blob(g, pl(0xffa83a), [s * .3, .05, .16], [.18, .05, .22]); });
    const surf = flatS(0, cy + .26, D / 2 + .012);
    const eyes = face(g, flatS(0, cy + .3, D / 2 + .05), { er: .085, gap: .22, v: 0, mouth: 'none', by: .14, bx: .14 });
    if (R1) { const bm = pl(BLUE); blob(g, bm, [0, cy + R - .06, 0], [.42, .26, .3]); put(g, tor(.38, .07, pl(0xffffff)), [0, cy + R - .2, 0], [Math.PI / 2, 0, 0]); blob(g, pl(0xffffff), [0, cy + R + .22, 0], .1); }
    if (R2) { const sm = pl(RED); put(g, tor(.5, .09, sm), [0, cy - R + .14, .05], [Math.PI / 2, 0, 0]); blob(g, sm, [.3, cy - R - .12, .3], [.09, .22, .05], [0, 0, .25]); [0, 1].forEach(i => blob(g, pl(0xffffff), [.3, cy - R - .02 - i * .12, .34], [.09, .025, .05], [0, 0, .25]));
      [-1, 1].forEach(s => { const gm = pl(s < 0 ? RED : BLUE, { rough: .6 }); K.sq(g, gm, [s * 1.0, cy - .32, .2], [.3, .34, .3], .5); put(g, cyl(.13, .13, .12, pl(0xffffff), 16), [s * .96, cy - .1, .2]); }); }   // big hockey gloves
    if (L) { inlay(g, [0, cy - .12, D / 2 + .05], .56, 1, false, 12); [D / 2, -D / 2].forEach(z0 => put(g, tor(R, .045, goldM()), [0, cy, z0])); stars(g, cy + R + .3, 1.3); }
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, cy + R + (R1 ? .35 : .1), 0, 0];
    return alive(g, eyes);
  }

  /* ゲーセンオッタ (Lv.4–6): the arcade — its body IS the coin-op cabinet: a marquee lit on top, the face on the dark screen, the coin
     slot and the return button on its belly, otter ears and a thick tail. R a backward cap and a token, SR the arcade staff's vest
     and a coin pouch, SSR gold */
  function arcade(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), cab = lad(tier, 0xff6b3a), fur = pl(0x9a6a48), dark = fixed(0x1a1d28, { rough: .3 });
    K.sq(g, cab, [0, .9, 0], [1.2, 1.7, .9], .22);
    K.sq(g, fixed(0x3a6ac8, { rough: .25, glow: .15 }), [0, 1.3, .44], [.9, .62, .06], .3);
    const mq = noShadow(mesh(new T.PlaneGeometry(1.0, .26), K.decal('hk-marq', 256, 66, (x, W, H) => { x.clearRect(0, 0, W, H); const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#2f6fd0'); gr.addColorStop(1, '#46c8e8'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff'; x.font = '900 34px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AIR HOCKEY', W / 2, H / 2 + 2); }))); mq.position.set(0, 1.78, .46); g.add(mq);
    const lm = fixed(0xffffff, { glow: .6 }); put(g, mesh(new T.BoxGeometry(1.1, .04, .1), lm), [0, 1.62, .44]);
    // the coin door: slot (glowing), return button
    K.sq(g, fixed(0x2a2d36, { rough: .3 }), [0, .62, .45], [.5, .44, .06], .3);
    put(g, mesh(new T.BoxGeometry(.04, .14, .02), fixed(0xffd23a, { glow: .7 })), [-.1, .7, .49]); blob(g, fixed(0xd83a4a, { glow: .3 }), [.12, .7, .49], [.05, .05, .02]);
    const lbl = noShadow(mesh(new T.PlaneGeometry(.36, .1), K.decal('hk-coin', 128, 36, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#ffd23a'; x.font = '900 22px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('100', W / 2, H / 2 + 1); }))); lbl.position.set(0, .5, .49); g.add(lbl);
    [-1, 1].forEach(s => { blob(g, fur, [s * .5, 1.82, -.02], [.14, .14, .1]); blob(g, fur, [s * .68, 1.0, .1], [.12, .22, .12], [0, 0, s * .5]); blob(g, fur, [s * .3, .06, .18], [.17, .07, .2]); });
    const tl = new T.Group(); blob(tl, fur, [0, .4, 0], [.14, .44, .12]); tl.position.set(-.52, .2, -.5); tl.rotation.set(-.6, 0, .4); g.add(tl);
    const surf = flatS(0, 1.3, .48);
    const eyes = face(g, surf, { er: .09, gap: .2, v: .04, mouth: 'smile', mw: .07, my: .18, by: .1, bx: .14 });
    blob(g, fixed(0x3a2a20), [0, 1.22, .5], [.05, .035, .02]);
    if (R1) { const cp = new T.Group(), m = pl(0x2a2a38); blob(cp, m, [0, .1, 0], [.4, .22, .36]); blob(cp, m, [0, .02, -.36], [.26, .03, .2]); cp.position.set(0, 1.86, .04); g.add(cp);
      const tk = put(g, cyl(.13, .13, .03, fixed(0xd8a03a, { rough: .35 }), 24), [-.84, .82, .3], [Math.PI / 2, 0, 0]); }
    if (R2) { const v = pl(0x2a6a4a, { rough: .7 }); [-1, 1].forEach(s => K.sq(g, v, [s * .4, .9, .4], [.34, .9, .14], .4)); put(g, mesh(new T.BoxGeometry(.16, .06, .02), pl(0xffffff)), [.4, 1.18, .48]);
      blob(g, pl(0x8a5a38), [.7, .5, .2], [.14, .16, .1]); }
    if (L) { [[-.1, .7, .49], [.12, .7, .49]].forEach(([x0, y0, z0], i) => blob(g, i ? gemM(0xff3d6e) : goldM(), [x0, y0, z0 + .02], .05)); stars(g, 2.2, 1.3); }
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, R1 ? 2.15 : 2.0, 0, 0];
    return alive(g, eyes);
  }

  /* パックツネ (Lv.7–9): the mallet — a wide base disc, the dome and the grip knob; the face on the dome, fox ears on the knob, a fluffy
     tail. R a sweatband, SR a jersey with the number, SSR gold */
  function striker(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), m = lad(tier, 0xff8a3a), cream = pl(0xfff4e6);
    put(g, cyl(.96, .98, .2, m, 48), [0, .1, 0]); put(g, tor(.97, .04, fixed(0xfbfaf4)), [0, .03, 0], [Math.PI / 2, 0, 0]); put(g, tor(.9, .025, fixed(0x2a2d36)), [0, .21, 0], [Math.PI / 2, 0, 0]);   // the wide striking base, its felt rim
    put(g, cyl(.56, .78, .5, m, 48), [0, .5, 0]); blob(g, m, [0, .9, 0], [.6, .5, .6]);
    put(g, cyl(.24, .28, .4, fixed(0x2a2d36, { rough: .5 }), 32), [0, 1.36, 0]); put(g, tor(.27, .03, fixed(0x4a4d56)), [0, 1.2, 0], [Math.PI / 2, 0, 0]);   // the black grip const hc = V3(0, 1.62, 0), HR = [.34, .3, .34]; blob(g, m, [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => { put(g, cone(.11, .3, m, 12), [s * .2, 1.94, -.02], [0, 0, -s * .3]); put(g, cone(.06, .18, pl(0xffb6cc), 12), [s * .2, 1.92, .03], [0, 0, -s * .3]); });
    const tl = new T.Group(); blob(tl, m, [0, .4, 0], [.24, .44, .22]); blob(tl, cream, [0, .78, .04], [.15, .16, .15]); tl.position.set(-.6, .3, -.6); tl.rotation.set(-.3, 0, .6); g.add(tl);
    [-1, 1].forEach(s => blob(g, m, [s * .68, .7, .2], [.1, .2, .1], [0, 0, s * .6]));
    const surf = ell(V3(0, .9, 0), [.6, .5, .6]);
    const eyes = face(g, surf, { er: .09, gap: .22, v: .14, mouth: 'w', mw: .07, my: .2, by: .1, bx: .14 }); blob(g, fixed(INK), [0, .94, .6], [.05, .035, .02]);
    if (sp.rank >= .45) brows(g, surf, .22, .32, .3);
    if (R1) { put(g, tor(.31, .07, pl(0xffffff)), [0, 1.56, 0], [Math.PI / 2, 0, 0]); put(g, tor(.31, .025, pl(BLUE)), [0, 1.56, 0], [Math.PI / 2, 0, 0]); const p = new T.Group(); put(p, cyl(.18, .18, .06, puckM(false), 28), [0, 0, 0], [Math.PI / 2, 0, 0]); p.position.set(.86, .6, .4); g.add(p); hat(g, 'cap', [BLUE, 0xffffff], L, [0, 1.84, -.02], .62); }
    if (R2) { const j = pl(BLUE, { rough: .7 }); put(g, cyl(.6, .8, .42, j, 48), [0, .5, 0]); [-1, 1].forEach(s => put(g, tor(.6 + (s > 0 ? .19 : 0), .03, pl(0xffffff)), [0, s > 0 ? .3 : .7, 0], [Math.PI / 2, 0, 0]));
      const nb = noShadow(mesh(new T.PlaneGeometry(.3, .26), K.decal('hk-num9', 96, 84, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '900 72px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9', W / 2, H / 2 + 4); }))); nb.position.set(0, .5, .74); nb.rotation.x = -.35; g.add(nb); }
    if (L) { inlay(g, [0, .22, 0], .9, 1, true, 16); put(g, tor(.27, .035, goldM()), [0, 1.2, 0], [Math.PI / 2, 0, 0]); put(g, tor(.27, .035, goldM()), [0, 1.52, 0], [Math.PI / 2, 0, 0]); stars(g, 2.2, 1.3); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 2.1, 0, 0];
    return alive(g, eyes);
  }

  /* ゴーリーガミ (Lv.10–12): the goal — the body IS the goal pocket at the end of the table, its slot is the wolf's mouth, the rail above
     it the brow, the wolf's ears on top, goalie pads for arms. R a goalie mask, SR a chest protector and big blocker pads, SSR gold */
  function goal(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), rail = tier >= 3 ? goldM() : tier >= 2 ? chromeM() : pl(0x8a94a8, { rough: tier >= 1 ? .25 : .4 }), box = lad(tier, 0x3a3f4e), wht = pl(0xeef0f6);
    K.sq(g, box, [0, .86, -.04], [1.36, 1.6, .9], .22);
    K.sq(g, rail, [0, .86, .38], [1.44, 1.66, .12], .22);
    // the goal slot (the mouth): a dark opening with the net inside and the red crease line under it
    K.sq(g, fixed(0x0e1016), [0, .52, .43], [.86, .26, .06], .4); for (let i = 0; i < 7; i++) put(g, mesh(new T.BoxGeometry(.008, .2, .01), fixed(0xc8ccd8)), [-.36 + i * .12, .52, .44]);
    put(g, mesh(new T.BoxGeometry(1.0, .04, .02), pl(RED)), [0, .34, .45]);
    [-1, 1].forEach(s => put(g, cone(.06, .1, fixed(0xffffff), 6), [s * .3, .62, .46], [Math.PI, 0, 0]));   // the fangs
    K.sq(g, wht, [0, 1.22, .44], [1.1, .52, .04], .4);
    [-1, 1].forEach(s => { put(g, cone(.16, .4, rail, 12), [s * .44, 1.86, .1], [0, 0, -s * .25]); put(g, cone(.09, .24, pl(0xffb6cc), 12), [s * .43, 1.84, .18], [0, 0, -s * .25]);
      K.sq(g, wht, [s * .82, .8, .14], [.24, .62, .3], .4); blob(g, box, [s * .32, .06, .2], [.18, .07, .2]); });
    const surf = flatS(0, 1.24, .465);
    const eyes = face(g, surf, { er: .09, gap: .24, v: .02, mouth: 'none', by: .1, bx: .16 }); brows(g, surf, .24, .18, .32);
    blob(g, fixed(INK), [0, 1.08, .47], [.06, .04, .02]);
    if (R1) { const mk = new T.Group(); [-.12, 0, .12].forEach(x0 => put(mk, mesh(new T.BoxGeometry(.018, .5, .02), fixed(0xc8ccd8, { rough: .3 })), [x0, 0, 0])); [-.12, 0, .12].forEach(y0 => put(mk, mesh(new T.BoxGeometry(.5, .018, .02), fixed(0xc8ccd8, { rough: .3 })), [0, y0, 0]));
      mk.position.set(0, 1.22, .5); mk.scale.set(1.6, .9, 1); g.add(mk); hat(g, 'helmet', [0xeef0f6, L ? 0xffd65a : RED], L, [0, 1.74, .08], .8);
      const st = new T.Group(), sm = pl(0x8a5a38, { rough: .6 }); put(st, mesh(new T.BoxGeometry(.07, 1.3, .07), sm), [0, .65, 0]); K.sq(st, sm, [.2, .02, 0], [.5, .1, .1], .3); put(st, mesh(new T.BoxGeometry(.08, .2, .08), pl(0x2a2d36)), [0, 1.2, 0]); st.position.set(1.15, .05, .3); st.rotation.z = .12; g.add(st); }
    if (R2) { const pd = pl(RED, { rough: .6 }); K.sq(g, pd, [0, .88, .52], [.9, .24, .1], .4); [-1, 1].forEach(s => K.sq(g, pd, [s * .86, .8, .3], [.32, .72, .14], .4)); K.sq(g, pl(0xffffff), [-1.06, .9, .3], [.06, .5, .44], .3); }
    if (L) stars(g, 2.25, 1.45);
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 2.1, 0, 0];
    return alive(g, eyes);
  }

  /* スラップモー (Lv.13–15): the playing surface — a slab of the air table standing up, its face the white surface with the air holes and
     the red centre circle, the rails round it, a bull's horns and nose ring. R the air jets puff and a helmet, SR the rink boards as armour
     with the red stripe, SSR gold */
  function surface(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), rail = lad(tier, BLUE), side = pl(0xdfe6f0, { rough: .4 });
    K.sq(g, side, [0, 1.0, 0], [1.3, 1.7, .4], .15); K.sq(g, rail, [0, 1.0, -.05], [1.44, 1.84, .34], .2);
    const fc = noShadow(mesh(new T.PlaneGeometry(1.2, 1.6), rinkTex('s', true, false))); fc.position.set(0, 1.0, .205); g.add(fc);
    [-1, 1].forEach(s => { put(g, cone(.08, .36, pl(0xfff4dc), 12), [s * .58, 2.0, 0], [0, 0, -s * .6]); blob(g, rail, [s * .82, 1.0, .06], [.12, .26, .14], [0, 0, s * .5]); K.sq(g, side, [s * .34, .1, .1], [.34, .16, .34], .4); });
    K.sq(g, pl(0xf0dcc8), [0, 1.18, .28], [.42, .26, .14], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .09, 1.18, .36], [.03, .03, .01])); put(g, tor(.07, .018, fixed(0xc8ccd8, { rough: .3 })), [0, 1.08, .36]);
    const surf = flatS(0, 1.46, .22);
    const eyes = face(g, surf, { er: .09, gap: .26, v: 0, mouth: 'none', by: .1, bx: .14 }); brows(g, surf, .26, .17, .35);
    if (R1) { [[-.4, 1.95], [.36, 2.05], [0, 2.2]].forEach(([x0, y0]) => puff(g, [x0, y0, .1], .14)); hat(g, 'bandana', [RED], L, [0, 1.95, -.02], .7); }
    if (R2) { const bd = pl(0xffffff, { rough: .5 }); K.sq(g, bd, [0, .42, .3], [1.46, .3, .12], .3); put(g, mesh(new T.BoxGeometry(1.44, .06, .02), pl(RED)), [0, .52, .37]); [-1, 1].forEach(s => K.sq(g, bd, [s * .8, .9, .1], [.14, 1.1, .44], .3));
      const st = new T.Group(), sm = pl(0x8a5a38, { rough: .6 }); put(st, mesh(new T.BoxGeometry(.07, 1.5, .07), sm), [0, .75, 0]); K.sq(st, sm, [.22, .02, 0], [.52, .1, .1], .3); put(st, mesh(new T.BoxGeometry(.08, .22, .08), pl(0x2a2d36)), [0, 1.4, 0]); st.position.set(1.05, .05, .35); st.rotation.z = .12; g.add(st); }
    if (L) { inlay(g, [0, 1.0, .22], .22, 1, false, 8); stars(g, 2.35, 1.4); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, R1 ? 2.35 : 2.1, 0, 0];
    return alive(g, eyes);
  }

  /* エアホッホー (Lv.16–18): the electronic scoreboard — a black box with the glowing red digits, the timer, the owl's tufts and wings,
     the face on the panel above the score. R a referee whistle and a mortarboard, SR loudspeakers and a goal lamp, glasses, SSR gold */
  const scoreTex = gold => K.decal('hk-score' + (gold ? 'g' : ''), 256, 120, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#0a0c12'; x.fillRect(0, 0, W, H);
    x.fillStyle = gold ? '#ffd65a' : '#ff3a3a'; x.shadowColor = x.fillStyle; x.shadowBlur = 12; x.font = '900 78px "Courier New",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('7', W * .22, H * .55); x.fillText('5', W * .78, H * .55);
    x.fillStyle = '#ffd23a'; x.shadowColor = '#ffd23a'; x.font = '900 34px "Courier New",monospace'; x.fillText('0:42', W / 2, H * .55); });
  function board(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), cas = lad(tier, 0x23262e), feath = pl(0xb08a68);
    K.sq(g, cas, [0, 1.0, 0], [1.5, 1.4, .6], .2);
    K.sq(g, fixed(0x101218), [0, 1.42, .3], [1.2, .5, .04], .3);
    const sc = noShadow(mesh(new T.PlaneGeometry(1.24, .58), scoreTex(false))); sc.position.set(0, .78, .305); g.add(sc);
    // the face panel: two round lamps for the eyes' rings
    [-1, 1].forEach(s => put(g, cyl(.17, .17, .02, fixed(0xf6e6cc), 32), [s * .24, 1.44, .32], [Math.PI / 2, 0, 0]));
    put(g, cone(.06, .14, pl(0xf0a030), 4), [0, 1.32, .36], [Math.PI, 0, 0]).scale.z = .5;
    [-1, 1].forEach(s => { put(g, cone(.12, .34, feath, 8), [s * .58, 1.86, -.02], [0, 0, -s * .35]); blob(g, feath, [s * .86, 1.0, .02], [.12, .4, .2], [0, 0, s * .2]);
      put(g, cyl(.04, .04, .3, fixed(0x3a3d48), 8), [s * .4, .15, 0]); blob(g, pl(0xf0a030), [s * .4, .03, .12], [.12, .04, .14]); });
    const eyes = face(g, flatS(0, 1.44, .335), { er: .085, gap: .24, v: 0, mouth: 'none', by: .14, bx: .14 }); if (sp.rank >= .55) brows(g, flatS(0, 1.44, .34), .24, .2, .2);
    if (R1) { hat(g, 'mortar', [0x2a2a38, BLUE], L, [0, 1.72, -.02], .8); const wh = new T.Group(); put(wh, tor(.3, .01, pl(RED)), [0, 0, 0], [Math.PI / 2 - .3, 0, 0]); K.sq(wh, fixed(0xc8ccd8, { rough: .25 }), [-.86, -.4, .3], [.14, .08, .08], .4); wh.position.set(0, 1.0, 0); g.add(wh); }
    if (R2) { [-1, 1].forEach(s => { K.sq(g, fixed(0x3a3d48), [s * .96, 1.5, 0], [.3, .4, .4], .3); put(g, cyl(.12, .12, .02, fixed(0x101218), 24), [s * .96, 1.5, .2], [Math.PI / 2, 0, 0]); });
      put(g, cyl(.12, .14, .2, fixed(RED, { glow: .5, rough: .2 }), 20), [0, 2.32, 0]); [-1, 1].forEach(s => put(g, tor(.17, .02, fixed(L ? 0xffd65a : 0x2a2233)), [s * .24, 1.44, .36])); }
    if (L) stars(g, 2.45, 1.45);
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, R1 ? 2.3 : 2.05, 0, 0];
    return alive(g, eyes);
  }

  /* マンローベア (Lv.19–20, UR): the table hockey game of 1932 Toronto (Munro) — a wooden box of a rink: the bear's face on its front
     board, the ice with its lines on top, rods through the sides with knob handles for arms and little tin players on them, bear's ears
     on the top corners. R a knit hat and the scarf, SR a varsity sweater round the box and a pennant, UR a gold frame, the trophy cup,
     the cape and the stars */
  function munro(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), wood = tier >= 2 ? fixed(0x5a2e16, { rough: .08 }) : pl(0x9a6a40, { rough: tier >= 1 ? .35 : .55 }), fur = pl(0x8a6a50), ice = pl(ICE, { rough: .6 });
    const W = 1.5, H = .9, D = 1.1, y0 = .2;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => blob(g, fur, [a * .52, .1, b * .38], [.17, .1, .17]));
    if (R2) { const sw = pl(0x2a4a8a, { rough: .8 }); K.sq(g, sw, [0, y0 + .32, 0], [W + .1, .5, D + .1], .25); [0, 1].forEach(i => put(g, mesh(new T.BoxGeometry(W + .12, .05, D + .12), pl(0xffffff)), [0, y0 + .18 + i * .14, 0])); }
    K.sq(g, wood, [0, y0 + H / 2, 0], [W, H, D], .18);
    const top = y0 + H; put(g, mesh(new T.BoxGeometry(W - .16, .02, D - .16), ice), [0, top + .005, 0]);
    const tp = noShadow(mesh(new T.PlaneGeometry(D - .18, W - .18), rinkTex('m', false, false))); tp.rotation.set(-Math.PI / 2, 0, Math.PI / 2); tp.position.set(0, top + .02, 0); g.add(tp);
    K.sq(g, wood, [0, top + .06, D / 2 - .04], [W, .14, .1], .3); K.sq(g, wood, [0, top + .06, -D / 2 + .04], [W, .14, .1], .3); [-1, 1].forEach(s => K.sq(g, wood, [s * (W / 2 - .04), top + .06, 0], [.1, .14, D], .3));
    [-1, 1].forEach(s => { K.sq(g, fixed(0x0e1016), [s * (W / 2 - .02), top + .04, 0], [.04, .08, .3], .4); });   // the goals in the end boards
    put(g, cyl(.06, .06, .02, puckM(false), 16), [.1, top + .03, .1]);
    // the rods through the front: knob handles out to the sides like arms, tin players on the ice
    [[-1, .28], [1, -.22]].forEach(([s, z0]) => { put(g, cyl(.025, .025, W + .6, fixed(0xc8ccd8, { rough: .3 }), 8), [0, top - .08, z0], [0, 0, Math.PI / 2]); blob(g, R1 ? pl(RED) : pl(0x5a3a24), [s * (W / 2 + .32), top - .08, z0], [.09, .09, .09]);
      if (R1) [-.35, .35].forEach(x0 => { const pm = pl(s < 0 ? RED : BLUE); const p = new T.Group(); put(p, cyl(.04, .05, .2, pm, 10), [0, .1, 0]); blob(p, pm, [0, .24, 0], .05); put(p, cyl(.008, .008, .16, fixed(0x5a3a24), 4), [.05, .06, 0], [0, 0, -.6]); p.position.set(x0, top + .02, z0); g.add(p); }); });
    [-1, 1].forEach(s => { blob(g, fur, [s * .6, top + .16, -.4], [.16, .16, .1]); blob(g, pl(0xf4e2cc), [s * .6, top + .16, -.33], [.08, .08, .03]); });
    K.sq(g, pl(0xf4e2cc), [0, y0 + .4, D / 2 + .02], [.36, .24, .1], .5); blob(g, fixed(INK), [0, y0 + .46, D / 2 + .08], [.06, .04, .03]);
    const surf = flatS(0, y0 + .66, D / 2 + .005);
    const eyes = face(g, surf, { er: .09, gap: .28, v: 0, mouth: 'none', by: .14, bx: .14 }); brows(g, surf, .28, .17, .25);
    if (R1) { const sc = pl(RED); put(g, tor(.5, .06, sc), [.0, top + .2, -.42], [Math.PI / 2, 0, 0], [1, .5, 1]); }
    if (R2) { const pn = new T.Group(); put(pn, cyl(.015, .015, .9, pl(0x8a5a38), 6), [0, .45, 0]); const f = mesh(new T.ConeGeometry(.14, .56, 3), pl(0x2a4a8a)); f.rotation.z = -Math.PI / 2; f.scale.z = .2; f.position.set(.28, .78, 0); pn.add(f); pn.position.set(W / 2 + .1, top, -.4); g.add(pn); }
    if (L) { const gm = goldM(); [[0, y0 + .02, D / 2 + .01, W, .05], [0, top + .13, D / 2 + .01, W, .05]].forEach(([x0, yy, z0, w, h]) => put(g, mesh(new T.BoxGeometry(w, h, .04), gm), [x0, yy, z0])); }   /* SSR: gold mouldings along the walnut box's own edges */
    if (L) { const cup = new T.Group(), gm = goldM(); put(cup, cyl(.12, .18, .12, gm, 24), [0, .06, 0]); put(cup, cyl(.04, .06, .26, gm, 16), [0, .25, 0]); put(cup, cyl(.26, .1, .3, gm, 24), [0, .52, 0]); [-1, 1].forEach(s => put(cup, tor(.08, .02, gm), [s * .26, .52, 0], [0, 0, Math.PI / 2]));
      cup.position.set(-.3, top + .02, -.2); g.add(cup); stars(g, top + 1.0, 1.55); }
    g.userData.head = [1.4, .9, .1]; g.userData.top = [0, top + (L ? .9 : .5), 0, 0];
    return alive(g, eyes);
  }

  /* フワリンク — the rules' guide: a living air-hockey table — the white surface with air holes on top (puffs of air rising), the rails
     round it, the goals at the ends, the face on the front rail, mallets for hands, a puck at its feet */
  function fuwarink(sp, tier) {
    const g = new T.Group(), rail = pl(BLUE, { rough: .45 }), side = pl(0xdfe6f0, { rough: .4 });
    K.sq(g, side, [0, .62, 0], [1.6, 1.0, 1.2], .3); K.sq(g, rail, [0, 1.16, 0], [1.7, .14, 1.3], .3);
    const tp = noShadow(mesh(new T.PlaneGeometry(1.1, 1.5), rinkTex('g', true, false))); tp.rotation.set(-Math.PI / 2, 0, Math.PI / 2); tp.position.set(0, 1.235, 0); g.add(tp);
    [-1, 1].forEach(s => K.sq(g, fixed(0x0e1016), [s * .8, 1.2, 0], [.06, .08, .34], .4));
    [[-.4, 1.5, -.2], [.3, 1.55, .1], [0, 1.65, -.3]].forEach(p => puff(g, p, .14));
    put(g, cyl(.08, .08, .03, puckM(false), 20), [.2, 1.25, .1]);
    [-1, 1].forEach(s => { const mm = mallet(s < 0 ? RED : 0xffd23a, .2); mm.position.set(s * .98, .7, .34); mm.rotation.x = 1.2; g.add(mm); blob(g, side, [s * .34, .06, .22], [.2, .08, .22]); });
    const surf = flatS(0, .78, .605);
    const eyes = face(g, surf, { er: .1, gap: .28, v: 0, mouth: 'open', mw: .09, my: .22, by: .12, bx: .16 });
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 1.9, 0, 0];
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
  const BODIES = { puck, arcade, striker, goal, surface, board, munro, fuwarink };
  AtlasBoss3D.body('hockey', (sp, tier) => { const b = (BODIES[sp.m.body] || puck)(sp, tier); return b; });
  AtlasBoss3D.guide('fuwarink', 'hockey', { body: 'fuwarink', c: [BLUE, 0xffffff, RED] });
})();
