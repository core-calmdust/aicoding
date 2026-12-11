// (2026-12-12 担当A, claude/lesson-quality.md 追45・追32) mancala: the tips of the intros and hints hold on every problem.
// The tips (board/mancala/i18n.js · i18n-learn.js ls.<id>.intro / hint, the 3D atlas/lessons3d.js MCJ_LS) say which pit to look for; a
// tip that the answer breaks on some problem teaches the wrong move (追45), and an answer that needs a form no text gave is 追32:
//   extra・chain・n_chain・e_chain — 「ストアにぴったり届く穴を、ストアに近い順に」: the answer is the exact pit nearest the store; an
//     answer that reaches the store only after a full lap (13 seeds more) needs the hint to say so (e_chain 2: 14 seeds in pit 6);
//   k_open・k_open6・n_open・e_open — 「ぴったりが最優先、なければ相手にもう一回を与えない手」: an exact pit if there is one, otherwise
//     a move after which the opponent has the fewest exact pits (and that fewest);
//   k_tempo・k_starve・e_keep — 「相手の側に種を落とさない手」: the answer sows no seed into the opponent's row;
//   k_hoard — 「右端の山は持ち続ける」: the answer is not pit 6;
//   e_block — 「赤い丸（相手のぴったりの穴）に種を落とそう」: the answer drops seeds into the most of them;
//   capture・n_cap・s_cap — 「空の穴に止めて横取り」: the answer captures at once.
// No warm-ups (ramp) in the mancala lessons: 追14 has nothing to check beyond the intros (the openings' 「穴3→穴6」 by the engine elsewhere).
// Usage: node tools/lesson-verify-mctips.js   (lesson-verify.js mancala calls verify())
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
function verify(opt) {
  opt = opt || {};
  const E = require(path.join(ROOT, 'board/mancala/engine.js')), D = opt.lessons || require(path.join(ROOT, 'board/mancala/lessons.json'));
  const w = {}; global.window = w; w.I18N = {};
  const fs = require('fs');
  new Function('window', fs.readFileSync(path.join(ROOT, 'board/mancala/i18n.js'), 'utf8'))(w);
  new Function('window', opt.learnSrc || fs.readFileSync(path.join(ROOT, 'board/mancala/i18n-learn.js'), 'utf8'))(w);
  const I = w.I18N, out = [], bad = (id, j, m) => out.push({ step: id, q: j, msg: m });
  const ruleOf = id => id.startsWith('n_') ? 'basic' : id.startsWith('e_') ? 'easy' : id.startsWith('s_') ? 'sunka' : 'kalah';
  const run = (b, k, R) => { const c = Int8Array.from(b), rec = []; const r = Object.assign({}, E.play(c, 0, k, E.RULES[R], rec)); return { c, r, rec }; };
  const oppDrops = (b, k, R) => run(b, k, R).rec.filter(e => e.t === 'drop' && e.at >= 7 && e.at <= 12).map(e => e.at);
  const oppExact = c => [7, 8, 9, 10, 11, 12].filter(i => c[i] > 0 && c[i] === 13 - i);
  for (const s of D.steps) {
    const R = ruleOf(s.id);
    s.problems.forEach((P, j0) => {
      const j = j0 + 1, b = P.b, L = E.legal(Int8Array.from(b), 0, R), A = P.best, ex = L.filter(k => b[k] === 6 - k), lap = L.filter(k => b[k] === 19 - k);
      if (['extra', 'chain', 'n_chain', 'e_chain'].includes(s.id)) {
        const all = ex.length ? ex : lap;
        if (all.length && A !== Math.max(...all)) bad(s.id, j, `追45 the answer pit ${A + 1} is not the exact pit nearest the store (${all.map(k => k + 1)})`);
        if (!ex.length && lap.includes(A)) for (const l of Object.keys(I)) { const h = I[l]['ls.' + s.id + '.hint'] || ''; if (!/13/.test(h)) bad(s.id, j, `追32 the answer goes once around (13 seeds more) but the ${l} hint does not say it`); }
        if (!ex.length && !lap.length && run(b, A, R).r.extra) bad(s.id, j, `追32 the answer is a move again that no tip names`);
      }
      if (['k_open', 'k_open6', 'n_open', 'e_open'].includes(s.id)) {
        if (ex.length) { if (!ex.includes(A)) bad(s.id, j, `追45 an exact pit is there (${ex.map(k => k + 1)}) but the answer is pit ${A + 1}`); }
        else { const n = k => { const x = run(b, k, R); return x.r.extra ? 0 : oppExact(x.c).length; }, m = Math.min(...L.map(n)); if (n(A) !== m) bad(s.id, j, `追45 the answer leaves the opponent ${n(A)} exact pits, another move ${m}`); }
      }
      if (['k_tempo', 'k_starve', 'e_keep'].includes(s.id) && oppDrops(b, A, R).length) bad(s.id, j, `追45 the answer sows ${oppDrops(b, A, R).length} seeds into the opponent's row`);
      if (s.id === 'k_hoard' && A === 5) bad(s.id, j, '追45 the answer breaks up the hoard in pit 6');
      if (s.id === 'e_block') { const oe = oppExact(Int8Array.from(b)), h = k => oppDrops(b, k, R).filter(i => oe.includes(i)).length, m = Math.max(...L.map(h)); if (!oe.length || h(A) !== m || !m) bad(s.id, j, `追45 the answer drops into ${h(A)} of the opponent's exact pits, another move ${m}`); }
      if (['capture', 'n_cap', 's_cap'].includes(s.id) && !run(b, A, R).r.cap) bad(s.id, j, '追45 the answer captures nothing at once');
    });
  }
  delete global.window;
  return out;
}
module.exports = { verify };
if (require.main === module) {
  const r = verify();
  r.forEach(o => console.log(`NG ${o.step} ${o.q}: ${o.msg}`));
  console.log(`mancala tips (追45・追32): ${r.length ? r.length + ' NG' : 'all hold'}`);
  process.exit(r.length ? 1 : 0);
}
