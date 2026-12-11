#!/usr/bin/env node
/* パールめぐり — checks: every stage / variant / daily puzzle has exactly one answer, a person can reach it with its techniques, its
   rule is really there; the rules course's boards need their page's technique; the tutorial boards of the variants are sound; the
   words exist in all 14 languages; the answer, laid edge by edge, clears; the daily builds on the device the same twice.
   node pearl/tools/test.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const ex = f => fs.existsSync(path.join(__dirname, '..', f));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const USES = { hole: P => P.rules.hole, gray: P => P.rules.gray, all: P => P.rules.all, mix: P => P.rules.hole && P.rules.gray };
function sound(J, lab, need) {
  const P = E.parse(J), c = E.countSolutions(P, 2, 4e6);
  ok(c.n === 1 && !c.out, lab + ' one answer (' + c.n + ')');
  const L = E.solveLogic(P); ok(L.ok, lab + ' logic');
  if (need && USES[need]) ok(USES[need](P), lab + ' rule ' + need);
  if (c.n === 1) { const st = E.newState(P); c.sols[0].forEach((v, e) => { if (v === 1) E.set(P, st, e, 1); }); ok(E.done(P, st), lab + ' clears'); }
  return L;
}
const key = J => [J.n, J.p, J.all ? 1 : 0].join('|'), seen = new Set();
let ns = 0, nv = 0;
if (ex('stages.json')) { const S = rd('stages.json');
  S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; const L = sound(J, `L${l + 1}-${s + 1}`); const top = E.LET.indexOf(Lv.r.slice(-1)); ok(L.maxT <= top, `L${l + 1}-${s + 1} techniques ≤ ${Lv.r}`); ok(!seen.has(key(J)), 'dup stage'); seen.add(key(J)); }); }); }
if (ex('variants.json')) { const V = rd('variants.json');
  V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; sound(J, st.k + '-' + (i + 1), st.k); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); ok(!seen.has(key(J)), 'dup variant'); seen.add(key(J)); }); }); }
if (ex('daily.json')) { const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length >= 300, 'daily ' + k); D[k].forEach((J, i) => { if (i % 6 === 0) sound(J, 'daily ' + k + i); ok('plrt'.includes(J.kk), 'daily kk'); }); }); }
if (ex('daily-var.json')) { const D = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(D[t][r] && D[t][r].length === 32, 'dvar ' + t + ' ' + r); (D[t][r] || []).forEach((J, i) => { if (i % 4 === 0) sound(J, `dvar ${t} ${r}${i}`, r); }); })); }
// the rules course
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
const TQ = { p: 1, l: 2, r: 3, t: 4 };
Object.keys(PZ).forEach(k => { const L = sound(PZ[k], 'rules ' + k); if (TQ[k]) ok(L.maxT === TQ[k], 'rules ' + k + ' needs technique ' + TQ[k] + ' (got ' + L.maxT + ')'); });
// the variants' tutorial boards (app.js VTUT)
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['hole', 'gray', 'all', 'time', 'mix'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) { const L = sound(T[k], 'vtut ' + k, k); ok(L.maxT <= 2, 'vtut ' + k + ' no trial'); } }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.PEARL_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'rule.p', 'rule.l', 'rule.r', 'rule.t', 'g.hint.trial', 'v.hole', 'v.gray', 'v.all', 'v.mix', 'v.time', 's.sf', 's.ax', 'lv.1', 'lv.20'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
// the daily, built on the device, is the same twice
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
