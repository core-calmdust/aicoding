/* すうじループ — how alike two puzzles are, also turned and mirrored (2026-12-04 レビュー「類似度判定が回転・反転を考えない」).
   clue(a, b): the share of cells whose number (or blank) is the same, the best over the board's symmetries
   loop(a, b): the Jaccard of the answers' line sets, the best over the same symmetries
   A square board has 8 symmetries (4 turns × mirror); an oblong one 4 (as is, 180°, the two mirrors); a 90° turn of an oblong
   board also counts when the other puzzle has the turned size (w × h against h × w). Used by gen-stages.js and test.js. */
const E = require('../engine.js');

// cell (x, y) of a W×H board → its place after transform k (0..7) and the new size
function tf(k, x, y, W, H) {
  switch (k) {
    case 0: return [x, y, W, H];
    case 1: return [W - 1 - x, H - 1 - y, W, H];   // 180°
    case 2: return [W - 1 - x, y, W, H];           // mirror left-right
    case 3: return [x, H - 1 - y, W, H];           // mirror top-bottom
    case 4: return [y, x, H, W];                   // transpose
    case 5: return [H - 1 - y, x, H, W];           // 90°
    case 6: return [y, W - 1 - x, H, W];           // 270°
    default: return [H - 1 - y, W - 1 - x, H, W];  // anti-transpose
  }
}
const kinds = (a, b) => [0, 1, 2, 3, 4, 5, 6, 7].filter(k => (k < 4 ? a.w === b.w && a.h === b.h : a.w === b.h && a.h === b.w));

// the answer as the inside cells (a loop splits the board into inside and outside): read across each row, crossing a vertical line flips
function inside(c) {
  if (c._in) return c._in;
  const P = E.parse(c), sol = E.solution(P), w = c.w, h = c.h, nH = w * (h + 1), r = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let v = 0; for (let x = 0; x < w; x++) { if (sol[nH + y * (w + 1) + x]) v ^= 1; r[y * w + x] = v; } }
  return (c._in = r);
}
// its lines, as the borders between an inside and an outside cell (the board's edge counts as outside), keyed on the turned board
function lines(g, W, H) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : g[y * W + x]), s = new Set();
  for (let y = 0; y <= H; y++) for (let x = 0; x < W; x++) if (at(x, y - 1) !== at(x, y)) s.add('h' + x + ',' + y);
  for (let y = 0; y < H; y++) for (let x = 0; x <= W; x++) if (at(x - 1, y) !== at(x, y)) s.add('v' + x + ',' + y);
  return s;
}
function turned(arr, k, W, H) {   // a cell array of a W×H board, transformed by k
  const out = new Array(arr.length);
  let W2 = W, H2 = H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [x2, y2, w2, h2] = tf(k, x, y, W, H); W2 = w2; H2 = h2; out[y2 * w2 + x2] = arr[y * W + x]; }
  return [out, W2, H2];
}
function clue(a, b) {
  let best = 0;
  for (const k of kinds(a, b)) { const [t] = turned([...a.c], k, a.w, a.h); let n = 0; for (let i = 0; i < t.length; i++) if (t[i] === b.c[i]) n++; best = Math.max(best, n / t.length); }
  return best;
}
function loop(a, b) {
  let best = 0; const B = b._lines || (b._lines = lines(inside(b), b.w, b.h));
  for (const k of kinds(a, b)) {
    const [t, W, H] = turned(Array.from(inside(a)), k, a.w, a.h), A = lines(t, W, H);
    let n = 0; A.forEach(e => { if (B.has(e)) n++; }); best = Math.max(best, n / (A.size + B.size - n));
  }
  return best;
}
module.exports = { clue, loop };
