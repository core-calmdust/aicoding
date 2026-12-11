/* =====================================================================
   国標麻将（card/gbmj/、2026-11-28）— the portal's showcase, the same make as 麻雀 riichi（atlas/models/riichi.js, copied and
   changed): an automatic table in play, the table itself being the place.
     the 臙脂 felt of card/gbmj/ (a calm deep crimson, as images/mahjong/tex/felt-red.webp) inside walnut rails; the centre console with
     its round display (東1局) and the four score windows; the four walls of jade-backed tiles (144 tiles: 18 stacks of two a side),
     one of them broken open where the deal began; each player's 13 tiles standing (8点縛り-ready hands of the Chinese rules),
     the discards of each river, and each player's flowers laid face up beside the hand (花牌, no dora, no riichi stick).
   Tile faces: the game's own painter (card/mahjong/tiles.js MJTiles.canvas, flowers 34–41), loaded with this file.
   The game itself is played on its own page (card/gbmj/?go=…, from the card): the portal's 3D table only shows it.
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const { M, mesh, RB, canvasTex, wood } = X;
  const TW = .34, TH = .46, TD = .27;            // a tile: width, length (face height), thickness
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const ivory = () => mat('iv', () => M({ color: 0xf2eee3, roughness: .32 }));
  const jade = () => mat('jd', () => M({ color: 0x1c5846, roughness: .28 }));   // 翡翠の牌の背
  const faceMat = (t, red) => mat('f' + t + (red ? 'r' : ''), () => {
    const P = window.MJTiles;
    const tex = canvasTex('gbf' + t + (red ? 'r' : ''), 240, 320, c => {
      if (P) c.drawImage(P.canvas(t, red), 0, 0, 240, 320);
      else { c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, 240, 320); }
    });
    const m = M({ map: tex, roughness: .3, bump: false }); faces.push([m, t, red]); return m;
  });
  // (2026-11-28 ユーザー「牌のフォントをゲーム中のものと同じに（負荷は変えずに）」) the game's own tile art (上海's two sheets, card/mahjong/tiles.js) is
  // fetched once; when it is in, the faces already drawn with the stand-in glyphs are painted again in place — same textures, same cost
  const faces = []; let artOn = false;
  function artLater() {
    const P = window.MJTiles; if (artOn || !P || !P.ready || P.sheets && P.sheets()) return; artOn = true;
    const rp = () => { P.reset(); faces.forEach(([m, t, red]) => { const c = m.map && m.map.image; if (!c || !c.getContext) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(P.canvas(t, red), 0, 0, c.width, c.height); m.map.needsUpdate = true; }); if (X.kick) X.kick(600); };
    P.ready().then(rp); addEventListener('mjtiles-late', rp);   // (a sheet that came in after ready()'s wait, 2026-11-29)
  }
  // one tile: the ivory body and the jade back, as two rounded blocks; lying face up / face down, or standing (the face toward +z)
  // (2026-11-28 ユーザー「3Dビューの麻雀台のポリゴン数が多すぎる」) the ~210 tiles' bodies and backs are two InstancedMeshes (2 draw calls
  // instead of ~420), each a plain block (12 triangles, was 300 — at the 3D view's distance the rounding did not show): placed by markers, gathered at the end (instance())
  const geoI = () => mat('gI', () => new (T().BoxGeometry)(TW * .985, TD * .58, TH * .985)), geoB = () => mat('gB', () => new (T().BoxGeometry)(TW * .985, TD * .42, TH * .985));
  const geoF = () => mat('gF', () => new (T().PlaneGeometry)(TW * .86, TH * .88));
  function tile(t, how, red) {   // how: 'up' · 'down' · 'stand' (face toward +z) · 'back' (standing, the back toward +z)
    const TT = T(), g = new TT.Group();
    const body = new TT.Object3D(), back = new TT.Object3D(); body.position.set(0, -TD * .21, 0); back.position.set(0, TD * .29, 0); body.userData.mjI = 1; back.userData.mjB = 1; g.add(body, back);
    if (t != null) { const f = mesh(geoF(), faceMat(t, red), 0, -TD * .5 - .002, 0); f.rotation.x = Math.PI / 2; g.add(f); }   // the face: under the ivory (lying face down = the face on the cloth)
    if (how === 'up') g.rotation.x = Math.PI;
    else if (how === 'stand') g.rotation.x = -Math.PI / 2;
    else if (how === 'back') g.rotation.x = Math.PI / 2;
    const w = new TT.Group(); w.add(g); return w;
  }
  const P = s => { const out = [], m = s.match(/\d+[mpsz]/g) || []; for (const grp of m) { const k = grp.slice(-1), b = { m: 0, p: 9, s: 18, z: 27 }[k]; for (const d of grp.slice(0, -1)) out.push(k === 'z' ? b + +d - 1 : b + (+d === 0 ? 4 : +d - 1)); } return out; };

  X.MODELS.gbmj = function () {
    artLater();
    const TT = T(), g = new TT.Group(), S = 9.6, H = .9;   // the table's playing square, its height above the floor
    // the cabinet and the walnut rails
    const body = mesh(RB(S + 1.4, H - .1, S + 1.4, .2, 2), M({ color: 0x241a14, roughness: .55 }), 0, (H - .1) / 2, 0); g.add(body);
    const wm = mat('wood', () => M({ map: wood('gbwood', '#7a4a2a', '#3a2010'), roughness: .28 }));
    for (let k = 0; k < 4; k++) { const r = mesh(RB(S + 1.4, .34, .7, .14, 2), wm, 0, H + .07, S / 2 + .35); const p = new TT.Group(); p.add(r); p.rotation.y = k * Math.PI / 2; g.add(p); }
    // the felt: card/gbmj/'s calm 臙脂 (the colour of felt-red.webp on the table)
    const felt = canvasTex('gbfelt', 512, 512, c => {
      const gr = c.createRadialGradient(256, 256, 40, 256, 256, 380); gr.addColorStop(0, '#6a2b33'); gr.addColorStop(1, '#3b151b'); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.035)`; c.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
      c.strokeStyle = 'rgba(30,6,10,.55)'; c.lineWidth = 2.5; c.strokeRect(256 - 70, 256 - 70, 140, 140); c.strokeRect(256 - 145, 256 - 145, 290, 290);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { c.beginPath(); c.moveTo(256 + a * 70, 256 + b * 70); c.lineTo(256 + a * 145, 256 + b * 145); c.stroke(); });
    });
    const top = mesh(new TT.PlaneGeometry(S, S), M({ map: felt, roughness: .95, bump: false }), 0, H + .002, 0); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; g.add(top);
    // the centre console: a dark block, the round display and four score windows
    const con = mesh(RB(2.2, .34, 2.2, .18, 2), M({ color: 0x1c1d22, roughness: .3, metalness: .2 }), 0, H + .17, 0); g.add(con);
    const disp = canvasTex('gbdisp', 256, 256, c => {
      c.fillStyle = '#0d1a2a'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#6fa8d8'; c.lineWidth = 6; c.stroke();
      c.fillStyle = '#e9f3ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 62px "Noto Serif JP", serif'; c.fillText('東1局', 128, 104); c.font = 'bold 40px "Noto Serif JP", serif'; c.fillText('余 86', 128, 170);
    });
    const dm = mesh(new TT.CircleGeometry(.62, 32), M({ map: disp, roughness: .2, emissive: 0x334455, bump: false }), 0, H + .345, 0); dm.rotation.x = -Math.PI / 2; g.add(dm);
    const sc = canvasTex('gbsc', 256, 64, c => { c.fillStyle = '#120808'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ff5a3a'; c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', 128, 34); });   // (国標は 0 点から)
    for (let k = 0; k < 4; k++) { const w = mesh(new TT.PlaneGeometry(.9, .22), M({ map: sc, emissive: 0x401010, roughness: .3, bump: false }), 0, H + .346, .82); w.rotation.x = -Math.PI / 2; const p = new TT.Group(); p.add(w); p.rotation.y = k * Math.PI / 2; g.add(p); }
    const Y = H + TD / 2 + .004;   // a lying tile's centre height
    // the four walls: 18 stacks of two (144 tiles), face down; the left wall is broken open where the deal began (no dora in the Chinese rules)
    for (let k = 0; k < 4; k++) {
      const p = new TT.Group(); p.rotation.y = k * Math.PI / 2; g.add(p);
      for (let i = 0; i < 18; i++) {
        if (k === 3 && i >= 13) continue;                          // (taken: the deal began here)
        const x = (i - 8.5) * TW, z = 2.95;
        for (let lv = 0; lv < 2; lv++) { const tl = tile(null, 'down'); tl.position.set(x, Y + lv * TD, z); p.add(tl); }
      }
    }
    // the hands: the near one faces the viewer (a 花龍 mixed straight waiting on 1s / 4s), the other three stand facing their own players:
    // a 碰碰和 of honours, seven pairs, a 清龍 pure straight — hands that reach the 8 points
    const mine = P('123m456p789s23s55m'), z0 = 4.35;
    mine.forEach((t, i) => { const tl = tile(t, 'stand'); tl.position.set((i - 6.5) * (TW + .01) - .2, H + TH / 2 + .002, z0); g.add(tl); });
    { const tl = tile(P('7z')[0], 'stand'); tl.position.set(6.5 * (TW + .01) - .2 + .42, H + TH / 2 + .002, z0); g.add(tl); }
    const OPEN = [null, P('111z222z345p67s88m'), P('1133m5577p2299s4z'), P('123456789m11p23p')];
    for (let k = 1; k < 4; k++) { const p = new TT.Group(); p.rotation.y = k * Math.PI / 2; g.add(p);
      OPEN[k].forEach((t, i) => { const tl = tile(t, 'stand'); tl.position.set((i - 6) * (TW + .01), H + TH / 2 + .002, z0); p.add(tl); }); }
    // the rivers: six or seven discards each, in front of each seat, face up
    const R = [P('9m1p8s4z2m6z9p'), P('1s9p3z7m5z1m'), P('9s2p4z7p1z8m2s'), P('3z9m1s7z6p2s')];
    R.forEach((list, k) => { const p = new TT.Group(); p.rotation.y = k * Math.PI / 2; g.add(p);
      list.forEach((t, i) => { const tl = tile(t, 'up'); tl.position.set(-1.0 + (i % 6) * (TW + .015), Y, 1.6 + Math.floor(i / 6) * (TH + .02)); p.add(tl); }); });
    // the flowers (花牌 34–41): laid face up to the right of each player's hand, as at a real table
    const FL = [[34, 38], [36], [], [35, 39, 41]];
    FL.forEach((list, k) => { const p = new TT.Group(); p.rotation.y = k * Math.PI / 2; g.add(p);
      list.forEach((t, i) => { const tl = tile(t, 'up'); tl.position.set(3.1 + i * (TW + .015), Y, z0 - .55); p.add(tl); }); });
    // the tiles' blocks: one InstancedMesh each for the ivory bodies and the jade backs
    { g.updateMatrixWorld(true); const inv = new TT.Matrix4().copy(g.matrixWorld).invert(), I = [], B = [];
      g.traverse(o => { if (o.userData.mjI) I.push(o); else if (o.userData.mjB) B.push(o); });
      [[I, geoI(), ivory()], [B, geoB(), jade()]].forEach(([L, geo, m]) => { const im = new TT.InstancedMesh(geo, m, L.length), mx = new TT.Matrix4();
        L.forEach((o, i) => { mx.multiplyMatrices(inv, o.matrixWorld); im.setMatrixAt(i, mx); o.parent.remove(o); }); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere(); g.add(im); }); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = o !== top; o.receiveShadow = true; } });
    g.scale.setScalar(.9);
    return g;
  };
  X.MODELS.gbmj.solo = false;
  X.MODELS.gbmj.soloBg = '#1a070b';
})();
