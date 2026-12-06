// バランスの試算。node tools/sim.js [1組の冒険数（既定300）] [遊び方,..] [難易度,..]
// シードは2組（担当とレビュアーの組）で、それぞれの結果と平均・95%の誤差（±）を出す。目標（claude/abyss-quality.md）を外れたら NG を出し終了コード1
require('../data.js'); require('../engine.js'); require('../ai.js');
const E = globalThis.ScrawlEngine, A = globalThis.ScrawlAI;
const N = +process.argv[2] || 300, styles = (process.argv[3] || 'smart,greedy,speed').split(','), diffs = (process.argv[4] || 'easy,normal,hard').split(',');
const SEEDS = [[50000, 104729], [424242, 7919]];
const BAND = { easy: [95, 100], normal: [80, 88], hard: [55, 70] };
const D1 = { easy: [0, 3], normal: [1, 6], hard: [3, 10] }; // smart が1階で倒れる割合
const ci = (p, n) => 196 * Math.sqrt(Math.max(p * (1 - p), .0001) / n); // 95%（ポイント）
const R = {}; let ng = 0; const avgA = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const diff of diffs) for (const style of styles) {
  const per = [];
  for (const [b, k] of SEEDS) {
    const m = { n: 0, w: 0, d1: 0, arr3: 0, full3: 0, maxW: 0, bossT: [], sw: 0, shf: 0, fls: 0, bLoss: [], bAtk: 0, bZero: 0, kinds: [], bT: [], eb: [] };
    for (let i = 0; i < N; i++) {
      const S = E.newRun(b + i * k, diff); let cur = 1, s1 = 0, t0 = null, hp0 = 0; const ks = new Set(); m.n++;
      const hook = (a, ev) => { if (t0 == null) return; if (a && typeof a === 'object' && !['miracle', 'chest', 'shop', 'camp', 'stairs', 'remains'].includes(a.a)) ks.add(a.a); (ev || []).forEach(e => { if (e.t === 'atk' && e.id === S.boss) { m.bAtk++; if (!e.n) m.bZero++; } }); };
      for (let t = 0; t < 300 && !S.over; t++) { A.playTurn(S, style, hook); if (S.shadow) s1 = 1;
        if (S.floor !== cur) { m.fls++; m.shf += s1; s1 = 0; cur = S.floor; if (cur === 3) { m.arr3++; if (S.hp >= S.hpMax - 1) m.full3++; } }
        if (S.boss && t0 == null) { const f = S.foes.find(f => f.id === S.boss); if (f && f.awake) { t0 = S.turn; hp0 = S.hp; } } }
      m.fls++; m.shf += s1; m.maxW = Math.max(m.maxW, E.wpn(S)); (S.raws || []).forEach(r => m.eb.push(100 * (r.eb || 0)));
      if (t0 != null) { m.bLoss.push(100 * Math.min(1, Math.max(0, hp0 - S.hp) / S.hpMax)); m.bReach = (m.bReach || 0) + 1; if (S.over === 'dead') m.bDead = (m.bDead || 0) + 1; m.bT.push(S.turn - t0); } // ボス戦の体力はボスに着いた全員で測る（倒れた回も含む）
      if (S.over === 'win') { m.w++; m.sw += S.score; if (t0 != null) { m.bossT.push(S.turn - t0); m.kinds.push(ks.size); } } else if (S.over === 'dead' && S.floor === 1) m.d1++;
    }
    per.push(m);
  }
  const tot = k => per.reduce((a, m) => a + m[k], 0), n = tot('n'), w = tot('w');
  const r = { win: 100 * w / n, winCI: ci(w / n, n), sets: per.map(m => (100 * m.w / m.n).toFixed(1)), d1: 100 * tot('d1') / n, full3: 100 * tot('full3') / Math.max(1, tot('arr3')), maxW: Math.max(...per.map(m => m.maxW)),
    bossT: per.flatMap(m => m.bossT).reduce((a, b) => a + b, 0) / Math.max(1, per.flatMap(m => m.bossT).length), score: tot('sw') / Math.max(1, w), bLoss: avgA(per.flatMap(m => m.bLoss)), eb: avgA(per.flatMap(m => m.eb)), bDead: 100 * tot('bDead') / Math.max(1, tot('bReach')), bT90: (a => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length * .9)] : 0)(per.flatMap(m => m.bT)), bZero: 100 * tot('bZero') / Math.max(1, tot('bAtk')), kinds: avgA(per.flatMap(m => m.kinds)), shade: 100 * tot('shf') / tot('fls') };
  (R[diff] = R[diff] || {})[style] = r;
  console.log(`${diff.padEnd(6)} ${style.padEnd(6)} 勝ち ${r.win.toFixed(1)}%±${r.winCI.toFixed(1)}（組ごと ${r.sets.join('/')}） 1階で倒れる ${r.d1.toFixed(1)}%  3階着ほぼ満タン ${r.full3.toFixed(0)}%  武器最大 ${r.maxW}  ボス戦 ${r.bossT.toFixed(1)}手番  生還の点 ${r.score.toFixed(0)}  影の階 ${r.shade.toFixed(0)}%  ボス戦で失う体力（着いた全員） ${r.bLoss.toFixed(0)}%  ボスで倒れる ${r.bDead.toFixed(0)}%  ボス戦90% ${r.bT90}手番  ボスの攻撃0 ${r.bZero.toFixed(0)}%  ボス戦の行動の種類 ${r.kinds.toFixed(1)}  早く広く（満額比） ${r.eb.toFixed(0)}%`);
}
for (const d in R) { const r = R[d], m = [], s = r.smart; if (!s) continue; const b = BAND[d];
  if (s.win < b[0] || s.win > b[1]) m.push(`smart ${s.win.toFixed(1)}% が帯 ${b[0]}〜${b[1]} の外`);
  if (r.greedy) { const gap = s.win - r.greedy.win; if (gap < 5) m.push(`smart−greedy ${gap.toFixed(1)} < 5`); if (Math.min(...s.sets.map((x, i) => x - r.greedy.sets[i])) < 3) m.push('どちらかの組で smart−greedy < 3'); if (r.greedy.score > s.score) m.push(`greedy の生還点 ${r.greedy.score.toFixed(0)} > smart ${s.score.toFixed(0)}`); }
  if (r.speed && r.speed.win > s.win - 25) m.push(`speed ${r.speed.win.toFixed(1)}% が smart に近い`);
  if (r.speed && r.speed.score > s.score) m.push(`speed の生還点 ${r.speed.score.toFixed(0)} > smart ${s.score.toFixed(0)}`);
  if (r.speed && s.eb - r.speed.eb < 8) m.push(`早く広く smart ${s.eb.toFixed(0)}% − speed ${r.speed.eb.toFixed(0)}% < 8`);
  if (s.bT90 > 14) m.push(`ボス戦の90%点 ${s.bT90} > 14手番`);
  if (s.bLoss < 25 || s.bLoss > 40) m.push(`ボス戦で失う体力 ${s.bLoss.toFixed(0)}% が 25〜40 の外`);
  if (s.bZero > 0) m.push(`ボスの攻撃0 ${s.bZero.toFixed(0)}%`);
  if (s.kinds < 3) m.push(`ボス戦の行動の種類 ${s.kinds.toFixed(1)} < 3`);
  if (s.full3 > 40) m.push(`3階着ほぼ満タン ${s.full3.toFixed(0)}% > 40`);
  if (s.d1 < D1[d][0] || s.d1 > D1[d][1]) m.push(`1階で倒れる ${s.d1.toFixed(1)}% が ${D1[d][0]}〜${D1[d][1]} の外`);
  if (s.maxW > 9) m.push(`武器最大 ${s.maxW} > 9`);
  if (s.bossT < 8) m.push(`ボス戦 ${s.bossT.toFixed(1)} < 8手番`);
  console.log(m.length ? 'NG' : 'OK', d, m.join('、') || '目標どおり'); if (m.length) ng++; }
process.exitCode = ng ? 1 : 0;
