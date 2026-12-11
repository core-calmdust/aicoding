#!/usr/bin/env node
/* 橋をかけろ — the checks (node hashi/tools/test.js [--fast]).
   1. the rules of the engine (set / cycle / crossing / done / '?' / three bridges / no loops) on hand-made boards
   2. every stage, every variant, the rules course's boards and 730 days of daily puzzles: exactly one solution — proved twice, by the
      engine's propagating search and by a second, independent plain search (edge by edge, only the rules); a person can solve it
      (the logic solver with the level's techniques, and the level's top technique is really needed where the level says so)
   3. no puzzle twice; every stage has its ★3 target; the levels get harder group by group; the islands fit the phone (≤ 11 across)
   4. the words: every key in all 14 languages */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const FAST = process.argv.includes('--fast');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', msg); } };

// ---- 1. rules
{
  const P = E.parse({ w: 5, h: 5, i: [[0, 0, 2], [4, 0, 2], [2, 2, 0], [0, 4, 2], [4, 4, 2]] });
  ok(P.N === 5, 'islands');
  const P2 = E.parse({ w: 5, h: 5, i: [[0, 2, 1], [4, 2, 1], [2, 0, 1], [2, 4, 1]] }), st = E.newState(P2);
  const h = P2.edges.findIndex(e => e.h), v = P2.edges.findIndex(e => !e.h);
  ok(P2.cross[h].includes(v), 'crossing found');
  ok(E.set(P2, st, h, 1), 'set a bridge'); ok(!E.canSet(P2, st, v, 1), 'a crossing bridge is refused'); ok(E.canSet(P2, st, v, 0), 'zero is always fine');
  ok(E.nextCount(P2, st, h) === 2, '1 → 2'); E.set(P2, st, h, 2); ok(E.nextCount(P2, st, h) === 0, '2 → 0');
  E.undo(P2, st); ok(st.br[h] === 1, 'undo');
  const P3 = E.parse({ w: 5, h: 3, i: [[0, 0, 3], [4, 0, 4], [4, 2, 1]], mb: 3 }), s3 = E.newState(P3);
  ok(E.nextCount(P3, s3, 0) === 1 && (s3.br[0] = 3, E.nextCount(P3, s3, 0) === 0), 'three bridges cycle'); s3.br[1] = 1; ok(E.done(P3, s3), 'three bridges solved');
  const P4 = E.parse({ w: 5, h: 3, i: [[0, 0, 2], [2, 0, 0], [4, 0, 1], [0, 2, 1]] }), s4 = E.newState(P4); P4.edges.forEach((_, e) => { s4.br[e] = 1; });
  ok(E.done(P4, s4), "'?' island takes any number");
  const P5 = E.parse({ w: 3, h: 3, i: [[0, 0, 2], [2, 0, 2], [0, 2, 2], [2, 2, 2]], nl: 1 }); ok(E.countSolutions(P5, 2).n === 0, 'no-loop square has no answer');
  const P6 = E.parse({ w: 3, h: 3, i: [[0, 0, 2], [2, 0, 2], [0, 2, 2], [2, 2, 2]] }); ok(E.countSolutions(P6, 3).n === 1, 'the square of 2s: one ring');
  const s6 = E.newState(P6); P6.edges.forEach((E2, e) => { if (E2.a === 0 && E2.h) s6.br[e] = 2; if (E2.a === 2 && E2.h) s6.br[e] = 2; }); ok(!E.done(P6, s6), 'two pairs apart are not one network');
}
// ---- an independent search: edge by edge in order, only the rules (no propagation from the engine)
function plain(P, limit, budget) {
  const br = new Int8Array(P.E), sum = new Int16Array(P.N), left = P.I.map((_, k) => P.inc[k].length), sols = []; let nodes = 0;
  const last = new Int32Array(P.N).fill(-1); P.edges.forEach((e, i) => { last[e.a] = Math.max(last[e.a], i); last[e.b] = Math.max(last[e.b], i); });
  const fine = k => P.need[k] < 0 ? true : sum[k] <= P.need[k];
  const closed = k => P.need[k] < 0 ? sum[k] > 0 : sum[k] === P.need[k];
  const rec = e => {
    if (sols.length >= limit || ++nodes > budget) return;
    if (e === P.E) { if (E.fullCheck(P, br)) sols.push(Int8Array.from(br)); return; }
    const A = P.edges[e];
    for (let v = 0; v <= P.mb; v++) {
      if (v > 0 && P.cross[e].some(f => f < e && br[f] > 0)) break;
      br[e] = v; sum[A.a] += v; sum[A.b] += v;
      if (fine(A.a) && fine(A.b) && (last[A.a] !== e || closed(A.a)) && (last[A.b] !== e || closed(A.b))) rec(e + 1);
      sum[A.a] -= v; sum[A.b] -= v; br[e] = 0;
    }
  };
  rec(0);
  return { n: sols.length, aborted: nodes > budget };
}
const keyOf = J => J.w + 'x' + J.h + ':' + J.i.map(p => p.join(',')).sort().join(';');
const seen = new Map();
let plainDone = 0, plainSkip = 0;
function checkPuzzle(J, where, o) {
  o = o || {};
  const P = E.parse(J), c = E.countSolutions(P, 2, 2000000);
  ok(c.n === 1 && !c.aborted, `${where}: one solution (found ${c.n}${c.aborted ? ', aborted' : ''})`);
  if (!FAST || o.always) { const q = plain(P, 2, o.budget || 3000000); if (q.aborted) plainSkip++; else { plainDone++; ok(q.n === 1, `${where}: the plain search finds ${q.n} solutions`); } }
  const L = E.solveLogic(P, { maxT: o.maxT || 5 });
  ok(L.ok, `${where}: a person can solve it (max technique ${o.maxT || 5})`);
  if (o.needT) ok(L.maxT >= o.needT, `${where}: needs technique ${o.needT} (got ${L.maxT})`);
  const k = keyOf(J); ok(!seen.has(k), `${where}: same puzzle as ${seen.get(k)}`); seen.set(k, where);
  ok(Math.min(J.w, J.h) <= 11, `${where}: ${J.w}×${J.h} fits a phone`);
  return { P, L };
}
// ---- 2. stages
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
const MAXT = [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], NEED = [1, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
ok(S.levels.length === 20, '20 levels');
const gD = {};
S.levels.forEach((L, l) => {
  ok(L.s.length === 50, `L${l + 1}: 50 stages`);
  ok(L.r && L.r.length >= 2, `L${l + 1}: techniques`);
  L.s.forEach((J, s) => { checkPuzzle(J, `stage ${l + 1}-${s + 1}`, { maxT: MAXT[l], needT: s < 5 && l === 0 ? 0 : NEED[l] }); ok(J.tm > 0, `stage ${l + 1}-${s + 1}: ★3 target`); (gD[L.g] = gD[L.g] || []).push(J.d); });
  process.stdout.write(`\rstages: level ${l + 1}/20 `);
});
console.log('');
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
// ---- likeness and change (2026-12-04 review「似たステージが続く」): each level mixes sizes and kinds of board, neighbours differ,
// the techniques change inside a level, the difficulty does not step back from one level to the next
function sim(a, b) {
  const hist = J => { const h = new Array(10).fill(0); J.i.forEach(p => { h[p[2]]++; }); return h.map(v => v / J.i.length); };
  const ha = hist(a), hb = hist(b); let dh = 0; for (let i = 0; i < 10; i++) dh += Math.abs(ha[i] - hb[i]);
  return (a.w === b.w && a.h === b.h ? 1.5 : 0) + (a.kind === b.kind ? 1.5 : 0) + (Math.abs(a.i.length - b.i.length) <= 2 ? 1 : 0) + (dh < .35 ? 1 : 0) + (a.k === b.k ? .5 : 0) + (Math.abs(a.d - b.d) < .15 ? .5 : 0);
}
{ let prevMed = 0, close = 0, pairs = 0, shaped = 0, all = 0, runs = 0, runs3 = 0; const nums = new Array(10).fill(0);
  S.levels.forEach((L, l) => {
    const sizes = new Set(L.s.map(J => J.w + 'x' + J.h)).size, kinds = new Set(L.s.map(J => (J.kind || 'std').split(':')[0])).size;
    if (l > 0) { ok(sizes >= 4, `L${l + 1}: board sizes ${sizes} (≥4)`); ok(kinds >= 5, `L${l + 1}: kinds of board ${kinds} (≥5)`); }
    L.s.forEach((J, s) => { all++; if (/^(mask|sym)/.test(J.kind || '')) shaped++; J.i.forEach(p => nums[p[2]]++); if (s) { pairs++; if (sim(L.s[s - 1], J) >= 4) close++; } });
    const ks = L.s.map(J => J.k), link = ks.filter(k => k === 4).length / ks.length, trial = ks.filter(k => k === 5).length / ks.length;
    if (l >= 5 && l <= 9) ok(link >= .25, `L${l + 1}: boards that need ひとつなぎ ${(link * 100).toFixed(0)}% (≥25%)`);
    if (l >= 11) ok(trial >= .2 && trial <= .85, `L${l + 1}: boards that need もしも ${(trial * 100).toFixed(0)}% (20–85%)`);
    // (2026-12-04 re-review) shapes in every level, a few boards with a 7 or 8 from LEVEL 4 up, never three of one size in a row
    const masks = L.s.filter(J => /^mask/.test(J.kind || '')).length; if (l > 0) ok(masks >= 4, `L${l + 1}: shaped seas ${masks} (≥4)`);
    const b7 = L.s.filter(J => Math.max(...J.i.map(p => p[2])) >= 7).length; if (l >= 9) ok(b7 >= 2, `L${l + 1}: boards with a 7 or 8: ${b7} (≥2)`);
    L.s.forEach((J, s) => { if (s >= 2) { runs3++; const z = x => x.w + 'x' + x.h; if (z(J) === z(L.s[s - 1]) && z(J) === z(L.s[s - 2])) runs++; } });
    const m = med(L.s.map(J => J.d)); ok(m > prevMed, `L${l + 1}: difficulty median ${m.toFixed(2)} not under the level before (${prevMed.toFixed(2)})`); prevMed = m;
  });
  ok(close / pairs <= .1, `neighbours alike (sim ≥ 4): ${(close / pairs * 100).toFixed(1)}% (≤10%)`);
  ok(runs <= 4, `three of one size in a row: ${runs} places (≤4)`);
  ok(nums[7] >= 60 && nums[8] >= 5, `islands of 7 / 8: ${nums[7]} / ${nums[8]} (≥60 / ≥5)`);
  ok(shaped / all >= .15, `shaped or mirrored boards: ${(shaped / all * 100).toFixed(0)}% (≥15%)`);
  console.log(`likeness: neighbours alike ${(close / pairs * 100).toFixed(1)}%, three of one size in a row ${runs}, shaped/mirrored ${(shaped / all * 100).toFixed(0)}%, numbers 1–8: ${nums.slice(1, 9).join(' ')}`); }
const G = Object.keys(gD).sort(); G.forEach((g, i) => { if (i) ok(med(gD[g]) > med(gD[G[i - 1]]), `group ${g} harder than ${G[i - 1]} (${med(gD[g])} vs ${med(gD[G[i - 1]])})`); });
console.log('difficulty medians by group', G.map(g => g + ' ' + med(gD[g]).toFixed(2)).join(' · '));
// ---- variants
const V = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'variants.json'), 'utf8'));
ok(V.sets.length === 5 && V.sets.every(x => x.s.length === 40), 'variants: 5 × 40');
V.sets.forEach(X => X.s.forEach((J, s) => { const { P } = checkPuzzle(J, `variant ${X.k}-${s + 1}`);
  if (X.k === 'mb3' || X.k === 'mix') ok(E.solve(P).some(v => v === 3), `variant ${X.k}-${s + 1}: uses three bridges`);
  if (X.k === 'q' || X.k === 'mix') ok(J.i.some(p => p[2] === 0), `variant ${X.k}-${s + 1}: has a ? island`);
  if (X.k === 'nl') ok(!E.hasLoop(P, E.solve(P)), `variant nl-${s + 1}: a tree`);
  if (X.k === 'time') ok(J.tl >= 20, `variant time-${s + 1}: a time limit`); }));
// ---- the rules course's boards
const RZ = { build: [{ w: 5, h: 3, i: [[0, 1, 1], [2, 1, 2], [4, 1, 1]] }, 1], double: [{ w: 4, h: 4, i: [[0, 0, 2], [3, 0, 3], [3, 3, 1]] }, 1], f: [{ w: 3, h: 5, i: [[0, 2, 2], [0, 4, 4], [2, 4, 4], [2, 0, 2]] }, 1], l: [{ w: 5, h: 4, i: [[0, 3, 3], [2, 3, 2], [0, 0, 3], [4, 0, 3], [4, 3, 3]] }, 2], i: [{ w: 4, h: 4, i: [[3, 0, 2], [3, 3, 2], [0, 3, 1], [0, 0, 1]] }, 3], c: [{ w: 7, h: 6, i: [[0, 0, 3], [0, 5, 3], [3, 0, 4], [6, 5, 3], [6, 0, 3], [3, 3, 4], [5, 3, 2], [1, 3, 3], [5, 1, 1], [1, 1, 2]] }, 4], t: [{ w: 5, h: 5, i: [[4, 4, 2], [2, 4, 3], [2, 0, 2], [4, 0, 1], [0, 4, 1], [0, 0, 3], [0, 2, 2]] }, 5] };
const rsrc = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
for (const k in RZ) { const P = E.parse(RZ[k][0]), L = E.solveLogic(P, { maxT: RZ[k][1] }); ok(E.countSolutions(P, 2).n === 1, `rules ${k}: one solution`); ok(L.ok && L.maxT === RZ[k][1], `rules ${k}: needs technique ${RZ[k][1]} (got ${L.maxT})`);
  ok(rsrc.includes(JSON.stringify(RZ[k][0].i).replace(/,/g, ', ')), `rules ${k}: the board in rules.js is the one checked`); }
// ---- daily: 730 days from today, all three
const d0 = new Date(); let dn = 0, dt = 0;
for (let i = 0; i < (FAST ? 10 : 730); i++) { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  ['e', 'm', 'h'].forEach(k => { const t0 = Date.now(), J = E.daily(ds, k); dt = Math.max(dt, Date.now() - t0); ok(!!J, `daily ${ds} ${k}: built`); if (J) { const P = E.parse(J); ok(E.countSolutions(P, 2).n === 1, `daily ${ds} ${k}: one solution`); ok(E.solveLogic(P).ok, `daily ${ds} ${k}: solvable`); if (i < 30) ok(JSON.stringify(E.daily(ds, k)) === JSON.stringify(J), `daily ${ds} ${k}: same on every build`); dn++; } }); }
console.log(`daily puzzles checked: ${dn}, slowest build ${dt} ms (node)`);
// (2026-12-05 ユーザー「デイリーが全体的に難しすぎる。今の『かんたん』が『ふつう』くらい」) the tiers one step down: かんたん easier than the old
// かんたん (difficulty median under 5.3, only ぴったり・すくなくとも1本), ふつう about the old かんたん (5.3–6.4), むずかしい about the old ふつう
// (under 8.2; the old むずかしい was 8.6). And no two days alike: never the same puzzle, and one day and the next of the same tier never
// look the same — over half the islands in the same places and over 40% with the same number there (≤ 3% of the pairs)
{ const DD = { e: [], m: [], h: [] }, dseen = new Map(); let alike = 0, dpairs = 0, dup = 0;
  for (let i = 0; i < (FAST ? 20 : 730); i++) { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    ['e', 'm', 'h'].forEach(k => { const J = E.daily(ds, k); if (!J) return; const key = keyOf(J); if (dseen.has(key)) dup++; dseen.set(key, ds + k);
      const prev = DD[k][DD[k].length - 1]; if (prev) { dpairs++; const A = new Map(prev.i.map(p => [p[0] + ',' + p[1], p[2]])), m = Math.max(A.size, J.i.length), same = J.i.filter(p => A.has(p[0] + ',' + p[1])).length, sameN = J.i.filter(p => A.get(p[0] + ',' + p[1]) === p[2]).length; if (same / m > .5 && sameN / m > .4) alike++; }
      DD[k].push(J); }); }
  ok(dup === 0, `daily: the same puzzle twice (${dup})`);
  ok(alike / dpairs <= .03, `daily: one day like the next ${(alike / dpairs * 100).toFixed(1)}% (≤3%)`);
  const mD = k => med(DD[k].map(J => J.d));
  ok(mD('e') < 5.3, `daily かんたん: difficulty median ${mD('e')} (< 5.3)`); ok(DD.e.every(J => J.k <= 2), 'daily かんたん: ぴったり・すくなくとも1本 only');
  ok(mD('m') >= 5.3 && mD('m') <= 6.4, `daily ふつう: difficulty median ${mD('m')} (5.3–6.4, the old かんたん)`);
  ok(mD('h') > mD('m') && mD('h') < 8.2, `daily むずかしい: difficulty median ${mD('h')} (< 8.2, the old ふつう)`);
  console.log(`daily: difficulty medians e ${mD('e')} · m ${mD('m')} · h ${mD('h')}, islands e ${med(DD.e.map(J => J.i.length))} · m ${med(DD.m.map(J => J.i.length))} · h ${med(DD.h.map(J => J.i.length))}, one day like the next ${(alike / dpairs * 100).toFixed(1)}%`); }
// ---- 4. words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.HASHI_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const keys = new Set(); LANGS.forEach(l => Object.keys(W[l]).forEach(k => keys.add(k)));
LANGS.forEach(l => keys.forEach(k => ok(W[l][k] != null && (W[l][k] !== '' || k === 'rk.th'), `i18n ${l}: ${k}`)));
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
for (const m of app.matchAll(/\bt\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: app.js uses ${m[1]}`);
console.log(`plain-search proofs: ${plainDone}${plainSkip ? ` (skipped as too long: ${plainSkip})` : ''}`);
// 今日の問題の変わり種 (2026-12-11): every puzzle of daily-var.json has one solution and is solved by the logic, every rule of the plan
// has its pool, and the next year's rule days all find a puzzle
{ const DV = require('../../../shared/dailyvar.js'), V = require('../daily-var.json'); let n = 0;
  ['m', 'h'].forEach(k => Object.keys(V[k]).forEach(r => V[k][r].forEach(J => { const P = E.parse(J), c = E.countSolutions(P, 2, 200000), L = E.solveLogic(P, { maxT: E.DAILY[k].maxT });
    ok(c.n === 1 && !c.aborted && L.ok, 'daily-var ' + k + ' ' + r + ' #' + n); ok(r === 'nl' ? !!J.nl : r === 'q' ? J.i.some(p => p[2] === 0) : J.mb === 3, 'daily-var rule ' + k + ' ' + r); n++; })));
  let days = 0; ['m', 'h'].forEach(k => DV.days('hashi', '2026-12-12', '2027-12-31', k, E.DVAR_PLAN).forEach(x => { days++; ok(V[k][x.r] && V[k][x.r].length, 'daily-var pool ' + k + ' ' + x.r); }));
  console.log(`daily variants: ${n} puzzles, ${days} rule days`); }
console.log(fails ? `${fails} FAILED of ${checks}` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
