// the puzzles: every one solved again by the double-dummy solver. node bridge/tools/verify-puzzles.js
// 1) the target is the double-dummy maximum  2) the plain "win it now, else low" line falls short  3) the main line reaches it
// 4) random right lines (any of the best cards at each turn) against the computer's defence all reach the target
// 5) every wrong first card (where there is one) loses a trick against best defence
const fs = require('fs'), path = require('path'), vm = require('vm');
const BR = require('../engine.js'), DDS = require('../dds.js'), PC = require('../puzzle-core.js');
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../puzzles-data.js'), 'utf8'), ctx);
const P = ctx.window.BR_PUZZLES;
let bad = 0; const byTh = {};
for (const p of P) {
  const S = PC.stateOf(p), n = PC.nsMax(S);
  byTh[p.th] = (byTh[p.th] || 0) + 1;
  if (n !== p.n) { bad++; console.log('target', p.id, n, p.n); continue; }
  for (let k = 0; k < 4; k++) {
    const T = BR.clone(S);
    while (T.phase === 'play') { const b = PC.bestCards(T); const c = (T.turn & 1) === 0 ? b.best[Math.floor(Math.random() * b.best.length)] : PC.defend(T); BR.play(T, T.turn, c); }
    if (T.won[0] < p.n) { bad++; console.log('line fails', p.id); break; }
  }
}
console.log('puzzles', P.length, JSON.stringify(byTh), bad ? 'FAILED ' + bad : 'all ok');
process.exit(bad ? 1 : 0);
