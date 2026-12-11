// (2026-12-12 担当A, claude/lesson-quality.md 追42・追20・追78・追61) 詰めタフル: the words after a move off the solution.
// Every puzzle of 2 moves or more in board/tafl/puzzles.json × every wrong first move the pages play on (not one that reaches the goal
// in the moves left by the solver, not a blunder taken back: board/tafl/app.js pzBlunder — the opponent wins at once) × EVERY reply of
// the opponent:
//   - the class of board/tafl/pzwhy.js why() against the board recomputed here (pieces taken = the player's pieces before and after the
//     reply; the king's roads = the empty lines from the king to an escape square, counted here; next to the king = orthogonal neighbour);
//   - the words in the 14 languages: every class present and filled ({k} {n}, no '{' left), no praise (追20), no closeness word (追78),
//     the numbers after a colon or in CJK (追58・追61), タフリン's 3D words casual (no です・ます);
//   - the solver (board/tafl/engine.wasm puzzle()) answers for the position after the reply (reach / noreach — the pages ask the same);
//     with --quick only the first 4 puzzles of each theme;
//   - the pages use it: atlas/puzzles.js tfMoved → tfStray, board/tafl/app.js puzzleMove → TaflPzWhy, both load board/tafl/pzwhy.js
//     (atlas/lazy.js · board/tafl/index.html).
// Usage: node tools/lesson-verify-tfstray.js [--quick]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const KEYS = ['cap1', 'capN', 'shut', 'near', 'open', 'run', 'guard', 'move', 'reachEsc', 'noreachEsc', 'reachCap', 'noreachCap'];
const PRAISE = /いい調子|すごい|ナイス|お見事|いい手|Nice|Great|Well done|Good move|不错|不錯|좋아|¡Bien|Bravo|Muito bem|Gut gemacht|Отлично|Harika|Bagus|शाबाश|أحسنت/;
const NEAR = /おしい|惜しい|おしかった|あと少し|あと一歩|いい線|So close|Almost|One step short|Too bad|差一|可惜|아깝|Casi|Por poco|Presque|Dommage|Quase|Por pouco|Knapp|Schade|Почти|Чуть-чуть|Жаль|Az kaldı|Hampir|Sayang|लगभग|अफ़सोस|اقتربت|خسارة/;
const COLON = ['en', 'es', 'fr', 'pt', 'de', 'ru', 'hi', 'ar', 'tr', 'id'];
function verify(opt) {
  opt = opt || {};
  const quick = !!opt.quick;
  const W = opt.W || require(path.join(ROOT, 'board/tafl/pzwhy.js'));
  const E = require(path.join(ROOT, 'board/tafl/engine.js'));
  const X = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(ROOT, 'board/tafl/engine.wasm'))), { env: { now: () => Date.now(), progress: () => {} } }).exports;
  const io = () => new Int32Array(X.memory.buffer, X.io_ptr(), 8192);
  const solve = (pos, n) => { const a = [E.VID[pos.v], pos.turn === 2 ? 1 : 0]; for (const x of pos.b) a.push(x); a.push(0); io().set(a); X.setup(); X.puzzle(n, 0, 2000); const r = io(), m = new Map(); for (let i = 0; i < r[0]; i++) { const x = r[1 + 2 * i]; m.set((x & 255) + 256 * ((x >> 8) & 255), r[2 + 2 * i]); } return m; };
  const out = [], add = (step, q, msg) => out.push({ step, q, msg });
  // ---- the words
  for (const lang of LANGS) for (const k of KEYS) if (!(W.T[lang] && W.T[lang][k])) add('words', lang, `追42 ${lang} has no ${k}`);
  for (const k of KEYS) if (!(W.OWN.ja && W.OWN.ja[k] && W.OWN.ja[k].length)) add('words', 'ja@taflin', `追42 タフリン has no ${k}`);
  const all = [...LANGS.flatMap(l => Object.entries(W.T[l] || {}).map(([k, s]) => [l, k, s])), ...Object.entries(W.OWN.ja || {}).flatMap(([k, a]) => a.map(s => ['ja@taflin', k, s]))];
  for (const [l, k, s] of all) {
    if (PRAISE.test(s)) add('words', l, `追20 praise in ${k}: ${s}`);
    if (NEAR.test(s)) add('words', l, `追78 a closeness word in ${k}: ${s}`);
    if (/^(re|nore)ach/.test(k) && !/\{n\}/.test(s)) add('words', l, `${k} does not say the moves left {n}`);
    if (k === 'capN' && !/\{k\}/.test(s)) add('words', l, `capN does not say the count {k}`);
    if (COLON.includes(l) && /\{[nk]\}/.test(s) && !/:\s?\{[nk]\}/.test(s)) add('words', l, `追61 a number not after a colon in ${k}: ${s}`);
    if (l === 'ja@taflin' && /です|ます|でした|ました/.test(s)) add('words', l, `タフリン speaks politely: ${s}`);
  }
  // ---- the pages
  const pj = fs.readFileSync(path.join(ROOT, 'atlas/puzzles.js'), 'utf8'), tm = pj.slice(pj.indexOf('async function tfMoved'), pj.indexOf('async function tfMoved') + 4000);
  if (!/TaflPzWhy\) return tfStray\(p, mid, r\)/.test(tm)) add('pages', '3D', 'atlas/puzzles.js tfMoved does not call tfStray');
  if (!/"tafl": \[[^\]]*board\/tafl\/pzwhy\.js/.test(fs.readFileSync(path.join(ROOT, 'atlas/lazy.js'), 'utf8'))) add('pages', '3D', 'atlas/lazy.js does not load board/tafl/pzwhy.js');
  if (!/<script src="pzwhy\.js\?v=\w+"><\/script><script src="app\.js/.test(fs.readFileSync(path.join(ROOT, 'board/tafl/index.html'), 'utf8'))) add('pages', '2D', 'board/tafl/index.html does not load pzwhy.js before app.js');
  if (!/TaflPzWhy[\s\S]{0,80}why\(E, b2, res\.move, Pz\.goal\)/.test(fs.readFileSync(path.join(ROOT, 'board/tafl/app.js'), 'utf8'))) add('pages', '2D', 'board/tafl/app.js puzzleMove does not use TaflPzWhy');
  // ---- the boards
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/tafl/puzzles.json'), 'utf8'));
  const roads = q => { const n = q.n, F = q.G.F, k = q.king; if (k < 0) return 0; let c = 0; const r0 = Math.floor(k / n), c0 = k % n;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { if (!q.G.R.escEdge) { if (dc && !(r0 === 0 || r0 === n - 1)) continue; if (dr && !(c0 === 0 || c0 === n - 1)) continue; }
      let r = r0 + dr, cc = c0 + dc; while (r >= 0 && cc >= 0 && r < n && cc < n && !q.b[r * n + cc]) { if (F[r * n + cc] & 8) { c++; break; } r += dr; cc += dc; } } return c; };
  const adj = (n, a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs(a % n - b % n) === 1;
  const mine = (q, me) => { let c = 0; for (const x of q.b) if (me === 1 ? x === 1 : x === 2 || x === 3) c++; return c; };
  let nP = 0, nM = 0, nR = 0; const seen = {};
  for (const T of D.themes) for (const [j, P] of T.puzzles.entries()) {
    if (P.n < 2 || (quick && j >= 4)) continue;
    nP++;
    const pos = E.Pos.from(P.s), me = pos.turn, goal = T.goal, need = solve(pos, P.n);
    for (const m of pos.moves()) {
      const k = need.get(m); if (k > 0 && k <= P.n) continue;   // reaches the goal: not a move off the solution
      const mid = pos.clone().play(m); if (mid.res) continue;
      if (mid.moves().some(x => { const q = mid.clone().play(x); return q.res && q.res !== me; })) continue;   // pzBlunder: taken back
      nM++;
      for (const r of mid.moves()) {
        nR++;
        const af = mid.clone().play(r), w = W.why(E, mid, r, goal), lost = mine(mid, me) - mine(af, me), to = E.mTo(r), kingMoved = mid.at(E.mFrom(r)) === 3;
        let exp;
        if (lost) exp = lost === 1 ? 'cap1' : 'capN';
        else if (goal === 'esc') exp = roads(af) < roads(mid) ? 'shut' : af.king >= 0 && adj(af.n, to, af.king) ? 'near' : 'move';
        else exp = kingMoved ? (roads(af) > roads(mid) ? 'open' : 'run') : af.king >= 0 && adj(af.n, to, af.king) ? 'guard' : 'move';
        if (w.k !== exp) add(T.id, j, `move ${m} reply ${r}: why() says ${w.k}, the board says ${exp}`);
        if (w.k === 'capN' && w.n !== lost) add(T.id, j, `reply ${r}: capN ${w.n} but ${lost} lost`);
        if ((goal === 'esc' && /^(open|run|guard)$/.test(w.k)) || (goal === 'cap' && /^(shut|near)$/.test(w.k))) add(T.id, j, `reply ${r}: class ${w.k} does not fit the goal ${goal}`);
        seen[w.k] = (seen[w.k] || 0) + 1;
        for (const lang of LANGS) for (const reach of [true, false]) { const s = W.say(lang, w, reach, P.n - 1, goal); if (/\{|undefined/.test(s)) add(T.id, j, `${lang} unfilled: ${s}`); }
        if (af.res) continue;
        if (!quick && nR % 9 !== 0) continue;   // the solver on every 9th reply (all with --quick's sample): the page asks the same call
        const L = solve(af, P.n - 1); if ([...L.values()].some(v => v == null || Number.isNaN(v))) add(T.id, j, `reply ${r}: the solver gave no answer`);
      }
    }
  }
  return { out, nP, nM, nR, seen };
}
module.exports = { verify };
if (require.main === module) {
  const r = verify({ quick: process.argv.includes('--quick') });
  for (const o of r.out.slice(0, 40)) console.log(`NG ${o.step} ${o.q}: ${o.msg}`);
  console.log(`tafl stray (追42): ${r.nP} puzzles × ${r.nM} wrong moves × ${r.nR} replies; classes ${JSON.stringify(r.seen)}; ${r.out.length ? r.out.length + ' NG' : 'all hold'}`);
  process.exit(r.out.length ? 1 : 0);
}
