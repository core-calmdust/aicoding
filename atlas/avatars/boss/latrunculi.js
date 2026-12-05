/* アトラモ（ボス）の体 — ルドゥス・ラトルンクロルム（latrunculi）。2026-12-05 ゴルフ水準に作り直し（手順 claude/atlamo-howto.md、表は claude/latrunculi-spec.md「アトラモ」）。
   7体の体はどれもこのゲームの道具・記録そのもの：
     bone    ロマメェ（Lv.1–3）     骨の駒（旋盤で削ったV溝の円盤を3枚重ね、裏にVI）、羊の巻き毛と耳。R 羊飼いのフェルト帽、SR トガの肩帯
     glass   ガラスニャン（Lv.4–6） ローマガラスのドーム形の駒（虹色の風化）、猫の耳としっぽ。R 吹きガラスの竿、SR 首飾り
     helm    ヨウヘイツネ（Lv.7–9） 兜の駒（大理石の兜と台座＝「兵士の遊び」の傭兵）、狐の耳としっぽ。R グラディウス、SR 赤いマント
     tablet  ウァロホー（Lv.10–12） 蝋板（二つ折りのタブラ・ケラタ、いちばん古い記録を書いた学者）、フクロウの羽角。R 尖筆、SR 白いトガ
     scroll  シジンチュン（Lv.13–15）詩のパピルスの巻物（オウィディウスが詠んだ）、鳥の羽としっぽ。R 月桂冠、SR 竪琴
     scutum  レギオガミ（Lv.16–18） 軍団の盾（赤い湾曲した盾に8×8の盤と鷲）、狼の耳としっぽ。R 兜の羽飾り、SR マントと投げ槍
     slab    ピソオン（Lv.19–20, UR）掘り出された石の盤（8×8の刻線、欠けた縁）、たてがみは兜の駒の輪（『ピソ頌』の名手）。R 月桂冠、SR 紫のマント、UR 金
   案内役 tabula（タブラッコ）：生きたポンペイの赤い盤（低い台、上に8×8の格子と駒）。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, PROPS, capeOn } = AtlasBoss3D.kit;
  const brows = (g, surf, gap, v) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const hat = (g, kind, hc, L, p, s = .8, rx = -.08, rz = 0) => { const hg = new T.Group(); HATS[kind](hg, hc, L); hg.scale.setScalar(s); hg.position.set(...p); hg.rotation.set(rx, 0, rz); g.add(hg); return hg; };
  const flatF = (x, y, z) => (u, v) => ({ p: V3(x + u, y + v, z), n: V3(0, 0, 1) });
  const cylS = (cy, r) => (u, v) => { const a = Math.asin(Math.max(-1, Math.min(1, u / r))); return { p: V3(Math.sin(a) * r, cy + v, Math.cos(a) * r), n: V3(Math.sin(a), 0, Math.cos(a)) }; };
  // an 8×8 grid (the board's lines) drawn on a decal: col = the line colour, bg = the field (null: transparent)
  const grid = (key, col, bg, cracks) => K.decal('ltb-' + key, 256, 256, (x, W) => { x.clearRect(0, 0, W, W); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, W); }
    x.strokeStyle = col; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { const p = 8 + i * (W - 16) / 8; x.beginPath(); x.moveTo(p, 8); x.lineTo(p, W - 8); x.stroke(); x.beginPath(); x.moveTo(8, p); x.lineTo(W - 8, p); x.stroke(); }
    if (cracks) { x.strokeStyle = 'rgba(60,50,40,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * .1, W * .9); x.lineTo(W * .35, W * .62); x.lineTo(W * .3, W * .4); x.moveTo(W * .8, W * .05); x.lineTo(W * .7, W * .3); x.stroke(); } });
  // the helmet counter (the game's default piece): a Roman helmet with crest and cheek guards, on a stand and plinth (h tall)
  const helmPiece = (m, crest, h = .5) => { const g = new T.Group(), s = h / .5;
    put(g, cyl(.16 * s, .18 * s, .06 * s, m, 20), [0, .03 * s, 0]); put(g, cyl(.06 * s, .09 * s, .12 * s, m, 16), [0, .12 * s, 0]);
    blob(g, m, [0, .3 * s, 0], [.15 * s, .14 * s, .16 * s]); put(g, tor(.15 * s, .02 * s, m), [0, .24 * s, 0], [Math.PI / 2, 0, 0]);
    blob(g, crest || m, [0, .45 * s, -.01 * s], [.03 * s, .07 * s, .14 * s]); return g; };
  // ゲーム専用の帽子：フェルトの羊飼い帽（ピレウス）
  HATS.ltpileus = (g, c, L) => { const m = L ? goldM() : pl(c[0] || 0xc8a070, { rough: .9 }); blob(g, m, [0, .2, -.02], [.4, .44, .4]); put(g, tor(.42, .05, m), [0, .02, 0], [Math.PI / 2, 0, 0]); };

  function body(sp, tier) {
    const m = sp.m, k = m.body, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
    let eyes, head = [1.3, .8, .1], top = [0, 2.2, 0, 0], held = null;
    const crimson = 0x8a2f72;
    if (k === 'bone') {
      // ロマメェ: a turned bone counter — three discs with V grooves stacked, the face on the round front of the top one; sheep's curls and ears
      const B = L ? goldM() : fixed(0xf2e8d2, { rough: .55 }), G = fixed(0xb8a888, { rough: .7 });
      [[.24, .5], [.7, .48], [1.16, .52]].forEach(([y, r], i) => { put(g, cyl(r, r * 1.02, .4, B, 40), [0, y, 0]); [-.12, .12].forEach(d => put(g, tor(r + .005, .022, G), [0, y + d, 0], [Math.PI / 2, 0, 0])); });
      const cy = 1.66, r = .58; blob(g, B, [0, cy, 0], [r, r * .8, r * .9]);
      const wool = pl(0xfffaf2, { rough: .95 }); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; blob(g, wool, [Math.cos(a) * .4, cy + .34 + Math.sin(a) * .16, -.06], [.16, .14, .16]); }
      [-1, 1].forEach(s => { blob(g, pl(0xf2e8d2), [s * .6, cy + .04, -.04], [.18, .07, .1], [0, 0, s * .4]); blob(g, pl(0xffc8d0), [s * .6, cy + .04, .01], [.1, .04, .05], [0, 0, s * .4]); });
      [-1, 1].forEach(s => blob(g, B, [s * .55, .78, .06], [.09, .17, .09], [0, 0, s * .5]));
      const hs = ell(V3(0, cy, 0), [r, r * .8, r * .9]);
      eyes = face(g, hs, { er: .085, gap: .2, v: -.02, eyes: 'sleepy', mouth: 'w', mw: .07, by: .1, bx: .13 });
      if (R1) hat(g, 'ltpileus', m.hc || [0xc8a070], L, [0, cy + .46, -.04], .72);
      if (R2) { const sm = pl(m.sc || crimson); K.sq(g, sm, [.08, .7, .44], [.2, .9, .06], .5, [0, 0, -.5]); }
      head = [1.1, .8, .1]; top = [0, cy + 1.0, 0, 0];
    } else if (k === 'glass') {
      // ガラスニャン: a domed counter of Roman glass, sea-green with an iridescent weathering crust; cat's ears and tail
      const GL = L ? goldM() : fixed(0x6fbfa8, { rough: .12, rim: .5 }), IR = M({ color: 0xd8c8ff, transparent: true, opacity: .35, roughness: .2, depthWrite: false });
      const cy = .9; blob(g, GL, [0, cy, 0], [.82, .78, .78]); put(g, cyl(.8, .78, .2, GL, 40), [0, .2, 0]); const ir = blob(g, IR, [.1, cy + .1, .04], [.8, .7, .76]); noShadow(ir);
      [[-.3, .4], [.4, .2], [.1, .6]].forEach(([u, v]) => blob(g, fixed(0xfff4c8, { rough: .5 }), [u, cy + v, .7 - Math.abs(u) * .3], [.08, .05, .02]));
      [-1, 1].forEach(s => { put(g, cone(.18, .32, GL, 4), [s * .4, cy + .74, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .6]); put(g, cone(.09, .18, pl(0xffc8d0), 4), [s * .4, cy + .72, .01], [0, Math.PI / 4, -s * .3], [1, 1, .4]); });
      [0, 1, 2, 3].forEach(i => blob(g, GL, [.6 + i * .1, .3 + i * .2, -.5 - i * .04], [.08, .1, .08]));
      [-1, 1].forEach(s => blob(g, GL, [s * .25, .06, .5], [.14, .07, .18]));
      const hs = ell(V3(0, cy, 0), [.82, .78, .78]);
      eyes = face(g, hs, { er: .1, gap: .26, v: .1, mouth: 'w', mw: .08, by: .12, bx: .14 });
      if (R1) { held = new T.Group(); put(held, cyl(.025, .025, 1.0, fixed(0x5a5a62, { rough: .3 }), 8), [0, 0, 0]); blob(held, fixed(0x9ad8f0, { rough: .1, rim: .5 }), [0, .56, 0], .14); held.position.set(-.9, .8, .3); held.rotation.z = -.3; }
      if (R2) { put(g, tor(.6, .04, L ? goldM() : pl(0xd8b040)), [0, .44, .02], [Math.PI / 2 - .2, 0, 0]); [-.3, 0, .3].forEach((a, i) => blob(g, gemM([0x46c8a0, 0xd8283c, 0x3a6ad8][i]), [Math.sin(a) * .62, .36 - Math.abs(a) * .1, Math.cos(a) * .55 + .05], .06)); }
      head = [1.2, .8, .1]; top = [0, 2.0, 0, 0];
    } else if (k === 'helm') {
      // ヨウヘイツネ: the helmet counter — a marble Roman helmet (dome, brim, cheek guards, a crest) on its stand and plinth, the face
      // under the brim; fox ears out of the helmet and a fox tail
      const MB = L ? goldM() : fixed(0xf0ece4, { rough: .45 }), CR = pl(m.cc || 0xc83a3a);
      put(g, cyl(.62, .7, .2, MB, 32), [0, .1, 0]); put(g, cyl(.26, .36, .4, MB, 24), [0, .4, 0]);
      const cy = 1.25, hr = [.62, .62, .62]; blob(g, pl(0xff9a4a), [0, cy - .05, .02], [.52, .5, .5]);
      blob(g, MB, [0, cy + .22, -.03], [.66, .5, .64]); put(g, tor(.64, .05, MB), [0, cy + .02, -.02], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => blob(g, MB, [s * .5, cy - .2, .14], [.1, .26, .2], [0, 0, s * .15]));
      for (let i = 0; i < 7; i++) blob(g, CR, [0, cy + .74 - Math.sin(i / 6 * Math.PI) * -.08, .4 - i * .14], [.06, .16, .08]);
      [-1, 1].forEach(s => { put(g, cone(.12, .28, pl(0xff9a4a), 4), [s * .5, cy + .56, -.1], [0, Math.PI / 4, -s * .5], [1, 1, .5]); });
      [0, 1, 2].forEach(i => blob(g, i === 2 ? pl(0xfff4e6) : pl(0xff9a4a), [.55 + i * .14, .7 + i * .16, -.45 - i * .04], [.18 - i * .03, .2, .16]));
      const hs = ell(V3(0, cy - .05, .02), [.52, .5, .5]);
      eyes = face(g, hs, { er: .08, gap: .18, v: -.04, mouth: 'w', mw: .07, by: .08, bx: .12 }); if (rank >= .3) brows(g, hs, .18, .12);
      blob(g, fixed(INK), [0, cy - .14, .52], [.05, .035, .03]);
      if (R1) { held = new T.Group(); put(held, mesh(new T.BoxGeometry(.08, .7, .02), fixed(0xd8dde6, { rough: .25 })), [0, .35, 0]); put(held, mesh(new T.BoxGeometry(.24, .05, .06), L ? goldM() : fixed(0xc8a040)), [0, 0, 0]); put(held, cyl(.04, .04, .16, pl(0x6a4028), 8), [0, -.1, 0]); held.position.set(-.8, .7, .3); held.rotation.z = .5; }
      if (R2) capeOn(g, pl(m.cape || 0xc83a3a));
      head = [1.2, .8, .1]; top = [0, cy + 1.0, 0, 0];
    } else if (k === 'tablet') {
      // ウァロホー: a wax tablet — a two-leaved wooden diptych, black wax with the grid and words scratched in it, a stylus; owl tufts
      const WD = L ? goldM() : pl(0x9a6a40, { rough: .6 }), WX = fixed(0x2a2420, { rough: .5 }), cy = 1.1;
      K.sq(g, WD, [0, cy, 0], [1.2, 1.6, .18], .15); K.sq(g, WD, [0, cy, -.16], [1.2, 1.6, .14], .15);
      const wx = put(g, mesh(new T.PlaneGeometry(1.0, .9), M({ map: K.X.canvasTex('ltb-wax', 200, 180, (x, W, H) => { x.fillStyle = '#3a2e26'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d8c8a0'; x.lineWidth = 3;
        for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(20 + i * 20, 20); x.lineTo(20 + i * 20, 100); x.stroke(); x.beginPath(); x.moveTo(20, 20 + i * 20); x.lineTo(100, 20 + i * 20); x.stroke(); }
        x.font = 'italic bold 22px serif'; x.fillStyle = '#d8c8a0'; x.fillText('LATRVN', 112, 50); x.fillText('CVLI', 120, 80); x.fillText('M·VARRO', 30, 150); }), roughness: .5 })), [0, cy - .3, .095]); noShadow(wx);
      put(g, mesh(new T.PlaneGeometry(1.0, .44), fixed(0xf2ecdc, { rough: .6 })), [0, cy + .45, .093]);
      [-1, 1].forEach(s => put(g, cone(.14, .34, WD, 4), [s * .45, cy + .9, -.04], [0, Math.PI / 4, -s * .3], [1, 1, .5]));
      [-1, 1].forEach(s => { blob(g, WD, [s * .7, cy - .1, .02], [.1, .2, .1], [0, 0, s * .5]); blob(g, WD, [s * .26, .08, .2], [.16, .08, .2]); post(g, WD, [s * .26, .1, .1], [s * .26, cy - .8, 0]); });
      const fs = flatF(0, cy + .45, .1);
      eyes = face(g, fs, { er: .09, gap: .22, v: 0, mouth: 'none', by: .08, bx: .14 });
      put(g, cone(.05, .12, fixed(0xe8a040), 8), [0, cy + .36, .14], [Math.PI / 2 + .3, 0, 0]);
      [-1, 1].forEach(s => put(g, tor(.13, .018, fixed(0x2a2233)), [s * .22, cy + .45, .12]));
      if (R1) { held = new T.Group(); put(held, cyl(.025, .01, .6, L ? goldM() : fixed(0xc8a040, { rough: .3 }), 8), [0, 0, 0]); put(held, mesh(new T.BoxGeometry(.08, .04, .02), fixed(0xc8a040)), [0, .3, 0]); held.position.set(-.82, 1.0, .3); held.rotation.z = .4; }
      if (R2) { const tg = pl(0xf6f2e8, { rough: .9 }); K.sq(g, tg, [.3, cy - .1, .14], [.42, 1.5, .08], .5, [0, 0, -.35]); put(g, tor(.1, .03, pl(crimson)), [.52, cy + .46, .16]); }
      head = [1.2, .7, .1]; top = [0, cy + 1.2, 0, 0];
    } else if (k === 'scroll') {
      // シジンチュン: a papyrus scroll of the poems standing on end, half unrolled into wings with lines of verse; a bird's beak, crest and tail
      const PP = L ? goldM() : pl(0xe8d8a8, { rough: .8 }), RD = pl(0x8a5a30);
      put(g, cyl(.38, .38, 1.5, PP, 32), [0, .95, 0]); [.2, 1.7].forEach(y => { put(g, cyl(.1, .1, .1, RD, 12), [0, y, 0]); blob(g, RD, [0, y + (y > 1 ? .07 : -.07), 0], .08); });
      const vs = K.decal('ltb-verse', 128, 200, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#efe0b0'; x.fillRect(0, 0, W, H); x.fillStyle = '#5a4030'; for (let i = 0; i < 9; i++) x.fillRect(10, 14 + i * 20, W - 20 - (i % 3) * 14, 5); });
      [-1, 1].forEach(s => { const sh = put(g, mesh(new T.PlaneGeometry(.7, 1.1), vs), [s * .66, 1.05, .1], [0, -s * .4, s * .25]); sh.material.side = T.DoubleSide; put(g, cyl(.08, .08, 1.12, PP, 12), [s * 1.0, 1.15, -.02], [0, 0, s * .25]); });
      put(g, cone(.08, .2, fixed(0xffa940), 12), [0, 1.28, .45], [Math.PI / 2, 0, 0]);
      [0, 1, 2].forEach(i => blob(g, pl(m.cc || 0xc83a7a), [(i - 1) * .1, 1.86, -.02], [.05, .16, .05], [0, 0, (i - 1) * .4]));
      [0, 1, 2].forEach(i => blob(g, pl(0xd8c8e8), [(i - 1) * .14, .3, -.42], [.06, .05, .22], [-.5, 0, 0]));
      const hs = cylS(1.4, .39);
      eyes = face(g, hs, { er: .085, gap: .17, v: 0, mouth: 'none', by: .08, bx: .12 });
      [-1, 1].forEach(s => blob(g, pl(0xffa940), [s * .2, .05, .3], [.12, .04, .16]));
      if (R1) hat(g, 'laurel', m.hc || [0x6ad37a], L, [0, 1.76, -.02], .8, -.1);
      if (R2) { held = new T.Group(); const lm = L ? goldM() : fixed(0xc8a040, { rough: .3 }); [-1, 1].forEach(s => post(held, lm, [s * .12, 0, 0], [s * .2, .5, 0], .025)); post(held, lm, [-.22, .5, 0], [.22, .5, 0], .025); put(held, cyl(.16, .16, .06, pl(0x9a6a40), 16), [0, 0, 0], [Math.PI / 2, 0, 0]); [-.06, 0, .06].forEach(x0 => post(held, fixed(0xffffff), [x0, .03, .03], [x0, .48, .03], .006)); held.position.set(-.82, .7, .4); }
      head = [1.1, .7, .1]; top = [0, 2.2, 0, 0];
    } else if (k === 'scutum') {
      // レギオガミ: a legion's shield (scutum) — a curved red rectangle with the 8×8 board painted on it and a bronze boss with an eagle;
      // the wolf's head over its top edge, ears, a tail behind
      const RD = L ? goldM() : pl(0xb8282a, { rough: .55 }), BR = L ? goldM() : fixed(0xc8a040, { rough: .3 }), GR = pl(0x8a8a92);
      const sh = mesh(new T.CylinderGeometry(1.1, 1.1, 1.6, 32, 1, true, -.6, 1.2), RD); sh.material.side = T.DoubleSide; put(g, sh, [0, .98, -.7]);
      const gd = mesh(new T.CylinderGeometry(1.115, 1.115, 1.1, 32, 1, true, -.42, .84), grid('scutum', '#f0d070', null)); gd.material.side = T.FrontSide; put(g, gd, [0, .92, -.7]); noShadow(gd);
      [-1, 1].forEach(s => blob(g, BR, [s * .6, .98, .32], [.05, .7, .05]));
      blob(g, BR, [0, .92, .42], [.2, .2, .1]); blob(g, BR, [0, .96, .5], [.12, .06, .04]); [-1, 1].forEach(s => blob(g, BR, [s * .12, .98, .49], [.1, .04, .02], [0, 0, s * .3]));
      const cy = 2.0; blob(g, GR, [0, cy, .0], [.5, .44, .46]); blob(g, pl(0xf0ece6), [0, cy - .12, .3], [.26, .18, .2]);
      [-1, 1].forEach(s => put(g, cone(.14, .32, GR, 4), [s * .3, cy + .4, -.04], [0, Math.PI / 4, -s * .25], [1, 1, .5]));
      [-1, 1].forEach(s => blob(g, GR, [s * .62, 1.6, .38], [.12, .1, .1]));
      [0, 1, 2].forEach(i => blob(g, GR, [.7 + i * .12, .5 + i * .14, -.6], [.15, .18, .14]));
      [-1, 1].forEach(s => blob(g, GR, [s * .3, .06, .3], [.16, .07, .2]));
      const hs = ell(V3(0, cy, 0), [.5, .44, .46]);
      eyes = face(g, hs, { er: .08, gap: .18, v: .06, mouth: 'none', by: .08, bx: .12 }); brows(g, hs, .18, .2);
      blob(g, fixed(INK), [0, cy - .06, .5], [.06, .04, .03]);
      if (R1) { const hm = L ? goldM() : fixed(0xc8ccd8, { rough: .4 }); blob(g, hm, [0, cy + .18, -.02], [.52, .3, .5]); for (let i = 0; i < 6; i++) blob(g, pl(0xc83a3a), [0, cy + .48 + Math.sin(i / 5 * Math.PI) * .1, .3 - i * .14], [.06, .14, .08]); }
      if (R2) { capeOn(g, pl(m.cape || 0xc83a3a)); held = new T.Group(); post(held, pl(0x8a5a30), [0, -.8, 0], [0, .9, 0], .025); put(held, cone(.04, .3, fixed(0xd8dde6, { rough: .25 }), 6), [0, 1.05, 0]); held.position.set(-1.1, 1.0, .2); }
      head = [1.3, .9, .1]; top = [0, cy + .9, 0, 0];
    } else if (k === 'slab' || k === 'tabula') {
      const guide = k === 'tabula';
      if (!guide) {
        // ピソオン (UR): a board just dug up — a stone slab with the 8×8 lines cut in it, chipped corners, soil at the foot, standing; its mane
        // is a ring of helmet counters (black basalt and white marble), the face on a smooth patch above the grid
        const ST = L ? goldM() : pl(0xb8b0a0, { rough: .9 }), cy = 1.15;
        K.sq(g, ST, [0, cy, 0], [1.3, 1.7, .26], .3);
        const gd = put(g, mesh(new T.PlaneGeometry(1.04, 1.04), grid('slab', '#5a5246', null, true)), [0, cy - .3, .132]); noShadow(gd);
        [[-.62, .78], [.6, -.8]].forEach(([x0, y0]) => blob(g, ST, [x0, cy + y0, 0], [.12, .1, .14]));
        blob(g, pl(0x7a5a3a, { rough: 1 }), [0, .06, .05], [.9, .1, .5]); [-.5, .4, .7].forEach((x0, i) => blob(g, pl(0x9a8a70, { rough: 1 }), [x0, .1, .4 - i * .2], [.1, .07, .1]));
        for (let i = 0; i < 12; i++) { const a = -.15 + i / 11 * (Math.PI + .3); const p = helmPiece(i % 2 ? (L ? goldM() : fixed(0x2a2a2e, { rough: .4 })) : (L ? goldM() : fixed(0xf0ece4, { rough: .45 })), null, .36); p.position.set(Math.cos(a) * .86, cy + .3 + Math.sin(a) * .7, -.14); p.rotation.z = a - Math.PI / 2; g.add(p); }
        K.sq(g, fixed(0xd8d0c0, { rough: .7 }), [0, cy + .46, .13], [.8, .5, .04], .4);
        [-1, 1].forEach(s => { blob(g, pl(0xe8b860), [s * .5, cy + .82, .02], [.14, .14, .08]); blob(g, pl(0xffd0b0), [s * .5, cy + .82, .07], [.08, .08, .04]); });
        put(g, cyl(.03, .03, .6, pl(0xe8b860), 8), [.75, .5, -.3], [0, 0, -.6]); blob(g, pl(0x8a5a30), [.98, .7, -.3], [.1, .12, .1]);
        const fs = flatF(0, cy + .46, .155);
        eyes = face(g, fs, { er: .085, gap: .2, v: .02, mouth: 'smile', mw: .07, my: .14, by: .08, bx: .14 }); brows(g, fs, .2, .17);
        [-1, 1].forEach(s => blob(g, ST, [s * .78, cy - .2, .06], [.12, .2, .12], [0, 0, s * .5]));
        if (R1) hat(g, 'laurel', m.hc || [0x6ad37a], L, [0, cy + .95, -.02], .9, -.05);
        if (R2) capeOn(g, pl(m.cape || 0x6a2358));
        if (L) { const n0 = g.children.length; for (let q = 0; q < 2; q++) { const p = helmPiece(goldM(), null, .3); p.position.set(q ? .28 : -.28, cy - .3, .16); g.add(p); } }
        head = [1.3, .8, .1]; top = [0, cy + 1.3, 0, 0];
      } else {
        // タブラッコ, the rules guide: a living board — a low Pompeian-red slab, the 8×8 grid on its top with a few counters, the face on the front
        const RD = pl(0xa83226, { rough: .6 }), BK = pl(0x2a2224), cy = .48, S = [1.7, .8, 1.5];
        K.sq(g, BK, [0, .12, 0], [1.8, .24, 1.6], .25); K.sq(g, RD, [0, cy + .06, 0], S, .25);
        const gt = put(g, mesh(new T.PlaneGeometry(1.4, 1.24), grid('tabula', '#f0d8a8', '#b83a2c')), [0, cy + .47, 0], [-Math.PI / 2, 0, 0]); noShadow(gt);
        [[-2, -1, 1], [1, -2, 0], [0, 1, 1], [2, 2, 0], [-1, 2, 0]].forEach(([i, j, w]) => { const p = helmPiece(w ? fixed(0xf0ece4, { rough: .45 }) : fixed(0x2a2a2e, { rough: .4 }), null, .32); p.position.set(i * .175 + .09, cy + .47, j * .155 + .08); g.add(p); });
        const fs = flatF(0, cy + .06, S[2] / 2 + .004);
        eyes = face(g, fs, { er: .1, gap: .3, v: .04, mouth: 'open', mw: .08, my: .2, by: .1, bx: .17 });
        [-1, 1].forEach(s => { const p = helmPiece(s < 0 ? fixed(0x2a2a2e, { rough: .4 }) : fixed(0xf0ece4, { rough: .45 }), null, .4); p.position.set(s * 1.0, .3, .4); g.add(p); });
        head = [1.2, .8, .1]; top = [0, 1.7, 0, 0];
      }
    }
    if (held) g.add(held);
    if (L && k !== 'slab' && k !== 'tabula') blob(g, goldM(), k === 'bone' ? [0, .7, .52] : k === 'glass' ? [0, .32, .82] : k === 'helm' ? [0, .46, .36] : k === 'tablet' ? [0, .22, .2] : k === 'scroll' ? [0, .6, .4] : [0, .5, .4], [.08, .08, .04]);
    if (L) stars(g, top[1] - .2, k === 'scutum' || k === 'slab' ? 1.5 : 1.3);
    g.userData.head = head; g.userData.top = top;
    return alive(g, eyes || []);
  }
  function post(g, m, a, b, r = .04) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), o = put(g, cyl(r, r, d.length(), m, 10), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return o; }
  AtlasBoss3D.body('latrunculi', body);
  // タブラッコ: the rules course's guide (images/atlas/av/tabula-1.webp — node tools/boss-render.js --id tabula-1)
  AtlasBoss3D.guide('tabula', 'latrunculi', { body: 'tabula', c: [0xa83226, 0xf0d8a8, 0x2a2224] });
})();
