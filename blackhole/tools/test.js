#!/usr/bin/env node
/* ブラックホールさがし — the checks (node blackhole/tools/test.js [--fast]).
   1. the light on hand-made boxes: swallowed, straight through, bent, turned back at the rim and between two holes, bent twice;
      a detour is the same both ways
   2. every stage, the rules course's boxes and 730 days of daily boxes: the full probe pins down one placement — proved by the
      engine's search, and on the smaller boxes again by plain enumeration of every placement (an independent count); the CPU
      prober's ★ target (par) is there; the ways the light shows are the level's; no box twice; the levels get harder
   3. the rules course: each example's rays alone settle its box, its first ray shows the page's way
   4. the words: every key in all 14 languages, every key app.js asks for, the course's words in every language */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const FAST = process.argv.includes('--fast');
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails < 40) console.log('FAIL', msg); } };
const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 : 0; };

// ---- 1. the light (5×5: ports 0–4 top left→right, 5–9 right top→bottom, 10–14 bottom right→left, 15–19 left bottom→top)
{ const P = a => E.parse({ w: 5, h: 5, a }), f = (a, p) => E.fire(P(a), p);
  ok(f([12], 2).r === 'H', 'a hole straight ahead swallows');
  { const r = f([12], 0); ok(r.r === 'X' && r.out === 14 && r.bends === 0, 'nothing near: straight through (0 → 14)'); }
  { const r = f([13], 2); ok(r.r === 'X' && r.bends === 1 && r.out === 18, `a hole ahead-left (going down) turns the light west (got ${r.r} ${r.out})`); }
  ok(f([1], 0).r === 'R' && f([1], 0).bends === 0, 'a hole beside the entry at the rim: straight back');
  { const r = f([11, 13], 2); ok(r.r === 'R' && r.bends > 0, 'holes on both sides ahead: back (a U-turn)'); }
  { const r = f([10, 20], 8); ok(r.bends >= 2 || (r.r === 'R' && r.bends > 0), `bent twice (bends ${r.bends})`); }
  const R0 = E.parse({ w: 7, h: 6, a: [3, 17, 30] }); let sym = true;
  for (let p = 0; p < R0.NP; p++) { const r = E.fire(R0, p); if (r.r === 'X') { const b = E.fire(R0, r.out); if (b.r !== 'X' || b.out !== p) sym = false; } }
  ok(sym, 'a detour is the same both ways'); }

// ---- 2. uniqueness, twice
const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
let plain = 0;
function plainCount(P) {   // every placement of n holes, each probed in full: how many answer like P
  const N = P.W * P.H, want = E.allRays(P).map(E.code).join(), at = new Uint8Array(N), idx = []; let n = 0;
  const rec = (s, k) => { if (k === 0) { if (E.allRays(P, at).map(E.code).join() === want) n++; return; }
    for (let c = s; c <= N - k; c++) { at[c] = 1; rec(c + 1, k - 1); at[c] = 0; if (n > 1) return; } };
  rec(0, P.n); plain++; return n;
}
const seen = new Map();
function checkBox(J, name, plainOK) {
  const P = E.parse(J);
  ok(P.n > 0 && P.A.every(c => c >= 0 && c < P.W * P.H), `${name}: holes inside`);
  ok(E.unique(P), `${name}: the full probe pins it down`);
  if (plainOK && binom(P.W * P.H, P.n) <= (FAST ? 3e4 : 3.2e5)) ok(plainCount(P) === 1, `${name}: one placement by plain enumeration`);
  return P;
}
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
ok(S.levels.length === 20 && S.levels.every(L => L.s.length === 30), 'stages: 20 × 30');
let prevMed = 0;
const gD = {};
S.levels.forEach((L, l) => {
  L.s.forEach((J, s) => {
    const nm = `L${l + 1}-${s + 1}`, k = J.a.join(',') + '/' + J.w + 'x' + J.h;
    ok(!seen.has(k), `${nm}: the same box as ${seen.get(k)}`); seen.set(k, nm);
    ok(J.w === L.w && J.h === L.h && J.a.length === L.n, `${nm}: the level's box`);
    ok(J.par > 0 && J.d > 0, `${nm}: par measured`);
    ok([...J.t].every(c => L.r.includes(c)), `${nm}: shows only ${L.r} (has ${J.t})`);
    ok(J.t === E.tags(E.parse(J)), `${nm}: tags as stored`);
    checkBox(J, nm, !FAST || s % 10 === 0);
  });
  if (l === 0) ok(L.s.every(J => /h/.test(J.t) && /b/.test(J.t) && /r/.test(J.t)), 'L1: every stage shows swallowed, bent and back');
  if (L.r.slice(-1) !== (l ? S.levels[l - 1].r.slice(-1) : '')) { const w = L.r.slice(-1); if (l) ok(L.s.every(J => J.t.includes(w)), `L${l + 1}: brings ${w}: every stage shows it`); }
  const m = med(L.s.map(J => J.d)); ok(m >= prevMed, `L${l + 1}: difficulty median ${m} under the level before (${prevMed})`); prevMed = m;
  (gD[L.g] = gD[L.g] || []).push(...L.s.map(J => J.d));
  ok(L.w <= 9 && L.h <= 9, `L${l + 1}: fits a phone (≤ 9 across)`);
});
const G = Object.keys(gD).sort(); G.forEach((g, i) => { if (i) ok(med(gD[g]) > med(gD[G[i - 1]]), `group ${g} harder than ${G[i - 1]}`); });
console.log('difficulty medians by level', S.levels.map(L => med(L.s.map(J => J.d))).join(' '));

// ---- 3. the rules course
global.window = { BlackHoleApp: null };
const rsrc = fs.readFileSync(path.join(__dirname, '..', 'rules.js'), 'utf8');
const PZ = eval('(' + rsrc.match(/const PZ = (\{[\s\S]*?\n\});/)[1] + ')');
const WAY = { h: r => r.r === 'H', b: r => r.r === 'X' && r.bends === 1, r: r => r.r === 'R' && r.bends === 0, m: r => r.bends >= 2 || (r.r === 'R' && r.bends > 0) };
for (const id in PZ) {
  if (id === 'hero') { const P = checkBox(PZ.hero, 'rules hero', true); const o = []; PZ.hero.o.forEach(p => E.addObs(o, p, E.fire(P, p))); ok(E.count(P, o, 2) === 1, 'rules hero: its rays settle it'); continue; }
  const D = PZ[id].d, U = PZ[id].u, Pd = checkBox(D, `rules ${id} example`, true), Pu = checkBox(U, `rules ${id} turn`, true);
  ok(D.a.join() !== U.a.join(), `rules ${id}: the turn is another box`);
  if (id !== 'fire') { const o = []; D.o.forEach(p => E.addObs(o, p, E.fire(Pd, p))); ok(E.count(Pd, o, 2) === 1, `rules ${id}: the example's rays settle it`); }
  if (WAY[id]) { ok(WAY[id](E.fire(Pd, D.o[0])), `rules ${id}: the example's first ray shows the way`); ok(E.tags(Pu).includes(id), `rules ${id}: the turn's box shows it`); }
  if (id === 'k') { ok(E.tags(Pd).includes('k') && E.tags(Pu).includes('k'), 'rules k: both boxes need the count'); }
}

// ---- daily: 730 days from today, all three
const d0 = new Date(), dayS = i => { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayS0 = () => dayS(0);
{ const D = require(path.join(__dirname, '..', 'daily.js')), i = E.dayIndex(dayS0());
  ['e', 'm', 'h'].forEach(k => ok(D[k].length >= i + 731, `daily.js ${k}: covers two years from today (${D[k].length - i} days left)`));
  ['e', 'm', 'h'].forEach(k => ok(new Set(D[k].map(r => r.split(':')[0])).size === D[k].length, `daily.js ${k}: no box twice in the table`)); }
{ const DD = { e: [], m: [], h: [] }, dseen = new Set(); let dup = 0, dt = 0;
  for (let i = 0; i < (FAST ? 12 : 730); i++) { const ds = dayS(i);
    ['e', 'm', 'h'].forEach(k => { const t0 = Date.now(), J = E.daily(ds, k); dt = Math.max(dt, Date.now() - t0); ok(!!J, `daily ${ds} ${k}: built`); if (!J) return;
      const T = E.DAILY[k]; ok(J.w === T.w && J.h === T.h && J.a.length === T.n, `daily ${ds} ${k}: its box`); ok(J.par > 0, `daily ${ds} ${k}: par`);
      checkBox(J, `daily ${ds} ${k}`, k === 'e' && i % 5 === 0);
      if (i < 10) ok(JSON.stringify(E.daily(ds, k)) === JSON.stringify(J), `daily ${ds} ${k}: same on every build`);
      const key = k + J.a.join(); if (dseen.has(key)) dup++; dseen.add(key); DD[k].push(J.par); }); }
  ok(dup === 0, `daily: the same box twice (${dup})`);
  ok(med(DD.e) < med(DD.m) && med(DD.m) < med(DD.h), `daily: par rises e ${med(DD.e)} < m ${med(DD.m)} < h ${med(DD.h)}`);
  console.log(`daily: ${DD.e.length} days, par medians e ${med(DD.e)} · m ${med(DD.m)} · h ${med(DD.h)}, slowest build ${dt} ms`); }

// ---- 4. words
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
require(path.join(__dirname, '..', 'i18n.js')); const W = window.BLACKHOLE_I18N;
const keys = new Set(); LANGS.forEach(l => Object.keys(W[l]).forEach(k => keys.add(k)));
LANGS.forEach(l => keys.forEach(k => ok(W[l][k] != null && (W[l][k] !== '' || k === 'rk.th'), `i18n ${l}: ${k}`)));
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
for (const m of app.matchAll(/\bt\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: app.js uses ${m[1]}`);
for (const m of rsrc.matchAll(/\bT\('([a-z][\w.]*[a-zA-Z0-9])'/g)) ok(keys.has(m[1]), `i18n: rules.js uses ${m[1]}`);
['h', 'b', 'r', 'm', 'k'].forEach(k => ['rule.' + k, 'rule.' + k + '.l', 'rule.' + k + '.s'].forEach(x => ok(keys.has(x), `i18n: ${x}`)));
{ const RW = eval('(' + rsrc.match(/const W = (\{[\s\S]*?\n\});/)[1] + ')'), RU = eval('(' + rsrc.match(/const U = (\{[\s\S]*?\n\});/)[1] + ')');
  LANGS.forEach(l => { Object.keys(RW.ja).forEach(k => ok(RW[l] && RW[l][k], `rules words ${l}: ${k}`)); Object.keys(RU.ja).forEach(k => ok(RU[l] && RU[l][k], `rules ui ${l}: ${k}`));
    ok(/\{m\}/.test(RW[l].f1k), `rules words ${l}: f1k counts {m}`); }); }
console.log(`plain enumerations: ${plain}`);
console.log(fails ? `${fails} FAILED of ${checks}` : `all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
