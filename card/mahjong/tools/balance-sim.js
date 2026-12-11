// キャラ（スキル）の強さの比較：1席だけスキルを持ち、他の3席はスキルなし（BOT Lv3・東風）。
// 同じ配牌の列（seed）を全スキルで使い、スキルの席は対局ごとに回す。基準 'none' は全員スキルなし。
//   node tools/balance-sim.js [games] [skills comma|all] [tier 0..3] [level]
const MJGame = require('../game.js'); const { Bot } = require('../ai.js'); const SK = require('../skills.js');
const N = +process.argv[2] || 200, tier = +process.argv[4] || 0, lv = +(process.argv[5] || 3);
const ids = !process.argv[3] || process.argv[3] === 'all' ? ['none'].concat(SK.list.map(s => s.id)) : process.argv[3].split(',');
(async () => {
  for (const id of ids) {
    let rs = 0, rs2 = 0, top = 0, last = 0, pts = 0, use = 0, paid = 0; const t0 = Date.now();
    for (let i = 0; i < N; i++) {
      const me = i % 4, chars = [0, 1, 2, 3].map(k => (k === me && id !== 'none' ? { skill: id, tier } : {}));
      let u = 0, c = 0;
      const g = new MJGame({ agents: [0, 1, 2, 3].map(() => new Bot(lv)), chars, seed: 5000 + i, rules: { length: 'east', skills: true },
        ui: async (ev, d) => { if (ev === 'skill' && d.seat === me) { u++; c += d.cost || 0; } } });
      const rank = await g.run(), r = rank.indexOf(me) + 1;
      rs += r; rs2 += r * r; if (r === 1) top++; if (r === 4) last++; pts += g.scores[me]; use += u; paid += c;
    }
    const m = rs / N, se = Math.sqrt((rs2 / N - m * m) / N);
    console.log(JSON.stringify({ id, tier, rank: +m.toFixed(3), se: +se.toFixed(3), top: +(top / N).toFixed(3), last: +(last / N).toFixed(3), pts: Math.round(pts / N), uses: +(use / N).toFixed(2), paid: Math.round(paid / N), sec: Math.round((Date.now() - t0) / 1000) }));
  }
})();
