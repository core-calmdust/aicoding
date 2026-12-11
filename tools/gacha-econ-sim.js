/* The shared gacha economy — what a player earns, and how long the gacha takes (2026-12-01)
   node tools/gacha-econ-sim.js
   Reads the numbers from shared/gacha-econ.js. Prints the tables written in claude/everyday-sudoku-economy.md:
     1. one day of a daily player (the three daily puzzles) — before / after, both games
     2. the first month (dailies + streak + stamps + achievements a daily-only player reaches + welcome gift + free ten-pull)
     3. days to the first ten-pull, and days to complete the catalogue (Monte Carlo with the real rates, ten-pulls with the
        SR guarantee and duplicate refunds)
   Typical daily solve (the basis of the 「1日約900」 figure): no hints, the target time (speed factor .5), no mistake 60% of the time. */
global.window = {};
require('../shared/gacha-econ.js');
const GE = window.AtlasGachaEcon;
const base = { e: 100, m: 200, h: 300 };
const one = (b, speed = .5, noMiss = .6) => b * (1 + .6 * speed + .2 * noMiss + .2);
const daily = Object.values(base).reduce((a, b) => a + one(b), 0);              // ≈ 972
const stampAvg = GE.STAMP.reduce((a, b) => a + b, 0) / 7;
const fmt = n => Math.round(n).toLocaleString('en');
const R = GE.ACH_REW;
// achievements a daily-only player reaches in the first 30 days (days 1–30 of a calendar month, 3 dailies a day, gold every day)
// [name, tier or coins, day reached] — copied from the catalogues (puzzle/sudoku/app.js catalog(), puzzle/mathcross/meta.js catalog())
const ACH = {
  sudoku: [['first', 1, 1], ['perfect', 1, 1], ['tri1', 2, 1], ['ic10 (starter + free ten)', 1, 1], ['sk3', 1, 3], ['month 3 days (gold)', 3, 3], ['dc10', 1, 4], ['easy ≤3 min', 1, 5], ['perfH', 3, 6], ['sk7', 1, 7], ['login7', 1, 7], ['month 7 days (gold)', 3, 7], ['hc10', 1, 10], ['tri10', 3, 10], ['dc50', 2, 17], ['nohint50', 2, 17], ['sk30', 2, 30], ['login30', 2, 30], ['month all days (gold, +1)', 4, 30]],
  mathcross: [['first', 1, 1], ['perfect', 1, 1], ['tri1', 1, 1], ['ic10 (gift + free ten)', 1, 1], ['sk3', 1, 3], ['month 3 days (gold)', 3, 3], ['dc10', 1, 4], ['fast easy', 1, 5], ['perfH', 3, 6], ['sk7', 2, 7], ['login7', 1, 7], ['month 7 days (gold)', 3, 7], ['hc10', 1, 10], ['tri10', 2, 10], ['dc50', 2, 17], ['nohint50', 2, 17], ['sk30', 3, 30], ['tri30', 3, 30], ['login30', 2, 30], ['month all days (gold, +1)', 4, 30]],
};
function month(game, withStreakStamp = true) {
  let tot = 0, firstTen = null; const rows = [];
  let wallet = GE.STARTER;
  for (let d = 1; d <= 30; d++) {
    const bonus = withStreakStamp ? GE.streakBonus(d) : 0;
    const dd = daily * (1 + bonus / 100), st = withStreakStamp ? GE.STAMP[(d - 1) % 7] : 0;
    const ach = withStreakStamp ? ACH[game].filter(a => a[2] === d).reduce((a, x) => a + R[x[1]], 0) : 0;
    tot += dd + st + ach; wallet += dd + st + ach;
    if (firstTen == null && wallet >= GE.COST10) firstTen = d;
    if ([1, 2, 7, 11, 30].includes(d)) rows.push([d, dd, st, ach]);
  }
  return { tot, firstTen, rows, achTot: ACH[game].reduce((a, x) => a + R[x[1]], 0) };
}
console.log('## prices: 1 pull %s, ten %s (SR+ guaranteed), refunds %j, starter %s, first ten-pull free (once per game)', fmt(GE.COST), fmt(GE.COST10), GE.DUP_REFUND, fmt(GE.STARTER));
console.log('\n## 1. one day (three dailies, typical solve)');
console.log('| | before | after (day 1) | after (day 11+, streak +50%) |');
console.log('|---|---|---|---|');
console.log(`| まいにち数独 | ${fmt(daily)} | ${fmt(daily + GE.STAMP[0])} | ${fmt(daily * 1.5 + stampAvg)} (stamp avg ${fmt(stampAvg)}) |`);
console.log(`| さんすうクロス | ${fmt(daily * 1.25 + 950 / 7)} (old streak/stamp) | ${fmt(daily + GE.STAMP[0])} | ${fmt(daily * 1.5 + stampAvg)} |`);
for (const g of ['sudoku', 'mathcross']) {
  const m = month(g);
  console.log(`\n## 2. first month — ${g}: total ${fmt(m.tot)} (+ starter ${fmt(GE.STARTER)} + free ten-pull), achievements ${fmt(m.achTot)}; first paid ten-pull on day ${m.firstTen}`);
  m.rows.forEach(r => console.log(`  day ${r[0]}: dailies ${fmt(r[1])}, stamp ${fmt(r[2])}, achievements ${fmt(r[3])}`));
}
const old = 30 * daily;
console.log(`\n   before (まいにち数独): month ${fmt(old)} → ${(old / 2500).toFixed(1)} pulls; ten-pull 22,500 after ${Math.ceil((22500 - 2500) / daily)} days`);
// 3. catalogue completion
const CAT = { sudoku: { N: 250, R: 150, SR: 70, SSR: 25, UR: 5 }, mathcross: { N: 39, R: 34, SR: 17, SSR: 8, UR: 3 } };
function complete(cat, runs = 400) {
  const out = [];
  for (let k = 0; k < runs; k++) {
    const have = {}; let need = Object.values(cat).reduce((a, b) => a + b, 0), spent = GE.COST10 /* free one counted as paid-equivalent 0 below */, refund = 0, pulls = 0; spent = 0;
    const roll = minSR => { const rs = minSR ? GE.RATES.filter(r => ['UR', 'SSR', 'SR'].includes(r[0])) : GE.RATES; let x = Math.random() * rs.reduce((a, r) => a + r[1], 0); for (const [r, p] of rs) { if (x < p) return r; x -= p; } return rs[rs.length - 1][0]; };
    let first = true;
    while (need > 0) {
      const res = []; for (let i = 0; i < 10; i++) res.push(roll(false));
      if (!res.some(r => r === 'SR' || r === 'SSR' || r === 'UR')) res[9] = roll(true);
      if (!first) spent += GE.COST10; first = false; pulls += 10;
      for (const r of res) { const id = r + ((Math.random() * cat[r]) | 0); if (have[id]) refund += GE.DUP_REFUND[r]; else { have[id] = 1; need--; } }
    }
    out.push({ net: spent - refund, pulls });
  }
  out.sort((a, b) => a.net - b.net);
  return { med: out[runs >> 1], p10: out[(runs * .1) | 0], p90: out[(runs * .9) | 0] };
}
const steady = daily * 1.5 + stampAvg;
console.log(`\n## 3. completing the catalogue (ten-pulls, refunds; steady income ${fmt(steady)}/day without further achievements)`);
for (const g of ['sudoku', 'mathcross']) {
  const c = complete(CAT[g]); const days = x => Math.round(x.net / steady);
  console.log(`| ${g} (${Object.values(CAT[g]).reduce((a, b) => a + b, 0)}) | median ${fmt(c.med.pulls)} pulls, net ${fmt(c.med.net)} coins ≈ ${days(c.med)} days (${(days(c.med) / 365).toFixed(1)} y) | 10%–90%: ${days(c.p10)}–${days(c.p90)} days |`);
}
