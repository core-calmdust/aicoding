#!/usr/bin/env node
/* すうじループ — tests of the engine and every shipped puzzle (node slither/tools/test.js [--fast])
   - the rules: geometry, a known loop, the checks the board shows (numbers broken / met, branches, stray loops)
   - every stage, daily and variant puzzle: exactly ONE answer by a plain search that only uses the counting rules (independent
     of the tiered solver), the tiered solver finishes it, its stored answer (s) and grade (g) agree
   - the difficulty curve (claude/slither-puzzle-quality.md), the fun floor, no repeats
   - hints: from an empty board, following only the hints always reaches the answer; a wrong mark is pointed out first
   - the daily pick: valid for every day of three years, the same on every run
   - the little puzzles of the rules course and of the variants' first look */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const ROOT = path.join(__dirname, '..');
const FAST = process.argv.includes('--fast');
let ok = 0, bad = 0; const fails = [];
const t = (name, cond, info) => { if (cond) ok++; else { bad++; fails.push(name + (info ? ' — ' + info : '')); } };

// ---- rules
{
  const G = E.geom(3, 2, '');
  t('geom counts', G.nE === 3 * 3 + 2 * 4 && G.nP === 12 && G.nC === 6);
  // a 2×1 rectangle loop around the top-left two cells of a 3×2 board
  const P = E.parse({ w: 3, h: 2, c: '33.11.' });
  const m = new Uint8Array(G.nE); [G.hE(0, 0), G.hE(1, 0), G.hE(0, 1), G.hE(1, 1), G.vE(0, 0), G.vE(2, 0)].forEach(e => { m[e] = 1; });
  t('known loop is the answer', E.isDone(P, m));
  t('known loop is the only answer', E.count(P, 2, 1).n === 1);
  const m2 = m.slice(); m2[G.vE(1, 0)] = 1; t('branch detected', E.badPoints(P, m2).length === 2); t('number over', E.badClues(P, m2).length > 0); t('not done with a branch', !E.isDone(P, m2));
  const m3 = new Uint8Array(G.nE); [G.hE(2, 0), G.hE(2, 1), G.vE(2, 0), G.vE(3, 0)].forEach(e => { m3[e] = 1; }); t('stray loop found', (E.strayLoop(P, m3) || []).length === 4);
  const P0 = E.parse({ w: 2, h: 1, c: '0.' }), m0 = new Uint8Array(P0.G.nE);
  t('0 not met until crossed', !E.metClues(P0, m0).includes(0));
  P0.G.cellE.slice(0, 4).forEach(e => { m0[e] = 2; }); t('0 met when crossed', E.metClues(P0, m0).includes(0));
  t('solution encode/decode', (() => { const s = E.solEncode(m); const d = E.solDecode(s, G.nE); return d.every((v, i) => v === m[i]); })());
}

// ---- puzzles
const ST = JSON.parse(fs.readFileSync(path.join(ROOT, 'stages.json'), 'utf8'));
const DL = JSON.parse(fs.readFileSync(path.join(ROOT, 'daily.json'), 'utf8'));
const VR = JSON.parse(fs.readFileSync(path.join(ROOT, 'variants.json'), 'utf8'));
function checkPuzzle(J, name, opt = {}) {
  const P = E.parse(J);
  t(name + ' size', P.w === J.w && P.h === J.h && J.c.length === J.w * J.h);
  if (FAST && !opt.always) return P;
  const c = E.count(P, 2, 1);
  t(name + ' exactly one answer (plain search)', c.n === 1, 'n=' + c.n);
  if (c.n === 1 && J.s) t(name + ' stored answer = the answer', E.solEncode(Uint8Array.from(c.sol, v => v === 1 ? 1 : 0)) === J.s);
  // the grade: solved with the stored tier, not with the one below (the same as grade(), two solves instead of up to four)
  const gt = J.g || E.grade(P, 4).tier;
  t(name + ' solved by the tiers', gt > 0 && E.solve(P, gt).status === 'solved');
  if (J.g) t(name + ' grade as stored', J.g === 1 || E.solve(P, J.g - 1).status !== 'solved', 'solved below ' + J.g);
  // no 4s (a closed single cell), every number 0–3
  t(name + ' numbers 0–3', !/4/.test(J.c));
  return P;
}
const seen = new Set();
let n = 0;
ST.levels.forEach((L, l) => {
  t(`LEVEL ${l + 1} has ${L.intro ? 15 : 30}`, L.s.length === (L.intro ? 15 : 30)); t(`only LEVEL 1 is the small boards' level`, !L.intro === (l > 0));
  L.s.forEach((J, s) => { const k = J.w + 'x' + J.h + J.c; t(`stage ${l + 1}-${s + 1} not a repeat`, !seen.has(k)); seen.add(k); checkPuzzle(J, `stage ${l + 1}-${s + 1}`); n++;
    t(`stage ${l + 1}-${s + 1} target time`, J.tm >= 50 && J.tm <= 9000, J.tm); });
});
['e', 'm', 'h', 'e2', 'e3', 'm3', 'h3', 'm4'].forEach(k => { t('daily pool ' + k, DL[k] && DL[k].length >= (k === 'h' || k === 'h3' ? 60 : 100), DL[k] && DL[k].length); (DL[k] || []).forEach((J, i) => { checkPuzzle(J, `daily ${k}${i}`); n++; }); });
VR.sets.forEach(S => { t('variant set ' + S.k, S.s.length === 30, S.s.length); S.s.forEach((J, i) => { checkPuzzle(J, `variant ${S.k}-${i + 1}`); n++; if (S.k === 'time') t(`variant time ${i + 1} limit`, J.tl >= 20, J.tl); if (S.k === 'shape') t(`variant shape ${i + 1} shaped`, J.c.includes('#') && !!J.t); }); });

// ---- the difficulty curve
{
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  // (2026-12-04 レビュー) the median D rises from every LEVEL to the next, and no two LEVELs share a design (size + grade).
  // (2026-12-07, every stage made from its entrances) a grade-2 LEVEL right after a colours LEVEL may sit up to 0.15 under it (the
  // tolerance of claude/slither-puzzle-quality.md 4): the big grade-2 boards are meant to be gentler now
  for (let l = 1; l < ST.levels.length; l++) { const a = med(ST.levels[l - 1].s.map(x => x.d)), b = med(ST.levels[l].s.map(x => x.d)); t(`median D rises: LEVEL ${l} → ${l + 1}`, b > a - .15 && (l < 2 || b > med(ST.levels[l - 2].s.map(x => x.d)) - .15), a + ' → ' + b); }
  { const ds = new Set(); ST.levels.forEach((L, l) => { const k = L.w + 'x' + L.h + ':' + L.g; t(`LEVEL ${l + 1} has its own design (${k})`, !ds.has(k)); ds.add(k); }); }
  const d1 = med(ST.levels[0].s.map(x => x.d)), dN = med(ST.levels[ST.levels.length - 1].s.map(x => x.d));
  t('last LEVEL well above the first', dN >= d1 * 2, d1 + ' → ' + dN);
  // only the first LEVEL's opening stages are counting-only (超初級は数問)
  let easy = 0; ST.levels.forEach(L => L.s.forEach(J => { if (J.g === 1) easy++; })); t('counting-only stages are few (≤ 6)', easy <= 6, easy);
  ST.levels.forEach((L, l) => L.s.forEach((J, s) => { if (!(l === 1 && s < 4) && !(l === 0 && s < 2)) t(`fun ${l + 1}-${s + 1} ≥ 45`, J.q >= 45, J.q); }));
  // tiers per level as planned (2026-12-05, gentler): colours from LEVEL 6 (150 stages of counting and shapes first), supposing from LEVEL 16
  ST.levels.forEach((L, l) => { const mx = Math.max(...L.s.map(x => x.g)); t(`LEVEL ${l + 1} uses no technique beyond its group`, mx <= L.g, mx + ' > ' + L.g); });
  t('LEVEL 7 brings colours', ST.levels[6].r === 'c'); t('LEVEL 17 brings supposing', ST.levels[16].r === 't');
  // (2026-12-06) LEVEL 1 「ちいさな輪」: 5×4 then 6×4, counting and corner shapes only, the first two by counting alone
  t('LEVEL 1: 5×4 then 6×4', ST.levels[0].s.every((J, i) => (i < 8 ? J.w === 5 : J.w === 6) && J.h === 4)); t('LEVEL 1: the first two by counting alone', ST.levels[0].s.slice(0, 2).every(J => J.g === 1));
  { const first = ST.levels.findIndex(L => L.s.some(x => x.g >= 3)); t('the first new technique within the first 165 stages', first >= 0 && first <= 6, first + 1); t('no supposing before LEVEL 17', ST.levels.slice(0, 16).every(L => L.s.every(x => x.g < 4))); }
  // today's puzzles one step down (2026-12-05): no colours or supposing in any tier, かんたん a small board
  t('daily: grade ≤ 2 in every tier', ['e', 'm', 'h', 'e2', 'e3', 'm3', 'h3', 'm4'].every(k => DL[k].every(x => x.g <= 2))); t('daily easy is 5×5', DL.e.every(x => x.w * x.h <= 25));
  // (2026-12-06) かんたん from 12/07: 5×4 and 6×4, one size a day then the other, none of them a LEVEL 1 stage, easier than the 5×5 ones
  { const n = DL.e2.length, d0 = Date.UTC(2026, 0, 1), alt = Array.from({ length: n }, (_, d) => DL.e2[E.dailyIndex(new Date(d0 + d * 864e5).toISOString().slice(0, 10), 'e2', n)]).every((J, d) => J.h === 4 && J.w === (d % 2 ? 6 : 5));
    t('daily e2: 5×4 / 6×4 day by day', alt); const l1 = new Set(ST.levels[0].s.map(J => J.c)); t('daily e2: no LEVEL 1 stage', DL.e2.every(J => !l1.has(J.c))); t('daily e2 easier than the 5×5 かんたん', med(DL.e2.map(x => x.d)) <= med(DL.e.map(x => x.d))); }
  const dd = ['e', 'm', 'h'].map(k => med(DL[k].map(x => x.d))); t('daily easy < normal < hard', dd[0] < dd[1] && dd[1] < dd[2], dd.join(' < '));
}

// ---- 似た問題が続かない (similarity): two stages in a row — the numbers (same cells, same digits) and the answer's loop (Jaccard)
{
  // (turned and mirrored too: tools/sim.js)
  const SIM = require('./sim.js'), simC = (a, b) => SIM.clue(Object.assign({}, a), Object.assign({}, b)), simL = (a, b) => SIM.loop(Object.assign({}, a), Object.assign({}, b));
  const ls = J => { const s = new Set(); E.solDecode(J.s, E.parse(J).G.nE).forEach((v, e) => { if (v) s.add(e); }); return s; };
  let worstC = 0, worstL = 0;
  const seq = (list, name) => list.forEach((J, i) => { if (!i) return; const c = simC(list[i - 1], J), l = simL(list[i - 1], J); worstC = Math.max(worstC, c); worstL = Math.max(worstL, l);
    t(`${name} ${i}→${i + 1} not too alike (numbers ${c.toFixed(2)} ≤ .72, loop ${l.toFixed(2)} ≤ .5)`, c <= .72 && l <= .5); });
  ST.levels.forEach((L, l) => seq(L.s, 'LEVEL ' + (l + 1)));
  VR.sets.forEach(S => seq(S.s, 'variant ' + S.k));
  // today's puzzles, day after day (the order dailyIndex plays them)
  ['e', 'm', 'h', 'e2', 'e3', 'm3', 'h3', 'm4'].forEach(k => { const n = DL[k].length, d0 = Date.UTC(2026, 0, 1); seq(Array.from({ length: n + 1 }, (_, d) => DL[k][E.dailyIndex(new Date(d0 + d * 864e5).toISOString().slice(0, 10), k, n)]), 'daily ' + k + ' day'); });
  // the same loop never twice in a level
  ST.levels.forEach((L, l) => { const seen2 = new Set(); L.s.forEach((J, i) => { const k = [...ls(J)].join(','); t(`LEVEL ${l + 1} loop ${i + 1} unique`, !seen2.has(k)); seen2.add(k); }); });
  console.log(`similarity: worst numbers ${worstC.toFixed(2)}, worst loop ${worstL.toFixed(2)} (stages in a row)`);
}

// ---- entrances (2026-12-07 ユーザー「最初からハードルが高い」→ 全部作り直し): every puzzle meets its band (tools/hooklib.js BANDS —
// 0s within a range, entrances over the board, how far the entrances and counting carry, corner reasoning per 10 cells, the colour /
// supposing steps and how much is decided before them); grade 2 split a (patterns) / b (corner reasoning), the easy band all 'a'
{
  const HL = require('./hooklib.js'), { LV } = require('./gen-hooks.js');
  const bandOfLevel = l => l === 0 ? 'intro' : LV[l - 1].band;
  const rows = [], z3all = [0, 0];
  const check = (name, J, band) => { const P = E.parse(J), st = E.solve(P, 4).stats, H = E.hookInfo(P, null, st), cells = P.G.act.reduce((a, x) => a + x, 0), why = HL.meets(H, band, J.g, cells);
    z3all[0] += H.z3; z3all[1] += H.zeros;
    if (J.g === 2) t(`${name} grade 2 split stored (${H.k})`, J.k === H.k, J.k + ' vs ' + H.k);
    return { ok: !why.length, why, H }; };
  const group = (name, list, band) => { let pass = 0; const fl = [], sp = []; list.forEach((J, i) => { const r = check(`${name} ${i + 1}`, J, band); if (r.ok) pass++; else t(`${name} ${i + 1} meets the band '${band}'`, false, r.why.join(', ')); fl.push(r.H.flow); }); rows.push([name, band, pass, list.length, fl.reduce((a, x) => a + x, 0) / list.length]); };
  ST.levels.forEach((L, l) => group('LEVEL ' + (l + 1), L.s, bandOfLevel(l)));
  group('daily e3', DL.e3, 'intro'); group('daily m3', DL.m3, 'easy'); group('daily h3', DL.h3, 'dh'); group('daily m4', DL.m4, 'normal');
  VR.sets.forEach(S => group('variant ' + S.k, S.s, S.k === 'shape' ? 'shape' : S.k === 'time' ? 'easy' : 'few'));
  console.log('entrances: ' + rows.map(r => `${r[0]} ${r[2]}/${r[3]} (flow ${(r[4] * 100).toFixed(0)}%)`).join(' · '));
  console.log(`0 beside a 3: ${(100 * z3all[0] / Math.max(1, z3all[1])).toFixed(0)}% of the 0s`);
  ST.levels.forEach((L, l) => { if (bandOfLevel(l) === 'easy') t(`LEVEL ${l + 1}: grade 2a (patterns) only`, L.s.every(J => J.g !== 2 || J.k === 'a')); });
  // today's puzzles from the release (NEW_FROM): かんたん 5×4 / 6×4 day by day (none of LEVEL 1's), ふつう 6×6, むずかしい 8×8, easy < normal < hard
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  { const n = DL.e3.length, d0 = Date.UTC(2026, 0, 1), alt = Array.from({ length: n }, (_, d) => DL.e3[E.dailyIndex(new Date(d0 + d * 864e5).toISOString().slice(0, 10), 'e3', n)]).every((J, d) => J.h === 4 && J.w === (d % 2 ? 6 : 5));
    t('daily e3: 5×4 / 6×4 day by day', alt); const l1 = new Set(ST.levels[0].s.map(J => J.c)); t('daily e3: no LEVEL 1 stage', DL.e3.every(J => !l1.has(J.c))); }
  t('daily m3 is 6×6, h3 8×8', DL.m3.every(J => J.w === 6 && J.h === 6) && DL.h3.every(J => J.w === 8 && J.h === 8));
  { const dd = ['e3', 'm3', 'h3'].map(k => med(DL[k].map(x => x.d))); t('daily (new) easy < normal < hard', dd[0] < dd[1] && dd[1] < dd[2], dd.join(' < ')); }
  // (2026-12-08 ユーザー「ふつうがちょっと簡単寄り」) ふつう m4 (7×7): its D median in the middle half between かんたん e3 and むずかしい h3
  { const e = med(DL.e3.map(x => x.d)), m = med(DL.m4.map(x => x.d)), h = med(DL.h3.map(x => x.d)); t('daily m4 is 7×7', DL.m4.every(J => J.w === 7 && J.h === 7)); t('daily m4 in the middle of e3 and h3', m > e + (h - e) / 4 && m < h - (h - e) / 4, [e, m, h].join(' < ')); }
}

// ---- hints: follow only the hints from an empty board
{
  const pick = [];
  ST.levels.forEach((L, l) => { pick.push(L.s[0], L.s[L.s.length - 1]); });
  pick.push(DL.h[0], VR.sets[0].s[0]);
  pick.forEach((J, i) => {
    const P = E.parse(J), m = new Uint8Array(P.G.nE); let steps = 0, done = false;
    for (; steps < 2000; steps++) { const h = E.hint(P, m); if (!h) break; if (h.type === 'wrong') { t('hint never sees a wrong mark here', false); break; } h.sets.forEach(([e, v]) => { m[e] = v; }); if (E.isDone(P, m)) { done = true; break; } }
    t(`hints reach the answer (${i})`, done, 'steps ' + steps);
  });
  // a wrong line is pointed out first
  const J = ST.levels[4].s[0], P = E.parse(J), sol = E.solution(P), m = new Uint8Array(P.G.nE);
  const wrongE = sol.findIndex((v, e) => !v && P.G.exist[e]); m[wrongE] = 1;
  const h = E.hint(P, m); t('hint points out the wrong line', h && h.type === 'wrong' && h.edges.includes(wrongE));
}

// ---- the daily pick
{
  const start = Date.UTC(2026, 0, 1); let okAll = true; const seenE = new Set();
  for (let d = 0; d < 365 * 3; d++) { const dt = new Date(start + d * 864e5).toISOString().slice(0, 10); for (const k of ['e', 'm', 'h', 'e2', 'e3', 'm3', 'h3', 'm4']) { const i = E.dailyIndex(dt, k, DL[k].length); if (!(i >= 0 && i < DL[k].length)) okAll = false; if (k === 'e' && d < DL.e.length) seenE.add(i); } }
  t('daily index in range for 3 years', okAll);
  t('daily easy: every puzzle once per cycle', seenE.size === DL.e.length, seenE.size + '/' + DL.e.length);
  t('daily index stable', E.dailyIndex('2026-12-04', 'm', 120) === E.dailyIndex('2026-12-04', 'm', 120));
}

// ---- little puzzles (rules course, variants' first look)
{
  const src = fs.readFileSync(path.join(ROOT, 'rules.js'), 'utf8'), m = src.match(/const PZ = \{([\s\S]*?)\n\};/);
  const PZ = Function('return {' + m[1] + '}')();
  for (const k in PZ) { const P = E.parse(PZ[k]); t('rules course ' + k + ' unique', E.count(P, 2, 1).n === 1); }
  const want = { draw: [1, 2], nums: [1, 1], loop: [2, 2], xmark: [1, 1], pat: [2, 2], col: [3, 3], trial: [4, 4] };
  for (const k in want) { const g = E.grade(E.parse(PZ[k]), 4).tier; t('rules course ' + k + ' needs its technique', g >= want[k][0] && g <= want[k][1], g); }
  const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), v = app.match(/const VTUT = \{([\s\S]*?)\n\};/);
  const VT = Function('return {' + v[1] + '}')();
  for (const k in VT) t('variant first look ' + k + ' unique', E.count(E.parse(VT[k]), 2, 1).n === 1);
}

// 今日の問題の変わり種 (2026-12-11): every puzzle of daily-var.json has one answer, and the next year's rule days all find a puzzle
{ const DV = require('../../../shared/dailyvar.js'), V = require('../daily-var.json'); let m = 0, days = 0;
  ['m', 'h'].forEach(k => Object.keys(V[k]).forEach(r => V[k][r].forEach(J => { t('daily-var ' + k + ' ' + r + ' #' + m + ' unique', E.count(E.parse(J), 2, 1).n === 1 && J.tm > 0); m++; })));
  ['m', 'h'].forEach(k => DV.days('slither', '2026-12-12', '2027-12-31', k, E.DVAR_PLAN).forEach(x => { days++; t('daily-var pool ' + k + ' ' + x.r, !!(V[k][x.r] && V[k][x.r].length)); }));
  console.log(`daily variants: ${m} puzzles, ${days} rule days`); }

console.log(`${ok} ok, ${bad} failed (${n} puzzles)`);
if (fails.length) { console.log(fails.slice(0, +(process.env.N || 40)).join('\n')); process.exit(1); }
