// (2026-11-25 担当A, claude/lesson-quality.md 追88) the 2D 詰めパズル keep the 詰め rule of the 3D table: in every <game>/app.js
// puzzleMove (and blockMove) a move off the solution is not taken back (failBack: moves = moves.slice(0, cur - 1)), the right move
// is not marked 'ok' nor named (pz.best · pz.failWhy · pz.failBlock) and no 「いい手です」 (pz.good) is said on the way.
// DONE: the games fixed and checked (NG); the others are listed as pending (追88 未確認), not failed.
// Hex has its full check (the defender's reply and the board facts of every wrong move): tools/lesson-verify-hexpz.js.
// Usage: node tools/lesson-verify-pz88.js   (lesson-verify.js pz88 calls verify(); verify({ src: { game: text } }) for broken copies)
'use strict';
const fs = require('fs'), path = require('path');
const { dirOf } = require('./gamedirs.js');   // (a game id → its folder, also after a move into a category folder)
const ROOT = path.join(__dirname, '..');
const DONE = ['hex', 'fanorona', 'janggi', 'agon', 'latrunculi', 'checkers', 'tafl', 'xiangqi', 'gomoku', 'mancala', 'go'];   // (janggi: 2026-11-27 担当D; agon: 2026-11-27 担当F; latrunculi: 2026-11-27 担当D)
// (2026-12-12 担当A 追88) the 3D table's own rule takes a move back in three places, and the 2D does the same there (⑨ the same rule on both):
//  checkers・tafl・xiangqi — the last move, or a blunder (pzBlunder = 3D ckBlunder/tfBlunder/xqBlunder), is taken back with the right
//  move marked and named (atlas/puzzles.js back()); gomoku — a 1-move puzzle is judged at once with the winning points (gmMoved
//  p.n <= 1); mancala — a 'pick' puzzle shows the best pit (mcFail); go (2026-12-12) — the last move, a move outside the area
//  (pz.bl.away) or a hopeless one (pz.bl.reach) is taken back with the right point marked (3D goMoved back()). Other moves off the solution are played on in both. Never allowed:
//  「良い手です」(pz.good) on the way.
const BACK = 'puzzleMove: takes the move back (failBack)', DROP = 'puzzleMove: removes the played move', OK = "puzzleMove: marks the right move ('ok') after a wrong one", NAME = 'puzzleMove: names the right move after a wrong one (pz.best · pz.failWhy · pz.failBlock)';
const SAME3D = { go: [BACK, DROP, OK, NAME], checkers: [BACK, DROP, OK, NAME], tafl: [BACK, DROP, OK, NAME], xiangqi: [BACK, DROP, OK, NAME], gomoku: [DROP, OK, NAME], mancala: [OK] };
function fnBody(src, name) {
  const i = src.search(new RegExp('\\n(async )?function ' + name + '\\(')); if (i < 0) return '';
  const j = src.indexOf('\n}', i + 1); return j < 0 ? src.slice(i) : src.slice(i, j + 2);
}
function scan(src) {
  const hits = [];
  for (const nm of ['puzzleMove', 'blockMove']) {
    const b = fnBody(src, nm); if (!b) continue;
    if (/failBack|const back\b/.test(b)) hits.push(nm + ': takes the move back (failBack)');
    if (/moves\s*=\s*moves\.slice\(0,\s*cur\s*-\s*1\)/.test(b)) hits.push(nm + ': removes the played move');
    if (/markMove\([^;]*'ok'\)|cls:\s*'ok'/.test(b)) hits.push(nm + ': marks the right move (\'ok\') after a wrong one');
    if (/pz\.good/.test(b)) hits.push(nm + ': says pz.good on the way');
    if (/pz\.best'|'pz\.failWhy'|pz\.failBlock/.test(b)) hits.push(nm + ': names the right move after a wrong one (pz.best · pz.failWhy · pz.failBlock)');
  }
  return hits;
}
// (追91) the 3D table's words after the defender's reply in a 詰め puzzle (atlas/puzzles.js <X>.mid, every language) must not judge
// the move (「いい調子！」「Good!」): it is said after a right move only, so praise tells the player the move was right.
const MID_DONE = ['HXX', 'C4X', 'MMX', 'MCX', 'TFX', 'AMX', 'CKX', 'XQX', 'GOX', 'GMX'];   // (2026-12-12 担当A: the last seven — 「相手も1手指したよ／打ったよ。あと{n}手」, mancala「あと{n}手。」)   // (C4X: 2026-12-04 担当A4 — also the connect4 3D mate flow says the same words on and off the solution)
const PRAISE = /いい調子|いいね|いい手|その調子|ナイス|上手|\b(good|nice|great|well done)\b|¡?bien\b|\bbien !|\bboa\b|\bgut\b|отлично|хорошо|güzel|\bbagus\b|बढ़िया|शाबाश|رائع|أحسنت|不错|不錯|很好|좋아|잘했/i;
function mids(src) {
  const R = {};
  const re = /\n {2}const ([A-Z0-9]+X) = \{([\s\S]*?)\n {2}\};/g; let m;
  while ((m = re.exec(src))) { const L = []; const r2 = /mid: '([^']*)'|mid: "([^"]*)"/g; let k; while ((k = r2.exec(m[2]))) L.push(k[1] != null ? k[1] : k[2]); R[m[1]] = L; }
  return R;
}
function verify(opt = {}) {
  const out = [], pending = {};
  const atl = opt.atlas != null ? opt.atlas : fs.readFileSync(path.join(ROOT, 'atlas/puzzles.js'), 'utf8'), M = mids(atl);
  if (!M.HXX || !M.HXX.length) out.push({ step: 'mid91', q: 'HXX', msg: 'atlas/puzzles.js HXX.mid not found' });
  for (const [X, L] of Object.entries(M)) {
    const bad = L.filter(x => PRAISE.test(x));
    if (!bad.length) continue;
    if (MID_DONE.includes(X)) bad.forEach(x => out.push({ step: 'mid91', q: X, msg: 'the 3D mid line praises the move: ' + x })); else pending['3D ' + X + '.mid'] = bad.length;
  }
  // (追91, C4X) the connect4 3D mate flow must not tell an on-track move from an off-track one by its words (pz.good / pz.yourMove only when on track)
  if (/onTrack \? B\.tx\('pz\.good'/.test(atl) || /p\.off \? fill\(C4\.mid/.test(atl)) out.push({ step: 'mid91', q: 'C4X', msg: 'the connect4 3D mate flow says other words after a right move (pz.good / pz.yourMove) than after a wrong one' });
  // (2026-12-12 追91) no 「良い手です」(pz.good) said on its own after a right move in the 3D 詰め flows (checkers・tafl・morris・xiangqi・go
  //  said it before the defender's reply, never after a wrong one), and mancala's 「正解！」 on the way; dots announces a deviation (pz.dev) by design
  if (/\n {6}say\(B\.tx\('pz\.good', ctx\.lang\)\);/.test(atl)) out.push({ step: 'mid91', q: '3D', msg: 'a 3D 詰め flow says pz.good after a right move' });
  if (/B\.tx\('pz\.good', ctx\.lang\) \+ ' ' \+ B\.tx\('pz\.(again|yourMove)'|p\.slip \? '' : B\.tx\('pz\.good'/.test(atl)) out.push({ step: 'mid91', q: 'MCX', msg: 'the mancala 3D flow says pz.good on the way' });
  const games = require('./gamedirs.js').gameIds(ROOT).filter(d => fs.existsSync(path.join(ROOT, dirOf(d), 'app.js')));
  // (2026-12-12 担当A) go's puzzles are in learn.js (its puzzleMove was never read here): app.js + learn.js
  const rd = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  for (const g of games) {
    const src = opt.src && opt.src[g] != null ? opt.src[g] : rd(path.join(ROOT, dirOf(g), 'app.js')) + '\n' + rd(path.join(ROOT, dirOf(g), 'learn.js'));
    if (!/function puzzleMove\(/.test(src)) continue;
    const h = scan(src);
    if (!h.length) continue;
    if (DONE.includes(g)) h.filter(x => !(SAME3D[g] || []).includes(x)).forEach(x => out.push({ step: 'pz88', q: g, msg: x })); else pending[g] = h.length;
  }
  return { out, pending };
}
module.exports = { verify, scan, DONE, MID_DONE, mids };
if (require.main === module) {
  const r = verify();
  r.out.forEach(o => console.log('NG', o.q, o.msg));
  console.log('pending (追88 未確認):', JSON.stringify(r.pending));
  process.exit(r.out.length ? 1 : 0);
}
