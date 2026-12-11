/* =====================================================================
   Flick Links on the 3D table — a hole built of hexagonal tiles (flat-top), as a board game laid out on the table:
   each tile a thick card with a bevelled top and its edge showing, stacked one level per 2.4 cm (the sides show the seams of
   the stacked layers), ramps tilting up to the next level, craters dished in. The surfaces are painted for the touch of the
   real thing: fairways mown in a checked pattern with blades of grass, a longer rough with a few layers of fuzz, close-cut
   greens, raked sand, water, roads with lane marks, steel plate, regolith …; props stand on their tiles (trees, cacti,
   buildings, machines, domes, bumpers, warp hatches, conveyor rollers), slope arrows are printed as on the cardboard original.
   Six courses (Table3D.BOARDS.golf — the 盤 row picks the course): hills · links · canyon · city · factory · moon.
   Registers: Table3D.MODELS.golf(live, look) (the showcase: the course's first hole), Table3D.golf = { build(h), THEME, ball, … }
   userData of a built hole: { K, base, xz(x, y) → [wx, wz], wy(z) → world y, cx, cy (the board's middle, cm), hole }
   Units: cm on the table (board/golf/engine.js); K world units per cm (chosen per hole so the long side stays on the table).
   ===================================================================== */
(function () {
  'use strict';
  const X = window.Table3D; if (!X) return;
  const T = () => window.THREE;
  const E = () => window.GolfEngine;
  const LO = () => !!(X.coarse || X.lite);
  const SZ = v => Math.round(v * (X.texScale ? X.texScale() : 1));
  const BASE = 1.1;        // the bottom card's thickness (cm): the ground of level 0 is this far above the table
  const GAP = .18;         // the seam between tiles
  const TS = 26;           // a top texture spans this many cm
  const LOOKS = ['hills', 'links', 'canyon', 'city', 'factory', 'moon', 'snow', 'volcano', 'jungle', 'haunt', 'reef', 'sky', 'toy', 'candy', 'galaxy', 'clock', 'crystal', 'giant'];
  const lin = c => new (T().Color)(c).convertSRGBToLinear();
  const mats = {}, mat = (k, f) => mats[k] || (mats[k] = f());
  const share = g => { if (X.share) X.share(g); return g; };
  const R0 = s => { let a = s >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };

  /* ---------- the themes: colours of each surface (top), the sides, the props ---------- */
  const THEME = {
    hills: { F: ['#5aa936', '#6abb43'], T: ['#5aa936', '#6abb43'], R: ['#3d8a2a', '#2f7422'], G: ['#86cc56', '#94d662'], B: ['#ead3a0'], W: ['#38b4dc', '#1a6fb0'], X: ['#3d8a2a', '#2f7422'], V: ['#2a1d14'], side: ['#7a5536', '#5f3f26'], lip: '#4f9a31', sky: ['#9fd2ff', '#e9f6ff'], ground: '#5d9b3c', flag: '#e8323a' },
    links: { F: ['#78a848', '#86b653'], T: ['#78a848', '#86b653'], N: ['#c9b26a', '#b39a52'], R: ['#c9b26a', '#b39a52'], G: ['#95d066', '#a3d873'], B: ['#e8d29c'], W: ['#2f86b8', '#175a8c'], X: ['#5c8a3a', '#4a7430'], V: ['#2a1d14'], side: ['#b08c5c', '#8d6c43'], lip: '#7aa046', sky: ['#a9c9e6', '#eef4f8'], ground: '#c4b27a', flag: '#f2c230' },
    canyon: { F: ['#a9a653', '#b7b15e'], T: ['#a9a653', '#b7b15e'], R: ['#b58a55', '#a27645'], Y: ['#c46a3e', '#a8532f'], G: ['#8ccc5a', '#9ad566'], B: ['#e8be82'], W: ['#3ab0c4', '#1d7096'], X: ['#b58a55', '#a27645'], V: ['#1d120c'], side: ['#c0633a', '#8e4024'], lip: '#9a8a48', sky: ['#7fb6e8', '#ffe3bd'], ground: '#c27a4a', flag: '#2a7de1' },
    city: { A: ['#43474e', '#383b41'], S: ['#bdb6aa', '#a9a296'], F: ['#62ad43', '#6fbb4c'], T: ['#62ad43', '#6fbb4c'], G: ['#8ad05a', '#97d866'], B: ['#e6cf9e'], W: ['#4cb8e8', '#2479c0'], H: ['#8a8f98'], R: ['#4f8f35', '#447d2d'], V: ['#14161a'], side: ['#8d8a84', '#74716b'], lip: '#9a958c', sky: ['#8fc4f2', '#f3f7fb'], ground: '#77777a', flag: '#ff5b2e' },
    factory: { M: ['#8b9299', '#727980'], C: ['#2e3236', '#23262a'], K: ['#8b9299', '#727980'], P: ['#8b9299', '#727980'], L: ['#7dff3c', '#3fd11a'], G: ['#3fbf5a', '#36ad4e'], T: ['#3fbf5a', '#36ad4e'], H: ['#5c6269'], F: ['#3fbf5a', '#36ad4e'], R: ['#4b8a3a', '#3f7a30'], B: ['#d9c08a'], V: ['#0e0f11'], W: ['#3aa0d0', '#1f6f9a'], side: ['#545a61', '#3d4247'], lip: '#9aa1a8', sky: ['#3a3f47', '#6c737c'], ground: '#4a4f55', flag: '#ffcc00' },
    moon: { D: ['#aeadaa', '#9b9a97'], N: ['#7f7e7b', '#6f6e6b'], O: ['#a3a29f', '#8f8e8b'], E: ['#aeadaa'], G: ['#5ad7a8', '#49c495'], T: ['#5ad7a8', '#49c495'], V: ['#07070a'], F: ['#aeadaa', '#9b9a97'], R: ['#7f7e7b', '#6f6e6b'], B: ['#d8d2c2'], W: ['#3a6fd0', '#2a4fa0'], side: ['#77767a', '#5b5a5e'], lip: '#8e8d8a', sky: ['#04050c', '#0d1230'], ground: '#46464b', flag: '#ffd23f' },
    // (2026-12-04 コース拡充) the snow field, the volcano, the jungle
    snow: { F: ['#eef4fa', '#e2ecf5'], T: ['#eef4fa', '#e2ecf5'], Z: ['#ffffff', '#eef3f8'], X: ['#f4f8fb', '#e6eef5'], R: ['#ffffff', '#eef3f8'], I: ['#bfe8f6', '#8fd0ea'], G: ['#7fcf6a', '#8ed878'], B: ['#e6d8b8'], W: ['#4a9cc8', '#25679a'], V: ['#1a2430'], side: ['#dfe9f2', '#a9bccd'], lip: '#ffffff', sky: ['#7fbdf0', '#eaf4fb'], ground: '#f2f6fa', flag: '#e8323a' },
    volcano: { F: ['#4c4642', '#403a36'], T: ['#5a524c', '#4c4540'], Y: ['#2f2b29', '#25211f'], R: ['#2f2b29', '#25211f'], Q: ['#ff4a10', '#ffb020'], J: ['#3a3330', '#2c2624'], G: ['#6fbf4f', '#7ccb5a'], B: ['#9a8f84'], V: ['#120c0a'], X: ['#2f2b29', '#25211f'], side: ['#3a2c26', '#1f1714'], lip: '#5a4c42', sky: ['#4a3a44', '#f0a77e'], ground: '#2f2a28', flag: '#ffd23f' },
    jungle: { F: ['#4fa83a', '#5cb744'], T: ['#4fa83a', '#5cb744'], R: ['#3b8a2a', '#2f7a22'], X: ['#2f7a22', '#25661c'], U: ['#3fb2c0', '#2a8aa0'], W: ['#2e9ab0', '#1e6f88'], G: ['#7fd25a', '#8fdc66'], B: ['#e0cf9a'], V: ['#1e140c'], side: ['#6b4a2e', '#4f341e'], lip: '#3f8a2a', sky: ['#8fd0c8', '#effae8'], ground: '#2f7a2a', flag: '#ff5b2e' },
    // (第2弾) the haunted manor, the reef, the sky islands, the toy box
    haunt: { F: ['#6f7a4a', '#5f6a40'], T: ['#6f7a4a', '#5f6a40'], R: ['#4e5a36', '#434e2e'], X: ['#3e4630', '#353c28'], W: ['#3e5a4a', '#2a4036'], G: ['#7fae5a', '#8cbb66'], B: ['#b9ab88'], k: ['#3a3048', '#2e2638'], P: ['#4a4a52', '#3a3a42'], H: ['#4a4a52'], V: ['#0c0a12'], side: ['#5a4e5e', '#3a3040'], lip: '#4a5236', sky: ['#2a2448', '#7a6a9a'], ground: '#3a4030', flag: '#b46bff' },
    reef: { F: ['#e8d9a8', '#ddcc98'], T: ['#e8d9a8', '#ddcc98'], R: ['#5aa07a', '#4a9070'], X: ['#3f8a6a', '#337a5c'], Y: ['#e08a7a', '#c8706a'], W: ['#0f3a6a', '#082a52'], G: ['#7fd8a0', '#8fe2ae'], B: ['#f2e6c0'], b: ['#c9b98a', '#b9a97a'], V: ['#06182a'], side: ['#c9b88a', '#9a8a62'], lip: '#dccb98', sky: ['#062c55', '#1f7fa8'], ground: '#d8c898', flag: '#ff6a8a' },
    sky: { F: ['#7ed05a', '#8edc66'], T: ['#7ed05a', '#8edc66'], R: ['#5aa63a', '#4a9630'], G: ['#a6e67a', '#b4ee88'], B: ['#f2e4b8'], f: ['#cfd8e2', '#b8c4d0'], V: ['#ffffff'], X: ['#5aa63a', '#4a9630'], side: ['#8a6a4a', '#5a4030'], lip: '#6ab84a', sky: ['#5fb0f0', '#eaf6ff'], ground: '#ffffff', flag: '#ff4a6a' },
    // (2026-12-05 第3弾) the land of sweets: icing fairways, a mint green, sugar bunkers, a river of chocolate, jelly and caramel, biscuit sides
    // (2026-12-05 第3弾) stardust: decks of dark glass hung in space, a green that glows, gravity wells
    galaxy: { F: ['#2a2f6a', '#343a80'], T: ['#5a4ae0', '#6a5af0'], R: ['#2a2f6a', '#343a80'], G: ['#3fd8c0', '#58e6cc'], g: ['#0a0614'], K: ['#3a3f8a', '#2f3478'], P: ['#3a2a6a', '#2f2258'], V: ['#05060f'], B: ['#c9c2ff'], side: ['#4a50a8', '#1a1c40'], lip: '#8a90ff', sky: ['#05061a', '#120a2e'], ground: '#05060f', flag: '#ffe14a' },
    // (2026-12-05 第3弾) the clock tower: floors of walnut inlaid with brass, a green of baize, brass gears, an ivory dial under the hands
    clock: { F: ['#8a5a36', '#7a4e2e'], T: ['#d9a62a', '#c9961a'], R: ['#8a5a36', '#7a4e2e'], G: ['#2f8a62', '#3a986e'], r: ['#6a4a22', '#5a3e1c'], w: ['#f2ead8', '#e6dcc4'], K: ['#8a5a36', '#7a4e2e'], H: ['#5a3e28'], V: ['#0a0806'], B: ['#e6d2a8'], side: ['#6a4424', '#3a2412'], lip: '#d9a62a', sky: ['#1a120c', '#3a281a'], ground: '#1a120c', flag: '#e8323a' },
    // (2026-12-05 第3弾) the crystal cave: wet slate, a green of glowing moss, violet boost crystals, a black lake
    // (2026-12-05 第3弾) the giant's table: linen, a green felt mat, butter, spilt coffee, sugar
    giant: { F: ['#f1e6d0', '#e9dcc2'], T: ['#e2574c', '#d64a40'], R: ['#f1e6d0', '#e9dcc2'], G: ['#58b56c', '#4ca860'], I: ['#ffe07a', '#ffd660'], s: ['#e9dcc2', '#f1e6d0'], W: ['#5a341c', '#4a2a16'], H: ['#e6dcc8'], X: ['#e9dcc2', '#e0d2b6'], K: ['#f1e6d0', '#e9dcc2'], B: ['#fdfaf2'], V: ['#2a1c12'], side: ['#d8c8a8', '#9a8462'], lip: '#fffaf0', sky: ['#2a1c14', '#5a3c26'], ground: '#3a2616', flag: '#e2574c' },
    crystal: { F: ['#454a68', '#3c4160'], T: ['#8a6ae0', '#7a5ad0'], R: ['#454a68', '#3c4160'], G: ['#62d8a0', '#52c890'], x: ['#8a66ff', '#a482ff'], m: ['#2f6a4a', '#28603f'], W: ['#174a6e', '#103c5c'], H: ['#3a3e58'], X: ['#3c4160', '#343850'], K: ['#454a68', '#3c4160'], B: ['#c9c2e0'], V: ['#07070f'], side: ['#2a2e48', '#12142a'], lip: '#7a8aff', sky: ['#090914', '#161430'], ground: '#090912', flag: '#ffe14a' },
    candy: { F: ['#ffd0e2', '#ffc2d8'], T: ['#fff2a8', '#ffe98a'], R: ['#ffd0e2', '#ffc2d8'], G: ['#b8f2d8', '#a8ecd0'], B: ['#ffffff'], W: ['#6a3a1e', '#55290f'], H: ['#f6e2c0'], X: ['#ffe0ec', '#ffd0e2'], j: ['#ff5a7a', '#ff7a92'], c: ['#d98a2a', '#c2741a'], V: ['#ffffff'], side: ['#e6b877', '#c9965a'], lip: '#fff6e6', sky: ['#ffb8d8', '#fff0f6'], ground: '#ffe6f0', flag: '#ff4a8a' },
    toy: { F: ['#8fd0f0', '#7fc4e8'], T: ['#ffd23f', '#ffc61a'], R: ['#8fd0f0', '#7fc4e8'], G: ['#7ad06a', '#88da78'], B: ['#ffe08a'], H: ['#ff6a6a'], K: ['#8fd0f0', '#7fc4e8'], w: ['#ffb0c8', '#ff9ab8'], V: ['#e6c8a0'], side: ['#ffffff', '#e6eef5'], lip: '#ffffff', sky: ['#ffe9c8', '#fff6e6'], ground: '#d9b88a', flag: '#ff4a6a' },
  };
  // a top that is turf (painted blades, a bump map): not the snow field's snow, the volcano's ash, the Moon's dust, the canyon's rock
  const isGrass = (th, code) => 'FTRGNX'.includes(code) && !(th === 'moon' && 'FRN'.includes(code)) && !(th === 'canyon' && code === 'Y') && !(th === 'snow' && code !== 'G') && !(th === 'volcano' && code !== 'G') && !(th === 'reef' && 'FT'.includes(code)) && !(th === 'toy' && code !== 'G') && th !== 'candy' && th !== 'galaxy' && th !== 'clock' && th !== 'crystal' && !(th === 'giant' && code !== 'G');
  const themeOf = h => THEME[h.th] || THEME.hills;

  /* ---------- textures ---------- */
  const hex = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function noisePx(c, W, H, amp, seed) {
    const d = c.getImageData(0, 0, W, H), p = d.data, R = R0(seed);
    for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * amp; p[i] += n; p[i + 1] += n; p[i + 2] += n * .8; }
    c.putImageData(d, 0, 0);
  }
  function blades(c, W, n, cols, len, seed, ang) {
    const R = R0(seed); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = R() * W, y = R() * W, a = (ang || -Math.PI / 2) + (R() - .5) * 1.1, l = len * (.5 + R()); c.strokeStyle = cols[(R() * cols.length) | 0]; c.globalAlpha = .35 + R() * .5; c.lineWidth = .8 + R() * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.globalAlpha = 1;
  }
  // felt (2026-12-04 ユーザー：芝のテクスチャが荒い → フェルト感): soft mottling (wrapped, so it tiles) and a dense nap of tiny fibres,
  // all low in contrast — read as a fine cloth from any distance instead of scratchy blades
  function felt(c, W, a, b, seed, coarse) {
    const R = R0(seed), blob = (x, y, r, col) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const X = x + ox, Y = y + oy; if (X + r < 0 || X - r > W || Y + r < 0 || Y - r > W) continue; const g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2); } };
    for (let i = 0; i < 70; i++) blob(R() * W, R() * W, W * (.05 + R() * .14), R() < .5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.05)');
    noisePx(c, W, W, coarse ? 9 : 6, seed + 1);
    const cols = [hex(a, .9), hex(a, 1.08), hex(b, 1.1), hex(b, .94)], n = W * W / (coarse ? 26 : 34), len = W / (coarse ? 150 : 210);
    c.lineCap = 'round'; c.lineWidth = Math.max(.6, W / 900);
    for (let i = 0; i < n; i++) { const x = R() * W, y = R() * W, ang = R() * 6.283, l = len * (.4 + R()); c.globalAlpha = .1 + R() * .14; c.strokeStyle = cols[(R() * 4) | 0]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke(); }
    c.globalAlpha = 1;
  }
  // turf (2026-12-04 ユーザー：ヘックスの質感がツルツルしすぎ → リアル寄りに): a model-railway static-grass look — patchy tone at a few
  // scales, a dense pile of short fibres in light and dark greens with a few straw ones, and the same pile as a bump map so the light
  // catches it. kind: 'G' close-cut green · 'F' fairway / tee · 'R' rough (longer, darker, clumped)
  function turfPaint(c, W, a, b, seed, kind, bw) {
    const R = R0(seed), blob = (x, y, r, col) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const X2 = x + ox, Y2 = y + oy; if (X2 + r < 0 || X2 - r > W || Y2 + r < 0 || Y2 - r > W) continue; const g = c.createRadialGradient(X2, Y2, 0, X2, Y2, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X2 - r, Y2 - r, r * 2, r * 2); } };
    if (bw) { c.fillStyle = '#808080'; c.fillRect(0, 0, W, W); }
    else for (let i = 0; i < 90; i++) blob(R() * W, R() * W, W * (.03 + R() * .12), R() < .5 ? 'rgba(255,255,190,.07)' : 'rgba(0,30,0,.09)');
    const n = W * W / (kind === 'G' ? 5 : kind === 'R' ? 7 : 6), len = W / (kind === 'G' ? 260 : kind === 'R' ? 70 : 140);
    const cols = bw ? ['#5a5a5a', '#9a9a9a', '#c8c8c8', '#ffffff'] : [hex(a, .72), hex(a, .86), hex(a, 1.12), hex(b, 1.24), hex(b, .95), kind === 'G' ? hex(a, 1.05) : '#b8b06a'];
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = R() * W, y = R() * W, ang = (kind === 'R' ? -1.57 : 0) + (R() - .5) * (kind === 'R' ? 1.6 : 6.28), l = len * (.35 + R() * .9), k = (R() * cols.length) | 0;
      if (!bw && k === 5 && R() < .7) continue;   // (straw: only a few)
      c.globalAlpha = bw ? .35 + R() * .5 : .28 + R() * .42; c.strokeStyle = cols[bw ? (R() * 4) | 0 : k]; c.lineWidth = Math.max(.7, W / (kind === 'G' ? 900 : 620)) * (.7 + R() * .6);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
    }
    c.globalAlpha = 1;
  }
  const turfBump = (th, code) => { const W = SZ(LO() ? 256 : 512), kind = code === 'G' ? 'G' : 'RNX'.includes(code) ? 'R' : 'F'; return X.canvasTex('gtb-' + kind + '-' + W, W, W, c => turfPaint(c, W, '#808080', '#808080', 91 + kind.charCodeAt(0), kind, true), 1); };
  // a top surface's picture for a code in a theme (world mapped: TS cm per repeat)
  function topTex(th, code) {
    const P = THEME[th] || THEME.hills, col = P[code] || P.F || ['#6a6a6a'], W = SZ(LO() ? 256 : 512);
    return X.canvasTex('gf2-' + th + '-' + code + '-' + W, W, W, (c) => {
      const a = col[0], b = col[1] || col[0];
      c.fillStyle = a; c.fillRect(0, 0, W, W);
      const grass = isGrass(th, code);
      if ((code === 'F' || code === 'T') && grass) {   // a checked mowing pattern (soft-edged squares, as on the printed tiles), then blades
        // (2026-12-04 ユーザー：芝のタイルに謎の四角形 — the world-mapped mowing checks cut across the hexes: gone; a plain felt in two tones)
        const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, a); g.addColorStop(.5, hex(b, 1.02)); g.addColorStop(1, a); c.globalAlpha = .5; c.fillStyle = g; c.fillRect(0, 0, W, W); c.globalAlpha = 1;
      } else if (code === 'G') {   // close-cut: faint stripes

      }
      if (grass) {
        turfPaint(c, W, a, b, 7 + code.charCodeAt(0), code === 'G' ? 'G' : 'RNX'.includes(code) ? 'R' : 'F');
        if (code === 'N') { c.globalAlpha = .5; blades(c, W, W * 2, ['#d9c785', '#b49a58'], W / 60, 3); c.globalAlpha = 1; }
      } else if (th === 'snow' && 'FTZXR'.includes(code)) {   // snow: groomed corduroy on the fairway / tee, soft drifts and glitter elsewhere
        noisePx(c, W, W, 10, 21); const R = R0(code.charCodeAt(0));
        if (code === 'F' || code === 'T') { c.fillStyle = 'rgba(120,150,180,.13)'; for (let j = 0; j < 64; j++) c.fillRect(0, j * W / 64, W, W / 160); }
        else for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, r = W / 10 + R() * W / 6, g = c.createRadialGradient(x, y - r * .3, r * .1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.7, 'rgba(160,190,220,.10)'); g.addColorStop(1, 'rgba(160,190,220,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < W * 1.2; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.9)' : 'rgba(170,215,255,.6)'; c.fillRect(R() * W, R() * W, 1.2, 1.2); }
      } else if (code === 'I') {   // ice: pale and clear, with cracks and frost
        const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, a); c.fillStyle = g; c.fillRect(0, 0, W, W);
        const R = R0(31); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = W / 380;
        cracks(c, W, R, 9, 'rgba(255,255,255,.62)', 'rgba(90,140,190,.3)', W / 260);
        for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * W, r = W / 30 + R() * W / 14, g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(255,255,255,.35)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(x - r, y - r, r * 2, r * 2); }
      } else if (code === 'Q') {   // (2026-12-04 ユーザー：もっと赤・オレンジの液状で脈動する溶岩) molten rock: swirls of red, orange and yellow, a few thin crusts
        const im = c.createImageData(W, W), d = im.data, A = rgb('#c81e08'), B2 = rgb('#ff6a10'), Y = rgb('#ffd23a');
        for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const P2 = 6.2832, u2 = x / W, v2 = y / W, w = .5 + .22 * Math.sin(P2 * (2 * u2 + .35 * Math.sin(P2 * (3 * v2 + .2 * Math.sin(P2 * 2 * u2))))) + .2 * Math.sin(P2 * (3 * v2 + .3 * Math.sin(P2 * (2 * u2 + v2)))) + .1 * Math.sin(P2 * (5 * u2 + 4 * v2)), k = (y * W + x) * 4;   // (periodic in u and v: no seams where the picture repeats)
          const t1 = Math.min(1, Math.max(0, (w - .3) * 2.2)), t2 = Math.min(1, Math.max(0, (w - .62) * 4));
          for (let q = 0; q < 3; q++) d[k + q] = A[q] + (B2[q] - A[q]) * t1 + (Y[q] - B2[q]) * t2; d[k + 3] = 255; }
        c.putImageData(im, 0, 0);
        const R = R0(41); c.globalAlpha = .55; for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * W, r = W / 40 + R() * W / 26; c.fillStyle = '#3a140a'; c.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283 + R() * .5, rr = r * (.6 + R() * .5); k ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.closePath(); c.fill(); } c.globalAlpha = 1;
      } else if (th === 'volcano' && 'FTYRXJ'.includes(code)) {   // ash (fine, grey-brown) on the fairway; basalt with columnar joints elsewhere
        noisePx(c, W, W, code === 'F' || code === 'T' ? 22 : 30, 23); const R = R0(code.charCodeAt(0) + 5);
        if (code === 'F' || code === 'T') { for (let i = 0; i < W * 2; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.12)'; c.fillRect(R() * W, R() * W, 2, 2); } }
        else { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = W / 200; const u = W / 6; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * u * 1.5, y = j * u * .866 * 2 + (i & 1) * u * .866; c.beginPath(); for (let k = 0; k <= 6; k++) { const an = k / 6 * 6.283; k ? c.lineTo(x + Math.cos(an) * u * .5, y + Math.sin(an) * u * .5) : c.moveTo(x + u * .5, y); } c.stroke(); } }
        if (code === 'J') { const g = c.createRadialGradient(W / 2, W / 2, W * .05, W / 2, W / 2, W * .5); g.addColorStop(0, 'rgba(255,140,40,.5)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(0, 0, W, W); }
      } else if (th === 'reef' && 'FTb'.includes(code)) {   // the sea floor: rippled sand, shell bits; a vent's mouth
        noisePx(c, W, W, 16, 25); c.strokeStyle = 'rgba(120,100,60,.18)'; c.lineWidth = W / 160;
        for (let i = -2; i < 24; i++) { c.beginPath(); for (let x = 0; x <= W; x += W / 32) { const y = i * W / 22 + Math.sin(x / W * 6.283 * 3 + i) * W / 60; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        const R = R0(26); for (let i = 0; i < 40; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.55)' : 'rgba(255,190,170,.5)'; c.beginPath(); c.ellipse(R() * W, R() * W, W / 160 + R() * W / 120, W / 220, R() * 3, 0, 7); c.fill(); }
        if (code === 'b') { const g = c.createRadialGradient(W / 2, W / 2, W * .04, W / 2, W / 2, W * .3); g.addColorStop(0, '#2a3a3a'); g.addColorStop(.6, 'rgba(60,70,60,.6)'); g.addColorStop(1, 'rgba(60,70,60,0)'); c.fillStyle = g; c.fillRect(0, 0, W, W); }
      } else if (th === 'giant' && 'FTRIsKHXBW'.includes(code)) {   // linen in its weave; a red mat, stitched; butter, soft and shining; sugar
        const R = R0(code.charCodeAt(0) + 120); noisePx(c, W, W, 8, 53);
        if (code === 'I') { for (let i = 0; i < 14; i++) { const x = R() * W, y = R() * W, r = W * (.1 + R() * .16), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 3 ? 'rgba(255,250,210,.4)' : 'rgba(230,160,40,.22)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * W; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = W / 90; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + W / 14, y - W / 30, x + W / 7, y + W / 60); c.stroke(); } }
        else if (code === 'W') { c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = R() * W, y = R() * W, r = W * (.08 + R() * .14); c.strokeStyle = i % 3 ? 'rgba(170,110,60,.22)' : 'rgba(30,12,4,.3)'; c.lineWidth = W / 60 + R() * W / 40; c.beginPath(); c.arc(x, y, r, R() * 6, R() * 6 + 2.4); c.stroke(); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(230,190,140,.3)'; c.beginPath(); c.arc(R() * W, R() * W, W / 200 + R() * W / 120, 0, 7); c.fill(); } }
        else if (code === 'B') { for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(255,255,255,.9)', 'rgba(200,190,170,.5)', 'rgba(255,250,235,.8)'][i % 3]; c.fillRect(R() * W, R() * W, W / 180, W / 180); } }
        else { const n = 46, d = W / n; for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? 'rgba(255,255,255,.1)' : 'rgba(90,60,20,.07)'; c.fillRect(i * d, 0, d * .5, W); c.fillRect(0, i * d, W, d * .5); } for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(120,90,40,.12)'; c.fillRect(R() * W, R() * W, W / 60, W / 400); }
          if (code === 'T') { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = W / 110; c.setLineDash([W / 40, W / 50]); for (const k of [.18, .5, .82]) { c.beginPath(); c.moveTo(0, W * k); c.lineTo(W, W * k); c.stroke(); } c.setLineDash([]); } }
      } else if (th === 'crystal' && 'FTRGxmKHX'.includes(code)) {   // slate, cracked and wet, glints of mineral in it; moss that glows; a floor of crystal in facets
        const R = R0(code.charCodeAt(0) + 100); noisePx(c, W, W, 12, 47);
        if (code === 'x') { for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * W, r = W * (.05 + R() * .1), a0 = R() * 6.283; c.fillStyle = ['rgba(255,255,255,.22)', 'rgba(60,20,160,.25)', 'rgba(190,160,255,.25)', 'rgba(120,220,255,.18)'][i % 4]; c.beginPath(); c.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); c.lineTo(x + Math.cos(a0 + 2.1) * r, y + Math.sin(a0 + 2.1) * r); c.lineTo(x + Math.cos(a0 + 4.2) * r * .8, y + Math.sin(a0 + 4.2) * r * .8); c.fill(); } for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * W; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = W / 400; c.beginPath(); c.moveTo(x - W / 60, y); c.lineTo(x + W / 60, y); c.moveTo(x, y - W / 60); c.lineTo(x, y + W / 60); c.stroke(); } }
        else if (code === 'G' || code === 'm') { for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * W, r = W / 90 + R() * W / 40; c.fillStyle = code === 'G' ? ['rgba(200,255,220,.28)', 'rgba(30,120,80,.22)', 'rgba(120,240,200,.2)'][i % 3] : ['rgba(90,170,110,.3)', 'rgba(10,50,30,.3)'][i % 2]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
        else { c.lineCap = 'round'; for (let i = 0; i < 22; i++) { let x = R() * W, y = R() * W, a2 = R() * 6.283; c.strokeStyle = 'rgba(10,10,24,.45)'; c.lineWidth = W / 300 + R() * W / 300; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { a2 += (R() - .5) * 1.4; x += Math.cos(a2) * W / 16; y += Math.sin(a2) * W / 16; c.lineTo(x, y); } c.stroke(); } for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * W, r = W * (.06 + R() * .1), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(150,170,230,.16)'); g.addColorStop(1, 'rgba(150,170,230,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 120; i++) { c.fillStyle = ['rgba(190,160,255,.8)', 'rgba(120,230,255,.8)', 'rgba(255,255,255,.7)'][i % 3]; c.fillRect(R() * W, R() * W, W / 340, W / 340); } }
      } else if (th === 'clock' && 'FTRGrwKH'.includes(code)) {   // walnut boards with a brass string let in; baize; a brass plate; ivory
        const R = R0(code.charCodeAt(0) + 80); noisePx(c, W, W, code === 'G' ? 14 : 10, 43);
        if (code === 'G') { for (let i = 0; i < W * 3; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(R() * W, R() * W, 1.5, 1.5); } }
        else if (code === 'w') { c.strokeStyle = 'rgba(120,90,40,.18)'; c.lineWidth = W / 300; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(R() * W, R() * W); c.lineTo(R() * W, R() * W); c.stroke(); } }
        else if (code === 'r' || code === 'T') { for (let i = 0; i < 90; i++) { c.strokeStyle = i & 1 ? 'rgba(255,230,150,.1)' : 'rgba(40,20,0,.12)'; c.lineWidth = W / 400; const y = R() * W; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + (R() - .5) * W * .02); c.stroke(); } }
        else { const u = W / 6; for (let j = 0; j < 6; j++) { c.fillStyle = j & 1 ? 'rgba(0,0,0,.1)' : 'rgba(255,220,170,.06)'; c.fillRect(0, j * u, W, u); c.fillStyle = 'rgba(20,10,4,.5)'; c.fillRect(0, j * u, W, W / 220); for (let k = 0; k < 2; k++) c.fillRect(((j * 37 + k * 290) % 512) / 512 * W, j * u, W / 260, u); for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(30,14,4,.2)'; c.lineWidth = W / 500; const y = j * u + R() * u; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (R() - .5) * u * .3, W * .6, y + (R() - .5) * u * .3, W, y); c.stroke(); } } c.fillStyle = 'rgba(230,180,70,.55)'; c.fillRect(0, W * .5 - W / 180, W, W / 90); }
      } else if (th === 'galaxy' && 'FTRGgKP'.includes(code)) {   // glass decks: a faint lit grid, stars caught in the glass; the green ringed with light; a well: an accretion swirl into the dark
        const R = R0(code.charCodeAt(0) + 60);
        if (code === 'g') { c.fillStyle = '#05030c'; c.fillRect(0, 0, W, W); }
        else { const g = c.createLinearGradient(0, 0, W, W); g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, a); c.fillStyle = g; c.fillRect(0, 0, W, W); c.strokeStyle = code === 'G' ? 'rgba(255,255,255,.22)' : 'rgba(150,160,255,.2)'; c.lineWidth = W / 256; const u = W / 8; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * u, 0); c.lineTo(i * u, W); c.stroke(); c.beginPath(); c.moveTo(0, i * u); c.lineTo(W, i * u); c.stroke(); }
          for (let i = 0; i < (code === 'G' ? 60 : 110); i++) { const x = R() * W, y = R() * W, r = W / 500 + R() * R() * W / 150; c.fillStyle = ['rgba(255,255,255,.9)', 'rgba(170,200,255,.8)', 'rgba(255,220,170,.8)'][i % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (r > W / 220) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = W / 512; c.beginPath(); c.moveTo(x - r * 3, y); c.lineTo(x + r * 3, y); c.moveTo(x, y - r * 3); c.lineTo(x, y + r * 3); c.stroke(); } }
          for (let i = 0; i < 5; i++) { const x = R() * W, y = R() * W, r = W * (.1 + R() * .16), g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, code === 'G' ? 'rgba(200,255,240,.25)' : ['rgba(150,90,255,.22)', 'rgba(70,150,255,.2)', 'rgba(255,100,200,.16)'][i % 3]); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }
      } else if (th === 'candy' && code !== 'B') {   // sweets: piped icing strewn with sprinkles; a mint fondant green; jelly, clear and glossy; caramel pulled in swirls
        const R = R0(code.charCodeAt(0) + 40);
        if (code === 'W') { c.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * W, r = W * (.08 + R() * .2); c.strokeStyle = i % 3 ? 'rgba(150,90,50,.5)' : 'rgba(40,16,4,.45)'; c.lineWidth = W / 50 + R() * W / 40; c.beginPath(); c.arc(x, y, r, R() * 6, R() * 6 + 2 + R() * 3); c.stroke(); } for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(255,230,200,.35)'; c.beginPath(); c.ellipse(R() * W, R() * W, W / 26, W / 80, R() * 3, 0, 7); c.fill(); } }
        else if (code === 'j') { for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * W, r = W * (.1 + R() * .14), g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,200,210,.18)'); g.addColorStop(1, 'rgba(160,20,50,.22)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = W / 300; c.beginPath(); c.arc(R() * W, R() * W, W / 120 + R() * W / 90, 0, 7); c.stroke(); } }
        else if (code === 'c') { c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, r = W * (.06 + R() * .16); c.strokeStyle = i & 1 ? 'rgba(255,214,140,.5)' : 'rgba(120,60,10,.4)'; c.lineWidth = W / 60 + R() * W / 50; c.beginPath(); c.arc(x, y, r, R() * 6, R() * 6 + 2.5 + R() * 2); c.stroke(); } for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,240,200,.6)'; c.beginPath(); c.ellipse(R() * W, R() * W, W / 40, W / 90, R() * 3, 0, 7); c.fill(); } }
        else { noisePx(c, W, W, 6, 41); c.lineCap = 'round'; if (code === 'G') { for (let i = 0; i < 160; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(80,190,150,.3)'; c.beginPath(); c.arc(R() * W, R() * W, W / 260 + R() * W / 300, 0, 7); c.fill(); } }
          else { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = W / 26; for (let i = -1; i < 7; i++) { c.beginPath(); for (let x = 0; x <= W; x += W / 24) { const y = i * W / 5.5 + Math.sin(x / W * 6.283 * 2 + i) * W / 28; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
            const SP = ['#ff5a7a', '#ffd23f', '#5ac8ff', '#8ae06a', '#c98aff', '#ffffff', '#ff9a3a']; c.lineWidth = W / 110; for (let i = 0; i < (code === 'T' ? 26 : 70); i++) { const x = R() * W, y = R() * W, a = R() * 6.283, L = W / 46; c.strokeStyle = SP[(R() * SP.length) | 0]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); } } }
      } else if (th === 'toy' && code !== 'G') {   // the nursery's foam puzzle mat: soft squares with jigsaw edges, a little grain
        noisePx(c, W, W, 8, 27); const u = W / 2; c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = W / 220;
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.strokeRect(i * u, j * u, u, u); c.beginPath(); c.arc(i * u + u / 2, j * u + u, u * .09, 0, 7); c.stroke(); c.beginPath(); c.arc(i * u + u, j * u + u / 2, u * .09, 0, 7); c.stroke(); }
        if (code === 'w') { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(W / 2, W / 2, W * .2, 0, 7); c.fill(); }
      } else if (code === 'k') {   // a cursed sigil: a ring of runes glowing violet on dark flagstones
        noisePx(c, W, W, 18, 29); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = W / 180; const u = W / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) c.strokeRect(i * u + (j & 1) * u / 2, j * u, u, u);
      } else if (th === 'sky' && code === 'f') {   // a fan's grating
        noisePx(c, W, W, 10, 31); c.fillStyle = 'rgba(60,70,80,.35)'; for (let j = 0; j < 24; j++) c.fillRect(0, j * W / 24, W, W / 96);
      } else if (code === 'B') {   // sand, raked
        noisePx(c, W, W, 34, 5); c.strokeStyle = 'rgba(120,90,50,.16)'; c.lineWidth = W / 220;
        for (let i = -W; i < W * 2; i += W / 22) { c.beginPath(); for (let x = 0; x <= W; x += W / 32) { const y = i + Math.sin(x / W * 6.283 * 2) * W / 40; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      } else if (code === 'W' || code === 'L' || code === 'U') {   // water / acid / rapids: depth, ripples, glints
        waterPaint(c, W, a, b, code === 'L', false);
      } else if (code === 'A') {   // asphalt: aggregate
        noisePx(c, W, W, 30, 11); const R = R0(4); for (let i = 0; i < W * 3; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; c.fillRect(R() * W, R() * W, 1.5, 1.5); }
      } else if (code === 'S') {   // pavers
        noisePx(c, W, W, 16, 12); c.strokeStyle = 'rgba(60,55,50,.45)'; c.lineWidth = W / 256; const u = W / 8;
        for (let j = 0; j < 8; j++) { c.beginPath(); c.moveTo(0, j * u); c.lineTo(W, j * u); c.stroke(); for (let i = 0; i < 8; i++) { const x = i * u + (j & 1) * u / 2; c.beginPath(); c.moveTo(x, j * u); c.lineTo(x, j * u + u); c.stroke(); } }
      } else if ('MKPH'.includes(code) && th === 'factory') {   // steel diamond plate
        noisePx(c, W, W, 14, 13); const u = W / 16; c.fillStyle = 'rgba(255,255,255,.2)';
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = i * u + (j & 1) * u / 2, y = j * u; c.save(); c.translate(x + u / 2, y + u / 2); c.rotate(((i + j) & 1) ? .8 : -.8); c.fillRect(-u * .32, -u * .07, u * .64, u * .14); c.restore(); }
      } else if (code === 'C') {   // a belt
        noisePx(c, W, W, 18, 14); c.fillStyle = 'rgba(0,0,0,.25)'; for (let j = 0; j < 32; j++) c.fillRect(0, j * W / 32, W, W / 96);
      } else if ('DNOE'.includes(code) || (th === 'moon' && 'FR'.includes(code))) {   // regolith: grain, small craters, footprints of rovers
        noisePx(c, W, W, 40, 15); const R = R0(6);
        for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, r = W / 80 + R() * W / 26; const g = c.createRadialGradient(x - r * .2, y - r * .2, r * .2, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(.75, 'rgba(0,0,0,.05)'); g.addColorStop(.9, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      } else if (code === 'Y') {   // sandstone: strata and cracks
        noisePx(c, W, W, 26, 16); c.globalAlpha = .18; for (let j = 0; j < 14; j++) { c.fillStyle = j & 1 ? hex(a, 1.2) : hex(a, .8); c.fillRect(0, j * W / 14 + Math.sin(j) * 4, W, W / 28); } c.globalAlpha = 1;
        cracks(c, W, R0(8), 7, 'rgba(48,16,10,.6)', 'rgba(255,236,220,.28)', W / 170);
      } else noisePx(c, W, W, 20, 17);
    }, 1);
  }
  // (2026-12-08 ユーザー：ヒビっぽくなくてベクターの落書きにしか見えない) a crack is not a scribble: it runs on in one direction with small kinks,
  // is widest where it starts and thins to a hair, and forks — the fork leaves at a sharp angle and is shorter and finer than its parent.
  // Each is drawn twice: a pale edge on its lower side (the lit lip), then the dark gap.
  function cracks(c, W, R, n, dark, lite, w0) {
    const run = (x, y, a, len, w, depth) => { const steps = Math.max(5, Math.round(len / (W / 70))), d = len / steps, pts = [[x, y, w]], kids = [];
      for (let i = 1; i <= steps; i++) { a += (R() - .5) * .7; if (R() < .12) a += (R() - .5) * 1.1; x += Math.cos(a) * d; y += Math.sin(a) * d; const ww = w * (1 - i / steps * .88); pts.push([x, y, ww]);
        if (depth < 2 && i > 1 && i < steps - 1 && R() < (depth ? .1 : .2)) kids.push([x, y, a + (R() < .5 ? 1 : -1) * (.45 + R() * .75), len * (.22 + R() * .3), ww * .62]); }
      for (const [col, oy] of [[lite, 1], [dark, 0]]) { c.strokeStyle = col; c.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], lw = Math.max(.35, (p[2] + q[2]) / 2) * (oy ? 1.5 : 1); c.lineWidth = lw; c.beginPath(); c.moveTo(p[0], p[1] + oy * lw * .7); c.lineTo(q[0], q[1] + oy * lw * .7); c.stroke(); } }
      kids.forEach(k => run(k[0], k[1], k[2], k[3], k[4], depth + 1)); };
    for (let i = 0; i < n; i++) run(R() * W, R() * W, R() * 6.2832, W * (.14 + R() * .22), w0 * (.7 + R() * .6), 0);
  }
  // (2026-12-04 ユーザー：水面をもっと水面っぽく綺麗に) clear water: a tileable web of caustic light (cellular F2−F1) over a soft
  // two-tone depth, a few sun glints; bump = the same web as gentle swells (the light slides over them as flow() scrolls both)
  function waterPaint(c, W, a, b, acid, bump) {
    const R = R0(acid ? 23 : 21), N = 11, pts = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + .15 + R() * .7) / N, (j + .15 + R() * .7) / N]);
    const N2 = 4, pts2 = []; for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) pts2.push([(i + R()) / N2, (j + R()) / N2]);
    const ca = rgb(a), cb = rgb(b), cl = acid ? [235, 255, 190] : [225, 248, 255];
    const im = c.createImageData(W, W), d = im.data;
    const cell = (P, n, u, v) => { let f1 = 9, f2 = 9; const ci = Math.floor(u * n), cj = Math.floor(v * n);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = (ci + di + n) % n, jj = (cj + dj + n) % n, p = P[jj * n + ii];
        let dx = p[0] + Math.floor((ci + di) / n) * 1 - u, dy = p[1] + Math.floor((cj + dj) / n) - v; const e = dx * dx + dy * dy; if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
      return [Math.sqrt(f1), Math.sqrt(f2)]; };
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / W, wu = u + Math.sin(v * 6.283 * 2) * .012, wv = v + Math.sin(u * 6.283 * 2 + 1) * .012;
      const [f1, f2] = cell(pts, N, ((wu % 1) + 1) % 1, ((wv % 1) + 1) % 1), edge = (f2 - f1) * N;
      const big = cell(pts2, N2, u, v), dep = Math.min(1, big[0] * N2 * 1.1);
      const lite = Math.pow(Math.max(0, 1 - edge / .2), 2.6) * (.35 + .65 * Math.min(1, big[1] * N2 - big[0] * N2 + .3)) * (bump ? 1 : .18), k = (y * W + x) * 4;
      if (bump) { const h = 128 + 70 * (Math.min(1, edge * 2.2) - .5) - 40 * dep; d[k] = d[k + 1] = d[k + 2] = h; d[k + 3] = 255; continue; }
      for (let q = 0; q < 3; q++) { const base = ca[q] * (1 - dep) + cb[q] * dep; d[k + q] = base + (cl[q] - base) * lite * (acid ? .45 : .42); }
      d[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    if (bump) return;
    for (let i = 0; i < (acid ? 22 : 0); i++) { const x = R() * W, y = R() * W, r = W / 120 + R() * W / 70; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    if (acid) for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * W; c.fillStyle = 'rgba(220,255,160,.5)'; c.beginPath(); c.arc(x, y, W / 160 + R() * W / 90, 0, 7); c.fill(); }
  }
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const waterBump = (code) => { const W = SZ(LO() ? 128 : 256); return X.canvasTex('gwb-' + code + '-' + W, W, W, c => waterPaint(c, W, '#808080', '#808080', code === 'L', true), 1); };
  // (2026-12-04 ユーザー：もっとキラキラと、本当に水のように) the surface itself moves: rolling swells bend the normals (the sky and
  // the sun slide over them), a fresnel sheen at grazing angles, and sun glints that twinkle where a wave faces the light
  const WT = { value: 0 };
  // molten lava: the surface heaves slowly (its normals roll), and the glow pulses — brighter in the hot seams, in waves across the pool
  function lavaize(m, k) {   // k: the pattern's scale (1 on the tiles; less for the wide rivers of the scenery, seen from far)
    k = k || 1;   // (2026-12-05 ユーザー：溶岩が流れているように) a river of lava: bright channels streaming one way, dark rafts of crust carried along and breaking up
    m.roughness = .42; m.emissiveIntensity = 1.3;
    m.onBeforeCompile = sh => {
      sh.uniforms.uWT = WT;
      sh.vertexShader = 'varying vec2 vLW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLW = transformed.xz * ' + k.toFixed(3) + ';');   // (the board's own frame: the flow stays put when the view turns)
      sh.fragmentShader = `uniform float uWT; varying vec2 vLW;
        float lh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }
        float lf(vec2 p) { return ln(p) * .5 + ln(p * 2.03 + 7.) * .3 + ln(p * 4.1 + 13.) * .2; }
        vec3 lavaAt(vec2 w, float t, out float heat) {
          // (2026-12-05 ユーザー：速すぎる、違和感がある — 実物の写真を手本に) real lava creeps: a skin of cooling crust drawn into fine ropes across
          // the flow, the melt showing orange between the ropes and bright where the skin is thinnest; nothing races
          vec2 p = vec2(dot(w, vec2(.8, .6)), dot(w, vec2(-.6, .8))) * 4.2;                    // p.x: along the flow
          p.y += sin(p.x * .7 + t * .05) * .22 + (lf(p * .5 + vec2(-t * .025, 0.)) - .5) * .9;  // the stream sways, slowly
          float fx = p.x - t * .11;                                                            // (the whole surface carried down together)
          float skin = lf(vec2(fx * .45, p.y * .8) + vec2(0., lf(vec2(fx * .9, p.y * 1.7)) * .6));
          float cr = smoothstep(.43, .6, skin);                                                // where the skin has thickened to dark crust
          float warp = lf(vec2(fx * 1.3, p.y * 2.6));
          float rp = .5 + .5 * sin(fx * 8.5 + warp * 13. + lf(vec2(fx * .6, p.y * .7) + 5.) * 9.);                          // the ropes: wrinkles across the flow
          float grain = ln(vec2(fx * 9., p.y * 13.));
          heat = clamp(1. - cr * .85 + cr * smoothstep(.6, 1., rp) * .3, 0., 1.);
          vec3 melt = mix(vec3(.8, .09, .0), vec3(1., .4, .02), smoothstep(.2, .9, rp * .6 + grain * .4));
          melt = mix(melt, vec3(1., .78, .25), smoothstep(.72, 1., rp * grain * 1.7) * .5);
          vec3 seam = vec3(1., .3, .02) * smoothstep(.6, .97, rp) * (.3 + .7 * grain);          // the glow in the troughs between the crust's ropes
          return melt * (1. - cr) * (.72 + .28 * rp) + seam * cr * .5;
        }\n` + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float lheat, lh2; vec3 lcol = lavaAt(vLW, uWT, lheat); lavaAt(vLW + vec2(.12, 0.), uWT, lh2); float lh3; lavaAt(vLW + vec2(0., .12), uWT, lh3);
        normal = normalize(mix(normal, normalize(mat3(viewMatrix) * vec3((lh2 - lheat) * 2.2, 1., (lh3 - lheat) * 2.2)), .7));   // (the crust stands a little proud of the melt)`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float pulse = .93 + .07 * sin(uWT * .5 + vLW.x * 2. + vLW.y * 1.3);
          diffuseColor.rgb = mix(vec3(.055, .028, .022) * (.7 + .6 * lf(vLW * 9.)), vec3(.32, .05, .005), lheat);
          totalEmissiveRadiance = lcol * .62 * pulse; }`);
    };
    m.customProgramCacheKey = () => 'gflava4_' + k.toFixed(3); m.needsUpdate = true;
  }
  function waterize(m, acid, night) {   // night (2026-12-06): water under no sky — a cave, a moonless pond — reflects a dark blue, not daylight
    m.bumpMap = null; m.roughness = .05; m.metalness = .1; m.envMapIntensity = 1.4;
    m.onBeforeCompile = sh => {
      sh.uniforms.uWT = WT;
      const uv = +(T().REVISION || 0) >= 151 ? 'vMapUv' : 'vUv';
      sh.fragmentShader = 'uniform float uWT;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 wq = ${uv} * 9.0; float wt = uWT;
        vec2 wg = vec2(0.0);
        wg += vec2(.8, .6) * cos(dot(wq, vec2(.8, .6)) * 1.3 + wt * 1.6) * .55;
        wg += vec2(-.5, .86) * cos(dot(wq, vec2(-.5, .86)) * 2.1 + wt * 2.1) * .35;
        wg += vec2(.97, -.24) * cos(dot(wq, vec2(.97, -.24)) * 3.7 - wt * 2.7) * .22;
        wg += vec2(-.3, -.95) * cos(dot(wq, vec2(-.3, -.95)) * 6.3 + wt * 3.4) * .14;
        wg += vec2(.6, -.8) * cos(dot(wq, vec2(.6, -.8)) * 11.0 - wt * 4.1) * .08;
        vec3 wn = normalize(mat3(viewMatrix) * vec3(-wg.x, 1.5, wg.y));
        normal = normalize(mix(normal, wn, .9));
        float wsh = dot(wg, vec2(.6, .8));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 wv = normalize(vViewPosition); float ndv = clamp(dot(normal, wv), 0.0, 1.0), fr = pow(1.0 - ndv, 3.0);
          vec3 sun = normalize(mat3(viewMatrix) * vec3(.35, .85, .4)), h = normalize(sun + wv);
          float sp = pow(max(dot(normal, h), 0.0), 380.0);
          vec2 gq2 = ${uv} * 30.0, gc = floor(gq2); float gr = fract(sin(dot(gc, vec2(12.9898, 78.233))) * 43758.5453);
          vec2 go = vec2(fract(gr * 13.7), fract(gr * 71.3)) * .6 + .2; float gd = length(fract(gq2) - go);
          float tw = .5 + .5 * sin(uWT * (3.0 + gr * 6.0) + gr * 40.0);
          float gl = step(.84, gr) * pow(max(tw, 0.0), 8.0) * (1.0 - smoothstep(.0, .22, gd)) * (.5 + .5 * smoothstep(.0, .8, wsh));
          vec3 skyC = ${acid ? 'vec3(.75, 1.0, .5)' : night ? 'vec3(.16, .22, .5)' : 'vec3(.78, .92, 1.0)'};
          totalEmissiveRadiance += skyC * (fr * .5 + max(wsh, 0.0) * .3) + vec3(1.0) * (sp * 2.2 + gl * 2.6) - diffuseColor.rgb * max(-wsh, 0.0) * .22; }`);
    };
    m.customProgramCacheKey = () => 'gfwater' + (acid ? 'L' : night ? 'N' : 'W');
    m.needsUpdate = true;
  }
  // the sides: the layers of stacked tiles (a seam every level), the card's grain; one repeat = one level high
  function sideTex(th) {
    const P = THEME[th] || THEME.hills, W = SZ(LO() ? 128 : 256);
    return X.canvasTex('gfs-' + th + '-' + W, W, W, c => {
      const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, P.side[0]); g.addColorStop(1, P.side[1]); c.fillStyle = g; c.fillRect(0, 0, W, W);
      noisePx(c, W, W, 26, 19);
      c.globalAlpha = .25; for (let j = 0; j < 7; j++) { c.fillStyle = j & 1 ? '#000' : '#fff'; c.fillRect(0, (j + .5) * W / 7, W, W / 60); } c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, W - W / 28, W, W / 28);   // the seam under each layer
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, W, W / 40);
    }, 1);
  }
  const STD = (k, o) => mat(k, () => { const m = new (T().MeshStandardMaterial)(o); return m; });
  const glassM = (k, c, ei) => mat(k, () => { const m = new (T().MeshStandardMaterial)({ color: lin(c), emissive: lin(c), emissiveIntensity: ei == null ? .18 : ei, roughness: .12, flatShading: true, transparent: true, opacity: .26, depthWrite: false }); m.userData.glass = 1; return m; });   // a crystal you see through (fuse() keeps it glass)
  function topMat(th, code) {
    const shiny = code === 'W' || code === 'L' || code === 'U' || code === 'j', metal = th === 'factory' && 'MKPCH'.includes(code);
    const grass = isGrass(th, code);
    const mt = STD('gt2-' + th + '-' + code, { map: topTex(th, code), bumpMap: grass ? turfBump(th, code) : undefined, bumpScale: grass ? (code === 'G' ? .6 : 1.4) : undefined, roughness: shiny ? .06 : code === 'I' ? .12 : metal ? .45 : code === 'G' ? .82 : code === 'A' ? .9 : .95, metalness: metal ? .55 : 0,
      emissive: code === 'L' ? lin('#3dbf10') : code === 'Q' ? lin('#ffffff') : undefined, emissiveIntensity: code === 'L' ? .45 : code === 'Q' ? 1.1 : undefined, emissiveMap: code === 'Q' ? topTex(th, code) : undefined, transparent: false });
    if (code === 'Q' && !FLOW.includes(mt)) { FLOW.push(mt); lavaize(mt); }   // (the lava creeps, heaves and glows)
    if ((th === 'candy' || th === 'giant') && code === 'W') { mt.roughness = .2; mt.metalness = 0; mt.envMapIntensity = .5; }   // (chocolate: thick and glossy, it does not ripple like water)
    else if ((code === 'W' || code === 'L' || code === 'U') && !FLOW.includes(mt)) { FLOW.push(mt); waterize(mt, code === 'L'); }
    return mt;
  }
  // the moving water: every pond / acid pool's picture drifts along its current (atlas/games/golf.js calls flow(t) on a gentle frame loop)
  const FLOW = [], FLOWS = [], MILLS = [];
  // the windmills' sails at t seconds into the flick (the engine's own sweep: angle = t·MILLW + tile·1.3)
  function mill(t) { const Eg = E(); let any = false; for (let i = MILLS.length - 1; i >= 0; i--) { const m = MILLS[i]; if (!m.parent) { MILLS.splice(i, 1); continue; } m.rotation.y = -(t * (Eg.MILLW || 2.4) + m.userData.millI * 1.3); any = true; } return any; }
  // the flag in the wind: turned down the wind (ang, in the board's frame), waving the faster and wider the harder it blows; limp in a calm
  function flagWave(flag, t, ang, lv) {
    const cloth = flag && flag.children[1]; if (!cloth || !cloth.geometry) return false;
    if (!cloth.userData.own) { cloth.geometry = cloth.geometry.clone(); cloth.userData.own = true; cloth.userData.y0 = Array.from(cloth.geometry.attributes.position.array); }
    const p = cloth.geometry.attributes.position, b = cloth.userData.y0, k = Math.min(1, lv / 2), sp = 2.2 + lv * 1.7, amp = .1 + lv * .1;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], f = x / 5, droop = (1 - k) * f * f * 2.2;
      p.setXYZ(i, x * (1 - (1 - k) * .28 * f), y - droop + Math.sin(x * 1.1 - t * sp * .8) * .08 * lv * f, Math.sin(x * 1.5 - t * sp) * amp * f + Math.sin(x * 3.3 - t * sp * 1.7 + y) * .05 * lv * f); }
    p.needsUpdate = true; cloth.geometry.computeVertexNormals(); if (lv > 0) { let d = -ang - cloth.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); cloth.rotation.y += d * .08 + Math.sin(t * 1.3) * .004 * lv; }
    return true;
  }
  /* (2026-12-07 ユーザー：フレームレートが落ちる) a prop — a tree, a block of buildings, a cluster of crystals — was a group of five to a dozen
     meshes, each drawn on its own and again into the shadow map: a hole of forty trees cost four hundred draws. fuse() makes one mesh of all a
     prop's plain parts: their places and colours are written into one geometry (the colour per vertex), drawn with one shared material per
     kind of surface. What is not plain is left as it is: anything with a picture on it, anything see-through, lit from within or two-sided
     that the fused surface could not show the same, anything that moves (userData set on it or a group above it), instanced things. */
  const FUSEM = {};
  /* (2026-12-10 ユーザー：クリスタルケイブのクリスタルを半透明に) glass: a see-through surface whose faces grow solid and bright towards their
     edges (where the eye meets them at a slant), as cut crystal does — the floor shows through the middle of each face, the facets still
     read. A material made from one marked userData.glass carries it; batchProps() draws such a kind twice, the far faces first. */
  const GLASS = '{ float gF = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); diffuseColor.a = mix(diffuseColor.a, 1.0, gF * .5); outgoingLight += vColor.rgb * gF * .5; }\n';
  const glassy = f => f.replace('#include <opaque_fragment>', GLASS + '#include <opaque_fragment>').replace('#include <output_fragment>', GLASS + '#include <output_fragment>');
  function fuseMat(m0, em, tr) {   // one material per kind of surface: the colour comes per vertex; a glow (em > 0) is the vertex colour again, times em
    const TT = T(), gl = !!(tr && m0.userData.glass), key = [m0.roughness < .45 ? 's' : 'm', m0.metalness.toFixed(1), m0.flatShading ? 1 : 0, m0.side, em.toFixed(1), tr ? m0.opacity.toFixed(2) + (m0.depthWrite ? 'w' : '') + (gl ? 'g' : '') : ''].join('|'); if (FUSEM[key]) return FUSEM[key];
    const fm = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: m0.roughness, metalness: m0.metalness, flatShading: m0.flatShading, side: m0.side, transparent: !!tr, opacity: tr ? m0.opacity : 1, depthWrite: tr ? m0.depthWrite : true });
    if (em > 0 || gl) { fm.onBeforeCompile = sh => { let f = sh.fragmentShader; if (em > 0) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += vColor.rgb * ' + em.toFixed(3) + ';'); sh.fragmentShader = gl ? glassy(f) : f; }; fm.customProgramCacheKey = () => 'gffuse' + em.toFixed(3) + (gl ? 'g' : ''); }
    fm.userData.fk = key; fm.userData.em = em; fm.userData.glass = gl; return FUSEM[key] = fm;
  }
  /* (2026-12-07 最適化の見直し) one draw for all the props of a kind. After fuse() a hole of 160 trees was still 160 draws (and 160 more
     into the shadow map). batchProps() writes every prop's fused mesh into one geometry per kind of surface, each prop a range of its
     vertices, with an alpha per vertex: 1 = solid. Two meshes share that geometry — the solid one draws the vertices at alpha 1 (alpha
     test), the see-through one only those the game has faded (a prop between the eye and the ball: fadeProp() writes .28 into its range)
     and is hidden while nothing is faded. The props' own meshes stay in the tree, unseen, as boxes for the game's test of what hides the
     ball (their geometry is replaced by an empty one that keeps the bounding box). */
  const BATM = {};
  function batMat(fm, faded, side) {   // side (glass only): the far faces (BackSide) or the near ones
    const TT = T(), gl = !!fm.userData.glass, key = fm.userData.fk + (faded ? '|f' : '|s') + (gl ? '|' + side : ''); if (BATM[key]) return BATM[key]; const em = fm.userData.em || 0;
    const m = new TT.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: fm.roughness, metalness: fm.metalness, flatShading: fm.flatShading, side: gl ? side : fm.side, transparent: !!faded || gl, opacity: gl ? fm.opacity * (side === TT.BackSide ? .6 : 1) : 1, depthWrite: !faded && !gl, alphaTest: faded || gl ? 0 : .5 });
    m.onBeforeCompile = sh => { let f = sh.fragmentShader; if (faded) f = f.replace('void main() {', 'void main() {\n        if (vColor.a > .9) discard;'); else if (gl) f = f.replace('void main() {', 'void main() {\n        if (vColor.a < .5) discard;'); if (em > 0) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += vColor.rgb * ' + em.toFixed(3) + ';'); sh.fragmentShader = gl ? glassy(f) : f; };
    m.customProgramCacheKey = () => 'gfbat' + (faded ? 'f' : 's') + em.toFixed(3) + (gl ? 'g' + side : '');
    return BATM[key] = m;
  }
  function batchProps(g) {
    const TT = T(), B = new Map(), v = new TT.Vector3();
    for (const root of g.children) { if (!root.userData || !root.userData.prop || root.userData.nofuse || root.userData.flag) continue; root.updateMatrix(); for (const c of root.children) if (c.isMesh && c.userData.fused && c.material.userData.fk) { let L = B.get(c.material); if (!L) B.set(c.material, L = []); L.push([root, c]); } }
    B.forEach((L, fm) => { if (L.length < 3) return; let n = 0; for (const [, c] of L) n += c.geometry.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4); let o = 0, cast = false;
      const ge = new TT.BufferGeometry(), bat = { ge, faded: 0, solid: null, soft: null };
      for (const [root, c] of L) { const P = c.geometry.attributes.position, N = c.geometry.attributes.normal, C = c.geometry.attributes.color, m4 = root.matrix; for (let i = 0; i < P.count; i++, o++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z; v.fromBufferAttribute(N, i).transformDirection(m4); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z; col[o * 4] = C.getX(i); col[o * 4 + 1] = C.getY(i); col[o * 4 + 2] = C.getZ(i); col[o * 4 + 3] = 1; }
        (root.userData.bat || (root.userData.bat = [])).push([bat, o - P.count, P.count]); cast = cast || c.castShadow;
        c.geometry.computeBoundingBox(); const px = new TT.BufferGeometry(); px.boundingBox = c.geometry.boundingBox.clone(); px.userData.own = 1; c.geometry.dispose(); c.geometry = px; c.visible = false; c.castShadow = false; c.userData.bproxy = 1; }
      ge.setAttribute('position', new TT.BufferAttribute(pos, 3)); ge.setAttribute('normal', new TT.BufferAttribute(nor, 3)); ge.setAttribute('color', new TT.BufferAttribute(col, 4)); ge.computeBoundingSphere(); ge.userData.own = 1;
      const gl = fm.userData.glass, solid = new TT.Mesh(ge, batMat(fm, false, TT.FrontSide)), soft = new TT.Mesh(ge, batMat(fm, true, TT.FrontSide)); solid.castShadow = cast; solid.receiveShadow = L[0][1].receiveShadow; soft.visible = false; soft.renderOrder = 2; solid.userData.batch = soft.userData.batch = 1; bat.solid = solid; bat.soft = soft;
      if (gl) { const back = new TT.Mesh(ge, batMat(fm, false, TT.BackSide)); back.renderOrder = 1; solid.renderOrder = 1.5; back.userData.batch = 1; g.add(back); }   // glass: the far faces, then the near
      g.add(solid); g.add(soft); });
  }
  function fadeProp(root, on) { const L = root && root.userData && root.userData.bat; if (!L) return; for (const [bat, st, n] of L) { const a = bat.ge.attributes.color, arr = a.array, al = on ? .28 : 1; if (arr[st * 4 + 3] === al) continue; for (let i = st; i < st + n; i++) arr[i * 4 + 3] = al; if (a.addUpdateRange) a.addUpdateRange(st * 4, n * 4); a.needsUpdate = true; bat.faded += on ? 1 : -1; bat.soft.visible = bat.faded > 0; } }
  /* (2026-12-11 ユーザー：見た目を変えずに軽く) what fuse() leaves apart — a prop that is one mesh by itself (a lane, a dome), and anything with
     a picture on it (the city's blocks, the houses' walls) — was still a draw per prop, and another into the shadow map (the downtown: 40
     blocks = 80 draws). batchRest() writes those of one material into one geometry as batchProps() does (each prop a range of vertices, the
     alpha per vertex for the fade), keeping the material itself — its picture, its colour (per vertex now), its finish — so they look the
     same. Only what stands still and is drawn solid: nothing see-through, nothing moving (userData or a name on it or above it, the flowing
     pictures, the turning wheels), no shader of its own. */
  const BATT = new WeakMap();   // (per material: a hole's own materials go with it)
  function batTexMat(m0, faded) {
    let L = BATT.get(m0); if (!L) BATT.set(m0, L = {}); const k = faded ? 'f' : 's'; if (L[k]) return L[k];
    const m = m0.clone(); m.color = new (T().Color)(0xffffff); m.vertexColors = true;
    if (faded) { m.transparent = true; m.depthWrite = false; m.alphaTest = 0; } else m.alphaTest = .5;
    m.onBeforeCompile = sh => { if (faded) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n        if (vColor.a > .9) discard;'); };
    m.customProgramCacheKey = () => 'gfbatT' + k;
    return L[k] = m;
  }
  function batchRest(g) {
    const TT = T(), B = new Map(), v = new TT.Vector3(), m4 = new TT.Matrix4(), n3 = new TT.Matrix3(), inv = new TT.Matrix4();
    const moving = new Set([...FLOW, ...FLOWS, ...MILLS, ...GW, ...PUFFS]);
    const MP = TT.Material.prototype, okMat = m => !!m && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.vertexColors && !m.alphaMap && !m.bumpMap && !m.normalMap && !m.emissiveMap && !m.roughnessMap && !m.metalnessMap && !m.aoMap && !m.lightMap && !m.envMap && !m.alphaTest && !m.wireframe && !moving.has(m) && m.onBeforeCompile === MP.onBeforeCompile && m.customProgramCacheKey === MP.customProgramCacheKey;
    const okMesh = (o, root) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.userData.fused || o.userData.bproxy || o.userData.batch || o.renderOrder || o.children.length || moving.has(o)) return false;
      if (o !== root) { if (o.name) return false; for (const k in o.userData) return false; }
      for (let p = o.parent; p && p !== root; p = p.parent) { if (p.name || moving.has(p)) return false; for (const k in p.userData) return false; }
      const ge = o.geometry; if (!ge || !ge.attributes.position || !ge.attributes.normal || (ge.morphAttributes && ge.morphAttributes.position)) return false;
      const ms = Array.isArray(o.material) ? o.material : [o.material]; if (!ms.every(okMat)) return false;
      return !(ms.some(m => m.map) && !ge.attributes.uv) && !(Array.isArray(o.material) && !ge.groups.length); };
    const parts = new Map();   // mesh → [[material, first index, count] …]
    for (const root of g.children) {
      if (!root.userData || !root.userData.prop || root.userData.nofuse || root.userData.flag || moving.has(root)) continue;
      for (const k in root.userData) if (k !== 'prop' && k !== 'bat') { root.__nb = 1; break; } if (root.__nb) { delete root.__nb; continue; }
      root.updateMatrixWorld(true);
      root.traverse(o => { if (!okMesh(o, root)) return; const ge = o.geometry, n = ge.index ? ge.index.count : ge.attributes.position.count;
        parts.set(o, { root, list: (Array.isArray(o.material) ? ge.groups.map(gr => [o.material[gr.materialIndex], gr.start, Math.min(gr.count, n - gr.start)]) : [[o.material, 0, n]]).filter(x => x[2] > 0) }); });
    }
    // a material with fewer than three props is left as it was, and so is every mesh with a part of that material (till nothing changes)
    for (let again = true; again;) { again = false; const cnt = new Map(); parts.forEach(P => P.list.forEach(([m]) => cnt.set(m, (cnt.get(m) || 0) + 1)));
      parts.forEach((P, o) => { if (P.list.some(([m]) => cnt.get(m) < 3)) { parts.delete(o); again = true; } }); }
    inv.copy(g.matrixWorld).invert();
    parts.forEach((P, o) => P.list.forEach(([m, st, c]) => { const k = m.uuid + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); let e = B.get(k); if (!e) B.set(k, e = { m, L: [] }); e.L.push([P.root, o, st, c]); }));   // (as they cast and take shadows)
    const done = new Set(parts.keys());
    B.forEach(e => {
      const m0 = e.m, L = e.L; const n = L.reduce((a, it) => a + it[3], 0), tex = !!m0.map;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = tex ? new Float32Array(n * 2) : null, col = new Float32Array(n * 4), c0 = m0.color;
      const ge = new TT.BufferGeometry(), bat = { ge, faded: 0, solid: null, soft: null }; let w = 0, cast = false, recv = false;
      for (const [root, o, st, cnt] of L) { const sg = o.geometry, P = sg.attributes.position, N = sg.attributes.normal, UV = sg.attributes.uv, ix = sg.index;
        m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4); const flip = m4.determinant() < 0, w0 = w;
        for (let t = st; t < st + cnt; t += 3) for (let q = 0; q < 3; q++) { const i = ix ? ix.getX(t + (flip ? 2 - q : q)) : t + (flip ? 2 - q : q);
          v.fromBufferAttribute(P, i).applyMatrix4(m4); pos[w * 3] = v.x; pos[w * 3 + 1] = v.y; pos[w * 3 + 2] = v.z;
          v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor[w * 3] = v.x; nor[w * 3 + 1] = v.y; nor[w * 3 + 2] = v.z;
          if (tex) { uv[w * 2] = UV.getX(i); uv[w * 2 + 1] = UV.getY(i); }
          col[w * 4] = c0.r; col[w * 4 + 1] = c0.g; col[w * 4 + 2] = c0.b; col[w * 4 + 3] = 1; w++; }
        (root.userData.bat || (root.userData.bat = [])).push([bat, w0, w - w0]); cast = cast || o.castShadow; recv = recv || o.receiveShadow; }
      ge.setAttribute('position', new TT.BufferAttribute(pos, 3)); ge.setAttribute('normal', new TT.BufferAttribute(nor, 3)); if (tex) ge.setAttribute('uv', new TT.BufferAttribute(uv, 2)); ge.setAttribute('color', new TT.BufferAttribute(col, 4)); ge.computeBoundingSphere(); ge.userData.own = 1;
      const solid = new TT.Mesh(ge, batTexMat(m0, false)), soft = new TT.Mesh(ge, batTexMat(m0, true)); solid.castShadow = cast; solid.receiveShadow = soft.receiveShadow = recv; soft.visible = false; soft.renderOrder = 2; solid.userData.batch = soft.userData.batch = 1; bat.solid = solid; bat.soft = soft;
      g.add(solid); g.add(soft); });
    done.forEach(o => { const sg = o.geometry; sg.computeBoundingBox(); const px = new TT.BufferGeometry(); px.boundingBox = sg.boundingBox.clone(); px.userData.own = 1; if (!sg.__shared) sg.dispose(); o.geometry = px; o.visible = false; o.castShadow = false; o.userData.bproxy = 1; });
  }
  function fuse(root) {
    const TT = T(); if (!root || !root.isObject3D || root.isMesh || root.userData.nofuse) return root;
    root.updateMatrixWorld(true); const inv = new TT.Matrix4().copy(root.matrixWorld).invert(), B = {}, m4 = new TT.Matrix4(), n4 = new TT.Matrix4(), v = new TT.Vector3(), lum = c => c.r * .3 + c.g * .59 + c.b * .11;
    const emOf = m => m.emissive && m.emissiveIntensity > 0 && lum(m.emissive) > .001 ? Math.min(3, m.emissiveIntensity * lum(m.emissive) / Math.max(.05, lum(m.color))) : 0;
    const plain = o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return false; const m = o.material; if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return false; if (m.map || m.alphaMap || m.bumpMap || m.normalMap || m.emissiveMap || m.roughnessMap || m.metalnessMap || m.envMap || m.alphaTest || m.onBeforeCompile !== TT.Material.prototype.onBeforeCompile || m.wireframe) return false; if (m.transparent && m.opacity < .5 && !m.userData.glass) return false; if (o.children.length || o.renderOrder) return false; for (let p = o; p && p !== root; p = p.parent) { if (p.name) return false; for (const k in p.userData) return false; } const ge = o.geometry; return !!(ge && ge.attributes.position && ge.attributes.normal && !ge.morphAttributes.position); };
    const L = []; root.traverse(o => { if (plain(o)) L.push(o); }); if (!L.length) return root;
    const tris = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    for (const o of L) { const m = o.material, em = emOf(m), key = [m.roughness < .45 ? 's' : 'm', m.metalness.toFixed(1), m.flatShading ? 1 : 0, m.side, em.toFixed(1), m.transparent ? m.opacity.toFixed(2) + (m.depthWrite ? 'w' : '') + (m.userData.glass ? 'g' : '') : '', o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join('|'); (B[key] || (B[key] = { em, tr: m.transparent, L: [] })).L.push(o); }
    // a small part alone in its kind (a trunk under a crown) goes with the largest plain kind: one draw, not two
    { let big = null; for (const k in B) { const g2 = B[k]; if (!g2.em && !g2.tr && (!big || g2.L.length > big.L.length)) big = g2; } if (big && big.L.length > 1) for (const k in B) { const g2 = B[k]; if (g2 !== big && !g2.em && !g2.tr && g2.L.length === 1 && tris(g2.L[0]) <= 60 && g2.L[0].material.side === big.L[0].material.side) { big.L.push(g2.L[0]); delete B[k]; } } }
    for (const key in B) { const G = B[key].L, pos = [], nor = [], col = [];   // (a part alone in its kind is written out too: batchProps() draws it with its like on the other props)
      for (const o of G) { const ge = o.geometry, P = ge.attributes.position, N = ge.attributes.normal, C = o.material.vertexColors ? ge.attributes.color : null, ix = ge.index, mc = o.material.color, n = ix ? ix.count : P.count; m4.multiplyMatrices(inv, o.matrixWorld); n4.copy(m4).invert().transpose(); const flip = m4.determinant() < 0;
        for (let t = 0; t < n; t += 3) for (let q = 0; q < 3; q++) { const k = flip ? 2 - q : q, i = ix ? ix.getX(t + k) : t + k; v.fromBufferAttribute(P, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).transformDirection(n4); nor.push(v.x, v.y, v.z); col.push(mc.r * (C ? C.getX(i) : 1), mc.g * (C ? C.getY(i) : 1), mc.b * (C ? C.getZ(i) : 1)); } }
      const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new TT.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new TT.Float32BufferAttribute(col, 3)); ge.userData.own = 1;   // (the game frees it with the hole)
      const lead = G.reduce((a, b) => tris(b) > tris(a) ? b : a, G[0]), mesh = new TT.Mesh(ge, fuseMat(lead.material, B[key].em, B[key].tr)); mesh.castShadow = G.some(o => o.castShadow); mesh.receiveShadow = lead.receiveShadow; mesh.userData.fused = 1; for (const o of G) if (o.parent) o.parent.remove(o); root.add(mesh); }
    return root;
  }
  function flow(t) { WT.value = t; if (X.golfScene && X.golfScene.tick) X.golfScene.tick(t); for (const m of GW) m.rotation.y = -t * (m.userData.spin || .6);
    for (const pf of PUFFS) { const [p0, sp, a, pm] = pf.userData.puff, p = (p0 + t * sp) % 1, e = 1 - (1 - p) * (1 - p), k = .7 + e * 2.3 + Math.sin(t * 2.2 + a) * .08; pf.position.set(Math.sin(a + p * 2.4) * p * 1.3, 1.6 + e * 9.5, Math.cos(a * 1.3 + p * 2) * p * 1.3); pf.scale.set(k, k * (.86 + Math.sin(t * 1.7 + a) * .06), k); pf.rotation.y = a + t * .35; pm.opacity = Math.min(1, p * 7) * Math.pow(1 - p, 1.3) * .62; } FLOW.forEach(m => { if (m.map) { m.map.offset.y = -(t * .05) % 1; m.map.offset.x = Math.sin(t * .4) * .015; if (m.bumpMap) { m.bumpMap.offset.y = -(t * .035) % 1; m.bumpMap.offset.x = Math.cos(t * .3) * .02; } } }); FLOWS.forEach(m => { if (m.parent) m.position.y = m.userData.y0 + Math.sin(t * .8) * .02; }); return FLOW.length > 0 || GW.length > 0 || PUFFS.length > 0 || sea(); }
  const sea = () => !!(X.golfScene && X.golfScene.live());   // (the scenery has moving water)
  const sideMat = th => STD('gs-' + th, { map: sideTex(th), roughness: .9, metalness: th === 'factory' ? .3 : 0 });
  // the fuzz over long grass: alpha-tested blades in a few shells
  function fuzzMat(th, code, k) {
    const P = THEME[th] || THEME.hills, col = P[code] || P.R, W = SZ(256);
    const tex = X.canvasTex('gff-' + th + '-' + code + '-' + W, W, W, c => {
      c.clearRect(0, 0, W, W); const R = R0(21 + code.charCodeAt(0));
      for (let i = 0; i < W * 9; i++) { const x = R() * W, y = R() * W; c.fillStyle = [hex(col[0], .93), hex(col[0], 1.07), hex(col[1] || col[0], 1.12), code === 'N' ? '#cfc07e' : hex(col[0], 1.02)][(R() * 4) | 0]; c.fillRect(x, y, 1.1, 1.1); }   // (felt: a fine, low-contrast nap)
    }, 1);
    return mat('gfz-' + th + '-' + code + '-' + k, () => new (T().MeshStandardMaterial)({ map: tex, alphaMap: null, transparent: false, alphaTest: .5, roughness: 1, color: new (T().Color)(1, 1, 1).multiplyScalar(.9 + k * .08) }));
  }

  /* ---------- the tiles' geometry (one merged mesh per material) ---------- */
  function Buf() { return { p: [], n: [], u: [] }; }
  function tri(b, A, B, C, uv) {   // A, B, C: [x, y, z] in world; uv: [[u,v]…] or null (world-mapped)
    const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    [A, B, C].forEach((P, i) => { b.p.push(P[0], P[1], P[2]); b.n.push(nx, ny, nz); b.u.push(uv ? uv[i][0] : P[3], uv ? uv[i][1] : P[4]); });
  }
  function geoOf(b) {
    const TT = T(), g = new TT.BufferGeometry();
    g.setAttribute('position', new TT.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new TT.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new TT.Float32BufferAttribute(b.u, 2));
    g.userData.own = 1;   // (2026-12-11) the hole's own tiles: the game frees them with the hole (they stayed on the GPU, ~15 a hole)
    return g;
  }

  // build the hole: h = a hole of board/golf/holes.js
  function build(h, o) {
    o = o || {};
    const TT = T(), Eg = E(); Eg.prep(h);
    const th = h.th || 'hills', P = themeOf(h), B = h._b;
    const len = Math.max(B.x1 - B.x0, B.y1 - B.y0);
    const K = Math.min(.07, 12.5 / len);
    const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
    const g = new TT.Group();
    const U = g.userData;
    U.K = K; U.base = BASE; U.cx = cx; U.cy = cy; U.hole = h; U.th = th;
    U.xz = (x, y) => [(x - cx) * K, (y - cy) * K];
    U.wy = z => (BASE + z) * K;
    const W3 = (x, y, z) => { const [a, b] = U.xz(x, y); return [a, U.wy(z), b]; };
    const tops = {}, sides = Buf(), fuzz = {}, rims = Buf();
    const topB = c => tops[c] || (tops[c] = Buf());
    const Rv = Eg.S - GAP;
    const corner = (o2, k, r) => [o2.x + Math.cos(k * Math.PI / 3) * r, o2.y + Math.sin(k * Math.PI / 3) * r];
    const UV = (x, y) => [x / TS, -y / TS];
    const visTop = t => t.s.bld ? t.lv * Eg.H : t.s.void ? t.lv * Eg.H - .8 : null;   // buildings stand on their base tile (the block is a prop)
    h._list.forEach(t => {
      if ((th === 'sky' || th === 'galaxy') && t.s.void) return;   // (the sky islands: a gap is open air — nothing drawn)
      const zf = (x, y) => { const v = visTop(t); return v != null ? v : Eg.groundOf(t, x, y); };
      // the top: a fan (craters: rings)
      const code = t.s.void ? 'V' : t.c, tb = topB(code === 'T' ? 'T' : code);
      const pt = (x, y, dz) => { const z = zf(x, y) + (dz || 0); const w = W3(x, y, z); const [u, v] = UV(x, y); return [w[0], w[1], w[2], u, v]; };
      const Ri = Rv - .35;   // inside the bevel
      if (t.s.crater) {
        const NR = LO() ? 3 : 5;
        for (let ring = 0; ring < NR; ring++) for (let k = 0; k < 6; k++) for (let s = 0; s < 2; s++) {
          const a0 = (k + s / 2) * Math.PI / 3, a1 = (k + (s + 1) / 2) * Math.PI / 3, r0 = Ri * ring / NR, r1 = Ri * (ring + 1) / NR;
          const P00 = pt(t.x + Math.cos(a0) * r0, t.y + Math.sin(a0) * r0), P01 = pt(t.x + Math.cos(a1) * r0, t.y + Math.sin(a1) * r0), P10 = pt(t.x + Math.cos(a0) * r1, t.y + Math.sin(a0) * r1), P11 = pt(t.x + Math.cos(a1) * r1, t.y + Math.sin(a1) * r1);
          tri(tb, P00, P11, P10); if (ring) tri(tb, P00, P01, P11);
        }
      } else {
        const C = pt(t.x, t.y);
        for (let k = 0; k < 6; k++) { const [x0, y0] = corner(t, k, Ri), [x1, y1] = corner(t, k + 1, Ri); tri(tb, C, pt(x1, y1), pt(x0, y0)); }
      }
      // the bevel (the top's edge rounded down) and the sides to the table
      for (let k = 0; k < 6; k++) {
        const [ix0, iy0] = corner(t, k, Ri), [ix1, iy1] = corner(t, k + 1, Ri), [ox0, oy0] = corner(t, k, Rv), [ox1, oy1] = corner(t, k + 1, Rv);
        const zi0 = zf(ix0, iy0), zi1 = zf(ix1, iy1), zo0 = zf(ox0, oy0) - .3, zo1 = zf(ox1, oy1) - .3;
        const I0 = W3(ix0, iy0, zi0), I1 = W3(ix1, iy1, zi1), O0 = W3(ox0, oy0, zo0), O1 = W3(ox1, oy1, zo1);
        const [u0, v0] = UV(ix0, iy0), [u1, v1] = UV(ix1, iy1);
        tri(rims, I0, O1, O0, [[u0, v0], [u1, v1 + .01], [u0, v0 + .01]]); tri(rims, I0, I1, O1, [[u0, v0], [u1, v1], [u1, v1 + .01]]);
        const B0 = W3(ox0, oy0, -BASE), B1 = W3(ox1, oy1, -BASE), s0 = k * Rv, s1 = (k + 1) * Rv, hv = z => (z + BASE) / Eg.H;
        tri(sides, O0, O1, B1, [[s0 / 12, hv(zo0)], [s1 / 12, hv(zo1)], [s1 / 12, 0]]); tri(sides, O0, B1, B0, [[s0 / 12, hv(zo0)], [s1 / 12, 0], [s0 / 12, 0]]);
      }
      // fuzz over long grass
      if ((code === 'R' || code === 'N' || code === 'X') && th !== 'moon' && !(th === 'canyon' && code !== 'R')) {
        const nS = LO() ? 1 : 3;
        for (let s = 1; s <= nS; s++) { const fb = fuzz[code + s] || (fuzz[code + s] = { b: Buf(), code, s }); const C = pt(t.x, t.y, s * .13);
          for (let k = 0; k < 6; k++) { const [x0, y0] = corner(t, k, Ri), [x1, y1] = corner(t, k + 1, Ri); tri(fb.b, C, pt(x1, y1, s * .13), pt(x0, y0, s * .13)); } }
      }
    });
    const add = (geo, m, shadow) => { const me = new TT.Mesh(geo, m); me.receiveShadow = true; me.castShadow = !!shadow; g.add(me); return me; };
    Object.keys(tops).forEach(c => add(geoOf(tops[c]), topMat(th, c), true));
    add(geoOf(rims), STD('gr-' + th, { color: lin(P.lip), roughness: .85 }));
    add(geoOf(sides), sideMat(th), true);
    Object.values(fuzz).forEach(f => add(geoOf(f.b), fuzzMat(th, f.code, f.s)));
    props(g, h, th, P, W3, K);
    return g;
  }

  /* ---------- props on the tiles ---------- */
  const geo1 = {}, G1 = (k, f) => geo1[k] || (geo1[k] = share(f()));
  const GW = [], PUFFS = [];   // (the gravity wells' discs: they turn — see flow; the geysers' smoke: it billows)
  function props(g, h, th, P, W3, K) {
    GW.length = 0; PUFFS.length = 0;
    const TT = T(), Eg = E(), R = R0(h.seed || 3);
    const put = (m, x, y, z) => { const w = W3(x, y, z); m.position.set(w[0], w[1], w[2]); m.scale.multiplyScalar(K); m.userData.prop = 1; fuse(m); g.add(m); return m; };   // (prop: the game fades it when it hides the ball or the cup)
    const M = (k, o) => STD(k, o);
    h._list.forEach(t => {
      const z0 = t.lv * Eg.H;
      if (t.s.tree) {
        if (th === 'canyon') {   // saguaro cacti
          const n = 1 + (R() * 2 | 0);
          for (let i = 0; i < n; i++) { const c = cactus(R); c.rotation.y = R() * 6; put(c, t.x + (R() - .5) * 7, t.y + (R() - .5) * 7, z0); }
        } else {
          const n = LO() ? 2 : 3 + (R() * 2 | 0);
          for (let i = 0; i < n; i++) { const tr = tree(R, th); tr.rotation.y = R() * 6; const a = R() * 6.28, r = R() * 3.6; put(tr, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, z0); }
        }
      } else if (t.s.bld) {
        const b = th === 'giant' ? sugarStack(R) : th === 'crystal' ? stalagmite(R) : th === 'clock' ? gearStack(R) : th === 'candy' ? cakeBlock(R) : th === 'factory' ? machine(R) : th === 'haunt' ? crypt(R) : th === 'toy' ? toyBlocks(R) : th === 'moon' || t.s.dome ? dome(R) : th === 'city' ? cityBlock(R, Eg.BLDG * Eg.H) : building(R, Eg.BLDG * Eg.H);
        put(b, t.x, t.y, z0);
      } else if (t.s.bump) {
        const b = new TT.Group();
        const post = new TT.Mesh(G1('bp', () => new TT.CylinderGeometry(2.6, 2.6, 3.2, 28)), M('gbp', { color: lin('#ff3d6e'), roughness: .25, emissive: lin('#ff1f55'), emissiveIntensity: .35 })); post.position.y = 1.6; post.castShadow = true; b.add(post);
        const cap = new TT.Mesh(G1('bpc', () => new TT.CylinderGeometry(1.8, 2.4, .6, 28)), M('gbpc', { color: lin('#f4f4f6'), roughness: .2, metalness: .6 })); cap.position.y = 3.5; b.add(cap);
        const ring = new TT.Mesh(G1('bpr', () => new TT.TorusGeometry(2.7, .25, 8, 32)), M('gbpr', { color: lin('#ffe26a'), emissive: lin('#ffcc00'), emissiveIntensity: .6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.1; b.add(ring);
        put(b, t.x, t.y, z0);
      } else if (t.s.warp) {
        const b = new TT.Group();
        const rim = new TT.Mesh(G1('wr', () => new TT.TorusGeometry(2.5, .55, 12, 32)), M('gwr', { color: lin('#cfd5dc'), roughness: .25, metalness: .85 })); rim.rotation.x = Math.PI / 2; rim.position.y = .35; b.add(rim);
        const hole = new TT.Mesh(G1('wh', () => new TT.CircleGeometry(2.1, 32)), M('gwh', { color: lin('#2a0b4a'), emissive: lin('#7b2cff'), emissiveIntensity: .8, roughness: .6 })); hole.rotation.x = -Math.PI / 2; hole.position.y = .12; b.add(hole);
        const sw = new TT.Mesh(G1('ws', () => new TT.TorusGeometry(1.2, .14, 6, 24, 4.4)), M('gws', { color: lin('#d7b8ff'), emissive: lin('#b27bff'), emissiveIntensity: 1 })); sw.rotation.x = Math.PI / 2; sw.position.y = .2; b.add(sw);
        put(b, t.x, t.y, z0);
      }
      if (t.s.cat) {   // a spoon across a sugar cube, its bowl at the middle of the tile, its handle away from the throw
        const b = new TT.Group(), sv = M('ggispoon', { color: lin('#eef1f5'), metalness: .25, roughness: .3 }), d = t.dir >= 0 ? Eg.DIRV[t.dir] : [0, 1];
        const bowl = new TT.Mesh(G1('gibowl', () => new TT.SphereGeometry(1, 16, 6, 0, 6.2832, Math.PI * .62, Math.PI * .38).translate(0, 1, 0)), sv); bowl.scale.set(Eg.FLAT * .46, Eg.FLAT * .2, Eg.FLAT * .36); bowl.material.side = TT.DoubleSide; b.add(bowl);
        const hd = new TT.Mesh(G1('gihand', () => new TT.BoxGeometry(1, .16, .34).translate(-.5, 0, 0)), sv); hd.scale.set(Eg.FLAT * 1.25, 1, 1.6); hd.position.set(-Eg.FLAT * .4, .5, 0); hd.rotation.z = -.2; hd.castShadow = true; b.add(hd);
        const cube = new TT.Mesh(G1('gicube', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), M('ggisugar', { color: lin('#fdfaf2'), roughness: .95 })); cube.scale.set(1.3, 1.1, 1.5); cube.position.set(-Eg.FLAT * .8, 0, 0); cube.castShadow = true; b.add(cube);
        b.rotation.y = -Math.atan2(d[1], d[0]); put(b, t.x, t.y, z0 + .05);
      }
      if (t.s.boost) {   // a boost crystal: a few low shards standing at its rim, glowing (the middle is left clear for the ball)
        const b = new TT.Group(), cm = glassM('gcrboostg', '#a482ff', .55); for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .5236, sp = new TT.Mesh(G1('crshard', () => new TT.ConeGeometry(.5, 1.6, 5).translate(0, .8, 0)), cm); sp.position.set(Math.cos(a) * Eg.FLAT * .46, 0, Math.sin(a) * Eg.FLAT * .46); sp.rotation.set(Math.sin(a) * .35, k, -Math.cos(a) * .35); sp.scale.setScalar(.7 + (k % 3) * .25); b.add(sp); } put(b, t.x, t.y, z0);
      }
      if (t.s.gear) {   // a gear let into the floor, turning: teeth, a rim, six spokes, a hub (it turns the way it carries the ball)
        const m = new TT.Mesh(G1('gwdisc', () => new TT.CircleGeometry(1, 40).rotateX(-Math.PI / 2)), mat('gcgear', () => new TT.MeshStandardMaterial({ transparent: true, roughness: .35, metalness: .5, map: X.canvasTex('gcgearT', 256, 256, c => { c.clearRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = '#b8862a'; c.beginPath(); const N = 18; for (let k = 0; k < N; k++) { const a = k / N * 6.2832, w = 3.1416 / N; c.lineTo(Math.cos(a - w * .9) * 106, Math.sin(a - w * .9) * 106); c.lineTo(Math.cos(a - w * .5) * 124, Math.sin(a - w * .5) * 124); c.lineTo(Math.cos(a + w * .5) * 124, Math.sin(a + w * .5) * 124); c.lineTo(Math.cos(a + w * .9) * 106, Math.sin(a + w * .9) * 106); } c.fill();
          const g0 = c.createRadialGradient(-30, -30, 10, 0, 0, 110); g0.addColorStop(0, '#f2cf6a'); g0.addColorStop(1, '#a8761e'); c.fillStyle = g0; c.beginPath(); c.arc(0, 0, 106, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .52; c.beginPath(); c.moveTo(Math.cos(a - .34) * 40, Math.sin(a - .34) * 40); c.arc(0, 0, 84, a - .38, a + .38); c.lineTo(Math.cos(a + .34) * 40, Math.sin(a + .34) * 40); c.arc(0, 0, 40, a + .34, a - .34, true); c.fill(); } c.globalCompositeOperation = 'source-over';
          c.strokeStyle = 'rgba(90,56,10,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 105, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 86, 0, 7); c.stroke(); c.fillStyle = '#d9a62a'; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.fillStyle = '#5a3a10'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(Math.cos(k * 1.0472) * 18, Math.sin(k * 1.0472) * 18, 3, 0, 7); c.fill(); } }, 1) })));
        m.scale.setScalar(Eg.FLAT * .5); m.userData.spin = (t.dir & 1 ? -1 : 1) * 1.3; m.receiveShadow = true; put(m, t.x, t.y, z0 + .1); GW.push(m);
      }
      if (t.s.grav) {   // a gravity well: the accretion disc — a spiral of light winding into a black middle — lying on the tile
        const m = new TT.Mesh(G1('gwdisc', () => new TT.CircleGeometry(1, 40).rotateX(-Math.PI / 2)), mat('ggwell', () => new TT.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: X.canvasTex('ggwellT', 256, 256, c => { c.clearRect(0, 0, 256, 256); const g0 = c.createRadialGradient(128, 128, 20, 128, 128, 126); g0.addColorStop(0, 'rgba(0,0,0,1)'); g0.addColorStop(.3, 'rgba(40,10,80,.9)'); g0.addColorStop(.75, 'rgba(90,40,200,.35)'); g0.addColorStop(1, 'rgba(90,40,200,0)'); c.fillStyle = g0; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.lineCap = 'round';
          for (let arm = 0; arm < 3; arm++) for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(255,240,200,.9)' : ['rgba(255,150,60,.55)', 'rgba(255,90,200,.5)', 'rgba(120,170,255,.5)'][arm]; c.lineWidth = k ? 2 : 9; c.beginPath(); for (let t2 = 0; t2 <= 5.4; t2 += .08) { const r = 26 + t2 * 17, a2 = arm * 2.094 + t2 * 1.25; t2 ? c.lineTo(128 + Math.cos(a2) * r, 128 + Math.sin(a2) * r) : c.moveTo(128 + Math.cos(a2) * r, 128 + Math.sin(a2) * r); } c.stroke(); }
          c.fillStyle = '#000'; c.beginPath(); c.arc(128, 128, 24, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,200,120,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 25, 0, 7); c.stroke(); }, 1) })));
        m.scale.setScalar(Eg.FLAT * 1.02); m.userData.spin = .5; put(m, t.x, t.y, z0 + .12); GW.push(m);
      }
      if (t.s.curse) {   // the sigil: a glowing rune ring and a will-o'-the-wisp over it
        const b = new TT.Group();
        const ring = new TT.Mesh(G1('ksig', () => new TT.RingGeometry(2.1, 2.7, 24).rotateX(-Math.PI / 2)), M('gksig', { color: lin('#c08aff'), emissive: lin('#9a4aff'), emissiveIntensity: 1.3, side: TT.DoubleSide })); ring.position.y = .06; b.add(ring);
        const st = new TT.Mesh(G1('kstar', () => { const sh = new TT.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 - Math.PI / 2, r = k & 1 ? .8 : 1.9; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); const q = new TT.ShapeGeometry(sh); q.rotateX(-Math.PI / 2); return q; }), M('gksig', {})); st.position.y = .07; b.add(st);
        const wisp = new TT.Mesh(G1('kwisp', () => new TT.SphereGeometry(.7, 10, 8)), new TT.MeshBasicMaterial({ color: lin('#d9b8ff'), transparent: true, opacity: .85 })); wisp.position.y = 4.5; b.add(wisp);
        put(b, t.x, t.y, z0);
      }
      if (t.s.bub) {   // a bubble vent: a ring of rock and a column of bubbles
        const b = new TT.Group(); const rk = new TT.Mesh(G1('bvent', () => new TT.TorusGeometry(2, .6, 6, 14).rotateX(Math.PI / 2)), M('gbvent', { color: lin('#8a7a62'), roughness: .9, flatShading: true })); rk.position.y = .3; b.add(rk);
        for (let i = 0; i < 6; i++) { const bb = new TT.Mesh(G1('bub', () => new TT.SphereGeometry(1, 10, 8)), new TT.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: .5, roughness: .05, metalness: .2 })); bb.position.set((R() - .5) * 1.2, 1 + i * 1.5, (R() - .5) * 1.2); bb.scale.setScalar(.3 + R() * .4); b.add(bb); }
        put(b, t.x, t.y, z0);
      }
      if (t.s.fan) {   // a fan in a ring, blowing up: blades, a hub, wind streaks
        const b = new TT.Group(); const rg = new TT.Mesh(G1('fanr', () => new TT.TorusGeometry(3.4, .35, 8, 28).rotateX(Math.PI / 2)), M('gfanr', { color: lin('#e8edf2'), roughness: .3, metalness: .6 })); rg.position.y = .5; b.add(rg);
        for (let k = 0; k < 5; k++) { const bl = new TT.Mesh(G1('fanb', () => new TT.BoxGeometry(2.8, .12, .9).translate(1.5, 0, 0)), M('gfanb', { color: lin('#7ab8e8'), roughness: .4, metalness: .4 })); bl.rotation.set(0, k / 5 * 6.283, .35); bl.position.y = .55; b.add(bl); }
        for (let k = 0; k < 4; k++) { const sk = new TT.Mesh(G1('fans', () => new TT.CylinderGeometry(.05, .05, 4, 4)), new TT.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); sk.position.set(Math.cos(k * 1.6) * 2, 3, Math.sin(k * 1.6) * 2); b.add(sk); }
        put(b, t.x, t.y, z0);
      }
      if (t.s.mill && th === 'clock') {   // (2026-12-05) the clock's hands: two of blued steel on a brass boss, over a dial (turned by mill(t), as the windmill)
        const b = new TT.Group(), dial = new TT.Mesh(G1('gwdisc', () => new TT.CircleGeometry(1, 40).rotateX(-Math.PI / 2)), mat('gcdial', () => new TT.MeshStandardMaterial({ transparent: true, roughness: .6, map: X.canvasTex('gcdialT', 256, 256, c => { c.clearRect(0, 0, 256, 256); c.translate(128, 128); c.fillStyle = '#b8862a'; c.beginPath(); c.arc(0, 0, 126, 0, 7); c.fill(); c.fillStyle = '#f6efdc'; c.beginPath(); c.arc(0, 0, 116, 0, 7); c.fill(); c.strokeStyle = '#3a2a1a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.stroke(); c.fillStyle = '#2a1c10'; c.font = '700 26px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s2, k) => { const a = k / 12 * 6.2832 - 1.5708; c.save(); c.translate(Math.cos(a) * 82, Math.sin(a) * 82); c.rotate(a + 1.5708); c.fillText(s2, 0, 0); c.restore(); }); for (let k = 0; k < 60; k++) { const a = k / 60 * 6.2832; c.lineWidth = k % 5 ? 1.2 : 3; c.beginPath(); c.moveTo(Math.cos(a) * 102, Math.sin(a) * 102); c.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); c.stroke(); } }, 1) })));
        dial.scale.setScalar(Eg.FLAT * .5); dial.position.y = .1; dial.receiveShadow = true; b.add(dial);
        const hub = new TT.Mesh(G1('mhub', () => new TT.CylinderGeometry(.7, .9, 1.6, 12)), M('gchub', { color: lin('#d9a62a'), roughness: .3, metalness: .6 })); hub.position.y = .8; b.add(hub);
        const sails = new TT.Group(); sails.position.y = 1.1; const L = Eg.MILLR || 5.2;
        for (let k = 0; k < 2; k++) { const hm = M('gchand', { color: lin('#1c2a4a'), roughness: .3, metalness: .6 }), arm = new TT.Group(), sh = new TT.Mesh(G1('chandA', () => new TT.BoxGeometry(L * .72, .45, .7).translate(L * .36, 0, 0)), hm), tip = new TT.Mesh(G1('chandB', () => new TT.CylinderGeometry(0, 1.0, L * .3, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, .32, 1).translate(L * .85, 0, 0)), hm), ring = new TT.Mesh(G1('chandC', () => new TT.CylinderGeometry(.95, .95, .45, 12).translate(L * .56, 0, 0)), hm); for (const q of [sh, tip, ring]) { q.castShadow = true; arm.add(q); } arm.rotation.y = -k * Math.PI; sails.add(arm); }
        sails.userData.millI = t.i; b.add(sails); MILLS.push(sails); put(b, t.x, t.y, z0);
      } else if (t.s.mill) {   // the windmill: a little red-roofed tower at the side, its sails sweeping the middle of the tile (turned by mill(t))
        const b = new TT.Group();
        const hub = new TT.Mesh(G1('mhub', () => new TT.CylinderGeometry(.7, .9, 1.6, 12)), M('gmhub', { color: lin('#ffd23f'), roughness: .4 })); hub.position.y = .8; b.add(hub);
        const sails = new TT.Group(); sails.position.y = 1.1;
        for (let k = 0; k < 2; k++) { const arm = new TT.Mesh(G1('marm', () => new TT.BoxGeometry(Eg.MILLR || 5.2, .5, .7).translate((Eg.MILLR || 5.2) / 2, 0, 0)), M('gmarm-' + (k & 1), { color: lin(k & 1 ? '#ffffff' : '#ff4a6a'), roughness: .5 })); arm.rotation.y = -k * Math.PI; arm.castShadow = true; sails.add(arm); }
        // (a little windmill on the hub: a tower, a roof, its own sails facing out — turning with the sweep)
        const tw = new TT.Mesh(G1('mtw', () => new TT.CylinderGeometry(.9, 1.3, 4, 8).translate(0, 2, 0)), M('gmtw', { color: lin('#fff6e6'), roughness: .6 })); tw.position.y = 1.2; sails.add(tw);
        const rf = new TT.Mesh(G1('mrf', () => new TT.ConeGeometry(1.4, 1.8, 8).translate(0, .9, 0)), M('gmrf', { color: lin('#ff4a6a'), roughness: .5 })); rf.position.y = 5.2; sails.add(rf);
        for (let k = 0; k < 4; k++) { const sl = new TT.Mesh(G1('msl', () => new TT.BoxGeometry(.5, 2.6, .12).translate(0, 1.5, 0)), M('gmsl', { color: lin('#ffffff'), roughness: .5 })); sl.position.set(0, 4.4, 1.35); sl.rotation.z = k * Math.PI / 2 + .4; sails.add(sl); }
        sails.userData.millI = t.i; b.add(sails); MILLS.push(sails);
        put(b, t.x, t.y, z0);
      }
      if (t.s.jump) {   // a geyser: a vent of black rock round a glowing throat, steam over it
        const b = new TT.Group();
        const cone = new TT.Mesh(G1('gvent', () => new TT.CylinderGeometry(2.2, 3.6, 1.6, 9, 1, true)), M('gvent', { color: lin('#2a2420'), roughness: .9, flatShading: true, side: TT.DoubleSide })); cone.position.y = .8; cone.castShadow = true; b.add(cone);
        const th2 = new TT.Mesh(G1('gthroat', () => new TT.CircleGeometry(2.1, 18)), M('gthroat', { color: lin('#ff7a1a'), emissive: lin('#ff6a10'), emissiveIntensity: 1.4 })); th2.rotation.x = -Math.PI / 2; th2.position.y = 1.2; b.add(th2);
        // (2026-12-07 ユーザー：煙を実際にモクモクと) smoke that billows: six puffs, each a clump of three balls, leave the throat one after another,
        // swell as they climb, lean and turn a little, thin out and are gone — then start again (flow() moves them)
        { const NP = 6, ph0 = R(); for (let i = 0; i < NP; i++) { const pf = new TT.Group(), pm = new TT.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 1, depthWrite: false }); for (const [x, y, z, r] of [[0, 0, 0, 1], [.62, .28, .2, .72], [-.5, .34, -.36, .66]]) { const q = new TT.Mesh(G1('gsteam', () => new TT.IcosahedronGeometry(1, 1)), pm); q.position.set(x, y, z); q.scale.setScalar(r); pf.add(q); } pf.userData.puff = [(i / NP + ph0) % 1, .13 + R() * .03, R() * 6.28, pm]; pf.rotation.y = R() * 6.28; b.add(pf); PUFFS.push(pf); } }
        if (t.dir >= 0) { const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]); const ar = new TT.Mesh(G1('jar', () => { const sh = new TT.Shape(); sh.moveTo(2, 0); sh.lineTo(-.6, -1.4); sh.lineTo(-.6, 1.4); sh.closePath(); const q = new TT.ShapeGeometry(sh); q.rotateX(-Math.PI / 2); return q; }), M('gjar', { color: lin('#ffd23f'), emissive: lin('#ffb020'), emissiveIntensity: .6 })); ar.rotation.y = -ang; put(ar, t.x + d[0] * 4.8, t.y + d[1] * 4.8, z0 + .08); }
        put(b, t.x, t.y, z0);
      }
      if (t.c === 'U' && t.dir >= 0) {   // rapids: white foam chevrons pointing downstream
        const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]);
        const ch = new TT.Mesh(G1('chevU', () => { const s2 = new TT.Shape(); s2.moveTo(-1.4, -2); s2.lineTo(1.2, 0); s2.lineTo(-1.4, 2); s2.lineTo(-.4, 2); s2.lineTo(2.2, 0); s2.lineTo(-.4, -2); s2.closePath(); const q = new TT.ShapeGeometry(s2); q.rotateX(-Math.PI / 2); return q; }), M('gchevU', { color: lin('#ffffff'), transparent: true, opacity: .75, roughness: .4 }));
        for (const o of [-2.6, 1.8]) { const c2 = ch.clone(); c2.rotation.y = -ang; put(c2, t.x + d[0] * o, t.y + d[1] * o, z0 - .45); }
      }
      if (t.c === 'C' && t.dir >= 0) {   // rollers at the belt's ends and chevrons pointing the way
        const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]);
        const ch = new TT.Mesh(G1('chev', () => { const s = new TT.Shape(); s.moveTo(-1.4, -2); s.lineTo(1.2, 0); s.lineTo(-1.4, 2); s.lineTo(-.4, 2); s.lineTo(2.2, 0); s.lineTo(-.4, -2); s.closePath(); const q = new TT.ShapeGeometry(s); q.rotateX(-Math.PI / 2); return q; }), M('gchev', { color: lin('#ffcf2e'), emissive: lin('#ffb000'), emissiveIntensity: .25, roughness: .5 }));
        for (const o of [-3, 1.4]) { const c2 = ch.clone(); c2.rotation.y = -ang; put(c2, t.x + d[0] * o, t.y + d[1] * o, z0 + .05); }
      }
      if (t.ex && t.ex.a && t.dir >= 0) {   // a slope arrow, dashed, as printed on the original tiles
        const d = Eg.DIRV[t.dir], ang = Math.atan2(d[1], d[0]);
        const ar = new TT.Mesh(G1('sar', () => { const q = new TT.BufferGeometry(), sh = new TT.Shape(); sh.moveTo(2.6, 0); sh.lineTo(.8, -1.6); sh.lineTo(.8, -.55); sh.lineTo(-2.8, -.55); sh.lineTo(-2.8, .55); sh.lineTo(.8, .55); sh.lineTo(.8, 1.6); sh.closePath(); const s2 = new TT.ShapeGeometry(sh); s2.rotateX(-Math.PI / 2); void q; return s2; }), M('gsar', { color: lin('#1f7a2a'), transparent: true, opacity: .72, roughness: .9, depthWrite: false }));
        ar.rotation.y = -ang; put(ar, t.x, t.y, Eg.groundOf(t, t.x, t.y) + .06);
      }
      if (t.c === 'A' && !(t.ex && t.ex.u)) {   // a dashed centre line along the street
        const ln = new TT.Mesh(G1('lane', () => { const q = new TT.PlaneGeometry(.5, 3.2); q.rotateX(-Math.PI / 2); return q; }), M('glane', { color: lin('#f3e8c8'), roughness: .7 }));
        for (const o of [-3, 3]) { const l2 = ln.clone(); put(l2, t.x, t.y + o, z0 + .04); }
      }
      if (t.ex && t.ex.u && th === 'city') {   // a parking ramp: yellow stripes
        const st = new TT.Mesh(G1('rst', () => { const q = new TT.PlaneGeometry(6, .5); q.rotateX(-Math.PI / 2); return q; }), M('grst', { color: lin('#ffcf2e'), roughness: .6 }));
        for (const o of [-3, 0, 3]) { const s2 = st.clone(); put(s2, t.x, t.y + o, Eg.groundOf(t, t.x, t.y + o) + .05); }
      }
    });
    // the tee markers
    const tt = h._m.get(h.tee[0] + ',' + h.tee[1]);
    if (tt) { [-1, 1].forEach(s => { const m = new TT.Mesh(G1('tm', () => new TT.SphereGeometry(.8, 16, 12)), M('gtm-' + th, { color: lin(P.flag), roughness: .35 })); m.castShadow = true; put(m, tt.x + s * 4.6, tt.y - 1.5, tt.lv * Eg.H + .55); }); }
    // the cup and the flag
    const [cx, cy] = h.cup, cz = Eg.ground(h, cx, cy);
    const cup = new TT.Mesh(G1('cup', () => { const q = new TT.CircleGeometry(Eg.CUPR, 32); q.rotateX(-Math.PI / 2); return q; }), M('gcup', { color: lin('#050505'), roughness: 1 })); put(cup, cx, cy, cz + .03);
    const rim = new TT.Mesh(G1('cupr', () => { const q = new TT.RingGeometry(Eg.CUPR, Eg.CUPR + .22, 32); q.rotateX(-Math.PI / 2); return q; }), M('gcupr', { color: lin('#f2f2f2'), roughness: .4 })); put(rim, cx, cy, cz + .035);
    const flag = new TT.Group();
    const pole = new TT.Mesh(G1('pole', () => new TT.CylinderGeometry(.16, .16, 16, 10)), M('gpole', { color: lin('#f6f6f0'), roughness: .35 })); pole.position.y = 8; pole.castShadow = true; flag.add(pole);
    const cloth = new TT.Mesh(G1('flag', () => { const q = new TT.PlaneGeometry(5, 3.2, 10, 1); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin((x + 2.5) * 1.2) * .35 * (x + 2.5) / 5); } q.translate(2.5, 0, 0); q.computeVertexNormals(); return q; }), M('gflag-' + th, { color: lin(P.flag), roughness: .7, side: TT.DoubleSide }));
    cloth.position.y = 14.3; cloth.castShadow = true; flag.add(cloth);
    flag.userData.nofuse = 1; put(flag, cx, cy, cz); flag.userData.flag = true; g.userData.flag = flag;
    batchProps(g); batchRest(g);
  }
  function tree(R, th) {
    const TT = T(), g = new TT.Group();
    if (th === 'giant') {   // (2026-12-05) what stands on a table: a bottle, a pepper mill, or a glass with a straw
      const k = R(), sc = .9 + R() * .3;
      if (k < .4) { const cc = ['#3f8a4a', '#8a4a2a', '#2a5a8a'][(R() * 3) | 0], gl = STD('ggibot' + cc, { color: lin(cc), roughness: .18, transparent: true, opacity: .82 }); const a = new TT.Mesh(G1('gibot', () => new TT.CylinderGeometry(1, 1, 1, 14).translate(0, .5, 0)), gl); a.scale.set(1.5 * sc, 4.6 * sc, 1.5 * sc); a.castShadow = true; g.add(a); const sh = new TT.Mesh(G1('gibsh', () => new TT.CylinderGeometry(.34, 1, 1, 14).translate(0, .5, 0)), gl); sh.scale.set(1.5 * sc, 1.5 * sc, 1.5 * sc); sh.position.y = 4.6 * sc; g.add(sh); const nk = new TT.Mesh(G1('gibot'), gl); nk.scale.set(.51 * sc, 2.2 * sc, .51 * sc); nk.position.y = 6.1 * sc; g.add(nk); const lb = new TT.Mesh(G1('gibot'), STD('ggilabel', { color: lin('#f6efdc'), roughness: .9 })); lb.scale.set(1.54 * sc, 1.8 * sc, 1.54 * sc); lb.position.y = 1.6 * sc; g.add(lb); const ck = new TT.Mesh(G1('gibot'), STD('ggicork', { color: lin('#c89a5a'), roughness: .9 })); ck.scale.set(.42 * sc, .6 * sc, .42 * sc); ck.position.y = 8.2 * sc; g.add(ck); }
      else if (k < .72) { const wd = STD('ggimill', { color: lin('#a8683a'), roughness: .5 }), P = [[1.3, 1.1, 0], [.8, 1.5, 1.1], [1.25, 1.3, 2.6], [.75, 1.6, 3.9], [1.1, .9, 5.5]]; for (const [r, hh, y] of P) { const m = new TT.Mesh(G1('gimill', () => new TT.SphereGeometry(1, 12, 8)), wd); m.scale.set(r * sc, hh * sc, r * sc); m.position.y = (y + hh * .7) * sc; m.castShadow = true; g.add(m); } const cap = new TT.Mesh(G1('gimill'), STD('ggimcap', { color: lin('#e4e8ee'), metalness: .25, roughness: .3 })); cap.scale.setScalar(.5 * sc); cap.position.y = 7.4 * sc; g.add(cap); }
      else { const gl = STD('ggiglass', { color: lin('#e8f6ff'), roughness: .08, transparent: true, opacity: .38, side: TT.DoubleSide }); const a = new TT.Mesh(G1('giglass', () => new TT.CylinderGeometry(1, .78, 1, 16, 1, true).translate(0, .5, 0)), gl); a.scale.set(1.7 * sc, 4.4 * sc, 1.7 * sc); g.add(a); const jc = new TT.Mesh(G1('gijuice', () => new TT.CylinderGeometry(.93, .8, 1, 16).translate(0, .5, 0)), STD('ggijuice' + (k < .86), { color: lin(k < .86 ? '#ffa62a' : '#e8506a'), roughness: .3 })); jc.scale.set(1.6 * sc, 3.0 * sc, 1.6 * sc); jc.position.y = .1; jc.castShadow = true; g.add(jc); const st = new TT.Mesh(G1('gistraw', () => new TT.CylinderGeometry(.12, .12, 1, 6).translate(0, .5, 0)), STD('ggistraw', { color: lin('#e2574c'), roughness: .6 })); st.scale.set(1, 6.4 * sc, 1); st.position.set(.5, .3, 0); st.rotation.z = -.22; g.add(st); }
      return g;
    }
    if (th === 'crystal') {   // (2026-12-05) a cluster of crystals: six-sided spires, each its own lean and colour, lit from within
      const C = ['#a07aff', '#6ad8ff', '#ff8ae0', '#8affc8'], n = 3 + (R() * 3 | 0), base = new TT.Mesh(G1('crbase', () => new TT.IcosahedronGeometry(1, 0)), STD('gcrbase', { color: lin('#343850'), roughness: .9, flatShading: true })); base.scale.set(2.6, 1, 2.6); base.position.y = .3; g.add(base);
      for (let i = 0; i < n; i++) { const c = C[(R() * C.length) | 0], hh = (i ? 2.6 : 5) + R() * 3.4, r = .55 + R() * .5, sp = new TT.Mesh(G1('crspire', () => { const a = new TT.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0), b = new TT.ConeGeometry(1, .34, 6, 1, true).translate(0, 1.17, 0), pos = [], nor = []; for (const q of [a, b]) { const nq = q.toNonIndexed(); pos.push(...nq.attributes.position.array); nor.push(...nq.attributes.normal.array); } const ge = new TT.BufferGeometry(); ge.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new TT.Float32BufferAttribute(nor, 3)); return ge; }), glassM('gcrsp' + c, c));
        sp.scale.set(r, hh, r); const a = R() * 6.283, d = i ? .8 + R() * 1.1 : 0; sp.position.set(Math.cos(a) * d, .2, Math.sin(a) * d); sp.rotation.set((R() - .5) * (i ? .8 : .2), R() * 6, (R() - .5) * (i ? .8 : .2)); g.add(sp); }   // (glass throws no shadow)
      return g;
    }
    if (th === 'candy') {   // (2026-12-05) a lollipop — a spiral disc or a ball on a white stick — or a candy cane
      const cc = ['#ff5a7a', '#ffb02a', '#5ac8ff', '#8ae06a', '#c98aff'][(R() * 5) | 0], k = R(), hgt = 4.6 + R() * 3;
      const sw = (a, b, key) => X.canvasTex('gcdsw-' + key, 128, 128, c => { c.fillStyle = a; c.fillRect(0, 0, 128, 128); c.strokeStyle = b; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); for (let t = 0; t < 34; t += .1) { const r = t * 1.9, x = 64 + Math.cos(t) * r, y = 64 + Math.sin(t) * r; t ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }, 1);
      if (k < .8) { const st = new TT.Mesh(G1('cdst', () => new TT.CylinderGeometry(.2, .2, 1, 6).translate(0, .5, 0)), STD('gcdst', { color: lin('#ffffff'), roughness: .5 })); st.scale.y = hgt; st.castShadow = true; g.add(st);
        if (k < .55) { const r = 1.5 + R() * .9, d = new TT.Mesh(G1('cddisc', () => new TT.CylinderGeometry(1, 1, .36, 20).rotateX(Math.PI / 2)), STD('gcddisc' + cc, { color: 0xffffff, roughness: .25, map: sw('#ffffff', cc, cc) })); d.scale.set(r, r, r); d.position.y = hgt + r * .7; d.castShadow = true; g.add(d); }
        else { const r = 1.2 + R() * .6, b = new TT.Mesh(G1('cdball', () => new TT.SphereGeometry(1, 12, 8)), STD('gcdball' + cc, { color: lin(cc), roughness: .2 })); b.scale.setScalar(r); b.position.y = hgt + r * .6; b.castShadow = true; g.add(b); const hl = new TT.Mesh(G1('cdball', () => new TT.SphereGeometry(1, 12, 8)), STD('gcdhl', { color: lin('#ffffff'), roughness: .2 })); hl.scale.setScalar(r * .22); hl.position.set(-r * .45, hgt + r * 1.05, r * .55); g.add(hl); }
      } else { const cane = new TT.Mesh(G1('cdcane', () => { const pts = []; for (let i = 0; i <= 10; i++) pts.push(new TT.Vector3(0, i * .5, 0)); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push(new TT.Vector3(.9 - Math.cos(a) * .9, 5 + Math.sin(a) * .9, 0)); } return new TT.TubeGeometry(new TT.CatmullRomCurve3(pts), 26, .32, 7, false); }), STD('gcdcane', { color: 0xffffff, roughness: .3, map: X.canvasTex('gcdcaneT', 64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#ff3a5a'; for (let i = -64; i < 128; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 8, 0); c.lineTo(i + 8 + 64, 64); c.lineTo(i + 64, 64); c.fill(); } }, 1) })); cane.material.map.repeat.set(10, 1); cane.scale.setScalar(.9 + R() * .4); cane.castShadow = true; g.add(cane); }
      return g;
    }
    if (th === 'snow') {   // a fir under snow: dark tiers, each capped white
      const tk = new TT.Mesh(G1('trk', () => new TT.CylinderGeometry(.45, .7, 4.2, 7)), STD('gtrk', { color: lin('#6b4a2e'), roughness: .9 })); tk.position.y = 1.4; tk.scale.y = .7; tk.castShadow = true; g.add(tk);
      const s0 = .85 + R() * .45;
      for (let i = 0; i < 3; i++) { const y = 3 + i * 2.1, r = (3 - i * .8) * s0;
        const cn = new TT.Mesh(G1('fir', () => new TT.ConeGeometry(1, 1.4, 8)), STD('gfir', { color: lin('#2c5a3a'), roughness: .9, flatShading: true })); cn.position.y = y * s0; cn.scale.set(r, r * 1.2, r); cn.castShadow = true; g.add(cn);
        const sc2 = new TT.Mesh(G1('fircap', () => new TT.ConeGeometry(1, .9, 8)), STD('gfircap', { color: lin('#f6fafc'), roughness: .8, flatShading: true })); sc2.position.y = (y + .45) * s0; sc2.scale.set(r * .72, r * .7, r * .72); g.add(sc2); }
      return g;
    }
    if (th === 'haunt') {   // a dead tree: a black twisted trunk with bare branches
      const m = STD('gdead', { color: lin('#2a2420'), roughness: .9 }), hh = 5 + R() * 2;
      const tk = new TT.Mesh(G1('dtrk', () => new TT.CylinderGeometry(.35, .8, 1, 6).translate(0, .5, 0)), m); tk.scale.y = hh; tk.rotation.z = (R() - .5) * .2; tk.castShadow = true; g.add(tk);
      for (let i = 0; i < 5; i++) { const br = new TT.Mesh(G1('dbr', () => new TT.CylinderGeometry(.08, .22, 1, 4).translate(0, .5, 0)), m); br.scale.y = 1.6 + R() * 2; br.position.y = hh * (.5 + R() * .45); br.rotation.set((R() - .5) * 1.6, R() * 6, .6 + R() * .7); br.castShadow = true; g.add(br); }
      return g;
    }
    if (th === 'reef') {   // kelp: tall swaying fronds in olive and green
      for (let i = 0; i < 4; i++) { const k = new TT.Mesh(G1('kelp', () => { const q = new TT.CylinderGeometry(.18, .3, 1, 5, 6).translate(0, .5, 0); const pa = q.attributes.position; for (let j = 0; j < pa.count; j++) { const y = pa.getY(j); pa.setX(j, pa.getX(j) + Math.sin(y * 6) * .12); } q.computeVertexNormals(); return q; }), STD('gkelp-' + (i & 1), { color: lin(i & 1 ? '#5a7a2a' : '#3f8a4a'), roughness: .8 }));
        k.scale.set(1.4, 6 + R() * 5, 1.4); k.position.set((R() - .5) * 3, 0, (R() - .5) * 3); k.rotation.y = R() * 6; k.castShadow = true; g.add(k); }
      return g;
    }
    if (th === 'jungle') {   // a tall jungle tree: a pale trunk, broad flat crowns in layers, hanging vines
      const hh = 7 + R() * 3;
      const tk = new TT.Mesh(G1('jtrk', () => new TT.CylinderGeometry(.4, .75, 1, 7).translate(0, .5, 0)), STD('gjtrk', { color: lin('#8a7a62'), roughness: .9 })); tk.scale.y = hh; tk.castShadow = true; g.add(tk);
      const cols = ['#2f7a22', '#3b8a2a', '#25661c', '#4f9a2e'];
      for (let i = 0; i < 3; i++) { const b = new TT.Mesh(G1('jcrown', () => new TT.SphereGeometry(1, 8, 4)), STD('gjc-' + i, { color: lin(cols[i]), roughness: .85, flatShading: true }));
        const a = R() * 6.28, r = i ? 1.4 + R() : 0; b.position.set(Math.cos(a) * r, hh + (i ? -1 + R() * 1.4 : .4), Math.sin(a) * r); b.scale.set(3.2 - i * .5, 1.1, 3 - i * .5); b.castShadow = true; g.add(b); }
      for (let i = 0; i < 4; i++) { const v = new TT.Mesh(G1('vine', () => new TT.CylinderGeometry(.06, .06, 1, 4).translate(0, -.5, 0)), STD('gvine', { color: lin('#3f7a2a'), roughness: .9 })); const a = R() * 6.28; v.position.set(Math.cos(a) * 2.2, hh, Math.sin(a) * 2.2); v.scale.y = 2 + R() * 3; g.add(v); }
      return g;
    }
    const tk = new TT.Mesh(G1('trk', () => new TT.CylinderGeometry(.45, .7, 4.2, 7)), STD('gtrk', { color: lin('#6b4a2e'), roughness: .9 })); tk.position.y = 2.1; tk.castShadow = true; g.add(tk);
    const cols = th === 'links' ? ['#5c8a3a', '#4b7a30', '#6f9c44'] : ['#3f9a35', '#5bb33e', '#2f7d2a', '#79c247'];
    const n = 3 + (R() * 2 | 0), s0 = .8 + R() * .5;
    for (let i = 0; i < n; i++) {
      const c = cols[(R() * cols.length) | 0];
      const b = new TT.Mesh(G1('blob', () => new TT.IcosahedronGeometry(2.4, 1)), STD('gblob-' + c, { color: lin(c), roughness: .85, flatShading: true }));
      const a = R() * 6.28, r = i ? 1.3 + R() * .8 : 0; b.position.set(Math.cos(a) * r, 5.6 + (i ? R() * 2.4 - .6 : 1.2), Math.sin(a) * r); b.scale.setScalar((i ? .75 + R() * .3 : 1.05) * s0); b.castShadow = true; g.add(b);
    }
    return g;
  }
  function cactus(R) {
    const TT = T(), g = new TT.Group(), m = STD('gcac', { color: lin('#5f8f3a'), roughness: .7 });
    const body = new TT.Mesh(G1('cac', () => TT.CapsuleGeometry ? new TT.CapsuleGeometry(.9, 7, 4, 10) : new TT.CylinderGeometry(.9, .9, 8, 10)), m); body.position.y = 4.2; body.castShadow = true; g.add(body);
    [[-1, 3.4], [1, 4.6]].forEach(([s, y]) => { if (R() < .25) return; const a = new TT.Mesh(G1('caa', () => TT.CapsuleGeometry ? new TT.CapsuleGeometry(.6, 2.6, 4, 8) : new TT.CylinderGeometry(.6, .6, 3.4, 8)), m); a.position.set(s * 1.9, y + 1.3, 0); a.castShadow = true; g.add(a); const b = new TT.Mesh(G1('cab', () => new TT.CylinderGeometry(.55, .55, 1.6, 8)), m); b.rotation.z = Math.PI / 2; b.position.set(s * 1.2, y, 0); g.add(b); });
    return g;
  }
  function building(R, hmin) {
    const TT = T(), g = new TT.Group(), hgt = hmin + .4 + R() * 3.6, w = 8.2 + R() * 1.2;
    const hue = ['#c9c2b4', '#a9b4c2', '#d6b89a', '#8e9aa6', '#bfa58c', '#e2ddd2'][(R() * 6) | 0];
    const W = SZ(128), tex = X.canvasTex('gbw-' + hue + W, W, W * 2, c => {
      c.fillStyle = hue; c.fillRect(0, 0, W, W * 2); const r = R0(hue.length * 7);
      for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { c.fillStyle = r() < .3 ? '#ffe6a8' : r() < .5 ? '#5d7fa3' : '#3f5670'; c.fillRect(8 + i * (W - 16) / 4 + 3, 10 + j * (W * 2 - 20) / 6 + 6, (W - 16) / 4 - 6, (W * 2 - 20) / 6 - 18); }
    });
    const m = new TT.Mesh(G1('bld', () => new TT.BoxGeometry(1, 1, 1)), [STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbr', { color: lin('#5a5c60'), roughness: .9 }), STD('gbr', { color: lin('#5a5c60'), roughness: .9 }), STD('gbs-' + hue, { map: tex, roughness: .7 }), STD('gbs-' + hue, { map: tex, roughness: .7 })]);
    m.scale.set(w, hgt, w); m.position.y = hgt / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    if (R() < .6) { const ac = new TT.Mesh(G1('bac', () => new TT.BoxGeometry(2.2, 1.2, 2.2)), STD('gbac', { color: lin('#d9dade'), roughness: .5, metalness: .4 })); ac.position.set((R() - .5) * 4, hgt + .6, (R() - .5) * 4); g.add(ac); }
    return g;
  }
  // (2026-12-04 ユーザー：ダウンタウンのビルが見づらい、家の方がスケール感的にいい) a model-village house on its tile: walls with windows and
  // a door, a pitched roof in one of a few tile colours, sometimes a chimney — low enough to see the course past it
  function house(R) {
    const TT = T(), g = new TT.Group(), w = 9.4 + R() * 1.4, d = 7.4 + R() * 1, hw = 4.6 + R() * 1.4, rh = 3.6 + R() * 1;
    const wall = ['#f3ead8', '#e8d6bd', '#dfe6ea', '#f1dfd0', '#e6e0cf', '#d9e2cf'][(R() * 6) | 0], roof = ['#b8483a', '#3f6f9a', '#6b4a35', '#4f7a4a', '#8a5a9a', '#c9772e'][(R() * 6) | 0];
    const W = SZ(128), tex = X.canvasTex('ghw-' + wall + W, W * 2, W, c => {
      c.fillStyle = wall; c.fillRect(0, 0, W * 2, W); c.fillStyle = 'rgba(0,0,0,.06)'; for (let j = 0; j < W; j += 6) c.fillRect(0, j, W * 2, 1);
      for (let i = 0; i < 3; i++) { const x = W * .2 + i * W * .6, y = W * .3; c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 3, W * .3 + 6, W * .32 + 6); c.fillStyle = '#7fa6c4'; c.fillRect(x, y, W * .3, W * .32); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 2, y + 2, W * .1, W * .12); c.fillStyle = '#ffffff'; c.fillRect(x + W * .14, y, 3, W * .32); }
      c.fillStyle = '#8a5a3a'; c.fillRect(W * 1.42, W * .42, W * .22, W * .58); c.fillStyle = '#e0b04a'; c.beginPath(); c.arc(W * 1.6, W * .72, 3, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, W - 6, W * 2, 6);
    });
    const wm = STD('ghw-' + wall, { map: tex, roughness: .85 }), body = new TT.Mesh(G1('hsb', () => new TT.BoxGeometry(1, 1, 1)), wm);
    body.scale.set(w, hw, d); body.position.y = hw / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const rg = G1('hsr', () => { const q = new TT.CylinderGeometry(1, 1, 1, 3, 1); q.rotateZ(Math.PI / 2); q.rotateX(-Math.PI / 2); q.translate(0, .5, 0); return q; });   // a triangular prism, ridge along x, apex up
    const rf = new TT.Mesh(rg, STD('ghr-' + roof, { color: lin(roof), roughness: .6 }));
    rf.scale.set(w + 1.2, rh / 1.5, (d + 1.4) / 1.732); rf.position.y = hw; rf.castShadow = true; g.add(rf);
    if (R() < .55) { const ch = new TT.Mesh(G1('hsc', () => new TT.BoxGeometry(1.2, 2.6, 1.2)), STD('ghc', { color: lin('#8c6e5c'), roughness: .8 })); ch.position.set((R() - .5) * w * .5, hw + rh * .7, d * .18); ch.castShadow = true; g.add(ch); }
    g.rotation.y = R() < .5 ? 0 : Math.PI / 3 * ((R() * 3) | 0);
    return g;
  }
  // (2026-12-04 ユーザー：コースの建物がごちゃごちゃ) a city block that fills its hex: one prism of pale stone with even rows of windows,
  // a coloured shop front at the street, and a roof garden or plant on top — all blocks alike, so a street of them reads as one
  function cityBlock(R, hb) {
    const TT = T(), g = new TT.Group(), wall = ['#f2efe8', '#e8e4da', '#e1e5e8'][(R() * 3) | 0], acc = ['#4a9a94', '#c9765a', '#3e5a7a', '#8a9a5b'][(R() * 4) | 0], h = hb + (R() < .3 ? 2.4 : 0);
    const W = SZ(256), tex = X.canvasTex('gcb-' + wall + W, W * 3, W, c => {
      c.fillStyle = wall; c.fillRect(0, 0, W * 3, W);
      const cols = 12, rows = 4, cw = W * 3 / cols, rh = W / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = i * cw + cw * .2, y = j * rh + rh * .22; c.fillStyle = '#9fb8c8'; c.fillRect(x, y, cw * .6, rh * .5); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, y, cw * .6, rh * .12); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y + rh * .5, cw * .6, rh * .05); }
    }, 1);
    const body = new TT.Mesh(G1('cbB', () => { const q = new TT.CylinderGeometry(1, 1, 1, 6, 1); q.rotateY(Math.PI / 2); q.translate(0, .5, 0); return q; }), STD('gcbW-' + wall, { map: tex, roughness: .8 }));
    body.scale.set(6.1, h, 6.1); body.castShadow = body.receiveShadow = true; g.add(body);
    const shop = new TT.Mesh(G1('cbS', () => { const q = new TT.CylinderGeometry(1, 1, 1, 6, 1); q.rotateY(Math.PI / 2); q.translate(0, .5, 0); return q; }), STD('gcbA-' + acc, { color: lin(acc), roughness: .6 }));
    shop.scale.set(6.2, 1.7, 6.2); g.add(shop);
    const cap = new TT.Mesh(G1('cbC', () => { const q = new TT.CylinderGeometry(1, 1, 1, 6, 1); q.rotateY(Math.PI / 2); q.translate(0, .5, 0); return q; }), STD('gcbCap', { color: lin('#cfcac0'), roughness: .9 }));
    cap.scale.set(6.3, .45, 6.3); cap.position.y = h; g.add(cap);
    if (R() < .6) { const gd = new TT.Mesh(G1('cbG', () => { const q = new TT.CylinderGeometry(1, 1, 1, 6, 1); q.rotateY(Math.PI / 2); q.translate(0, .5, 0); return q; }), STD('gcbGd', { color: lin('#6fae4a'), roughness: 1 })); gd.scale.set(4.2, .5, 4.2); gd.position.y = h + .45; g.add(gd);
      for (let k = 0; k < 3; k++) { const b = new TT.Mesh(G1('cbT', () => new TT.IcosahedronGeometry(1, 1)), STD('gcbTr', { color: lin(['#4f9a38', '#5fae3f', '#3f8a30'][k]), roughness: .85, flatShading: true })); const a = k * 2.1 + R(); b.position.set(Math.cos(a) * 2, h + 1.4, Math.sin(a) * 2); b.scale.setScalar(.9 + R() * .5); b.castShadow = true; g.add(b); } }
    else { const ac = new TT.Mesh(G1('bac', () => new TT.BoxGeometry(2.2, 1.2, 2.2)), STD('gbac', { color: lin('#d9dade'), roughness: .5, metalness: .4 })); ac.position.set((R() - .5) * 3, h + 1, (R() - .5) * 3); g.add(ac); }
    return g;
  }
  // a few shapes merged into one geometry (cacti): [geometry, matrix] pairs → one non-indexed geometry with normals
  function mergeG(parts) {
    const TT = T(), P2 = [], N2 = [];
    parts.forEach(([q, m]) => { const n = q.index ? q.toNonIndexed() : q; n.applyMatrix4(m); n.computeVertexNormals(); P2.push(...n.attributes.position.array); N2.push(...n.attributes.normal.array); });
    const g2 = new TT.BufferGeometry(); g2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); g2.setAttribute('normal', new TT.Float32BufferAttribute(N2, 3)); return g2;
  }
  function machine(R) {
    const TT = T(), g = new TT.Group(), hgt = 7.6 + R() * 2.2;
    const body = new TT.Mesh(G1('mch', () => new TT.BoxGeometry(9, 1, 9)), STD('gmch', { color: lin(['#5c6873', '#6d5a3c', '#3f5f73'][(R() * 3) | 0]), roughness: .5, metalness: .5 }));
    body.scale.y = hgt; body.position.y = hgt / 2; body.castShadow = true; g.add(body);
    const W = SZ(128), stripe = X.canvasTex('ghz' + W, W, W / 4, c => { for (let i = -2; i < 10; i++) { c.fillStyle = i & 1 ? '#1b1b1b' : '#ffc20e'; c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo((i + 1) * W / 8, 0); c.lineTo((i + 2) * W / 8, W / 4); c.lineTo((i + 1) * W / 8, W / 4); c.fill(); } });
    const band = new TT.Mesh(G1('mband', () => new TT.BoxGeometry(9.1, 1.2, 9.1)), STD('gmband', { map: stripe, roughness: .6 })); band.position.y = 1.4; g.add(band);
    const pipe = new TT.Mesh(G1('mpipe', () => new TT.CylinderGeometry(.7, .7, 3.2, 12)), STD('gmpipe', { color: lin('#c0c6cc'), roughness: .3, metalness: .8 })); pipe.position.set(2.5, hgt + 1.6, -2); pipe.castShadow = true; g.add(pipe);
    const lamp = new TT.Mesh(G1('mlamp', () => new TT.SphereGeometry(.7, 12, 8)), STD('gmlamp', { color: lin('#ff4b2b'), emissive: lin('#ff3010'), emissiveIntensity: .9 })); lamp.position.set(-2.8, hgt + .7, 2.8); g.add(lamp);
    return g;
  }
  // the haunted manor's crypt: dark stone, a pitched roof, a cross-less finial, a faint light in the door
  function crypt(R) {
    const TT = T(), g = new TT.Group(), st = STD('gcrypt', { color: lin('#5a5662'), roughness: .9 }), hh = 5.5 + R() * 2;
    const body = new TT.Mesh(G1('cryb', () => new TT.BoxGeometry(7.5, 1, 7.5).translate(0, .5, 0)), st); body.scale.y = hh; body.castShadow = true; g.add(body);
    const roof = new TT.Mesh(G1('cryr', () => new TT.ConeGeometry(6, 4, 4).rotateY(Math.PI / 4).translate(0, 2, 0)), STD('gcryr', { color: lin('#2e2a36'), roughness: .8, flatShading: true })); roof.position.y = hh; roof.castShadow = true; g.add(roof);
    const dr = new TT.Mesh(G1('cryd', () => new TT.PlaneGeometry(2.2, 3.4)), new TT.MeshBasicMaterial({ color: lin('#b48aff') })); dr.position.set(0, 1.7, 3.76); dr.rotation.y = 0; g.add(dr);
    const sp = new TT.Mesh(G1('crys', () => new TT.OctahedronGeometry(.6, 0)), STD('gcryr', {})); sp.position.y = hh + 4.4; g.add(sp);
    g.rotation.y = (R() * 6 | 0) * Math.PI / 3; return g;
  }
  // (2026-12-05) the giant's table: sugar cubes stacked, or a teacup on its saucer
  function sugarStack(R) {
    const TT = T(), g = new TT.Group(), su = STD('ggisug', { color: lin('#fdfaf2'), roughness: .95 });
    if (R() < .6) { const S = 2.5; let n = 0; for (let ly = 0; ly < 3; ly++) for (const [x, z] of ly === 0 ? [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]] : ly === 1 ? [[-.4, -.9], [.9, .6], [-1.2, 1.2]].slice(0, 2 + (R() * 2 | 0)) : [[.1, 0]]) { const m = new TT.Mesh(G1('gicube', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), n++ % 4 === 3 ? STD('ggisugb', { color: lin('#d9b98a'), roughness: .95 }) : su); m.scale.setScalar(S); m.position.set(x + (R() - .5) * .3, ly * S, z + (R() - .5) * .3); m.rotation.y = (R() - .5) * .5; m.castShadow = true; g.add(m); } }
    else { const ch = STD('ggichina', { color: lin('#fbf8f2'), roughness: .25, side: TT.DoubleSide }), rim = STD('ggirim', { color: lin(['#3a6ac8', '#e2574c', '#d8a020'][(R() * 3) | 0]), roughness: .3 });
      const sa = new TT.Mesh(G1('gisaucer', () => new TT.CylinderGeometry(1, .6, .12, 20).translate(0, .06, 0)), ch); sa.scale.set(3.6, 3, 3.6); sa.castShadow = true; g.add(sa);
      const cup = new TT.Mesh(G1('gicup', () => new TT.CylinderGeometry(1, .62, 1, 20, 1, true).translate(0, .5, 0)), ch); cup.scale.set(2.5, 3.6, 2.5); cup.position.y = .36; cup.castShadow = true; g.add(cup);
      const bd = new TT.Mesh(G1('giband', () => new TT.CylinderGeometry(1.01, .97, .1, 20, 1, true).translate(0, .05, 0)), rim); bd.scale.set(2.5, 3.6, 2.5); bd.position.y = 3.5; g.add(bd);
      const tea = new TT.Mesh(G1('gitea', () => new TT.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), STD('ggitea', { color: lin('#8a4a1c'), roughness: .15 })); tea.scale.setScalar(2.3); tea.position.y = 3.5; g.add(tea);
      const hd = new TT.Mesh(G1('gihandle', () => new TT.TorusGeometry(1, .22, 6, 12, Math.PI).rotateZ(-Math.PI / 2)), ch); hd.scale.setScalar(1.1); hd.position.set(2.3, 2.1, 0); g.add(hd); g.rotation.y = R() * 6; }
    return g;
  }
  // (2026-12-05) the crystal cave's blocks: stalagmites — a tall one and its lesser neighbours, wet rock, a vein of light up the side
  function stalagmite(R) {   // (2026-12-07) a geode split open: a pale shell of rock in two halves, amber crystal bursting from the gap, a ring of its light on the floor — the dark cones this replaces were lost against the dark floor
    const TT = T(), g = new TT.Group(), rock = STD('gcrrock2', { color: lin('#9aa2c8'), roughness: .8, flatShading: true }), inner = STD('gcrin', { color: lin('#3a2c50'), roughness: .6, flatShading: true }), gem = glassM('gcrgem2g', '#ffb02a', 1.0), gem2 = glassM('gcrgem2b', '#ffe08a', 1.1);   // (2026-12-10) amber glass, lit from within
    const ico = G1('crbase', () => new TT.IcosahedronGeometry(1, 0)), pr = G1('crgem', () => { const q = new TT.CylinderGeometry(.62, 1, 1, 6, 1, false).translate(0, .5, 0); q.clearGroups(); const ix = q.index.array, n = ix.length - 6 * 3; q.setIndex(Array.from(ix).slice(0, n)); return q; });   // (2026-12-10) the top face only: the foot under the floor showed through the glass
    for (const sg of [-1, 1]) { const m = new TT.Mesh(ico, rock); m.scale.set(1.7, 2.9 + R() * .6, 2.5); m.position.set(sg * 1.75, 2.2, 0); m.rotation.set(R() * .4, R() * 6, sg * -.32); m.castShadow = true; g.add(m); }
    const fl = new TT.Mesh(ico, inner); fl.scale.set(2.6, 1.0, 2.2); fl.position.y = .5; g.add(fl);
    const n = 5 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const hh = (i ? 3.2 : 6.6) + R() * 2.4, r = (i ? .5 : .85) + R() * .3, a = R() * 6.283, d = i ? .5 + R() * .7 : 0, m = new TT.Mesh(pr, i % 3 === 1 ? gem2 : gem); m.scale.set(r, hh, r); m.position.set(Math.cos(a) * d * .7, .8, Math.sin(a) * d * 1.5); m.rotation.set((R() - .5) * (i ? .7 : .15), R() * 6, (R() - .5) * (i ? .5 : .15)); g.add(m); }
    const ring = new TT.Mesh(G1('crring', () => new TT.RingGeometry(.86, 1, 24).rotateX(-Math.PI / 2)), STD('gcrring', { color: lin('#ffb43a'), emissive: lin('#ffb43a'), emissiveIntensity: 1.2, transparent: true, opacity: .75, depthWrite: false })); ring.scale.setScalar(3.9); ring.position.y = .08; g.add(ring);
    g.rotation.y = R() * 6; return g;
  }
  // (2026-12-05) the clock tower's blocks: part of the works — wheels of brass and bronze on one arbor, a drum, a small dial
  function gearStack(R) {
    const TT = T(), g = new TT.Group(), cy = n => G1('cgcy' + n, () => new TT.CylinderGeometry(1, 1, 1, n).translate(0, .5, 0)), M2 = (c, m) => STD('gcgm' + c, { color: lin(c), roughness: .35, metalness: m == null ? .55 : m });
    const add = (r, h, y, c, n) => { const m = new TT.Mesh(cy(n || 14), M2(c)); m.scale.set(r, h, r); m.position.y = y; m.castShadow = true; g.add(m); return m; };
    add(3.6, .5, 0, '#4a3420', 6); add(.5, 7, .4, '#3a2a1a'); let y = .9; const n = 3 + (R() * 2 | 0); for (let i = 0; i < n; i++) { const r = 1.6 + R() * 1.8, c = ['#d9a62a', '#b8762a', '#c9c2a8', '#8a5a2a'][(R() * 4) | 0]; add(r, .55, y, c, 12 + ((R() * 3 | 0) * 4)); add(r * .5, .2, y + .55, '#6a4a22'); y += 1.1 + R() * .7; if (y > 6.4) break; }
    add(1.2, 1.0, Math.min(y, 6.2), '#f2ead8', 16).material = STD('gcgface', { color: lin('#f6efdc'), roughness: .5 }); add(1.35, .16, Math.min(y, 6.2) + 1.0, '#d9a62a', 16);
    g.rotation.y = R() * 6; return g;
  }
  // (2026-12-05) the land of sweets' blocks: a cake in two tiers under cream with a cherry, or a stack of macarons
  function cakeBlock(R) {
    const TT = T(), g = new TT.Group(), cy = () => G1('cdcyl', () => new TT.CylinderGeometry(1, 1, 1, 18).translate(0, .5, 0)), M2 = (c, r) => STD('gcdm' + c, { color: lin(c), roughness: r == null ? .6 : r });
    const add = (r, h, y, c, ro) => { const m = new TT.Mesh(cy(), M2(c, ro)); m.scale.set(r, h, r); m.position.y = y; m.castShadow = true; g.add(m); return m; };
    if (R() < .6) { const sp = ['#f2c98a', '#8a4a2a', '#ffd0e2'][(R() * 3) | 0], cr = ['#ffffff', '#ffe0ec', '#fff2a8'][(R() * 3) | 0]; add(3.5, 3.2, 0, sp); add(3.65, .6, 3.0, cr, .35); add(2.4, 2.4, 3.6, sp); add(2.55, .55, 5.8, cr, .35);
      for (let k = 0; k < 8; k++) { const a = k * .785, b = new TT.Mesh(G1('cdball', () => new TT.SphereGeometry(1, 12, 8)), M2(cr, .35)); b.scale.setScalar(.55); b.position.set(Math.cos(a) * 3.1, 3.7, Math.sin(a) * 3.1); g.add(b); }
      const ch = new TT.Mesh(G1('cdball', () => new TT.SphereGeometry(1, 12, 8)), M2('#e8203a', .2)); ch.scale.setScalar(.8); ch.position.y = 6.9; ch.castShadow = true; g.add(ch); }
    else { const C = ['#ff9ab8', '#b8e6a0', '#ffe08a', '#c9a8ff', '#9ad8f0']; let y = 0; for (let i = 0; i < 3; i++) { const c = C[(R() * 5) | 0], r = 3.3 - i * .5; add(r, .95, y, c, .5); add(r * .93, .4, y + .95, '#fff6e6', .5); add(r, .95, y + 1.35, c, .5); y += 2.35; } }
    g.rotation.y = R() * 6; return g;
  }
  // the toy box's blocks: a stack of wooden letter blocks in bright colours
  function toyBlocks(R) {
    const TT = T(), g = new TT.Group(), cols = ['#ff5a5a', '#ffc61a', '#3fb6e8', '#6fcf5a', '#b46bff', '#ff8a2a'];
    let y = 0; const n = 1 + (R() * 2 | 0);
    const LET = ['A', 'B', 'C', '1', '2', '★'];
    const blockMat = (cc, ch) => STD('gtblk2-' + cc + ch, { color: 0xffffff, roughness: .55, map: X.canvasTex('gtblkT-' + cc + ch, 128, 128, c => { c.fillStyle = cc; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(0, 0, 128, 9); c.fillRect(0, 119, 128, 9); c.fillRect(0, 0, 9, 128); c.fillRect(119, 0, 9, 128); c.fillStyle = '#fff'; c.font = '900 84px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 64, 70); }, 1) });
    for (let i = 0; i < n; i++) { const sz = 5.6 - i * 1.2, b = new TT.Mesh(G1('tblk', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), blockMat(cols[(i * 2 + (R() * 6 | 0)) % 6], LET[(R() * 6) | 0])); b.scale.set(sz, sz * .95, sz); b.position.y = y; b.rotation.y = (R() - .5) * .5; b.castShadow = true; g.add(b); y += sz * .95; }
    return g;
  }
  function dome(R) {
    const TT = T(), g = new TT.Group();
    const ring = new TT.Mesh(G1('dr', () => new TT.CylinderGeometry(5.2, 5.6, 2.2, 32)), STD('gdr', { color: lin('#d8d8dc'), roughness: .45, metalness: .5 })); ring.position.y = 1.1; ring.castShadow = true; g.add(ring);
    const glass = new TT.Mesh(G1('dg', () => new TT.SphereGeometry(5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)), mat('gdg', () => new (T().MeshStandardMaterial)({ color: lin('#9fd8ff'), roughness: .08, metalness: .1, transparent: true, opacity: .42, emissive: lin('#2a6fb0'), emissiveIntensity: .25 })));
    glass.position.y = 2.2; glass.scale.y = 1.15; g.add(glass);
    const core = new TT.Mesh(G1('dc', () => new TT.CylinderGeometry(1.2, 1.6, 4, 12)), STD('gdc', { color: lin('#f2f2f2'), emissive: lin('#8ff0ff'), emissiveIntensity: .5 })); core.position.y = 4; g.add(core);
    return g;
  }

  /* ---------- the ball, the items ---------- */
  const BALLC = ['#ffffff', '#ffcf2e', '#ff6f91', '#4fd1ff'];
  function ball(p) {
    const TT = T(), Eg = E();
    const W = SZ(256), dimples = X.canvasTex('gbd' + W, W, W / 2, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, W / 2); const n = 28; for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) { const x = (i + (j & 1) * .5) * W / n, y = (j + .5) * W / n; const g = c.createRadialGradient(x, y, 0, x, y, W / n * .45); g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, W / n * .45, 0, 7); c.fill(); } });
    const m = new TT.Mesh(G1('ball', () => new TT.SphereGeometry(Eg.BR, 24, 16)), STD('gball-' + p, { color: lin(BALLC[p % 4]), map: dimples, roughness: .32, emissive: lin(BALLC[p % 4]), emissiveIntensity: .06 }));
    m.castShadow = true;
    const g = new TT.Group(); m.position.y = Eg.BR; g.add(m); g.userData.mesh = m;
    return g;
  }
  const SKC = { power: '#ff5a3c', spin: '#3cb4ff', calm: '#7fe0c0', magnet: '#c64bff', ghost: '#cfd6ff', float: '#2fd1ff', guide: '#ffd23f' };
  const SKL = { power: 'P', spin: 'S', calm: 'W', magnet: 'M', ghost: 'G', float: 'F', guide: 'V' };
  function item(kind) {
    const TT = T(), g = new TT.Group(), c = SKC[kind] || '#ffffff';
    const orb = new TT.Mesh(G1('orb', () => new TT.IcosahedronGeometry(1.5, 2)), STD('gorb-' + kind, { color: lin(c), emissive: lin(c), emissiveIntensity: .55, roughness: .15, metalness: .1, transparent: true, opacity: .9 }));
    orb.position.y = 3; orb.castShadow = true; g.add(orb);
    const ring = new TT.Mesh(G1('orr', () => new TT.TorusGeometry(2.1, .14, 6, 36)), STD('gorr', { color: lin('#ffffff'), emissive: lin('#ffffff'), emissiveIntensity: .7 })); ring.position.y = 3; ring.rotation.x = 1.2; g.add(ring);
    const pad = new TT.Mesh(G1('orp', () => { const q = new TT.CircleGeometry(2.2, 28); q.rotateX(-Math.PI / 2); return q; }), mat('gorp-' + kind, () => new (T().MeshBasicMaterial)({ color: lin(c), transparent: true, opacity: .35, depthWrite: false }))); pad.position.y = .07; g.add(pad);
    // (2026-12-08 ユーザー：パワーなら P のように頭文字をアイテムに付けて直感的に) the capsule wears its initial: a round badge over it that always
    // faces the lens — P·S·W·M·G·F·V (Power, Spin, Wind — 無風, Magnet, Ghost, Float, Vision), white on the capsule's own colour
    if (TT.Sprite && TT.SpriteMaterial && SKL[kind]) {
      const tex = X.canvasTex('gorl-' + kind, 128, 128, x => { x.clearRect(0, 0, 128, 128); x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fillStyle = c; x.fill();
        x.font = '900 84px "Arial Black", "Hiragino Sans", "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = 'rgba(20,26,48,.85)'; x.strokeText(SKL[kind], 64, 70); x.fillStyle = '#ffffff'; x.fillText(SKL[kind], 64, 70); });
      const sp = new TT.Sprite(mat('gorl-' + kind, () => new TT.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); sp.scale.set(3.3, 3.3, 1); sp.position.y = 6.6; sp.renderOrder = 5; g.add(sp); g.userData.badge = sp;
    }
    g.userData.orb = orb; g.userData.ring = ring;
    return g;
  }

  /* ---------- the course scenery (the golf's own place instead of the room) ---------- */
  // a sky dome, the ground the tiles stand on, a horizon: built round the board (world units), the game shows / hides it
  /* ---------- the course's surroundings (2026-12-04 ユーザー：コースの周辺を実際の景色のように、ポリゴン可) ----------
     A real landscape around the table-top course, at the course's own scale (a tree ≈ the board's trees): rolling ground built as one
     polar mesh (flat under the board, rising away from it), coloured per vertex (mown fairways with stripes, rough, sand, strata, regolith),
     with the far distance fading into the sky's haze; and the things that make each place: other holes with their greens and flags,
     woods of pines and broadleaves, dunes and the sea with a lighthouse, mesas and scrub, streets of houses, a works yard with tanks and
     chimneys, craters and a lunar base. Instanced meshes throughout (one draw per kind). */
  function vnoise(seed) {
    const hs = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    return (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = sm(x - i), fz = sm(z - j), a = hs(i, j), b = hs(i + 1, j), c = hs(i, j + 1), d = hs(i + 1, j + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; };
  }
  const fbm = (n, x, z, oc) => { let s = 0, a = .5, f = 1, t = 0; for (let i = 0; i < (oc || 4); i++) { s += a * n(x * f, z * f); t += a; a *= .5; f *= 2.03; } return s / t; };
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function scenery(th, K, w, d, ex) {
    if (X.golfScene && X.golfScene.has(th)) return X.golfScene.build(th, K, w, d, ex); if (X.golfScene) X.golfScene.rest();   // (2026-12-05: the lands made anew, one by one — atlas/models/golf-scene.js)
    const TT = T(), P = THEME[th] || THEME.hills, g = new TT.Group(), lo = LO();
    const u = K / .05;   // (the course's scale: sizes below are for K = .05 — a board tree ≈ .4 high)
    const W = SZ(512), sky = X.canvasTex('gsky2-' + th, 8, W, (c) => { const gr = c.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, P.sky[0]); gr.addColorStop(.62, P.sky[1]); gr.addColorStop(1, P.sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 8, W); });
    const dome = new TT.Mesh(new TT.SphereGeometry(320, 20, 8, 0, Math.PI * 2, 0, Math.PI / 1.9), new TT.MeshBasicMaterial({ map: sky, side: TT.BackSide, depthWrite: false, fog: false }));
    dome.renderOrder = -5; g.add(dome);
    if (th === 'moon') {   // stars and the Earth
      const n = 900, p = new Float32Array(n * 3), R = R0(5); for (let i = 0; i < n; i++) { const a = R() * 6.28, b = R() * 1.2 + .15, r = 300; p[i * 3] = Math.cos(a) * Math.cos(b) * r; p[i * 3 + 1] = Math.sin(b) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; }
      const sg = new TT.BufferGeometry(); sg.setAttribute('position', new TT.BufferAttribute(p, 3)); g.add(new TT.Points(sg, new TT.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
      const et = X.canvasTex('gearth', 256, 256, c => { const gr = c.createRadialGradient(100, 100, 10, 128, 128, 120); gr.addColorStop(0, '#9fd3ff'); gr.addColorStop(.7, '#2f6fc0'); gr.addColorStop(1, '#0b2a5a'); c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.fillStyle = 'rgba(90,170,80,.85)'; [[90, 110, 30], [150, 90, 22], [140, 160, 28]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r, r * .6, .5, 0, 7); c.fill(); }); c.fillStyle = 'rgba(255,255,255,.55)'; [[70, 80], [170, 140], [120, 190]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 34, 7, -.3, 0, 7); c.fill(); }); });
      const earth = new TT.Mesh(new TT.CircleGeometry(22, 48), new TT.MeshBasicMaterial({ map: et, transparent: true, fog: false })); earth.position.set(-120, 150, -220); earth.lookAt(0, 0, 0); g.add(earth);
    }
    const HW = ex && ex.hw || w / 2, HD = ex && ex.hd || d / 2, rIn = Math.hypot(w, d) / 2 + 1.2 * u, R = R0(th.length * 31 + 7), N1 = vnoise(th.length * 7 + 1), N2 = vnoise(th.length * 7 + 2), N3 = vnoise(th.length * 7 + 3);
    const C = s => lin(s), haze = C(P.sky[1]);
    // the landscape's features (world units)
    const fair = [], craters = [], mesas = [];
    if (th === 'hills' || th === 'links') for (let k = 0; k < 7; k++) {   // other holes: a curving fairway each, a green at its end
      const a0 = k / 7 * 6.283 + R() * .5, r0 = rIn + (k < 4 ? 3.5 : 10) * u + R() * (k < 4 ? 10 : 26) * u, len = (30 + R() * 30) * u, ta = a0 + (R() < .5 ? 1 : -1) * (1.1 + R() * .5), bend = (R() - .5) * 24 * u;
      const p0 = [Math.cos(a0) * r0, Math.sin(a0) * r0], p2 = [p0[0] + Math.cos(ta) * len, p0[1] + Math.sin(ta) * len], p1 = [(p0[0] + p2[0]) / 2 - Math.sin(ta) * bend, (p0[1] + p2[1]) / 2 + Math.cos(ta) * bend];
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; pts.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); }
      if (pts.some(p => Math.hypot(p[0], p[1]) < rIn + 3 * u)) continue;
      fair.push({ pts, wd: (2.2 + R() * .8) * u, gr: p2, ang: ta });
    }
    if (th === 'moon') for (let k = 0; k < 18; k++) { const a = R() * 6.283, r = rIn + 2 * u + R() * 26 * u; craters.push([Math.cos(a) * r, Math.sin(a) * r, (1.4 + R() * 3.2) * u]); }
    if (th === 'moon') for (let k = 0; k < 60; k++) { const a = R() * 6.283, r = rIn + 4 * u + Math.pow(R(), .7) * 260; craters.push([Math.cos(a) * r, Math.sin(a) * r, (2 + Math.pow(R(), 2.5) * 30) * (r < 60 ? u : 1)]); }
    if (th === 'canyon') for (let k = 0; k < 18; k++) { const a = R() * 6.283, r = (k < 7 ? 30 : 80) + R() * (k < 7 ? 35 : 160); if (Math.abs(Math.cos(a) * r) < HW + 8 && Math.abs(Math.sin(a) * r) < HD + 14) continue; mesas.push([Math.cos(a) * r, Math.sin(a) * r, (k < 7 ? 5 : 9) + R() * (k < 7 ? 7 : 16), (k < 7 ? 9 : 12) + R() * (k < 7 ? 12 : 24)]); }
    // (2026-12-04 ユーザー：全コース90点に) shared features: the city park's winding paths (loops round the course, spokes out), the desert's dry wash
    const paths = [], wash = [];
    const loop = (r0, amp, k, ph, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, r = r0 + Math.sin(a * k + ph) * amp + Math.sin(a * (k + 2) + ph * 2) * amp * .4; pts.push([Math.cos(a) * r * (1 + HW / (rIn * 3)), Math.sin(a) * r]); } return pts; };
    if (th === 'city') { paths.push(loop(rIn + 2.6 * u, .8 * u, 3, R() * 6, 90), loop(rIn + 9 * u, 1.6 * u, 4, R() * 6, 110));
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + R() * .3, pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, r = rIn + 2.6 * u + t * 30 * u, b = a + Math.sin(t * 3 + k) * .18; pts.push([Math.cos(b) * r, Math.sin(b) * r]); } paths.push(pts); } }
    if (th === 'canyon') { const a0 = R() * 6.283, sd = R() < .5 ? -1 : 1; for (let i = 0; i <= 60; i++) { const t = i / 60 * 2 - 1, x = sd * (HW + 9 * u) + Math.sin(t * 4 + a0) * 4 * u + t * t * 30 * sd, z = t * 160; wash.push([x, z]); } }
    const segD = (x, z, pts) => { let best = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d2 = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d2 < best) best = d2; } return best; };
    const pathD = (x, z) => { let b = 1e9; for (const p2 of paths) b = Math.min(b, segD(x, z, p2)); return b; };
    const VX = -60, VZ = -190;   // (the volcano's cone, beyond the far end of the course)
    const fairAt = (x, z) => { let best = 1e9, F = null; for (const f of fair) for (let i = 0; i < f.pts.length; i++) { const dd = Math.hypot(x - f.pts[i][0], z - f.pts[i][1]); if (dd < best) { best = dd; F = f; } } return F ? { k: sstep(F.wd + .8 * u, F.wd, best), f: F, gd: Math.hypot(x - F.gr[0], z - F.gr[1]) } : { k: 0, gd: 1e9 }; };
    // (2026-12-04 ユーザー：ゴルフの景色は山の中よりリゾート地) the green course lies on a tropical coast: the sea on one side, a rocky shore
    const seaOf = (x, z) => th === 'links' ? sstep(40, 110, -x * .75 - z * .66) : th === 'hills' ? sstep(24, 52, x * .62 - z * .78 + (fbm(N3, x / 25, z / 25, 3) - .5) * 40) : 0;
    function height(x, z) {
      const r = Math.hypot(x, z), e = sstep(rIn, rIn + (th === 'city' || th === 'factory' ? 1 : th === 'moon' ? 3 * u : 14 * u), r);
      if (th === 'city' || th === 'factory') return e * (sstep(190, 300, r) * 18 * fbm(N1, x / 60, z / 60, 3));
      if (th === 'hills') { const fa = fairAt(x, z), sa = seaOf(x, z); return e * (((fbm(N1, x / (22 * u), z / (22 * u)) - .35) * 4 * u * (1 - .7 * fa.k) + sstep(140, 300, r) * (fbm(N2, x / 70, z / 70) * 38 - 4)) * (1 - sa) - sa * 4 * u); }
      if (th === 'links') { const s = seaOf(x, z); return e * ((fbm(N1, x / (9 * u), z / (9 * u)) * 3.2 - 1) * u * (1 - .8 * fairAt(x, z).k) * (1 - s) - s * 4 + sstep(160, 300, r) * (1 - s) * fbm(N2, x / 60, z / 60) * 30); }
      if (th === 'canyon') { const h = (fbm(N1, x / 30, z / 30, 3) - .4) * 2.2 * u - (wash.length ? sstep(3 * u, .8 * u, segD(x, z, wash)) * .9 * u : 0); return e * h + sstep(170, 300, r) * fbm(N2, x / 90, z / 90, 2) * 26; }
      if (th === 'snow') return e * ((fbm(N1, x / (18 * u), z / (18 * u)) - .35) * 3.2 * u) + sstep(110, 290, r) * Math.pow(fbm(N2, x / 55, z / 55, 4), 1.6) * 120;
      if (th === 'jungle') return e * ((fbm(N1, x / (14 * u), z / (14 * u)) - .35) * 3 * u) + sstep(130, 300, r) * fbm(N2, x / 60, z / 60, 3) * 50;
      if (th === 'haunt') return e * ((fbm(N1, x / (16 * u), z / (16 * u)) - .4) * 2.4 * u) + sstep(140, 300, r) * fbm(N2, x / 60, z / 60, 3) * 40;
      if (th === 'reef') return e * ((fbm(N1, x / (12 * u), z / (12 * u)) - .4) * 2.4 * u) + sstep(120, 300, r) * fbm(N2, x / 50, z / 50, 3) * 45;
      if (th === 'sky') return -200;   // (no ground: a sea of cloud far below)
      if (th === 'toy') return 0;
      if (th === 'volcano') { const vd = Math.hypot(x - VX, z - VZ), cone = Math.max(0, 1 - vd / 140) * 95 - sstep(18, 8, vd) * 30; return e * ((fbm(N1, x / (20 * u), z / (20 * u)) - .4) * 2.6 * u) + cone + sstep(170, 300, r) * fbm(N2, x / 70, z / 70, 3) * 30; }
      // moon: regolith and craters
      let h = (fbm(N1, x / 24, z / 24) - .45) * 3 * u; for (const [cx, cz, cr] of craters) { const dd = Math.hypot(x - cx, z - cz) / cr; if (dd < 1.4) h += dd < 1 ? -cr * .22 * (1 - dd * dd) + cr * .1 * sstep(.6, 1, dd) : cr * .1 * (1 - sstep(1, 1.4, dd)); }
      return e * h + sstep(200, 300, r) * fbm(N2, x / 60, z / 60) * 30;
    }
    // vertex colours
    const cA = C(P.ground), cB = C(P.ground).multiplyScalar(.82), tmp = new TT.Color();
    const COL = {
      hills: { rough: C('#4f9a3a'), rough2: C('#3f8a32'), fair: C('#66b844'), fair2: C('#5cab3d'), green: C('#93dc6a'), sand: C('#efe3bf'), far: C('#4f8f48') },
      links: { rough: C('#b9a96c'), rough2: C('#9d9a55'), fair: C('#9cc25a'), fair2: C('#8db24e'), green: C('#a6d468'), sand: C('#e9dcae'), far: C('#a99d6a') },
    }[th];
    const t2 = new TT.Color();
    function color(x, z, y, out) {
      const r = Math.hypot(x, z);
      if (COL) {
        const fa = fairAt(x, z), nn = fbm(N3, x / (6 * u), z / (6 * u), 2);
        out.copy(COL.rough).lerp(COL.rough2, sstep(.35, .65, nn));
        // the first cut round the course: a band of mown turf in stripes, as round a real green (the course looks set into a golf course)
        const ap = sstep(1.1 * u, .5 * u, Math.max(Math.abs(x) - HW, Math.abs(z) - HD)); if (ap > 0) { const st = Math.floor(x / (.9 * u)) & 1; t2.copy(st ? COL.fair : COL.fair2); out.lerp(t2, ap * .85); }
        if (th === 'hills') { const s = seaOf(x, z); if (s > .02) out.lerp(C('#6f6a5e'), sstep(.02, .25, s)); }   // (the rocky shore)
        if (th === 'links') { const s = seaOf(x, z); if (y < .4 * u && s > .05) out.copy(COL.sand); out.lerp(C('#c9b98a'), sstep(1.4 * u, 3 * u, y) * .5);
          out.lerp(C('#e6d6a2'), sstep(.6, .78, fbm(N1, x / (4 * u), z / (4 * u), 2)) * .8);   // (sand blown open on the dune crests)
          out.lerp(C('#7f9a46'), sstep(.55, .75, fbm(N2, x / (6 * u), z / (6 * u), 2)) * .55); }   // (greener hollows)
        if (fa.k > 0) { const st = Math.floor((x * Math.cos(fa.f.ang) + z * Math.sin(fa.f.ang)) / (1.4 * u)) & 1; t2.copy(st ? COL.fair : COL.fair2); out.lerp(t2, fa.k); }
        if (fa.gd < 2.6 * u) out.lerp(COL.green, sstep(2.6 * u, 2.2 * u, fa.gd));
        out.lerp(COL.far, sstep(120, 220, r) * .6);
      } else if (th === 'canyon') {
        const band = Math.floor(y / 2.6 + fbm(N3, x / 40, z / 40) * 2) & 3; out.set(['#c9673a', '#b5562f', '#d98a52', '#a94a2a'][band]); if (y < 1.2) out.lerp(C('#d9a36a'), .6 * (1 - y / 1.2)); out.lerp(C('#e2b07a'), fbm(N1, x / 5, z / 5, 2) * .25);
        out.lerp(C('#a9542f'), sstep(.55, .75, fbm(N2, x / (5 * u), z / (5 * u), 2)) * .5);   // (red dirt patches)
        if (wash.length) { const dw = segD(x, z, wash); out.lerp(C('#ecd2a4'), sstep(3.2 * u, 1.2 * u, dw) * .85); out.lerp(C('#c9a878'), sstep(1.2 * u, .4 * u, dw) * .5); }
      } else if (th === 'moon') { out.copy(lin('#8c8b88')).multiplyScalar((.55 + fbm(N3, x / 7, z / 7, 2) * .3 + fbm(N2, x / 40, z / 40, 2) * .25) * (1 - sstep(.5, .7, fbm(N1, x / 70, z / 70, 2)) * .3) * (1 + Math.max(0, Math.sin(Math.atan2(z - 40, x + 30) * 23) - .7) * sstep(260, 60, Math.hypot(x + 30, z - 40)) * .8)); out.multiplyScalar(1 + Math.max(-.35, Math.min(.25, y / (2 * u) * .5))); }   // (crater floors darker, rims lighter)
      else if (th === 'city') { out.copy(C('#7fb257')).lerp(C('#6fa24c'), fbm(N3, x / (3 * u), z / (3 * u), 2)); out.lerp(C('#cfc8b8'), sstep(60, 95, r)); out.lerp(C('#a9adb2'), sstep(120, 180, r)); }
      else if (th === 'snow') { out.copy(C('#f4f8fc')).lerp(C('#d6e4f0'), fbm(N3, x / (4 * u), z / (4 * u), 2) * .8); if (y > 30) out.lerp(C('#7c8794'), sstep(.62, .78, fbm(N1, x / 14, z / 14, 3)) * sstep(30, 60, y)); }
      else if (th === 'volcano') { out.copy(C('#3a3431')).lerp(C('#2a2523'), fbm(N3, x / (5 * u), z / (5 * u), 2)); out.lerp(C('#6a4a3a'), sstep(.6, .78, fbm(N1, x / (9 * u), z / (9 * u), 2)) * .5); const vd = Math.hypot(x - VX, z - VZ); out.lerp(C('#1c1716'), sstep(140, 60, vd) * .6); if (vd < 22) out.lerp(C('#ff7a2a'), sstep(22, 10, vd)); }
      else if (th === 'haunt') { out.copy(C('#3e4630')).lerp(C('#2e3424'), fbm(N3, x / (5 * u), z / (5 * u), 2)); out.lerp(C('#5a5040'), sstep(.6, .78, fbm(N1, x / (8 * u), z / (8 * u), 2)) * .5); }
      else if (th === 'reef') { out.copy(C('#e2d2a0')).lerp(C('#cfc08e'), fbm(N3, x / (5 * u), z / (5 * u), 2)); out.lerp(C('#6aa07a'), sstep(.58, .74, fbm(N1, x / (7 * u), z / (7 * u), 2)) * .6); out.lerp(C('#2a7898'), sstep(rIn + 1 * u, 60, r) * .9); }
      else if (th === 'toy') { const pl = Math.floor(x / (6 * u)) + Math.floor(z / (1.2 * u)) * 7; out.copy(C(['#d9b88a', '#cfae80', '#e0c294'][((pl % 3) + 3) % 3])); out.lerp(C('#c8a070'), fbm(N3, x / (2 * u), z / (30 * u), 2) * .3); }
      else if (th === 'jungle') { out.copy(C('#2f7a2a')).lerp(C('#3f8f30'), fbm(N3, x / (5 * u), z / (5 * u), 2)); out.lerp(C('#5aa63a'), sstep(.6, .75, fbm(N1, x / (8 * u), z / (8 * u), 2)) * .5); out.lerp(C('#24601f'), sstep(140, 260, r) * .5); }
      else if (th === 'factory') { out.copy(C('#9aa0a6')).lerp(C('#868c93'), fbm(N3, x / 9, z / 9, 2)); }
      else { out.copy(cA).lerp(cB, fbm(N3, x / 9, z / 9, 2)); }
      out.lerp(haze, sstep(90, 300, r) * (th === 'links' || th === 'moon' ? .5 : .75));
      return out;
    }
    // the polar mesh: rings closer near the board
    const NR = lo ? 34 : 44, NS = lo ? 72 : 96, pos = [], col = [], idx = [], rOf = i => i ? rIn * .5 + Math.pow(i / NR, 1.9) * (300 - rIn * .5) : 0;
    for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) { const a = j / NS * 6.283, r = rOf(i), x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z); pos.push(x, y, z); color(x, z, y, tmp); col.push(tmp.r, tmp.g, tmp.b); }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS, c = a + NS, e = b + NS; idx.push(a, b, c, b, e, c); }
    const tg = new TT.BufferGeometry(); tg.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new TT.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    const nt = X.canvasTex('gscn2-' + th, SZ(256), SZ(256), c => { const s = SZ(256); c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); noisePx(c, s, s, 22, 41);
      if (th === 'factory') { c.fillStyle = 'rgba(40,44,50,.35)'; c.fillRect(0, 0, s, s / 128); c.fillRect(0, 0, s / 128, s); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, s / 128, s, s / 256); } }, 1);
    { const uv = []; for (let k = 0; k < pos.length; k += 3) uv.push(pos[k] / (3 * u), pos[k + 2] / (3 * u)); tg.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); }
    const land = new TT.Mesh(tg, new TT.MeshStandardMaterial({ vertexColors: true, map: nt, roughness: 1, flatShading: th === 'moon' }));
    land.receiveShadow = true; g.add(land);
    // instancing helpers
    const o = u * .36;   // (things: a tree, a house at the board's own props' size)
    const m4 = new TT.Matrix4(), q = new TT.Quaternion(), sc = new TT.Vector3(), ps = new TT.Vector3(), up = new TT.Vector3(0, 1, 0);
    function inst(geo, mt, list, shadow) {   // list: [x, y, z, sx, sy, sz, rotY, colour?]
      if (!list.length) return null; const im = new TT.InstancedMesh(geo, mt, list.length);
      list.forEach((L, i) => { q.setFromAxisAngle(up, L[6] || 0); if (L[8]) q.multiply(new TT.Quaternion().setFromAxisAngle(new TT.Vector3(1, 0, 0), L[8])); ps.set(L[0], L[1], L[2]); sc.set(L[3], L[4], L[5]); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); if (L[7]) im.setColorAt(i, L[7]); });
      im.castShadow = !!shadow; im.receiveShadow = true; g.add(im); return im;
    }
    const hz = (c, r) => c.clone().lerp(haze, sstep(90, 300, r) * .7);
    const frondG = () => { const P2 = [], I2 = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, ca = Math.cos(a), sa = Math.sin(a), b = P2.length / 3;
            for (let t = 0; t <= 4; t++) { const f = t / 4, rr = f * 1.6, y = .25 - f * f * .9, wd = Math.sin(Math.PI * Math.min(1, f * 1.1)) * .28 + .02; P2.push(ca * rr - sa * wd, y, sa * rr + ca * wd, ca * rr + sa * wd, y, sa * rr - ca * wd); }
            for (let t = 0; t < 4; t++) { const q0 = b + t * 2; I2.push(q0, q0 + 2, q0 + 1, q0 + 1, q0 + 2, q0 + 3); } }
          const fg2 = new TT.BufferGeometry(); fg2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); fg2.setIndex(I2); fg2.computeVertexNormals(); return fg2; };
    const flank = (n, off0, off1, ok) => { const out = []; for (let t = 0; t < n * 4 && out.length < n; t++) { const sg = R() < .5 ? -1 : 1, x = sg * (HW + off0 + R() * (off1 - off0)), z = (R() * 2 - 1) * (HD + 10 * u), r = Math.hypot(x, z); if (!ok || ok(x, z, r)) out.push([x, z, r]); } return out; };
    const place = (n, rMin, rMax, ok) => { const out = []; for (let t = 0; t < n * 6 && out.length < n; t++) { const a = R() * 6.283, r = rMin + Math.sqrt(R()) * (rMax - rMin), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!ok || ok(x, z, r)) out.push([x, z, r]); } return out; };
    if (th === 'hills' || th === 'links') {
      // the sea: one polar sheet at sea level, coloured by the depth below it (surf at the edge, turquoise shallows, deep blue)
      { const sl = -.6 * u, sp = [], sc2 = [], si = [], NSR = lo ? 18 : 24, NSS = lo ? 56 : 72, cc = new TT.Color(), turq = C(th === 'hills' ? '#35d0c4' : '#5fb7c9'), deep = C(th === 'hills' ? '#1667b0' : '#215f9a'), foam = C('#f4fbff');
        for (let i = 0; i <= NSR; i++) for (let j = 0; j < NSS; j++) { const a = j / NSS * 6.283, r = 20 + Math.pow(i / NSR, 1.6) * 300, x = Math.cos(a) * r, z = Math.sin(a) * r, dp = sl - height(x, z);
          sp.push(x, sl, z); cc.copy(turq).lerp(deep, sstep(.2 * u, 3 * u, dp)); if (dp < .25 * u) cc.lerp(foam, sstep(.25 * u, .04 * u, dp) * .85); cc.lerp(haze, sstep(120, 300, r) * .5); sc2.push(cc.r, cc.g, cc.b); }
        for (let i = 0; i < NSR; i++) for (let j = 0; j < NSS; j++) { const a = i * NSS + j, b = i * NSS + (j + 1) % NSS, c = a + NSS, e = b + NSS; si.push(a, b, c, b, e, c); }
        const sg = new TT.BufferGeometry(); sg.setAttribute('position', new TT.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new TT.Float32BufferAttribute(sc2, 3)); sg.setIndex(si); sg.computeVertexNormals();
        const sea = new TT.Mesh(sg, new TT.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .05 })); sea.userData.y0 = 0; g.add(sea); FLOWS.push(sea); }
      // clouds: puffs in a few banks high over the sea and the hills
      { const cl = []; for (let k = 0; k < 9; k++) { const a = R() * 6.283, r = 170 + R() * 90, y = 45 + R() * 50, n = 4 + (R() * 3 | 0); for (let i = 0; i < n; i++) cl.push([Math.cos(a) * r + (R() - .5) * 26, y + R() * 5, Math.sin(a) * r + (R() - .5) * 26, 7 + R() * 9, 4 + R() * 4, 7 + R() * 9, R() * 6]); }
        const cm = inst(G1('sCloud0', () => new TT.IcosahedronGeometry(1, 0)), new TT.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, fog: false }), cl, false); if (cm) cm.receiveShadow = false; }
      if (th === 'hills') {
        // lush bushes (the resort's planting), in drifts along the rough and down to the shore; palms; rocks in the surf
        const bu = [], pt = [], pc = [], rk = [];
        flank(lo ? 90 : 150, 1.2 * u, 9 * u, (x, z) => seaOf(x, z) < .2 && fbm(N1, x / (4 * u), z / (4 * u), 2) > .42).forEach(([x, z, r]) => { const y = height(x, z), k = (.6 + R() * .9) * o; bu.push([x, y + k * .25, z, k * 1.3, k * .8, k * 1.3, R() * 6, hz(C(['#2f8a3a', '#3e9a3c', '#57ad42', '#2a7a34', '#6bbf4c'][(R() * 5) | 0]), r)]); });
        place(lo ? 120 : 220, rIn + 1.9 * u, 110, (x, z) => { const s0 = seaOf(x, z); return s0 < .35 && fairAt(x, z).k < .05 && fairAt(x, z).gd > 3.4 * u && (fbm(N2, x / (6 * u), z / (6 * u), 3) > .48 || (s0 > .02 && s0 < .3)); }).forEach(([x, z, r]) => {
          const y = height(x, z), k = (.5 + R() * .8) * o; bu.push([x, y + k * .25, z, k * 1.3, k * .8, k * 1.3, R() * 6, hz(C(['#2f8a3a', '#3e9a3c', '#57ad42', '#2a7a34', '#6bbf4c'][(R() * 5) | 0]), r)]); });
        place(lo ? 30 : 60, rIn + 2 * u, 100, (x, z) => { const s0 = seaOf(x, z); return s0 < .25 && fairAt(x, z).k < .05; }).forEach(([x, z, r]) => {
          const y = height(x, z), hh = (5 + R() * 3) * o, lean = (R() - .5) * .5, ry = R() * 6.28;
          pt.push([x, y, z, .22 * o, hh, .22 * o, ry, hz(C('#9a7a52'), r), lean]);
          pc.push([x + Math.sin(lean) * hh * Math.sin(ry), y + hh * Math.cos(lean), z + Math.sin(lean) * hh * Math.cos(ry), 2.4 * o, 2.4 * o, 2.4 * o, R() * 6, hz(C(['#3f9a3a', '#4fae3f', '#2f8a34'][(R() * 3) | 0]), r)]); });
        place(lo ? 30 : 70, 30, 140, (x, z) => { const s0 = seaOf(x, z); return s0 > .25 && s0 < .85; }).forEach(([x, z, r]) => { const y = height(x, z); rk.push([x, y + .4 * u, z, (.5 + R() * 1.4) * o * 2, (.6 + R() * 1.2) * o * 2, (.5 + R() * 1.4) * o * 2, R() * 6, hz(C(['#5f5a50', '#6f685a', '#4f4a42'][(R() * 3) | 0]), r)]); });
        const fw = []; place(lo ? 120 : 280, rIn + .6 * u, 50, (x, z) => seaOf(x, z) < .05 && fairAt(x, z).k < .05 && fbm(N1, x / (3 * u), z / (3 * u), 2) > .58).forEach(([x, z, r]) => { fw.push([x, height(x, z) + .05 * o, z, .18 * o, .18 * o, .18 * o, 0, C(['#ff6f91', '#ffd23f', '#ffffff', '#ff9f43', '#c86fff'][(R() * 5) | 0])]); });
        inst(G1('sFlowerO', () => new TT.OctahedronGeometry(1, 0)), STD('gsFl', { color: 0xffffff, roughness: .7 }), fw, false);
        inst(G1('sBushI', () => new TT.IcosahedronGeometry(1, 0).translate(0, .25, 0)), STD('gsBushF', { color: 0xffffff, roughness: .95, flatShading: true }), bu, true);   // (2026-12-05 ユーザー：三角が見えるローポリで)
        inst(G1('sPalm', () => new TT.CylinderGeometry(.7, 1, 1, 6).translate(0, .5, 0)), STD('gsPalm', { color: 0xffffff, roughness: .9 }), pt, true);
        inst(G1('sFrond', frondG), STD('gsFrond', { color: 0xffffff, roughness: .8, side: TT.DoubleSide }), pc, true);
        inst(G1('sRockO', () => new TT.IcosahedronGeometry(1, 0)), STD('gsRk', { color: 0xffffff, roughness: .95, flatShading: true }), rk, true);
      }
      if (th === 'links') {   // marram grass in tufts over the dunes, a fence of posts along the rough
        const tf = []; flank(lo ? 120 : 240, .8 * u, 10 * u, (x, z) => seaOf(x, z) < .05 && fbm(N2, x / (3 * u), z / (3 * u), 2) > .4).forEach(([x, z, r]) => tf.push([x, height(x, z), z, .7 * o, (.8 + R() * .7) * o, .7 * o, R() * 6, hz(C(['#a9a85a', '#c2b86a', '#8f9a4a', '#d6c98a'][(R() * 4) | 0]), r)]));
        place(lo ? 220 : 420, rIn + .6 * u, 110, (x, z) => seaOf(x, z) < .05 && fairAt(x, z).k < .05 && fbm(N2, x / (5 * u), z / (5 * u), 3) > .45).forEach(([x, z, r]) => { tf.push([x, height(x, z), z, .7 * o, (.8 + R() * .7) * o, .7 * o, R() * 6, hz(C(['#a9a85a', '#c2b86a', '#8f9a4a', '#d6c98a'][(R() * 4) | 0]), r)]); });
        const pb = []; place(lo ? 14 : 30, rIn + 2 * u, 40 * u, (x, z) => seaOf(x, z) < .05 && fairAt(x, z).k < .3).forEach(([x, z]) => pb.push([x, height(x, z) + .02, z, (.6 + R() * .5) * u, .05 * u, (.6 + R() * .5) * u, R() * 6]));
        inst(G1('sBunk', () => new TT.CylinderGeometry(1, 1.1, 1, 12)), STD('gsBunk', { color: lin('#eadcac'), roughness: 1 }), pb, false);
        inst(G1('sTuft2', () => { const P2 = [], I2 = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, lean = .25 + (k % 3) * .12, ca = Math.cos(a), sa = Math.sin(a), b = P2.length / 3; P2.push(-sa * .12, 0, ca * .12, sa * .12, 0, -ca * .12, ca * lean, 1, sa * lean); I2.push(b, b + 1, b + 2); } const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); q2.setIndex(I2); q2.computeVertexNormals(); return q2; }), STD('gsTuft', { color: 0xffffff, roughness: 1, side: TT.DoubleSide }), tf, false);
      }
      // woods: pines and broadleaves, in clumps, off the fairways
      const tr = [], tl = [], tp = [], nT = lo ? 140 : 240, nearT = th === 'hills' ? (lo ? 70 : 120) : 0;
      if (th === 'hills') flank(lo ? 30 : 70, 2.5 * u, 12 * u, (x, z) => seaOf(x, z) < .05 && fbm(N2, x / (5 * u), z / (5 * u), 2) > .5).forEach(([x, z, r]) => { const y = height(x, z), s = (.9 + R() * .5) * o, pine = R() < .15; tr.push([x, y, z, s * .12, s * .5, s * .12, 0, hz(C('#6b4a2e'), r)]); (pine ? tp : tl).push([x, y + s * (pine ? .3 : .55), z, s * (pine ? .26 : .34), s * (pine ? .7 : .34), s * (pine ? .26 : .34), R() * 6, hz(C(pine ? '#2f6b3a' : ['#4f9a38', '#5fae3f', '#3f8a30', '#79b64a'][(R() * 4) | 0]), r)]); });
      place(th === 'hills' ? nT / 2 : nT / 5, rIn + 2 * u, 200, (x, z, r) => fbm(N2, x / (14 * u), z / (14 * u), 3) > (th === 'links' ? .62 : .56) && seaOf(x, z) < .05 && fairAt(x, z).k < .05 && fairAt(x, z).gd > 5 * u && seaOf(x, z) < .05).forEach(([x, z, r]) => {
        const y = height(x, z), s = (.8 + R() * .6) * o * (r > 120 ? 1.6 : 1), pine = R() < (th === 'links' ? .7 : .12);
        const fc = hz(C(pine ? ['#2f6b3a', '#3a7a3f', '#2a5f35'][(R() * 3) | 0] : ['#4f9a38', '#5fae3f', '#3f8a30', '#79b64a'][(R() * 4) | 0]), r);
        tr.push([x, y, z, s * .12, s * .5, s * .12, 0, hz(C('#6b4a2e'), r)]);
        (pine ? tp : tl).push([x, y + s * (pine ? .3 : .55), z, s * (pine ? .26 : .34), s * (pine ? .7 : .34), s * (pine ? .26 : .34), R() * 6, fc]);
        if (!pine && th === 'hills') { tl.push([x + s * .16, y + s * .48, z + s * .06, s * .24, s * .22, s * .24, R() * 6, fc.clone().multiplyScalar(.9)]); tl.push([x - s * .12, y + s * .7, z - s * .1, s * .2, s * .2, s * .2, R() * 6, fc.clone().lerp(C('#a6d66a'), .25)]); }
      });
      place(nearT, rIn + 2.2 * u, 34 * u, (x, z, r) => fbm(N2, x / (8 * u), z / (8 * u), 3) > .5 && seaOf(x, z) < .05 && fairAt(x, z).k < .05 && fairAt(x, z).gd > 5 * u && seaOf(x, z) < .05).forEach(([x, z, r]) => {
        const y = height(x, z), s = (.8 + R() * .6) * o * (r > 120 ? 1.6 : 1), pine = R() < (th === 'links' ? .7 : .12);
        const fc = hz(C(pine ? ['#2f6b3a', '#3a7a3f', '#2a5f35'][(R() * 3) | 0] : ['#4f9a38', '#5fae3f', '#3f8a30', '#79b64a'][(R() * 4) | 0]), r);
        tr.push([x, y, z, s * .12, s * .5, s * .12, 0, hz(C('#6b4a2e'), r)]);
        (pine ? tp : tl).push([x, y + s * (pine ? .3 : .55), z, s * (pine ? .26 : .34), s * (pine ? .7 : .34), s * (pine ? .26 : .34), R() * 6, fc]);
        if (!pine && th === 'hills') { tl.push([x + s * .16, y + s * .48, z + s * .06, s * .24, s * .22, s * .24, R() * 6, fc.clone().multiplyScalar(.9)]); tl.push([x - s * .12, y + s * .7, z - s * .1, s * .2, s * .2, s * .2, R() * 6, fc.clone().lerp(C('#a6d66a'), .25)]); }
      });
      inst(G1('sTrunk', () => { const q2 = new TT.CylinderGeometry(.5, .7, 1, 6); q2.translate(0, .5, 0); return q2; }), STD('gsTr', { color: 0xffffff, roughness: .9 }), tr, false);
      inst(G1('sPine', () => { const q2 = new TT.ConeGeometry(1, 2.2, 6); q2.translate(0, 1.1, 0); return q2; }), STD('gsPn', { color: 0xffffff, roughness: .85, flatShading: true }), tp, true);
      inst(G1('sLeafI', () => new TT.IcosahedronGeometry(1, 0)), STD('gsLf', { color: 0xffffff, roughness: .85, flatShading: true }), tl, true);
      // the other holes' greens: a flagstick and its flag, and bunkers beside the greens
      const fl = [], fg = [], bk = [];
      fair.forEach(f => { const [x, z] = f.gr, y = height(x, z); fl.push([x, y, z, .05 * o, 1.6 * o, .05 * o, 0]); fg.push([x + .3 * o, y + 1.35 * o, z, .6 * o, .4 * o, .05 * o, R() * 6, C(['#e23b3b', '#ffd23f', '#2f7ad1', '#ffffff'][(R() * 4) | 0])]);
        for (let k = 0; k < 2; k++) { const a = R() * 6.283, bx = x + Math.cos(a) * 3.2 * u, bz = z + Math.sin(a) * 3.2 * u; bk.push([bx, height(bx, bz) + .02, bz, (1 + R() * .6) * u, .06 * u, (.7 + R() * .4) * u, R() * 6]); } });
      inst(G1('sPole', () => new TT.CylinderGeometry(1, 1, 1, 5).translate(0, .5, 0)), STD('gsPole', { color: lin('#f4f4f4'), roughness: .4 }), fl, false);
      inst(G1('sFlag', () => new TT.BoxGeometry(1, 1, 1)), STD('gsFlag', { color: 0xffffff, roughness: .6 }), fg, false);
      inst(G1('sBunk', () => new TT.CylinderGeometry(1, 1.1, 1, 12)), STD('gsBunk', { color: lin('#eadcac'), roughness: 1 }), bk, false);
      if (th === 'hills') {   // a clubhouse on a rise, and a cart path is suggested by its parked carts
        const a = R() * 6.283, r = rIn + 26 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), cl = new TT.Group();
        const body = new TT.Mesh(new TT.BoxGeometry(9 * o, 2.4 * o, 5 * o), STD('gsCh', { color: lin('#f1e7d2'), roughness: .8 })); body.position.y = 1.2 * o; body.castShadow = true; cl.add(body);
        const roof = new TT.Mesh(new TT.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), STD('gsChR', { color: lin('#7a3b2e'), roughness: .6 })); roof.scale.set(10 * o, 1.6 * o / 1.5, 6 * o / 1.732); roof.position.y = 2.4 * o + .8 * o * .66; cl.add(roof);
        cl.position.set(x, y, z); cl.rotation.y = -a + Math.PI / 2; g.add(cl);
      } else {   // the beach, a lighthouse on the point
        const lx = 95, lz = 70, ly = Math.max(0, height(lx, lz)), lh = new TT.Group();
        const tw = new TT.Mesh(new TT.CylinderGeometry(.9, 1.4, 9, 16), STD('gsLh', { color: lin('#f6f2ea'), roughness: .6 })); tw.position.y = 4.5; lh.add(tw);
        [2, 5].forEach(yy => { const b = new TT.Mesh(new TT.CylinderGeometry(1.25, 1.3, 1.2, 16), STD('gsLhR', { color: lin('#c8322c'), roughness: .5 })); b.position.y = yy; lh.add(b); });
        const lt = new TT.Mesh(new TT.SphereGeometry(.8, 12, 8), new TT.MeshBasicMaterial({ color: 0xfff2b0 })); lt.position.y = 9.6; lh.add(lt);
        lh.position.set(lx, ly, lz); lh.scale.setScalar(o); g.add(lh);
      }
    } else if (th === 'canyon') {   // scrub, boulders, saguaros on the desert floor
      const sb = [], rk = [], ca = [];
      flank(lo ? 100 : 220, 1 * u, 10 * u, (x, z) => height(x, z) < 2).concat(place(lo ? 120 : 260, rIn + 1.5 * u, 150, (x, z) => height(x, z) < 2)).concat(place(lo ? 100 : 200, rIn + 1.2 * u, 36 * u, (x, z) => height(x, z) < 2)).forEach(([x, z, r]) => { const y = height(x, z), k = R();
        if (k < .55) sb.push([x, y, z, (.25 + R() * .3) * o, (.18 + R() * .2) * o, (.25 + R() * .3) * o, R() * 6, hz(C(['#8a8f4a', '#9a9a58', '#6f7a3a'][(R() * 3) | 0]), r)]);
        else if (k < .85) rk.push([x, y, z, (.3 + R() * .9) * o, (.25 + R() * .6) * o, (.3 + R() * .9) * o, R() * 6, hz(C(['#a9573a', '#8f4a32', '#c06a44'][(R() * 3) | 0]), r)]);
        else ca.push([x, y, z, (.9 + R() * .5) * o, (.9 + R() * .5) * o, (.9 + R() * .5) * o, R() * 6, hz(C('#5f8f3a'), r)]); });
      const ho = []; place(lo ? 8 : 14, rIn + 5 * u, 50 * u, (x, z) => height(x, z) < 1.5).forEach(([x, z, r]) => { const y = height(x, z); let yy = y; const n = 3 + (R() * 3 | 0); for (let k = 0; k < n; k++) { const w2 = (1.4 - k * .18 + R() * .3) * o * 1.6, h2 = (1 + R() * .8) * o * 1.6; ho.push([x + (R() - .5) * .3 * o, yy, z + (R() - .5) * .3 * o, w2, h2, w2, R() * 6, hz(C(['#c4622f', '#b5562f', '#d98a52', '#a94a2a'][k & 3]), r)]); yy += h2 * .92; } });
      inst(G1('sHoo', () => new TT.CylinderGeometry(.85, 1, 1, 7, 1, true).translate(0, .5, 0)), STD('gsHoo', { color: 0xffffff, roughness: .95, flatShading: true }), ho, true);
      // buttes: smooth tapered columns banded in strata, flat tops (instead of the land itself pushed up into facets)
      { const bt = X.canvasTex('gbutte', 64, 256, c => { const cs = ['#c4622f', '#b5562f', '#d98a52', '#a94a2a', '#cf7440', '#e0a06a']; for (let j = 0; j < 16; j++) { c.fillStyle = cs[(j * 5 + (j >> 2)) % 6]; c.fillRect(0, j * 16, 64, 16); } c.fillStyle = 'rgba(0,0,0,.12)'; for (let j = 0; j < 16; j++) c.fillRect(0, j * 16 + 14, 64, 2); }, 1);
        const bu2 = []; mesas.forEach(([mx, mz, mr, mh]) => { const r = Math.hypot(mx, mz); bu2.push([mx, -1, mz, mr, mh + 1, mr * (.9 + R() * .2), R() * 6, hz(C('#ffffff'), r)]); });
        inst(G1('sButte', () => { const q = new TT.CylinderGeometry(.82, 1, 1, 12, 2); q.translate(0, .5, 0); const pa = q.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k), a = Math.atan2(pa.getZ(k), pa.getX(k)), w2 = 1 + Math.sin(a * 3 + y * 4) * .06; pa.setX(k, pa.getX(k) * w2); pa.setZ(k, pa.getZ(k) * w2); } q.computeVertexNormals(); return q; }), STD('gsButte', { color: 0xffffff, map: bt, roughness: .95 }), bu2, true); }
      inst(G1('sScrubO', () => new TT.OctahedronGeometry(1, 0)), STD('gsScr', { color: 0xffffff, roughness: 1, flatShading: true }), sb, false);
      inst(G1('sRockO', () => new TT.IcosahedronGeometry(1, 0)), STD('gsRk', { color: 0xffffff, roughness: .95, flatShading: true }), rk, true);
      inst(G1('sSag2', () => { const M4 = (x, y, z, sx, sy, sz, rz) => new TT.Matrix4().compose(new TT.Vector3(x, y, z), new TT.Quaternion().setFromAxisAngle(new TT.Vector3(0, 0, 1), rz || 0), new TT.Vector3(sx, sy, sz)); const cyl = () => new TT.CylinderGeometry(.5, .5, 1, 6, 1, true), cap = () => new TT.SphereGeometry(.5, 6, 2, 0, 6.283, 0, Math.PI / 2);
        return mergeG([[cyl(), M4(0, .7, 0, .26, 1.4, .26)], [cap(), M4(0, 1.4, 0, .26, .26, .26)], [cyl(), M4(.2, .75, 0, .16, .2, .16, Math.PI / 2)], [cyl(), M4(.32, .98, 0, .16, .5, .16)], [cap(), M4(.32, 1.23, 0, .16, .16, .16)], [cyl(), M4(-.18, .55, 0, .15, .17, .15, Math.PI / 2)], [cyl(), M4(-.28, .74, 0, .15, .4, .15)], [cap(), M4(-.28, .94, 0, .15, .15, .15)]]); }), STD('gsCa', { color: 0xffffff, roughness: .8 }), ca, true);
    } else if (th === 'city') {   // (2026-12-04 ユーザー：直線的すぎる・家が多すぎ) a park in the city: lawns with winding paths, trees in loose groves,
      // ponds, and a handful of towers of different shapes in one pale palette; the skyline beyond in the haze
      const tl = [], tk = [], pd = [], tw = [], tc = [], sk = [], skc = [];
      place(lo ? 100 : 200, rIn + 1.5 * u, 70, (x, z) => fbm(N2, x / (7 * u), z / (7 * u), 3) > .52).concat(flank(lo ? 40 : 90, 1.5 * u, 10 * u, (x, z) => fbm(N2, x / (5 * u), z / (5 * u), 2) > .45)).forEach(([x, z, r]) => {
        const s2 = (.7 + R() * .4) * o; tk.push([x, 0, z, s2 * .12, s2 * 1.1, s2 * .12, 0, C('#6b4a2e')]); tl.push([x, s2 * 1.5, z, s2 * .9, s2 * .8, s2 * .9, R() * 6, hz(C(['#4f9a38', '#5fae3f', '#3f8a30', '#6cb84a'][(R() * 4) | 0]), r)]); });
      for (let k = 0; k < 3; k++) { const a = R() * 6.283, r = rIn + (6 + R() * 18) * u, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < HW + 3 * u) continue; pd.push([x, .03, z, (2 + R() * 2) * u, .05, (1.4 + R() * 1.2) * u, R() * 3]); }
      const pal = ['#e9eef2', '#d7e1e8', '#c9d6df', '#f1efe9'];
      for (let k = 0; k < (lo ? 6 : 9); k++) { const a = k / 9 * 6.283 + R() * .4, r = rIn + 30 * u + R() * 40 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = (16 + R() * 26) * o, ww = (5 + R() * 3) * o, cc = hz(C(pal[(R() * 4) | 0]), r);
        if (R() < .5) tc.push([x, 0, z, ww * .6, hh, ww * .6, 0, cc]); else { tw.push([x, 0, z, ww, hh, ww * .8, R() * 1.5, cc]); tw.push([x, hh, z, ww * .7, hh * .25, ww * .55, R() * 1.5, cc]); } }
      for (let k = 0; k < (lo ? 30 : 56); k++) { const a = R() * 6.283, r = 160 + R() * 90, hh = 14 + R() * 50, cc = hz(C(pal[(R() * 4) | 0]), r); (R() < .4 ? skc : sk).push([Math.cos(a) * r, 0, Math.sin(a) * r, 6 + R() * 8, hh, 6 + R() * 8, R() * 3, cc]); }
      const win = X.canvasTex('gwin2', 64, 256, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 256); for (let j = 0; j < 32; j++) { c.fillStyle = '#8fa9bd'; c.fillRect(0, 3 + j * 8, 64, 4); } c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 4; i++) c.fillRect(i * 16, 0, 2, 256); }, 1);
      inst(G1('sTrunk', () => { const q2 = new TT.CylinderGeometry(.5, .7, 1, 5); q2.translate(0, .5, 0); return q2; }), STD('gsTr', { color: 0xffffff, roughness: .9 }), tk, false);
      inst(G1('sLeafD', () => new TT.DodecahedronGeometry(1, 0)), STD('gsLf', { color: 0xffffff, roughness: .85, flatShading: true }), tl, true);
      inst(G1('sDisc', () => new TT.CylinderGeometry(1, 1, 1, 28)), STD('gsPond', { color: lin('#5aaed8'), roughness: .15 }), pd, false);
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsGlass2', { color: 0xffffff, map: win, roughness: .3, metalness: .35 }), tw.concat(sk), true);
      inst(G1('sCylT', () => new TT.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0)), STD('gsGlass3', { color: 0xffffff, map: win, roughness: .3, metalness: .35 }), tc.concat(skc), true);
    } else if (th === 'factory') {   // (2026-12-04 ユーザー：工場は生産ラインをイメージ) a production hall: conveyor lines running past the course with
      // boxes on them, robot arms working along them, painted lanes, steel columns and the hall's far walls with their windows
      const cv = [], bx2 = [], arm = [], arm2 = [], ln = [], pl = [], bm = [], lt = [];
      const nL = lo ? 4 : 6, half = 90;
      for (let k = 0; k < nL; k++) for (const sgn of [-1, 1]) { const x0 = sgn * (HW + (2.2 + k * 6) * u);
        // a line along the hole (z), beside the course: the camera looks down the line
        for (let z = -half; z < half; z += 6 * u) { if (Math.abs(x0) < HW + 1.5 * u && Math.abs(z) < HD + 2 * u) continue; const r = Math.hypot(x0, z);
          cv.push([x0, 0, z, 1.4 * o, .7 * o, 6 * u, 0, hz(C('#3d4248'), r)]);
          ln.push([x0 + sgn * 1.4 * o, .01, z, .14 * o, .02, 6 * u, 0, hz(C('#f2c230'), r)]);
          if (R() < .7) bx2.push([x0, .7 * o, z + (R() - .5) * 4 * u, (.5 + R() * .3) * o, (.4 + R() * .3) * o, (.5 + R() * .3) * o, R() * .3, hz(C(['#c8a06a', '#b98c55', '#d6b27a'][(R() * 3) | 0]), r)]);
          if (R() < .35) { const az = z + R() * 3 * u, ax = x0 - sgn * 1.6 * o, ry = R() * 6;
            arm.push([ax, 0, az, .8 * o, 2.2 * o, .8 * o, 0, hz(C('#e8742a'), r)]); arm2.push([ax + Math.sin(ry) * .9 * o, 2.4 * o, az + Math.cos(ry) * .9 * o, .45 * o, .45 * o, 2.8 * o, ry, hz(C('#f08a3a'), r)]); }
          if (k === 0 && Math.round(z / (6 * u)) % 2 === 0) lt.push([x0, 13 * o, z, 2.4 * o, .2 * o, 1.2 * o, 0]); } }
      for (const sgn of [-1, 1]) ln.push([sgn * (HW + 1 * u), .012, 0, .12 * o, .02, 180, 0, C('#f2c230')]);
      for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) { const x = gx * 26 + 13, z = gz * 26, r = Math.hypot(x, z); if (Math.abs(x) < HW + 8 * u || r > 125) continue; pl.push([x, 0, z, 1.1, 26, 1.1, 0, hz(C('#6f7782'), r)]); }
      for (let gx = -4; gx <= 4; gx++) bm.push([gx * 26, 26, 0, .8, 1.2, 230, 0, hz(C('#5b636d'), 60)]);
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsConv', { color: 0xffffff, roughness: .5, metalness: .5 }), cv.concat(bx2, arm, pl), true);
      inst(G1('sBox1', () => new TT.BoxGeometry(1, 1, 1)), STD('gsLane', { color: 0xffffff, roughness: .7 }), ln.concat(arm2, bm), false);
      inst(G1('sBox1', () => new TT.BoxGeometry(1, 1, 1)), new TT.MeshBasicMaterial({ color: lin('#fff6d8') }), lt, false);
      // the hall's walls: a ring with a band of windows
      const wt = X.canvasTex('gwall', 512, 128, c => { c.fillStyle = '#7a828c'; c.fillRect(0, 0, 512, 128); for (let i = 0; i < 16; i++) { c.fillStyle = '#c9dbe8'; c.fillRect(8 + i * 32, 30, 22, 40); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(8 + i * 32, 48, 22, 3); } c.fillStyle = '#e0a12a'; c.fillRect(0, 112, 512, 10); }, 1);
      wt.repeat.set(10, 1);
      const wall = new TT.Mesh(new TT.CylinderGeometry(140, 140, 40, 32, 1, true), new TT.MeshStandardMaterial({ map: wt, side: TT.BackSide, roughness: .8 })); wall.position.y = 20; g.add(wall);
    } else if (th === 'moon') {   // boulders, a base of domes and a mast
      const rk = []; flank(lo ? 100 : 220, 1 * u, 10 * u).concat(place(lo ? 100 : 220, rIn + 1.5 * u, 160)).concat(place(lo ? 100 : 200, rIn + 1.2 * u, 30 * u)).forEach(([x, z, r]) => { const kk = (.18 + Math.pow(R(), 3) * .9) * o; rk.push([x, height(x, z) + kk * .15, z, kk, kk * (.55 + R() * .25), kk * (.8 + R() * .4), R() * 6, hz(C('#8f8e8b'), r)]); });
      inst(G1('sRockO', () => new TT.IcosahedronGeometry(1, 0)), STD('gsRk', { color: 0xffffff, roughness: .95, flatShading: true }), rk, true);
      const a = R() * 6.283, r = rIn + 14 * u, bx = Math.cos(a) * r, bz = Math.sin(a) * r, by = height(bx, bz), base = new TT.Group();
      [[0, 0, 3], [5, 1, 2], [-4, 2, 2.2], [2, -5, 1.6], [-7, -3, 1.4]].forEach(([ox, oz, rr]) => { const dm = new TT.Mesh(new TT.SphereGeometry(rr, 20, 10, 0, 6.283, 0, Math.PI / 2), STD('gsDm', { color: lin('#e8ecf0'), roughness: .3, metalness: .3 })); dm.position.set(ox, 0, oz); dm.castShadow = true; base.add(dm); });
      const tube = new TT.Mesh(new TT.CylinderGeometry(.6, .6, 6, 10).rotateZ(Math.PI / 2), STD('gsTb', { color: lin('#c9ced4'), roughness: .4, metalness: .5 })); tube.position.set(1, .6, .5); base.add(tube);
      const mast = new TT.Mesh(new TT.CylinderGeometry(.12, .12, 8, 6), STD('gsMs', { color: lin('#d0d4d8'), roughness: .4, metalness: .6 })); mast.position.set(-6, 4, -2); base.add(mast);
      const dish = new TT.Mesh(new TT.SphereGeometry(1.4, 16, 8, 0, 6.283, 0, .9), STD('gsDs', { color: lin('#f2f4f6'), roughness: .3, side: TT.DoubleSide })); dish.position.set(-6, 8, -2); dish.rotation.x = -1; base.add(dish);
      base.position.set(bx, by, bz); base.scale.setScalar(o); base.userData.base = 1; g.add(base);
    }
    // ---------- (2026-12-04 ユーザー：全コース90点に) each course's own details near the board, where the eye rests ----------
    const ribbon = (pts, wd, colr, lift, rough) => { const P2 = [], N2 = [], I2 = []; for (let i = 0; i < pts.length; i++) { const [x, z] = pts[i], [x2, z2] = pts[Math.min(pts.length - 1, i + 1)], [x0, z0] = pts[Math.max(0, i - 1)], dx = x2 - x0, dz = z2 - z0, L = Math.hypot(dx, dz) || 1, nx = -dz / L * wd / 2, nz = dx / L * wd / 2;
        P2.push(x + nx, height(x + nx, z + nz) + lift, z + nz, x - nx, height(x - nx, z - nz) + lift, z - nz); N2.push(0, 1, 0, 0, 1, 0); if (i) { const b = (i - 1) * 2; I2.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
      const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute(P2, 3)); q2.setAttribute('normal', new TT.Float32BufferAttribute(N2, 3)); q2.setIndex(I2);
      const me = new TT.Mesh(q2, STD('gsRib-' + colr, { color: lin(colr), roughness: rough || .9, polygonOffset: true, polygonOffsetFactor: -2 })); me.receiveShadow = true; g.add(me); return me; };
    const along = (pts, step, fn) => { let acc = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); acc += L; if (acc >= step) { acc = 0; fn(bx, bz, Math.atan2(bx - ax, bz - az)); } } };
    if (th === 'city') {   // the park: paved paths with lamps and benches along them, flower beds, a fountain on a round plaza
      paths.forEach((p2, i) => { ribbon(p2, (i < 2 ? .45 : .34) * u, '#e6dfcf', .03 * u); ribbon(p2, (i < 2 ? .55 : .42) * u, '#b9b2a2', .015 * u); });
      const lp = [], lg = [], bn = [], fb = [], ff = [], hd = [];
      paths.slice(0, 2).forEach(p2 => along(p2, 3.2 * u, (x, z, a) => { const y = height(x, z), sx = Math.cos(a) * .36 * u, sz = -Math.sin(a) * .36 * u; lp.push([x + sx, y, z + sz, .05 * o, 3 * o, .05 * o, 0]); lg.push([x + sx, y + 3 * o, z + sz, .22 * o, .22 * o, .22 * o, 0]);
        if (R() < .6) bn.push([x - sx, y + .1 * o, z - sz, .8 * o, .18 * o, .28 * o, a, C('#8a5a3a')]); }));
      place(lo ? 12 : 22, rIn + 1.4 * u, 22 * u, (x, z) => pathD(x, z) > .8 * u).forEach(([x, z]) => { const y = height(x, z), rr = (.35 + R() * .3) * u; fb.push([x, y + .03 * u, z, rr, .06 * u, rr, 0, C('#6b4a32')]); const cc = ['#ff6f91', '#ffd23f', '#ffffff', '#c86fff', '#ff8a3d'][(R() * 5) | 0];
        for (let k = 0; k < 14; k++) { const a = R() * 6.283, d2 = Math.sqrt(R()) * rr * .85; ff.push([x + Math.cos(a) * d2, y + .09 * u, z + Math.sin(a) * d2, .1 * o, .1 * o, .1 * o, R() * 3, C(R() < .25 ? '#5fae3f' : cc)]); } });
      flank(0, .7 * u, 1.3 * u).forEach(([x, z]) => hd.push([x, height(x, z), z, .2 * u, .4 * o, .55 * u, 0, C(['#3f8a30', '#4f9a38'][(R() * 2) | 0])]));
      inst(G1('sCylT', () => new TT.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0)), STD('gsLampP', { color: lin('#3a3f46'), roughness: .5, metalness: .5 }), lp, true);
      inst(G1('sGlow', () => new TT.SphereGeometry(1, 8, 6)), new TT.MeshBasicMaterial({ color: lin('#fff4cf') }), lg, false);
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsBench', { color: 0xffffff, roughness: .8 }), bn.concat(hd), true);
      inst(G1('sDisc', () => new TT.CylinderGeometry(1, 1, 1, 28)), STD('gsBed', { color: 0xffffff, roughness: 1 }), fb, false);
      inst(G1('sFlowerO', () => new TT.OctahedronGeometry(1, 0)), STD('gsFl', { color: 0xffffff, roughness: .7 }), ff, false);
      { const a = R() * 6.283, r = rIn + 5.6 * u, x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r, y = height(x, z), fo = new TT.Group();
        const pl2 = new TT.Mesh(new TT.CylinderGeometry(1.8 * u, 1.8 * u, .05 * u, 36), STD('gsPlaza', { color: lin('#ddd5c3'), roughness: .9 })); pl2.position.y = .03 * u; fo.add(pl2);
        const bs = new TT.Mesh(new TT.CylinderGeometry(.95 * u, 1 * u, .18 * u, 28, 1, true), STD('gsFoB', { color: lin('#cfc6b4'), roughness: .7, side: TT.DoubleSide })); bs.position.y = .09 * u; fo.add(bs);
        const wt2 = new TT.Mesh(new TT.CylinderGeometry(.93 * u, .93 * u, .03 * u, 28), STD('gsFoW', { color: lin('#58b4e0'), roughness: .08, metalness: .1 })); wt2.position.y = .15 * u; fo.add(wt2);
        const sp2 = new TT.Mesh(new TT.CylinderGeometry(.07 * u, .13 * u, .5 * u, 10), STD('gsFoS', { color: lin('#cfc6b4'), roughness: .7 })); sp2.position.y = .25 * u; fo.add(sp2);
        const jet = new TT.Mesh(new TT.ConeGeometry(.28 * u, .55 * u, 12, 1, true), new TT.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: .55, roughness: .1, side: TT.DoubleSide })); jet.position.y = .62 * u; jet.rotation.x = Math.PI; fo.add(jet);
        fo.position.set(x, y, z); g.add(fo); }
    }
    if (th === 'links') {   // gorse in flower, a dry-stone wall, a boardwalk down to the beach
      const gs = [], gf = [];
      flank(lo ? 30 : 60, 1.4 * u, 12 * u, (x, z) => seaOf(x, z) < .05 && fbm(N1, x / (5 * u), z / (5 * u), 2) > .5).concat(place(lo ? 40 : 80, rIn + 2 * u, 60 * u, (x, z) => seaOf(x, z) < .05 && fairAt(x, z).k < .05 && fbm(N1, x / (5 * u), z / (5 * u), 2) > .55)).forEach(([x, z, r]) => {
        const y = height(x, z), k = (.3 + R() * .35) * o; gs.push([x, y + k * .2, z, k * 1.5, k * .9, k * 1.3, R() * 6, hz(C(['#6f8f3e', '#7a9a44', '#5f803a'][(R() * 3) | 0]), r)]);
        for (let i = 0; i < 6; i++) { const a = R() * 6.283, e = R(); gf.push([x + Math.cos(a) * k * 1.2 * e, y + k * (.55 + .3 * (1 - e)), z + Math.sin(a) * k * 1.1 * e, .16 * o, .16 * o, .16 * o, R() * 3, hz(C(R() < .8 ? '#ffd23f' : '#ffe680'), r)]); } });
      inst(G1('sBushS2', () => new TT.SphereGeometry(1, 6, 3, 0, 6.283, 0, Math.PI * .6)), STD('gsBush2', { color: 0xffffff, roughness: .95, flatShading: true }), gs, true);
      inst(G1('sFlowerO', () => new TT.OctahedronGeometry(1, 0)), STD('gsFl', { color: 0xffffff, roughness: .7 }), gf, false);
      const wl = [], sd2 = R() < .5 ? -1 : 1, wp = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 - 1; wp.push([sd2 * (HW + 3 * u) + Math.sin(t * 3) * 1.5 * u, t * 40 * u]); }
      along(wp, .45 * o, (x, z, a) => { if (seaOf(x, z) > .05) return; const y = height(x, z); wl.push([x, y, z, (.5 + R() * .2) * o, (.45 + R() * .15) * o, (.35 + R() * .1) * o, a + (R() - .5) * .3, C(['#8f8a7e', '#a39d90', '#7c776c'][(R() * 3) | 0])]); if (R() < .6) wl.push([x, y + .4 * o, z, (.45 + R() * .2) * o, (.3 + R() * .1) * o, (.3 + R() * .1) * o, a + (R() - .5) * .4, C(['#9a958a', '#878276'][(R() * 2) | 0])]); });
      inst(G1('sStone', () => new TT.DodecahedronGeometry(.6, 0).translate(0, .45, 0)), STD('gsStone', { color: 0xffffff, roughness: 1, flatShading: true }), wl, true);
      const bw = []; for (let i = 0; i < 26; i++) { const t = i / 25, x = 18 + t * 55, z = 14 + t * 48; if (seaOf(x, z) > .6) break; bw.push([x, height(x, z) + .1 * u, z, 1.3 * u, .08 * u, .5 * u, Math.atan2(55, 48) + Math.PI / 2, C(i & 1 ? '#a37a52' : '#93704a')]); }
      inst(G1('sBox1', () => new TT.BoxGeometry(1, 1, 1)), STD('gsLane', { color: 0xffffff, roughness: .7 }), bw, true);
    }
    if (th === 'canyon') {   // sage along the wash, an arch of sandstone, ocotillo
      const sg2 = [], oc = [];
      along(wash, 1.2 * u, (x, z) => { for (let k = 0; k < 2; k++) { const sx = x + (R() - .5) * 6 * u, sz = z + (R() - .5) * 3 * u, r = Math.hypot(sx, sz); if (Math.abs(sx) < HW + 1.5 * u && Math.abs(sz) < HD + 1.5 * u) continue; sg2.push([sx, height(sx, sz), sz, (.3 + R() * .35) * o, (.25 + R() * .2) * o, (.3 + R() * .35) * o, R() * 6, hz(C(['#8a9a6a', '#9aa77a', '#7a8a5a', '#a7a06a'][(R() * 4) | 0]), r)]); } });
      place(lo ? 14 : 26, rIn + 2 * u, 40 * u, (x, z) => height(x, z) < 2).forEach(([x, z, r]) => { const y = height(x, z); for (let k = 0; k < 7; k++) oc.push([x, y, z, .05 * o, (1.6 + R()) * o, .05 * o, R() * 6, hz(C('#5a6a3a'), r), (R() - .5) * .9]); });
      inst(G1('sScrubO', () => new TT.OctahedronGeometry(1, 0)), STD('gsScr', { color: 0xffffff, roughness: 1, flatShading: true }), sg2, false);
      inst(G1('sCylT', () => new TT.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0)), STD('gsOco', { color: 0xffffff, roughness: .9 }), oc, false);
      { const a = R() * 6.283, r = rIn + 22 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), bt2 = X.canvasTex('gbutte', 64, 256, () => {}, 1);
        const ar = new TT.Mesh(new TT.TorusGeometry(5 * u, 1.3 * u, 7, 14, Math.PI), STD('gsArch', { color: 0xffffff, map: bt2, roughness: .95, flatShading: true })); ar.position.set(x, y - .3 * u, z); ar.rotation.y = -a; ar.castShadow = true; g.add(ar);
        [-1, 1].forEach(sd => { const ft = new TT.Mesh(new TT.CylinderGeometry(1.6 * u, 2 * u, 1.5 * u, 7), STD('gsArch', {})); ft.position.set(x + Math.cos(-a) * 5 * u * sd, y + .4 * u, z - Math.sin(-a) * 5 * u * sd); g.add(ft); }); }
    }
    if (th === 'factory') {   // pallets stacked in rows, racking with cartons, forklifts in the aisles, a gantry crane over the course
      const pa = [], cb = [], rk2 = [], fk = [], fk2 = [];
      for (const sgn of [-1, 1]) for (let k = 0; k < 14; k++) { const x = sgn * (HW + 1.4 * u + R() * .6 * u), z = (k / 13 * 2 - 1) * (HD + 6 * u); if (R() < .35) continue; const r = Math.hypot(x, z), n = 1 + (R() * 3 | 0);
        for (let i = 0; i < n; i++) { pa.push([x, i * .55 * o, z, .9 * o, .12 * o, .9 * o, 0, C('#b88b55')]); cb.push([x, i * .55 * o + .12 * o, z, .8 * o, .4 * o, .8 * o, (R() - .5) * .2, hz(C(['#c8a06a', '#b98c55', '#d6b27a', '#3f6fb5'][(R() * 4) | 0]), r)]); } }
      for (let k = -5; k <= 5; k++) for (const sgn of [-1, 1]) { const x = sgn * (HW + 30 * u + 40), z = k * 14; rk2.push([x, 0, z, .3, 8, .3, 0, C('#2f6fb0')]); rk2.push([x, 0, z + 12, .3, 8, .3, 0, C('#2f6fb0')]); for (let l = 1; l <= 3; l++) { rk2.push([x, l * 2.6, z + 6, 2.4, .2, 12.4, 0, C('#e8742a')]); for (let b = 0; b < 4; b++) if (R() < .75) cb.push([x, l * 2.6 + .1, z + 1 + b * 3, 2, 1.6 + R() * .5, 2.6, 0, hz(C(['#c8a06a', '#b98c55', '#d6b27a'][(R() * 3) | 0]), 60)]); } }
      for (let k = 0; k < 3; k++) { const sgn = k & 1 ? 1 : -1, x = sgn * (HW + 4 * u + R() * 6 * u), z = (R() * 2 - 1) * HD, a = R() < .5 ? 0 : Math.PI;
        fk.push([x, .25 * o, z, 1.1 * o, .9 * o, 1.8 * o, a, C('#f2b705')]); fk.push([x, 1.15 * o, z + (a ? .35 : -.35) * o, 1 * o, .9 * o, .9 * o, a, C('#f2b705')]);
        fk2.push([x, 0, z + (a ? -1.1 : 1.1) * o, .1 * o, 2.4 * o, .1 * o, a, C('#2b2f34')]); fk2.push([x, .15 * o, z + (a ? -1.5 : 1.5) * o, .9 * o, .06 * o, .8 * o, a, C('#2b2f34')]); }
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsConv', { color: 0xffffff, roughness: .5, metalness: .5 }), pa.concat(cb, rk2, fk, fk2), true);
      { const cr = new TT.Group(), span = (HW + 3 * u) * 2, zc = (R() - .5) * HD, hh = 9 * o;
        [-1, 1].forEach(sd => { const leg = new TT.Mesh(new TT.BoxGeometry(.5 * o, hh, .5 * o), STD('gsCrane', { color: lin('#f2b705'), roughness: .5, metalness: .4 })); leg.position.set(sd * span / 2, hh / 2, 0); leg.castShadow = true; cr.add(leg); });
        const beam = new TT.Mesh(new TT.BoxGeometry(span + .5 * o, .6 * o, .7 * o), STD('gsCrane', {})); beam.position.y = hh; beam.castShadow = true; cr.add(beam);
        const hk = new TT.Mesh(new TT.BoxGeometry(.8 * o, .8 * o, .9 * o), STD('gsCraneH', { color: lin('#3a3f46'), roughness: .5, metalness: .5 })); hk.position.set(span * .15, hh - .7 * o, 0); cr.add(hk);
        const cbl = new TT.Mesh(new TT.CylinderGeometry(.03 * o, .03 * o, 3 * o, 4), STD('gsCraneH', {})); cbl.position.set(span * .15, hh - 2.6 * o, 0); cr.add(cbl);
        cr.position.z = zc; cr.userData.prop = 0; g.add(cr); }
    }
    if (th === 'moon') {   // a lander on its legs, a flag, a rover with its tracks behind it, a field of solar panels
      const a = R() * 6.283, r = rIn + 9 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), ld = new TT.Group();
      const foil = X.canvasTex('gfoil', 128, 128, c => { c.fillStyle = '#d9a52a'; c.fillRect(0, 0, 128, 128); const R2 = R0(4); for (let i = 0; i < 90; i++) { c.fillStyle = R2() < .5 ? 'rgba(255,240,170,.5)' : 'rgba(120,80,10,.35)'; c.beginPath(); c.moveTo(R2() * 128, R2() * 128); c.lineTo(R2() * 128, R2() * 128); c.lineTo(R2() * 128, R2() * 128); c.fill(); } }, 1);
      const db = new TT.Mesh(new TT.CylinderGeometry(1.6, 1.6, 1.3, 8), STD('gsFoil', { map: foil, roughness: .35, metalness: .7 })); db.position.y = 1.6; db.castShadow = true; ld.add(db);
      const ab = new TT.Mesh(new TT.CylinderGeometry(1.1, 1.3, 1.4, 6), STD('gsAsc', { color: lin('#d9dde2'), roughness: .4, metalness: .5 })); ab.position.y = 3; ab.castShadow = true; ld.add(ab);
      for (let k = 0; k < 4; k++) { const b = k / 4 * 6.283 + .78, lg2 = new TT.Mesh(new TT.CylinderGeometry(.07, .07, 2.4, 5), STD('gsLeg', { color: lin('#bfc4ca'), roughness: .4, metalness: .7 })); lg2.position.set(Math.cos(b) * 1.9, .9, Math.sin(b) * 1.9); lg2.rotation.set(Math.sin(b) * .5, 0, -Math.cos(b) * .5); ld.add(lg2);
        const pd2 = new TT.Mesh(new TT.CylinderGeometry(.35, .35, .08, 10), STD('gsLeg', {})); pd2.position.set(Math.cos(b) * 2.45, .04, Math.sin(b) * 2.45); ld.add(pd2); }
      ld.position.set(x, y, z); ld.scale.setScalar(o * .9); ld.rotation.y = R() * 6; g.add(ld);
      const fp = new TT.Mesh(new TT.CylinderGeometry(.03 * o, .03 * o, 3.2 * o, 5), STD('gsLeg', {})); fp.position.set(x + 3.5 * o, y + 1.6 * o, z + 1 * o); g.add(fp);
      const fl2 = new TT.Mesh(new TT.PlaneGeometry(1.5 * o, .9 * o), STD('gsMFlag', { color: lin('#2f6fd1'), roughness: .6, side: TT.DoubleSide, emissive: lin('#0a1a40') })); fl2.position.set(x + 3.5 * o + .75 * o, y + 2.7 * o, z + 1 * o); g.add(fl2);
      const fs2 = new TT.Mesh(new TT.CircleGeometry(.25 * o, 16), new TT.MeshBasicMaterial({ color: lin('#ffffff'), side: TT.DoubleSide })); fs2.position.copy(fl2.position); fs2.position.z += .01 * o; g.add(fs2);
      const b2 = a + 1.1, r2 = rIn + 6 * u, rx = Math.cos(b2) * r2, rz = Math.sin(b2) * r2, ry2 = height(rx, rz), rv = new TT.Group();
      const ch = new TT.Mesh(new TT.BoxGeometry(2.4, .3, 1.5), STD('gsRov', { color: lin('#c9ced4'), roughness: .4, metalness: .6 })); ch.position.y = .7; rv.add(ch);
      const pan = new TT.Mesh(new TT.BoxGeometry(1.6, .05, 1.3), STD('gsSolar', { color: lin('#1f3c78'), roughness: .2, metalness: .6 })); pan.position.y = .9; rv.add(pan);
      const an = new TT.Mesh(new TT.CylinderGeometry(.03, .03, 1, 4), STD('gsLeg', {})); an.position.set(-.8, 1.4, 0); rv.add(an);
      [[-.9, -.8], [.9, -.8], [-.9, .8], [.9, .8]].forEach(([wx, wz]) => { const wh = new TT.Mesh(new TT.CylinderGeometry(.35, .35, .25, 10).rotateX(Math.PI / 2), STD('gsWheel', { color: lin('#3a3d42'), roughness: .8 })); wh.position.set(wx, .35, wz); rv.add(wh); });
      rv.position.set(rx, ry2, rz); rv.rotation.y = -b2; rv.scale.setScalar(o); rv.traverse(m2 => { if (m2.isMesh) m2.castShadow = true; }); g.add(rv);
      const tk2 = []; for (const off of [-.8, .8]) { const pts = []; for (let i = 0; i < 30; i++) { const t = i / 29, aa = b2 - t * .9, rr = r2 + Math.sin(t * 5) * 2 * u; pts.push([Math.cos(aa) * rr + Math.cos(aa) * off * o, Math.sin(aa) * rr + Math.sin(aa) * off * o]); } tk2.push(pts); }
      tk2.forEach(p2 => ribbon(p2, .3 * o, '#5e5d5a', .02 * u, 1));
      const sp3 = []; const c3 = a - 1.3, r3 = rIn + 16 * u; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const px = Math.cos(c3) * r3 + (i - 1.5) * 2.4 * o, pz = Math.sin(c3) * r3 + (j - 1) * 1.6 * o, py = height(px, pz); sp3.push([px, py + .9 * o, pz, 2 * o, .06 * o, 1.2 * o, 0, C('#2a4a8f'), -.5]); sp3.push([px, py, pz, .08 * o, .9 * o, .08 * o, 0, C('#bfc4ca')]); }
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsSolar2', { color: 0xffffff, roughness: .25, metalness: .55 }), sp3, true);
    }
    if (th === 'hills') {   // the resort's beach: sun loungers and parasols on the sand, sailing boats offshore, a cart path round the course
      const um = [], up2 = [], lg3 = [], bt3 = [], sl3 = [];
      place(lo ? 24 : 44, 20, 120, (x, z) => { const s0 = seaOf(x, z); return s0 > .06 && s0 < .22; }).forEach(([x, z, r]) => { const y = Math.max(height(x, z), -.4 * u), cc = hz(C(['#ff6f61', '#ffffff', '#ffd23f', '#3fb6e8'][(R() * 4) | 0]), r);
        up2.push([x, y, z, .04 * o, 1.6 * o, .04 * o, 0, C('#f4f4f4')]); um.push([x, y + 1.6 * o, z, 1.1 * o, .45 * o, 1.1 * o, R() * 6, cc]); lg3.push([x + .9 * o, y + .15 * o, z, .5 * o, .12 * o, 1.3 * o, R() * .5, hz(C('#ffffff'), r)]); });
      place(lo ? 6 : 12, 60, 220, (x, z) => seaOf(x, z) > .97).forEach(([x, z, r]) => { const ry = R() * 6; bt3.push([x, -.6 * u, z, .9 * o, .35 * o, 2.4 * o, ry, hz(C('#ffffff'), r)]); sl3.push([x, -.6 * u + .3 * o, z, 1.4 * o, 3 * o, 1.4 * o, ry, hz(C(R() < .3 ? '#ff6f61' : '#fbfbf6'), r)]); });
      inst(G1('sUmb', () => new TT.ConeGeometry(1, 1, 8)), STD('gsUmb', { color: 0xffffff, roughness: .7, flatShading: true }), um, true);
      inst(G1('sCylT', () => new TT.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0)), STD('gsPole2', { color: 0xffffff, roughness: .5 }), up2, false);
      inst(G1('sBox1', () => new TT.BoxGeometry(1, 1, 1)), STD('gsLane', { color: 0xffffff, roughness: .7 }), lg3.concat(bt3), true);
      inst(G1('sSail', () => { const q2 = new TT.BufferGeometry(); q2.setAttribute('position', new TT.Float32BufferAttribute([0, 0, -.3, 0, 0, .5, 0, 1, -.25], 3)); q2.computeVertexNormals(); return q2; }), STD('gsSail', { color: 0xffffff, roughness: .6, side: TT.DoubleSide }), sl3, false);
      let run = []; loop(rIn + 1.9 * u, .5 * u, 3, R() * 6, 120).concat([[1e4, 1e4]]).forEach(pt => { if (pt[0] < 1e4 && seaOf(pt[0], pt[1]) < .05) run.push(pt); else { if (run.length > 6) ribbon(run, .4 * u, '#d9d2bf', .03 * u); run = []; } });
    }
    // (the strip beside the board, in every play view: a little more to look at there)
    if (th === 'links') { const tf2 = [], rk3 = [];
      flank(lo ? 60 : 120, .5 * u, 3.5 * u, (x, z) => seaOf(x, z) < .05).forEach(([x, z, r]) => { const k = R(); if (k < .8) tf2.push([x, height(x, z), z, .9 * o, (.9 + R() * .9) * o, .9 * o, R() * 6, C(['#b5ad62', '#c9bc70', '#9aa250', '#dccf90'][(R() * 4) | 0])]); else rk3.push([x, height(x, z) + .05 * o, z, (.2 + R() * .3) * o, (.15 + R() * .2) * o, (.2 + R() * .3) * o, R() * 6, C(['#8f8a7e', '#a39d90'][(R() * 2) | 0])]); });
      inst(G1('sTuft2', () => null), STD('gsTuft', {}), tf2, false); inst(G1('sStone', () => null), STD('gsStone', {}), rk3, true); }
    if (th === 'canyon') { const sb3 = [], rk3 = [];
      flank(lo ? 50 : 100, .5 * u, 4 * u).forEach(([x, z, r]) => { const k = R(); if (k < .55) sb3.push([x, height(x, z), z, (.18 + R() * .22) * o, (.14 + R() * .14) * o, (.18 + R() * .22) * o, R() * 6, C(['#8a9a6a', '#9aa77a', '#a7a06a', '#7a8a5a'][(R() * 4) | 0])]); else rk3.push([x, height(x, z), z, (.15 + R() * .45) * o, (.12 + R() * .3) * o, (.15 + R() * .45) * o, R() * 6, C(['#a9573a', '#8f4a32', '#c06a44', '#d9a36a'][(R() * 4) | 0])]); });
      inst(G1('sScrubO', () => null), STD('gsScr', {}), sb3, false); inst(G1('sRockO', () => null), STD('gsRk', {}), rk3, true); }
    if (th === 'moon') { const cr2 = [], bl = [], rk3 = [];
      flank(lo ? 10 : 18, .8 * u, 3 * u).forEach(([x, z]) => { const y = height(x, z); if (R() < .5) { cr2.push([x, y, z, .45 * o, .35 * o, .45 * o, R() * 6, C(['#d9dde2', '#e8b04a', '#bfc4ca'][(R() * 3) | 0])]); } else { cr2.push([x, y, z, .05 * o, .9 * o, .05 * o, 0, C('#bfc4ca')]); bl.push([x, y + .95 * o, z, .1 * o, .1 * o, .1 * o, 0]); } });
      flank(lo ? 40 : 90, .4 * u, 3 * u).forEach(([x, z]) => { const kk = (.08 + Math.pow(R(), 2) * .3) * o; rk3.push([x, height(x, z) + kk * .1, z, kk, kk * .6, kk * .9, R() * 6, C(['#9a9996', '#8a8986', '#aaa9a6'][(R() * 3) | 0])]); });
      inst(G1('sBox0', () => null), STD('gsSolar2', {}), cr2, true); inst(G1('sGlow', () => new TT.SphereGeometry(1, 8, 6)), new TT.MeshBasicMaterial({ color: lin('#ff5a4a') }), bl, false); inst(G1('sRockO', () => null), STD('gsRk', {}), rk3, true); }
    if (th === 'moon') {   // the base by night-side light: a ring of lit windows on each dome, beacons along a landing pad
      const wnd = [], pad = [];
      [[0, 0, 3], [5, 1, 2], [-4, 2, 2.2], [2, -5, 1.6], [-7, -3, 1.4]].forEach(([ox, oz, rr]) => { for (let k = 0; k < 10; k++) { const b = k / 10 * 6.283; wnd.push([ox + Math.cos(b) * rr * .93, rr * .35, oz + Math.sin(b) * rr * .93, .35, .22, .05, -b + Math.PI / 2]); } });
      const base = g.children.find(c2 => c2.userData.base); if (base) { const im = new TT.InstancedMesh(new TT.BoxGeometry(1, 1, 1), new TT.MeshBasicMaterial({ color: lin('#ffd98a') }), wnd.length); wnd.forEach((L, i) => { q.setFromAxisAngle(up, L[6]); m4.compose(ps.set(L[0], L[1], L[2]), q, sc.set(L[3], L[4], L[5])); im.setMatrixAt(i, m4); }); base.add(im); }
    }
    if (th === 'links') {   // whitewashed cottages with slate roofs over the dunes, the old clubhouse
      const ck = [], cr3 = [];
      place(lo ? 5 : 9, rIn + 14 * u, 70 * u, (x, z) => seaOf(x, z) < .03 && fairAt(x, z).k < .05).forEach(([x, z, r]) => { const y = height(x, z), ry = R() * 6, L2 = (1.6 + R() * 1.2) * o * 2;
        ck.push([x, y, z, L2, .9 * o * 2, 1 * o * 2, ry, hz(C(['#f4f1ea', '#ece6d8'][(R() * 2) | 0]), r)]); cr3.push([x, y + .9 * o * 2, z, L2 * 1.05, .7 * o * 2, 1.1 * o * 2 / 1.5, ry, hz(C('#4a5560'), r)]); });
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsCot', { color: 0xffffff, roughness: .9 }), ck, true);
      inst(G1('sRoof', () => new TT.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, .5, 0)), STD('gsSlate', { color: 0xffffff, roughness: .7, flatShading: true }), cr3, true);
    }
    // ---------- (2026-12-04 コース拡充) the snow field, the volcano, the jungle ----------
    if (th === 'snow' || th === 'jungle') { const cl = []; for (let k = 0; k < 9; k++) { const a = R() * 6.283, r = 170 + R() * 90, y = 60 + R() * 50, n = 4 + (R() * 3 | 0); for (let i = 0; i < n; i++) cl.push([Math.cos(a) * r + (R() - .5) * 26, y + R() * 5, Math.sin(a) * r + (R() - .5) * 26, 7 + R() * 9, 4 + R() * 4, 7 + R() * 9, R() * 6]); }
      const cm = inst(G1('sCloud0', () => new TT.IcosahedronGeometry(1, 0)), new TT.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, fog: false }), cl, false); if (cm) cm.receiveShadow = false; }
    if (th === 'snow') {   // firs in stands under snow, a chalet with a red roof, a ski lift up the slope, snowmen by the course
      const fr = [], fc = [], fk = [];
      const fir = (x, z, r, s2) => { const y = height(x, z); fk.push([x, y, z, s2 * .1, s2 * .45, s2 * .1, 0, hz(C('#6b4a2e'), r)]); for (let i = 0; i < 3; i++) { const yy = y + s2 * (.35 + i * .28), rr = s2 * (.42 - i * .1); fr.push([x, yy, z, rr, rr * .9, rr, R() * 6, hz(C(['#2c5a3a', '#335f40', '#284f34'][(R() * 3) | 0]), r)]); fc.push([x, yy + rr * .42, z, rr * .7, rr * .45, rr * .7, R() * 6, hz(C('#f6fafc'), r)]); } };
      flank(lo ? 40 : 80, 1.6 * u, 12 * u, (x, z) => fbm(N2, x / (5 * u), z / (5 * u), 2) > .45).forEach(([x, z, r]) => fir(x, z, r, (.8 + R() * .7) * o * 1.6));
      place(lo ? 90 : 170, rIn + 2 * u, 160, (x, z) => fbm(N2, x / (10 * u), z / (10 * u), 3) > .5).forEach(([x, z, r]) => fir(x, z, r, (.8 + R() * .8) * o * (r > 100 ? 3 : 1.7)));
      inst(G1('sTrunk', () => { const q2 = new TT.CylinderGeometry(.5, .7, 1, 6); q2.translate(0, .5, 0); return q2; }), STD('gsTr', { color: 0xffffff, roughness: .9 }), fk, false);
      inst(G1('sFirC', () => new TT.ConeGeometry(1, 1.4, 8)), STD('gsFir', { color: 0xffffff, roughness: .9, flatShading: true }), fr, true);
      inst(G1('sFirS', () => new TT.ConeGeometry(1, 1, 8)), STD('gsFirS', { color: 0xffffff, roughness: .8, flatShading: true }), fc, false);
      { const a = R() * 6.283, r = rIn + 12 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), ch = new TT.Group();
        const body = new TT.Mesh(new TT.BoxGeometry(6, 3.4, 4.6), STD('gsChal', { color: lin('#9a6a42'), roughness: .85 })); body.position.y = 1.7; body.castShadow = true; ch.add(body);
        const roof = new TT.Mesh(new TT.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), STD('gsChalR', { color: lin('#c8322c'), roughness: .6 })); roof.scale.set(7, 2.2, 3.6); roof.position.y = 3.4 + 1.1; ch.add(roof);
        const snowR = new TT.Mesh(new TT.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), STD('gsFirS', {})); snowR.scale.set(7.1, 1.2, 3.7); snowR.position.y = 3.4 + 1.7; ch.add(snowR);
        for (const wx of [-1.8, 1.8]) { const w2 = new TT.Mesh(new TT.PlaneGeometry(1.1, 1.1), new TT.MeshBasicMaterial({ color: lin('#ffd98a') })); w2.position.set(wx, 1.8, 2.31); ch.add(w2); }
        ch.position.set(x, y, z); ch.rotation.y = -a + Math.PI / 2; ch.scale.setScalar(o); g.add(ch); }
      { const lp2 = [], a = R() * 6.283, pts = []; for (let i = 0; i <= 8; i++) { const r = rIn + 6 * u + i * 18, x = Math.cos(a + i * .04) * r, z = Math.sin(a + i * .04) * r; pts.push([x, height(x, z) + 6 * o, z]); lp2.push([x, height(x, z), z, .12 * o, 6 * o, .12 * o, 0, C('#5a6570')]); lp2.push([x, height(x, z) + 6 * o, z, 1.4 * o, .15 * o, .15 * o, a, C('#5a6570')]); }
        inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsLift', { color: 0xffffff, roughness: .5, metalness: .5 }), lp2, true);
        const cg = new TT.BufferGeometry(); cg.setAttribute('position', new TT.Float32BufferAttribute(pts.flat(), 3)); g.add(new TT.Line(cg, new TT.LineBasicMaterial({ color: 0x333a42 }))); }
      const sm = []; flank(lo ? 2 : 4, 1.2 * u, 3 * u).forEach(([x, z]) => { const y = height(x, z); sm.push([x, y + .35 * o, z, .38 * o, .38 * o, .38 * o, 0, C('#ffffff')]); sm.push([x, y + .85 * o, z, .26 * o, .26 * o, .26 * o, 0, C('#ffffff')]); sm.push([x + .18 * o, y + .88 * o, z, .07 * o, .05 * o, .05 * o, 0, C('#ff8a1a')]); });
      inst(G1('sGlow', () => new TT.SphereGeometry(1, 8, 6)), STD('gsSnowM', { color: 0xffffff, roughness: .8 }), sm, true);
    }
    if (th === 'volcano') {   // the cone glowing at its crater, smoke rising, lava rivers down the slopes, black boulders, steaming vents
      const lv2 = []; for (let k = 0; k < 5; k++) { const a0 = -Math.PI / 2 + (k - 2) * .45 + (R() - .5) * .2, pts = []; let x = VX + Math.cos(a0) * 16, z = VZ - Math.sin(a0) * 16 * -1; for (let i = 0; i < 40; i++) { const dx = -(x - VX), dz = -(z - VZ), L2 = Math.hypot(dx, dz) || 1; x -= dx / L2 * 4 + Math.sin(i * .5 + k) * 1.2; z -= dz / L2 * 4 + Math.cos(i * .4 + k) * 1.2; if (Math.hypot(x, z) < rIn + 5 * u) break; pts.push([x, z]); } if (pts.length > 4) lv2.push(pts); }
      lv2.forEach(p2 => { const me = ribbon(p2, 2.6 * u, '#ff7a1a', .15 * u); me.material = new TT.MeshBasicMaterial({ color: lin('#ff7a1a'), polygonOffset: true, polygonOffsetFactor: -2 }); });
      const sk2 = []; for (let i = 0; i < 16; i++) { const t = i / 15; sk2.push([VX + Math.sin(i * 1.7) * 6 * t + t * 30, 100 + t * 110, VZ + Math.cos(i * 1.3) * 6 * t, 14 + t * 30, 10 + t * 18, 14 + t * 30, R() * 6, C(['#5a5254', '#6a6264', '#4a4244'][(R() * 3) | 0])]); }
      inst(G1('sCloud0', () => new TT.IcosahedronGeometry(1, 0)), new TT.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, fog: false }), sk2, false);
      const glow = new TT.Mesh(new TT.SphereGeometry(16, 12, 6), new TT.MeshBasicMaterial({ color: lin('#ff9a3a'), transparent: true, opacity: .55, fog: false })); glow.position.set(VX, height(VX, VZ) + 6, VZ); g.add(glow);
      const rk = [], st = []; flank(lo ? 50 : 110, .6 * u, 10 * u).concat(place(lo ? 80 : 160, rIn + 1.4 * u, 150)).forEach(([x, z, r]) => { const k = (.2 + Math.pow(R(), 2.5) * 1.3) * o; rk.push([x, height(x, z) + k * .2, z, k, k * (.6 + R() * .3), k * (.8 + R() * .4), R() * 6, hz(C(['#1f1b1a', '#2a2523', '#352d29'][(R() * 3) | 0]), r)]); });
      place(lo ? 8 : 16, rIn + 2 * u, 40 * u).forEach(([x, z]) => { const y = height(x, z); for (let i = 0; i < 3; i++) st.push([x + (R() - .5) * .3 * o, y + (1 + i * 1.3) * o, z, (.5 + i * .4) * o, (.5 + i * .4) * o, (.5 + i * .4) * o, R() * 6, C('#d8d4d2')]); });
      inst(G1('sRockO', () => new TT.IcosahedronGeometry(1, 0)), STD('gsRk', { color: 0xffffff, roughness: .95, flatShading: true }), rk, true);
      inst(G1('sCloud0', () => new TT.IcosahedronGeometry(1, 0)), new TT.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .4, roughness: 1 }), st, false);
    }
    if (th === 'jungle') {   // a dense canopy of tall trees, palms and ferns, the river running off through it, a stepped temple in the trees
      const tk = [], cw = [], pt = [], pc = [], fn = [];
      const jt = (x, z, r, s2) => { const y = height(x, z), hh = s2 * (2.2 + R()); tk.push([x, y, z, s2 * .1, hh, s2 * .1, 0, hz(C('#8a7a62'), r)]); for (let i = 0; i < 2; i++) cw.push([x + (R() - .5) * s2 * .4, y + hh + (i ? -s2 * .3 : 0), z + (R() - .5) * s2 * .4, s2 * (.75 - i * .15), s2 * .42, s2 * (.95 - i * .2), R() * 6, hz(C(['#2f7a22', '#3b8a2a', '#25661c', '#4f9a2e'][(R() * 4) | 0]), r)]); };
      flank(lo ? 40 : 70, 1.4 * u, 12 * u).forEach(([x, z, r]) => jt(x, z, r, (.7 + R() * .5) * o));
      place(lo ? 110 : 190, rIn + 2 * u, 170).forEach(([x, z, r]) => jt(x, z, r, (.8 + R() * .5) * o * (r > 90 ? 1.8 : 1.1)));
      place(lo ? 20 : 40, rIn + 2 * u, 60 * u).forEach(([x, z, r]) => { const y = height(x, z), hh = (4 + R() * 3) * o, lean = (R() - .5) * .5, ry = R() * 6.28; pt.push([x, y, z, .2 * o, hh, .2 * o, ry, hz(C('#9a7a52'), r), lean]); pc.push([x + Math.sin(lean) * hh * Math.sin(ry), y + hh * Math.cos(lean), z + Math.sin(lean) * hh * Math.cos(ry), 2.2 * o, 2.2 * o, 2.2 * o, R() * 6, hz(C(['#3f9a3a', '#2f8a34'][(R() * 2) | 0]), r)]); });
      flank(lo ? 60 : 140, .5 * u, 4 * u).forEach(([x, z]) => fn.push([x, height(x, z) + .1 * o, z, .55 * o, .5 * o, .55 * o, R() * 6, C(['#3f9a3a', '#4fae3f', '#2f8a34'][(R() * 3) | 0])]));
      inst(G1('jTrunk', () => new TT.CylinderGeometry(.6, 1, 1, 6).translate(0, .5, 0)), STD('gsTr', { color: 0xffffff, roughness: .9 }), tk, false);
      inst(G1('jCrown', () => new TT.SphereGeometry(1, 7, 4)), STD('gsJc', { color: 0xffffff, roughness: .85, flatShading: true }), cw, true);
      inst(G1('sPalm', () => new TT.CylinderGeometry(.7, 1, 1, 6).translate(0, .5, 0)), STD('gsPalm', { color: 0xffffff, roughness: .9 }), pt, true);
      inst(G1('sFrond', frondG), STD('gsFrond', { color: 0xffffff, roughness: .8, side: TT.DoubleSide }), pc.concat(fn), true);
      { const a = R() * 6.283, r = rIn + 16 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), tp = new TT.Group(), stone = STD('gsTemple', { color: lin('#9a9a82'), roughness: .95, flatShading: true });
        for (let i = 0; i < 5; i++) { const b = new TT.Mesh(new TT.BoxGeometry(10 - i * 1.8, 1.4, 10 - i * 1.8), stone); b.position.y = .7 + i * 1.4; b.castShadow = true; tp.add(b); }
        const sh = new TT.Mesh(new TT.BoxGeometry(2.2, 2, 2.2), stone); sh.position.y = 7 + 1; tp.add(sh); const dr = new TT.Mesh(new TT.PlaneGeometry(.9, 1.3), new TT.MeshBasicMaterial({ color: 0x1a1208 })); dr.position.set(0, 7.65, 1.11); tp.add(dr);
        const st2 = new TT.Mesh(new TT.BoxGeometry(2, 7, 4), stone); st2.position.set(0, 3.2, 4.4); st2.rotation.x = -.62; tp.add(st2);
        tp.position.set(x, y, z); tp.rotation.y = -a - Math.PI / 2; tp.scale.setScalar(o * .9); g.add(tp); }
      { const sd = R() < .5 ? 1 : -1, pts = []; for (let i = 0; i <= 50; i++) { const t = i / 50, x = sd * (HW + 4 * u + t * 120), z = Math.sin(t * 5) * 8 * u * (1 - t) + t * 40; pts.push([x, z]); } const rv = ribbon(pts, 3 * u, '#2e9ab0', .05 * u, .1); rv.material = STD('gsRiver', { color: lin('#2e9ab0'), roughness: .08, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2 }); }
    }
    if (th === 'hills') {   // (2026-12-05 ユーザー：もっとオブジェクトを増やして見栄えよく) the resort: white villas with terracotta roofs up the coast, beach huts, a pier with boats, cypresses, flower beds by the clubhouse
      const vb = [], vr = [], hu = [], cy = [], bo = [];
      place(lo ? 10 : 18, 50, 150, (x, z) => { const s0 = seaOf(x, z); return s0 < .02 && s0 > -1 && fairAt(x, z).k < .05 && fairAt(x, z).gd > 8 * u && sstep(18, 60, x * .62 - z * .78) > .3; }).forEach(([x, z, r]) => { const y = height(x, z), ry = R() * 6, w = (2.2 + R() * 1.6) * o, d = (1.8 + R() * 1) * o, hh = (1.4 + (R() < .3 ? 1.3 : 0)) * o;
        vb.push([x, y, z, w, hh, d, ry, hz(C(['#fbf6ec', '#f4ead8', '#fff9f0'][(R() * 3) | 0]), r)]); vr.push([x, y + hh, z, w * .58, .9 * o, d * .58, ry + Math.PI / 4, hz(C(['#c8643a', '#b85a34', '#d27a4a'][(R() * 3) | 0]), r)]); });
      place(lo ? 8 : 14, 20, 110, (x, z) => { const s0 = seaOf(x, z); return s0 > .05 && s0 < .16; }).forEach(([x, z, r]) => { const y = Math.max(height(x, z), -.4 * u), ry = R() * 6;
        hu.push([x, y, z, 1 * o, .9 * o, 1 * o, ry, hz(C(['#f4f0e6', '#ffd9a0', '#bfe6f6'][(R() * 3) | 0]), r)]); vr.push([x, y + .9 * o, z, .8 * o, .5 * o, .8 * o, ry + Math.PI / 4, hz(C('#6fb6d8'), r)]); });
      flank(lo ? 16 : 30, 1.8 * u, 6 * u, (x, z) => seaOf(x, z) < .05 && fbm(N1, x / (6 * u), z / (6 * u), 2) < .4).forEach(([x, z, r]) => cy.push([x, height(x, z), z, .28 * o, (2 + R() * 1.4) * o, .28 * o, R() * 6, hz(C(['#2f6b3a', '#3a7a3f'][(R() * 2) | 0]), r)]));
      place(lo ? 4 : 8, 70, 200, (x, z) => seaOf(x, z) > .9).forEach(([x, z, r]) => { const ry = R() * 6; bo.push([x, -.62 * u, z, .6 * o, .3 * o, 1.6 * o, ry, hz(C(['#ffffff', '#ff6f61', '#3fb6e8'][(R() * 3) | 0]), r)]); });
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsVilla', { color: 0xffffff, roughness: .85 }), vb.concat(hu, bo), true);
      inst(G1('sHip', () => new TT.ConeGeometry(1, 1, 4).translate(0, .5, 0)), STD('gsTerra', { color: 0xffffff, roughness: .7, flatShading: true }), vr, true);
      inst(G1('sCyp', () => new TT.ConeGeometry(1, 1, 6).translate(0, .5, 0)), STD('gsPn', {}), cy, true);
    }
    if (th === 'toy') {   // (2026-12-05 ユーザー：おもちゃ箱のクオリティを見直し) the nursery itself: two walls with striped paper and a window, a skirting board, a round rug, a shelf of books, picture frames, a lamp
      const RW = rIn + 34 * u, WH = 46 * u, room = new TT.Group();
      const wp = X.canvasTex('gtoyWall', 256, 256, c => { c.fillStyle = '#fff3e0'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { c.fillStyle = i & 1 ? '#ffe2c2' : '#fff3e0'; c.fillRect(i * 32, 0, 32, 256); } c.fillStyle = 'rgba(255,170,140,.5)'; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(i * 64 + 16 + (j & 1) * 32, j * 32 + 16, 5, 0, 7); c.fill(); } }, 1);
      wp.repeat.set(10, 3);
      for (const [px, pz, ry] of [[0, -RW, 0], [-RW * 1.1, 0, Math.PI / 2]]) { const w2 = new TT.Mesh(new TT.PlaneGeometry(RW * 2.4, WH), STD('gsWall', { color: 0xffffff, map: wp, roughness: .95 })); w2.position.set(px, WH / 2, pz); w2.rotation.y = ry; room.add(w2);
        const sk = new TT.Mesh(new TT.BoxGeometry(RW * 2.4, 2.2 * u, .6 * u), STD('gsSkirt', { color: lin('#ffffff'), roughness: .6 })); sk.position.set(px, 1.1 * u, pz); sk.rotation.y = ry; if (ry) sk.position.x += .3 * u; else sk.position.z += .3 * u; room.add(sk); }
      { const sky2 = X.canvasTex('gtoyWin', 128, 128, c => { const g2 = c.createLinearGradient(0, 0, 0, 128); g2.addColorStop(0, '#7fc4f0'); g2.addColorStop(1, '#d8f0ff'); c.fillStyle = g2; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; for (const [x, y, r] of [[30, 40, 14], [44, 36, 18], [60, 42, 12], [90, 80, 12], [104, 76, 16]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }, 1);
        const wn = new TT.Mesh(new TT.PlaneGeometry(26 * u, 20 * u), new TT.MeshBasicMaterial({ map: sky2 })); wn.position.set(RW * .35, WH * .58, -RW + .2); room.add(wn);
        const fr = STD('gsFrame', { color: lin('#ffffff'), roughness: .5 }); for (const [w3, h3, x3, y3] of [[27 * u, 1.2 * u, 0, 10 * u], [27 * u, 1.2 * u, 0, -10 * u], [1.2 * u, 21 * u, 13 * u, 0], [1.2 * u, 21 * u, -13 * u, 0], [1 * u, 20 * u, 0, 0], [26 * u, 1 * u, 0, 0]]) { const b3 = new TT.Mesh(new TT.BoxGeometry(w3, h3, .8 * u), fr); b3.position.set(RW * .35 + x3, WH * .58 + y3, -RW + .5); room.add(b3); }
        for (const sd of [-1, 1]) { const cu = new TT.Mesh(new TT.BoxGeometry(6 * u, 26 * u, .6 * u), STD('gsCurt', { color: lin('#ff9ab8'), roughness: .9 })); cu.position.set(RW * .35 + sd * 16 * u, WH * .55, -RW + 1); room.add(cu); } }
      { const sh = new TT.Group(), wd = STD('gsShelf', { color: lin('#e8c08a'), roughness: .8 }); for (let k = 0; k < 3; k++) { const b3 = new TT.Mesh(new TT.BoxGeometry(22 * u, .8 * u, 6 * u), wd); b3.position.y = 6 * u + k * 8 * u; sh.add(b3); for (let i = 0; i < 9; i++) { const bk = new TT.Mesh(new TT.BoxGeometry(1.6 * u, (4 + Math.random() * 2.5) * u, 4.6 * u), STD('gsBook-' + (i % 5), { color: lin(['#ff6a5a', '#3fb6e8', '#ffc61a', '#6fcf5a', '#b46bff'][i % 5]), roughness: .7 })); bk.geometry.translate(0, bk.geometry.parameters.height / 2, 0); bk.position.set(-9 * u + i * 2 * u, 6.4 * u + k * 8 * u, 0); sh.add(bk); } }
        for (const sd of [-1, 1]) { const sp = new TT.Mesh(new TT.BoxGeometry(.8 * u, 26 * u, 6 * u), wd); sp.position.set(sd * 11 * u, 13 * u, 0); sh.add(sp); }
        sh.position.set(-RW * .4, 0, -RW + 3.2 * u); room.add(sh); }
      for (const [fx, fy, cc] of [[-RW * 1.1 + .4, WH * .55, '#ffd23f'], [-RW * 1.1 + .4, WH * .5, '#7ad06a']].slice(0, 1).concat([[RW * -.85, WH * .6, '#3fb6e8']])) void fx;
      { const pf = X.canvasTex('gtoyPic', 128, 96, c => { c.fillStyle = '#fffdf5'; c.fillRect(0, 0, 128, 96); c.fillStyle = '#7fc4f0'; c.fillRect(8, 8, 112, 50); c.fillStyle = '#6fcf5a'; c.fillRect(8, 58, 112, 30); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(96, 26, 10, 0, 7); c.fill(); c.fillStyle = '#ff6a5a'; c.fillRect(30, 44, 26, 24); c.beginPath(); c.moveTo(26, 46); c.lineTo(43, 30); c.lineTo(60, 46); c.fill(); }, 1);
        const pic = new TT.Mesh(new TT.PlaneGeometry(14 * u, 10.5 * u), new TT.MeshStandardMaterial({ map: pf, roughness: .8 })); pic.position.set(-RW * 1.1 + .3, WH * .6, -RW * .2); pic.rotation.y = Math.PI / 2; room.add(pic);
        const pfr = new TT.Mesh(new TT.BoxGeometry(.6 * u, 12 * u, 15.6 * u), STD('gsShelf', {})); pfr.position.set(-RW * 1.1 + .1, WH * .6, -RW * .2); room.add(pfr); }
      g.add(room);
      const rug = new TT.Mesh(new TT.CylinderGeometry(rIn + 11 * u, rIn + 11 * u, .02 * u, 48), STD('gsRug', { color: lin('#ffffff'), roughness: 1, map: X.canvasTex('gtoyRug', 256, 256, c => { const cs = ['#ffb0c8', '#ffe08a', '#ffd0a8', '#c8f0b0', '#e6c8ff']; for (let i = 8; i > 0; i--) { c.fillStyle = cs[i % 5]; c.beginPath(); c.arc(128, 128, i * 16, 0, 7); c.fill(); } }) }));
      rug.position.y = .004 * u; rug.material.polygonOffset = true; rug.material.polygonOffsetFactor = -1; rug.material.polygonOffsetUnits = -4; rug.scale.x = 1.15; rug.receiveShadow = true; g.add(rug);
      { const lp = new TT.Group(); const st = new TT.Mesh(new TT.CylinderGeometry(.5 * u, .8 * u, 22 * u, 10), STD('gsLampS', { color: lin('#ffffff'), roughness: .4 })); st.position.y = 11 * u; lp.add(st); const sd2 = new TT.Mesh(new TT.CylinderGeometry(3.5 * u, 6 * u, 6 * u, 18, 1, true), STD('gsLampH', { color: lin('#ffd8a0'), roughness: .7, emissive: lin('#ffb060'), emissiveIntensity: .5, side: TT.DoubleSide })); sd2.position.y = 23 * u; lp.add(sd2); lp.position.set(RW * .9, 0, -RW * .75); g.add(lp); }
    }
    // ---------- (第2弾) the haunted manor, the reef, the sky islands, the toy box ----------
    if (th === 'haunt') {   // the manor on its hill with lit windows, a graveyard, dead trees, a big pale moon, an iron fence, will-o'-the-wisps
      const tb = [], dt = [], db = [], wp = [], fc = [];
      flank(lo ? 30 : 60, 1 * u, 8 * u).concat(place(lo ? 40 : 80, rIn + 1.5 * u, 40 * u)).forEach(([x, z, r]) => { const y = height(x, z), k = R();
        if (k < .55) tb.push([x, y, z, (.3 + R() * .15) * o, (.45 + R() * .3) * o, .1 * o, R() * .6 - .3 + (R() < .5 ? 0 : Math.PI), hz(C(['#7a7684', '#8a8694', '#6a6674'][(R() * 3) | 0]), r), (R() - .5) * .25]);
        else { const hh = (2.5 + R() * 2) * o; dt.push([x, y, z, .12 * o, hh, .12 * o, R() * 6, hz(C('#2a2420'), r)]); for (let i = 0; i < 3; i++) db.push([x, y + hh * (.6 + R() * .35), z, .04 * o, (.8 + R()) * o, .04 * o, R() * 6, hz(C('#2a2420'), r), .7 + R() * .5]); } });
      place(lo ? 12 : 24, rIn + 1 * u, 14 * u).forEach(([x, z]) => wp.push([x, height(x, z) + (1 + R() * 2) * o, z, .14 * o, .14 * o, .14 * o, 0]));
      for (const sd of [-1, 1]) for (let i = -18; i <= 18; i++) { const x = sd * (HW + 1.1 * u), z = i * .9 * o; fc.push([x, height(x, z), z, .05 * o, (.9 + (i & 1) * .15) * o, .05 * o, 0, C('#1a1a20')]); }
      inst(G1('sTomb', () => { const q = new TT.CylinderGeometry(1, 1, 1, 10, 1, false, 0, Math.PI); q.rotateX(Math.PI / 2); q.rotateZ(Math.PI / 2); q.scale(1, 1, 1); const b2 = new TT.BoxGeometry(2, 1.4, 1).translate(0, .7, 0); return mergeG([[b2, new TT.Matrix4()], [new TT.CylinderGeometry(1, 1, 1, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), new TT.Matrix4().makeTranslation(0, 1.4, 0)]]); }), STD('gsTomb', { color: 0xffffff, roughness: .95 }), tb, true);
      inst(G1('jTrunk', () => new TT.CylinderGeometry(.6, 1, 1, 6).translate(0, .5, 0)), STD('gsDead', { color: 0xffffff, roughness: .9 }), dt.concat(fc), true);
      inst(G1('sBranch', () => new TT.CylinderGeometry(.5, 1, 1, 4).translate(0, .5, 0)), STD('gsDead', {}), db, false);
      inst(G1('sGlow', () => new TT.SphereGeometry(1, 8, 6)), new TT.MeshBasicMaterial({ color: lin('#c8a8ff') }), wp, false);
      { const a = R() * 6.283, r = rIn + 22 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), mn = new TT.Group(), st = STD('gsManor', { color: lin('#4a4656'), roughness: .9 }), rf = STD('gsManorR', { color: lin('#23202c'), roughness: .8, flatShading: true }), lt = new TT.MeshBasicMaterial({ color: lin('#ffcf6a') });
        const body = new TT.Mesh(new TT.BoxGeometry(14, 7, 7), st); body.position.y = 3.5; mn.add(body);
        const roof = new TT.Mesh(new TT.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), rf); roof.scale.set(15, 4, 4.4); roof.position.y = 7 + 1.3; mn.add(roof);
        for (const sd of [-1, 1]) { const tw = new TT.Mesh(new TT.CylinderGeometry(2, 2, 11, 10), st); tw.position.set(sd * 8, 5.5, 0); mn.add(tw); const cn = new TT.Mesh(new TT.ConeGeometry(2.6, 5, 10), rf); cn.position.set(sd * 8, 13.5, 0); mn.add(cn); }
        for (let i = 0; i < 8; i++) { if (R() < .3) continue; const w2 = new TT.Mesh(new TT.PlaneGeometry(1, 1.4), lt); w2.position.set(-5.5 + (i % 4) * 3.6, 2.3 + (i >> 2) * 3, 3.52); mn.add(w2); }
        mn.position.set(x, y, z); mn.rotation.y = -a - Math.PI / 2; mn.scale.setScalar(o * .8); mn.traverse(m2 => { if (m2.isMesh) m2.castShadow = true; }); g.add(mn); }
      const moon2 = new TT.Mesh(new TT.CircleGeometry(16, 40), new TT.MeshBasicMaterial({ color: lin('#fff6d8'), fog: false })); moon2.position.set(90, 110, -230); moon2.lookAt(0, 0, 0); g.add(moon2);
      const halo = new TT.Mesh(new TT.CircleGeometry(30, 40), new TT.MeshBasicMaterial({ color: lin('#c8b8ff'), transparent: true, opacity: .25, fog: false })); halo.position.set(89, 110, -231); halo.lookAt(0, 0, 0); g.add(halo);
    }
    if (th === 'reef') {   // coral in reds, oranges and violet, kelp swaying, anemones, a sunken ship, fish in shoals, light rays from above
      const co = [], ck = [], an = [], fi = [], kp = [];
      flank(lo ? 50 : 100, .8 * u, 9 * u).concat(place(lo ? 80 : 160, rIn + 1.5 * u, 110)).forEach(([x, z, r]) => { const y = height(x, z), k = R(), cc = hz(C(['#ff6a5a', '#ff9a3a', '#c86fff', '#ff5aa0', '#ffd23f', '#5ad0c8'][(R() * 6) | 0]), r);
        if (k < .4) co.push([x, y, z, (.3 + R() * .5) * o, (.5 + R() * .7) * o, (.3 + R() * .5) * o, R() * 6, cc]);
        else if (k < .65) ck.push([x, y, z, (.4 + R() * .6) * o, (.25 + R() * .3) * o, (.4 + R() * .6) * o, R() * 6, cc]);
        else if (k < .85) an.push([x, y, z, .25 * o, .35 * o, .25 * o, R() * 6, cc]);
        else { const hh = (2 + R() * 3) * o; kp.push([x, y, z, .12 * o, hh, .12 * o, R() * 6, hz(C(['#5a7a2a', '#3f8a4a'][(R() * 2) | 0]), r)]); } });
      for (let k = 0; k < (lo ? 6 : 12); k++) { const a = R() * 6.283, r = rIn + (4 + R() * 30) * u, cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = (2 + R() * 6) * o, cc = C(['#ffd23f', '#3fb6e8', '#ff8a3a', '#ffffff'][(R() * 4) | 0]), dir = R() * 6;
        for (let i = 0; i < 8; i++) fi.push([cx + (R() - .5) * 3 * o, cy + (R() - .5) * o, cz + (R() - .5) * 3 * o, .1 * o, .18 * o, .32 * o, dir, cc]); }
      inst(G1('sCoral', () => new TT.ConeGeometry(1, 2, 5).translate(0, 1, 0)), STD('gsCoral', { color: 0xffffff, roughness: .8, flatShading: true }), co, true);
      inst(G1('sBushS2', () => new TT.SphereGeometry(1, 6, 3, 0, 6.283, 0, Math.PI * .6)), STD('gsBrain', { color: 0xffffff, roughness: .9, flatShading: true }), ck, true);
      inst(G1('sAnem', () => new TT.CylinderGeometry(1, .6, 1, 8).translate(0, .5, 0)), STD('gsAnem', { color: 0xffffff, roughness: .7 }), an, false);
      inst(G1('sFish', () => new TT.OctahedronGeometry(1, 0)), STD('gsFish', { color: 0xffffff, roughness: .5, metalness: .2 }), fi, false);
      inst(G1('jTrunk', () => new TT.CylinderGeometry(.6, 1, 1, 6).translate(0, .5, 0)), STD('gsKelp', { color: 0xffffff, roughness: .85 }), kp, false);
      { const a = R() * 6.283, r = rIn + 18 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z), sh = new TT.Group(), wd = STD('gsWreck', { color: lin('#5a4a3a'), roughness: .95 });
        const hull = new TT.Mesh(new TT.CylinderGeometry(3, 2.2, 16, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), wd); hull.position.y = 1.8; hull.rotation.x = Math.PI; sh.add(hull);
        const mast = new TT.Mesh(new TT.CylinderGeometry(.25, .3, 10, 6), wd); mast.position.set(1, 5, 0); mast.rotation.z = .5; sh.add(mast);
        sh.position.set(x, y, z); sh.rotation.set(.15, -a, .25); sh.scale.setScalar(o * .7); sh.traverse(m2 => { if (m2.isMesh) m2.castShadow = true; }); g.add(sh); }
      // the water itself: a blue veil round the course that deepens everything beyond it (the open sea fades to blue)
      for (const [rr, op] of [[55, .35], [95, .45], [150, .6]]) { const v = new TT.Mesh(new TT.SphereGeometry(rr, 24, 12), new TT.MeshBasicMaterial({ color: lin('#1a6a98'), transparent: true, opacity: op, side: TT.BackSide, depthWrite: false, fog: false })); v.renderOrder = -1; g.add(v); }
      const rays = []; for (let k = 0; k < 10; k++) { const a = R() * 6.283, r = 30 + R() * 120; rays.push([Math.cos(a) * r, 0, Math.sin(a) * r, 3 + R() * 5, 160, .4, R() * 3]); }
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), new TT.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: .07, depthWrite: false, fog: false }), rays, false);
    }
    if (th === 'sky') {   // floating islands with rocky undersides, a sea of cloud below, balloons, birds, a sky castle on a far island
      land.visible = false;
      const cl = []; for (let k = 0; k < (lo ? 90 : 160); k++) { const a = R() * 6.283, r = 20 + Math.sqrt(R()) * 260; cl.push([Math.cos(a) * r, -40 - R() * 25, Math.sin(a) * r, 18 + R() * 22, 7 + R() * 6, 18 + R() * 22, R() * 6]); }
      inst(G1('sCloud0', () => new TT.IcosahedronGeometry(1, 0)), STD('gsCloudS', { color: lin('#ffffff'), roughness: 1, flatShading: true }), cl, false);
      const isl = [], it = []; for (let k = 0; k < (lo ? 8 : 14); k++) { const a = R() * 6.283, r = rIn + 10 + R() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -10 + R() * 40, s2 = 3 + R() * 9; isl.push([x, y, z, s2, s2 * 1.3, s2, R() * 6, hz(C('#ffffff'), r)]); it.push([x, y + .1, z, s2 * .95, .8, s2 * .95, 0, hz(C('#6ab84a'), r)]); }
      inst(G1('sIsl', () => new TT.ConeGeometry(1, 1, 8, 2).rotateX(Math.PI).translate(0, -.5, 0)), STD('gsUnder', {}), isl, true);
      inst(G1('sDisc', () => new TT.CylinderGeometry(1, 1, 1, 28)), STD('gsIslTop', { color: 0xffffff, roughness: .9 }), it, false);
      const bl = [], bs = []; for (let k = 0; k < 7; k++) { const a = R() * 6.283, r = rIn + 15 * u + R() * 80, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 10 + R() * 30; bl.push([x, y, z, 3, 3.6, 3, 0, C(['#ff6a5a', '#ffd23f', '#3fb6e8', '#b46bff'][(R() * 4) | 0])]); bs.push([x, y - 4.2, z, 1, .8, 1, 0, C('#8a5a3a')]); }
      inst(G1('sGlow', () => new TT.SphereGeometry(1, 8, 6)), STD('gsBalloon', { color: 0xffffff, roughness: .5 }), bl, true);
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsBasket', { color: 0xffffff, roughness: .9 }), bs, false);
      { const a = R() * 6.283, r = 150, x = Math.cos(a) * r, z = Math.sin(a) * r, cs = new TT.Group(), st = STD('gsCastle', { color: lin('#f4f0e6'), roughness: .8 }), rf = STD('gsCastleR', { color: lin('#3f6fd1'), roughness: .6 });
        const base = new TT.Mesh(new TT.ConeGeometry(18, 26, 9).rotateX(Math.PI), STD('gsUnder', {})); base.position.y = -13; cs.add(base);
        const top = new TT.Mesh(new TT.CylinderGeometry(18, 18, 1.5, 24), STD('gsCastleG', { color: lin('#6ab84a'), roughness: .9 })); cs.add(top);
        for (const [ox, oz, hh] of [[0, 0, 22], [-8, 4, 14], [8, -3, 16], [3, 8, 11]]) { const tw = new TT.Mesh(new TT.CylinderGeometry(2.6, 3, hh, 10), st); tw.position.set(ox, hh / 2, oz); cs.add(tw); const cn = new TT.Mesh(new TT.ConeGeometry(3.6, 6, 10), rf); cn.position.set(ox, hh + 3, oz); cs.add(cn); }
        cs.position.set(x, 30, z); g.add(cs); }
    }
    if (th === 'toy') {   // the nursery: a wooden floor, a rug of bright squares, building blocks, a teddy bear, a ball, crayons, a toy train on its track
      const bk = [], cy = [], bt = [];
      place(lo ? 30 : 60, rIn + 1.2 * u, 40 * u).concat(flank(lo ? 14 : 26, 1 * u, 5 * u)).forEach(([x, z, r]) => { const s2 = (.6 + R() * .7) * o * 1.6; bk.push([x, 0, z, s2, s2, s2, R() * 6, C(['#ff5a5a', '#ffc61a', '#3fb6e8', '#6fcf5a', '#b46bff', '#ff8a2a'][(R() * 6) | 0])]); if (R() < .3) bk.push([x, s2, z, s2 * .9, s2 * .9, s2 * .9, R() * 6, C(['#ff5a5a', '#ffc61a', '#3fb6e8', '#6fcf5a'][(R() * 4) | 0])]); });
      place(lo ? 8 : 16, rIn + 2 * u, 30 * u).forEach(([x, z]) => { const a = R() * 6; cy.push([x, .25 * o, z, .25 * o, 3 * o, .25 * o, a, C(['#ff5a5a', '#ffc61a', '#3fb6e8', '#6fcf5a', '#b46bff'][(R() * 5) | 0]), Math.PI / 2]); });
      inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsToyB', { color: 0xffffff, roughness: .55 }), bk, true);
      inst(G1('sCylT', () => new TT.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0)), STD('gsCrayon', { color: 0xffffff, roughness: .6 }), cy, true);
      { const a = R() * 6.283, r = rIn + 12 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, tb = new TT.Group(), fur = STD('gsBear', { color: lin('#b87a42'), roughness: .95 }), sn = STD('gsBearS', { color: lin('#e8c89a'), roughness: .9 }), ey = STD('gsBearE', { color: lin('#1a1410'), roughness: .3 });
        const body = new TT.Mesh(new TT.SphereGeometry(3, 14, 10), fur); body.position.y = 3; body.scale.set(1, 1.15, .9); tb.add(body);
        const head = new TT.Mesh(new TT.SphereGeometry(2.2, 14, 10), fur); head.position.y = 7.2; tb.add(head);
        for (const sd of [-1, 1]) { const ear = new TT.Mesh(new TT.SphereGeometry(.8, 10, 8), fur); ear.position.set(sd * 1.6, 9, 0); tb.add(ear); const e2 = new TT.Mesh(new TT.SphereGeometry(.25, 8, 6), ey); e2.position.set(sd * .8, 7.6, 1.95); tb.add(e2); const arm = new TT.Mesh(new TT.SphereGeometry(1, 10, 8), fur); arm.scale.set(.9, 1.6, .9); arm.position.set(sd * 3, 3.8, .6); tb.add(arm); const leg = new TT.Mesh(new TT.SphereGeometry(1.2, 10, 8), fur); leg.scale.set(1, .8, 1.5); leg.position.set(sd * 1.7, .8, 1.6); tb.add(leg); }
        const mz = new TT.Mesh(new TT.SphereGeometry(.9, 10, 8), sn); mz.position.set(0, 6.8, 1.8); mz.scale.z = .7; tb.add(mz); const no = new TT.Mesh(new TT.SphereGeometry(.3, 8, 6), ey); no.position.set(0, 7.1, 2.4); tb.add(no);
        tb.position.set(x, 0, z); tb.rotation.y = -a - Math.PI / 2; tb.scale.setScalar(o * .9); tb.traverse(m2 => { if (m2.isMesh) m2.castShadow = true; }); g.add(tb); }
      { const a = R() * 6.283, r = rIn + 7 * u, x = Math.cos(a) * r, z = Math.sin(a) * r, bt2 = new TT.Mesh(new TT.SphereGeometry(1.6 * o, 20, 14), STD('gsToyBall', { color: lin('#ff5a5a'), roughness: .35 })); bt2.position.set(x, 1.6 * o, z); bt2.castShadow = true; g.add(bt2);
        const st2 = new TT.Mesh(new TT.TorusGeometry(1.62 * o, .18 * o, 6, 28), STD('gsToyBallS', { color: lin('#ffffff'), roughness: .35 })); st2.position.copy(bt2.position); st2.rotation.x = .6; g.add(st2); }
      { const R2 = rIn + 15 * u, trk = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.283; trk.push([Math.cos(a) * R2 * 1.15, Math.sin(a) * R2]); } ribbon(trk, .5 * u, '#a06a3a', .02 * u); ribbon(trk, .32 * u, '#d9b88a', .03 * u);
        for (let i = 0; i < 4; i++) { const a = .3 + i * .09, x = Math.cos(a) * R2 * 1.15, z = Math.sin(a) * R2; bt.push([x, .1 * o, z, .8 * o, .9 * o, 1.4 * o, -a, C(['#ff5a5a', '#3fb6e8', '#ffc61a', '#6fcf5a'][i])]); }
        inst(G1('sBox0', () => new TT.BoxGeometry(1, 1, 1).translate(0, .5, 0)), STD('gsToyB', {}), bt, true); }
    }
    g.userData.dbg = { fair: fair.length, rIn, u };
    void K;
    return g;
  }

  /* ---------- the showcase (the portal's table): the chosen course's first hole, a ball on the fairway ---------- */
  const lookNow = () => X.BOARDS && X.BOARDS.golf ? X.BOARDS.golf.get() : 'hills';
  X.MODELS.golf = function (live, look) {
    const H = window.GolfHoles, Eg = E(); look = live && LOOKS.includes(look) ? look : live ? lookNow() : 'hills';   // (2026-12-05 ユーザー：3Dビューに戻ったら基本のコースに) the table's showcase is always the first course
    if (!H || !Eg) return new (T().Group)();
    const c = (H.courses || []).find(x => x.id === look) || H.courses[0], h = H.holes[c.holes.find(id => H.holes[id] && H.holes[id].par === 3) || c.holes[0]];   // (a par 3: compact on the table)
    const g = build(h);
    if (!live) {
      const U = g.userData, b = ball(0), [tx, ty] = Eg.prep(h)._tee; const x = tx * .5 + h.cup[0] * .5, y = ty * .55 + h.cup[1] * .45, z = Eg.ground(h, x, y);
      const w = U.xz(x, y); b.position.set(w[0], U.wy(z > -1e8 ? z : 0), w[1]); b.scale.setScalar(U.K); g.add(b);
      U.viewK = .78;   // (2026-12-09 ユーザー「3Dビューも盤が少し小さめ」: a loose cluster of tiles, longer than wide — its box is mostly air, so the showcase frames it closer: table3d.js boardR)
    }
    return g;
  };
  X.golf = { fadeProp, build, ball, item, scenery, flow, flagWave, sea, mill, waterize, lavaize, WT, THEME, LOOKS, BASE, BALLC, SKC };
})();
