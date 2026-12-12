/* PETTATATAN! — the stages. Single screens, 40×28 tiles of 8px (y = 8 × row is a floor's top). Water fills the bottom
   where def.water is set (its surface y): falling in is a miss.
   build ops (physics.js makeLevel): floor(row, c0, c1, kind) · block(c0, r0, c1, r1) · spike(row, c0, c1)
   vine(col, topRow, bottomRow, dx) · bar(row, c0, c1) · swing(ax, ay, len, amp, period, phase) · spring(col, floorRow)
   lift(x0, y0, x1, y1, w, period, phase) · elev(x, yTop, yBottom, w, count, framesPerTrip, dir)
   dango(row, [cols], dy) · fruit(x, y, kind) · item(col, row) · fan(col, row) · enemy(type, col, row, dir, opts)
   period: the length of the stage's clockwork (every lift, rope and fading floor repeats within it) — the checker
   (tools/bitbox-tatan-reach.js) plays every moment of it.
   Every stage is checked: every dango, fruit, fan and item spot and the goal can be reached, and from anywhere she can
   reach the start again (no place to get stuck). */
(function () {
'use strict';
const F = (r, c0, c1, k) => ['floor', r, c0, c1, k];
const B = (c0, r0, c1, r1) => ['block', c0, r0, c1, r1];
const V = (c, a, b, dx) => ['vine', c, a, b, dx || 0];
const Bar = (r, c0, c1) => ['bar', r, c0, c1];
const Dg = (r, cols, dy) => ['dango', r, cols, dy || 0];
const En = (t, c, r, d, o) => ['enemy', t, c, r, d, o];
const Fr = (x, y, k) => ['fruit', x, y, k || 0];

const STAGES = [
  { // 1 — BAMBOO CREEK: banks cut by two narrow creeks; side vines to the ledges, two vines side by side up the middle, the yokai on every level
    name: 'BAMBOO CREEK', theme: 'creek', music: 'st1', bonus: 6000, water: 200,
    start: [3, 24], moon: [20, 4],
    build: [
      B(0, 24, 10, 27), B(13, 24, 25, 27), B(28, 24, 39, 27),
      F(17, 0, 9), F(17, 30, 39),
      F(10, 0, 7), F(10, 32, 39),
      F(4, 14, 25),
      V(5, 10, 24), V(34, 10, 24),
      V(19, 4, 22), V(20, 4, 22),
      Dg(24, [3, 9, 14, 23, 31, 37]),
      Dg(17, [2, 8, 31, 37]),
      Dg(10, [2, 37]),
      Dg(4, [16, 23]),
      Dg(14, [19.5]), Dg(8, [19.5]), Dg(21, [5]), Dg(21, [34]), Dg(21, [11.5]), Dg(21, [26.5]),
      Fr(132, 112, 0), Fr(188, 112, 1),
      ['fan', 2, 17], ['item', 37, 10],
      En('tanuki', 36, 24, -1), En('tanuki', 3, 17, 1), En('wisp', 34, 14, 1, { mode: 'patrol' }), En('wisp', 19, 12, 1, { mode: 'patrol', pair: 1 }),
    ],
  },
  { // 2 — WATERFALL ROPES: an island in the falls, short gaps with a rope over each, bars across the top
    name: 'WATERFALL ROPES', theme: 'falls', music: 'st2', bonus: 7000, water: 200, period: 360,
    start: [3, 24], moon: [17, 12],
    build: [
      B(0, 24, 11, 27), B(15, 24, 24, 27), B(28, 24, 39, 27),
      F(16, 0, 9), F(16, 30, 39),
      F(9, 0, 6), F(9, 33, 39),
      F(12, 15, 24),
      ['swing', 104, 0, 112, 0.42, 180, 0], ['swing', 216, 0, 112, 0.42, 180, 0.5],
      V(9, 16, 23), V(30, 16, 23),
      V(4, 9, 16), V(35, 9, 16),
      V(19, 12, 22), V(20, 12, 22),
      Bar(7, 11, 28),
      Dg(24, [2, 7, 17, 22, 31, 37]),
      Dg(16, [2, 6, 33, 37]),
      Dg(9, [2, 37]),
      Dg(12, [16, 23]),
      Dg(7, [14, 19.5, 25], 10),
      Dg(18, [19.5]),
      Fr(160, 72, 0),
      ['fan', 3, 9], ['item', 36, 9],
      En('tanuki', 34, 24, -1), En('wisp', 19, 16, 1, { mode: 'patrol', pair: 1 }),
    ],
  },
  { // 3 — KUROBANE (boss): the tengu bailiff circles the cedar grove; drop the persimmons on him while he rests
    name: 'CEDAR GROVE', theme: 'cedar', music: 'boss1', boss: 'kuro', bossName: 'KUROBANE', regrow: 240, bonus: 10000,
    perches: [[56, 128], [160, 128], [264, 128]],
    start: [20, 25],
    build: [
      B(0, 25, 39, 27),
      F(16, 4, 9), F(16, 17, 22), F(16, 30, 35),
      Bar(9, 3, 12), Bar(7, 14, 25), Bar(9, 27, 36),
      V(2, 3, 25), V(13, 3, 25), V(26, 3, 25), V(37, 3, 25),
      Fr(56, 86, 1), Fr(160, 70, 1), Fr(264, 86, 1),
      ['fan', 20, 25],
    ],
  },
  { // 4 — KARAKURI TOWER: elevators that never stop up the walls, a clockwork tower of floors in the middle; two vines side by side at every storey
    name: 'KARAKURI TOWER', theme: 'tower', music: 'st3', bonus: 8000, period: 300,
    start: [20, 25], moon: [21, 5],
    build: [
      B(0, 25, 39, 27),
      ['elev', 8, 40, 200, 24, 3, 300, -1], ['elev', 288, 40, 200, 24, 3, 300, 1],
      F(19, 5, 9), F(12, 5, 9), F(5, 5, 9),
      F(19, 30, 34), F(12, 30, 34), F(5, 30, 34),
      F(19, 12, 27), F(12, 13, 26), F(5, 15, 25),
      V(12, 19, 25), V(13, 19, 25), V(26, 19, 25), V(27, 19, 25),
      V(14, 12, 19), V(15, 12, 19), V(24, 12, 19), V(25, 12, 19),
      V(17, 5, 12), V(18, 5, 12), V(23, 5, 12),
      ['spring', 19, 25],
      Dg(25, [4, 10, 29, 35]), Dg(19, [6, 16, 23, 33]), Dg(12, [7, 18, 21, 32]), Dg(5, [7, 16, 32]),
      Dg(16, [14.5]), Dg(22, [26.5]), Dg(9, [17.5]),
      Fr(200, 100, 0), Fr(120, 44, 1),
      ['fan', 33, 19], ['item', 6, 12],
      En('tanuki', 18, 12, -1), En('wisp', 26, 22, 1, { mode: 'patrol', pair: 1 }),
    ],
  },
  { // 5 — CLOUD LADDER: a bank of cloud over the sea of clouds, two ropes and a lift that climbs the sky
    name: 'CLOUD LADDER', theme: 'cloud', music: 'st4', bonus: 9000, water: 206, period: 480,
    start: [2, 21], moon: [36, 4],
    build: [
      B(0, 21, 5, 27), B(34, 21, 39, 27),
      F(21, 9, 30, 'solid'),
      ['swing', 76, 0, 120, 0.42, 240, 0], ['swing', 244, 0, 120, 0.42, 240, 0.5],
      ['lift', 52, 168, 52, 72, 24, 480, 0],
      F(9, 0, 5), F(16, 10, 13), F(16, 26, 29),
      F(16, 34, 39), F(10, 34, 39), F(4, 32, 39),
      V(35, 10, 16), V(36, 10, 16), V(33, 4, 10),
      V(19, 9, 19), V(20, 9, 19),
      Bar(9, 13, 26),
      Dg(21, [3, 12, 19.5, 27, 36]), Dg(9, [1, 4]), Dg(16, [11, 28]),
      Dg(14, [19.5]), Dg(9, [16, 23], 10), Dg(16, [37]), Dg(10, [38]), Dg(4, [34]),
      Fr(160, 52, 0), Fr(64, 60, 1),
      ['fan', 3, 9], ['item', 38, 16],
      En('spider', 25, 1, 1, { y1: 104, per: 240, ph: 0.75 }), En('wisp', 35, 13, 1, { mode: 'patrol', pair: 1 }), En('tanuki', 26, 21, -1, { pace: [10, 29] }),
    ],
  },
  { // 6 — THE MOCHI KING (boss): untie the knots at the vine tops and the great kine come down on him
    name: 'THE GREAT MORTAR', theme: 'mortar', music: 'boss2', boss: 'king', bossName: 'MOCHI KING', regrow: 220, bonus: 15000,
    start: [20, 25], kine: [112, 208],
    build: [
      B(0, 25, 39, 27),
      F(14, 0, 4), F(14, 35, 39), F(6, 0, 4), F(6, 35, 39),
      V(2, 14, 25), V(37, 14, 25), V(4, 6, 14), V(35, 6, 14),
      V(10, 3, 17), V(29, 3, 17),
      V(19, 6, 25), V(20, 6, 25),
      Bar(10, 5, 9), Bar(10, 30, 34),
      Fr(84, 36, 2), Fr(236, 36, 2),
    ],
  },
];

/* ---- the bonus stage between rounds: ropes over the zenzai — catch every dango in 30 seconds ---- */
window.TatanBonus = {
  name: 'SKY SWINGS', theme: 'night', music: 'bonus', water: 200, time: 2400, period: 240,
  start: [2, 20],
  build: [
    B(0, 20, 4, 27), B(35, 20, 39, 27),
    ['swing', 72, 0, 120, 0.55, 240, 0], ['swing', 130, 0, 120, 0.55, 240, 0.5], ['swing', 190, 0, 120, 0.55, 240, 0], ['swing', 248, 0, 120, 0.55, 240, 0.5],
    Bar(6, 8, 31),
    Dg(20, [1, 3, 36, 38]),
    Dg(15, [6, 13, 20, 27, 33]), Dg(12, [9, 16, 23, 30]), Dg(9, [7, 12, 19.5, 27, 32]),
    Dg(6, [10, 14, 18, 22, 26, 30], 12), Dg(3, [16, 24]),
  ],
};

/* ---- the tutorial: short lessons on the real game (key: i18n line, goal: dango / moon / hop / fruit) ---- */
const TUT = [
  { key: 'tt1', goal: 'dango', name: 'WALK', theme: 'creek', music: 'st1', start: [4, 24], build: [B(0, 24, 39, 27), Dg(24, [12, 20, 28, 35])] },
  { key: 'tt2', goal: 'dango', name: 'JUMP', theme: 'creek', music: 'st1', water: 200, start: [3, 24], build: [B(0, 24, 7, 27), B(12, 24, 17, 27), B(22, 22, 27, 27), B(32, 20, 39, 27), Dg(24, [14]), Dg(22, [24]), Dg(20, [36]), Dg(21, [9.5])] },
  { key: 'tt3', goal: 'dango', name: 'VINE', theme: 'creek', music: 'st1', start: [6, 24], build: [B(0, 24, 39, 27), F(10, 14, 26), V(16, 10, 24), Dg(18, [16]), Dg(13, [16]), Dg(10, [20, 24])] },
  { key: 'tt4', goal: 'dango', name: 'TWO VINES', theme: 'creek', music: 'st1', start: [6, 24], build: [B(0, 24, 39, 27), F(5, 16, 26), V(19, 5, 24), V(20, 5, 24), Dg(15, [19.5]), Dg(9, [19.5]), Dg(5, [24])] },
  { key: 'tt5', goal: 'dango', name: 'LEAP', theme: 'creek', music: 'st1', water: 200, start: [3, 24], build: [B(0, 24, 6, 27), B(33, 24, 39, 27), F(8, 0, 39), V(9, 8, 22), V(16, 8, 22), V(23, 8, 22), V(30, 8, 22), Dg(17, [12.5, 19.5, 26.5]), Dg(24, [36])] },
  { key: 'tt6', goal: 'dango', name: 'BARS', theme: 'falls', music: 'st2', water: 200, start: [3, 24], build: [B(0, 24, 7, 27), B(32, 24, 39, 27), Bar(19, 7, 32), Dg(21, [12, 18, 24], 0), Dg(24, [36])] },
  { key: 'tt7', goal: 'dango', name: 'ROPES', theme: 'falls', music: 'st2', water: 200, period: 160, start: [3, 18], build: [B(0, 18, 7, 27), B(32, 18, 39, 27), ['swing', 160, 0, 140, 0.62, 160, 0], Dg(16, [14, 26], 0), Dg(18, [36])] },
  { key: 'tt8', goal: 'fruit', name: 'FRUIT', theme: 'creek', music: 'st1', start: [4, 24], build: [B(0, 24, 39, 27), F(12, 14, 26), V(20, 12, 24), Fr(176, 104, 0), Dg(12, [16, 25]), En('tanuki', 26, 24, -1, { pace: [20, 34] })] },
  { key: 'tt9', goal: 'moon', name: 'MOON MOCHI', theme: 'creek', music: 'st1', start: [4, 24], moon: [30, 8], build: [B(0, 24, 39, 27), F(16, 8, 20), F(8, 21, 36), V(12, 16, 24), V(22, 8, 22), V(23, 8, 22), Dg(16, [10, 17]), Dg(8, [26, 34]), Dg(24, [30])] },
];
window.TatanTutorial = TUT;
window.TatanStages = STAGES;
})();
