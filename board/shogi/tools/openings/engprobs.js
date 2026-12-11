// (2026-12-11 第3期・定跡) Engine-made practice for the openings that Floodgate never plays (the surprise openings 筋違い角・鬼殺し・
// 嬉野流・角頭歩・立石流・エルモ急戦 and 藤井システム): their game problems (mode freq, "the move played most") had 0〜3 positions and
// none passed ①②④⑤, so the sets were study-only (noPractice). Here the problems come from the line itself, the way the hex openings
// do it (hex/tools/op_curate.js): the opponent leaves the shown line (one of the engine's top moves, or a plausible slip up to 500 below its best, that is not the line's), the
// engine plays on 0 or 2 more plies, and the strategy side is to move. The question is "the best move here?" (mode cp, the same
// scoring as the handicap sets: SHOGI.points / movePoints cp). Kept only when
//   ① the site's engine (NNUE) puts one move first at depth 8 AND depth 9, each with a new engine (追84)
//   ② every other move is 200+ below it at both depths (= 12 points or less in the cp scoring), the game is not decided (no mate,
//      |value| ≤ 2500)
//   ③ 3+ legal moves
//   ④ the set's pattern (src pat; mirrored for Gote) holds, the strategy side is to move, not in check
//   ⑤ 5 squares or more from every other shogi problem (lessons, ramps, every opening's problems) and the ones chosen; one answer
//      at most twice; 追1: not the study line's own position with the line's move as the answer
//   ⑥ easy → hard by the squares changed from the start position
// tools/lesson-verify.js shogiOpen checks the same on its own (ENG sets).
// node board/shogi/tools/openings/engprobs.js id[,id…] [max=7] [--wide]   (--wide: our second-best moves too, for a set with few)   → engprobs.json (id → problems), then node build.js
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../..'), ROOT = path.join(DIR, '../..');
const E = require(path.join(DIR, 'engine.js')), CU = require('./curate.js'), { conv, START } = require('./kif.js');
const WE = require('./wasm-engine.js');
const WIDE = process.argv.includes('--wide'), ids = (process.argv[2] || '').split(',').filter(Boolean), MAX = +((process.argv.find(a => a.startsWith('max=')) || 'max=7').slice(4));
const OUTF = path.join(__dirname, 'engprobs.json'), OUT = fs.existsSync(OUTF) ? JSON.parse(fs.readFileSync(OUTF, 'utf8')) : {};
const CATS = ['beg', 'mid', 'adv', 'sp', 'new', 'castle'], SRC = {};
CATS.forEach(c => require(`./src/${c}.js`).forEach(e => { SRC[e.id] = e; }));
const GAP = 200, VMAX = 2500, LOSS = 500;
const read = (sfen, d) => WE.loadSync().analyze(sfen, { depth: d });   // (a new engine every time: the same values whatever was read before, 追84)
// the pool of ⑤: every other problem of the shogi lessons and openings
const pool = [];
for (const c of CATS) JSON.parse(fs.readFileSync(path.join(DIR, `openings-${c}.json`), 'utf8')).sets.forEach(s => (s.problems || []).concat(s.lineProbs || []).forEach(p => pool.push([s.id, CU.brd(p.sfen)])));
JSON.parse(fs.readFileSync(path.join(DIR, 'openings.json'), 'utf8')).sets.forEach(s => (s.problems || []).forEach(p => pool.push([s.id, CU.brd(p.sfen)])));
JSON.parse(fs.readFileSync(path.join(DIR, 'lessons.json'), 'utf8')).grades.forEach(g => { g.problems.forEach(p => pool.push([g.id, CU.brd(p.sfen)])); (g.ramp || []).forEach(r => r.sfen && pool.push([g.id, CU.brd(r.sfen)])); });
const S0 = CU.brd(START);
for (const id of ids) {
  const e = SRC[id]; if (!e) { console.error('no set', id); continue; }
  const side = e.side === 'w' ? 1 : 0, C0 = CU.compile(e.pat, false), C1 = e.mirror ? CU.compile(e.pat, true) : null;
  const usi = conv(e.line, e.start).usi, start = e.start || START, maxPly = Math.min(usi.length, e.maxPly || 99);
  const at = k => { const p = new E.Position(); p.setSfen(start); for (const u of usi.slice(0, k)) { p.doMove(p.fromUsi(u)); p.sp = 0; } return p; };
  const lineB = []; for (let k = 0; k <= usi.length; k++) lineB.push([CU.brd(at(k).sfen()), usi[k]]);
  const onTheme = p => { const m0 = CU.match(p, C0), m1 = C1 && CU.match(p, C1), strat = m0 && !m1 ? side : m1 && !m0 ? 1 - side : -1; return strat === p.side && p.side === side && !p.inCheck(); };
  // candidates: the opponent leaves the line (any of its top 20 at depth 6 within LOSS of its best, not the line's move), then 0, 2 or 4
  // more plies (our best, the opponent's top 3)
  const cands = new Map();
  const push = (p, last) => { const sf = p.sfen(), key = sf.split(' ').slice(0, 3).join(' '); if (!cands.has(key) && onTheme(p)) cands.set(key, { sfen: sf, lastTo: E.makeSq(+last[2], last.charCodeAt(3) - 96) }); };   // (lastTo: the square the opponent just moved to — a recapture there is told apart below)
  for (let k = 1; k < maxPly; k++) { const p0 = at(k); if (p0.side === side) continue;
    const R0 = read(p0.sfen(), 6);
    for (const r of R0.slice(0, 20)) { if (r.usi === usi[k] || R0[0].s - r.s > LOSS) continue;   // (the opponent's top moves and its plausible slips: up to LOSS below its best — the surprise openings live on those)
      const p1 = at(k); p1.doMove(p1.fromUsi(r.usi)); p1.sp = 0; if (!p1.legalMoves(true).length) continue; push(p1, r.usi);
      const grow = (q, depth) => {   // (our best, then the opponent's top 3 — twice: 2 and 4 plies after it left the line)
        if (!depth) return; for (const b of read(q.sfen(), 6).slice(0, WIDE ? 2 : 1)) { const q2 = new E.Position(); q2.setSfen(q.sfen()); q2.doMove(q2.fromUsi(b.usi)); q2.sp = 0;   // (--wide: our 2nd move too)
        for (const r2 of read(q2.sfen(), 6).slice(0, 3)) { const q3 = new E.Position(); q3.setSfen(q2.sfen()); q3.doMove(q3.fromUsi(r2.usi)); q3.sp = 0; if (!q3.legalMoves(true).length) continue; push(q3, r2.usi); grow(q3, depth - 1); } } };
      grow(p1, 2); } }
  console.error(id, 'candidates', cands.size);
  const keep = [];
  for (const { sfen, lastTo } of cands.values()) {
    const p = new E.Position(); p.setSfen(sfen); const ms = p.legalMoves(true); if (ms.length < 3) continue;
    const B = CU.brd(sfen); if (pool.some(([w, b]) => w !== id && CU.dist(B, b) <= 4)) continue;
    const r8 = read(sfen, 8); if (r8.length < 3 || Math.abs(r8[0].s) > VMAX || r8[0].s - r8[1].s < GAP) continue;
    const r9 = read(sfen, 9); if (r9[0].usi !== r8[0].usi || Math.abs(r9[0].s) > VMAX || r9[0].s - r9[1].s < GAP) continue;
    const A = r8[0].usi; if (lineB.some(([b, u]) => u === A && CU.dist(B, b) <= 4)) continue;   // (追1)
    const cand = r9.slice(0, 12).map(x => [x.usi, x.s]);
    const am = p.fromUsi(A), recap = !E.isDrop(am) && !!p.board[E.mTo(am)] && E.mTo(am) === lastTo;
    keep.push({ kind: 'best', mode: 'cp', src: 'eng', sfen, cand, accept: [A], pv: [A], floor: r9[r9.length - 1].s - 1, d: CU.dist(B, S0), gap: Math.min(r8[0].s - r8[1].s, r9[0].s - r9[1].s), recap });
    console.error(' ok', A, 'gap', keep[keep.length - 1].gap, 'v', r9[0].s);
  }
  // ⑤ one answer at most twice, 5+ squares between the chosen; ⑥ easy → hard; spread over the range when more pass
  keep.sort((a, b) => a.d - b.d);
  // (a plain recapture of the piece just taken — the same lesson every time — at most once in a set)
  const pick = [], ans = new Map();
  for (const P of keep) { const A = P.accept[0], B = CU.brd(P.sfen); if ((ans.get(A) || 0) >= 2 || (P.recap && pick.some(Q => Q.recap)) || pick.some(Q => CU.dist(B, CU.brd(Q.sfen)) <= 4)) continue; ans.set(A, (ans.get(A) || 0) + 1); pick.push(P); }
  const chosen = pick.length > MAX ? [...Array(MAX).keys()].map(i => pick[Math.round(i * (pick.length - 1) / (MAX - 1))]) : pick;
  console.error(id, 'passed', keep.length, 'chosen', chosen.length, chosen.map(P => P.accept[0] + ':' + P.d).join(' '));
  OUT[id] = chosen.map(({ d, gap, recap, ...P }) => P);
  for (const P of chosen) pool.push([id + '*', CU.brd(P.sfen)]);
  const NOW = fs.existsSync(OUTF) ? JSON.parse(fs.readFileSync(OUTF, 'utf8')) : {}; NOW[id] = OUT[id]; fs.writeFileSync(OUTF, JSON.stringify(NOW));   // (read again: another run may have written its sets meanwhile)
}
