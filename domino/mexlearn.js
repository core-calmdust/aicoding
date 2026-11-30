/* ドミノ — メキシカン・トレインのルールコースとレッスン (domino/mexlearn.js; window.MexLearn). Both run on the Mexican-train
   table in its guided mode (atlas/games/domino-mt.js H.GUIDE): MexLearn.guide(key, lang, t, done) → the GUIDE object.
   · 'mtrules': the rules course — the station and the engine, your own train, the Mexican train, a double to cover, drawing
     and the marker, playing on a marked train, the end of a round and the 13 rounds.
   · 'mtplan' · 'mtdbl' · 'mtoff': the lessons (../domino/mexlessons-data.js DOMINO_MTLS: a warm-up and 5 problems each; the
     answers come from many Monte Carlo playouts, the best move leading the second by 2.5 pips or more). Results are kept with
     the other lessons (DominoLessons.saveRes, 'aicoding-domino-lessons'). */
(function (root) {
  'use strict';
  const MT = () => root.MexTrain;
  const T = (a, b) => MT().tid(a, b);
  // a position from a fixed deal: hands as [a, b] pairs, the boneyard (the last tile is drawn first), trains as chains of [a, b]
  // from the engine, markers; seat 0 to play
  function pos(o) {
    const X = MT(), n = o.n || 2, M = X.newMatch({ players: n }); M.rounds = [o.eng]; M.ri = -1;
    const G = X.newHand(M, null, { hands: o.hands.map(h => h.map(p => T(...p))), bone: (o.bone || []).map(p => T(...p)), first: 0 });
    (o.trains || []).forEach((ch, k) => { let end = o.eng; ch.forEach(p => { const id = T(...p), x = X.other(id, end); G.trains[k].tiles.push({ id, o: end, x }); end = x; }); G.trains[k].end = end; });
    (o.marks || []).forEach(k => { G.trains[k].mark = true; });
    G.turn = 0; return G;
  }
  function rules(lang, t) {
    const P = (k, o) => Object.assign({ say: t('mt.c.' + k), done: o && o.act === 'look' ? '' : t('mt.c.' + k + '.ok') }, o);
    const bone6 = [[0, 4], [1, 6], [2, 7], [3, 11], [0, 8], [2, 4]];
    const pages = [
      P('station', { G: () => pos({ eng: 12, hands: [[[12, 5], [5, 9], [9, 9], [9, 3], [8, 1]], [[12, 6], [6, 6], [0, 2], [10, 11], [1, 3]]], bone: bone6 }), act: 'look' }),
      P('own', { G: () => pos({ eng: 12, hands: [[[12, 5], [5, 9], [9, 9], [9, 3], [8, 1]], [[12, 6], [6, 6], [0, 2], [10, 11], [1, 3]]], bone: bone6 }), act: 'play', glow: m => m.k === 0, ok: m => m.k === 0 && m.id === T(12, 5), task: t('mt.g.tapOwn') }),
      P('mex', { G: () => pos({ eng: 12, hands: [[[12, 8], [5, 9], [9, 9], [9, 3], [8, 1]], [[6, 6], [0, 2], [10, 11], [1, 3]]], bone: bone6, trains: [[[12, 5]], [[12, 6]]] }), act: 'play', glow: m => m.k === 2, ok: m => m.k === 2, task: t('mt.g.tapMex') }),
      P('dbl', { G: () => pos({ eng: 12, hands: [[[9, 9], [9, 3], [8, 1], [4, 4]], [[6, 6], [0, 2], [10, 11], [1, 3]]], bone: bone6, trains: [[[12, 5], [5, 9]], [[12, 6]], [[12, 8]]] }), act: 'play', glow: m => m.id === T(9, 9) || (m.k === 0 && m.id === T(9, 3)), ok: (m, G) => m.k === 0 && (G.again || m.id === T(9, 9)), until: G => G.open < 0 && G.turn !== 0, mid: t('mt.c.dbl.mid'), task: t('mt.g.tapDbl') }),
      P('draw', { G: () => pos({ eng: 12, hands: [[[8, 1], [4, 4], [0, 6]], [[6, 6], [0, 2], [10, 11], [1, 3]]], bone: [[0, 4], [1, 6], [2, 7], [3, 11], [0, 8], [2, 10]], trains: [[[12, 5], [5, 9], [9, 9], [9, 3]], [[12, 6], [6, 2]], [[12, 7]]] }), act: 'draw', task: t('mt.g.tapBone') }),
      P('marked', { G: () => pos({ eng: 12, hands: [[[8, 1], [4, 4], [2, 5]], [[6, 6], [0, 2], [10, 11], [1, 3]]], bone: [[0, 4], [1, 6]], trains: [[[12, 5], [5, 9], [9, 9], [9, 3]], [[12, 6], [6, 2]], [[12, 7]]], marks: [0, 1] }), act: 'play', glow: m => m.k === 1, ok: m => m.k === 1, task: t('mt.g.tapMarked') }),
      P('end', { G: () => pos({ eng: 12, hands: [[[4, 4]], [[6, 6], [0, 2]]], bone: [], trains: [[[12, 5], [5, 9], [9, 9], [9, 3], [3, 4]], [[12, 6], [6, 2], [2, 5]], [[12, 7], [7, 1]]], marks: [1] }), act: 'play', ok: () => true, task: t('mt.g.tapOut') }),
      P('rounds', { G: () => pos({ eng: 11, hands: [[[11, 5], [5, 9], [9, 9], [9, 3], [8, 1]], [[11, 6], [6, 6], [0, 2], [10, 12], [1, 3]]], bone: bone6 }), act: 'look', last: true }),
    ];
    Object.defineProperty(pages[pages.length - 1], 'say', { get: () => { try { if (root.DominoLessons) root.DominoLessons.saveRes('mtrules', 100, 100); } catch (e) {} return t('mt.c.rounds'); } });
    return { pages, name: '' };
  }
  function lesson(key, lang, t, onDone) {
    const L = (root.DOMINO_MTLS || []).find(x => x.id === key); if (!L) return null;
    const probs = [L.warm].concat(L.probs), PTS = 20, HINT = 4, PASS = .75, max = PTS * 5;
    const X = MT();
    const setup = p => { const M = X.newMatch({ players: p.n }); M.rounds = [p.eng]; M.ri = -1; const G = X.newHand(M, null, { hands: p.hands, bone: p.bone, first: 0 }); G.trains = p.trains.map((Tr, k) => { let end = p.eng; const tiles = Tr.t.map(([id, o]) => { const x = X.other(id, o); end = x; return { id, o, x }; }); return { tiles, end, mark: !!Tr.m, own: k < p.n ? k : -1 }; }); G.log = (p.log || []).slice(); return G; };
    let score = 0, hints = 0; const answered = {};
    const th = L.theme, tl = id => { const [a, b] = X.TILES[id]; return `[${a}|${b}]`; };
    const pages = probs.map((p, i) => ({ G: () => setup(p), act: 'lesson', say: i === 0 ? `<b>${t('mt.l.' + th + '.t')}</b> · ${t('ls.warm')}<br>${t('mt.l.' + th + '.c')}` : t('ls.qn', { i, n: 5 }) + ' — ' + t('ls.q', { i }), task: t('ls.task') }));
    pages.push({ G: () => setup(probs[probs.length - 1]), act: 'look', last: true, say: '' });
    const GD = {
      pages, name: '',
      judge(i, G, m) {
        const p = probs[i], [aid, ak] = p.ans[0], ok = m.t === 'play' && m.id === aid && m.k === ak;
        const v = p.vals.find(x => x[0] === m.id && x[1] === m.k), best = p.vals[0];
        if (ok && i > 0 && !answered[i]) score += Math.max(0, PTS - hints * HINT);
        answered[i] = true; hints = 0;
        const why = t('mt.l.' + th + '.w', { t: tl(aid) }) + ' ' + (ok ? '' : t('mt.l.diff', { t: tl(m.id), d: v ? (best[2] - v[2]).toFixed(1) : '?' }));
        if (i === probs.length - 1) setTimeout(() => {}, 0);
        return { ok, say: (ok ? '✓ ' + t('ls.ok') : '✕ ' + t('ls.ng')) + ' ' + why };
      },
      hint(i, G) { hints++; const p = probs[i]; return hints >= 2 ? { say: t('mt.l.' + th + '.h2', { t: tl(p.ans[0][0]) }), id: p.ans[0][0] } : { say: t('mt.l.' + th + '.h') }; },
      endLabel: () => t('ls.list'),
    };
    // the last page: the result
    const lastSay = () => { const pass = score >= max * PASS; try { if (root.DominoLessons) root.DominoLessons.saveRes(key, score, max); } catch (e) {} if (onDone) try { onDone(); } catch (e) {} return pass ? t('ls.passed', { p: score, m: max }) : t('ls.failed', { p: score, m: max, q: max * PASS }); };
    Object.defineProperty(pages[pages.length - 1], 'say', { get: lastSay });
    return GD;
  }
  function guide(key, lang, t, onDone) { return key === 'mtrules' ? rules(lang, t) : lesson(key, lang, t, onDone); }
  const LIST = ['mtrules', 'mtplan', 'mtdbl', 'mtoff'];
  const api = { guide, rules, lesson, pos, LIST };
  root.MexLearn = api;
})(typeof window !== 'undefined' ? window : globalThis);
