/* SHADOWPLAY — the rooms. claude/bitbox-shadow-spec.md §6. Shared with tools/bitbox-shadow-check.js.
   A stage is a strip of wall: fixed pieces (the skirting board, shelves: they never move), ink pools where the board is
   missing (fall in and you are lost), and rooms (zones) side by side, each with its own lamp. Things are written where
   their shadow falls with the lamp at the room's reference point (ref); r is how strongly the shadow follows the lamp
   (0 = flat on the wall, 1 = moves as far as the lamp, the other way). r0/r1: back and front face (a peg sticking out
   of the wall is r0 = 0, r1 = its length: its shadow swings round its foot like a sundial).
   sol: the way through each room, played by the check (and the attract demo) with the game's own physics. */
(function (root) {
'use strict';
/* ---------------- shapes (convex polygons) ---------------- */
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const ell = (cx, cy, rx, ry, n, a0) => { n = n || 12; const o = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
const poly = (...p) => p;
const part = (pts, r0, r1, o) => Object.assign({ pts, r0, r1: r1 == null ? r0 : r1 }, o || {});
// a thing: parts at one rate (or [r0, r1]); o: { anim, rc, deco parts, name }
function thing(shapes, r, o) {
  const [r0, r1] = Array.isArray(r) ? r : [r, r];
  return Object.assign({ parts: shapes.map(s => s.pts ? s : part(s, r0, r1)) }, o || {});
}
const deco = (pts, r0, r1) => part(pts, r0, r1, { deco: true });
const line = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * (w || 1) / 2, ny = dx / l * (w || 1) / 2; return [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]; };

/* ---------------- the toys (silhouettes built of convex parts) ---------------- */
const T = {
  blocks(x, y, r) {   // three wooden blocks, feet at y
    return thing([rect(x, y - 16, 16, 16), rect(x + 17, y - 16, 16, 16), rect(x + 8, y - 32, 16, 16)], r, { name: 'blocks' });
  },
  teddy(x, y, r) {    // a sitting bear, feet at y, centre x
    return thing([ell(x, y - 26, 8, 7, 12), ell(x - 6, y - 32, 3, 3, 8), ell(x + 6, y - 32, 3, 3, 8), ell(x, y - 12, 10, 11, 14), ell(x - 10, y - 13, 3, 6, 8), ell(x + 10, y - 13, 3, 6, 8), ell(x - 7, y - 3, 6, 3, 8), ell(x + 7, y - 3, 6, 3, 8), ell(x + 3, y - 24, 4, 3, 8)], r, { name: 'teddy' });
  },
  plane(x, y, r, top) {   // a toy plane hanging from the ceiling on a string, x,y = body centre
    const s = [ell(x, y, 22, 5, 14), poly([x - 22, y - 1], [x - 26, y - 12], [x - 18, y - 12], [x - 12, y - 2]), ell(x + 2, y + 1, 10, 2, 8), rect(x + 21, y - 6, 2, 12)];
    return thing(s.concat([deco(line(x, top || 0, x, y - 5, 1), r)]), r, { name: 'plane', anim: { k: 'swing', cx: x, cy: top || 0, amp: 0.035, per: 260 }, rc: r });
  },
  ball(x, y, rad, r) { return thing([ell(x, y, rad, rad, 16)], r, { name: 'ball' }); },
  // a toy ferris wheel: gondolas orbit (they stay level), spokes and stand are thin (not solid)
  ferris(cx, cy, rad, r, per, n, gw) {
    const out = [], w = Math.PI * 2 / per;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2 - Math.PI / 2, gx = cx + Math.cos(a0) * rad, gy = cy + Math.sin(a0) * rad;
      out.push(thing([rect(gx - gw / 2, gy, gw, 4), poly([gx - gw / 2 + 2, gy + 4], [gx + gw / 2 - 2, gy + 4], [gx + gw / 2 - 5, gy + 11], [gx - gw / 2 + 5, gy + 11]), deco(line(gx, gy - 5, gx, gy, 1), r)], r, { name: 'gondola', anim: { k: 'orbit', rad, w, a0 }, rc: r }));
    }
    const sp = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; sp.push(deco(line(cx - Math.cos(a) * rad, cy - Math.sin(a) * rad, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 1), r)); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, b = (k + 1) / 16 * Math.PI * 2; sp.push(deco(line(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, cx + Math.cos(b) * rad, cy + Math.sin(b) * rad, 2), r)); }
    out.unshift(thing(sp, r, { name: 'wheel', anim: { k: 'rot', cx, cy, w } }));
    out.unshift(thing([deco(line(cx, cy, cx - 30, 224, 2), r), deco(line(cx, cy, cx + 30, 224, 2), r)], r, { name: 'stand' }));
    return out;
  },
  // a rocking horse: rocks about the floor under it (feet at y)
  horse(x, y, r) {
    const s = [ell(x, y - 34, 20, 9, 14), poly([x + 14, y - 40], [x + 22, y - 58], [x + 30, y - 54], [x + 24, y - 36]), ell(x + 28, y - 52, 8, 5, 10), poly([x + 18, y - 58], [x + 12, y - 54], [x + 16, y - 46]),
      poly([x - 20, y - 36], [x - 30, y - 30], [x - 26, y - 24]), rect(x - 14, y - 30, 4, 18), rect(x + 10, y - 30, 4, 18),
      poly([x - 34, y - 10], [x + 34, y - 10], [x + 26, y - 4], [x - 26, y - 4])];
    return thing(s, r, { name: 'horse', anim: { k: 'swing', cx: x, cy: y + 60, amp: 0.13, per: 300 } });
  },
  // a peg sticking out of the wall: its shadow is a stick swinging round its foot (back face flat on the wall)
  peg(x, y, len, w) { return thing([rect(x - (w || 6) / 2, y - (w || 6) / 2, w || 6, w || 6)], [0, len], { name: 'peg', rc: len * 0.5 }); },
  star(x, y, rad, r, top) {   // a hanging felt star (a mobile)
    const p = []; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k / 5 * Math.PI * 2; p.push(poly([x, y], [x + Math.cos(a - 0.5) * rad * 0.45, y + Math.sin(a - 0.5) * rad * 0.45], [x + Math.cos(a) * rad, y + Math.sin(a) * rad], [x + Math.cos(a + 0.5) * rad * 0.45, y + Math.sin(a + 0.5) * rad * 0.45])); }
    return thing(p.concat([deco(line(x, top || 0, x, y - rad, 1), r)]), r, { name: 'star', anim: { k: 'swing', cx: x, cy: top || 0, amp: 0.03, per: 230 }, rc: r });
  },
  // --- the kitchen ---
  // a frying pan hanging from a hook: it swings (x,y = the pan's middle, top = the hook)
  pan(x, y, r, top, per, ph, amp) {
    return thing([ell(x, y, 17, 4, 14), rect(x + 15, y - 2, 16, 3), deco(line(x + 30, y - 1, x + 30, top || 0, 1), r)], r, { name: 'pan', anim: { k: 'swing', cx: x + 30, cy: top || 0, amp: amp || 0.2, per: per || 240, ph: ph || 0 }, rc: r });
  },
  pin(x, y, r, dx, per, ph) { return thing([rect(x, y, 52, 8), rect(x - 10, y + 2, 10, 4), rect(x + 52, y + 2, 10, 4)], r, { name: 'pin', anim: { k: 'slide', dx, dy: 0, per, ph: ph || 0 } }); },
  kettle(x, y, r) {
    return thing([ell(x, y - 15, 19, 15, 16), rect(x - 19, y - 8, 38, 8), ell(x, y - 30, 9, 4, 10), rect(x - 2, y - 37, 4, 5),
      poly([x + 15, y - 16], [x + 34, y - 34], [x + 37, y - 31], [x + 19, y - 8]), deco(line(x - 14, y - 26, x - 26, y - 44, 3), r), deco(line(x - 26, y - 44, x - 6, y - 50, 3), r)], r, { name: 'kettle' });
  },
  toaster(x, y, r) { return thing([rect(x - 26, y - 28, 52, 28), rect(x - 22, y - 30, 44, 2), rect(x + 26, y - 16, 4, 6)], r, { name: 'toaster' }); },
  toast(x, y, r, dy, per, ph) { return thing([rect(x - 10, y - 40, 20, 14), ell(x - 5, y - 40, 6, 3, 8), ell(x + 5, y - 40, 6, 3, 8)], r, { name: 'toast', anim: { k: 'slide', dx: 0, dy, per, ph: ph || 0 } }); },
  pot(x, y, r) {
    return thing([rect(x - 26, y - 26, 52, 26), rect(x - 30, y - 30, 60, 4), ell(x - 32, y - 20, 4, 5, 8), ell(x + 32, y - 20, 4, 5, 8), ell(x, y - 32, 5, 3, 8)], r, { name: 'pot' });
  },
  // --- the study ---
  ruler(x, y, len, r) { return thing([rect(x, y, len, 5)], r, { name: 'ruler' }); },
  // a pile of books, bottom one at y: each its own rate, so moving the lamp fans the pile out into a stair
  pile(x, y, w, rates) { return rates.map((r, k) => thing([rect(x + (k & 1) * 2, y - 6 * (k + 1), w - (k & 1) * 3, 6)], r, { name: 'book' })); },
  // an inkwell with a quill in it, feet at y (the quill is thin: not solid)
  inkwell(x, y, r) {
    return thing([rect(x - 18, y - 24, 36, 24), rect(x - 7, y - 32, 14, 8), deco(line(x + 2, y - 30, x + 26, y - 74, 2), r), deco(poly([x + 20, y - 60], [x + 34, y - 84], [x + 28, y - 62]), r)], r, { name: 'inkwell' });
  },
  atlas(x, y, w, h, r) { return thing([rect(x, y, w, h), deco(rect(x + 6, y - 3, w - 12, 3), r)], r, { name: 'atlas' }); },
  // an orrery: planets (a ball through a flat ring) orbit the sun, staying level; arms and stand are thin
  orrery(cx, cy, rad, r, per, n) {
    const out = [], w = Math.PI * 2 / per;
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI / 2 + k / n * Math.PI * 2, px = cx + Math.cos(a0) * rad, py = cy + Math.sin(a0) * rad;
      out.push(thing([rect(px - 16, py - 1, 32, 4), ell(px, py, 7, 7, 12)], r, { name: 'planet', anim: { k: 'orbit', rad, w, a0 }, rc: r }));
    }
    const arms = []; for (let k = 0; k < n; k++) { const a = Math.PI / 2 + k / n * Math.PI * 2; arms.push(deco(line(cx, cy, cx + Math.cos(a) * (rad - 8), cy + Math.sin(a) * (rad - 8), 2), r)); }
    out.unshift(thing(arms, r, { name: 'arms', anim: { k: 'rot', cx, cy, w } }));
    out.unshift(thing([ell(cx, cy, 11, 11, 14), deco(line(cx, cy, cx, 224, 3), r), deco(rect(cx - 26, 216, 52, 8), r)], r, { name: 'sun' }));
    return out;
  },
};

/* ---------------- stages ---------------- */
const FLOOR = 200;
// floors: [x0, x1] pairs of skirting board; everything between is an ink pool
function floors(segs) { return segs.map(([a, b]) => ({ x: a, y: FLOOR, w: b - a, h: 224 - FLOOR, k: 'floor' })); }
const shelf = (x, y, w) => ({ x, y, w, h: 6, k: 'shelf' });

const DEFS = [
  {
    name: 'NURSERY', theme: 'nursery', music: 'st1', par: 110, W: 2560,
    start: [36, FLOOR],
    solids: floors([[0, 330], [430, 640], [860, 960], [1240, 1700], [1740, 2560]]).concat([shelf(640, 110, 160), shelf(1586, 118, 72), shelf(2390, 128, 170)]),
    zones: [
      { x1: 470, ref: [190, 70], box: [70, 26, 290, 104],
        objs: [T.blocks(112, FLOOR, 0.45), T.teddy(250, FLOOR, 0.7), T.plane(262, 120, 1.25, 0)] },
      { x1: 900, ref: [600, 60], box: [484, 30, 760, 132],
        objs: [T.ball(560, 186, 14, 1.0), T.star(720, 62, 12, 1.4, 0)] },
      { x1: 1330, ref: [1110, 50], box: [980, 26, 1240, 96],
        objs: T.ferris(1100, 136, 46, 0.9, 560, 4, 26) },
      { x1: 1880, ref: [1560, 50], box: [1400, 26, 1780, 100],
        objs: [T.horse(1520, FLOOR, 0.6), T.blocks(1790, FLOOR, 0.5)] },
      { x1: 2560, ref: [2150, 60], box: [1960, 26, 2380, 120], start: [2070, 108],
        objs: [T.peg(2236, 200, 2.4, 6), T.teddy(2050, FLOOR, 0.5)] },
    ],
    mons: [{ k: 'cat', x: 760, y: 110 }, { k: 'cat', x: 1450, y: FLOOR }, { k: 'cat', x: 1650, y: FLOOR }, { k: 'drip', x: 1900 }, { k: 'cat', x: 2100, y: FLOOR }],
    items: [[150, 150], [170, 150], [190, 150], [365, 150], [380, 140], [395, 150], [690, 96], [710, 96], [730, 96], [1000, 120], [1100, 60], [1200, 120], [1600, 104], [1620, 104], [1640, 104], [2300, 130], [2340, 110]].map(([x, y]) => ({ k: 'star', x, y }))
      .concat([{ k: 'marble', x: 1622, y: 80 }]),
    cps: [1260, 1940], goal: [2500, 128],
    sol: [
      ['go', 92], ['jump', 128, 20], ['go', 196], ['jump', 280, 20], ['go', 300], ['lamp', 96, 28], ['go', 326], ['jump', 380, 14], ['go', 440],
      ['go', 536], ['jump', 560, 8], ['lamp', 550, 120], ['jump', 660, 12], ['go', 700], ['go', 796], ['jump', 880, 10],
      ['go', 950], ['lamp', 1240, 50], ['waitGnd', 1000, 1004, 181, 185], ['jump', 984, 12], ['ride'], ['lamp', 990, 50], ['waitX', 1225], ['go', 1300],
      ['go', 1466], ['jump', 1600, 20], ['go', 1697], ['jump', 1760, 20], ['go', 1772], ['jump', 1840, 20],
      ['go', 2016], ['jump', 2090, 20], ['go', 2200], ['lamp', 2050, 120], ['go', 2350], ['jump', 2420, 18], ['go', 2500],
    ],
  },
  {
    name: 'STUDY', theme: 'study', music: 'st2', par: 140, W: 2900,
    start: [36, FLOOR],
    solids: floors([[0, 250], [380, 700], [900, 1220], [1640, 1820], [2060, 2380], [2640, 2900]]).concat([shelf(1430, 80, 180)]),
    zones: [
      { x1: 620, ref: [190, 60], box: [70, 26, 400, 110],
        objs: [T.ruler(250, 128, 120, 1.2)] },
      { x1: 1060, ref: [800, 100], box: [600, 40, 1000, 140],
        objs: [T.inkwell(678, FLOOR, 0.25), T.peg(740, 170, 2.4, 6), T.peg(840, 170, 2.4, 6)] },
      { x1: 1640, ref: [1300, 60], box: [1150, 30, 1400, 130],
        objs: T.pile(1222, 190, 27, [0.3, 0.6, 0.9, 1.2, 1.5]) },
      { x1: 2300, ref: [1940, 90], box: [1800, 30, 2100, 140], R: [70, 124, 180],
        objs: [T.atlas(1820, 172, 240, 26, 0.6)] },
      { x1: 2900, ref: [2510, 60], box: [2400, 26, 2640, 120],
        objs: T.orrery(2460, 120, 80, 0.9, 640, 2) },
    ],
    mons: [{ k: 'spider', x: 470, top: 6, len: 70 }, { k: 'eel', x: 678, y: 196, span: 8 }, { k: 'spider', x: 1530, top: 6, len: 36 },
      { k: 'eel', x: 1870, y: 194, span: 14 }, { k: 'eel', x: 2010, y: 194, span: 14 }, { k: 'cat', x: 2200, y: FLOOR }, { k: 'drip', x: 2700 }, { k: 'cat', x: 2790, y: FLOOR }],
    items: [[280, 150], [310, 145], [340, 150], [678, 150], [780, 150], [820, 145], [860, 150], [1264, 150], [1324, 102], [1384, 54], [1480, 66], [1560, 66],
      [1900, 155], [1940, 150], [1980, 155], [2460, 70], [2700, 150], [2730, 150]].map(([x, y]) => ({ k: 'star', x, y }))
      .concat([{ k: 'marble', x: 2470, y: 24 }]),
    cps: [1100, 2120], goal: [2850, FLOOR],
    sol: [
      ['go', 236], ['lamp', 190, 26], ['jump', 290, 20], ['go', 362], ['jump', 420, 16],
      ['go', 640], ['jump', 668, 20], ['lamp', 760, 100], ['jump', 760, 20], ['go', 925], ['go', 960], ['go', 1214],
      ['lamp', 1200, 120], ['jump', 1266, 20], ['jump', 1284, 12], ['jump', 1314, 12], ['jump', 1344, 12], ['jump', 1374, 12], ['jump', 1446, 20], ['go', 1600], ['go', 1680],
      ['go', 1806], ['jump', 1850, 16], ['go', 2050], ['go', 2100], ['go', 2376],
      ['waitGnd', 2405, 2425, 172, 190], ['jump', 2415, 14], ['ride'], ['lamp', 2400, 60], ['waitX', 2600], ['jump', 2680, 20], ['go', 2850],
    ],
  },
  {
    name: 'KITCHEN', theme: 'kitchen', music: 'st3', par: 150, W: 3020,
    start: [36, FLOOR],
    solids: floors([[0, 220], [420, 760], [1000, 1420], [1760, 2000], [2400, 3020]]).concat([shelf(1420, 100, 320)]),
    zones: [
      { x1: 640, ref: [320, 60], box: [180, 26, 470, 110],
        objs: [T.pan(276, 168, 1.0, 0, 250, 0, 0.16), T.pan(372, 162, 1.0, 0, 250, 0.5, 0.16)] },
      { x1: 1240, ref: [900, 70], box: [700, 26, 1100, 130],
        objs: [T.pin(780, 182, 0.8, 150, 380), T.kettle(1130, FLOOR, 0.5)] },
      { x1: 1900, ref: [1500, 60], box: [1300, 26, 1700, 110],
        objs: [T.toaster(1380, FLOOR, 0.3), T.toast(1368, FLOOR, 0.3, -64, 220), T.toast(1392, FLOOR, 0.3, -64, 220, 0.5)] },
      { x1: 2620, ref: [2200, 80], box: [1960, 26, 2420, 170],
        objs: [T.peg(2030, 170, 2.0, 6), T.peg(2166, 148, 2.0, 6), T.peg(2300, 158, 2.0, 6)] },
      { x1: 3020, ref: [2860, 60], box: [2716, 26, 3004, 150], arena: 2700,
        objs: [T.pot(2860, FLOOR, 0.5), T.pan(2770, 120, 1.0, 0, 300, 0, 0.12), T.pan(2950, 120, 1.0, 0, 300, 0.5, 0.12)] },
    ],
    mons: [{ k: 'cat', x: 560, y: FLOOR }, { k: 'drip', x: 900 }, { k: 'eel', x: 1130, y: 196, span: 10 }, { k: 'cat', x: 1200, y: FLOOR },
      { k: 'spider', x: 1600, top: 6, len: 50 }, { k: 'cat', x: 1840, y: FLOOR }, { k: 'drip', x: 2200 }, { k: 'spider', x: 2500, top: 6, len: 90 }],
    items: [[300, 130], [330, 120], [360, 130], [820, 150], [860, 150], [900, 150], [1130, 140], [1380, 100], [1480, 86], [1520, 86], [1640, 86], [1680, 86],
      [2080, 140], [2220, 110], [2350, 130], [2500, 160]].map(([x, y]) => ({ k: 'star', x, y }))
      .concat([{ k: 'marble', x: 1580, y: 60 }]),
    cps: [1060, 1960, 2660], goal: [2980, FLOOR], boss: { k: 'king', x: 2960, arena: 2700 },
    sol: [
      ['go', 214], ['waitGnd', 240, 246, 155, 172, 1], ['jump', 256, 12], ['ride'], ['waitGnd', 336, 350, 150, 170], ['jump', 352, 12], ['ride'], ['waitGnd', 380, 400, 150, 170], ['jump', 440, 18],
      ['go', 750], ['waitGnd', 778, 790, 180, 184], ['jump', 800, 10], ['ride'], ['waitX', 910], ['jump', 1020, 16], ['go', 1086], ['jump', 1128, 20], ['jump', 1200, 16],
      ['go', 1346], ['waitGnd', 1362, 1374, 150, 162, 1], ['jump', 1366, 8], ['ride'], ['waitY', 102], ['jump', 1456, 16], ['go', 1730], ['go', 1790],
      ['go', 1992], ['lamp', 2150, 80], ['jump', 2042, 20], ['go', 2128], ['jump', 2180, 20], ['go', 2260], ['jump', 2312, 14], ['go', 2440], ['go', 2740],
    ],
  },
];
function build(i) {
  const d = DEFS[i], L = { name: d.name, theme: d.theme, music: d.music, par: d.par, W: d.W, H: 224, start: d.start.slice(), goal: d.goal, boss: d.boss, cps: d.cps.slice(), sol: d.sol };
  L.solids = d.solids.map(s => Object.assign({}, s));
  let x0 = 0; L.zones = d.zones.map(z => { const o = { x0, x1: z.x1, arena: z.arena, ref: z.ref.slice(), box: z.box.slice(), start: (z.start || z.ref).slice(), objs: z.objs.flat(), R: z.R || [64, 112, 168], lamp: z.lamp || 'shade' }; x0 = z.x1; return o; });
  L.mons = d.mons.map(m => Object.assign({}, m)); L.items = d.items.map(m => Object.assign({}, m));
  // the ink pools: the gaps between the floors
  const fl = L.solids.filter(s => s.k === 'floor').sort((a, b) => a.x - b.x); L.pools = [];
  for (let k = 0; k + 1 < fl.length; k++) if (fl[k + 1].x > fl[k].x + fl[k].w) L.pools.push([fl[k].x + fl[k].w, fl[k + 1].x]);
  return L;
}
root.ShadowStages = { DEFS, build, count: DEFS.length, T, FLOOR };
})(typeof window !== 'undefined' ? window : globalThis);
