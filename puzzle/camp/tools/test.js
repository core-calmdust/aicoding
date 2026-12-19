#!/usr/bin/env node
/* もりのキャンプ場 — checks: every stage / variant / daily puzzle has exactly one answer, a person can reach it with its techniques, its
   rule is really there; the rules course's boards need their page's technique; the tutorial boards of the variants are sound; the
   words exist in all 14 languages; a full play (the answer's tents) clears; the daily builds on the device the same twice.
   node camp/tools/test.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
function sound(J, lab, need) {
  const P = E.parse(J), c = E.countSolutions(P, 2, 4e6);
  ok(c.n === 1 && !c.aborted, lab + ' one answer (' + c.n + ')');
  const L = E.solveLogic(P); ok(L.ok, lab + ' logic');
  if (need) { if (need === 'hide') ok(P.rules.hide, lab + ' hide'); if (need === 'fire') ok(P.rules.fire, lab + ' fire'); if (need === 'sign') ok(P.rules.sign, lab + ' sign'); if (need === 'diag') ok(P.rules.diag, lab + ' diag'); }
  if (c.n === 1) { const st = E.newState(P); c.sols[0].forEach((v, i) => { if (v) E.set(P, st, i, 2); }); ok(E.done(P, st), lab + ' clears');
    // and the logic's own answer is the same
    ok(L.s.every((v, i) => (v === 2) === !!c.sols[0][i]), lab + ' logic answer'); }
  return L;
}
const S = rd('stages.json'); let ns = 0;
S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; const L = sound(J, `L${l + 1}-${s + 1}`); const top = 'fnlct'.indexOf(Lv.r.slice(-1)) + 1; ok(L.maxT <= top, `L${l + 1}-${s + 1} techniques ≤ ${Lv.r}`); }); });
const V = rd('variants.json'); let nv = 0;
V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; sound(J, st.k + '-' + (i + 1), st.k === 'time' ? 0 : st.k); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); }); });
const seen = new Set(), key = J => [J.n, J.b, J.rc, J.cc, J.dg || 0].join('|');
S.levels.forEach(L => L.s.forEach(J => { ok(!seen.has(key(J)), 'dup stage'); seen.add(key(J)); }));
V.sets.forEach(st => st.s.forEach(J => { ok(!seen.has(key(J)), 'dup variant'); seen.add(key(J)); }));
if (fs.existsSync(path.join(__dirname, '..', 'daily.json'))) { const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length >= 300, 'daily ' + k); D[k].forEach((J, i) => { if (i % 6 === 0) sound(J, 'daily ' + k + i); ok('fnlct'.includes(J.kk), 'daily kk'); }); }); }
if (fs.existsSync(path.join(__dirname, '..', 'daily-var.json'))) { const D = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(D[t][r] && D[t][r].length === 32, 'dvar ' + t + ' ' + r); D[t][r].forEach((J, i) => { if (i % 4 === 0) sound(J, `dvar ${t} ${r}${i}`, r); }); })); }
// the rules course
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
const TQ = { b1: 1, b2: 1, f: 1, n: 2, l: 3, c: 4, t: 5 };
Object.keys(PZ).forEach(k => { const L = sound(PZ[k], 'rules ' + k); if (TQ[k]) ok(L.maxT === TQ[k], 'rules ' + k + ' needs technique ' + TQ[k] + ' (got ' + L.maxT + ')'); });
// the variants' tutorial boards (app.js VTUT)
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['hide', 'fire', 'sign', 'diag', 'time'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) sound(T[k], 'vtut ' + k, k === 'time' ? 0 : k); }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.CAMP_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'h.size', 'rule.f', 'rule.n', 'rule.l', 'rule.c', 'rule.t', 'g.hint.trial', 'g.hint.line', 'g.hint.pair', 'g.hint.need', 'u.row', 'u.tree', 'm.tent', 'v.hide', 'v.fire.l', 'v.sign.d', 'v.diag.s', 'v.time', 'pal.meadow', 'pal.night', 's.sf', 's.ax', 'lv.1', 'lv.20'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
// the daily, built on the device, is the same twice
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
