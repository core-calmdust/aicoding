/* PETTANTAN! (Famicom) — the five stages and the bonus stage, rebuilt for the Famicom's 256 px (32 columns).
   Same build ops and rows as the arcade (bitbox/games/mochi/stages.js): floors on rows 27/22/17/12/7, a jump climbs 3
   tiles and never the 5 to the next floor. Gaps keep their arcade widths in tiles; the floors between them are shorter.
   perch: [x in pixels (left of the 24 px tengu), row]. Checked by tools/reach.js with the ROM's own fixed-point physics. */
'use strict';
const F = (r, c0, c1, k) => ['floor', r, c0, c1, k];
const Ld = (c, a, b) => ['ladder', c, a, b];
const Po = (c, a, b) => ['pole', c, a, b];
const Dg = (r, cols) => ['dango', r, cols];
const En = (t, c, r, d) => ['enemy', t, c, r, d];

const STAGES = [
  { // 1 — BAMBOO GROVE
    name: 'BAMBOO GROVE', theme: 'bamboo', music: 'st1', bonus: 5000, throwEvery: 260,
    start: [3, 27], perch: [116, 7],
    build: [
      F(27, 0, 31, 'solid'),
      F(22, 0, 11), F(22, 16, 31),
      F(17, 0, 8), F(17, 12, 31),
      F(12, 0, 17), F(12, 21, 31),
      F(7, 8, 23), F(7, 0, 3), F(7, 28, 31),
      Ld(5, 22, 27), Ld(26, 22, 27), Ld(7, 17, 22), Ld(22, 17, 22), Ld(3, 12, 17), Ld(24, 12, 17), Ld(10, 7, 12), Ld(21, 7, 12), Ld(2, 7, 12),
      Po(30, 3, 11), Po(14, 13, 21),
      Dg(27, [8, 12, 16, 20, 24, 29]),
      Dg(22, [2, 9, 18, 24, 29]),
      Dg(17, [1, 5, 17, 20, 26, 29]),
      Dg(12, [6, 13, 16, 23, 28]),
      Dg(7, [1, 12, 19, 29]),
      Dg(19, [14]),
      ['item', 16, 17],
      ['fan', 25, 22], ['fan', 8, 12],
      En('wisp', 27, 12, -1), En('oni', 19, 7, -1),
    ],
  },
  { // 2 — SHRINE STEPS
    name: 'SHRINE STEPS', theme: 'shrine', music: 'shrine', bonus: 6000, throwEvery: 240,
    start: [2, 27], perch: [116, 7],
    build: [
      F(27, 0, 31, 'solid'),
      F(22, 0, 7), F(22, 12, 19), F(22, 24, 31),
      F(17, 0, 13), F(17, 18, 31),
      F(12, 4, 27),
      F(7, 11, 20), F(7, 0, 4), F(7, 27, 31),
      ['spring', 9, 27], ['spring', 15, 22], ['spring', 21, 27],
      Ld(3, 22, 27), Ld(28, 22, 27), Ld(6, 17, 22), Ld(25, 17, 22), Ld(8, 12, 17), Ld(23, 12, 17), Ld(13, 7, 12), Ld(18, 7, 12), Ld(4, 7, 12),
      Po(2, 3, 16), Po(29, 3, 16),
      Dg(27, [6, 13, 18, 25, 30]),
      Dg(22, [1, 5, 13, 18, 26, 30]),
      Dg(17, [3, 10, 20, 24, 30]),
      Dg(12, [6, 11, 16, 21, 26]),
      Dg(7, [1, 12, 19, 30]),
      Dg(15, [10, 21]),
      ['item', 16, 12],
      ['fan', 15, 27], ['fan', 28, 17],
      En('tanuki', 16, 22, 1), En('tanuki', 20, 12, -1), En('wisp', 29, 17, -1), En('oni', 25, 12, -1),
    ],
  },
  { // 3 — MOCHI WORKSHOP
    name: 'MOCHI WORKSHOP', theme: 'workshop', music: 'st2', bonus: 6000, throwEvery: 220,
    start: [29, 27], perch: [116, 7],
    build: [
      F(27, 0, 31, 'solid'),
      F(22, 2, 13, 'convR'), F(22, 18, 29),
      F(17, 0, 7, 'sticky'), F(17, 8, 23), F(17, 24, 31, 'convL'),
      F(12, 3, 28),
      F(7, 9, 22),
      Ld(3, 22, 27), Ld(28, 22, 27), Ld(6, 17, 22), Ld(20, 17, 22), Ld(5, 12, 17), Ld(26, 12, 17), Ld(11, 7, 12), Ld(20, 7, 12),
      Po(1, 8, 16), Po(30, 8, 16),
      ['mallet', 14, 12, 0], ['mallet', 22, 22, 24], ['mallet', 9, 27, 12],
      Dg(27, [1, 6, 14, 18, 23, 30]),
      Dg(22, [3, 8, 11, 19, 26]),
      Dg(17, [2, 11, 16, 22, 29]),
      Dg(12, [4, 8, 12, 19, 24, 27]),
      Dg(7, [10, 13, 18, 21]),
      Dg(11, [1, 30]),
      ['item', 16, 17],
      ['fan', 9, 22], ['fan', 23, 12],
      En('wisp', 24, 12, -1), En('tanuki', 10, 17, 1), En('wisp', 8, 22, 1), En('oni', 16, 12, 1), En('oni', 27, 22, -1),
    ],
  },
  { // 4 — CASTLE ROOFS
    name: 'CASTLE ROOFS', theme: 'castle', music: 'st3', bonus: 7000, throwEvery: 200,
    start: [2, 27], perch: [116, 7],
    build: [
      F(27, 0, 31, 'solid'),
      F(22, 0, 9), F(22, 22, 31),
      F(17, 5, 26),
      F(12, 0, 11), F(12, 20, 31),
      F(7, 10, 21),
      ['cloud', 84, 176, 148, 176, 24, 360],
      ['cloud', 116, 96, 116, 136, 24, 300],
      ['cloud', 6, 60, 50, 60, 24, 280], ['cloud', 226, 60, 182, 60, 24, 280],
      Ld(4, 22, 27), Ld(27, 22, 27), Ld(8, 17, 22), Ld(23, 17, 22), Ld(6, 12, 17), Ld(25, 12, 17), Ld(12, 7, 12), Ld(19, 7, 12),
      Dg(27, [6, 10, 15, 19, 23, 29]),
      Dg(22, [2, 6, 24, 29]),
      Dg(19, [13, 16, 19]),
      Dg(17, [5, 11, 21, 26]),
      Dg(12, [1, 4, 10, 21, 28, 30]),
      Dg(5, [2, 5, 26, 29]),
      Dg(7, [11, 20]),
      ['item', 16, 17],
      ['fan', 16, 27], ['fan', 27, 12],
      En('wisp', 16, 17, 1), En('tanuki', 3, 12, 1), En('crow', 0, 9, 1), En('oni', 6, 12, 1), En('oni', 24, 17, -1),
    ],
  },
  { // 5 — MOON PALACE
    name: 'MOON PALACE', theme: 'moon', music: 'palace', bonus: 8000, throwEvery: 180,
    start: [15, 27], perch: [116, 7],
    build: [
      F(27, 0, 31, 'solid'),
      F(22, 0, 6), F(22, 7, 11, 'blink'), F(22, 12, 19), F(22, 20, 24, 'blink'), F(22, 25, 31),
      F(17, 0, 10), F(17, 21, 31), F(17, 11, 20, 'blink'),
      F(12, 3, 11), F(12, 18, 28), F(12, 12, 17, 'sticky'),   // the goo on even columns: its attribute blocks are the dango palette's
      F(7, 9, 22),
      ['spring', 2, 27], ['spring', 28, 27],
      ['cloud', 6, 60, 52, 60, 24, 300], ['cloud', 226, 60, 180, 60, 24, 300],
      Ld(15, 22, 27), Ld(16, 22, 27), Ld(3, 17, 22), Ld(28, 17, 22), Ld(8, 12, 17), Ld(23, 12, 17), Ld(11, 7, 12), Ld(20, 7, 12),
      ['spike', 26, 6, 8], ['spike', 26, 23, 25],
      Dg(27, [4, 11, 13, 18, 20, 27]),
      Dg(22, [1, 6, 9, 14, 18, 22, 26, 30]),
      Dg(17, [1, 5, 10, 14, 21, 26, 30]),
      Dg(12, [4, 7, 12, 16, 22, 25, 27]),
      Dg(7, [10, 13, 18, 21]),
      Dg(5, [3, 28]),
      ['item', 15, 17],
      ['fan', 14, 22], ['fan', 22, 12],
      En('wisp', 5, 17, 1), En('tanuki', 24, 12, -1), En('wisp', 27, 22, -1), En('crow', 0, 9, 1), En('oni', 5, 12, 1), En('oni', 27, 17, -1),
    ],
  },
];
// MOCHI BOUNCE, the bonus stage between rounds (arcade: stages.js BONUS), 256 px wide
const BONUS = {
  name: 'MOCHI BOUNCE', theme: 'night', music: 'bonus', bonus: 0, throwEvery: 0, time: 1440,
  start: [16, 24], perch: [116, 6], build: [],
  top: 196,
  pads: [[8, 56, 0], [104, 152, 1], [200, 248, 2]],           // x from, x to, kind: plain, sakura, yomogi
  bounce: [1024, 1331, 1587, 1792],                           // 4.0 5.2 6.2 7.0 px/frame, 8.8
  // dango rows [feet y, x...]: on the 8 px grid (they are background tiles on the Famicom), y on odd rows
  rows: [
    [152, 20, 36, 116, 132, 212, 228],
    [120, 20, 36, 68, 84, 108, 132, 148, 172, 196, 212, 244],
    [72, 28, 52, 84, 100, 132, 148, 180, 204, 228],
    [56, 44, 68, 100, 132, 156, 180, 212],
    [40, 116, 148],
  ],
  // from round 2 each row sways (arcade: BONUS.sway; こあ2 2026-12-19「2周目以降のボーナスステージ：団子が動くように（周回増えると
  // 早くなる）」): row i moves by dir[i] * amp[i] * sin(phase), phase as the arcade's. The arcade's swings scaled to 256 px and
  // kept on the screen (the edge dango: 20 / 244); every dango reachable (claude/mochi-famicom-spec.md)
  sway: { amp: [16, 8, 18, 22, 35], dir: [1, -1, 1, -1, 1], inc: [0, 0, 256, 341, 410, 512] },
};
// TUTORIAL (arcade: stages.js TUT; こあ 2026-12-12「ファミコン版：チュートリアルステージはつけれないですか」): the ten lessons,
// rebuilt for 32 columns. goal: dango (take them all), hop (jump over the tanuki), kick (kick the stunned wisp away),
// moon (the tengu drops the Moon Mochi when the dango are gone). No fruit (item spot off screen), no tengu but in lesson 10.
const B = (c0, r0, c1, r1) => ['block', c0, r0, c1, r1];
const TUT = [
  { key: 'tut1', goal: 'dango', theme: 'bamboo', start: [5, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), Dg(27, [13, 19, 26])] },
  { key: 'tut2', goal: 'dango', theme: 'bamboo', start: [3, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), B(12, 25, 13, 26), B(22, 24, 23, 26), Dg(24, [8]), Dg(24, [23]), Dg(27, [18, 28])] },
  { key: 'tut3', goal: 'dango', theme: 'bamboo', start: [4, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), F(22, 7, 24), Ld(9, 22, 27), Dg(22, [13, 17, 22])] },
  { key: 'tut4', goal: 'dango', theme: 'shrine', start: [3, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), F(22, 8, 24), ['spring', 10, 27], Dg(22, [15, 19, 23])] },
  { key: 'tut5', goal: 'dango', theme: 'shrine', start: [16, 22], perch: [116, 7], build: [F(27, 0, 31, 'solid'), F(22, 0, 31), Dg(27, [9, 23])] },
  { key: 'tut6', goal: 'dango', theme: 'shrine', start: [22, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), B(14, 20, 15, 26), Dg(27, [3, 9])] },
  { key: 'tut7', goal: 'hop', theme: 'workshop', start: [4, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), En('tanuki', 24, 27, -1)] },
  { key: 'tut8', goal: 'kick', theme: 'workshop', start: [4, 27], perch: [116, 7], build: [F(27, 0, 31, 'solid'), ['fan', 9, 27], En('wisp', 26, 27, -1)] },
  { key: 'tut9', goal: 'dango', theme: 'castle', start: [3, 27], perch: [116, 7], oniWait: 60, build: [F(27, 0, 31, 'solid'), F(22, 5, 26), Ld(6, 22, 27), Ld(25, 22, 27), Dg(22, [11, 16, 21]), En('oni', 19, 27, -1)] },
  { key: 'tut10', goal: 'moon', theme: 'moon', start: [3, 27], perch: [116, 17], build: [F(27, 0, 31, 'solid'), F(22, 3, 28), F(17, 10, 21), Ld(6, 22, 27), Ld(25, 22, 27), Ld(11, 17, 22), Ld(20, 17, 22), Dg(27, [16, 29]), Dg(22, [8, 23]), Dg(17, [12, 20])] },
];
TUT.forEach(t => { t.name = 'TUTORIAL'; t.music = 'st1'; t.bonus = 0; t.throwEvery = 0; t.build.push(['item', 16, 2]); });
module.exports = { STAGES, BONUS, TUT };
