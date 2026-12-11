/* =====================================================================
   チャトラジ（4人制チャトランガ）on the 3D table — six boards, six piece sets and the long dice (pāśaka).
   The 8×8 ashtapada: square (c, r) of board/chaturaji/engine.js at x = c − 3.5, z = 3.5 − r (one square = 1.0; rank 1 toward you).
   The frame is wide (the dice are thrown on it, beside the army whose turn it is). Every board and set is an object a
   maharaja could own (user 2026-12-04: 高級で実在感があり、どの角度から見ても美しい, Indian historical crafts):
   Boards (Table3D.BOARDS.chaturaji, 'atlas-chaturaji-look'):
     'sandal' (the default) 白檀と黒檀 — sandalwood squares, ebony lines, a rosewood frame with a bone-inlaid band, brass corners
     'sadeli' 紫檀とサデリ細工 — dark rosewood, ivory lines, the Gujarati micro-mosaic band (tiny triangles of bone, tin and dyed wood)
     'marble' 大理石とピエトラ・ドゥーラ — white Makrana marble, black stone lines, flowers of lapis, carnelian and malachite (the Taj's craft)
     'cloth' 刺繍の布 — a madder-red silk chaupar cloth with gold zari lines and mirror work, spread on a low lacquered table
     'bidri' ビドリ細工 — the Deccan's blackened alloy with silver inlay (lines, vines, the four thrones)
     'sandstone' 赤砂岩 — Fatehpur Sikri's red sandstone with white marble lines (Akbar's courtyard board)
   Piece sets (Table3D.PIECES.chaturaji, 'atlas-chaturaji-pc3'):
     'lac' (the default) 彩色の挽物 — lathe-turned wood in glossy lac with gold and black rings (Channapatna, the picture's pieces)
     'bone' 象牙色の骨彫り — carved bone, the four armies stained (black, green, saffron, madder) as old Indian sets were
     'brass' 真鍮とエナメル — cast brass with the army's colour in enamel
     'gem' 宝石彫り — onyx, jade, citrine and carnelian, polished
     'meena' ミーナカリ — gold with Jaipur enamel (the colour, white flowers)
     'silver' 銀と宝石 — polished silver, a gem of the army's colour on top and an enamel ring
   Pieces: king (raja, a turned body under a royal parasol, chhatra), elephant (gaja, a war elephant with a howdah, trunk and
   tusks), horse (aśva, a horse's head and mane), boat (nauka, a hull with peacock prows and a pavilion), pawn (padāti). The
   elephant, horse and boat face their army's forward direction (the adapter turns them).
   Registers into Table3D:
     Table3D.MODELS.chaturaji(live)   board (+ the opening position unless live)
     Table3D.chaturaji = { board(look), piece(seat, type, set), die(), LOOKS, SETS, COL, CSS, pos(i) → [x, z], TH, HALF }
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const LO = () => !!(X.coarse || X.lite);
  const LOOKS = ['sandal', 'sadeli', 'marble', 'cloth', 'bidri', 'sandstone'];
  const SETS = ['lac', 'bone', 'brass', 'gem', 'meena', 'silver'];
  // the armies (seat → colour): 0 black · 1 green · 2 yellow · 3 red
  const COL = [0x262220, 0x2a7a42, 0xe2ab1e, 0xbf2c1c];
  const CSS = ['#262220', '#2a7a42', '#e2ab1e', '#bf2c1c'];
  const TH = .5, HALF = 4 + 1.4, U = 1;   // the slab's thickness, half its width (the squares + the frame)
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const geos = {}, geo = (k, f) => { if (geos[k]) return geos[k]; const g = f(); if (X.share) X.share(g); return (geos[k] = g); };
  function phys(o) { const TT = T(), p = Object.assign({}, o); if (p.color !== undefined && typeof p.color !== 'object') p.color = lin(p.color); if (X.lite) { ['clearcoat', 'clearcoatRoughness', 'transmission', 'sheen', 'ior', 'thickness', 'iridescence', 'iridescenceIOR', 'specularIntensity'].forEach(k => delete p[k]); return new TT.MeshStandardMaterial(p); } return new TT[p.clearcoat !== undefined || p.transmission !== undefined ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p); }
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pos = i => [(i & 7) - 3.5, 3.5 - (i >> 3)];
  const E = () => window.ChaturajiEngine;

  /* ---------- the board's top: one canvas (the squares, lines, the frame's band, the thrones) ---------- */
  const LOOK = {
    sandal: { f0: '#e0b67c', f1: '#c9965a', line: '#24140a', fr0: '#5a2a14', fr1: '#2a1108', band: '#efe2c4', band2: '#2a1810', mark: '#3a2010', rim: 0xd2a650, rough: .42, cc: .6, ccr: .2, side: 'wood', grain: 1, feet: 0x3a1a0c },
    sadeli: { f0: '#6a3a24', f1: '#4a2414', line: '#f1e4c8', fr0: '#3a180c', fr1: '#1a0904', band: '#f4ead2', band2: '#2f6b4a', mark: '#f1e4c8', rim: 0xd8ae58, rough: .3, cc: .85, ccr: .1, side: 'wood', grain: 1.3, feet: 0x24100a },
    marble: { f0: '#f6f3ec', f1: '#e4ded2', line: '#1d1c22', fr0: '#f2eee6', fr1: '#ddd6c8', band: '#1d1c22', band2: '#2c4fa8', mark: '#b3331f', rim: 0xd8b25e, rough: .14, cc: 1, ccr: .05, side: 0xe9e4da, feet: 0xc49545, feetMetal: 1 },
    cloth: { f0: '#b52a1c', f1: '#8a1a12', line: '#f2c95c', fr0: '#e39a2a', fr1: '#b8641a', band: '#f6d27a', band2: '#1d5f3a', mark: '#f6d27a', rim: 0xe7c46c, rough: .85, cc: 0, ccr: .6, side: 0x1c0c08, feet: 0x2a1008, cloth: 1 },
    bidri: { f0: '#2a2a2c', f1: '#1a1a1c', line: '#e6e8ec', fr0: '#232325', fr1: '#141416', band: '#dfe2e8', band2: '#a9adb6', mark: '#e6e8ec', rim: 0xd9dde4, rough: .55, cc: .3, ccr: .35, side: 0x1b1b1d, feet: 0xc9ccd2, feetMetal: 1, silver: 1 },
    sandstone: { f0: '#b4553a', f1: '#9a4630', line: '#f3ecdf', fr0: '#a24a32', fr1: '#7e3622', band: '#f3ecdf', band2: '#6a2a1a', mark: '#f3ecdf', rim: 0xf0e8da, rough: .82, cc: 0, ccr: .7, side: 0xa04a30, feet: 0x8a3a24, stone: 1 },
  };
  function topTex(look) {
    const L = LOOK[look], ppu = SZ(LO() ? 64 : 112), Wd = Math.round(HALF * 2 * ppu), C = Wd / 2;
    return X.canvasTex('chTop-' + look + '-' + ppu, Wd, Wd, (g) => {
      const r = rnd(look.length * 97 + 11), px = v => C + v * ppu;
      // frame
      let gr = g.createLinearGradient(0, 0, Wd, Wd); gr.addColorStop(0, L.fr0); gr.addColorStop(.5, L.fr1); gr.addColorStop(1, L.fr0); g.fillStyle = gr; g.fillRect(0, 0, Wd, Wd);
      const grain = (x0, y0, w, h, a, dir) => { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); for (let n = 0; n < (LO() ? 120 : 260); n++) { g.strokeStyle = `rgba(${r() < .5 ? '20,8,2' : '255,230,190'},${a * (.3 + r() * .7)})`; g.lineWidth = .6 + r() * 2.2; g.beginPath(); if (dir) { const yy = y0 + r() * h; g.moveTo(x0, yy); for (let x = x0; x <= x0 + w; x += 24) g.lineTo(x, yy + Math.sin(x * .013 + n) * 4 + Math.sin(x * .002 + n * .3) * 9); } else { const xx = x0 + r() * w; g.moveTo(xx, y0); for (let y = y0; y <= y0 + h; y += 24) g.lineTo(xx + Math.sin(y * .013 + n) * 4 + Math.sin(y * .002 + n * .3) * 9, y); } g.stroke(); } g.restore(); };
      if (L.side === 'wood') { grain(0, 0, Wd, px(-4) , .12, 1); grain(0, px(4), Wd, Wd - px(4), .12, 1); grain(0, 0, px(-4), Wd, .12, 0); grain(px(4), 0, Wd - px(4), Wd, .12, 0); }
      if (L.stone) for (let n = 0; n < 2400; n++) { g.fillStyle = `rgba(${r() < .5 ? '60,20,10' : '255,210,180'},${.05 + r() * .08})`; g.fillRect(r() * Wd, r() * Wd, 1 + r() * 3, 1 + r() * 3); }
      if (L.cloth) { g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < Wd; y += 4) g.fillRect(0, y, Wd, 1.4); }
      // the inlaid band round the field
      const b0 = 4.35, b1 = 4.95;
      g.fillStyle = L.band2; g.fillRect(px(-b1), px(-b1), (b1 * 2) * ppu, (b1 - b0) * ppu); g.fillRect(px(-b1), px(b0), (b1 * 2) * ppu, (b1 - b0) * ppu); g.fillRect(px(-b1), px(-b1), (b1 - b0) * ppu, b1 * 2 * ppu); g.fillRect(px(b0), px(-b1), (b1 - b0) * ppu, b1 * 2 * ppu);
      g.strokeStyle = L.band; g.lineWidth = ppu * .045; g.strokeRect(px(-b1), px(-b1), b1 * 2 * ppu, b1 * 2 * ppu); g.strokeRect(px(-b0), px(-b0), b0 * 2 * ppu, b0 * 2 * ppu);
      // the band's pattern: lozenges (sandal, bidri, sandstone), micro-mosaic triangles (sadeli), flowers (marble), mirrors (cloth)
      const step = .3, mid = (b0 + b1) / 2, hb = (b1 - b0) / 2;
      for (let side = 0; side < 4; side++) for (let t = -b1 + step / 2; t < b1; t += step) {
        const [x, y] = side === 0 ? [t, -mid] : side === 1 ? [mid, t] : side === 2 ? [t, mid] : [-mid, t];
        if (Math.abs(t) > b0 + .02 && Math.abs(t) < b1) continue;
        g.save(); g.translate(px(x), px(y)); if (side & 1) g.rotate(Math.PI / 2);
        if (look === 'sadeli') { const cs = [L.band, '#2f6b4a', '#c9a040', '#1a0904']; for (let q = 0; q < 4; q++) { g.fillStyle = cs[(q + Math.round(t * 10)) & 3]; g.beginPath(); const s = step * ppu / 4; g.moveTo(-step * ppu / 2 + q * s, hb * ppu * .7); g.lineTo(-step * ppu / 2 + q * s + s / 2, -hb * ppu * .7); g.lineTo(-step * ppu / 2 + (q + 1) * s, hb * ppu * .7); g.fill(); } }
        else if (look === 'marble') { const cs = ['#2c4fa8', '#b3331f', '#2f7a4a', '#c9822a']; const c = cs[Math.abs(Math.round(t / step)) & 3]; for (let p = 0; p < 5; p++) { g.save(); g.rotate(p * Math.PI * 2 / 5); g.fillStyle = c; g.beginPath(); g.ellipse(0, -hb * ppu * .38, hb * ppu * .16, hb * ppu * .34, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.fillStyle = '#d8b25e'; g.beginPath(); g.arc(0, 0, hb * ppu * .14, 0, Math.PI * 2); g.fill(); }
        else if (look === 'cloth') { g.fillStyle = '#fff7e0'; g.beginPath(); g.arc(0, 0, hb * ppu * .32, 0, Math.PI * 2); g.fill(); g.strokeStyle = L.band; g.lineWidth = ppu * .03; g.stroke(); g.fillStyle = 'rgba(160,200,255,.6)'; g.beginPath(); g.arc(-hb * ppu * .08, -hb * ppu * .08, hb * ppu * .12, 0, Math.PI * 2); g.fill(); }
        else { g.fillStyle = L.band; g.beginPath(); const s = hb * ppu * .62; g.moveTo(0, -s); g.lineTo(step * ppu * .38, 0); g.lineTo(0, s); g.lineTo(-step * ppu * .38, 0); g.closePath(); g.fill(); }
        g.restore();
      }
      // the corner medallions
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cx = px(sx * mid), cy = px(sy * mid); g.fillStyle = L.band; g.beginPath(); g.arc(cx, cy, hb * ppu * 1.05, 0, Math.PI * 2); g.fill(); g.fillStyle = L.band2; for (let p = 0; p < 8; p++) { g.save(); g.translate(cx, cy); g.rotate(p * Math.PI / 4); g.beginPath(); g.ellipse(0, -hb * ppu * .55, hb * ppu * .14, hb * ppu * .38, 0, 0, Math.PI * 2); g.fill(); g.restore(); } }
      // the field
      gr = g.createRadialGradient(C, C * .9, ppu, C, C, ppu * 6); gr.addColorStop(0, L.f0); gr.addColorStop(1, L.f1); g.fillStyle = gr; g.fillRect(px(-4), px(-4), 8 * ppu, 8 * ppu);
      if (L.side === 'wood') grain(px(-4), px(-4), 8 * ppu, 8 * ppu, look === 'sandal' ? .1 : .14, 1);
      if (look === 'marble') { g.save(); g.beginPath(); g.rect(px(-4), px(-4), 8 * ppu, 8 * ppu); g.clip(); for (let n = 0; n < 14; n++) { g.strokeStyle = `rgba(120,118,128,${.08 + r() * .18})`; g.lineWidth = 1 + r() * 3; g.beginPath(); let x = px(-4) + r() * 8 * ppu, y = px(-4); g.moveTo(x, y); while (y < px(4)) { x += (r() - .45) * ppu * .5; y += ppu * .25; g.lineTo(x, y); } g.stroke(); } g.restore(); }
      if (L.cloth) { g.save(); g.beginPath(); g.rect(px(-4), px(-4), 8 * ppu, 8 * ppu); g.clip(); const t = Math.max(2, Math.round(ppu / 32)); for (let y = px(-4); y < px(4); y += t) { g.fillStyle = `rgba(${(y / t | 0) & 1 ? '255,170,120' : '60,0,0'},${.06 + r() * .05})`; g.fillRect(px(-4), y, 8 * ppu, t * .6); } for (let x = px(-4); x < px(4); x += t * 2) { g.fillStyle = `rgba(255,200,150,${.03 + r() * .04})`; g.fillRect(x, px(-4), t * .5, 8 * ppu); } for (let n = 0; n < 40; n++) { g.fillStyle = `rgba(255,190,140,${.04 + r() * .05})`; g.beginPath(); g.ellipse(px(-4) + r() * 8 * ppu, px(-4) + r() * 8 * ppu, ppu * (.3 + r()), ppu * (.1 + r() * .3), r() * 3, 0, 7); g.fill(); } g.restore(); }
      if (L.stone) { g.save(); g.beginPath(); g.rect(px(-4), px(-4), 8 * ppu, 8 * ppu); g.clip(); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(${r() < .5 ? '255,220,190' : '90,30,12'},${.05 + r() * .07})`; g.lineWidth = ppu * (.08 + r() * .3); g.beginPath(); const y0 = px(-4) + r() * 8 * ppu; for (let x = px(-4); x <= px(4); x += ppu * .3) g.lineTo(x, y0 + Math.sin(x / ppu * .8 + k) * ppu * .25); g.stroke(); } for (let n = 0; n < 2600; n++) { g.fillStyle = `rgba(${r() < .5 ? '60,20,8' : '255,226,196'},${.05 + r() * .1})`; g.fillRect(px(-4) + r() * 8 * ppu, px(-4) + r() * 8 * ppu, 1 + r() * 2.5, 1 + r() * 2.5); } g.restore(); }
      if (L.silver) { g.save(); g.beginPath(); g.rect(px(-4), px(-4), 8 * ppu, 8 * ppu); g.clip(); for (let n = 0; n < 500; n++) { g.strokeStyle = `rgba(${r() < .5 ? '0,0,0' : '160,165,175'},${.04 + r() * .05})`; g.lineWidth = .6 + r(); const y = px(-4) + r() * 8 * ppu; g.beginPath(); g.moveTo(px(-4), y); g.lineTo(px(4), y + (r() - .5) * 3); g.stroke(); } g.restore(); }
      if (L.stone) for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(${r() < .5 ? '70,24,10' : '255,214,186'},${.05 + r() * .07})`; g.fillRect(px(-4) + r() * 8 * ppu, px(-4) + r() * 8 * ppu, 1 + r() * 3, 1 + r() * 3); }
      if (look === 'bidri') { g.save(); g.globalAlpha = .07; for (let n = 0; n < 600; n++) { g.fillStyle = r() < .5 ? '#000' : '#888'; g.fillRect(px(-4) + r() * 8 * ppu, px(-4) + r() * 8 * ppu, 2, 2); } g.restore(); }
      // the ashtapada's marked squares: a cross in a circle (the four corners and the four in the middle)
      g.strokeStyle = L.mark; g.globalAlpha = .55; g.lineWidth = ppu * .03;
      for (const [c, rr] of [[0, 0], [7, 0], [0, 7], [7, 7], [3, 3], [4, 3], [3, 4], [4, 4]]) { const [x, z] = pos(rr * 8 + c), cx = px(x), cy = px(z), s = ppu * .24; g.beginPath(); g.moveTo(cx - s, cy - s); g.lineTo(cx + s, cy + s); g.moveTo(cx + s, cy - s); g.lineTo(cx - s, cy + s); g.stroke(); g.beginPath(); g.arc(cx, cy, s * 1.25, 0, Math.PI * 2); g.stroke(); }
      g.globalAlpha = 1;
      // the four thrones: a lotus in the army's colour, outlined in the line colour
      if (E()) E().THRONE.forEach((i, k) => { const [x, z] = pos(i), cx = px(x), cy = px(z); for (let p = 0; p < 8; p++) { g.save(); g.translate(cx, cy); g.rotate(p * Math.PI / 4); g.fillStyle = CSS[k]; g.globalAlpha = .55; g.beginPath(); g.ellipse(0, -ppu * .22, ppu * .07, ppu * .17, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = .9; g.strokeStyle = L.line; g.lineWidth = ppu * .012; g.stroke(); g.restore(); } g.globalAlpha = 1; g.fillStyle = L.line; g.beginPath(); g.arc(cx, cy, ppu * .05, 0, Math.PI * 2); g.fill(); });
      // the lines
      g.strokeStyle = L.line; g.lineCap = 'square';
      for (let k = -4; k <= 4; k++) { g.lineWidth = ppu * (Math.abs(k) === 4 ? .06 : L.cloth ? .045 : .032); g.beginPath(); g.moveTo(px(-4), px(k)); g.lineTo(px(4), px(k)); g.moveTo(px(k), px(-4)); g.lineTo(px(k), px(4)); g.stroke(); }
      if (L.cloth) { g.strokeStyle = 'rgba(255,240,190,.55)'; g.lineWidth = ppu * .01; for (let k = -4; k <= 4; k++) { g.setLineDash([ppu * .04, ppu * .04]); g.beginPath(); g.moveTo(px(-4), px(k) + ppu * .035); g.lineTo(px(4), px(k) + ppu * .035); g.moveTo(px(k) + ppu * .035, px(-4)); g.lineTo(px(k) + ppu * .035, px(4)); g.stroke(); } g.setLineDash([]); }
      if (L.silver) { // bidri: a silver vine in each corner square of the frame
        g.strokeStyle = L.line; g.lineWidth = ppu * .02; for (let side = 0; side < 4; side++) { g.save(); g.translate(C, C); g.rotate(side * Math.PI / 2); for (let t = -3.8; t < 3.8; t += .8) { g.beginPath(); g.moveTo(px(t) - C, px(5.15) - C); g.bezierCurveTo(px(t + .2) - C, px(4.98) - C, px(t + .4) - C, px(5.32) - C, px(t + .8) - C, px(5.15) - C); g.stroke(); g.beginPath(); g.ellipse(px(t + .4) - C, px(5.06) - C, ppu * .05, ppu * .1, .6, 0, Math.PI * 2); g.stroke(); } g.restore(); }
      }
    });
  }
  // the inlay's relief (lines and the band sunk a little)
  // (2026-12-04 review: cloth, sandstone and bidri read flat, like vector art) each look adds its own fine relief over the whole top:
  // the cloth a woven grid of threads, the sandstone grains and bedding, the bidri the brushing of the metal
  function bumpTex(look) {
    const L = LOOK[look] || {}, ppu = SZ(LO() ? 40 : (L.cloth || L.stone || L.silver ? 96 : 64)), Wd = Math.round(HALF * 2 * ppu), C = Wd / 2, px = v => C + v * ppu;
    return X.canvasTex('chBump-' + (L.cloth ? 'cloth' : L.stone ? 'stone' : L.silver ? 'bidri' : 'plain') + '-' + ppu, Wd, Wd, (g) => {
      g.fillStyle = '#909090'; g.fillRect(0, 0, Wd, Wd);
      const r = rnd(look.length * 31 + 3);
      if (L.cloth) { const t = Math.max(2, Math.round(ppu / 32)); for (let y = 0; y < Wd; y += t) for (let x = 0; x < Wd; x += t * 2) { const o = (Math.floor(y / t) & 1) * t; g.fillStyle = '#a8a8a8'; g.fillRect(x + o, y, t, t - .5); g.fillStyle = '#7c7c7c'; g.fillRect(x + o + t, y, t, t - .5); } }
      if (L.stone) { for (let n = 0; n < Wd * 12; n++) { const v = 100 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * Wd, r() * Wd, 1 + r() * 2.5, 1 + r() * 2.5); } g.globalAlpha = .25; for (let k = 0; k < 18; k++) { g.strokeStyle = r() < .5 ? '#6a6a6a' : '#b0b0b0'; g.lineWidth = 2 + r() * 6; g.beginPath(); const y0 = r() * Wd; for (let x = 0; x <= Wd; x += 20) g.lineTo(x, y0 + Math.sin(x / Wd * 7 + k) * 10); g.stroke(); } g.globalAlpha = 1; }
      if (L.silver) { for (let n = 0; n < Wd * 1.2; n++) { const v = 128 + (r() - .5) * 60 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = .6 + r(); const y = r() * Wd; g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y + (r() - .5) * 2); g.stroke(); } }
      g.strokeStyle = '#5a5a5a';
      for (let k = -4; k <= 4; k++) { g.lineWidth = ppu * (Math.abs(k) === 4 ? .06 : .034); g.beginPath(); g.moveTo(px(-4), px(k)); g.lineTo(px(4), px(k)); g.moveTo(px(k), px(-4)); g.lineTo(px(k), px(4)); g.stroke(); }
      g.lineWidth = ppu * .05; g.strokeRect(px(-4.95), px(-4.95), 9.9 * ppu, 9.9 * ppu); g.strokeRect(px(-4.35), px(-4.35), 8.7 * ppu, 8.7 * ppu);
    });
  }
  function board(look) {
    look = LOOKS.includes(look) ? look : (X.BOARDS && X.BOARDS.chaturaji ? X.BOARDS.chaturaji.get() : 'sandal');
    const TT = T(), L = LOOK[look], g = new TT.Group();
    // the slab: a bevelled square (rounded corners), the top a separate face with the canvas
    const r0 = .28, sh = new TT.Shape(), H = HALF; sh.moveTo(-H + r0, -H); sh.lineTo(H - r0, -H); sh.quadraticCurveTo(H, -H, H, -H + r0); sh.lineTo(H, H - r0); sh.quadraticCurveTo(H, H, H - r0, H); sh.lineTo(-H + r0, H); sh.quadraticCurveTo(-H, H, -H, H - r0); sh.lineTo(-H, -H + r0); sh.quadraticCurveTo(-H, -H, -H + r0, -H);
    const bv = .08, slabG = new TT.ExtrudeGeometry(sh, { depth: TH - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: LO() ? 2 : 4, curveSegments: LO() ? 3 : 6 });
    slabG.rotateX(Math.PI / 2); slabG.translate(0, TH - bv, 0);
    const sideM = phys({ color: L.side === 'wood' ? 0xffffff : L.side, roughness: Math.max(.22, L.rough), clearcoat: L.cc, clearcoatRoughness: L.ccr, envMapIntensity: 1, metalness: L.silver ? .3 : 0 });
    if (L.side === 'wood' && X.wood) sideM.map = X.wood('chSide-' + look, L.fr0, L.fr1, 512, 512, L.grain || 1);
    if (L.stone || look === 'marble') sideM.map = topTex(look);
    const slab = new TT.Mesh(slabG, sideM); slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    const topG = new TT.PlaneGeometry(H * 2 - .02, H * 2 - .02); topG.rotateX(-Math.PI / 2);
    const topM = phys({ map: topTex(look), roughness: L.rough, clearcoat: L.cc, clearcoatRoughness: L.ccr, bumpMap: bumpTex(look), bumpScale: L.cloth ? .035 : L.stone ? .03 : L.silver ? .012 : .02, envMapIntensity: 1, metalness: L.silver ? .25 : 0 });
    if (L.silver && !X.lite && 'anisotropy' in topM) { try { topM.anisotropy = .75; topM.roughness = .38; } catch (e) {} }   // (bidri: brushed metal)
    if (L.cloth && !X.lite && 'sheen' in topM) { try { topM.sheen = .8; if (topM.sheenColor) topM.sheenColor.set(0xffc08a); topM.sheenRoughness = .5; } catch (e) {} }
    const top = new TT.Mesh(topG, topM); top.position.y = TH + .003; top.receiveShadow = true; g.add(top);
    // the rim: a half-round moulding (brass, gold, silver; sandstone a stone lip; cloth a gold braid)
    const rimM = phys({ color: L.rim, roughness: L.stone ? .8 : L.cloth ? .45 : .22, metalness: L.stone ? 0 : 1, envMapIntensity: 1.5 });
    { const pts = []; const n = LO() ? 160 : 320, Hr = H - .03; for (let i = 0; i < n; i++) { const tt = i / n * 4, s = Math.floor(tt), f = tt - s; const a = -Hr + f * 2 * Hr; pts.push(s === 0 ? new TT.Vector3(a, 0, -Hr) : s === 1 ? new TT.Vector3(Hr, 0, a) : s === 2 ? new TT.Vector3(-a, 0, Hr) : new TT.Vector3(-Hr, 0, -a)); }
      const rim = new TT.Mesh(new TT.TubeGeometry(new TT.CatmullRomCurve3(pts, true, 'catmullrom', .1), LO() ? 160 : 320, .06, LO() ? 5 : 8, true), rimM); rim.position.y = TH + .012; rim.scale.y = .55; rim.castShadow = true; g.add(rim); }
    // corner fittings: small domed mounts (brass / silver), and turned bun feet under the slab
    const metM = phys({ color: L.feetMetal || L.silver ? L.feet : L.rim, roughness: .25, metalness: 1, envMapIntensity: 1.6 });
    const domeG = geo('chDome', () => { const a = []; for (let k = 0; k <= 8; k++) { const q = k / 8 * Math.PI / 2; a.push(new TT.Vector2(Math.cos(q) * .2, Math.sin(q) * .07)); } return new TT.LatheGeometry(a, LO() ? 12 : 20); });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { if (L.stone || L.cloth) break; const d = new TT.Mesh(domeG, metM); d.position.set(sx * (H - .42), TH + .004, sz * (H - .42)); d.castShadow = true; g.add(d); }
    const footG = geo('chFoot', () => { const a = [[0, 0], [.32, 0], [.36, .05], [.3, .12], [.34, .18], [.22, .22], [0, .22]].map(([x, y]) => new TT.Vector2(x, y)); return new TT.LatheGeometry(a, LO() ? 12 : 24); });
    const footM = phys({ color: L.feet, roughness: .35, metalness: L.feetMetal ? 1 : 0, clearcoat: L.feetMetal ? 0 : .6, envMapIntensity: 1 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = new TT.Mesh(footG, footM); f.position.set(sx * (H - .6), -.22, sz * (H - .6)); f.castShadow = true; g.add(f); }
    if (L.cloth) { // the cloth hangs over the table's edge: a thin skirt of the same red with a gold fringe
      const skM = phys({ map: topTex(look), color: 0xffffff, roughness: .85, side: TT.DoubleSide });
      for (let s = 0; s < 4; s++) { const p = new TT.Mesh(geo('chSkirt', () => new TT.PlaneGeometry(H * 2 + .04, .26, 1, 1)), skM); const a = s * Math.PI / 2; p.position.set(Math.sin(a) * (H + .015), TH - .1, Math.cos(a) * (H + .015)); p.rotation.y = a; g.add(p); }
    }
    g.userData = { look, top: TH, pos, HALF, piece: (k, t) => piece(k, t), W: H * 2, H: H * 2 };
    return g;
  }

  /* ---------- the pieces ---------- */
  // stripe maps for the lathe bodies: v along the profile (0 = base, 1 = top); the bands (gold / black rings) at fixed heights
  function bandTex(key, base, ring, ring2, bands) {
    return X.canvasTex('chBand-' + key, 8, SZ(256), (g, W, Hh) => { Hh = Hh || 256; g.fillStyle = base; g.fillRect(0, 0, W, Hh); for (const [a, b, c] of bands) { g.fillStyle = c === 2 ? ring2 : ring; g.fillRect(0, Hh * (1 - b), W, Hh * (b - a)); } });
  }
  // the gem stones: onyx, jade, citrine, carnelian (veins, a soft glow)
  function gemTex(k) {
    return X.canvasTex('chGem' + k, SZ(256), SZ(256), (g, W, Hh) => {
      Hh = Hh || W; const r = rnd(k * 41 + 7), base = ['#2a2628', '#57c084', '#ffd25a', '#e2583a'][k], vein = ['#4a4448', '#9be0b8', '#fff0b0', '#ff9a6a'][k];
      g.fillStyle = base; g.fillRect(0, 0, W, Hh);
      for (let n = 0; n < 26; n++) { g.strokeStyle = vein; g.globalAlpha = .08 + r() * .18; g.lineWidth = 1 + r() * 4; g.beginPath(); let x = r() * W, y = 0; g.moveTo(x, y); while (y < Hh) { x += (r() - .5) * 18; y += 10; g.lineTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
    });
  }
  // meenakari: the army's colour with small white and gold flowers
  function meenaTex(k) {
    return X.canvasTex('chMeena' + k, SZ(256), SZ(256), (g, W, Hh) => {
      Hh = Hh || W; const r = rnd(k * 13 + 5); g.fillStyle = CSS[k] === '#262220' ? '#17151a' : CSS[k]; g.fillRect(0, 0, W, Hh);   // (meena black: a black ground, not navy — 2026-12-04 review)
      for (let n = 0; n < 22; n++) { const x = (n % 6 + .5) * W / 6 + (Math.floor(n / 6) % 2) * W / 12, y = (Math.floor(n / 6) + .5) * Hh / 4; for (let p = 0; p < 5; p++) { g.save(); g.translate(x, y); g.rotate(p * Math.PI * 2 / 5); g.fillStyle = '#fbf6ec'; g.beginPath(); g.ellipse(0, -W * .03, W * .012, W * .028, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(x, y, W * .01, 0, Math.PI * 2); g.fill(); }
    });
  }
  // the colours of the bone stains (bone white with a deep stain; black is ebony)
  const STAIN = [0x2a1e18, 0x3f8a55, 0xd99a2a, 0xa8301e];
  function setMats(k, set) {
    return mat('pm' + set + k, () => {
      const TT = T();
      if (set === 'lac') {
        const ring = k === 0 ? '#c9a040' : '#1a1208', ring2 = '#e8c45a', base = CSS[k];
        const bands = [[.0, .04, 1], [.16, .19, 2], [.2, .22, 1], [.55, .57, 2], [.58, .6, 1], [.86, .89, 2]];
        return { body: phys({ map: bandTex('lac' + k, base, ring, ring2, bands), color: 0xffffff, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1 }), trim: phys({ color: 0xe0b84e, roughness: .3, metalness: 1, envMapIntensity: 1.4 }), accent: phys({ color: COL[k], roughness: .22, clearcoat: 1, clearcoatRoughness: .06 }) };
      }
      if (set === 'bone') { const c = new TT.Color(0xefe4cc).lerp(new TT.Color(STAIN[k]), k === 0 ? .92 : .72); const m = phys({ color: c.getHex(), roughness: .38, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .9 }); if (!X.lite && 'sheen' in m) { try { m.sheen = .4; } catch (e) {} } return { body: m, trim: phys({ color: 0xf1e7d0, roughness: .4, clearcoat: .4 }), accent: m }; }
      if (set === 'brass') {   // (2026-12-04 review: four armies of one metal could not be told apart) each army its own alloy and patina: black smoked bronze, green verdigris, yellow bright brass, red copper
        const brass = phys({ color: [0x3a2c22, 0x4f8f74, 0xd8ae4a, 0xc0603e][k], roughness: [.42, .5, .24, .28][k], metalness: [.9, .55, 1, 1][k], envMapIntensity: 1.5 }); const en = phys({ color: k === 0 ? 0x1c1c22 : COL[k], roughness: .15, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1 }); return { body: brass, trim: brass, accent: en }; }
      if (set === 'gem') {   // (2026-12-04 review: read like the lac set) cut stone that light passes into: transmission, a refractive index, the army's colour deepening with thickness
        const m = phys({ map: gemTex(k), color: 0xffffff, roughness: .02, metalness: 0, transmission: k === 0 ? .35 : .8, thickness: 1.1, ior: 1.6, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.4, specularIntensity: 1, iridescence: .35, iridescenceIOR: 1.4, emissive: [0x1a1418, 0x0a3a1c, 0x4a3000, 0x3a0a04][k], emissiveIntensity: .5 });
        if (m.attenuationColor) { m.attenuationColor.set([0x403a38, 0x1f8a4c, 0xe8a816, 0xb3261a][k]); m.attenuationDistance = .32; } return { body: m, trim: phys({ color: 0xe0b84e, roughness: .25, metalness: 1, envMapIntensity: 1.5 }), accent: m }; }
      if (set === 'meena') { const gold = phys({ color: 0xe6be5a, roughness: .2, metalness: 1, envMapIntensity: 1.6 }); const en = phys({ map: meenaTex(k), color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1 }); return { body: en, trim: gold, accent: en }; }
      // silver
      const ag = phys({ color: [0x4a4a52, 0x8cc4a0, 0xead48c, 0xdc8470][k], roughness: [.3, .2, .16, .18][k], metalness: 1, envMapIntensity: 1.7 });   // (oxidised silver, a green-washed silver, gilt silver, rose gold: the army shows on the whole piece)
      const gm = phys({ color: k === 0 ? 0x101014 : COL[k], roughness: .05, metalness: .1, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2 });
      return { body: ag, trim: ag, accent: gm };
    });
  }
  // which material the lathe body takes (gem/bone: the body; brass/silver: metal with an accent band mesh; meena: enamel with gold)
  const lathe = (key, pts, segs) => geo(key, () => new (T().LatheGeometry)(pts.map(([x, y]) => new (T().Vector2)(x, y)), segs || (LO() ? 14 : 22)));
  // the base every piece stands on: a moulded foot (bead, cove, fillet)
  const FOOT = [[0, 0], [.32, 0], [.335, .012], [.335, .042], [.32, .055], [.28, .062], [.262, .078], [.272, .09], [.25, .102], [.2, .11]];
  function sculpt(k, type, set) {
    const TT = T(), M = setMats(k, set), g = new TT.Group(), add = (gm, m, x, y, z) => { const o = new TT.Mesh(gm, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    const metalBody = set === 'brass' || set === 'silver';
    const bodyM = M.body, trimM = M.trim, acc = M.accent;
    let h = .6;
    if (type === 5) {   // pawn: a bell with a collar and a ball
      add(lathe('chPawn', FOOT.concat([[.17, .13], [.16, .17], [.175, .24], [.205, .3], [.21, .33], [.19, .36], [.12, .38], [.14, .395], [.14, .415], [.085, .43], [.1, .46], [.115, .5], [.1, .54], [.065, .565], [0, .575]])), bodyM);
      if (metalBody) add(lathe('chPawnB', [[.211, .3], [.222, .315], [.22, .335], [.208, .345]]), acc);
      h = .58;
    } else if (type === 1) {   // king: a tall turned body, a bulb, the royal parasol (chhatra) with a finial
      add(lathe('chKing', FOOT.concat([[.17, .13], [.15, .2], [.14, .3], [.16, .36], [.22, .42], [.25, .5], [.235, .58], [.18, .64], [.1, .67], [.115, .69], [.065, .71], [.05, .78], [0, .78]])), bodyM);
      // the parasol: a shallow dome with a scalloped rim
      const para = geo('chPara' + (LO() ? 'l' : ''), () => { const n = LO() ? 24 : 36, gm = new TT.LatheGeometry([[0, .2], [.12, .17], [.22, .1], [.29, .02], [.3, 0], [.27, -.005]].map(([x, y]) => new TT.Vector2(x, y)), n); const p = gm.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > .2) { const a = Math.atan2(z, x), w = 1 + .06 * Math.cos(a * 12); p.setX(i, x * w); p.setZ(i, z * w); p.setY(i, p.getY(i) - (1 - Math.cos(a * 12)) * .012 * (r / .3)); } } gm.computeVertexNormals(); return gm; });
      const pm = metalBody ? acc : set === 'lac' ? M.accent : set === 'meena' ? trimM : bodyM; add(para, pm, 0, .79); if (set !== 'meena') { const pu = new TT.Mesh(para, mat('chParaIn' + set + k, () => { const m = (metalBody ? acc : trimM).clone();   /* (2026-12-05: one cached underside served every army — all four parasols read as the first army's metal) */ m.side = TT.BackSide; return m; })); pu.position.y = .79; g.add(pu); }
      add(lathe('chFin', [[0, 0], [.05, 0], [.035, .03], [.045, .06], [.03, .09], [.012, .14], [0, .16]], LO() ? 10 : 16), trimM, 0, .98);
      if (set === 'silver') add(geo('chGemTop', () => new TT.SphereGeometry(.055, 14, 10)), acc, 0, 1.13);
      h = 1.14;
    } else if (type === 2) {   // elephant: a war elephant on the foot — body, head, ears, trunk, tusks, legs, a howdah
      add(lathe('chElBase', FOOT.concat([[.2, .11], [0, .11]])), bodyM);
      const sp = geo('chSph', () => new TT.SphereGeometry(1, LO() ? 12 : 16, LO() ? 8 : 11));
      const body = add(sp, bodyM, 0, .4, -.03); body.scale.set(.21, .18, .27);
      const head = add(sp, bodyM, 0, .47, .2); head.scale.set(.15, .15, .14);
      for (const s of [-1, 1]) { const ear = add(geo('chSphE', () => new TT.SphereGeometry(1, 10, 8)), set === 'lac' ? M.accent : bodyM, s * .145, .48, .15); ear.scale.set(.035, .13, .1); ear.rotation.y = s * .35; }
      for (const [lx, lz] of [[-.11, -.14], [.11, -.14], [-.11, .1], [.11, .1]]) add(geo('chLeg', () => new TT.CylinderGeometry(.06, .068, .26, LO() ? 7 : 9, 1, true)), bodyM, lx, .23, lz);
      const trunkC = new TT.CatmullRomCurve3([new TT.Vector3(0, .44, .31), new TT.Vector3(0, .34, .37), new TT.Vector3(0, .22, .38), new TT.Vector3(0, .15, .42), new TT.Vector3(0, .17, .47)]);
      const trunk = new TT.Mesh(geo('chTrunk', () => { const tg = new TT.TubeGeometry(trunkC, LO() ? 8 : 12, .045, LO() ? 5 : 7, false); const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const tt = i / p.count; p.setX(i, p.getX(i) * (1 - tt * .45)); } tg.computeVertexNormals(); return tg; }), bodyM); trunk.castShadow = true; g.add(trunk);
      const tuskM = set === 'bone' ? trimM : mat('chTusk', () => phys({ color: 0xf6eedc, roughness: .3, clearcoat: .6 }));
      for (const s of [-1, 1]) { const tk = add(geo('chTusk', () => new TT.ConeGeometry(.02, .16, 8)), tuskM, s * .06, .36, .35); tk.rotation.x = Math.PI / 2 + .35; }
      for (const s of [-1, 1]) add(geo('chEye', () => new TT.SphereGeometry(.016, 8, 6)), mat('chEyeM', () => phys({ color: 0x0c0806, roughness: .2 })), s * .09, .52, .31);
      // the howdah: a cloth (the army's colour, gold edge) and a small pavilion with a dome
      const clM = mat('chClothM' + set + k, () => { const m = (set === 'lac' || set === 'bone' || set === 'gem' ? M.accent : acc).clone(); m.side = TT.DoubleSide; return m; }); const cl = add(geo('chCloth', () => new TT.CylinderGeometry(.225, .225, .02, LO() ? 12 : 20, 1, true, -Math.PI * .5, Math.PI)), clM, 0, .55, -.05); cl.rotation.z = Math.PI / 2; cl.scale.set(1, 1.3, 1);
      add(lathe('chHowdah', [[0, 0], [.12, 0], [.125, .02], [.11, .03], [.1, .07], [.115, .08], [.115, .09], [.08, .11], [.09, .15], [.06, .19], [.02, .22], [0, .23]], LO() ? 10 : 18), metalBody || set === 'meena' ? trimM : M.trim, 0, .57, -.06);
      h = .8;
    } else if (type === 3) {   // horse: a neck rising from the foot, the head bent forward, ears, a mane in the army's colour
      add(lathe('chHoBase', FOOT.concat([[.2, .11], [0, .11]])), bodyM);
      const neckC = new TT.CatmullRomCurve3([new TT.Vector3(0, .1, -.08), new TT.Vector3(0, .26, -.07), new TT.Vector3(0, .42, -.02), new TT.Vector3(0, .54, .05)]);
      add(geo('chNeck', () => { const tg = new TT.TubeGeometry(neckC, LO() ? 7 : 10, .14, LO() ? 9 : 14, false); const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), tt = Math.max(0, (y - .1) / .44); p.setZ(i, p.getZ(i) * (1.35 - tt * .35)); p.setX(i, p.getX(i) * (.9 - tt * .25)); } tg.computeVertexNormals(); return tg; }), bodyM);
      const sp = geo('chSph', () => new TT.SphereGeometry(1, LO() ? 12 : 16, LO() ? 8 : 11));
      const head = add(sp, bodyM, 0, .58, .15); head.scale.set(.11, .115, .24); head.rotation.x = .62;
      const muz = add(sp, bodyM, 0, .47, .32); muz.scale.set(.1, .095, .1);
      const crest = add(sp, bodyM, 0, .62, .03); crest.scale.set(.12, .12, .13);
      for (const s of [-1, 1]) { const ear = add(geo('chEar', () => new TT.ConeGeometry(.032, .11, 8)), bodyM, s * .055, .74, .02); ear.rotation.z = -s * .2; ear.rotation.x = -.2; }
      for (const s of [-1, 1]) add(geo('chEye', () => new TT.SphereGeometry(.016, 8, 6)), mat('chEyeM', () => phys({ color: 0x0c0806, roughness: .2 })), s * .095, .6, .2);
      const maneM = set === 'lac' ? M.trim : set === 'bone' ? mat('chManeB', () => phys({ color: 0x3a2412, roughness: .6 })) : metalBody ? acc : trimM;
      for (let q = 0; q < 6; q++) { const tt = q / 5, p = neckC.getPoint(.15 + tt * .8); const m = add(geo('chSphS', () => new TT.SphereGeometry(1, 8, 6)), maneM, 0, p.y + .03, p.z - .115 + tt * .02); m.scale.set(.03, .065, .05); m.rotation.x = -.5 + tt * .4; }
      // a bridle in gold
      const br = add(geo('chBridle', () => new TT.TorusGeometry(.09, .009, 6, LO() ? 14 : 22)), trimM, 0, .51, .25); br.rotation.x = .9; br.scale.set(1, 1.1, 1);
      h = .82;
    } else {   // boat: a hull with peacock prows (mayurpankhi), a pavilion amidships
      add(lathe('chBoBase', FOOT.concat([[.2, .11], [0, .11]])), bodyM);
      const n0 = g.children.length;
      const hull = geo('chHull', () => { const sg = new TT.SphereGeometry(1, LO() ? 14 : 20, LO() ? 6 : 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); p.setY(i, y + Math.pow(Math.abs(z), 3) * .55); } sg.computeVertexNormals(); return sg; });
      const hullM = mat('chHullM' + set + k, () => { const m = (set === 'lac' ? M.accent : bodyM).clone(); m.side = TT.DoubleSide; return m; }); const hm = add(hull, hullM, 0, .28, 0); hm.scale.set(.165, .13, .47);   // (2026-12-04 review: long and low, so it reads as a boat)
      // the deck: a flat lid
      const deck = add(geo('chDeck', () => { const c = new TT.CircleGeometry(1, LO() ? 14 : 20); c.rotateX(-Math.PI / 2); return c; }), set === 'lac' ? M.body : trimM, 0, .282, 0); deck.scale.set(.163, 1, .465);
      // the peacock prows: a neck curving up, a head with a crest, at both ends (mirrored)
      for (const s of [-1, 1]) {
        const c = new TT.CatmullRomCurve3([new TT.Vector3(0, .28, s * .42), new TT.Vector3(0, .42, s * .53), new TT.Vector3(0, .62, s * .52), new TT.Vector3(0, .68, s * .45)]);
        const nk = new TT.Mesh(geo('chProw' + s, () => { const tg = new TT.TubeGeometry(c, LO() ? 7 : 10, .035, LO() ? 5 : 7, false); const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const tt = Math.min(1, Math.max(0, (p.getY(i) - .28) / .4)); p.setX(i, p.getX(i) * (1.3 - tt * .5)); } tg.computeVertexNormals(); return tg; }), trimM); nk.castShadow = true; g.add(nk);
        const hd = add(geo('chSphS', () => new TT.SphereGeometry(1, 8, 6)), trimM, 0, .695, s * .43); hd.scale.set(.036, .034, .05);
        for (let f = -1; f <= 1; f += 2) { const cr = add(geo('chCrest', () => new TT.CylinderGeometry(.004, .004, .06, 4)), trimM, f * .012, .74, s * .43); cr.rotation.z = f * .3; add(geo('chCrestB', () => new TT.SphereGeometry(.011, 6, 4)), set === 'lac' || metalBody ? acc : M.accent, f * .021, .77, s * .43); }
      }
      // the pavilion (a canopy on four posts)
      for (const [px, pz] of [[-.06, -.09], [.06, -.09], [-.06, .09], [.06, .09]]) add(geo('chPost', () => new TT.CylinderGeometry(.01, .01, .13, 6)), trimM, px, .345, pz);
      const cano = add(lathe('chCanopy', [[0, .1], [.06, .09], [.11, .05], [.13, .01], [.12, 0], [0, 0]], LO() ? 10 : 18), set === 'lac' ? M.accent : metalBody ? acc : trimM, 0, .41, 0); cano.scale.set(.9, 1, 1.15);
      add(geo('chCanF', () => new TT.ConeGeometry(.018, .06, 8)), trimM, 0, .53, 0);
      // (2026-12-04) the boat lies across its army's forward direction: seen from its own side it shows its long flank and both
      // peacock prows (bow-on, from the front, it read as a round pot)
      const across = new TT.Group(); across.rotation.y = Math.PI / 2; g.children.slice(n0).forEach(o => across.add(o)); g.add(across);
      h = .66;
    }
    return { g, h };
  }
  // seat: the army (colour); type: 1 king … 5 pawn; set: one of SETS. The group's origin is the base's centre on the board top.
  function piece(k, type, set) {
    set = SETS.includes(set) ? set : (X.PIECES && X.PIECES.chaturaji ? X.PIECES.chaturaji.get() : 'lac');
    const { g, h } = sculpt(k, type, set);
    const sh = X.contact ? X.contact(.36, .55) : null; if (sh) { sh.position.y = .004; g.add(sh); g.userData.sh = sh; }
    g.userData.h = h; g.userData.k = k; g.userData.type = type; g.userData.set = set;
    return g;
  }

  /* ---------- the long dice (pāśaka): a bar of bone, four long faces marked 2 3 4 5 with ring-and-dot ---------- */
  const DL = .95, DW = .2;   // length, width (square section)
  function dieTex() {
    return X.canvasTex('chDie', SZ(512), SZ(512), (g, W, Hh) => {
      Hh = Hh || W; const r = rnd(5);
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#efe2c4'); gr.addColorStop(.5, '#fbf3e0'); gr.addColorStop(1, '#e8d8b4'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      for (let n = 0; n < 60; n++) { g.strokeStyle = `rgba(150,120,70,${.05 + r() * .08})`; g.lineWidth = 1; g.beginPath(); const y = r() * Hh; g.moveTo(0, y); g.lineTo(W, y + (r() - .5) * 10); g.stroke(); }
      // four strips (the long faces), each with its value as ring-dots along the length
      const vals = [2, 3, 4, 5];
      for (let f = 0; f < 4; f++) { const y0 = f * Hh / 4, cy = y0 + Hh / 8; const n = vals[f], gap = W * .8 / Math.max(n, 2); for (let q = 0; q < n; q++) { const cx = W * .5 + (q - (n - 1) / 2) * gap; g.strokeStyle = '#4a2a10'; g.lineWidth = W * .012; g.beginPath(); g.arc(cx, cy, Hh * .04, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#4a2a10'; g.beginPath(); g.arc(cx, cy, Hh * .013, 0, Math.PI * 2); g.fill(); } }
    });
  }
  // the face up for a value: the box's faces +y, +z, −y, −z carry 2, 3, 4, 5 (rotation about the long x axis)
  const FACE_ROT = { 2: 0, 3: -Math.PI / 2, 4: Math.PI, 5: Math.PI / 2 };
  function die() {
    const TT = T();
    const gm = geo('chDieG', () => {
      const bg = new TT.BoxGeometry(DL, DW, DW, 1, 1, 1);
      // UVs: the four long faces get the four strips; the ends plain
      const uv = bg.attributes.uv, strip = f => [f / 4, (f + 1) / 4];
      // BoxGeometry face order: +x, −x, +y, −y, +z, −z (4 vertices each)
      const faceOf = { 2: 0, 3: 2, 4: 1, 5: 3 };   // box face index → strip (y+ → 2, y− → 4, z+ → 3, z− → 5)
      for (let fi = 0; fi < 6; fi++) { const s = faceOf[fi]; for (let v = 0; v < 4; v++) { const i = fi * 4 + v; const u0 = uv.getX(i), v0 = uv.getY(i); if (s === undefined) uv.setXY(i, .02 + u0 * .02, .02 + v0 * .02); else { const [a, b] = strip(s); if (fi === 2 || fi === 3) uv.setXY(i, u0, 1 - (a + (1 - v0) * (b - a))); else uv.setXY(i, u0, 1 - (a + v0 * (b - a))); } } }
      return bg;
    });
    const m = mat('chDieM', () => phys({ map: dieTex(), color: 0xffffff, roughness: .35, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: .9 }));
    const g = new TT.Group(), o = new TT.Mesh(gm, m); o.castShadow = true; o.receiveShadow = true; g.add(o);
    // rounded ends: two small caps
    for (const s of [-1, 1]) { const cp = new TT.Mesh(geo('chDieCap', () => new TT.SphereGeometry(DW * .5, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2)), m); cp.rotation.z = -s * Math.PI / 2; cp.position.x = s * DL / 2; cp.scale.set(1, .35, 1); o.add(cp); }
    g.userData = { body: o, L: DL, W: DW, face: v => FACE_ROT[v] || 0 };
    return g;
  }

  X.MODELS.chaturaji = function (live) {
    const g = board(), U = g.userData, Y = U.top;
    if (live || !E()) return g;
    const e = E();
    for (let k = 0; k < 4; k++) for (const [i, t] of e.START[k]) { const p = piece(k, t); const [x, z] = pos(i); p.position.set(x, Y, z); const [dc, dr] = e.FWD[k]; p.rotation.y = Math.atan2(dc, -dr); g.add(p); }
    const d = die(); d.position.set(1.2, Y + DW / 2, 4.55); d.rotation.y = .1; g.add(d); const d2 = die(); d2.position.set(2.45, Y + DW / 2, 4.62); d2.rotation.set(Math.PI / 2, -.08, 0); g.add(d2);
    g.scale.setScalar(.72);
    return g;
  };
  X.chaturaji = { board, piece, die, LOOKS, SETS, COL, CSS, pos, TH, HALF, DL, DW, FACE_ROT };
})();
