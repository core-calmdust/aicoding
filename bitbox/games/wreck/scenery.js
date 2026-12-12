/* DEMOLITION DROP — the buildings, painted (claude/bitbox-wreck-spec.md §8). Loaded before game.js, which calls
   WreckScenery.install(G). Each floor's still parts are baked once into a 240×64 canvas: the room (ceiling, walls, the
   view out of the windows, the set dressing of that room, light and shadow, the damage), the furniture tops and the
   building's frame. The city outside is one panorama per stage, seen through every window: lower floors look at it
   from lower down. Per frame on top: flickering lamps, blinking lights and screens, dust sifting from the cracks,
   the slab (it changes), the collapse front and its dust. Colours only from BB.PAL; light and shade are ordered
   dither (4×4 Bayer), never alpha blends. Nothing here may call Math.random: the demo player replays frames. */
(function () {
'use strict';
const { D, PAL } = BB;
const SW = 240, RH = 56, VY = 16, VH = 292;

/* ---------------- tools ---------------- */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TILES = new Map(), PATS = new WeakMap();
function tile(c, lv, ph) {
  const key = c + '|' + lv + '|' + (ph & 3); let t = TILES.get(key); if (t) return t;
  t = document.createElement('canvas'); t.width = t.height = 4; const x = t.getContext('2d'); x.fillStyle = PAL[c] || c;
  for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) if (BAYER[yy * 4 + ((xx + ph) & 3)] < lv) x.fillRect(xx, yy, 1, 1);
  TILES.set(key, t); return t;
}
// an ordered dither of colour c over a box: lv 0 (nothing) .. 16 (solid)
function dith(x, y, w, h, c, lv, ph) {
  lv = Math.round(lv); if (lv <= 0 || w <= 0 || h <= 0) return; if (lv >= 16) { D.rect(x, y, w, h, c); return; }
  const g = D.g; let m = PATS.get(g); if (!m) { m = new Map(); PATS.set(g, m); }
  const key = c + '|' + lv + '|' + ((ph || 0) & 3); let p = m.get(key); if (!p) { p = g.createPattern(tile(c, lv, ph || 0), 'repeat'); m.set(key, p); }
  g.fillStyle = p; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
// a vertical ramp of dither from lv0 to lv1 in steps of 2 px
function vramp(x, y, w, h, c, lv0, lv1) { for (let k = 0; k < h; k += 2) dith(x, y + k, w, Math.min(2, h - k), c, lv0 + (lv1 - lv0) * k / Math.max(1, h - 1)); }
function hramp(x, y, w, h, c, lv0, lv1) { for (let k = 0; k < w; k += 2) dith(x + k, y, Math.min(2, w - k), h, c, lv0 + (lv1 - lv0) * k / Math.max(1, w - 1)); }
const R = (x, y, w, h, c) => D.rect(x, y, w, h, c), P = (x, y, c) => D.px(x, y, c);
function line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) P(Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)), c); }
function disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); R(cx - w, cy + y, w * 2 + 1, 1, c); } }
function ell(cx, cy, rx, ry, c, lv) { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); if (lv == null) R(cx - w, cy + y, w * 2 + 1, 1, c); else dith(cx - w, cy + y, w * 2 + 1, 1, c, lv); } }
// a cone of lamp light down a wall: three nested cones, brighter inside
function cone(cx, y0, h, w0, w1, c, lv) {
  // only a soft halo around the fitting: wide dithered beams read as noise at this size
  ell(Math.round(cx), Math.round(y0) + 2, Math.round(w0 + 6), 5, c, 3); ell(Math.round(cx), Math.round(y0) + 1, Math.round(w0 + 2), 3, c, 6);
}
// a pool of light: an ellipse in three rings
function pool(cx, cy, rx, ry, c, lv) { ell(cx, cy, rx, ry, c, lv * 0.4); ell(cx, cy, rx * 0.7, ry * 0.7, c, lv * 0.7); ell(cx, cy, rx * 0.4, ry * 0.4, c, lv); }
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
function txt(s, x, y, c, o) { D.text(s, x, y, c, Object.assign({ sh: false }, o || {})); }
// small 3×5 letters for signs (A-Z 0-9 and a few marks); BB.FONT is 7×7, too big for a door plate
const MINI = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '-': '000000111000000', '!': '010010010000010', '$': '011110010011110', '.': '000000000000010', '%': '101001010100101', '&': '010101010101011', ' ': '000000000000000',
};
function mini(s, x, y, c) { s = String(s).toUpperCase(); for (let i = 0; i < s.length; i++) { const m = MINI[s[i]] || MINI[' ']; for (let k = 0; k < 15; k++) if (m[k] === '1') P(x + i * 4 + (k % 3), y + ((k / 3) | 0), c); } }
const miniW = s => String(s).length * 4 - 1;

/* ---------------- the looks of each building ---------------- */
// wall: base, dark, light, deep shadow; wain: the lower panel; trim: mouldings; floor: the finish on the slab; sky: the
// panorama's colours (top, mid, glow); con: the concrete of the slab (top, face, dark)
const LOOK = {
  hotel: { wall: ['r', 'e', 'q', 'f'], wain: ['e', 'f', 'd'], trim: ['m', 'n', 'o'], floor: ['q', 'r', 'm'], lamp: 'l', glow: 's',
    sky: ['1', 'I', 'H', 'v'], moon: 1, con: ['E', '8', '9'] },
  mart: { wall: ['4', '3', '5', '2'], wain: ['4', '3', '6'], trim: ['y', 'z', 'x'], floor: ['D', '8', 'E'], lamp: '7', glow: '6',
    sky: ['1', 'I', '2', 'u'], con: ['E', '8', '9'] },
  steel: { wall: ['I', '1', 'H', '1'], wain: ['9', '1', '8'], trim: ['n', 'o', 'm'], floor: ['F', 'e', 'E'], lamp: 'l', glow: 'H',
    sky: ['1', 'I', 'H', 'o'], moon: 2, con: ['8', '9', '1'] },
  tv: { wall: ['H', 'I', 'v', '1'], wain: ['I', '1', 'v'], trim: ['y', 'z', 'x'], floor: ['v', 'I', 'u'], lamp: 'x', glow: 'v',
    sky: ['1', 'I', 'A', 'z'], con: ['8', '9', '2'] },
  krush: { wall: ['2', '1', '3', 'I'], wain: ['1', 'I', '2'], trim: ['m', 'n', 'l'], floor: ['E', '8', 'm'], lamp: 'l', glow: '3',
    sky: ['1', 'I', 'r', 'q'], moon: 3, con: ['E', '8', '9'] },
};
const OPEN = { roof: 1, mroof: 1, sroof: 1, antenna: 1 };                         // no ceiling: the night sky
const NOWIN = { boiler: 1, stock: 1, vault: 1, server: 1, archive: 1, laundry: 1, security: 1, garage: 1, garagetop: 1, yard: 1, yardtop: 1, t_crate: 1 };

/* ---------------- the city outside: one panorama a stage ---------------- */
const PANH = 300;
function panorama(G) {
  const key = (G.S.tut ? 't' : 's') + G.S.stage + (G.S.tut ? G.S.tut.i : '');
  if (G._pan && G._pan.key === key) return G._pan.c;
  const th = G.def().theme, lk = LOOK[th], c = document.createElement('canvas'); c.width = SW; c.height = PANH;
  const g = c.getContext('2d'), prev = D.use(g), r = rng(91 + G.S.stage * 17 + (th.length * 5));
  // sky: deep at the top, the city's glow near the horizon
  R(0, 0, SW, PANH, lk.sky[0]);
  vramp(0, 30, SW, 120, lk.sky[1], 2, 16); R(0, 150, SW, PANH - 150, lk.sky[1]);
  vramp(0, 120, SW, 110, lk.sky[2], 0, 14); R(0, 230, SW, 70, lk.sky[2]);
  vramp(0, 190, SW, 70, lk.sky[3], 0, 7);
  // stars, a few twinkling bigger ones
  for (let i = 0; i < 90; i++) { const x = (r() * SW) | 0, y = (r() * 150) | 0; P(x, y, r() < 0.2 ? '7' : r() < 0.5 ? '6' : '4'); }
  for (let i = 0; i < 5; i++) { const x = 10 + (r() * 220) | 0, y = 6 + (r() * 80) | 0; P(x, y, '7'); P(x - 1, y, '5'); P(x + 1, y, '5'); P(x, y - 1, '5'); P(x, y + 1, '5'); }
  // searchlights over downtown (tv) / the mall's sky beams
  if (th === 'tv' || th === 'mart') for (let k = 0; k < 3; k++) { const x0 = 40 + k * 80, tilt = (k - 1) * 0.5 + 0.2; for (let y = 230; y > 20; y -= 2) dith(x0 + (230 - y) * tilt - 2, y, 4 + (230 - y) / 40, 2, th === 'tv' ? 'z' : '4', 3); }
  // far skyline
  let x = -4;
  while (x < SW) { const w = 8 + (r() * 14) | 0, h = 40 + (r() * 70) | 0, top = PANH - 40 - h; R(x, top, w, PANH - top, '2'); if (r() < 0.3) R(x + (w >> 1), top - 8, 1, 8, '2'); for (let y = top + 3; y < PANH; y += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (r() < 0.18) P(xx, y, r() < 0.5 ? '3' : 'H'); x += w + 1; }
  // near skyline: blocks with lit windows, water towers, antennae with red lights
  x = -6;
  while (x < SW) {
    const w = 14 + (r() * 22) | 0, h = 20 + (r() * 90) | 0, top = PANH - h;
    R(x, top, w, h, '1'); R(x, top, 1, h, '2');
    const lit = [lk.trim[0], 'm', 'l', 'x', 'G'], kind = r();
    for (let y = top + 4; y < PANH - 2; y += 5) for (let xx = x + 3; xx < x + w - 2; xx += 4) { const q = r(); if (q < 0.34) R(xx, y, 2, 2, lit[(q * 15) | 0] || 'm'); else if (q < 0.4) R(xx, y, 2, 2, '3'); }
    if (kind < 0.25) { R(x + 4, top - 7, 7, 5, '1'); R(x + 5, top - 2, 1, 2, '1'); R(x + 9, top - 2, 1, 2, '1'); R(x + 4, top - 8, 7, 1, '2'); }
    else if (kind < 0.5) { R(x + (w >> 1), top - 14, 1, 14, '1'); P(x + (w >> 1), top - 15, 'p'); }
    else if (kind < 0.62) { R(x + 2, top - 3, w - 4, 3, '1'); R(x + 4, top - 5, w - 8, 2, '1'); }
    x += w + (r() < 0.3 ? 4 : 1);
  }
  // one of Mr. Krush's other jobs, burning in the distance
  const fx = 30 + (r() * 180) | 0; for (let k = 0; k < 6; k++) dith(fx - 10 + k, PANH - 120 - k * 6, 22 - k * 2, 6, k < 2 ? 'o' : 'v', 6 - k); for (let k = 0; k < 5; k++) P(fx - 4 + k * 2, PANH - 112 + (k % 2), 'n');
  // the street's glow at the very bottom
  vramp(0, PANH - 24, SW, 24, lk.trim[0], 0, 5);
  D.use(prev);
  G._pan = { key, c };
  return c;
}
// where a floor looks into the panorama: lower floors see the skyline higher up
const panY = (fi, n) => Math.min(PANH - RH, 18 + Math.round(fi * Math.min(9, 210 / Math.max(1, n))));
function view(G, fi, x, y, w, h) {
  const c = panorama(G), py = panY(fi, G.L.n) + y;
  D.g.drawImage(c, x, py, w, h, x, y, w, h);
}

function moon(lk, X) {
  if (!lk.moon) return;
  const mx = X([0, 186, 46, 196][lk.moon], 0), my = [0, 16, 14, 18][lk.moon], mc = [0, ['D', 'E', '7'], ['n', 'o', 'm'], ['p', 'q', 's']][lk.moon];
  ell(mx, my, 20, 16, mc[0], 2); ell(mx, my, 14, 12, mc[0], 3);
  disc(mx, my, 9, mc[0]); disc(mx - 2, my - 2, 7, mc[2]); P(mx + 3, my - 4, mc[1]); R(mx - 4, my + 2, 3, 2, mc[1]); R(mx + 2, my + 4, 2, 2, mc[1]); P(mx - 5, my - 2, mc[1]);
  if (lk.moon === 3) for (let k = 0; k < 3; k++) dith(mx - 24, my - 4 + k * 5, 48, 2, '1', 8);
}
/* ---------------- a room ---------------- */
function bake(G, fi, c) {
  const L = G.L, F = L.floors[fi], th = F.theme, lk = LOOK[th], S = G.S, name = F.name;
  const g = c.getContext('2d'), prev = D.use(g), r = rng(fi * 131 + S.stage * 7 + 3 + (S.round || 0) * 0);
  const meta = { lamps: [], blink: [], screens: [], dust: [], sparks: [], neon: [] };
  const mir = F.mir, X = (x, w) => mir ? SW - x - (w || 0) : x;   // mirrored rooms mirror the set dressing too
  const isPit = G.def().boss && fi >= L.n - 2;
  const open = OPEN[name] || (th === 'steel' && !isPit);
  // 1. the wall (or the sky)
  if (open) { view(G, fi, 0, 0, SW, RH); if (OPEN[name]) moon(lk, X); }
  else if (isPit) pitWall(G, F, lk, r, meta, fi);
  else wall(G, F, lk, r, fi, meta, X);
  if (!open) { dith(8, 4, 224, 2, '1', 8); dith(8, 6, 224, 2, '1', 4); dith(8, 8, 224, 2, '1', 2); }
  if (!open) ceiling(G, F, lk, r, fi, meta, X, isPit, 0);
  // 2. the room's own things
  ROOMS_ART[name] ? ROOMS_ART[name](G, F, lk, r, fi, meta, X) : null;
  if (th === 'steel' && !isPit) frameSteel(G, F, lk, r, fi, meta, X);
  // 3. the ceiling, its shadow and the lamps
  if (!open) ceiling(G, F, lk, r, fi, meta, X, isPit, 1);
  // 4. damage
  if (!open && !isPit) damage(G, F, lk, r, fi, meta);
  // 5. the floor's foot: a contact shadow
  if (!OPEN[name]) dith(8, RH - 4, 224, 4, '1', 5);
  // 6. furniture tops and blocks, from the tiles
  const K = G.K, r0 = fi * G.FR;
  for (let rr = 0; rr < 7; rr++) for (let cc = 1; cc < 29; cc++) {
    const k = L.g[(r0 + rr) * 30 + cc];
    if (k === K.ONE) { const left = L.g[(r0 + rr) * 30 + cc - 1] !== K.ONE, right = L.g[(r0 + rr) * 30 + cc + 1] !== K.ONE; furn(cc * 8, rr * 8, lk, F.f, left, right, rr, th, cc); }
    else if (k === K.BLOCK) block(cc * 8, rr * 8, lk, cc, rr, L.g[(r0 + rr - 1) * 30 + cc] !== K.BLOCK);
    else if (k === K.LADDER) ladder(cc * 8, rr * 8);
  }
  // 7. the exit door of the lobby
  if (L.exit && L.exit.floor === fi) exitDoor(L.exit.x, lk);
  // 8. the floor number, a stencilled plate
  const lab = G.flLabel(fi); if (!OPEN[name] || fi === 0) plate(lab, mir ? 14 : 196, 30, lk, th);
  // 9. the building's frame: concrete columns with a steel edge, cracked
  for (const x of [0, 232]) column(x, r, fi);
  D.use(prev);
  c.meta = meta;
  return c;
}

function wall(G, F, lk, r, fi, meta, X) {
  const th = F.theme, [w0, w1, w2, w3] = lk.wall;
  R(8, 0, 224, RH, w0);
  const name = F.name;
  if (th === 'hotel') {
    const tiles = { kitchen: ['E', '8', 'D'], spa: ['y', 'z', 'x'], laundry: ['5', '4', '6'] }[name];
    if (tiles) { R(8, 0, 224, RH, tiles[0]); for (let y = 6; y < RH; y += 6) R(8, y, 224, 1, tiles[1]); for (let y = 6; y < RH; y += 12) for (let x = 8; x < 232; x += 6) { R(x, y, 1, 6, tiles[1]); R(x + 3, y + 6, 1, 6, tiles[1]); } for (let x = 9; x < 232; x += 6) P(x, 7 + ((x >> 1) % 3) * 12, tiles[2]); R(8, 40, 224, 2, tiles[2]); return; }
    if (name === 'boiler') { brick(8, 0, 224, RH, 'e', 'd', 'f'); return; }
    if (name === 'bar') { R(8, 0, 224, RH, 'f'); for (let x = 8; x < 232; x += 12) { R(x, 0, 1, RH, 'e'); R(x + 1, 0, 1, RH, '1'); } return; }
    // damask: a repeating fleur in two tones, a dado rail, wood wainscot with raised panels, crown moulding
    for (let y = 4; y < 34; y += 12) for (let x = 8 + ((y / 12) % 2 ? 6 : 0); x < 232; x += 12) { P(x, y, w2); P(x - 1, y + 1, w2); P(x + 1, y + 1, w2); P(x, y + 2, w2); P(x - 2, y + 2, w1); P(x + 2, y + 2, w1); P(x, y + 3, w1); P(x, y + 4, w2); P(x - 1, y + 5, w1); P(x + 1, y + 5, w1); }
    R(8, 36, 224, 1, lk.trim[0]); R(8, 37, 224, 1, lk.trim[2]); R(8, 38, 224, RH - 38, lk.wain[0]);
    for (let x = 12; x < 228; x += 20) { R(x, 41, 16, 11, lk.wain[1]); R(x + 1, 42, 14, 9, lk.wain[0]); R(x + 1, 42, 14, 1, lk.wain[2]); R(x + 1, 42, 1, 9, lk.wain[2]); }
    R(8, RH - 3, 224, 3, 'f'); R(8, RH - 3, 224, 1, lk.wain[2]);
    return;
  }
  if (th === 'mart') {
    // a mall wall: pale panels, a bulkhead band for the shop signs, storefront glass below
    for (let x = 8; x < 232; x += 32) { R(x, 0, 1, RH, w1); R(x + 1, 0, 1, RH, w2); }
    R(8, 4, 224, 9, w1); R(8, 4, 224, 1, w2); R(8, 12, 224, 1, w3);
    if (name !== 'stock' && name !== 'mroof') {
      // storefront windows (dark glass with a shine and the shop's lit interior)
      for (let x = 12 + (fi % 2) * 8; x < 220; x += 52) { R(x, 16, 40, 34, '3'); R(x + 1, 17, 38, 32, '2'); vramp(x + 1, 17, 38, 32, lk.wall[2], 6, 0); for (let k = 0; k < 4; k++) line(x + 6 + k * 9, 48, x + 14 + k * 9, 18, '4'); R(x + 1, 47, 38, 2, '4'); R(x - 1, 50, 42, 2, lk.trim[1]); }
    }
    R(8, RH - 4, 224, 4, '3'); R(8, RH - 4, 224, 1, w2);
    return;
  }
  if (th === 'tv') {
    // acoustic panels: quilted squares, a neon strip at the dado
    for (let y = 2; y < 46; y += 11) for (let x = 8; x < 232; x += 14) { R(x, y, 13, 10, w1); R(x + 1, y + 1, 11, 8, w0); P(x + 6, y + 5, w1); R(x + 1, y + 1, 11, 1, w2); }
    R(8, 46, 224, 1, 'y'); R(8, 47, 224, 1, 'z'); dith(8, 43, 224, 3, 'z', 4); dith(8, 48, 224, 3, 'z', 3); R(8, 49, 224, RH - 49, '1');
    meta.neon.push({ x: 8, y: 46, w: 224, c: 'y', c2: 'x' });
    return;
  }
  if (th === 'krush') {
    // black marble: veins, slabs with gold seams, gold base
    for (let x = 8; x < 232; x += 28) { R(x, 0, 1, RH, lk.trim[1]); }
    for (let k = 0; k < 9; k++) { let x = 8 + r() * 224, y = 0; const dx = (r() - 0.5) * 1.6; for (let i = 0; i < 46; i++) { P(x, y, i % 7 < 5 ? w2 : '4'); x += dx + (r() - 0.5); y += 1; } }
    for (let k = 0; k < 40; k++) P(8 + (r() * 224) | 0, (r() * 46) | 0, '3');
    R(8, 44, 224, 1, lk.trim[0]); R(8, 45, 224, RH - 45, '1'); R(8, 46, 224, 1, lk.trim[1]); for (let x = 10; x < 232; x += 6) P(x, 50, lk.trim[1]);
    return;
  }
}
function brick(x0, y0, w, h, c0, c1, c2) {
  R(x0, y0, w, h, c2);
  for (let y = y0; y < y0 + h; y += 4) for (let x = x0 - ((y >> 2) % 2) * 4; x < x0 + w; x += 8) { const xx = Math.max(x0, x), ww = Math.min(x + 7, x0 + w) - xx; if (ww > 0) { R(xx, y, ww, 3, ((x * 7 + y * 3) % 5) ? c0 : c1); P(xx, y, c1); } }
}

function ceiling(G, F, lk, r, fi, meta, X, isPit, front) {
  const th = F.theme, name = F.name;
  if (front) return ceilingFront(G, F, lk, r, fi, meta, isPit);
  // the slab's underside, a cornice, and the shadow it throws down the wall
  R(8, 0, 224, 3, lk.con[2]); R(8, 3, 224, 1, '1');
  if (th === 'hotel' && !NOWIN[name]) { R(8, 3, 224, 2, lk.trim[1]); R(8, 3, 224, 1, lk.trim[0]); for (let x = 10; x < 232; x += 4) P(x, 4, lk.trim[2]); }
  if (th === 'krush') { R(8, 3, 224, 1, lk.trim[0]); }
  if (!lampFront(F, isPit)) lamps(F, lk, r, fi, meta, isPit);
}
function lampKind(F, isPit) {
  const th = F.theme, name = F.name;
  return isPit ? 'cage' : th === 'hotel' ? (name === 'ballroom' || name === 'banquet' || name === 'lobby' ? 'chand' : NOWIN[name] ? 'cage' : 'sconce') : th === 'mart' ? 'tube' : th === 'tv' ? (name === 'studio' || name === 'news' ? 'spot' : 'tube') : th === 'krush' ? (name === 'penthouse' || name === 'boardroom' ? 'chand' : name === 'garage' || name === 'garagetop' ? 'cage' : 'down') : 'cage';
}
const FILLED = { stock: 1, archive: 1, server: 1, security: 1, casino: 1, vault: 1 };   // rooms whose art covers the whole wall
const lampFront = (F, isPit) => { const k = lampKind(F, isPit); return k === 'chand' || k === 'spot' || !!FILLED[F.name]; };
function ceilingFront(G, F, lk, r, fi, meta, isPit) {
  if (FILLED[F.name]) { R(8, 0, 224, 3, lk.con[2]); R(8, 3, 224, 1, '1'); if (F.theme === 'krush') R(8, 3, 224, 1, lk.trim[0]); }
  if (lampFront(F, isPit)) lamps(F, lk, r, fi, meta, isPit);
}
function lamps(F, lk, r, fi, meta, isPit) {
  // the lamps: a fitting a theme, with its halo
  const kind = lampKind(F, isPit);
  const step = kind === 'chand' ? 80 : kind === 'tube' ? 56 : 60, x0 = 34 + ((fi * 13) % 3) * 6;
  for (let x = x0; x < 220; x += step) lamp(x, kind, lk, meta, r);
}
function lamp(x, kind, lk, meta, r) {
  const glow = lk.glow;
  switch (kind) {
    case 'sconce': // brass arm and a tulip shade on the wall
      cone(x, 14, 24, 3, 12, glow, 5); ell(x, 12, 10, 6, glow, 3);
      R(x - 1, 14, 3, 4, lk.trim[1]); R(x - 3, 9, 7, 5, lk.trim[0]); R(x - 2, 8, 5, 1, 'D'); R(x - 3, 13, 7, 1, lk.trim[2]); P(x, 11, '7');
      meta.lamps.push({ x: x - 3, y: 8, w: 7, h: 6, c: lk.trim[2] }); break;
    case 'chand': // a chandelier: a chain, three tiers of crystal, candle flames
      cone(x, 12, 40, 10, 34, glow, 6);
      R(x, 3, 1, 5, lk.trim[1]); R(x - 9, 8, 19, 2, lk.trim[0]); R(x - 6, 10, 13, 2, lk.trim[1]); R(x - 3, 12, 7, 2, lk.trim[0]); P(x, 14, 'x');
      for (let k = -9; k <= 9; k += 3) { P(x + k, 7, 'l'); P(x + k, 10, k % 2 ? 'x' : '7'); }
      for (let k = -6; k <= 6; k += 3) P(x + k, 12, '6');
      meta.lamps.push({ x: x - 9, y: 6, w: 19, h: 9, c: lk.trim[1] }); break;
    case 'tube': // fluorescent tubes in a box
      cone(x, 6, 40, 12, 26, glow, 5);
      R(x - 12, 3, 24, 3, '9'); R(x - 11, 4, 22, 1, '7'); R(x - 12, 6, 24, 1, '8');
      meta.lamps.push({ x: x - 11, y: 4, w: 22, h: 1, c: '9', tube: 1 }); break;
    case 'spot': // a stage spot on a bar, aimed down
      cone(x + 6, 10, 44, 3, 18, glow, 6);
      R(x - 20, 3, 40, 2, '9'); R(x + 2, 5, 7, 5, '1'); R(x + 3, 6, 5, 3, '9'); R(x + 4, 10, 3, 1, 'l'); R(x - 14, 5, 6, 5, '1'); R(x - 13, 10, 4, 1, 'p');
      meta.lamps.push({ x: x + 3, y: 9, w: 5, h: 2, c: '9' }); break;
    case 'down': // recessed downlights, a gold rim
      cone(x, 5, 40, 2, 14, glow, 5);
      R(x - 3, 3, 7, 2, lk.trim[1]); R(x - 2, 4, 5, 1, 'l');
      meta.lamps.push({ x: x - 2, y: 4, w: 5, h: 1, c: '1' }); break;
    default: // a caged work lamp on a cable
      cone(x, 10, 40, 4, 20, glow, 6);
      R(x, 3, 1, 4, '1'); R(x - 3, 7, 7, 4, '1'); R(x - 2, 8, 5, 2, 'l'); P(x - 3, 9, '9'); P(x + 3, 9, '9'); R(x - 2, 11, 5, 1, '9');
      meta.lamps.push({ x: x - 2, y: 8, w: 5, h: 2, c: '9' });
  }
}

function damage(G, F, lk, r, fi, meta) {
  const n = 1 + ((r() * 3) | 0);
  for (let k = 0; k < n; k++) {
    const x = 20 + (r() * 200) | 0, kind = r();
    if (kind < 0.45) {
      // a crack running down from the ceiling, lit on one edge
      let cx = x, cy = 4; const len = 10 + (r() * 26) | 0;
      for (let i = 0; i < len; i++) { P(cx, cy, '1'); P(cx + 1, cy, lk.wall[2]); cy++; if (r() < 0.45) cx += r() < 0.5 ? -1 : 1; if (r() < 0.08) { const bx = cx; for (let j = 0; j < 5; j++) P(bx + j * (r() < 0.5 ? 1 : -1), cy + j, '1'); } }
      meta.dust.push({ x, y: 4 });
    } else if (kind < 0.7) {
      // a hole in the plaster: brick and a bent rebar behind
      const w = 10 + (r() * 8) | 0, h = 7 + (r() * 6) | 0, y = 6 + (r() * 16) | 0;
      R(x - 1, y - 1, w + 2, h + 2, '1'); brick(x, y, w, h, 'e', 'd', 'f'); for (let i = 0; i < w; i += 3) P(x + i, y - 1, lk.wall[2]);
      line(x + 2, y + h, x + w - 2, y + 1, '9'); line(x + 3, y + h, x + w - 1, y + 1, '8');
      meta.dust.push({ x: x + (w >> 1), y: y + h });
    } else if (kind < 0.85) {
      // a dangling cable, sparking at its end
      const len = 10 + (r() * 10) | 0; for (let i = 0; i < len; i++) P(x + Math.round(Math.sin(i / 4) * 1.5), 3 + i, '1');
      meta.sparks.push({ x: x + Math.round(Math.sin(len / 4) * 1.5), y: 3 + len });
    } else {
      // a ceiling panel come loose, hanging by one corner
      line(x, 4, x + 14, 18, '1'); line(x + 1, 4, x + 15, 18, lk.con[1]); line(x + 1, 5, x + 15, 19, lk.con[0]); line(x, 5, x + 14, 19, '9');
      meta.dust.push({ x: x + 14, y: 20 });
    }
  }
}

function column(x, r, fi) {
  R(x, 0, 8, 64, '9'); R(x + (x ? 0 : 6), 0, 2, 64, '1'); R(x + (x ? 2 : 1), 0, 1, 64, '8'); R(x + (x ? 5 : 3), 0, 1, 64, '2');
  for (let y = 4; y < 64; y += 9) { P(x + 3 + (y % 2), y, '8'); P(x + 4, y + 4, '2'); }
  if ((fi + (x ? 1 : 0)) % 3 === 0) { const y = 10 + (fi * 7) % 30; line(x + 2, y, x + 5, y + 9, '1'); line(x + 5, y + 9, x + 3, y + 15, '1'); }
  R(x, 56, 8, 8, '2'); R(x, 56, 8, 1, '8');
}
function plate(lab, x, y, lk, th) {
  const w = Math.max(28, miniW(lab) * 2 + 8);
  R(x - 1, y - 1, w + 2, 15, '1'); R(x, y, w, 13, th === 'krush' ? '1' : th === 'mart' ? '7' : lk.trim[0]); R(x, y + 12, w, 1, lk.trim[2]);
  P(x + 2, y + 2, '9'); P(x + w - 3, y + 2, '9'); P(x + 2, y + 10, '9'); P(x + w - 3, y + 10, '9');
  const c = th === 'krush' ? lk.trim[0] : th === 'mart' ? 'z' : '1';
  txt(lab, x + w / 2, y + 3, c, { a: 'c' });
}
function block(x, y, lk, cc, rr, top) {
  R(x, y, 8, 8, lk.con[1]); if (top) { R(x, y, 8, 2, lk.con[0]); }
  R(x + 7, y, 1, 8, lk.con[2]); R(x, y + 7, 8, 1, lk.con[2]); if ((cc + rr) % 2) P(x + 3, y + 4, lk.con[2]); else P(x + 5, y + 3, lk.con[0]);
}
function ladder(x, y) { R(x + 1, y, 1, 8, 'n'); R(x + 6, y, 1, 8, 'n'); R(x + 2, y, 1, 8, 'o'); R(x + 1, y + 3, 6, 1, 'm'); R(x + 1, y + 4, 6, 1, 'o'); R(x + 1, y + 7, 6, 1, 'm'); }
function exitDoor(x, lk) {
  cone(x, 8, 46, 12, 22, 'C', 4);
  R(x - 14, 16, 28, 40, '1'); R(x - 13, 17, 26, 39, '9'); R(x - 12, 18, 11, 38, 'A'); R(x + 1, 18, 11, 38, 'A');
  for (const dx of [-12, 1]) { vramp(x + dx, 18, 11, 38, 'z', 10, 2); line(x + dx + 2, 40, x + dx + 8, 22, 'x'); line(x + dx + 3, 46, x + dx + 9, 28, 'y'); R(x + dx + (dx < 0 ? 9 : 1), 34, 1, 6, '8'); }
  R(x - 14, 54, 28, 2, '8');
  R(x - 11, 6, 22, 9, '1'); R(x - 10, 7, 20, 7, 'i'); R(x - 10, 7, 20, 1, 'C'); txt('EXIT', x, 7, '7', { a: 'c' });
}

/* ---------------- furniture tops (the tiles you can stand on) ---------------- */
function furn(x, y, lk, f, left, right, row, th, cc) {
  const leg = (lx, c) => { R(lx, y + 3, 1, RH - 3 - y, c || '1'); };
  switch (f) {
    case 'bed':
      R(x, y, 8, 8, 'D'); R(x, y, 8, 1, '7'); R(x, y + 3, 8, 5, lk.wall[2]); R(x, y + 3, 8, 1, 's'); for (let k = (cc % 2) * 2; k < 8; k += 4) P(x + k, y + 5, lk.wall[0]); R(x, y + 8, 8, 1, '1');
      if (left) { R(x, y - 6, 3, 14, 'e'); R(x, y - 6, 3, 1, 'd'); R(x + 3, y + 1, 5, 2, '7'); R(x + 3, y + 1, 5, 1, 'D'); }
      if (right) { R(x + 5, y - 2, 3, 10, 'e'); R(x + 5, y - 2, 3, 1, 'd'); }
      break;
    case 'counter': case 'bar':
      if (f === 'bar') { R(x, y, 8, 2, 'd'); R(x, y, 8, 1, 'c'); R(x, y + 2, 8, RH - y - 2, 'e'); for (let k = y + 4; k < RH - 2; k += 6) R(x, k, 8, 1, 'f'); R(x + 3, y + 4, 2, RH - y - 6, 'd'); }
      else { R(x, y, 8, 2, 'E'); R(x, y, 8, 1, '7'); R(x, y + 2, 8, RH - y - 2, '8'); R(x, y + 2, 8, 1, '9'); if (cc % 2) { R(x + 1, y + 5, 6, 6, '9'); R(x + 2, y + 6, 4, 4, '8'); P(x + 5, y + 8, '1'); } }
      if ((cc * 5) % 7 === 0) { if (f === 'bar') { R(x + 2, y - 5, 2, 5, 'i'); P(x + 2, y - 6, 'h'); R(x + 5, y - 3, 2, 3, 'D'); } else { R(x + 1, y - 3, 5, 3, '8'); R(x + 1, y - 4, 5, 1, '7'); } }
      break;
    case 'shelf': case 'rack': {
      const wood = th === 'mart' ? ['8', '9', '7'] : th === 'tv' ? ['9', '1', '8'] : ['d', 'e', 'c'];
      R(x, y, 8, 2, wood[0]); R(x, y, 8, 1, wood[2]); R(x, y + 2, 8, 1, '1');
      if (left || right) { R(x + (left ? 0 : 6), y + 2, 2, RH - 2 - y, wood[1]); R(x + (left ? 0 : 6), y + 2, 1, RH - 2 - y, wood[0]); }
      if (th === 'tv' && f === 'rack') { R(x, y - 6, 8, 6, '1'); for (let k = 0; k < 3; k++) P(x + 1 + k * 3, y - 4, (cc + k) % 3 ? 'C' : 'p'); }
      else { const goods = th === 'mart' ? ['p', 'y', 'm', 'h', 'u', 'n'] : th === 'hotel' ? ['D', '7', 'E', '6'] : ['9', 'F', '8']; const g1 = goods[cc % goods.length], g2 = goods[(cc * 3 + 1) % goods.length]; R(x + 1, y - 5, 3, 5, g1); P(x + 1, y - 5, '7'); R(x + 4, y - 4, 3, 4, g2); R(x + 4, y - 1, 3, 1, '1'); }
      break;
    }
    case 'table':
      R(x, y, 8, 3, 'D'); R(x, y, 8, 1, '7'); R(x, y + 3, 8, 3, lk.wall[0]); R(x, y + 3, 8, 1, lk.trim[0]); for (let k = 1; k < 8; k += 3) P(x + k, y + 5, lk.trim[1]);
      if (left || right) { R(x + 3, y + 6, 2, RH - y - 7, 'e'); R(x + 1, RH - 2, 6, 1, 'e'); }
      if (cc % 3 === 0) { R(x + 3, y - 4, 1, 4, 'D'); P(x + 3, y - 5, 'l'); P(x + 3, y - 6, 'm'); } else if (cc % 3 === 1) { R(x + 1, y - 2, 4, 2, '7'); R(x + 2, y - 3, 2, 1, '8'); }
      break;
    case 'balcony': case 'rail':
      R(x, y, 8, 2, lk.trim[0]); R(x, y + 1, 8, 1, lk.trim[2]); R(x, y + 2, 8, 2, lk.trim[1]); R(x, y + 4, 8, 1, '1');
      for (let k = 1; k < 8; k += 3) { R(x + k, y - 7, 1, 7, lk.trim[1]); P(x + k, y - 4, lk.trim[0]); }
      R(x, y - 8, 8, 2, lk.trim[0]); R(x, y - 7, 8, 1, lk.trim[2]);
      if (left) { R(x, y - 9, 2, 13, lk.trim[0]); } if (right) { R(x + 6, y - 9, 2, 13, lk.trim[0]); }
      break;
    case 'girder': case 'scaffold':
      if (f === 'girder') { R(x, y, 8, 1, 'n'); R(x, y + 1, 8, 2, 'o'); R(x, y + 3, 8, 1, 'e'); R(x, y + 4, 8, 1, 'o'); if (cc % 2) { P(x + 2, y + 2, 'e'); P(x + 6, y + 2, 'e'); } if (left || right) { R(x + 3, y + 5, 2, RH - y - 5, 'o'); R(x + 3, y + 5, 1, RH - y - 5, 'n'); } }
      else { R(x, y, 8, 2, 'F'); R(x, y, 8, 1, 'E'); R(x, y + 2, 8, 1, 'e'); R(x, y + 3, 8, 1, '8'); if (left || right || cc % 4 === 0) { R(x + 3, y + 4, 1, RH - y - 4, '8'); P(x + 3, y + 10, '7'); } if (cc % 4 === 2) { line(x, y + 4, x + 8, y + 14, '9'); } }
      break;
    case 'desk':
      R(x, y, 8, 2, 'd'); R(x, y, 8, 1, 'c'); R(x, y + 2, 8, 6, 'e'); R(x + 1, y + 3, 6, 1, 'f'); P(x + 4, y + 5, lk.trim[0]);
      if (left) { R(x + 1, y - 8, 7, 7, '1'); R(x + 2, y - 7, 5, 5, th === 'tv' ? 'y' : 'C'); P(x + 2, y - 7, '7'); R(x + 4, y - 1, 1, 1, '9'); }
      if (right && th !== 'tv') { R(x + 2, y - 3, 4, 3, '7'); R(x + 3, y - 4, 2, 1, 'D'); }
      break;
    case 'stage': R(x, y, 8, 3, 'u'); R(x, y, 8, 1, 't'); R(x, y + 3, 8, RH - y - 3, 'v'); R(x, y + 3, 8, 1, '1'); for (let k = y + 6; k < RH; k += 5) R(x, k, 8, 1, 'H'); if (cc % 2) P(x + 3, y + 1, 'l'); break;
    case 'neon': R(x, y, 8, 2, 'p'); R(x, y, 8, 1, 's'); R(x, y + 2, 8, 1, 'u'); dith(x, y - 3, 8, 3, 'p', 3); dith(x, y + 3, 8, 3, 'p', 3); break;
    case 'tv': R(x, y, 8, 2, '9'); R(x, y, 8, 1, '8'); R(x + 1, y - 7, 7, 7, '1'); R(x + 2, y - 6, 5, 5, ((cc) % 3) ? 'y' : 'p'); P(x + 2, y - 6, '7'); R(x + 2, y - 2, 5, 1, 'A'); break;
    case 'piano': R(x, y, 8, 3, '1'); R(x, y, 8, 1, '9'); R(x, y + 3, 8, 3, '7'); for (let k = 1; k < 8; k += 2) R(x + k, y + 3, 1, 2, '1'); R(x, y + 6, 8, RH - y - 6, '1'); if (left || right) R(x + 3, y + 6, 2, RH - y - 6, '2'); break;
    case 'tub': R(x, y, 8, 7, '7'); R(x, y, 8, 1, 'D'); R(x, y + 1, 8, 2, 'x'); P(x + (cc % 6), y + 1, '7'); R(x, y + 6, 8, 1, 'E'); if (left) R(x + 1, y + 7, 2, 3, 'm'); if (right) R(x + 5, y + 7, 2, 3, 'm'); if (left) { R(x, y - 6, 1, 6, '8'); R(x, y - 6, 3, 1, '8'); } break;
    case 'lounger': R(x, y, 8, 2, 'x'); R(x, y, 8, 1, '7'); R(x, y + 2, 8, 1, 'y'); for (let k = 0; k < 8; k += 2) P(x + k, y + 1, 'y'); if (left) { R(x, y - 5, 2, 5, 'x'); R(x, y - 5, 1, 5, '7'); } if (left || right) { R(x + (left ? 1 : 6), y + 3, 1, RH - y - 3, '8'); } if (right && cc % 2) { R(x + 4, y - 9, 1, 9, '8'); ell(x + 4, y - 10, 6, 2, 'q'); R(x - 1, y - 10, 11, 1, 'p'); } break;
    case 'sign': R(x, y, 8, 4, 'm'); R(x, y, 8, 1, 'l'); R(x, y + 3, 8, 1, 'n'); R(x, y + 4, 8, 1, '1'); if (cc % 2) P(x + 3, y + 1, '7'); if (left || right || cc % 5 === 0) { R(x + 3, y + 5, 2, RH - y - 5, '9'); R(x + 3, y + 5, 1, RH - y - 5, '8'); } break;
    case 'mirror': R(x, y, 8, 2, 's'); R(x, y, 8, 1, '7'); R(x, y + 2, 8, RH - y - 2, 'u'); R(x, y + 2, 8, 1, 'v'); if (left) { R(x, y - 11, 8, 10, 'm'); R(x + 1, y - 10, 6, 8, '6'); line(x + 2, y - 4, x + 5, y - 9, '7'); for (let k = 0; k < 4; k++) P(x + (k % 2) * 7, y - 9 + k * 2, 'l'); } break;
    case 'coil': R(x, y, 8, 3, '8'); R(x, y, 8, 1, '7'); R(x + 2, y + 3, 4, RH - y - 3, '9'); for (let yy = y + 5; yy < RH - 1; yy += 3) { R(x + 1, yy, 6, 1, 'n'); P(x + 1, yy, 'm'); } break;
    case 'dish': R(x, y, 8, 2, '8'); R(x, y, 8, 1, '7'); R(x + 3, y + 2, 2, RH - y - 2, '9'); if (left) { ell(x + 4, y - 6, 6, 5, '8'); ell(x + 5, y - 6, 4, 4, '7'); R(x + 4, y - 6, 1, 1, '9'); } break;
    case 'sofa': R(x, y, 8, 3, 'q'); R(x, y, 8, 1, 'p'); R(x, y + 3, 8, 4, 'r'); for (let k = 2; k < 8; k += 4) P(x + k, y + 1, 'r'); R(x, y + 7, 8, 1, '1'); if (left) { R(x, y - 5, 3, 12, 'q'); R(x, y - 5, 3, 1, 'p'); } if (right) { R(x + 5, y - 5, 3, 12, 'q'); R(x + 5, y - 5, 3, 1, 'p'); } if (left || right) R(x + (left ? 1 : 5), y + 8, 2, 2, lk.trim[0]); break;
    case 'gold': R(x, y, 8, 2, 'l'); R(x, y + 2, 8, 6, 'm'); R(x, y + 4, 8, 1, 'n'); R(x, y + 7, 8, 1, 'o'); P(x + (cc % 6) + 1, y + 1, '7'); for (let k = 0; k < 3; k++) { R(x + 1 + k * 2, y - 2 - k % 2, 3, 2, 'm'); P(x + 1 + k * 2, y - 2 - k % 2, 'l'); } break;
    case 'statue': R(x, y, 8, 8, 'E'); R(x, y, 8, 1, '7'); R(x, y + 7, 8, 1, '8'); R(x, y + 8, 8, RH - y - 8, '8'); R(x + 1, y + 9, 6, RH - y - 10, 'E'); if (left) { R(x + 2, y - 14, 5, 14, 'm'); R(x + 3, y - 18, 3, 4, 'm'); P(x + 4, y - 16, 'o'); R(x + 1, y - 10, 1, 4, 'm'); R(x + 7, y - 12, 1, 5, 'm'); R(x + 3, y - 14, 1, 14, 'l'); } break;
    case 'model': R(x, y, 8, 2, '6'); R(x, y, 8, 1, '7'); R(x, y + 2, 8, 1, '1'); { const h = 4 + (cc * 5) % 7; R(x + 1 + cc % 3, y - h, 3, h, '5'); R(x + 1 + cc % 3, y - h, 1, h, '6'); for (let k = y - h + 1; k < y; k += 2) P(x + 2 + cc % 3, k, 'l'); } if (left || right) R(x + 3, y + 3, 2, RH - y - 3, '9'); break;
    case 'monitor': R(x, y, 8, 2, '9'); R(x, y, 8, 1, '8'); R(x + 1, y - 7, 7, 7, '1'); R(x + 2, y - 6, 5, 5, 'A'); R(x + 2, y - 4, 5, 1, 'C'); P(x + 3, y - 5, 'B'); break;
    case 'bench': R(x, y, 8, 2, '1'); R(x, y, 8, 1, '9'); R(x, y + 2, 8, 2, 'q'); R(x, y + 2, 8, 1, 'p'); if (left || right) R(x + 3, y + 4, 2, RH - y - 4, '9'); if (left) { R(x + 1, y - 8, 1, 8, '8'); R(x - 1, y - 9, 10, 1, '8'); R(x - 2, y - 11, 2, 5, '1'); R(x + 9, y - 11, 2, 5, '1'); } break;
    case 'car': {
      const a = ((cc >> 2) % 2) ? 'q' : 'y', b = a === 'q' ? 'r' : 'z';
      R(x, y, 8, 3, a); R(x, y, 8, 1, a === 'q' ? 'p' : 'x'); R(x, y + 3, 8, 4, b); R(x, y + 7, 8, 1, '1');
      if (!left && !right) { R(x, y - 4, 8, 4, a); R(x + 1, y - 3, 6, 3, 'A'); line(x + 2, y - 1, x + 5, y - 3, 'x'); }
      if (left || right) { R(x, y + 6, 8, 6, '1'); disc(x + 4, y + 9, 3, '1'); disc(x + 4, y + 9, 2, '9'); P(x + 4, y + 9, '8'); }
      if (right) R(x + 6, y + 3, 2, 2, 'l'); if (left) R(x, y + 3, 1, 2, 'q');
      break;
    }
    case 'crane': R(x, y, 8, 3, 'm'); R(x, y, 8, 1, 'l'); R(x, y + 3, 8, 1, '1'); line(x, y + 2, x + 4, y, 'n'); line(x + 4, y, x + 8, y + 2, 'n'); break;
    case 'mixer': R(x, y, 8, 8, '8'); R(x, y, 8, 2, '9'); R(x, y, 8, 1, 'E'); R(x + 3, y + 3, 2, 2, 'n'); R(x, y + 7, 8, 1, '1'); if (left) { line(x, y + 2, x + 8, y + 6, '9'); } break;
    case 'pipe': R(x, y, 8, 5, '9'); R(x, y, 8, 1, 'E'); R(x, y + 1, 8, 1, '8'); R(x, y + 4, 8, 1, '1'); if (cc % 4 === 0) { R(x + 2, y - 1, 4, 7, 'q'); R(x + 2, y - 1, 4, 1, 'p'); P(x + 3, y + 2, '1'); } if (cc % 4 === 2) R(x + 3, y + 5, 2, RH - y - 5, '9'); break;
    default: R(x, y, 8, 2, lk.trim[0]); R(x, y + 2, 8, 2, lk.trim[1]);
  }
}

/* ---------------- the boss pits ---------------- */
function pitWall(G, F, lk, r, meta, fi) {
  // bare poured concrete with the formwork's lines, pillars, hazard stripes, numbered bays
  R(8, 0, 224, RH, '9');
  for (let y = 0; y < RH; y += 7) R(8, y, 224, 1, '2');
  for (let x = 8; x < 232; x += 16) for (let y = 3; y < RH; y += 7) P(x + ((y * 3) % 5), y, '2');
  for (let k = 0; k < 60; k++) P(8 + (r() * 224) | 0, (r() * 50) | 0, (k % 3) ? '8' : '2');
  vramp(8, 26, 224, 30, '2', 0, 10);
  for (let x = 24; x < 232; x += 64) { R(x, 0, 14, RH, '8'); R(x, 0, 2, RH, 'E'); R(x + 12, 0, 2, RH, '9'); for (let y = 36; y < 50; y += 4) for (let k = 0; k < 14; k += 4) { R(x + k, y, 2, 2, 'm'); R(x + k + 2, y, 2, 2, '1'); } if (F.name === 'garage' || F.name === 'garagetop') { R(x + 3, 12, 8, 9, '7'); txt(String.fromCharCode(65 + ((x / 64) | 0)), x + 7, 13, 'q', { a: 'c' }); } }
  for (let x = 8; x < 232; x += 8) { R(x, 50, 4, 6, 'm'); R(x + 4, 50, 4, 6, '1'); }
  R(8, 49, 224, 1, '1');
  if (F.name === 'yard' || F.name === 'yardtop') { for (let x = 10; x < 232; x += 3) R(x, 20 + ((x * 7) % 5), 1, 14, '1'); R(8, 19, 224, 1, '8'); R(8, 34, 224, 1, '8'); txt('DANGER', 120, 24, 'q', { a: 'c' }); }
  else { for (let x = 30; x < 232; x += 40) { R(x, 30, 20, 2, '7'); R(x + 8, 22, 4, 10, '7'); } }
  // a pipe run along the top
  R(8, 6, 224, 4, '8'); R(8, 6, 224, 1, 'E'); R(8, 9, 224, 1, '2'); for (let x = 20; x < 232; x += 40) { R(x, 5, 3, 6, '9'); }
}

/* ---------------- SKELETON TOWER: the frame against the sky ---------------- */
function frameSteel(G, F, lk, r, fi, meta, X) {
  // columns and beams: rust-red I-beams with flanges, cross-bracing, bolts; a safety net, a tarp; warm work lamps
  const cols = [8, 80, 152, 224];
  for (let k = 0; k < cols.length - 1; k++) {
    const x0 = cols[k] + 8, x1 = cols[k + 1];
    if ((fi + k) % 2) { line(x0, 4, x1, RH - 6, '1'); line(x0, 5, x1, RH - 5, '2'); line(x1, 4, x0, RH - 6, '1'); line(x1, 5, x0, RH - 5, '2'); }
    else { for (let y = 10; y < RH - 4; y += 3) for (let x = x0 + ((y / 3) % 2); x < x1; x += 3) P(x, y, (x + y) % 6 ? '2' : '3'); dith(x0, 8, x1 - x0, 1, '9', 16); dith(x0, RH - 8, x1 - x0, 1, '9', 16); }
  }
  for (const x of cols) { if (x === 8 || x === 224) continue; R(x, 0, 10, RH, 'o'); R(x, 0, 2, RH, 'n'); R(x + 8, 0, 2, RH, 'e'); R(x + 3, 0, 4, RH, 'd'); for (let y = 6; y < RH; y += 10) { P(x + 1, y, 'f'); P(x + 8, y, 'f'); } }
  R(8, 0, 224, 5, 'o'); R(8, 0, 224, 1, 'n'); R(8, 4, 224, 1, 'e'); for (let x = 12; x < 232; x += 8) P(x, 2, 'e');
  // a tarp flapping on one bay, a stencil
  if (fi % 3 === 1) { const x = X(96, 44); R(x, 6, 44, 30, 'z'); for (let k = 0; k < 44; k += 5) R(x + k, 6, 1, 30, 'A'); R(x, 35, 44, 1, 'A'); line(x + 44, 36, x + 38, 42, 'A'); mini('KRUSH DEV', x + 5, 16, 'x'); }
  for (let x = 44; x < 220; x += 144) lamp(x, 'cage', lk, meta, r);
  // a red warning light on a column: blinks
  meta.blink.push({ x: 84, y: 12, c: 'p', per: 40 });
}

/* ---------------- the set dressing of each room ---------------- */
function windowH(G, fi, x, y, w, h, lk, kind) {
  // a window: the panorama, the frame, glazing bars, a reflection, curtains or blinds
  R(x - 2, y - 2, w + 4, h + 4, '1');
  view(G, fi, x, y, w, h);
  dith(x, y, w, h, '1', 3);
  line(x + 2, y + h - 3, x + Math.min(w - 2, 9), y + 2, '4'); line(x + 4, y + h - 3, x + Math.min(w - 2, 11), y + 4, '3');
  const fc = kind === 'krush' ? lk.trim[0] : kind === 'mart' ? '8' : kind === 'tv' ? '9' : '7';
  R(x - 1, y - 1, w + 2, 1, fc); R(x - 1, y + h, w + 2, 1, fc); R(x - 1, y - 1, 1, h + 2, fc); R(x + w, y - 1, 1, h + 2, fc);
  if (kind !== 'krush') { R(x + (w >> 1), y, 1, h, fc); if (kind !== 'tv') R(x, y + (h >> 1), w, 1, fc); }
  R(x - 3, y + h + 1, w + 6, 2, fc); R(x - 3, y + h + 3, w + 6, 1, '1');
  if (kind === 'hotel') { for (const s of [-1, 1]) { const cx = s < 0 ? x - 5 : x + w + 1; R(cx, y - 4, 4, h + 9, lk.wall[2]); R(cx + (s < 0 ? 0 : 3), y - 4, 1, h + 9, lk.wall[1]); for (let k = y - 3; k < y + h + 5; k += 3) P(cx + 1 + (k % 2), k, 'r'); R(cx, y + (h >> 1), 4, 2, lk.trim[0]); } R(x - 6, y - 5, w + 12, 2, lk.trim[0]); }
  if (kind === 'tv' || kind === 'mart') for (let k = 0; k < (h >> 2); k++) if (k % 3 === 0 || k < 2) R(x, y + k * 2, w, 1, '9');
}
function picture(x, y, w, h, frame, art, r) {
  // a gilt frame (lit top edge, dark bottom), a canvas: a sky in two bands, far hills, near hills, a sun or a moon
  R(x - 3, y - 3, w + 6, h + 6, '1'); R(x - 2, y - 2, w + 4, h + 4, frame); R(x - 2, y - 2, w + 4, 1, 'l'); R(x - 2, y + h + 1, w + 4, 1, 'o'); R(x + w + 1, y - 2, 1, h + 4, 'o');
  R(x - 1, y - 1, w + 2, h + 2, '1');
  R(x, y, w, h, art[0]); R(x, y + (h >> 2), w, 1, art[3] || art[0]);
  const hz = y + (h >> 1);
  for (let k = 0; k < w; k++) { const t1 = Math.round(Math.sin(k / 5 + r * 6) * 2 + Math.sin(k / 2.3) * 0.6), t2 = Math.round(Math.sin(k / 4 + r * 3 + 2) * 2); R(x + k, hz - 1 - t1, 1, y + h - (hz - 1 - t1), art[4] || '1'); R(x + k, hz + 2 - t2, 1, y + h - (hz + 2 - t2), art[1]); }
  const sx = x + 2 + Math.round(r * (w - 6)); R(sx, y + 2, 2, 2, art[2]); P(sx - 1, y + 2, art[2]); P(sx + 2, y + 3, art[2]);
  P(x, y, '7');
}
function door(x, y, lk, num, c) {
  R(x - 1, y - 1, 16, RH - y + 1, '1'); R(x, y, 14, RH - y, c[0]); R(x, y, 14, 1, c[2]);
  R(x + 2, y + 3, 10, 12, c[1]); R(x + 3, y + 4, 8, 10, c[0]); R(x + 2, y + 18, 10, RH - y - 22, c[1]); R(x + 3, y + 19, 8, RH - y - 24, c[0]);
  R(x + 11, y + 22, 2, 2, lk.trim[0]); R(x - 2, y - 3, 18, 2, lk.trim[1]);
  if (num) { R(x + 3, y - 9, 8, 5, lk.trim[0]); mini(num, x + 7 - miniW(num) / 2, y - 9, '1'); }
  dith(x, RH - 3, 14, 3, 'l', 3);
}
function plant(x, y, big) {
  R(x - 3, y - 6, 7, 6, 'd'); R(x - 3, y - 6, 7, 1, 'c'); R(x - 2, y - 1, 5, 1, 'e');
  const L = big ? [[-6, -14], [-3, -20], [0, -24], [3, -19], [6, -15], [-5, -9], [5, -10]] : [[-4, -10], [0, -13], [4, -10], [-3, -7], [3, -7]];
  for (const [dx, dy] of L) { line(x, y - 6, x + dx, y + dy, 'i'); P(x + dx, y + dy, 'h'); P(x + dx + (dx < 0 ? 1 : -1), y + dy, 'g'); }
}
function bulbs(x, y, w, h, c, step) { for (let k = 0; k <= w; k += step) { P(x + k, y, c); P(x + k, y + h, c); } for (let k = step; k < h; k += step) { P(x, y + k, c); P(x + w, y + k, c); } }
function bigSign(x, y, w, h, word, c, bg, meta, blinkC) {
  R(x - 1, y - 1, w + 2, h + 2, '1'); R(x, y, w, h, bg); R(x, y, w, 1, '7');
  txt(word, x + w / 2, y + Math.round((h - 7) / 2), c, { a: 'c' });
  if (blinkC) meta.neon.push({ x, y: y + h + 1, w, c: blinkC, c2: c, bulbs: 1 });
}

// the windows of a normal room: evenly spaced, with gaps for the room's own pieces
function windows(G, F, lk, fi, X, list, y, w, h) { for (const x of list) windowH(G, fi, X(x, w), y, w, h, lk, F.theme); }

const ROOMS_ART = {
  /* HOTEL ROYALE */
  roof(G, F, lk, r, fi, meta, X) {
    // the parapet, a water tower, the hotel's rooftop sign with bulbs, a pool's glow, AC units
    const tx = X(150, 34);
    R(tx + 4, 4, 26, 20, 'e'); for (let y = 4; y < 24; y += 4) R(tx + 4, y, 26, 1, 'f'); R(tx + 4, 4, 2, 20, 'd'); R(tx + 2, 2, 30, 3, 'f'); R(tx + 8, 0, 18, 2, 'f');
    for (const lx of [6, 15, 24]) { R(tx + lx, 24, 2, 26, '1'); } line(tx + 6, 30, tx + 24, 44, '1'); line(tx + 24, 30, tx + 6, 44, '1');
    const sx = X(18, 92); R(sx + 4, 18, 2, 32, '1'); R(sx + 86, 18, 2, 32, '1'); line(sx + 4, 36, sx + 20, 20, '1'); line(sx + 86, 36, sx + 70, 20, '1');
    R(sx, 6, 92, 13, 'r'); R(sx, 6, 92, 1, 'q'); txt('ROYALE', sx + 46, 9, 'm', { a: 'c' }); bulbs(sx + 1, 7, 90, 11, 'l', 4);
    meta.neon.push({ x: sx, y: 19, w: 92, c: 'l', c2: 'm', bulbs: 1, bx: sx + 1, by: 7, bw: 90, bh: 11 });
    R(8, 46, 224, 2, '9'); R(8, 46, 224, 1, '8');
    for (const ax of [X(110, 14)]) { R(ax, 38, 14, 8, '8'); R(ax, 38, 14, 1, 'E'); for (let k = 2; k < 12; k += 2) R(ax + k, 40, 1, 5, '9'); }
    R(8, 48, 224, 8, '9'); R(8, 48, 224, 1, 'E'); for (let x = 8; x < 232; x += 16) { R(x, 49, 1, 7, '2'); }
    meta.blink.push({ x: tx + 17, y: 0, c: 'p', per: 50 });
  },
  corridor(G, F, lk, r, fi, meta, X) {
    const n = 300 + (20 - fi) * 0 + fi * 10;
    [[18, 1], [74, 2], [140, 3], [196, 4]].forEach(([x, k]) => door(X(x, 14), 16, lk, String(n + k), ['e', 'f', 'd']));
    picture(X(46, 14), 14, 14, 10, lk.trim[0], ['z', 'i', 'l', 'y', 'A'], r()); picture(X(110, 16), 14, 16, 10, lk.trim[0], ['v', 'j', 'm', 'u', 'H'], r());
    R(X(168, 8), 18, 8, 12, 'q'); R(X(168, 8) + 1, 19, 6, 10, 'r'); R(X(168, 8) + 2, 20, 4, 6, '9'); mini('FIRE', X(168, 8) - 4 + 2, 31, 'q');
  },
  suite(G, F, lk, r, fi, meta, X) { windows(G, F, lk, fi, X, [26, 150], 10, 24, 22); picture(X(92, 22), 12, 22, 14, lk.trim[0], ['y', 'h', '7', 'x', 'i'], r()); plant(X(204, 1), RH - 2, 1); R(X(70, 10), 30, 10, 8, '1'); R(X(71, 8), 31, 8, 6, 'z'); },
  ballroom(G, F, lk, r, fi, meta, X) {
    for (const x of [16, 72, 128, 184]) { const xx = X(x, 36); R(xx - 1, 6, 38, 38, '1'); view(G, fi, xx, 10, 36, 34); dith(xx, 10, 36, 34, '1', 3); ell(xx + 18, 10, 18, 6, '1'); R(xx, 4, 36, 6, lk.wall[0]); for (let k = 0; k < 18; k++) { const yy = 10 - Math.round(Math.sqrt(Math.max(0, 324 - (k - 18) * (k - 18))) / 3); P(xx + k, yy, '7'); P(xx + 35 - k, yy, '7'); } R(xx + 17, 6, 1, 38, '7'); R(xx, 26, 36, 1, '7'); R(xx - 2, 44, 40, 2, lk.trim[0]); }
    for (const x of [60, 116, 172]) { const xx = X(x, 6); R(xx, 4, 6, 40, 'D'); R(xx + 1, 4, 1, 40, '7'); R(xx + 4, 4, 2, 40, 'E'); R(xx - 1, 4, 8, 3, lk.trim[0]); R(xx - 1, 42, 8, 3, lk.trim[0]); }
  },
  kitchen(G, F, lk, r, fi, meta, X) {
    for (const x of [30, 140]) { const xx = X(x, 46); R(xx, 4, 46, 10, '8'); R(xx, 4, 46, 1, 'E'); line(xx, 14, xx + 6, 20, '9'); line(xx + 46, 14, xx + 40, 20, '9'); R(xx + 6, 19, 34, 2, '9'); dith(xx + 6, 21, 34, 10, '7', 3); }
    for (let k = 0; k < 6; k++) { const x = X(96 + k * 7, 4); R(x + 1, 22, 1, 6, '9'); disc(x + 1, 30, 3, '1'); disc(x + 1, 30, 2, '9'); }
    R(X(100, 40), 20, 40, 1, '9');
    meta.dust.push({ x: X(53, 0), y: 22, steam: 1 }); meta.dust.push({ x: X(163, 0), y: 22, steam: 1 });
  },
  laundry(G, F, lk, r, fi, meta, X) {
    for (let k = 0; k < 5; k++) { const x = X(20 + k * 42, 20); R(x, 22, 20, 30, '7'); R(x, 22, 20, 5, 'E'); P(x + 3, 24, 'C'); R(x + 13, 24, 5, 1, '9'); disc(x + 10, 38, 7, '9'); disc(x + 10, 38, 5, 'A'); line(x + 7, 41, x + 12, 34, 'x'); R(x, 51, 20, 1, '8'); }
    for (let x = 12; x < 228; x += 2) P(x, 8 + Math.round(Math.sin(x / 18) * 2), '1');
    for (let k = 0; k < 6; k++) { const x = 20 + k * 36, y = 8 + Math.round(Math.sin(x / 18) * 2); R(x, y, 14, 10 + (k % 2) * 4, k % 2 ? 'D' : '6'); R(x, y, 14, 1, '7'); P(x + 2, y, '9'); P(x + 11, y, '9'); }
  },
  spa(G, F, lk, r, fi, meta, X) {
    windowH(G, fi, X(98, 44), 8, 44, 24, lk, 'mart');
    plant(X(30, 1), RH - 2, 1); plant(X(210, 1), RH - 2, 1);
    for (let k = 0; k < 3; k++) { const x = X(46 + k * 70, 30); R(x, 14, 30, 2, 'z'); for (let j = 0; j < 30; j += 3) P(x + j, 16 + (j % 2), 'y'); }
    meta.dust.push({ x: X(120, 0), y: 40, steam: 1 }); meta.dust.push({ x: X(60, 0), y: 44, steam: 1 });
  },
  bar(G, F, lk, r, fi, meta, X) {
    // the back bar: a mirror, glass shelves of bottles, a neon sign
    const x0 = X(40, 160); R(x0, 8, 160, 34, '1'); R(x0 + 2, 10, 156, 30, 'A'); dith(x0 + 2, 10, 156, 30, 'z', 3); line(x0 + 20, 38, x0 + 40, 12, 'y');
    for (const y of [20, 31]) { R(x0 + 2, y, 156, 1, 'x'); for (let x = x0 + 4; x < x0 + 156; x += 4) { const c = ['i', 'n', 'q', 'y', 'm', 'D', 'e'][((x * 7 + y) >> 2) % 7]; R(x, y - 6, 2, 6, c); P(x, y - 7, c); P(x, y - 6, '7'); } }
    R(X(100, 40), 12, 40, 9, '1'); txt('BAR', X(100, 40) + 20, 13, 'p', { a: 'c' }); meta.neon.push({ x: X(100, 40), y: 12, w: 40, c: 'p', c2: 's', word: 'BAR', wy: 13 });
    for (const x of [14, 214]) { R(X(x, 8), 14, 8, 18, 'r'); R(X(x, 8) + 1, 15, 6, 16, 'q'); }
  },
  boiler(G, F, lk, r, fi, meta, X) {
    for (const x of [24, 136]) { const xx = X(x, 60); R(xx, 10, 60, 40, '9'); R(xx, 10, 60, 2, '8'); R(xx + 2, 12, 56, 1, 'E'); R(xx, 48, 60, 2, '2'); for (let k = 6; k < 60; k += 12) { R(xx + k, 12, 1, 36, '2'); } R(xx + 22, 28, 16, 12, '1'); R(xx + 23, 29, 14, 10, 'o'); R(xx + 24, 32, 12, 7, 'n'); R(xx + 26, 35, 8, 3, 'l'); for (let k = 24; k < 37; k += 3) R(xx + k, 29, 1, 10, '1'); disc(xx + 50, 20, 5, '1'); disc(xx + 50, 20, 4, 'D'); line(xx + 50, 20, xx + 52, 17, 'q'); meta.lamps.push({ x: xx + 24, y: 32, w: 12, h: 7, c: 'o', fire: 1 }); }
    R(8, 6, 224, 3, 'd'); R(8, 6, 224, 1, 'c'); for (let x = 20; x < 232; x += 30) R(x, 5, 3, 5, 'e');
    meta.dust.push({ x: X(100, 0), y: 9, steam: 1 });
  },
  banquet(G, F, lk, r, fi, meta, X) {
    windows(G, F, lk, fi, X, [24, 196], 10, 20, 24);
    for (const x of [64, 152]) { const xx = X(x, 24); picture(xx, 10, 24, 16, lk.trim[0], ['n', 'e', 'l', 'm', 'd'], r()); }
    R(8, 34, 224, 2, lk.trim[0]);
  },
  lobby(G, F, lk, r, fi, meta, X) {
    // marble columns, the reception's sign, a big clock, plants
    for (const x of [40, 104, 168]) { const xx = X(x, 12); R(xx, 4, 12, RH - 4, 'E'); R(xx + 1, 4, 2, RH - 4, 'D'); R(xx + 9, 4, 3, RH - 4, '8'); R(xx - 2, 4, 16, 4, lk.trim[0]); R(xx - 2, RH - 6, 16, 4, lk.trim[0]); line(xx + 4, 10, xx + 7, 40, '8'); }
    R(X(58, 40), 8, 40, 10, 'f'); txt('HOTEL', X(58, 40) + 20, 10, 'm', { a: 'c' });
    disc(X(140, 0), 18, 9, lk.trim[0]); disc(X(140, 0), 18, 7, 'D'); line(X(140, 0), 18, X(140, 0), 13, '1'); line(X(140, 0), 18, X(140, 0) + 4, 18, '1'); P(X(140, 0), 18, 'q');
    plant(X(26, 1), RH - 2, 1); plant(X(90, 1), RH - 2, 0);
  },
  /* GALAXY MART */
  mroof(G, F, lk, r, fi, meta, X) {
    const sx = X(40, 120); R(sx + 10, 26, 3, 24, '1'); R(sx + 107, 26, 3, 24, '1'); line(sx + 12, 40, sx + 30, 26, '1'); line(sx + 107, 40, sx + 90, 26, '1');
    R(sx, 4, 120, 22, '2'); R(sx + 1, 5, 118, 20, 'u'); vramp(sx + 1, 5, 118, 20, 'v', 0, 12);
    disc(sx + 16, 15, 7, 'y'); R(sx + 6, 15, 21, 1, 'm'); P(sx + 13, 12, 'x'); txt('GALAXY', sx + 72, 7, 'l', { a: 'c' }); txt('MART', sx + 72, 16, '7', { a: 'c' });
    meta.neon.push({ x: sx, y: 26, w: 120, c: 'l', c2: 'm', bulbs: 1, bx: sx + 1, by: 5, bw: 118, bh: 20 }); bulbs(sx + 1, 5, 118, 20, 'm', 6);
    for (const ax of [X(180, 20), X(16, 16)]) { R(ax, 36, 20, 12, '8'); R(ax, 36, 20, 1, 'E'); disc(ax + 10, 42, 4, '9'); line(ax + 7, 42, ax + 13, 42, '1'); }
    R(8, 48, 224, 8, '9'); R(8, 48, 224, 1, 'E');
  },
  toys(G, F, lk, r, fi, meta, X) { shop(X(28, 60), 'TOYS', 'p', 'm', meta); shop(X(150, 60), 'FUN', 'y', 'l', meta); for (let k = 0; k < 4; k++) { const x = X(100 + k * 9, 1), y = 18 + (k % 2) * 4; disc(x, y, 3, ['p', 'y', 'm', 'h'][k]); P(x - 1, y - 1, '7'); line(x, y + 3, x + 1, y + 14, '1'); } },
  fashion(G, F, lk, r, fi, meta, X) { shop(X(16, 70), 'FASHION', 'u', 's', meta); for (const x of [110, 150, 190]) mannequin(X(x, 1), RH - 2, x); },
  sports(G, F, lk, r, fi, meta, X) { shop(X(130, 70), 'SPORTS', 'h', 'g', meta); disc(X(40, 0), 30, 5, 'n'); line(X(40, 0) - 5, 30, X(40, 0) + 5, 30, 'e'); disc(X(60, 0), 34, 4, '7'); P(X(60, 0) - 1, 33, '1'); R(X(80, 24), 12, 24, 16, '7'); R(X(80, 24) + 1, 13, 22, 14, 'q'); txt('GO', X(80, 24) + 12, 16, '7', { a: 'c' }); },
  food(G, F, lk, r, fi, meta, X) { menu(X(22, 56), 'BURGER', 'n', meta); menu(X(92, 56), 'PIZZA', 'q', meta); menu(X(162, 56), 'TACOS', 'h', meta); },
  atrium(G, F, lk, r, fi, meta, X) {
    // the escalator climbing across the back, a banner, palms
    const x0 = X(60, 120); for (let k = 0; k < 40; k++) { const x = mirX(F, x0 + k * 3, 3), y = 48 - k; R(x, y, 3, 2, '8'); P(x, y, '7'); } line(mirX(F, x0, 1), 44, mirX(F, x0 + 120, 1), 4, '1'); line(mirX(F, x0, 1), 52, mirX(F, x0 + 120, 1), 12, '9');
    R(X(20, 50), 14, 50, 14, 'q'); R(X(20, 50), 14, 50, 1, 'p'); txt('SALE!', X(20, 50) + 25, 18, 'l', { a: 'c' }); R(X(20, 50) + 4, 28, 2, 4, 'q'); R(X(20, 50) + 44, 28, 2, 4, 'q');
    plant(X(196, 1), RH - 2, 1); plant(X(214, 1), RH - 2, 1);
  },
  stock(G, F, lk, r, fi, meta, X) {
    R(8, 0, 224, RH, '9'); for (let y = 4; y < RH; y += 8) R(8, y, 224, 1, '2'); for (let x = 8; x < 232; x += 16) for (let y = 4; y < RH; y += 16) R(x + ((y >> 3) % 2) * 8, y, 1, 8, '2');
    for (let k = 0; k < 8; k++) { const x = 14 + k * 27, h = 8 + (k * 7) % 3 * 6; for (let j = 0; j < h; j += 7) { R(x, RH - 4 - j - 7, 16, 7, 'F'); R(x, RH - 4 - j - 7, 16, 1, 'E'); R(x + 7, RH - 4 - j - 7, 2, 7, 'E'); P(x + 2, RH - j - 9, '1'); } }
    R(X(150, 60), 6, 60, 10, 'm'); for (let k = 0; k < 60; k += 8) { R(X(150, 60) + k, 6, 4, 10, '1'); } R(X(150, 60) + 12, 8, 36, 6, 'm'); mini('STAFF ONLY', X(150, 60) + 11, 9, '1');
  },
  music(G, F, lk, r, fi, meta, X) { shop(X(140, 70), 'RECORDS', 'w', 's', meta); for (let k = 0; k < 3; k++) guitar(X(24 + k * 22, 6), 10, ['q', 'y', 'm'][k]); for (let k = 0; k < 3; k++) { const x = X(100 + k * 12, 10); disc(x + 5, 20, 5, '1'); disc(x + 5, 20, 2, ['p', 'm', 'y'][k]); P(x + 5, 20, '1'); } },
  electro(G, F, lk, r, fi, meta, X) {
    // a wall of TVs, all showing the same thing (they flicker)
    for (let j = 0; j < 3; j++) for (let k = 0; k < 9; k++) { const x = X(22 + k * 22, 18), y = 6 + j * 14; R(x, y, 18, 12, '1'); R(x + 1, y + 1, 16, 9, 'A'); P(x + 8, y + 11, '9'); meta.screens.push({ x: x + 1, y: y + 1, w: 16, h: 9, k: 'tv', s: j * 9 + k }); }
  },
  mlobby(G, F, lk, r, fi, meta, X) {
    R(X(40, 60), 6, 60, 22, '1'); R(X(40, 60) + 1, 7, 58, 20, '7'); txt('MAP', X(40, 60) + 30, 9, 'z', { a: 'c' }); for (let k = 0; k < 6; k++) R(X(40, 60) + 4 + k * 9, 18, 7, 6, ['p', 'y', 'm', 'h', 'u', 'n'][k]); P(X(40, 60) + 30, 21, 'q');
    plant(X(120, 1), RH - 2, 1); plant(X(200, 1), RH - 2, 1);
  },
  /* SKELETON TOWER (the frame is drawn for every floor) */
  sroof(G, F, lk, r, fi, meta, X) {
    // a tower crane: the mast's lattice, the jib against the moon, the hook on its cable
    const mx = X(170, 12); for (let y = 0; y < RH; y += 6) { line(mx, y, mx + 11, y + 6, 'n'); line(mx + 11, y, mx, y + 6, 'n'); } R(mx, 0, 2, RH, 'm'); R(mx + 10, 0, 2, RH, 'm'); R(mx + 1, 0, 1, RH, 'n'); R(mx + 11, 0, 1, RH, 'n');
    const jx0 = F.mir ? 232 : 8, jx1 = F.mir ? 8 : 232; for (let k = 0; k < 224; k += 6) { const x = jx0 + (jx1 - jx0) * k / 224; R(Math.round(x), 2, 6, 1, 'm'); R(Math.round(x), 8, 6, 1, 'n'); line(Math.round(x), 2, Math.round(x) + 3, 8, 'n'); }
    const hx = X(60, 1); R(hx, 9, 1, 22, '1'); R(hx - 3, 31, 7, 3, 'n'); R(hx - 1, 34, 2, 3, 'n'); P(hx + 1, 36, 'n');
    meta.blink.push({ x: X(175, 1), y: 1, c: 'p', per: 36 });
  },
  girders(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 4; k++) { const y = 42 - k * 4; R(X(90, 50) + (k % 2) * 3, y, 50, 4, 'o'); R(X(90, 50) + (k % 2) * 3, y, 50, 1, 'n'); R(X(90, 50) + (k % 2) * 3, y + 3, 50, 1, 'e'); } R(X(100, 2), 4, 1, 26, '1'); line(X(100, 2), 30, X(90, 2), 38, '1'); line(X(100, 2), 30, X(136, 2), 38, '1'); },
  rebar(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 18; k++) { const x = X(40 + k * 9, 1); R(x, 10 + (k * 7) % 12, 1, RH - 10 - (k * 7) % 12, k % 3 ? 'd' : 'o'); P(x, 10 + (k * 7) % 12, 'n'); } R(X(40, 160), 40, 160, 1, '9'); },
  scaffold(G, F, lk, r, fi, meta, X) { for (let x = 20; x < 220; x += 24) { R(x, 4, 1, RH - 4, '8'); } for (let y = 14; y < RH; y += 14) R(8, y, 224, 1, '8'); for (let k = 0; k < 6; k++) line(20 + k * 24, 14, 44 + k * 24, 28, '9'); },
  cement(G, F, lk, r, fi, meta, X) { const x = X(120, 50); ell(x + 25, 28, 24, 14, 'o'); ell(x + 25, 27, 21, 11, 'n'); ell(x + 22, 24, 12, 5, 'm'); for (let k = 0; k < 4; k++) line(x + 8 + k * 10, 16, x + 14 + k * 10, 40, 'o'); ell(x + 47, 26, 3, 6, '1'); R(x + 4, 40, 42, 10, 'm'); R(x + 4, 40, 42, 1, 'l'); disc(x + 12, 50, 4, '1'); disc(x + 38, 50, 4, '1'); for (let k = 0; k < 5; k++) { R(X(30 + k * 11, 10), 44 - (k % 2) * 6, 10, 6, 'E'); R(X(30 + k * 11, 10), 44 - (k % 2) * 6, 10, 1, '7'); } },
  lift(G, F, lk, r, fi, meta, X) { const x = X(150, 40); R(x, 0, 1, RH, '8'); R(x + 39, 0, 1, RH, '8'); for (let y = 0; y < RH; y += 4) line(x, y, x + 39, y + 4, '9'); R(x + 8, 10, 24, 32, '1'); R(x + 9, 11, 22, 30, 'm'); for (let k = 11; k < 31; k += 4) R(x + 9 + k - 11, 11, 1, 30, 'n'); mini('LIFT', x + 13, 4, 'm'); R(x + 19, 0, 1, 10, '1'); },
  bombs(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 4; k++) { const x = X(30 + k * 50, 16); R(x, 30, 16, 20, 'q'); R(x, 30, 16, 1, 'p'); R(x, 49, 16, 1, 'r'); mini('TNT', x + 2, 37, 'l'); } for (let x = 30; x < 210; x += 2) P(x, 28 + Math.round(Math.sin(x / 7) * 2), '1'); R(X(94, 54), 6, 54, 12, 'm'); R(X(94, 54) + 1, 7, 52, 10, '1'); txt('DANGER', X(94, 54) + 27, 9, 'm', { a: 'c' }); meta.blink.push({ x: X(118, 4), y: 20, c: 'q', per: 20, w: 4, h: 3 }); },
  pipes(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 3; k++) { const y = 12 + k * 12; R(8, y, 224, 6, ['8', 'z', 'q'][k]); R(8, y, 224, 1, ['E', 'y', 'p'][k]); R(8, y + 5, 224, 1, '1'); for (let x = 30 + k * 13; x < 232; x += 60) R(x, y - 1, 4, 8, '9'); } meta.dust.push({ x: X(130, 0), y: 18, steam: 1 }); },
  dozer(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 3; k++) { const x = X(40 + k * 60, 30); R(x, 36, 30, 14, 'F'); R(x, 36, 30, 1, 'E'); for (let j = 0; j < 30; j += 6) R(x + j, 36, 1, 14, 'e'); } line(8, 20, 232, 26, '1'); },
  yardtop() {}, yard() {},
  /* KRSH-TV TOWER */
  antenna(G, F, lk, r, fi, meta, X) {
    const mx = X(120, 18); for (let y = 0; y < 50; y += 5) { const w = 2 + Math.round(y / 5); line(mx + 9 - w, y, mx + 9 + w, y + 5, '9'); line(mx + 9 + w, y, mx + 9 - w, y + 5, '9'); R(mx + 9 - w, y, w * 2 + 1, 1, '8'); }
    R(mx + 9, 0, 1, 50, '8');
    for (const [dx, y] of [[-40, 28], [50, 34]]) { const x = X(120 + dx, 1); ell(x, y, 9, 8, '8'); ell(x + 1, y, 7, 6, '7'); R(x, y, 1, 1, '9'); line(x, y, x + 6, y - 6, '9'); R(x - 1, y + 8, 3, 50 - y - 8, '9'); }
    R(8, 48, 224, 8, '9'); R(8, 48, 224, 1, 'E');
    meta.blink.push({ x: mx + 9, y: 0, c: 'p', per: 30 }); meta.blink.push({ x: mx + 4, y: 25, c: 'q', per: 30, ph: 15 }); meta.blink.push({ x: mx + 14, y: 25, c: 'q', per: 30, ph: 15 });
  },
  studio(G, F, lk, r, fi, meta, X) {
    // the set: a curved backdrop with the station's logo, an ON AIR light, a camera on its pedestal
    R(X(60, 120), 8, 120, 40, 'A'); vramp(X(60, 120), 8, 120, 40, 'z', 0, 12); for (let k = 0; k < 120; k += 12) R(X(60, 120) + k, 8, 1, 40, 'z');
    R(X(90, 60), 14, 60, 18, '1'); txt('KRSH', X(90, 60) + 30, 16, 'p', { a: 'c' }); mini('CHANNEL 6', X(90, 60) + 13, 26, 'x');
    R(X(20, 22), 8, 22, 9, '1'); R(X(20, 22) + 1, 9, 20, 7, 'q'); mini('ON AIR', X(20, 22) + 0, 10, '7'); meta.blink.push({ x: X(20, 22) + 1, y: 9, w: 20, h: 7, c: 'r', per: 90, ph: 0, off: 1 });
    const cx = X(196, 16); R(cx, 26, 16, 10, '1'); R(cx + 1, 27, 14, 8, '9'); R(cx - 4, 29, 4, 5, '1'); disc(cx - 4, 31, 2, 'A'); R(cx + 7, 36, 2, 14, '1'); line(cx + 8, 48, cx, 54, '1'); line(cx + 8, 48, cx + 16, 54, '1'); P(cx + 12, 28, 'q');
  },
  control(G, F, lk, r, fi, meta, X) { for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { const x = X(30 + k * 30, 26), y = 6 + j * 17; R(x, y, 26, 15, '1'); R(x + 1, y + 1, 24, 12, 'A'); meta.screens.push({ x: x + 1, y: y + 1, w: 24, h: 12, k: k % 3 ? 'bars' : 'news', s: j * 6 + k }); } },
  neon(G, F, lk, r, fi, meta, X) { for (const [x, wd, c, c2] of [[24, 'LIVE', 'p', 's'], [100, 'TV6', 'y', 'x'], [170, 'NEWS', 'w', 's']]) { const xx = X(x, 50); R(xx, 10, 50, 14, '1'); txt(wd, xx + 25, 13, c, { a: 'c' }); meta.neon.push({ x: xx, y: 10, w: 50, c, c2, word: wd, wy: 13 }); } },
  archive(G, F, lk, r, fi, meta, X) { R(8, 0, 224, RH, 'I'); for (let y = 6; y < 50; y += 11) { R(8, y + 9, 224, 2, '9'); for (let x = 10; x < 230; x += 4) { const c = ['1', '9', '2', 'v', 'A'][((x * 3 + y) >> 2) % 5]; R(x, y, 3, 9, c); P(x + 1, y + 2, '8'); } } },
  makeup(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 4; k++) { const x = X(20 + k * 52, 34); R(x, 8, 34, 26, '1'); R(x + 2, 10, 30, 22, '6'); dith(x + 2, 10, 30, 22, '5', 6); line(x + 8, 30, x + 20, 12, '7'); for (let j = 0; j < 34; j += 5) { P(x + j, 8, 'l'); P(x + j, 33, 'l'); } for (let j = 8; j < 34; j += 5) { P(x, j, 'l'); P(x + 33, j, 'l'); } meta.neon.push({ x, y: 8, w: 34, c: 'l', c2: 'm', bulbs: 1, bx: x, by: 8, bw: 33, bh: 25, st: 5 }); } },
  server(G, F, lk, r, fi, meta, X) { R(8, 0, 224, RH, '1'); for (let k = 0; k < 9; k++) { const x = 14 + k * 24; R(x, 6, 20, RH - 6, '2'); R(x + 1, 7, 18, RH - 8, '1'); for (let y = 9; y < RH - 2; y += 4) { R(x + 2, y, 16, 3, '9'); R(x + 2, y, 16, 1, '8'); meta.screens.push({ x: x + 3, y: y + 1, w: 1, h: 1, k: 'led', s: k * 13 + y }); meta.screens.push({ x: x + 6, y: y + 1, w: 1, h: 1, k: 'led', s: k * 7 + y * 3 }); } } R(8, 2, 224, 2, '9'); },
  news(G, F, lk, r, fi, meta, X) { R(X(40, 160), 6, 160, 40, 'A'); vramp(X(40, 160), 6, 160, 40, 'z', 2, 12); for (let k = 0; k < 7; k++) { ell(X(56 + k * 22, 1), 18 + (k % 3) * 6, 7, 4, 'y'); } for (let k = 0; k < 160; k += 16) R(X(40, 160) + k, 6, 1, 40, 'z'); for (let k = 0; k < 40; k += 8) R(X(40, 160), 6 + k, 160, 1, 'z'); R(X(80, 80), 34, 80, 10, 'q'); txt('NEWS 6', X(80, 80) + 40, 35, '7', { a: 'c' }); },
  transmit(G, F, lk, r, fi, meta, X) { for (const x of [50, 170]) { const xx = X(x, 20); R(xx + 8, 16, 4, 34, '9'); for (let y = 18; y < 48; y += 3) { R(xx + 4, y, 12, 2, 'n'); P(xx + 4, y, 'm'); } ell(xx + 10, 12, 10, 5, '8'); ell(xx + 10, 11, 8, 3, 'E'); meta.sparks.push({ x: xx + 10, y: 7, arc: 1 }); } R(X(90, 60), 14, 60, 30, '1'); for (let k = 0; k < 6; k++) R(X(90, 60) + 4 + k * 9, 20, 6, 4, k % 2 ? 'C' : 'q'); for (let k = 0; k < 3; k++) { disc(X(90, 60) + 12 + k * 18, 34, 5, '9'); disc(X(90, 60) + 12 + k * 18, 34, 4, 'D'); } },
  tvlobby(G, F, lk, r, fi, meta, X) { R(X(50, 140), 6, 140, 30, '1'); R(X(50, 140) + 2, 8, 136, 26, 'v'); vramp(X(50, 140) + 2, 8, 136, 26, 'u', 10, 0); txt('KRSH-TV', X(50, 140) + 70, 12, 'y', { a: 'c' }); mini('THE WHOLE TRUTH, KRUSHED', X(50, 140) + 22, 24, 'x'); plant(X(24, 1), RH - 2, 1); plant(X(212, 1), RH - 2, 1); },
  /* KRUSH TOWER */
  penthouse(G, F, lk, r, fi, meta, X) { windowH(G, fi, X(20, 200), 6, 200, 34, lk, 'krush'); for (let x = 70; x < 220; x += 50) R(X(x, 1), 6, 1, 34, lk.trim[0]); R(X(104, 12), 16, 12, 26, 'm'); R(X(104, 12) + 1, 16, 2, 26, 'l'); mini('K', X(104, 12) + 5, 24, 'e'); },
  boardroom(G, F, lk, r, fi, meta, X) {
    // Mr. Krush's portrait, and a chart that only goes up
    const px = X(64, 36); R(px - 3, 3, 42, 34, lk.trim[0]); R(px - 2, 4, 40, 32, lk.trim[1]); R(px, 6, 36, 28, 'r'); vramp(px, 6, 36, 28, 'q', 6, 0);
    R(px, 6, 36, 1, 'f'); ell(px + 18, 18, 12, 10, 'q', 6);
    D.spr('kr_mini', px + 9, 12);
    R(px + 10, 35, 16, 3, lk.trim[0]); R(px + 11, 36, 14, 1, 'l');
    const cx = X(160, 50); R(cx, 10, 50, 30, '7'); R(cx, 10, 50, 1, '8'); for (let k = 0; k < 5; k++) R(cx + 4 + k * 9, 36 - k * 5 - 2, 6, k * 5 + 2, k < 4 ? 'i' : 'q'); line(cx + 4, 34, cx + 46, 13, 'q'); mini('$$$', cx + 4, 12, 'i');
    windowH(G, fi, X(26, 30), 10, 30, 26, lk, 'krush');
  },
  vault(G, F, lk, r, fi, meta, X) { R(8, 0, 224, RH, '9'); for (let x = 8; x < 232; x += 12) R(x, 0, 1, RH, '2'); const vx = X(150, 1); disc(vx, 26, 20, '1'); disc(vx, 26, 18, '8'); disc(vx, 26, 14, 'E'); disc(vx, 26, 4, '9'); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; line(vx, 26, vx + Math.round(Math.cos(a) * 11), 26 + Math.round(Math.sin(a) * 11), '9'); } R(vx - 2, 8, 4, 3, '9'); for (let k = 0; k < 5; k++) { R(X(30 + k * 14, 12), 44 - (k % 2) * 4, 12, 4, 'm'); R(X(30 + k * 14, 12), 44 - (k % 2) * 4, 12, 1, 'l'); } },
  gallery(G, F, lk, r, fi, meta, X) { picture(X(24, 34), 10, 34, 24, lk.trim[0], ['A', 'r', 'l', 'z', 'q'], r()); picture(X(96, 48), 8, 48, 28, lk.trim[0], ['n', 'f', '7', 'm', 'o'], r()); picture(X(180, 32), 12, 32, 22, lk.trim[0], ['x', 'i', '7', 'y', 'h'], r()); for (const x of [22, 216]) { R(X(x, 2), 34, 2, 18, lk.trim[0]); } for (let x = 24; x < 216; x += 2) P(X(x, 1), 36 + Math.round(Math.sin((x - 24) / 61 * Math.PI) * 4), 'q'); },
  offices(G, F, lk, r, fi, meta, X) { windows(G, F, lk, fi, X, [16, 82, 148, 210], 6, 18, 22); for (let k = 0; k < 4; k++) { const x = X(14 + k * 56, 40); R(x, 32, 40, 20, '8'); R(x, 32, 40, 1, 'E'); R(x + 1, 33, 38, 18, '9'); } R(X(196, 10), 30, 10, 22, 'x'); R(X(196, 10), 30, 10, 8, 'y'); },
  casino(G, F, lk, r, fi, meta, X) { R(8, 0, 224, RH, 'r'); for (let x = 8; x < 232; x += 6) P(x, 20 + (x % 4), 'q'); for (let k = 0; k < 6; k++) { const x = X(18 + k * 36, 22); R(x, 20, 22, 32, 'q'); R(x, 20, 22, 2, 'p'); R(x + 3, 26, 16, 8, '1'); for (let j = 0; j < 3; j++) { R(x + 4 + j * 5, 27, 4, 6, '7'); meta.screens.push({ x: x + 4 + j * 5, y: 27, w: 4, h: 6, k: 'slot', s: k * 3 + j }); } R(x + 21, 24, 2, 10, '9'); disc(x + 22, 23, 2, 'q'); bulbs(x, 18, 21, 2, 'l', 3); } R(X(80, 80), 6, 80, 12, '1'); txt('CASINO', X(80, 80) + 40, 8, 'm', { a: 'c' }); meta.neon.push({ x: X(80, 80), y: 6, w: 80, c: 'm', c2: 'l', word: 'CASINO', wy: 8 }); },
  models(G, F, lk, r, fi, meta, X) { for (let k = 0; k < 3; k++) { const x = X(20 + k * 72, 60); R(x, 8, 60, 30, 'z'); R(x + 1, 9, 58, 28, 'A'); for (let j = 0; j < 58; j += 6) R(x + 1 + j, 9, 1, 28, 'z'); for (let j = 0; j < 28; j += 6) R(x + 1, 9 + j, 58, 1, 'z'); R(x + 10, 20, 38, 14, 'x'); R(x + 10, 20, 38, 1, '7'); R(x + 22, 12, 14, 8, 'x'); mini('MEGA MALL', x + 12, 35, '7'); } },
  security(G, F, lk, r, fi, meta, X) { R(8, 0, 224, RH, '1'); for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) { const x = X(18 + k * 30, 26), y = 4 + j * 14; R(x, y, 26, 12, '9'); R(x + 1, y + 1, 24, 10, 'k'); meta.screens.push({ x: x + 1, y: y + 1, w: 24, h: 10, k: 'cctv', s: j * 7 + k }); } },
  gym(G, F, lk, r, fi, meta, X) { R(X(20, 200), 6, 200, 36, '9'); R(X(20, 200) + 2, 8, 196, 32, '5'); dith(X(20, 200) + 2, 8, 196, 32, '4', 8); for (let k = 0; k < 196; k += 40) line(X(20, 200) + k + 8, 38, X(20, 200) + k + 26, 10, '6'); R(X(90, 50), 10, 50, 12, 'q'); txt('PUMP', X(90, 50) + 25, 12, '7', { a: 'c' }); for (let k = 0; k < 6; k++) { const x = X(30 + k * 10, 6); R(x, 44, 6, 3, '1'); R(x + 1, 45, 4, 1, '8'); } },
  garagetop() {}, garage() {},
  /* the tutorial */
  t_walk(...a) { ROOMS_ART.suite(...a); }, t_top(...a) { ROOMS_ART.corridor(...a); }, t_mid(...a) { ROOMS_ART.banquet(...a); }, t_exit(...a) { ROOMS_ART.lobby(...a); }, t_goon(...a) { ROOMS_ART.corridor(...a); }, t_save(...a) { ROOMS_ART.suite(...a); },
  t_floors(...a) { ROOMS_ART.toys(...a); }, t_glass(...a) { ROOMS_ART.fashion(...a); }, t_megaS(...a) { ROOMS_ART.boardroom(...a); },
};
function mirX(F, x, w) { return F.mir ? SW - x - w : x; }
function shop(x, word, c, c2, meta) { const w = Math.max(40, miniW(word) * 2 + 16); R(x, 4, w, 9, '1'); R(x + 1, 5, w - 2, 7, '2'); txt(word, x + w / 2, 5, c, { a: 'c' }); meta.neon.push({ x, y: 4, w, c, c2, word, wy: 5 }); dith(x, 13, w, 3, c, 3); }
function menu(x, word, c, meta) { R(x, 4, 56, 30, '1'); R(x + 1, 5, 54, 9, c); txt(word, x + 28, 6, '7', { a: 'c' }); for (let k = 0; k < 4; k++) { R(x + 4, 17 + k * 4, 30, 1, '8'); R(x + 44, 17 + k * 4, 8, 1, 'm'); } meta.neon.push({ x, y: 4, w: 56, c: '7', c2: 'D', word, wy: 6, bg: c }); }
function mannequin(x, y, s) { R(x - 2, y - 26, 5, 5, 'E'); R(x - 4, y - 21, 9, 10, ['u', 'y', 'q'][s % 3]); R(x - 4, y - 21, 9, 1, '7'); R(x - 3, y - 11, 3, 9, '1'); R(x + 1, y - 11, 3, 9, '1'); R(x - 5, y - 2, 11, 2, '8'); }
function guitar(x, y, c) { R(x + 2, y, 2, 14, 'e'); R(x + 1, y - 2, 4, 3, '1'); ell(x + 3, y + 18, 5, 4, c); ell(x + 3, y + 23, 6, 4, c); disc(x + 3, y + 20, 1, '1'); R(x + 2, y + 24, 3, 1, '1'); }

/* ---------------- per frame: the slab, the lamps and screens, the dust ---------------- */
function slab(G, x, y, k, lk, c, crum, F) {
  const K = G.K;
  const sh = crum ? ((crum.t >> 1) % 2 ? 1 : -1) * (crum.t < 12 ? 1 : 0) : 0; x += sh;
  const fl = lk.floor, con = lk.con;
  // the finish on top (carpet, tiles, boards), then the poured concrete: aggregate, and its underside
  const body = () => { R(x, y + 2, 8, 6, con[1]); P(x + (c * 3) % 7, y + 4, con[2]); P(x + (c * 5 + 3) % 7, y + 6, con[0]); P(x + (c * 2 + 1) % 7, y + 5, con[2]); R(x, y + 7, 8, 1, con[2]); };
  const top = () => { if (F.theme === 'mart') { R(x, y, 4, 2, ((c) % 2) ? fl[0] : fl[1]); R(x + 4, y, 4, 2, ((c) % 2) ? fl[1] : fl[0]); } else if (F.theme === 'steel') { R(x, y, 8, 2, fl[0]); P(x + (c % 4) * 2, y, fl[2]); R(x + 7, y, 1, 2, fl[1]); } else { R(x, y, 8, 2, fl[0]); P(x + (c % 2) * 4 + 1, y, fl[2]); P(x + (c % 2) * 4 + 5, y + 1, fl[1]); } };
  switch (k) {
    case K.CON: top(); body(); break;
    case K.CRACK: {
      top(); body();
      // cracks that open up, with dust in them
      const o = c % 3;
      P(x + 1 + o, y + 1, '1'); P(x + 2 + o, y + 2, '1'); P(x + 2 + o, y + 3, '1'); P(x + 3 + o, y + 4, '1'); P(x + 3 + o, y + 5, '1'); P(x + 4 + o, y + 6, '1'); P(x + 3 + o, y + 2, con[0]);
      P(x + 6, y + 2 + c % 2, '1'); P(x + 5, y + 3 + c % 2, '1'); P(x + 6, y + 4 + c % 2, '1'); P(x + 7, y, '1'); P(x, y + 1, '1');
      if (crum) { P(x + 2 + o, y + 8, con[0]); P(x + 5, y + 9, con[1]); }
      break;
    }
    case K.STEEL: R(x, y, 8, 8, '9'); R(x, y, 8, 1, '7'); R(x, y + 1, 8, 1, '8'); R(x, y + 3, 8, 2, '2'); R(x, y + 6, 8, 2, '1'); R(x, y + 3, 8, 1, '8'); P(x + 1, y + 1, 'E'); if (c % 2) { R(x + 3, y + 5, 2, 1, '8'); P(x + 3, y + 6, '9'); } else { P(x + 7, y + 4, '9'); } break;
    case K.GLASS: R(x, y, 8, 8, 'z'); R(x, y, 8, 1, 'x'); R(x, y + 1, 8, 1, 'y'); R(x, y + 7, 8, 1, 'A'); R(x, y + 5, 8, 2, 'A'); P(x + (c * 3) % 6 + 1, y + 2, '7'); P(x + (c * 3) % 6 + 2, y + 3, 'x'); P(x + (c * 3) % 6 + 3, y + 4, 'y'); if (c % 2) R(x + 7, y + 1, 1, 6, '9'); break;
    case K.REBAR: case K.REBAR2: top(); body(); for (let k2 = 3; k2 < 8; k2 += 3) { R(x, y + k2, 8, 1, k === K.REBAR2 ? 'c' : 'd'); P(x + (k2 + c) % 8, y + k2, k === K.REBAR2 ? 'G' : 'c'); } if (k === K.REBAR2) { P(x + 3, y + 1, '1'); P(x + 4, y + 2, '1'); P(x + 4, y + 3, '1'); P(x + 5, y + 4, '1'); R(x + 3, y + 5, 3, 1, con[2]); } break;
    case K.FOUND: R(x, y, 8, 8, '9'); R(x, y, 8, 2, con[0]); R(x, y + 2, 8, 1, '8'); R(x + (c % 2) * 4, y + 4, 4, 1, '2'); R(x + ((c + 1) % 2) * 4, y + 6, 4, 1, '2'); P(x + (c * 3) % 8, y + 5, '8'); break;
    case K.LADDER: R(x, y, 8, 8, '1'); ladder(x, y); break;
    default: R(x, y, 8, 8, '9');
  }
}
function gap(x, y, left, right) {
  // a hole broken through: dark, with torn edges and a bent rebar
  R(x, y, 8, 8, '0');
  if (left) { R(x, y, 1, 8, '9'); P(x + 1, y + 2, '9'); P(x + 1, y + 5, '8'); R(x + 1, y + 6, 3, 1, 'd'); }
  if (right) { R(x + 7, y, 1, 8, '9'); P(x + 6, y + 3, '9'); P(x + 6, y + 6, '8'); R(x + 4, y + 4, 3, 1, 'd'); }
}

function drawFloor(G, fi) {
  const S = G.S, L = G.L, y = G.sy(fi * G.FH), K = G.K, F = L.floors[fi], lk = LOOK[F.theme];
  const c = G.floorBake(fi), r = fi * G.FR + 7, yy = y + RH;
  // the slab is painted into the bake too, again only when one of its tiles has changed
  let sig = ''; for (let cc = 1; cc < 29; cc++) sig += String.fromCharCode(65 + L.g[r * 30 + cc]);
  if (c.slabSig !== sig) {
    const prev = D.use(c.getContext('2d'));
    for (let cc = 1; cc < 29; cc++) {
      const k = L.g[r * 30 + cc], x = cc * 8;
      if (k === K.AIR) gap(x, RH, L.g[r * 30 + cc - 1] !== K.AIR, L.g[r * 30 + cc + 1] !== K.AIR);
      else slab(G, x, RH, k, lk, cc, null, F);
    }
    D.use(prev); c.slabSig = sig;
  }
  D.g.drawImage(c, 0, y);
  live(G, c.meta, y, fi);
  // crumbling tiles shake: painted live over the bake
  for (const q of S.crum) if (q.r === r) for (let cc = q.c0; cc <= q.c1; cc++) { const k = L.g[r * 30 + cc]; if (k !== K.AIR) { R(cc * 8, yy, 8, 8, '0'); slab(G, cc * 8, yy, k, lk, cc, q, F); } }
  // the shadow of the slab's lip on the room under it
  dith(8, yy + 8, 224, 2, '1', 6);
  for (let rr = 0; rr < 7; rr++) for (let cc = 1; cc < 29; cc++) if (L.g[(fi * G.FR + rr) * 30 + cc] === K.CRATE) G.crateTile(cc, fi * G.FR + rr, y + rr * 8);
}
function crate(x, y) {
  R(x, y, 16, 16, '1'); R(x + 1, y + 1, 14, 14, 'c'); R(x + 1, y + 1, 14, 1, 'G'); R(x + 1, y + 14, 14, 1, 'e');
  R(x + 1, y + 4, 14, 1, 'd'); R(x + 1, y + 11, 14, 1, 'd');
  for (let k = 0; k < 10; k++) { P(x + 3 + k, y + 3 + k, 'd'); P(x + 3 + k, y + 4 + k, 'e'); }
  R(x + 1, y + 1, 2, 14, 'd'); R(x + 13, y + 1, 2, 14, 'd'); R(x + 1, y + 1, 1, 14, 'G'); for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(x + a, y + b, '8');
  mini('TNT', x + 3, y + 6, 'e');
}

// the moving bits of a floor's bake
function live(G, m, y, fi) {
  if (!m) return;
  const f = G.S.frame | 0, t = G.S.t | 0, T = f + t * 0;
  // lamps: one in a while flickers (seeded per lamp); a fire breathes
  m.lamps.forEach((l, i) => {
    if (l.fire) { const k = (T >> 3) + i; R(l.x, y + l.y + ((k % 3) ? 1 : 0), l.w, 1, (k % 2) ? 'l' : 'n'); return; }
    const h = hash(fi * 7 + i, T >> 3);
    if (h < 0.035 || (hash(fi + i * 3, 1) < 0.25 && ((T >> 2) % 37) < 2)) D.rect(l.x, y + l.y, l.w, l.h, l.c);
  });
  for (const b of m.blink) { const on = ((T + (b.ph || 0)) % b.per) < b.per / 2; if (b.off) { if (!on) R(b.x, y + b.y, b.w, b.h, b.c); continue; } if (on) { R(b.x - 1, y + b.y, 3, 1, b.c); R(b.x, y + b.y - 1, 1, 3, b.c); P(b.x, y + b.y, '7'); if (b.w) R(b.x, y + b.y, b.w, b.h, b.c); } }
  for (const n of m.neon) {
    if (n.bulbs && n.bw) { const ph = (T >> 3) % 3, st = n.st || 4; for (let k = ph * 2; k <= n.bw; k += st * 3 / 2 | 0 || 6) { P(n.bx + k, y + n.by, '7'); P(n.bx + n.bw - k, y + n.by + n.bh, '7'); } continue; }
    if (n.word && hash(fi * 13 + n.x, T >> 4) < 0.06) { R(n.x + 1, y + n.wy, n.w - 2, 7, n.bg || '1'); if (hash(n.x, T >> 2) < 0.5) txt(n.word, n.x + n.w / 2, y + n.wy, n.bg ? '9' : '2', { a: 'c' }); }
    if (!n.word && !n.bulbs && ((T >> 5) % 5) === 0 && hash(n.x + fi, T >> 2) < 0.5) R(n.x, y + n.y, n.w, 1, n.c2);
  }
  for (const s of m.screens) screen(s, y, T);
  // sparks from cut cables, arcs on the coils
  for (const s of m.sparks) { const ph = hash(s.x + fi, (T >> 2)); if (ph < 0.3) { const n = 3 + ((ph * 20) | 0); for (let i = 0; i < n; i++) P(s.x + Math.round((hash(i, T) - 0.5) * 8), y + s.y + Math.round(hash(i + 5, T) * 6) - (s.arc ? 4 : 0), i % 2 ? 'l' : '7'); } }
  // dust sifting from the cracks; steam from vents (faster when the collapse is near)
  const near = Math.max(0, 1 - (G.S.P ? (G.S.P.y - G.S.col) : 999) / (G.FH * 3));
  for (let i = 0; i < m.dust.length; i++) {
    const d = m.dust[i];
    if (d.steam) { for (let k = 0; k < 4; k++) { const a = ((T + k * 11 + i * 7) % 44), sx = d.x + Math.round(Math.sin((T + k * 9) / 9) * 2) + (k % 2 ? 2 : -2), sy = y + d.y - a / 2; dith(sx - 2, sy, 4 + (a >> 4), 3, '8', Math.max(0, 7 - (a >> 3))); } continue; }
    const n = 2 + Math.round(near * 4);
    for (let k = 0; k < n; k++) { const per = 30 + k * 5, a = (T * (1 + near) + k * 13 + i * 29) % per; P(d.x + ((k * 3) % 5) - 2 + ((a >> 3) % 2), y + d.y + a, k % 2 ? '8' : 'E'); }
  }
}
function screen(s, y, T) {
  const x = s.x, yy = y + s.y;
  switch (s.k) {
    case 'led': if (hash(s.s, T >> 3) < 0.5) P(x, yy, hash(s.s, 9) < 0.3 ? 'p' : 'C'); break;
    case 'slot': { const v = (hash(s.s, T >> 5) * 4) | 0; R(x, yy, s.w, s.h, '7'); const c = ['q', 'm', 'h', 'y'][v]; R(x + 1, yy + 1, 2, 3, c); P(x + 1, yy + 4, '1'); break; }
    case 'tv': { const ph = (T >> 6) % 3; if (ph === 0) { R(x, yy, s.w, s.h, 'z'); R(x + 5, yy + 2, 6, 6, 'b'); R(x + 4, yy + 1, 8, 2, '1'); R(x + 6, yy + 5, 4, 1, 'q'); } else if (ph === 1) { for (let k = 0; k < 7; k++) R(x + k * 2 + 1, yy, 2, s.h, ['7', 'm', 'y', 'h', 'u', 'q', 'A'][k]); } else { R(x, yy, s.w, s.h, 'A'); for (let k = 0; k < 6; k++) P(x + ((hash(k, T >> 1) * s.w) | 0), yy + ((hash(k + 9, T >> 1) * s.h) | 0), '8'); } break; }
    case 'bars': R(x, yy, s.w, s.h, 'A'); for (let k = 0; k < 5; k++) { const h = 2 + ((hash(s.s * 5 + k, T >> 4) * (s.h - 3)) | 0); R(x + 2 + k * 4, yy + s.h - h, 3, h, k % 2 ? 'y' : 'C'); } break;
    case 'news': R(x, yy, s.w, s.h, 'z'); R(x + 8, yy + 3, 8, 7, 'b'); R(x + 7, yy + 2, 10, 2, 'e'); R(x, yy + s.h - 3, s.w, 3, 'q'); for (let k = 0; k < s.w; k += 3) if (((k + (T >> 2)) % 9) < 5) P(x + k, yy + s.h - 2, '7'); break;
    case 'cctv': { R(x, yy, s.w, s.h, 'k'); for (let k = 0; k < s.h; k += 2) R(x, yy + k, s.w, 1, 'j'); const px = (T / 3 + s.s * 17) % (s.w + 10) - 5; if (px > 0 && px < s.w - 2) { R(x + px, yy + 3, 2, 6, 'g'); } if (hash(s.s, T >> 5) < 0.15) R(x, yy, s.w, s.h, 'i'); mini('REC', x + 1, yy + 1, (T >> 4) % 2 ? 'q' : 'k'); break; }
  }
}

/* ---------------- the collapse front ---------------- */
// the rubble above the front: baked once (240×128, tiled) — slabs, rebar, furniture, embers
let RUBBLE = null;
function rubble() {
  if (RUBBLE) return RUBBLE;
  const c = document.createElement('canvas'); c.width = SW; c.height = 128; const g = c.getContext('2d'), prev = D.use(g), r = rng(777);
  R(0, 0, SW, 128, '1');
  for (let i = 0; i < 70; i++) {
    const x = (r() * SW) | 0, y = (r() * 128) | 0, w = 10 + (r() * 26) | 0, h = 3 + (r() * 5) | 0, tilt = (r() - 0.5) * 0.8;
    for (let k = 0; k < w; k++) { const yy = y + Math.round(k * tilt); R((x + k) % SW, (yy + 128) % 128, 1, h, r() < 0.85 ? '9' : '2'); P((x + k) % SW, (yy + 128) % 128, '8'); }
    if (r() < 0.4) { const yy = (y + h + 128) % 128; line(x, yy, x + w * 0.6, yy + (r() - 0.5) * 12, 'd'); }
  }
  for (let i = 0; i < 26; i++) { const x = (r() * SW) | 0, y = (r() * 128) | 0; dith(x - 6, y - 3, 12, 6, 'o', 4); P(x, y, 'n'); P(x + 1, y, 'm'); }
  for (let i = 0; i < 14; i++) { const x = (r() * SW) | 0, y = (r() * 128) | 0; R(x, y, 6, 4, ['q', 'e', 'z', 'u'][i % 4]); R(x, y, 6, 1, '8'); }
  D.use(prev); RUBBLE = c; return c;
}
const BANDS = [];
function dustBand(L) {
  if (BANDS[L]) return BANDS[L];
  const c = document.createElement('canvas'); c.width = 520; c.height = 26; const g = c.getContext('2d'), prev = D.use(g);
  const col = ['9', '8', 'E'][L], n = 9 + L * 2;
  for (let k = 0; k < n; k++) for (const w of [0, 260]) {
    const x = k * 260 / n + w + 5, rr = 6 + ((k * 5 + L * 3) % 6) - L, yy = 8 + ((k * 3) % 5);
    ell(Math.round(x), yy, rr + 3, rr, col, 6 - L); ell(Math.round(x), yy, rr, rr - 2, col, 12 - L * 2);
  }
  D.use(prev); BANDS[L] = c; return c;
}
function collapse(G) {
  const S = G.S, y = G.sy(S.col), T = S.frame | 0;
  if (y < VY - 40) return;
  const top = VY, bot = Math.min(VY + VH, y);
  if (bot > top) {
    const rb = rubble(), off = ((S.col | 0) % 128 + 128) % 128;
    for (let yy = bot - off - 128 * Math.ceil((bot - top) / 128 + 1); yy < bot; yy += 128) { const y0 = Math.max(top, yy), y1 = Math.min(bot, yy + 128); if (y1 > y0) D.g.drawImage(rb, 0, y0 - yy, SW, y1 - y0, 0, y0, SW, y1 - y0); }
    // the glow from inside, breathing
    vramp(0, Math.max(top, bot - 30), SW, Math.min(30, bot - top), 'o', 0, 4 + ((T >> 4) % 2));
  }
  // the ragged edge: broken slab ends, rebar poking out
  for (let x = 0; x < SW; x += 4) { const h = 3 + ((x * 13 + (T >> 3) * 5) % 7); R(x, y - 3, 4, h, (x >> 2) % 3 ? '9' : '8'); P(x, y - 3, 'E'); if ((x * 7) % 23 === 0) line(x, y - 2, x + 3, y + 6, 'd'); }
  // the billowing dust: three baked layers of puffs, rolling at their own speeds and bobbing
  for (let L = 0; L < 3; L++) {
    const band = dustBand(L), sp = (L + 1) * 0.35 * (L % 2 ? -1 : 1), off = (((T * sp) % 260) + 260) % 260 | 0, yy = y - 4 + L * 3 + Math.round(Math.sin((T + L * 40) / 14) * 2);
    D.g.drawImage(band, off, 0, SW, 26, 0, yy, SW, 26);
  }
  dith(0, y + 10, SW, 10, 'E', 3); dith(0, y + 18, SW, 10, '8', 2);
  // stones raining just under the front
  for (let k = 0; k < 10; k++) { const a = (T * 2 + k * 37) % 70, x = (k * 53 + (T >> 6) * 31) % SW; if (y + a < VY + VH) { R(x, y + 6 + a, 2, 2, '9'); P(x, y + 6 + a, '8'); } }
  if (S.jack > 0) { for (const x of [40, 120, 200]) { R(x - 2, y - 4, 4, 14, '9'); R(x - 1, y - 4, 1, 14, '8'); R(x - 6, y + 9, 12, 3, 'n'); R(x - 6, y + 9, 12, 1, 'm'); R(x - 4, y - 6, 8, 2, 'n'); } }
}
// near the front: the edges of the screen go dark red, and the room shakes a little dust
function danger(G) {
  const S = G.S, P2 = S.P; if (!P2 || S.mode !== 'play') return;
  const d = P2.y - S.col, k = 1 - d / (G.FH * 1.6);
  if (k <= 0) return;
  const lv = Math.round(k * 5 + ((S.frame >> 3) % 2)), y0 = VY;
  dith(0, y0, SW, 6, 'r', lv); dith(0, y0, 10, VH, 'r', lv - 1); dith(SW - 10, y0, 10, VH, 'r', lv - 1);
}


/* ---------------- the bosses ---------------- */
function bruno(G, B) {
  const S = G.S, L = G.L, fy = G.sy(L.bottom - 8), x = Math.round(B.x), d = B.dir, bob = (B.t >> 2) % 2, T = B.t | 0;
  const flash = B.inv > 0 && (B.inv >> 2) % 2;
  const Y = flash ? ['7', '7', 'D', 'E'] : ['l', 'm', 'n', 'o'];   // the body's yellow: light, base, shade, dark
  // rect / px / line in the dozer's own frame: dx forward (toward the blade) is +
  const RR = (dx, y, w, h, c) => R(d > 0 ? x + dx : x - dx - w + 1, y, w, h, c), PP = (dx, y, c) => P(x + d * dx, y, c), LL = (a, b, c2, e, c) => line(x + d * a, b, x + d * c2, e, c);
  // shadow on the floor
  dith(x - 34, fy - 1, 68, 2, '1', 10);
  // the tracks: a loop of links round a sprocket, an idler and four road wheels
  RR(-31, fy - 13, 63, 13, '1'); RR(-29, fy - 12, 59, 11, '2');
  for (let k = -29; k < 30; k += 3) { const o = ((k + (d > 0 ? -1 : 1) * (T >> 1)) % 6 + 6) % 6 < 3; RR(k, fy - 13, 2, 2, o ? '9' : '8'); RR(k, fy - 2, 2, 2, o ? '8' : '9'); }
  for (const [wx, wr] of [[-25, 5], [-12, 4], [0, 4], [12, 4], [25, 5]]) { disc(x + d * wx, fy - 7, wr, '1'); disc(x + d * wx, fy - 7, wr - 1, '9'); disc(x + d * wx, fy - 7, wr - 3 < 1 ? 1 : wr - 3, '8'); const a = T / 3 * d; P(x + d * wx + Math.round(Math.cos(a) * (wr - 2)), fy - 7 + Math.round(Math.sin(a) * (wr - 2)), '1'); }
  RR(-32, fy - 15, 64, 2, Y[2]); RR(-32, fy - 15, 64, 1, Y[1]); RR(-32, fy - 14, 64, 1, Y[3]);
  const b0 = fy - 29 - bob;
  // the push arms and the blade (in front)
  LL(14, b0 + 18, 29, fy - 9, '1'); LL(14, b0 + 17, 29, fy - 10, Y[3]); LL(14, b0 + 16, 29, fy - 11, Y[2]);
  LL(10, b0 + 6, 28, b0 + 12, '1'); LL(10, b0 + 5, 28, b0 + 11, '8'); LL(10, b0 + 4, 20, b0 + 7, '7');
  RR(29, fy - 33, 8, 32, '1'); RR(30, fy - 32, 5, 30, '9'); RR(30, fy - 32, 2, 30, '8'); RR(35, fy - 30, 1, 27, '2');
  for (let k = 0; k < 30; k += 4) RR(30, fy - 32 + k, 5, 2, ((k >> 2) % 2) ? Y[1] : '1');
  RR(29, fy - 4, 8, 3, 'E'); RR(29, fy - 4, 8, 1, '7'); RR(28, fy - 35, 10, 3, '1'); RR(29, fy - 34, 8, 1, '8');
  // the engine hood: a rounded slab of yellow, louvres, a stripe, KRUSH stencil, rivets
  RR(-26, b0, 46, 15, '1'); RR(-25, b0 + 1, 44, 13, Y[1]); RR(-25, b0 + 1, 44, 2, Y[0]); RR(-25, b0 + 11, 44, 3, Y[2]); RR(-25, b0 + 13, 44, 1, Y[3]);
  RR(18, b0 + 2, 2, 11, Y[2]); RR(19, b0 + 1, 1, 13, '1');
  for (let k = 0; k < 5; k++) { RR(0 + k * 3, b0 + 4, 2, 6, '1'); RR(0 + k * 3, b0 + 4, 2, 1, Y[3]); }
  for (let k = -24; k < 19; k += 4) { RR(k, b0 + 11, 2, 2, '1'); }
  for (const k of [-22, -6, 10, 16]) PP(k, b0 + 3, Y[3]);
  // the exhaust stack with a flap
  RR(4, b0 - 12, 3, 12, '1'); RR(5, b0 - 11, 1, 11, '9'); RR(3, b0 - 13, 5, 2, '1'); if ((T >> 2) % 2) RR(4, b0 - 15, 4, 1, '9');
  if (B.t % 6 === 0 && S.mode === 'play') S.fx.push({ k: 'smoke', x: B.x + d * 5, y: L.bottom - 8 - 46, vx: -d * 0.3, vy: -0.7, t: 28 });
  // the cab: a frame, glass with the sky in it, Big Bruno chewing his cigar
  const cy = b0 - 15;
  RR(-26, cy, 27, 16, '1'); RR(-25, cy + 1, 25, 14, Y[2]); RR(-23, cy + 2, 21, 11, 'A'); vramp(x + (d > 0 ? -23 : 2), cy + 2, 21, 11, 'z', 10, 0);
  // Bruno: hardhat, face, brow, moustache, cigar (seen through the glass)
  const hx = -14;
  RR(hx - 4, cy + 3, 10, 3, Y[1]); RR(hx - 5, cy + 5, 12, 1, Y[2]); RR(hx - 3, cy + 6, 8, 6, 'b'); RR(hx - 3, cy + 6, 8, 1, 'c');
  RR(hx + 1, cy + 7, 3, 1, '1'); PP(hx + 3, cy + 8, '1'); RR(hx - 1, cy + 10, 6, 1, 'e'); RR(hx, cy + 11, 4, 1, 'e'); RR(hx + 5, cy + 10, 4, 1, 'D'); PP(hx + 9, cy + 10, (T >> 3) % 2 ? 'n' : 'o');
  RR(hx - 3, cy + 12, 8, 1, '4');
  // glass glint and pillars
  LL(-20, cy + 12, -14, cy + 3, 'x'); LL(-18, cy + 12, -13, cy + 6, 'y');
  RR(-26, cy, 2, 16, Y[1]); RR(-1, cy, 2, 16, Y[1]); RR(-13, cy + 1, 1, 13, '1');
  // the roof (the target): a striped plate and a turning beacon
  RR(-28, cy - 3, 31, 3, '1'); for (let k = -27; k < 2; k += 4) RR(k, cy - 2, 2, 1, flash ? 'p' : 'q'); for (let k = -25; k < 2; k += 4) RR(k, cy - 2, 2, 1, '7');
  const bk = (T >> 2) % 4; RR(-15, cy - 6, 5, 3, '1'); RR(-14, cy - 5, 3, 2, bk < 2 ? 'n' : 'o'); if (bk === 0) { RR(-20, cy - 5, 4, 1, 'l'); } if (bk === 2) { RR(-9, cy - 5, 4, 1, 'l'); }
  if (B.inv > 0 || B.st === 'hurt') for (let k = 0; k < 3; k++) { const a = S.t / 6 + k * 2.1; D.spr('star', x - d * 14 - 2 + Math.cos(a) * 10, cy - 12 + Math.sin(a) * 3); }
  if (B.st === 'crash') { for (let k = 0; k < 4; k++) P(x + d * (38 + k), fy - 20 + ((T + k * 5) % 14), '8'); }
}
function krusher(G, B) {
  const S = G.S, L = G.L, fy = G.sy(L.bottom - 8), x = Math.round(B.x), h = Math.round(B.h || 0), T = S.t | 0;
  const flash = B.inv > 0 && (B.inv >> 2) % 2;
  if (B.st === 'seek') {
    // the floor heaves where it is coming: cracks spreading, grit jumping
    const k = Math.min(1, B.t / 60);
    for (let i = -3; i <= 3; i++) { if (Math.abs(i) > k * 3 + 0.5) continue; line(x + i * 5, fy, x + i * 6 + (i % 2), fy - 2, '1'); }
    for (let i = 0; i < 4; i++) if ((T + i * 3) % 8 < 3) P(x - 8 + i * 5, fy - 2 - ((T + i) % 3), '8');
  }
  if (h <= 0) return;
  const top = fy - h;
  // the shaft: steel rings with rivets, a red hazard slot, chrome rams on its sides
  R(x - 15, top + 12, 30, h - 12, '1');
  for (let yy = top + 13; yy < fy; yy += 6) {
    R(x - 14, yy, 28, 5, flash ? '7' : '8'); R(x - 14, yy, 28, 1, flash ? '7' : 'E'); R(x + 9, yy, 5, 5, '9'); R(x - 14, yy, 3, 5, 'E'); R(x - 14, yy + 4, 28, 1, '9');
    P(x - 10, yy + 2, '9'); P(x + 6, yy + 2, '9'); R(x - 2, yy + 1, 4, 3, (yy >> 1) % 2 ? 'q' : 'r');
  }
  R(x - 18, top + 14, 3, h - 14, '9'); R(x - 18, top + 14, 1, h - 14, '7'); R(x + 15, top + 14, 3, h - 14, '9'); R(x + 16, top + 14, 1, h - 14, '8');
  // the torn floor round its foot
  for (let k = -22; k <= 22; k += 4) { const hh = 2 + ((k * 7 + 40) % 4); R(x + k - 1, fy - hh, 4, hh, '9'); P(x + k - 1, fy - hh, '8'); }
  if (B.st === 'open' || B.st === 'hurt' || B.st === 'sink') {
    // a glass dome on a gold collar; MR. KRUSH inside in his top hat, shaking his fist (wide-eyed and shouting when hit)
    const hurt = B.st === 'hurt' || B.st === 'sink' || flash, k2 = (T >> 3) % 2, cy0 = top + 1;
    ell(x, cy0, 15, 16, '1'); ell(x, cy0, 14, 15, flash ? '7' : 'A');
    const bob = hurt ? ((T >> 1) % 2) : 0;
    D.spr(hurt ? 'kr_mini_hurt' : 'kr_mini', x - 9 + bob, top - 13);
    if (!hurt) { R(x + 8 + k2, top - 3 - k2, 4, 4, '1'); R(x + 9 + k2, top - 2 - k2, 2, 2, 'b'); P(x + 9 + k2, top - 2 - k2, 'a'); R(x + 8 + k2, top + 1 - k2, 3, 6, '1'); R(x + 9 + k2, top + 1 - k2, 1, 6, '3'); }
    else { for (let k = 0; k < 2; k++) P(x - 12 + k * 22, top - 6 + ((T >> 2) + k) % 3, '7'); }
    R(x - 17, top + 8, 34, 7, '1'); R(x - 16, top + 9, 32, 5, 'm'); R(x - 16, top + 9, 32, 1, 'l'); R(x - 16, top + 13, 32, 1, 'o'); for (let k = -14; k < 16; k += 5) P(x + k, top + 11, 'o');
    // the dome's glint
    line(x - 10, top + 1, x - 7, top - 8, '7'); P(x - 11, top + 3, 'x'); P(x - 6, top - 10, 'x'); dith(x - 13, top - 9, 4, 12, 'x', 6); dith(x + 10, top - 10, 3, 6, 'x', 4);
  } else {
    // the drill head: fluted, turning, a hot tip
    for (let k = 0; k < 16; k++) {
      const w = 15 - k, yy = top + 12 - k;
      R(x - w, yy, w * 2, 1, '9'); R(x - w, yy, Math.max(1, w >> 1), 1, '8'); R(x + w - 2, yy, 2, 1, '1');
      const f = ((k + (T >> 1)) % 5); if (w > 2) { P(x - w + 1 + ((f * w * 2) / 5 | 0), yy, '1'); P(x - w + 1 + (((f + 2) % 5) * w * 2 / 5 | 0), yy, 'E'); }
    }
    P(x, top - 4, (T >> 1) % 2 ? 'l' : 'n'); P(x, top - 3, '8');
    if (B.st === 'rise') for (let i = 0; i < 4; i++) P(x - 6 + ((T * 3 + i * 5) % 13), top - 2 - ((T + i * 2) % 5), i % 2 ? 'l' : 'n');
  }
}

/* ---------------- the story pictures with MR. KRUSH (200×160 panels) ---------------- */
// a night skyline: towers with lit windows; `charge` puts a blinking red charge on each roof
function skyline(x, y, w, base, T, charge, c0, c1) {
  for (let i = 0; i < 12; i++) {
    const bw = 14 + (i * 7) % 12, bx = x - 6 + i * 18 + ((i * 5) % 7), bh = 26 + (i * 37) % 44, top = base - bh;
    R(bx, top, bw, bh, i % 2 ? c0 : c1); R(bx, top, 1, bh, c1 === '2' ? '3' : '2');
    if (i % 3 === 1) { R(bx + (bw >> 1) - 1, top - 6, 2, 6, c0); }
    for (let yy = top + 4; yy < base - 2; yy += 5) for (let xx = bx + 2; xx < bx + bw - 2; xx += 4) if (hash(xx * 3 + i, yy) < 0.4) P(xx, yy, hash(xx, yy + 5) < 0.66 ? 'n' : 'm');
    if (charge && i % 2 === 0 && ((T + i * 9) >> 4) % 3 === 0) { P(bx + 2, top + 1, 'p'); P(bx + 2, top, 'q'); }
  }
}
function storyKrush(x, y, w, h, T) {
  const cx = x + w / 2;
  // his penthouse office at night: the city through a big window, velvet drapes, a desk with the detonator and the clock
  R(x, y, w, h, 'H'); vramp(x, y, w, h, 'I', 4, 12);
  const wx = x + 14, wy = y + 6, ww = w - 28, wh = 112;
  R(wx - 3, wy - 3, ww + 6, wh + 6, '1'); R(wx - 2, wy - 2, ww + 4, wh + 4, 'F'); R(wx, wy, ww, wh, 'I');
  vramp(wx, wy + 40, ww, wh - 40, 'v', 0, 10); vramp(wx, wy + 80, ww, wh - 80, 'u', 0, 6);
  for (let i = 0; i < 26; i++) P(wx + (i * 53) % ww, wy + 2 + (i * 29) % 40, i % 4 ? '9' : '7');
  ell(wx + ww - 30, wy + 18, 9, 9, 'D'); ell(wx + ww - 27, wy + 16, 8, 8, 'I');           // a thin moon
  D.g.save(); D.g.beginPath(); D.g.rect(wx, wy, ww, wh); D.g.clip();
  skyline(wx, wy, ww, wy + wh, T, false, '2', '3');
  skyline(wx - 9, wy + 14, ww, wy + wh, T, true, '1', '2');
  // a far tower goes up every few seconds
  // a far tower goes up every few seconds: a flash, a fireball of puffs, then smoke climbing
  const k = (T % 200) / 200, ex = wx + ww - 62, by0 = wy + 80;
  if (k < 0.6) {
    const f = Math.min(1, k / 0.18), sm = Math.max(0, (k - 0.15) / 0.45);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, rr = 3 + f * 9; disc(ex + Math.round(Math.cos(a) * rr * 0.8), by0 - Math.round(sm * 26 + Math.abs(Math.sin(a)) * rr * 0.6) - i % 3 * 2, Math.round(3 + f * 4 + sm * 3), sm > 0.2 ? (i % 2 ? '9' : '3') : '1'); }
    if (sm < 0.7) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, rr = 2 + f * 8; const c = k < 0.04 ? '7' : sm < 0.15 ? (i % 2 ? 'l' : 'm') : sm < 0.4 ? (i % 2 ? 'n' : 'o') : 'q'; disc(ex + Math.round(Math.cos(a) * rr * 0.7), by0 - Math.round(sm * 22 + Math.abs(Math.sin(a)) * rr * 0.5), Math.max(1, Math.round(2 + f * 3 - sm * 3)), c); }
    if (k < 0.06) disc(ex, by0, 6, '7');
  }
  D.g.restore();
  for (const mx of [wx + ww / 3 | 0, wx + ww * 2 / 3 | 0]) { R(mx - 1, wy, 3, wh, '1'); R(mx, wy, 1, wh, 'F'); }
  R(wx, wy + 44, ww, 2, '1'); R(wx, wy + 44, ww, 1, 'F');
  // drapes
  for (const [dx, sg] of [[x, 1], [x + w - 22, -1]]) {
    R(dx, y, 22, h, 'r');
    for (let f = 0; f < 22; f += 5) { R(dx + f, y, 2, h, 'q'); R(dx + f + 2, y, 1, h, 'p'); }
    R(sg > 0 ? dx + 21 : dx, y, 1, h, '1'); R(dx, y, 22, 4, 'm'); R(dx, y + 3, 22, 1, 'o');
    R(sg > 0 ? dx + 6 : dx + 8, y + 62, 8, 3, 'm');   // the tie-back
  }
  // him, smug; a glint off the gold tooth
  const bx = cx - 62, by = y + 42;
  D.spr('kr_bust', bx, by);
  const gl = T % 120; if (gl < 14) { const gx = bx + 40, gy = by + 52, r = gl < 7 ? gl >> 1 : (14 - gl) >> 1; P(gx, gy, '7'); for (let i = 1; i <= r; i++) { P(gx - i, gy, '7'); P(gx + i, gy, '7'); P(gx, gy - i, '7'); P(gx, gy + i, '7'); } }
  // the desk: mahogany with a gold edge and a name plate
  const dy = y + 134;
  R(x, dy, w, h - (dy - y), 'e'); R(x, dy, w, 2, 'c'); R(x, dy + 2, w, 1, 'd'); R(x, dy + 3, w, 1, 'f');
  for (let i = 0; i < w; i += 40) R(x + i + 20, dy + 6, 1, h, 'f');
  R(cx - 62, dy + 8, 76, 12, '1'); R(cx - 61, dy + 9, 74, 10, 'n'); R(cx - 61, dy + 9, 74, 1, 'l'); R(cx - 61, dy + 18, 74, 1, 'o');
  txt('MR.KRUSH', cx - 24, dy + 11, 'e', { a: 'c' });
  // the detonator: a red box, a T-handle, a lamp that blinks
  const tx = x + 128, ty = dy - 16;
  R(tx, ty, 26, 17, '1'); R(tx + 1, ty + 1, 24, 15, 'q'); R(tx + 1, ty + 1, 24, 2, 'p'); R(tx + 1, ty + 14, 24, 2, 'r');
  for (let i = 0; i < 4; i++) { R(tx + 3 + i * 6, ty + 7, 4, 1, 'm'); R(tx + 4 + i * 6, ty + 8, 4, 1, '1'); }
  R(tx + 11, ty - 16, 4, 16, '1'); R(tx + 12, ty - 16, 2, 16, '8'); R(tx + 12, ty - 16, 1, 16, 'E');
  R(tx + 2, ty - 20, 22, 5, '1'); R(tx + 3, ty - 19, 20, 3, '9'); R(tx + 3, ty - 19, 20, 1, '8');
  P(tx + 4, ty + 4, (T >> 3) % 2 ? 'l' : 'o'); line(tx + 26, ty + 12, tx + 38, dy + 2, '1');
  // the clock: 11:59, the colon blinking
  const kx = x + 158, ky = dy - 15;
  R(kx, ky, 34, 15, '1'); R(kx + 1, ky + 1, 32, 13, 'f'); R(kx + 2, ky + 2, 30, 11, '1');
  const blink = (T >> 4) % 2;
  seg7(kx + 3, ky + 4, '11', 'p'); if (blink) { P(kx + 16, ky + 6, 'p'); P(kx + 16, ky + 10, 'p'); } seg7(kx + 18, ky + 4, '59', 'p');
}
// tiny seven-segment digits, 5×7 cells of 4×7
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function seg7(x, y, s, c) {
  for (let i = 0; i < s.length; i++) {
    const on = SEG[s[i]] || '', X0 = x + i * 6;
    if (on.includes('a')) R(X0 + 1, y, 3, 1, c); if (on.includes('g')) R(X0 + 1, y + 3, 3, 1, c); if (on.includes('d')) R(X0 + 1, y + 6, 3, 1, c);
    if (on.includes('f')) R(X0, y + 1, 1, 2, c); if (on.includes('b')) R(X0 + 4, y + 1, 1, 2, c); if (on.includes('e')) R(X0, y + 4, 1, 2, c); if (on.includes('c')) R(X0 + 4, y + 4, 1, 2, c);
  }
}
function storyMixer(x, y, w, h, T) {
  // the end: before dawn, MR. KRUSH stuck in the drum of a cement mixer, police lights on the street
  R(x, y, w, h, 'v'); vramp(x, y, w, 70, 'H', 14, 2); vramp(x, y + 60, w, 50, 'u', 0, 12); vramp(x, y + 90, w, 30, 't', 0, 8);
  for (let i = 0; i < 14; i++) P(x + (i * 61) % w, y + 2 + (i * 23) % 36, i % 3 ? '9' : '7');
  skyline(x, y + 30, w, y + 132, T, false, '1', '2');
  const gy = y + 142;
  R(x, gy, w, h - (gy - y), '2'); R(x, gy, w, 1, '9'); R(x, gy + 1, w, 1, '3');
  for (let i = 0; i < w; i += 24) R(x + ((i - T) % w + w) % w, gy + 10, 12, 2, 'E');
  // police lights wash the street from the left
  const blue = (T >> 3) % 2;
  // the truck: chassis, cab to the right, wheels
  const tb = gy - 8;
  R(x + 22, tb - 6, 162, 8, '1'); R(x + 23, tb - 5, 160, 3, '9'); R(x + 23, tb - 5, 160, 1, '8');
  const cxb = x + 150; R(cxb, tb - 40, 40, 36, '1'); R(cxb + 1, tb - 39, 38, 34, 'm'); R(cxb + 1, tb - 39, 38, 2, 'l'); R(cxb + 36, tb - 39, 3, 34, 'n');
  R(cxb + 14, tb - 35, 22, 13, '1'); R(cxb + 15, tb - 34, 20, 11, 'y'); vramp(cxb + 15, tb - 34, 20, 11, 'x', 10, 0); line(cxb + 18, tb - 33, cxb + 24, tb - 25, '7');
  R(cxb + 1, tb - 19, 38, 2, 'o'); mini('KRUSH', cxb + 10, tb - 15, 'r'); R(cxb + 38, tb - 10, 4, 6, '8'); P(cxb + 39, tb - 30, (T >> 3) % 2 ? 'l' : 'n');
  for (const wx of [x + 48, x + 76, x + 168]) { disc(wx, tb + 1, 8, '1'); disc(wx, tb + 1, 6, '9'); disc(wx, tb + 1, 2, '8'); const a = T / 5 + wx; P(wx + Math.round(Math.cos(a) * 4), tb + 1 + Math.round(Math.sin(a) * 4), 'E'); }
  // the drum, tilted up at the back and turning: an orange egg with spiral fins
  const dx = x + 98, dy2 = tb - 30, rx = 46, ry = 22, tilt = 0.24;
  const half = (xx, r) => { const u = xx / rx; return u < -0.55 ? r * (0.42 + (u + 1) * 0.95) : r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.1) / 0.9, 2) * (u > 0 ? 1 : 0)) ) * (u < 0 ? Math.min(1, 0.85 + (u + 0.55) * 0.3 + 0.15) : 1); };
  for (let xx = -rx - 1; xx <= rx + 1; xx++) { const hh = Math.round(half(Math.max(-rx, Math.min(rx, xx)), ry + 1)), cy = Math.round(dy2 + xx * tilt); R(dx + xx, cy - hh, 1, hh * 2 + 1, '1'); }
  for (let xx = -rx; xx <= rx; xx++) {
    const hh = Math.round(half(xx, ry)), cy = Math.round(dy2 + xx * tilt);
    for (let yy = -hh; yy <= hh; yy++) {
      const f = ((xx + yy * 1.6 + T * 0.6) % 16 + 16) % 16;
      let c = f < 3 ? 'o' : f < 4 ? 'm' : 'n';
      if (yy < -hh * 0.5) c = f < 3 ? 'n' : 'm'; if (yy > hh * 0.55) c = f < 3 ? 'd' : 'o';
      P(dx + xx, cy + yy, c);
    }
  }
  R(dx + 34, tb - 22, 6, 16, '1'); R(dx - 34, tb - 20, 6, 14, '1');
  // him, half out of the drum's mouth at the raised back end, bobbing; the cement lip in front of his chest
  const mx = dx - rx + 6, my = Math.round(dy2 + (-rx + 6) * tilt - ry * 0.62), bob = Math.round(Math.sin(T / 9) * 1.5);
  ell(mx, my + 2, 24, 5, '1'); ell(mx, my + 2, 23, 4, 'e');
  D.g.save(); D.g.beginPath(); D.g.rect(x, y, w, my + 4 - y); D.g.clip();
  D.spr('kr_mad', mx - 38, my - 74 + bob);
  D.g.restore();
  ell(mx, my + 5, 25, 4, '1'); ell(mx, my + 5, 24, 3, '9'); ell(mx, my + 4, 22, 2, '8'); R(mx - 19, my + 3, 38, 1, 'E');
  for (let i = 0; i < 5; i++) { const ox = mx - 18 + i * 9, dl = 2 + ((T / 4 + i * 7) % 9 | 0); R(ox, my + 8, 2, dl, 'E'); P(ox, my + 8 + dl, '8'); }
  // a speech balloon
  const sx = mx + 38, sy = my - 66, wd = 80;
  R(sx, sy, wd, 15, '1'); R(sx + 1, sy + 1, wd - 2, 13, '7'); for (let i = 0; i < 5; i++) R(sx + 2 + i, sy + 15 + i, 5 - i, 1, '1');
  txt('MY MALL!!', sx + wd / 2 + 1, sy + 4, 'q', { a: 'c' });
  // police lights from off the left edge, sweeping the road
  R(x, gy + 2, 30, 2, blue ? 'z' : 'r'); R(x, gy + 4, 18, 1, blue ? 'z' : 'r');
}

window.WreckScenery = {
  LOOK, dith, vramp, mini, miniW, rng, hash,
  story(sc, x, y, w, h, t) { if (sc === 'krush') storyKrush(x, y, w, h, t); else if (sc === 'boom') storyMixer(x, y, w, h, t); else return false; return true; },
  install(G) {
    G.floorBake = function (fi) {
      let c = this.bakes[fi]; if (c) return c;
      const keys = Object.keys(this.bakes); if (keys.length > 10) delete this.bakes[keys[0]];
      c = this.bakes[fi] = document.createElement('canvas'); c.width = SW; c.height = this.FH;
      return bake(this, fi, c);
    };
    G.drawFloor = function (fi) { drawFloor(this, fi); };
    G.crateTile = function (cc, r, y) {
      const L = this.L, K = this.K;
      if (L.g[r * 30 + cc - 1] === K.CRATE && !this.crateEdge(cc, r)) return;
      if (L.g[(r - 1) * 30 + cc] === K.CRATE) return;
      crate(cc * 8, y);
    };
    G.drawCollapse = function () { collapse(this); };
    G.drawDanger = function () { danger(this); };
    G.drawBoss = function (B) { if (B.k === 'bruno') { bruno(this, B); this.bossBar('BIG BRUNO', B); } else { krusher(this, B); this.bossBar('MR. KRUSH', B); } };
  },
};
})();
