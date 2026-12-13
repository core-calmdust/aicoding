/* BORROWED TIME — stage 1 ASH AVENUE: what stands in the street and who comes for Rook, by camera position.
   The street wall, the El and the square are baked by tools/borrowed/stage1.py (art meta 'st1': windows, fire-escape
   platforms, neon spots, lamps). Here: the props that can be shot to pieces, the spawns, the two locks.
   prop: k (frame without .N), x (world, bottom-centre on the street), hp, stages (frames by damage: hp thresholds),
   top: stand on it [half width, height], boom: explodes, bits: debris material, drop: 'watch', z: 0 behind actors.
   spawn: at (camera x), k, x (world; default just off the right edge), from 'l', idle (standing about until he sees
   Rook), win (a window index for a sniper), plat (a fire-escape platform index for a bottle thrower). */
(function () {
'use strict';
const P = (k, x, o) => Object.assign({ k, x }, o || {});
window.BorrowedStage = {
  name: 'ASH AVENUE', music: 'st1', len: 2256, ground: 200, mid: 1612, arena: 1936,
  props: [
    P('hydrant', 98, { hp: 4, spout: 1, bits: 'metal' }),
    P('car', 196, { hp: 14, stages: [0, 5, 14], top: [40, 22], boom: 1, bits: 'car' }),
    P('can', 318, { hp: 3, can: 1, bits: 'metal' }),
    P('news', 472, { hp: 5, bits: 'paper', drop: 'watch' }),
    P('booth', 648, { hp: 5, bits: 'glass' }),
    P('can', 700, { hp: 3, can: 1, bits: 'metal' }),
    P('barrel', 742, { hp: 2, boom: 1, bits: 'metal' }),
    P('can', 900, { hp: 3, can: 1, bits: 'metal' }),
    P('crate', 1000, { hp: 3, bits: 'wood', drop: 'watch', top: [11, 19] }),
    P('crate', 1024, { hp: 3, bits: 'wood', top: [11, 19] }),
    P('dumpster', 1110, { hp: 0, top: [26, 30] }),
    P('barrel', 1232, { hp: 2, boom: 1, bits: 'metal', fire: 1 }),   // a drum fire: two of the gang warm their hands at it
    P('car', 1300, { hp: 14, stages: [0, 5, 14], top: [40, 22], boom: 1, bits: 'car' }),
    P('can', 1390, { hp: 3, can: 1, bits: 'metal' }),
    P('barrel', 1470, { hp: 2, boom: 1, bits: 'metal' }),
    P('crate', 1540, { hp: 3, bits: 'wood', drop: 'watch', top: [11, 19] }),
    P('barrel', 1790, { hp: 2, boom: 1, bits: 'metal' }),
    P('crate', 1846, { hp: 3, bits: 'wood', top: [11, 19] }),
  ],
  spawns: [
    // idle groups have business (act): a joke being told outside the noodle bar, dice and a drum fire in the alley
    { at: 0, k: 'grunt', x: 300, idle: 1, face: 1, act: 'talk' }, { at: 0, k: 'grunt', x: 326, idle: 1, face: -1, act: 'laugh' },
    { at: 90, k: 'grunt' },
    { at: 170, k: 'jack' },
    { at: 210, k: 'snipe', win: 4 },
    { at: 280, k: 'grunt' }, { at: 300, k: 'brute' },
    { at: 380, k: 'grunt', from: 'l' }, { at: 400, k: 'grunt' },
    { at: 450, k: 'jack' }, { at: 470, k: 'snipe', win: 9 },
    { at: 540, k: 'grunt' }, { at: 560, k: 'grunt' },
    { at: 540, k: 'grunt', x: 872, idle: 1, face: 1, act: 'dice' }, { at: 540, k: 'grunt', x: 902, idle: 1, face: -1, act: 'talk' }, { at: 600, k: 'jack', from: 'l' },
    { at: 640, k: 'brute' },
    { at: 720, k: 'thrower', plat: 0 }, { at: 740, k: 'thrower', plat: 1 },
    { at: 760, k: 'grunt' }, { at: 790, k: 'grunt' },
    { at: 860, k: 'jack' }, { at: 880, k: 'snipe', win: 18 },
    { at: 940, k: 'brute' }, { at: 960, k: 'grunt', from: 'l' },
    { at: 880, k: 'grunt', x: 1214, idle: 1, face: 1, act: 'warm' }, { at: 880, k: 'grunt', x: 1250, idle: 1, face: -1, act: 'warm' },
    { at: 1070, k: 'brute', x: 1404, idle: 1, face: 1, act: 'dice' }, { at: 1070, k: 'grunt', x: 1432, idle: 1, face: -1, act: 'laugh' },
    { at: 1120, k: 'snipe', win: 24 }, { at: 1150, k: 'jack' }, { at: 1170, k: 'jack', from: 'l' },
    { at: 1240, k: 'grunt' }, { at: 1260, k: 'grunt' }, { at: 1300, k: 'brute' },
    { at: 1380, k: 'grunt' }, { at: 1400, k: 'jack' }, { at: 1440, k: 'grunt', from: 'l' },
    { at: 1500, k: 'grunt' }, { at: 1520, k: 'snipe', win: 30 },
    // after the hearse
    { at: 1660, k: 'grunt' }, { at: 1680, k: 'jack' }, { at: 1700, k: 'grunt', from: 'l' }, { at: 1720, k: 'brute' },
    { at: 1800, k: 'grunt' }, { at: 1820, k: 'jack' }, { at: 1840, k: 'snipe', win: 32 },
  ],
};
})();
