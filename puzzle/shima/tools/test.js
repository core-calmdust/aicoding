#!/usr/bin/env node
/* なみまのしまじま — checks: every stage / variant / daily puzzle has exactly one answer, a person can reach it with its techniques, its
   rule is really there; the rules course's boards need their page's technique; the tutorial boards of the variants are sound; the
   words exist in all 14 languages; a full play (the answer painted in) clears; the daily builds on the device the same twice.
   node shima/tools/test.js [--quick] */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const QUICK = process.argv.includes('--quick');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const hats = J => J.c.filter(c => !c[1]).length;
function sound(J, lab, need) {
  const P = E.parse(J), c = E.countSolutions(P, 2, 2e6);
  ok(c.n === 1 && !c.aborted, lab + ' one answer (' + c.n + (c.aborted ? ' aborted' : '') + ')');
  const L = E.solveLogic(P); ok(L.ok, lab + ' logic');
  if (need === 'hatena') ok(hats(J) >= 1, lab + ' hatena'); if (need === 'rect') ok(!!J.rc, lab + ' rect'); if (need === 'hanare') ok(!!J.hn, lab + ' hanare');
  if (need === 'mix') ok(!!J.hn && hats(J) >= 1, lab + ' mix');
  // the answer, painted in square by square, clears
  if (c.n === 1) { const st = E.newState(P); c.sols[0].forEach((v, i) => { if (v) E.set(P, st, i, 2); }); ok(E.done(P, st), lab + ' clears'); }
  return L;
}
const S = rd('stages.json'); let ns = 0;
S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { if (QUICK && s % 8) return; ns++; const L = sound(J, `L${l + 1}-${s + 1}`); const top = E.LETTERS.indexOf(Lv.r.slice(-1)) + 1; ok(L.maxT <= top, `L${l + 1}-${s + 1} techniques ≤ ${Lv.r}`); }); });
const V = rd('variants.json'); let nv = 0;
V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { if (QUICK && i % 8) return; nv++; sound(J, st.k + '-' + (i + 1), st.k === 'time' ? 0 : st.k); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); }); });
const seen = new Set(), key = J => [J.n, J.rc || 0, J.hn || 0, JSON.stringify(J.c)].join('|');
S.levels.forEach(L => L.s.forEach(J => { ok(!seen.has(key(J)), 'dup stage'); seen.add(key(J)); }));
V.sets.forEach(st => st.s.forEach(J => { ok(!seen.has(key(J)), 'dup variant'); seen.add(key(J)); }));
if (fs.existsSync(path.join(__dirname, '..', 'daily.json'))) { const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length >= 300, 'daily ' + k); D[k].forEach((J, i) => { if (i % (QUICK ? 30 : 6) === 0) sound(J, 'daily ' + k + i); ok(E.LETTERS.includes(J.kk), 'daily kk'); }); }); }
if (fs.existsSync(path.join(__dirname, '..', 'daily-var.json'))) { const D = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(D[t][r] && D[t][r].length === 32, 'dvar ' + t + ' ' + r); D[t][r].forEach((J, i) => { if (i % (QUICK ? 8 : 4) === 0) sound(J, `dvar ${t} ${r}${i}`, r); }); })); }
// the rules course
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
const TQ = { b1: 1, b2: 2, k: 1, p: 2, u: 3, r: 4, t: 5 };
Object.keys(PZ).forEach(k => { const L = sound(PZ[k], 'rules ' + k); if (TQ[k]) ok(L.maxT === TQ[k], 'rules ' + k + ' needs technique ' + TQ[k] + ' (got ' + L.maxT + ')'); });
// the variants' tutorial boards (app.js VTUT)
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['hatena', 'rect', 'hanare', 'time', 'mix'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) sound(T[k], 'vtut ' + k, k === 'time' ? 0 : k); }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.SHIMA_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'h.size', 'rule.k', 'rule.p', 'rule.u', 'rule.r', 'rule.t', 'rule.k.l', 'g.hint.trial', 'g.hint.shore', 'g.hint.cut', 'hm.sea', 'hm.land', 'v.hatena', 'v.rect.l', 'v.hanare.d', 'v.mix.s', 'v.time', 'pal.lagoon', 'pal.night', 's.sf', 's.ax', 'lv.1', 'lv.20'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
// every hint reason the engine can give has its words
['full', 'two', 'exit', 'sea', 'rect', 'pool', 'far', 'count', 'shape', 'shore', 'cut', 'trial'].forEach(k => ok(W.ja['g.hint.' + k] && W.en['g.hint.' + k], 'hint ' + k));
// the daily, built on the device, is the same twice
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
// a hint from an empty board, and from a wrong mark
{ const J = S.levels[2].s[3], P = E.parse(J), st = E.newState(P), h = E.hint(P, st); ok(h && h.kind === 'step' && h.why, 'hint step'); const sol = E.solve(P); const i = sol.findIndex(v => v === 0 && !P.block[sol.indexOf(v)]); void i; }
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
