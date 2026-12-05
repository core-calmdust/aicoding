/* アトラモ（ボス）の体 — コナネ（konane）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：8体（天上のプエオカミは今のまま）がそれぞれコナネの別の要素そのもの —
     モンザラシ＝白い珊瑚の石 / ホヌッピ＝黒い溶岩（玄武岩）の石 / ネネリン＝白黒交互に積んだ石の列 / カマプアア＝盤を彫る玄武岩の岩（シダの神）/
     フラピョン＝盤を広げるラウハラのござ / イオホーク＝石をしまうひょうたんの器（ウメケ）/ カメハメベア＝羽根のマントと石の盤 / ペレ（UR）＝溶岩そのもの。
   ルールの案内役パパモー＝盤（パパムー）そのもの。R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const stars = () => {};   // (2026-12-05 レビュー：頭の後ろのキラキラの弧は実質の光輪なので出さない。格は体の素材で)
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const CORAL = 0xf4f0e6, LAVA = 0x2a2a30, STONE = 0x7a7a80;
  // the material ladder of the stones (2026-12-05 方針：Lv は体の素材の格上げ): N rough white coral / grey basalt → R the same, smoothed by hand
  // → SR the prized stones: polished coral (pale pink, glossy) and volcanic glass (obsidian, black mirror) → SSR/UR pearl and obsidian with gold
  const coralM = (t = 0) => t >= 3 ? M({ color: 0xf6f0fa, roughness: .1, metalness: .3 }) : t >= 2 ? fixed(0xfbe6e2, { rough: .14 }) : t >= 1 ? fixed(0xeed6b8, { rough: .4 }) : pl(CORAL, { rough: .95 }),
    lavaM = (t = 0) => t >= 2 ? fixed(0x0c0a12, { rough: .05 }) : fixed(LAVA, { rough: t >= 1 ? .3 : .55 }),
    stoneM = (t = 0) => t >= 2 ? fixed(0x16131c, { rough: .06 }) : pl(t >= 1 ? 0x6a6a72 : STONE, { rough: t >= 1 ? .5 : .95 });
  // a lei round the neck (flowers in turn), the hat-band version on a head (haku)
  const lei = (g, y, r, cols, L, z = 0) => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; blob(g, L && i % 4 === 0 ? goldM() : pl(cols[i % cols.length]), [Math.sin(a) * r, y + Math.cos(a) * .02, z + Math.cos(a) * r * .9], .07); } };
  const plumeria = (g, p, s = 1) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; blob(g, pl(0xfff8f0), [p[0] + Math.cos(a) * .06 * s, p[1] + Math.sin(a) * .06 * s, p[2]], [.05 * s, .035 * s, .015]); } blob(g, pl(0xffd030), [p[0], p[1], p[2] + .01], .025 * s); };
  // a haku: a full ring of flowers and ferns worn on the head (R), y = the ring's height, r its radius
  const haku = (g, c, y, r, L, k = 1) => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; blob(g, i % 3 === 2 ? pl(0x3a8a4a) : L && i % 3 === 0 ? goldM() : pl([0xff8fb0, 0xffd030, 0xffffff, 0xe8303a][i % 4]), [c[0] + Math.sin(a) * r, y + Math.cos(a * 2) * .015, c[2] + Math.cos(a) * r * k], i % 3 === 2 ? [.07, .03, .05] : .075); } };
  // kapa (tapa) cloth: brown bark cloth with black triangles, as a sash (SR)
  const kapaTex = () => K.decal('kn-kapa', 128, 32, (x, W, H) => { x.fillStyle = '#b8845a'; x.fillRect(0, 0, W, H); x.fillStyle = '#2a1a10'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 16, H); x.lineTo(i * 16 + 8, H * .45); x.lineTo(i * 16 + 16, H); x.fill(); } x.fillRect(0, 2, W, 3); });
  const kapaM = () => M({ map: kapaTex().map, roughness: .95 });
  // SSR/UR treasure work on the body itself: a gold inlay ring set with pearls (mother-of-pearl) and gems; p its centre, r its radius,
  // k the depth/width ratio (an oval ring), flat = lying round a waist (default) or standing (false)
  const inlay = (g, p, r, k = 1, flat = true, n = 10) => { const gr = new T.Group(), nacre = fixed(0xf2eefa, { rough: .12 }); put(gr, tor(r, .035, goldM()), [0, 0, 0]);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; blob(gr, i % 2 ? gemM([0xff3d6e, 0x46c8a0, 0x4a8aff][(i >> 1) % 3]) : nacre, [Math.cos(a) * r, Math.sin(a) * r, .02], i % 2 ? .055 : .045); }
    gr.scale.set(1, k, 1); if (flat) gr.rotation.x = Math.PI / 2; gr.position.set(...p); g.add(gr); return gr; };
  const goldBar = (g, p, sz) => put(g, mesh(new T.BoxGeometry(...sz), goldM()), p);
  // pits (shallow dark dents) on a flat surface, with stones in some
  const pits = (g, x0, z0, y, n, s, fill, t = 0) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i - (n - 1) / 2) * s, z = z0 + (j - (n - 1) / 2) * s; put(g, cyl(s * .32, s * .26, .03, fixed(0x4a4a50), 12), [x, y, z]);
    if (fill && fill(i, j)) blob(g, (i + j) % 2 ? lavaM(t) : coralM(t), [x, y + .04, z], [s * .3, s * .2, s * .3]); } };

  /* モンザラシ (Lv.1–3): a white coral stone — the body a porous pebble of coral (the white pieces of the game), the monk seal's whiskers,
     flippers and tail. R a plumeria behind the ear, SR a lei of flowers, SSR gold */
  function coral(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), cm = coralM(tier);
    const hc = V3(0, .9, 0), HR = [.86, .76, .7]; blob(g, cm, [hc.x, hc.y, hc.z], HR);
    for (let i = 0; i < 40; i++) { const y = 1 - 2 * (i + .5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.4, n = V3(Math.cos(a) * r, y, Math.sin(a) * r); if (n.z < -.2 || (n.z > .5 && Math.abs(n.x) < .5 && n.y > -.5 && n.y < .45)) continue;
      const p = V3(n.x * HR[0], n.y * HR[1], n.z * HR[2]).add(hc); const d = blob(g, L ? goldM() : fixed(tier >= 1 ? 0x9a7a5a : 0xd8d0c0), [p.x, p.y, p.z], tier >= 1 ? [.055, .055, .02] : [.04, .04, .015]);   /* R: the pores carved out and stained; SSR: set with gold */ d.lookAt(p.clone().add(n)); }
    [-1, 1].forEach(s => { blob(g, pl(0x9aa0aa), [s * .82, .5, .2], [.12, .26, .1], [0, 0, s * .8]); [0, 1].forEach(i => put(g, cyl(.006, .006, .3, fixed(0x9aa0b0), 4), [s * .3, .8 - i * .05, .66], [0, 0, Math.PI / 2 + s * (i ? -.12 : .12)])); });
    blob(g, pl(0x9aa0aa), [0, .2, -.7], [.3, .06, .2]); blob(g, fixed(INK), [0, .8, .7], [.06, .045, .03]);
    const eyes = face(g, ell(hc, HR), { er: .085, gap: .26, v: .12, mouth: 'w', mw: .06, my: .26, by: .1, bx: .14 });
    if (R1) { haku(g, [0, 0, 0], 1.58, .42, L, .9); plumeria(g, [.42, 1.42, .52], 1.6); }
    if (R2) { lei(g, .3, .62, [0xff8fb0, 0xffffff, 0xffd030], L, .12); for (let i = 0; i < 9; i++) { const a = -1.1 + i * .275; put(g, cone(.05, .14, fixed(0xf4e6d8, { rough: .2 }), 8), [Math.sin(a) * .66, .22, Math.cos(a) * .56 + .1], [Math.PI / 2, 0, -a]); } }   // SR: a lei of pūpū shells
    if (L) { inlay(g, [0, .5, .02], .8, .82); [-.22, 0, .22].forEach((x0, i) => blob(g, i === 1 ? gemM(0x4a8aff) : fixed(0xf2eefa, { rough: .12 }), [x0, 1.62, .1], .07)); stars(g, 1.9, 1.3); }
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 1.75, 0, 0];
    return alive(g, eyes);
  }

  /* ホヌッピ (Lv.4–6): a black lava stone — the shell IS a smooth black basalt pebble (the black pieces), the green sea turtle's head and
     flippers. R a plumeria, SR a shell lei and a little backpack of tapa, SSR gold */
  function lava(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), lm = lavaM(tier), sk = pl(0x9ad0a0);
    blob(g, lm, [0, .62, -.1], [.9, .46, .8]); blob(g, fixed(0xffffff, { rough: .1, glow: .2 }), [-.3, .96, .1], [.18, .06, .1], [0, 0, .3]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => blob(g, sk, [a * .78, .22, b * .5 - .1], [.26, .08, .16], [0, b * a * .4, 0]));
    blob(g, sk, [0, .48, .7], [.18, .16, .22]); const hc = V3(0, .9, .82), HR = [.38, .34, .34]; blob(g, sk, [hc.x, hc.y, hc.z], HR);
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .15, v: .04, mouth: 'smile', mw: .06, my: .15, by: .08, bx: .11 });
    if (R1) { haku(g, [0, 0, .8], 1.2, .3, L); plumeria(g, [.22, 1.24, 1.0], 1.5); }
    if (R2) { lei(g, .62, .3, [0xfff4dc, 0xf0c8a0, 0x3aa0c0], L, .7); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(g, coralM(tier), [Math.sin(a) * .5, 1.02, -.1 + Math.cos(a) * .44], [.09, .04, .09]); } }   // SR: polished coral studs set in the obsidian shell
    if (L) { inlay(g, [0, .62, -.1], .9, .88, true, 14); [[-.3, .3], [.25, -.2], [.1, .45]].forEach(([x0, z0]) => blob(g, fixed(0xf2eefa, { rough: .12 }), [x0, 1.06, z0 - .1], [.12, .03, .1])); stars(g, 1.7, 1.3); }
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 1.5, .5, 0];
    return alive(g, eyes);
  }

  /* ネネリン (Lv.7–9): the stones in their checkered rows — a column of white and black stones stacked in turn (as they fill the board),
     the nēnē goose's neck and head rising from the top, its wings at the sides. R a flower crown, SR a feather lei and a tapa sash, SSR gold */
  function column(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    for (let i = 0; i < 5; i++) blob(g, i % 2 ? lavaM(tier) : coralM(tier), [0, .2 + i * .3, 0], [.56 - i * .03, .17, .5 - i * .03]);
    [-1, 1].forEach(s => blob(g, pl(0xc8b8a0), [s * .56, .8, -.06], [.1, .32, .22], [0, 0, s * .3]));
    const cv = new T.CatmullRomCurve3([V3(0, 1.4, -.05), V3(0, 1.65, .05), V3(0, 1.85, .0)]); g.add(mesh(new T.TubeGeometry(cv, 12, .12, 12, false), pl(0x2a2a38)));
    const hc = V3(0, 2.02, .04), HR = [.3, .28, .28]; blob(g, pl(0x2a2a38), [hc.x, hc.y, hc.z], HR); blob(g, pl(0xd8c8a0), [0, 1.92, .2], [.16, .1, .1]);
    put(g, cone(.06, .16, pl(0x2a2a38), 10), [0, 1.98, .34], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => blob(g, pl(0x2a2a38), [s * .22, .03, .18], [.12, .04, .16]));
    const eyes = face(g, ell(hc, HR), { er: .065, gap: .12, v: .05, mouth: 'none', by: .06, bx: .09 });
    if (R1) { haku(g, [0, 0, .04], 2.24, .3, L); lei(g, 1.4, .3, [0xffd030, 0xff8fb0, 0xffffff], L); }
    if (R2) { [-1, 1].forEach(s => blob(g, pl(0xffd030), [s * .62, .9, .02], [.08, .3, .2], [0, 0, s * .3])); }
    if (L) { [.35, .65, .95, 1.25].forEach((y, i) => inlay(g, [0, y, 0], .55 - i * .03, .9, true, 8)); stars(g, 2.4, 1.2); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 2.4, 0, 0];
    return alive(g, eyes);
  }

  /* カマプアア (Lv.10–12): the basalt boulder the boards are carved from — a rough grey rock with pits being chiselled on its top, the pig
     demigod's snout, ears and tusks, ferns sprouting (his plant). R the stone adze (koʻi) for carving, SR a cape of fern leaves, SSR gold */
  function boulder(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), sm = stoneM(tier), fern = pl(0x3a8a4a);
    if (R2) for (let i = 0; i < 13; i++) { const a = -1.8 + i * .3; blob(g, fern, [Math.sin(a) * 1.0, 1.0, -.2 - Math.cos(a) * .3], [.09, .62, .04], [-.3, a, 0]); }
    K.sq(g, sm, [0, .8, 0], [1.5, 1.4, 1.2], .6);
    for (let i = 0; i < 9; i++) { const a = i * 2.1, p = [Math.cos(a) * .6, .5 + (i % 3) * .3, .5 + Math.sin(a) * .05]; blob(g, fixed(0x5a5a60, { rough: 1 }), p, [.06, .05, .02]); }
    pits(g, 0, 0, 1.5, 3, .3, (i, j) => (i + j) % 3 === 0);
    K.sq(g, pl(0x9a7a7a), [0, .82, .6], [.42, .3, .16], .5); [-1, 1].forEach(s => { blob(g, fixed(INK), [s * .08, .84, .69], [.03, .04, .01]); put(g, cone(.035, .12, fixed(0xfff8ea), 8), [s * .2, .7, .62], [0, 0, s * .2]);
      put(g, cone(.14, .28, sm, 4), [s * .5, 1.56, .2], [0, Math.PI / 4, -s * .4]); blob(g, sm, [s * .3, .06, .3], [.2, .08, .22]); blob(g, sm, [s * .82, .8, .1], [.12, .24, .12], [0, 0, s * .5]); });
    [[-.5, 1.48, -.3, .3], [.55, 1.45, -.2, -.3]].forEach(([x0, y0, z0, r]) => { for (let k = 0; k < 4; k++) blob(g, fern, [x0 + Math.sin(k + r) * .1, y0 + .14 + k * .04, z0], [.04, .2, .02], [0, k, r + k * .3]); });
    const surf = flatS(0, 1.1, .605);
    const eyes = face(g, surf, { er: .085, gap: .26, v: 0, mouth: 'none', by: .14, bx: .14 }); brows(g, surf, .26, .16, .35);
    if (R1) { const ad = new T.Group(); put(ad, cyl(.05, .05, 1.0, pl(0x8a5a38), 8), [0, 0, 0]); K.sq(ad, fixed(0x3a3a40, { rough: .6 }), [.16, .48, 0], [.42, .16, .14], .4); ad.position.set(-1.05, .9, .3); ad.rotation.z = .4; g.add(ad); haku(g, [0, 0, .05], 1.62, .5, L, .8); }
    if (R2) { for (let i = 0; i < 9; i++) { const a = -.9 + i * .225; blob(g, fern, [Math.sin(a) * .88, .2, Math.cos(a) * .7], [.07, .26, .03], [0, -a, 0]); } }
    if (L) { inlay(g, [0, .32, 0], .8, .82, true, 16); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 3) blob(g, gemM([0xff3d6e, 0x46c8a0, 0x4a8aff][(i + j) % 3]), [(i - 1) * .3, 1.55, (j - 1) * .3], .07); stars(g, 2.1, 1.45); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 1.9, 0, 0];
    return alive(g, eyes);
  }

  /* フラピョン (Lv.13–15): the lauhala mat the board is set on — the body a rolled mat of woven pandanus standing up (the weave on it), the
     rabbit's long ears, the hula. R a haku flower crown, SR a ti-leaf skirt and anklets, SSR gold */
  const weaveTex = gold => K.decal('kn-weave' + (gold ? 'g' : ''), 128, 128, (x, W) => { x.clearRect(0, 0, W, W); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? (gold ? '#ffd65a' : '#d8b878') : (gold ? '#e8b830' : '#c09a5a'); x.fillRect(i * 16, j * 16, 16, 16); x.strokeStyle = 'rgba(80,50,20,.4)'; x.strokeRect(i * 16, j * 16, 16, 16); } });
  function mat(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group();
    // SR: a makaloa mat of Niʻihau (the finest, fine sedge with red woven patterns) instead of the everyday lauhala
    const mk = tier >= 2 ? K.decal('kn-makaloa' + (L ? 'g' : ''), 128, 128, (x, W) => { x.fillStyle = '#efe2c0'; x.fillRect(0, 0, W, W); x.strokeStyle = 'rgba(120,90,40,.25)'; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(0, i * 8); x.lineTo(W, i * 8); x.stroke(); } x.fillStyle = '#b8202e'; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const y0 = 16 + r * 40; x.beginPath(); x.moveTo(i * 32, y0 + 14); x.lineTo(i * 32 + 16, y0); x.lineTo(i * 32 + 32, y0 + 14); x.closePath(); x.fill(); if (L) { x.strokeStyle = '#e8b030'; x.lineWidth = 3; x.stroke(); } } if (L) { x.fillStyle = '#e8b030'; [4, 124].forEach(y => x.fillRect(0, y - 2, W, 4)); } }) : tier >= 1 ? K.decal('kn-weave-r', 128, 128, (x, W) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? '#b88a48' : '#9a6c30'; x.fillRect(i * 8, j * 8, 8, 8); } x.strokeStyle = '#5a3a18'; x.lineWidth = 3; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, 16 + k * 32); x.lineTo(W, 16 + k * 32); x.stroke(); } }) : weaveTex(false);   /* R: a finer plait, darker, with plaited bands; SSR: the makaloa's red outlined in gold thread */
    const rm = M({ map: (() => { const t = mk.map; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(tier >= 2 ? 2 : 4, tier >= 2 ? 2 : 3); return t; })(), roughness: tier >= 2 ? .5 : .9 });
    // the mat hangs open as a flat woven sheet (the body), rolled up at the top like a scroll — its rolled ends show the spiral
    put(g, mesh(new T.BoxGeometry(1.3, 1.36, .07), rm), [0, .92, 0]); put(g, mesh(new T.BoxGeometry(1.36, .05, .09), pl(0xa8803a)), [0, .25, 0]);
    put(g, cyl(.2, .2, 1.44, rm, 28), [0, 1.66, 0], [0, 0, Math.PI / 2]); [-1, 1].forEach(s => { put(g, cyl(.2, .2, .01, pl(0xb89058), 28), [s * .725, 1.66, 0], [0, 0, Math.PI / 2]); for (let k = 0; k < 3; k++) put(g, tor(.05 + k * .05, .012, pl(0x8a6028)), [s * .73, 1.66, 0], [0, Math.PI / 2, 0]); });
    [-1, 1].forEach(s => { blob(g, pl(0xfaf2ea), [s * .2, 2.1, -.02], [.1, .32, .08], [0, 0, -s * .15]); blob(g, pl(0xffb6cc), [s * .2, 2.1, .04], [.05, .24, .03], [0, 0, -s * .15]);
      blob(g, pl(0xfaf2ea), [s * .64, 1.0, .1], [.1, .24, .1], [0, 0, s * .7]); blob(g, pl(0xfaf2ea), [s * .24, .08, .16], [.16, .08, .18]); });
    { const fm = M({ map: (() => { const t = weaveTex(false).map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); return t; })(), roughness: .9 }); put(g, mesh(new T.BoxGeometry(1.5, .04, 1.0), fm), [0, .03, .9]); put(g, mesh(new T.BoxGeometry(1.5, .05, .05), pl(0xa8803a)), [0, .04, 1.4]); }   // the mat unrolled on the ground
    K.sq(g, pl(0xfaf2ea), [0, 1.12, .06], [.6, .44, .08], .5);
    const surf = flatS(0, 1.16, .105);
    const eyes = face(g, surf, { er: .08, gap: .17, v: 0, mouth: 'w', mw: .05, my: .14, by: .1, bx: .12 });
    if (R1) { for (let i = 0; i < 10; i++) { const a = -1.4 + i * .31; blob(g, pl([0xff8fb0, 0xffd030, 0xffffff, 0xd8283c][i % 4]), [Math.sin(a) * .6, 1.86, Math.cos(a) * .2], .1); } plumeria(g, [.5, 1.5, .1], 2.2); plumeria(g, [-.5, .5, .1], 1.8); }
    if (L) { goldBar(g, [0, 1.5, .05], [1.34, .09, .08]); goldBar(g, [0, .3, .05], [1.34, .09, .08]); [-.45, 0, .45].forEach(x0 => put(g, tor(.21, .035, goldM()), [x0, 1.66, 0], [0, Math.PI / 2, 0])); [[-.6, 1.45], [.6, 1.45], [-.6, .35], [.6, .35]].forEach(([x0, y0], i) => blob(g, gemM([0xff3d6e, 0x46c8a0][i % 2]), [x0, y0, .1], .07)); [-1, 1].forEach(s => { goldBar(g, [s * .66, .92, .05], [.08, 1.36, .08]); put(g, cyl(.2, .2, .02, goldM(), 28), [s * .735, 1.66, 0], [0, 0, Math.PI / 2]); blob(g, gemM(0xff3d6e), [s * .75, 1.66, 0], .06); }); stars(g, 2.4, 1.2); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 2.3, 0, 0];
    return alive(g, eyes);
  }

  /* イオホーク (Lv.16–18): the calabash bowl (ʻumeke) the stones are kept in — a polished wooden bowl full to the brim with white and black
     stones, the ʻio hawk's eyes and hooked beak on its side, wings. R a feather helmet crest, SR a feathered cape, SSR gold */
  function bowl(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), wd = tier >= 2 ? fixed(0xa8582a, { rough: .08 }) : pl(0x7a4a24, { rough: tier >= 1 ? .3 : .55 });   // N/R kou wood, SR polished koa
    blob(g, wd, [0, .74, 0], [.82, .68, .78]); put(g, cyl(.66, .66, .06, wd, 40), [0, 1.3, 0]);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 14) * .55; blob(g, i % 2 ? lavaM(tier) : coralM(tier), [Math.cos(a) * r, 1.34 + (1 - r) * .12, Math.sin(a) * r], [.12, .08, .12]); }
    [-1, 1].forEach(s => { blob(g, pl(0x6a5a4a), [s * .86, .8, 0], [.1, .34, .26], [0, 0, s * .25]); blob(g, pl(0xffc040), [s * .26, .08, .24], [.12, .05, .16]); });
    put(g, cone(.1, .26, pl(0xffc040), 12), [0, .82, .86], [Math.PI / 2 + .5, 0, 0]);
    const surf = ell(V3(0, .74, 0), [.82, .68, .78]);
    const eyes = face(g, surf, { er: .085, gap: .26, v: .22, mouth: 'none', by: .12, bx: .14 }); brows(g, surf, .26, .4, .4);
    if (R1) { put(g, mesh(new T.BoxGeometry(.12, .5, .7), pl(0xffd030)), [0, 1.72, -.1]); for (let i = 0; i < 7; i++) blob(g, pl(0xd8283c), [0, 1.52 + Math.sin(i / 6 * Math.PI) * .32, .26 - i * .12], [.07, .1, .06]); }
    if (L) { inlay(g, [0, 1.3, 0], .68, 1, true, 16); inlay(g, [0, .5, 0], .78, 1, true, 12); stars(g, 2.1, 1.3); }
    g.userData.head = [1.2, .8, .1]; g.userData.top = [0, R1 ? 2.0 : 1.7, 0, 0];
    return alive(g, eyes);
  }

  /* カメハメベア (Lv.19–21): the king who united the islands — the body IS his ʻahuʻula feather cloak (red and yellow, the crescent pattern),
     the bear's head on top, a papamū board held at his side. R the crested mahiole helmet, SR the cloak's full length and a lei niho palaoa,
     SSR gold */
  function cloak(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), red = pl(0xd8283c, { rough: .85 }), yel = L ? fixed(0xf4eefa, { rough: .1 }) : pl(0xffd030, { rough: .85 }), fur = pl(0x8a6a50);
    // the ʻahuʻula: rows of small scalloped feathers (red, the yellow crescents of ʻōʻō feathers)
    const Y2 = tier >= 2, fTex = K.decal('kn-ahu' + (L ? 'l' : Y2 ? 'y' : ''), 256, 256, (x, W) => { x.fillStyle = L ? '#7a0a1c' : '#c81f32'; x.fillRect(0, 0, W, W); for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) { const u = i * 16 + (j % 2) * 8, v = j * 18; x.fillStyle = L ? (j % 2 ? '#9a1028' : '#6a0818') : j % 2 ? '#d8283c' : '#b81a2c'; x.beginPath(); x.arc(u + 8, v + 10, 9, 0, Math.PI); x.fill(); x.strokeStyle = 'rgba(80,0,10,.35)'; x.lineWidth = 1; x.stroke(); }
      x.strokeStyle = L ? '#f4eefa' : '#ffd030'; x.lineWidth = Y2 ? 30 : 16; [[.25, .55], [.75, .55]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx * W, cy * W, W * .16, Math.PI * .1, Math.PI * .9); x.stroke(); }); if (Y2) { x.fillStyle = L ? '#f4eefa' : '#ffd030'; x.fillRect(0, 0, W, W * .14); x.fillRect(0, W * .86, W, W * .14); } if (L) { x.fillStyle = '#c8a040'; for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(i * 8 + 4, W * .14 + 4, 3.5, 0, 7); x.fill(); x.beginPath(); x.arc(i * 8 + 4, W * .86 - 4, 3.5, 0, 7); x.fill(); } } });   /* SSR: the deepest crimson, the yellow bands edged with pearls */   // SR: the royal cloak with far more yellow ʻōʻō feathers (the rarest)
    put(g, cone(.8, 1.4, M({ map: fTex.map, roughness: L ? .35 : .9 }), 40), [0, .72, 0]); for (let i = 0; i < 3; i++) put(g, tor(.3 + i * .16, .04, yel, Math.PI), [0, .3 + i * .28, .1], [0, 0, Math.PI]);
    put(g, mesh(new T.BoxGeometry(.1, 1.2, .02), yel), [0, .66, .5], [-.3, 0, 0]);
    if (R2) put(g, cone(.96, .2, red, 40), [0, .06, 0]);
    const hc = V3(0, 1.62, .04), HR = [.46, .42, .42]; blob(g, fur, [hc.x, hc.y, hc.z], HR); blob(g, pl(0xf4e2cc), [0, 1.5, .34], [.2, .14, .1]); blob(g, fixed(INK), [0, 1.54, .42], [.05, .035, .02]);
    [-1, 1].forEach(s => { blob(g, fur, [s * .38, 1.98, -.02], [.13, .13, .08]); blob(g, fur, [s * .2, .06, .3], [.16, .08, .18]); });
    const pb = new T.Group(); K.sq(pb, stoneM(), [0, 0, 0], [.7, .12, .6], .4); pits(pb, 0, 0, .07, 4, .14, (i, j) => true, tier); pb.position.set(-.78, .62, .5); pb.rotation.set(1.25, .35, .15); pb.scale.setScalar(1.35); g.add(pb);
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .17, v: .08, mouth: 'none', by: .1, bx: .12 }); brows(g, ell(hc, HR), .17, .24, .3);
    if (R1) { blob(g, yel, [0, 1.86, -.02], [.5, .3, .48]); put(g, mesh(new T.BoxGeometry(.16, .4, .86), red), [0, 2.14, -.02]); }
    if (R2) { put(g, tor(.3, .03, fixed(0x2a2a30)), [0, 1.18, .02], [Math.PI / 2 - .2, 0, 0]); put(g, tor(.1, .045, fixed(0xfffaf0), Math.PI), [0, 1.02, .34], [0, 0, Math.PI]);
      put(g, cyl(.035, .035, 2.2, pl(0x6a4a30), 8), [.95, 1.1, .1]); put(g, cyl(.2, .2, .7, pl(0xffd030, { rough: .9 }), 16), [.95, 2.25, .1]); put(g, cyl(.21, .21, .14, red, 16), [.95, 2.0, .1]); }   // the kāhili (the royal feather standard)
    if (L) { [[-.3, .55], [.3, .55], [-.18, .9], [.18, .9], [0, .3]].forEach(([x0, y0], i) => blob(g, i === 4 ? gemM(0xff3d6e) : (i % 2 ? gemM(0x46c8a0) : fixed(0xf2eefa, { rough: .12 })), [x0, y0, (1.4 - y0) * .57 + .06 - Math.abs(x0) * .3], .06)); stars(g, 2.4, 1.4); }
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, R1 ? 2.25 : 2.05, 0, 0];
    return alive(g, eyes);
  }

  /* ペレ (Lv.22–23, UR): the goddess of the volcano — her body IS lava: a dome of black crust split by glowing orange cracks, a pāhoehoe
     ropy skirt flowing, steam, the hair of fire. R a lei of ʻōhiʻa lehua (her flower), SR the fountain of fire behind, UR gold, stars */
  function molten(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), crust = L ? M({ color: 0x2a1842, roughness: .06, metalness: .45 }) : tier >= 2 ? fixed(0x100c14, { rough: .05 }) : fixed(0x3a2420, { rough: tier >= 1 ? .5 : .75 });   // N/R basalt crust, SR/UR obsidian
    const glow = c => { const m = fixed(c, { glow: .8, rough: .4 }); if (m.emissive) m.emissive.set(c); m.emissiveIntensity = .8; return m; };
    const og = L ? gemM(0xe8104a) : pl(0xff4a10, { rough: .4, glow: .3 }), yg = L ? fixed(0xeaf4ff, { rough: .04 }) : pl(0xffa020, { rough: .4, glow: .35 });   // UR: her fire turns to ruby and amber crystal
    for (let i = 0; i < 5; i++) put(g, tor(.6 - i * .08, .1, i % 2 ? crust : og), [0, .12 + i * .1, 0], [Math.PI / 2, 0, 0]);   /* UR: the ropes of the skirt alternate gold and crystal */   // the ropy pāhoehoe skirt
    blob(g, crust, [0, 1.0, 0], [.72, .7, .66]);
    { const es = ell(V3(0, 1.0, 0), [.72, .7, .66]); [[-.6, .3], [-.5, -.1], [-.62, -.35], [.58, .25], [.6, -.2], [.4, -.45], [-.3, .5], [.3, .52], [-.2, -.55], [.15, -.6]].forEach(([u, v], k) => { const q = es(u, v); const c = blob(g, k % 2 ? og : yg, [q.p.x, q.p.y, q.p.z], R1 ? [.06, .22, .03] : [.03, .14, .02]); c.lookAt(q.p.x + q.n.x, q.p.y + q.n.y, q.p.z + q.n.z); c.rotateZ(k * .7); }); }
    if (R2) { for (let i = 0; i < 9; i++) { const a = -1.3 + i * .325; put(g, cone(.16, 1.3 - Math.abs(a) * .35, i % 2 ? og : yg, 10), [Math.sin(a) * .9, 1.6, -.45], [0, 0, -a * .7]); } [-.35, .1, .4].forEach((x, k) => blob(g, k % 2 ? yg : og, [x, .55, .62], [.07, .3, .04], [0, 0, x * .3])); }
    for (let i = 0; i < 8; i++) { const a = -1.4 + i * .4; put(g, cone(.14, .56, i % 2 ? og : yg, 10), [Math.sin(a) * .5, 1.7, Math.cos(a) * .3 - .1], [0, 0, -a * .6]); }   // the hair of fire
    const hc = V3(0, 1.08, .52), HR = [.5, .46, .32]; blob(g, pl(0xe8a080), [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => blob(g, crust, [s * .76, .9, .1], [.12, .26, .12], [0, 0, s * .5]));
    const eyes = face(g, ell(hc, HR), { er: .09, gap: .19, v: .04, mouth: 'smile', mw: .07, my: .17, by: .11, bx: .14 }); brows(g, ell(hc, HR), .19, .2, .3);
    if (R1) { lei(g, .74, .5, [0xe8303a, 0xd8283c, 0x3a8a4a], L, .4); for (let i = 0; i < 12; i++) { const a = -1.2 + i * .22; blob(g, pl(i % 3 === 2 ? 0x3a8a4a : 0xe8303a), [Math.sin(a) * .48, 1.5 + Math.cos(a) * .05, .42 + Math.cos(a) * .1], [.08, .08, .06]); } }   // R: the ʻōhiʻa lei and a lehua haku on her brow
    if (L) stars(g, 2.4, 1.45);
    g.userData.head = [1.1, .8, .1]; g.userData.top = [0, 2.2, 0, 0];
    return alive(g, eyes);
  }

  /* パパモー — the rules' guide: the board (papamū) itself — a slab of grey stone with rows of pits, white coral and black lava stones in
     the checkered start, a cow's horns and ears (the "mū"), the face on the slab's front edge */
  function papamu(sp, tier) {
    const g = new T.Group(), sm = stoneM();
    K.sq(g, sm, [0, .5, 0], [1.7, .7, 1.5], .35);
    pits(g, 0, 0, .87, 6, .22, (i, j) => !(i === 2 && j === 3) && !(i === 3 && j === 3));
    [-1, 1].forEach(s => { put(g, cone(.08, .3, pl(0xfff4dc), 10), [s * .6, 1.02, -.5], [0, 0, -s * .5]); blob(g, sm, [s * .9, .72, -.4], [.16, .08, .1], [0, 0, s * .4]); blob(g, sm, [s * .5, .1, .4], [.2, .1, .22]); });
    K.sq(g, pl(0xf0d8d0), [0, .4, .74], [.5, .22, .08], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .1, .42, .79], [.03, .03, .01]));
    const eyes = face(g, flatS(0, .66, .755), { er: .09, gap: .36, v: 0, mouth: 'none', by: .12, bx: .16 });
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 1.3, 0, 0];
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
  const BODIES = { coral, lava, column, boulder, mat, bowl, cloak, molten, papamu };
  AtlasBoss3D.body('konane', (sp, tier) => (BODIES[sp.m.body] || coral)(sp, tier));
  AtlasBoss3D.guide('papamoo', 'konane', { body: 'papamu', c: [STONE, CORAL, LAVA] });
})();
