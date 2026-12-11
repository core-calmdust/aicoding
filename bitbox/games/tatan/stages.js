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
  { // 1 — BAMBOO CREEK: vines over a night creek; two vines side by side climb fast
    name: 'BAMBOO CREEK', theme: 'creek', music: 'st1', bonus: 5000, water: 200,
    start: [2, 24], moon: [20, 4],
    build: [
      B(0, 24, 5, 27), B(10, 24, 13, 27), B(20, 24, 23, 27), B(34, 24, 39, 27),
      F(16, 0, 8), F(16, 31, 39),
      F(9, 0, 11), F(9, 28, 39),
      F(4, 14, 25),
      V(4, 9, 24), V(16, 4, 22), V(17, 4, 22), V(21, 4, 24),
      V(26, 9, 22), V(30, 9, 22), V(36, 9, 24),
      Dg(24, [5, 11, 13, 21, 36, 38]),
      Dg(16, [2, 6, 33, 37]),
      Dg(9, [2, 9, 31, 35, 38]),
      Dg(4, [17, 23]),
      Dg(14, [16.5]), Dg(19, [26]), Dg(15, [30]), Dg(13, [4]),
      Fr(212, 96, 0), Fr(128, 60, 1),
      ['fan', 4, 16], ['item', 35, 16],
      En('wisp', 26, 14, 1, { mode: 'patrol' }), En('tanuki', 33, 9, -1), En('wisp', 17, 12, 1, { mode: 'patrol', pair: 1 }),
    ],
  },
  { // 2 — WATERFALL ROPES: swinging ropes, monkey bars and a drifting log over the falls
    name: 'WATERFALL ROPES', theme: 'falls', music: 'st2', bonus: 6000, water: 200, period: 480,
    start: [2, 24], moon: [34, 6],
    build: [
      B(0, 24, 4, 27), B(35, 24, 39, 27),
      F(18, 0, 7), F(11, 0, 9),
      F(20, 30, 39), F(13, 30, 39), F(6, 29, 39),
      ['lift', 48, 184, 232, 184, 24, 480, 0],
      ['swing', 108, 0, 112, 0.5, 160, 0], ['swing', 188, 0, 112, 0.5, 160, 0.5],
      Bar(17, 13, 25),
      V(33, 13, 20), V(37, 6, 13), V(6, 11, 18),
      ['spring', 37, 24],
      Dg(24, [4, 37]), Dg(18, [2, 5]), Dg(11, [2, 6]),
      Dg(20, [32, 36]), Dg(13, [32, 38]), Dg(6, [31, 37]),
      Dg(13, [15, 25], 0), Dg(20, [14, 25], 4), Dg(18, [10]), Dg(9, [20]),
      Fr(152, 134, 0),
      ['fan', 3, 11], ['item', 34, 20],
      En('spider', 22, 2, 1, { y1: 150, per: 240, ph: 0 }), En('crow', 0, 6, 1), En('wisp', 33, 16, 1, { mode: 'patrol' }),
    ],
  },
  { // 3 — KUROBANE (boss): the tengu bailiff circles the cedar grove; drop the persimmons on him while he rests
    name: 'CEDAR GROVE', theme: 'cedar', music: 'boss1', boss: 'kuro', bossName: 'KUROBANE', regrow: 420, bonus: 10000,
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
  { // 4 — KARAKURI TOWER: elevators that never stop, a clockwork tower of floors and vines
    name: 'KARAKURI TOWER', theme: 'tower', music: 'st3', bonus: 7000, period: 300,
    start: [20, 25], moon: [21, 5],
    build: [
      B(0, 25, 39, 27),
      ['elev', 8, 40, 200, 24, 3, 300, -1], ['elev', 288, 40, 200, 24, 3, 300, 1],
      F(19, 5, 9), F(12, 5, 9), F(5, 5, 9),
      F(19, 30, 34), F(12, 30, 34), F(5, 30, 34),
      F(19, 12, 27), F(12, 13, 26), F(5, 15, 25),
      V(12, 19, 25), V(27, 19, 25),
      V(14, 12, 19), V(25, 12, 19),
      V(17, 5, 12), V(23, 5, 12), V(24, 5, 12),
      ['spring', 19, 25],
      Dg(25, [4, 14, 25, 35]), Dg(19, [6, 15, 24, 33]), Dg(12, [7, 16, 23, 32]), Dg(5, [7, 17, 32]),
      Dg(16, [14]), Dg(22, [27]), Dg(9, [23.5]),
      Fr(200, 100, 2), Fr(120, 44, 0),
      ['fan', 33, 19], ['item', 6, 12],
      En('oni', 20, 19, 1, { pace: [13, 26] }), En('tanuki', 18, 12, -1), En('wisp', 17, 8, 1, { mode: 'patrol' }), En('crow', 0, 4, 1),
    ],
  },
  { // 5 — CLOUD LADDER: ropes over the sea of clouds, floors that fade, a lift that climbs the sky
    name: 'CLOUD LADDER', theme: 'cloud', music: 'st4', bonus: 8000, water: 206, period: 480,
    start: [2, 21], moon: [36, 4],
    build: [
      B(0, 21, 5, 27), B(34, 21, 39, 27),
      ['swing', 76, 0, 130, 0.5, 240, 0], ['swing', 160, 0, 130, 0.5, 240, 0.5], ['swing', 244, 0, 130, 0.5, 240, 0],
      ['lift', 52, 168, 52, 72, 24, 480, 0],
      F(9, 0, 5, 'blink'), F(16, 10, 13), F(16, 26, 29, 'blink'),
      F(16, 34, 39), F(10, 34, 39), F(4, 32, 39),
      V(35, 10, 16), V(36, 10, 16), V(33, 4, 10),
      Bar(9, 13, 26),
      Dg(21, [3, 36]), Dg(9, [1, 4]), Dg(16, [11, 28]),
      Dg(14, [9.5, 19.5, 30], 4), Dg(9, [16, 23], 10), Dg(16, [37]), Dg(10, [38]), Dg(4, [34]),
      Fr(160, 88, 0), Fr(64, 60, 1),
      ['fan', 3, 9], ['item', 38, 16],
      En('spider', 14, 1, 1, { y1: 110, per: 240, ph: 0.25 }), En('spider', 25, 1, 1, { y1: 110, per: 240, ph: 0.75 }), En('crow', 0, 5, 1), En('wisp', 35, 13, 1, { mode: 'patrol', pair: 1 }),
    ],
  },
  { // 6 — THE MOCHI KING (boss): untie the knots at the vine tops and the great kine come down on him
    name: 'THE GREAT MORTAR', theme: 'mortar', music: 'boss2', boss: 'king', bossName: 'MOCHI KING', regrow: 300, bonus: 15000,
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
  name: 'SKY SWINGS', theme: 'night', music: 'bonus', water: 200, time: 1800, period: 240,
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
