#!/usr/bin/env node
// PUFFER RISE (bitbox/games/puffer) check, headless (no browser: tools/bitbox-headless.js draws the frames).
//   node tools/bitbox-puffer-check.js [--shots DIR] [--gm normal] [--god] [--frames N] [--map-only]
// 1. The map: every row 30 wide, the characters known, the start and the master's place there, and a way up from the
//    clam to the master's cave for flat Popo (a flood fill over the tiles; urchin tiles and their neighbours avoided).
// 2. An autopilot plays stage 1: it follows that way up (puffing to rise, letting the water out to sink, finning toward
//    the next tile), then fights LANTERN JAW (gets under it flat and puffs up into its belly, sinks away from the lure
//    and the dive). Reports errors, how far it got, misses and why, air pockets, the master's life, the time; with
//    --shots it saves frames (title, cast, select, intro, play, boss, clear, continue, game over, THE END, entry).
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./bitbox-headless.js');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', GOD = process.argv.includes('--god'), MAXF = +(arg('--frames') || 60 * 600);
const env = H.load('puffer');   // the files as js/games.js lists them
const { G, IN, BB } = env, PH = env.win.PufferPhys, STAGES = env.win.PufferStages, T = PH.T;
let fail = 0; const bad = m => { fail++; console.log('FAIL ' + m); };
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = n => { if (SHOTS) env.shot(path.join(SHOTS, n + '.png')); };

/* ---------------- 1. the map ---------------- */
const def = STAGES[0], L = PH.level(def), rows = def.map;
rows.forEach((r, i) => { if (r.length !== 30) bad('row ' + i + ' is ' + r.length + ' wide'); const u = r.replace(/[#%^=.o*b><!vwVJFEeSB]/g, ''); if (u) bad('row ' + i + ' unknown "' + u + '"'); });
const S0 = L.ents.find(e => e.k === 'S'), B0 = L.ents.find(e => e.k === 'B');
if (!S0 || !B0) bad('no start or no master');
// the way up: Dijkstra over the water tiles, dearer next to rock (to keep to the middle) and much dearer by urchins
const free = (c, r) => !PH.solid(L, c, r, false);
const near = (c, r, ch, d) => { for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++) if (PH.tile(L, c + x, r + y) === ch) return 1; return 0; };
// how many water tiles across (dx 1) or down (dy 1) through c, r
const span = (c, r, dx, dy) => { if (!free(c, r)) return 0; let n = 1; for (let k = 1; free(c - dx * k, r - dy * k) && k < 9; k++) n++; for (let k = 1; free(c + dx * k, r + dy * k) && k < 9; k++) n++; return n; };
const cost = (c, r) => 1 + (near(c, r, '^', 2) ? 30 : 0) + (!free(c - 1, r) || !free(c + 1, r) || !free(c, r - 1) || !free(c, r + 1) ? 4 : 0) + (!free(c - 2, r) || !free(c + 2, r) ? 1 : 0);
function route(c0, r0, goal) {
  const N = 30 * L.H, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const q = [[0, r0 * 30 + c0]]; dist[r0 * 30 + c0] = 0;
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i;
    const [d, k] = q[bi]; q[bi] = q[q.length - 1]; q.pop(); if (done[k]) continue; done[k] = 1;
    const c = k % 30, r = (k - c) / 30; if (goal(c, r)) { const p = []; for (let j = k; j >= 0; j = prev[j]) p.push([j % 30, Math.floor(j / 30)]); return p.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + dx, y = r + dy; if (!free(x, y) || PH.tile(L, x, y) === '^') continue; const j = y * 30 + x, nd = d + cost(x, y); if (nd < dist[j]) { dist[j] = nd; prev[j] = k; q.push([nd, j]); } }
  }
  return null;
}
// the air pockets (one stop per run of 'o' in a row, its middle), bottom up: the autopilot calls at each one, as a
// player must (the air does not last the climb without them)
const POCKETS = [];
rows.forEach((row, r) => { for (let c = 0; c < 30; c++) if (row[c] === 'o' && row[c - 1] !== 'o') { let e = c; while (row[e + 1] === 'o') e++; POCKETS.push([Math.floor((c + e) / 2), r]); } });
POCKETS.sort((a, b) => b[1] - a[1]);
let PATH = S0 && route(S0.c, S0.r, (c, r) => r < def.gateRow - 2);
if (!PATH) bad('no way up from the clam to the cave'); else console.log('way up: ' + PATH.length + ' tiles');
if (PATH && !process.argv.includes('--no-pockets')) {
  let at = [S0.c, S0.r], all = [];
  for (const [pc, pr] of POCKETS) { if (pr >= at[1]) continue; const p = route(at[0], at[1], (c, r) => c === pc && r === pr); if (!p) { bad('air pocket at ' + pc + ',' + pr + ' cannot be reached'); continue; } all = all.concat(all.length ? p.slice(1) : p); at = [pc, pr]; }
  const p = route(at[0], at[1], (c, r) => r < def.gateRow - 2); if (p) all = all.concat(p.slice(1));
  console.log('way up calling at ' + POCKETS.length + ' air pockets: ' + all.length + ' tiles');
  PATH = all;
}
// the narrowest gap on the way (in tiles, across the direction of travel)
if (PATH) {
  let min = 99, at = null;
  for (let i = 1; i < PATH.length; i++) {
    const [c, r] = PATH[i], vert = PATH[i][0] === PATH[i - 1][0];
    let w = 1; if (vert) { for (let x = c - 1; free(x, r); x--) w++; for (let x = c + 1; free(x, r); x++) w++; } else { for (let y = r - 1; free(c, y); y--) w++; for (let y = r + 1; free(c, y); y++) w++; }
    if (w < min) { min = w; at = [c, r]; }
  }
  console.log('narrowest gap on the way: ' + min + ' tiles at ' + at);
}
if (process.argv.includes('--map-only')) process.exit(fail ? 1 : 0);

/* ---------------- 2. the attract screens and the select ---------------- */
G.boot(); for (let i = 0; i < 300; i++) G.step(); shot('01-title');
G.S.mode = 'cast'; G.S.t = 300; shot('02-cast');
G.S.mode = 'scores'; G.S.t = 200; shot('03-scores');
G.selectMode(); for (let i = 0; i < 40; i++) { G.step(); IN.endStep(); } shot('04-select');
IN.press.a = true; G.step(); IN.endStep(); for (let i = 0; i < 30; i++) { G.step(); IN.endStep(); } shot('05-select-go');
for (let i = 0; i < 80 && G.S.mode === 'select'; i++) { G.step(); IN.endStep(); }
if (G.S.mode !== 'intro') bad('the select did not start the game (' + G.S.mode + ')');
G.newGame(GM);
for (let i = 0; i < 240 && G.S.mode === 'intro'; i++) { G.step(); IN.endStep(); if (G.S.t === 120) shot('06-intro'); if (G.S.t === 200) shot('07-intro2'); }

/* ---------------- 3. the autopilot ---------------- */
const S = () => G.S;
const way = PATH.map(([c, r]) => ({ x: c * T + 4, y: r * T + 4 }));
let wi = 0, f = 0, deaths = [], stuck = 0, best = 1e9, lastShot = 0, minHp = 99, bossSeen = 0, pockets = 0, sinkPrev = 0;
const bossShots = {};
G.S.lives = GOD ? 99 : G.S.lives; if (GOD) G.S.cont = 9;
while (f < MAXF) {
  f++; const s = S();
  if (s.mode === 'intro' && s.t > 70) IN.press.a = true;
  if (s.mode === 'continue') { if (!GOD) { /* take the continue once only for a fair count */ } IN.press.a = true; }
  if (['gameover', 'entry', 'title', 'scores', 'cast'].includes(s.mode)) break;
  if (s.mode === 'dying' && s.t === 1) deaths.push((s.why || '?') + '@y' + Math.round(s.P.y) + (s.B ? ' boss:' + s.B.st : ''));
  let inp = { l: 0, r: 0, puff: 0, sink: 0, sinkP: 0, puffP: 0 };
  if (s.mode === 'play') {
    const P = s.P, B = s.B;
    if (!B) {
      // back on the way after a miss: the nearest point of it
      if (f % 60 === 1) { let bd = 1e9; way.forEach((w, i) => { const d = Math.hypot(w.x - P.x, w.y - P.y); if (d < bd - 0.01 && Math.abs(i - wi) < 400) { bd = d; wi = Math.max(0, i); } }); }
      // (a pocket's tile is under the rock: she is in it once her top is, as the game counts it)
      const inPocket = PH.at(L, P.x, P.y - 2) === 'o' || PH.at(L, P.x, P.y - PH.rad(P.sz)) === 'o';
      while (wi < way.length - 1 && (Math.hypot(way[wi].x - P.x, way[wi].y - P.y) < 7 || (PH.at(L, way[wi].x, way[wi].y) === 'o' && inPocket && Math.abs(way[wi].x - P.x) < 12))) wi++;
      // look a few tiles ahead along the way
      const tg = way[Math.min(way.length - 1, wi + 2)];
      const dx = tg.x - P.x, dy = tg.y - P.y;
      if (dx > 2) inp.r = 1; else if (dx < -2) inp.l = 1;
      // the size: puff to rise, let water out to sink; aim at a gentle speed toward the target height
      const want = Math.max(-1.3, Math.min(1.3, dy * 0.06));
      // a narrow place ahead: stay small (puffed she won't fit)
      let tight = 0; for (let k = wi; k < Math.min(way.length, wi + 8); k++) { const w = way[k]; const c = Math.floor(w.x / T), r = Math.floor(w.y / T); if (span(c, r, 1, 0) <= 2 || span(c, r, 0, 1) <= 2) tight = 1; }
      const cap = tight ? 0.35 : 0.85;
      if (P.vy > want + 0.15 && P.sz < cap) inp.puff = 1;
      else if (P.vy < want - 0.25 || P.sz > cap + 0.05) { inp.sink = 1; }
      if (process.env.DBG && stuck > 200 && f % 20 === 0) console.log('stuck', f, wi, JSON.stringify(way[wi]), Math.round(P.x), Math.round(P.y), P.sz.toFixed(2), P.vx.toFixed(2), P.vy.toFixed(2), JSON.stringify(inp), 'air', s.air, s.airT, 'inv', P.inv, 'hurt', P.hurt, s.en.filter(e => Math.hypot((e.x||e.hx)-P.x,(e.y||e.hy)-P.y) < 60).map(e => e.k + ':' + Math.round(e.x||e.hx) + ',' + Math.round(e.y||e.hy) + (e.st||'')).join(' '));
      // stuck: let the water out and wiggle
      const prog = wi; if (prog > best - 0.5 && prog <= best) stuck++; else stuck = 0; best = Math.max(prog, best === 1e9 ? 0 : best);
      if (stuck > 240) { inp.sink = 1; inp.puff = 0; if ((f >> 5) & 1) { inp.l = 1; inp.r = 0; } else { inp.r = 1; inp.l = 0; } if (stuck > 400) stuck = 0; }
    } else {
      bossSeen = 1; minHp = Math.min(minHp, B.hp);
      if (!bossShots[B.st] && B.t === 40) { bossShots[B.st] = 1; shot('20-boss-' + B.st); }
      // under the belly and up into it; away from the lure, the chomp, the dive
      const danger = B.st === 'lure' || B.st === 'chomp' || (B.st === 'dive' && B.t > 30 && B.t < 100);
      let tx = B.x - B.dir * 4, ty = B.y + 56;
      if (danger) { tx = B.x + (P.x < B.x ? -70 : 70); ty = 250; if (tx < 30) tx = B.x + 70; if (tx > 210) tx = B.x - 70; }
      const dx = tx - P.x, dy = ty - P.y;
      if (dx > 3) inp.r = 1; else if (dx < -3) inp.l = 1;
      const under = !danger && Math.abs(P.x - B.x) < 16 && P.y > B.y + 20 && P.y < B.y + 80;
      if (under) inp.puff = 1;
      else { const want = Math.max(-1.2, Math.min(1.2, dy * 0.06)); if (danger && B.st === 'lure') inp.sink = 1; else if (P.vy > want + 0.15 && P.sz < 0.5) inp.puff = 1; else if (P.vy < want - 0.25 || P.sz > 0.55) inp.sink = 1; }
    }
    if (inp.sink && !sinkPrev) inp.sinkP = 1; sinkPrev = inp.sink;
    if (GOD) P.inv = Math.max(P.inv, 2);
    if (GOD) s.air = Math.max(s.air, 2);
    if (f - lastShot > 900 && !B) { shot('1' + String(Math.floor(f / 900)).padStart(1, '0') + '-play-y' + Math.round(P.y)); lastShot = f; }
  }
  if (s.P && s.mode === 'play') { const inAir = PH.at(L, s.P.x, s.P.y - 2) === 'o' || PH.at(L, s.P.x, s.P.y - PH.rad(s.P.sz)) === 'o'; if (inAir && !s._botAir) pockets++; s._botAir = inAir; }
  s.demo = s.mode === 'play' ? inp : null;
  try { G.step(); } catch (e) { bad('step threw at frame ' + f + ' (' + s.mode + '): ' + e.stack.split('\n').slice(0, 3).join(' ')); break; }
  IN.endStep();
  const s2 = S();
  if (s2.mode === 'clear' && s2.t === 200) shot('30-clear');
  if (s2.mode === 'dying' && s2.t === 60 && deaths.length === 1) shot('25-dying');
}
const s = S();
const res = { frames: f, mode: s.mode, fin: s.fin ? 1 : 0, deaths, score: s.score, wayTiles: way.length, reached: wi, bossSeen, bossHp: bossSeen ? minHp : null, pockets, time: s.time != null ? Math.round(s.time / 60) + 's' : null };
console.log(JSON.stringify(res, null, 1));
if (!s.fin) bad('stage 1 not cleared by the autopilot (' + s.mode + ', way ' + wi + '/' + way.length + ')');
// the screens that the run did not show
if (SHOTS) {
  const keep = G.S;
  G.S = Object.assign({}, keep, { mode: 'continue', t: 250, cs: 0, cont: 2 }); shot('40-continue');
  G.S = Object.assign({}, keep, { mode: 'gameover', fin: 0, t: 50 }); shot('41-over');
  G.S = Object.assign({}, keep, { mode: 'gameover', fin: 0, t: 200 }); shot('42-over2');
  G.S = Object.assign({}, keep, { mode: 'gameover', fin: 1, t: 230 }); shot('44-theend');
  G.S = Object.assign({}, keep, { mode: 'entry', t: 30, name: ['P', 'O', 'P'], ni: 1, score: 54321 }); shot('43-entry');
  G.S = keep;
}
if (Object.keys(H.unknown).length) console.log('canvas calls the headless canvas does not do:', H.unknown);
console.log(fail ? fail + ' problem(s)' : 'OK');
process.exit(fail ? 1 : 0);
