#!/usr/bin/env node
/* ほたるのよる — checks: every stage / variant / daily puzzle can be solved, its fewest taps (m) is right, its technique (kk) is what the
   level asks, its rule is really there; a play that taps the answer clears; the rules course's boards need their page's technique;
   the variants' tutorial boards are sound; the words exist in all 14 languages; the daily built on the device is the same twice.
   node puzzle/hotaru/tools/test.js  [--quick: every 7th puzzle] */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const QUICK = process.argv.includes('--quick');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const hasRule = (J, r) => r === 'pond' ? /x/.test(J.b) : r === 'dia' ? J.k === 'x' : r === 'col3' ? J.q === 3 : r === 'mix' ? /x/.test(J.b) && J.q === 3 : true;
function sound(J, lab, need) {
  const P = E.parse(J), S = E.solveFrom(P); ok(S, lab + ' solvable'); if (!S) return null;
  ok(S.w === J.m, `${lab} fewest taps ${S.w} = m ${J.m}`);
  if (need) ok(hasRule(J, need), lab + ' has ' + need);
  const st = E.newState(P); for (const i of P.cells) for (let k = 0; k < S.x[i]; k++) E.press(P, st, i);
  ok(E.done(P, st), lab + ' clears'); ok(E.moves(st) === J.m, lab + ' taps counted');
  let on = 0; for (const i of P.cells) if (P.init[i]) on++; ok(on > 0, lab + ' starts lit');
  return { P, S, T: E.tech(P, S) };
}
const S = rd('stages.json'); let ns = 0;
S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; if (QUICK && s % 7) return; const r = sound(J, `L${l + 1}-${s + 1}`); if (!r) return;
  ok(E.TNAME[r.T] === J.kk, `L${l + 1}-${s + 1} kk`); ok(Lv.r.includes(J.kk), `L${l + 1}-${s + 1} technique ${J.kk} in ${Lv.r}`); }); });
const seen = new Set(), key = J => [J.n, J.b, J.k || '+', J.q || 2].join('|');
S.levels.forEach(L => L.s.forEach(J => { ok(!seen.has(key(J)), 'dup stage'); seen.add(key(J)); }));
let nv = 0;
const V = rd('variants.json');
V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; ok(!seen.has(key(J)), 'dup variant'); seen.add(key(J)); if (QUICK && i % 7) return; sound(J, st.k + '-' + (i + 1), st.k === 'time' ? 0 : st.k); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); }); });
const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length === 366, 'daily ' + k); D[k].forEach((J, i) => { if (i % 6 === 0) sound(J, 'daily ' + k + i); ok('fdct'.includes(J.kk), 'daily kk'); }); });
const DV = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1]; ['m', 'h'].forEach(t => PL[t].forEach(r => { ok(DV[t][r] && DV[t][r].length === 32, 'dvar ' + t + ' ' + r); (DV[t][r] || []).forEach((J, i) => { if (i % 4 === 0) sound(J, `dvar ${t} ${r}${i}`, r); }); }));
// the rules course
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
const TQ = { b1: 1, b2: 1, f: 1, d: 2, c: 3, t: 4 };
Object.keys(PZ).forEach(k => { const P = E.parse(PZ[k]), S2 = E.solveFrom(P); ok(S2, 'rules ' + k); if (TQ[k]) ok(E.tech(P, S2) === TQ[k], 'rules ' + k + ' needs technique ' + TQ[k] + ' (got ' + E.tech(P, S2) + ')'); });
ok(E.chase(E.parse(PZ.c), 0) === E.solveFrom(E.parse(PZ.c)).w, 'rules c: the chase from the top takes the fewest taps');
ok(E.solveFrom(E.parse(PZ.t)).d === 0, 'rules t: one answer');
// the variants' tutorial boards (app.js VTUT)
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), m = AS.match(/const VTUT = (\{.*\});/);
ok(m, 'VTUT'); if (m) { const T = JSON.parse(m[1]); ['pond', 'dia', 'col3', 'time', 'mix'].forEach(k => { ok(T[k], 'VTUT ' + k); if (T[k]) sound(T[k], 'vtut ' + k, k === 'time' ? 0 : k); }); }
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.HOTARU_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'h.size', 'rule.f', 'rule.d', 'rule.c', 'rule.t', 'rule.t.l', 'g.hint.cross', 'g.hint.cross2', 'g.hint.p', 'g.hint.p2', 'g.taps.u', 'c.taps', 'c.parL', 'c.n2', 'v.pond', 'v.dia.l', 'v.col3.d', 'v.mix.s', 'v.time', 'v.timeup', 'pal.brook', 'pal.dawn', 's.pv', 'lv.1', 'lv.20', 'g.first', 'g.firstPc', 'g.first2'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k] != null && W[l][k] !== '', 'word ' + l + ' ' + k)));
// the daily, built on the device, is the same twice
const d1 = E.daily('2027-01-05', 'h'), d2 = E.daily('2027-01-05', 'h'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic');
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
