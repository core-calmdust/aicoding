// BITBOX PETTATATAN! (bitbox/games/tatan): prove with the game's own physics that every stage can be finished and has
// nowhere to get stuck.
//   - every dango, every hanging fruit, the fan and item spots and the goal (the Moon Mochi's place) can be reached;
//   - from every place she can reach, she can get back to the start (so a wrong turn never strands her: no soft lock).
// Breadth-first search over the places where the player decides (standing, holding a vine / bar / rope), at every
// moment of the stage's clockwork (def.period: lifts, elevators, swinging ropes, fading floors; the moment is part of the
// state). Each action is played frame by frame through physics.js: walks, jumps (short / full, standing / running,
// steering late), climbs, reaching for the next vine, leaps, letting go, bars, ropes released at many moments, waiting.
// Falling into the water or off the screen is a miss (not a way). The sides wrap, as in the game. Enemies are not in the
// search (they move), but nothing to take may hang in a spider's path (checked apart).
//   node tools/bitbox-tatan-reach.js [stage | t<lesson> | all]   (stage numbers from 1; "t3" = tutorial lesson 3)
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Uint8Array, Object, Array, Error, JSON }; sb.window = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/tatan', f), 'utf8'), sb);
const Ph = sb.TatanPhys, K = Ph.K;
const arg = process.argv[2] || 'all';
const list = [];
sb.TatanStages.forEach((d, i) => list.push([String(i + 1), d]));
sb.TatanTutorial.forEach((d, i) => list.push(['t' + (i + 1), d]));
if (sb.TatanBonus) list.push(['bonus', sb.TatanBonus]);
let bad = 0;
const t0 = Date.now();
for (const [name, def] of list) {
  if (arg !== 'all' && arg !== name) continue;
  if (def.boss && !def.build.length) continue;
  const res = check(def);
  const ok = res.ok;
  if (!ok) bad++;
  console.log(`${name.padStart(5)} ${(def.name || '').padEnd(16)} ${ok ? 'OK ' : 'NG '} states ${String(res.states).padStart(7)}  dango ${res.dango}${res.miss.length ? '  MISSING ' + res.miss.join(' ') : ''}${res.trap.length ? '  STUCK AT ' + res.trap.join(' ') : ''}  ${res.ms} ms`);
}
console.log(bad ? `${bad} NG` : `all OK (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(bad ? 1 : 0);

function check(def) {
  const t1 = Date.now();
  const L = Ph.makeLevel(def), per = L.period, Q8 = per > 1 ? 8 : per;
  const water = def.water || 999;
  const got = new Set(), fruit = new Set(), fans = new Set(), items = new Set(); let goal = false;
  const mark = P => {
    L.dango.forEach((d, i) => { if (Ph.canTake(L, P, d.x, d.y, 7, 14)) got.add(i); });
    L.fruit.forEach((d, i) => { if (Math.abs(P.x - d.x) < 9 && P.y - K.BODY - 2 < d.y + 6 && P.y > d.y - 6) fruit.add(i); });
    L.fans.forEach((d, i) => { if (Ph.canTake(L, P, d.x, d.y, 9, 18)) fans.add(i); });
    L.items.forEach((d, i) => { if (Ph.canTake(L, P, d.x, d.y, 12, 16)) items.add(i); });
    if (L.goal && P.x + 4 > L.goal.x && P.x - 4 < L.goal.x + 16 && P.y - 13 < L.goal.y && P.y > L.goal.y - 16) goal = true;
  };
  const clone = P => Object.assign({}, P);
  const dead = (P) => P.y > 236 || P.y > water + 4 || (P.st === 'ground' && Ph.tile(L, Math.floor(P.x / 8), Math.floor((P.y - 1) / 8)) === Ph.T.SPIKE);
  // the place: what she holds, where, and the moment of the clockwork
  const key = (P, t) => {
    const ph = per > 1 ? Math.floor((t % per) / Q8) : 0;
    if (P.st === 'swing') return `s${P.sw}|${Math.round(P.sd / 3)}|${ph}`;
    if (P.st === 'vine') return `v${P.vine}.${P.vine2}|${Math.round(P.y / 3)}|${ph}`;
    if (P.st === 'bar') return `b${P.bar}|${Math.round(P.x / 3)}|${ph}`;
    const s = Ph.support(L, P.x, P.y);
    if (s && s.lift) return `l${L.lifts.indexOf(s.lift)}|${Math.round((P.x - s.lift.x) / 3)}|${ph}`;
    return `g|${Math.round(P.x / 3)}|${Math.round(P.y)}|${ph}`;
  };
  const seen = new Map(), Q = [], edges = new Map();
  const push = (P, t, from) => {
    const k = key(P, t);
    if (from != null) { let e = edges.get(k); if (!e) edges.set(k, e = new Set()); e.add(from); }
    if (seen.has(k)) return; seen.set(k, [P, t]); Q.push(k);
  };
  // run inputs (inpAt(frame, P) -> inp) until she settles (stands still, or holds something after the first frames)
  function sim(P0, t0, inpAt, maxF) {
    const P = clone(P0); let t = t0;
    for (let f = 0; f < maxF; f++) {
      t++; Ph.setTime(L, t);
      const inp = inpAt(f, P); Ph.step(P, inp, L); mark(P);
      if (dead(P)) return null;
      if (f >= 1 && inp.idle && ((P.st === 'ground' && Math.abs(P.vx) < 0.01) || P.st === 'vine' || P.st === 'bar' || P.st === 'swing')) return [P, t];
    }
    return [P, t];
  }
  // a script: hold the given input for n frames, then let go of everything until she settles
  const run = (P, t, inp, n, max) => sim(P, t, (f, Q2) => {
    if (f < n) return Object.assign({}, inp, { jp: inp.jp && f === 0 });
    return { idle: true, l: inp.keep && inp.l && Q2.st === 'air', r: inp.keep && inp.r && Q2.st === 'air', jh: inp.jh && f < (inp.jhN || 40) };
  }, max || 260);
  const moving = per > 1;
  { const P = Ph.newPlayer(L); Ph.setTime(L, 0); mark(P); push(P, 0, null); }
  let n = 0;
  while (Q.length) {
    const k0 = Q.shift(); const [P, t] = seen.get(k0); n++;
    Ph.setTime(L, t); mark(P);
    const go = (r) => { if (r) push(r[0], r[1], k0); };
    if (moving) for (const w of [8, 24, 64]) go(sim(P, t, (f) => ({ idle: f >= w - 1 }), w + 200));
    if (P.st === 'ground') {
      for (const d of [-1, 1]) for (const hold of [3, 8, 20, 48]) go(run(P, t, { l: d < 0, r: d > 0 }, hold));
      for (const d of [-1, 0, 1]) for (const jhN of [3, 9, 40]) for (const runUp of (d ? [0, 1] : [0])) for (const late of (d ? [0, 10] : [0])) {
        const P1 = clone(P); if (runUp) P1.vx = d * K.WALK;
        go(sim(P1, t, (f, Q2) => { const on = f === 0 || Q2.st === 'air'; const dir = on && f >= late; return { l: d < 0 && dir, r: d > 0 && dir, jp: f === 0, jh: f < jhN, idle: f > 0 && Q2.st !== 'air' }; }, 260));
        // hold ↑ through the jump (no difference to catching, but turns into a vine grab on landing near one)
      }
      go(run(P, t, { u: true }, 2)); go(run(P, t, { d: true, jp: true }, 2));
    } else if (P.st === 'vine') {
      for (const dir of ['u', 'd']) for (const n2 of [6, 18, 48, 120]) go(run(P, t, { [dir]: true }, n2));
      for (const s of ['l', 'r']) { go(run(P, t, { [s]: true }, 1)); for (const n2 of [12, 40]) go(sim(P, t, (f) => f === 0 ? { [s]: true } : f < n2 ? { u: true } : { idle: true }, n2 + 200)); }
      for (const d of [-1, 0, 1]) for (const jhN of [4, 40]) go(sim(P, t, (f, Q2) => ({ jp: f === 0, l: d < 0 && (f === 0 || Q2.st === 'air'), r: d > 0 && (f === 0 || Q2.st === 'air'), jh: f < jhN, idle: f > 0 && Q2.st !== 'air' }), 260));
    } else if (P.st === 'bar') {
      for (const d of [-1, 1]) for (const n2 of [6, 24, 80]) go(run(P, t, { l: d < 0, r: d > 0 }, n2));
      for (const d of [-1, 0, 1]) go(sim(P, t, (f, Q2) => ({ jp: f === 0, l: d < 0 && Q2.st === 'air', r: d > 0 && Q2.st === 'air', jh: true, idle: f > 0 && Q2.st !== 'air' }), 260));
      go(run(P, t, { d: true }, 2)); go(run(P, t, { u: true }, 2));
    } else if (P.st === 'swing') {
      for (const dir of ['u', 'd']) for (const n2 of [8, 30]) go(run(P, t, { [dir]: true }, n2));
      for (const d of [-1, 0, 1]) go(sim(P, t, (f, Q2) => ({ jp: f === 0, l: d < 0 && Q2.st === 'air', r: d > 0 && Q2.st === 'air', jh: true, idle: f > 0 && Q2.st !== 'air' }), 260));
      if (!moving) for (const w of [8, 24]) go(sim(P, t, (f) => ({ idle: f >= w - 1 }), w + 200));
    }
  }
  // no soft lock: every place can get back to the start (walk the edges backwards from the start's places)
  const startX = L.start.x, startY = L.start.y, back = new Set(), BQ = [];
  for (const [k, [P]] of seen) if (P.st === 'ground' && Math.abs(P.x - startX) < 10 && P.y === startY) { back.add(k); BQ.push(k); }
  while (BQ.length) { const k = BQ.shift(); const e = edges.get(k); if (e) for (const f of e) if (!back.has(f)) { back.add(f); BQ.push(f); } }
  const trap = [];
  for (const [k, [P]] of seen) if (!back.has(k)) { const s = `(${(P.x / 8).toFixed(1)},${(P.y / 8).toFixed(1)} ${P.st})`; if (!trap.includes(s)) trap.push(s); }
  const miss = [];
  L.dango.forEach((d, i) => { if (!got.has(i)) miss.push(`dango(${((d.x - 4) / 8)},${(d.y / 8).toFixed(1)})`); });
  L.fruit.forEach((d, i) => { if (!fruit.has(i)) miss.push(`fruit(${d.x},${d.y})`); });
  L.fans.forEach((d, i) => { if (!fans.has(i)) miss.push(`fan(${(d.x - 4) / 8},${d.y / 8})`); });
  L.items.forEach((d, i) => { if (!items.has(i)) miss.push(`item(${(d.x - 4) / 8},${d.y / 8})`); });
  if (L.goal && !goal) miss.push('GOAL');
  // what the search cannot see: a spider's thread. Nothing to take may hang in its path (it would be a trap in play)
  for (const sp of L.spawns) if (sp.type === 'spider') {
    const y0 = sp.y, y1 = (sp.y1 || 150) + 6 + 14;
    L.dango.forEach(d => { if (Math.abs(d.x - sp.x) < 16 && d.y > y0 && d.y - 14 < y1) miss.push(`dango(${(d.x - 4) / 8},${(d.y / 8).toFixed(1)}) ON SPIDER THREAD`); });
    L.fruit.forEach(d => { if (Math.abs(d.x - sp.x) < 14 && d.y > y0 && d.y - 14 < y1) miss.push(`fruit(${d.x},${d.y}) ON SPIDER THREAD`); });
  }
  return { ok: !miss.length && !trap.length, states: seen.size, dango: `${got.size}/${L.dango.length}`, miss, trap: trap.slice(0, 8).concat(trap.length > 8 ? ['…+' + (trap.length - 8)] : []), ms: Date.now() - t1 };
}
