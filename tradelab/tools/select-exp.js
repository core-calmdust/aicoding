// experiment: does a change to the selection improve the OUT-OF-SAMPLE result of the selected bots?
// usage: TL_DATA=<folder with a copy of the trade-data branch> node tradelab/tools/select-exp.js '<variant json>' [markets]
//   variant: {name, cfg:{style:'growth', exits:true, pop, gens, …}, all, top, win, split, seeds}. Walk-forward: 4 end dates (today, 1-3 years ago),
//   train on the first part of the window, report the picked bots on the unseen rest (top-1, mean of top-5, equal split over the top-5, buy & hold).
//   Compare two variants pairwise with select-cmp.js. The results that set the defaults are in claude/tradelab-spec.md.
global.window = {}; global.location = { search: '' };
const fs = require('fs'), path = require('path'), TL = path.join(__dirname, '..') + '/', RD = (process.env.TL_DATA || path.join(TL, '_testdata')) + '/', OUT = process.env.TL_OUT || require('os').tmpdir();
require(TL + 'engine.js'); const E = window.TLE;
require(TL + 'data.js'); const DD = window.TLData;
const CFG = JSON.parse(fs.readFileSync(TL + 'symbols.json'));
const fname = s => s.replace(/[^A-Za-z0-9.]/g, '_') + '.json';
const V = JSON.parse(process.argv[2] || '{}'), MK = (process.argv[3] || 'jp,us,fut,fx').split(',');
const fxRaw = DD.clean(JSON.parse(fs.readFileSync(RD + fname(CFG.fx))));
function load(m, it) {
  const raw = DD.clean(JSON.parse(fs.readFileSync(RD + fname(it.s)))), n = raw.t.length, cur = it.cur || m.cur;
  const d = { s: it.s, t: raw.t, o: Float64Array.from(raw.o), h: Float64Array.from(raw.h), l: Float64Array.from(raw.l), c: Float64Array.from(raw.c), fxo: new Float64Array(n).fill(1), fxc: new Float64Array(n).fill(1), ppy: 252 };
  if (cur === 'USD') { let j = 0, last = fxRaw.c[0]; for (let i = 0; i < n; i++) { while (j < fxRaw.t.length && fxRaw.t[j] < d.t[i]) { last = fxRaw.c[j]; j++; } if (j < fxRaw.t.length && fxRaw.t[j] === d.t[i]) { d.fxo[i] = fxRaw.o[j]; d.fxc[i] = fxRaw.c[j]; } else d.fxo[i] = d.fxc[i] = last; } }
  DD.attachCtx(d, CTX, IDX[m.id], V.lagAll || m.id === 'jp' || m.id === 'fx');
  try { DD.attachHourly(d, JSON.parse(fs.readFileSync(RD + 'h1/' + fname(it.s)))); } catch (e) { d.hs = null; }
  return d;
}
// market filters: V.gates = {name: spec} are laid over the bots picked WITHOUT a filter; V.gsel = spec makes the selection itself run under the filter
const CTX = {}; for (const s of CFG.ctx || []) try { CTX[s] = DD.clean(JSON.parse(fs.readFileSync(RD + fname(s)))); } catch (e) {}
const IDX = { jp: '^N225', us: '^GSPC', fut: '^GSPC' };
const mkGate = (m, d, sp) => { const s2 = Object.assign({}, sp); if (s2.idx === 'auto') s2.idx = IDX[m.id]; return DD.gate(d, CTX, s2, (m.id === 'jp' || m.id === 'fx') && !(s2.idx === '^N225' && !s2.vix)); };
const idx = (tt, x) => { let lo = 0, hi = tt.length; while (lo < hi) { const m = (lo + hi) >> 1; if (tt[m] < x) lo = m + 1; else hi = m; } return lo; };
const rows = [];
for (const m of CFG.markets.filter(x => MK.includes(x.id))) {
  const ds = m.sym.map(it => load(m, it));
  for (const d of ds) for (const back of [0, 1, 2, 3]) {           // 4 end dates: today, 1, 2, 3 years ago; 8-year window, last 25% = test
    const lastD = d.t[d.t.length - 1], endD = lastD - back * 10000, b = idx(d.t, endD + 1), a = Math.max(260, idx(d.t, endD - (V.win || 8) * 10000));
    if (b - a < 1000) continue;
    const split = Math.floor(a + (b - a) * (V.split || 0.75));
    let sets = [{ d, a, split, b }];
    if (V.all) for (const o of ds) if (o !== d) { const a2 = Math.max(260, idx(o.t, d.t[a])), s2 = idx(o.t, d.t[split]), b2 = idx(o.t, endD + 1); if (b2 - s2 > 40 && s2 - a2 > 200) sets.push({ d: o, a: a2, split: s2, b: b2 }); }
    for (const seed of (V.seeds || [11, 22])) {
      const cfg = Object.assign({ cap: 100000, fee: m.fee, slip: m.slip, lev: m.short ? (m.id === 'fx' ? 5 : 3) : 1, lot: m.lot, short: m.short, seed: seed + back * 7, pop: 48, gens: 12, show: 10 }, V.cfg || {});
      if (V.fams) cfg.fams = E.EVOLVE.concat(V.fams);
      if (V.gsel) { d.gate = mkGate(m, d, V.gsel); cfg.gate = 1; } else { d.gate = null; }
      const res = E.evolve(sets, cfg, null);
      const bots = res.rows.filter(r => r.b.f !== 'hold' && r.b.f !== 'mky' && r.b.f !== 'ens'), hold = res.rows.find(r => r.b.f === 'hold');
      const top = bots.slice(0, V.top || 5);
      // ensemble: capital split equally over the top bots
      const eqs = top.map(r => E.run(d, r.b, split, b, cfg).r.eq), n = b - split, ens = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (const e of eqs) s += e[i]; ens[i] = s / eqs.length; }
      const EM = E.metrics({ eq: ens, rt: 0, wins: 0, fills: 0, inMkt: 0, bust: false }, cfg.cap, 252);
      const NB = { f: 'ens', p: { m: top.map(r => r.b) } }, net = E.run(d, NB, split, b, cfg).M;   // one account holding the average target
      const g = {};
      for (const k in V.gates || {}) { d.gate = mkGate(m, d, V.gates[k]); const c2 = Object.assign({}, cfg, { gate: 1 }); const a1 = E.run(d, bots[0].b, split, b, c2).M, an = E.run(d, NB, split, b, c2).M;
        let off = 0; for (let i = split; i < b; i++) if (d.gate[i] < 1) off++; g[k] = { s: a1.sharpe, c: a1.cagr, d: a1.dd, ns: an.sharpe, nc: an.cagr, nd: an.dd, off: off / (b - split) }; }
      d.gate = null;
      rows.push({ m: m.id, s: d.s, back, seed, net, g, f1: bots[0].b.f, t1: bots[0].test, t5: top.map(r => r.test), ens: EM, hold: hold.test, tr1: bots[0].train.sharpe });
    }
  }
}
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const agg = R => ({ n: R.length,
  t1sh: mean(R.map(r => r.t1.sharpe)), t1cagr: mean(R.map(r => r.t1.cagr)), t1dd: mean(R.map(r => r.t1.dd)),
  t5sh: mean(R.map(r => mean(r.t5.map(x => x.sharpe)))), t5cagr: mean(R.map(r => mean(r.t5.map(x => x.cagr)))),
  netsh: mean(R.map(r => r.net.sharpe)), netcagr: mean(R.map(r => r.net.cagr)), netdd: mean(R.map(r => r.net.dd)), netfills: mean(R.map(r => r.net.fills)), t1fills: mean(R.map(r => r.t1.fills)), beatN: mean(R.map(r => r.net.sharpe > r.hold.sharpe ? 1 : 0)),
  enssh: mean(R.map(r => r.ens.sharpe)), enscagr: mean(R.map(r => r.ens.cagr)), ensdd: mean(R.map(r => r.ens.dd)),
  holdsh: mean(R.map(r => r.hold.sharpe)), holdcagr: mean(R.map(r => r.hold.cagr)), holddd: mean(R.map(r => r.hold.dd)),
  beat1: mean(R.map(r => r.t1.sharpe > r.hold.sharpe ? 1 : 0)), beatE: mean(R.map(r => r.ens.sharpe > r.hold.sharpe ? 1 : 0)),
  pos1: mean(R.map(r => r.t1.ret > 0 ? 1 : 0)), posE: mean(R.map(r => r.ens.ret > 0 ? 1 : 0)), idle1: mean(R.map(r => r.t1.fills ? 0 : 1)), tr1: mean(R.map(r => r.tr1)) });
const out = { V, all: agg(rows) }; for (const k of MK) { const R = rows.filter(r => r.m === k); if (R.length) out[k] = agg(R); }
fs.writeFileSync(path.join(OUT, 'tl_exp_' + (V.name || 'x') + '.json'), JSON.stringify({ out, rows: rows.map(r => ({ m: r.m, s: r.s, back: r.back, seed: r.seed, t1: r.t1.sharpe, t5: mean(r.t5.map(x => x.sharpe)), g: r.g, f1: r.f1, ens: r.ens.sharpe, net: r.net.sharpe, cn: r.net.cagr, dn: r.net.dd, d1: r.t1.dd, c1: r.t1.cagr, c5: mean(r.t5.map(x => x.cagr)), ce: r.ens.cagr, h: r.hold.sharpe })) }));
const f = x => typeof x === 'number' ? +x.toFixed(3) : x;
for (const k in out) if (k !== 'V') console.log((V.name || 'x').padEnd(10), k.padEnd(4), Object.entries(out[k]).map(([a, b]) => a + ' ' + f(b)).join('  '));
