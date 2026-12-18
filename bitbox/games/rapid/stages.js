/* RAPID RAFTERS — the rivers (window.RapidStages, window.RapidTutorial). claude/bitbox-rapid-spec.md §7.
   A stage is built by the small writer below: y is the distance down the river (0 = the start, the raft goes toward
   larger y = up the screen). The screen is 240 wide and shows about 290 px of river.
   shape(y, left bank, right bank) · isle(y0, y1, centre, width) · speed(y, v) · zone(y0, y1, kind) · falls(y)
   rock(x, y, r) tall (never hopped) · low(x, y, r) hopped with B · jam(x0, x1, y) a low log jam · whirl(x, y, r)
   and the things on the water: log · coin / coins(x0, y0, x1, y1, n) · gem (red 500) · gem2 (blue 1000) · idol (the
   stage's piece of the golden idol) · barrel(x, y, what) · croc · piranha(x, y, n) · monkey(side, y) · snake(side, y, reach)
   hippo · bat · drip (a stalactite) · wave (a standing wave in white water, looks only) · torch(side, y) · crystal.
   Every stage is ridden end to end by the checker's autopilot (tools/bitbox-rapid-check.js) with a raft of six logs. */
(function () {
'use strict';
function writer(o) {
  const d = Object.assign({ shape: [], isles: [], speed: [], zones: [], falls: [], objs: [] }, o);
  const ob = (...a) => { d.objs.push(a); return a; };
  const w = {
    d,
    shape: (y, l, r) => { d.shape.push([y, l, r]); return w; },
    isle: (y0, y1, cx, wd) => { d.isles.push([y0, y1, cx, wd]); return w; },
    speed: (y, v) => { d.speed.push([y, v]); return w; },
    zone: (y0, y1, k) => { d.zones.push([y0, y1, k]); return w; },
    falls: y => { d.falls.push(y); return w; },
    rock: (x, y, r) => { ob('R', x, y, r || 8); return w; },
    low: (x, y, r) => { ob('r', x, y, r || 7); return w; },
    jam: (x0, x1, y) => { ob('J', x0, y, x1); return w; },
    whirl: (x, y, r) => { ob('W', x, y, r || 16); return w; },
    log: (x, y) => { ob('L', x, y); return w; },
    coin: (x, y) => { ob('$', x, y); return w; },
    coins: (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; ob('$', Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k)); } return w; },
    gem: (x, y) => { ob('g', x, y); return w; },
    gem2: (x, y) => { ob('G', x, y); return w; },
    idol: (x, y) => { ob('I', x, y); return w; },
    barrel: (x, y, what) => { ob('B', x, y, what || 'coins'); return w; },
    croc: (x, y) => { ob('C', x, y); return w; },
    piranha: (x, y, n) => { ob('P', x, y, n || 3); return w; },
    monkey: (side, y) => { ob('M', side === 'l' ? 0 : 1, y); return w; },
    snake: (side, y, reach) => { ob('S', side === 'l' ? 0 : 1, y, reach || 40); return w; },
    hippo: (x, y) => { ob('H', x, y); return w; },
    bat: (x, y) => { ob('b', x, y); return w; },
    drip: (x, y) => { ob('T', x, y); return w; },
    wave: (x, y) => { ob('X', x, y); return w; },
    torch: (side, y) => { ob('t', side === 'l' ? 0 : 1, y); return w; },
    crystal: (x, y) => { ob('c', x, y); return w; },
    hard: () => { d.objs[d.objs.length - 1].hard = 1; return w; },   // left out in EASY
    // open a stretch of dy at y0: everything already written from y0 on moves down the river (a new reach goes in the gap)
    shift: (y0, dy) => {
      for (const a of d.shape) if (a[0] >= y0) a[0] += dy;
      for (const a of d.speed) if (a[0] >= y0) a[0] += dy;
      for (const a of d.isles) { if (a[0] >= y0) { a[0] += dy; a[1] += dy; } }
      for (const a of d.zones) { if (a[0] >= y0) a[0] += dy; if (a[1] >= y0) a[1] += dy; }
      d.falls = d.falls.map(y => y >= y0 ? y + dy : y);
      for (const a of d.objs) if (a[2] >= y0) a[2] += dy;
      d.len += dy; d.finish += dy; return w;
    },
    end: () => { for (const k of ['objs']) d[k].sort((a, b) => a[2] - b[2]); for (const k of ['shape', 'speed']) d[k].sort((a, b) => a[0] - b[0]); return d; },
  };
  return w;
}

/* ---------------- 1 — EMERALD RUN ---------------- */
const s1 = writer({ name: 'EMERALD RUN', theme: 'jungle', music: 'st1', len: 5000, start: [120, 40], finish: 4900 });
s1.shape(0, 42, 198).shape(260, 40, 200).shape(520, 30, 178).shape(800, 58, 206).shape(1100, 46, 196).shape(1400, 34, 194)
  .shape(1700, 22, 222).shape(2300, 24, 220).shape(2500, 48, 192).shape(2900, 56, 186).shape(3200, 40, 200).shape(3600, 52, 176)
  .shape(3900, 44, 196).shape(4200, 66, 176).shape(4440, 70, 170).shape(4600, 40, 200).shape(5000, 40, 200);
s1.speed(0, 0.8).speed(300, 1).speed(2400, 1.05).speed(4300, 1.15).speed(4600, 0.85);
// the opening reach: coins down the middle, a log to take
s1.coins(120, 120, 120, 220, 5).log(90, 330);
// first rocks: one at a time, left, right, left
s1.rock(80, 420, 9).coins(140, 400, 160, 460, 3).rock(160, 560, 10).coins(90, 560, 90, 620, 3).rock(100, 700, 9).rock(170, 760, 8);
// a big rock with its eddy: coins wait in the still water behind it (hold ↓)
s1.rock(130, 900, 14).coins(130, 930, 130, 960, 3).gem(130, 975);
s1.rock(70, 1020, 8).rock(188, 1060, 8).barrel(120, 1120, 'coins');
// low rocks to hop (a gap is always there too)
s1.low(80, 1260, 8).low(110, 1262, 8).low(140, 1258, 8).low(170, 1262, 8).coins(156, 1290, 156, 1320, 2);
s1.rock(60, 1380, 9).log(165, 1420);
// the island: the left way is narrow and fast with a gem, the right way slow and wide with coins
s1.isle(1600, 2380, 96, 46);
s1.zone(1650, 2350, 'rapids');
s1.coins(48, 1760, 56, 1900, 4).gem2(52, 2020).rock(54, 2120, 7);
s1.coins(160, 1700, 180, 1820, 4).rock(190, 1900, 9).barrel(150, 1980, 'log').coins(170, 2080, 160, 2200, 4).rock(140, 2260, 8);
// white water: standing waves, rocks far apart, SURF
s1.zone(2500, 2900, 'rapids').wave(120, 2560).wave(90, 2640).wave(150, 2700).wave(110, 2790).wave(140, 2860);
s1.rock(80, 2600, 9).rock(160, 2680, 9).rock(100, 2780, 8).gem(120, 2830).hard();
// piranhas
s1.piranha(150, 3020, 3).piranha(80, 3160, 3).rock(130, 3100, 10).log(70, 3230).piranha(150, 3300, 4).hard();
// the idol piece in a cove behind a log jam on the left
s1.rock(160, 3420, 9).jam(52, 100, 3500).idol(74, 3540).coins(130, 3480, 130, 3560, 3).rock(150, 3640, 8);
// a faster slalom
s1.rock(70, 3760, 8).rock(140, 3800, 9).rock(90, 3880, 8).rock(170, 3940, 9).barrel(110, 3990, 'gem').rock(120, 4060, 10).coins(160, 4040, 165, 4120, 3);
s1.rock(80, 4160, 8).rock(150, 4220, 8);
// the falls: rocks steer to the middle, the lip at 4440, rocks in the plunge pool to the sides, a gem the big air flies to
s1.rock(80, 4330, 8).rock(160, 4330, 8).falls(4440);
s1.rock(70, 4520, 10).rock(170, 4520, 10).gem2(120, 4560).coins(120, 4600, 120, 4700, 4);
// (the monkey grove goes in here)
s1.shift(3700, 1100);
s1.shape(3760, 34, 206).shape(4150, 40, 200).shape(4380, 26, 214).shape(4620, 46, 190);
s1.coins(120, 3740, 120, 3800, 3).monkey('r', 3830).rock(92, 3880, 9).rock(168, 3970, 8).monkey('l', 4010).barrel(130, 4070, 'coins');
s1.hippo(104, 4190).coins(104, 4250, 104, 4310, 3).rock(170, 4230, 9).monkey('r', 4300).hard();
s1.low(60, 4420, 8).low(90, 4422, 8).low(120, 4418, 8).low(150, 4422, 8).coins(184, 4400, 184, 4450, 2);
s1.zone(4500, 4740, 'rapids').wave(100, 4540).wave(140, 4610).rock(80, 4580, 9).piranha(150, 4640, 3).hard().rock(120, 4700, 9).gem2(70, 4730);
const STAGE1 = s1.end();

/* ---------------- 2 — CROC BAYOU ---------------- */
const s2 = writer({ name: 'CROC BAYOU', theme: 'bayou', music: 'st2', len: 5400, start: [120, 40], finish: 5300 });
s2.shape(0, 30, 210).shape(400, 20, 220).shape(900, 30, 214).shape(1500, 16, 224).shape(2200, 20, 220).shape(2800, 36, 210)
  .shape(3400, 14, 226).shape(4100, 22, 214).shape(4700, 34, 206).shape(5400, 34, 206);
s2.speed(0, 0.85).speed(5400, 0.95);
s2.isle(500, 1100, 120, 60).isle(1700, 2500, 80, 40).isle(1900, 2600, 170, 30).isle(3500, 4300, 120, 70);
s2.coins(120, 120, 120, 200, 3).log(160, 260).croc(80, 330);
s2.log(170, 420).croc(60, 480).coins(50, 600, 50, 720, 4).croc(190, 650).monkey('r', 760).gem(185, 880);
s2.hippo(56, 960).snake('l', 1040, 44).coins(190, 1000, 190, 1080, 3).barrel(70, 1200, 'log');
s2.croc(140, 1300).croc(100, 1380).log(170, 1440).monkey('l', 1500).rock(120, 1560, 10);
s2.coins(30, 1800, 34, 1980, 5).idol(36, 2200).croc(124, 1860).hippo(124, 2040).log(126, 2300).croc(210, 2100).gem(212, 2300);
s2.snake('r', 2700, 46).monkey('l', 2760).croc(90, 2860).croc(150, 2900).hard().barrel(120, 2980, 'gem');
s2.hippo(80, 3120).hippo(170, 3200).log(120, 3260).croc(60, 3340);
s2.coins(48, 3700, 52, 3900, 4).croc(48, 4000).coins(192, 3700, 190, 3900, 4).hippo(194, 4000).monkey('r', 3800).gem2(50, 4200);
s2.snake('l', 4500, 50).croc(130, 4560).croc(170, 4620).piranha(100, 4700, 3).log(140, 4780).monkey('r', 4860).croc(90, 4950).hard();
s2.coins(120, 5050, 120, 5200, 5);
s2.shift(3400, 1000).shape(3460, 18, 222).shape(4320, 20, 220);
// the sunken village: lanes between the old stilts, crocs between the rows, a jam with a gem behind it
for (let r = 0; r < 5; r++) { const y = 3470 + r * 82, o = r % 2 ? 30 : 0; for (const x of [44, 104, 164]) s2.rock(x + o, y, 5); }
s2.coins(70, 3500, 70, 3640, 3).croc(120, 3560).coins(170, 3600, 170, 3740, 3).snake('l', 3700, 44).croc(70, 3780).hard().barrel(120, 3830, 'log');
s2.hippo(170, 3930).coins(170, 3990, 170, 4050, 3).croc(60, 4000).monkey('r', 4060);
s2.jam(22, 110, 4150).gem(56, 4190).coins(160, 4120, 160, 4220, 3).piranha(150, 4270, 4).hard().log(80, 4300);
const STAGE2 = s2.end();

/* ---------------- 3 — THUNDER GORGE (boss: KING SNAPPER) ---------------- */
const s3 = writer({ name: 'THUNDER GORGE', theme: 'gorge', music: 'st3', len: 4700, start: [120, 40], finish: 4500, boss: 'snapper', wiggle: 4 });
s3.shape(0, 40, 200).shape(300, 60, 180).shape(900, 70, 172).shape(1400, 56, 186).shape(1900, 76, 166).shape(2500, 60, 182)
  .shape(3100, 72, 170).shape(3700, 54, 188).shape(4200, 30, 210).shape(4700, 24, 216);
s3.speed(0, 1).speed(500, 1.2).speed(4100, 1.2).speed(4300, 0.6);
s3.zone(0, 4300, 'gorge').zone(500, 1300, 'rapids').zone(1700, 2300, 'rapids').zone(2900, 3500, 'rapids');
s3.coins(120, 120, 120, 220, 4);
s3.low(100, 600, 8).low(140, 600, 8).wave(120, 700).rock(90, 760, 8).rock(150, 860, 8).low(120, 960, 9).log(140, 1060).rock(100, 1140, 8).gem(150, 1200);
s3.falls(1350);
s3.rock(80, 1420, 9).rock(160, 1420, 9).coins(120, 1430, 120, 1520, 3);
s3.low(90, 1800, 8).low(120, 1800, 8).low(150, 1800, 8).rock(100, 1920, 8).rock(150, 1990, 8).barrel(120, 2100, 'log').rock(130, 2220, 9);
s3.falls(2450).falls(2600);
s3.rock(80, 2520, 8).rock(160, 2520, 8).gem2(120, 2550);
s3.low(110, 3000, 9).rock(150, 3100, 8).rock(90, 3200, 8).low(130, 3300, 9).log(100, 3380).rock(150, 3420, 8).idol(84, 3600).rock(110, 3560, 8);
s3.coins(120, 3800, 120, 4000, 5);
s3.shift(2900, 1000).shape(2960, 60, 182).shape(3150, 28, 146).shape(3360, 96, 214).shape(3560, 28, 150).shape(3760, 84, 206);
s3.zone(3100, 3800, 'rapids');
// the switchback: the channel throws left and right, rocks on the outside of every bend, monkeys up on the cliffs
s3.coins(120, 2960, 100, 3060, 3).rock(40, 3150, 9).coins(110, 3150, 130, 3240, 3).monkey('r', 3200);
s3.rock(200, 3360, 9).barrel(150, 3400, 'gem').low(120, 3460, 8).monkey('l', 3500);
s3.rock(42, 3560, 9).coins(100, 3560, 120, 3650, 3).log(90, 3660).monkey('r', 3700).hard().rock(190, 3760, 9).gem(150, 3820);
const STAGE3 = s3.end();

/* ---------------- 4 — DARKWATER CAVE ---------------- */
const s4 = writer({ name: 'DARKWATER CAVE', theme: 'cave', music: 'st4', len: 5200, start: [120, 40], finish: 5100, wiggle: 5 });
s4.shape(0, 40, 200).shape(400, 56, 184).shape(1000, 46, 194).shape(1600, 64, 176).shape(2200, 36, 204).shape(2800, 58, 182)
  .shape(3400, 44, 196).shape(4000, 60, 180).shape(4600, 40, 200).shape(5200, 40, 200);
s4.speed(0, 0.9).speed(5200, 1);
s4.zone(200, 4800, 'dark').zone(900, 1300, 'low').zone(2500, 2900, 'low').zone(3900, 4200, 'low');
s4.torch('l', 300).torch('r', 520).crystal(150, 640).bat(120, 700).rock(100, 760, 9).rock(160, 860, 9).log(80, 920);
s4.drip(110, 1000).drip(150, 1100).coins(130, 1000, 130, 1200, 5).drip(90, 1200).torch('r', 1260);
s4.bat(90, 1400).bat(160, 1460).rock(120, 1560, 10).crystal(70, 1640).gem(76, 1680).whirl(150, 1760, 16).torch('l', 1800);
s4.isle(1950, 2500, 120, 40).coins(70, 2000, 70, 2200, 4).idol(170, 2320).bat(170, 2100).rock(64, 2380, 7);
s4.drip(100, 2600).drip(140, 2680).drip(110, 2760).log(150, 2840).torch('r', 2900);
s4.rock(90, 3060, 9).rock(150, 3160, 9).bat(120, 3200).whirl(100, 3300, 16).crystal(170, 3360).gem2(160, 3400);
s4.barrel(120, 3600, 'log').rock(80, 3700, 9).bat(150, 3760).drip(120, 3980).drip(150, 4060).torch('l', 4100);
s4.rock(110, 4300, 10).coins(150, 4380, 150, 4480, 3).falls(4700).coins(120, 4800, 120, 4950, 4);
s4.shift(3050, 1000).shape(3080, 40, 200).shape(3300, 24, 216).shape(3900, 30, 210);
s4.isle(3180, 3900, 120, 56);
// the crystal grotto: two ways round a crystal island; the left is dark and full of bats, the right is lit and drips
s4.crystal(120, 3260).crystal(110, 3520).crystal(130, 3760);
s4.bat(56, 3260).coins(52, 3300, 56, 3480, 4).bat(70, 3420).rock(54, 3560, 7).bat(48, 3640).gem2(56, 3800);
s4.torch('r', 3280).drip(180, 3320).drip(170, 3400).coins(186, 3330, 180, 3500, 4).whirl(180, 3600, 14).drip(184, 3700).log(176, 3780);
const STAGE4 = s4.end();

/* ---------------- 5 — MAELSTROM (boss: WHISKERJAW) ---------------- */
const s5 = writer({ name: 'MAELSTROM', theme: 'storm', music: 'st5', len: 4600, start: [120, 40], finish: 4400, boss: 'whisker' });
s5.shape(0, 40, 200).shape(500, 24, 216).shape(1200, 12, 228).shape(4600, 8, 232);
s5.speed(0, 1).speed(1500, 1.1).speed(4200, 0.8);
s5.zone(0, 4600, 'storm');
s5.whirl(80, 500, 16).whirl(170, 640, 18).rock(120, 760, 10).log(60, 820).whirl(120, 960, 20).piranha(180, 1060, 3);
s5.whirl(60, 1200, 18).whirl(190, 1260, 16).rock(130, 1380, 10).barrel(80, 1460, 'log').whirl(150, 1560, 20).gem(150, 1600);
s5.rock(60, 1760, 9).rock(180, 1780, 9).whirl(120, 1900, 22).coins(40, 1900, 40, 2000, 3).coins(200, 1900, 200, 2000, 3);
s5.piranha(90, 2160, 4).whirl(170, 2260, 18).log(80, 2360).whirl(70, 2480, 18).rock(150, 2560, 10).idol(208, 2700).whirl(120, 2760, 22);
s5.rock(90, 2960, 9).whirl(160, 3060, 20).rock(60, 3200, 9).gem2(120, 3260).whirl(100, 3400, 22).whirl(180, 3500, 18).barrel(130, 3640, 'log');
s5.coins(120, 3800, 120, 4000, 5);
s5.shift(2900, 900);
// the wreck field: barrels and loose timber in the swell, whirls between them
s5.barrel(70, 2960, 'coins').barrel(170, 3000, 'log').rock(120, 3060, 10).whirl(60, 3160, 18).piranha(170, 3200, 4);
s5.barrel(110, 3300, 'gem').rock(180, 3360, 9).rock(40, 3400, 9).whirl(150, 3480, 20).coins(80, 3480, 80, 3580, 3).hard();
s5.log(190, 3600).rock(100, 3660, 10).piranha(60, 3700, 3).whirl(170, 3720, 18).barrel(130, 3760, 'coins');
const STAGE5 = s5.end();

/* ---------------- TRAINING ---------------- */
const tut = [];
{ const t = writer({ key: 'tt1', theme: 'jungle', music: 'st1', len: 1100, start: [120, 40], finish: 1000, goal: 'finish' });
  t.shape(0, 40, 200).shape(1100, 40, 200); t.rock(110, 260, 10).rock(170, 420, 10).rock(70, 560, 10).rock(140, 720, 10).coins(160, 300, 160, 360, 2).coins(80, 460, 80, 520, 2); tut.push(t.end()); }
{ const t = writer({ key: 'tt2', theme: 'jungle', music: 'st1', len: 1000, start: [120, 40], finish: 900, goal: 'eddy' });
  t.shape(0, 40, 200).shape(1000, 40, 200); t.rock(120, 360, 16).coins(120, 400, 120, 440, 3).rock(80, 620, 12).coins(80, 650, 80, 680, 2); tut.push(t.end()); }
{ const t = writer({ key: 'tt3', theme: 'jungle', music: 'st1', len: 1000, start: [120, 40], finish: 900, goal: 'bonk' });
  t.shape(0, 40, 200).shape(1000, 40, 200); t.barrel(120, 260, 'coins').barrel(90, 380, 'gem').croc(150, 520).croc(90, 680); tut.push(t.end()); }
{ const t = writer({ key: 'tt4', theme: 'jungle', music: 'st1', len: 1000, start: [120, 40], finish: 900, goal: 'hop' });
  t.shape(0, 40, 200).shape(1000, 40, 200); t.low(80, 300, 9).low(110, 300, 9).low(140, 300, 9).low(170, 300, 9).jam(40, 200, 520).coins(120, 560, 120, 600, 2).rock(120, 720, 12); tut.push(t.end()); }
{ const t = writer({ key: 'tt5', theme: 'jungle', music: 'st1', len: 900, start: [120, 40], finish: 800, goal: 'regrab', logs: 3 });
  t.shape(0, 40, 200).shape(900, 40, 200); t.log(110, 220).log(140, 380).rock(120, 520, 12); tut.push(t.end()); }
{ const t = writer({ key: 'tt6', theme: 'jungle', music: 'st1', len: 1100, start: [120, 40], finish: 1000, goal: 'bigair' });   // two lips: a miss at the first still has a second go
  t.shape(0, 40, 200).shape(1100, 40, 200); t.speed(0, 1.1); t.rock(80, 300, 9).rock(160, 300, 9).falls(420).rock(70, 520, 10).rock(170, 520, 10).gem2(120, 540).falls(720).rock(70, 820, 10).rock(170, 820, 10).gem2(120, 840); tut.push(t.end()); }

/* ---------------- the flood clock (こあ2 2026-12-13) ----------------
   Three villages on every river, each with its alarm bell hung across the water (cps: where, in final y). Ringing one
   (passing under it) wins the time for the next stretch: tl[i] seconds for the stretch that starts at bell i (tl[0]
   from the start). The times come from tools/bitbox-rapid-check.js: the four-log autopilot's ride ×1.2–1.45 (about
   ×1.27; the first stretch from the dock a second more). こあ2 2026-12-15「時間制限があまり機能してない（ゆるい）ので、
   ある程度飛ばさないと時間制限に弾かれる調整の方がいい」: at ×1.65 the carried-over time made the clock harmless after
   the first bell. Now (the real game, an MPC bot with the enemies): paddling on all the way leaves 9–18 s at the end
   (the least on the way 4–6 s), easing off a quarter of the time leaves 0–4 s at the tightest, half the time is the flood.
   こあ2 2026-12-19「特に序盤ステージは時間制限がきついかも（2、3秒程度緩めるだけで良い）」: rivers 1 and 2 have 3 s more, river 3 2 s. */
STAGE1.cps = [1500, 3000, 4500]; STAGE1.tl = [19, 14, 16, 14];
STAGE2.cps = [1600, 3150, 4450]; STAGE2.tl = [21, 17, 16, 19];
STAGE3.cps = [1270, 2680, 3930]; STAGE3.tl = [14, 12, 10, 11];
STAGE4.cps = [1520, 3050, 4580]; STAGE4.tl = [20, 17, 15, 16];
STAGE5.cps = [1260, 2520, 3780]; STAGE5.tl = [15, 13, 14, 14];

// training 7: the flood clock — two bells, the clock running (tl), ring both
{ const t = writer({ key: 'tt7', theme: 'jungle', music: 'st1', len: 1100, start: [120, 40], finish: 1000, goal: 'bells' });
  t.shape(0, 40, 200).shape(1100, 40, 200); t.speed(0, 1.05); t.rock(90, 240, 9).rock(160, 520, 9).log(120, 600).rock(80, 800, 9); const d = t.end(); d.cps = [380, 720]; d.tl = [10, 9, 9]; tut.push(d); }

window.RapidStages = [STAGE1, STAGE2, STAGE3, STAGE4, STAGE5];
window.RapidTutorial = tut;
})();
