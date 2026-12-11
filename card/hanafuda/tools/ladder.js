// ladder: every config of a list plays the same deals against one reference config, seats swapped (paired).
// node hanafuda/tools/ladder.js '<ref cfg>' '<[cfg,...] json>' deals seed  -> JSON lines {n, rows:[{name,n,sum,sq,ms,v:[per-deal]}]} every 25 deals
// a cfg: {"lv":12, ...overrides of level()} and an optional "name". Combine processes with ladderstat.js.
const HF = require('../engine.js'), AI = require('../ai.js');
const REF = JSON.parse(process.argv[2]), LIST = JSON.parse(process.argv[3]), N = +process.argv[4] || 100, SEED = +process.argv[5] || 1;
const rows = LIST.map((c, i) => ({ name: c.name || (c.old ? 'old' + c.old : 'lv' + c.lv), n: 0, sum: 0, sq: 0, ms: 0, mv: 0, max: 0, v: [] }));
for (let d = 0; d < N; d++) {
  LIST.forEach((CA, li) => {
    let pair = 0;
    for (const seatA of [0, 1]) {
      let s = HF.deal(SEED * 100003 + d * 7919, d & 1, {});
      let k = 0;
      while (s.phase !== 'over') {
        const isA = s.turn === seatA, c = isA ? CA : REF, t = Date.now();
        const r = AI.choose(s, c.lv, SEED * 31 + d * 131 + k++ + seatA * 7, c);
        if (isA) { const dt = Date.now() - t; rows[li].ms += dt; rows[li].mv++; rows[li].max = Math.max(rows[li].max, dt); }
        s = HF.apply(s, r.action);
      }
      const res = s.result;
      if (res.winner >= 0) pair += res.winner === seatA ? res.pts : -res.pts;
    }
    const R = rows[li]; R.n++; R.sum += pair / 2; R.sq += (pair / 2) ** 2; R.v.push(pair / 2);
  });
  if ((d + 1) % 25 === 0 || d + 1 === N) console.log(JSON.stringify({ n: d + 1, rows }));
}
