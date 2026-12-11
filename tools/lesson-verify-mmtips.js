// (2026-12-12 担当A) morris 追32・追45: the lessons' intros and hints against the shape of the answers, on all three boards (nine・six・twelve).
//  追32 every problem's right moves are of the shape the step's intro teaches (a mill, a block, a fork …): a problem never asks for a shape
//       the intro did not teach (the right moves = P.ok, or the P.sc moves that score 20 = 2D problemPoints)
//  追45 a tip of the intro / hint (2D ja and the 3D モリフク words) never points only at wrong moves: when a problem has moves of the kind a tip
//       recommends, one of them is right (block: a block that also makes your pair, remove: the opponent's pair first, mobility: the most
//       steps for you minus the opponent's, blockade: the fewest escapes left …), and a tip that holds on one board only is not said
//       without its board (the twelve's corners have 3 or 4 neighbours: 「角は隣2つ」only for nine)
//  node tools/lesson-verify-mmtips.js → "morris tips: all hold" or the list; also called from tools/lesson-facts.js morris
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..'), W = path.join(ROOT, 'board', 'morris');
const E = require(path.join(W, 'engine.js')), NO = E.NONE;
const FILES = { nine: 'lessons.json', six: 'lessons-six.json', twelve: 'lessons-twelve.json' };

function texts() {   // 2D (ja) and 3D (モリフク) words of every step
  const w = {}, doc = { documentElement: { lang: 'ja' }, querySelectorAll: () => [], addEventListener() {} };
  for (const f of ['i18n.js', 'i18n_more.js']) new Function('window', 'document', fs.readFileSync(path.join(W, f), 'utf8'))(w, doc);
  const T2 = w.I18N.ja, B = require('./lesson-verify-mmbasic.js'), M = B.words3d ? B.words3d().MRJ_LS : null;
  return { t2: (id, k) => T2['ls.' + id + '.' + k] || '', t3: (kind, id) => (M && M[kind] && M[kind][id]) || (kind === 'intro' ? '' : []) };
}

function verify() {
  const out = [], T = texts();
  for (const v of Object.keys(FILES)) {
    const L = JSON.parse(fs.readFileSync(path.join(W, FILES[v]), 'utf8')), G = E.geom(v);
    const pts = (q, side) => { const c = q.clone(); c.side = side; const S = new Set(); for (const x of c.moves()) if (E.mRm(x) !== NO) S.add(E.mTo(x)); return S; };
    const steps = (q, side) => { let n = 0; for (let i = 0; i < G.n; i++) if (q.b[i] === side) n += G.adj[i].filter(j => !q.b[j]).length; return n; };
    const key = m => E.mFrom(m) + '-' + E.mTo(m);
    for (const st of L.steps) {
      const id = st.id, all2 = ['intro', 'hint', 'goal', 'why'].map(k => T.t2(id, k)).join(' '), all3 = [T.t3('intro', id), ...T.t3('ask', id), ...T.t3('hint', id)].join(' ');
      const add = (q, msg) => out.push(`${v} ${id}${q ? ' q' + q : ''}: ${msg}`);
      // a tip that holds on one board only: the corner has 2 neighbours on nine (and six's corners too), 3 or 4 on twelve
      if (v === 'twelve') for (const [w, t] of [['2D', all2], ['3D', all3]]) for (const s of t.split(/[。！？]/)) if (/角/.test(s) && /2つ/.test(s) && /となり|隣/.test(s) && !/ナイン/.test(s)) add(0, `追45 ${w}「${s}」: the twelve's corners have 3 or 4 neighbours`);
      st.problems.forEach((P, j) => {
        const q = j + 1, pos = E.Pos.from(G, P.s), me = pos.side, o = 3 - me, ms = pos.moves();
        let right;
        if (P.ok) { const S = new Set(P.ok); right = m => S.has(m); }
        else { const V = new Map(P.sc), b = Math.max(...P.sc.map(e => e[1])); right = m => V.has(m) && V.get(m) >= b - 6 && !(b > E.WINT && V.get(m) < b); }
        const op0 = pts(pos, o), my0 = pts(pos, me);
        const F = m => { const f = E.mFrom(m), t = E.mTo(m), r = E.mRm(m), a = pos.clone(); a.play(m);
          const pair = G.mills.some(ml => ml.includes(t) && ml.filter(k => k !== t).filter(k => a.b[k] === me).length === 1 && ml.filter(k => k !== t).some(k => !a.b[k]));
          const oPair = i => G.mills.some(ml => ml.includes(i) && ml.filter(k => k !== i).filter(k => pos.b[k] === o).length === 1 && ml.filter(k => k !== i).some(k => !pos.b[k]));
          return { m, f, t, r, mill: r !== NO, blocks: op0.has(t), pair, deg: G.adj[t].length, myN: pts(a, me).size, opN: pts(a, o).size,
            rmPair: r !== NO && oPair(r), rmBlock: r !== NO && G.mills.some(ml => ml.includes(r) && ml.filter(k => k !== r).every(k => pos.b[k] === me)),
            fromMill: f !== NO && pos.inMill(f), opened: f !== NO && pos.inMill(f) && r === NO, enter: f !== NO && a.moves().some(x => E.mTo(x) === f),
            win: a.status() === -1, diff: steps(a, me) - steps(a, o), esc: new Set(a.moves().map(key)).size,
            diag: r !== NO && G.mills.slice(16).some(ml => ml.includes(t) && ml.every(k => k === t || pos.b[k] === me)),
            dblock: op0.has(t) && G.mills.slice(16).some(ml => ml.includes(t) && ml.filter(k => k !== t).every(k => pos.b[k] === o)) }; };
        const A = ms.map(F), R = A.filter(x => right(x.m));
        if (!R.length) { add(q, 'no right move'); return; }
        const need = (ok, what) => { const bad = R.filter(x => !ok(x)); if (bad.length) add(q, `追32 ${bad.map(x => pos.name(x.m)).join('・')} is not ${what}`); };
        const some = (kind, what) => { const K = A.filter(kind); if (K.length && !K.some(x => right(x.m))) add(q, `追45 every ${what} (${K.map(x => pos.name(x.m)).slice(0, 6).join('・')}) is wrong`); };
        switch (id) {
          case 'b_take': need(x => x.mill && x.rmPair, 'a mill taking a piece of the opponent\'s pair'); break;
          case 'b_block': case 'block': case 'sx_block': need(x => x.blocks, 'a block'); some(x => x.blocks && x.pair, 'block that also makes your pair (「ふさいだ駒が、そのまま自分の並びの一部になればなお良し」)'); break;
          case 'b_fly': need(x => x.mill && pos.flying(me), 'a flight that makes a mill'); break;
          case 'b_win': case 'sx_win': need(x => x.win, 'a win'); break;
          case 'mill': need(x => x.mill, 'a mill'); some(x => x.mill && (x.rmPair || x.rmBlock), 'mill taking the opponent\'s pair or a piece that blocks your line (3D intro)'); break;
          case 'remove': need(x => x.mill, 'a mill');
            if (A.some(x => x.mill && x.rmPair)) need(x => x.rmPair, 'a removal from the opponent\'s pair (the intro\'s first: 「ミルを作りかけている駒」)');
            else if (A.some(x => x.mill && x.rmBlock)) need(x => x.rmBlock, 'a removal of a piece that blocks your line (the intro\'s second)'); break;
          case 'fork': need(x => !x.mill && x.myN >= 2, 'two mill points at once'); if (op0.size) add(q, '追32 the opponent has a mill point (the intro:「相手に脅威がないときこそ」)'); break;
          case 'junction': need(x => x.deg >= 3, 'a point of 3+ neighbours (the intro: junctions and side midpoints)'); break;
          case 'counter': need(x => x.blocks && x.myN >= 1, 'a block that makes your own mill point'); some(x => x.blocks && x.myN >= 1, 'block that makes your own mill point'); break;
          case 'double': need(x => x.fromMill && x.mill, 'a step out of a closed mill into another mill'); break;
          case 'openmill': case 'b_reopen': need(x => x.opened && !x.enter, 'an opening the opponent cannot step into'); break;
          case 'mobility': { const mx = Math.max(...A.map(x => x.diff)); some(x => x.diff === mx, `move with the most steps for you minus the opponent's (${mx})`); need(x => x.diff === mx, `the most steps for you minus the opponent's (${mx})`); break; }
          case 'blockade': { const mn = Math.min(...A.map(x => x.esc)); need(x => x.esc === mn, `the fewest escapes left (${mn})`);
            if (R.some(x => x.esc > 0)) for (const [w, t] of [['2D', [T.t2(id, 'intro'), T.t2(id, 'hint')].join(' ')], ['3D', all3]]) for (const s of t.split(/[。！？]/)) if (/最後の(逃げ道|1つ)/.test(s) && !/なら|ば/.test(s)) add(q, `追45 ${w}「${s}」: the answer leaves ${Math.max(...R.map(x => x.esc))} escape(s) (P.wk ${P.wk || 'why'})`);
            break; }
          case 'fly': if (!op0.size) add(q, '追32 the opponent has no mill point (「相手の脅威をふさぎつつ」)'); need(x => x.blocks && x.myN >= 1, 'a block that makes your own mill point'); some(x => x.blocks && x.pair, 'block that makes your pair'); break;
          case 'endgame': if (!op0.size) add(q, '追45 the opponent has no mill point (2D hint「銀の丸が相手の脅威です」)'); need(x => !x.mill && x.opN === 0 && x.myN >= 2, 'a stop of every opponent\'s mill point with two of yours'); break;
          case 'defend': if (!op0.size) add(q, '追45 the opponent has no mill point (2D hint「銀の丸は、相手が次にミルを作れる点です」)'); need(x => x.opN === 0, 'a move that leaves the opponent no mill point'); break;
          case 'sx_nofly': case 'b_move': need(x => x.mill && x.f !== NO && G.adj[x.f].includes(x.t), 'a step that makes a mill'); break;
          case 'tw_diag': need(x => x.diag, 'a mill on a diagonal'); break;
          case 'tw_dblock': need(x => x.dblock, 'a block of a diagonal pair'); break;
          case 'b_place': need(x => x.deg === 4, 'a junction'); break;
          case 'b_mill': need(x => x.mill, 'a mill'); break;
          default: add(q, 'no rule for this step');
        }
        void my0;
      });
    }
  }
  return out;
}
module.exports = { verify };
if (require.main === module) { const r = verify(); console.log(r.length ? r.join('\n') : 'morris tips: all hold'); process.exitCode = r.length ? 1 : 0; }
