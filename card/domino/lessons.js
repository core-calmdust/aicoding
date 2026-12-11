/* ドミノ — lessons (domino/lessons.js): the data and the judging (DominoLessons, shared with the 3D table) and the 2D page's
   lesson list and lesson bar (DmLessons, only when DmApp is on the page).
   Data: domino/lessons-data.js (window.DOMINO_LS, made by tools/gen_lessons.js). Each lesson: a warm-up (the idea shown on an
   easy position, not scored) and 5 problems. Every position is open (all hands shown, nobody draws) and solved exactly
   (solver.js rankDiff: the hand's final difference with both sides at their best), so the answer is the one best move.
   Scoring as the series: 20 points a problem, −4 for a hint, 75 % to pass. Progress 'aicoding-domino-lessons' { id: { best, pass } }.
   The reasons are facts of the position (the points at the end of the hand with best play, a pass that follows, the score now …). */
(function (root) {
  'use strict';
  const E = root.DominoEngine, SV = root.DominoSolver;
  const KEY = 'aicoding-domino-lessons', PTS = 20, HINT = 4, PASS = .75;
  const all = () => root.DOMINO_LS || [];
  const byId = id => all().find(l => l.id === id);
  const t = (lang, k, v) => root.DOMINO_I18N.t(lang, k, v);
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveRes(id, score, max) { const o = load(), r = o[id] || {}; r.best = Math.max(r.best || 0, score); r.max = max; r.pass = r.pass || score >= max * PASS; r.clear = r.pass; o[id] = r; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} return r; }
  // the position of a problem as a hand (a match of its own)
  function setup(P, M) {
    M = M || E.newMatch({ rule: P.r, players: P.n, target: 999 }); M.hand = 1;
    const G = E.newHand(M, Math.random, { hands: P.h0, bone: P.bone0, lead: P.lead, forced: P.forced });
    for (const [s, id, k] of P.seq) { G.turn = s; E.apply(G, id === 'p' ? { t: 'pass' } : { t: 'play', id, k }); }
    if (P.noBone) G.bone = [];
    return { M, G };
  }
  const tl = id => { const [a, b] = E.TILES[id]; return '[' + a + '|' + b + ']'; };
  // is m an answer? (a tile that fits two ends the same way counts both)
  function isAnswer(L, P, G, m) {
    if (L.id === 'match') return E.legal(G).some(x => x.t === 'play' && x.id === m.id);
    const best = P.vals[0][2];
    const v = valueOf(P, G, m);
    return v != null && v >= best;
  }
  function valueOf(P, G, m) { const f = P.vals.find(x => x[0] === m.id && x[1] === m.k); if (f) return f[2]; if (!SV) return null; return SV.diff(SV.child(G, m), 0, new Map()); }
  // the reason, from the position: what the answer does, and what the chosen move leads to
  function reason(L, P, G, m, lang) {
    const ans = P.ans[0], ok = isAnswer(L, P, G, m), best = P.vals.length ? P.vals[0][2] : 0, mine = L.id === 'match' ? 0 : valueOf(P, G, m);
    const A = { id: ans[0], k: ans[1] }, W = SV.child(G, A);
    const facts = [];
    if (L.id === 'match') facts.push(t(lang, 'lw.match', { t: tl(m.id), v: E.ends(G).map(e => e.v).filter((v, i, a) => a.indexOf(v) === i).join('・') }));
    else if (L.id === 'heavy') facts.push(t(lang, 'lw.heavy', { t: tl(A.id), n: E.pipsOf(A.id) }));
    else if (L.id === 'double') facts.push(t(lang, 'lw.double', { t: tl(A.id) }));
    else if (L.id === 'keep') facts.push(t(lang, 'lw.keep', { t: tl(A.id) }));
    else if (L.id === 'block') facts.push(t(lang, 'lw.block', { t: tl(A.id) }));
    else if (L.id === 'fives') facts.push(t(lang, 'lw.fives', { t: tl(A.id), n: W.pts[0] - G.pts[0] }));
    else if (L.id === 'fivesdef') facts.push(t(lang, 'lw.fivesdef', { t: tl(A.id) }));
    else if (L.id === 'pair') facts.push(t(lang, 'lw.pair', { t: tl(A.id) }));
    if (L.id !== 'match') facts.push(t(lang, 'lw.score', { t: tl(A.id), v: sg(best) }) + (ok ? '' : ' ' + t(lang, 'lw.yours', { t: tl(m.id), v: sg(mine) })));
    if (!ok && L.id !== 'match') { const W2 = SV.child(G, m); if (!W2.over && E.legal(W2)[0].t === 'pass' && G.teams[W2.turn] !== 0 && L.id !== 'block') { /* (the rival passes after yours too) */ }
      const Wm = SV.child(G, m); let k = 0; while (!Wm.over && Wm.turn !== 0 && k++ < 4) E.apply(Wm, SV.rankDiff(Wm, 0)[0].m); if (!Wm.over && Wm.turn === 0 && E.legal(Wm)[0].t === 'pass') facts.push(t(lang, 'lw.stuck')); }
    return facts.join(' ');
  }
  const sg = v => (v > 0 ? '+' : '') + v;
  function hintFor(L, P, G, lang, level) {
    if (level <= 1) return t(lang, 'ls.' + L.id + '.h');
    return t(lang, 'lh.glow');
  }
  const api = { all, byId, load, saveRes, setup, isAnswer, valueOf, reason, hintFor, PTS, HINT, PASS };
  root.DominoLessons = api;

  /* ---------------- the 2D page: the list and the lesson bar ---------------- */
  const A = root.DmApp; if (!A || !root.document) return;
  const $ = s => document.querySelector(s), esc = s => A.esc(s), T = (k, v) => A.t(k, v);
  let cur = null;   // { L, i (−1 = warm-up), score, hint, answered, ok, msg }
  function art(L) { const P = L.warm, sp = setup(P).G, TL = root.DominoTiles; const h = sp.hands[0].slice(0, 4); return `<span style="display:flex;gap:3px;justify-content:center">${h.map(id => TL.svg(...E.TILES[id], { set: A.set.tiles, w: 44, v: true })).join('')}</span>`; }
  function open() {
    A.openOv('#lessonOverlay'); const o = load();
    const cards = all().map((L, i) => { const r = o[L.id] || {}, pct = r.max ? Math.round((r.best || 0) / r.max * 100) : 0;
      return `<button type="button" class="lx-card${r.pass ? ' done' : ''}" data-ls="${L.id}"><span class="lx-th">${art(L)}</span><span class="lx-tx"><span class="lx-top"><span class="lx-no">${i + 1}</span>${r.pass ? `<span class="lx-st ok">✓ ${esc(T('ls.pass'))}</span>` : ''}</span><b>${esc(T('ls.' + L.id + '.t'))}</b><small>${esc(T('ls.' + L.id + '.d'))}</small><span class="lx-bar"><i style="width:${pct}%"></i></span><small>${esc(T('rule.' + L.r))} · ${esc(T('ls.steps'))}</small></span></button>`; }).join('');
    $('#lessonModal').innerHTML = `<div class="lx-head"><h2>${esc(T('btn.lesson'))}</h2><p>${esc(T('ls.intro'))}</p></div><div class="lx-grid lesson-list lx-on">${cards}</div><div class="modal-actions"><button class="mbtn" id="lsClose">${esc(T('close'))}</button></div>`;
    $('#lsClose').onclick = () => A.closeOv('#lessonOverlay');
    $('#lessonModal').onclick = e => { const b = e.target.closest('[data-ls]'); if (b) { A.closeOv('#lessonOverlay'); start(b.dataset.ls); } };
  }
  function start(id) {
    const L = byId(id); if (!L) return;
    A.unsched(); A.persistKeep();
    cur = { L, i: -1, score: 0, hint: 0, answered: false, ok: false, msg: '' };
    loadStep();
  }
  function prob() { return cur.i < 0 ? cur.L.warm : cur.L.probs[cur.i]; }
  function loadStep() {
    const S = A.S, P = prob(), { M } = setup(P);
    S.M = M; S.mode = 'lesson'; S.PZ = null; S.over = false; S.recorded = true; S.log = []; S.snap = null; S.busy = false; S.sel = -1; S.hint = -1;
    cur.hint = 0; cur.answered = false; cur.ok = false; cur.msg = cur.i < 0 ? T('ls.' + cur.L.id + '.c') : T('ls.q', { i: cur.i + 1 });
    A.render();
  }
  function gate(m) {
    if (!cur || cur.answered) return false;
    const P = prob(), G = A.G, ok = isAnswer(cur.L, P, G, m);
    cur.answered = true; cur.ok = ok;
    const why = reason(cur.L, P, G, m, A.LANG);
    if (ok) { if (cur.i >= 0) cur.score += Math.max(0, PTS - cur.hint * HINT); A.sfx('ok'); cur.msg = '✓ ' + T('ls.ok') + ' ' + why; }
    else { A.sfx('ng'); cur.msg = '✕ ' + T('ls.ng') + ' ' + why; A.S.hint = P.ans[0][0]; A.S.sel = P.ans[0][0]; }
    A.S.busy = true; A.render();
    return ok;   // (the right move is played on the board; a wrong one is not)
  }
  function nextStep() {
    if (!cur) return;
    if (cur.i < 4) { cur.i++; loadStep(); return; }
    const max = PTS * 5, r = saveRes(cur.L.id, cur.score, max);
    cur.msg = (cur.score >= max * PASS ? T('ls.passed', { p: cur.score, m: max }) : T('ls.failed', { p: cur.score, m: max, q: max * PASS })); cur.done = true; void r;
    A.render();
  }
  function quit() { cur = null; A.backToGame(); }
  function actHtml() {
    if (!cur) return '';
    const step = cur.i < 0 ? T('ls.warm') : T('ls.qn', { i: cur.i + 1, n: 5 });
    const btns = cur.done ? `<button type="button" class="btn" data-lsa="list">${esc(T('ls.list'))}</button><button type="button" class="btn primary" data-lsa="again">${esc(T('btn.again'))}</button>`
      : (!cur.answered ? `<button type="button" class="btn" data-lsa="hint">${esc(T('btn.hint'))}</button>` : '') + (cur.answered || cur.i < 0 && cur.hint > 1 ? `<button type="button" class="btn primary" data-lsa="next">${esc(T('ls.next'))} ▶</button>` : '');
    return `<span class="msg" style="flex:1 1 100%"><b>${esc(T('ls.' + cur.L.id + '.t'))}</b> · ${esc(step)}${cur.i >= 0 ? ` · ${cur.score}${esc(T('pts'))}` : ''}</span><span class="msg" style="flex:1 1 100%;font-weight:600">${esc(cur.msg)}</span>${btns}<button type="button" class="btn ghost" data-lsa="quit">${esc(T('ls.quit'))}</button>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-lsa]'); if (!b || !cur) return;
    const a = b.dataset.lsa;
    if (a === 'hint') { cur.hint++; const P = prob(); if (cur.hint >= 2) { A.S.hint = P.ans[0][0]; A.S.sel = -1; } cur.msg = hintFor(cur.L, P, A.G, A.LANG, cur.hint); A.render(); }
    else if (a === 'next') nextStep(); else if (a === 'quit') quit(); else if (a === 'list') { quit(); open(); } else if (a === 'again') start(cur.L.id);
  });
  root.DmLessons = { open, start, gate, actHtml, after() {}, handEnd() {}, reply: g => SV.rankDiff(g, 0)[0].m, hint: g => [{ m: { id: prob().ans[0][0], k: prob().ans[0][1] } }], hold: () => !!cur };
})(typeof window !== 'undefined' ? window : globalThis);
