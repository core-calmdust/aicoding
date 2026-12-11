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
    solids: floors([[0, 330], [430, 640], [860, 960], [1240, 1700], [1740, 2560]]).concat([shelf(640, 110, 160), shelf(1586, 118, 72), shelf(2380, 96, 180)]),
    zones: [
      { x1: 470, ref: [190, 70], box: [70, 26, 290, 104],
        objs: [T.blocks(112, FLOOR, 0.45), T.teddy(250, FLOOR, 0.7), T.plane(262, 120, 1.25, 0)] },
      { x1: 900, ref: [600, 60], box: [484, 30, 760, 132],
        objs: [T.ball(560, 186, 14, 1.0), T.star(720, 62, 12, 1.4, 0)] },
      { x1: 1330, ref: [1110, 50], box: [980, 26, 1240, 96],
        objs: T.ferris(1100, 136, 46, 0.9, 560, 4, 26) },
      { x1: 1880, ref: [1560, 50], box: [1400, 26, 1780, 100],
        objs: [T.horse(1520, FLOOR, 0.6), T.blocks(1790, FLOOR, 0.5)] },
      { x1: 2560, ref: [2150, 60], box: [1960, 26, 2380, 120],
        objs: [T.peg(2236, 200, 2.4, 6), T.teddy(2050, FLOOR, 0.5)] },
    ],
    mons: [{ k: 'cat', x: 760, y: 110 }, { k: 'cat', x: 1450, y: FLOOR }, { k: 'cat', x: 1650, y: FLOOR }, { k: 'drip', x: 1900 }, { k: 'cat', x: 2100, y: FLOOR }],
    items: [[150, 150], [170, 150], [190, 150], [365, 150], [380, 140], [395, 150], [690, 96], [710, 96], [730, 96], [1000, 120], [1100, 60], [1200, 120], [1600, 104], [1620, 104], [1640, 104], [2300, 130], [2340, 110]].map(([x, y]) => ({ k: 'star', x, y }))
      .concat([{ k: 'marble', x: 1622, y: 80 }]),
    cps: [1260, 1940], goal: [2500, 96],
    sol: [
      ['go', 92], ['jump', 128, 20], ['go', 196], ['jump', 280, 20], ['go', 300], ['lamp', 96, 28], ['go', 326], ['jump', 380, 14], ['go', 440],
      ['go', 536], ['jump', 560, 8], ['lamp', 550, 120], ['jump', 660, 12], ['go', 700], ['go', 796], ['jump', 880, 10],
      ['go', 950], ['lamp', 1240, 50], ['waitGnd', 1000, 1004, 181, 185], ['jump', 984, 12], ['ride'], ['lamp', 990, 50], ['waitX', 1225], ['go', 1300],
      ['go', 1466], ['jump', 1600, 20], ['go', 1697], ['jump', 1760, 20], ['go', 1772], ['jump', 1840, 20],
      ['go', 2016], ['jump', 2090, 20], ['go', 2200], ['lamp', 2050, 120], ['go', 2356], ['jump', 2420, 18], ['go', 2500],
    ],
  },
];
function build(i) {
  const d = DEFS[i], L = { name: d.name, theme: d.theme, music: d.music, par: d.par, W: d.W, H: 224, start: d.start.slice(), goal: d.goal, cps: d.cps.slice(), sol: d.sol };
  L.solids = d.solids.map(s => Object.assign({}, s));
  let x0 = 0; L.zones = d.zones.map(z => { const o = { x0, x1: z.x1, ref: z.ref.slice(), box: z.box.slice(), start: (z.start || z.ref).slice(), objs: z.objs.flat(), R: z.R || [64, 112, 168], lamp: z.lamp || 'shade' }; x0 = z.x1; return o; });
  L.mons = d.mons.map(m => Object.assign({}, m)); L.items = d.items.map(m => Object.assign({}, m));
  // the ink pools: the gaps between the floors
  const fl = L.solids.filter(s => s.k === 'floor').sort((a, b) => a.x - b.x); L.pools = [];
  for (let k = 0; k + 1 < fl.length; k++) if (fl[k + 1].x > fl[k].x + fl[k].w) L.pools.push([fl[k].x + fl[k].w, fl[k + 1].x]);
  return L;
}
root.ShadowStages = { DEFS, build, count: DEFS.length, T, FLOOR };
})(typeof window !== 'undefined' ? window : globalThis);
