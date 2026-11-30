/* ドミノ — check the generated content and the texts: node domino/tools/verify.js [puzzles|lessons|i18n] (all when none)
   puzzles  every 詰めドミノ replays to the player to move, the exact solver (domino/solver.js) agrees with the stored answers,
            the goal is reachable within par, at least 3 moves and at most half of them reach it, the greedy (heaviest tile)
            move is not an answer, no two puzzles are the same position, the stages go easy → hard
   lessons  every lesson problem replays, the stored best move is the solver's unique best (the second is ≥ 2 points worse) —
            except the first lesson (matching ends), where every legal tile is right
   i18n     DOMINO_I18N, the 3D rules course (atlas/rules/domino.js TXT) and the puzzles' TX: every key in all 14 languages,
            the same {placeholders} and [a|b] tiles as English, no empty strings
   Exit code 1 on any failure. */
const path = require('path');
global.window = global;
const E = require('../engine.js'), S = require('../solver.js');
require('../puzzles-data.js'); require('../lessons-data.js');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const what = process.argv[2] || 'all';
let bad = 0; const fail = (...a) => { bad++; if (bad < 40) console.log('  ✗', ...a); };

function replay(P) {
  const M = E.newMatch({ rule: P.r, players: P.n }); M.hand = 1;
  const G = E.newHand(M, E.rng(1), { hands: P.h0.map(h => h.slice()), bone: P.bone0.slice(), lead: P.lead, forced: P.forced });
  for (const [s, id, k] of P.seq) { G.turn = s; E.apply(G, id === 'p' ? { t: 'pass' } : id === 'd' ? { t: 'draw' } : { t: 'play', id, k }); }
  if (P.noBone) G.bone = [];
  return G;
}
const same = (a, b) => a.length === b.length && a.every(x => b.some(y => y[0] === x[0] && y[1] === x[1]));

if (what === 'all' || what === 'puzzles') {
  const P = window.DOMINO_PZ, seen = new Set(), t0 = Date.now(), per = {};
  for (const p of P) {
    const G = replay(p); if (G.turn !== 0 || G.over) { fail(p.id, 'does not replay to the player'); continue; }
    const rk = S.rank(G, p.goal, 0);
    const good = p.goal.type === 'score' ? rk.filter(x => x.v >= p.goal.x) : rk.filter(x => x.ok);
    if (!good.length) fail(p.id, 'goal not reachable within par');
    if (!same(good.map(x => [x.m.id, x.m.k]), p.ans)) fail(p.id, 'answers differ from the solver');
    if (rk.length < 3) fail(p.id, 'fewer than 3 moves');
    if (good.length * 2 > rk.length) fail(p.id, 'more than half the moves work');
    const L = E.legal(G).filter(m => m.t === 'play'); let gm = L[0]; for (const m of L) if (E.pipsOf(m.id) > E.pipsOf(gm.id)) gm = m;
    if (p.ans.some(a => a[0] === gm.id && a[1] === gm.k)) fail(p.id, 'the greedy move solves it');
    const k = S.key(G); if (seen.has(k)) fail(p.id, 'duplicate position'); seen.add(k);
    (per[p.theme] = per[p.theme] || []).push(p);
  }
  for (const th in per) { const L = per[th]; const tiles = L.map(p => p.h0[0].length - p.seq.filter(x => x[0] === 0 && typeof x[1] === 'number').length);
    const a = tiles.slice(0, 10).reduce((s, x) => s + x, 0) / 10, b = tiles.slice(-10).reduce((s, x) => s + x, 0) / 10;
    if (a > b + .01) fail(th, 'the last stage is not harder than the first (tiles ' + a + ' → ' + b + ')');
    console.log(`  puzzles ${th}: ${L.length} (my tiles: first 10 avg ${a.toFixed(1)} → last 10 avg ${b.toFixed(1)})`); }
  console.log(`puzzles: ${P.length} checked in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

if (what === 'all' || what === 'lessons') {
  let n = 0;
  for (const L of window.DOMINO_LS) for (const p of [L.warm, ...L.probs]) {
    n++; const G = replay(p); if (G.turn !== 0 || G.over) { fail(L.id, 'does not replay'); continue; }
    const plays = E.legal(G).filter(m => m.t === 'play');
    if (L.id === 'match') { if (!same(plays.map(m => [m.id, m.k]), p.ans)) fail(L.id, 'answers are not every legal tile'); continue; }
    const rk = S.rankDiff(G, 0).filter(x => x.m.t === 'play');
    if (rk.length < 2) { fail(L.id, 'fewer than 2 moves'); continue; }
    if (rk[0].v - rk[1].v < 2) fail(L.id, 'the best is not ≥ 2 points ahead');
    if (!same([[rk[0].m.id, rk[0].m.k]], p.ans)) fail(L.id, 'stored answer is not the solver best');
  }
  console.log(`lessons: ${window.DOMINO_LS.length} lessons, ${n} positions checked`);
}

if (what === 'all' || what === 'i18n') {
  require('../i18n.js'); require('../i18n-more.js');
  const ph = s => [...String(s).matchAll(/\{\w+\}|\[\d\|\d\]/g)].map(m => m[0]).sort().join(' ');
  const T = window.DOMINO_I18N, en = T.en; let keys = 0;
  for (const l of LANGS) { const d = T[l]; if (!d) { fail('DOMINO_I18N', l, 'missing'); continue; }
    for (const k in en) { keys++; if (d[k] == null || d[k] === '') fail('DOMINO_I18N', l, k, 'missing'); else if (ph(d[k]) !== ph(en[k])) fail('DOMINO_I18N', l, k, 'placeholders', ph(d[k]), '≠', ph(en[k])); } }
  window.AtlasRules = {}; require('../../atlas/rules/domino.js');
  const R = window.AtlasRules.domino.TXT;
  for (const l of LANGS) { const d = R[l]; if (!d) { fail('rules', l, 'missing'); continue; }
    for (const k in R.en) if (k !== 's' && !d[k]) fail('rules', l, k);
    R.en.s.forEach((p, i) => ['say', 'done'].forEach(f => { if (p[f] && !(d.s[i] && d.s[i][f])) fail('rules', l, 'page', i + 1, f); else if (p[f] && ph(p[f]) !== ph(d.s[i][f])) fail('rules', l, 'page', i + 1, f, 'tiles'); })); }
  require('../puzzles.js'); const X = window.DominoPuzzles && window.DominoPuzzles.TX;
  if (X) for (const l of LANGS) { if (!X[l]) { fail('puzzles TX', l); continue; } for (const k in X.en) if (X[l][k] == null) fail('puzzles TX', l, k); }
  console.log(`i18n: ${Object.keys(en).length} keys × ${LANGS.length} languages, the rules course, the puzzles' texts`);
}
console.log(bad ? `FAILED: ${bad}` : 'all OK');
process.exit(bad ? 1 : 0);
