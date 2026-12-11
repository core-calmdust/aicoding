/* IRON ZEPPELIN — the five skies and what flies in them. claude/bitbox-zeppelin-spec.md §5.
   spawn: [camera x, kind, y, opt] — the thing comes in when the camera reaches x (cam moves 0.5 px a frame, so 600 px ≈ 20 s; a stage is about 75–85 s before its boss).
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
add({ n: 1, name: 'SUNSET CLOUDSEA', theme: 'sunset', music: 'st1', boss: 'thunder', len: 2250,
  spawn: [
    [50, 'gnW', 70], [110, 'gnW', 70], [160, 'gnW', 140], [210, 'gnL', 150], [250, 'kite', 60], [290, 'kite', 150],
    [350, 'gnL', 90], [400, 'gnW', 160], [440, 'man', 0], [480, 'hor', 0, 2], [520, 'gnS', 0], [560, 'gnW', 60],
    [590, 'gnW', 160], [630, 'gnL', 80], [670, 'carr', 110, 'P'], [710, 'gnW', 110], [750, 'gnB', 60], [800, 'kite', 100],
    [860, 'gyro', 70, 230], [900, 'gnW', 70], [940, 'gnS', 0], [1010, 'hor', 0, 3], [1060, 'man', 0], [1120, 'corv', 80],
    [1230, 'gnW', 170], [1280, 'gnB', 150], [1340, 'kite', 60], [1360, 'kite', 170], [1430, 'gyro', 150, 250],
    [1500, 'gnL', 70], [1570, 'carr', 140, 'R'], [1610, 'gnL', 150], [1650, 'hor', 0, 3], [1720, 'gnW', 100],
    [1770, 'gnS', 0], [1840, 'man', 0], [1880, 'gnW', 60], [1910, 'gnW', 160],
  ] });

/* 2 — STORM FRONT: night, rain, the lightning (always shown as a column of warning first). Autogyros hold the clouds. */
add({ n: 2, name: 'STORM FRONT', theme: 'storm', music: 'st2', boss: 'maelstrom', len: 2450,
  spawn: [
    [40, 'gnW', 80], [90, 'gnL', 150], [140, 'bolt', 0, 230], [180, 'gyro', 60, 240], [250, 'gnW', 160], [310, 'kite', 70],
    [340, 'kite', 140], [380, 'bolt', 0, 120], [420, 'hor', 0, 3], [470, 'gnW', 160], [520, 'man', 0], [540, 'gnB', 80],
    [610, 'gyro', 150, 220], [650, 'bolt', 0, 260], [710, 'corv', 70], [820, 'gnL', 150], [880, 'carr', 100, 'P'],
    [940, 'bolt', 0, 170], [980, 'gnS', 0], [1020, 'gnS', 0], [1060, 'kite', 60], [1080, 'kite', 120], [1100, 'kite', 180],
    [1160, 'hor', 0, 4], [1200, 'gnL', 80], [1240, 'man', 0], [1280, 'bolt', 0, 90], [1290, 'gyro', 60, 250],
    [1330, 'gyro', 160, 210], [1380, 'gnW', 110], [1430, 'gnB', 160], [1470, 'gnW', 60], [1540, 'corv', 140],
    [1630, 'bolt', 0, 200], [1670, 'carr', 70, 'R'], [1740, 'gnL', 90], [1780, 'gnW', 70], [1820, 'hor', 0, 3],
    [1880, 'bolt', 0, 140], [1910, 'gnS', 0], [1950, 'gnL', 150], [1990, 'man', 0], [2040, 'gnW', 160],
    [2080, 'gyro', 90, 240], [2140, 'bolt', 0, 250],
  ] });

/* 3 — RED CANYON: low over a burning foundry valley. Flak guns on the canyon floor, planes that come up from behind. */
add({ n: 3, name: 'RED CANYON', theme: 'canyon', music: 'st3', boss: 'goliath', len: 2450,
  spawn: [
    [30, 'gnW', 70], [80, 'gnW', 160], [120, 'flak', 0], [160, 'gnS', 0], [200, 'flak', 0], [250, 'hor', 0, 2],
    [290, 'gnL', 80], [330, 'gnB', 60], [380, 'flak', 0], [420, 'carr', 90, 'P'], [460, 'gnW', 110], [500, 'gnL', 80],
    [560, 'flak', 0], [600, 'flak', 0], [650, 'man', 0], [680, 'gyro', 70, 230], [720, 'gnW', 70], [760, 'hor', 0, 3],
    [820, 'gnB', 120], [880, 'corv', 70], [980, 'flak', 0], [1010, 'kite', 60], [1030, 'kite', 130], [1100, 'gnS', 0],
    [1160, 'flak', 0], [1200, 'flak', 0], [1250, 'man', 0], [1290, 'gnW', 60], [1330, 'gyro', 130, 250],
    [1380, 'gnL', 150], [1420, 'carr', 70, 'R'], [1470, 'hor', 0, 4], [1510, 'gnW', 160], [1550, 'gnB', 80],
    [1610, 'flak', 0], [1630, 'flak', 0], [1690, 'corv', 130], [1800, 'gnL', 70], [1860, 'man', 0], [1910, 'gnW', 150],
    [1970, 'flak', 0], [2010, 'hor', 0, 3], [2080, 'gnS', 0],
  ] });

/* 4 — MOONLIT ARMADA: the enemy fleet at anchor in the moonlight. Searchlights sweep; caught in one, every gun turns on you. */
add({ n: 4, name: 'MOONLIT ARMADA', theme: 'night', music: 'st4', boss: 'hive', len: 2650,
  spawn: [
    [30, 'gnW', 80], [70, 'gnS', 0], [110, 'rock', 120, 3], [160, 'gnL', 80], [200, 'gnW', 160], [260, 'corv', 60],
    [350, 'gnB', 160], [410, 'rock', 70, 3], [480, 'man', 0], [520, 'kite', 80], [540, 'kite', 150],
    [600, 'gyro', 110, 240], [650, 'carr', 140, 'P'], [720, 'gnL', 70], [790, 'hor', 0, 3], [860, 'corv', 140],
    [950, 'rock', 100, 4], [1020, 'gnS', 0], [1090, 'man', 0], [1130, 'gnB', 60], [1200, 'gyro', 60, 250],
    [1220, 'gyro', 160, 210], [1270, 'gnW', 110], [1320, 'gnW', 120], [1390, 'corv', 70], [1430, 'carr', 160, 'R'],
    [1480, 'gnW', 70], [1520, 'rock', 150, 4], [1590, 'hor', 0, 4], [1630, 'gnL', 150], [1670, 'gnL', 140],
    [1740, 'man', 0], [1790, 'kite', 60], [1810, 'kite', 120], [1820, 'kite', 180], [1860, 'gnW', 160], [1900, 'gnB', 100],
    [1970, 'corv', 150], [2070, 'rock', 80, 3], [2130, 'gnS', 0], [2180, 'gnS', 0], [2220, 'gnW', 70], [2240, 'gnW', 160],
    [2310, 'man', 0],
  ] });

/* 5 — STRATOSPHERE: dawn at the edge of space. Everything the Squall has left, then the flagship itself. */
add({ n: 5, name: 'STRATOSPHERE', theme: 'strato', music: 'st5', boss: 'crown', len: 2650,
  spawn: [
    [30, 'gnW', 60], [50, 'gnW', 160], [100, 'gnL', 80], [150, 'rock', 110, 4], [200, 'gnW', 110], [240, 'corv', 80],
    [330, 'gnB', 150], [380, 'hor', 0, 3], [420, 'gnW', 70], [460, 'man', 0], [490, 'gyro', 70, 240],
    [520, 'gyro', 160, 200], [570, 'gnL', 150], [610, 'carr', 110, 'P'], [680, 'gnL', 90], [750, 'kite', 60],
    [760, 'kite', 120], [770, 'kite', 180], [820, 'gnW', 160], [860, 'rock', 70, 4], [920, 'corv', 150], [1010, 'gnS', 0],
    [1060, 'man', 0], [1090, 'gnB', 70], [1160, 'hor', 0, 4], [1200, 'gnS', 0], [1240, 'gyro', 120, 250],
    [1290, 'corv', 60], [1390, 'carr', 160, 'R'], [1440, 'gnL', 150], [1510, 'rock', 130, 5], [1550, 'gnL', 80],
    [1590, 'gnW', 60], [1620, 'gnW', 170], [1690, 'man', 0], [1740, 'hor', 0, 4], [1810, 'gnB', 120], [1880, 'corv', 100],
    [1970, 'gyro', 60, 250], [2000, 'gyro', 170, 230], [2040, 'gnW', 110], [2080, 'gnS', 0], [2150, 'carr', 110, 'P'],
    [2190, 'gnW', 70], [2230, 'gnW', 120], [2300, 'man', 0],
  ] });

/* TRAINING: an endless calm stretch of the first sky; the lessons put their own things in */
const TRAIN = { n: 0, name: 'TRAINING', theme: 'sunset', music: 'train', boss: null, len: 1e9, spawn: [] };

window.ZepStages = ST;
window.ZepTrain = TRAIN;
})();
