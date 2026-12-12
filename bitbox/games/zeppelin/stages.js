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
add({ n: 1, name: 'SUNSET CLOUDSEA', theme: 'sunset', music: 'st1', boss: 'thunder', len: 2200,
  spawn: [
    [49, 'gnW', 70], [107, 'gnW', 70], [156, 'gnW', 140], [205, 'gnL', 150], [243, 'kite', 60], [282, 'kite', 150],
    [341, 'gnL', 90], [390, 'gnW', 160], [428, 'man', 0], [467, 'hor', 0, 2], [506, 'gnS', 0], [545, 'gnW', 60],
    [575, 'gnW', 160], [614, 'gnL', 80], [652, 'carr', 110, 'P'], [691, 'gnW', 110], [730, 'gnB', 60], [779, 'kite', 100],
    [837, 'gyro', 70, 230], [876, 'gnW', 70], [915, 'gnS', 0], [984, 'hor', 0, 3], [1032, 'man', 0], [1091, 'corv', 80], [1150, 'carr', 120, 'P'],
    [1198, 'gnW', 170], [1246, 'gnB', 150], [1305, 'kite', 60], [1324, 'kite', 170], [1393, 'gyro', 150, 250], [1461, 'gnL', 70],
    [1529, 'carr', 140, 'R'], [1568, 'gnL', 150], [1607, 'hor', 0, 3], [1675, 'gnW', 100], [1724, 'gnS', 0], [1792, 'man', 0],
    [1831, 'gnW', 60], [1860, 'gnW', 160],
  ] });

/* 2 — STORM FRONT: night, rain, the lightning (always shown as a column of warning first). Autogyros hold the clouds. */
add({ n: 2, name: 'STORM FRONT', theme: 'storm', music: 'st2', boss: 'maelstrom', len: 2450,
  spawn: [
    [40, 'gnW', 80], [90, 'gnL', 150], [140, 'bolt', 0, 230], [180, 'gyro', 60, 240], [250, 'gnW', 160], [310, 'kite', 70],
    [340, 'kite', 140], [380, 'bolt', 0, 120], [420, 'hor', 0, 3], [470, 'gnW', 160], [520, 'man', 0], [540, 'gnB', 80],
    [610, 'gyro', 150, 220], [650, 'bolt', 0, 260], [710, 'corv', 70], [820, 'gnL', 150], [880, 'carr', 100, 'P'], [940, 'bolt', 0, 170],
    [980, 'gnS', 0], [1020, 'gnS', 0], [1060, 'kite', 60], [1080, 'kite', 120], [1100, 'kite', 180], [1160, 'hor', 0, 4],
    [1200, 'gnL', 80], [1240, 'man', 0], [1280, 'bolt', 0, 90], [1290, 'gyro', 60, 250], [1330, 'gyro', 160, 210], [1380, 'gnW', 110],
    [1430, 'gnB', 160], [1470, 'gnW', 60], [1505, 'carr', 110, 'P'], [1540, 'corv', 140], [1630, 'bolt', 0, 200], [1670, 'carr', 70, 'R'], [1740, 'gnL', 90],
    [1780, 'gnW', 70], [1820, 'hor', 0, 3], [1880, 'bolt', 0, 140], [1910, 'gnS', 0], [1950, 'gnL', 150], [1990, 'man', 0],
    [2040, 'gnW', 160], [2080, 'gyro', 90, 240], [2140, 'bolt', 0, 250],
  ] });

/* 3 — RED CANYON: low over a burning foundry valley. Flak guns on the canyon floor, planes that come up from behind. */
add({ n: 3, name: 'RED CANYON', theme: 'canyon', music: 'st3', boss: 'goliath', len: 2700,
  spawn: [
    [34, 'gnW', 70], [89, 'gnW', 160], [134, 'flak', 0], [179, 'gnS', 0], [224, 'flak', 0], [280, 'hor', 0, 2],
    [324, 'gnL', 80], [369, 'gnB', 60], [425, 'flak', 0], [470, 'carr', 90, 'P'], [515, 'gnW', 110], [559, 'gnL', 80],
    [626, 'flak', 0], [671, 'flak', 0], [727, 'man', 0], [761, 'gyro', 70, 230], [805, 'gnW', 70], [850, 'hor', 0, 3],
    [917, 'gnB', 120], [984, 'corv', 70], [1040, 'gnB', 120], [1096, 'flak', 0], [1130, 'kite', 60], [1152, 'kite', 130],
    [1191, 'kite', 130], [1230, 'gnS', 0], [1262, 'carr', 100, 'P'], [1297, 'flak', 0], [1342, 'flak', 0], [1398, 'man', 0], [1443, 'gnW', 60],
    [1488, 'gyro', 130, 250], [1544, 'gnL', 150], [1588, 'carr', 70, 'R'], [1644, 'hor', 0, 4], [1689, 'gnW', 160], [1734, 'gnB', 80],
    [1801, 'flak', 0], [1823, 'flak', 0], [1890, 'corv', 130], [1951, 'gnB', 80], [2013, 'gnL', 70], [2080, 'man', 0],
    [2136, 'gnW', 150], [2169, 'gnW', 150], [2203, 'flak', 0], [2248, 'hor', 0, 3], [2287, 'gnW', 150], [2326, 'gnS', 0],
  ] });

/* 4 — MOONLIT ARMADA: the enemy fleet at anchor in the moonlight. Searchlights sweep; caught in one, every gun turns on you. */
add({ n: 4, name: 'MOONLIT ARMADA', theme: 'night', music: 'st4', boss: 'hive', len: 2950,
  spawn: [
    [34, 'gnW', 80], [79, 'gnS', 0], [124, 'rock', 120, 3], [181, 'gnL', 80], [226, 'gnW', 160], [294, 'corv', 60],
    [344, 'gnW', 160], [395, 'gnB', 160], [463, 'rock', 70, 3], [542, 'man', 0], [588, 'kite', 80], [610, 'kite', 150],
    [678, 'gyro', 110, 240], [734, 'carr', 140, 'P'], [774, 'kite', 150], [814, 'gnL', 70], [893, 'hor', 0, 3], [972, 'corv', 140],
    [1022, 'gnL', 70], [1073, 'rock', 100, 4], [1152, 'gnS', 0], [1192, 'gnS', 0], [1232, 'man', 0], [1277, 'gnB', 60], [1310, 'carr', 120, 'P'],
    [1356, 'gyro', 60, 250], [1378, 'gyro', 160, 210], [1435, 'gnW', 110], [1491, 'gnW', 120], [1531, 'gnW', 120], [1571, 'corv', 70],
    [1616, 'carr', 160, 'R'], [1672, 'gnW', 70], [1717, 'rock', 150, 4], [1796, 'hor', 0, 4], [1842, 'gnL', 150], [1887, 'gnL', 140],
    [1966, 'man', 0], [2022, 'kite', 60], [2045, 'kite', 120], [2056, 'kite', 180], [2102, 'gnW', 160], [2147, 'gnB', 100],
    [2226, 'corv', 150], [2282, 'gnB', 100], [2339, 'rock', 80, 3], [2407, 'gnS', 0], [2463, 'gnS', 0], [2508, 'gnW', 70],
    [2531, 'gnW', 160], [2610, 'man', 0],
  ] });

/* 5 — STRATOSPHERE: dawn at the edge of space. Everything the Squall has left, then the flagship itself. */
add({ n: 5, name: 'STRATOSPHERE', theme: 'strato', music: 'st5', boss: 'crown', len: 3200,
  spawn: [
    [37, 'gnW', 60], [62, 'gnW', 160], [124, 'gnL', 80], [186, 'rock', 110, 4], [248, 'gnW', 110], [297, 'corv', 80],
    [353, 'gnW', 110], [409, 'gnB', 150], [470, 'hor', 0, 3], [520, 'gnW', 70], [570, 'man', 0], [607, 'gyro', 70, 240],
    [644, 'gyro', 160, 200], [706, 'gnL', 150], [755, 'carr', 110, 'P'], [798, 'gnL', 150], [842, 'gnL', 90], [885, 'gnL', 90],
    [929, 'kite', 60], [941, 'kite', 120], [953, 'kite', 180], [1015, 'gnW', 160], [1065, 'rock', 70, 4], [1139, 'corv', 150],
    [1194, 'gnW', 160], [1250, 'gnS', 0], [1312, 'man', 0], [1350, 'gnB', 70], [1436, 'hor', 0, 4], [1486, 'gnS', 0],
    [1535, 'gyro', 120, 250], [1597, 'corv', 60], [1659, 'gnS', 0], [1721, 'carr', 160, 'R'], [1783, 'gnL', 150], [1826, 'gnL', 150],
    [1870, 'rock', 130, 5], [1919, 'gnL', 80], [1969, 'gnW', 60], [2006, 'gnW', 170], [2092, 'man', 0], [2154, 'hor', 0, 4],
    [2197, 'gnW', 170], [2241, 'gnB', 120], [2284, 'gnB', 120], [2328, 'corv', 100], [2383, 'gnB', 120], [2439, 'gyro', 60, 250],
    [2476, 'gyro', 170, 230], [2526, 'gnW', 110], [2575, 'gnS', 0], [2618, 'gnS', 0], [2662, 'carr', 110, 'P'], [2711, 'gnW', 70],
    [2761, 'gnW', 120], [2804, 'gnW', 120], [2848, 'man', 0],
  ] });

/* TRAINING: an endless calm stretch of the first sky; the lessons put their own things in */
const TRAIN = { n: 0, name: 'TRAINING', theme: 'sunset', music: 'train', boss: null, len: 1e9, spawn: [] };

window.ZepStages = ST;
window.ZepTrain = TRAIN;
})();
