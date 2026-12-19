#!/usr/bin/env node
/* まぜまぜポーション — build variants.json: 5 rule sets × 80 puzzles (変わり種): lim 手数せいげん · size いろいろなびん · one ひとしずく ·
   time タイムアタック · mix まぜこぜ (tools/vrules.js). Each set rises in four steps of twenty (more colours; the limits tighter).
   Every puzzle is solvable, its fewest pours known (o), and fun (q ≥ 70).
   node puzzle/potion/tools/gen-variants.js            (→ puzzle/potion/variants.json)
   node puzzle/potion/tools/gen-variants.js --tut      (the five tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const V = require(path.join(__dirname, 'vrules.js'));
const G = require(path.join(__dirname, 'gen-stages.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEPK = { lim: [5, 6, 7, 8], size: [4, 5, 6, 7], one: [4, 5, 6, 7], time: [5, 6, 7, 8], mix: [4, 5, 6, 7] };
function buildSet(k) {
  const s = [], ST = path.join(__dirname, '..', 'stages.json'), seen = new Set(fs.existsSync(ST) ? JSON.parse(fs.readFileSync(ST, 'utf8')).levels.flatMap(L => L.s.map(G.key)) : []);
  STEPK[k].forEach((K, i) => {
    const cfg = V.RULE[k](K), pool = [];
    let seed = E.hash('potion-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 3 && tries++ < 3000) {
      const J = E.generate(seed++, cfg, 6); if (!J || J.q < MINQ) continue;
      const kk = G.key(J); if (seen.has(kk) || !V.uses(k, J)) continue;
      delete J.M; seen.add(kk); pool.push(J);
    }
    if (pool.length < PER) throw new Error(k + ' step ' + (i + 1) + ': only ' + pool.length);
    pool.sort((a, b) => a.d - b.d);
    for (let j = 0; j < PER; j++) { const a = Math.floor(j * pool.length / PER), b = Math.max(a + 1, Math.floor((j + 1) * pool.length / PER));
      const J = pool.slice(a, b).sort((x, y) => y.q - x.q)[0]; J.kk = E.LET[J.kk] || 'm'; s.push(V.finish(k, J, i)); }
    console.error(k, 'step', i + 1, 'pool', pool.length);
  });
  return s;
}
function tut(k) {
  const cfg = V.RULE[k](3);
  for (let s = 0; s < 4000; s++) { const J = E.generate(E.hash('vt:' + k + ':' + s), cfg, 5); if (!J || !V.uses(k, J) || J.o < 5 || J.o > 9) continue;
    J.kk = E.LET[J.kk] || 'm'; const o = V.finish(k, J, 0); delete o.d; delete o.q; delete o.kk; if (o.tl) o.tl = 45; return o; }
  throw new Error('no tut ' + k);
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(V.RULE).forEach(k => { o[k] = tut(k); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(V.RULE), out = {}; let at = 0; const cpu = +(args.includes('--cpu') ? args[args.indexOf('--cpu') + 1] : 3);
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
