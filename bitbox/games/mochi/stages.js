/* MOCHI MOON — the five stages. Floors sit on rows 27 (ground), 22, 17, 12 and 7; Kurobane perches on row 7.
   build ops: floor(row, c0, c1, kind) · block(c0, r0, c1, r1) · ladder(col, upperFloorRow, lowerFloorRow) · pole(col, r0, r1)
   spike(row, c0, c1) · spring(col, floorRow) · cloud(x0, y0, x1, y1, width, periodFrames) · dango(row, [cols])
   item(col, row) · fan(col, floorRow) — the uchiwa pickup · enemy(type, col, row, dir) · mallet(col, floorRow, phase)
   The playfield wraps left/right: a floor that reaches both edges on a row runs on round the side.
   Enemies: wisp / tanuki (small, quick, can be jumped), oni (big and slow, cannot be jumped, chases), crow, daruma.
   Every stage is checked by tools/bitbox-reach.js: every dango, every item spot and the perch must be reachable. */
(function () {
'use strict';
const F = (r, c0, c1, k) => ['floor', r, c0, c1, k];
const Ld = (c, a, b) => ['ladder', c, a, b];
const Po = (c, a, b) => ['pole', c, a, b];
const Dg = (r, cols) => ['dango', r, cols];
const En = (t, c, r, d) => ['enemy', t, c, r, d];

const STAGES = [
  { // 1 — BAMBOO GROVE: ladders, bamboo poles, Kurobane's rolling daruma, one wisp
    name: 'BAMBOO GROVE', theme: 'bamboo', music: 'st1', bonus: 5000, throwEvery: 260,
    start: [3, 27], perch: [18, 7],
    build: [
      F(27, 0, 39, 'solid'),
      F(22, 0, 15), F(22, 20, 39),
      F(17, 0, 11), F(17, 15, 39),
      F(12, 0, 22), F(12, 26, 39),
      F(7, 10, 29), F(7, 0, 5), F(7, 34, 39),
      Ld(6, 22, 27), Ld(33, 22, 27), Ld(8, 17, 22), Ld(27, 17, 22), Ld(4, 12, 17), Ld(30, 12, 17), Ld(12, 7, 12), Ld(27, 7, 12), Ld(4, 7, 12),
      Po(37, 3, 11), Po(17, 13, 21),
      Dg(27, [9, 13, 17, 21, 25, 29, 37]),
      Dg(22, [2, 10, 14, 23, 28, 37]),
      Dg(17, [1, 5, 18, 22, 32, 36]),
      Dg(12, [8, 16, 20, 28, 35]),
      Dg(7, [1, 4, 14, 24, 35, 38]),
      Dg(19, [17]),
      ['item', 20, 17],
      ['fan', 31, 22], ['fan', 11, 12],
      En('wisp', 34, 12, -1), En('oni', 24, 7, -1),
    ],
  },
  { // 2 — SHRINE STEPS: taiko springs launch you two floors; tanuki roll at you
    name: 'SHRINE STEPS', theme: 'shrine', music: 'shrine', bonus: 6000, throwEvery: 240,
    start: [2, 27], perch: [18, 7],
    build: [
      F(27, 0, 39, 'solid'),
      F(22, 0, 9), F(22, 14, 25), F(22, 30, 39),
      F(17, 0, 17), F(17, 22, 39),
      F(12, 5, 34),
      F(7, 14, 25), F(7, 0, 6), F(7, 33, 39),
      ['spring', 11, 27], ['spring', 19, 22], ['spring', 27, 27],
      Ld(4, 22, 27), Ld(35, 22, 27), Ld(7, 17, 22), Ld(32, 17, 22), Ld(10, 12, 17), Ld(29, 12, 17), Ld(16, 7, 12), Ld(23, 7, 12), Ld(6, 7, 12),
      Po(3, 3, 16), Po(36, 3, 16),
      Dg(27, [7, 15, 23, 31, 37]),
      Dg(22, [1, 6, 16, 23, 33, 38]),
      Dg(17, [2, 9, 13, 25, 30, 37]),
      Dg(12, [6, 13, 19, 26, 33]),
      Dg(7, [1, 5, 15, 24, 34, 38]),
      Dg(14, [12, 28]),
      ['item', 20, 12],
      ['fan', 19, 27], ['fan', 35, 17],
      En('tanuki', 20, 22, 1), En('tanuki', 25, 12, -1), En('wisp', 36, 17, -1), En('oni', 32, 12, -1),
    ],
  },
  { // 3 — MOCHI WORKSHOP: conveyor belts, sticky mochi floors, kine mallets on the beat
    name: 'MOCHI WORKSHOP', theme: 'workshop', music: 'st2', bonus: 6000, throwEvery: 220,
    start: [37, 27], perch: [18, 7],
    build: [
      F(27, 0, 39, 'solid'),
      F(22, 2, 17, 'convR'), F(22, 22, 37),
      F(17, 0, 9, 'sticky'), F(17, 10, 29), F(17, 30, 39, 'convL'),
      F(12, 4, 35),
      F(7, 12, 27),
      Ld(3, 22, 27), Ld(36, 22, 27), Ld(8, 17, 22), Ld(24, 17, 22), Ld(6, 12, 17), Ld(33, 12, 17), Ld(14, 7, 12), Ld(25, 7, 12),
      Po(1, 8, 16), Po(38, 8, 16),
      ['mallet', 18, 12, 0], ['mallet', 28, 22, 24], ['mallet', 12, 27, 12],
      Dg(27, [2, 7, 17, 22, 27, 32]),
      Dg(22, [4, 9, 14, 23, 31, 35]),
      Dg(17, [2, 6, 13, 20, 26, 33, 37]),
      Dg(12, [5, 10, 15, 22, 30, 34]),
      Dg(7, [13, 16, 23, 26]),
      Dg(10, [1, 38]),
      ['item', 20, 17],
      ['fan', 11, 22], ['fan', 28, 12],
      En('wisp', 30, 12, -1), En('tanuki', 12, 17, 1), En('wisp', 10, 22, 1), En('oni', 20, 12, 1), En('oni', 34, 22, -1),
    ],
  },
  { // 4 — CASTLE ROOFS: drifting clouds bridge the gaps; crows sweep across
    name: 'CASTLE ROOFS', theme: 'castle', music: 'st3', bonus: 7000, throwEvery: 200,
    start: [2, 27], perch: [18, 7],
    build: [
      F(27, 0, 39, 'solid'),
      F(22, 0, 12), F(22, 27, 39),
      F(17, 6, 33),
      F(12, 0, 14), F(12, 25, 39),
      F(7, 13, 26),
      ['cloud', 108, 176, 188, 176, 24, 360],
      ['cloud', 128, 96, 128, 136, 24, 300],
      ['cloud', 8, 56, 64, 56, 24, 280], ['cloud', 288, 56, 232, 56, 24, 280],
      Ld(5, 22, 27), Ld(34, 22, 27), Ld(10, 17, 22), Ld(29, 17, 22), Ld(8, 12, 17), Ld(31, 12, 17), Ld(15, 7, 12), Ld(24, 7, 12),
      Dg(27, [8, 13, 18, 23, 28, 37]),
      Dg(22, [2, 7, 11, 28, 32, 38]),
      Dg(19, [16, 20, 24]),
      Dg(17, [7, 13, 26, 32]),
      Dg(12, [1, 5, 12, 27, 35, 38]),
      Dg(6, [3, 6, 33, 36]),
      Dg(7, [14, 25]),
      ['item', 20, 17],
      ['fan', 20, 27], ['fan', 33, 12],
      En('wisp', 20, 17, 1), En('tanuki', 4, 12, 1), En('crow', 0, 9, 1), En('oni', 8, 12, 1), En('oni', 30, 17, -1),
    ],
  },
  { // 5 — MOON PALACE: moon-glass floors that fade in and out, everything at once
    name: 'MOON PALACE', theme: 'moon', music: 'palace', bonus: 8000, throwEvery: 180,
    start: [19, 27], perch: [18, 7],
    build: [
      F(27, 0, 39, 'solid'),
      F(22, 0, 8), F(22, 9, 15, 'blink'), F(22, 16, 23), F(22, 24, 30, 'blink'), F(22, 31, 39),
      F(17, 0, 13), F(17, 26, 39), F(17, 14, 25, 'blink'),
      F(12, 4, 16), F(12, 23, 35), F(12, 17, 22, 'sticky'),
      F(7, 12, 27),
      ['spring', 2, 27], ['spring', 36, 27],
      ['cloud', 8, 56, 72, 56, 24, 300], ['cloud', 288, 56, 224, 56, 24, 300],
      Ld(19, 22, 27), Ld(20, 22, 27), Ld(4, 17, 22), Ld(35, 17, 22), Ld(10, 12, 17), Ld(29, 12, 17), Ld(14, 7, 12), Ld(25, 7, 12),
      ['spike', 26, 8, 10], ['spike', 26, 29, 31],
      Dg(27, [5, 12, 16, 24, 27, 34]),
      Dg(22, [2, 7, 12, 18, 22, 27, 33, 38]),
      Dg(17, [1, 6, 11, 19, 28, 33, 38]),
      Dg(12, [5, 9, 15, 20, 24, 31, 34]),
      Dg(7, [13, 16, 23, 26]),
      Dg(6, [4, 35]),
      ['item', 19, 17],
      ['fan', 17, 22], ['fan', 27, 12],
      En('wisp', 6, 17, 1), En('tanuki', 30, 12, -1), En('wisp', 33, 22, -1), En('crow', 0, 9, 1), En('oni', 6, 12, 1), En('oni', 33, 17, -1),
    ],
  },
];
// the bonus stage between rounds (こあ 2026-12-11「周回するときに間にボーナスステージ」→「同じジャンプアクションじゃなくて、
// トランポリンで跳ねて上のアイテムを取る感じの餅版」): MOCHI BOUNCE. Pyon bounces on three huge soft mochi; press A while
// she sinks in and the next bounce goes one step higher (4 steps), miss the timing and it sinks back a step, hold DOWN for
// the smallest. No enemies and no lives lost: fall into a pot of zenzai between the mochi or run out of time and it ends.
const BONUS = {
  name: 'MOCHI BOUNCE', theme: 'night', music: 'bonus', bonus: 0, throwEvery: 0, time: 1440,
  start: [20, 24], perch: [18, 6], build: [],
  top: 196,                                                   // the resting top of the mochi cushions
  pads: [[8, 72, 'D', 'E'], [132, 188, 's', 't'], [248, 312, 'g', 'h']],   // x from, x to, colour, shade: plain, sakura, yomogi
  bounce: [4.0, 5.2, 6.2, 7.0],                               // launch speed per step (apex: feet at about 143 / 106 / 68 / 33)
  // dango rows: [feet y, x…] — the lowest row is on every bounce, each row above needs one more step
  rows: [
    [150, 28, 48, 68, 140, 160, 180, 252, 272, 292],
    [114, 16, 44, 76, 102, 132, 160, 188, 218, 244, 276, 304],
    [78, 30, 62, 94, 128, 160, 192, 226, 258, 290],
    [44, 48, 84, 120, 160, 200, 236, 272],
    [28, 140, 180],
  ],
  // from the second round on the dango sway side to side (こあ2 2026-12-19「2周目以降のボーナスステージ：団子が動くように
  // (周回増えると早くなる)」): row i is moved by dir[i] * amp[i] * sin(phase), the rows in turn the other way. phase is
  // 16 bits (256 steps a swing, SIN below) and grows by inc[round] a frame (round 2: 256 = 4.3 s a swing, 3: 3.2 s, 4: 2.7 s,
  // 5 on: 2.1 s). The same integer sums run on the Famicom, Mega Drive and NEOGEO. Every dango stays on the screen and
  // reachable: the beam-search bot takes them all well inside 24 s at every speed and phase (claude/bitbox-spec.md).
  sway: { amp: [20, 12, 22, 28, 44], dir: [1, -1, 1, -1, 1], inc: [0, 0, 256, 341, 410, 512] },
};
// sin(2 pi i / 256) * 127, rounded: the dango's swing (offset = (amp * SIN[phase >> 8] + 64) >> 7, an arithmetic shift)
BONUS.SIN = Array.from({ length: 256 }, (_, i) => Math.round(Math.sin(i * Math.PI / 128) * 127));
BONUS.swayInc = round => BONUS.sway.inc[Math.min(round, BONUS.sway.inc.length - 1)];
BONUS.swayAt = (row, ph) => (BONUS.sway.dir[row] * BONUS.sway.amp[row] * BONUS.SIN[(ph >> 8) & 255] + 64) >> 7;
// TUTORIAL (こあ 2026-12-11「文字だらけのあそびかたは誰も読まない。チュートリアルステージを」): ten tiny lessons on the real
// game, each with one short line (bitbox/js/i18n.js key) and a goal: 'dango' (take them all), 'hop' (jump a small yokai),
// 'kick' (kick a stunned one), 'moon' (the Moon Mochi). Dying only restarts the lesson.
const TUT = [
  { key: 'tut1', goal: 'dango', theme: 'bamboo', start: [6, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), Dg(27, [16, 24, 32])] },
  { key: 'tut2', goal: 'dango', theme: 'bamboo', start: [4, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), ['block', 15, 25, 16, 26], ['block', 27, 24, 28, 26], Dg(24, [10]), Dg(24, [28]), Dg(27, [22, 35])] },
  { key: 'tut3', goal: 'dango', theme: 'bamboo', start: [5, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), F(22, 9, 30), Ld(11, 22, 27), Dg(22, [16, 21, 27])] },
  { key: 'tut4', goal: 'dango', theme: 'shrine', start: [4, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), F(22, 10, 30), ['spring', 13, 27], Dg(22, [19, 24, 29])] },
  { key: 'tut5', goal: 'dango', theme: 'shrine', start: [20, 22], perch: [18, 7], build: [F(27, 0, 39, 'solid'), F(22, 0, 39), Dg(27, [12, 28])] },
  { key: 'tut6', goal: 'dango', theme: 'shrine', start: [27, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), ['block', 18, 20, 19, 26], Dg(27, [4, 11])] },
  { key: 'tut7', goal: 'hop', theme: 'workshop', start: [5, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), En('tanuki', 30, 27, -1)] },
  { key: 'tut8', goal: 'kick', theme: 'workshop', start: [5, 27], perch: [18, 7], build: [F(27, 0, 39, 'solid'), ['fan', 11, 27], En('wisp', 33, 27, -1)] },
  { key: 'tut9', goal: 'dango', theme: 'castle', start: [4, 27], perch: [18, 7], oniWait: 60, build: [F(27, 0, 39, 'solid'), F(22, 6, 33), Ld(8, 22, 27), Ld(31, 22, 27), Dg(22, [14, 20, 26]), En('oni', 24, 27, -1)] },
  { key: 'tut10', goal: 'moon', theme: 'moon', start: [4, 27], perch: [18, 17], build: [F(27, 0, 39, 'solid'), F(22, 4, 35), F(17, 12, 27), Ld(7, 22, 27), Ld(32, 22, 27), Ld(13, 17, 22), Ld(26, 17, 22), Dg(27, [20, 36]), Dg(22, [10, 29]), Dg(17, [15, 25])] },
];
TUT.forEach(t => { t.name = 'TUTORIAL'; t.music = 'st1'; t.bonus = 0; t.throwEvery = 1e9; });
window.MochiTutorial = TUT;
window.MochiStages = STAGES;
window.MochiBonus = BONUS;
})();
