// バランスの試算。node tools/sim.js [冒険数] [遊び方,..] [難易度,..]
// 目標帯（claude/abyss-quality.md）：smart の勝ち 見習い95〜100／冒険者80〜88／熟練55〜70、greedy は smart より5ポイント以上下、speed は smart より25ポイント以上下。外れたら NG を出して終了コード1
const BAND = { easy: [95, 100], normal: [80, 88], hard: [55, 70] }; const WIN = {}; let ng = 0;
require('../data.js'); require('../engine.js'); require('../ai.js');
const E = globalThis.ScrawlEngine, A = globalThis.ScrawlAI;
const N = +process.argv[2] || 600, styles = (process.argv[3] || 'smart,greedy,speed').split(','), diffs = (process.argv[4] || 'easy,normal,hard').split(',');
for (const diff of diffs) for (const style of styles) {
  let w = 0, d = 0, st = 0, sw = 0, sd = 0, fls = 0, shf = 0, wpn = 0, bossT = [];
  for (let i = 0; i < N; i++) {
    const S = E.newRun(50000 + i * 104729, diff); let cur = 1, s1 = 0, bt = null;
    for (let t = 0; t < 220 && !S.over; t++) { A.playTurn(S, style); if (S.shadow) s1 = 1; if (S.floor !== cur) { fls++; shf += s1; s1 = 0; cur = S.floor; } if (S.boss && bt == null) { const b = S.foes.find(f => f.id === S.boss); if (b && b.awake) bt = S.turn; } }
    fls++; shf += s1; wpn += E.wpn(S);
    if (S.over === 'win') { w++; sw += S.score; if (bt != null) bossT.push(S.turn - bt); } else if (S.over === 'dead') { d++; sd += S.score || E.score(S); } else st++;
  }
  const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
  (WIN[diff] = WIN[diff] || {})[style] = 100 * w / N;
  console.log(`${diff.padEnd(6)} ${style.padEnd(6)} 勝ち ${(100 * w / N).toFixed(0)}% 倒れ ${d} 詰まり ${st}  生還の点 ${(sw / Math.max(w, 1)).toFixed(0)}  倒れた点 ${(sd / Math.max(d, 1)).toFixed(0)}  階ごとの影 ${(100 * shf / fls).toFixed(0)}%  武器 ${(wpn / N).toFixed(1)}  ボス戦 ${avg(bossT)}手番`);
}
for (const d in WIN) { const w = WIN[d], b = BAND[d], m = [];
  if (w.smart != null && b && (w.smart < b[0] || w.smart > b[1])) m.push(`smart ${w.smart.toFixed(0)}% が帯 ${b[0]}〜${b[1]} の外`);
  if (w.smart != null && w.greedy != null && !(w.greedy <= w.smart - 5)) m.push(`greedy ${w.greedy.toFixed(0)}% が smart より5ポイント以上下でない`);
  if (w.smart != null && w.speed != null && !(w.speed <= w.smart - 25)) m.push(`speed ${w.speed.toFixed(0)}% が smart に近い`);
  console.log(m.length ? 'NG' : 'OK', d, m.join('、') || '目標帯どおり'); if (m.length) ng++; }
process.exitCode = ng ? 1 : 0;
