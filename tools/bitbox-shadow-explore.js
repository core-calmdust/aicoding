// SHADOWPLAY dead-end check (claude/bitbox-shadow-spec.md §3): no place a player can get to may be a dead end.
// For every room of every stage: start where the written way (stages.js sol) enters the room, play at random for a while
// (walking, jumping, moving the lamp anywhere in its box), then search — with the game's own physics and nothing but a
// player's moves (walk, jump, hold B and push the lamp, wait) — for a way on to the next room (or the goal / the boss
// arena). If any such random state has no way on, that is a dead end: the check fails and says where and how it got there.
//   node tools/bitbox-shadow-explore.js [stage] [-n tries per room] [-v]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Error, Array, Object, Uint8Array }; sb.globalThis = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/shadow', f), 'utf8'), sb, { filename: f });
const Ph = sb.ShadowPhys, ST = sb.ShadowStages;
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const only = process.argv.slice(2).find((a, i, A) => /^\d+$/.test(a) && A[i - 1] !== '-n' && A[i - 1] !== '-z');
const ROOM = arg('-z') ? +arg('-z') : null, TRIES = +(arg('-n') || 6), verbose = process.argv.includes('-v');
const CAP = 9000;   // search nodes per state

// a seeded random, so a failure can be played again
let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };

const camX = (L, P) => Math.max(0, Math.min(L.W - 320, P.x - 140));
function copy(Wd) { return { L: Wd.L, st: Ph.clone(Wd.st), P: Object.assign({}, Wd.P), lv: Wd.lv.slice(), M: null, M2: null, x0: 0 }; }
// one frame; false = Kage is lost (fell in the ink, or crushed)
function tick(Wd, inp) {
  const ev = Ph.tick(Wd, inp, camX(Wd.L, Wd.P));
  if (ev.fall || Wd.P.y > 230) return false;
  if (Wd.P.squeezed) { Wd.sq = (Wd.sq || 0) + 1; if (Wd.sq > 8) return false; } else Wd.sq = 0;
  return true;
}
// the moves of the search: each is a short burst of input, then (for jumps) until he lands
const MOVES = [];
for (const d of ['l', 'r']) { MOVES.push({ n: 'walk' + d, f: 10, i: { [d]: 1 } }); MOVES.push({ n: 'run' + d, f: 28, i: { [d]: 1 } }); }
for (const d of ['l', 'r', null]) for (const h of [4, 12, 22]) MOVES.push({ n: 'jump' + (d || 'u') + h, jump: h, d });
for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) MOVES.push({ n: 'lamp' + dx + ',' + dy, f: 14, i: Object.assign({ lamp: 1 }, dx > 0 ? { r: 1 } : dx < 0 ? { l: 1 } : {}, dy > 0 ? { d: 1 } : dy < 0 ? { u: 1 } : {}) });
MOVES.push({ n: 'wait', f: 24, i: {} });
function apply(Wd, m) {
  if (m.jump) {
    const di = m.d ? { [m.d]: 1 } : {};
    if (!Wd.P.gnd) return false;
    for (let f = 0; f < 240; f++) {
      const inp = Object.assign({}, di, f === 0 ? { jp: 1, jh: 1 } : f < m.jump ? { jh: 1 } : {});
      if (!tick(Wd, inp)) return false;
      if (f > 3 && Wd.P.gnd) return true;
    }
    return false;
  }
  for (let f = 0; f < m.f; f++) if (!tick(Wd, m.i)) return false;
  for (let f = 0; f < 120 && !Wd.P.gnd; f++) if (!tick(Wd, {})) return false;   // let him land
  return !!Wd.P.gnd;
}
// a room whose toys never move by themselves: time does not matter there
const still = (L, zi) => !L.zones[zi].objs.some(o => o.anim);
function key(Wd, zi) {
  const P = Wd.P, lp = Wd.st.lamps[zi];
  return [Math.round(P.x / 6), Math.round(P.y / 4), Math.round(lp[0] / 12), Math.round(lp[1] / 12), still(Wd.L, zi) ? 0 : Math.floor(Wd.st.t / 40) % 30].join(',');
}
// further on and higher up is better; a few moves fewer too
let score = o => o.Wd.P.x - o.Wd.P.y * 0.6 - o.g * 2;
// best-first search for a way on (x >= goalX, on the ground) or back home (home(Wd): the room's entrance, on the
// fixed floor: from there the lamp can be put back and the written way, checked by bitbox-shadow-check.js, goes on)
function search(Wd0, zi, goalX, L, home) {
  const seen = new Set(), open = [{ Wd: Wd0, g: 0, path: [] }];
  let n = 0;
  while (open.length && n < CAP) {
    // the most promising: furthest on, then fewest moves
    let bi = 0; for (let i = 1; i < open.length; i++) if (score(open[i]) > score(open[bi])) bi = i;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    for (const m of MOVES) {
      if (m.n === 'wait' && still(L, zi)) continue;
      const Wd = copy(cur.Wd);
      if (!apply(Wd, m)) continue;
      n++;
      if (Wd.P.x >= goalX && Wd.P.gnd) return { ok: true, n, path: cur.path.concat(m.n) };
      if (home && home(Wd)) return { ok: true, home: true, n, path: cur.path.concat(m.n) };
      const k = key(Wd, zi); if (seen.has(k)) continue; seen.add(k);
      open.push({ Wd, g: cur.g + 1, path: cur.path.concat(m.n) });
    }
  }
  return { ok: false, n };
}
// random play: a player poking about (walks, jumps, the lamp anywhere)
function wander(Wd, frames, zone, log) {
  let f = 0;
  while (f < frames) {
    const m = MOVES[Math.floor(rnd() * MOVES.length)];
    const save = copy(Wd);
    if (!apply(Wd, m)) { Object.assign(Wd, save); f += 10; continue; }   // a move that loses him: not taken
    if (Wd.P.x < zone.x0 - 40 || Wd.P.x > zone.x1 + 20) { Object.assign(Wd, save); f += 10; continue; }   // stay round this room
    log.push(m.n); f += m.f || 30;
  }
}
// where the written way enters each room
function entries(L) {
  const Wd = Ph.world(L), pl = Ph.pilot(L), out = {};
  for (let f = 0; f < 20000; f++) {
    const zi = Ph.zoneAt(L, Wd.P.x);
    if (out[zi] == null && Wd.P.gnd) out[zi] = copy(Wd);
    const inp = pl(Wd); if (inp === null) break;
    Ph.tick(Wd, inp, camX(L, Wd.P));
  }
  return out;
}
module.exports = { Ph, ST, copy, tick, apply, search, wander, entries, MOVES };
if (require.main === module) {
let bad = 0;
const t0 = Date.now();
for (let si = 0; si < ST.count; si++) {
  if (only != null && +only !== si + 1) continue;
  const L = ST.build(si), E = entries(L);
  const fails = [];
  L.zones.forEach((z, zi) => {
    if (ROOM != null && ROOM !== zi + 1) return;
    const start = E[zi]; if (!start) { fails.push('room ' + (zi + 1) + ': the written way never gets here'); return; }
    const last = zi === L.zones.length - 1;
    const goalX = last ? (L.boss ? L.boss.arena + 30 : L.goal[0] - 8) : z.x1 + 4;
    for (let k = 0; k < TRIES; k++) {
      const Wd = copy(start), log = [];
      Wd.st.t += Math.floor(rnd() * 400);
      if (k > 0) wander(Wd, 150 + k * 120, z, log);
      // home: back where the written way came in, standing on the skirting board
      const hx = start.P.x, home = W => Math.abs(W.P.x - hx) < 24 && W.P.gnd === 255 && Math.abs(W.P.y - start.P.y) < 2;
      let r = search(copy(Wd), zi, goalX, L, null);
      if (!r.ok) { const s0 = score; score = o => -Math.abs(o.Wd.P.x - hx) - Math.abs(o.Wd.P.y - start.P.y) * 0.6 - o.g * 2; r = search(copy(Wd), zi, 1e9, L, home); score = s0; }
      const at = 'x ' + Wd.P.x.toFixed(0) + ' y ' + Wd.P.y.toFixed(0) + ' lamp ' + Wd.st.lamps[zi].map(v => v.toFixed(0));
      if (verbose) console.log('  stage ' + (si + 1) + ' room ' + (zi + 1) + ' try ' + k + ' from ' + at + ': ' + (r.ok ? (r.home ? 'way home in ' : 'way on in ') + r.path.length + ' moves (' + r.n + ' searched)' : 'NO WAY ON (' + r.n + ' searched)'));
      if (!r.ok) fails.push('room ' + (zi + 1) + ' dead end at ' + at + ' after ' + log.join(' '));
    }
  });
  console.log('stage ' + (si + 1) + ' ' + L.name + (fails.length ? ' FAIL\n  ' + fails.join('\n  ') : ' ok'));
  bad += fails.length;
}
console.log('(' + ((Date.now() - t0) / 1000).toFixed(0) + 's)');
process.exit(bad ? 1 : 0);
}
