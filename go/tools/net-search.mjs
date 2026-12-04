// (2026-12-04 担当A1) ゲタの候補探し：的の石1つ（ダメは上と右、左と下は取る側の石か盤端）＋取る側の石を的のまわりに1〜maxA個置く全組み合わせを、
// ゲタの点（右上ナナメ）だけが取れる（maxLibs 3・深さ8、全合法手）ものを出す。使い方：node go/tools/net-search.mjs <x> <y(上から)> <maxA> [秒]
import { specFromRows, solveFirst, show, R } from './lessons-lib.mjs';
const C = 'ABCDEFGHJ', co = i => C[i % 9] + (9 - ((i / 9) | 0));
const [tx, ty, maxA] = process.argv.slice(2).map(Number); // target pos (x, y from top), libs up & right
const deadline = Date.now() + 1000 * (+process.argv[5] || 400);
const T = ty * 9 + tx, L1 = T - 9, L2 = T + 1, NN = T - 8;
const ring = [];
for (let y = ty - 2; y <= Math.min(8, ty + 1); y++) for (let x = tx - 2; x <= Math.min(8, tx + 2); x++) { const i = y * 9 + x; if (x < 0 || y < 0) continue; if ([T, L1, L2, NN].includes(i)) continue; ring.push(i); }
const fixed = []; if (ty + 1 <= 8) fixed.push(T + 9); if (tx - 1 >= 0) fixed.push(T - 1);
const free = ring.filter(i => !fixed.includes(i));
let tried = 0, hits = 0;
function* combos(arr, k, st = 0, cur = []) { if (cur.length === k) { yield cur.slice(); return; } for (let i = st; i < arr.length; i++) { cur.push(arr[i]); yield* combos(arr, k, i + 1, cur); cur.pop(); } }
for (let k = 1; k <= maxA; k++) for (const extra of combos(free, k)) {
  if (Date.now() > deadline) { console.error('timeout tried', tried, 'hits', hits); process.exit(0); }
  for (const tc of [1, 2]) {
    const att = 3 - tc, b = new Array(81).fill(0); b[T] = tc; for (const i of fixed) b[i] = att; for (const i of extra) b[i] = att;
    const rows = []; for (let y = 0; y < 9; y++) rows.push(b.slice(y * 9, y * 9 + 9).map(v => v === 1 ? 'X' : v === 2 ? 'O' : '.').join(''));
    const spec = specFromRows(rows, att); const p = R.Pos.from(spec);
    let bad = false; const seen = new Set();
    for (let i = 0; i < 81 && !bad; i++) if (p.b[i] && !seen.has(i)) { const g = p.group(i); g.stones.forEach(q => seen.add(q)); if (g.libs < 2 || (i !== T && g.libs < 3)) bad = true; }
    if (bad || p.group(T).libs !== 2) continue;
    tried++;
    const tg = [co(T)];
    const a = solveFirst(spec, 'capture', tg, { depth: 8, maxLibs: 3, cands: [co(NN), co(L1), co(L2)] });
    if (a.wins.length !== 1 || a.wins[0] !== co(NN)) continue;
    const r2 = solveFirst(spec, 'capture', tg, { depth: 8, maxLibs: 3 });
    if (r2.wins.length !== 1) continue;
    hits++;
    const ab = [], aw = []; for (let i = 0; i < 81; i++) { if (b[i] === 1) ab.push(co(i)); if (b[i] === 2) aw.push(co(i)); }
    console.log(JSON.stringify({ ab, aw, turn: att, tgt: co(T), ok: co(NN) }));
  }
}
console.error('done tried', tried, 'hits', hits);
