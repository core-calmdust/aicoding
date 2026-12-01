/* さんすうクロス — builds the puzzle files the page plays (2026-12-01)
   node tools/mathcross-build.js
     mathcross/daily.json  : { from: 'YYYY-MM-DD', days: [[easy, normal, hard], …] } (encoded puzzles, one triple a day)
     mathcross/stages.json : { chapters: [[25 encoded puzzles], …] } (claude/mathcross-spec.md, mathcross/pools.js)
   Every puzzle is checked again: the logical solver alone fills it to the stored answer (one answer, no guessing),
   and when it has 14 blanks or fewer, a brute-force count over 1..(level max × 1.5) finds exactly one answer.
   Puzzles are made with fixed seeds, so running it again gives the same files. */
const fs = require('fs'), path = require('path');
const E = require('../mathcross/engine.js'), P = require('../mathcross/pools.js');
const OUT = path.join(__dirname, '..', 'mathcross');
const FROM = '2026-12-01', DAYS = +(process.argv.find((a, i) => i >= 2 && /^\d+$/.test(a)) || 400);
// days already published are kept as they are (records and rankings were made on them): --keep YYYY-MM-DD (default: today)
const KEEP = (() => { const i = process.argv.indexOf('--keep'); if (i > 0) return process.argv[i + 1]; const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const OLD = (() => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'daily.json'), 'utf8')); } catch (e) { return null; } })();
let bad = 0;
function check(p, tag) {   // the strict rule (v3): every blank fixed by the chain, and one answer over 0..4×max (claude/mathcross-spec.md)
  if (!p.meta || E.freeCells(p).length) { bad++; console.log('FREE UNKNOWN', tag); return false; }
  const c = E.countBrute(p, Math.round(E.DIFF[p.diff].max * 4), p.meta.blanks <= 9, 5e6);
  if (c !== 1) { bad++; console.log('BRUTE', c, tag); return false; }
  return true;
}
function make(diff, shapes, seed) {
  for (let salt = 0; salt < 30; salt++) {
    const R = E.rngOf(seed + ':s' + salt), shape = shapes[Math.floor(R() * shapes.length)];
    const p = E.generate({ diff, shape, seed: seed + ':' + salt });
    if (p && p.meta.ok && check(p, seed)) return p;
  }
  throw new Error('no puzzle for ' + seed);
}
const t0 = Date.now();
// stages: shapes cycle through the chapter's list so every shape shows up; the first stages of a chapter are the gentlest
const chapters = P.CHAPTERS.map((ch, c) => {
  const list = [];
  for (let i = 0; i < P.PER; i++) {
    const shape = ch.shapes[i % ch.shapes.length];
    let best = null;
    for (let salt = 0; salt < 30 && !best; salt++) { const p = E.generate({ diff: ch.diff, shape, seed: `mx-stage:${ch.id}:${i}:${salt}` }); if (p && p.meta.ok && check(p, ch.id + i)) best = p; }
    if (!best) throw new Error('stage ' + ch.id + ' ' + i);
    list.push(best);
  }
  // gentle → hard inside the chapter (reasoning work, then blanks)
  list.sort((a, b) => (a.meta.work - b.meta.work) || (a.meta.blanks - b.meta.blanks));
  process.stdout.write(`chapter ${ch.id} done\n`);
  return list.map(E.encode);
});
fs.writeFileSync(path.join(OUT, 'stages.json'), JSON.stringify({ v: 1, chapters }));
const days = [];
const d0 = Date.parse(FROM + 'T00:00:00Z');
for (let k = 0; k < DAYS; k++) {
  const ds = new Date(d0 + k * 864e5).toISOString().slice(0, 10);
  // a published day is kept only when all its puzzles pass the strict check; otherwise it is replaced (correctness first)
  if (OLD && OLD.from === FROM && ds <= KEEP && OLD.days[k] && OLD.days[k].every(c => { const p = E.decode(c); return !E.freeCells(p).length && E.countBrute(p, E.DIFF[p.diff].max * 4, p.meta.blanks <= 9, 5e6) === 1; })) { days.push(OLD.days[k]); continue; }
  if (OLD && ds <= KEEP) console.log('replaced (not unique under the strict rule):', ds);
  days.push(['e', 'm', 'h'].map(lv => E.encode(make(P.DAILY[lv][0], P.DAILY[lv][1], `mx-daily:${ds}:${lv}`))));
  if (k % 50 === 49) process.stdout.write(`daily ${k + 1}\n`);
}
fs.writeFileSync(path.join(OUT, 'daily.json'), JSON.stringify({ v: 1, from: FROM, days }));
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s, problems: ${bad}`);
process.exit(bad ? 1 : 0);
