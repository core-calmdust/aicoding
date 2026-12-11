#!/usr/bin/env node
/* プリズマティカ — the checks (node neonmirror/tools/test.js [--fast]).
   1. the laser on hand-made boards: straight through, turned by ／ and ＼, stopped by a block, split by a half mirror, dyed by a
      coloured mirror (and the last colour wins); a laser without splits or colours is the same both ways
   2. every stage, the rules course's boards and 730 days of daily boards: the full probe pins down one placement — proved by the
      engine's search, and on the smaller boards again by plain enumeration of every placement (an independent count); the CPU
      prober's ★ target (par) is there; the pieces and what the lasers show are the level's; no board twice; the levels get harder
   3. the rules course: each example's lasers alone settle its board, its first laser shows the page's piece at work
   4. the words: every key in all 14 languages, every key app.js asks for, the course's words in every language */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const FAST = process.argv.includes('--fast');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', msg); } };
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 : 0; };

// ---- 1. hand-made boards (5×5: ports 0–4 top left→right, 5–9 right top→bottom, 10–14 bottom right→left, 15–19 left bottom→top)
const B = a => E.parse({ w: 5, h: 5, a });
const outs = (P, p) => JSON.stringify(E.fire(P, p).outs);
ok(outs(B([]), 0) === '[[14,0]]', 'empty: straight down and out at the bottom');
ok(outs(B([[12, 1]]), 2) === '[[17,0]]', '／ turns a laser going down to the left');
ok(outs(B([[12, 1]]), 7) === '[[12,0]]', '／ turns a laser going left downwards');
ok(outs(B([[12, 2]]), 2) === '[[7,0]]', '＼ turns a laser going down to the right');
ok(outs(B([[12, 3]]), 2) === '[]' && E.fire(B([[12, 3]]), 2).lost, 'a block stops the laser');
ok(JSON.stringify(E.fire(B([[12, 4]]), 2).outs.map(o => o[0]).sort((x, y) => x - y)) === '[12,17]', 'a half mirror: one through, one turned');
ok(outs(B([[12, 9]]), 2) === '[[17,1]]', 'a pink mirror turns and dyes');
ok(outs(B([[12, 9]]), 17) === '[[2,1]]', 'a pink mirror the other way round too');
{ const P = B([[12, 9], [10, 18]]), r = E.fire(P, 2); ok(r.outs.length === 1 && r.outs[0][0] === 0 && r.outs[0][1] === 2 && r.dyes === 2, `the last coloured mirror's colour wins (got ${JSON.stringify(r.outs)} dyes ${r.dyes})`); }
ok(outs(B([[12, 1], [10, 2]]), 2) !== outs(B([[12, 1]]), 2), 'a second mirror changes the way');
// one-way mirrors (2026-12-09): 6/7 ／＼ silvered on the upper face (／ top-left, ＼ top-right), 14/15 on the lower
ok(outs(B([[12, 6]]), 2) === '[[17,0]]' && outs(B([[12, 6]]), 17) === '[[2,0]]', 'one-way ／ (upper face): turns a laser that meets the face');
ok(outs(B([[12, 6]]), 12) === '[[2,0]]' && outs(B([[12, 6]]), 7) === '[[17,0]]', 'one-way ／ (upper face): from the back it goes straight through');
ok(outs(B([[12, 14]]), 12) === '[[7,0]]' && outs(B([[12, 14]]), 2) === '[[12,0]]', 'one-way ／ (lower face): turns from below, passes from above');
ok(outs(B([[12, 7]]), 2) === '[[7,0]]' && outs(B([[12, 7]]), 17) === '[[7,0]]', 'one-way ＼ (upper face): turns from above, passes from the left');
ok(outs(B([[12, 15]]), 17) === '[[12,0]]' && outs(B([[12, 15]]), 7) === '[[17,0]]', 'one-way ＼ (lower face): turns from the left, passes from the right');
ok(E.fire(B([[12, 14]]), 2).outs[0][1] === 0 && E.colOf(14) === 0, 'a one-way mirror never dyes');
ok(!B([[12, 6]]).rev && B([[12, 6]]).oneway, 'a box with a one-way mirror: the way back is not the same laser');
{ const c = E.KIND_CODES.o; ok(c.length === 4 && E.flipOf(c[0]) === c[1] && E.flipOf(c[3]) === 0, 'a one-way mirror turns through its four directions'); }
// a box where a laser would circle for ever: the trace says so, and the search never counts it
// (four one-way mirrors at a square's corners, the laser from the left on row 1 slips in through a back and goes round)
{ const P = B([[6, 14], [8, 15], [18, 6], [16, 7]]), r = E.fire(P, 18); ok(r.loop && !r.outs.length, 'a laser can circle among one-way mirrors (the trace says loop)');
  ok(E.count(P, E.obsAll(P), 2) === 0, 'the search never counts a placement where a laser circles'); ok(E.tags(P).includes('l'), 'tags: l'); }
{ const R = E.rng(5); let bad = 0;
  for (let t = 0; t < 300; t++) { const a = [], used = new Set(); for (let i = 0; i < 3; i++) { let c; do c = Math.floor(R() * 25); while (used.has(c)); used.add(c); a.push([c, [1, 2, 3][Math.floor(R() * 3)]]); }
    const P = B(a); for (let p = 0; p < 20; p++) { const r = E.fire(P, p); if (r.outs.length === 1) { const q = r.outs[0][0], b2 = E.fire(P, q); if (b2.outs.length !== 1 || b2.outs[0][0] !== p) bad++; } } }
  ok(bad === 0, `without splits and colours a laser's way is the same both ways (${bad} not)`); }

// ---- 2. every board the game gives
// plain enumeration: every way to put the box's pieces (kinds, cells, directions), each fired from every emitter; how many answer as P does
let plain = 0;
function plainCount(P) {
  plain++;
  const N = P.W * P.H, want = Array.from({ length: P.NP }, (_, p) => E.code(E.fire(P, p))).join('|');
  const kinds = []; for (const k of E.KINDS) for (let i = 0; i < (P.inv[k] || 0); i++) kinds.push(k);
  let n = 0; const a = [], used = new Uint8Array(N);
  const rec = (i, from) => {
    if (n > 1) return;
    if (i === kinds.length) { const Q = E.parse({ w: P.W, h: P.H, a: a.slice() }), rs = Array.from({ length: P.NP }, (_, p) => E.fire(Q, p));
      // (a one-way box: a placement where a laser would circle for ever is no box — the rules say no laser does)
      if (!(Q.oneway && rs.some(r => r.loop)) && rs.map(E.code).join('|') === want) n++; return; }
    const k = kinds[i], st = i && kinds[i - 1] === k ? from : 0;   // the same kind in rising cells (no placement counted twice)
    for (let c = st; c < N; c++) { if (used[c]) continue; used[c] = 1; for (const v of E.KIND_CODES[k]) { a.push([c, v]); rec(i + 1, c + 1); a.pop(); } used[c] = 0; }
  };
  rec(0, 0); return n;
}
const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
const ways = P => { let w = 1, left = P.W * P.H; for (const k of E.KINDS) { const m = P.inv[k] || 0; if (m) { w *= binom(left, m) * Math.pow(E.KIND_CODES[k].length, m); left -= m; } } return w; };
const seen = new Map();
function checkBox(J, name, plainOK) {
  const P = E.parse(J);
  ok(P.n > 0 && P.A.every(([c, v]) => c >= 0 && c < P.W * P.H && E.kindOf(v)), `${name}: pieces inside`);
  ok(E.unique(P), `${name}: the full probe pins it down`);
  if (plainOK && ways(P) <= (FAST ? 4e4 : 2.5e5)) ok(plainCount(P) === 1, `${name}: one placement by plain enumeration`);
  return P;
}
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
ok(S.levels.length === 24 && S.levels.every(L => L.s.length === 30), 'stages: 24 × 30');
ok(S.levels.every(L => L.s.every(J => !J.t.includes('l'))), 'stages: no laser circles in any box');
let prevMed = 0;
const gD = {};
S.levels.forEach((L, l) => {
  L.s.forEach((J, s) => {
    const nm = `L${l + 1}-${s + 1}`, k = J.a.map(x => x.join('.')).join(',') + '/' + J.w + 'x' + J.h, P = E.parse(J);
    ok(!seen.has(k), `${nm}: the same board as ${seen.get(k)}`); seen.set(k, nm);
    ok(J.w === L.w && J.h === L.h && E.KINDS.every(x => (P.inv[x] || 0) === (L.inv[x] || 0)), `${nm}: the level's board and pieces`);
    ok(J.par > 0 && J.d > 0 && Array.isArray(J.o) && J.o.length === J.par, `${nm}: par measured, the CPU's order kept`);
    ok(J.t === E.tags(P), `${nm}: tags as stored`);
    { const obs = []; J.o.forEach(p => E.addObs(obs, P, p, E.fire(P, p))); ok(E.count(P, obs, 2) === 1, `${nm}: the CPU's lasers settle it`); }
    checkBox(J, nm, !FAST || s % 10 === 0);
  });
  const NEED = { a: 'b', b: 'h', c: 's', d: 'c', e: 'h', f: 't' };
  ok(L.s.every(J => J.t.includes(NEED[L.g])), `L${l + 1}: every stage shows the course's piece at work (${NEED[L.g]})`);
  if (l && S.levels[l - 1].g !== L.g) prevMed = 0;   // each course starts gentle again
  const m = med(L.s.map(J => J.d)); ok(m >= prevMed, `L${l + 1}: difficulty median ${m} under the level before (${prevMed})`); prevMed = m;
  (gD[L.g] = gD[L.g] || []).push(...L.s.map(J => J.d));
  ok(L.w <= 7 && L.h <= 7, `L${l + 1}: fits a phone (≤ 7 across)`);
});
ok(med(gD.e) > med(gD.a), `the mix course is harder than the first (${med(gD.e)} > ${med(gD.a)})`);
console.log('difficulty medians by level', S.levels.map(L => med(L.s.map(J => J.d))).join(' '));

// ---- 3. the rules course
global.window = { NeonMirrorApp: null };
const rsrc = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + rsrc.match(/const PZ = (\{[\s\S]*?\n\});/)[1] + ')');
const WAY = { fire: r => r.bends === 0 && r.outs.length === 1, m: r => r.bends > 0, mark: r => r.bends > 0, b: r => !r.outs.length, s: r => r.outs.length > 1, c: r => r.outs.some(o => o[1]), o: r => r.thru > 0 };
const TAG = { m: 'b', mark: 'b', b: 'h', s: 's', c: 'c', o: 'w' };
for (const id in PZ) {
  if (id === 'hero') { const P = checkBox(PZ.hero, 'rules hero', true); const o = []; PZ.hero.o.forEach(p => E.addObs(o, P, p, E.fire(P, p))); ok(E.count(P, o, 2) === 1, 'rules hero: its lasers settle it'); continue; }
  const D = PZ[id].d, U = PZ[id].u, Pd = checkBox(D, `rules ${id} example`, true), Pu = checkBox(U, `rules ${id} turn`, true);
  ok(JSON.stringify(D.a) !== JSON.stringify(U.a), `rules ${id}: the turn is another board`);
  if (id !== 'fire') { const o = []; D.o.forEach(p => E.addObs(o, Pd, p, E.fire(Pd, p))); ok(E.count(Pd, o, 2) === 1, `rules ${id}: the example's lasers settle it`); }
  ok(WAY[id](E.fire(Pd, D.o[0])), `rules ${id}: the example's first laser shows the piece at work`);
  if (TAG[id]) ok(E.tags(Pu).includes(TAG[id]), `rules ${id}: the turn's board shows it`);
}

// ---- daily: 730 days from today, all three
const d0 = new Date(), dayS = i => { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayS0 = () => dayS(0);
{ const D = require(path.join(__dirname, '..', 'daily.js')), i = E.dayIndex(dayS0());
  ['e', 'm', 'h'].forEach(k => ok(D[k].length >= i + 731, `daily.js ${k}: covers two years from today (${D[k].length - i} days left)`));
  ['e', 'm', 'h'].forEach(k => ok(D[k].every(r => /^(\d+\.\d+,)*\d+\.\d+:\d+$/.test(r)), `daily.js ${k}: rows are cell.code,…:par`));
  ['e', 'm', 'h'].forEach(k => ok(new Set(D[k].map(r => r.split(':')[0])).size === D[k].length, `daily.js ${k}: no box twice in the table`)); }
{ const DD = { e: [], m: [], h: [] }, dseen = new Set(); let dup = 0, dt = 0;
  for (let i = 0; i < (FAST ? 12 : 730); i++) { const ds = dayS(i);
    ['e', 'm', 'h'].forEach(k => { const t0 = Date.now(), J = E.daily(ds, k); dt = Math.max(dt, Date.now() - t0); ok(!!J, `daily ${ds} ${k}: built`); if (!J) return;
      const T = E.DAILY[k], n = Object.values(T.inv).reduce((x, y) => x + y, 0); ok(J.w === T.w && J.h === T.h && J.a.length === n, `daily ${ds} ${k}: its board`); ok(J.par > 0, `daily ${ds} ${k}: par`);
      checkBox(J, `daily ${ds} ${k}`, k === 'e' && i % 5 === 0);
      if (i < 10) ok(JSON.stringify(E.daily(ds, k)) === JSON.stringify(J), `daily ${ds} ${k}: same on every build`);
      const key = k + JSON.stringify(J.a); if (dseen.has(key)) dup++; dseen.add(key); DD[k].push(J.par); }); }
  ok(dup === 0, `daily: the same box twice (${dup})`);
  ok(med(DD.e) < med(DD.m) && med(DD.m) < med(DD.h), `daily: par rises e ${med(DD.e)} < m ${med(DD.m)} < h ${med(DD.h)}`);
  console.log(`daily: ${DD.e.length} days, par medians e ${med(DD.e)} · m ${med(DD.m)} · h ${med(DD.h)}, slowest build ${dt} ms`); }

// ---- 4. words
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
require(path.join(__dirname, '..', 'i18n.js')); const W = window.NEONMIRROR_I18N;
const keys = new Set(); LANGS.forEach(l => Object.keys(W[l]).forEach(k => keys.add(k)));
LANGS.forEach(l => keys.forEach(k => ok(W[l][k] != null && (W[l][k] !== '' || k === 'rk.th'), `i18n ${l}: ${k}`)));
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
for (const m of app.matchAll(/\bt\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: app.js uses ${m[1]}`);
for (const m of rsrc.matchAll(/\bT\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: rules.js uses ${m[1]}`);
['m', 'b', 's', 'c', 'x'].forEach(k => ['rule.' + k, 'rule.' + k + '.l', 'rule.' + k + '.s'].forEach(x => ok(keys.has(x), `i18n: ${x}`)));
{ const RW = eval('(' + rsrc.match(/const W = (\{[\s\S]*?\n\});/)[1] + ')'), RU = eval('(' + rsrc.match(/const U = (\{[\s\S]*?\n\});/)[1] + ')');
  LANGS.forEach(l => { Object.keys(RW.ja).forEach(k => ok(RW[l] && RW[l][k], `rules words ${l}: ${k}`)); Object.keys(RU.ja).forEach(k => ok(RU[l] && RU[l][k], `rules ui ${l}: ${k}`));
    ok(/\{m\}/.test(RW[l].f1k), `rules words ${l}: f1k counts {m}`); }); }
// ---- 新しい駒の日 (2026-12-11): every box of daily-var.js has one answer, its piece and the tier's par; the next year's piece days all find a box
{ const V = require(path.join(__dirname, '..', 'daily-var.js')), DV = require('../../../shared/dailyvar.js'), PLAN = [{ from: '2026-12-12', m: ['s', 'c', 'o'], h: ['c', 'o'] }];
  const has = { s: P => P.split, c: P => P.colour, o: P => P.oneway }, band = { m: [8, 11], h: [10, 13] }; let n = 0;
  ok(/m: \['s', 'c', 'o'\], h: \['c', 'o'\]/.test(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8')), 'daily-var: the plan is app.js DVAR_PLAN');
  ['m', 'h'].forEach(k => Object.keys(V[k]).forEach(r => V[k][r].forEach((row, i) => { const [a, par] = row.split(':'), P = E.parse({ w: V.n, h: V.n, a: a.split(',').map(x => x.split('.').map(Number)), par: +par });
    ok(E.unique(P) && has[r](P) && +par >= band[k][0] && +par <= band[k][1], `daily-var ${k} ${r} #${i + 1}: one answer, its piece, par ${par}`); n++; })));
  let days = 0; ['m', 'h'].forEach(k => DV.days('neonmirror', '2026-12-12', '2027-12-31', k, PLAN).forEach(x => { days++; ok(V[k][x.r] && V[k][x.r].length >= 20, `daily-var pool ${k} ${x.r}`); }));
  console.log(`daily variants: ${n} boxes, ${days} piece days`); }
console.log(`plain enumerations: ${plain}`);
console.log(fails ? `${fails} FAILED of ${checks}` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
