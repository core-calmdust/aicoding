// ROLLER BLAZE: check every stage with the game's own physics (claude/bitbox-roller-spec.md §8).
//  1. A bot holding → at the lowest top speed (FLOW 0, round 1) must get from the start and from each checkpoint to the
//     goal: it searches when to jump (and how long to hold A) so that it never falls into a pit, never stops at a wall
//     and never touches a barrier. Its time must fit the stage's TIME with room to spare.
//  2. Every tape, letter and item must be within reach: under it lies a surface (ground, platform, rail, ramp) from
//     which a jump (or the ramp's launch) gets her body to it.
//   node tools/bitbox-roller-check.js [stage number]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, console, Math }; sb.window = sb; vm.createContext(sb);
for (const f of ['bitbox/games/roller/physics.js', 'bitbox/games/roller/stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const PH = sb.RollerPhys, K = PH.K, STAGES = sb.RollerStages;
const only = process.argv[2] ? +process.argv[2] - 1 : -1;
let bad = 0;

// hit boxes of the barriers (as game.js box())
const barriersOf = def => def.obj.filter(o => o.k === 'barrier').map(o => { const y = o.y != null ? o.y : null; return { x0: o.x, x1: o.x + 24, yTop: null, o }; });

function clone(P) { return Object.assign({}, P); }
// run from P with a plan: hold → all the time; press A at frame `at` and hold it `hold` frames. Returns the state after n frames.
function sim(L, P, n, plan, bars, goalX, stats, pastX) {
  P = clone(P);
  for (let f = 0; f < n; f++) {
    const jp = plan && f === plan.at, jh = plan && f >= plan.at && f < plan.at + plan.hold;
    const ev = PH.step(L, P, { r: true, l: false, jp, jh }, 0, { noRail: false });
    if (pastX != null && f > plan.at && (ev.land || ev.grind) && P.x > pastX) return { P, f, landed: true };
    if (stats) stats.frames++;
    if (ev.fall || P.y > K.FALL_Y) return { P, dead: 'pit', f };
    if (ev.wall || (P.on === 'ground' && P.vx < 0.4 && f > 30)) return { P, dead: 'wall', f };
    for (const b of bars) if (P.x + 4 > b.x0 && P.x - 4 < b.x1 && P.y > b.y - 10) return { P, dead: 'barrier', f };
    if (P.x >= goalX) return { P, done: true, f };
  }
  return { P, f: n };
}
// greedy search with look-ahead: roll forward; if trouble lies within the next 90 frames, try jumps (earliest-last) so
// that the next 90 frames pass; then commit the first 20 frames of the plan that worked
function run(def, startX) {
  const L = PH.level(def), goal = def.boss || def.obj.find(o => o.k === 'goal').x;
  const bars = def.obj.filter(o => o.k === 'barrier').map(o => ({ x0: o.x, x1: o.x + 24, y: o.y != null ? o.y : PH.ground(L, o.x) }));
  let P = PH.spawn(startX, L), t = 0;
  const holds = [26, 14, 4];
  while (t < 60 * 200) {
    const look = sim(L, P, 90, null, bars, goal);
    if (look.done) return { ok: true, t: t + look.f };
    if (!look.dead) { P = sim(L, P, 20, null, bars, goal).P; t += 20; continue; }
    // trouble ahead: find a plan
    let found = null;
    outer: for (let at = 0; at < Math.min(look.f + 1, 90); at++) for (const hold of holds) {
      const r = sim(L, P, 160, { at, hold }, bars, goal, null, look.P.x);
      if (r.done) return { ok: true, t: t + r.f };
      if (r.landed) { found = { at, hold, f: r.f }; break outer; }
    }
    if (!found) return { ok: false, t, x: Math.round(P.x), why: look.dead, at: Math.round(look.P.x) };
    const step = found.f + 1;
    const r = sim(L, P, step, found, bars, goal); P = r.P; t += step;
    if (r.done) return { ok: true, t };
  }
  return { ok: false, t, x: Math.round(P.x), why: 'time' };
}
// how high a jump / pop / ramp launch can lift the body above where it starts
function reach() {
  const L = { solid: [{ x0: -1e5, x1: 1e5, y: 200 }], ramp: [], plat: [], rail: [] };
  const P = PH.spawn(0, L); P.vx = 2.2; let top = 200;
  PH.step(L, P, { jp: true, jh: true, r: true }, 0);
  for (let i = 0; i < 80 && P.on === 'air'; i++) { PH.step(L, P, { jh: true, r: true }, 0); top = Math.min(top, P.y); }
  return 200 - top;
}
const JH = reach();
console.log(`jump height ${JH.toFixed(1)} px (feet); body top ${K.H} px above the feet`);
STAGES.forEach((def, si) => {
  if (only >= 0 && si !== only) return;
  const L = PH.level(def);
  const starts = [0].concat(def.obj.filter(o => o.k === 'check').map(o => o.x));
  const res = starts.map(x => run(def, x + 40));
  const r0 = res[0];
  let line = `${String(si + 1).padStart(2)} ${def.name.padEnd(14)} `;
  res.forEach((r, i) => { line += (i ? ' | from ' + starts[i] + ': ' : '') + (r.ok ? `ok ${(r.t / 60).toFixed(1)}s` : `STUCK at x ${r.x} (${r.why} near ${r.at})`); if (!r.ok) bad++; });
  if (r0.ok && r0.t / 60 > def.time * 0.75) { line += `  TOO SLOW for TIME ${def.time}`; bad++; }
  console.log(line);
  // reach of each pick-up
  for (const o of def.obj) {
    if (!['tape', 'letter', 'helmet', 'juice'].includes(o.k)) continue;
    const y = o.y != null ? o.y : PH.ground(L, o.x);
    const xs = []; for (let dx = -72; dx <= 72; dx += 8) xs.push(o.x + dx);   // a jump carries her ~80 px: a surface near enough to jump from
    let ok = false;
    for (const x of xs) {
      const under = [PH.ground(L, x)].concat(L.plat.filter(p => x >= p.x0 && x <= p.x1).map(p => p.y), L.rail.filter(p => x >= p.x0 && x <= p.x1).map(p => p.y)).filter(v => isFinite(v) && v >= y - 2);
      // standing on it: the body spans [feet - H, feet]
      for (const s of under) { if (y >= s - JH - K.H + 6) ok = true; }
      // a ramp launch nearby (within 200 px behind) reaches higher: allow up to its launch apex
      for (const r of L.ramp) if (x > r.x1 && x - r.x1 < 200) { const v = K.RAMP_V + 2.2 * K.RAMP_K; const h = v * v / (2 * K.G_UP); if (y >= r.y - r.h - h - K.H + 6) ok = true; }
    }
    if (!ok) { console.log(`   ${o.k} at x ${o.x} y ${Math.round(y)} is out of reach`); bad++; }
  }
});
// 3. Never stuck: a careless player who only holds → (and presses A only after being stopped) must never be held in place,
//    wherever she stands still on the ground. Falling into a pit or hitting the gang is fine here; standing still is not.
STAGES.forEach((def, si) => {
  if (only >= 0 && si !== only) return;
  const L = PH.level(def), end = def.boss || def.obj.find(o => o.k === 'goal').x;
  const stuck = [];
  for (let x0 = 0; x0 < end - 20; x0 += 16) {
    if (!isFinite(PH.ground(L, x0))) continue;
    const P = PH.spawn(x0, L); let best = P.x, since = 0, jumpAt = -1;
    for (let f = 0; f < 900 && P.x < x0 + 400 && P.x < end; f++) {
      const jp = f === jumpAt, jh = jumpAt >= 0 && f >= jumpAt && f < jumpAt + 26;
      const ev = PH.step(L, P, { r: true, jp, jh }, 0);
      if (ev.fall || P.y > K.FALL_Y) break;
      if (ev.wall && P.on === 'ground' && (jumpAt < 0 || f > jumpAt + 40)) jumpAt = f + 1;
      if (P.x > best + 0.5) { best = P.x; since = 0; } else if (++since > 150) { stuck.push(Math.round(P.x)); break; }
    }
  }
  const u = [...new Set(stuck.map(x => Math.round(x / 8) * 8))];
  if (u.length) { console.log(`${String(si + 1).padStart(2)} ${def.name.padEnd(14)} held in place at x ${u.join(', ')}`); bad++; }
});
console.log(bad ? `${bad} problem(s)` : 'all clear');
process.exit(bad ? 1 : 0);
