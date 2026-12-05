/* アトラモ（ボス）の体 — 国標麻将（gbmj）。atlas/avatars/sp-boss.js が roster の m.body を見て読み込み、ここで登録する（手順は claude/atlamo-howto.md）。
   2026-12-05 ユーザー「ゴルフ水準に。体そのものがゲームの道具・場所」：7体がそれぞれ国標麻将の別の要素そのもの —
     ハツパンダ＝發の牌 / ハナスズメ＝花牌（梅蘭竹菊） / コセンザル＝穴あき銭の山（萬子・筒子の元） / バンシュホー＝81番種の掛け軸 /
     キテイヅル＝牌の壁（牌墙）と審判 / ハチテントラ＝「8点」のめくり点数板 / スーシードラ（UR）＝東南西北の4枚の竜（大四喜）。
   R＝帽子や道具、SR＝衣装、SSR/UR＝金と星。牌の背は国標の卓に合わせて翡翠色。 */
(function () {
  'use strict';
  if (!window.AtlasBoss3D || !AtlasBoss3D.kit) return;
  const { K, T, V3, blob, mesh, M, ell, face: face0, alive, INK, noShadow, pl, fixed, goldM, gemM, cone, cyl, tor, put, HATS, capeOn } = AtlasBoss3D.kit;
  const face = (g, sf, o = {}) => { const n0 = g.children.length, r = face0(g, sf, o); g.traverse(c => { c.userData.face = true; }); g.children.forEach((c, i) => { if (i < n0) c.traverse(d => { d.userData.face = false; }); }); return r; };   // marks the face's parts (eyes, mouth, blush) so treasure() leaves them
  const IVORY = 0xf6f1e4, JADE = 0x1e7a5a, RED = '#c8202e', GRN = '#1e8a50', BLU = '#2a477a';
  const SERIF = '"Noto Serif CJK SC","Noto Serif CJK JP","Songti SC","SimSun",serif';
  /* ---- tile faces (canvas) ---- */
  const FACES = {};
  const FL = { plum: ['梅', '#e8608a', 1], orchid: ['兰', '#8a5ac8', 2], bamboo: ['竹', '#2a9a5a', 3], chrys: ['菊', '#e8a020', 4] };
  const faceTex = f => { if (FACES[f]) return FACES[f];
    const W = 160, H = 212, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#f8f4e8'; x.fillRect(0, 0, W, H);
    const glyph = (ch, col, sz, cy) => { x.fillStyle = col; x.font = `900 ${sz || 128}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, W / 2, cy || H / 2 + 8); };
    if (f === 'hatsu') glyph('發', GRN);
    else if (f === 'chun') glyph('中', RED);
    else if ('ESWN'.includes(f) && f.length === 1) glyph({ E: '東', S: '南', W: '西', N: '北' }[f], '#1a1a22', 130);
    else if (FL[f]) { const [ch, col, n] = FL[f];
      x.strokeStyle = '#7a4a2a'; x.lineWidth = 6; x.lineCap = 'round';
      if (f === 'bamboo') { x.strokeStyle = '#2a8a4a'; x.lineWidth = 10; x.beginPath(); x.moveTo(70, 190); x.lineTo(78, 60); x.stroke(); [100, 140].forEach(y => { x.fillStyle = '#1e6a3c'; x.fillRect(66, y, 22, 5); });
        x.fillStyle = '#3aaa60'; [[78, 70, -.6], [80, 95, .7], [76, 120, -.5]].forEach(([u, v, a]) => { x.save(); x.translate(u, v); x.rotate(a); x.beginPath(); x.ellipse(24, 0, 26, 7, 0, 0, 7); x.fill(); x.restore(); }); }
      else if (f === 'orchid') { x.strokeStyle = '#3a9a50'; x.lineWidth = 5; [[-.5, 60], [.1, 50], [.6, 64]].forEach(([a, l]) => { x.beginPath(); x.moveTo(80, 190); x.quadraticCurveTo(80 + a * 60, 130, 80 + a * 90, 190 - l * 1.8); x.stroke(); });
        [[60, 92], [104, 80], [86, 112]].forEach(([u, v]) => { x.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; x.beginPath(); x.ellipse(u + Math.cos(a) * 9, v + Math.sin(a) * 9, 9, 5, a, 0, 7); x.fill(); } x.fillStyle = '#ffd65a'; x.beginPath(); x.arc(u, v, 4, 0, 7); x.fill(); }); }
      else { x.beginPath(); x.moveTo(40, 196); x.quadraticCurveTo(70, 130, 120, 70); x.stroke(); x.beginPath(); x.moveTo(80, 128); x.lineTo(118, 140); x.stroke();
        const fl = (u, v, r) => { x.fillStyle = col; const k = f === 'chrys' ? 14 : 5; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; x.beginPath(); x.ellipse(u + Math.cos(a) * r * .55, v + Math.sin(a) * r * .55, r * (f === 'chrys' ? .5 : .5), r * (f === 'chrys' ? .16 : .42), a, 0, 7); x.fill(); } x.fillStyle = '#ffd65a'; x.beginPath(); x.arc(u, v, r * .22, 0, 7); x.fill(); };
        fl(114, 70, 26); fl(70, 120, 22); fl(122, 140, 18); }
      x.fillStyle = col; x.font = `900 34px ${SERIF}`; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(ch, 12, 10); x.fillStyle = '#c8202e'; x.font = '900 30px Arial,sans-serif'; x.fillText(String(n), 14, 50); }
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (FACES[f] = t); };
  const tile = (f, w, h, d, o = {}) => { const g = new T.Group(); d = d || w * .62;
    K.sq(g, fixed(IVORY, { rough: .35 }), [0, 0, d * .16], [w, h, d * .68], .28); K.sq(g, o.gold ? goldM() : fixed(o.back || JADE, { rough: .3 }), [0, 0, -d * .3], [w * .985, h * .985, d * .42], .28);
    if (f) { const pf = mesh(new T.PlaneGeometry(w * .86, h * .88), M({ map: faceTex(f), roughness: .45 })); pf.position.z = d * .5 + .004; noShadow(pf); g.add(pf); }
    return g; };
  const mjT = (f, s = .4, o) => tile(f, s * .75, s, s * .55, o);
  const stars = (g, y, R = 1.3) => { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * R, y - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); };
  const brows = (g, surf, gap, v, k = .3) => [-1, 1].forEach(s => { const p = surf(s * gap, v), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * k); g.add(b); });
  const flatS = (x0, y0, z0) => (u, v) => ({ p: V3(x0 + u, y0 + v, z0), n: V3(0, 0, 1) });
  const knotBtn = (g, p, m) => { blob(g, m, p, [.04, .04, .025]); };
  // a cash coin (round, square hole) lying flat (radius r, thickness h), or standing (face toward +z)
  const coinTex = gold => K.decal('gb-coin' + (gold ? 'g' : ''), 256, 256, (x, W) => { x.clearRect(0, 0, W, W); const c = W / 2;
    x.fillStyle = gold ? '#ffd65a' : '#c8963a'; x.beginPath(); x.arc(c, c, W * .49, 0, 7); x.fill(); x.strokeStyle = gold ? '#e0a020' : '#8a6020'; x.lineWidth = 10; x.beginPath(); x.arc(c, c, W * .45, 0, 7); x.stroke();
    x.fillStyle = gold ? '#a87010' : '#6a4a18'; x.font = `900 46px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; [['萬', 0, -1], ['通', 0, 1], ['寶', -1, 0], ['國', 1, 0]].forEach(([ch, u, v]) => x.fillText(ch, c + u * W * .3, c + v * W * .3));
    x.strokeStyle = gold ? '#e0a020' : '#8a6020'; x.lineWidth = 8; x.strokeRect(c - W * .1, c - W * .1, W * .2, W * .2); x.fillStyle = 'rgba(40,30,20,.85)'; x.fillRect(c - W * .085, c - W * .085, W * .17, W * .17); });
  const flatCoin = (r, h, gold) => { const g = new T.Group(), m = gold ? goldM() : fixed(0xc8963a, { rough: .45 }); put(g, cyl(r, r, h, m, 32), [0, 0, 0]);
    const t = put(g, mesh(new T.CircleGeometry(r * .98, 32), coinTex(gold)), [0, h / 2 + .002, 0], [-Math.PI / 2, 0, 0]); noShadow(t); return g; };

  // SSR/UR treasure work on the body itself: gold inlay with mother-of-pearl and gems (a court set of tiles)
  const nacreM = () => fixed(0xf2eefa, { rough: .12 }), GEMS = [0xff3d6e, 0x46c8a0, 0x4a8aff];
  const frame = (g, x, y, z, w, h) => { const gm = goldM(); [h / 2, -h / 2].forEach(dy => put(g, mesh(new T.BoxGeometry(w + .06, .06, .05), gm), [x, y + dy, z])); [-1, 1].forEach(s => put(g, mesh(new T.BoxGeometry(.06, h, .05), gm), [x + s * w / 2, y, z]));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => blob(g, i % 2 ? gemM(GEMS[i % 3]) : nacreM(), [x + a * w / 2, y + b * h / 2, z + .03], .06)); };
  /* ハツパンダ (Lv.1–3, 成都 2007): the panda IS a 發 tile — black round ears on the top corners, black patches round the eyes, the green
     發 below, black paws and feet. R a bamboo sprig and a red 中国结 knot on the ear, SR a red 唐装 jacket with knot buttons, SSR gold back */
  function hatsu(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), blk = pl(0x26262e, { rough: .7 });
    const c = V3(0, 1.0, 0), S = [1.2, 1.56, .6], Tw = pl(0xfffefa, { under: 0xe8eef0, uk: .35, rough: .5 });
    K.sq(g, Tw, [c.x, c.y, c.z + .07], S, .34); K.sq(g, L ? fixed(JADE, { rough: .06 }) : pl(JADE, { rough: .55 }), [c.x, c.y, c.z - .3], [1.16, 1.52, .34], .34); if (L) put(g, mesh(new T.BoxGeometry(1.22, 1.58, .03), goldM()), [c.x, c.y, c.z - .13]);   // SSR: polished jade back, a gold seam
    const front = K.sqs(c, S, .34), fz = c.z + S[2] / 2 + .072;
    const pf = noShadow(mesh(new T.PlaneGeometry(.78, .78), M({ map: faceTex('hatsu'), transparent: false, roughness: .45 }))); pf.position.set(0, c.y - .3, fz); g.add(pf);
    [-1, 1].forEach(s => { blob(g, blk, [s * .48, 1.86, -.02], [.2, .2, .14]); });
    const fs = (u, v) => { const r = front(u, v + .34); r.p.z += .07; return r; };
    [-1, 1].forEach(s => { const p = fs(s * .24, .06); const pt = blob(g, blk, [p.p.x, p.p.y, p.p.z - .02], [.15, .12, .04], [0, 0, s * -.5]); });
    blob(g, blk, [0, fs(0, -.1).p.y, fz + .02], [.05, .035, .03]);
    [-1, 1].forEach(s => { blob(g, blk, [s * .68, .98, .1], [.14, .2, .14], [0, 0, s * .5]); blob(g, blk, [s * .3, .1, .08], [.19, .1, .21]); });
    blob(g, Tw, [0, .5, -.52], [.1, .1, .08]);
    const eyes = face(g, fs, { er: .085, gap: .24, v: .06, mouth: 'smile', mw: .06, my: .26, by: .13, bx: .17 });
    if (R1) { const bm = new T.Group(); put(bm, cyl(.03, .03, .8, pl(0x3aa860), 10), [0, .4, 0]); [.25, .55].forEach(y => put(bm, tor(.032, .01, pl(0x1e6a3c)), [0, y, 0], [Math.PI / 2, 0, 0]));
        [[-.6, .7], [.7, .62], [-.4, .86]].forEach(([a, y]) => blob(bm, pl(0x4ab870), [Math.sin(a) * .14, y, 0], [.04, .14, .015], [0, 0, a])); bm.position.set(-.72, .7, .3); bm.rotation.z = .25; g.add(bm);
      const kn = new T.Group(), km = pl(0xd8283c); [0, Math.PI / 2].forEach(a => put(kn, tor(.07, .022, km), [0, 0, 0], [0, 0, a])); [-1, 1].forEach(s => put(kn, cyl(.012, .012, .2, km, 6), [s * .03, -.16, 0]));
      kn.position.set(.5, 1.84, .14); g.add(kn); }
    if (R2) { const rj = pl(0xc8202e, { rough: .6 }), gm = pl(0xffd65a); [-1, 1].forEach(s => { blob(g, rj, [s * .68, .98, .1], [.17, .23, .17], [0, 0, s * .5]); put(g, tor(.13, .03, gm), [s * .76, .82, .14], [Math.PI / 2, 0, s * .5]); });
      put(g, tor(.62, .05, rj), [0, .3, .05], [Math.PI / 2, 0, 0], [1, .55, 1]); [-1, 1].forEach(s => knotBtn(g, [s * .58, 1.3, .32], gm)); }
    if (L) { frame(g, 0, c.y, fz + .01, 1.08, 1.44); stars(g, 2.0); }
    g.userData.head = [1.3, .62, .1]; g.userData.top = [0, 2.05, .1, 0];
    return alive(g, eyes);
  }

  /* ハナスズメ (Lv.4–6): the sparrow of the eight flowers (花牌) — its chest IS a flower tile (梅), the wings two more (兰・竹), the tail fanned
     tiles with 菊 on top; a round sparrow's head. R a hairpin of plum blossoms, SR a silk 云肩 cape-collar with the four flowers, SSR gold */
  function flower(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), brown = pl(0xb8865a), cream = pl(0xfff2e0);
    const chest = tile('plum', .9, 1.14, .48, { gold: L }); chest.position.set(0, .74, .02); g.add(chest);
    [-1, 1].forEach(s => { const w = tile(s < 0 ? 'orchid' : 'bamboo', .5, .66, .26, { gold: L }); w.position.set(s * .6, .78, -.02); w.rotation.set(0, s * .5, -s * .5); g.add(w); });
    [-.5, 0, .5].forEach((a, i) => { const t = tile(i === 1 ? 'chrys' : null, .44, .6, .24, { gold: L }); t.position.set(Math.sin(a) * .5, 1.0 + Math.cos(a) * .3, -.42); t.rotation.set(-.3, 0, -a); g.add(t); });
    const hc = V3(0, 1.62, .02), HR = [.5, .46, .46];
    blob(g, brown, [hc.x, hc.y, hc.z], HR); blob(g, pl(0x8a5a38), [0, 1.84, -.04], [.4, .22, .36]); blob(g, cream, [0, 1.44, .12], [.36, .2, .32]); [-1, 1].forEach(s => blob(g, pl(0x3a2a20), [s * .34, 1.44, .3], [.06, .05, .03]));
    put(g, cone(.07, .16, pl(0xf0b040), 12), [0, 1.52, .54], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => { put(g, cyl(.025, .025, .14, pl(0xe8a060), 8), [s * .2, .1, .06]); blob(g, pl(0xe8a060), [s * .2, .03, .14], [.1, .03, .11]); });
    const eyes = face(g, ell(hc, HR), { er: .08, gap: .18, v: .04, mouth: 'none', by: .1, bx: .12 });
    if (R1) { const pin = new T.Group(); put(pin, cyl(.015, .015, .5, pl(0x8a5a38), 6), [0, 0, 0], [0, 0, 1.1]);
      [[-.18, .1], [0, .02], [.16, -.06]].forEach(([u, v], i) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; blob(pin, pl(i === 1 ? 0xffffff : 0xf07a9a), [u + Math.cos(a) * .045, v + Math.sin(a) * .045, .02], [.04, .04, .015]); } blob(pin, pl(0xffd65a), [u, v, .03], .018); });
      pin.position.set(.2, 2.02, .1); pin.rotation.y = -.3; g.add(pin); }
    if (R2) { const sk = pl(0x2a6ab8, { rough: .6 }), tr = pl(0xffd65a);
      for (let i = 0; i < 4; i++) { const a = -1.15 + i * (2.3 / 3); const pt = blob(g, sk, [Math.sin(a) * .42, 1.2, Math.cos(a) * .36], [.17, .07, .14], [0, -a, 0]); blob(g, pl([0xf07a9a, 0x8a5ac8, 0x3aa860, 0xe8a020][i]), [Math.sin(a) * .5, 1.2, Math.cos(a) * .44], .05); }
      put(g, tor(.4, .03, tr), [0, 1.22, 0], [Math.PI / 2, 0, 0]); [-.6, 0, .6].forEach(a => put(g, cyl(.01, .01, .24, pl(0xd8283c), 6), [Math.sin(a) * .45, 1.04, Math.cos(a) * .4]));
      const sm = pl(0xe84a6a, { rough: .5 }); put(g, tor(.78, .045, sm, Math.PI), [0, 1.2, -.3], [0, 0, 0]); [-1, 1].forEach(s => { blob(g, sm, [s * .8, .7, -.1], [.06, .5, .03], [0, 0, s * .12]); blob(g, sm, [s * .84, .2, 0], [.07, .14, .03], [0, 0, s * .4]); }); }   // the flying silk sash (披帛)
    if (L) { blob(g, goldM(), [0, 1.18, .46], [.08, .08, .04]); frame(g, 0, .74, .28, .86, 1.1); stars(g, 2.05); }
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 2.15, 0, 0];
    return alive(g, eyes);
  }

  /* コセンザル (Lv.7–9): the old cash coins the suits came from (萬 = ten thousand coins, 筒 = a coin) — the body a pile of coins, the head
     a big coin standing up (the face round its square hole), small coins for the monkey's ears, a string of coins on a red cord for the
     tail. R a 瓜皮帽 merchant's cap with a red knob and an abacus, SR a brocade 马褂 jacket with a coin pattern, SSR gold coins */
  function coin(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), cm = fixed(0xc8963a, { rough: .45 });
    for (let i = 0; i < 6; i++) { const cn = flatCoin(.5 - Math.abs(i - 2.5) * .03, .11, L); cn.position.set((i % 2 ? .02 : -.02), .14 + i * .13, 0); cn.rotation.y = i * .7; g.add(cn); }
    const hc = V3(0, 1.58, .02); put(g, cyl(.6, .6, .16, cm, 40), [0, 1.58, 0], [Math.PI / 2, 0, 0]);
    const fc = noShadow(mesh(new T.CircleGeometry(.59, 40), coinTex(false))); fc.position.set(0, 1.58, .085); g.add(fc);
    const bc = noShadow(mesh(new T.CircleGeometry(.59, 40), coinTex(false))); bc.position.set(0, 1.58, -.085); bc.rotation.y = Math.PI; g.add(bc);
    const fd = blob(g, pl(0xffe2c0), [0, 1.5, .09], [.3, .26, .03]);   // the monkey's face patch round the hole
    [-1, 1].forEach(s => { const e = flatCoin(.18, .05, L); e.position.set(s * .64, 1.66, -.02); e.rotation.set(Math.PI / 2, 0, 0); g.add(e); blob(g, pl(0xffe2c0), [s * .64, 1.66, .02], [.09, .09, .02]); });
    [-1, 1].forEach(s => { blob(g, pl(0xa8743a), [s * .6, .8, .1], [.11, .22, .11], [0, 0, s * .5]); blob(g, pl(0xa8743a), [s * .26, .06, .2], [.16, .07, .18]); });
    // the tail: coins on a red cord, curling up behind
    for (let i = 0; i < 6; i++) { const a = i / 5 * 2.4, p = [.5 + Math.sin(a) * .45, .3 + i * .16, -.5 - Math.cos(a) * .2]; const cn = flatCoin(.1, .04, L); cn.position.set(...p); cn.rotation.set(Math.PI / 2, 0, a); g.add(cn); }
    put(g, tor(.36, .015, pl(0xd8283c), Math.PI * 1.4), [.62, .7, -.5], [0, Math.PI / 2, .4]);
    const surf = flatS(0, 1.58, .125);
    const eyes = face(g, surf, { er: .08, gap: .2, v: .03, mouth: 'smile', mw: .07, my: .2, by: .1, bx: .13 });
    if (R1) { const cap = new T.Group(), m = pl(0x2a2a38, { rough: .6 }); blob(cap, m, [0, 0, 0], [.4, .2, .14]); blob(cap, pl(0xd8283c), [0, .2, 0], .06); put(cap, tor(.4, .02, pl(0x7a1726)), [0, -.04, 0], [0, 0, 0], [1, .5, .35]);
      cap.position.set(0, 2.14, .0); g.add(cap);
      const ab = new T.Group(); K.sq(ab, pl(0x6a3a20), [0, 0, 0], [.5, .32, .05], .3); for (let r = 0; r < 4; r++) { put(ab, cyl(.006, .006, .44, fixed(0x9aa0b0), 4), [0, -.11 + r * .074, 0], [0, 0, Math.PI / 2]); for (let k = 0; k < 4; k++) blob(ab, pl(0xd8a060), [-.15 + k * .1 + (r % 2) * .04, -.11 + r * .074, 0], [.03, .028, .03]); }
      ab.position.set(-.82, .72, .3); ab.rotation.z = .3; g.add(ab); }
    if (R2) { const br = pl(0x1e4a8a, { rough: .6 }); K.sq(g, br, [0, .62, .02], [1.2, .62, 1.12], .5); [-1, 1].forEach(s => blob(g, br, [s * .6, .86, .1], [.16, .22, .16], [0, 0, s * .5]));
      for (let i = 0; i < 5; i++) { const a = -1 + i * .5, p = put(g, tor(.06, .014, pl(0xffd65a)), [Math.sin(a) * .62, .62, Math.cos(a) * .58]); p.rotation.y = a; }
      [.82, .66, .5].forEach(y => knotBtn(g, [0, y, .6], pl(0xffd65a))); }
    if (L) stars(g, 2.1);
    if (sp.rank >= .55) brows(g, surf, .2, .2);
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, R1 ? 2.35 : 2.2, 0, 0];
    return alive(g, eyes);
  }

  /* バンシュホー (Lv.10–12): the scroll of the 81 fan — a hanging scroll (wooden rollers top and bottom, the paper with columns of fan
     names), the owl's face on the paper, feather tufts at the roller's ends. R a writing brush and a square scholar's cap (方巾), SR a silk
     mounting (blue brocade borders) and tassels, SSR gold rollers */
  const scrollTex = K.decal('gb-scroll', 256, 360, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2a2230'; x.font = `700 26px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'top';
    const cols = ['大四喜', '大三元', '绿一色', '九莲宝灯', '四杠', '连七对', '十三幺', '清幺九'], cw = W / cols.length;
    cols.forEach((s, i) => { [...s].forEach((ch, j) => x.fillText(ch, W - cw * (i + .5), 8 + j * 30)); x.fillStyle = '#c8202e'; x.font = '700 20px Arial,sans-serif'; x.fillText('88', W - cw * (i + .5), 8 + s.length * 30 + 4); x.fillStyle = '#2a2230'; x.font = `700 26px ${SERIF}`; });
    x.fillStyle = '#c8202e'; x.fillRect(W * .08, H * .82, 34, 34); x.fillStyle = '#f8f0dc'; x.font = `900 22px ${SERIF}`; x.fillText('番', W * .08 + 17, H * .82 + 6); });
  function scroll(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), wood = pl(0x6a3a20, { rough: .5 }), paper = pl(0xf8f0dc, { rough: .9 }), feath = pl(0x8a7460);
    const PW = 1.16, PH = 1.6, py = 1.08;
    if (R2) K.sq(g, pl(0x2a4a8a, { rough: .7 }), [0, py, -.02], [PW + .24, PH + .1, .1], .2);
    K.sq(g, paper, [0, py, .03], [PW, PH, .08], .15);
    const tx = noShadow(mesh(new T.PlaneGeometry(PW * .9, PH * .58), scrollTex)); tx.position.set(0, py - PH * .17, .075); g.add(tx);
    [py + PH / 2 + .02, py - PH / 2 - .02].forEach((y, i) => { put(g, cyl(.07, .07, PW + .34, wood, 16), [0, y, .03], [0, 0, Math.PI / 2]); [-1, 1].forEach(s => blob(g, wood, [s * (PW / 2 + .2), y, .03], [.09, .09, .09])); });
    put(g, cyl(.008, .008, .5, fixed(0x9a6a3a), 4), [-.2, py + PH / 2 + .2, .02], [0, 0, -.8]); put(g, cyl(.008, .008, .5, fixed(0x9a6a3a), 4), [.2, py + PH / 2 + .2, .02], [0, 0, .8]);
    [-1, 1].forEach(s => { put(g, cone(.11, .34, feath, 8), [s * .5, py + PH / 2 + .2, -.02], [0, 0, -s * .35]); blob(g, feath, [s * .7, py + .1, .02], [.1, .32, .14], [0, 0, s * .2]); put(g, cyl(.03, .03, .16, pl(0xf0a030), 8), [s * .2, .1, .1]); blob(g, pl(0xf0a030), [s * .2, .03, .16], [.1, .03, .1]); });
    // the legs below the bottom roller
    const fz = .075, surf = flatS(0, py + PH * .3, fz);
    [-1, 1].forEach(s => { put(g, tor(.13, .02, fixed(0x8a5a38)), [s * .2, py + PH * .3, fz + .005]); });
    put(g, cone(.06, .14, pl(0xf0a030), 4), [0, py + PH * .22, fz + .03], [Math.PI, 0, 0]).scale.z = .5;
    const eyes = face(g, surf, { er: .085, gap: .2, v: 0, mouth: 'none', by: .14, bx: .14 });
    if (R1) { const br = new T.Group(); put(br, cyl(.03, .03, .5, pl(0x8a5a38), 10), [0, .1, 0]); put(br, cone(.05, .16, fixed(0x1a1a22), 10), [0, -.22, 0], [Math.PI, 0, 0]); br.position.set(-.86, .9, .3); br.rotation.z = -.4; g.add(br);
      const cap = new T.Group(), m = pl(0x2a2a38, { rough: .7 }); K.sq(cap, m, [0, .12, 0], [.6, .3, .5], .4); K.sq(cap, m, [0, .3, -.04], [.5, .14, .4], .4); [-1, 1].forEach(s => blob(cap, m, [s * .3, .06, -.24], [.04, .2, .03], [0, 0, s * .3])); cap.position.set(0, py + PH / 2 + .12, 0); g.add(cap); }
    if (R2) [-1, 1].forEach(s => { put(g, cyl(.01, .01, .5, pl(0xd8283c), 6), [s * (PW / 2 + .2), py - PH / 2 - .3, .03]); blob(g, pl(0xd8283c), [s * (PW / 2 + .2), py - PH / 2 - .58, .03], [.05, .1, .05]); });
    if (L) { frame(g, 0, py, .09, PW + .02, PH + .02); [py + PH / 2 + .02, py - PH / 2 - .02].forEach(y => [-1, 1].forEach(s => { blob(g, goldM(), [s * (PW / 2 + .2), y, .03], .11); blob(g, gemM(GEMS[s > 0 ? 0 : 1]), [s * (PW / 2 + .2), y, .13], .05); })); stars(g, py + PH / 2 + .5, 1.45); }
    if (sp.rank >= .55) brows(g, surf, .2, .2, .2);
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, py + PH / 2 + (R1 ? .5 : .35), 0, 0];
    return alive(g, eyes);
  }

  /* キテイヅル (Lv.13–15): the referee of the 1998 rules — its body IS the wall (牌墙: two layers of face-down tiles, the jade backs), the
     crane's neck rising from behind it with the red crown. R a whistle and the rule book, SR the crane mandarin square (仙鹤补子, the badge
     of the first civil rank) on a black official's robe, SSR gold */
  function wall(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), white = pl(0xfbfaf4), blk = pl(0x26262e);
    // thin legs and feet
    [-1, 1].forEach(s => { put(g, cyl(.035, .035, .3, pl(0x5a5a6a), 8), [s * .3, .15, .02]); blob(g, pl(0x5a5a6a), [s * .3, .03, .1], [.12, .03, .14]); });
    if (R2) { const rb = pl(0x1e1e2a, { rough: .7 }); K.sq(g, rb, [0, .75, -.06], [1.56, .9, .7], .4); }
    // the wall: 4 stacks of 2 tiles (backs to the front), on a little ledge
    const back = fixed(JADE, { rough: .3 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const t = new T.Group(); K.sq(t, fixed(IVORY, { rough: .35 }), [0, 0, -.08], [.3, .2, .16], .3); K.sq(t, back, [0, 0, .06], [.3, .2, .16], .3); t.position.set(-.48 + i * .32, .44 + j * .22, .18); t.rotation.x = -Math.PI / 2 + Math.PI / 2; g.add(t);
      t.children.forEach(ch => { ch.scale.set(.15, .12, .1); }); }
    // the crane's body behind, the wings at the sides, the tail of black feathers
    blob(g, white, [0, .92, -.2], [.62, .5, .46]); [-1, 1].forEach(s => blob(g, white, [s * .64, .96, -.16], [.16, .36, .32], [0, 0, s * .45]));
    [-.3, 0, .3].forEach(a => blob(g, blk, [Math.sin(a) * .3, .9, -.62], [.1, .3, .06], [-.6, 0, a]));
    // the neck and head
    { const cv = new T.CatmullRomCurve3([V3(0, 1.2, -.14), V3(0, 1.5, .02), V3(0, 1.8, -.06), V3(0, 2.02, .02)]); g.add(mesh(new T.TubeGeometry(cv, 24, .12, 14, false), white)); }
    const hc = V3(0, 2.1, .04), HR = [.34, .3, .3]; blob(g, white, [hc.x, hc.y, hc.z], HR); blob(g, pl(0xd8283c), [0, 2.34, -.02], [.14, .07, .12]);
    blob(g, blk, [0, 1.86, .04], [.16, .14, .12]);
    put(g, cone(.06, .5, pl(0x8a8a6a), 12), [0, 2.0, .5], [Math.PI / 2 + .3, 0, 0]);
    const eyes = face(g, ell(hc, HR), { er: .07, gap: .15, v: .04, mouth: 'none', by: .08, bx: .09 }); brows(g, ell(hc, HR), .15, .14, .2);
    if (R1) { const wh = new T.Group(); put(wh, tor(.14, .012, pl(0xd8283c)), [0, 0, 0], [Math.PI / 2 - .3, 0, 0]); put(wh, cyl(.008, .008, .3, pl(0xd8283c), 4), [0, -.16, .14], [.3, 0, 0]); K.sq(wh, fixed(0xc8ced8, { rough: .25 }), [0, -.32, .2], [.14, .08, .08], .4); wh.position.set(0, 1.36, .02); g.add(wh);
      const bk = new T.Group(); K.sq(bk, pl(0xc8202e), [0, 0, 0], [.34, .44, .1], .3); K.sq(bk, fixed(0xfff8e8), [.03, 0, 0], [.3, .4, .08], .3); bk.position.set(-.86, .9, .3); bk.rotation.set(-.2, .3, .2); g.add(bk); }
    if (R2) { const bz = noShadow(mesh(new T.PlaneGeometry(.5, .5), K.decal('gb-buzi', 160, 160, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#d8a43a'; x.fillRect(4, 4, W - 8, W - 8); x.fillStyle = '#1e3a6a'; x.fillRect(14, 14, W - 28, W - 28);
        x.fillStyle = '#fbfaf4'; x.beginPath(); x.ellipse(W * .5, W * .55, W * .2, W * .1, -.3, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fbfaf4'; x.beginPath(); x.moveTo(W * .6, W * .5); x.quadraticCurveTo(W * .7, W * .3, W * .55, W * .25); x.stroke();
        x.fillStyle = '#d8283c'; x.beginPath(); x.arc(W * .55, W * .24, 6, 0, 7); x.fill(); x.fillStyle = '#e85a3a'; x.beginPath(); x.arc(W * .25, W * .28, 12, 0, 7); x.fill();
        x.strokeStyle = '#6ac8d8'; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(W * (.25 + i * .25), W * .86, 12, Math.PI, 0); x.stroke(); } }))); bz.position.set(0, .72, .3); g.add(bz); }
    if (L) { frame(g, 0, .55, .34, 1.36, .5); stars(g, 2.5, 1.3); }
    g.userData.head = [1.1, .7, .1]; g.userData.top = [0, 2.5, 0, 0];
    return alive(g, eyes);
  }

  /* ハチテントラ (Lv.16–18): the 8-point minimum — the tiger IS a flip scoreboard (计分牌) standing on its legs, the big digits showing "8",
     tiger stripes on the frame, round ears, a striped tail. R the 王 on its brow and a stopwatch, SR a champion's sash and red cape, SSR gold */
  const digitTex = (d, gold) => K.decal('gb-dig' + d + (gold ? 'g' : ''), 128, 180, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = gold ? '#fff2c0' : '#fbfaf4'; x.fillRect(4, 4, W - 8, H - 8); x.fillStyle = '#9aa0b0'; x.fillRect(4, H / 2 - 2, W - 8, 4);
    x.fillStyle = d === '8' ? '#c8202e' : '#1a1a22'; x.font = '900 150px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d, W / 2, H / 2 + 8); });
  function score(sp, tier) {
    const L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), org = pl(0xffa040), blk = pl(0x2a2a38), cream = pl(0xfff4e6);
    // the frame: a box with the face on the top board, two digit cards below
    K.sq(g, org, [0, 1.12, 0], [1.4, 1.5, .5], .25);
    K.sq(g, cream, [0, 1.56, .2], [1.1, .5, .14], .4);
    [[-.27, '0'], [.27, '8']].forEach(([x0, d]) => { K.sq(g, fixed(0x3a3a48), [x0, .86, .2], [.5, .7, .1], .2); const p = noShadow(mesh(new T.PlaneGeometry(.44, .62), digitTex(d, false))); p.position.set(x0, .86, .26); g.add(p);
      [-1, 1].forEach(s => put(g, cyl(.02, .02, .06, fixed(0x9aa0b0), 8), [x0 + s * .14, 1.2, .26], [Math.PI / 2, 0, 0])); });
    // the stripes on the sides and top, the round ears, legs and the tail
    [-1, 1].forEach(s => { [0, 1, 2].forEach(i => blob(g, blk, [s * .7, .7 + i * .34, .05], [.03, .08, .2], [0, 0, s * .2])); blob(g, org, [s * .52, 1.96, -.04], [.18, .18, .1]); blob(g, pl(0xffd0b0), [s * .52, 1.96, .02], [.1, .1, .05]);
      blob(g, org, [s * .4, .2, .06], [.2, .2, .22]); blob(g, org, [s * .82, 1.0, .08], [.12, .24, .12], [0, 0, s * .5]); });
    [-.3, 0, .3].forEach(x0 => blob(g, blk, [x0, 1.88, .1], [.04, .03, .16]));
    for (let i = 0; i < 6; i++) { const a = i / 5; blob(g, i % 2 ? blk : org, [.5 + a * .4, .4 + a * .6, -.3 - Math.sin(a * 3) * .1], [.09, .09, .09]); }
    const surf = flatS(0, 1.56, .275);
    blob(g, fixed(INK), [0, 1.48, .28], [.05, .035, .02]);
    const eyes = face(g, surf, { er: .085, gap: .24, v: .04, mouth: 'w', mw: .08, my: .18, by: .1, bx: .16 }); brows(g, surf, .24, .17, .35);
    if (R1) { [0, -.05, -.1].forEach(dy => blob(g, blk, [0, 1.74 + dy, .28], [dy === -.05 ? .06 : .08, .012, .01])); blob(g, blk, [0, 1.69, .28], [.012, .055, .01]);
      const sw = new T.Group(); put(sw, cyl(.15, .15, .06, fixed(0xc8ced8, { rough: .25 }), 24), [0, 0, 0], [Math.PI / 2, 0, 0]); put(sw, cyl(.13, .13, .062, fixed(0xfbfaf4), 24), [0, 0, 0], [Math.PI / 2, 0, 0]); put(sw, mesh(new T.BoxGeometry(.012, .1, .01), fixed(0xc8202e)), [0, .04, .035]); blob(sw, fixed(0xc8ced8), [0, .18, 0], [.04, .04, .04]);
      sw.position.set(-.92, .86, .3); g.add(sw); }
    if (R2) { const gm = pl(0xffd65a); put(g, mesh(new T.BoxGeometry(1.44, .1, .52), pl(0xc8202e, { rough: .6 })), [0, .44, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(g, pl(0xc8202e), [.55 + Math.cos(a) * .1, 1.56 + Math.sin(a) * .1, .3], [.06, .06, .02]); } blob(g, gm, [.55, 1.56, .32], [.07, .07, .03]); }
    if (L) { const hg = new T.Group(); HATS.crown(hg, [0xffd65a, 0xffffff], true); hg.scale.setScalar(.6); hg.position.set(0, 1.92, .0); g.add(hg); stars(g, 2.3, 1.45); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, 2.2, 0, 0];
    return alive(g, eyes);
  }

  /* スーシードラ (Lv.19–20, UR): 大四喜 (88 points) — a dragon whose body IS the four wind tiles 東南西北 in a curling chain, the head a
     golden-green dragon's with horns and whiskers. R it holds the wind disc (圈风), SR the imperial yellow dragon robe's collar and sleeves,
     UR gold tiles, a crown, the cape and the stars */
  function winds(sp, tier) {
    const m = sp.m, L = tier >= 3, R1 = tier >= 1, R2 = tier >= 2, g = new T.Group(), scale = pl(0x2f9a6a, { rough: .55 }), gold = goldM();
    const segs = [['E', 0, .78, .1, 0, 1.0], ['S', -.72, .62, -.16, .5, .78], ['W', -1.12, 1.02, -.42, .8, .68], ['N', -1.08, 1.5, -.78, 1.0, .58]];
    segs.forEach(([f, x0, y0, z0, ry, s]) => { const t = tile(f, .78 * s, 1.0 * s, .44 * s, { gold: L }); t.position.set(x0, y0, z0); t.rotation.set(0, ry, f === 'E' ? 0 : .25); g.add(t); });
    put(g, cone(.09, .26, L ? gold : pl(0xd8283c), 8), [-.9, 1.92, -1.0], [0, 0, -.4]);
    [-1, 1].forEach(s => { blob(g, scale, [s * .3, .1, .14], [.17, .1, .22]); [-1, 0, 1].forEach(k => put(g, cone(.03, .09, fixed(0xfffaf0), 8), [s * .3 + k * .07, .07, .36], [Math.PI / 2, 0, 0]));
      blob(g, scale, [s * .5, .86, .22], [.11, .22, .11], [0, 0, s * .6]); });
    // the head
    const hc = V3(0, 1.66, .14), HR = [.52, .46, .46]; blob(g, scale, [hc.x, hc.y, hc.z], HR);
    K.sq(g, pl(0xd8f0c8), [0, 1.48, .5], [.5, .26, .34], .5); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .09, 1.53, .68], [.03, .02, .012]));
    [-1, 1].forEach(s => { put(g, cone(.07, .4, L ? gold : fixed(0xfff4dc), 12), [s * .26, 2.1, .02], [-.3, 0, -s * .35]);
      put(g, cyl(.012, .006, .46, pl(0xffd65a), 6), [s * .38, 1.46, .56], [0, 0, s * 1.3]);
      [0, 1, 2].forEach(i => put(g, cone(.06, .18, pl(0x1e7a50), 8), [s * .48, 1.86 - i * .2, -.06], [0, 0, -s * (1.4 + i * .15)])); });
    const surf = ell(hc, HR);
    const eyes = face(g, surf, { er: .1, gap: .22, v: .1, mouth: 'none', by: .14, bx: .12 }); brows(g, surf, .22, .3, .18);
    if (R1) { const d = new T.Group(); put(d, cyl(.26, .26, .05, L ? gold : fixed(0x7a1726, { rough: .4 }), 32), [0, 0, 0], [Math.PI / 2, 0, 0]);
      const fd = noShadow(mesh(new T.CircleGeometry(.24, 32), K.decal('gb-wind', 160, 160, (x, W) => { x.clearRect(0, 0, W, W); x.fillStyle = '#f8f0dc'; x.beginPath(); x.arc(W / 2, W / 2, W * .48, 0, 7); x.fill(); x.fillStyle = '#1a1a22'; x.font = `900 36px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        [['東', 0, -1], ['南', 1, 0], ['西', 0, 1], ['北', -1, 0]].forEach(([c, u, v]) => x.fillText(c, W / 2 + u * W * .3, W / 2 + v * W * .3)); x.fillStyle = '#c8202e'; x.beginPath(); x.arc(W / 2, W / 2, 10, 0, 7); x.fill(); })));
      fd.position.z = .03; d.add(fd); d.position.set(.74, .66, .42); d.rotation.y = -.2; g.add(d); }
    if (R2) { const yl = pl(0xf0c020, { rough: .6 }); put(g, tor(.4, .1, yl), [0, 1.18, .14], [Math.PI / 2 - .15, 0, 0]); [-1, 1].forEach(s => blob(g, yl, [s * .54, .78, .26], [.15, .14, .15]));
      [0, 1, 2, 3, 4].forEach(i => { const a = -1 + i * .5; blob(g, pl(0x2a5ad8), [Math.sin(a) * .4, 1.14, .14 + Math.cos(a) * .38], [.04, .04, .02]); }); }
    if (L) { const hg = new T.Group(); HATS.crown(hg, [0xffd65a, 0xffffff], true); hg.scale.setScalar(.7); hg.position.set(0, 2.08, .06); g.add(hg); stars(g, 2.45, 1.5); }
    g.userData.head = [1.3, .8, .1]; g.userData.top = [0, L ? 2.5 : 2.3, 0, 0];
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
  const BODIES = { hatsu, flower, coin, scroll, wall, score, winds };
  AtlasBoss3D.body('gbmj', (sp, tier) => { const b = (BODIES[sp.m.body] || hatsu)(sp, tier); return treasure(b, tier); });
})();
