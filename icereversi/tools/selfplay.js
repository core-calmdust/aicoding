// node tools/selfplay.js games lvA lvB [seed] — AI vs AI, colours swapped each game: black / white win rates (komi in), A vs B,
// RULES=w turns on the wall, RULES=p the PRO house; EV=dt|crack|wind an event; ENDS=2 two ends; ICE=std|slick|lively|felt.
// Prints discs left on the board, discs knocked off and flips per flick, and the events' own counts. HEAVY=… overrides the
// engine's (for measuring). D=1: a sweep is printed as ±999. Several processes: J=4 (forks, games split between them).
const E = require('../engine.js');
const [G, A, B] = [+process.argv[2] || 10, +process.argv[3] || 5, +process.argv[4] || 5];
const RU = process.env.RULES || '', RULES = E.rulesOf({ wall: /w/.test(RU), pro: /p/.test(RU), ev: process.env.EV || '', ends: +process.env.ENDS || 1, ice: process.env.ICE || 'std', guard: !!process.env.GUARD });
// BASH=lv: B plays as a basher (knocks the other's discs off, nothing else) at that level's aim
const BASH = !!process.env.BASH, BASH_LV = B;
// AX='{"k":2}': A's level settings changed. NOCHK=1: B without the chain shot's extra shake (as before 2026-12-10, PR 5737). NOSWT=1: B plays without the sweep's threat (think o.noswt) — A vs B at one level measures it
const J = +process.env.J || 1, seed0 = +process.argv[5] || 1;
function run(g0, g1) {
  const o = { G: 0, bw: 0, ww: 0, dr: 0, aw: 0, sum: 0, left: 0, fell: 0, flips: 0, T: 0, sweeps: 0, bonusN: 0, bonusPts: 0, bonusDecided: 0, holes: 0, holeSink: 0, endSwing: 0, diffs: [] };
  for (let g = g0; g < g1; g++) {
    const lv = g % 2 ? { 1: B, 2: A } : { 1: A, 2: B }, st = E.fresh(RULES, seed0 * 100003 + g * 7919);
    let seed = seed0 * 1000003 + g * 104729;
    for (;;) {
      const v = E.view(st); if (!v.turn) break; const p = v.turn;
      const r = E.think(v.board, p, lv[p], seed++, v.left[p], RULES, { bash: BASH && lv[p] === BASH_LV && (g % 2 ? p === 1 : p === 2), noswt: !!process.env.NOSWT && (g % 2 ? p === 1 : p === 2), nochk: !!process.env.NOCHK && (g % 2 ? p === 1 : p === 2), lvx: process.env.AX && (g % 2 ? p === 2 : p === 1) ? JSON.parse(process.env.AX) : null, n: v.n, crack: v.x.crack, wind: v.wind, sp: v.x.sp ? v.x.sp[p] : 0, frz: v.x.frz });
      E.advance(st, r.shot); const h = st.hist[st.hist.length - 1]; if (h.th.k) { o.spN = (o.spN || 0) + 1; o['sp_' + h.th.k] = (o['sp_' + h.th.k] || 0) + 1; }
      o.fell += h.fell.length; o.flips += h.flips.length; o.T++; if (h.bonus) { o.bonusN++; o.bonusPts += h.bonus; } if (h.broke && h.broke.length) { o.holes += h.broke.length; } o.holeSink += h.fell.filter(f => f.hole != null).length;
    }
    const v = E.view(st), sc = E.score(v.board, RULES, v.n, v.x); o.G++;
    if (sc.sweep) o.sweeps++;
    o.diffs.push(sc.sweep ? (sc.sweep === 1 ? 999 : -999) : sc.diff); o.sum += sc.diff; { const [cb, cw] = E.count(v.board); o.left += cb + cw; }
    if (sc.winner === 1) o.bw++; else if (sc.winner === 2) o.ww++; else o.dr++;
    if (!sc.sweep && sc.bonus[0] + sc.bonus[1]) { const d0 = sc.diff - (sc.bonus[0] - sc.bonus[1]); if (Math.sign(d0) !== Math.sign(sc.diff)) o.bonusDecided++; }
    const aCol = g % 2 ? 2 : 1; if (sc.winner === aCol) o.aw++; else if (!sc.winner) o.aw += .5;
    if (process.env.V) console.log(g, JSON.stringify(sc));
  }
  return o;
}
const t0 = Date.now();
function report(o) {
  const pc = x => (100 * x / o.G).toFixed(1) + '%', T = o.T;
  console.log(`${RULES.ev || 'std'}${RULES.ends === 2 ? '+2ends' : ''}${RULES.wall ? '+wall' : ''}${RULES.pro ? '+pro' : ''} ${RULES.ice} Lv${A}/${B}  games ${o.G}  black ${pc(o.bw)} white ${pc(o.ww)} draw ${pc(o.dr)}  avg diff ${(o.sum / o.G).toFixed(2)}  A ${pc(o.aw)}  left ${(o.left / o.G).toFixed(1)}  fell/flick ${(o.fell / T).toFixed(2)}  flips/flick ${(o.flips / T).toFixed(2)}  sweeps ${o.sweeps}  bonus ${(o.bonusN / o.G).toFixed(2)}/game ${(o.bonusPts / o.G).toFixed(1)}pts decided ${o.bonusDecided}  holes ${(o.holes / o.G).toFixed(2)}/game sunk ${(o.holeSink / o.G).toFixed(2)}  ${((Date.now() - t0) / 1000).toFixed(0)}s` + (o.spN ? `  sp ${(o.spN / o.G).toFixed(2)}/game ` + ['heavy', 'ice', 'burst', 'mag', 'ghost'].map(k => k + ' ' + (o['sp_' + k] || 0)).join(' ') : ''));
  if (process.env.D) console.log(o.diffs.join(','));
}
if (J <= 1) report(run(0, G));
else {
  const { fork } = require('child_process');
  if (process.env.__CHILD) { process.on('message', m => { process.send(run(m[0], m[1])); process.exit(0); }); }
  else {
    const parts = []; let done = 0; const per = Math.ceil(G / J);
    for (let j = 0; j < J; j++) { const c = fork(__filename, process.argv.slice(2), { env: Object.assign({}, process.env, { __CHILD: 1 }) }); c.send([j * per, Math.min(G, (j + 1) * per)]); c.on('message', o => { parts.push(o); if (++done === J) { const s = parts.reduce((a, o) => { for (const k in o) a[k] = Array.isArray(o[k]) ? (a[k] || []).concat(o[k]) : (a[k] || 0) + o[k]; return a; }, {}); report(s); } }); }
  }
}
