#!/usr/bin/env node
/* ともしびギャラリー — checks: every stage / variant / daily puzzle has exactly one answer, a person can reach it with its techniques, its
   rule is really there; the rules course's boards need their page's technique; the tutorial boards of the variants are sound; the
   words exist in all 14 languages; a full play (the answer set lamp by lamp) clears; the daily builds on the device the same twice.
   node gallery/tools/test.js  [--quick: every 7th puzzle] */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const QUICK = process.argv.includes('--quick');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const hasRule = (J, r) => r === 'ped' ? /p/.test(J.b) : r === 'mir' ? /[lr]/.test(J.b) : r === 'n8' ? !!J.n8 : r === 'mix' ? /p/.test(J.b) && /[lr]/.test(J.b) : true;
function sound(J, lab, need, deep) {
  const P = E.parse(J), L = E.solveLogic(P); ok(L.ok, lab + ' logic');
  if (need) ok(hasRule(J, need), lab + ' has ' + need);
  if (deep) { const c = E.countSolutions(P, 2, 4e6); ok(c.n === 1 && !c.aborted, lab + ' one answer (' + c.n + ')'); }
  if (L.ok) { const st = E.newState(P); for (let i = 0; i < P.N; i++) if (L.s[i] === 2) E.set(P, st, i, 2); ok(E.done(P, st), lab + ' clears'); }
  return L;
}
const S = rd('stages.json'); let ns = 0;
S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; if (QUICK && s % 7) return; const L = sound(J, `L${l + 1}-${s + 1}`, 0, true); const top = 'fnlct'.indexOf(Lv.r.slice(-1)) + 1; ok(L.maxT <= top, `L${l + 1}-${s + 1} techniques ≤ ${Lv.r}`); ok(J.tm > 0, 'tm'); }); });
const seen = new Set(), key = J => [J.n, J.b, J.n8 || 0].join('|');
S.levels.forEach(L => L.s.forEach(J => { ok(!seen.has(key(J)), 'dup stage'); seen.add(key(J)); }));
let nv = 0;
if (fs.existsSync(path.join(__dirname, '..', 'variants.json'))) { const V = rd('variants.json');
  V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; ok(!seen.has(key(J)), 'dup variant'); seen.add(key(J)); if (QUICK && i % 7) return; sound(J, st.k + '-' + (i + 1), st.k === 'time' ? 0 : st.k, true); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); }); }); }
if (fs.existsSync(path.join(__dirname, '..', 'daily.json'))) { const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length >= 300, 'daily ' + k); D[k].forEach((J, i) => { if (i % 12 === 0) sound(J, 'daily ' + k + i, 0, true); ok('fnlct'.includes(J.kk), 'daily kk'); }); }); }
if (fs.existsSync(path.join(__dirname, '..', 'daily-var.json'))) { const D = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(D[t][r] && D[t][r].length === 32, 'dvar ' + t + ' ' + r); (D[t][r] || []).forEach((J, i) => { if (i % 4 === 0) sound(J, `dvar ${t} ${r}${i}`, r, true); }); })); }
// the rules course
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
const TQ = { b1: 1, b2: 2, f: 1, n: 2, l: 3, c: 4, t: 5 };
Object.keys(PZ).forEach(k => { const L = sound(PZ[k], 'rules ' + k, 0, true); if (TQ[k]) ok(L.maxT === TQ[k], 'rules ' + k + ' needs technique ' + TQ[k] + ' (got ' + L.maxT + ')'); });
// the variants' tutorial boards (app.js VTUT)
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['ped', 'n8', 'mir', 'time', 'mix'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) sound(T[k], 'vtut ' + k, k === 'time' ? 0 : k, true); }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.GALLERY_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'h.size', 'rule.f', 'rule.n', 'rule.l', 'rule.c', 'rule.t', 'g.lamp', 'g.hint.trial', 'g.hint.only', 'g.hint.shadeN', 'v.ped', 'v.n8.l', 'v.mir.d', 'v.mix.s', 'v.time', 'pal.oak', 'pal.night', 's.sf', 's.ax', 'lv.1', 'lv.20'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
// the daily, built on the device, is the same twice
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
