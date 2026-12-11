// (2026-12-12 担当A, claude/lesson-quality.md 追85・追65) 詰めチェッカーの駒得（N手でg枚得）.
// The solver (board/checkers/engine.c shotDef) counts a gain only where the defender is to move with no capture left (a clean gain).
// A move that wins more and lets one piece be taken back is not a solution then, though the net count reaches g: counted here, every
// gain puzzle × every first move but the answer, by a search that takes the net after the defender's biggest recapture (追85, as
// fanorona's tools/lesson-verify-fanorona.js). Where such moves exist (7 puzzles, 8 moves on 2026-12-12) the words must say the
// clean rule: pz.goalGain and pz.failGain in every language name "with no recapture left" (a marker per language below).
// 追65 (the move-count rules inside a puzzle): the 40-move rule needs 80 plies without a man move or a capture — a puzzle starts the
// count at 0 (Pos.from) and lasts 2n ≤ 14 plies — and a threefold repetition cannot be forced by the defender inside a forced win:
// nothing to count (checked here: every puzzle's 2n < DRAW_PLIES).
// Usage: node tools/lesson-verify-ck85.js   (lesson-verify.js checkers calls verify())
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const MARK = { ja: /取り返されない/, en: /no recapture/, zh: /不被吃回/, 'zh-TW': /不被吃回/, ko: /되잡히지/, es: /recaptur/, fr: /reprise/, pt: /recaptura/, de: /Rückschlag/, hi: /वापस पकड़े/, ar: /تُستردّ|استرداد/, ru: /отыгрыш/, id: /dimakan balik/, tr: /geri alınmadan/ };
function verify(opt) {
  opt = opt || {};
  const E = require(path.join(ROOT, 'board/checkers/engine.js')), ck = opt.ck || require(path.join(ROOT, 'board/checkers/tools/wasm.js')).loadSync();
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/checkers/puzzles.json'), 'utf8'));
  const out = [], add = (step, q, msg) => out.push({ step, q, msg });
  const lead = (p, a) => p.count(a) - p.count(a === 1 ? 2 : 1);
  const defMin = (p, a) => { const L = p.moves(); if (!L.length) return Infinity; if (!p.hasCaps()) return lead(p, a); let m = Infinity; for (const x of L) { const q = p.clone(); q.play(x); m = Math.min(m, lead(q, a)); } return m; };
  let budget;
  const att = (p, k, a, base, g) => { if (k <= 0) return false; for (const x of p.moves()) { if (--budget < 0) throw 'B'; const q = p.clone(); q.play(x); if (def(q, k - 1, a, base, g)) return true; } return false; };
  const def = (p, k, a, base, g) => { const L = p.moves(); if (!L.length || defMin(p, a) - base >= g) return true; if (k <= 0) return false; for (const x of L) { if (--budget < 0) throw 'B'; const q = p.clone(); q.play(x); if (!att(q, k, a, base, g)) return false; } return true; };
  let net = 0;
  for (const T of D.themes) T.puzzles.forEach((P, j) => {
    if (2 * P.n >= E.DRAW_PLIES) add(T.id, j, `追65 ${P.n} moves reach the 40-move rule`);
    if (!P.g) return;
    const p = E.Pos.from(P.s), a = p.side ? 2 : 1, base = lead(p, a);
    const ok = new Set(ck.puzzle(P.s, [], P.n, false, P.g, 0).filter(e => e.need > 0 && e.need <= P.n).map(e => e.m));
    for (const x of p.moves()) { if (ok.has(x)) continue; budget = 3e6; try { const q = p.clone(); q.play(x); if (def(q, P.n - 1, a, base, P.g)) net++; } catch (e) { if (e === 'B') add(T.id, j, `追85 the net search ran out of budget on ${x}`); else throw e; } }
  });
  if (net) { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/checkers/i18n.js'), 'utf8'))(w);
    for (const [l, re] of Object.entries(MARK)) for (const k of ['pz.goalGain', 'pz.failGain']) if (!re.test((w.I18N[l] || {})[k] || '')) add('words', l, `追85 ${net} first moves reach the net gain after a recapture, but ${k} does not say the clean rule`); }
  return { out, net };
}
module.exports = { verify };
if (require.main === module) {
  const r = verify();
  r.out.forEach(o => console.log(`NG ${o.step} ${o.q}: ${o.msg}`));
  console.log(`checkers gain (追85・追65): ${r.net} first moves reach the net gain only after a recapture; ${r.out.length ? r.out.length + ' NG' : 'all hold'}`);
  process.exit(r.out.length ? 1 : 0);
}
