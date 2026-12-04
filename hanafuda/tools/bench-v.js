// node hanafuda/tools/bench-v.js <game> <lvA> <lvB> <rounds> [seed]
// 八八・花合わせ: seat 0 = Lv A, seats 1 and 2 = Lv B; the same deal is played 3 times with A in each seat.
// おいちょかぶ: seat 0 = Lv A, the other three = Lv B; the 親 rotates.
// Prints A's mean result per month (文 / 点) ± standard error and ms per move.
const HF = require('../engine.js'); global.HF = HF;
const V = require('../engine-v.js'); global.HFV = V;
const AI = require('../ai-v.js');
const [g, A, B, N, SEED] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5] || 100, +process.argv[6] || 1];
const r = HF.rng(SEED);
let sum = 0, sq = 0, cnt = 0, moves = 0, ms = 0;
for (let k = 0; k < N; k++) {
  if (g === 'oicho') {
    const seed = (r() * 1e9) | 0, dealer = k % 4;
    let s = V.oicho.round(seed, dealer, V.opts('oicho'));
    while (s.phase !== 'over') {
      const who = V.oicho.who(s), t0 = Date.now();
      const a = AI.oChoose(s, who === 0 ? A : B, (r() * 1e9) | 0).action; ms += Date.now() - t0; moves++;
      s = V.oicho.apply(s, a);
    }
    const x = s.result.pay[0]; sum += x; sq += x * x; cnt++;
    continue;
  }
  const seed = (r() * 1e9) | 0, oya = k % 3;
  // PAIRED=1: the same deal is played twice with the same move seeds — once with Lv A in the seat, once with Lv B —
  // and the difference is counted (the luck of the deal cancels out, so far fewer months are needed)
  const run = (seat, lvSeat) => {
    let s = V.deal(g, seed, oya, V.opts(g)), i = 0;
    while (s.phase !== 'over') {
      if (s.phase === 'draw') { s = V.apply(s, 'draw'); continue; }
      const lv = s.turn === seat ? lvSeat : B, t0 = Date.now();
      const a = AI.choose(s, lv, (seed ^ (++i * 2654435761)) >>> 0).action; ms += Date.now() - t0; moves++;
      s = V.apply(s, a);
    }
    return s.result.pay[seat];
  };
  for (let seat = 0; seat < 3; seat++) {
    const x = process.env.PAIRED ? run(seat, A) - run(seat, B) : run(seat, A);
    sum += x; sq += x * x; cnt++;
  }
}
const m = sum / cnt, se = Math.sqrt((sq / cnt - m * m) / cnt);
console.log(`${g} Lv${A} vs Lv${B}: ${m.toFixed(2)} ± ${se.toFixed(2)} per month (${cnt}), ${(ms / moves).toFixed(1)} ms/move`);
