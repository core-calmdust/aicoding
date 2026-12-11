#!/usr/bin/env node
/* サムクロス — the checks (node sumcross/tools/test.js [--fast]).
   1. the rules of the engine (digits in a run differ, the number is the run's sum / product, the shading, the < marks, a hidden
      number, undo, done) on hand-made boards
   2. every stage, every variant, every 今日の問題 rule puzzle, the rules course's and the rule tutorials' boards and a year of daily
      puzzles (20 days with --fast): exactly one solution — proved twice, by the engine's propagating search and by a second,
      independent plain search (cell by cell, only the rules); a person can solve it (the logic solver with the level's techniques),
      and the rules page's technique really places a digit
   3. no puzzle twice; every stage has its ★3 target; every run has its number block; the boards fit the phone (≤ 10 across);
      the levels get harder group by group; the time-attack limits are there
   4. the words: every key in all 14 languages */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const E = require(path.join(__dirname, '..', 'engine.js'));
const DIR = path.join(__dirname, '..'), FAST = process.argv.includes('--fast');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', msg); } };

// ---- 1. rules
{
  const P = E.parse({ w: 3, h: 3, a: '####35#12' }), st = E.newState(P);
  ok(P.N === 4 && P.R === 4, 'cells and runs');
  ok(P.runs.every(r => r.cg >= 0), 'every run has its block');
  ok(P.runs.find(r => r.dir === 0 && r.cells[0] === 0).c === 8, 'across sum');
  ok(E.setDigit(P, st, 0, 3, true) && st.v[0] === 3, 'a digit goes in');
  E.setDigit(P, st, 1, 3, true); ok(E.clashes(P, st).size > 0, 'the same digit twice in a run clashes');
  E.undo(P, st); ok(st.v[1] === 0, 'undo');
  [5, 1, 2].forEach((d, k) => E.setDigit(P, st, k + 1, d, true)); ok(E.done(P, st), 'solved');
  const X = E.parse({ w: 3, h: 3, a: '####34#12', x: 1 }); ok(X.runs.find(r => r.dir === 0 && r.cells[0] === 0).c === 12, 'product clue');
  const Ev = E.parse({ w: 3, h: 3, a: '####34#12', e: 1 }); ok(Ev.par[0] === 1 && Ev.par[1] === 2, 'parity shading');
  const Q = E.parse({ w: 3, h: 3, a: '####34#12', qh: [0] }); ok(Q.runs[0].op === 'h', 'a hidden number');
  const I = E.parse({ w: 3, h: 3, a: '####34#12', iq: [8] }); ok(I.iq.length === 1 && I.ans[I.iq[0].lo] < I.ans[I.iq[0].hi], 'a < mark');
  ok(E.countSolutions(E.parse({ w: 3, h: 3, a: '####12#21' }), 3).n === 2, 'two answers found');
}

// ---- the independent check: a plain search, cell by cell, only the rules (it reads J itself; nothing shared with the engine)
function plain(J, cap) {
  const W = J.w, H = J.h, A = J.a, at = new Array(W * H).fill(-1), cells = [], ans = [];
  for (let g = 0; g < W * H; g++) if (A[g] !== '#') { at[g] = cells.length; cells.push(g); ans.push(+A[g]); }
  const N = cells.length, runs = [], of = cells.map(() => []);
  const add = cs => { if (cs.length < 2) return; const r = runs.length; runs.push({ cs }); cs.forEach(i => of[i].push(r)); };
  // runs numbered as the puzzle files number them: across row by row, then down column by column
  for (let y = 0; y < H; y++) { let cs = []; for (let x = 0; x <= W; x++) { const i = x < W ? at[y * W + x] : -1; if (i >= 0) cs.push(i); else { add(cs); cs = []; } } }
  for (let x = 0; x < W; x++) { let cs = []; for (let y = 0; y <= H; y++) { const i = y < H ? at[y * W + x] : -1; if (i >= 0) cs.push(i); else { add(cs); cs = []; } } }
  const prod = new Set(J.x ? runs.map((_, r) => r) : (J.p || [])), hid = new Set(J.qh || []);
  runs.forEach((R, r) => { R.op = hid.has(r) ? 'h' : prod.has(r) ? 'p' : 's'; R.c = R.cs.reduce((a, i) => R.op === 'p' ? a * ans[i] : a + ans[i], R.op === 'p' ? 1 : 0); });
  const lt = []; for (const v of (J.iq || [])) { const g = v >> 1, a = at[g], b = at[g + ((v & 1) ? W : 1)]; lt.push(ans[a] < ans[b] ? [a, b] : [b, a]); }
  const v = new Array(N).fill(0); let n = 0, nodes = 0;
  const fits = (i, d) => {
    if (J.e && (d % 2) !== (ans[i] % 2)) return false;
    for (const [a, b] of lt) { if (a === i && v[b] && !(d < v[b])) return false; if (b === i && v[a] && !(v[a] < d)) return false; }
    for (const r of of[i]) { const R = runs[r]; let s = d, left = 0; const used = new Set([d]);
      for (const j of R.cs) { if (j === i) continue; if (v[j]) { if (used.has(v[j])) return false; used.add(v[j]); s = R.op === 'p' ? s * v[j] : s + v[j]; } else left++; }
      if (R.op === 'h') continue;
      if (R.op === 'p') { if (R.c % s) return false; if (!left && s !== R.c) return false; continue; }
      const free = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => !used.has(x)); if (free.length < left) return false;
      let lo = 0, hi = 0; for (let k = 0; k < left; k++) { lo += free[k]; hi += free[free.length - 1 - k]; }
      if (s + lo > R.c || s + hi < R.c) return false; }
    return true;
  };
  // the empty cell with the fewest digits that fit next (a dead cell ends the branch): independent of the engine's propagation, but quick enough for 10×12
  let left = N;
  const go = () => { if (n >= cap || ++nodes > 3e6) return; if (!left) { n++; return; }
    let bi = -1, bd = null;
    for (let i = 0; i < N; i++) if (!v[i]) { const ds = []; for (let d = 1; d <= 9; d++) if (fits(i, d)) ds.push(d); if (!ds.length) return; if (!bd || ds.length < bd.length) { bi = i; bd = ds; if (ds.length === 1) break; } }
    left--; for (const d of bd) { v[bi] = d; go(); v[bi] = 0; if (n >= cap) break; } left++; };
  go(); return { n, aborted: nodes > 3e6 };
}
const keyOf = J => J.w + 'x' + J.h + ':' + J.a + ':' + ['x', 'e', 'iq', 'qh', 'p'].map(k => JSON.stringify(J[k] || '')).join('');
const seen = new Map();
function check(J, tag, o) {
  o = o || {};
  const P = E.parse(J);
  ok(P.runs.every(r => r.cg >= 0), tag + ': a run without its block');
  ok(J.w <= 10 && J.h <= 12, tag + ': too big for the phone');
  const C = E.countSolutions(P, 2, 400000); ok(C.n === 1 && !C.aborted, tag + ': engine solutions ' + C.n + (C.aborted ? ' (aborted)' : ''));
  const Q = plain(J, 2); ok(Q.n === 1 && !Q.aborted, tag + ': plain solutions ' + Q.n + (Q.aborted ? ' (aborted)' : ''));
  const L = E.solveLogic(P, { maxT: o.maxT || 5 }); ok(L.ok, tag + ': not solvable by logic' + (o.maxT ? ' with techniques ≤' + o.maxT : ''));
  if (o.tm !== false) ok(J.tm > 0, tag + ': no ★3 target');
  if (o.uniq !== false) { const k = keyOf(J); ok(!seen.has(k), tag + ': the same as ' + seen.get(k)); seen.set(k, tag); }
  return L;
}
const src = f => fs.readFileSync(path.join(DIR, f), 'utf8');

// ---- 2/3. stages
const S = JSON.parse(src('stages.json'));
ok(S.levels.length === 20, '20 levels');
const med = [];
S.levels.forEach((Lv, l) => {
  ok(Lv.s.length === 80, `L${l + 1}: ${Lv.s.length} stages`);
  Lv.s.forEach((J, s) => check(J, `stage ${l + 1}-${s + 1}`, { maxT: Lv.maxT || 5 }));
  const d = Lv.s.map(J => J.d).sort((a, b) => a - b); med.push(d[d.length >> 1]);
});
// the groups (a: levels 1–4, b: 5–8, c: 9–12, d: 13–16, e: 17–20) get harder: each group's middle above the one before
const gm = a => { const x = med.slice(a * 4, a * 4 + 4).sort((p, q) => p - q); return (x[1] + x[2]) / 2; };
// (a group that brings in a new technique — もしも from level 13 — counts as harder with a middle up to 0.5 lower: D weighs board size more than the trial)
const gk = a => Math.max(...S.levels.slice(a * 4, a * 4 + 4).map(Lv => Math.max(...Lv.s.map(J => J.k))));
for (let g = 1; g < 5; g++) ok(gm(g) > gm(g - 1) || (gk(g) > gk(g - 1) && gm(g) > gm(g - 1) - .5), `group ${g + 1} not harder than group ${g}`);

// variants
const V = JSON.parse(src('variants.json'));
ok(V.sets.map(x => x.k).join() === 'x,e,n,q,mix,time', 'variant sets');
V.sets.forEach(St => { ok(St.s.length === 70, St.k + ': ' + St.s.length);
  St.s.forEach((J, s) => { check(J, `var ${St.k}-${s + 1}`);
    const P = E.parse(J), t = `var ${St.k}-${s + 1}`;
    if (St.k === 'x') ok(J.x === 1, t + ': x');
    if (St.k === 'e') ok(J.e === 1 && plain(Object.assign({}, J, { e: 0 }), 2).n > 1, t + ': the shading does not matter');
    if (St.k === 'n') ok(P.iq.length >= 2, t + ': marks');
    if (St.k === 'q') ok((J.qh || []).length >= 2, t + ': hidden');
    if (St.k === 'mix') ok((J.p || []).length >= 2, t + ': products');
    if (St.k === 'time') ok(J.tl >= 30, t + ': time limit'); }); });

// 今日の問題の変わり種
const DV = JSON.parse(src('daily-var.json')), PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1];
['m', 'h'].forEach(t => PLAN[t].forEach(r => { const L = DV[t] && DV[t][r]; ok(L && L.length === 32, `daily-var ${t} ${r}`); (L || []).forEach((J, j) => check(J, `dvar ${t}-${r}-${j + 1}`)); }));

// the rules course and the rule tutorials (the boards in rules.js / app.js, read from the files)
const PZ = vm.runInNewContext('(' + src('rules.js').match(/const PZ = (\{[\s\S]*?\n\});/)[1] + ')');
const NEED = { f: 1, u: 2, r: 3, k: 4, t: 5 };
Object.entries(PZ).forEach(([k, J]) => { const L = check(J, 'rules ' + k, { tm: false, uniq: false, maxT: Math.max(2, NEED[k] || 3) });   // (a run of two needs ひとつだけの組 to start: f is ≤2)
  if (NEED[k]) ok(L.rounds.some(r => r.t === NEED[k] && r.placed.length), `rules ${k}: its technique places no digit`); });
const VT = vm.runInNewContext('(' + src('app.js').match(/const VTUT = (\{[\s\S]*?\});/)[1] + ')');
Object.entries(VT).forEach(([k, J]) => check(J, 'tutorial ' + k, { tm: false, uniq: false }));

// the daily puzzles, made on the device from the date
const days = FAST ? 20 : 365, d0 = Date.UTC(2026, 11, 1);
for (let i = 0; i < days; i++) { const date = new Date(d0 + i * 864e5).toISOString().slice(0, 10);
  ['e', 'm', 'h'].forEach(t => { const J = E.daily(date, t); ok(!!J, `daily ${date} ${t}: none`); if (J) check(J, `daily ${date} ${t}`, { tm: false, maxT: E.DAILY[t].maxT }); }); }

// ---- 4. words
{
  const ctx = { window: {} }; vm.runInNewContext(src('i18n.js'), ctx); const I = ctx.window.SUM_I18N, langs = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const keys = Object.keys(I.ja), blank = new Set(['rk.th']);
  langs.forEach(l => { ok(I[l], 'i18n ' + l); if (I[l]) keys.forEach(k => ok(I[l][k] != null && (I[l][k] !== '' || blank.has(k)), `i18n ${l} ${k}`)); });
  const rw = vm.runInNewContext('(' + src('rules.js').match(/const W = (\{[\s\S]*?\n\});/)[1] + ')');
  Object.keys(rw.ja).forEach(k => langs.forEach(l => ok(rw[l] && rw[l][k], `rules words ${l} ${k}`)));
}
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
