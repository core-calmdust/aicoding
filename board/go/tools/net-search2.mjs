// (2026-12-04 担当A1) ゲタの候補探し（3回目・ランダム）：的（1〜2子・ダメ2つ）のまわりに取る側の石3〜6個と、的の側の石0〜2個を置き、
// 取れる最初の手（maxLibs 3・深さ8・全合法手）が1つだけで、それが的のダメではない（＝ゲタ）盤を出す。全レッスンの盤（問題・見本・準備）と
// 回転・反転・色の入れかえ・平行移動で比べて、いちばん近いものとの石の違いも出す（3石以上違うものだけ）。
// 使い方：node go/tools/net-search2.mjs <秒> <seed>
import fs from 'fs';
import { specFromRows, solveFirst, R } from './lessons-lib.mjs';
const C = 'ABCDEFGHJ', co = i => C[i % 9] + (9 - ((i / 9) | 0));
const secs = +process.argv[2] || 300; let seed = +process.argv[3] || 1;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = n => (rnd() * n) | 0;
const deadline = Date.now() + secs * 1000;
// all lesson positions as stone lists [{x,y,c}]
const LJ = JSON.parse(fs.readFileSync(new URL('../lessons.json', import.meta.url)));
const bank = [];
const add = (s, tag) => { if (!s || !s.stones) return; const n = s.n, st = []; for (let i = 0; i < n * n; i++) { const ch = s.stones[i]; if (ch === 'b' || ch === 'w') st.push([i % n, (i / n) | 0, ch === 'b' ? 1 : 2]); } bank.push({ tag, st }); };
for (const S of LJ.steps) { (S.problems || []).forEach((p, k) => add(p.s, S.id + '#' + (k + 1))); if (S.diagram) add(S.diagram.s, S.id + ':diag'); (S.ramp || []).forEach((r, k) => add(r.s, S.id + ':ramp' + k)); }
const syms = [(x, y) => [x, y], (x, y) => [-x, y], (x, y) => [x, -y], (x, y) => [-x, -y], (x, y) => [y, x], (x, y) => [-y, x], (x, y) => [y, -x], (x, y) => [-y, -x]];
function minDiff(st) {
  let best = 99, bt = '';
  for (const B of bank) for (const f of syms) for (const sw of [0, 1]) {
    const tr = st.map(([x, y, c]) => { const [a, b] = f(x, y); return [a, b, sw ? 3 - c : c]; });
    // translations: align each pair of stones
    const seen = new Set();
    for (const [ax, ay] of tr) for (const [bx, by] of B.st) {
      const dx = bx - ax, dy = by - ay, k = dx + ',' + dy; if (seen.has(k)) continue; seen.add(k);
      const S = new Set(B.st.map(([x, y, c]) => x + ',' + y + ',' + c)); let common = 0;
      for (const [x, y, c] of tr) if (S.has((x + dx) + ',' + (y + dy) + ',' + c)) common++;
      const d = tr.length + B.st.length - 2 * common; if (d < best) { best = d; bt = B.tag; }
    }
  }
  return [best, bt];
}
let tried = 0, hits = 0;
while (Date.now() < deadline) {
  const b = new Array(81).fill(0);
  const tx = ri(4), ty = 5 + ri(4), two = rnd() < 0.4, tc = 1 + ri(2), att = 3 - tc;
  const T = [ty * 9 + tx]; if (two) { const d = rnd() < .5 ? 1 : 9; const j = T[0] + d; if (d === 1 && tx === 8) continue; if (j >= 81) continue; T.push(j); }
  for (const i of T) b[i] = tc;
  const near = []; for (let i = 0; i < 81; i++) { if (b[i]) continue; const x = i % 9, y = (i / 9) | 0; if (T.some(t => Math.abs(t % 9 - x) <= 2 && Math.abs(((t / 9) | 0) - y) <= 2)) near.push(i); }
  const na = 4 + ri(4), nd = ri(3);
  for (let k = 0; k < na; k++) { const i = near[ri(near.length)]; if (!b[i]) b[i] = att; }
  for (let k = 0; k < nd; k++) { const i = ri(81); if (!b[i] && (i % 9) < 6 && i >= 27) b[i] = tc; }
  const rows = []; for (let y = 0; y < 9; y++) rows.push(b.slice(y * 9, y * 9 + 9).map(v => v === 1 ? 'X' : v === 2 ? 'O' : '.').join(''));
  const spec = specFromRows(rows, att); const p = R.Pos.from(spec);
  let bad = false; const seen = new Set();
  const tg = p.group(T[0]); if (!T.every(t => tg.stones.includes(t)) || tg.stones.length !== T.length || tg.libs !== 2) continue;
  for (let i = 0; i < 81 && !bad; i++) if (p.b[i] && !seen.has(i)) { const g = p.group(i); g.stones.forEach(q => seen.add(q)); if (!g.stones.includes(T[0]) && g.libs < 3) bad = true; }
  if (bad) continue;
  tried++;
  const libs = new Set(); for (const t of T) for (const d of [-9, 9, -1, 1]) { const j = t + d; if (j < 0 || j >= 81 || (d === 1 && t % 9 === 8) || (d === -1 && t % 9 === 0)) continue; if (!p.b[j]) libs.add(j); }
  // quick: candidates within distance 2 of target, depth 6
  const cands = near.filter(i => !b[i]).map(co);
  const tgs = T.map(co);
  const reg = []; for (let i = 0; i < 81; i++) { const x = i % 9, y = (i / 9) | 0; if (T.some(t => Math.abs(t % 9 - x) <= 3 && Math.abs(((t / 9) | 0) - y) <= 3)) reg.push(co(i)); }
  const a0 = solveFirst(spec, 'capture', tgs, { depth: 6, maxLibs: 3, region: reg });
  if (a0.wins.filter(m => m !== 'pass').length !== 1) continue;
  const a = solveFirst(spec, 'capture', tgs, { depth: 6, maxLibs: 3, cands });
  if (a.wins.length !== 1) continue;
  const w = a.wins[0]; if ([...libs].map(co).includes(w)) continue;
  const r2 = solveFirst(spec, 'capture', tgs, { depth: 8, maxLibs: 3 });
  if (r2.wins.length !== 1 || r2.wins[0] !== w) continue;
  const st = []; for (let i = 0; i < 81; i++) if (b[i]) st.push([i % 9, (i / 9) | 0, b[i]]);
  const [md, mt] = minDiff(st);
  if (md < 3) continue;
  hits++;
  const ab = [], aw = []; for (let i = 0; i < 81; i++) { if (b[i] === 1) ab.push(co(i)); if (b[i] === 2) aw.push(co(i)); }
  console.log(JSON.stringify({ ab, aw, turn: att, tgt: tgs, ok: w, diff: md, near: mt }));
}
console.error('done tried', tried, 'hits', hits);
