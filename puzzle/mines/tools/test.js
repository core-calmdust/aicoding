#!/usr/bin/env node
/* キノコスイーパー — the engine, the 600 stages, the daily boards, time attack, the lessons and the hints.
   node mines/tools/test.js   (exit 1 on any failure) */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) pass++; else { fail++; if (bad.length < 40) bad.push(m); } };
const t0 = Date.now();

// ---- rules: numbers, the cascade, chord, solved
{
  const rows = ['.....', '.....', '..*..', '.....', '....*'];
  const w = 5, h = 5, mines = new Uint8Array(25); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '*') mines[y * w + x] = 1; }));
  const P = E.finish({ w, h, s: 0, mines });
  ok(P.n === 2, 'count'); ok(P.num[0] === 0 && P.num[6] === 1 && P.num[18] === 2 && P.num[23] === 1, 'numbers ' + [P.num[6], P.num[18], P.num[23]]);
  const st = E.newState(P); const out = E.reveal(P, st, 0);
  ok(out.length > 1 && out[0].i === 0 && out[0].d === 0, 'cascade from a 0');
  ok(out.every(o => !P.mines[o.i]), 'cascade never opens a mushroom');
  ok(out.every((o, k) => k === 0 || o.d >= out[k - 1].d), 'cascade in rings');
  ok(st.open[0] && !st.open[12], 'mushroom stays closed');
  // a 1 next to the mushroom: chord with the right flag opens; with no flag it does nothing; with a wrong flag the mushroom goes off
  const st2 = E.newState(P); E.reveal(P, st2, 6);
  ok(E.chord(P, st2, 6) === null, 'chord without flags does nothing');
  st2.flag[12] = 1; const c = E.chord(P, st2, 6); ok(c && c.length && !c.some(o => o.boom), 'chord with the right flag opens');
  const st3 = E.newState(P); E.reveal(P, st3, 6); st3.flag[7] = 1; const c3 = E.chord(P, st3, 6); ok(c3 && c3.some(o => o.boom) && st3.boom === 12, 'chord with a wrong flag sets the mushroom off');
  const st4 = E.newState(P); for (let i = 0; i < 25; i++) if (!mines[i]) E.reveal(P, st4, i); ok(E.solved(P, st4), 'solved when every safe cell is open');
  const st5 = E.newState(P); const b = E.reveal(P, st5, 12); ok(b[0].boom && st5.boom === 12 && !E.solved(P, st5), 'opening a mushroom');
  const st6 = E.newState(P); st6.flag[0] = 1; ok(E.reveal(P, st6, 0).length === 0, 'a flagged cell does not open');
}
// ---- pack / parse round trip
{ const P = E.generate({ w: 9, h: 13, n: 22, seed: 99 }); const Q = E.parse(E.pack(P)); ok(Q.w === 9 && Q.h === 13 && Q.n === 22 && Q.s === P.s && Q.mines.every((v, i) => v === P.mines[i]), 'pack/parse'); }

// ---- the solver is sound: on random boards, every cell it decides is right (safe cells are not mushrooms, mushrooms are)
{
  let boards = 0, steps = 0, wrong = 0; const tech = [0, 0, 0, 0, 0];
  for (let k = 0; k < 900; k++) {
    const w = 6 + (k % 5), h = 7 + (k % 9), n = Math.round(w * h * (.12 + (k % 10) * .013));
    const P = E.generate({ w, h, n, seed: k * 7919 + 13, maxTech: 4, tries: 3 }); if (!P) continue; boards++;
    const K = new Uint8Array(P.N); E.applyStep(P, K, { safe: [P.s], mines: [] });
    for (let g = 0; g < 600; g++) { const s = E.step(P, K); if (!s) break; steps++; tech[s.tech]++;
      if (s.mines.some(i => !P.mines[i]) || s.safe.some(i => P.mines[i])) wrong++;
      s.safe.forEach(i => { if (K[i] !== 1) E.applyStep(P, K, { safe: [i], mines: [] }); }); s.mines.forEach(i => { K[i] = 2; }); }
    let open = 0; for (let i = 0; i < P.N; i++) open += K[i] === 1; ok(open === P.safe, 'generated board solved to the end ' + k);
  }
  ok(wrong === 0, 'solver wrong deductions: ' + wrong);
  ok(boards > 800, 'boards generated ' + boards);
  console.log(`solver: ${boards} boards, ${steps} steps (basic ${tech[1]}, pair ${tech[2]}, chain ${tech[3]}, count ${tech[4]}), wrong ${wrong}`);
}

// ---- the 600 stages
{
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  const CH = S.chapters; ok(CH.length === 20, 'chapters ' + CH.length);
  const seen = new Set(); let n = 0, maxMs = 0; const SIM = require('./similar.js'), simAll = [];
  const gMed = {}; const groupOrder = [];
  CH.forEach((C, ci) => {
    ok(C.s.length === 30, `chapter ${ci + 1} has 30`);
    const Ds = [];
    C.s.forEach((J, si) => {
      n++; const id = `${ci + 1}-${si + 1}`;
      const P = E.parse(J);
      ok(!seen.has(J.m), 'duplicate board ' + id); seen.add(J.m);
      ok(P.w <= 10 && P.h <= 18, 'portrait, phone-sized (w ≤ 10, h ≤ 18) ' + id);
      ok(!P.mines[P.s] && P.num[P.s] === 0, 'start is a safe 0 ' + id);
      const st = E.newState(P); E.reveal(P, st, P.s); ok(st.opened / P.safe >= 0.14, `wide first opening ≥ 14 % ${id} (${st.opened}/${P.safe})`);
      if (C.g === 'b') ok(st.opened / P.safe <= 0.75 && E.solveFrom(P).clicks >= 3, `not settled by the first tap ${id}`);
      const a = Date.now(); const r = E.solveFrom(P); maxMs = Math.max(maxMs, Date.now() - a);
      ok(r.ok, 'solvable without guessing ' + id);
      ok(r.tech === J.k, `technique recorded ${id} (${r.tech} vs ${J.k})`);
      ok(J.tm > 0 && J.d > 0, 'target time and difficulty ' + id);
      if (C.g === 'b') ok(r.tech === 1, 'basic chapter needs only basic reading ' + id);
      if (C.g === 'p') ok(r.cnt[2] >= 1 && r.tech === 2, 'pair chapter uses pairs ' + id);
      if (C.g === 'c') ok(r.cnt[3] >= 1, 'chain chapter uses chains ' + id);
      if (C.g === 'n') ok(r.cnt[4] >= 1, 'count chapter uses the count ' + id);
      Ds.push(J.d);
    });
    // the saw (独立レビュー 2026-12-04「のこぎり形が未実装」): each block of five ends on its hardest, the next block starts below that peak
    for (let b = 0; b < 6; b++) { const blk = Ds.slice(b * 5, b * 5 + 5); ok(blk[4] >= Math.max(...blk), `saw: chapter ${ci + 1} block ${b + 1} ends on its peak`); if (b) ok(blk[0] < Ds[b * 5 - 1], `saw: chapter ${ci + 1} block ${b + 1} starts below the peak`); }
    // variety (COMMON 追記「似た問題の連続」): three board shapes, no two neighbours alike (similar.js)
    ok(new Set(C.s.map(J => J.w + 'x' + J.h)).size >= 3, `chapter ${ci + 1} has three board shapes`);
    { const q = SIM.seqStats(C.s); ok(q.mean <= 0.45 && q.max <= 0.9, `chapter ${ci + 1} neighbours differ (mean ${q.mean.toFixed(2)}, max ${q.max.toFixed(2)})`); simAll.push(q.mean); }
    // the chapter rises: the last third harder than the first third (the saw keeps small dips)
    const third = k => Ds.slice(k * 10, k * 10 + 10).reduce((x, y) => x + y, 0) / 10;
    ok(third(2) > third(0), `chapter ${ci + 1} rises (${third(0).toFixed(1)} → ${third(2).toFixed(1)})`);
    const med = Ds.slice().sort((x, y) => x - y)[15];
    (gMed[C.g] = gMed[C.g] || []).push(med); if (!groupOrder.includes(C.g)) groupOrder.push(C.g);
    // the board gets bigger or denser along the chapters of a group
  });
  // inside each group of chapters, the median difficulty rises (allowing a small step back of 10 %)
  for (const g in gMed) { const m = gMed[g]; for (let i = 1; i < m.length; i++) ok(m[i] >= m[i - 1] * 0.9, `group ${g} chapter medians rise ${m.join(',')}`); }
  ok(n === 600, 'stages ' + n);
  // the chapters do not step back: each chapter's median difficulty at least 90 % of the one before (独立レビュー「章12→13で後退」)
  { const meds = CH.map(C => C.s.map(J => J.d).sort((x, y) => x - y)[15]); for (let i = 1; i < meds.length; i++) ok(meds[i] >= meds[i - 1] * 0.9, `chapter ${i + 1} no easier than ${i} (${meds[i - 1]} → ${meds[i]})`); }
  console.log(`stages similarity: mean of neighbours ${(simAll.reduce((a, b) => a + b, 0) / simAll.length).toFixed(2)}`);
  const first = CH[0].s.slice(0, 5).map(J => J.d), last = CH[19].s.slice(-5).map(J => J.d);
  ok(Math.min(...last) > Math.max(...first) * 5, 'the last chapter is far harder than the first');
  console.log(`stages: ${n}, solver max ${maxMs} ms, group medians ${JSON.stringify(gMed)}`);
}

// ---- daily boards: the same on every run, solvable, in tiers, quick to build
{
  let maxMs = 0; const D = { e: [], m: [], h: [] };
  for (let d = 0; d < 60; d++) {
    const dt = new Date(Date.UTC(2026, 11, 1 + d)), ds = dt.toISOString().slice(0, 10);
    for (const k of ['e', 'm', 'h']) {
      const a = Date.now(); const P = E.daily(ds, k); maxMs = Math.max(maxMs, Date.now() - a);
      ok(!!P, 'daily ' + ds + k); if (!P) continue;
      const Q = E.daily(ds, k); ok(E.pack(Q).m === E.pack(P).m && Q.s === P.s, 'daily deterministic ' + ds + k);
      const r = E.solveFrom(P); ok(r.ok, 'daily solvable ' + ds + k); D[k].push(P.d);
      ok(!P.mines[P.s] && P.num[P.s] === 0, 'daily start safe ' + ds + k);
    }
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok(avg(D.e) < avg(D.m) && avg(D.m) < avg(D.h), `daily tiers rise ${avg(D.e).toFixed(1)} < ${avg(D.m).toFixed(1)} < ${avg(D.h).toFixed(1)}`);
  ok(maxMs < 2500, 'daily build time ' + maxMs + ' ms');
  console.log(`daily: 180 boards, slowest ${maxMs} ms, D ${avg(D.e).toFixed(1)} / ${avg(D.m).toFixed(1)} / ${avg(D.h).toFixed(1)}`);
}
// ---- time attack
{ let maxMs = 0; for (const k of ['s', 'm', 'l']) for (let i = 0; i < 25; i++) { const a = Date.now(); const P = E.timeAttack(k, 1000 + i * 77); maxMs = Math.max(maxMs, Date.now() - a); ok(P && E.solveFrom(P).ok, 'time attack ' + k + i); ok(P && P.w === E.TA[k].w && P.n === E.TA[k].n, 'time attack size ' + k); }
  ok(maxMs < 2500, 'time attack build ' + maxMs + ' ms'); console.log(`time attack: 75 boards, slowest ${maxMs} ms`); }

// ---- lessons: each position needs exactly its technique, decides 1–6 cells, shows no 0 next to a hidden cell
{
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lessons.json'), 'utf8'));
  const ids = ['b1', 'b2', 'b3', 'p1', 'p2', 'p3', 'c1', 'n1'];
  ids.forEach(id => { ok(L[id] && L[id].b.length >= 3, 'lesson ' + id);
    L[id].b.forEach((B, k) => {
      const h = B.r.length, w = B.r[0].length, mines = new Uint8Array(w * h), open = new Uint8Array(w * h), flag = new Uint8Array(w * h);
      B.r.forEach((r, y) => [...r].forEach((c, x) => { const i = y * w + x; if (c === '*' || c === 'F') mines[i] = 1; if (c === 'F') flag[i] = 1; if (c === '.') open[i] = 1; }));
      const P = E.finish({ w, h, s: 0, mines }), K = E.knowFrom(P, open); for (let i = 0; i < P.N; i++) if (flag[i]) K[i] = 2;
      let z = 0; for (let i = 0; i < P.N; i++) if (open[i] && !P.num[i] && P.nb[i].some(j => !open[j] && !flag[j])) z++;
      ok(z === 0, `lesson ${id}/${k}: no open 0 next to a hidden cell`);
      const tech = [1, 2, 3, 4].find(t => E.step(P, K, { maxTech: t }));
      ok(tech === L[id].k, `lesson ${id}/${k} needs technique ${L[id].k} (got ${tech})`);
      const f = E.forced(P, K, tech === 4), n = f.safe.length + f.mines.length; ok(n >= 1 && n <= 6, `lesson ${id}/${k} decides 1–6 cells (${n})`);
      ok(f.safe.every(i => !P.mines[i]) && f.mines.every(i => P.mines[i]), `lesson ${id}/${k} targets right`);
    }); });
}

// ---- hints from the middle of games: right cells, a wrong flag first
{
  let n = 0;
  for (let k = 0; k < 200; k++) {
    const P = E.generate({ w: 9, h: 12, n: 20, seed: 4000 + k }); if (!P) continue;
    const st = E.newState(P); E.reveal(P, st, P.s);
    for (let g = 0; g < 3; g++) { const h = E.hint(P, st); if (!h) break; n++;
      ok(h.safe.every(i => !P.mines[i]) && h.mines.every(i => P.mines[i]), 'hint cells right');
      h.safe.forEach(i => E.reveal(P, st, i)); h.mines.forEach(i => { st.flag[i] = 1; }); }
    // a wrong flag next to the opened area is pointed out before anything else
    const cand = []; for (let i = 0; i < P.N; i++) if (!st.open[i] && !P.mines[i] && !st.flag[i] && P.nb[i].some(j => st.open[j])) cand.push(i);
    if (cand.length) { st.flag[cand[0]] = 1; const h = E.hint(P, st); ok(h && h.tech === 0 && h.wrongFlag === cand[0], 'hint points at a wrong flag'); }
  }
  ok(n > 300, 'hints checked ' + n);
}

// (2026-12-05 独立レビュー1「巣の後半が難しくならない」) the hive: each chapter's boards need at least its share of steps beyond the basic
// reading (pairs ≥4, chains ≥6, the count and the masters ≥10), the count chapters use the count before their last step, and no
// chapter's least board asks less than the chapter before it
{ const H = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'hive.json'), 'utf8')), LOW = { b: 0, p: 4, c: 6, n: 10, x: 10 };
  const med = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
  let prev = -1;
  H.chapters.forEach((C, ci) => {
    const hs = C.s.map(J => { const P = E.parse(J), r = E.solveFrom(P); ok(r.ok, `hive ${ci + 1}: solvable`);
      const h = r.cnt[2] + r.cnt[3] + r.cnt[4]; ok(h >= LOW[C.g], `hive ${ci + 1} (${C.g}): steps beyond the basic reading ${h} ≥ ${LOW[C.g]}`);
      if (C.g === 'n') ok(r.steps.some((s, k) => s.tech === 4 && k < r.steps.length - 1), `hive ${ci + 1}: the count before the last step`);
      if (C.g === 'c') ok(r.cnt[3] >= 1, `hive ${ci + 1}: a chain`);
      return h; });
    // no chapter asks less than the one before it: its least board needs at least as many such steps (the median is shown)
    const lo = Math.min(...hs); ok(lo >= prev, `hive ${ci + 1}: least steps beyond the basic reading ${lo} (median ${med(hs)}) ≥ chapter before ${prev}`); prev = lo;
    // (2026-12-06 独立レビュー2「巣の類似度が基準超え」) neighbours differ: mean ≤ 0.42, none over 0.9, at least two shapes, never three alike in a row
    { const q = require('./similar.js').seqStats(C.s); ok(q.mean <= 0.42 && q.max <= 0.9, `hive ${ci + 1}: neighbours differ (mean ${q.mean.toFixed(2)}, max ${q.max.toFixed(2)})`); }
    ok(new Set(C.s.map(J => (J.g || '') + J.w + 'x' + J.h)).size >= 2, `hive ${ci + 1}: two or more board shapes`);
    { const sh = J => (J.g || '') + J.w + 'x' + J.h; let run = 0; for (let k = 2; k < C.s.length; k++) if (sh(C.s[k]) === sh(C.s[k - 1]) && sh(C.s[k]) === sh(C.s[k - 2])) run++; ok(!run, `hive ${ci + 1}: no shape three times in a row (${run})`); }
  }); }

// 今日の問題の変わり種 (2026-12-11): every board of daily-var.json solves from its start without a guess, every rule of the plan has its pool,
// and the next year's rule days all find a board
{ const V = require('../variant.js'), DV = require('../../../shared/dailyvar.js'), J = require('../daily-var.json'); let n = 0;
  ['m', 'h'].forEach(k => Object.keys(J[k]).forEach(r => J[k][r].forEach(b => { const P = V.parse(b), q = V.solveFrom(P, { maxTech: k === 'm' ? 3 : 4 }); ok(q.ok && P.v === r, 'daily-var ' + b.id); n++; })));
  let days = 0; ['m', 'h'].forEach(k => DV.days('mines', '2026-12-12', '2027-12-31', k, E.DVAR_PLAN).forEach(x => { days++; ok(J[k][x.r] && J[k][x.r].length, 'daily-var pool ' + k + ' ' + x.r); }));
  console.log(`daily variants: ${n} boards, ${days} rule days`); }
console.log(`\n${pass} passed, ${fail} failed  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
if (fail) { console.log(bad.join('\n')); process.exit(1); }
