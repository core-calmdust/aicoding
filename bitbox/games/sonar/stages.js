/* DEEP SONAR — the five dives: the cave (ceiling and floor heights), the light, and what swims in where.
   Coordinates: x is the world (pixels from the start of the dive, the screen scrolls right), y is the playfield
   (0 = just under the HUD, 212 = just over the gauges). The cave is sampled every 4 px (COL).
   tools/bitbox-sonar-check.js walks every column: the way through is never under 48 px, it never moves faster than the
   sub can follow, nothing is placed inside the rock, and the boss arena is open. */
(function () {
'use strict';
const COL = 4, PH = 212;

// smooth step between control points, then a little rock noise that never closes the way
function hsh(i, k) { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
function cave(def) {
  const n = Math.ceil(def.len / COL) + 2, top = new Int16Array(n), bot = new Int16Array(n), pts = def.cave;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const x = i * COL;
    while (j < pts.length - 2 && pts[j + 1][0] <= x) j++;
    const a = pts[j], b = pts[Math.min(pts.length - 1, j + 1)];
    const f = b[0] > a[0] ? Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))) : 0, s = f * f * (3 - 2 * f);
    let t = a[1] + (b[1] - a[1]) * s, bt = a[2] + (b[2] - a[2]) * s;
    // rough edges: a slow swell and a fine grain (none where the cave edge is open water: top 0 or bottom 212)
    const r1 = Math.sin(x / 37 + def.n) * 3 + Math.sin(x / 13.7 + def.n * 2) * 1.6, r2 = (hsh(i >> 1, def.n) - 0.5) * 3;
    if (t > 2) t += r1 + r2; if (bt < PH - 2) bt += -r1 * 0.8 + (hsh(i >> 1, def.n + 9) - 0.5) * 3;
    top[i] = Math.round(Math.max(0, t)); bot[i] = Math.round(Math.min(PH, bt));
  }
  return { top, bot };
}

/* spawns: [x, kind, y, opt]. The thing comes in at the right edge when the screen reaches x (rock dwellers sit at x on
   the rock). y for rock dwellers is 'F' (floor) or 'C' (ceiling). Formations: kibW (a school of 5 in a wave), kibV
   (5 in a V), kibD (5 diving in a line from above / below). */
const S1 = {
  n: 1, name: 'WRECK SHELF', len: 3000, d0: 30, d1: 300, amb: 1, dark: ['z', 'A'], water: ['y', 'z', 'z'], music: 'st1', theme: 'shelf',
  cave: [[0, 0, 196], [300, 0, 186], [520, 0, 172], [700, 0, 190], [900, 0, 178], [1100, 24, 168], [1260, 40, 176], [1420, 30, 160], [1600, 0, 180], [1800, 0, 170], [1960, 36, 176], [2160, 50, 186], [2360, 20, 168], [2520, 0, 182], [2680, 0, 196], [3000, 0, 200]],
  vents: [380, 1000, 1700, 2450],
  spawn: [
    [80, 'kibW', 70], [200, 'kibW', 130], [330, 'kibV', 100], [420, 'crab', 'F'], [520, 'lamp', 60], [560, 'lamp', 120],
    [650, 'kibD', 40], [720, 'naut', 90, 'P'], [830, 'kibW', 60], [900, 'kibW', 140], [980, 'puf', 100], [1060, 'crab', 'F'],
    [1150, 'urch', 'C'], [1180, 'kibV', 110], [1290, 'lamp', 90], [1330, 'kibD', 150], [1400, 'puf', 70], [1480, 'puf', 130],
    [1560, 'naut', 100, 'A'], [1640, 'kibW', 80], [1700, 'kibW', 130], [1780, 'crab', 'F'], [1860, 'lamp', 70], [1900, 'lamp', 140],
    [1990, 'urch', 'C'], [2050, 'kibV', 110], [2120, 'puf', 90], [2200, 'kibD', 50], [2260, 'crab', 'F'], [2330, 'naut', 100, 'P'],
    [2420, 'kibW', 60], [2460, 'kibW', 150], [2540, 'lamp', 100], [2580, 'puf', 70], [2600, 'puf', 140],
  ],
  boss: 'crag',
};
const S2 = {
  n: 2, name: 'MINE FOREST', len: 3400, d0: 300, d1: 900, amb: 0.6, dark: ['A', '1'], water: ['y', 'z', 'A'], music: 'st2', theme: 'kelp',
  cave: [[0, 10, 200], [260, 26, 190], [420, 50, 176], [600, 34, 150], [780, 60, 170], [960, 40, 184], [1120, 70, 180], [1300, 50, 150], [1460, 30, 160], [1640, 64, 176], [1820, 46, 140], [2000, 80, 178], [2200, 40, 160], [2400, 24, 184], [2600, 60, 176], [2800, 30, 160], [3000, 8, 200], [3400, 6, 204]],
  vents: [500, 1200, 1900, 2700],
  spawn: [
    [60, 'kibW', 110], [180, 'squ', 90], [260, 'lamp', 120], [340, 'crab', 'F'], [380, 'crab', 'C'], [460, 'kibV', 110],
    [560, 'jel', 100], [640, 'naut', 110, 'P'], [720, 'gulp', 'F'], [800, 'squ', 120], [840, 'squ', 90], [920, 'kibD', 70],
    [1000, 'puf', 120], [1060, 'urch', 'F'], [1140, 'lamp', 110], [1180, 'lamp', 140], [1260, 'gulp', 'C'], [1340, 'kibW', 100],
    [1420, 'jel', 90], [1460, 'jel', 130], [1540, 'naut', 110, 'A'], [1620, 'crab', 'F'], [1680, 'squ', 110], [1760, 'kibV', 90],
    [1840, 'urch', 'C'], [1900, 'gulp', 'F'], [1980, 'puf', 110], [2060, 'lamp', 120], [2100, 'squ', 140], [2180, 'kibD', 150],
    [2260, 'jel', 100], [2340, 'naut', 100, 'P'], [2420, 'crab', 'F'], [2460, 'crab', 'C'], [2540, 'kibW', 80], [2580, 'kibW', 150],
    [2660, 'gulp', 'C'], [2740, 'squ', 110], [2780, 'squ', 80], [2860, 'puf', 120], [2900, 'lamp', 90],
  ],
  boss: 'ribbon',
};
const S3 = {
  n: 3, name: 'PIPELINE TRENCH', len: 3600, d0: 900, d1: 2000, amb: 0.2, dark: ['1', '0'], water: ['z', 'A', 'A'], music: 'st3', theme: 'trench',
  cave: [[0, 20, 196], [240, 40, 180], [420, 70, 166], [600, 96, 176], [760, 60, 150], [920, 30, 120], [1080, 64, 150], [1260, 100, 190], [1440, 70, 170], [1600, 40, 140], [1780, 90, 176], [1960, 60, 196], [2140, 30, 160], [2320, 80, 150], [2500, 110, 190], [2680, 70, 170], [2860, 40, 130], [3040, 60, 160], [3200, 10, 200], [3600, 6, 204]],
  vents: [700, 1500, 2400],
  spawn: [
    [60, 'squ', 100], [140, 'lamp', 80], [180, 'lamp', 130], [260, 'kibW', 110], [340, 'urch', 'C'], [400, 'jel', 120],
    [480, 'crab', 'F'], [540, 'naut', 120, 'P'], [620, 'squ', 130], [660, 'squ', 110], [700, 'gulp', 'C'], [780, 'kibD', 100],
    [860, 'puf', 80], [900, 'puf', 120], [980, 'lamp', 70], [1040, 'jel', 100], [1120, 'urch', 'F'], [1180, 'squ', 120],
    [1240, 'gulp', 'F'], [1320, 'kibV', 140], [1400, 'naut', 120, 'A'], [1460, 'lamp', 110], [1500, 'lamp', 150], [1580, 'jel', 90],
    [1640, 'crab', 'C'], [1700, 'squ', 100], [1740, 'squ', 140], [1820, 'puf', 130], [1900, 'gulp', 'F'], [1980, 'kibW', 130],
    [2060, 'urch', 'F'], [2120, 'jel', 110], [2180, 'jel', 70], [2260, 'naut', 100, 'P'], [2340, 'lamp', 110], [2400, 'squ', 120],
    [2460, 'crab', 'F'], [2520, 'kibD', 150], [2600, 'puf', 120], [2660, 'gulp', 'C'], [2740, 'jel', 110], [2800, 'squ', 90],
    [2860, 'lamp', 100], [2940, 'urch', 'F'], [3000, 'kibW', 100],
  ],
  boss: 'inkmaw',
};
const S4 = {
  n: 4, name: 'IRON TIDE BASE', len: 3600, d0: 2000, d1: 4000, amb: 0.1, dark: ['1', '0'], water: ['A', 'A', '1'], music: 'st4', theme: 'reef',
  cave: [[0, 10, 200], [200, 50, 190], [380, 30, 140], [560, 80, 180], [720, 40, 150], [900, 90, 190], [1060, 50, 170], [1240, 20, 120], [1400, 70, 160], [1580, 110, 196], [1760, 60, 150], [1940, 30, 170], [2120, 80, 190], [2300, 40, 130], [2480, 90, 180], [2660, 50, 160], [2840, 20, 150], [3020, 60, 190], [3200, 8, 202], [3600, 6, 204]],
  vents: [600, 1300, 2000, 2700],
  spawn: [
    [60, 'jel', 90], [100, 'jel', 140], [180, 'lamp', 110], [260, 'squ', 90], [300, 'squ', 130], [380, 'crab', 'C'],
    [440, 'kibW', 110], [520, 'naut', 120, 'P'], [600, 'gulp', 'F'], [660, 'puf', 120], [740, 'jel', 100], [780, 'lamp', 80],
    [820, 'lamp', 140], [900, 'urch', 'F'], [960, 'squ', 120], [1000, 'squ', 150], [1080, 'kibD', 110], [1160, 'gulp', 'C'],
    [1220, 'jel', 70], [1260, 'jel', 110], [1340, 'naut', 100, 'A'], [1420, 'crab', 'F'], [1460, 'crab', 'C'], [1540, 'puf', 140],
    [1600, 'lamp', 150], [1660, 'squ', 120], [1740, 'urch', 'C'], [1800, 'kibV', 100], [1880, 'jel', 110], [1940, 'gulp', 'F'],
    [2000, 'squ', 130], [2040, 'squ', 100], [2120, 'naut', 130, 'P'], [2180, 'lamp', 140], [2240, 'puf', 100], [2320, 'jel', 90],
    [2380, 'crab', 'F'], [2440, 'kibW', 120], [2520, 'gulp', 'C'], [2580, 'squ', 120], [2640, 'jel', 110], [2700, 'lamp', 100],
    [2780, 'urch', 'F'], [2840, 'puf', 80], [2900, 'squ', 100], [2960, 'jel', 120], [3040, 'kibD', 120],
  ],
  boss: 'lumen',
};
const S5 = {
  n: 5, name: 'THE ABYSS', len: 3800, d0: 4000, d1: 6500, amb: 0.04, dark: ['1', '0'], water: ['A', 'A', '1'], music: 'st5', theme: 'abyss',
  cave: [[0, 8, 204], [200, 30, 190], [400, 60, 150], [560, 30, 120], [740, 70, 170], [900, 110, 196], [1080, 60, 160], [1260, 20, 140], [1420, 70, 180], [1600, 40, 120], [1780, 90, 160], [1960, 50, 190], [2140, 20, 130], [2320, 70, 150], [2480, 100, 196], [2660, 60, 170], [2840, 30, 120], [3000, 60, 170], [3200, 20, 196], [3400, 6, 204], [3800, 6, 204]],
  vents: [500, 1200, 1900, 2600, 3100],
  spawn: [
    [60, 'squ', 100], [100, 'squ', 140], [160, 'lamp', 80], [220, 'jel', 120], [280, 'kibW', 100], [340, 'gulp', 'C'],
    [400, 'puf', 110], [460, 'naut', 100, 'P'], [520, 'urch', 'F'], [560, 'squ', 90], [600, 'squ', 70], [680, 'lamp', 120],
    [720, 'lamp', 150], [780, 'jel', 130], [840, 'crab', 'F'], [900, 'gulp', 'C'], [960, 'kibV', 120], [1040, 'squ', 110],
    [1080, 'squ', 140], [1140, 'puf', 100], [1200, 'naut', 110, 'A'], [1260, 'jel', 80], [1300, 'jel', 120], [1380, 'urch', 'C'],
    [1440, 'lamp', 120], [1500, 'gulp', 'F'], [1560, 'squ', 90], [1620, 'kibD', 80], [1680, 'crab', 'C'], [1740, 'puf', 120],
    [1800, 'jel', 110], [1860, 'lamp', 140], [1920, 'squ', 120], [1960, 'squ', 160], [2040, 'naut', 120, 'P'], [2100, 'gulp', 'C'],
    [2160, 'urch', 'F'], [2220, 'kibW', 90], [2300, 'jel', 110], [2340, 'jel', 70], [2420, 'lamp', 130], [2480, 'puf', 140],
    [2540, 'squ', 130], [2580, 'squ', 160], [2640, 'crab', 'F'], [2700, 'gulp', 'C'], [2760, 'naut', 110, 'A'], [2840, 'jel', 100],
    [2900, 'lamp', 90], [2960, 'squ', 80], [3020, 'kibV', 110], [3100, 'puf', 120],
  ],
  boss: 'gloom',
};
// creatures that swim in are moved up or down into the open water they will swim through (the next FIT px from where
// they come in), so the numbers above are the intent and the cave decides the rest
const FIT = 120, SPAN = { kibW: 22, kibV: 28, kibD: 0, naut: 22, puf: 16, lamp: 14, jel: 14, squ: 18 };
function fit(s) {
  const col = x => Math.max(0, Math.min(s.top.length - 1, Math.floor(x / COL)));
  for (const sp of s.spawn) {
    const [x, kind, y] = sp; if (typeof y !== 'number' || !SPAN[kind]) continue;
    let t = 0, b = PH; for (let dx = 0; dx <= FIT; dx += COL) { const c = col(x + 334 - dx); t = Math.max(t, s.top[c]); b = Math.min(b, s.bot[c]); }
    const lo = t + SPAN[kind] + 4, hi = b - SPAN[kind] - 4;
    sp[2] = Math.round(lo <= hi ? Math.max(lo, Math.min(hi, y)) : (t + b) / 2);
  }
}
const STAGES = [S1, S2, S3, S4, S5];
STAGES.forEach(s => { const c = cave(s); s.top = c.top; s.bot = c.bot; fit(s); });
window.SonarFit = { FIT, SPAN };

/* TRAINING: one long, easy shelf. Each lesson spawns its own things (game.js TUT_STEPS). */
const TRAIN = {
  n: 9, name: 'TRAINING', len: 99999, d0: 30, d1: 30, amb: 1, dark: ['z', 'A'], water: ['y', 'z', 'A'], music: 'train', theme: 'shelf',
  cave: [[0, 0, 190], [99999, 0, 190]], vents: [], spawn: [], boss: null,
};
{ const c = cave(TRAIN); TRAIN.top = c.top; TRAIN.bot = c.bot; }

window.SonarStages = STAGES; window.SonarTrain = TRAIN; window.SonarCave = { COL, PH, cave };
})();
