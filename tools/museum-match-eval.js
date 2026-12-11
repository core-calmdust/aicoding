// 博物館「名局選」の形勢（2026-11-27 ユーザー: 形勢評価が出るといい）: every position of every game is read by the site's own engine
// (board/chess/engine.js's JS search; shogi, xiangqi, go and checkers: their WebAssembly engines with the nets, as the pages' workers load them;
// reversi: board/reversi/engine.js with its weights and book) and kept as the first side's chance of winning, 0–100
// (White / 先手 / Red / Black in go), in atlas/museum/match-eval.js — window.MATCH_EVAL = { <game id>: { e: 'chess-hce' | 'shogi-nnue' | 'xiangqi-nnue' | 'go-net' | 'reversi-pattern' | 'checkers-nnue', ms, w: [ply 0 … n] } }.
// Run: node tools/museum-match-eval.js [ms per position, default 600] [game ids…]   (games already there are kept; name ids to redo them)
// (go: GO_VISITS=<playouts per position, default 160> instead of the time; runs for different games may go side by side)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), root = path.join(__dirname, '..');
const MS = +process.argv[2] || 600, ONLY = process.argv.slice(3);
const window = {}; global.window = window; global.addEventListener = () => {}; global.localStorage = { getItem: () => null, setItem() {} };
new Function('window', 'addEventListener', 'localStorage', fs.readFileSync(path.join(root, 'atlas/museum/match.js'), 'utf8'))(window, () => {}, global.localStorage);
const M = window.AtlasMatch, out = path.join(root, 'atlas/museum/match-eval.js');
const prev = (() => { const w = {}; try { new Function('window', fs.readFileSync(out, 'utf8'))(w); } catch (e) {} return w.MATCH_EVAL || {}; })();
const pct = x => Math.max(0, Math.min(100, Math.round(x * 100)));
// the engines' scores (from the side to move) → the first side's chance, the usual logistic fits (chess: lichess's; shogi: 600 units ≈ ×e)
const CH = require(path.join(root, 'board/chess/engine.js'));
const chessW = (cp, white) => { const v = white ? cp : -cp; if (Math.abs(v) > CH.MATET) return v > 0 ? 1 : 0; return 1 / (1 + Math.exp(-0.00368208 * v)); };
// shogi (2026-11-27): the page's WebAssembly search with its NNUE (engine_simd_s1280.wasm + nnue-s1280.bin.gz, search v6), loaded as
// the worker does (board/shogi/engine.js); the JS search cannot read that net. Scores from the side to move, sigmoid(v / 600) (MODEL_CARD.md).
const SH = require(path.join(root, 'board/shogi/engine.js'));
let shX = null;
function shogiWasm() {
  if (shX) return shX;
  const X = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root, 'board/shogi/engine_simd_s1280.wasm'))), { env: { now: () => Date.now(), progress() {}, aprogress() {} } }).exports;
  X.init(); const W = SH.getWeights(); new Int16Array(X.memory.buffer, X.weights_ptr(), SH.NFEAT).set(W instanceof Int16Array ? W : Int16Array.from(W));
  const buf = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/shogi/nnue-s1280.bin.gz'))), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (let h = 0; h < 8; h++) if (dv.getInt32(4 * h, true) !== X.nue_hdr(h)) throw new Error('shogi: the net does not fit the build');
  const u = new Uint8Array(X.memory.buffer); let o = 32;
  for (let sg = 0; X.nue_seg_len(sg); sg++) { const k = X.nue_seg_len(sg); u.set(buf.subarray(o, o + k), X.nue_seg_ptr(sg)); o += k; }
  if (o !== buf.length || !X.nue_file_done()) throw new Error('shogi: the net did not load');
  X.nue_enable(1);
  for (const kv of '85=1,91=1,92=2,55=1,110=1,113=1,115=2,75=4,76=83,77=110,79=3,86=31,88=169,87=163,89=315,93=400,95=62,96=3,97=1087,98=3261,99=207,100=297,101=179,102=81,103=98,104=85,105=29,81=1935,9=6247,43=379,17=182,2=67,1=18,112=391,114=220,116=239,19=0,125=0,8=0,63=0,90=0,117=0,84=0,42=297,106=0,107=0,21=0,41=0,78=0,80=0,20=0,13=0'.split(',')) { const [k, x] = kv.split('='); X.set_param(+k, +x); }   // (engine.js SV6: search v6, tuned with the net)
  return (shX = X);
}
function shogiEval(usi, ms) {   // { v: score for the side to move, d: depth } after the moves usi (null: no legal move)
  const X = shogiWasm(), p = new SH.Position(); p.setStart();
  const b = new Int8Array(X.memory.buffer, X.setup_ptr(), 98); b.set(p.board, 0); b.set(p.hand, 81); b[97] = p.side; X.set_position();
  for (const m of usi) { const c = p.fromUsi(m); X.play_move(c); p.doMove(c); }
  X.tt_clear();
  const mv = X.root_search(ms, 0, 0), r = new Int32Array(X.memory.buffer, X.res_ptr(), 4);
  return mv ? { v: X.res_score(), d: r[1] } : null;
}
const shogiW = (v, sente) => { const s = sente ? v : -v; if (Math.abs(s) > SH.MATE - 1000) return s > 0 ? 1 : 0; return 1 / (1 + Math.exp(-s / 600)); };
// xiangqi: engine_simd.wasm + nnue.bin.gz, loaded as board/xiangqi/engine.js's worker does; the levels' deep search (best()). The NNUE's
// output is the logit of the expected score × 220 (engine.c XQ_K), from the side to move.
const XQ = require(path.join(root, 'board/xiangqi/engine.js'));
let xqX = null;
function xqWasm() {
  if (xqX) return xqX;
  const X = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root, 'board/xiangqi/engine_simd.wasm'))), { env: { now: () => Date.now(), progress() {} } }).exports;
  const buf = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/xiangqi/nnue.bin.gz'))), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), H = dv.getInt32(4, true), IN = 1260;
  if (dv.getUint32(0, true) !== 0x5845554E || dv.getInt32(8, true) !== IN || H !== X.xq_h()) throw new Error('xiangqi: the net does not fit the build');
  const a = buf.buffer; let o = buf.byteOffset + 12;
  new Int16Array(X.memory.buffer, X.xq_w1_ptr(), IN * H).set(new Int16Array(a.slice(o, o + IN * H * 2))); o += IN * H * 2;
  new Int32Array(X.memory.buffer, X.xq_b1_ptr(), H).set(new Int32Array(a.slice(o, o + H * 4))); o += H * 4;
  new Int16Array(X.memory.buffer, X.xq_w2_ptr(), 2 * H).set(new Int16Array(a.slice(o, o + H * 4))); o += H * 4;
  X.xq_set_b2(dv.getInt32(o - buf.byteOffset, true)); X.xq_nnue(1); X.new_game();
  return (xqX = X);
}
function xqEval(moves, ms) {
  const X = xqWasm(); new Int32Array(X.memory.buffer, X.io_ptr(), 8192).set(XQ.setupIO(null, moves, []));
  if (!X.setup()) return null;
  X.new_game(); X.best(99, ms, 0); const r = new Int32Array(X.memory.buffer, X.io_ptr(), 8);
  return r[0] < 0 ? null : { v: r[1], d: r[2] };
}
const xqW = (v, red) => { const s = red ? v : -v; if (Math.abs(s) > XQ.WINT) return s > 0 ? 1 : 0; return 1 / (1 + Math.exp(-s / 220)); };
// go: board/go/engine_simd.wasm's PUCT search with the strong net (net_strong.bin.gz, b10c128), GO_VISITS playouts (default 160), the game's komi
// (G.komi; 0 when none — most games are from before komi; the net takes the komi as an input). The root's win − loss, from the side to move.
const GO_V = +process.env.GO_VISITS || 160;
const GO_KOMI = { alphago2016: 7.5, nie1985: 5.5, rui2000: 5.5, cho1983: 5.5, ke2016: 7.5, meijin1963: 5, lc1990: 5.5 };   // (the games' komi when the game itself does not say, from the rooms' texts: 7.5 under Chinese rules in 2016, 5.5 before)
let goX = null;
function goEval(moves, n, komi) {   // moves: SGF points ('qd'; '': pass) → Black's chance
  if (!goX) {
    const E = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root, 'board/go/engine_simd.wasm'))), {}).exports;
    const raw = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/go/net_strong.bin.gz'))), p = E.galloc(raw.length);
    new Uint8Array(E.memory.buffer).set(raw, p); if (E.net_load(p, raw.length) < 0) throw new Error('go: the net did not load');
    E.set_seed(20261127); goX = E;
  }
  const E = goX; E.pos_reset(n, komi || 0); E.pos_tomove(1);
  for (const m of moves) if (!E.pos_play(!m || m === 'tt' ? 361 : (m.charCodeAt(1) - 97) * 19 + (m.charCodeAt(0) - 97))) throw new Error('go: the engine refuses ' + m);
  E.set_param(4, 0); E.set_param(3, 1);
  if (!E.search_init(400000)) throw new Error('go: search_init');
  let done = 1; while (done < GO_V) { const g = E.search_run(Math.min(8, GO_V - done)); if (!g) break; done += g; }
  const f = new Float32Array(E.memory.buffer, E.search_result(1), 4), wl = E.pos_tomove_get() === 1 ? f[2] : -f[2];
  return (wl + 1) / 2;
}
// checkers (2026-12-04): the page's WebAssembly search (engine_simd.wasm) with its NNUE (evalnet.bin.gz) and the 4-piece endgame database,
// loaded as the page's worker does (board/checkers/tools/wasm.js); the deep search best(). A single legal move (a forced capture) is not searched: the value after it. The net's output is the logit of the expected score
// × its scale (the file's header, 35; a man ≈ 100), from the side to move; Black (the first side) moves first. Endgame databases up to 6 pieces.
let ckX = null;
const CK = require(path.join(root, 'board/checkers/engine.js'));
function ckEval(moves, ms) {
  if (!ckX) {
    ckX = require(path.join(root, 'board/checkers/tools/wasm.js')).loadSync(); const b = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/checkers/evalnet.bin.gz'))); ckX.K = new DataView(b.buffer, b.byteOffset, b.byteLength).getFloat32(24, true) || 35;
    for (const f of ['egdb5.bin.gz', 'egdb6.bin.gz']) {   // (the 5- and 6-piece classes too, as the page's analysis on a computer loads them; above the memory in use)
      const X = ckX.X, g = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board', 'checkers', f))), dv = new DataView(g.buffer, g.byteOffset, g.byteLength), nc = dv.getUint32(4, true), o = 8 + nc * 8;
      const base = (X.memory.buffer.byteLength + 15) & ~15; X.memory.grow(Math.ceil((g.length + 65536) / 65536));
      new Uint8Array(X.memory.buffer, base, g.length - o).set(g.subarray(o));
      const mg = dv.getUint32(0, true), add = mg === 0x335A4B43 ? X.eg_addz3 : mg === 0x325A4B43 ? X.eg_addz : X.eg_add; let off = base;
      for (let i = 0; i < nc; i++) { const h = 8 + i * 8; add(dv.getUint8(h), dv.getUint8(h + 1), dv.getUint8(h + 2), dv.getUint8(h + 3), off); off += dv.getUint32(h + 4, true); }
    }
  }
  const p = CK.replay(null, moves).pos; if (!p.moves().length) return null;
  // (from the position alone, without the moves before it: with them the search finds threefold repetitions the players never took,
  // and the graph swung between 50 and 1 on every move of a won ending, ck1992g5)
  const spec = { b: Array.from({ length: 32 }, (_, k) => '.bBwW'[p.at(k)]).join(''), side: p.side ? CK.P2 : CK.P1 };
  ckX.newGame(); const r = ckX.best(spec, [], ms);
  return { v: r.v, d: r.depth };
}
const ckW = (v, black) => { const s = black ? v : -v; if (Math.abs(s) > CK.WINT) return s > 0 ? 1 : 0; return 1 / (1 + Math.exp(-s / ckX.K)); };
// reversi (2026-12-04): board/reversi/engine.js's analyze() with the site's weights (weights.bin.gz) and opening book (book.bin), WebAssembly
// search (engine.wasm), as board/reversi/tools/opcourse-evals.js; the side to move's final disc difference → sigmoid(d / 6) (the opening
// course's scale, board/reversi/opcourse.js); an exact solve (18 empties or fewer) is a sure result: 100 / 0 (50 for a draw).
let RV = null;
function rvEval(cells, side, ms) {
  if (!RV) { RV = require(path.join(root, 'board/reversi/engine.js')); const raw = zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/reversi/weights.bin.gz'))); RV.setWeights(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2), 30); RV.setBook(fs.readFileSync(path.join(root, 'board/reversi/book.bin'))); }
  RV.clearTT(); const L = RV.analyze(cells, side, { time: ms, exact: 18 }); let b = L[0]; for (const x of L) if (x.score > b.score) b = x;
  return b;
}
// gomoku / renju (2026-12-04): board/gomoku/engine.js's search on the C core (core_simd.wasm) with the renju net (nn48.wasm + nn_renju.bin.gz),
// as the page's worker loads them; analyze() with the renju rule (the games are renju games). The net's output is the logit × 10000,
// from the side to move; a found win (|v| > WINT) is sure.
let GM = null;
function gmEval(moves, ms) {
  if (!GM) {
    GM = require(path.join(root, 'board/gomoku/engine.js'));
    GM.useCore(fs.readFileSync(path.join(root, 'board/gomoku/core_simd.wasm')), 'wasm-simd');
    GM.setNN('renju', fs.readFileSync(path.join(root, 'board/gomoku/nn48.wasm')), (b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length))(zlib.gunzipSync(fs.readFileSync(path.join(root, 'board/gomoku/nn_renju.bin.gz'))))); GM.coreWeights();
  }
  const r = GM.analyze('renju', moves, ms); if (!r.list.length) return null; let b = r.list[0]; for (const x of r.list) if (x.v > b.v) b = x;
  return { v: b.v, d: r.depth };
}
// backgammon (2026-12-04): board/backgammon/bg.js with the evaluators the page's AI uses (wildbg's contact / race nets, the bear-off
// database; board/backgammon/tools/load.js), JavaScript. The value before the roll of the side to roll, evalRoll depth 2 (each of the 21
// rolls: the best play after a 1-ply look), cubeless: the chance to win the game. The cube actions (D, T, P) do not move the checkers.
let BGL = null;
function bgEval(P, roller, first, depth) {   // P: the museum's checkers ({ b: [[ids]…26], w: … }, own points, 0 off, 25 bar) → the first side's chance
  if (!BGL) BGL = require(path.join(root, 'board/backgammon/tools/load.js')).BG;
  const p = new Int8Array(52), sides = [first, first === 'b' ? 'w' : 'b'];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) p[k * 26 + i] = (P[sides[k]][i] || []).length;
  const s = roller === first ? 0 : 1, v = BGL.evalRoll(p, s, depth)[0];
  return s === 0 ? v : 1 - v;
}
const E = Object.assign({}, prev);
for (const G of M.GAMES) {
  if (E[G.id] && !ONLY.includes(G.id)) continue; if (ONLY.length && !ONLY.includes(G.id)) continue;
  const L = M.line(G), n = L.mv.length, w = [], t0 = Date.now();
  if (G.kind === 'chess') {
    const uci = L.recs.map(r => r.from + r.to + (/=([QRBN])/.exec(L.mv[L.recs.indexOf(r)]) || ['', ''])[1].toLowerCase());
    const ints = [], q = CH.Pos.fromFEN(CH.START); uci.forEach(u => { const m = q.fromUci(u); if (!m) throw new Error(G.id + ': the engine refuses ' + u); ints.push(m); q.make(m); });   // (the engine's own move codes)
    for (let i = 0; i <= n; i++) {
      const r = CH.analyze(CH.START, ints.slice(0, i), MS);
      if (!r.list.length) { const end = /#/.test(L.mv[i - 1] || '') ; w.push(end ? (i % 2 ? 100 : 0) : 50); continue; }   // (no move: mate or stalemate)
      w.push(pct(chessW(r.list[0].v, i % 2 === 0)));
    }
    E[G.id] = { e: 'chess-hce', ms: MS, w };
  } else if (G.kind === 'shogi') {
    const d = [];
    for (let i = 0; i <= n; i++) { const r = shogiEval(L.mv.slice(0, i), MS); d.push(r ? r.d : 99); w.push(r ? pct(shogiW(r.v, i % 2 === 0)) : (i % 2 ? 100 : 0)); }   // (no move: the side to move lost)
    if (n && d[n] < 4) w[n] = w[n - 1]; for (let i = n - 1; i >= 0; i--) if (d[i] < 4) w[i] = w[i + 1];   // (a single legal move: the search stops at once — the value after it; at the end, the one before)
    E[G.id] = { e: 'shogi-nnue', ms: MS, w };
  } else if (G.kind === 'xiangqi') {
    const ints = L.mv.map(u => XQ.mv(XQ.sqAt(9 - +u[1], u.charCodeAt(0) - 97), XQ.sqAt(9 - +u[3], u.charCodeAt(2) - 97))), d = [];
    for (let i = 0; i <= n; i++) { const r = xqEval(ints.slice(0, i), MS); d.push(r ? r.d : 99); w.push(r ? pct(xqW(r.v, i % 2 === 0)) : (i % 2 ? 100 : 0)); }
    if (n && d[n] < 4) w[n] = w[n - 1]; for (let i = n - 1; i >= 0; i--) if (d[i] < 4) w[i] = w[i + 1];
    E[G.id] = { e: 'xiangqi-nnue', ms: MS, w };
  } else if (G.kind === 'go') {
    const mv = L.mv.map(m => m === '-' ? '' : m);
    for (let i = 0; i <= n; i++) w.push(pct(goEval(mv.slice(0, i), G.size || 19, G.komi != null ? G.komi : GO_KOMI[G.id])));
    E[G.id] = { e: 'go-net', v: GO_V, komi: (G.komi != null ? G.komi : GO_KOMI[G.id]) || 0, w };
  } else if (G.kind === 'checkers') {
    const ints = [], q = CK.Pos.from(null); for (const u of L.mv) { const m = CK.parse(q, u); if (m == null) throw new Error(G.id + ': the engine refuses ' + u); ints.push(m); q.play(m); }
    const d = [];
    for (let i = 0; i <= n; i++) { const r = ckEval(ints.slice(0, i), MS); d.push(r ? r.d : 99); w.push(r ? pct(ckW(r.v, i % 2 === 0)) : (i % 2 ? 100 : 0)); }   // (no move: the side to move lost)
    if (n && d[n] < 4) w[n] = w[n - 1]; for (let i = n - 1; i >= 0; i--) if (d[i] < 4) w[i] = w[i + 1];
    E[G.id] = { e: 'checkers-nnue', ms: MS, w };
  } else if (G.kind === 'reversi') {
    const RL = require(path.join(root, 'board/reversi/tools/eng-lite.js')), sq = u => (u.charCodeAt(0) - 97) + (+u[1] - 1) * 8;
    let c = RL.start(), s = 1;   // (1: Black, the first side)
    const at = () => {   // Black's chance in the position c with s to move (a side with no move passes; neither: the discs decide)
      let t = s; if (!RL.legal(c, t).length) t = 3 - t;
      if (!RL.legal(c, t).length) { const k = c.filter(x => x === 1).length - c.filter(x => x === 2).length; return k > 0 ? 100 : k < 0 ? 0 : 50; }
      const b = rvEval(c, t, MS), v = t === 1 ? b.score : -b.score;
      return b.exact ? (v > 0 ? 100 : v < 0 ? 0 : 50) : pct(1 / (1 + Math.exp(-v / 6)));
    };
    for (let i = 0; i <= n; i++) {
      w.push(at()); if (i === n) break;
      const u = L.mv[i]; if (u !== '-') { if (!RL.flips(c, sq(u), s).length) throw new Error(G.id + ': the engine refuses ' + u); c = RL.play(c, sq(u), s); }
      s = 3 - s;
    }
    E[G.id] = { e: 'reversi-pattern', ms: MS, w };
  } else if (G.kind === 'gomoku') {
    const ints = L.mv.map(u => GM ? GM.sqOf(u) : require(path.join(root, 'board/gomoku/engine.js')).sqOf(u));
    const lost = [];   // (the side to move is proven lost: whatever it plays, the next position is still a win for the other side)
    for (let i = 0; i <= n; i++) {
      const r = gmEval(ints.slice(0, i), MS);
      if (!r) { w.push(i % 2 ? 100 : 0); continue; }   // (over: the side that just moved made five)
      const s = i % 2 === 0 ? r.v : -r.v; lost[i] = r.v < -GM.WINT;
      if (i && lost[i - 1] && !(Math.abs(s) > GM.WINT)) { w.push(w[i - 1]); lost[i] = false; continue; }   // (the search at a node does not always find the win it saw one move before)
      w.push(Math.abs(s) > GM.WINT ? (s > 0 ? 100 : 0) : pct(1 / (1 + Math.exp(-s / 10000))));
    }
    E[G.id] = { e: 'renju-nn', ms: MS, w };
  } else if (G.kind === 'backgammon') {
    const first = G.first || 'b', D = 2; let roller = first;
    for (let i = 0; i <= n; i++) {
      if (i) { const r = L.recs[i - 1]; if (r.kind === 'M') roller = r.side === 'b' ? 'w' : 'b'; }
      w.push(pct(bgEval(L.st[i].P, roller, first, D)));
    }
    E[G.id] = { e: 'backgammon-wildbg', ply: D, w };
  } else continue;
  console.log(G.id, n, 'moves', Math.round((Date.now() - t0) / 1000) + 's', w.filter((_, i) => i % 10 === 0).join(' '));
  { const now = (() => { const w = {}; try { new Function('window', fs.readFileSync(out, 'utf8'))(w); } catch (e) {} return w.MATCH_EVAL || {}; })(); for (const k in now) if (k !== G.id) E[k] = now[k]; }   // (several runs side by side: keep what the others wrote)
  fs.writeFileSync(out, `/* generated by tools/museum-match-eval.js — the first side's chance of winning after each move (0–100), read by the site's engines */\nwindow.MATCH_EVAL = ${JSON.stringify(E).replace(/\},"/g, '},\n"')};\n`);
}
console.log('done', Object.keys(E).length, 'games');
