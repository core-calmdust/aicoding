// Lesson check: node diamond/tools/check_lessons.js — every problem of diamond/lessons.json against the engine:
// the right moves are legal and not every move; the rule of the lesson holds (re-measured); the words for every legal
// move in all 14 languages have no hole left ({x}) and never say "ミス"; the facts they name are numbers.
const E = require('../engine.js'), L = require('../lessons.js'), D = require('../lessons.json');
const R = E.ROWS[3], LANGS = Object.keys(L.X); let bad = 0, n = 0;
const err = (...a) => { bad++; console.log('NG', ...a); };
for (const lang of LANGS) for (const k of Object.keys(L.X.en)) if (L.X[lang][k] == null) err('missing', lang, k);
for (const lang of LANGS) for (const [k, v] of Object.entries(L.X[lang])) if (/ミス/.test(v)) err('ミス', lang, k);
for (const S of D.steps) {
  if (!L.IDS.includes(S.id)) err('unknown lesson', S.id);
  if (S.problems.length !== 5) err(S.id, 'problems', S.problems.length);
  S.problems.forEach((P, j) => {
    n++; const s = L.state(E, P.s), ms = E.moves(s, 0), keys = ms.map(m => m.f + '.' + m.t), G = new Set(L.goalOf(P.s));
    if (!P.ok.length || !P.ok.every(k => keys.includes(k))) err(S.id, j, 'ok not legal');
    if (!P.ok.includes(P.best)) err(S.id, j, 'best not in ok');
    if (P.ok.length >= keys.length) err(S.id, j, 'every move is right');
    const g = m => R[m.f] - R[m.t], okM = ms.filter(m => P.ok.includes(m.f + '.' + m.t)), maxG = Math.max(...ms.map(g));
    if (['b_hop', 'b_chain', 's_far'].includes(S.id) && !okM.every(m => g(m) === maxG)) err(S.id, j, 'ok is not the farthest');
    if (S.id === 'b_step' && !okM.every(m => !m.j && g(m) === 1)) err(S.id, j, 'ok is not a climbing step');
    if ((S.id === 'b_enter' || S.id === 'b_finish') && !okM.every(m => !G.has(m.f) && G.has(m.t))) err(S.id, j, 'ok does not enter');
    if (S.id === 's_deep') { const r = E.solveExact(s, 0, [...G], P.N + 1, 300000); if (r.n !== P.N) err(S.id, j, 'par', r.n, P.N); }
    for (const u of keys) for (const lang of LANGS) {
      const r = L.say(E, S.id, P, u, lang); if (/\{\w+\}|undefined|NaN|null/.test(r.html)) err(S.id, j, lang, u, r.html);
    }
    for (const lang of LANGS) { const h = L.hintTx(S.id, P, lang); if (/\{\w+\}|undefined/.test(h)) err(S.id, j, 'hint', lang); }
    if (!L.hintPts(E, S.id, P).length && S.id !== 's_deep') err(S.id, j, 'no hint marks');
  });
}
console.log(bad ? `${bad} problems` : `ok: ${D.steps.length} lessons, ${n} problems, ${LANGS.length} languages`);
process.exit(bad ? 1 : 0);
