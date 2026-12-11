/* IRON ZEPPELIN — the five skies and what flies in them. claude/bitbox-zeppelin-spec.md §5.
   spawn: [camera x, kind, y, opt] — the thing comes in when the camera reaches x (cam moves 0.5 px a frame, so 600 px ≈ 20 s).
   Kinds: gnW wave of 5 · gnL 5 that loop · gnB 4 overtaking from behind (warned at the left edge first) · gnS 5 swooping from above
   hor hornet dive bombers (opt = how many) · gyro (opt = where it hovers, screen x) · kite barrage balloon mine
   flak gun on the ground (y ignored) · rock rocketeers (opt = how many) · corv corvette · carr supply carrier (opt 'P' / 'R')
   man a stranded airman under his parachute (y ignored) · bolt a lightning strike (opt = screen x; storm only)
   The ALBATROSS starts at the left third; nothing enters on top of it, and anything from behind is announced. */
(function () {
'use strict';
const ST = [];
const add = (o) => ST.push(o);

/* 1 — SUNSET CLOUDSEA: learn the guns. Planes from ahead, the first pair from behind, the first carrier and corvette. */
add({ n: 1, name: 'SUNSET CLOUDSEA', theme: 'sunset', music: 'st1', boss: 'thunder', len: 3300,
  spawn: [
    [80, 'gnW', 70], [230, 'gnW', 140], [360, 'kite', 60], [420, 'kite', 150], [520, 'gnL', 90],
    [640, 'man', 0], [700, 'hor', 0, 2], [820, 'gnW', 60], [860, 'gnW', 160], [980, 'carr', 110, 'P'],
    [1100, 'gnB', 60], [1180, 'kite', 100], [1260, 'gyro', 70, 230], [1380, 'gnS', 0], [1480, 'hor', 0, 3],
    [1560, 'man', 0], [1640, 'corv', 80], [1800, 'gnW', 170], [1880, 'gnB', 150], [1960, 'kite', 60], [2000, 'kite', 170],
    [2100, 'gyro', 150, 250], [2200, 'gnL', 70], [2300, 'carr', 140, 'R'], [2420, 'hor', 0, 3], [2520, 'gnW', 100],
    [2600, 'gnS', 0], [2700, 'man', 0], [2760, 'gnW', 60], [2800, 'gnW', 160],
  ] });

/* 2 — STORM FRONT: night, rain, the lightning (always shown as a column of warning first). Autogyros hold the clouds. */
add({ n: 2, name: 'STORM FRONT', theme: 'storm', music: 'st2', boss: 'maelstrom', len: 3600,
  spawn: [
    [60, 'gnW', 80], [200, 'bolt', 0, 230], [260, 'gyro', 60, 240], [360, 'gnW', 160], [460, 'kite', 70], [500, 'kite', 140],
    [560, 'bolt', 0, 120], [620, 'hor', 0, 3], [760, 'man', 0], [800, 'gnB', 80], [900, 'gyro', 150, 220], [960, 'bolt', 0, 260],
    [1040, 'corv', 70], [1200, 'gnL', 150], [1300, 'carr', 100, 'P'], [1380, 'bolt', 0, 170], [1440, 'gnS', 0],
    [1560, 'kite', 60], [1590, 'kite', 120], [1620, 'kite', 180], [1700, 'hor', 0, 4], [1820, 'man', 0], [1880, 'bolt', 0, 90],
    [1900, 'gyro', 60, 250], [1960, 'gyro', 160, 210], [2100, 'gnB', 160], [2160, 'gnW', 60], [2260, 'corv', 140],
    [2400, 'bolt', 0, 200], [2460, 'carr', 70, 'R'], [2560, 'gnL', 90], [2680, 'hor', 0, 3], [2760, 'bolt', 0, 140],
    [2800, 'gnS', 0], [2920, 'man', 0], [3000, 'gnW', 160], [3060, 'gyro', 90, 240], [3140, 'bolt', 0, 250],
  ] });

/* 3 — RED CANYON: low over a burning foundry valley. Flak guns on the canyon floor, planes that come up from behind. */
add({ n: 3, name: 'RED CANYON', theme: 'canyon', music: 'st3', boss: 'goliath', len: 3600,
  spawn: [
    [40, 'gnW', 70], [180, 'flak', 0], [300, 'flak', 0], [360, 'hor', 0, 2], [480, 'gnB', 60], [560, 'flak', 0],
    [620, 'carr', 90, 'P'], [740, 'gnL', 80], [820, 'flak', 0], [880, 'flak', 0], [960, 'man', 0], [1000, 'gyro', 70, 230],
    [1120, 'hor', 0, 3], [1200, 'gnB', 120], [1300, 'corv', 70], [1440, 'flak', 0], [1480, 'kite', 60], [1520, 'kite', 130],
    [1620, 'gnS', 0], [1700, 'flak', 0], [1760, 'flak', 0], [1840, 'man', 0], [1900, 'gnW', 60], [1960, 'gyro', 130, 250],
    [2080, 'carr', 70, 'R'], [2160, 'hor', 0, 4], [2280, 'gnB', 80], [2360, 'flak', 0], [2400, 'flak', 0], [2480, 'corv', 130],
    [2640, 'gnL', 70], [2740, 'man', 0], [2800, 'gnW', 150], [2900, 'flak', 0], [2960, 'hor', 0, 3], [3060, 'gnS', 0],
  ] });

/* 4 — MOONLIT ARMADA: the enemy fleet at anchor in the moonlight. Searchlights sweep; caught in one, every gun turns on you. */
add({ n: 4, name: 'MOONLIT ARMADA', theme: 'night', music: 'st4', boss: 'hive', len: 3900,
  spawn: [
    [40, 'gnW', 80], [160, 'rock', 120, 3], [300, 'gnW', 160], [380, 'corv', 60], [520, 'gnB', 160], [600, 'rock', 70, 3],
    [700, 'man', 0], [760, 'kite', 80], [790, 'kite', 150], [880, 'gyro', 110, 240], [960, 'carr', 140, 'P'], [1060, 'gnL', 70],
    [1160, 'hor', 0, 3], [1260, 'corv', 140], [1400, 'rock', 100, 4], [1500, 'gnS', 0], [1600, 'man', 0], [1660, 'gnB', 60],
    [1760, 'gyro', 60, 250], [1800, 'gyro', 160, 210], [1940, 'gnW', 120], [2040, 'corv', 70], [2100, 'carr', 160, 'R'],
    [2240, 'rock', 150, 4], [2340, 'hor', 0, 4], [2460, 'gnL', 140], [2560, 'man', 0], [2640, 'kite', 60], [2660, 'kite', 120],
    [2680, 'kite', 180], [2800, 'gnB', 100], [2900, 'corv', 150], [3040, 'rock', 80, 3], [3140, 'gnS', 0], [3260, 'gnW', 70],
    [3300, 'gnW', 160], [3400, 'man', 0],
  ] });

/* 5 — STRATOSPHERE: dawn at the edge of space. Everything the Squall has left, then the flagship itself. */
add({ n: 5, name: 'STRATOSPHERE', theme: 'strato', music: 'st5', boss: 'crown', len: 3900,
  spawn: [
    [40, 'gnW', 60], [80, 'gnW', 160], [220, 'rock', 110, 4], [360, 'corv', 80], [480, 'gnB', 150], [560, 'hor', 0, 3],
    [680, 'man', 0], [720, 'gyro', 70, 240], [760, 'gyro', 160, 200], [900, 'carr', 110, 'P'], [1000, 'gnL', 90],
    [1100, 'kite', 60], [1120, 'kite', 120], [1140, 'kite', 180], [1260, 'rock', 70, 4], [1360, 'corv', 150], [1480, 'gnS', 0],
    [1560, 'man', 0], [1600, 'gnB', 70], [1700, 'hor', 0, 4], [1820, 'gyro', 120, 250], [1900, 'corv', 60], [2040, 'carr', 160, 'R'],
    [2120, 'gnL', 150], [2220, 'rock', 130, 5], [2340, 'gnW', 60], [2380, 'gnW', 170], [2480, 'man', 0], [2560, 'hor', 0, 4],
    [2660, 'gnB', 120], [2760, 'corv', 100], [2900, 'gyro', 60, 250], [2940, 'gyro', 170, 230], [3060, 'gnS', 0],
    [3160, 'carr', 110, 'P'], [3280, 'gnW', 120], [3380, 'man', 0],
  ] });

/* TRAINING: an endless calm stretch of the first sky; the lessons put their own things in */
const TRAIN = { n: 0, name: 'TRAINING', theme: 'sunset', music: 'train', boss: null, len: 1e9, spawn: [] };

window.ZepStages = ST;
window.ZepTrain = TRAIN;
})();
