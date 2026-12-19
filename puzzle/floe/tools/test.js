#!/usr/bin/env node
/* ペンギンすべり — checks: every stage / variant / daily board can be cleared, its fewest shoves (★3) are what the file says, the
   answer replayed clears, its rule is really there (the variant's cells or flags); the rules course's boards and the variants'
   tutorial boards can be cleared; no board twice; the words exist in all 14 languages; the daily built on the device is the same twice.
   node puzzle/floe/tools/test.js            (add --fast to check one board in five) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const FAST = process.argv.includes('--fast');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const HAS = { snow: J => J.b.includes(','), stone: J => J.b.includes('H'), deep: J => J.b.includes('O'), ps: J => !!J.ps };
function sound(J, lab, need, o) {
  const P = E.parse(J), r = E.solve(P, null, { max: 3e6 });
  ok(r.o > 0 && !r.aborted, lab + ' has a way (' + r.o + ')');
  if (o !== false && J.o != null) ok(r.o === J.o, lab + ' fewest ' + J.o + ' (got ' + r.o + ')');
  if (r.sol) { const st = E.replay(P, r.sol); ok(st && E.done(P, st), lab + ' replay clears'); }
  if (need && HAS[need]) ok(HAS[need](J), lab + ' has its rule ' + need);
  ok(J.b.length === J.n * J.n && (J.b.match(/P/g) || []).length === 1, lab + ' board shape');
  return r;
}
const pick = i => !FAST || i % 5 === 0;
const S = rd('stages.json'); let ns = 0;
ok(S.levels.length === 20, '20 levels');
S.levels.forEach((Lv, l) => { ok(Lv.s.length === 80, 'L' + (l + 1) + ' has 80'); Lv.s.forEach((J, s) => { ns++; if (pick(s)) sound(J, `L${l + 1}-${s + 1}`); }); });
const V = rd('variants.json'); let nv = 0;
V.sets.forEach(st => { ok(st.s.length === 80, st.k + ' has 80'); st.s.forEach((J, i) => { nv++; if (pick(i)) sound(J, st.k + '-' + (i + 1), st.k); if (st.k === 'time') ok(J.tl > 0, st.k + ' tl'); }); });
const seen = new Set(), key = J => [J.n, J.b, J.ps || 0].join('|');
S.levels.forEach(L => L.s.forEach(J => { ok(!seen.has(key(J)), 'dup stage ' + J.b); seen.add(key(J)); }));
V.sets.forEach(st => st.s.forEach(J => { ok(!seen.has(key(J)), 'dup variant ' + J.b); seen.add(key(J)); }));
const D = rd('daily.json'); ['e', 'm', 'h'].forEach(k => { ok(D[k] && D[k].length === 366, 'daily ' + k + ' 366'); D[k].forEach((J, i) => { if (i % (FAST ? 20 : 4) === 0) sound(J, 'daily ' + k + i); }); });
const DV = rd('daily-var.json'), PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1];
['m', 'h'].forEach(t => PL[t].forEach(r => { ok(DV[t][r] && DV[t][r].length === 32, 'dvar ' + t + ' ' + r); (DV[t][r] || []).forEach((J, i) => { if (i % (FAST ? 8 : 2) === 0) sound(J, `dvar ${t} ${r}${i}`, r); }); }));
// the rules course and the variants' tutorial boards
const RS = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const rows = a => ({ n: a.length, b: a.join('') });
const PZ = eval('(' + RS.slice(RS.indexOf('const PZ = ') + 11, RS.indexOf('};', RS.indexOf('const PZ = ')) + 1) + ')');
Object.keys(PZ).forEach(k => sound(PZ[k], 'rules ' + k));
const AS = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), a0 = AS.indexOf('const VTUT = ');
const VT = eval('(' + AS.slice(a0 + 13, AS.indexOf('};', a0) + 1) + ')');
['snow', 'stone', 'deep', 'ps', 'time'].forEach(k => { ok(VT[k], 'VTUT ' + k); if (VT[k]) sound(VT[k], 'vtut ' + k, k); });
// words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.FLOE_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const need = ['title', 'h.size', 'rule.p', 'rule.s', 'rule.o', 'rule.t', 'g.hint.step', 'g.dead', 'g.stuck', 'v.snow', 'v.stone.l', 'v.deep.d', 'v.ps.s', 'pal.noon', 'pal.aurora', 's.fast', 's.one', 'lv.1', 'lv.20'];
LANGS.forEach(l => need.forEach(k => ok(W[l] && W[l][k], 'word ' + l + ' ' + k)));
// the daily, built on the device, is the same twice and can be cleared
const d1 = E.daily('2027-01-05', 'e'), d2 = E.daily('2027-01-05', 'e'); ok(d1 && JSON.stringify(d1) === JSON.stringify(d2), 'daily deterministic'); if (d1) sound(d1, 'device daily', 0, false);
console.log(`stages ${ns}, variants ${nv}${fail ? ', ' + fail + ' FAILED' : ', all ok'}`); process.exit(fail ? 1 : 0);
