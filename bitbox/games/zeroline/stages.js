/* ZERO LINE — the stages. claude/bitbox-zeroline-spec.md §2.
   A stage is a strip of world, x from 0 to len, between two walking surfaces: the ceiling (feet at CEIL) and the floor
   (feet at FLOOR). sec: the look of each stretch — 'in' (the station corridor: back wall with windows), 'out' (the open
   truss outside: nothing behind but space), 'bay' (the cargo bay). gaps: stretches of floor ('f') or ceiling ('c') that
   are missing — fall through and you are lost in space.
   props: { k: art key, x, s: 'f' floor | 'c' ceiling, z: 0 behind / 1 with the actors / 2 in front, solid: a block you
   stand on (its face towards the gravity), loose: falls when the gravity flips (crushes what it lands on), hp: breaks,
   boom: blows up, pts }.
   spawns: { at: camera x that wakes it, k: goon|bruiser|drone|crew, x: world x (default: just off the right edge), s:
   'f'|'c', act: idle (lounging until he sees Naira) | walk, item (crew): H S L B F, from: 'l' }. */
(function () {
'use strict';
const CEIL = 44, FLOOR = 212;
const S1 = {
  name: 'STATION ZERO', sub: 'TOP OF THE LINE', sub2: '36,000 KM UP', len: 3880, lock: 3560, music: 'st1',
  layers: ['space1', 'far1'],
  sec: [[0, 1120, 'in'], [1120, 2040, 'out'], [2040, 2960, 'bay'], [2960, 3880, 'in']],
  gaps: { f: [[1248, 1328], [1504, 1584], [1792, 1856]], c: [[1392, 1472], [1632, 1744], [1904, 1968]] },
  props: [],
  spawns: [],
};
const P = (k, x, o) => S1.props.push(Object.assign({ k, x, s: 'f', z: 1 }, o || {}));
const E = (at, k, o) => S1.spawns.push(Object.assign({ at, k }, o || {}));

// --- the docking ring (0 – 1120): consoles, crates, canisters, a crewman tied up
P('console', 120, { z: 0 });
P('crate1', 260, { solid: 1, hp: 6, pts: 300 });
P('canister', 300, { hp: 2, boom: 1, pts: 200 });
P('cable0', 340, { s: 'c', z: 0 });
P('girder', 420, { z: 2 });
P('crate0', 520, { s: 'c', solid: 1, hp: 5, pts: 300 });
P('console', 640, { z: 0 });
P('crate3', 760, { solid: 1, hp: 8, pts: 400 });
P('crate0', 768, { y: -30, solid: 1, hp: 5, pts: 300 });
P('canister', 860, { s: 'c', hp: 2, boom: 1, pts: 200 });
P('cable2', 900, { s: 'c', z: 0 });
P('girder', 980, { z: 2 });
P('crate1', 1040, { solid: 1, hp: 6, pts: 300 });

// --- the open truss (1120 – 2040): rails with holes; space below and above
P('canister', 1180, { hp: 2, boom: 1, pts: 200 });
P('crate2', 1420, { solid: 1, hp: 6, pts: 300 });
P('canister', 1680, { hp: 2, boom: 1, pts: 200 });
P('crate0', 1880, { s: 'c', solid: 1, hp: 5, pts: 300 });

// --- the cargo bay (2040 – 2960): loose crates that fall with the gravity
P('crate3', 2120, { loose: 1, hp: 8, pts: 400 });
P('crate1', 2230, { loose: 1, hp: 6, pts: 300 });
P('crate1', 2340, { s: 'c', loose: 1, hp: 6, pts: 300 });
P('canister', 2400, { loose: 1, hp: 2, boom: 1, pts: 200 });
P('crate3', 2470, { s: 'c', loose: 1, hp: 8, pts: 400 });
P('crate1', 2600, { loose: 1, hp: 6, pts: 300 });
P('crate1', 2640, { loose: 1, hp: 6, pts: 300 });
P('canister', 2720, { s: 'c', loose: 1, hp: 2, boom: 1, pts: 200 });
P('crate3', 2820, { loose: 1, hp: 8, pts: 400 });
P('girder', 2950, { z: 2 });

// --- the terminal (2960 – 3880): the elevator's top station, the boss's hall
P('console', 3020, { z: 0 });
P('crate1', 3120, { solid: 1, hp: 6, pts: 300 });
P('canister', 3200, { s: 'c', hp: 2, boom: 1, pts: 200 });
P('girder', 3300, { z: 2 });
P('console', 3420, { z: 0 });

// --- the Skyjack gang
E(40, 'goon', { x: 330, act: 'idle' }); E(40, 'goon', { x: 352, act: 'idle', face: -1 });
E(160, 'goon'); E(220, 'goon', { from: 'l' });
E(300, 'crew', { x: 560, item: 'H' });
E(330, 'goon', { x: 610, act: 'idle' }); E(330, 'goon', { x: 640, act: 'idle', face: -1 }); E(330, 'goon', { x: 668, act: 'idle' });
E(470, 'goon'); E(520, 'goon');
E(600, 'bruiser', { x: 900, s: 'c' });                          // up on the ceiling: magnetic boots
E(650, 'goon', { x: 780, y: -30 });
E(760, 'goon'); E(790, 'goon', { from: 'l' }); E(820, 'goon');
E(930, 'goon', { x: 1180, act: 'idle' }); E(930, 'goon', { x: 1210, act: 'idle', face: -1 });
E(1040, 'drone', { y: 120 }); E(1100, 'drone', { y: 90 });
E(1160, 'crew', { x: 1440, s: 'c', item: 'B' });
E(1200, 'goon'); E(1260, 'drone', { y: 140 });
E(1330, 'goon', { x: 1600, act: 'idle' }); E(1330, 'goon', { x: 1622 });
E(1420, 'drone', { y: 100 }); E(1460, 'drone', { y: 150 });
E(1520, 'bruiser', { x: 1800 });
E(1600, 'goon', { s: 'c', x: 1860 }); E(1660, 'drone', { y: 110 });
E(1720, 'goon'); E(1760, 'goon');
E(1840, 'crew', { x: 2160, item: 'S' });
E(1880, 'goon', { x: 2190, act: 'idle' }); E(1880, 'goon', { x: 2214, act: 'idle', face: -1 });
E(1960, 'goon', { x: 2300 }); E(2000, 'goon', { s: 'c', x: 2340 });
E(2100, 'goon', { x: 2420, act: 'idle' }); E(2100, 'goon', { x: 2446, act: 'idle' }); E(2100, 'goon', { x: 2470, act: 'idle', face: -1 });
E(2220, 'bruiser', { x: 2520, s: 'c' });
E(2300, 'goon'); E(2340, 'goon', { from: 'l' });
E(2400, 'crew', { x: 2700, s: 'c', item: 'L' });
E(2440, 'goon', { x: 2760, act: 'idle' }); E(2440, 'goon', { x: 2790, act: 'idle', face: -1 });
E(2560, 'drone', { y: 120 }); E(2600, 'goon'); E(2640, 'goon');
E(2700, 'bruiser', { x: 3000 });
E(2800, 'goon'); E(2840, 'goon', { s: 'c' });
E(2960, 'crew', { x: 3260, item: 'B' });
E(3000, 'goon', { x: 3300, act: 'idle' }); E(3000, 'goon', { x: 3330, act: 'idle', face: -1 });
E(3100, 'goon'); E(3140, 'drone', { y: 128 }); E(3180, 'goon', { from: 'l' });
E(3260, 'goon'); E(3300, 'goon', { s: 'c' });

window.ZerolineStages = [S1];
window.ZerolineGeom = { CEIL, FLOOR };
})();
