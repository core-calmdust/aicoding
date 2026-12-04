/* Avatar species — the AI bosses (AtlasNPC.BOSSES, atlas/npc/roster.js): one boss per 3 AI levels of every game,
   modelled on the game's homeland or a person from its history. Same soft-plush idiom as the other creatures,
   built from a compact spec so ~170 of them stay consistent:
     m = { a: animal, c: [body, belly/face, accent], hat, hc: [hat colour, trim], held, ex: [extras], eyes, mouth }
   Tiers: 2 = SR (won by beating the boss), 3 = SSR / UR (gacha; the deluxe outfit: gold trim, gems, a cape for the
   strongest; UR also gets the star aura). The plush keeps its own colours in every tier (no gold repaint). */
(function () {
  'use strict';
  if (!window.Avatars3D || !window.AtlasNPC || !AtlasNPC.BOSSES) return;
  const K = Icons3D.KIT, T = K.T, V3 = K.V3, soft = K.soft, blob = K.blob, mesh = K.mesh, M = K.M, ell = K.ell, face = K.face, alive = K.alive, puck = K.puck, INK = K.INK, noShadow = K.noShadow;
  const D = Avatars3D.define;
  const shade = (hex, k) => { const c = new T.Color(hex), h = {}; c.getHSL(h); c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l + k))); return c.getHex(); };
  const pl = (hex, o = {}) => soft(hex, Object.assign({ under: shade(hex, -.12), uk: .45 }, o));
  const fixed = (hex, o) => { const m = soft(hex, o); m.userData.soft = false; return m; };
  const goldM = () => fixed(0xffd65a, { under: 0xffa040, uk: .4, sheen: 0xfff3c0, sheenK: .6, glow: .1, rough: .55 });
  const gemM = hex => fixed(hex, { rough: .3, rim: .35, glow: .14 });
  const cone = (r, h, m, seg = 32) => mesh(new T.ConeGeometry(r, h, seg), m);
  const cyl = (r0, r1, h, m, seg = 32) => mesh(new T.CylinderGeometry(r0, r1, h, seg), m);
  const tor = (R, r, m, arc) => mesh(new T.TorusGeometry(R, r, 12, 44, arc || Math.PI * 2), m);
  const put = (g, o, p, rot, sc) => { o.position.set(...p); if (rot) o.rotation.set(...rot); if (sc) Array.isArray(sc) ? o.scale.set(...sc) : o.scale.setScalar(sc); g.add(o); return o; };

  /* ---------------- mahjong tiles (麻雀 riichi/, 2026-11-28 ユーザー「アトラモのデザインはもっと麻雀をモチーフに」) ----------------
     a small ivory tile with the deep blue back of riichi/'s table and a painted face: 中 · 發 · 白 · 一索 (the bird) · 五筒 · 一筒 */
  const TFACE = {};
  const tfTex = f => TFACE[f] || (TFACE[f] = (() => {
    const W = 128, H = 172, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, W, H);
    const R = '#d8283c', G = '#1e8a50', Bl = '#2a477a';
    const ring = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#f6f1e4'; x.beginPath(); x.arc(cx, cy, r * .62, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r * .3, 0, 7); x.fill(); };
    const glyph = (ch, col) => { x.fillStyle = col; x.font = '900 104px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, W / 2, H / 2 + 6); };
    if (f === 'chun') glyph('中', R);
    else if (f === 'hatsu') glyph('發', G);
    else if (f === 'haku') { x.strokeStyle = Bl; x.lineWidth = 9; x.strokeRect(24, 30, W - 48, H - 60); }
    else if (f === 'p5') { [[34, 42], [94, 42], [34, 130], [94, 130]].forEach(([u, v]) => ring(u, v, 24, G)); ring(64, 86, 26, R); }
    else if (f === 'p1') { ring(64, 86, 50, Bl); x.fillStyle = R; x.beginPath(); x.arc(64, 86, 14, 0, 7); x.fill(); }
    else if (f === 's1') {   // 一索: the little bird
      x.fillStyle = G; x.beginPath(); x.ellipse(64, 96, 30, 36, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(40, 120); x.lineTo(16, 150); x.lineTo(50, 132); x.fill(); x.beginPath(); x.moveTo(88, 120); x.lineTo(112, 150); x.lineTo(78, 132); x.fill();
      x.fillStyle = R; x.beginPath(); x.arc(64, 54, 18, 0, 7); x.fill(); x.beginPath(); x.moveTo(78, 50); x.lineTo(98, 56); x.lineTo(78, 62); x.fill();
      x.fillStyle = '#f6f1e4'; x.beginPath(); x.arc(68, 50, 5, 0, 7); x.fill(); x.fillStyle = Bl; x.fillRect(46, 84, 36, 8); x.fillRect(46, 102, 36, 8);
    }
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })());
  // mjT(f, s): a tile s tall, face toward +z, centre at the origin
  const mjT = (f, s = .4) => { const g = new T.Group(), w = s * .75, d = s * .55;
    K.sq(g, fixed(0xf6f1e4, { rough: .35 }), [0, 0, d * .18], [w, s, d * .64], .3); K.sq(g, fixed(0x2a477a, { rough: .3 }), [0, 0, -d * .3], [w, s, d * .4], .3);
    if (f) { const pm = M({ map: tfTex(f), roughness: .45 }); const pf = mesh(new T.PlaneGeometry(w * .84, s * .86), pm); pf.position.z = d * .5 + .004; noShadow(pf); g.add(pf); }
    return g; };

  /* ---------------- hats (local: brim centre at the origin, on top of the head) ---------------- */
  const HATS = {
    crown(g, c, L) { const cr = K.crown(L ? goldM() : pl(c[0]), gemM(L ? 0xff5a8a : 0x5ec8ff), .78); g.add(cr); },
    bigcrown(g, c, L) {
      const gm = L ? goldM() : pl(c[0]); put(g, cyl(.5, .46, .36, gm), [0, .18, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(g, cone(.12, .34, gm, 12), [Math.cos(a) * .48, .5, Math.sin(a) * .48]); blob(g, gemM(i % 2 ? 0xff5a8a : 0x5ec8ff), [Math.cos(a) * .5, .7, Math.sin(a) * .5], .07); }
      blob(g, gemM(0xff3d6e), [0, .2, .5], [.1, .12, .05]); put(g, tor(.5, .07, gm), [0, 0, 0], [Math.PI / 2, 0, 0]);
    },
    turban(g, c, L) {
      const m = pl(c[0]); [0, .14, .27].forEach((y, i) => put(g, tor(.44 - i * .07, .16, m), [0, y + .08, 0], [Math.PI / 2, 0, 0]));
      blob(g, m, [0, .32, 0], [.32, .2, .32]); blob(g, gemM(L ? 0xff3d6e : 0x46c8a0), [0, .2, .55], [.1, .12, .05]);
      const f = blob(g, pl(c[1] || 0xffffff), [.04, .62, .42], [.06, .26, .04], [-.3, 0, -.25]); if (L) blob(g, goldM(), [0, .2, .52], .13).scale.z = .3;
    },
    fez(g, c) { put(g, cyl(.3, .38, .5, pl(c[0])), [0, .25, 0]); blob(g, pl(c[0]), [0, .5, 0], [.3, .04, .3]); put(g, cyl(.012, .012, .36, fixed(INK)), [.22, .42, .1], [0, 0, .5]); blob(g, pl(c[1] || 0x222233), [.36, .26, .1], [.05, .1, .05]); },
    kabuto(g, c, L) {
      const m = pl(c[0], { rough: .6 }), gm = L ? goldM() : pl(c[1] || 0xffd65a);
      blob(g, m, [0, .16, 0], [.58, .4, .58]); put(g, tor(.6, .08, m), [0, .02, 0], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { const h = put(g, tor(.36, .05, gm, Math.PI * .55), [s * .12, .5, .44], [0, 0, s > 0 ? -.2 : Math.PI * .45 + .2]); });
      blob(g, gm, [0, .32, .52], [.1, .1, .05]); [-1, 1].forEach(s => blob(g, m, [s * .62, -.02, -.1], [.12, .22, .32], [0, 0, s * .5]));
    },
    eboshi(g, c) { const m = pl(c.auto ? 0x2a2a38 : c[0], { rough: .7 }); blob(g, m, [0, .3, -.05], [.34, .5, .34], [-.25, 0, 0]); blob(g, m, [0, .74, -.24], [.2, .18, .2]); },
    helmet(g, c, L) {
      const m = L ? goldM() : pl(c[1] || 0xc8ccd8, { rough: .5 }), cr = pl(c[0]);
      blob(g, m, [0, .16, 0], [.56, .42, .56]); put(g, tor(.56, .06, m), [0, .02, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) { const z = .44 - i * .15; blob(g, cr, [0, .56 + Math.sin(i / 6 * Math.PI) * .2, z], [.07, .2, .1]); }
    },
    viking(g, c, L) {
      const m = pl(c[1] || 0xc0c4d0, { rough: .5 }), hm = L ? goldM() : pl(0xfff4dc);
      blob(g, m, [0, .16, 0], [.56, .42, .56]); put(g, tor(.56, .07, m), [0, .02, 0], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => { const h = put(g, cone(.11, .55, hm, 16), [s * .6, .45, 0], [0, 0, -s * .7]); });
    },
    mitre(g, c, L) {
      const m = pl(c[0] || 0xfaf6ee), tm = L ? goldM() : pl(c[1] || 0xffd65a);
      const b = blob(g, m, [0, .5, 0], [.34, .6, .2]); put(g, cyl(.36, .36, .14, tm), [0, .06, 0]); blob(g, tm, [0, .5, .19], [.05, .5, .03]); blob(g, tm, [0, .62, .2], [.2, .04, .03]);
    },
    wizard(g, c, L) { const m = pl(c[0]); put(g, tor(.56, .1, m), [0, .02, 0], [Math.PI / 2, 0, 0]); blob(g, m, [0, .04, 0], [.62, .06, .62]); const cn = put(g, cone(.4, 1.0, m), [0, .52, -.04], [-.18, 0, .1]); blob(g, L ? goldM() : pl(c[1] || 0xffd65a), [.06, 1.0, -.14], .08); },
    tophat(g, c, L) { const m = pl(c[0] || 0x2a2a38, { rough: .6 }); blob(g, m, [0, .02, 0], [.6, .05, .6]); put(g, cyl(.34, .36, .62, m), [0, .33, 0]); put(g, cyl(.365, .365, .12, L ? goldM() : pl(c[1] || 0xff6b7a)), [0, .1, 0]); },
    laurel(g, c, L) {
      const m = L ? goldM() : pl(c.auto ? 0x6ad37a : c[0]);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 1.8 - Math.PI * .4 + Math.PI / 2; if (Math.abs(Math.cos(a - Math.PI / 2)) > .97) continue; blob(g, m, [Math.cos(a) * .5, .08, Math.sin(a) * .5], [.09, .05, .16], [0, -a, .5]); }
    },
    nemes(g, c, L) {
      const a = pl(c[0] || 0x3a6ad8), b = L ? goldM() : pl(c[1] || 0xffd65a);
      blob(g, a, [0, .08, -.06], [.66, .34, .66]); put(g, cyl(.64, .64, .12, b), [0, .02, 0]);
      [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) blob(g, i % 2 ? b : a, [s * .62, -.28 - i * .17, .18], [.16, .1, .2]); });
      blob(g, b, [0, .3, .58], [.07, .14, .05]); blob(g, gemM(0xff3d6e), [0, .42, .6], .05);
    },
    tricorne(g, c, L) {
      const m = pl(c[0] || 0x2a2a38, { rough: .65 }); blob(g, m, [0, .2, 0], [.38, .26, .38]);
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2; blob(g, m, [Math.cos(a) * .4, .14, Math.sin(a) * .4], [.38, .14, .14], [0, -a + Math.PI / 2, 0]); }
      put(g, tor(.48, .03, L ? goldM() : pl(c[1] || 0xffd65a)), [0, .14, 0], [Math.PI / 2, 0, 0]);
    },
    kasa(g, c) { const m = pl(c[0] || 0xe8c878, { rough: .9 }); const cn = put(g, cone(.82, .42, m, 40), [0, .2, 0]); blob(g, m, [0, .44, 0], .06); },
    feathers(g, c, L) {
      put(g, tor(.56, .07, pl(c[1] || 0xff6b7a)), [0, .02, 0], [Math.PI / 2, 0, 0]);
      [-.5, -.25, 0, .25, .5].forEach((a, i) => blob(g, pl(i % 2 ? (c[0] || 0xffd65a) : (c[2] || 0x46a0ff)), [Math.sin(a) * .5, .45 + (i === 2) * .1, -Math.cos(a) * .3], [.08, .36, .04], [0, a, -a * .5]));
      if (L) blob(g, goldM(), [0, .06, .56], [.1, .1, .05]);
    },
    hood(g, c) { const m = pl(c[0]); blob(g, m, [0, -.34, -.16], [.95, .84, .82]); put(g, cone(.2, .4, m, 16), [0, .3, -.6], [-1.1, 0, 0]); },
    mortar(g, c, L) { const m = pl(c[0] || 0x2a2a38); put(g, cyl(.36, .38, .24, m), [0, .1, 0]); const b = put(g, mesh(new T.BoxGeometry(.9, .05, .9), m), [0, .25, 0], [0, Math.PI / 4, 0]); blob(g, L ? goldM() : pl(c[1] || 0xffd65a), [.3, .14, .3], [.05, .2, .05]); },
    beret(g, c) { const m = pl(c[0]); blob(g, m, [0, .1, 0], [.56, .17, .54]); blob(g, m, [0, .27, 0], .06); },
    bandana(g, c) { const m = pl(c[0]); put(g, tor(.56, .1, m), [0, .02, 0], [Math.PI / 2, 0, 0]); blob(g, m, [0, .2, 0], [.5, .2, .5]); blob(g, m, [-.2, -.05, -.56], [.08, .2, .05], [0, 0, .5]); blob(g, m, [.0, -.1, -.58], [.08, .22, .05], [0, 0, -.3]); },
    halo(g, c) { const r = tor(.42, .07, fixed(0xfff2a8, { glow: .6 })); r.rotation.x = Math.PI / 2 - .5; r.position.y = .45; noShadow(r); g.add(r); },
    tiara(g, c, L) { const m = L ? goldM() : pl(c[0] || 0xffd65a); put(g, tor(.46, .05, m, Math.PI), [0, .06, 0], [Math.PI / 2 - .2, 0, 0]); [-.7, 0, .7].forEach((a, i) => blob(g, gemM(i === 1 ? 0xff6fa8 : 0x6fc8ff), [Math.sin(a) * .46, .2 + (i === 1) * .1, Math.cos(a) * .42], .07)); },
    antlers(g, c) { const m = pl(c[0] || 0xc89a6a); [-1, 1].forEach(s => { put(g, cyl(.05, .07, .5, m, 10), [s * .3, .25, -.05], [0, 0, -s * .4]); put(g, cyl(.04, .05, .3, m, 10), [s * .52, .5, -.05], [0, 0, -s * 1.1]); put(g, cyl(.04, .05, .28, m, 10), [s * .38, .58, -.05], [0, 0, s * .2]); }); },
    cap(g, c) { const m = pl(c[0]); blob(g, m, [0, .12, 0], [.52, .3, .52]); blob(g, m, [0, .02, .52], [.34, .04, .26]); },
    straw(g, c) { const m = pl(c[0] || 0xf0d080, { rough: .95 }); blob(g, m, [0, .02, 0], [.8, .05, .8]); blob(g, m, [0, .2, 0], [.42, .22, .42]); put(g, cyl(.43, .43, .08, pl(c[1] || 0xff6b7a)), [0, .1, 0]); },
    gat(g, c) { const m = fixed(0x26262e, { rough: .5 }); const br = put(g, cyl(.8, .8, .02, M({ color: 0x26262e, transparent: true, opacity: .55, roughness: .6 }), 40), [0, .06, 0]); put(g, cyl(.26, .3, .44, m), [0, .3, 0]); put(g, cyl(.31, .31, .06, pl(c[0] || 0x8a5a3a)), [0, .1, 0]); },
    ushanka(g, c) { const m = pl(c[0] || 0x8a6a50), f = pl(c[1] || 0xfff4e6); blob(g, m, [0, .14, -.02], [.6, .34, .6]); blob(g, f, [0, .14, .44], [.5, .16, .14]); [-1, 1].forEach(s => blob(g, f, [s * .66, -.22, 0], [.16, .3, .26])); },
    bearskin(g, c) { const m = pl(0x1e1e26, { rough: .95 }); blob(g, m, [0, .5, -.04], [.48, .72, .48]); put(g, tor(.5, .03, pl(c[1] || 0xffd65a)), [0, -.04, .1], [Math.PI / 2 - .5, 0, 0]); },
    kokoshnik(g, c, L) { const m = L ? goldM() : pl(c[0] || 0xd83a4a); const k = mesh(new T.CircleGeometry(.5, 32, 0, Math.PI), m); k.material.side = T.DoubleSide; put(g, k, [0, .02, .3], [-.25, 0, 0]); [-.5, 0, .5].forEach(a => blob(g, gemM(0x6fc8ff), [Math.sin(a) * .3, .22 + Math.cos(a) * .12, .38], .06)); },
    bonnet(g, c) { const m = pl(c[0] || 0xfff4f8); blob(g, m, [0, .0, -.12], [.66, .6, .5]); put(g, tor(.6, .06, pl(c[1] || 0xff8fb0)), [0, -.05, .1], [Math.PI / 2 - .6, 0, 0]); blob(g, pl(c[1] || 0xff8fb0), [.5, -.5, .4], [.1, .1, .06]); },
    flowers(g, c) { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; blob(g, pl([0xff8fb0, 0xffd65a, 0xffffff][i % 3]), [Math.cos(a) * .52, .06, Math.sin(a) * .52], .11); } },
    // 麻雀 (riichi/): a crown of the three dragons (白・發・中) on a red-lacquer band; the deluxe outfit's band is gold
    sangen(g, c, L) { const bm = L ? goldM() : pl(c[0] || 0xd8283c, { rough: .45 }); put(g, cyl(.5, .47, .2, bm), [0, .1, 0]); put(g, tor(.5, .05, L ? goldM() : pl(0xffd65a)), [0, .2, 0], [Math.PI / 2, 0, 0]);
      [['haku', -.62], ['chun', 0], ['hatsu', .62]].forEach(([f, a]) => { const t = mjT(f, f === 'chun' ? .5 : .42); t.position.set(Math.sin(a) * .44, f === 'chun' ? .45 : .4, Math.cos(a) * .44); t.rotation.set(-.12, a, 0); g.add(t); });
      if (L) [-1.2, 1.2].forEach(a => blob(g, gemM(0xff3d6e), [Math.sin(a) * .5, .1, Math.cos(a) * .5], .06)); },
    // a hachimaki (headband) with a little 一索 — the bird tile — on the forehead
    mjband(g, c) { put(g, tor(.56, .07, pl(0xfffaf2)), [0, -.02, 0], [Math.PI / 2 - .05, 0, 0]); [-1, 1].forEach(s => blob(g, pl(c[1] || 0xd8283c), [s * .08, -.1, -.6], [.06, .18, .03], [0, 0, s * .5]));
      const t = mjT('s1', .5); t.position.set(0, .12, .6); t.rotation.x = -.25; g.add(t); },
    // a top hat with a band of little tiles (五筒 and 中) instead of the ribbon
    mjtophat(g, c, L) { const m = pl(c[0] || 0x2a2a38, { rough: .6 }); blob(g, m, [0, .02, 0], [.6, .05, .6]); put(g, cyl(.34, .36, .62, m), [0, .33, 0]); put(g, cyl(.365, .365, .05, L ? goldM() : pl(c[1] || 0xd8283c)), [0, .04, 0]);
      [-.75, -.25, .25, .75].forEach((a, i) => { const t = mjT(i % 2 ? 'chun' : 'p5', .27); t.position.set(Math.sin(a) * .38, .2, Math.cos(a) * .37); t.rotation.y = a; g.add(t); }); },
    // a beret with a 發 tile for a pin
    mjberet(g, c) { const m = pl(c[0]); blob(g, m, [0, .1, 0], [.56, .17, .54]); blob(g, m, [0, .27, 0], .06); const t = mjT('hatsu', .38); t.position.set(.24, .2, .44); t.rotation.set(-.25, .35, -.15); g.add(t); },
    none() {},
  };
  /* ---------------- props held in the right paw ---------------- */
  const PROPS = {
    disc(c) { const g = new T.Group(); const p = puck(.26, .1, fixed(0x17181e, { rough: .5 }), .5); g.add(p); const q = puck(.26, .05, fixed(0xfbfaf4), .5); q.position.y = .07; g.add(q); g.rotation.x = 1.2; return g; },
    stone(c) { const g = new T.Group(); blob(g, fixed(c && c[2] === 1 ? 0xfbfaf4 : 0x17181e, { rough: .45 }), [0, 0, 0], [.22, .12, .22], [1.2, 0, 0]); return g; },
    die() { const g = new T.Group(); K.sq(g, fixed(0xfffcf6, { under: 0xc9d6ff, uk: .4 }), [0, 0, 0], [.36, .36, .36], .32); blob(g, fixed(0xff4f68), [0, 0, .182], [.05, .05, .01]); [[-.09, .09], [.09, -.09]].forEach(([x, y]) => blob(g, fixed(0x2a2233), [x, .182, y], [.04, .01, .04])); g.rotation.set(.3, .5, .1); return g; },
    sword(c, L) { const g = new T.Group(); put(g, mesh(new T.BoxGeometry(.08, .8, .03), fixed(0xdfe6f2, { rough: .3 })), [0, .5, 0]); put(g, mesh(new T.BoxGeometry(.32, .06, .08), L ? goldM() : pl(0x8a6a4a)), [0, .1, 0]); put(g, cyl(.04, .04, .2, pl(0x6a4a3a), 8), [0, -.02, 0]); return g; },
    katana(c, L) { const g = new T.Group(); put(g, mesh(new T.BoxGeometry(.06, .9, .025), fixed(0xe8eef8, { rough: .25 })), [0, .56, 0], [0, 0, .06]); put(g, cyl(.09, .09, .04, L ? goldM() : fixed(0x2a2233), 16), [0, .1, 0]); put(g, cyl(.035, .035, .26, pl(0x2a2a38), 8), [0, -.05, 0]); return g; },
    scroll(c) { const g = new T.Group(); put(g, cyl(.08, .08, .42, pl(0xfff4dc), 16), [0, 0, 0], [0, 0, Math.PI / 2]); [-1, 1].forEach(s => put(g, cyl(.05, .05, .08, pl(0x8a5a3a), 10), [s * .25, 0, 0], [0, 0, Math.PI / 2])); return g; },
    staff(c, L) { const g = new T.Group(); put(g, cyl(.04, .05, 1.3, pl(0x9a6a40), 10), [0, .35, 0]); blob(g, L ? gemM(0xff5ac8) : gemM(c ? c[2] || 0x6fc8ff : 0x6fc8ff), [0, 1.06, 0], .14); return g; },
    fan(c, L) { const g = new T.Group(); const f = mesh(new T.CircleGeometry(.4, 24, 0, Math.PI), pl(c ? c[2] || 0xff6b7a : 0xff6b7a)); f.material.side = T.DoubleSide; put(g, f, [0, .02, 0]); if (L) blob(g, goldM(), [0, 0, .01], .05); return g; },
    orb(c, L) { const g = new T.Group(); blob(g, gemM(L ? 0xffe066 : 0x9ad8ff), [0, .1, 0], .2); return g; },
    book(c) { const g = new T.Group(); K.sq(g, pl(c ? c[2] || 0xc85a5a : 0xc85a5a), [0, 0, 0], [.34, .44, .12], .3); K.sq(g, fixed(0xfff8e8), [.03, 0, 0], [.3, .4, .1], .3); return g; },
    flag(c) { const g = new T.Group(); put(g, cyl(.025, .025, 1.0, pl(0x9a6a40), 8), [0, .3, 0]); const f = blob(g, pl(c ? c[2] || 0xff6b7a : 0xff6b7a), [.2, .66, 0], [.2, .14, .03]); return g; },
    goblet(c, L) { const g = new T.Group(); const m = L ? goldM() : pl(0xd8c8a0); put(g, cyl(.15, .04, .2, m, 20), [0, .2, 0]); put(g, cyl(.03, .03, .16, m, 8), [0, .03, 0]); put(g, cyl(.1, .1, .03, m, 16), [0, -.05, 0]); return g; },
    quill() { const g = new T.Group(); blob(g, fixed(0xfffaf0), [0, .3, 0], [.07, .34, .02], [0, 0, -.2]); put(g, cyl(.012, .012, .3, fixed(0x2a2233), 6), [.04, 0, 0], [0, 0, -.2]); return g; },
    // 麻雀 (riichi/, 2026-11-28): a tile with a real face (c.f: the boss's own tile), the merchant's fan of point sticks, the scholar's rule book
    mjface(c, L) { const g = mjT(c && c.f || 'chun', .44); g.rotation.set(-.2, .15, 0); return g; },
    tenbou(c, L) { const g = new T.Group(); [-2, -1, 0, 1, 2].forEach(i => { const st = new T.Group(); K.sq(st, fixed(0xf6f1e4, { rough: .35 }), [0, .26, 0], [.06, .56, .03], .3);
        blob(st, fixed(i === 0 ? 0xd8283c : 0x2a2a38), [0, .4, .018], [.022, .022, .006]); if (i) [.32, .2].forEach(y => blob(st, fixed(0x2a2a38), [0, y, .018], [.014, .014, .005]));
        st.rotation.z = i * .22; g.add(st); });
      blob(g, L ? goldM() : pl(0xd8283c), [0, 0, .02], [.05, .05, .04]); return g; },
    mjbook(c) { const g = new T.Group(); K.sq(g, pl(0x1e6a48), [0, 0, 0], [.34, .44, .12], .3); K.sq(g, fixed(0xfff8e8), [.03, 0, 0], [.3, .4, .1], .3);
      const t = mjT('chun', .2); t.position.set(0, .04, .07); t.scale.z = .4; g.add(t); return g; },
    // a mahjong tile (麻雀 riichi/, 2026-11-27): ivory face with a red 中-like mark, the deep blue back of riichi/'s table
    mjtile(c) { const g = new T.Group(); K.sq(g, fixed(0xf6f1e4, { rough: .35 }), [0, 0, .03], [.3, .4, .14], .3); K.sq(g, fixed(0x2a477a, { rough: .3 }), [0, 0, -.07], [.3, .4, .08], .3);
      blob(g, fixed(c && c[2] === 1 ? 0x1e8a50 : 0xd8283c), [0, .03, .102], [.035, .12, .01]); blob(g, fixed(c && c[2] === 1 ? 0x1e8a50 : 0xd8283c), [0, .02, .102], [.1, .04, .01]); g.rotation.x = -.2; return g; },
    piece(c) { const g = new T.Group(), m = fixed(c && c[2] === 1 ? 0xfbfaf4 : 0x26262e, { rough: .45 }); g.add(puck(.18, .06, m, .5)); blob(g, m, [0, .16, 0], [.08, .12, .08]); blob(g, m, [0, .32, 0], .09); return g; },
    shogi() { const g = K.shogiPiece('王', .34); return g; },
    seeds(c) { const g = new T.Group(); for (let i = 0; i < 6; i++) blob(g, gemM([0x46c8a0, 0xff6b7a, 0x6fb8ff, 0xffd65a][i % 4]), [Math.cos(i) * .1, (i % 3) * .06, Math.sin(i * 2) * .1], .07); return g; },
    sticks(c) { const g = new T.Group(); [-1, 0, 1].forEach(i => { const s = put(g, mesh(new T.BoxGeometry(.06, .5, .03), pl(i ? 0xf0e0c0 : 0x3a2a20)), [i * .07, .2, 0], [0, 0, i * .15]); }); return g; },
    pyramid(c) { const g = new T.Group(); put(g, cone(.24, .3, pl(0xf0d8a0), 4), [0, .12, 0], [0, Math.PI / 4, 0]); return g; },
    paddle(c) { const g = new T.Group(); blob(g, pl(0xc89a6a), [0, .4, 0], [.14, .26, .04]); put(g, cyl(.035, .035, .5, pl(0x9a6a40), 8), [0, 0, 0]); return g; },
    striker() { const g = new T.Group(); g.add(puck(.2, .07, fixed(0xfffaf0, { rough: .4 }), .5)); g.rotation.x = 1.2; return g; },
    hex(c) { const g = new T.Group(); const h = put(g, cyl(.24, .24, .08, pl(c ? c[2] || 0xff6b7a : 0xff6b7a), 6), [0, 0, 0], [1.2, 0, 0]); return g; },
    shield(c, L) { const g = new T.Group(); const d = put(g, cyl(.32, .32, .07, pl(c ? c[2] || 0xc83a4a : 0xc83a4a), 32), [0, 0, 0], [Math.PI / 2, 0, 0]); blob(g, L ? goldM() : pl(0xd8c8a0), [0, 0, .05], [.09, .09, .04]); return g; },
    hammer(c, L) { const g = new T.Group(); put(g, cyl(.035, .04, .5, pl(0x8a5a3a), 8), [0, .1, 0]); K.sq(g, L ? goldM() : pl(0xb8bcc8, { rough: .45 }), [0, .4, 0], [.36, .2, .2], .4); return g; },
    broom(c) { const g = new T.Group(); put(g, cyl(.03, .035, 1.1, pl(0x8a5a3a), 8), [0, .3, 0]); put(g, cone(.16, .36, pl(0xe0b860, { rough: .95 }), 12), [0, -.32, 0], [Math.PI, 0, 0]); return g; },
    tea(c) { const g = new T.Group(); const m = pl(0xd8a040, { rough: .4 }); blob(g, m, [0, .1, 0], [.18, .2, .18]); put(g, cyl(.07, .1, .1, m, 12), [0, .32, 0]); blob(g, m, [.18, .14, 0], [.08, .04, .04]); return g; },
    // (Amazons, 2026-11-11: the archers' bow and the game's fire arrow)
    bow(c, L) {
      const g = new T.Group(), wood = L ? goldM() : pl(c && c[2] ? shade(c[2], -.15) : 0x9a6a40, { rough: .55 });
      put(g, tor(.5, .045, wood, Math.PI * .9), [0, .3, 0], [0, 0, Math.PI * .55]);   // (the limbs: an arc, open to the string)
      [-1, 1].forEach(s => blob(g, wood, [Math.cos(Math.PI * .55 + (s > 0 ? Math.PI * .9 : 0)) * .5, .3 + Math.sin(Math.PI * .55 + (s > 0 ? Math.PI * .9 : 0)) * .5, 0], .06));
      const tip = a => [Math.cos(a) * .5, .3 + Math.sin(a) * .5], t0 = tip(Math.PI * .55), t1 = tip(Math.PI * 1.45);
      const len = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]), str = put(g, cyl(.008, .008, len, fixed(0xfffaf0), 6), [(t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2, 0]);
      str.rotation.z = Math.atan2(t1[1] - t0[1], t1[0] - t0[0]) - Math.PI / 2;
      const ar = PROPS.arrow(c, L); ar.position.set(-.02, .3, .04); ar.rotation.z = -Math.PI / 2; ar.scale.setScalar(.9); g.add(ar);   // (an arrow on the string)
      return g;
    },
    arrow(c, L) {
      const g = new T.Group();
      put(g, cyl(.018, .018, .86, pl(0xc8a070), 8), [0, .2, 0]);                                       // shaft
      put(g, cone(.06, .16, L ? goldM() : fixed(0xd8dce6, { rough: .3 }), 12), [0, .7, 0]);            // head
      blob(g, gemM(0xff7a2a), [0, .7, 0], [.06, .1, .06]).material.emissive = new T.Color(0xff5a1a);   // (the fire on its tip)
      [0, 1, 2].forEach(i => { const f = blob(g, pl(c && c[2] ? c[2] : 0xd83a4a), [0, -.17, 0], [.012, .1, .06]); f.rotation.y = i * Math.PI * 2 / 3; f.position.x = Math.cos(i * 2.09) * .04; f.position.z = Math.sin(i * 2.09) * .04; });   // fletching
      return g;
    },
    none() { return null; },
  };
  /* ---------------- フリックリンクス (golf/, 2026-12-04): the golf parts — dimples, a hex tile of the course, a visor, a club ----------------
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
  /* フリックリンクス (golf/, 2026-12-04 ユーザー「ゴルフをモチーフにしたキャラに」): the bosses ARE golf things (like 麻雀's クジャクパイ) —
     a tee with its ball (Lv.1–3), a scorecard (4–6), a flagstick in the cup (7–9), a hex tile of the course (10–12), a caddie bag
     (13–15), a golf cart (16–18) and the Moon as a golf ball in the green jacket (UR, Alan Shepard 1971). R: + a hat or more kit,
     SR: + the outfit, SSR / UR: gold and the stars. m.gf picks the body; m.c = [main, second, accent] */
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
    const m = sp.m, k = m.gf, L = tier >= 3, R2 = tier >= 2, R1 = tier >= 1, c = m.c, g = new T.Group(), rank = sp.rank || 0;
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
  /* ---------------- the creature ---------------- */
  // animal → ears / snout / extras (a = ears, s = snout, t = tail, w = wings instead of arms)
  const AN = {
    bear: { e: 'round', s: 'muzzle', t: 'nub' }, cat: { e: 'point', s: 'nose', t: 'long', m: 'w' }, fox: { e: 'tall', s: 'fox', t: 'fluffy', m: 'w' },
    dog: { e: 'floppy', s: 'muzzle', t: 'nub' }, rabbit: { e: 'long', s: 'nose', t: 'nub', m: 'w' }, mouse: { e: 'big', s: 'nose', t: 'long', m: 'w' },
    lion: { e: 'round', s: 'muzzle', t: 'long', x: ['mane'] }, tiger: { e: 'round', s: 'muzzle', t: 'long', x: ['stripes'] }, wolf: { e: 'tall', s: 'fox', t: 'fluffy' },
    owl: { e: 'tuft', s: 'beak', t: 'none', w: 1 }, bird: { e: 'none', s: 'beak', t: 'none', w: 1 }, hawk: { e: 'none', s: 'hook', t: 'none', w: 1 },
    ibis: { e: 'none', s: 'long', t: 'none', w: 1 }, penguin: { e: 'none', s: 'beak', t: 'none', w: 1 }, crane: { e: 'none', s: 'long', t: 'none', w: 1, x: ['crest'] },
    elephant: { e: 'elephant', s: 'trunk', t: 'nub' }, frog: { e: 'frog', s: 'none', t: 'none', m: 'smile' }, turtle: { e: 'none', s: 'nose', t: 'nub', x: ['shell'] },
    dragon: { e: 'horns', s: 'snout', t: 'dragon', x: ['spikes'] }, monkey: { e: 'monkey', s: 'nose', t: 'long', x: ['facepatch'] }, sheep: { e: 'floppy', s: 'nose', t: 'nub', x: ['wool'] },
    deer: { e: 'point', s: 'nose', t: 'nub' }, camel: { e: 'point', s: 'muzzle', t: 'nub', x: ['hump'] }, panda: { e: 'round', s: 'nose', t: 'nub', x: ['eyepatch'] },
    tanuki: { e: 'round', s: 'muzzle', t: 'fluffy', x: ['mask'] }, squirrel: { e: 'point', s: 'nose', t: 'squirrel', m: 'w' }, beaver: { e: 'round', s: 'muzzle', t: 'flat', x: ['teeth'] },
    bull: { e: 'floppy', s: 'muzzle', t: 'long', x: ['horns'] }, croc: { e: 'none', s: 'croc', t: 'dragon', x: ['spikes'] }, jackal: { e: 'tall', s: 'fox', t: 'fluffy' },
    hippo: { e: 'round', s: 'hippo', t: 'nub' }, goat: { e: 'floppy', s: 'nose', t: 'nub', x: ['goathorns', 'goatee'] }, seal: { e: 'none', s: 'muzzle', t: 'none', w: 1 },
    horse: { e: 'point', s: 'muzzle', t: 'long', x: ['horsemane'] }, boar: { e: 'point', s: 'pig', t: 'nub', x: ['tusks'] }, koala: { e: 'big', s: 'koala', t: 'none' },
    lizard: { e: 'none', s: 'snout', t: 'dragon' }, jaguar: { e: 'round', s: 'muzzle', t: 'long', x: ['spots'] }, bat: { e: 'tall', s: 'nose', t: 'none', x: ['batwings'] }, otter: { e: 'round', s: 'muzzle', t: 'long' },
  };
  // a cape: the back half of a soft bell hanging from the shoulders (never in front of the belly)
  function capeOn(g, cm) {
    const cp = mesh(new T.SphereGeometry(1, 32, 16, Math.PI * 1.06, Math.PI * .88, Math.PI * .22, Math.PI * .6), cm); cp.material.side = T.DoubleSide;
    cp.scale.set(.7, 1.0, .62); cp.position.set(0, 1.02, -.06); g.add(cp);
    [-1, 1].forEach(s => blob(g, cm, [s * .34, .98, .02], [.12, .09, .12]));
  }
  /* 麻雀 (riichi/, 2026-11-28 ユーザー「アクセサリではなく、クジャクパイみたいにしっかり麻雀モチーフなキャラに」): the cat IS a tile — a plump
     五筒 with cat's ears and a riichi stick (点棒) for a tail. R gets the merchant's top hat, SR turns its face into the red five (赤五筒,
     the dora everyone wants), SSR a gilded back. (Built like 上海's tile children, atlas/avatars/sp-e.js.) */
  const pinFace = red => K.decal('mjb-p5' + (red ? 'r' : ''), 160, 200, (x, W, H) => { x.clearRect(0, 0, W, H);
    const ring = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#fffefa'; x.beginPath(); x.arc(cx, cy, r * .64, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r * .3, 0, 7); x.fill(); };
    const o = red ? '#d8283c' : '#2f6fd0', ce = '#d8283c';
    [[.27, .24], [.73, .24], [.27, .78], [.73, .78]].forEach(([u, v]) => ring(W * u, H * v, W * .19, red ? o : (u < .5) === (v < .5) ? o : '#1e8a50')); ring(W * .5, H * .51, W * .21, ce); });
  function mjNeko(sp, tier) {
    const L = tier >= 3, g = new T.Group();
    const Tw = pl(0xfffefa, { under: 0xe8eef0, uk: .35, rough: .5 }), Tb = L ? goldM() : pl(0x2a5aa8, { under: 0x4a7ad0, uk: .4, rough: .6 }), pink = pl(0xffb0c0);
    const c = V3(0, 1.0, 0), S = [1.2, 1.56, .6];
    K.sq(g, Tw, [c.x, c.y, c.z + .07], S, .34); K.sq(g, Tb, [c.x, c.y, c.z - .3], [1.16, 1.52, .34], .34);
    const front = K.sqs(c, S, .34), fz = c.z + S[2] / 2 + .072;
    const pf = noShadow(mesh(new T.PlaneGeometry(.66, .82), pinFace(tier >= 2))); pf.position.set(0, c.y - .28, fz); g.add(pf);
    // the ears: two soft triangles on the tile's top corners (ivory, pink inside), the back's colour behind
    [-1, 1].forEach(s => { const e = put(g, cone(.2, .36, Tw, 4), [s * .4, 1.86, .06], [0, Math.PI / 4, -s * .28]); e.scale.z = .5;
      const ei = put(g, cone(.11, .2, pink, 4), [s * .39, 1.84, .14], [0, Math.PI / 4, -s * .28]); ei.scale.z = .35; });
    // whiskers, little paws and feet in the back's colour
    [-1, 1].forEach(s => [0, 1].forEach(i => put(g, cyl(.008, .008, .3, fixed(0x9aa0b0), 6), [s * .44, 1.18 - i * .07, fz + .02], [0, 0, Math.PI / 2 + s * (i ? -.12 : .12)])));
    [-1, 1].forEach(s => { blob(g, Tb, [s * .68, .98, .1], [.13, .2, .13], [0, 0, s * .5]); blob(g, Tb, [s * .3, .1, .08], [.18, .1, .2]); });
    // the tail: a 千点棒 (white stick, one red dot) curling up behind
    const tl = new T.Group(); K.sq(tl, fixed(0xf6f1e4, { rough: .35 }), [0, .45, 0], [.12, .95, .07], .3); blob(tl, fixed(0xd8283c), [0, .62, .04], [.04, .04, .01]); blob(tl, fixed(0xd8283c), [0, .62, -.04], [.04, .04, .01]);
    tl.position.set(.5, .3, -.5); tl.rotation.set(-.35, 0, -.7); g.add(tl);
    const eyes = face(g, (u, v) => { const r = front(u, v + .32); r.p.z += .07; return r; }, { er: .09, gap: .22, v: .06, mouth: 'w', mw: .1, by: .12, bx: .16 });
    if (tier >= 1) { const hg = new T.Group(); HATS.tophat(hg, [0x2a2a38, 0xd8283c], L); hg.scale.setScalar(.72); hg.position.set(0, 1.78, -.04); hg.rotation.z = -.1; g.add(hg); }
    g.userData.head = [1.3, .62, .1]; g.userData.top = [0, 2.0, .1, 0];
    return alive(g, eyes);
  }
  // the bamboo of 索子: a green stick with two joints
  const bamboo = (len, L) => { const g = new T.Group(), m = pl(0x2f9a5a, { rough: .55 }), j = L ? goldM() : pl(0x1e6a3c);
    put(g, cyl(.05, .05, len, m, 12), [0, len / 2, 0]); blob(g, m, [0, len, 0], [.05, .03, .05]); [.3, .68].forEach(k => put(g, tor(.052, .014, j), [0, len * k, 0], [Math.PI / 2, 0, 0])); return g; };
  // ダイヤモンドゲーム (2026-11-30): the top boss IS the game — a big glass-marble body with a cat's-eye swirl, the six-pointed
  // star of the board in gold on its belly, little marble hands and feet
  function dmMarble(sp, tier) {
    const L = tier >= 3, g = new T.Group(), c = sp.m.c || [0x2f6fd0, 0xbfe0ff, 0xffd34d];
    const glass = pl(c[0], { under: shade(c[0], -.18), uk: .5, rough: .25, sheen: 0xffffff, sheenK: .5 }), sw = pl(c[1], { rough: .3 }), gold = L ? goldM() : pl(c[2], { rough: .35 });
    const hc = V3(0, .95, 0), HR = [.86, .86, .82];
    blob(g, glass, [hc.x, hc.y, hc.z], HR);
    [-1, 1].forEach(s => { const t = put(g, tor(.84, .045, sw, Math.PI * .55), [0, .95, 0], [0, s * 1.15 + (s > 0 ? Math.PI : 0), Math.PI * .22]); t.scale.set(1, 1, .97); });   // the cat's-eye vane, on the sides (the face stays clear)
    blob(g, fixed(0xffffff, { rough: .1, glow: .4 }), [-.34, 1.42, .55], [.12, .07, .04], [0, 0, .5]);   // a glass highlight
    const sh = new T.Shape(); for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k * Math.PI / 6, r = k % 2 ? .13 : .26; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const st = mesh(new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 2 }), gold); st.scale.setScalar(1.25); st.position.set(0, .5, .7); st.rotation.x = -.55; g.add(st);
    [-1, 1].forEach(s => { blob(g, glass, [s * .3, .08, .3], [.17, .11, .2]); blob(g, sw, [s * .86, .9, .2], [.15, .15, .15]); });
    if (tier >= 1) { const hg = new T.Group(); HATS.crown(hg, [c[2], 0xffffff], L); hg.scale.setScalar(.8); hg.position.set(0, 1.72, 0); g.add(hg); }
    const eyes = face(g, ell(hc, HR), { er: .1, gap: .3, v: .3, eyes: 'bead', mouth: 'w', mw: .12, by: .12, bx: .17 });
    g.userData.head = [1.0, .8, .1]; g.userData.top = [0, 1.9, .1, 0];
    return alive(g, eyes);
  }

  /* ドミノ (domino/, 2026-11-30): the Atlamo are built of the game — the guide dolphin and the UR lion ARE standing tiles (the blank
     top half is the face, the pips below), the others hold a real tile or wear a domino face on the belly. (pips: the classic
     layout; the café set's colours at SR / SSR) */
  const DMP = { 0: [], 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]],
    5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]] };
  const DMC = ['#1a1a20', '#2f8ad8', '#2aa058', '#d8283c', '#7a4ad8', '#e07a1a', '#1a1a20'];
  const dmFace = (a, b, col, line) => K.decal('dmb-' + a + b + (col ? 'c' : '') + (line ? 'l' : ''), 128, 256, (x, W, H) => { x.clearRect(0, 0, W, H);
    [[a, 0], [b, H / 2]].forEach(([n, y0]) => DMP[n].forEach(([u, v]) => { x.fillStyle = col ? DMC[n] : '#1a1a20'; x.beginPath(); x.arc(W * u, y0 + H / 2 * v, W * .1, 0, 7); x.fill(); }));
    if (line) { x.fillStyle = line; x.fillRect(W * .12, H / 2 - 3, W * .76, 6); } });
  // a small tile in the paw (c.f 'a|b')
  PROPS.dmtile = (c, L) => { const g = new T.Group(), f = (c && c.f || '6|6').split('|').map(Number);
    K.sq(g, fixed(0xf8f2e4, { rough: .35 }), [0, 0, .02], [.26, .5, .1], .3); K.sq(g, L ? goldM() : fixed(0x1e1a22, { rough: .35 }), [0, 0, -.05], [.26, .5, .06], .3);
    const d = noShadow(mesh(new T.PlaneGeometry(.24, .48), dmFace(f[0], f[1], L, '#8a7a60'))); d.position.set(0, 0, .072); g.add(d); g.rotation.set(-.2, .2, .1); return g; };
  function dmTileBody(sp, tier) {
    const m = sp.m, L = tier >= 3, g = new T.Group(), lion = m.dm === 'lion';
    const Tw = pl(0xfbf6ea, { under: 0xe8e0cc, uk: .35 }), Tb = L ? goldM() : pl(lion ? 0x2a2230 : 0x3a6a9a, { under: lion ? 0x4a3a50 : 0x5a8ac0, uk: .4, rough: .55 });
    const fin = pl(lion ? 0xe0a04a : 0x5a8ac0, { under: lion ? 0xc07a30 : 0x3a6a9a }), c = V3(0, 1.02, 0), S = [1.08, 1.84, .5];
    K.sq(g, Tw, [c.x, c.y, c.z + .06], S, .3); K.sq(g, Tb, [c.x, c.y, c.z - .26], [1.04, 1.8, .3], .3);
    const front = K.sqs(c, S, .3), fz = c.z + S[2] / 2 + .062;
    const lo = lion ? 6 : (tier >= 2 ? 5 : 1);
    const pf = noShadow(mesh(new T.PlaneGeometry(.92, 1.7), dmFace(0, lo, tier >= 2, L ? '#d8a03a' : '#9a8a70'))); pf.position.set(0, c.y - .02, fz); g.add(pf);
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
      [-1, 1].forEach(s => { const e = blob(g, fin, [s * .36, 1.92, .02], [.12, .12, .06]); });
    }
    const eyes = face(g, (u, v) => { const r = front(u, v + .42); r.p.z += .06; return r; }, { er: .09, gap: .22, v: .06, mouth: lion ? 'w' : 'none', mw: .1, by: .12, bx: .16 });
    const hg = new T.Group(), hk = tier >= 1 ? (m.hat || 'none') : 'none';
    if (hk !== 'none') { (HATS[hk] || HATS.none)(hg, m.hc || [0x2a2a38, 0xd8283c], L); hg.scale.setScalar(.72); hg.position.set(0, 1.92, -.04); hg.rotation.z = -.1; g.add(hg); }
    if (lion && L) capeOn(g, pl(m.cape || 0x2a2230));
    if (lion && L) { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * 1.25, 1.85 - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, i) => { if (i >= n0) ch.userData.fx = true; }); }
    g.userData.head = [1.3, .62, .1]; g.userData.top = [0, 2.1, .1, 0];
    return alive(g, eyes);
  }
  function build(sp, tier) {
    if (sp.m.mj === 'neko') return mjNeko(sp, tier);
    if (sp.m.dmm) return dmMarble(sp, tier);
    if (sp.m.dm) return dmTileBody(sp, tier);
    if (sp.m.gf) return gfBody(sp, tier);
    const m = sp.m, A = AN[m.a] || AN.bear, L = tier >= 3, rank = sp.rank || 0;
    const g = new T.Group(), c = m.c || [0xffc890, 0xfff4e6, 0xff6b7a];
    const B = pl(c[0], { under: shade(c[0], -.1) }), cream = pl(c[1] || 0xfff4e6, { under: 0xffd6e4, uk: .35 }), acc = pl(c[2] || 0xff6b7a);
    const dark = pl(shade(c[0], -.28));
    // body, belly, feet
    blob(g, B, [0, .52, 0], [.52, .5, .46]); blob(g, cream, [0, .48, .22], [.34, .33, .27]);
    [-1, 1].forEach(s => blob(g, B, [s * .24, .1, .26], [.15, .1, .18]));
    // arms / wings
    if (A.w && !(m.ex || []).includes('souwings')) [-1, 1].forEach(s => blob(g, B, [s * .5, .58, .02], [.12, .3, .24], [0, 0, s * .45]));
    else [-1, 1].forEach(s => blob(g, B, [s * .44, .6, .24], [.12, .17, .12], [0, 0, s * .4]));
    // head
    const hc = V3(0, 1.45, .02), HR = [.84, .72, .72];
    blob(g, B, [hc.x, hc.y, hc.z], HR);
    const eyeV = .1, surf = ell(hc, HR);
    // ears
    const inner = pl(0xffb6cc, { under: 0xff8fb0 });
    const E = A.e;
    if (E === 'round' || E === 'monkey') [-1, 1].forEach(s => { blob(g, B, [s * .62, 1.98, -.06], [.24, .24, .14]); blob(g, E === 'monkey' ? cream : inner, [s * .62, 1.97, .02], [.14, .14, .06]); });
    else if (E === 'big') [-1, 1].forEach(s => { blob(g, B, [s * .72, 1.96, -.1], [.36, .36, .12]); blob(g, inner, [s * .72, 1.95, -.02], [.24, .24, .05]); });
    else if (E === 'point' || E === 'tall') { const hgt = E === 'tall' ? .72 : .5; [-1, 1].forEach(s => { const e = put(g, cone(.26, hgt, B), [s * .5, 1.98 + hgt * .12, -.1], [-.1, 0, -s * .36], [1, 1, .55]); put(g, cone(.15, hgt * .64, inner), [s * .48, 1.94 + hgt * .12, -.04], [-.1, 0, -s * .36], [1, 1, .4]); }); }
    else if (E === 'long') [-1, 1].forEach(s => { blob(g, B, [s * .3, 2.3, -.08], [.15, .48, .12], [0, 0, -s * .15]); blob(g, inner, [s * .3, 2.3, -.01], [.08, .36, .05], [0, 0, -s * .15]); });
    else if (E === 'floppy') [-1, 1].forEach(s => blob(g, dark, [s * .82, 1.4, 0], [.18, .42, .3], [0, 0, s * .25]));
    else if (E === 'tuft') [-1, 1].forEach(s => put(g, cone(.16, .4, B), [s * .5, 2.1, 0], [0, 0, -s * .5]));
    else if (E === 'elephant') [-1, 1].forEach(s => { blob(g, B, [s * .86, 1.48, -.08], [.12, .5, .44], [0, s * .3, 0]); blob(g, inner, [s * .9, 1.48, 0], [.06, .36, .3], [0, s * .3, 0]); });
    else if (E === 'horns' && !(m.ex || []).includes('tenbouhorns')) [-1, 1].forEach(s => put(g, cone(.1, .4, L ? goldM() : pl(0xfff4dc), 16), [s * .36, 2.12, -.1], [-.2, 0, -s * .3]));
    else if (E === 'frog') [-1, 1].forEach(s => blob(g, B, [s * .36, 2.0, .12], [.24, .22, .22]));
    // (the celestial Janus) two-sided: the left half of the body, head, ear, paw and foot in the other colour, with a white patch round its eye
    if (m.split != null) {
      const D2 = pl(m.split, { under: shade(m.split, -.08) });
      g.children.forEach(ch => { if (ch.material === B && ch.position.x < -.05) ch.material = D2; });
      const half = (p, sc) => { const h = mesh(new T.SphereGeometry(1, 40, 24, -Math.PI / 2, Math.PI), D2); h.position.set(...p); h.scale.set(sc[0] * 1.012, sc[1] * 1.012, sc[2] * 1.012); g.add(h); };
      half([0, .52, 0], [.52, .5, .46]); half([hc.x, hc.y, hc.z], HR);
      const q = surf(-.28, eyeV); blob(g, fixed(0xffffff), [q.p.x + q.n.x * .012, q.p.y + q.n.y * .012, q.p.z + q.n.z * .012], [.155, .15, .008]).lookAt(q.p.x + q.n.x, q.p.y + q.n.y, q.p.z + q.n.z);
    }
    // snout / beak
    let mouthSurf = null, mouth = m.mouth || A.m || 'smile', my = .34;
    const S = A.s;
    if (S === 'muzzle' || S === 'koala') { blob(g, cream, [0, 1.25, .58], [.32, .22, .2]); blob(g, fixed(INK, { rough: .45 }), [0, 1.34, .78], [S === 'koala' ? .14 : .08, S === 'koala' ? .1 : .055, .05]); }
    else if (S === 'fox') { blob(g, cream, [0, 1.2, .3], [.6, .36, .44]); blob(g, fixed(INK, { rough: .45 }), [0, 1.36, .78], [.075, .055, .05]); }
    else if (S === 'nose') blob(g, fixed(INK, { rough: .45 }), [0, 1.36, .74], [.065, .05, .045]);
    else if (S === 'beak' || S === 'hook') { const bm = pl(m.beak || 0xffb03a); put(g, cone(.13, .3, bm, 20), [0, 1.3, .82], [Math.PI / 2 + (S === 'hook' ? .4 : 0), 0, 0]); mouth = 'none'; }
    else if (S === 'long') { const bm = pl(m.beak || 0x2a2a38); put(g, cone(.08, .7, bm, 16), [0, 1.18, 1.0], [Math.PI / 2 + .55, 0, 0]); mouth = 'none'; }
    else if (S === 'trunk') { [0, 1, 2, 3].forEach(i => blob(g, B, [0, 1.28 - i * .1, .74 + i * .06 - (i > 2) * .1], [.13 - i * .015, .13, .13])); mouth = 'none'; }
    else if (S === 'snout' || S === 'croc') { const L2 = S === 'croc' ? .5 : .32; blob(g, B, [0, 1.22, .55 + L2 * .3], [.38, .2, L2]); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .1, 1.33, .58 + L2 * .9], [.03, .02, .02])); mouth = 'none'; if (S === 'croc') [-1, 1].forEach(s => [0, 1, 2].forEach(i => put(g, cone(.03, .07, fixed(0xffffff), 6), [s * .3, 1.1, .7 + i * .14], [Math.PI, 0, 0]))); }
    else if (S === 'hippo') { blob(g, cream, [0, 1.2, .55], [.5, .3, .3]); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .14, 1.32, .84], [.04, .03, .02])); mouth = 'none'; }
    else if (S === 'pig') { put(g, cyl(.16, .17, .14, pl(shade(c[0], .06)), 24), [0, 1.3, .74], [Math.PI / 2, 0, 0]); [-1, 1].forEach(s => blob(g, fixed(INK), [s * .06, 1.3, .815], [.03, .04, .01])); }
    // face
    const eyes = face(g, surf, { er: .1, gap: .28, v: eyeV, eyes: m.eyes || 'bead', mouth, mw: .12, my, by: .1, bx: .14 });
    // stern brows: the strong bosses look a little tougher (still cute)
    if (rank >= .55 || m.brow) [-1, 1].forEach(s => { const p = surf(s * .28, eyeV + .2), b = mesh(new T.SphereGeometry(1, 16, 10), fixed(INK)); b.scale.set(.1, .028, .02); b.position.copy(p.p).addScaledVector(p.n, .008); b.lookAt(b.position.clone().add(p.n)); b.rotateZ(-s * .32); g.add(b); });
    // extras
    // N (tier 0) = the bare plush with its prop, R (1) = + the hat, SR (2) and up = + the outfit
    const OUTFIT = ['glasses', 'pinglasses', 'tilelace', 'monocle', 'cape', 'cape?', 'ruff', 'scarf', 'necklace', 'collar', 'belt', 'robe', 'armor'];
    const X = (A.x || []).filter(x => !(x === 'spikes' && (m.ex || []).includes('sangenspine'))).concat((m.ex || []).filter(x => tier >= 2 || !OUTFIT.includes(x)));
    X.forEach(x => {
      if (x === 'mane') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, pl(c[2] || 0xd8823a), [Math.cos(a) * .82, 1.45 + Math.sin(a) * .7, -.12], [.26, .26, .2]); }
      else if (x === 'horsemane') for (let i = 0; i < 5; i++) blob(g, acc, [0, 2.1 - i * .18, -.3 - i * .1], [.14, .16, .14]);
      else if (x === 'spots') {   // (the jaguar's rosettes: on the head's surface round the face, and on the body's sides and back)
        const sp = pl(shade(c[0], -.45));
        [[-.52, .42], [.5, .45], [-.66, .12], [.68, .1], [-.22, .6], [.24, .58]].forEach(([u, v]) => { const q = surf(u, v); blob(g, sp, [q.p.x, q.p.y, q.p.z], [.075, .06, .04]).lookAt(q.p.x + q.n.x, q.p.y + q.n.y, q.p.z + q.n.z); });
        [[-.42, .66], [.42, .62], [-.47, .4], [.46, .44], [-.3, .82], [.3, .84]].forEach(([x0, y0]) => { const k = 1 - (x0 / .52) ** 2 - ((y0 - .52) / .5) ** 2, z0 = k > 0 ? .46 * Math.sqrt(k) : 0; blob(g, sp, [x0 * 1.02, y0, z0 * .55 - .12], [.07, .06, .06]); });
      }
      else if (x === 'stripes') [-1, 1].forEach(s => [0, 1].forEach(i => blob(g, dark, [s * (.6 - i * .08), 1.7 - i * .2, .3], [.05, .14, .03], [0, s * .6, s * .5])));
      else if (x === 'crest') for (let i = 0; i < 3; i++) blob(g, acc, [0, 2.12 + i * .02, -.1 - i * .14], [.05, .16, .07], [-.5 - i * .3, 0, 0]);
      else if (x === 'shell') { blob(g, pl(c[2] || 0x7ab060), [0, .66, -.36], [.56, .5, .34]); for (let i = 0; i < 5; i++) blob(g, pl(shade(c[2] || 0x7ab060, -.1)), [Math.cos(i * 1.26) * .3, .72 + Math.sin(i * 1.26) * .28, -.64], [.12, .12, .05]); }
      else if (x === 'spikes') for (let i = 0; i < 5; i++) put(g, cone(.08, .2, acc, 8), [0, 2.1 - i * .3, -.5 - Math.sin(i / 4 * Math.PI) * .2], [-.6 - i * .25, 0, 0]);
      else if (x === 'facepatch') blob(g, cream, [0, 1.38, .5], [.52, .42, .3]);
      else if (x === 'wool') for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; blob(g, pl(0xfffaf2), [Math.cos(a) * .55, 1.9 + Math.sin(a) * .25, .1], [.2, .18, .2]); }
      else if (x === 'hump') blob(g, B, [0, 1.0, -.32], [.3, .28, .26]);
      else if (x === 'eyepatch' || x === 'mask') [-1, 1].forEach(s => { const p = surf(s * .28, eyeV); blob(g, pl(x === 'mask' ? shade(c[0], -.32) : 0x2a2a38), [p.p.x, p.p.y, p.p.z - .05], [.2, .17, .1], [0, 0, s * (x === 'mask' ? .3 : -.4)]); });
      else if (x === 'teeth') K.sq(g, fixed(0xffffff), [0, 1.1, .78], [.14, .12, .05], .3);
      else if (x === 'horns') [-1, 1].forEach(s => put(g, tor(.22, .06, pl(0xfff4dc), Math.PI * .6), [s * .55, 2.0, 0], [0, 0, s > 0 ? 0 : Math.PI * .4]));
      else if (x === 'goathorns') [-1, 1].forEach(s => put(g, cone(.08, .45, pl(0xd8c8a8), 12), [s * .3, 2.12, -.18], [-.6, 0, -s * .25]));
      else if (x === 'goatee' || x === 'beard') { const bm = pl(m.bc || 0xfaf6f0); blob(g, bm, [0, 1.0, .5], [.26, .26, .18]); blob(g, bm, [0, .78, .48], [.14, .2, .12]); }
      else if (x === 'longbeard') { const bm = pl(m.bc || 0xfaf6f0); blob(g, bm, [0, 1.02, .52], [.34, .28, .2]); blob(g, bm, [0, .72, .5], [.22, .3, .14]); blob(g, bm, [0, .48, .46], [.1, .18, .08]); }
      else if (x === 'mustache') [-1, 1].forEach(s => blob(g, pl(m.bc || 0x5a4030), [s * .14, 1.17, .74], [.16, .05, .05], [0, 0, s * -.25]));
      else if (x === 'tusks') [-1, 1].forEach(s => put(g, cone(.04, .16, fixed(0xffffff), 8), [s * .16, 1.2, .76], [0, 0, 0]));
      else if (x === 'angelwings') [-1, 1].forEach(s => {   // (feathered wings behind the shoulders: a fan of long feathers over a row of short ones)
        const wm = fixed(0xffffff, { under: 0xdfe6ff, uk: .55, sheen: 0xffffff, sheenK: .4 });
        const fan = (n, a0, a1, len, w, z) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1), l = len * (1 - .12 * Math.abs(i - (n - 1) * .35)); blob(g, wm, [s * (.34 + Math.cos(a) * l), 1.0 + Math.sin(a) * l, z], [w, l, .06], [0, 0, s * (a - Math.PI / 2)]); } };
        fan(5, .15, 1.15, .62, .15, -.5); fan(4, -.25, .6, .4, .13, -.44); blob(g, wm, [s * .4, 1.0, -.42], [.2, .2, .1]);
      });
      else if (x === 'batwings') [-1, 1].forEach(s => blob(g, dark, [s * .8, 1.0, -.2], [.4, .3, .05], [0, s * .5, s * .3]));
      else if (x === 'glasses') [-1, 1].forEach(s => { const p = surf(s * .28, eyeV); const r = put(g, tor(.15, .02, fixed(L ? 0xffd65a : 0x2a2233)), [p.p.x, p.p.y, p.p.z + .05]); });
      // 麻雀 (riichi/) body features: the sparrow's wings and tail of 索子 bamboo, the owl's 一筒 eye-rings and 筒子 breast, the dragon's 三元 spine
      else if (x === 'souwings') [-1, 1].forEach(s => [0, 1, 2].slice(0, tier >= 1 ? 3 : 2).forEach(i => { const b = bamboo(.62 - i * .06, L); b.position.set(s * .46, .5, .12 - i * .1); b.rotation.set(-.1, 0, -s * (.75 + i * .4)); g.add(b); }));
      else if (x === 'soutail') [-.5, 0, .5].forEach(a => { const b = bamboo(.8, L); b.position.set(0, .4, -.4); b.rotation.set(-.7, 0, a); g.add(b); });
      else if (x === 'soucrest') [-.4, 0, .4].forEach(a => { const b = bamboo(a ? .32 : .4, L); b.position.set(Math.sin(a) * .1, 2.1, -.05); b.rotation.set(-.25, 0, -a); g.add(b); });
      else if (x === 'pineyes') [-1, 1].forEach(s => { const p = surf(s * .28, eyeV), at = (r, w, col, d) => { const t = put(g, tor(r, w, fixed(col, { rough: .4 })), [p.p.x + p.n.x * d, p.p.y + p.n.y * d, p.p.z + p.n.z * d]); t.lookAt(p.p.x + p.n.x * 2, p.p.y + p.n.y * 2, p.p.z + p.n.z * 2); };
        at(.2, .035, L ? 0xffd65a : 0x2f6fd0, .03); at(.155, .02, 0xd8283c, .035); at(.25, .022, 0x1e8a50, .02); })
      else if (x === 'pipbelly') { const d = put(g, mesh(new T.PlaneGeometry(.26, .5), dmFace(m.pb ? m.pb[0] : 5, m.pb ? m.pb[1] : 5, tier >= 2, '#8a7a60')), [0, .5, .5]); d.rotation.x = -.15; noShadow(d); }
      else if (x === 'pinbelly') { const d = put(g, mesh(new T.PlaneGeometry(.5, .5), K.decal('mjb-pinb', 128, 128, (x2, W) => { x2.clearRect(0, 0, W, W);
          const ring = (cx, cy, r, col) => { x2.fillStyle = col; x2.beginPath(); x2.arc(cx, cy, r, 0, 7); x2.fill(); x2.fillStyle = '#fff6ea'; x2.beginPath(); x2.arc(cx, cy, r * .6, 0, 7); x2.fill(); x2.fillStyle = col; x2.beginPath(); x2.arc(cx, cy, r * .28, 0, 7); x2.fill(); };
          ring(W * .26, W * .24, W * .17, '#1e8a50'); ring(W * .5, W * .5, W * .17, '#d8283c'); ring(W * .74, W * .76, W * .17, '#2f6fd0'); })), [0, .5, .5]); d.rotation.x = -.15; noShadow(d); }
      else if (x === 'sangenspine') {   // (a crest of the three dragon tiles on the head, fanned like a dragon's fin; a little row of them down the back)
        [['haku', -1], ['chun', 0], ['hatsu', 1]].forEach(([f, k]) => { const t = mjT(f, k ? .44 : .54); t.position.set(k * .3, 2.2 + (k ? 0 : .08), -.12 - Math.abs(k) * .06); t.rotation.set(-.15, -k * .25, -k * .35); g.add(t); });
        [0, 1].forEach(i => { const t = mjT(null, .3 - i * .06); t.position.set(0, 1.3 - i * .42, -.72 + i * .12); t.rotation.set(-.4 - i * .5, Math.PI / 2, 0); g.add(t); }); }
      // 立体四目並べ (cube4, the game of the 16 posts, 2026-11-30): the board itself — a little plywood base with posts and black / white
      // beads on the head (cubecrown) and on the belly (cubebelly); the top boss stands inside a ring of the 12 outer posts with
      // beads stacked on them and four golden beads of a won diagonal glowing in front (cubecage)
      else if (x === 'cubecrown' || x === 'cubebelly') {
        const top = x === 'cubecrown', s0 = top ? .62 : .5, y0 = top ? (m.hat && tier >= 1 ? 2.42 : 2.04) : .34, z0 = top ? -.02 : .48, h = new T.Group();
        const ply = fixed(0xd9ae74, { rough: .55 }), post = fixed(L ? 0xffd65a : 0xefd6a6, { rough: .45 }), blk = fixed(0x1d1b1a, { rough: .3 }), wht = fixed(0xf8f0e0, { rough: .45 });
        const base = mesh(new T.BoxGeometry(s0, .05, s0), ply); h.add(base);
        const n = top ? 3 : 2, sp = s0 / (n + .2), br = sp * .26, stack = top ? [[1, 2], [2], [1, 2, 1], [2, 1], [1], [2, 1, 2], [1, 1], [], [2]] : [[1, 2], [2, 1, 1], [1], [2, 2]];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x0 = (i - (n - 1) / 2) * sp, z1 = (j - (n - 1) / 2) * sp, ph = br * 2 * 3.4;
          const r = mesh(new T.CylinderGeometry(.014, .014, ph, 6), post); r.position.set(x0, ph / 2, z1); h.add(r);
          (stack[i * n + j] || []).forEach((c, k) => { const b = mesh(new T.SphereGeometry(br, 10, 8), c === 1 ? blk : wht); b.scale.y = .85; b.position.set(x0, .04 + br * .9 + k * br * 1.75, z1); h.add(b); });
        }
        h.position.set(0, y0, z0); if (!top) h.rotation.x = .25; else h.rotation.y = .5; g.add(h);
      }
      else if (x === 'cubecage') {
        const post = fixed(L ? 0xffd65a : 0xefd6a6, { rough: .4 }), blk = fixed(0x1d1b1a, { rough: .3 }), wht = fixed(0xf8f0e0, { rough: .45 }), ply = fixed(0xd9ae74, { rough: .55 });
        const S = .62, PH = 2.3;
        const base = mesh(new T.BoxGeometry(S * 3 + .5, .08, S * 3 + .5), ply); base.position.set(0, -.08, 0); noShadow(base); g.add(base);
        const fill = [[1, 2, 1], [2, 1], [1], [2, 2, 1], [1, 2], [2], [1, 1, 2], [2, 1], [1], [2, 1, 2], [1, 2], [2]];
        let k = 0;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          if (i > 0 && i < 3 && j > 0 && j < 3) continue;   // (the outer 12: the boss stands in the middle)
          const px = (i - 1.5) * S, pz = (j - 1.5) * S * .9;
          put(g, mesh(new T.CylinderGeometry(.03, .03, PH, 8), post), [px, PH / 2 - .04, pz]);
          (fill[k++] || []).forEach((c, q) => put(g, mesh(new T.SphereGeometry(.12, 12, 10), c === 1 ? blk : wht), [px, .08 + q * .23, pz]));
        }
        const glow = fixed(0xffd23a, { rough: .2 }); glow.emissive && glow.emissive.set(0xffb020); if (glow.emissiveIntensity != null) glow.emissiveIntensity = .7;
        for (let q = 0; q < 4; q++) put(g, mesh(new T.SphereGeometry(.12, 12, 10), glow), [-.95 + q * .63, .1 + q * .5, .95]);
      }
      else if (x === 'tenbouhorns') [-1, 1].forEach(s => { const h = new T.Group(); K.sq(h, fixed(0xf6f1e4, { rough: .35 }), [0, .22, 0], [.09, .46, .06], .3); blob(h, fixed(0xd8283c), [0, .3, .032], [.028, .028, .008]); h.position.set(s * .34, 2.02, -.1); h.rotation.set(-.3, 0, -s * .35); g.add(h); });
      else if (x === 'pinglasses') [-1, 1].forEach(s => { const p = surf(s * .28, eyeV); put(g, tor(.15, .024, fixed(0x2a477a)), [p.p.x, p.p.y, p.p.z + .05]); put(g, tor(.18, .012, fixed(0xd8283c)), [p.p.x, p.p.y, p.p.z + .045]); });   // (一筒's rings)
      else if (x === 'tilelace') { put(g, tor(.38, .025, L ? goldM() : pl(0xd8283c)), [0, .95, .03], [Math.PI / 2 - .2, 0, 0]);
        [-.9, -.45, 0, .45, .9].forEach((a, i) => { const t = mjT(['p5', 'hatsu', 'chun', 'haku', 'p1'][i], .23); t.position.set(Math.sin(a) * .38, .9 - Math.cos(a) * .05, .12 + Math.cos(a) * .32); t.rotation.set(-.3, a, 0); g.add(t); }); }
      else if (x === 'monocle') { const p = surf(.28, eyeV); put(g, tor(.16, .022, fixed(0xffd65a)), [p.p.x, p.p.y, p.p.z + .05]); }
      else if (x === 'cape' || (x === 'cape?' && (L || rank >= .6))) { const cm = pl(m.cape || c[2] || 0xc83a4a); capeOn(g, cm); if (L) put(g, tor(.36, .05, goldM()), [0, .98, .02], [Math.PI / 2, 0, 0]); }
      else if (x === 'ruff') for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; blob(g, fixed(0xffffff), [Math.cos(a) * .36, .98, Math.sin(a) * .32], [.14, .07, .1], [0, -a, 0]); }
      else if (x === 'scarf') { const sm = pl(m.sc || c[2] || 0x6fb8ff); put(g, tor(.4, .1, sm), [0, .96, .02], [Math.PI / 2 - .1, 0, 0]); blob(g, sm, [.18, .7, .4], [.08, .2, .05], [0, 0, .2]); }
      else if (x === 'necklace') { put(g, tor(.38, .04, L ? goldM() : pl(c[2] || 0x46c8a0)), [0, .95, .03], [Math.PI / 2 - .2, 0, 0]); blob(g, gemM(0xff3d6e), [0, .82, .42], .07); }
      else if (x === 'collar') { const cm = pl(m.cc || c[2] || 0x3a6ad8); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; blob(g, i % 2 ? (L ? goldM() : cream) : cm, [Math.cos(a) * .4, .92 - Math.sin(a) * .02, .14 + Math.sin(a) * .26], [.1, .06, .12], [0, -a + Math.PI / 2, 0]); } }
      else if (x === 'belt') put(g, tor(.5, .06, L ? goldM() : acc), [0, .5, 0], [Math.PI / 2, 0, 0]);
      else if (x === 'robe') { const rm = pl(m.rc || c[2] || 0x5a7ad8); blob(g, rm, [0, .5, .02], [.56, .52, .5]); blob(g, cream, [0, .55, .4], [.1, .4, .1]); }
      else if (x === 'armor') { const am = L ? goldM() : pl(m.ac || 0xc8ccd8, { rough: .5 }); blob(g, am, [0, .62, .14], [.5, .38, .38]); }
    });
    // SSR / UR: a gold brooch on the chest
    if (L && !X.includes('necklace') && !X.includes('collar')) { blob(g, goldM(), [0, .86, .44], [.11, .11, .05]); blob(g, gemM(sp.rank >= .99 ? 0xff3d6e : 0x5ec8ff), [0, .86, .48], [.06, .06, .03]); }
    // tail
    const TL = A.t;
    if (TL === 'nub') blob(g, B, [0, .5, -.46], [.12, .12, .12]);
    else if (TL === 'long') blob(g, B, [.36, .5, -.48], [.07, .07, .32], [.6, .4, 0]);
    else if (TL === 'fluffy' || TL === 'squirrel') { const k = TL === 'squirrel' ? 1.3 : 1; blob(g, B, [.5, .7 * k, -.42], [.26 * k, .46 * k, .26 * k], [.35, 0, -.7]); blob(g, cream, [.8, 1.02 * k, -.5], [.18 * k, .2 * k, .18 * k]); }
    else if (TL === 'dragon') { [0, 1, 2].forEach(i => blob(g, B, [.15 + i * .18, .3 + i * .04, -.45 - i * .16], [.16 - i * .03, .14 - i * .03, .2])); put(g, cone(.08, .18, acc, 8), [.7, .4, -.88], [-1.2, 0, 0]); }
    else if (TL === 'flat') blob(g, dark, [0, .2, -.6], [.24, .06, .3]);
    // hat
    const hg = new T.Group(), hk = tier >= 1 && m.hat || 'none', hcol = m.hc || Object.assign([c[2]], { auto: true }); (HATS[hk] || HATS.none)(hg, hcol, L);
    const hy = E === 'long' ? 2.04 : E === 'frog' ? 2.12 : 2.06;
    if (hk !== 'none') { hg.position.set(0, hy, -.04); hg.rotation.set(-.08, 0, hk === 'crown' || hk === 'beret' ? -.12 : 0); g.add(hg); }
    if (L && m.hat2) { const h2 = new T.Group(); HATS[m.hat2](h2, hcol, L); h2.position.set(0, hy + .12, -.04); g.add(h2); }
    // prop in the right paw
    const pr = (PROPS[m.held || 'none'] || PROPS.none)(m.f ? Object.assign(c.slice(), { f: m.f }) : c, L);
    if (pr) { pr.position.set(-.58, .66, .38); g.add(pr); }
    if (L && rank >= .99 && !(X.includes('cape')) && !X.includes('angelwings')) { capeOn(g, pl(m.cape || 0x8a3ad8)); }
    // the strongest boss (UR): a ring of stars behind and above the head
    if (L && rank >= .99) { const n0 = g.children.length; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i / 6 * .9); K.sparkle(g, [Math.cos(a) * 1.25, 1.75 - Math.sin(a) * .7, -.45 + Math.sin(a) * .2], .07 + (i % 3) * .025); } g.children.forEach((ch, j) => { if (j >= n0) ch.userData.fx = true; }); }
    g.userData.head = [1.55, .95, .05]; g.userData.top = [0, hy + .2, -.04, 0];
    return alive(g, eyes);
  }
  // register every boss as an avatar species (ids boss-<game>-<n>; tiers 0–2 = N / R / SR won at the AI levels, 3 = SSR / UR in the gacha)
  const B = AtlasNPC.BOSSES;
  Object.keys(B).forEach(gid => B[gid].forEach((sp, i) => {
    const n = B[gid].length - (B[gid][B[gid].length - 1].cel ? 1 : 0); sp.rank = sp.cel ? 1 : n > 1 ? i / (n - 1) : 1;   // (the celestial boss is outside the ranks: the others keep theirs)
    D(`boss-${gid}-${i + 1}`, { name: sp.n, boss: true, ur: false,   // (the UR aura is drawn by build(), behind the head: the shared one crossed the face)
      build: (o, t) => build(sp, t),
      v: [{ acc: [] }, { acc: [] }, { acc: [] }, { acc: [], finish: 'none' }] });
  }));
  window.AtlasBoss3D = { build, HATS, PROPS, AN };
})();
