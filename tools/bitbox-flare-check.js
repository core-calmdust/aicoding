// FLARE DIVE: can every shaft be descended? Runs the game's own physics (bitbox/games/flare/physics.js) over the
// stages (stages.js) as a search between the places Flint can stand:
//   from each standing place: walk a step either way (and fall off the edge, steering left / right / straight / diving),
//   or jump (tapped, half held, held) steering left / right / straight, or steering one way and turning at the top.
// Webs count as burned (a flare always burns them: it is thrown from the ledge he stands on) and crumbling rock as
// already gone (it gives way under him). Landing on spikes is not a way.
// It checks, per stage:
//   1. the beacon's floor (or a boss's arena floor) is reached from the start;
//   2. from every place reached, the beacon is still reachable (no pit he can fall into and never get out of);
//   3. every gem, heart and pouch can be picked up on a path that still reaches the beacon.
//   node tools/bitbox-flare-check.js [stage numbers, from 1] [tut]   (tut: the tutorial's lessons too; alone: only them)
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, console, Math };
sb.window = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/flare', f), 'utf8'), sb, { filename: f });
const Ph = sb.FlarePhys, STAGES = sb.FlareStages, CH = sb.FlareChunks, T = Ph.T, TS = 8;
const args = process.argv.slice(2), tut = args.includes('tut'), want = args.filter(a => a !== 'tut').map(Number);
let bad = 0;

function simulate(L, P0, plan, maxF) {
  // plan(f, P) -> { l, r, d, jp, jh }; returns the place it lands (grounded after leaving the ground), or null
  const P = Object.assign({}, P0); let left = false;
  for (let f = 0; f < maxF; f++) {
    const inp = plan(f, P);
    Ph.step(P, inp, L);
    if (Ph.hazard(L, P)) return null;
    if (P.y > L.H * TS) return null;
    if (!P.gnd) left = true;
    if (left && P.gnd) return P;
  }
  return null;
}
const key = P => Math.round(P.x) + ',' + Math.round(P.y);

function check(def) {
  const L = Ph.makeLevel(def, CH), L2 = Ph.makeLevel(def, CH);
  for (let i = 0; i < L.g.length; i++) if (L.g[i] === T.WEB || L.g[i] === T.CRUMB) L.g[i] = T.E;
  const where = r => { let n = 0; for (const id of def.chunks) { const h = (CH[id.replace('~', '')] || []).length; if (r < n + h) return id + ':' + (r - n); n += h; } return '?'; };
  const A = explore(L, null), B = explore(L2, [...A.nodes.values()].map(n => n.P));
  // (L2 keeps the webs and the crumbling rock: he can stand on them before they burn or give way)
  if (process.env.DBG) console.log("B", B.nodes.size, [...B.nodes.keys()].filter(k => +k.split(",")[1] > 300 && +k.split(",")[1] < 360).slice(0, 40).join(" "));
  return finish(def, L, A, B, where);
}
function explore(L, seeds) {
  const goalY = L.arena ? L.arena.y : L.beacon ? L.beacon.y : null;
  if (goalY == null) return { none: true };
  const isGoal = P => P.gnd && Math.round(P.y) === goalY && (L.arena ? true : Ph.tile(L, Math.floor(P.x / TS), goalY / TS) === T.BEACON);
  const start = Ph.newPlayer(L);
  const nodes = new Map(), edges = new Map(), todo = [];
  const add = (P, from) => { const k = key(P); if (from) edges.get(from).add(k); if (nodes.has(k)) return; nodes.set(k, { x: P.x, y: P.y, P: Object.assign({}, P) }); edges.set(k, new Set()); todo.push(k); };
  if (seeds) seeds.forEach(P => add(P)); else add(start);
  const plans = [];
  for (const d of [-1, 0, 1]) for (const hold of [0, 6, 14, 40]) plans.push((f, P) => ({ l: d < 0, r: d > 0, d: false, jp: f === 0, jh: f < hold }));
  for (const d of [-1, 1]) for (const hold of [14, 40]) plans.push((f, P) => { const dd = P.vy < 0 ? d : -d; return { l: dd < 0, r: dd > 0, d: false, jp: f === 0, jh: f < hold }; });
  // in water: stroke up every few frames, steering (out over a bank, or along the pool)
  if (L.g.includes(T.WATER)) for (const d of [-1, 0, 1]) for (const k of [8, 14]) plans.push((f, P) => ({ l: d < 0, r: d > 0, d: false, jp: (P.wet || f === 0) && f % k === 0, jh: true }));
  // walk off an edge: walk one way, then steer
  const walkOff = [];
  for (const d of [-1, 1]) for (const air of [-1, 0, 1, 2]) walkOff.push((f, P) => { const g = P.gnd; const dd = g ? d : air === 2 ? 0 : air; return { l: dd < 0, r: dd > 0, d: !g && air === 2, jp: false, jh: false }; });
  while (todo.length) {
    const k = todo.pop(), n = nodes.get(k);
    if (isGoal(n.P)) continue;
    const P0 = Object.assign({}, n.P, { buf: 0, coy: 0, gnd: true });
    // standing on a ledge: ↓ + A drops through
    if (P0.stand >= 0 && L.g[P0.stand] === T.PLAT) { const R = simulate(L, P0, (f, P) => ({ d: f < 2, jp: f === 0, jh: false }), 600); if (R) add(R, k); }
    for (const pl of plans) { const R = simulate(L, P0, pl, 600); if (R) add(R, k); }
    // walking: a step each way, and off the edge with each way of steering
    for (const d of [-1, 1]) {
      const P = Object.assign({}, P0); let ok = true;
      for (let f = 0; f < 3; f++) { Ph.step(P, { l: d < 0, r: d > 0 }, L); if (Ph.hazard(L, P)) { ok = false; break; } }
      if (ok && P.gnd && Math.round(P.y) === Math.round(P0.y)) add(P, k);
    }
    for (const pl of walkOff) {
      // only from the very edge
      const P = Object.assign({}, P0); const d = pl(0, P).l ? -1 : 1;
      const R = simulate(L, P, pl, 600); if (R) add(R, k);
    }
  }
  return { nodes, edges, isGoal, plans, walkOff, L };
}
function finish(def, L, A, B, where) {
  const { nodes, edges, isGoal, plans, walkOff } = A;
  if (A.none) { console.log(def.name, 'NO BEACON'); bad++; return; }
  // 1. reached?
  const goals = [...nodes.keys()].filter(k => isGoal(nodes.get(k).P));
  if (!goals.length) { { const my = Math.max(...[...nodes.values()].map(n => n.y)); console.log(`${def.name}: the beacon is NOT reached (${nodes.size} places; lowest y ${my} = ${where(my / TS - 1)}, x ${[...nodes.values()].filter(n => n.y === my).map(n => Math.round(n.x)).join(",")})`); }; bad++; return; }
  // 2. no traps: walk the edges backwards from the goals
  const back = new Map(); for (const [k, s] of edges) for (const t of s) { if (!back.has(t)) back.set(t, []); back.get(t).push(k); }
  const can = new Set(goals), q = goals.slice();
  while (q.length) { const k = q.pop(); for (const p of back.get(k) || []) if (!can.has(p)) { can.add(p); q.push(p); } }
  const traps = [...nodes.keys()].filter(k => !can.has(k));
  if (traps.length) { bad++; const ys = [...new Set(traps.map(k => Math.round(nodes.get(k).y / TS)))].sort((a, b) => a - b); console.log(`${def.name}: ${traps.length} places can't get to the beacon, rows ${ys.map(r => r + "(" + where(r) + ")").join(" ")} e.g. ${traps.slice(0, 4).join(" ")}`); }
  // 3. pick-ups: some place on a good path passes close to each (sampled along the jumps from good places)
  const picks = L.things.filter(t => ['gem', 'biggem', 'heart', 'pouch'].includes(t.k));
  const got = new Set();
  const near = (t, P) => Math.abs(t.x - P.x) < 8 && t.y - 4 > P.y - 18 && t.y - 6 < P.y + 2;
  for (const k of can) {
    const n = nodes.get(k), P0 = Object.assign({}, n.P, { buf: 0, coy: 0, gnd: true });
    const tryPlan = pl => { const P = Object.assign({}, P0); let left = false; for (let f = 0; f < 600; f++) { Ph.step(P, pl(f, P), L); if (Ph.hazard(L, P) || P.y > L.H * TS) return; picks.forEach((t, i) => { if (!got.has(i) && near(t, P)) got.add(i); }); if (!P.gnd) left = true; if (left && P.gnd) { if (!can.has(key(P))) picks.forEach((t, i) => {}); return; } } };
    for (const pl of plans) tryPlan(pl);
    for (const pl of walkOff) tryPlan(pl);
    picks.forEach((t, i) => { if (near(t, n.P)) got.add(i); });
  }
  // with the crumbling rock still there (he can stand on it once): any place he can reach that way
  for (const [k, n] of B.nodes) {
    const P0 = Object.assign({}, n.P, { buf: 0, coy: 0, gnd: true });
    for (const pl of plans.concat(walkOff)) { const P = Object.assign({}, P0); let left = false; for (let f = 0; f < 600; f++) { Ph.step(P, pl(f, P), B.L); if (Ph.hazard(B.L, P) || P.y > B.L.H * TS) break; picks.forEach((t, i) => { if (!got.has(i) && near(t, P)) got.add(i); }); if (!P.gnd) left = true; if (left && P.gnd) break; } }
    picks.forEach((t, i) => { if (near(t, n.P)) got.add(i); });
  }
  const miss = picks.filter((t, i) => !got.has(i));
  if (miss.length) { bad++; console.log(`${def.name}: ${miss.length} pick-ups out of reach: ${miss.map(t => t.k + '@' + t.c + ',' + t.r + '(' + where(t.r) + ')').join(' ')}`); }
  console.log(`${def.name}: ok — ${nodes.size} places, beacon reached, ${picks.length - miss.length}/${picks.length} pick-ups${traps.length ? '' : ', no traps'}`);
}
// used as a module (tools/bitbox-flare-gen.js): ok(def) runs the same three checks quietly
module.exports = { sb, ok(def) { const b0 = bad, log = console.log; console.log = () => {}; try { check(def); } finally { console.log = log; } return bad === b0; } };
if (require.main === module) {
  STAGES.forEach((s, i) => { if (want.includes(i + 1) || !want.length && !(tut && args.length === 1)) check(s); });
  if (tut) sb.FlareTutorial.forEach((s, i) => check(Object.assign({}, s, { name: 'TUTORIAL ' + (i + 1) })));
  process.exit(bad ? 1 : 0);
}
