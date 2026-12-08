// Flick Links — the holes: generated from a theme, a target par and a seed, then valued (value iteration with the engine's own
// physics) so the AI can play them and each hole gets its par from how many strokes good play takes.
//   node golf/tools/gen_holes.js [--only=hills] [--threads=8]   → golf/holes.js (window.GolfHoles)
// Holes are rejected (and the next seed tried) when the tee's value is out of reach of the target par or the hole is unplayable.
'use strict';
const path = require('path'), fs = require('fs');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const E = require('../engine.js');
const { S, FLAT, H } = E;

/* ---------- the courses ---------- */
// (2026-12-08 ユーザー：全体的にもう少し強めに、リンクスの最大はそのまま — every range below went through 70·(m/70)^0.7: 5→11, 10→18, 20→29, 30→39, 50→55, 70→70)
// (同日 ユーザー：一個大きくてもいい — リンクス 3〜8、キャニオン 2〜7、シティ・火山 1〜5; the other outdoor lands one level more at the top)
// (2026-12-08: no course is left without wind — after generating, run golf/tools/wind_patch.js, which fills in the holes whose wind came out under the floor: a draught indoors, a current on the sea floor)
// pars: the 9 holes' target pars; len: tee→green distance (cm) per par; g: gravity; wind: [min, max] (cm/s²)
const COURSES = [
  { id: 'hills', pars: [4, 3, 4, 5, 4, 3, 4, 3, 5], g: 1, wind: [20, 50], seed: 101 },
  { id: 'links', pars: [4, 4, 3, 5, 4, 3, 4, 5, 4], g: 1, wind: [30, 80], seed: 202 },
  { id: 'canyon', pars: [4, 3, 5, 4, 3, 4, 5, 3, 4], g: 1, wind: [20, 70], seed: 303 },
  { id: 'city', pars: [4, 3, 4, 4, 5, 3, 4, 3, 5], g: 1, wind: [10, 50], seed: 404 },
  { id: 'factory', pars: [3, 4, 4, 3, 5, 4, 3, 4, 5], g: 1, wind: [0, 0], seed: 505 },
  { id: 'moon', pars: [4, 3, 5, 4, 3, 5, 4, 3, 4], g: .6, wind: [0, 0], seed: 606 },
  // (2026-12-04 コース拡充: 18 courses, each its own play) the snow field, the volcano, the jungle
  { id: 'snow', pars: [4, 3, 4, 5, 3, 4, 4, 3, 5], g: 1, wind: [20, 50], seed: 707 },
  { id: 'volcano', pars: [4, 4, 3, 5, 4, 3, 5, 4, 3], g: 1, wind: [10, 50], seed: 808 },
  { id: 'jungle', pars: [3, 4, 5, 4, 3, 4, 5, 3, 4], g: 1, wind: [10, 30], seed: 909 },
  // (第2弾) the haunted manor, the reef (under the sea: water's drag on every flight, a lighter fall), the sky islands, the toy box
  { id: 'haunt', pars: [4, 3, 4, 5, 3, 4, 3, 5, 4], g: 1, wind: [10, 30], seed: 1010 },
  { id: 'reef', pars: [3, 4, 4, 5, 3, 4, 5, 3, 4], g: .7, drag: .9, wind: [20, 40], seed: 1111 },
  { id: 'sky', pars: [4, 4, 3, 5, 4, 3, 4, 5, 3], g: 1, wind: [20, 60], seed: 1212 },
  { id: 'toy', pars: [3, 4, 3, 4, 5, 3, 4, 4, 5], g: 1, wind: [0, 0], seed: 1313 },
  // (2026-12-05 第3弾：全18コースへ) the land of sweets
  { id: 'candy', pars: [3, 4, 4, 5, 3, 4, 3, 5, 4], g: 1, wind: [10, 30], seed: 1414 },
  { id: 'galaxy', pars: [4, 3, 5, 4, 3, 4, 5, 3, 4], g: .5, wind: [0, 0], seed: 1515 },
  { id: 'clock', pars: [4, 3, 4, 5, 3, 4, 4, 3, 5], g: 1, wind: [0, 0], seed: 1616 },
  { id: 'crystal', pars: [3, 4, 5, 4, 3, 4, 4, 5, 3], g: 1, wind: [0, 0], seed: 1717 },
  { id: 'giant', pars: [4, 3, 4, 5, 3, 4, 5, 3, 4], g: 1, wind: [0, 0], seed: 1818 },
];
const LEN = { 3: [60, 86], 4: [145, 175], 5: [228, 262] };

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const key = (q, r) => q + ',' + r;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function generate(th, par, seed, g) {
  const R = rng(seed), rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
  const gk = 1 / Math.sqrt(g);   // low gravity: longer holes
  const L = rr(LEN[par][0], LEN[par][1]) * (th === 'reef' ? .9 : g < 1 ? 1.45 : 1);   // (the reef: water's drag shortens every flight)
  // the centre line: a dogleg one way or an S; the corridor's half width along it
  const dog = (R() < .5 ? -1 : 1) * rr(par === 3 ? 0 : 10, par === 3 ? 16 : 34), d0 = rr(.25, .5), d1 = d0 + rr(.15, .35);
  const s2 = par === 5 && R() < .5 ? -dog * rr(.6, 1.1) : 0;
  const xc = t => dog * smooth(d0, d1, t) + s2 * smooth(.7, .92, t);
  const wBase = th === 'city' || th === 'factory' ? rr(12, 17) : rr(15, 22);
  const wd = t => t < .08 ? 9 : wBase * (1 + .25 * Math.sin(t * 9 + seed)) + (t > .85 ? 4 : 0);
  const tiles = new Map();
  for (let q = -14; q <= 14; q++) for (let r = -40; r <= 12; r++) {
    const [x, y] = E.center(q, r), t = -y / L;
    if (t < -.06 || t > 1.08) continue;
    const d = Math.abs(x - xc(Math.max(0, Math.min(1, t))));
    if (d <= wd(Math.max(0, Math.min(1, t))) + rr(-2, 3)) tiles.set(key(q, r), { q, r, x, y, c: 'F', lv: 0, dir: -1, ex: null, d, t });
  }
  if (tiles.size < 8) return null;
  const near = (x, y) => { let b = null, bd = 1e9; tiles.forEach(o => { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } }); return b; };
  const tee = near(0, 0);
  // nothing behind the tee
  tiles.forEach((o, k) => { if (o.y > tee.y + FLAT * .4 && o !== tee) tiles.delete(k); });
  const gc = near(xc(1), -L);
  const nbs = o => E.NB.map(([dq, dr]) => tiles.get(key(o.q + dq, o.r + dr))).filter(Boolean);
  // the green: the centre tile and a few neighbours (more on long holes)
  const green = new Set([gc]); const gn = nbs(gc).sort(() => R() - .5).slice(0, par === 3 ? 2 + (R() * 2 | 0) : 3 + (R() * 3 | 0)); gn.forEach(o => green.add(o));
  // the ring round the corridor
  const ring = new Map();
  tiles.forEach(o => E.NB.forEach(([dq, dr]) => { const k = key(o.q + dq, o.r + dr); if (!tiles.has(k) && !ring.has(k)) { const [x, y] = E.center(o.q + dq, o.r + dr); if (y < tee.y + FLAT * .5 && y > gc.y - FLAT * 2.2) ring.set(k, { q: o.q + dq, r: o.r + dr, x, y, c: 'X', lv: 0, dir: -1, ex: null, t: -y / L, ring: 1 }); } }));
  // surfaces of the corridor
  const T = new Map([...tiles, ...ring]);
  const core = [...tiles.values()], free = () => core.filter(o => o !== tee && !green.has(o) && o.c !== 'T');
  core.forEach(o => { o.c = o.d <= wd(Math.max(0, Math.min(1, o.t))) * .62 ? 'F' : 'R'; });
  tee.c = 'T'; green.forEach(o => { o.c = 'G'; });
  const teeN = new Set(nbs(tee));
  const notNear = o => !teeN.has(o) && o !== tee && !green.has(o);
  const greenAdj = o => !green.has(o) && nbs(o).some(n => green.has(n));
  // the cup: on the green, off the middle of a tile, away from the edge of the green
  const gl = [...green].sort((a, b) => nbs(b).filter(n => green.has(n)).length - nbs(a).filter(n => green.has(n)).length);
  const ct = R() < .6 ? gl[0] : pick(gl.slice(0, 3));
  const ca = R() * 6.283, cr = rr(0, S * .45);
  const cup = [ct.x + Math.cos(ca) * cr, ct.y + Math.sin(ca) * cr];
  let wind = [0, 0];

  /* ---------- the theme ---------- */
  const setRing = c => ring.forEach(o => { o.c = c; });
  const band = (t0, t1) => core.filter(o => o.t >= t0 && o.t <= t1 && notNear(o));
  const ramps = [];
  // a level step up at progress t0: everything past it one level higher; one ramp (two on wide corridors) on the centre line
  function stepUp(t0, k) {
    const up = o => o.t > t0;
    [...tiles.values(), ...ring.values()].forEach(o => { if (up(o)) o.lv += k || 1; });
    const below = core.filter(o => !up(o) && o.c !== 'G' && o.c !== 'T' && tiles.get(key(o.q, o.r - 1)) && up(tiles.get(key(o.q, o.r - 1))));
    below.sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
    const n = below.length > 3 && R() < .5 ? 2 : 1;
    below.slice(0, n).forEach(o => { if ((k || 1) === 1) { o.dir = 2; o.ex = { u: 1 }; ramps.push(o); if (o.c === 'R' || o.c === 'X') o.c = 'F'; } });
  }
  function stepDown(t0) { [...tiles.values(), ...ring.values()].forEach(o => { if (o.t > t0) o.lv = Math.max(0, o.lv - 1); }); }
  const arrows = (c, p) => core.forEach(o => { if (o.c === c && !o.ex && R() < p) { o.dir = R() * 6 | 0; o.ex = { a: 1 }; } });
  const sprinkle = (list, n, c) => list.sort(() => R() - .5).slice(0, n).forEach(o => { if (!o.ex) { o.c = c; o.dir = -1; } });
  const W = (a, b) => { const m = rr(a, b), an = R() * 6.283; wind = [Math.round(Math.cos(an) * m), Math.round(Math.sin(an) * m)]; };

  if (th === 'hills') {
    ring.forEach(o => { o.c = R() < .78 ? 'X' : 'R'; });
    if (par >= 4 && R() < .7) stepUp(rr(.35, .7));
    else if (R() < .5) stepUp(rr(.75, .9));
    if (R() < .55) { const b = band(rr(.3, .55), 1).filter(o => o.t < .8); const t0 = b.length ? b[0].t : .4; band(t0, t0 + .06).forEach(o => { if (!o.ex) o.c = 'W'; }); }
    else if (R() < .6) sprinkle(core.filter(o => o.c === 'R' && notNear(o)), 2, 'W');
    sprinkle(core.filter(greenAdj), 1 + (R() * 2 | 0), 'B');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && o.t > .35 && o.t < .8), R() * 2 | 0, 'B');
    if (R() < .35) sprinkle(core.filter(o => o.c === 'R' && notNear(o)), 1, 'V');
    sprinkle(core.filter(o => o.c === 'R' && notNear(o)), R() * 2 | 0, 'X');
    arrows('G', .55); arrows('F', .1);
    W(0, 26);
  } else if (th === 'links') {
    // the sea along one side, dunes (fescue, one level up) on the other, pot bunkers, wind
    const side = R() < .5 ? -1 : 1;
    ring.forEach(o => { const s = Math.sign(o.x - xc(Math.max(0, Math.min(1, o.t)))); if (s === side) o.c = 'W'; else { o.c = 'N'; o.lv += 1; } });
    core.forEach(o => { if (o.c === 'R') o.c = 'N'; });
    sprinkle(core.filter(o => (o.c === 'F' || o.c === 'N') && notNear(o) && o.t > .25), 2 + (R() * 3 | 0), 'B');
    sprinkle(core.filter(greenAdj), 1 + (R() * 2 | 0), 'B');
    if (R() < .5) stepUp(rr(.5, .8));
    arrows('G', .65); arrows('F', .18);
    W(30, 70);
  } else if (th === 'canyon') {
    // mesas: levels up and down with ramps, chasms, rock, a few cacti; walls of rock round it
    ring.forEach(o => { o.c = 'Y'; o.lv += 2; });
    core.forEach(o => { if (o.c === 'R') o.c = R() < .5 ? 'Y' : 'R'; });
    stepUp(rr(.2, .4)); if (par >= 4) stepUp(rr(.55, .75)); if (R() < .4 && par === 5) stepDown(rr(.85, .95));
    sprinkle(core.filter(o => o.c !== 'F' && notNear(o) && !o.ex), 1 + (R() * 3 | 0), 'V');
    sprinkle(core.filter(o => (o.c === 'R' || o.c === 'Y') && notNear(o) && !o.ex), R() * 2 | 0, 'X');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    arrows('G', .5);
    W(10, 40);
  } else if (th === 'city') {
    // roads down the middle, sidewalks, buildings lining the street, a park round the green on a raised plaza
    ring.forEach(o => { o.c = 'H'; });
    core.forEach(o => { o.c = o.d <= wd(Math.max(0, Math.min(1, o.t))) * .45 ? 'A' : 'S'; });
    tee.c = 'T'; green.forEach(o => { o.c = 'G'; });
    core.forEach(o => { if (o.t > .82 && !green.has(o) && o.c === 'S') o.c = 'F'; });
    sprinkle(core.filter(o => o.c === 'S' && notNear(o) && o.t > .2 && o.t < .8), 1 + (R() * 2 | 0), 'F');
    if (R() < .5) sprinkle(core.filter(o => o.c === 'S' && notNear(o) && o.t > .3), 1, 'W');   // a fountain
    sprinkle(core.filter(o => o.c === 'S' && notNear(o) && o.t > .2 && o.t < .85), 1 + (R() * 2 | 0), 'H');   // a kiosk / a block in the way
    if (R() < .7) stepUp(rr(.6, .85));
    if (R() < .4) sprinkle(core.filter(greenAdj), 1, 'B');
    arrows('G', .45);
    W(0, 18);
  } else if (th === 'factory') {
    // a metal floor, conveyors, bumpers, acid, a pair of warp pipes; machines (walls) round it
    ring.forEach(o => { o.c = 'H'; });
    core.forEach(o => { o.c = 'M'; });
    tee.c = 'T'; green.forEach(o => { o.c = 'G'; });
    // conveyors: a run up or down the centre line
    const run = core.filter(o => notNear(o) && o.t > rr(.15, .35) && o.t < rr(.55, .8) && Math.abs(o.x - xc(o.t)) < 7);
    const cd = R() < .55 ? 2 : R() < .5 ? 5 : (R() < .5 ? 1 : 3);
    run.forEach(o => { o.c = 'C'; o.dir = cd; });
    sprinkle(core.filter(o => o.c === 'M' && notNear(o)), 1 + (R() * 3 | 0), 'K');
    sprinkle(core.filter(o => o.c === 'M' && notNear(o) && o.t > .3), 1 + (R() * 2 | 0), 'L');
    if (par >= 4 && R() < .6) {
      const a = core.filter(o => o.c === 'M' && notNear(o) && o.t > .1 && o.t < .45), b = core.filter(o => o.c === 'M' && notNear(o) && o.t > .55 && o.t < .85);
      if (a.length && b.length) { const A = pick(a), B = pick(b); A.c = B.c = 'P'; A.ex = { w: 1 }; B.ex = { w: 1 }; A.dir = 2; B.dir = 2; }
    }
    if (R() < .4) stepUp(rr(.6, .85));
    W(0, 0);
  } else if (th === 'moon') {
    // regolith, craters, domes and chasms, low gravity
    ring.forEach(o => { o.c = R() < .5 ? 'V' : 'E'; });
    core.forEach(o => { o.c = o.c === 'F' ? 'D' : 'N'; });
    tee.c = 'T'; green.forEach(o => { o.c = 'G'; });
    sprinkle(core.filter(o => notNear(o) && !o.ex && o.c !== 'G'), 2 + (R() * 3 | 0), 'O');
    sprinkle(core.filter(o => o.c === 'N' && notNear(o)), 1 + (R() * 2 | 0), 'V');
    sprinkle(core.filter(o => o.c === 'N' && notNear(o) && o.t > .25), R() * 2 | 0, 'E');
    if (R() < .5) stepUp(rr(.4, .8));
    arrows('G', .4);
    W(0, 0);
  }
  else if (th === 'snow') {
    // groomed fairways through deep snow; frozen ponds of ice that run a ball on and on; pines on snowbanks round it
    ring.forEach(o => { o.c = R() < .6 ? 'X' : 'Z'; o.lv += 1; });
    core.forEach(o => { if (o.c === 'R') o.c = 'Z'; });
    // a frozen pond across the way (sometimes two), ice patches on the fairway
    const n = par >= 4 ? 1 + (R() < .5 ? 1 : 0) : 1;
    for (let k = 0; k < n; k++) { const t0 = rr(.25, .7); band(t0, t0 + rr(10, 20) / L).forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'I'; }); }
    sprinkle(core.filter(o => o.c === 'F' && notNear(o)), 1 + (R() * 3 | 0), 'I');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'Z');
    if (R() < .35) sprinkle(core.filter(o => o.c === 'Z' && notNear(o)), 1, 'W');
    if (par >= 4 && R() < .6) stepUp(rr(.4, .75));
    arrows('G', .5);
    W(8, 30);
  } else if (th === 'volcano') {
    // black ash and rock; rivers of lava across the way, geysers before them that throw a rolling ball over; walls of rock round it
    ring.forEach(o => { o.c = R() < .4 ? 'Q' : 'Y'; if (o.c === 'Y') o.lv += 1 + (R() < .3 ? 1 : 0); });
    core.forEach(o => { if (o.c === 'R') o.c = 'Y'; });
    const nr = par === 3 ? 1 : par === 4 ? 1 + (R() < .5 ? 1 : 0) : 2;
    for (let k = 0; k < nr; k++) {
      const t0 = nr === 1 ? rr(.35, .6) : k ? rr(.6, .75) : rr(.25, .4), lava = band(t0, t0 + 11 / L);
      lava.forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'Q'; });
      // a geyser on the centre line just before the lava, its jet along the hole (dir 2: up the board)
      const pre = core.filter(o => o.t > t0 - 26 / L && o.t < t0 - 4 / L && notNear(o) && !o.ex && o.c !== 'Q').sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
      if (pre[0]) { pre[0].c = 'J'; pre[0].dir = 2; pre[0].ex = { j: 1 }; }
    }
    sprinkle(core.filter(o => o.c === 'Y' && notNear(o)), R() * 2 | 0, 'V');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    if (par >= 4 && R() < .5) stepUp(rr(.7, .85));
    arrows('G', .45);
    W(0, 20);
  } else if (th === 'jungle') {
    // a river of rapids across the hole that carries the ball sideways (to a pool or on down), dense jungle round it, vines (woods) in the rough
    const side = R() < .5 ? 0 : 3;   // (flow to +x or -x: DIRV 0 / 3)
    ring.forEach(o => { o.c = R() < .8 ? 'X' : 'R'; });
    core.forEach(o => { if (o.c === 'R' && R() < .35) o.c = 'X'; });
    const nr = par === 3 ? 1 : par === 4 ? 1 : 1 + (R() < .6 ? 1 : 0);
    for (let k = 0; k < nr; k++) {
      const t0 = nr === 1 ? rr(.3, .6) : k ? rr(.6, .75) : rr(.2, .38), rv = band(t0, t0 + rr(14, 22) / L);
      rv.forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') { o.c = 'U'; o.dir = side; } });
      // where the river runs out: a pool (water) at the downstream edge
      const ends = rv.filter(o => o.c === 'U').sort((a, b) => (side === 0 ? b.x - a.x : a.x - b.x)); if (ends[0]) { ends[0].c = 'W'; ends[0].dir = -1; }
    }
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    if (R() < .5) stepUp(rr(.55, .8));
    arrows('G', .5);
    W(0, 12);
  }
  else if (th === 'haunt') {
    // a graveyard by the manor: dead trees and crypts round it, a murky pond, cursed sigils that turn the ball back (mirror pairs were tried: a shortcut the par check always threw out)
    ring.forEach(o => { o.c = R() < .55 ? 'X' : 'H'; });
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && o.t > .2 && o.t < .85), 1 + (R() * 2 | 0) + (par === 5 ? 1 : 0), 'k');
    if (R() < .6) sprinkle(core.filter(o => o.c === 'R' && notNear(o)), 1 + (R() * 2 | 0), 'W');
    sprinkle(core.filter(o => o.c === 'R' && notNear(o) && o.t > .3), R() * 2 | 0, 'H');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    if (R() < .45) stepUp(rr(.5, .8));
    arrows('G', .5);
    W(0, 10);
  } else if (th === 'reef') {
    // the sea floor: sand, seagrass, coral heads and kelp round it, a trench (the deep: a hazard), bubble vents that lift a ball
    ring.forEach(o => { o.c = R() < .5 ? 'X' : 'Y'; if (o.c === 'Y') o.lv += 1; });
    if (R() < .6) { const t0 = rr(.35, .65); band(t0, t0 + 10 / L).forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'W'; }); }
    sprinkle(core.filter(o => notNear(o) && !o.ex && o.c !== 'W' && o.t > .15 && o.t < .85), 1 + (R() * 3 | 0), 'b');
    sprinkle(core.filter(o => o.c === 'R' && notNear(o)), 1 + (R() * 2 | 0), 'Y');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    if (R() < .5) stepUp(rr(.4, .8));
    arrows('G', .45);
    W(0, 0);
  } else if (th === 'sky') {
    // islands in the sky: the corridor broken by gaps of open air, fans before them whose updraft carries a ball across
    ring.forEach(o => { o.c = 'V'; });
    const ng = par === 3 ? 1 : par === 4 ? 1 + (R() < .5 ? 1 : 0) : 2;
    for (let k = 0; k < ng; k++) {
      const t0 = ng === 1 ? rr(.35, .6) : k ? rr(.6, .75) : rr(.22, .4), gap = band(t0, t0 + rr(9, 16) / L);
      gap.forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'V'; });
      const pre = core.filter(o => o.t > t0 - 22 / L && o.t < t0 - 3 / L && notNear(o) && !o.ex && o.c !== 'V').sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
      if (pre[0]) { pre[0].c = 'f'; pre[0].ex = { j: 1 }; }
    }
    sprinkle(core.filter(o => o.c === 'R' && notNear(o)), 1 + (R() * 2 | 0), 'V');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    arrows('G', .5);
    W(10, 40);
  } else if (th === 'giant') {
    // a giant's table: cups, bottles and sugar cubes round a cloth; spilt coffee across the way (a hazard) and a spoon before it — a ball
    // that stops in the spoon's bowl is flung over; pats of butter (ice), a salt cellar that knocks the ball away
    ring.forEach(o => { const k = R(); o.c = k < .5 ? 'H' : k < .85 ? 'X' : 'W'; });
    core.forEach(o => { if (o.c === 'R') o.c = 'F'; });
    const nr = par >= 5 ? 2 : 1;
    for (let k = 0; k < nr; k++) { const t0 = nr === 1 ? rr(.38, .58) : k ? rr(.6, .72) : rr(.26, .38), sp = band(t0, t0 + rr(9, 13) / L); sp.forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'W'; });
      const pre = core.filter(o => o.t > t0 - 24 / L && o.t < t0 - 4 / L && notNear(o) && !o.ex && o.c === 'F').sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
      if (pre[0]) { pre[0].c = 's'; pre[0].dir = 2; pre[0].ex = { j: 1 }; } }
    const but = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .15); sprinkle(but, 2 + (R() * 3 | 0), 'I'); core.filter(o => o.c === 'I').forEach(o => nbs(o).forEach(n => { if (n.c === 'F' && !n.ex && notNear(n) && R() < .4) n.c = 'I'; }));
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex), 1 + (R() * 2 | 0), 'K');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .2 && Math.abs(o.x - xc(o.t)) > 5), 1 + (R() * 2 | 0), 'B');
    if (R() < .5) stepUp(rr(.66, .86));
    arrows('G', .45);
  } else if (th === 'crystal') {
    // a cave: stalagmites and crystal spires round a floor of slate, an underground lake across the way; boost crystals on the line
    // (they drive a rolling ball on — over the lake, if it is running at it), moss about the green, a crystal that knocks the ball away
    ring.forEach(o => { const k = R(); o.c = k < .45 ? 'H' : k < .8 ? 'X' : 'W'; });
    core.forEach(o => { if (o.c === 'R') o.c = 'F'; });
    if (par >= 4) { const t0 = rr(.4, .6), wdB = rr(9, 14) / L; band(t0, t0 + wdB).forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'W'; });
      const bank = core.filter(o => notNear(o) && !o.ex && o.c === 'F' && o.t < t0 && o.t > t0 - 14 / L).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t))); bank.slice(0, 2).forEach(o => { o.c = 'x'; }); }
    const line = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .12 && o.t < .85 && !greenAdj(o)).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
    const nb = par === 3 ? 1 : 2; for (let k = 0; k < nb && line.length; k++) { const want = k ? .75 : .22, c = line.slice(0, 12).sort((a, b) => Math.abs(a.t - want) - Math.abs(b.t - want))[0]; if (c) { c.c = 'x'; line.splice(line.indexOf(c), 1); } }
    sprinkle(core.filter(greenAdj), 2 + (R() * 2 | 0), 'm');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .3), 1 + (R() * 2 | 0), 'm');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex), 1, 'K');
    if (R() < .5) stepUp(rr(.68, .86));
    arrows('G', .5);
  } else if (th === 'clock') {
    // inside the clock tower: floors of brass on several levels, the works standing round them (and drops between); gears that carry
    // a ball round and throw it off, a clock's hands sweeping a tile, bells that knock it away
    ring.forEach(o => { o.c = R() < .6 ? 'H' : 'V'; });
    core.forEach(o => { if (o.c === 'R') o.c = 'F'; });
    stepUp(rr(.25, .45)); if (par >= 4 && R() < .7) stepUp(rr(.6, .8));
    const line = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .15 && o.t < .9 && !greenAdj(o)).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
    const ngr = par === 3 ? 2 : 3 + (R() * 2 | 0); for (let k = 0; k < ngr && line.length; k++) { const want = (k + .7) / (ngr + .4), c = line.slice(0, 14).sort((a, b) => Math.abs(a.t - want) - Math.abs(b.t - want))[0]; if (c) { c.c = 'r'; c.dir = R() < .5 ? 0 : 1; line.splice(line.indexOf(c), 1); } }
    const nm = par === 3 ? 1 : 1 + (R() < .5 ? 1 : 0), cands = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .2 && o.t < .8).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
    for (let k = 0; k < nm && cands.length; k++) { const want = nm === 1 ? .52 : k ? .7 : .35, c = cands.slice(0, 8).sort((a, b) => Math.abs(a.t - want) - Math.abs(b.t - want))[0]; if (c) { c.c = 'w'; c.ex = { j: 1 }; cands.splice(cands.indexOf(c), 1); } }
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex), 1 + (R() * 2 | 0), 'K');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .25 && Math.abs(o.x - xc(o.t)) > 6), R() * 2 | 0, 'V');
    arrows('G', .4);
  } else if (th === 'galaxy') {
    // decks of glass hung in space: nothing round them and gaps across the way to carry (the gravity is half the Earth's); gravity
    // wells beside the line that bend whatever passes; a pair of wormholes; star bumpers
    setRing('V');
    core.forEach(o => { if (o.c === 'R') o.c = 'F'; });
    const ng = par >= 5 ? 2 : 1;
    for (let k = 0; k < ng; k++) { const t0 = ng === 2 ? (k ? rr(.6, .7) : rr(.25, .35)) : rr(.35, .6); band(t0, t0 + rr(8, 13) / L).forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'V'; }); }
    const side = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .18 && o.t < .88 && !greenAdj(o) && Math.abs(o.x - xc(o.t)) > 5 && nbs(o).length === 6);
    sprinkle(side, par === 3 ? 1 : 1 + (R() < .6 ? 1 : 0), 'g');
    if (par >= 4 && R() < .7) { const a = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .08 && o.t < .4), b = core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .58 && o.t < .88 && !greenAdj(o)); if (a.length && b.length) { const A = pick(a), B = pick(b); A.c = B.c = 'P'; A.ex = { w: 1 }; B.ex = { w: 1 }; A.dir = 2; B.dir = 2; } }
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex), 1 + (R() * 2 | 0), 'K');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .2 && Math.abs(o.x - xc(o.t)) > 6), R() * 2 | 0, 'V');
    if (R() < .4) stepUp(rr(.72, .88));
    arrows('G', .4);
  } else if (th === 'candy') {
    // icing fairways between cakes and lollipops; a river of chocolate across the way with jelly on its near bank to spring over it
    // (and jelly here and there for a long hop); caramel, which holds whatever lands in it, about the green
    ring.forEach(o => { o.c = R() < .5 ? 'H' : 'X'; });
    core.forEach(o => { if (o.c === 'R') o.c = R() < .3 ? 'c' : 'F'; });
    const nr = par >= 5 ? 2 : 1;
    for (let k = 0; k < nr; k++) { const t0 = nr === 2 ? (k ? rr(.6, .72) : rr(.28, .4)) : rr(.38, .62), wdB = rr(9, 15) / L; band(t0, t0 + wdB).forEach(o => { if (!o.ex && o.c !== 'T' && o.c !== 'G') o.c = 'W'; });
      const bank = core.filter(o => notNear(o) && !o.ex && (o.c === 'F' || o.c === 'c') && o.t < t0 && o.t > t0 - 9 / L).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
      bank.slice(0, 2 + (R() < .5 ? 1 : 0)).forEach(o => { o.c = 'j'; }); }
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .15), 1 + (R() * 2 | 0), 'j');
    sprinkle(core.filter(greenAdj), 1 + (R() * 2 | 0), 'c');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .3 && o.t < .85), R() * 2 | 0, 'B');
    if (R() < .45) stepUp(rr(.7, .88));
    arrows('G', .5);
    W(0, 8);
  } else if (th === 'toy') {
    // a play mat on the nursery floor: toy blocks round it, windmills (their sails sweep the middle of the tile), springs (bumpers), block steps
    ring.forEach(o => { o.c = R() < .55 ? 'H' : 'V'; });
    core.forEach(o => { if (o.c === 'R') o.c = 'F'; });
    const nm = par === 3 ? 1 : 1 + (R() < .6 ? 1 : 0);
    const cands = core.filter(o => notNear(o) && !o.ex && o.c === 'F' && o.t > .2 && o.t < .8).sort((a, b) => Math.abs(a.x - xc(a.t)) - Math.abs(b.x - xc(b.t)));
    for (let k = 0; k < nm && cands.length; k++) { const want = nm === 1 ? .5 : k ? .68 : .33, c = cands.slice(0, 8).sort((a, b) => Math.abs(a.t - want) - Math.abs(b.t - want))[0]; if (c) { c.c = 'w'; c.ex = { j: 1 }; cands.splice(cands.indexOf(c), 1); } }
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex), 1 + (R() * 2 | 0), 'K');
    sprinkle(core.filter(o => o.c === 'F' && notNear(o) && !o.ex && o.t > .25), R() * 2 | 0, 'H');
    sprinkle(core.filter(greenAdj), R() * 2 | 0, 'B');
    if (R() < .6) stepUp(rr(.4, .8));
    arrows('G', .45);
    W(0, 0);
  }
  // ramps keep their surface walkable; the tee / green as set
  ramps.forEach(o => { if (!['F', 'A', 'M', 'D', 'S', 'Y', 'N', 'R', 'I'].includes(o.c)) o.c = th === 'city' ? 'A' : th === 'factory' ? 'M' : th === 'moon' ? 'D' : 'F'; });
  // the green and the tee must be level tiles
  green.forEach(o => { if (o.ex && o.ex.u) { o.ex = null; o.dir = -1; } });
  const out = [];
  T.forEach(o => { if (o.c === '_') return; const a = [o.q, o.r, o.c, o.lv]; if (o.dir >= 0 || o.ex) { a.push(o.dir); if (o.ex) a.push(o.ex); } out.push(a); });
  return { th, tpar: par, seed, g, wind, t: out, tee: [tee.q, tee.r], cup: cup.map(v => Math.round(v * 100) / 100) };
}

/* ---------- value iteration ---------- */
// samples: one per playable tile (its centre, or a step off it for bumpers / pipes) and a fine lattice on the green
function samplesOf(h) {
  E.prep(h);
  const tl = [], gs = [];
  h._list.forEach(o => {
    if (o.s.void || o.s.hz || o.s.bld) return;
    let x = o.x, y = o.y; if (o.s.bump || o.s.warp) y += 4;
    tl.push({ o, x, y });
    if (o.c === 'G') for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const px = o.x + i * 2.9, py = o.y + j * 2.6 + (i & 1) * 1.3; const t = E.tileAt(h, px, py); if (t === o) gs.push({ o, x: px, y: py }); }
  });
  return { tl, gs };
}
// one Bellman pass: each sample's value = 1 + the best flick's expected cost (penalties counted), with the hand of a good player
function pass(h, smp, lvl) {
  const P = E.plan(lvl), R = E.rng(12345);
  const best = s => {
    const v0 = E.value(h, s.x, s.y), on = s.o.c === 'G';
    const toCup = Math.atan2(h.cup[1] - s.y, h.cup[0] - s.x);
    const clubs = on ? ['p'] : ['s', 'p'];
    const tried = [];
    clubs.forEach(club => {
      const na = on ? 20 : 30;
      const angs = []; for (let i = 0; i < na; i++) angs.push(toCup + i / na * 6.283);
      for (let i = -8; i <= 8; i++) angs.push(toCup + i * (club === 'p' ? .015 : .035));
      const nps = on ? 12 : club === 'p' ? 7 : 10;
      angs.forEach(a => { for (let k = 1; k <= nps; k++) { const shot = { ang: a, pow: Math.pow(k / nps, .9), club }; const sim = E.simulate(h, s.x, s.y, shot, { fast: true });
        const c = sim.res === 'cup' ? 0 : sim.res === 'water' || sim.res === 'ob' ? 9 : E.value(h, sim.end[0], sim.end[1]); tried.push({ shot, c }); } });
    });
    tried.sort((a, b) => a.c - b.c);
    let bestE = 1e9;
    tried.slice(0, 8).forEach(t => {
      let sum = 0, q = 0, n = 6;
      for (let i = 0; i < n; i++) { const w = E.wobble(t.shot, (R() * 1e9) | 0, lvl), sim = E.simulate(h, s.x, s.y, w, { fast: true });
        if (sim.res === 'cup') sum += 0; else if (sim.res === 'water' || sim.res === 'ob') q++; else sum += E.value(h, sim.end[0], sim.end[1]); }
      // V = 1 + (1-q)·E_ok + q·(1 + V)  →  V = (1 + q + Σok/n) / (1 - q)
      const qf = q / n; if (qf > .95) return;
      const e = (1 + qf + sum / n) / (1 - qf);
      if (e < bestE) bestE = e;
    });
    return Math.min(9, bestE);
  };
  // in place (Gauss–Seidel), nearest the cup first: the values next to it are fresh when the farther ones look at them
  const dc = s => Math.hypot(s.x - h.cup[0], s.y - h.cup[1]);
  smp.gs.map((s, i) => [s, i]).sort((a, b) => dc(a[0]) - dc(b[0])).forEach(([s, i]) => { h.V.g[i][2] = Math.round(best(s) * 1000) / 1000; });
  smp.tl.slice().sort((a, b) => dc(a) - dc(b)).forEach(s => { h.V.t[s.o.i] = Math.round(best(s) * 1000) / 1000; });
  return h.V;
}
function valueHole(h, iters, lvl) {
  E.prep(h);
  const smp = samplesOf(h);
  // a start: straight distance
  h.V = { t: h._list.map(o => (o.s.void || o.s.hz || o.s.bld) ? 9 : Math.round((1 + Math.hypot(o.x - h.cup[0], o.y - h.cup[1]) / 60) * 1000) / 1000),
    g: smp.gs.map(s => [Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, 1 + Math.hypot(s.x - h.cup[0], s.y - h.cup[1]) / 90]) };
  for (let i = 0; i < iters; i++) { const n = pass(h, smp, lvl); h.V.t = n.t; h.V.g = n.g; }
  return h;
}
function strip(h) { const o = {}; ['id', 'th', 'par', 'vt', 'seed', 'g', 'drag', 'wind', 't', 'tee', 'cup', 'V'].forEach(k => { if (h[k] !== undefined) o[k] = h[k]; }); return o; }

/* ---------- a course: try seeds until each hole is fit ---------- */
function buildHole(c, i) {
  const tp = c.pars[i];
  for (let a = 0; a < 40; a++) {
    const seed = c.seed * 1000 + i * 50 + a, h = generate(c.id, tp, seed, c.g);
    if (h && c.drag) h.drag = c.drag;
    if (!h) continue;
    h.id = c.id + '-' + (i + 1);
    // (2026-12-05 巨人の食卓) a spoon must throw the ball somewhere it can be played from — not onto a cup, not into the coffee
    if (c.id === 'giant') { E.prep(h); let bad = false; for (const o of h._list) { if (o.c !== 's') continue; const d = E.DIRV[o.dir], r = E.simulate(h, o.x - d[0] * 1.5, o.y - d[1] * 1.5, { ang: Math.atan2(d[1], d[0]), pow: .03, club: 'p' }, { fast: true }), t = r.res === 'rest' || r.res === 'cup' ? E.tileAt(h, r.end[0], r.end[1]) : null; if (r.res !== 'cup' && (!t || !'FGIT'.includes(t.c))) bad = true; } if (bad) continue; }
    valueHole(h, 2, 13);
    E.prep(h);
    const tv = E.value(h, h._tee[0], h._tee[1]);
    const ok = tv < 8 && Math.round(tv + .8) === tp && tv > tp - 1.3;
    if (!ok) { delete h._m; continue; }
    h.vt = Math.round(tv * 100) / 100; h.par = tp;
    return strip(h);
  }
  return null;
}

if (isMainThread && require.main === module) {
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7), threads = +((process.argv.find(a => a.startsWith('--threads=')) || '').slice(10)) || require('os').cpus().length;
  const jobs = []; COURSES.forEach(c => { if (!only || only.split(',').includes(c.id)) c.pars.forEach((_, i) => jobs.push([c.id, i])); });
  const outF = path.join(__dirname, '..', 'holes.js');
  let prev = {}; try { const s = fs.readFileSync(outF, 'utf8'); const m = s.match(/GolfHoles = (\{[\s\S]*?\});\n/); if (m) prev = JSON.parse(m[1]); } catch (e) {}
  const res = {}; let next = 0, live = 0; const t0 = Date.now();
  const run = () => {
    while (live < threads && next < jobs.length) {
      const j = jobs[next++]; live++;
      const w = new Worker(__filename, { workerData: j });
      w.on('message', h => { res[j[0] + '-' + (j[1] + 1)] = h; console.log(j[0], j[1] + 1, h ? `par ${h.par} (target ${h.tpar}) tiles ${h.t.length}` : 'FAILED', ((Date.now() - t0) / 1000).toFixed(0) + 's'); });
      w.on('exit', () => { live--; if (next < jobs.length) run(); else if (!live) done(); });
    }
  };
  const done = () => {
    const holes = Object.assign({}, prev.holes || {});
    Object.keys(res).forEach(k => { if (res[k]) holes[k] = res[k]; });
    const out = { v: 1, courses: COURSES.map(c => ({ id: c.id, holes: c.pars.map((_, i) => c.id + '-' + (i + 1)) })), holes };
    fs.writeFileSync(outF, '/* Flick Links — the holes (generated by golf/tools/gen_holes.js; do not edit by hand) */\n(typeof self !== "undefined" ? self : globalThis).GolfHoles = ' + JSON.stringify(out) + ';\nif (typeof module !== "undefined") module.exports = (typeof self !== "undefined" ? self : globalThis).GolfHoles;\n');
    console.log('wrote', outF, Object.keys(holes).length, 'holes');
  };
  if (typeof window === 'undefined') global.window = global;
  run();
} else if (!isMainThread) {
  const [cid, i] = workerData, c = COURSES.find(x => x.id === cid);
  parentPort.postMessage(buildHole(c, i));
}
module.exports = { generate, valueHole, COURSES };
