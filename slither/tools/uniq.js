// すうじループ — the uniqueness re-check of every shipped puzzle, resumable and in chunks (a busy machine): node slither/tools/uniq.js [from] [to]
// results appended to $UNIQ_OUT (default /tmp/slither-uniq.jsonl); a puzzle already in it is skipped
// plain search with the counting rules (tier 1); a puzzle whose search grows past 4000 branches is counted again with tier 2
// (local enumeration of corner pairs and no-small-loop: both sound) and marked so
const E = require('../engine.js'), fs = require('fs');
const S = require('../stages.json'), D = require('../daily.json'), V = require('../variants.json');
const all = []; S.levels.forEach((L, l) => L.s.forEach((J, i) => all.push([`${l + 1}-${i + 1}`, J]))); ['e', 'm', 'h', 'e2'].forEach(k => (D[k] || []).forEach((J, i) => all.push([`d${k}${i}`, J]))); V.sets.forEach(s => s.s.forEach((J, i) => all.push([`v${s.k}${i}`, J])));
const OUT = process.env.UNIQ_OUT || '/tmp/slither-uniq.jsonl', done = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l).k) : []);
function count(P, tier, budget) {
  let found = 0, sol = null, nodes = 0, over = false;
  const rec = S0 => { if (found >= 2 || over) return; if (++nodes > budget) { over = true; return; }
    const r = E.run(P, S0, tier); if (r === 'x') return; if (r === 'solved') { found++; if (!sol) sol = S0.E.slice(); return; }
    let e = -1; for (let i = 0; i < S0.E.length; i++) if (S0.E[i] === 0) { e = i; break; }
    for (const v of [1, 2]) { const T = E.cloneState(S0); T.E[e] = v; rec(T); } };
  rec(E.newState(P)); return { n: found, sol, over, nodes };
}
const from = +process.argv[2] || 0, to = +process.argv[3] || all.length;
for (let i = from; i < Math.min(to, all.length); i++) {
  const [k, J] = all[i]; if (done.has(k)) continue;
  const P = E.parse(J), t0 = Date.now();
  let c = count(P, 1, 4000), tier = 1; if (c.over) { c = count(P, 2, 200000); tier = 2; }
  const same = c.sol && E.solEncode(Uint8Array.from(c.sol, v => v === 1 ? 1 : 0)) === J.s;
  fs.appendFileSync(OUT, JSON.stringify({ k, n: c.n, ok: c.n === 1 && same && !c.over, tier, nodes: c.nodes, ms: Date.now() - t0 }) + '\n');
}
console.log('chunk done', from, to);
