/* IRON ZEPPELIN — the five skies and what flies in them. claude/bitbox-zeppelin-spec.md §5.
   spawn: [camera x, kind, y, opt] — the thing comes in when the camera reaches x (cam moves 0.5 px a frame, so 600 px ≈ 20 s). bars: how many bars of the stage tune play before the
   boss comes in, on a bar line at the end of a section (game.js works len out of it: SW + MUS_CAM + bars × 8 × t16).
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
add({ n: 1, name: 'SUNSET CLOUDSEA', theme: 'sunset', music: 'st1', boss: 'thunder', len: 2508, bars: 44,
  spawn: [
    [56, 'gnW', 70], [126, 'gnW', 70], [182, 'gnW', 140], [240, 'gnL', 150], [283, 'kite', 60], [328, 'kite', 150],
    [397, 'gnL', 90], [454, 'gnW', 160], [498, 'man', 0], [543, 'hor', 0, 2], [589, 'gnS', 0], [634, 'gnW', 60],
    [669, 'gnW', 160], [704, 'gnL', 130], [714, 'gnL', 80], [759, 'carr', 110, 'P'], [804, 'gnW', 110], [849, 'gnB', 60],
    [906, 'kite', 100], [974, 'gyro', 70, 230], [1019, 'gnW', 70], [1065, 'gnS', 0], [1106, 'gnL', 150], [1145, 'hor', 0, 3],
    [1200, 'gnS', 0], [1201, 'man', 0], [1250, 'gnW', 80], [1269, 'corv', 80], [1338, 'carr', 120, 'P'], [1394, 'gnW', 170],
    [1450, 'gnB', 150], [1518, 'kite', 60], [1541, 'kite', 170], [1581, 'gnW', 70], [1621, 'gyro', 150, 250], [1660, 'gnL', 130],
    [1700, 'gnL', 70], [1739, 'kite', 80], [1779, 'carr', 140, 'R'], [1824, 'gnL', 150], [1870, 'hor', 0, 3], [1909, 'gnW', 160],
    [1949, 'gnW', 100], [2006, 'gnS', 0], [2045, 'gnS', 0], [2084, 'man', 0], [2130, 'gnW', 60], [2164, 'gnW', 160],
  ] });

/* 2 — STORM FRONT: night, rain, the lightning (always shown as a column of warning first). Autogyros hold the clouds. */
add({ n: 2, name: 'STORM FRONT', theme: 'storm', music: 'st2', boss: 'maelstrom', len: 2508, bars: 44,
  spawn: [
    [41, 'gnW', 80], [92, 'gnL', 150], [144, 'bolt', 0, 230], [185, 'gyro', 60, 240], [257, 'gnW', 160], [318, 'kite', 70],
    [349, 'kite', 140], [390, 'bolt', 0, 120], [431, 'hor', 0, 3], [483, 'gnW', 160], [515, 'gnS', 0], [534, 'man', 0],
    [555, 'gnB', 80], [626, 'gyro', 150, 220], [633, 'gnL', 70], [668, 'bolt', 0, 260], [690, 'gyro', 120, 230], [720, 'gnW', 110], [729, 'corv', 70],
    [785, 'gnW', 70], [842, 'gnL', 150], [904, 'carr', 100, 'P'], [965, 'bolt', 0, 170], [1006, 'gnS', 0], [1048, 'gnS', 0],
    [1089, 'kite', 60], [1109, 'kite', 120], [1130, 'kite', 180], [1191, 'hor', 0, 4], [1232, 'gnL', 80], [1273, 'man', 0],
    [1315, 'bolt', 0, 90], [1325, 'gyro', 60, 250], [1366, 'gyro', 160, 210], [1412, 'gnW', 150], [1417, 'gnW', 110], [1469, 'gnB', 160],
    [1510, 'gnW', 60], [1546, 'carr', 110, 'P'], [1582, 'corv', 140], [1674, 'bolt', 0, 200], [1715, 'carr', 70, 'R'], [1787, 'gnL', 90],
    [1828, 'gnW', 70], [1869, 'hor', 0, 3], [1931, 'bolt', 0, 140], [1962, 'gnS', 0], [2003, 'gnL', 150], [2044, 'man', 0],
    [2095, 'gnW', 160], [2136, 'gyro', 90, 240], [2198, 'bolt', 0, 250],
  ] });

/* 3 — RED CANYON: low over a burning foundry valley. Flak guns on the canyon floor, planes that come up from behind. */
add({ n: 3, name: 'RED CANYON', theme: 'canyon', music: 'st3', boss: 'goliath', len: 2860, bars: 44,
  spawn: [
    [36, 'gnW', 70], [95, 'gnW', 160], [143, 'flak', 0], [191, 'gnS', 0], [239, 'flak', 0], [299, 'hor', 0, 2],
    [339, 'gnL', 120], [346, 'gnL', 80], [394, 'gnB', 60], [453, 'flak', 0], [501, 'carr', 90, 'P'], [550, 'gnW', 110],
    [596, 'gnL', 80], [668, 'flak', 0], [716, 'flak', 0], [776, 'man', 0], [812, 'gyro', 70, 230], [859, 'gnW', 70],
    [907, 'hor', 0, 3], [978, 'gnB', 120], [1014, 'gnS', 0], [1050, 'corv', 70], [1110, 'gnB', 120], [1169, 'flak', 0],
    [1206, 'kite', 60], [1229, 'kite', 130], [1271, 'kite', 130], [1312, 'gnS', 0], [1347, 'carr', 100, 'P'], [1384, 'flak', 0],
    [1432, 'flak', 0], [1454, 'rock', 90, 3], [1492, 'man', 0], [1540, 'gnW', 60], [1588, 'gyro', 130, 250], [1647, 'gnL', 150],
    [1694, 'carr', 70, 'R'], [1754, 'hor', 0, 4], [1802, 'gnW', 160], [1850, 'gnB', 80], [1886, 'gnL', 150], [1922, 'flak', 0],
    [1945, 'flak', 0], [1981, 'gnW', 70], [2017, 'corv', 130], [2082, 'gnB', 80], [2148, 'gnL', 70], [2192, 'gnS', 0],
    [2219, 'man', 0], [2279, 'gnW', 150], [2314, 'gnW', 150], [2351, 'flak', 0], [2399, 'hor', 0, 3], [2440, 'gnW', 150],
    [2482, 'gnS', 0],
  ] });

/* 4 — MOONLIT ARMADA: the enemy fleet at anchor in the moonlight. Searchlights sweep; caught in one, every gun turns on you. */
add({ n: 4, name: 'MOONLIT ARMADA', theme: 'night', music: 'st4', boss: 'hive', len: 3116, bars: 68,
  spawn: [
    [36, 'gnW', 80], [84, 'gnS', 0], [132, 'rock', 120, 3], [192, 'gnL', 80], [240, 'gnW', 160], [272, 'gnS', 0],
    [313, 'corv', 60], [366, 'gnW', 160], [420, 'gnB', 160], [492, 'rock', 70, 3], [516, 'rock', 140, 3], [570, 'gnW', 70],
    [576, 'man', 0], [625, 'kite', 80], [648, 'kite', 150], [721, 'gyro', 110, 240], [780, 'carr', 140, 'P'], [823, 'kite', 150],
    [865, 'gnL', 70], [949, 'hor', 0, 3], [1004, 'gnL', 150], [1033, 'corv', 140], [1086, 'gnL', 70], [1141, 'rock', 100, 4],
    [1224, 'gnS', 0], [1267, 'gnS', 0], [1310, 'man', 0], [1320, 'gnS', 0], [1357, 'gnB', 60], [1392, 'carr', 120, 'P'],
    [1441, 'gyro', 60, 250], [1465, 'gyro', 160, 210], [1525, 'gnW', 110], [1585, 'gnW', 120], [1627, 'gnW', 120], [1670, 'corv', 70],
    [1718, 'carr', 160, 'R'], [1777, 'gnW', 70], [1825, 'rock', 150, 4], [1909, 'hor', 0, 4], [1958, 'gnL', 150], [2006, 'gnL', 140],
    [2048, 'gnS', 0], [2090, 'man', 0], [2149, 'kite', 60], [2174, 'kite', 120], [2185, 'kite', 180], [2234, 'gnW', 160],
    [2282, 'gnB', 100], [2324, 'gnL', 150], [2366, 'corv', 150], [2426, 'gnB', 100], [2486, 'rock', 80, 3], [2558, 'gnS', 0],
    [2618, 'gnS', 0], [2666, 'gnW', 70], [2690, 'gnW', 160], [2732, 'gnW', 70], [2774, 'man', 0],
  ] });

/* 5 — STRATOSPHERE: dawn at the edge of space. Everything the Squall has left, then the flagship itself. */
add({ n: 5, name: 'STRATOSPHERE', theme: 'strato', music: 'st5', boss: 'crown', len: 3564, bars: 66,
  spawn: [
    [42, 'gnW', 60], [70, 'gnW', 160], [102, 'gnS', 0], [140, 'gnL', 80], [209, 'rock', 110, 4], [273, 'gnL', 130],
    [279, 'gnW', 110], [330, 'rock', 80, 3], [334, 'corv', 80], [398, 'gnW', 110], [461, 'gnB', 150], [529, 'hor', 0, 3],
    [586, 'gnW', 70], [642, 'man', 0], [684, 'gyro', 70, 240], [725, 'gyro', 160, 200], [795, 'gnL', 150], [850, 'carr', 110, 'P'],
    [899, 'gnL', 150], [948, 'gnL', 90], [997, 'gnL', 90], [1046, 'kite', 60], [1060, 'kite', 120], [1073, 'kite', 180],
    [1143, 'gnW', 160], [1199, 'rock', 70, 4], [1241, 'gnS', 0], [1283, 'corv', 150], [1345, 'gnW', 160], [1408, 'gnS', 0],
    [1464, 'gnW', 150], [1478, 'man', 0], [1520, 'gnB', 70], [1568, 'gnL', 150], [1617, 'hor', 0, 4], [1674, 'gnS', 0],
    [1729, 'gyro', 120, 250], [1764, 'gnW', 70], [1799, 'corv', 60], [1868, 'gnS', 0], [1903, 'gnL', 130], [1938, 'carr', 160, 'R'],
    [1973, 'kite', 80], [2008, 'gnL', 150], [2056, 'gnL', 150], [2106, 'rock', 130, 5], [2161, 'gnL', 80], [2218, 'gnW', 60],
    [2259, 'gnW', 170], [2307, 'gnW', 70], [2356, 'man', 0], [2391, 'gnW', 160], [2426, 'hor', 0, 4], [2474, 'gnW', 170],
    [2524, 'gnB', 120], [2572, 'gnB', 120], [2622, 'corv', 100], [2684, 'gnB', 120], [2747, 'gyro', 60, 250], [2789, 'gyro', 170, 230],
    [2845, 'gnW', 110], [2900, 'gnS', 0], [2948, 'gnS', 0], [2998, 'carr', 110, 'P'], [3053, 'gnW', 70], [3109, 'gnW', 120],
    [3158, 'gnW', 120], [3207, 'man', 0],
  ] });

/* TRAINING: an endless calm stretch of the first sky; the lessons put their own things in */
const TRAIN = { n: 0, name: 'TRAINING', theme: 'sunset', music: 'train', boss: null, len: 1e9, spawn: [] };

window.ZepStages = ST;
window.ZepTrain = TRAIN;
})();
