// BITBOX FIZZ FORCE: prove that every cap, can, heart and the boss room of every stage can be reached with the game's
// own physics (bitbox/games/fizz/physics.js). Breadth-first search over standing positions; each action is simulated
// frame by frame: walks, standing and running jumps (short and full, left / right / none, a change of direction on the
// way), drop-through, riding the steam vents, and flights on the can: from the ground or a jump, spraying down or
// down-and-back (and switching between them), all of a full can or part of it. Pip can always shake the can full on
// the ground, so every flight starts full; shaking in the air is left out. Enemies are left out; crates count as solid
// (no item may need one broken); syrup and spikes end the try.
//   node tools/bitbox-fizz-reach.js [stageNumber] [--nospray]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Uint8Array, Object, Array, Error }; sb.window = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/fizz', f), 'utf8'), sb);
const Ph = sb.FizzPhys, ST = sb.FizzStages, T = Ph.T, TS = Ph.TS;
const only = +process.argv[2] || 0, noSpray = process.argv.includes('--nospray');
let bad = 0;
const PICK = ['can', 'cap', 'gold', 'heart', 'oneup'];
ST.forEach((def, si) => {
  if (only && only !== si + 1) return;
  const L = Ph.makeLevel(def);
  const items = L.ents.filter(e => PICK.includes(e.type)), got = new Set(); let boss = false, maxX = 0;
  const seen = new Set(), Q = [];
  const key = P => `${Math.round(P.x / 3)}|${P.y}`;
  const push = P => { const k = key(P); if (seen.has(k)) return; seen.add(k); Q.push(P); };
  const hazard = P => {
    const c0 = Math.floor((P.x - 4) / TS), c1 = Math.floor((P.x + 4) / TS), r0 = Math.floor((P.y - 18) / TS), r1 = Math.floor((P.y - 1) / TS);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const v = Ph.tile(L, c, r); if (v === T.SYRUP || v === T.SPIKE) return true; }
    return P.y > 13 * TS + 8;
  };
  const mark = P => {
    items.forEach((e, i) => { if (Math.abs(P.x - e.x) < 12 && P.y - 20 < e.y && P.y > e.y - 16) got.add(i); });
    if (L.boss && P.x > L.boss.x + 24) boss = true;
    if (P.x > maxX) maxX = P.x;
  };
  const clone = P => Object.assign({}, P);
  function sim(P0, inpAt, maxF) {
    const P = clone(P0); let fz = Ph.PRESS_MAX;
    for (let f = 0; f < maxF; f++) {
      const inp = inpAt(f, P);
      if (inp.spray && fz <= 0) inp.spray = false;
      inp.pow = fz / Ph.PRESS_MAX; if (inp.spray) fz -= Ph.K.DRAIN;
      Ph.step(P, inp, L);
      if (hazard(P)) return null;
      mark(P);
      if (f > 2 && P.st === 'ground' && Math.abs(P.vx) < 0.05) return P;
    }
    return P.st === 'ground' ? P : null;
  }
  const start = Ph.newPlayer(L); push(start); mark(start);
  const turnAt = [-1, 10, 24, 40];
  // spray plans: [aim before the switch, aim after, switch frame]; aims are 'D' (down) or 'B' (down and back)
  const PLANS = [['D', 'D', -1], ['B', 'B', -1], ['D', 'B', 30], ['D', 'B', 60], ['B', 'D', 30], ['D', 'N', 40], ['D', 'N', 80]];
  while (Q.length) {
    const P = Q.shift();
    for (const d of [-1, 1]) {
      // walk until something changes (a floor ends, a wall) — a short walk and a long one
      for (const n of [6, 16, 40]) { const R = sim(P, f => ({ l: d < 0 && f < n, r: d > 0 && f < n }), n + 120); if (R) push(R); }
    }
    // drop through a catwalk
    if (Ph.tile(L, Math.floor(P.x / TS), P.y / TS) === T.PLAT) { const R = sim(P, f => ({ d: f < 3, jp: f === 0, jh: false }), 200); if (R) push(R); }
    for (const run of [0, 1]) for (const d of [-1, 0, 1]) for (const hold of [4, 40]) for (const tt of turnAt) for (const d2 of tt < 0 ? [d] : [-1, 0, 1].filter(x => x !== d)) {
      if (run && !d) continue;
      const pre = run ? 10 : 0;
      const R = sim(P, (f) => {
        const k = f - pre, dd = k >= 0 && tt >= 0 && k >= tt ? d2 : d;
        return { l: dd < 0, r: dd > 0, jp: k === 0, jh: k >= 0 && k < hold };
      }, 320);
      if (R) push(R);
    }
    if (!noSpray) for (const jump of [0, 1]) for (const d of [-1, 1]) for (const at of [0, 12, 24]) for (const [a1, a2, sw] of PLANS) {
      if (!jump && at) continue;
      // flying toward d: 'B' sprays down and away from d (the push goes up and toward d); after it, drift toward d
      const R = sim(P, (f) => {
        const k = f - at, a = k < 0 ? null : sw >= 0 && k >= sw ? a2 : a1;
        if (!a || a === 'N') return { l: d < 0, r: d > 0, jp: jump && f === 0, jh: jump && f < 40 };
        return { d: true, l: a === 'B' && d > 0, r: a === 'B' && d < 0, jp: jump && f === 0, jh: true, spray: true };
      }, 400);
      if (R) push(R);
    }
  }
  const miss = items.map((e, i) => got.has(i) ? null : `${e.type}@${e.c},${e.r}`).filter(Boolean);
  const ok = !miss.length && boss;
  if (!ok) bad++;
  console.log(`${si + 1} ${def.name.padEnd(14)} states ${String(seen.size).padStart(5)}  items ${got.size}/${items.length}  boss ${boss ? 'yes' : 'NO (got to col ' + Math.floor(maxX / TS) + ')'}${miss.length ? '  MISSING ' + miss.join(' ') : ''}`);
});
process.exit(bad ? 1 : 0);
