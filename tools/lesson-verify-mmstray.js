#!/usr/bin/env node
/* claude/lesson-quality.md 追42 (2026-12-12): the morris puzzles (2D and 3D) play on after a wrong move that does not lose at once, and the
   words after the defender's reply say what it did on the board — board/morris/pzwhy.js. Checked here, for every puzzle of the three
   boards: every wrong first move × the engine's reply (JS engine, level 6): the class is the board's fact (cap: the reply took a piece /
   block: the attacker had a mill move onto the reply's point / threat: after the reply the defender has a mill move and had none before /
   free: a move after which the defender has more moves than before / place・move: none of these), and the words exist in the 14 languages with their {n}.
     node tools/lesson-verify-mmstray.js        → prints the classes met and any failure (exit 1 on a failure)
     require('./lesson-verify-mmstray.js').verify() → [{ step, q, msg }] (tools/lesson-facts.js morris) */
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'board/morris/engine.js')), W = require(path.join(ROOT, 'board/morris/pzwhy.js'));
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'], KEYS = ['cap', 'block', 'threat', 'free', 'place', 'move', 'only', 'reachW', 'noreachW', 'reachM', 'noreachM'];
function verify() {
const bad = [], seen = {};
for (const l of LANGS) for (const k of KEYS) { const s = W.T[l] && W.T[l][k]; if (!s) bad.push(`${l}.${k}: missing`); else if (/reach/.test(k) && !s.includes('{n}')) bad.push(`${l}.${k}: no {n}`); }
for (const k of KEYS) { const o = W.OWN.ja[k]; if (!o || !o.length) bad.push(`OWN.ja.${k}: missing`); else if (/reach/.test(k) && o.some(x => !x.includes('{n}'))) bad.push(`OWN.ja.${k}: no {n}`); }
const millMoves = q => q.moves().filter(x => E.mRm(x) !== E.NONE);
for (const [v, f] of [['nine', 'puzzles.json'], ['six', 'puzzles-six.json'], ['twelve', 'puzzles-twelve.json']]) {
  const LIM = +(process.env.LIM || 1e9), D = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/morris', f), 'utf8')), G = E.geom(v); let cnt = 0;
  for (const th of D.themes) for (const [pi, P] of (Array.isArray(th.puzzles) ? th.puzzles : [th.puzzles]).entries()) {
    if (cnt++ >= LIM) break;
    const pos = E.Pos.from(G, P.s), goal = th.goal === 'mill' ? 'mill' : 'win', tag = `${v} ${th.id} #${pi + 1}`;
    const sol = goal === 'mill' ? E.mill(v, P.s, [], P.n, false) : E.mate(v, P.s, [], P.n, false);
    const okSet = new Set((sol || []).filter(e => e.need > 0 && e.need <= P.n).map(e => e.m));
    for (const m of pos.moves()) {
      if (okSet.has(m)) continue;
      const mid = pos.clone(); mid.play(m); if (mid.status() !== 0) continue;
      const r = E.think(v, P.s, [m], 6, () => 0.5).move; if (r == null || r < 0) continue;
      const w = W.why(mid, r), t = E.mTo(r), you = 3 - mid.side; seen[w.k] = (seen[w.k] || 0) + 1;
      const z = mid.clone(); z.side = you; const after = mid.clone(); after.play(r); const z2 = after.clone(); z2.side = mid.side;
      const cap = E.mRm(r) !== E.NONE, blk = millMoves(z).some(x => E.mTo(x) === t), thr = millMoves(z2).length > 0 && !millMoves(mid).length;
      const mob = q => new Set(q.moves().map(x => x & 1023)).size, fr = E.mFrom(r) !== E.NONE && !mid.placing() && mob(z2) > mob(mid);
      const want = cap ? 'cap' : blk ? 'block' : thr ? 'threat' : fr ? 'free' : E.mFrom(r) === E.NONE ? 'place' : 'move';
      if (w.k !== want) bad.push(`${tag} ${E.mv ? '' : ''}${m}→${r}: said ${w.k}, the board says ${want}`);
      if (w.only !== (mid.moves().length === 1)) bad.push(`${tag} ${m}→${r}: only is wrong`);
      for (const l of LANGS) { const s = W.say(l, w, true, 2, goal, l === 'ja' ? W.OWN.ja : null, 0); if (!s || /\{|undefined/.test(s)) bad.push(`${tag} ${l}: ${s}`); }
    }
  }
}
return { bad, seen };
}
module.exports = { verify: () => verify().bad.map(msg => ({ step: 'puzzle', q: '-', msg })) };
if (require.main === module) {
  const { bad, seen } = verify();
  console.log('classes met:', JSON.stringify(seen));
  console.log(bad.length ? bad.slice(0, 40).join('\n') + `\n${bad.length} failure(s)` : 'morris stray words: all hold');
  process.exit(bad.length ? 1 : 0);
}
