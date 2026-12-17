// GHOST TRAIN (PC Engine): capture the manor map between stages (game.js drawMap / drawMapWin / bakeMap) from the
// browser game → build/map/cap.bin, for tools/map.js (claude/pce-ghost-spec.md §6.10). The screen is the browser's
// 320 × 240 as it is.
//   - the still screens: the map with the first n windows lit (L n, n 0-15), and with window n's ghosts peeking out
//     (C n: its blink on and off, n 1-15). The lit windows' light without its slow flicker, no ghost at home in them and
//     no eyes in window n (the ROM's sprites), no bats, cart, flying ghosts, captions;
//   - the sprites' pictures: the ghost at home, the sheets the flying ghosts are (at half size), the cart and its
//     flashlight's light, the flash as a window lights;
//   - the places: the cart's at each frame of its ride for each stage cleared, the flying ghosts' and the bats';
//   - the captions' strings, and pictures of them and of the round's (to check the ROM's places for them).
// usage: node tools/extract-map.js
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page');
const OUT = path.join(__dirname, '../build/map');

const XF = {
  'games/ghost/game.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-map: no ' + a); s = s.split(a).join(b); };
    // (the lit window's light: its flicker left out)
    rep("glow(g, x, y - 2, 30, 'n', 0.42 + 0.04 * Math.sin(t / 9 + i));", "glow(g, x, y - 2, 30, 'n', 0.42 + (this._fz ? 0 : 0.04 * Math.sin(t / 9 + i)));");
    // (the ghost at home: left out when _ng)
    rep("      disc(g, x, y - 1 + b, 4, '7'); R(g, x - 4, y - 1 + b, 9, 6, '7');", "      if (!this._ng) { disc(g, x, y - 1 + b, 4, '7'); R(g, x - 4, y - 1 + b, 9, 6, '7');");
    rep("R(g, x - 1, y + 1 + b, 3, 1, 't');\n", "R(g, x - 1, y + 1 + b, 3, 1, 't'); }\n");
    // (window n's blink and its crest's from _on, its eyes left out when _ne)
    rep("const on = (t >> 3) & 1; glow(g, x, y - 2, 22, 'u'", "const on = this._on != null ? this._on : (t >> 3) & 1; glow(g, x, y - 2, 22, 'u'");
    rep("if (((t + ex * 7) % 50) > 6) { R(g, x + ex, y + ey, 1, 2, 'x');", "if (!this._ne && ((t + ex * 7) % 50) > 6) { R(g, x + ex, y + ey, 1, 2, 'x');");
    rep("const c = st === 1 && (t >> 3) & 1 ? 'm' : 'p';", "const c = st === 1 && (this._on != null ? this._on : (t >> 3) & 1) ? 'm' : 'p';");
    return s;
  },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const P = await open(XF), page = P.pg;
  await page.evaluate(async () => { for (let i = 0; i < 60 && !BBX.game.dotLogo(); i++) await new Promise(r => setTimeout(r, 100)); });
  const r = await page.evaluate(() => {
    const G = BBX.game, D = BB.D, R = window.GhostR, disc = window.GhostDisc;
    G.newGame('normal');
    const enc = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { w: c.width, h: c.height, b64: btoa(s) }; };
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
    if (!G._map) G._map = G.bakeMap();
    G._fz = 1; G._ng = 1; G._ne = 1;
    const screen = (st, on) => { const [c, x] = cv(320, 240), old = D.use(x); G._on = on; x.drawImage(G._map, 0, 0); for (let i = 0; i < 16; i++) G.drawMapWin(x, i, st[i], 0); D.text('MOONLIGHT MANOR', 160, 2, 'm', { a: 'c' }); D.use(old); G._on = null; return enc(c); };
    const out = { L: [], C: [] };
    for (let n = 0; n <= 15; n++) out.L.push(screen(Array.from({ length: 16 }, (_, i) => i < n ? 2 : 0)));
    for (let n = 1; n <= 15; n++) out.C.push([1, 0].map((on) => screen(Array.from({ length: 16 }, (_, i) => i < n ? 2 : i === n ? 1 : 0), on)));
    // the ghost at home (bob 0): window 0 lit with it and without, its dots the ones that differ (from the window's centre)
    { const w = G.mapWin(0), one = (ng) => { const [c, x] = cv(320, 240), old = D.use(x); G._ng = ng; x.drawImage(G._map, 0, 0); G.drawMapWin(x, 0, 2, 0); D.use(old); return x.getImageData(0, 0, 320, 240).data; };
      const a = one(0), b = one(1), px = []; for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) { const i = (y * 320 + x) * 4; if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) px.push([x - w.x, y - w.y, a[i], a[i + 1], a[i + 2]]); }
      out.ghost = px; G._ng = 1; }
    // the flying ghosts' sheets at half size, the cart (its centre at (8, 12)), its light, the flash's disc
    out.sheets = ['sheet0', 'sheet1'].map((n) => { const [c, x] = cv(16, 16), old = D.use(x); D.spr(n, 0, 0, { s: 0.5 }); D.use(old); return enc(c); });
    { const [c, g] = cv(16, 16), old = D.use(g), cx = 8, cy = 12;
      R(g, cx - 6, cy - 6, 12, 5, '1'); R(g, cx - 5, cy - 5, 10, 3, 'q'); R(g, cx - 5, cy - 5, 10, 1, 'p');
      R(g, cx - 4, cy - 1, 2, 2, '1'); R(g, cx + 2, cy - 1, 2, 2, '1');
      R(g, cx - 2, cy - 10, 5, 4, '1'); R(g, cx - 1, cy - 9, 3, 3, 'G'); R(g, cx - 2, cy - 11, 6, 2, 'm'); R(g, cx - 4, cy - 9, 2, 3, 'd');
      D.use(old); out.cart = enc(c); }
    { const [c, g] = cv(24, 16), old = D.use(g), cx = 0, cy = 14; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx + 3, cy - 8); g.lineTo(cx + 18, cy - 13); g.lineTo(cx + 18, cy - 3); g.fill(); D.use(old); out.beam = enc(c); }
    { const [c, g] = cv(40, 40); disc(g, 20, 20, 16, 'l'); out.flash = enc(c); }
    // the cart's place each frame (t 0-330) of the map after stage d (1-15) is cleared, and its bob
    out.cartAt = [];
    for (let d = 1; d <= 15; d++) { const just = d - 1, P = G.mapPath(Math.max(0, just), Math.min(15, d)), a = [];
      for (let t = 0; t <= 330; t++) { const k = Math.max(0, Math.min(1, (t - 70) / (150 - 70))), e = k * k * (3 - 2 * k), [cx, cy] = P.at(e), bob = k > 0 && k < 1 ? ((t >> 2) & 1) : 0; a.push([Math.round(cx), Math.round(cy) - bob, k >= 1 ? 1 : 0]); }
      out.cartAt.push(a); }
    // the bats (t 0-330): the middle of each (x, y), its wings up
    out.bats = []; for (let t = 0; t <= 330; t++) { const a = []; for (let k = 0; k < 4; k++) { const an = t / 40 + k * 1.6, bx = 160 + Math.cos(an) * (40 + k * 9), by = 20 + Math.sin(an * 1.3) * 10 + k * 3, f = ((t >> 2) + k) & 1; a.push([Math.round(bx - 1) + 1, Math.round(by), f]); } out.bats.push(a); }
    // the flying ghosts after stage d is cleared: [t][k] = [x, y] of the sheet's top left (or null)
    out.fly = [];
    for (let d = 1; d <= 15; d++) { const w = G.mapWin(d - 1), a = [];
      for (let t = 0; t < 50; t++) { const q = []; for (let k = 0; k < 6; k++) { const f = Math.max(0, Math.min(1, (t - k * 4) / 30)); if (f <= 0 || f >= 1) { q.push(null); continue; }
          const sx = 160 + (k - 2.5) * 24, sy = 250, px = sx + (w.x - sx) * f, py = sy + (w.y - sy) * f - Math.sin(f * Math.PI) * 30; q.push([Math.round(px - 4), Math.round(py - 4)]); }
        a.push(q); }
      out.fly.push(a); }
    // the windows' centres, the captions
    out.win = Array.from({ length: 16 }, (_, i) => { const w = G.mapWin(i); return [w.x, w.y]; });
    const ST = window.GhostStages; out.caption = [];
    for (let d = 1; d <= 15; d++) { const df = ST.DEFS[Math.min(d, ST.count - 1)], fl = ['1F', '2F', '3F', '4F'][d >> 2]; out.caption.push(fl + '  STAGE ' + (d + 1) + '  ' + df.name); }
    out.boss = ST.MAP16.boss;
    // the captions as drawn (the bar, the letters in 'l'), and ROUND 12 (the ROM draws them: tools/map.js checks its places)
    out.capImg = out.caption.map((s) => { const [c, g] = cv(320, 240), old = D.use(g); R(g, 40, 228, 240, 12, '1'); D.text(s, 160, 230, 'l', { a: 'c' }); D.use(old); return enc(c); });
    { const [c, g] = cv(320, 240), old = D.use(g); D.text('ROUND 12', 300, 2, 'x', { a: 'r' }); D.use(old); out.roundImg = enc(c); }
    return out;
  });
  fs.writeFileSync(path.join(OUT, 'cap.bin'), v8.serialize(r));
  console.log('map: L', r.L.length, 'C', r.C.length, 'ghost dots', r.ghost.length, 'captions', r.caption.join(' | '));
  await P.close();
})();
