/* SNOWBALL FRONT — the five fronts: their props, waves and bosses. claude/bitbox-snow-spec.md §5.
   A front is a march up a snowfield in beats: a wave (the snowmen come; it ends when every one of them is down), an
   advance (Mitten and the camera run forward to the next wall, a new wall rises), … and the boss at the end.
   A wave is a list of spawns [frame, type, x, z, opt]: types P private (opt v: 0 green, 1 red officer with 2 hits,
   2 blue fast thrower), G guard, S sledder, M mortar, A para (umbrella, x and z where it lands, starts high), R roller,
   N sniper, B bunny (x: the side it comes from, ±1), I item balloon (opt: the item 0 cocoa, 1 ice, 2 triple, 3 bucket,
   4 cannon, 5 avalanche). x across (−7…7 near, wider far), z depth (0 at the wall … 100 far).
   Props are scattered along the march (z from 0 to the front's length), mostly beside the lane. */
(function () {
'use strict';
const S = (a) => a;
// a pair of privates side by side, a line of n privates, a pincer from both sides
const pair = (t, x, z, v) => [[t, 'P', x - 1.6, z, { v }], [t + 8, 'P', x + 1.6, z, { v }]];
const line = (t, n, z, v, dt) => Array.from({ length: n }, (_, i) => [t + i * (dt || 14), 'P', (i - (n - 1) / 2) * 3, z, { v }]);
const pincer = (t, z, v) => [[t, 'P', -9, z, { v, from: 'l' }], [t + 6, 'P', 9, z, { v, from: 'r' }]];

const STAGES = [
  /* 1 — the village square at noon: privates, guards, the first paras; SGT. BIGMAN */
  { name: 'SNOWY VILLAGE', sub: 'THE VILLAGE SQUARE', theme: 'village', music: 'st1', len: 150, boss: 'bigman',
    props: { pine: 10, house: 8, fence: 9, lamp: 6, bank: 7, flag: 2 },
    beats: [
      { wave: [...pair(0, -2, 70), ...pair(90, 3, 75), [150, 'B', -1, 20], ...line(240, 3, 60), [330, 'I', 4, 30, { item: 0 }], ...pair(420, -4, 55), [470, 'G', 2, 50]] },
      { adv: 40 },
      { wave: [[0, 'G', -3, 45], ...pair(30, 3, 65), [120, 'A', -2, 26], [150, 'A', 3, 30], ...line(240, 4, 70, 0, 12), [320, 'I', -3, 24, { item: 2 }], [380, 'G', 4, 50], ...pincer(440, 40), [520, 'P', 0, 70, { v: 1 }]] },
      { adv: 45 },
      { wave: [...line(0, 5, 75, 0, 10), [80, 'A', 0, 22], [100, 'A', -4, 30], [120, 'A', 4, 30], [200, 'P', -2, 60, { v: 1 }], [210, 'P', 2, 60, { v: 1 }], [260, 'B', 1, 16], [300, 'G', -4, 40], [310, 'G', 4, 40], [340, 'I', 0, 34, { item: 3 }], ...pair(420, 0, 70, 2)] },
      { adv: 50 },
      { boss: 'bigman' },
    ] },
  /* 2 — the frozen lake in the afternoon: sledders skimming in, mortars on the far shore; the FROSTBITE TANK */
  { name: 'FROZEN LAKE', sub: 'THE ICE ROAD', theme: 'lake', music: 'st2', len: 170, boss: 'tank',
    props: { iceblock: 12, pine: 5, bank: 6, flag: 4 },
    beats: [
      { wave: [[0, 'S', -3, 90], [40, 'S', 3, 90], ...pair(100, 0, 70), [180, 'S', 0, 95], [220, 'S', -5, 95], [260, 'I', 3, 26, { item: 1 }], ...line(320, 4, 65), [400, 'S', 4, 95], [420, 'S', -2, 95]] },
      { adv: 40 },
      { wave: [[0, 'M', 0, 75], ...pair(30, -4, 60), ...pair(60, 4, 60), [180, 'S', -3, 95], [200, 'S', 3, 95], [260, 'G', -1, 50], [270, 'G', 2, 50], [330, 'B', -1, 18], [380, 'M', -6, 80], [400, 'I', -2, 30, { item: 0 }], ...line(460, 3, 70, 2)] },
      { adv: 45 },
      { wave: [[0, 'M', -5, 80], [10, 'M', 5, 80], ...line(40, 5, 70, 0, 10), [160, 'S', 0, 95], [175, 'S', -4, 95], [190, 'S', 4, 95], [260, 'A', -3, 26], [280, 'A', 3, 26], [300, 'I', 0, 36, { item: 4 }], [360, 'P', -2, 55, { v: 1 }], [370, 'P', 2, 55, { v: 1 }], [440, 'S', -2, 95], [450, 'S', 2, 95]] },
      { adv: 50 },
      { boss: 'tank' },
    ] },
  /* 3 — the pine forest at dusk: snipers in the trees, rolling balls down the trail; the IGLOO FORT */
  { name: 'PINE FOREST', sub: 'THE TWILIGHT TRAIL', theme: 'forest', music: 'st3', len: 180, boss: 'fort',
    props: { pine: 26, tower: 3, bank: 8, rock: 3 },
    beats: [
      { wave: [...pair(0, -3, 60), [60, 'N', 5, 70], [120, 'R', 0, 90], ...line(220, 3, 60, 2), [300, 'I', -4, 28, { item: 2 }], [340, 'N', -6, 75], [400, 'G', 0, 45], [420, 'B', 1, 18]] },
      { adv: 40 },
      { wave: [[0, 'R', -3, 90], [100, 'R', 3, 90], ...pincer(40, 40), [160, 'N', 0, 80], [220, 'A', -2, 22], [240, 'A', 2, 22], ...line(300, 4, 65, 0, 12), [360, 'I', 4, 32, { item: 0 }], [420, 'G', -3, 45], [430, 'G', 3, 45], [480, 'N', 6, 75]] },
      { adv: 45 },
      { wave: [[0, 'N', -6, 75], [10, 'N', 6, 75], [60, 'R', 0, 95], ...line(80, 5, 70, 2, 10), [200, 'M', 0, 85], [260, 'P', -3, 50, { v: 1 }], [270, 'P', 3, 50, { v: 1 }], [330, 'I', -3, 30, { item: 5 }], [380, 'R', -4, 90], [390, 'R', 4, 90], [450, 'S', 0, 95], [470, 'G', 0, 45]] },
      { adv: 50 },
      { boss: 'fort' },
    ] },
  /* 4 — the mountain pass in a blizzard: wind drags every ball sideways, gusts hide the field; the AVALANCHE EXPRESS */
  { name: 'MOUNTAIN PASS', sub: 'INTO THE BLIZZARD', theme: 'pass', music: 'st4', len: 190, boss: 'train', wind: 1,
    props: { rock: 12, pine: 8, flag: 5, bank: 6 },
    beats: [
      { wave: [...line(0, 4, 70, 2, 12), [80, 'S', -3, 95], [100, 'S', 3, 95], [180, 'N', 0, 80], [240, 'M', -5, 80], [300, 'G', -2, 45], [310, 'G', 2, 45], [360, 'I', 3, 28, { item: 0 }], ...pincer(420, 35, 2)] },
      { adv: 40 },
      { wave: [[0, 'R', 0, 95], [40, 'A', -4, 22], [60, 'A', 0, 20], [80, 'A', 4, 22], ...line(150, 5, 70, 0, 10), [240, 'N', -6, 80], [250, 'N', 6, 80], [300, 'M', 0, 85], [360, 'I', -4, 30, { item: 4 }], [400, 'S', -4, 95], [410, 'S', 0, 95], [420, 'S', 4, 95], [480, 'P', 0, 55, { v: 1 }]] },
      { adv: 45 },
      { wave: [[0, 'M', -5, 80], [0, 'M', 5, 80], [30, 'R', -3, 95], [60, 'R', 3, 95], ...line(120, 5, 70, 2, 10), [200, 'G', -4, 45], [210, 'G', 0, 45], [220, 'G', 4, 45], [280, 'N', 0, 85], [320, 'B', -1, 16], [360, 'I', 0, 34, { item: 1 }], ...pincer(400, 35, 2), [460, 'A', -3, 22], [470, 'A', 3, 22]] },
      { adv: 50 },
      { boss: 'train' },
    ] },
  /* 5 — the ice castle under the aurora: the whole army; GENERAL BLIZZARD */
  { name: 'ICE CASTLE', sub: 'THE AURORA KEEP', theme: 'castle', music: 'st5', len: 200, boss: 'general',
    props: { iceblock: 10, lamp: 8, flag: 6, igloo: 3 },
    beats: [
      { wave: [...line(0, 5, 75, 1, 10), [60, 'G', -3, 50], [70, 'G', 3, 50], [140, 'N', -6, 80], [150, 'N', 6, 80], [220, 'S', -2, 95], [230, 'S', 2, 95], [300, 'I', 0, 28, { item: 0 }], [340, 'M', 0, 85], ...pincer(400, 35, 2), [440, 'A', -3, 22], [450, 'A', 3, 22]] },
      { adv: 40 },
      { wave: [[0, 'R', -3, 95], [20, 'R', 3, 95], ...line(80, 5, 70, 2, 10), [160, 'M', -6, 85], [170, 'M', 6, 85], [230, 'G', -2, 45], [240, 'G', 2, 45], [300, 'I', 3, 30, { item: 4 }], [340, 'N', 0, 85], [380, 'S', -4, 95], [390, 'S', 4, 95], [440, 'P', -2, 55, { v: 1 }], [450, 'P', 2, 55, { v: 1 }], [480, 'B', 1, 16]] },
      { adv: 45 },
      { wave: [[0, 'N', -6, 85], [0, 'N', 6, 85], [30, 'M', 0, 90], ...line(60, 6, 75, 1, 8), [150, 'A', -4, 22], [160, 'A', 0, 20], [170, 'A', 4, 22], [240, 'R', 0, 95], [300, 'G', -4, 45], [300, 'G', 4, 45], [340, 'I', -3, 32, { item: 5 }], [380, 'S', -3, 95], [390, 'S', 0, 95], [400, 'S', 3, 95], ...pincer(450, 35, 2)] },
      { adv: 55 },
      { boss: 'general' },
    ] },
];

// the props of a front, placed with its own seed: mostly beside the lane (|x| > 3), some low cover in the lane
const PROP_H = { pine: 7.5, house: 6, fence: 1.5, lamp: 4.6, bank: 1.3, flag: 3.6, iceblock: 2.2, igloo: 3.6, rock: 2.4, tower: 7 };
function props(st, seed) {
  let a = seed >>> 0 || 1; const r = () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
  const out = [];
  for (const k in st.props) for (let i = 0; i < st.props[k]; i++) {
    const low = k === 'bank' || k === 'fence' || k === 'iceblock' || k === 'rock';
    const side = r() < 0.5 ? -1 : 1, x = k === 'bank' && r() < 0.5 ? (r() - 0.5) * 6 : side * ((low ? 3.2 : 4.5) + r() * (k === 'house' ? 10 : 8));
    out.push({ n: k, x, z: 8 + r() * (st.len + 80), h: PROP_H[k] * (0.85 + r() * 0.3), v: (r() * 3) | 0, flip: r() < 0.5 });
  }
  return out.sort((p, q) => q.z - p.z);
}

window.SnowStages = { STAGES, props, PROP_H };
})();
