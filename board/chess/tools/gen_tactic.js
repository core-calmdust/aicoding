// (2026-11-28 第2期 担当A) candidates for the chess tactics lessons「ただの駒を取る」capture・「狙われた駒を守る」escape — random sparse
// boards that pass the strict checks of tools/lesson-verify-chbasic.js (one answer by the material search and the site's engine).
// usage: node chess/tools/gen_tactic.js <capture|escape|fork|pin|mate2|promote> <spec> [count] [seed]   spec: white pieces / black pieces, e.g. "Q,N,P,P/r,b,n,p,p"
'use strict';
const path = require('path');
const V = require(path.join(__dirname, '../../../tools/lesson-verify-chbasic.js'));
const Lb = V.lib(), { E } = Lb;
const [sid, spec, cnt = '5', seed0 = '1'] = process.argv.slice(2);
let seed = +seed0 >>> 0 || 1; const rnd = n => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed % n; };
const [ws, bs] = spec.split('/').map(x => x ? x.split(',').filter(Boolean) : []);
const pool = V.pool(Lb, (s) => V.DONE.has(s));
function fenOf(b, side) { let f = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let c = 0; c < 8; c++) { const x = b[r * 8 + c]; if (!x) e++; else { if (e) f += e; e = 0; f += x; } } if (e) f += e; if (r) f += '/'; } return f + ' ' + side + ' - - 0 1'; }
const W = process.env.ENG !== '0' ? require('./wasm.js') : null;
const found = []; const want = +cnt; const X3 = V.words3d(() => 0).X, FX = (f, u) => X3.chLsF(f, u);
for (let it = 0; it < 3e6 && found.length < want; it++) {
  const b = Array(64).fill(''); const put = (ch) => { for (;;) { const i = rnd(64); if (b[i]) continue; if (/p/i.test(ch) && ((i >> 3) === 0 || (i >> 3) === 7)) continue; b[i] = ch; return i; } };
  put('K'); put('k'); ws.forEach(c => put(c.toUpperCase())); bs.forEach(c => put(c.toLowerCase()));
  if (b.some((c, i) => (c === 'p' && (i >> 3) === 1) || (c === 'P' && (i >> 3) === 6))) continue;   // (no pawn one step from promoting: the lesson is not about promotion)
  const K = b.indexOf('K'), k = b.indexOf('k'); if (Math.max(Math.abs((K >> 3) - (k >> 3)), Math.abs((K & 7) - (k & 7))) < 2) continue;
  const fen = fenOf(b, 'w'); let p; try { p = E.Pos.fromFEN(fen); } catch (e) { continue; }
  if (p.inCheck()) continue; { const z = E.Pos.fromFEN(fen); z.side ^= 1; if (z.inCheck()) continue; }
  const legal = p.legal().map(m => p.uci(m)); if (legal.length < 8) continue;
  const m0 = Lb.mat(p, 0), hgOp = V.hanging(Lb, fen, 1), hgMe = V.hanging(Lb, fen, 0);
  let keep = null; const K3 = () => keep || (keep = Object.fromEntries(legal.map(u => [u, Lb.keep(fen, u)])));
  let ans, d;
  if (sid === 'capture') {
    if (hgOp.length < 2 || hgMe.length) continue;
    const caps = legal.filter(u => p.b[E.sqOf(u.slice(2, 4))]); if (caps.length < 3) continue;
    const kp = K3(), mx = Math.max(...legal.map(u => kp[u])), right = legal.filter(u => kp[u] === mx);
    if (right.length !== 1 || mx < m0 + 2) continue; ans = right[0]; if ((p.b[E.sqOf(ans.slice(0, 2))] & 7) === 6) continue;
    if (process.env.DEFD && !Lb.after(fen, ans).legal().some(m => (m >> 7 & 127) === E.sqOf(ans.slice(2, 4)))) continue;   // (DEFD=1: a defended piece worth more than the taker)
    if (legal.some(u => u !== ans && kp[u] > mx - 2)) continue;
    if (!hgOp.includes(ans.slice(2, 4))) continue;
    if (legal.some(u => u !== ans && u.slice(2, 4) === ans.slice(2, 4))) continue;   // (one piece can take it: the words name the target, not the taker)
    if (hgOp.some(s => !legal.some(u => u.slice(2, 4) === s && kp[u] >= m0))) continue;   // (2D hint: the red frames can be taken without a loss)
    d = legal.length;
  } else if (sid === 'fork') {   // (2026-12-04 担当A4) a quiet move (no capture, not the king) that hits two pieces or more (the king counts, pawns do not) and wins 2 or more
    if (hgOp.length || hgMe.length) continue;
    const kp = K3(), mx = Math.max(...legal.map(u => kp[u])), right = legal.filter(u => kp[u] === mx);
    if (right.length !== 1 || mx < m0 + 2) continue; ans = right[0];
    if (p.b[E.sqOf(ans.slice(2, 4))] || (p.b[E.sqOf(ans.slice(0, 2))] & 7) === 6 || ans.length > 4) continue;
    if (legal.some(u => u !== ans && kp[u] > mx - 2)) continue;
    if (FX(fen, ans).hits.filter(x => x !== 'p').length < 2) continue;
    if (process.env.PC && 'xpnbrqk'[p.b[E.sqOf(ans.slice(0, 2))] & 7] !== process.env.PC) continue;
    d = legal.length;
  } else if (sid === 'pin') {   // (2026-12-04 担当A4) a quiet move of a bishop / rook / queen that lines up two enemy pieces (a pin to the king
    // that leaves the front piece no move, or a skewer) and wins 2 or more; SK=1 a skewer, SK=0 a pin
    if (hgOp.length || hgMe.length) continue;
    const kp = K3(), mx = Math.max(...legal.map(u => kp[u])), right = legal.filter(u => kp[u] === mx);
    if (right.length !== 1 || mx < m0 + 2) continue; ans = right[0];
    if (p.b[E.sqOf(ans.slice(2, 4))] || !'bqr'.includes('xpnbrqk'[p.b[E.sqOf(ans.slice(0, 2))] & 7]) || ans.length > 4) continue;
    if (legal.some(u => u !== ans && kp[u] > mx - 2)) continue;
    const L = FX(fen, ans).line; if (!L) continue;
    if (process.env.SK === '1' && !L.skewer) continue; if (process.env.SK === '0' && (L.skewer || L.bk !== 'k')) continue;
    if (!L.skewer && !V.pinStuck(Lb, fen, ans)) continue;
    if (process.env.PC && 'xpnbrqk'[p.b[E.sqOf(ans.slice(0, 2))] & 7] !== process.env.PC) continue;
    d = legal.length;
  } else if (sid === 'mate2') {   // (2026-12-04 担当A4) one first move that mates in 2 (no mate in 1), 3 checks or more, 2 replies or more;
    // CHK=1 the answer checks, CHK=0 a quiet move; SAC=1 the moved piece can be taken (a sacrifice)
    if (Lb.mates1(p).length) continue;
    const chk = legal.filter(u => Lb.after(fen, u).inCheck()); if (chk.length < 3) continue;
    const S = Lb.m2set(fen); if (S.length !== 1) continue; ans = S[0];
    if ((p.b[E.sqOf(ans.slice(0, 2))] & 7) === 6 || ans.length > 4) continue;
    const z = Lb.after(fen, ans); if (z.legal().length < 2) continue;
    if (process.env.CHK === '1' && !z.inCheck()) continue; if (process.env.CHK === '0' && z.inCheck()) continue;
    const G = FX(fen, ans); if (process.env.SAC === '1' && !G.taken) continue; if (process.env.SAC === '0' && G.taken) continue;
    if (process.env.PC && 'xpnbrqk'[p.b[E.sqOf(ans.slice(0, 2))] & 7] !== process.env.PC) continue;
    d = legal.length;
  } else if (sid === 'promote') {   // (2026-12-04 担当A4) a one-square push of the own pawn nearest to promoting, that pawn's only move, after which
    // it runs home pushed straight whatever the other side does (V.pawnRuns); after every move of another piece it does not
    const own = []; for (let i = 0; i < 64; i++) if (b[i] === 'P') own.push(i); if (!own.length) continue;
    const near = own.reduce((x, y) => (y >> 3) > (x >> 3) ? y : x), nm = 'abcdefgh'[near & 7] + ((near >> 3) + 1);
    if (own.some(i => i !== near && (i >> 3) >= (near >> 3) - 1)) continue;   // (every other pawn 2 ranks behind or more: 「成るまでまだ遠い」)
    const mv = legal.filter(u => u.slice(0, 2) === nm); if (mv.length !== 1 || mv[0].slice(0, 1) !== mv[0].slice(2, 3) || +mv[0][3] !== +mv[0][1] + 1) continue;
    ans = mv[0]; if (!V.pawnRuns(Lb, fen, ans)) continue;
    const sq = E.sqOf(nm); if (legal.some(u => !u.startsWith(nm) && Lb.after(fen, u).b[sq] && V.pawnRuns(Lb, fen, u, sq))) continue;
    if (hgMe.length || legal.filter(u => own.some(i => u.slice(0, 2) === 'abcdefgh'[i & 7] + ((i >> 3) + 1))).length < 3) continue;   // (③ the 2D frames every own pawn: 3 pawn moves or more)
    if (Lb.after(fen, ans).inCheck()) continue; d = legal.length;
  } else {
    if (hgOp.length || hgMe.length !== 1) continue; const s0 = hgMe[0]; if ((p.b[E.sqOf(s0)] & 7) === 1) continue;
    const own = legal.filter(u => u.slice(0, 2) === s0); if (own.length < 4) continue;
    const kp = K3(), right = legal.filter(u => kp[u] >= m0); if (right.length !== 1) continue; ans = right[0];
    if (ans.slice(0, 2) !== s0) continue; if (legal.some(u => u !== ans && kp[u] > m0 - 2)) continue;
    d = legal.length;
  }
  const B = Lb.brd(fen); if (pool.some(([, x]) => Lb.near(B, x)) || found.some(f => Lb.near(B, Lb.brd(f.fen)))) continue;
  if (W && sid !== 'mate2') { let bad = false; for (const n of [2e5, 8e5]) { const R = W.analyze(fen, [], n); if (R[0].uci !== ans || (R[1] && R[0].v - R[1].v < 150) || Math.abs(R[0].v) > 20000) bad = true;
      // (= CHESS.points: every other move under 16 — the win chance must not be saturated)
      const wp = v => 1 / (1 + Math.pow(10, -v / 400)); if (!bad && R.slice(1).some(e => Math.round(20 * (1 - (wp(R[0].v) - wp(e.v)) / .45)) >= 16)) bad = true; } if (bad) continue; }
  const F = V.words3d(() => 0).X.chLsF(fen, ans);
  found.push({ fen, ans, d, pc: F.pc, cap: F.cap, taken: F.taken, marks: (sid === 'capture' ? hgOp : hgMe).length, hits: F.hits, line: F.line });
  console.log(JSON.stringify(found[found.length - 1]));
}
