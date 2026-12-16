/* GHOST TRAIN — the five courses (claude/bitbox-ghost-spec.md §6). Each course is built with the rail builder in
   physics.js; marks put things along it: 'cp' checkpoint flag, 'goal' the station gate, 'tk' a row of tickets over the
   rail, 'arc' tickets in an arc over a gap, 'bat' a battery, 'candy'/'apple' bonus sweets, 'warn' a red lamp before a
   gap (drawn on every gap automatically too), 'boss' where the boss loop starts.
   Ghost waves: [x, type, y, extra] — x is the world x where the wave starts (spawned as it comes on screen), y in the
   world (the playfield is 212 tall; courses with two levels are taller and the camera follows the cart).
   tools/bitbox-ghost-reach.js runs every course: every broken rail must be cleared from cruise speed with no other input
   and a take-off window of at least 8 frames, on every route. */
(function (root) {
'use strict';
const Ph = root.GhostPhys, Track = Ph.Track;

/* ---------------- 1. MOONLIT MIDWAY ---------------- */
function c1() {
  const t = new Track(-240, 150);
  t.flat(560).mark('tk', { n: 6, sp: 14, h: 20, dx: -200 })
    .hill(160, 28).flat(64).mark('tk', { n: 4, sp: 14, h: 20, dx: -48 })
    .dip(176, 34).flat(72)
    .gap(36).mark('arc', { n: 4, w: 36, h: 34 }).flat(176)
    .hill(208, 52).mark('bat', { dx: -104, h: 70 }).flat(64)
    .gap(44).mark('arc', { n: 5, w: 44, h: 40 }).flat(128)
    .waves(3, 96, 16).flat(80).mark('cp')
    .ramp(128, -36).flat(96).gap(48, 18).mark('arc', { n: 5, w: 48, h: 36 }).flat(112)
    .dip(224, 48).mark('candy', { dx: -112, h: 30 }).flat(48).hill(160, 36).flat(64)
    .gap(44).flat(72).gap(44).mark('tk', { n: 3, sp: 14, h: 22, dx: -40 }).flat(144).mark('bat', { dx: -60, h: 24 })
    .waves(2, 128, 24).flat(64).mark('cp')
    .hill(256, 64).flat(48).ramp(112, 28).flat(48)
    .gap(52, -6).mark('arc', { n: 5, w: 52, h: 42 }).flat(96).dip(160, 30).flat(48)
    .gap(40).flat(56).gap(40).flat(56).gap(40).mark('apple', { dx: -60, h: 56 }).flat(160)
    .hill(192, 40).flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [420, 'sheet', 70], [700, 'sheet', 40], [900, 'sheet', 90], [1150, 'pop', 60, { n: 3 }],
    [1500, 'sheet', 50], [1640, 'sheet', 96], [1900, 'pop', 62, { n: 4 }], [2300, 'sheet', 60], [2420, 'sheet', 30],
    [2700, 'pop', 70, { n: 4 }], [3000, 'sheet', 40], [3100, 'sheet', 100], [3300, 'imp', 0], [3600, 'pop', 50, { n: 5 }],
    [3900, 'sheet', 60], [4000, 'sheet', 30], [4300, 'pop', 80, { n: 4 }], [4550, 'sheet', 40], [4700, 'sheet', 90],
  ];
  return o;
}

/* ---------------- 2. HALL OF MIRRORS (two levels) ---------------- */
function c2() {
  const t = new Track(-240, 190);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .hill(176, 32).flat(64).gap(40).mark('arc', { n: 4, w: 40, h: 36 }).flat(96)
    // the first fork: up over the mirrors (tickets, a peekaboo) or down through the hall (safer)
    .mark('sign').flat(64)
    .fork(a => a.flat(96).dip(192, 40).flat(64).hill(160, 30).flat(96).flat(64),
          b => b.ramp(112, -84).flat(64).mark('tk', { n: 6, sp: 14, h: 20, dx: -64 }).gap(40).flat(96).mark('candy', { dx: -48, h: 26 }).flat(64).gap(40).flat(32).ramp(112, 84).flat(112))
    .flat(64).mark('cp')
    .waves(2, 112, 22).flat(48).gap(48, 10).mark('arc', { n: 5, w: 48, h: 40 }).flat(96)
    .ramp(144, -60).flat(48).mark('bat', { dx: -24, h: 26 }).ramp(144, 60).flat(48)
    .gap(44).flat(64).gap(44).flat(112)
    .mark('sign').flat(64)
    .fork(a => a.dip(176, 36).flat(48).gap(40).flat(64).hill(144, 30).flat(48).flat(40),
          b => b.ramp(96, -96).flat(32).mark('tk', { n: 5, sp: 14, h: 20 }).waves(2, 96, 14).gap(48).mark('apple', { dx: -24, h: 40 }).flat(48).ramp(120, 96).flat(24))
    .flat(64).mark('cp')
    .hill(224, 56).flat(64).dip(192, 40).flat(48)
    .gap(48).flat(48).gap(48, -8).flat(96).mark('bat', { dx: -48, h: 24 })
    .waves(3, 88, 16).flat(96).gap(52, 8).mark('arc', { n: 5, w: 52, h: 44 }).flat(160)
    .hill(160, 30).flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [450, 'sheet', 110], [760, 'pop', 100, { n: 4 }], [1000, 'peek', 70], [1160, 'imp', 0, { route: 'down' }],
    [1700, 'sheet', 100], [1850, 'sheet', 130], [2100, 'imp', 0], [2300, 'pop', 96, { n: 5 }], [2580, 'peek', 90],
    [2850, 'sheet', 110], [3300, 'imp', 0], [3500, 'peek', 120],
    [3700, 'pop', 132, { n: 4 }], [4100, 'imp', 0], [4260, 'sheet', 90], [4420, 'peek', 60], [4620, 'sheet', 120],
  ];
  o.H = 300;
  return o;
}

/* ---------------- 2 (16-stage run). CAROUSEL CIRCLE ----------------
   The rail rocks up and down like the horses on the carousel (rows of waves); gaps sit between the rocking runs, never
   on them. The ghosts ride the rhythm too: sheets bob in the gaps between the swells. */
function c6() {
  const t = new Track(-240, 150);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .waves(3, 104, 18).flat(80).gap(36).mark('arc', { n: 4, w: 36, h: 32 }).flat(128)
    .hill(176, 36).mark('bat', { dx: -88, h: 62 }).flat(64)
    .waves(2, 120, 22).flat(72).gap(40).mark('arc', { n: 4, w: 40, h: 36 }).flat(96)
    .dip(176, 32).flat(64).mark('cp')
    .waves(4, 88, 14).mark('tk', { n: 6, sp: 14, h: 26, dx: -300 }).flat(80)
    .gap(44).mark('arc', { n: 5, w: 44, h: 40 }).flat(80).gap(40).flat(128).mark('candy', { dx: -64, h: 28 })
    .ramp(112, -32).flat(64).waves(2, 112, 18).flat(64).ramp(112, 32).flat(96)
    .gap(48, 10).mark('arc', { n: 5, w: 48, h: 40 }).flat(144).mark('bat', { dx: -60, h: 24 }).mark('cp')
    .hill(224, 52).flat(64).waves(3, 96, 20).flat(72)
    .gap(40).flat(64).gap(40).mark('tk', { n: 3, sp: 14, h: 22, dx: -40 }).flat(112)
    .dip(192, 34).mark('apple', { dx: -96, h: 26 }).flat(64).waves(2, 128, 24).flat(80)
    .gap(48).mark('arc', { n: 5, w: 48, h: 40 }).flat(160)
    .hill(160, 30).flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [440, 'sheet', 60], [640, 'sheet', 96], [820, 'pop', 50, { n: 3 }], [1100, 'sheet', 40], [1240, 'sheet', 100],
    [1480, 'pop', 60, { n: 4 }], [1760, 'imp', 0], [1950, 'sheet', 50], [2100, 'sheet', 90], [2300, 'pop', 40, { n: 4 }],
    [2600, 'sheet', 70], [2760, 'imp', 0], [2950, 'pop', 80, { n: 5 }], [3250, 'sheet', 40], [3400, 'sheet', 96],
    [3650, 'imp', 0], [3850, 'pop', 60, { n: 4 }], [4150, 'sheet', 50], [4300, 'sheet', 90], [4550, 'pop', 70, { n: 4 }],
  ];
  return o;
}

/* ---------------- 5 (16-stage run). SWAN LAKE (two levels) ----------------
   A pier along the lake and arched moon bridges over it: at each fork the low road runs on the pier just over the water
   (long flat runs, the safer way), the high road climbs a moon bridge with tickets and a gap at its crown. Long gaps over
   open water with tickets in an arc, the ghosts rising out of the lake. */
function c7() {
  const t = new Track(-240, 190);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .hill(192, 40).flat(64).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(112)
    .mark('sign').flat(64)
    .fork(a => a.flat(112).gap(36).flat(96).dip(160, 20).flat(96).flat(128),
          b => b.ramp(128, -80).flat(48).mark('tk', { n: 5, sp: 14, h: 20, dx: -48 }).hill(80, 22).flat(48).gap(36).mark('arc', { n: 4, w: 36, h: 30 }).flat(64).mark('candy', { dx: -32, h: 26 }).flat(32).ramp(128, 80).flat(64))
    .flat(64).mark('cp')
    .gap(52, 6).mark('arc', { n: 5, w: 52, h: 44 }).flat(96).waves(2, 112, 16).flat(64)
    .gap(48).flat(48).gap(48, -6).flat(112).mark('bat', { dx: -56, h: 24 })
    .hill(208, 48).flat(48).dip(176, 36).flat(64)
    .mark('sign').flat(64)
    .fork(a => a.flat(96).gap(40).flat(80).hill(144, 24).flat(96).flat(48),
          b => b.ramp(112, -88).flat(40).mark('tk', { n: 6, sp: 14, h: 20 }).gap(44).flat(48).mark('apple', { dx: -24, h: 40 }).gap(40).flat(40).ramp(120, 88).flat(60))
    .flat(64).mark('cp')
    .waves(3, 96, 18).flat(64).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(80)
    .gap(44).flat(56).gap(44).flat(56).gap(44).mark('bat', { dx: -30, h: 50 }).flat(128)
    .hill(176, 34).flat(64).gap(56, 8).mark('arc', { n: 6, w: 56, h: 48 }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 150], [640, 'sheet', 120], [800, 'pop', 140, { n: 4 }], [1080, 'peek', 90], [1200, 'imp', 0, { route: 'down' }],
    [1560, 'sheet', 160], [1700, 'sheet', 110], [1900, 'balloon', 0, { dx: 20 }], [2150, 'pop', 150, { n: 5 }], [2420, 'sheet', 130],
    [2600, 'imp', 0], [2880, 'peek', 120], [3150, 'imp', 0, { route: 'down' }], [3300, 'sheet', 100], [3480, 'balloon', 0, { dx: -10 }],
    [3700, 'pop', 140, { n: 5 }], [3950, 'sheet', 150], [4100, 'sheet', 110], [4250, 'imp', 0], [4500, 'pop', 120, { n: 4 }], [4750, 'sheet', 140],
    [1340, 'splash', 0],
    [2400, 'splash', 0, { h: 70 }],
    [3330, 'splash', 0],
    [4200, 'splash', 0, { h: 56 }],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 300;
  return o;
}

/* ---------------- 7 (16-stage run). CLOCKWORK HALL ----------------
   Inside the clock tower: the track climbs and drops in steps like the teeth of an escapement, and the gaps come in
   tick-tock pairs and triples at an even beat. One fork: the high road over the gears (tickets, tighter) or the low
   road under the pendulums. */
function c8() {
  const t = new Track(-240, 170);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .gap(36).mark('arc', { n: 4, w: 36, h: 32 }).flat(72).gap(36).flat(120)
    .ramp(96, -28).flat(48).ramp(96, -28).flat(48).mark('bat', { dx: -24, h: 26 }).ramp(96, 56).flat(80)
    .gap(40).flat(64).gap(40).flat(64).gap(40).mark('tk', { n: 3, sp: 14, h: 24, dx: -48 }).flat(128)
    .dip(192, 44).flat(64).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.flat(96).dip(160, 28).flat(64).gap(40).flat(96).hill(144, 24).flat(96),
          b => b.ramp(112, -84).flat(48).mark('tk', { n: 6, sp: 14, h: 20 }).gap(44).flat(56).gap(44).mark('candy', { dx: -22, h: 40 }).flat(56).gap(44).flat(36).ramp(112, 84).flat(144))
    .flat(64)
    .waves(3, 96, 18).flat(64).gap(48, 8).mark('arc', { n: 5, w: 48, h: 40 }).flat(112).mark('cp')
    .ramp(96, 30).flat(48).ramp(96, 30).flat(64).gap(44).flat(64).ramp(128, -60).flat(64).mark('bat', { dx: -40, h: 24 })
    .gap(36).flat(56).gap(36).flat(56).gap(36).flat(56).gap(36).mark('apple', { dx: -40, h: 50 }).flat(144)
    .hill(224, 56).flat(48).dip(176, 36).flat(64).gap(52, -6).mark('arc', { n: 5, w: 52, h: 44 }).flat(96)
    .waves(2, 112, 20).flat(64).gap(44).flat(64).gap(48).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 80], [620, 'pop', 70, { n: 4 }], [900, 'imp', 0], [1100, 'sheet', 50], [1250, 'peek', 90], [1450, 'pop', 76, { n: 5 }],
    [1750, 'imp', 0, { route: 'down' }], [1900, 'sheet', 60], [2050, 'balloon', 0, { dx: 10 }], [2300, 'pop', 80, { n: 5 }],
    [2600, 'imp', 0], [2800, 'sheet', 40], [2950, 'peek', 70], [3200, 'pop', 140, { n: 4 }], [3450, 'peek', 60], [3650, 'sheet', 90],
    [3800, 'balloon', 0, { dx: -20 }], [4050, 'pop', 70, { n: 5 }], [4300, 'imp', 0], [4500, 'sheet', 50], [4650, 'peek', 80],
    [1350, 'cog', 0],
    [2700, 'cog', 0],
    [3550, 'cog', 0],
    [4400, 'cog', 0],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 280;
  return o;
}

/* ---------------- 8 (16-stage run). THE BELFRY (boss: KING CUCKOO) ----------------
   Up the clock tower to the belfry: a short run of steps and tick-tock gaps, then the boss loop under the bells, with
   long runs of whole rail where the cuckoo's cogs can roll in. */
function c9() {
  const t = new Track(-240, 140);
  t.flat(520).mark('tk', { n: 6, sp: 14, h: 20, dx: -180 })
    .ramp(112, -30).flat(48).ramp(112, -30).flat(64).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(112)
    .gap(36).flat(56).gap(36).flat(56).gap(36).mark('tk', { n: 3, sp: 14, h: 24, dx: -24 }).flat(128).mark('bat', { dx: -64, h: 24 })
    .ramp(144, 60).flat(64).waves(2, 112, 20).flat(64).mark('cp')
    .hill(224, 48).mark('candy', { dx: -112, h: 64 }).flat(64).gap(48, 10).mark('arc', { n: 5, w: 48, h: 40 }).flat(96)
    .dip(192, 36).flat(64).gap(40).flat(48).gap(40).flat(112).mark('bat', { dx: -48, h: 24 }).mark('cp').flat(96);
  t.mark('boss', { lap: 192 + 160 + 128 + 44 + 160 + 160 + 96 + 40 + 136 });
  for (let i = 0; i < 6; i++) t.flat(192).hill(160, 26).flat(128).gap(44).flat(160).dip(160, 24).flat(96).gap(40).flat(136);
  t.flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [450, 'sheet', 70], [650, 'pop', 60, { n: 4 }], [1100, 'peek', 60], [1300, 'imp', 0], [1350, 'sheet', 40],
    [1600, 'pop', 70, { n: 5 }], [1850, 'balloon', 0], [2100, 'sheet', 60], [2180, 'imp', 0], [2600, 'peek', 80], [2850, 'pop', 70, { n: 4 }],
  ];
  o.boss = 'clock';
  return o;
}

/* ---------------- 9 (16-stage run). FERRIS WHEEL ----------------
   High over the park, past the giant wheel: the track rides tall trestles in long climbs and plunges, the gaps open on
   the night far below, and balloons drift up from the park. */
function c10() {
  const t = new Track(-240, 160);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .ramp(160, -48).flat(48).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(80).ramp(160, 48).flat(64)
    .hill(256, 64).mark('bat', { dx: -128, h: 82 }).flat(48).big(88, 10).mark('arc', { n: 6, w: 88, h: 52, big: true }).flat(96)
    .waves(3, 104, 22).flat(64).gap(44).flat(56).gap(44).flat(112).mark('cp')
    .ramp(192, -64).flat(64).mark('tk', { n: 5, sp: 14, h: 20, dx: -64 }).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(64).dip(176, 30).flat(48).ramp(192, 64).flat(80)
    .gap(40).flat(48).gap(40).flat(48).gap(40).mark('candy', { dx: -20, h: 50 }).flat(144).mark('bat', { dx: -60, h: 24 })
    .hill(288, 72).flat(48).dip(224, 26).flat(64).mark('cp')
    .waves(2, 128, 26).flat(64).gap(52, -8).mark('arc', { n: 5, w: 52, h: 46 }).flat(80).ramp(128, -40).flat(48).gap(48).flat(48).ramp(128, 40).flat(96)
    .gap(44).flat(56).gap(44).mark('apple', { dx: -60, h: 60 }).flat(112).hill(192, 40).flat(64).gap(56, 6).mark('arc', { n: 6, w: 56, h: 48 }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 60], [600, 'balloon', 0, { dx: 10 }], [820, 'pop', 60, { n: 4 }], [1100, 'sheet', 80], [1300, 'balloon', 0, { dx: -20 }], [1450, 'imp', 0],
    [1500, 'sheet', 40], [1650, 'peek', 70], [1900, 'pop', 50, { n: 5 }], [2150, 'balloon', 0, { dx: 30 }], [2400, 'sheet', 60],
    [2600, 'imp', 0], [2900, 'pop', 70, { n: 5 }], [3150, 'balloon', 0], [3350, 'peek', 50], [3500, 'imp', 0], [3600, 'sheet', 40], [3800, 'balloon', 0, { dx: 20 }],
    [4050, 'pop', 60, { n: 5 }], [4300, 'sheet', 60], [4500, 'sheet', 70], [4700, 'balloon', 0, { dx: -10 }],
  ];
  return o;
}

/* ---------------- 10 (16-stage run). STAR COASTER ----------------
   A coaster across the sky above the clouds: the biggest drops and airtime hills of the run, long jumps over the cloud
   sea with tickets strung in arcs like constellations, and a fork: the high road among the stars or the low road
   skimming the clouds. */
function c11() {
  const t = new Track(-240, 170);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .hill(288, 76).mark('arc', { n: 7, w: 160, h: 70, dx: -228 }).flat(48).big(88, 10).mark('arc', { n: 6, w: 88, h: 52, big: true }).flat(96)
    .dip(256, 60).flat(48).waves(3, 112, 26).flat(64).gap(48).flat(56).gap(48).mark('bat', { dx: -24, h: 50 }).flat(112).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.flat(96).waves(2, 112, 16).gap(40).flat(96).dip(160, 22).flat(112),
          b => b.ramp(144, -96).flat(32).mark('tk', { n: 6, sp: 14, h: 20 }).gap(56).mark('arc', { n: 6, w: 56, h: 50 }).flat(48).hill(128, 30).gap(48).mark('candy', { dx: -24, h: 46 }).flat(32).ramp(144, 96).flat(96))
    .flat(64).mark('cp')
    .hill(320, 84).flat(48).dip(288, 64).flat(48).big(80, -4).mark('arc', { n: 6, w: 80, h: 50, big: true }).flat(96).mark('bat', { dx: -48, h: 24 })
    .waves(4, 96, 22).flat(64).gap(44).flat(48).gap(44).flat(48).gap(44).mark('apple', { dx: -40, h: 60 }).flat(128)
    .hill(256, 64).flat(48).big(84, 6).mark('arc', { n: 6, w: 84, h: 52, big: true }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 80], [640, 'pop', 60, { n: 5 }], [900, 'balloon', 0, { dx: 20 }], [1150, 'sheet', 40], [1350, 'imp', 0],
    [1600, 'peek', 60], [1800, 'pop', 84, { n: 5 }], [2000, 'sheet', 110], [2200, 'balloon', 0], [2450, 'imp', 0, { route: 'down' }],
    [2700, 'pop', 76, { n: 5 }], [2950, 'sheet', 40], [3150, 'peek', 70], [3400, 'balloon', 0, { dx: -20 }], [3650, 'pop', 70, { n: 5 }],
    [3900, 'sheet', 50], [4350, 'sheet', 90], [4400, 'imp', 0], [4550, 'pop', 60, { n: 4 }],
    [1250, 'comet', 40],
    [2350, 'comet', 30, { dy: 0.5 }],
    [3300, 'comet', 50],
    [4200, 'comet', 34, { dy: 0.55 }],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 300;
  return o;
}

/* ---------------- 11 (16-stage run). FIREWORK PIER ----------------
   Out along the pier while the fireworks go up over the bay: a long boardwalk with broken planks in quick runs, the
   track ducking under the arcade roofs and climbing over them, and a fork: out over the water on the low pier (more
   gaps, the tickets) or along the arcade roofs. */
function c12() {
  const t = new Track(-240, 160);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .gap(40).mark('arc', { n: 4, w: 40, h: 34 }).flat(64).gap(40).flat(64).gap(40).flat(128)
    .hill(208, 44).flat(48).dip(192, 40).flat(48).big(84, 8).mark('arc', { n: 6, w: 84, h: 50, big: true }).flat(112).mark('bat', { dx: -56, h: 24 })
    .waves(3, 96, 18).flat(64).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.flat(112).hill(160, 30).flat(64).gap(44).flat(112).dip(160, 24).flat(80),
          b => b.ramp(128, -80).flat(32).mark('tk', { n: 6, sp: 14, h: 20 }).gap(40).flat(40).gap(40).flat(40).gap(40).mark('candy', { dx: -20, h: 44 }).flat(40).gap(44).flat(56).ramp(128, 80).flat(104))
    .flat(64).mark('cp')
    .gap(44).flat(48).gap(44).flat(48).gap(44).flat(48).gap(44).mark('tk', { n: 3, sp: 14, h: 24, dx: -40 }).flat(128).mark('bat', { dx: -60, h: 24 })
    .hill(256, 60).flat(48).ramp(128, -36).flat(48).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(64).ramp(128, 36).flat(64)
    .waves(2, 128, 24).flat(64).gap(48).flat(56).gap(48, -6).mark('apple', { dx: -60, h: 50 }).flat(112)
    .dip(192, 40).flat(64).big(84, 8).mark('arc', { n: 6, w: 84, h: 50, big: true }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 70], [640, 'pop', 60, { n: 5 }], [900, 'sheet', 40], [1150, 'peek', 70], [1440, 'imp', 0],
    [1600, 'pop', 60, { n: 5 }], [1850, 'balloon', 0, { dx: 10 }], [2050, 'sheet', 100], [2250, 'peek', 80], [2500, 'pop', 66, { n: 5 }],
    [2750, 'sheet', 60], [3000, 'balloon', 0], [3250, 'pop', 70, { n: 5 }], [3500, 'sheet', 30], [3700, 'peek', 60], [3850, 'imp', 0], [3950, 'sheet', 50],
    [4150, 'pop', 60, { n: 5 }], [4400, 'balloon', 0, { dx: -20 }], [4600, 'sheet', 70],
    [1300, 'shell', 0],
    [2350, 'shell', 0],
    [3350, 'shell', 0],
    [4300, 'shell', 0],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 280;
  return o;
}

/* ---------------- 13 (16-stage run). THE GRAVEYARD ----------------
   4F opens in the cemetery garden behind the manor: low rail among the stones, with peekaboos rising out of the graves,
   and a fork where the lower way dips through a crypt (a run of short broken rail with tickets) and the upper way
   rides over the yews. */
function c14() {
  const t = new Track(-240, 150);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .dip(176, 30).flat(48).gap(44).mark('arc', { n: 4, w: 44, h: 36 }).flat(80).hill(192, 40).flat(48).gap(48, 6).flat(96).mark('bat', { dx: -56, h: 24 })
    .waves(2, 112, 20).flat(48).gap(40).flat(48).gap(40).flat(112).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.ramp(128, -56).flat(96).hill(160, 28).flat(48).gap(48).flat(96).waves(1, 128, 18).ramp(128, 56).flat(112),
          b => b.ramp(128, 48).flat(64).mark('tk', { n: 6, sp: 14, h: 20 }).gap(36).flat(56).gap(36).mark('arc', { n: 5, w: 36, h: 34 }).flat(56).gap(36).flat(56).gap(36).mark('candy', { dx: -20, h: 40 }).flat(56).gap(40).flat(72).ramp(128, -48).flat(144))
    .flat(64).mark('cp')
    .hill(224, 52).flat(48).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(64).dip(192, 30).flat(48).gap(44).flat(48).gap(44).mark('tk', { n: 3, sp: 14, h: 24, dx: -40 }).flat(128).mark('bat', { dx: -60, h: 24 })
    .ramp(160, -40).flat(48).gap(48, -6).flat(56).gap(48).flat(64).ramp(160, 40).flat(64)
    .waves(3, 96, 18).flat(64).gap(56, 8).mark('arc', { n: 6, w: 56, h: 48 }).mark('apple', { dx: -70, h: 50 }).flat(112)
    .hill(256, 56).flat(80).gap(44).flat(56).gap(44).flat(56).gap(44).flat(112)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'peek', 60], [640, 'sheet', 60], [880, 'pop', 60, { n: 5 }], [1100, 'peek', 80], [1550, 'sheet', 50],
    [1700, 'imp', 0], [1800, 'peek', 60], [2000, 'balloon', 0], [2250, 'pop', 60, { n: 5 }], [2500, 'peek', 70],
    [2750, 'sheet', 40], [3200, 'peek', 50], [3450, 'pop', 60, { n: 5 }], [3700, 'balloon', 0, { dx: 10 }], [3950, 'sheet', 70],
    [4200, 'peek', 60], [4300, 'imp', 0], [4450, 'pop', 50, { n: 4 }],
    [750, 'hand', 0],
    [1650, 'hand', 0],
    [2550, 'hand', 0],
    [3550, 'hand', 0],
    [4300, 'hand', 0, { dx: 20 }],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 260;
  return o;
}

/* ---------------- 14 (16-stage run). MANOR HALLS ----------------
   Inside the manor at last: down the long gallery under the portraits, up and down the grand stairs (steps of
   ramp), over holes where the floor has fallen through, and a fork between the gallery and the servants' way below. */
function c15() {
  const t = new Track(-240, 156);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .gap(44).flat(64).ramp(48, -16).flat(32).ramp(48, -16).flat(32).ramp(48, -16).flat(96).mark('bat', { dx: -40, h: 24 })
    .gap(48).mark('arc', { n: 5, w: 48, h: 40 }).flat(80).ramp(48, 16).flat(32).ramp(48, 16).flat(32).ramp(48, 16).flat(64)
    .gap(40).flat(56).gap(40).flat(56).gap(44, -6).mark('tk', { n: 3, sp: 14, h: 24, dx: -36 }).flat(128).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.ramp(128, -64).flat(80).gap(48).flat(64).hill(160, 28).flat(64).gap(44).flat(96).ramp(128, 64).flat(104),
          b => b.ramp(96, 40).flat(64).mark('tk', { n: 6, sp: 14, h: 20 }).gap(40).flat(72).gap(40).mark('arc', { n: 5, w: 40, h: 36 }).flat(72).mark('candy', { dx: -30, h: 40 }).gap(40).flat(64).dip(128, 20).flat(56).ramp(96, -40).flat(148))
    .flat(64).mark('cp')
    .waves(3, 96, 20).flat(48).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(80).mark('bat', { dx: -50, h: 24 })
    .ramp(48, -16).flat(32).ramp(48, -16).flat(32).ramp(48, -16).flat(32).ramp(48, -16).flat(64).gap(48, 10).flat(64)
    .dip(192, 36).flat(56).gap(44).flat(56).gap(44).flat(56).gap(44).mark('apple', { dx: -70, h: 50 }).flat(112)
    .ramp(160, 48).flat(64).gap(56, 6).mark('arc', { n: 6, w: 56, h: 48 }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 60], [660, 'peek', 70], [900, 'pop', 60, { n: 5 }], [1150, 'balloon', 0], [1400, 'sheet', 40],
    [1650, 'peek', 60], [1900, 'pop', 60, { n: 5 }], [2150, 'sheet', 80], [2400, 'imp', 0], [2600, 'balloon', 0, { dx: 10 }],
    [2850, 'peek', 70], [3100, 'pop', 60, { n: 5 }], [3350, 'sheet', 50], [3850, 'peek', 60], [4100, 'pop', 50, { n: 5 }],
    [4130, 'imp', 0], [4350, 'sheet', 60], [4600, 'balloon', 0],
    [1000, 'frame', 70],
    [2000, 'frame', 60],
    [3000, 'frame', 74],
    [4000, 'frame', 64],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.H = 260;
  return o;
}

/* ---------------- 15 (16-stage run). THE ATTIC (dark) ----------------
   The top of the manor, in the dark: only the headlamp, the round windows' moonlight and the lightning outside (game.js
   atticFlash / drawDark) show the way. Short runs between the rafters, the gap lamps blinking, and a fork where the
   lower way creeps along the joists among the lumber. */
function c16() {
  const t = new Track(-240, 150);
  t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -160 })
    .gap(40).flat(72).hill(160, 30).flat(48).gap(44).mark('arc', { n: 4, w: 44, h: 36 }).flat(96).mark('bat', { dx: -50, h: 24 })
    .dip(176, 30).flat(56).gap(40).flat(64).gap(40).flat(112).mark('cp')
    .mark('sign').flat(64)
    .fork(a => a.ramp(128, -48).flat(96).gap(44).flat(80).waves(1, 128, 18).flat(64).ramp(128, 48).flat(96),
          b => b.ramp(96, 36).flat(72).mark('tk', { n: 6, sp: 14, h: 20 }).gap(36).mark('arc', { n: 4, w: 36, h: 32 }).flat(72).gap(36).flat(72).mark('candy', { dx: -30, h: 40 }).gap(36).flat(72).ramp(96, -36).flat(176))
    .flat(64).mark('cp')
    .hill(208, 44).flat(56).gap(48, 6).mark('arc', { n: 5, w: 48, h: 40 }).flat(96).mark('bat', { dx: -50, h: 24 })
    .waves(2, 112, 18).flat(56).gap(44).flat(64).gap(44).flat(64).gap(44).mark('apple', { dx: -70, h: 56 }).flat(112)
    .dip(192, 32).flat(64).gap(52, 6).mark('arc', { n: 5, w: 52, h: 44 }).flat(160)
    .flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [430, 'sheet', 60], [660, 'peek', 60], [900, 'pop', 60, { n: 4 }], [1150, 'balloon', 0], [1400, 'peek', 70],
    [1650, 'sheet', 50], [1900, 'pop', 60, { n: 5 }], [2150, 'peek', 60], [2250, 'imp', 0], [2600, 'sheet', 60],
    [2850, 'balloon', 0], [3100, 'peek', 80], [3350, 'pop', 74, { n: 5 }], [3720, 'imp', 0], [3800, 'sheet', 60],
    [860, 'spider', 0],
    [1900, 'spider', 0, { ph: 40 }],
    [2700, 'spider', 0, { ph: 80 }],
    [3300, 'spider', 0, { ph: 20 }],
  ];
  o.waves.sort((p, q) => p[0] - q[0]);
  o.dark = true; o.attic = true;
  return o;
}

/* ---------------- 12 (16-stage run). STORM CLOUDS (boss: THUNDERHEAD) ----------------
   Up into the storm: a run through rain and racing cloud, then the boss loop with long runs of whole rail where the
   lightning can be dodged by changing pace (game.js stormCall). */
function c13() {
  const t = new Track(-240, 150);
  t.flat(520).mark('tk', { n: 6, sp: 14, h: 20, dx: -180 })
    .hill(224, 52).flat(48).gap(48, 8).mark('arc', { n: 5, w: 48, h: 40 }).flat(96).dip(192, 32).flat(64)
    .gap(40).flat(56).gap(40).flat(56).gap(40).mark('tk', { n: 3, sp: 14, h: 24, dx: -30 }).flat(128).mark('bat', { dx: -60, h: 24 })
    .waves(3, 104, 22).flat(64).mark('cp')
    .ramp(160, -48).flat(48).gap(52).mark('arc', { n: 5, w: 52, h: 44 }).flat(64).ramp(160, 48).flat(64)
    .hill(256, 60).mark('candy', { dx: -128, h: 78 }).flat(48).gap(44).flat(56).gap(44).flat(112).mark('bat', { dx: -48, h: 24 }).mark('cp').flat(96);
  t.mark('boss', { lap: 256 + 192 + 192 + 44 + 224 + 192 + 160 + 40 + 160 });
  for (let i = 0; i < 6; i++) t.flat(256).hill(192, 24).flat(192).gap(44).flat(224).dip(192, 22).flat(160).gap(40).flat(160);
  t.flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [450, 'sheet', 60], [650, 'balloon', 0], [900, 'pop', 78, { n: 5 }], [1150, 'peek', 60], [1400, 'sheet', 40],
    [1650, 'pop', 70, { n: 5 }], [1900, 'balloon', 0, { dx: 20 }], [2150, 'sheet', 60], [2400, 'peek', 80], [2650, 'pop', 50, { n: 4 }],
  ];
  o.boss = 'storm';
  return o;
}

/* ---------------- 3. BIG TOP (boss: RINGMASTER) ---------------- */
function c3() {
  const t = new Track(-240, 128);
  t.flat(520).mark('tk', { n: 6, sp: 14, h: 20, dx: -180 })
    .dip(192, 36).flat(64).hill(192, 44).flat(48).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(112)
    .waves(2, 112, 20).flat(64).gap(48, 12).flat(96).mark('bat', { dx: -48, h: 24 })
    .hill(256, 60).mark('candy', { dx: -128, h: 76 }).flat(64).ramp(128, 24).flat(48).mark('cp')
    .gap(40).flat(48).gap(40).flat(48).gap(40).mark('tk', { n: 3, sp: 14, h: 24, dx: -24 }).flat(128)
    .dip(224, 32).flat(64).hill(160, 36).flat(64).gap(52, -4).mark('arc', { n: 5, w: 52, h: 44 }).flat(96)
    .waves(2, 128, 26).flat(128).mark('bat', { dx: -64, h: 24 }).flat(64).mark('cp').flat(96);
  // the ring: one lap repeated while the RINGMASTER lives (game.js wraps the cart back a lap at a time)
  // (lap = the length of one lap below, summed so the two can never disagree: game.js wraps the world by whole laps)
  t.mark('boss', { lap: 160 + 160 + 96 + 44 + 128 + 160 + 96 + 40 + 136 });
  for (let i = 0; i < 6; i++) t.flat(160).hill(160, 30).flat(96).gap(44).flat(128).dip(160, 26).flat(96).gap(40).flat(136);
  t.flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [450, 'sheet', 60], [700, 'balloon', 0], [900, 'sheet', 40], [1100, 'pop', 70, { n: 4 }], [1350, 'balloon', 0],
    [1500, 'balloon', 0, { dx: 60 }], [1800, 'sheet', 50], [2200, 'pop', 40, { n: 5 }], [2340, 'imp', 0], [2560, 'balloon', 0],
    [2700, 'sheet', 90], [2900, 'balloon', 0], [3100, 'pop', 60, { n: 4 }],
  ];
  o.boss = 'ring';
  return o;
}

/* ---------------- 4. TUNNEL OF TERROR (dark) ---------------- */
function c4() {
  const t = new Track(-240, 132);
  t.flat(560).mark('tk', { n: 6, sp: 14, h: 20, dx: -200 })
    .dip(160, 30).flat(64).gap(40).mark('arc', { n: 4, w: 40, h: 34 }).flat(128)
    .hill(176, 36).flat(48).gap(44).flat(112).mark('bat', { dx: -56, h: 24 })
    .waves(3, 96, 14).flat(64).gap(48, 10).flat(96).mark('cp')
    .ramp(144, -48).flat(64).gap(44).flat(64).ramp(144, 48).flat(64)
    .dip(208, 50).mark('candy', { dx: -104, h: 24 }).flat(64).gap(40).flat(48).gap(40).flat(96).mark('bat', { dx: -40, h: 24 })
    .hill(224, 52).flat(64).gap(52, 4).mark('arc', { n: 5, w: 52, h: 42 }).flat(96).mark('cp')
    .waves(2, 128, 22).flat(48).gap(44).flat(56).gap(44).flat(56).gap(44).mark('apple', { dx: -70, h: 60 }).flat(112)
    .dip(176, 36).flat(64).hill(176, 36).flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [420, 'sheet', 60], [640, 'peek', 50], [900, 'pop', 60, { n: 4 }], [1220, 'imp', 0], [1340, 'sheet', 40], [1450, 'peek', 90],
    [1700, 'balloon', 0], [2040, 'sheet', 60], [2180, 'peek', 40], [2350, 'pop', 80, { n: 5 }], [2720, 'imp', 0],
    [2900, 'sheet', 50], [3140, 'peek', 100], [3260, 'balloon', 0], [3450, 'pop', 50, { n: 5 }], [3700, 'peek', 70],
    [3900, 'sheet', 40], [4050, 'imp', 0], [4300, 'sheet', 90],
  ];
  o.dark = true;
  return o;
}

/* ---------------- 5. HAUNTED MANOR (boss: the MANOR itself) ---------------- */
function c5() {
  const t = new Track(-240, 120);
  t.flat(520).mark('tk', { n: 6, sp: 14, h: 20, dx: -180 })
    .hill(192, 40).flat(48).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(96).dip(192, 40).flat(48)
    .gap(48, -8).flat(64).waves(2, 112, 20).flat(64).mark('bat', { dx: -32, h: 24 })
    .gap(40).flat(48).gap(40).flat(96).mark('cp')
    .hill(240, 56).flat(48).ramp(128, 30).flat(64).gap(52, -10).mark('arc', { n: 5, w: 52, h: 46 }).flat(96)
    .dip(208, 44).mark('candy', { dx: -104, h: 24 }).flat(64).gap(44).flat(64).gap(44).flat(96).mark('bat', { dx: -48, h: 24 })
    .waves(3, 96, 18).flat(128).mark('cp').flat(96);
  // (the lap has long runs of whole rail: the house throws its furniture onto them, game.js furnLaunch)
  t.mark('boss', { lap: 224 + 160 + 192 + 44 + 192 + 160 + 160 + 44 + 160 });
  for (let i = 0; i < 6; i++) t.flat(224).dip(160, 24).flat(192).gap(44).flat(192).hill(160, 26).flat(160).gap(44).flat(160);
  t.flat(320).mark('goal').flat(560);
  const o = t.done();
  o.waves = [
    [450, 'sheet', 50], [650, 'peek', 80], [850, 'pop', 60, { n: 5 }], [1100, 'balloon', 0],
    [1650, 'sheet', 60], [1800, 'imp', 0], [2050, 'pop', 40, { n: 5 }], [2250, 'peek', 60], [2420, 'balloon', 0],
    [2700, 'peek', 50], [2800, 'imp', 0], [2960, 'sheet', 100], [3080, 'pop', 70, { n: 4 }],
  ];
  o.boss = 'manor';
  return o;
}

// resolve the marks into things in the world
// the cart's path over the gap that ends at an 'arc' mark's x: ride its broken rail at cruise, find the frames to take off
// from (A held) that land beyond, jump on the middle one and keep the flight's points
function jumpPath(L, m, v, dash) {   // (dash: a BIG JUMP, made at full speed with → held)
  const r = L.rails.find(q => Math.abs(q.x1 - (m.x - m.w)) < 1.5 && !Ph.nexts(L, q).length); if (!r) return null;
  const x0 = Math.max(r.x0, r.x1 - 140), start = () => ({ x: x0, y: Ph.yAt(r, x0), vx: v, vy: 0, rail: L.rails.indexOf(r), coy: 0, buf: 0, jumping: false, air: 0, tick: 0 });
  const c0 = L.cruise; L.cruise = v;
  const I = o => Object.assign({ r: !!dash }, o), fly = (k, keep) => { const C = start(), pts = []; for (let i = 0; i < k; i++) { Ph.step(C, I({}), L); if (C.rail < 0) return null; }
    Ph.step(C, I({ jp: true, jh: true }), L); if (C.rail >= 0) return null;
    for (let i = 0; i < 240; i++) { if (keep) pts.push([C.x, C.y]); Ph.step(C, I({ jh: true }), L); if (C.y > L.H + 40) return null; if (C.rail >= 0) return C.x > m.x ? pts : null; } return null; };
  const ok = []; for (let k = 0; k < 120; k++) { if (fly(k, false)) ok.push(k); else if (ok.length) break; }
  const out = ok.length ? fly(ok[ok.length >> 1], true) : null; L.cruise = c0; return out;
}
const ARC_V = [1.6, 1.76, 1.92, 1.45], ARC_VF = [2.4, 2.64, 2.88, 2.4], PATHS = {};   // (the paths are kept: a stage is built again after every miss)   // K.CRUISE × roundScale (1, 1.1, 1.2) and EASY's cruise (setSpeeds); ARC_VF: K.FAST at the same scales, for the BIG JUMPs
function pathY(pts, x) { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x && pts[i - 1][0] <= x) { const a = pts[i - 1], b = pts[i], t = (x - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return null; }
function finish(o, def) {
  const L = Object.assign(o, def); L.join = Ph.K.JOIN; L.H = L.H || 212;
  L.items = []; L.cps = []; L.signs = []; L.gaps = [];
  // the rail height under x: the highest (top) or lowest (bot); with rt, only the rails of that route (a mark made inside a
  // fork is placed over its own side, not over the other one: 2026-12-16)
  const onRt = (r, rt) => rt == null || rt === (r.rt || '') || rt.startsWith((r.rt || '') + '/');
  const top = (x, rt) => { let best = null; for (const r of L.rails) if (x >= r.x0 && x < r.x1 && onRt(r, rt)) { const y = Ph.yAt(r, x); if (best == null || y < best) best = y; } return best; };
  const bot = (x, rt) => { let best = null; for (const r of L.rails) if (x >= r.x0 && x < r.x1 && onRt(r, rt)) { const y = Ph.yAt(r, x); if (best == null || y > best) best = y; } return best; };
  for (const m of L.marks) {
    const x0 = m.x + (m.dx || 0);
    if (m.k === 'tk') for (let i = 0; i < m.n; i++) { const x = x0 + i * m.sp, y = (m.route === 'down' ? bot : top)(x, m.rt || ''); if (y != null) L.items.push({ k: 'tk', x, y: y - m.h, rt: m.rt }); }
    else if (m.k === 'arc') { const paths = (m.big ? ARC_VF : ARC_V).map(v => { const key = [L.name, L.rails.length, L.x1 || 0, m.x, m.w, m.rt, v, !!m.big].join('|'); return key in PATHS ? PATHS[key] : (PATHS[key] = jumpPath(L, m, v, m.big)); }); for (let i = 0; i < m.n; i++) { const f = (i + 0.5) / m.n, x = x0 - 4 + f * (m.w + 8), base = (top(x0 - 1, m.rt || '') || m.y); let y = base - 12 - Math.sin(Math.PI * f) * m.h;
      // kept within reach of the jump that clears this gap (cruise speed, A held, taken off in the middle of the window), so
      // that jump takes the whole arc: ALL TICKETS must be possible on every stage (こあ 2026-12-16)
      // (every speed the ride can have here: cruise on the 1st, 2nd and 3rd loop and on EASY; where they disagree, cruise's)
      let lo = -1e9, hi = 1e9, c = null; paths.forEach((path, j) => { const py = path && (pathY(path, x) ?? (x > path[path.length - 1][0] ? top(x, m.rt || '') : null)); if (py == null) return; if (!j) c = py; lo = Math.max(lo, py - 26); hi = Math.min(hi, py - 6); });
      if (lo <= hi) y = Math.min(Math.max(y, lo), hi); else if (c != null) y = Math.min(Math.max(y, c - 26), c - 6);
      L.items.push({ k: 'tk', x, y, rt: m.rt }); } }
    else if (m.k === 'bat' || m.k === 'candy' || m.k === 'apple') { const y = top(x0, m.rt || ''); L.items.push({ k: m.k, x: x0, y: (y != null ? y : m.y) - m.h }); }
    else if (m.k === 'cp') L.cps.push(m.x);
    else if (m.k === 'tup') (L.tups = L.tups || []).push({ x: m.x, y: m.y });
    else if (m.k === 'goal') L.goal = m.x;
    else if (m.k === 'sign') L.signs.push({ x: m.x, y: m.y });
    else if (m.k === 'gap') L.gaps.push({ x: m.x, w: m.w, big: !!m.big });
    else if (m.k === 'dash') { const y = top(m.x, m.rt || ''); if (y != null) (L.dashes = L.dashes || []).push({ x: m.x, y }); }
    else if (m.k === 'boss') { L.bossX = m.x; L.lap = m.lap; }
  }
  L.x1 = Math.max(...L.rails.map(r => r.x1));
  // the most tickets one ride can take (game.js ALL TICKETS): every ticket on the main line, and at each fork the side
  // with more (nested forks the same way). A miss that sends the cart back over a fork can take the other side too.
  const tkOn = {}; for (const it of L.items) if (it.k === 'tk') tkOn[it.rt || ''] = (tkOn[it.rt || ''] || 0) + 1;
  const best = rt => { let n = tkOn[rt] || 0; (L.forks || []).forEach((p, id) => { if (p === rt) n += Math.max(best(rt + '/' + id + 'a'), best(rt + '/' + id + 'b')); }); return n; };
  L.tkMax = best('');
  // the stage's ghosts, numbered in wave order for the ★ count (game.js GTIERS): gi0[w] is wave w's first ghost; a
  // Bolton with no rail under its spot never appears, so it is left out
  L.gi0 = []; let n = 0;
  for (const w of L.waves || []) {
    const c = w[1] === 'pop' ? ((w[3] && w[3].n) || 4) : w[1] === 'imp' ? (top(w[0] + 40) != null ? 1 : 0) : ['bal', 'cog', 'shell', 'hand'].includes(w[1]) ? 0 : 1;   // (hazards are not ghosts)
    L.gi0.push(c ? n : null); n += c;
  }
  L.total = n;
  return L;
}
// par: the stage's par time in seconds for the time bonus (about cruise speed all the way; full speed is ~2/3 of it)
const DEFS = [
  { make: c1, name: 'MOONLIT MIDWAY', theme: 'midway', music: 'st1', par: 60 },
  { make: c2, name: 'HALL OF MIRRORS', theme: 'mirror', music: 'st2', par: 60 },
  { make: c3, name: 'BIG TOP', theme: 'circus', music: 'st3', par: 60 },
  { make: c4, name: 'TUNNEL OF TERROR', theme: 'tunnel', music: 'st4', par: 55 },
  { make: c5, name: 'HAUNTED MANOR', theme: 'manor', music: 'st5', par: 80 },
];
// ---- the sixteen stages (こあ 2026-12-15「16面くらいの構成で」): four floors of MOONLIGHT MANOR, four stages each, the
// fourth one a boss, with the manor map between stages (ST.MAP16). The game plays these; DEFS above is the first
// five-stage run, kept as the list the sixteen were built from.
// nw: the new face the stage brings, shown on a NEW! plate under the stage card the first time in (game.js NWF)
const DEFS16 = [
  { make: c1, name: 'MOONLIT MIDWAY', theme: 'midway', music: 'st1', par: 60, q: 'ALL ABOARD! CATCH THEM ALL!' },
  { make: c6, name: 'CAROUSEL CIRCLE', theme: 'carousel', music: 'st1', par: 65, q: 'ROUND AND ROUND THEY GO!' },
  { make: c2, name: 'HALL OF MIRRORS', theme: 'mirror', music: 'st2', par: 60, q: 'NOTHING IS WHAT IT SEEMS...' },
  { make: c3, name: 'BIG TOP', theme: 'circus', music: 'st3', par: 66, q: 'THE SHOW MUST GO ON!' },
  { make: c7, name: 'SWAN LAKE', theme: 'lake', music: 'st2', par: 60, q: 'SOMETHING STIRS IN THE WATER...', nw: 'splash' },
  { make: c4, name: 'TUNNEL OF TERROR', theme: 'tunnel', music: 'st4', par: 55, q: 'KEEP THE LIGHT ON!' },
  { make: c8, name: 'CLOCKWORK HALL', theme: 'clock', music: 'st4', par: 65, q: 'EVERY SECOND COUNTS!', nw: 'cog' },
  { make: c9, name: 'THE BELFRY', theme: 'belfry', music: 'st3', par: 80, q: 'THE CLOCK STRIKES MIDNIGHT!' },
  { make: c10, name: 'FERRIS WHEEL', theme: 'ferris', music: 'st1', par: 70, q: 'HOLD ON TIGHT UP HERE!' },
  { make: c11, name: 'STAR COASTER', theme: 'stars', music: 'st2', par: 65, q: 'RIDE AMONG THE STARS!', nw: 'comet' },
  { make: c12, name: 'FIREWORK PIER', theme: 'pier', music: 'st1', par: 65, q: 'WHAT A NIGHT FOR FIREWORKS!', nw: 'shell' },
  { make: c13, name: 'STORM CLOUDS', theme: 'storm', music: 'st4', par: 80, q: 'HERE COMES THE STORM!' },
  { make: c14, name: 'THE GRAVEYARD', theme: 'grave', music: 'st2', par: 70, q: 'REST IN PEACE? NOT TONIGHT!', nw: 'hand' },
  { make: c15, name: 'MANOR HALLS', theme: 'halls', music: 'st5', par: 62, q: 'THEY ARE WATCHING YOU...', nw: 'frame' },
  { make: c16, name: 'THE ATTIC', theme: 'attic', music: 'st4', par: 55, q: 'WHAT WAS THAT NOISE UPSTAIRS?', nw: 'spider' },
  { make: c5, name: 'HAUNTED MANOR', theme: 'manor', music: 'st5', par: 88, q: 'THE MANOR IS AWAKE!' },
];
const MAP16 = { boss: [3, 7, 11, 15] };
DEFS.splice(0, DEFS.length, ...DEFS16);
function build(i) { const d = DEFS[i]; return finish(d.make(), { name: d.name, theme: d.theme, music: d.music, n: i }); }

/* ---------------- the tutorial: ten short lessons on real track (claude/bitbox-ghost-spec.md §12) ----------------
   goal: 'goal' reach the station · 'catch' catch n ghosts · 'chain' catch n in one beam · 'bat' pick up a battery ·
   'up' take the upper track at the fork (the 'tup' mark on it) · the lesson starts again on a miss, or at the station
   when its goal was not met. bat: the battery it starts with. */
const flatRun = (t, n, w) => { for (let i = 0; i < n; i++) t.flat(w); return t; };
const TUT = [
  { key: 'gTut1', goal: 'goal', make() { const t = new Track(-240, 150); t.flat(520).mark('tk', { n: 5, sp: 14, h: 20, dx: -120 }).hill(176, 30).flat(96).mark('tk', { n: 5, sp: 14, h: 20, dx: -80 }).dip(176, 30).flat(96).hill(208, 40).flat(160).mark('goal').flat(560); const o = t.done(); o.waves = []; return o; } },
  { key: 'gTut2', goal: 'goal', make() { const t = new Track(-240, 150); t.flat(520).gap(32).mark('arc', { n: 4, w: 32, h: 30 }).flat(176).gap(40).mark('arc', { n: 4, w: 40, h: 34 }).flat(176).hill(144, 24).flat(64).gap(44).mark('arc', { n: 5, w: 44, h: 38 }).flat(96).gap(40).flat(64).gap(40).flat(176).mark('goal').flat(560); const o = t.done(); o.waves = []; return o; } },
  { key: 'gTut3', goal: 'catch', n: 3, make() { const t = new Track(-240, 150); flatRun(t, 12, 200).mark('goal').flat(560); const o = t.done(); o.waves = [[300, 'sheet', 108], [620, 'sheet', 112], [940, 'sheet', 104], [1260, 'sheet', 110], [1580, 'sheet', 106], [1900, 'sheet', 112]]; return o; } },
  { key: 'gTut4', goal: 'catch', n: 3, make() { const t = new Track(-240, 150); flatRun(t, 12, 200).mark('goal').flat(560); const o = t.done(); o.waves = [[300, 'sheet', 62], [600, 'sheet', 168], [900, 'sheet', 58], [1200, 'sheet', 170], [1500, 'sheet', 64], [1800, 'sheet', 166], [2100, 'sheet', 60]]; return o; } },
  { key: 'gTut5', goal: 'chain', n: 3, make() { const t = new Track(-240, 150); flatRun(t, 14, 200).mark('goal').flat(560); const o = t.done(); o.waves = [[300, 'pop', 108, { n: 4 }], [800, 'pop', 104, { n: 4 }], [1300, 'pop', 110, { n: 5 }], [1800, 'pop', 106, { n: 5 }], [2300, 'pop', 108, { n: 5 }]]; return o; } },
  { key: 'gTut6', goal: 'bat', bat: 12, make() { const t = new Track(-240, 150); t.flat(560).mark('bat', { dx: -40, h: 24 }).flat(400).mark('bat', { dx: -40, h: 24 }).hill(176, 30).mark('bat', { dx: -88, h: 56 }).flat(400).mark('bat', { dx: -40, h: 24 }).flat(240).mark('goal').flat(560); const o = t.done(); o.waves = [[260, 'sheet', 108], [700, 'sheet', 104]]; return o; } },
  { key: 'gTut7', goal: 'up', make() { const t = new Track(-240, 170); t.flat(480).mark('sign').flat(64)
      .fork(a => a.flat(96).dip(160, 24).flat(96).flat(128),
            b => b.ramp(112, -80).flat(64).mark('tup').mark('tk', { n: 6, sp: 14, h: 20, dx: -40 }).flat(144).ramp(112, 80).flat(48))
      .flat(96).mark('sign').flat(64)
      .fork(a => a.flat(96).dip(160, 24).flat(96).flat(128),
            b => b.ramp(112, -80).flat(64).mark('tup').mark('tk', { n: 6, sp: 14, h: 20, dx: -40 }).flat(144).ramp(112, 80).flat(48))
      .flat(160).mark('goal').flat(560); const o = t.done(); o.H = 240; o.waves = []; return o; } },
  { key: 'gTut8', goal: 'catch', n: 1, kind: 'peek', make() { const t = new Track(-240, 150); flatRun(t, 12, 200).mark('goal').flat(560); const o = t.done(); o.waves = [[300, 'peek', 104], [800, 'peek', 112], [1300, 'peek', 100], [1800, 'peek', 108]]; return o; } },
  { key: 'gTut9', goal: 'goal', make() { const t = new Track(-240, 150); t.flat(960).hill(176, 28).flat(400).mark('goal').flat(560); const o = t.done(); o.waves = [[280, 'imp', 0], [600, 'imp', 0], [920, 'imp', 0], [1240, 'imp', 0]]; return o; } },
  { key: 'gTut10', goal: 'goal', make() { const t = new Track(-240, 150); t.flat(480).mark('tk', { n: 5, sp: 14, h: 20, dx: -100 }).gap(36).mark('arc', { n: 4, w: 36, h: 30 }).flat(160).hill(176, 32).mark('bat', { dx: -88, h: 60 }).flat(128).gap(44).mark('arc', { n: 5, w: 44, h: 36 }).flat(144).dip(160, 28).flat(240).mark('goal').flat(560); const o = t.done();
      o.waves = [[300, 'sheet', 104], [560, 'pop', 108, { n: 4 }], [900, 'sheet', 62], [1120, 'imp', 0], [1400, 'sheet', 110], [1500, 'peek', 100]]; return o; } },
];
/* ---------------- the bonus stage between rounds: GHOST PARADE ----------------
   The ghosts ride with Lumi now: they float by in formations, nothing can hurt the cart and there are no gaps. The light
   is the limit: the battery drains faster than in a stage and only catches refill it, so the parade ends early when it
   runs dry. Catch every one for PERFECT. Formations: a row (one beam catches it all), a column (sweep ↑↓), a popcorn
   flock, balloons dropping in. */
function bonus() {
  const t = new Track(-240, 150); t.flat(400);
  for (let i = 0; i < 6; i++) t.waves(2, 160, 14).flat(96);
  t.flat(240).mark('goal').flat(560);
  const o = t.done(), w = [];
  const F = [
    x => [[x, 'sheet', 108, { fix: 1 }], [x + 22, 'sheet', 108, { fix: 1 }], [x + 44, 'sheet', 108, { fix: 1 }]],
    x => [[x, 'sheet', 60, { fix: 1 }], [x, 'sheet', 104, { fix: 1, dx: 4 }], [x, 'sheet', 160, { fix: 1, dx: 8 }]],
    x => [[x, 'pop', 96, { n: 5 }]],
    x => [[x, 'balloon', 0, { dx: -20 }], [x + 90, 'balloon', 0, { dx: 30 }]],
    x => [[x, 'sheet', 70, { fix: 1 }], [x + 26, 'sheet', 88, { fix: 1 }], [x + 52, 'sheet', 106, { fix: 1 }], [x + 78, 'sheet', 124, { fix: 1 }]],
    x => [[x, 'pop', 70, { n: 4 }], [x + 120, 'pop', 130, { n: 4 }]],
  ];
  for (let i = 0; i < 12; i++) w.push(...F[i % F.length](260 + i * 230));
  o.waves = w.sort((a, b) => a[0] - b[0]);
  return o;
}
function buildBonus() { return finish(bonus(), { name: 'GHOST PARADE', theme: 'midway', music: 'ending', n: 0, bonus: 1 }); }
function buildTut(i) { const d = TUT[i]; return finish(d.make(), { name: 'TUTORIAL', theme: 'midway', music: 'st1', n: 0, tut: d }); }
// the cart's speeds by loop (こあ 2026-12-15「2周目以降の難易度上昇感がよくわからない、スピードが早くなるとか」): cruise,
// full speed and brake all ×1.1 on the 2nd loop, ×1.2 from the 3rd. tools/bitbox-ghost-reach.js drives every loop's speed.
function roundScale(round) { return round >= 3 ? 1.2 : round === 2 ? 1.1 : 1; }
function setSpeeds(L, round, easy) { const K = root.GhostPhys.K, s = easy ? 1 : roundScale(round); L.cruise = (easy ? 1.45 : K.CRUISE) * s; L.fast = K.FAST * s; L.slow = K.SLOW * s; return L; }
root.GhostStages = { DEFS, DEFS16, MAP16, build, count: DEFS.length, TUT, buildTut, buildBonus, roundScale, setSpeeds };
})(typeof window !== 'undefined' ? window : globalThis);
