#!/usr/bin/env node
/* SCRAWL — balance simulation. node scrawl/tools/sim.js [--n 200] [--party knight] [--diff 0,1,2,3,4] [--pol smart,naive,random] [--json]
   Plays whole runs with each bot at each difficulty and reports win rate, mean glory, floors reached, rounds. */
const E = require('../engine.js'), AI = require('../ai.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('n', 200), parties = arg('party', 'knight;mage;cleric;rogue;ranger;alchemist;knight,cleric;mage,rogue,cleric;ranger,alchemist').split(';').map(s => s.split(','));
const diffs = arg('diff', '0,1,2,3,4').split(',').map(Number), pols = arg('pol', 'smart,naive,random').split(',');
function mulberry(a) { return () => { let t = (a = (a + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const res = {};
const t0 = Date.now();
for (const pol of pols) for (const d of diffs) {
  let win = 0, gl = 0, fl = 0, rounds = 0, n = 0; const byP = {};
  for (const party of parties) for (let k = 0; k < N; k++) {
    const S = E.newRun({ seed: 1000 + k * 7919 + d * 31, diff: d, party, unlocked: ['ranger', 'alchemist'] });
    AI.playRun(S, pol, mulberry(k * 13 + d));
    const pk = party.join('+'); byP[pk] = byP[pk] || [0, 0]; byP[pk][1]++; if (S.over === 'win') byP[pk][0]++;
    n++; if (S.over === 'win') win++; gl += E.glory(S).total; fl += S.stats.floorsDone; rounds += S.stats.rounds;
  }
  res[pol + ':' + d] = { win: win / n, glory: gl / n, floors: fl / n, rounds: rounds / n };
  const pr = Object.entries(byP).map(([k, [w, m]]) => [k, Math.round(100 * w / m)]), vals = pr.map(x => x[1]);
  console.log(`${pol.padEnd(6)} ${E.D.DIFFS[d].id.padEnd(10)} win ${(100 * win / n).toFixed(1).padStart(5)}%  glory ${(gl / n).toFixed(1).padStart(6)}  floors ${(fl / n).toFixed(2)}  rounds ${(rounds / n).toFixed(1)}  spread ${Math.max(...vals) - Math.min(...vals)}  ${pr.map(x => x.join(':')).join(' ')}`);
}
console.log('time', ((Date.now() - t0) / 1000).toFixed(1) + 's');
if (process.argv.includes('--json')) console.log(JSON.stringify(res));
