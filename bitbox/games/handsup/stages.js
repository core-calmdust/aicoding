/* HANDS UP! — the stages. claude/bitbox-handsup-spec.md §4.
   A stage is a strip of world, x from 0 to len, the street at GROUND (y, screen space; the screen is 240 tall).
   props: { k: art key, x, y (bottom; default GROUND), z: 0 back / 1 with the actors / 2 in front, solid: top is a
   one-way platform, hp: breakable (shots), bits: debris kind, pts }.
   spawns: { at: camera x that wakes it, k: musket|heavy|grenadier, x: world x (default: just off the right edge),
   y: feet (default GROUND), hold: stands its ground (does not walk), from: 'l' enters from the left }.
   boss: the camera stops at lock; the boss enters. */
(function () {
'use strict';
const G = 208;
const S1 = {
  name: 'FISH MARKET', sub: 'DAWN AT PORT HOARD', len: 3640, lock: 3320, music: 'st1', layers: ['sky1', 'far1', 'mid1'],
  track: 3000,          // from here the street is the rail yard (track tiles)
  props: [],
  spawns: [],
};
const P = (k, x, o) => S1.props.push(Object.assign({ k, x, y: G, z: 1 }, o || {}));
const E = (at, k, o) => S1.spawns.push(Object.assign({ at, k }, o || {}));
const A = (k, x, n, rate, o) => P(k, x, Object.assign({ anim: n, rate, ph: (x * 7) % (n * rate) }, o || {}));

// --- dressing first (drawn behind everything placed after it): shopfronts along the market street, warehouses' clutter
for (const [x, v] of [[90, 0], [210, 1], [330, 2], [470, 0], [590, 1], [720, 2], [850, 0], [990, 1], [1110, 2]]) P('shop' + v, x, { z: 0 });
P('sign0', 150, { y: G - 90, z: 0 }); P('sign1', 540, { y: G - 92, z: 0 }); P('sign0', 880, { y: G - 90, z: 0 }); P('sign1', 1150, { y: G - 92, z: 0 });
A('lant', 230, 2, 22, { y: G - 132, z: 0 }); A('lant', 610, 2, 22, { y: G - 128, z: 0 }); A('lant', 960, 2, 22, { y: G - 132, z: 0 });
A('steam', 380, 4, 8, { z: 0 }); A('steam', 1010, 4, 8, { z: 0 });
P('net', 1380, { z: 0 }); P('net', 1990, { z: 0 }); P('net', 2560, { y: G, z: 0 });
A('hook', 1460, 4, 18, { y: G - 168, z: 0 }); A('hook', 1920, 4, 18, { y: G - 168, z: 0 });
P('boat', 1530, { y: G - 6, z: 0 }); P('sleepers', 1550, { z: 0 }); P('sleepers', 1630, { z: 0 }); P('boat', 2100, { y: G - 6, z: 0 }); P('sleepers', 2120, { z: 0 }); P('sleepers', 2200, { z: 0 });
// the rail yard's back siding
P('wagon0', 3060, { y: G - 8, z: 0 }); P('tower', 3200, { z: 0 }); P('wagon1', 3260, { y: G - 8, z: 0 }); P('wagon0', 3420, { y: G - 8, z: 0 });
P('coal', 3140, { z: 0 }); P('sleepers', 3380, { z: 0 }); P('coal', 3560, { z: 0 }); P('sleepers', 2990, { z: 0 });
// street clutter: baskets, buckets, rope, pallets (no hit box: they are there to be looked at)
for (const [k, x] of [['basket0', 120], ['bucket', 152], ['basket1', 262], ['basket0', 398], ['bucket', 470], ['basket1', 520],
  ['basket0', 640], ['rope', 716], ['basket1', 750], ['basket0', 900], ['bucket', 1000], ['basket1', 1090], ['basket0', 1210]]) P(k, x, { z: 0 });
for (const [k, x] of [['rope', 1290], ['pallet', 1400], ['rope', 1610], ['pallet', 1770], ['rope', 1870], ['pallet', 2080],
  ['rope', 2250], ['pallet', 2420], ['bucket', 2500], ['pallet', 2720], ['rope', 2860], ['pallet', 2960]]) P(k, x, { z: 0 });
// gulls: perched on bollards, crates, the kerb; they take off as Nico runs up
for (const [x, y] of [[96, G], [300, G - 20], [700, G], [1066, G - 20], [1266, G - 14], [1500, G], [1846, G - 14], [2046, G - 20], [2330, G], [2700, G]])
  A('gull', x, 5, 14, { y, z: 1, gull: 1 });

// --- the market street (0 – 1250): stalls, ice, crates, lamps
P('lamp', 40, { z: 0 });
P('stall0', 180, { z: 0, top: [6, 94, 92 - 10] });
P('icebox', 300, { hp: 3, bits: 'ice', pts: 200, solid: 1 });
P('crate1', 340, { hp: 4, bits: 'fish', pts: 300, solid: 1 });
P('stall1', 420, { z: 0, top: [6, 94, 82] });
P('barrel', 560, { hp: 3, bits: 'wood', pts: 200, solid: 1, boom: 1 });
P('lamp', 600, { z: 0 });
P('stall2', 660, { z: 0, top: [6, 94, 82] });
P('crate0', 790, { hp: 3, bits: 'wood', pts: 200, solid: 1 });
P('crate0', 790, { y: G - 20, hp: 3, bits: 'fish', pts: 200, solid: 1 });
P('crate3', 830, { hp: 5, bits: 'fish', pts: 400, solid: 1 });
P('stall0', 930, { z: 0, top: [6, 94, 82] });
P('icebox', 1060, { hp: 3, bits: 'ice', pts: 200, solid: 1 });
P('lamp', 1120, { z: 0 });
P('crate2', 1180, { hp: 3, bits: 'crab', pts: 300, solid: 1 });

// --- the docks (1250 – 2200): crate stacks to climb, bollards, the crane
P('bollard', 1260, { z: 0 });
P('crate3', 1320, { hp: 5, bits: 'wood', pts: 300, solid: 1 });
P('crate1', 1324, { y: G - 28, hp: 4, bits: 'fish', pts: 300, solid: 1 });
P('crane', 1440, { z: 0 });
P('barrel', 1560, { hp: 3, bits: 'wood', pts: 200, solid: 1, boom: 1 });
P('barrel', 1580, { hp: 3, bits: 'wood', pts: 200, solid: 1, boom: 1 });
P('crate3', 1680, { hp: 5, bits: 'wood', pts: 300, solid: 1 });
P('crate3', 1720, { hp: 5, bits: 'fish', pts: 300, solid: 1 });
P('crate1', 1700, { y: G - 28, hp: 4, bits: 'fish', pts: 300, solid: 1 });
P('crate0', 1708, { y: G - 52, hp: 3, bits: 'crab', pts: 400, solid: 1 });
P('bollard', 1840, { z: 0 });
P('crane', 1900, { z: 0 });
P('icebox', 2040, { hp: 3, bits: 'ice', pts: 200, solid: 1 });
P('crate2', 2120, { hp: 3, bits: 'wood', pts: 200, solid: 1 });

// --- the warehouses (2200 – 3000)
P('ware0', 2200, { z: 0 }); P('poster', 2210, { y: G - 70, z: 0 });
P('ware1', 2360, { z: 0 });
P('ware2', 2520, { z: 0 }); P('poster', 2650, { y: G - 70, z: 0 });
P('ware0', 2680, { z: 0 });
P('ware1', 2840, { z: 0 });
P('crate3', 2290, { hp: 5, bits: 'wood', pts: 300, solid: 1 });
P('crate1', 2294, { y: G - 28, hp: 4, bits: 'fish', pts: 300, solid: 1 });
P('barrel', 2460, { hp: 3, bits: 'wood', pts: 200, solid: 1, boom: 1 });
P('crate3', 2600, { hp: 5, bits: 'wood', pts: 300, solid: 1 });
P('crate3', 2640, { hp: 5, bits: 'wood', pts: 300, solid: 1 });
P('crate1', 2620, { y: G - 28, hp: 4, bits: 'fish', pts: 300, solid: 1 });
P('crate2', 2780, { hp: 3, bits: 'crab', pts: 300, solid: 1 });
P('lamp', 2900, { z: 0 });

// --- the rail yard (3000 – 3640): the boss's ground
P('signal', 3030, { z: 0 });
P('roof', 3330, { y: G - 40, z: 0, top: [0, 120, 40] });
P('signal', 3600, { z: 0 });

// --- the Hoard Guard
E(60, 'musket'); E(160, 'musket');
E(260, 'musket', { x: 470, y: G - 82, hold: 1 });           // up on a stall's awning
E(380, 'musket'); E(430, 'musket', { from: 'l' });
E(520, 'heavy');                                              // the first heavy: steal his gatling!
E(700, 'musket'); E(740, 'musket', { x: 700, y: G - 82, hold: 1 });
E(860, 'grenadier', { x: 1000, y: G - 82, hold: 1 });
E(940, 'musket'); E(980, 'musket');
E(1120, 'heavy');
E(1250, 'grenadier', { x: 1330, y: G - 52, hold: 1 });
E(1300, 'musket'); E(1340, 'musket', { from: 'l' });
E(1460, 'musket'); E(1500, 'musket'); E(1530, 'grenadier');
E(1640, 'grenadier', { x: 1712, y: G - 72, hold: 1 });
E(1660, 'heavy');
E(1800, 'musket'); E(1830, 'musket'); E(1860, 'musket', { from: 'l' });
E(1980, 'heavy'); E(2010, 'musket');
E(2150, 'grenadier', { x: 2300, y: G - 52, hold: 1 });
E(2200, 'musket'); E(2240, 'musket');
E(2380, 'heavy'); E(2420, 'musket', { from: 'l' });
E(2520, 'grenadier', { x: 2628, y: G - 52, hold: 1 });
E(2560, 'musket'); E(2600, 'musket'); E(2640, 'musket');
E(2760, 'heavy'); E(2800, 'grenadier');
E(2900, 'musket'); E(2940, 'musket', { from: 'l' });

window.HandsupStages = [S1];
window.HandsupGround = G;
})();
