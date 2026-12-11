// SHADOWPLAY route check (claude/bitbox-shadow-spec.md §3): play every stage's written way through (stages.js sol) with
// the game's own physics — the lamp, the moving toys, Kage — and fail if Kage falls, gets stuck, or a step does not do
// what it says. Every stage is played several times, starting the toys' motion at different moments, so no step needs
// a frame-perfect moment. Monsters are not in this check.
//   node tools/bitbox-shadow-check.js [-v] [stage]
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { console, Math, Error, Array, Object, Uint8Array }; sb.globalThis = sb; vm.createContext(sb);
for (const f of ['physics.js', 'stages.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../bitbox/games/shadow', f), 'utf8'), sb, { filename: f });
const Ph = sb.ShadowPhys, ST = sb.ShadowStages, verbose = process.argv.includes('-v');
const only = process.argv.find(a => /^\d+$/.test(a));
const PHASES = process.env.PH ? [+process.env.PH] : [0, 70, 140, 230, 330];
let bad = 0;

function play(L, phase, log) {
  const Wd = Ph.world(L); Wd.st.t = phase;
  const P = Wd.P, pl = Ph.pilot(L), hist = [];
  const camX = () => Math.max(0, Math.min(L.W - 320, P.x - 120));
  let last = -1;
  for (let f = 0; f < 20000; f++) {
    let inp;
    try { inp = pl(Wd); } catch (e) { if (process.env.TRACE) console.log(hist.join('\n')); return '#' + e.step + ' ' + JSON.stringify(L.sol[e.step]) + ': ' + e.message; }
    if (log && pl.step() !== last) { if (last >= 0) console.log('  #' + last + ' ' + JSON.stringify(L.sol[last]) + ' -> x ' + P.x.toFixed(1) + ' y ' + P.y.toFixed(0) + ' f ' + f); last = pl.step(); }
    if (inp === null) break;
    const ev = Ph.tick(Wd, inp, camX());
    let sur = ''; if (process.env.TRACE) { const xi = Math.round(P.x); for (let y = Math.max(0, Math.round(P.y) - 12); y < Math.min(224, Math.round(P.y) + 12); y++) { const v = Ph.at(Wd.M, xi, y); if (v && !Ph.at(Wd.M, xi, y - 1)) sur += ' surf ' + y + '(' + v + ')'; } }
    hist.push(sur + ' ' + f + ' x ' + P.x.toFixed(1) + ' y ' + P.y.toFixed(1) + ' vy ' + P.vy.toFixed(2) + ' g ' + P.gnd + ' in ' + Object.keys(inp).join('') + ' ' + JSON.stringify(ev)); if (hist.length > 40) hist.shift();
    const why = ev.fall || P.y > 230 ? 'fell at x ' + P.x.toFixed(0) : P.squeezed ? 'squeezed at x ' + P.x.toFixed(0) : null;
    if (why) { if (process.env.TRACE) console.log(hist.join('\n')); return '#' + pl.step() + ' ' + JSON.stringify(L.sol[pl.step()]) + ': ' + why; }
  }
  // a boss stage ends at the arena: the way there must be clear (the fight itself is not in this check)
  if (L.boss) return P.x >= L.boss.arena + 30 && P.gnd ? null : 'ends at ' + P.x.toFixed(0) + ',' + P.y.toFixed(0) + ', not in the arena';
  const gx = L.goal[0], gy = L.goal[1];
  if (Math.abs(P.x - gx) > 40 || Math.abs(P.y - gy) > 4) return 'ends at ' + P.x.toFixed(0) + ',' + P.y.toFixed(0) + ', not at the goal ' + gx + ',' + gy;
  return null;
}
for (let i = 0; i < ST.count; i++) {
  if (only != null && +only !== i + 1) continue;
  const res = PHASES.map(ph => play(ST.build(i), ph, verbose && ph === 0));
  const fails = res.map((r, k) => r ? 'phase ' + PHASES[k] + ': ' + r : null).filter(Boolean);
  console.log('stage ' + (i + 1) + ' ' + ST.DEFS[i].name + (fails.length ? ' FAIL\n  ' + fails.join('\n  ') : ' ok'));
  bad += fails.length;
}
process.exit(bad ? 1 : 0);
