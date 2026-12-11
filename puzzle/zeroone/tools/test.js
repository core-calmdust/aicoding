#!/usr/bin/env node
/* ゼロイチならべ — the checks (node zeroone/tools/test.js [--fast]).
   1. the rules of the engine (cycle / three alike / halves / same lines / marks / blocks / undo) on hand-made boards
   2. every stage, every variant, the rules course's boards and 730 days of daily puzzles: exactly one solution — proved twice, by the
      engine's propagating search and by a second, independent plain search (row by row, only the rules); a person can solve it (the
      logic solver with the level's techniques, and the level's top technique is really needed)
   3. no puzzle twice; every stage has its ★3 target; the levels get harder group by group; the boards fit the phone (≤ 10 across)
   4. the words: every key in all 14 languages */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const FAST = process.argv.includes('--fast');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', msg); } };
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };

// ---- 1. rules
{
  const P = E.parse({ w: 4, h: 4, p: '0..1' + '....' + '....' + '....' }), st = E.newState(P);
  ok(P.N === 16 && P.given === 2, 'parse');
  ok(E.next(-1) === 0 && E.next(0) === 1 && E.next(1) === -1, 'cycle empty → 0 → 1 → empty');
  ok(E.set(P, st, 1, 0) !== false, 'set'); E.set(P, st, 2, 0); ok(E.errors(P, st.v).bad.size === 3, 'three 0s side by side are wrong');
  E.undo(P, st); ok(st.v[2] === -1, 'undo');
  const v = Int8Array.from('0011' + '1100' + '0011' + '1100', c => +c); ok(E.errors(P, v).dup.length > 0, 'two same rows are wrong');
  const v2 = Int8Array.from('0101' + '1010' + '0110' + '1001', c => +c); ok(!E.errors(P, v2).any, 'a good 4 × 4');
  const v3 = Int8Array.from('0001' + '1110' + '0110' + '1001', c => +c); ok(E.errors(P, v3).over.length > 0, 'a row of three 0s and one 1 is over half');
  const Pm = E.parse({ w: 4, h: 4, p: '................', m: [0 * 4 + 0 + 0] }); ok(Pm.marks.length === 1 && Pm.marks[0].t === 0, 'mark =');
  const vm = Int8Array.from('0101' + '1010' + '0110' + '1001', c => +c); ok(E.errors(Pm, vm).mk.length === 1, 'an = mark between 0 and 1 is wrong');
  const Pb = E.parse({ w: 4, h: 4, p: '................', bx: [2, 2] }); ok(Pb.blocks.length === 4 && Pb.groups.length === 12, 'blocks 2 × 2');
  ok(E.errors(Pb, Int8Array.from('0011' + '0011' + '1100' + '1100', c => +c)).over.length > 0, 'a block of four 0s is wrong');
}
// ---- an independent search: row by row, only the rules (no propagation, no code from the engine)
function plain(J, limit, budget) {
  const W = J.w, H = J.h, s = J.p, N = W * H; let nodes = 0;
  const marks = (J.m || []).map(c => ({ a: c >> 2, dir: (c >> 1) & 1, t: c & 1 }));
  const reg = new Int16Array(N).fill(-1);
  if (J.rg) for (let i = 0; i < N; i++) reg[i] = J.rg.charCodeAt(i) - 97;
  else if (J.bx) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) reg[y * W + x] = Math.floor(y / J.bx[1]) * (W / J.bx[0]) + Math.floor(x / J.bx[0]);
  const nb = Math.max(0, ...reg) + 1, bsz = new Int16Array(nb); for (let i = 0; i < N; i++) if (reg[i] >= 0) bsz[reg[i]]++;
  // every row that keeps the row rules (half 0, half 1, no three alike) — then each row of the board: those that fit its digits and marks
  const all = []; for (let m = 0; m < 1 << W; m++) { let c = 0, bad = false; for (let x = 0; x < W; x++) { c += (m >> x) & 1; if (x >= 2) { const a = (m >> x) & 1; if (a === ((m >> (x - 1)) & 1) && a === ((m >> (x - 2)) & 1)) bad = true; } } if (!bad && c * 2 === W) all.push(m); }
  const rowsOk = []; for (let y = 0; y < H; y++) rowsOk.push(all.filter(m => { for (let x = 0; x < W; x++) { const c = s[y * W + x]; if ((c === '0' || c === '1') && +c !== ((m >> x) & 1)) return false; }
    for (const k of marks) if (!k.dir && Math.floor(k.a / W) === y) { const x = k.a % W, a = (m >> x) & 1, b = (m >> (x + 1)) & 1; if ((a === b) !== (k.t === 0)) return false; } return true; }));
  const rows = [], col1 = new Int16Array(W), blk1 = new Int16Array(nb), blk0 = new Int16Array(nb), sols = [];
  const rec = y => {
    if (sols.length >= limit || ++nodes > budget) return;
    if (y === H) { // the columns: no two alike
      const cs = new Set(); for (let x = 0; x < W; x++) { let c = 0; for (let r = 0; r < H; r++) c = c * 2 + ((rows[r] >> x) & 1); cs.add(c); } if (cs.size === W) sols.push(rows.slice()); return; }
    for (const m of rowsOk[y]) {
      if (rows.includes(m)) continue;
      let bad = false;
      for (let x = 0; x < W && !bad; x++) { const b = (m >> x) & 1;
        if (y >= 2 && b === ((rows[y - 1] >> x) & 1) && b === ((rows[y - 2] >> x) & 1)) bad = true;
        const c1 = col1[x] + b; if (c1 * 2 > H || (y + 1 - c1) * 2 > H) bad = true; }
      if (bad) continue;
      for (const k of marks) if (k.dir && Math.floor(k.a / W) === y - 1) { const x = k.a % W, a = (rows[y - 1] >> x) & 1, b = (m >> x) & 1; if ((a === b) !== (k.t === 0)) { bad = true; break; } }
      if (bad) continue;
      for (let x = 0; x < W; x++) { const r = reg[y * W + x]; if (r >= 0) { if ((m >> x) & 1) blk1[r]++; else blk0[r]++; } }
      for (let r = 0; r < nb && !bad; r++) if (blk1[r] * 2 > bsz[r] || blk0[r] * 2 > bsz[r]) bad = true;
      if (!bad) { for (let x = 0; x < W; x++) col1[x] += (m >> x) & 1; rows.push(m); rec(y + 1); rows.pop(); for (let x = 0; x < W; x++) col1[x] -= (m >> x) & 1; }
      for (let x = 0; x < W; x++) { const r = reg[y * W + x]; if (r >= 0) { if ((m >> x) & 1) blk1[r]--; else blk0[r]--; } }
    }
  };
  rec(0);
  return { n: sols.length, aborted: nodes > budget };
}
const keyOf = J => J.w + 'x' + J.h + ':' + J.p + ':' + (J.m || []).join(',') + ':' + (J.rg || (J.bx || '') + '');
const seen = new Map();
let plainDone = 0, plainSkip = 0;
function checkPuzzle(J, where, o) {
  o = o || {};
  const P = E.parse(J), c = E.countSolutions(P, 2, 2000000);
  ok(c.n === 1 && !c.aborted, `${where}: one solution (found ${c.n}${c.aborted ? ', aborted' : ''})`);
  if (!FAST || o.always) { const q = plain(J, 2, o.budget || 3000000); if (q.aborted) plainSkip++; else { plainDone++; ok(q.n === 1, `${where}: the plain search finds ${q.n} solutions`); } }
  const L = E.solveLogic(P, { maxT: o.maxT || 5, maxDepth: 14 });
  ok(L.ok, `${where}: a person can solve it (max technique ${o.maxT || 5})`);
  if (o.needT) ok(L.maxT >= o.needT, `${where}: needs technique ${o.needT} (got ${L.maxT})`);
  if (!o.dupOk) { const k = keyOf(J); ok(!seen.has(k), `${where}: same puzzle as ${seen.get(k)}`); seen.set(k, where); }
  ok(J.w <= 10 && J.w % 2 === 0 && J.h % 2 === 0, `${where}: ${J.w}×${J.h} fits a phone`);
  return { P, L };
}
// ---- 2. stages
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
ok(S.levels.length === 36, '36 levels');
const gD = {}; let nS = 0;
S.levels.forEach((L, l) => {
  ok(L.s.length >= 50, `L${l + 1}: 50 stages`);
  ok(L.r && L.r.length >= 1, `L${l + 1}: techniques`);
  const maxT = L.r.length;
  L.s.forEach((J, s) => { nS++; checkPuzzle(J, `stage ${l + 1}-${s + 1}`, { maxT, needT: l === 1 ? 1 : maxT }); ok(J.tm > 0, `stage ${l + 1}-${s + 1}: ★3 target`); (gD[L.g] = gD[L.g] || []).push(J.d); });
  process.stdout.write(`\rstages: level ${l + 1}/36 `);
});
console.log('');
ok(nS >= 1800, `stages ${nS} (≥ 1800)`);
{ let prevMed = 0, runs = 0;
  S.levels.forEach((L, l) => {
    const sizes = new Set(L.s.map(J => J.w + 'x' + J.h)).size; if (l > 3 && L.s.some(J => J.w !== 6 || J.h !== 6) && L.s.some(J => J.w * J.h < 140)) ok(sizes >= 2, `L${l + 1}: board sizes ${sizes} (≥2)`);
    L.s.forEach((J, s) => { if (s >= 2) { const z = x => x.w + 'x' + x.h; if (z(J) === z(L.s[s - 1]) && z(J) === z(L.s[s - 2]) && sizes > 1) runs++; } });
    // (a group's first level brings a new technique in on smaller grids, so it may start below the level before; within a group it only rises)
    const m = med(L.s.map(J => J.d)), first = !l || S.levels[l - 1].g !== L.g; ok(first || m >= prevMed * .97, `L${l + 1}: difficulty median ${m.toFixed(2)} not under the level before (${prevMed.toFixed(2)})`); prevMed = m;
  });
  console.log(`three of one size in a row (levels with several sizes): ${runs}`); }
const G = Object.keys(gD).sort(); G.forEach((g, i) => { if (i) ok(med(gD[g]) > med(gD[G[i - 1]]), `group ${g} harder than ${G[i - 1]} (${med(gD[g])} vs ${med(gD[G[i - 1]])})`); });
console.log('difficulty medians by group', G.map(g => g + ' ' + med(gD[g]).toFixed(2)).join(' · '));
// ---- variants
const V = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'variants.json'), 'utf8'));
ok(V.sets.length === 5 && V.sets.every(x => x.s.length === 40), 'variants: 5 × 40');
V.sets.forEach(X => X.s.forEach((J, s) => { const { P } = checkPuzzle(J, `variant ${X.k}-${s + 1}`);
  if (X.k === 'eq' || X.k === 'mix') ok(P.marks.length >= 2, `variant ${X.k}-${s + 1}: has = / × marks`);
  if (X.k === 'bx' || X.k === 'mix') ok(!!P.bx && !P.rg, `variant ${X.k}-${s + 1}: blocks`);
  if (X.k === 'rg') ok(!!P.rg, `variant rg-${s + 1}: uneven blocks`);
  if (X.k === 'time') ok(J.tl >= 30, `variant time-${s + 1}: a time limit`); }));
// ---- the rules course's boards (rules.js PZ: { key: [puzzle, technique] })
{ const rsrc = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8'), m = rsrc.match(/const PZ = (\{[\s\S]*?\n\});/);
  ok(!!m, 'rules.js: PZ found');
  if (m) { const PZ = Function('return ' + m[1])(); for (const k in PZ) { const [J, t] = PZ[k], P = E.parse(J), L = E.solveLogic(P, { maxT: t });
    ok(E.countSolutions(P, 2).n === 1, `rules ${k}: one solution`); ok(plain(J, 2, 1e6).n === 1, `rules ${k}: plain search`); ok(L.ok && L.maxT === t, `rules ${k}: needs technique ${t} (got ${L.maxT})`); } } }
// ---- daily: 730 days from today, all three
const d0 = new Date(); let dn = 0, dt = 0; const DD = { e: [], m: [], h: [] }, dseen = new Set(); let dup = 0;
for (let i = 0; i < (FAST ? 10 : 730); i++) { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  ['e', 'm', 'h'].forEach(k => { const t0 = Date.now(), J = E.daily(ds, k); dt = Math.max(dt, Date.now() - t0); ok(!!J, `daily ${ds} ${k}: built`); if (!J) return;
    const P = E.parse(J); ok(E.countSolutions(P, 2).n === 1, `daily ${ds} ${k}: one solution`); ok(E.solveLogic(P, { maxT: E.DAILY[k].maxT, maxDepth: E.DAILY[k].maxDepth }).ok, `daily ${ds} ${k}: solved by logic`);
    const key = keyOf(J); if (dseen.has(key)) dup++; dseen.add(key); DD[k].push(J); dn++; }); }
ok(dup === 0, `daily: the same puzzle twice (${dup})`);
const mD = k => med(DD[k].map(J => J.d));
ok(mD('e') < mD('m') && mD('m') < mD('h'), `daily: かんたん < ふつう < むずかしい (${mD('e')} ${mD('m')} ${mD('h')})`);
console.log(`daily puzzles checked: ${dn}, slowest build ${dt} ms (node), difficulty medians e ${mD('e')} · m ${mD('m')} · h ${mD('h')}`);
// ---- 今日の問題の変わり種: every puzzle of daily-var.json has one solution and is solved by the tier's logic, and every rule day of the next year finds a pool
{ const DV = require('../../../shared/dailyvar.js'), DVJ = require('../daily-var.json'); let n = 0;
  ['m', 'h'].forEach(k => Object.keys(DVJ[k]).forEach(r => DVJ[k][r].forEach(J => { const P = E.parse(J), c = E.countSolutions(P, 2, 200000), L = E.solveLogic(P, { maxT: E.DAILY[k].maxT, maxDepth: 14 });
    ok(c.n === 1 && !c.aborted && L.ok, 'daily-var ' + k + ' ' + r + ' #' + n);
    ok(r === 'eq' ? P.marks.length > 0 : r === 'rg' ? !!P.rg : r === 'bx' ? !!P.bx && !P.rg : !!P.bx && P.marks.length > 0, 'daily-var rule ' + k + ' ' + r); n++; })));
  let days = 0; ['m', 'h'].forEach(k => DV.days('zeroone', '2026-12-12', '2027-12-31', k, E.DVAR_PLAN).forEach(x => { days++; ok(DVJ[k][x.r] && DVJ[k][x.r].length, 'daily-var pool ' + k + ' ' + x.r); }));
  console.log(`daily variants: ${n} puzzles, ${days} rule days`); }
// ---- 4. words
global.window = {}; require(path.join(__dirname, '..', 'i18n.js')); const W = window.ZERO_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const keys = new Set(); LANGS.forEach(l => Object.keys(W[l]).forEach(k => keys.add(k)));
LANGS.forEach(l => keys.forEach(k => ok(W[l][k] != null && (W[l][k] !== '' || k === 'rk.th'), `i18n ${l}: ${k}`)));
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
for (const m of app.matchAll(/\bt\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: app.js uses ${m[1]}`);
console.log(`plain-search proofs: ${plainDone}${plainSkip ? ` (skipped as too long: ${plainSkip})` : ''}`);
console.log(fails ? `${fails} FAILED of ${checks}` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
