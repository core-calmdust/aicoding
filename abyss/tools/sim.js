// 鉛筆迷宮 α1 — バランスの試算。node tools/sim.js [冒険数]
global.window = undefined;
require('../data.js'); require('../engine.js'); require('../ai.js');
const E = globalThis.ScrawlEngine, A = globalThis.ScrawlAI;
const N = +process.argv[2] || 200;
for (const diff of ['easy', 'normal', 'hard']) for (const style of ['smart', 'speed']) {
  let win = 0, dead = 0, stuck = 0, turns = 0, shadow = 0, score = 0, sil = 0, sec = 0, expl = 0;
  for (let i = 0; i < N; i++) {
    const S = E.newRun(1000 + i * 7919, diff); let sh = 0;
    for (let t = 0; t < 70 && !S.over; t++) { A.playTurn(S, style); if (S.shadow) sh = 1; }
    if (S.over === 'win') win++; else if (S.over === 'dead') dead++; else stuck++;
    turns += S.turn; shadow += sh; score += S.score || 0; sil += S.silver; sec += S.secs.filter(s => s.open).length; expl += E.explored(S);
  }
  console.log(`${diff.padEnd(6)} ${style.padEnd(5)} 勝ち ${(100 * win / N).toFixed(0)}% 倒れ ${(100 * dead / N).toFixed(0)}% 詰まり ${(100 * stuck / N).toFixed(0)}%  ターン ${(turns / N).toFixed(1)}  影 ${(100 * shadow / N).toFixed(0)}%  銀貨 ${(sil / N).toFixed(1)}  区画 ${(sec / N).toFixed(2)}  地図 ${(100 * expl / N).toFixed(0)}%  点 ${(score / N).toFixed(0)}`);
}
