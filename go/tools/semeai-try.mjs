// (2026-12-04 担当A1) 攻め合いの問題づくりの下調べ: node semeai-try.mjs <file.json>  [{rows, turn, tgt}] → 両方の石のダメ・読みで勝てる最初の手
import fs from 'fs';
import { specFromRows, solveFirst, show, pt, co, R } from './lessons-lib.mjs';
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const [k, P] of list.entries()) {
  const spec = specFromRows(P.rows, P.turn), n = spec.n, p = R.Pos.from(spec);
  const tg = p.group(pt(P.tgt, n)), my = P.mine ? p.group(pt(P.mine, n)) : null;
  const libsOf = g => { const s = new Set(); for (const st of g.stones) for (const q of R.nbrs(n).slice(st * 4, st * 4 + 4)) if (q >= 0 && p.b[q] === 0) s.add(q); return s; };
  const lt = libsOf(tg), lm = my ? libsOf(my) : new Set();
  const region = [...new Set([...lt, ...lm, ...(P.extra || []).map(s => pt(s, n))])].map(i => co(i, n));
  const r = solveFirst(spec, 'capture', [P.tgt], { region, depth: P.depth || 8 });
  const rs = solveFirst(spec, 'capture', [P.tgt], { region, depth: P.depth || 8, strict: true });
  let legal = 0; for (let i = 0; i < n * n; i++) if (!p.b[i] && p.tryPlay(i, 0, true)) legal++;
  console.log(`#${k + 1} ${P.turn === 1 ? 'B' : 'W'} tgt ${P.tgt} libs=[${[...lt].map(i => co(i, n))}] mine=[${[...lm].map(i => co(i, n))}] region=[${region}] wins=[${r.wins}] strict=[${rs.wins}] legal=${legal}`);
  if (P.show) console.log(show(spec));
}
