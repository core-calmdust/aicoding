#!/usr/bin/env node
/* まぜまぜポーション — checks: every stage / variant / daily puzzle can be sorted, its stored fewest pours (o) is the A* shortest (a
   sample re-searched), the shortest way laid pour by pour clears; the rule of a variant is really there; no board twice; the rules
   course's and the tutorial boards are sound; the words exist in all 14 languages; the daily built on the device is the same twice.
   node puzzle/potion/tools/test.js [--fast] */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const V = require(path.join(__dirname, 'vrules.js')), G = require(path.join(__dirname, 'gen-stages.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const ex = f => fs.existsSync(path.join(__dirname, '..', f));
const FAST = process.argv.includes('--fast');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
let nCheck = 0;
function sound(J, lab, deep) {
  const P = E.parse(J);
  // layers: every colour the same number of layers; every bottle within its size
  const cnt = {}; P.init.forEach((a, i) => { ok(a.length <= P.cap[i], lab + ' fits'); a.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; }); });
  ok(new Set(Object.values(cnt)).size === 1, lab + ' even colours');
  ok(!E.done(P, E.newState(P)), lab + ' not already sorted');
  if (deep) { nCheck++; const r = E.shortest(P, E.toS(P.init), 3e6); ok(r.len === J.o, lab + ' shortest ' + r.len + ' vs ' + J.o);
    if (r.path) { const st = E.newState(P); r.path.forEach(m => ok(E.pour(P, st, m[0], m[1]) > 0, lab + ' pour')); ok(E.done(P, st), lab + ' clears'); } }
  if (J.lim) ok(J.lim >= J.o, lab + ' limit ≥ fewest');
  return P;
}
const seen = new Set(); let ns = 0, nv = 0;
if (ex('stages.json')) { const S = rd('stages.json');
  ok(S.levels.length === 20, '20 levels');
  S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; sound(J, `L${l + 1}-${s + 1}`, !FAST || s % 10 === 0); ok('mert'.includes(J.kk), 'kk'); ok(Lv.r.includes(J.kk), `L${l + 1}-${s + 1} trick in level`); const k = G.key(J); ok(!seen.has(k), 'dup stage'); seen.add(k); }); }); }
if (ex('variants.json')) { const VV = rd('variants.json');
  VV.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; sound(J, st.k + '-' + (i + 1), !FAST || i % 10 === 0); ok(V.uses(st.k, J), st.k + ' rule'); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); if (st.k === 'lim' || st.k === 'mix') ok(J.lim > 0, st.k + ' lim'); const k = G.key(J) + (J.one ? '1' : ''); ok(!seen.has(k), 'dup variant'); seen.add(k); }); }); }
if (ex('daily.json')) { const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length >= 300, 'daily ' + k); D[k].forEach((J, i) => sound(J, 'daily ' + k + i, i % 12 === 0)); }); }
if (ex('daily-var.json')) { const D = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(D[t][r] && D[t][r].length === 32, 'dvar ' + t + ' ' + r); (D[t][r] || []).forEach((J, i) => { sound(J, `dvar ${t} ${r}${i}`, i % 8 === 0); ok(V.uses(r, J), 'dvar rule ' + r); }); })); }
// the rules course and the tutorial boards
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
Object.keys(PZ).forEach(k => { const P = E.parse(PZ[k]); ok(E.solve(P), 'rules ' + k + ' solvable'); });
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['lim', 'size', 'one', 'time', 'mix'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) sound(T[k], 'vtut ' + k, true); }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.POTION_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'rule.m', 'rule.e', 'rule.r', 'rule.t', 'g.hintBest', 'g.hintStuck', 'v.lim', 'v.size', 'v.one', 'v.mix', 'v.time', 's.fast', 'lv.1', 'lv.20', 'pal.oak', 'pal.sea', 'g.moves', 'g.best'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
console.log(`stages ${ns}, variants ${nv}, shortest re-searched ${nCheck}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
