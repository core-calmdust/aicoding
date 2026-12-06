#!/usr/bin/env node
/* すうじループ — every stage (LEVEL 2–21), today's ふつう / むずかしい and the variants, made from their entrances (tools/hooklib.js;
   2026-12-07 ユーザー「最初からハードルが高い」→ 案A：全部作り直す). LEVEL 1 「ちいさな輪」 and today's かんたん: tools/gen-small.js (run it after this).
     node slither/tools/gen-hooks.js cand [key …]    candidates → $SLH_CAND/<key>.jsonl (resumable; keys: L2 … L21, m3, h3, Vshape, Vtime, Vfew)
     node slither/tools/gen-hooks.js pick            → stages.json (keeps LEVEL 1), daily.json (adds m3, h3), variants.json
   The LEVELs keep their sizes, grades and order (and so their record keys); each LEVEL's band (BANDS in hooklib.js) sets its targets.
   pick: the candidates of a LEVEL in D order, the lowest stretch whose median is above the LEVEL before; the most fun in each slice,
   none alike the one before (tools/sim.js), every 5th a little harder then a breath. */
'use strict';
const fs = require('fs'), path = require('path'), E = require('../engine.js'), L = require('./hooklib.js'), SHAPES = require('./shapes.js');
const SIMF = require('./sim.js'), tooAlike = (a, b) => a && b && (SIMF.clue(a, b) > .72 || SIMF.loop(a, b) > .5);
const OUT = path.join(__dirname, '..'), CAND = process.env.SLH_CAND || '/tmp/slh/cand'; fs.mkdirSync(CAND, { recursive: true });
// LEVEL 2–21 (the sizes and grades of 2026-12-05; LEVEL 1 is gen-small.js)
const LV = [
  [5, 5, 2, 'easy'], [6, 6, 2, 'easy'], [6, 7, 2, 'easy'], [7, 7, 2, 'easy'], [7, 8, 2, 'easy'],
  [6, 6, 3, 'mid', 'c'], [8, 8, 2, 'big'], [7, 7, 3, 'mid'], [9, 9, 2, 'big'], [8, 8, 3, 'mid'], [10, 10, 2, 'big'],
  [9, 10, 3, 'mid', '', [2, 3]], [9, 11, 3, 'mid', '', [2, 3]], [9, 9, 3, 'mid'], [10, 10, 3, 'mid'],
  [7, 7, 4, 'hard', 't'], [10, 12, 3, 'mid', '', [2, 3]], [8, 8, 4, 'hard'], [9, 9, 4, 'hard'], [9, 11, 4, 'hard'],
].map(([w, h, g, band, r, gs], i) => ({ key: 'L' + (i + 2), w, h, g, band, r: r || '', gs: gs || (g <= 2 ? [1, 2] : [g, g]) }));
module.exports = { LV };
const PER = 30, WANT = +process.env.SLH_WANT || 48;
const JOBS = {};
LV.forEach(l => { JOBS[l.key] = { n: WANT, mk: (s) => L.make(l.w, l.h, l.band, l.key + ':' + s, { g: l.gs, tries: 900 }) }; });
JOBS.m3 = { n: 150, mk: s => L.make(6, 6, 'easy', 'm3:' + s, { g: [2, 2] }) };
// (2026-12-08 ユーザー「ふつうがちょっと簡単寄り」) ふつう from 2026-12-08: 7×7, band 'normal' (between かんたん and むずかしい)
JOBS.m4 = { n: 150, mk: s => L.make(7, 7, 'normal', 'm4:' + s, { g: [2, 2] }) };
JOBS.h3 = { n: 80, mk: s => L.make(8, 8, 'dh', 'h3:' + s, { g: [2, 2] }) };
JOBS.Vshape = { n: 50, mk: s => { const R = E.rng(E.hash('shape:' + s)), M = SHAPES.pick(R); return L.make(M.w, M.h, 'shape', 'V:' + s, { mask: M, g: [2, 3], tries: 600 }); } };
JOBS.Vtime = { n: 50, mk: s => L.make(6, 6, 'easy', 'Vt:' + s, { g: [2, 2] }) };
JOBS.Vfew = { n: 50, mk: s => L.make(7, 7, 'few', 'Vf:' + s, { g: [3, 4], tries: 600 }) };
const file = k => path.join(CAND, k + '.jsonl');
const load = k => { if (!fs.existsSync(file(k))) return []; const seen = new Set(); return fs.readFileSync(file(k), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(c => !seen.has(c.c) && seen.add(c.c)); };
function dailyPool(k, n) {   // the days in a row never alike (dailyIndex order)
  let cs = load(k).filter(c => c.fun >= 45).sort((a, b) => a.D - b.D); if (cs.length > n) cs = cs.filter((_, i) => i % (cs.length / n) < 1).slice(0, n);
  const N = cs.length, order = []; for (let d = 0; d < N; d++) order.push(E.dailyIndex(new Date(Date.UTC(2026, 0, 1) + d * 864e5).toISOString().slice(0, 10), k, N));
  for (let pass = 0; pass < 8; pass++) { let bad = 0;
    for (let d = 1; d < N; d++) { if (!tooAlike(cs[order[d - 1]], cs[order[d]])) continue; bad++;
      for (let t = 2; t < N; t++) { const d2 = (d + t) % N; if (!d2) continue; const A = cs.slice(); [A[order[d]], A[order[d2]]] = [A[order[d2]], A[order[d]]]; const ok = dd => !tooAlike(A[order[(dd - 1 + N) % N]], A[order[dd]]) && !tooAlike(A[order[dd]], A[order[(dd + 1) % N]]); if (ok(d) && ok(d2)) { cs = A; break; } } }
    if (!bad) break; }
  return cs.map(c => L.slim(c));
}
const cmd = require.main === module ? (process.argv[2] || 'cand') : '';
if (cmd === 'cand') {
  const keys = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(JOBS);
  for (const k of keys) {
    const J = JOBS[k], have = load(k), seen = new Set(have.map(c => c.c)); let s = have.length ? Math.max(...have.map(c => c.seed)) + 1 : 0, fails = 0; const t0 = Date.now();
    while (have.length < J.n && fails < 40) {
      const c = J.mk(s); if (c && !seen.has(c.c)) { c.seed = s; seen.add(c.c); have.push(c); fs.appendFileSync(file(k), JSON.stringify(c) + '\n'); fails = 0; } else if (!c) fails++;
      s++;
      if (have.length % 10 === 0 && c) console.log(k, have.length + '/' + J.n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    console.log(k, 'done', have.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
} else if (cmd === 'pick-daily') {
  // one daily pool only (its candidates in $SLH_CAND): node slither/tools/gen-hooks.js pick-daily m4 — the stages and the other pools stay
  const k = process.argv[3], n = k === 'h3' ? 60 : 120, DL = JSON.parse(fs.readFileSync(path.join(OUT, 'daily.json'), 'utf8'));
  DL[k] = dailyPool(k, n); fs.writeFileSync(path.join(OUT, 'daily.json'), JSON.stringify(DL)); console.log('daily', k, DL[k].length);
} else if (cmd === 'pick') {
  function pick(cands, N, saw = true) {
    const pool = cands.slice().sort((a, b) => a.D - b.D), out = [], used = new Set();
    for (let i = 0; i < N; i++) {
      const lo = Math.floor(i * pool.length / N), hi = Math.max(lo + 1, Math.floor((i + 1) * pool.length / N));
      let best = -1, bs = -1e9; for (let j = lo; j < hi; j++) { if (used.has(j)) continue; const c = pool[j], prev = out[out.length - 1]; const s = c.fun - (prev ? SIMF.clue(prev, c) * 30 + SIMF.loop(prev, c) * 40 : 0); if (s > bs) { bs = s; best = j; } }
      if (best < 0) for (let j = 0; j < pool.length; j++) if (!used.has(j)) { best = j; break; }
      used.add(best); out.push(pool[best]);
    }
    out.sort((a, b) => a.D - b.D);
    if (saw) for (let b = 0; b + 5 <= out.length; b += 5) { const s = out.slice(b, b + 5).sort((x, y) => x.D - y.D); [s[0], s[1], s[2], s[4], s[3]].forEach((c, k) => { out[b + k] = c; }); }
    for (let i = 1; i < out.length; i++) { if (!tooAlike(out[i - 1], out[i])) continue;
      for (let j = i + 1; j < Math.min(out.length, i + 6); j++) { const A = out.slice(); [A[i], A[j]] = [A[j], A[i]]; if (!tooAlike(A[i - 1], A[i]) && !tooAlike(A[i], A[i + 1]) && !tooAlike(A[j - 1], A[j]) && !tooAlike(A[j], A[j + 1])) { out.splice(0, out.length, ...A); break; } } }
    return out;
  }
  const ST = JSON.parse(fs.readFileSync(path.join(OUT, 'stages.json'), 'utf8'));
  const intro = ST.levels[0] && ST.levels[0].intro ? ST.levels[0] : null;
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  let prevMed = intro ? med(intro.s.map(x => x.d)) : 0; const levels = intro ? [intro] : [];
  for (const l of LV) {
    let cs = load(l.key).filter(c => c.fun >= 45 && (l.g > 2 || c.g === 2)); cs.sort((a, b) => a.D - b.D);   // (counting-only boards stay in LEVEL 1)
    const bw = Math.min(cs.length, Math.max(PER, Math.round(PER * 1.4)));
    // the window of the candidates (in D order) whose 30 picked have the lowest median above the LEVEL before (+0.05). A LEVEL that
    // mixes grades 2 and 3 has two humps of D, and that median can jump far up (then the next LEVELs cannot follow): if the lowest
    // median above is more than 0.6 over, the highest one within 0.6 over is taken instead, down to 0.12 under the LEVEL before
    // (claude/slither-puzzle-quality.md 4: a dip of at most 0.15)
    const tries = []; for (let st = 0; st + bw <= cs.length; st++) { const p = pick(cs.slice(st, st + bw), PER); tries.push([med(p.map(c => c.D)), p, st]); }
    let best = tries.filter(x => x[0] > prevMed + .05).sort((a, b) => a[0] - b[0])[0];
    if (!best || best[0] > prevMed + .6) { const alt = tries.filter(x => x[0] <= prevMed + .6 && x[0] > prevMed - .12).sort((a, b) => b[0] - a[0])[0]; if (alt) best = alt; }
    if (!best) best = tries[tries.length - 1];
    const picked = best[1], from = best[2];
    if (picked.length < PER) console.error(l.key, 'short', picked.length);
    prevMed = med(picked.map(c => c.D));
    levels.push({ s: picked.map(c => L.slim(c)), g: l.g, w: l.w, h: l.h, r: l.r });
    console.log(l.key, l.w + 'x' + l.h, 'cands', cs.length, 'from', from, 'median D', prevMed.toFixed(2));
  }
  fs.writeFileSync(path.join(OUT, 'stages.json'), JSON.stringify({ v: 3, levels }));
  // today's ふつう / むずかしい from the day of release (app.js NEW_FROM): days in a row never alike
  const DL = JSON.parse(fs.readFileSync(path.join(OUT, 'daily.json'), 'utf8'));
  for (const [k, n] of [['m3', 120], ['h3', 60], ['m4', 120]]) { if (!load(k).length) continue;
    let cs = load(k).filter(c => c.fun >= 45).sort((a, b) => a.D - b.D); if (cs.length > n) cs = cs.filter((_, i) => i % (cs.length / n) < 1).slice(0, n);
    const N = cs.length, order = []; for (let d = 0; d < N; d++) order.push(E.dailyIndex(new Date(Date.UTC(2026, 0, 1) + d * 864e5).toISOString().slice(0, 10), k, N));
    for (let pass = 0; pass < 8; pass++) { let bad = 0;
      for (let d = 1; d < N; d++) { if (!tooAlike(cs[order[d - 1]], cs[order[d]])) continue; bad++;
        for (let t = 2; t < N; t++) { const d2 = (d + t) % N; if (!d2) continue; const A = cs.slice(); [A[order[d]], A[order[d2]]] = [A[order[d2]], A[order[d]]]; const ok = dd => !tooAlike(A[order[(dd - 1 + N) % N]], A[order[dd]]) && !tooAlike(A[order[dd]], A[order[(dd + 1) % N]]); if (ok(d) && ok(d2)) { cs = A; break; } } }
      if (!bad) break; }
    DL[k] = cs.map(c => L.slim(c)); console.log('daily', k, DL[k].length);
  }
  fs.writeFileSync(path.join(OUT, 'daily.json'), JSON.stringify(DL));
  const sets = [];
  for (const [k, key] of [['shape', 'Vshape'], ['time', 'Vtime'], ['few', 'Vfew']]) {
    const cs = load(key).filter(c => c.fun >= 45), p = pick(cs, 30);
    sets.push({ k, s: p.map(c => L.slim(c, k === 'time' ? { tl: Math.round(L.par(c) / 10 * 1.25) } : null)) }); console.log('var', k, p.length);
  }
  fs.writeFileSync(path.join(OUT, 'variants.json'), JSON.stringify({ v: 3, sets }));
}
