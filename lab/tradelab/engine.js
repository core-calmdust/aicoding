/* Trade Lab — engine: indicators, bot families, backtest, evolution (selection by training-period fitness).
   Loaded both as a page script (window.TLE) and as a Worker (the evolution runs off the main thread).
   Rules of the simulation (see claude/tradelab-spec.md):
   - A bot decides its target position at the close of day t using only data up to t; the order fills at the OPEN of day t+1.
   - Slippage is added to every fill (buy higher / sell lower), plus a commission on the traded value.
   - Money is yen. Prices in other currencies are converted with USD/JPY of that day (open for fills, close for valuation).
   - Japanese stocks trade in whole shares (1-share units, 100 on margin); everything else may hold fractions (US stocks on margin: whole shares).
   - Shorting and leverage only where the market allows (futures, FX, stock margin accounts with interest, margin calls and forced liquidation).
   - Equity at or below 0 = bust (the bot stops). */
(function (G) {
'use strict';

// ---------- helpers ----------
function rng(seed) { let a = seed >>> 0 || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const NaNs = n => new Float64Array(n).fill(NaN);

function sma(x, n) { const r = NaNs(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) r[i] = s / n; } return r; }
function ema(x, n) { const r = NaNs(x.length), k = 2 / (n + 1); let e = NaN; for (let i = 0; i < x.length; i++) { if (i === n - 1) { let s = 0; for (let j = 0; j < n; j++) s += x[j]; e = s / n; } else if (i >= n) e = x[i] * k + e * (1 - k); r[i] = e; } return r; }
function rsi(x, n) {
  const r = NaNs(x.length); let g = 0, l = 0;
  for (let i = 1; i < x.length; i++) {
    const d = x[i] - x[i - 1], up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return r;
}
function stdev(x, n) { const r = NaNs(x.length); let s = 0, q = 0; for (let i = 0; i < x.length; i++) { s += x[i]; q += x[i] * x[i]; if (i >= n) { s -= x[i - n]; q -= x[i - n] * x[i - n]; } if (i >= n - 1) { const m = s / n; r[i] = Math.sqrt(Math.max(0, q / n - m * m)); } } return r; }
// highest high / lowest low of the n days BEFORE day i (today excluded)
function hiPrev(h, n) { const r = NaNs(h.length); for (let i = n; i < h.length; i++) { let m = -Infinity; for (let j = i - n; j < i; j++) if (h[j] > m) m = h[j]; r[i] = m; } return r; }
function loPrev(l, n) { const r = NaNs(l.length); for (let i = n; i < l.length; i++) { let m = Infinity; for (let j = i - n; j < i; j++) if (l[j] < m) m = l[j]; r[i] = m; } return r; }
function logret(c) { const r = new Float64Array(c.length); for (let i = 1; i < c.length; i++) r[i] = Math.log(c[i] / c[i - 1]); return r; }

// indicator cache per data set (the evolution asks for the same SMA many times)
function cache(d) {
  if (d._k) return d._k;
  const m = new Map();
  d._k = (key, f) => { let v = m.get(key); if (!v) { v = f(); m.set(key, v); } return v; };
  return d._k;
}

// ---------- bot families ----------
// p: [name, min, max, step]. sig(d, P, short) → Float64Array of targets in [-1, 1] decided at each day's close (NaN/0 = flat).
const FAM = {
  sma: { p: [['f', 5, 60, 1], ['s', 20, 250, 5]], ok: P => P.f * 1.5 <= P.s, warm: P => P.s,
    sig(d, P, sh) { const K = cache(d), a = K('sma' + P.f, () => sma(d.c, P.f)), b = K('sma' + P.s, () => sma(d.c, P.s)), r = new Float64Array(d.c.length);
      for (let i = 0; i < r.length; i++) r[i] = isNaN(b[i]) ? 0 : a[i] > b[i] ? 1 : sh ? -1 : 0; return r; } },
  ema: { p: [['f', 5, 60, 1], ['s', 20, 250, 5]], ok: P => P.f * 1.5 <= P.s, warm: P => P.s * 2,
    sig(d, P, sh) { const K = cache(d), a = K('ema' + P.f, () => ema(d.c, P.f)), b = K('ema' + P.s, () => ema(d.c, P.s)), r = new Float64Array(d.c.length);
      for (let i = 0; i < r.length; i++) r[i] = isNaN(b[i]) ? 0 : a[i] > b[i] ? 1 : sh ? -1 : 0; return r; } },
  brk: { p: [['n', 10, 120, 1], ['x', 5, 60, 1]], ok: P => P.x < P.n, warm: P => P.n,   // Donchian breakout (turtle style)
    sig(d, P, sh) { const K = cache(d), H = K('hp' + P.n, () => hiPrev(d.h, P.n)), L = K('lp' + P.n, () => loPrev(d.l, P.n)),
        XH = K('hp' + P.x, () => hiPrev(d.h, P.x)), XL = K('lp' + P.x, () => loPrev(d.l, P.x)), r = new Float64Array(d.c.length); let pos = 0;
      for (let i = 0; i < r.length; i++) { const c = d.c[i]; if (isNaN(H[i])) { r[i] = 0; continue; }
        if (pos > 0 && c < XL[i]) pos = 0; else if (pos < 0 && c > XH[i]) pos = 0;
        if (c > H[i]) pos = 1; else if (sh && c < L[i]) pos = -1;
        r[i] = pos; } return r; } },
  rsi: { p: [['n', 2, 21, 1], ['lo', 10, 40, 1], ['hi', 55, 90, 1]], ok: () => true, warm: P => P.n * 3,   // RSI mean reversion
    sig(d, P, sh) { const K = cache(d), R = K('rsi' + P.n, () => rsi(d.c, P.n)), r = new Float64Array(d.c.length); let pos = 0;
      for (let i = 0; i < r.length; i++) { const v = R[i]; if (isNaN(v)) { r[i] = 0; continue; }
        if (pos > 0 && v > P.hi) pos = 0; else if (pos < 0 && v < P.lo) pos = 0;
        if (pos === 0) { if (v < P.lo) pos = 1; else if (sh && v > P.hi) pos = -1; }
        r[i] = pos; } return r; } },
  bb: { p: [['n', 10, 60, 1], ['k', 1.0, 3.0, 0.1]], ok: () => true, warm: P => P.n,   // Bollinger band reversion
    sig(d, P, sh) { const K = cache(d), M = K('sma' + P.n, () => sma(d.c, P.n)), S = K('sd' + P.n, () => stdev(d.c, P.n)), r = new Float64Array(d.c.length); let pos = 0;
      for (let i = 0; i < r.length; i++) { const c = d.c[i]; if (isNaN(M[i])) { r[i] = 0; continue; }
        if (pos > 0 && c > M[i]) pos = 0; else if (pos < 0 && c < M[i]) pos = 0;
        if (pos === 0) { if (c < M[i] - P.k * S[i]) pos = 1; else if (sh && c > M[i] + P.k * S[i]) pos = -1; }
        r[i] = pos; } return r; } },
  macd: { p: [['f', 6, 20, 1], ['s', 18, 50, 1], ['g', 5, 15, 1]], ok: P => P.f + 4 <= P.s, warm: P => P.s * 3,
    sig(d, P, sh) { const K = cache(d), A = K('ema' + P.f, () => ema(d.c, P.f)), B = K('ema' + P.s, () => ema(d.c, P.s)), n = d.c.length, m = new Float64Array(n);
      let st = -1; for (let i = 0; i < n; i++) { m[i] = isNaN(B[i]) ? 0 : A[i] - B[i]; if (st < 0 && !isNaN(B[i])) st = i; }
      const S = ema(st < 0 ? m : m.subarray(st), P.g), r = new Float64Array(n);
      for (let i = 0; i < n; i++) { const s = st < 0 ? NaN : S[i - st]; r[i] = i < st || isNaN(s) ? 0 : m[i] > s ? 1 : sh ? -1 : 0; } return r; } },
  mom: { p: [['n', 10, 250, 5], ['th', 0, 10, 0.5]], ok: () => true, warm: P => P.n,   // time-series momentum (rate of change over n days, in %)
    sig(d, P, sh) { const r = new Float64Array(d.c.length);
      for (let i = P.n; i < r.length; i++) { const roc = (d.c[i] / d.c[i - P.n] - 1) * 100; r[i] = roc > P.th ? 1 : sh && roc < -P.th ? -1 : 0; } return r; } },
  dip: { p: [['t', 100, 250, 10], ['in', 3, 30, 1], ['out', 50, 90, 1]], ok: () => true, warm: P => P.t,   // buy the dip in an uptrend (RSI(2) under a long SMA)
    sig(d, P, sh) { const K = cache(d), T = K('sma' + P.t, () => sma(d.c, P.t)), R = K('rsi2', () => rsi(d.c, 2)), r = new Float64Array(d.c.length); let pos = 0;
      for (let i = 0; i < r.length; i++) { const c = d.c[i]; if (isNaN(T[i]) || isNaN(R[i])) { r[i] = 0; continue; }
        if (pos > 0 && (R[i] > P.out || c < T[i] * 0.97)) pos = 0; else if (pos < 0 && (R[i] < 100 - P.out || c > T[i] * 1.03)) pos = 0;
        if (pos === 0) { if (c > T[i] && R[i] < P.in) pos = 1; else if (sh && c < T[i] && R[i] > 100 - P.in) pos = -1; }
        r[i] = pos; } return r; } },
  vol: { p: [['t', 50, 250, 10], ['tv', 10, 40, 1]], ok: () => true, warm: P => P.t,   // trend with volatility targeting (position shrinks when the market is wild)
    sig(d, P, sh) { const K = cache(d), T = K('sma' + P.t, () => sma(d.c, P.t)), V = K('rv20', () => stdev(logret(d.c), 20)), r = new Float64Array(d.c.length), ppy = d.ppy || 252;
      for (let i = 0; i < r.length; i++) { if (isNaN(T[i]) || !(V[i] > 0)) { r[i] = 0; continue; }
        const w = Math.min(1, (P.tv / 100) / (V[i] * Math.sqrt(ppy))), dir = d.c[i] > T[i] ? 1 : sh ? -1 : 0;
        r[i] = Math.round(dir * w * 10) / 10; } return r; } },
  // market-context families (need d.vix / d.ix: the VIX and the market's index aligned to the bars by data.js attachCtx; without them: flat)
  fear: { p: [['hi', 18, 45, 1], ['lo', 12, 28, 1]], ok: P => P.lo + 3 <= P.hi, warm: () => 0,   // buy the fear: in when the VIX jumps above hi, out when it has calmed down below lo
    sig(d, P) { const r = new Float64Array(d.c.length), V = d.vix; if (!V) return r; let pos = 0;
      for (let i = 0; i < r.length; i++) { const v = V[i]; if (v === v) { if (pos && v < P.lo) pos = 0; else if (!pos && v > P.hi) pos = 1; } r[i] = pos; } return r; } },
  rg: { p: [['n', 50, 250, 10], ['v', 15, 40, 1]], ok: () => true, warm: P => P.n,   // regime: long while the index is above its n-day average and the VIX is below v
    sig(d, P) { const r = new Float64Array(d.c.length), V = d.vix, X = d.ix; if (!V || !X) return r; const M = cache(d)('ixsma' + P.n, () => sma(X, P.n));
      for (let i = 0; i < r.length; i++) r[i] = X[i] > M[i] && V[i] < P.v ? 1 : 0; return r; } },
  mky: { p: [['p', 2, 20, 1], ['seed', 1, 99999, 1]], ok: () => true, warm: () => 0,   // "monkey": random entries — the control group (luck only)
    sig(d, P, sh) { const R = rng(P.seed * 7919 + d.c.length), r = new Float64Array(d.c.length); let pos = 0;
      for (let i = 0; i < r.length; i++) { if (R() < P.p / 100) pos = pos !== 0 ? 0 : sh && R() < .5 ? -1 : 1; r[i] = pos; } return r; } },
  hold: { p: [], ok: () => true, warm: () => 0, sig(d) { return new Float64Array(d.c.length).fill(1); } },   // buy & hold (benchmark, not evolved)
};
// fear / rg read the market context (VIX, index). Added to the pool where the walk-forward measurement showed a gain (stocks, futures); see claude/tradelab-spec.md
const CTXFAM = ['fear', 'rg'];
const EVOLVE = ['sma', 'ema', 'brk', 'rsi', 'bb', 'macd', 'mom', 'dip', 'vol', 'mky'];
const LABEL = { sma: 'SMA', ema: 'EMA', brk: 'BRK', rsi: 'RSI', bb: 'BB', macd: 'MACD', mom: 'MOM', dip: 'DIP', vol: 'VOL', mky: 'MKY', hold: 'B&H', ens: 'ENS', fear: 'FEAR', rg: 'RG' };
const exitName = P => (P.sl ? ` SL${P.sl}%` : '') + (P.tp ? ` TP${P.tp}%` : '');
function botName(b) {
  const P = b.p;
  switch (b.f) {
    case 'sma': case 'ema': return `${LABEL[b.f]} ${P.f}×${P.s}` + exitName(P);
    case 'brk': return `BRK ${P.n}/${P.x}` + exitName(P);
    case 'rsi': return `RSI${P.n} ${P.lo}/${P.hi}` + exitName(P);
    case 'bb': return `BB ${P.n} ±${P.k.toFixed(1)}σ` + exitName(P);
    case 'macd': return `MACD ${P.f}/${P.s}/${P.g}` + exitName(P);
    case 'mom': return `MOM ${P.n}d >${P.th}%` + exitName(P);
    case 'dip': return `DIP ${P.t} <${P.in}/${P.out}` + exitName(P);
    case 'vol': return `VOL ${P.t} ${P.tv}%` + exitName(P);
    case 'fear': return `FEAR ${P.hi}/${P.lo}` + exitName(P);
    case 'rg': return `RG ${P.n} <${P.v}` + exitName(P);
    case 'mky': return `MKY #${P.seed}`;
    case 'ens': return `ENS ×${P.m.length}`;
    default: return 'B&H';
  }
}

// ---------- backtest ----------
// d: {t,o,h,l,c,fxo,fxc,ppy}; s: signals; run days a..b-1 (b exclusive) starting with cfg.cap yen in cash.
// cfg: {cap, fee, slip, lev, lot (share unit; 0 = fractions), short, margin}
// cfg.margin (stock margin trading 信用取引, null = cash account): {init, maint, buy, borrow, days, call, fill, lc, min, lot}
//   init  initial margin rate (JP 0.30 → up to 3.3×), maint  maintenance rate: below it at a close = margin call (追証)
//   buy / borrow  yearly interest on the entry value of a long (買方金利) / short (貸株料), charged per calendar day
//   days  the position must be closed within this many calendar days (制度信用 6 months; 0 = no limit)
//   call  a margin call not cured (no deposits here) is liquidated `call` bars later, at that bar's open ('o') or close ('c') (fill)
//   lc  intraday loss cut: all positions closed when the rate falls under lc during the day (0 = none)
//   min  minimum deposit: no new positions while the collateral is below it; lot  trading unit for margin positions
// cfg.mm (futures / FX, leverage without a stock margin account): forced close during the day when the equity falls under
//   mm x the position's value (FX: 4% required margin x 50% loss-cut level = 0.02; 0 = when the equity reaches zero).
// Collateral follows the Japanese rule: cash + unrealized LOSS (gains do not count), rate = collateral / entry value of the position.
const DAY = t => Date.UTC(Math.floor(t / 10000), Math.floor(t / 100) % 100 - 1, t % 100) / 864e5;
// The day's path for resting orders: hourly bars when d.hs (intraday index) has them for day t, else the daily bar.
// Each bar gives points: its open (a gap: orders fill AT this price), then the extreme against the position, the extreme
// for it, and the close (inside a bar the order is unknown, so the bad side is assumed to come first).
function sim(d, s, a, b, cfg, keepTrades, ex) {
  const n = b - a, eq = new Float64Array(n), lev = cfg.lev || 1, mg = cfg.margin || null, sh = !!cfg.short;
  const lot = mg ? mg.lot || 0 : cfg.lot === true ? 1 : cfg.lot || 0, fee = cfg.fee, slip = cfg.slip;
  let cash = cfg.cap, q = 0, last = 0, fills = 0, rt = 0, wins = 0, entryEq = 0, inMkt = 0, bust = false;
  let avg = 0, avgL = 0, since = 0, call = -1, cost = 0, calls = 0, forced = 0, expired = 0;
  const sl = ex && ex.sl ? ex.sl / 100 : 0, tp = ex && ex.tp ? ex.tp / 100 : 0, lc = mg && mg.lc || 0;
  const mm = !mg && lev > 1 ? cfg.mm || 0 : -1;   // -1: no intraday equity check (unleveraged, or a stock margin account with its own rules)
  let intra = 0, entered = -1, stops = 0, takes = 0;
  const trades = keepTrades ? [] : null;
  // market view (the daily market report, paper trading only): d.gate[t] scales the long targets decided at the close of day t, d.gateS[t] the short ones.
  // Not used by the selection: fixed market filters (index under its 200-day average, VIX above 25/30) made the picked bots worse on unseen data.
  const G = cfg.gate && d.gate ? d.gate : null, GS = cfg.gate && d.gateS ? d.gateS : null;
  const coll = p => { const u = q * (p - avg); return cash + q * p - (u > 0 ? u : 0); };   // collateral at price p (yen)
  const rate = p => q ? coll(p) / (Math.abs(q) * avg) : Infinity;
  // move to `want` shares at yen price p (slippage and commission included); kind marks forced trades
  const fill = (t, want, p, kind, fx, limit) => {
    const dq = want - q; if (!dq) return;
    const px = limit ? p : p * (1 + (dq > 0 ? slip : -slip)), was = q;   // a limit order fills at its price
    cash -= dq * px + Math.abs(dq) * px * fee; q = want; fills++;
    const pl = px / (fx || d.fxo[t]);   // the same price in the asset's own currency
    if (!was || Math.sign(was) !== Math.sign(q)) { avg = px; avgL = pl; since = DAY(d.t[t]); }
    else if (Math.abs(q) > Math.abs(was)) { avg = (avg * Math.abs(was) + px * Math.abs(dq)) / Math.abs(q); avgL = (avgL * Math.abs(was) + pl * Math.abs(dq)) / Math.abs(q); }
    if (!q) { avg = 0; avgL = 0; call = -1; }
    if (keepTrades) trades.push({ i: t, q: dq, px: px / (fx || d.fxo[t]), pos: q, k: kind || '' });
    if (was === 0 && q !== 0) entryEq = cash + q * p;
    else if (was !== 0 && (q === 0 || Math.sign(q) !== Math.sign(was))) { rt++; const e = cash + q * p; if (e > entryEq) wins++; entryEq = e; }
  };
  for (let t = a; t < b; t++) {
    let tgt = t > 0 ? s[t - 1] : 0; if (!sh && tgt < 0) tgt = 0; if (tgt !== tgt) tgt = 0;
    if (t > 0) { if (G && tgt > 0) tgt *= G[t - 1]; else if (GS && tgt < 0) tgt *= GS[t - 1]; }
    const po = d.o[t] * d.fxo[t], pc = d.c[t] * d.fxc[t];
    if (mg && q && !bust) {
      if (t > a) { const c = Math.abs(q) * avg * (q > 0 ? mg.buy : mg.borrow) * (DAY(d.t[t]) - DAY(d.t[t - 1])) / 365; cash -= c; cost += c; }   // interest / stock loan fee
      if (call >= 0 && t >= call && mg.fill !== 'c') { fill(t, 0, po, 'call'); forced++; last = tgt; }            // margin call not met: liquidated at the open
      else if (mg.days && DAY(d.t[t]) - since >= mg.days) { fill(t, 0, po, 'exp'); expired++; last = 0; }   // due date (期日): closed; the bot may enter again
    }
    if (!bust && (Math.abs(tgt - last) > 0.15 || (tgt === 0) !== (last === 0) || tgt * last < 0)) {   // small changes of a sized position (VOL) are not traded
      const eo = cash + q * po;
      if (eo > 0) {
        let want = tgt * lev * eo / po;
        if (mg) {   // margin limits: initial margin on the new value, no new positions under the minimum deposit
          const C = coll(po), maxQ = Math.max(0, C / mg.init / po);
          if (Math.abs(want) > Math.abs(q) || Math.sign(want) !== Math.sign(q)) {
            if (C < (mg.min || 0)) want = Math.sign(want) === Math.sign(q) ? q : 0;
            else if (Math.abs(want) > maxQ) want = Math.sign(want) * maxQ;
          }
        }
        if (lot) want = Math.trunc(want / lot) * lot;
        const q0 = q; fill(t, want, po); if (q !== q0) entered = t;
        if (mg && q && call >= 0 && rate(po) >= mg.maint) call = -1;   // the bot itself cut the position enough
        if (!(lot && want === 0 && tgt !== 0)) last = tgt;   // could not afford one unit: try again on the next day
      }
    }
    if (q && !bust && (sl || tp || lc || mm >= 0)) {   // resting orders during the day: stop-loss, take-profit, the broker's loss cut
      const fx = d.fxc[t], L = q > 0, from = d.hs ? d.hs[t] : 0, to = d.hs ? d.hs[t + 1] : 0, hr = to > from;
      // stop and limit prices are set in the asset's own currency (as the real orders are), then compared in yen at today's rate
      const stopY = sl ? avgL * (L ? 1 - sl : 1 + sl) * fx : NaN, tpY = tp ? avgL * (L ? 1 + tp : 1 - tp) * fx : NaN;
      const lcY = lc ? (lc * Math.abs(q) * avg - cash) / q   // price (yen) where the margin rate touches lc
        : mm >= 0 ? (L ? -cash / (q * (1 - mm)) : cash / (-q * (1 + mm))) : NaN;   // … or where the equity touches mm x position value
      if (hr) intra++;
      const nb = hr ? to - from : 1;
      out: for (let k = 0; k < nb; k++) {
        const o = hr ? d.ho[from + k] : d.o[t], h = hr ? d.hh[from + k] : d.h[t], l = hr ? d.hl[from + k] : d.l[t], c = hr ? d.hc[from + k] : d.c[t];
        const pts = [o, L ? l : h, L ? h : l, c];
        for (let j = 0; j < 4; j++) {
          if (j === 0 && k === 0 && entered === t) continue;   // entered at this open: the open is already used
          const y = pts[j] * fx, gap = j === 0;
          const bad = v => L ? y <= v : y >= v, good = v => L ? y >= v : y <= v;
          if ((lc || mm >= 0) && bad(lcY)) { fill(t, 0, gap ? y : lcY, 'lc', fx); forced++; last = tgt; break out; }
          if (sl && bad(stopY)) { fill(t, 0, gap ? y : stopY, 'sl', fx); stops++; last = tgt; break out; }
          if (tp && good(tpY)) { fill(t, 0, gap ? y : tpY, 'tp', fx, true); takes++; last = tgt; break out; }
        }
      }
    }
    if (mg && q && !bust && call >= 0 && t >= call && mg.fill === 'c') { fill(t, 0, pc, 'call', d.fxc[t]); forced++; last = tgt; }   // liquidated at the close
    let e = cash + q * pc;
    if (mg && q && !bust && call < 0 && rate(pc) < mg.maint) { call = t + mg.call; calls++; }   // margin call (追証)
    if (e <= 0 && !bust) { bust = true; e = 0; cash = 0; q = 0; }
    if (bust) e = 0;
    if (q !== 0) inMkt++;
    eq[t - a] = e;
  }
  if (q !== 0 && n) { rt++; if (eq[n - 1] > entryEq) wins++; }   // open position at the end counts as a round trip
  return { eq, fills, rt, wins, inMkt, bust, trades, q, cash, avg, avgL, last, cost, calls, forced, expired, intra, stops, takes };
}
function metrics(r, cap, ppy) {
  const eq = r.eq, n = eq.length; if (!n) return { ret: 0, cagr: 0, dd: 0, sharpe: 0, rt: 0, win: 0, fills: 0, expo: 0, bust: false, final: cap, cost: 0, calls: 0, forced: 0, expired: 0 };
  let m = 0, m2 = 0, peak = cap, dd = 0, prev = cap;
  for (let i = 0; i < n; i++) { const x = prev > 0 ? eq[i] / prev - 1 : 0; m += x; m2 += x * x; prev = eq[i]; if (eq[i] > peak) peak = eq[i]; const k = peak > 0 ? 1 - eq[i] / peak : 1; if (k > dd) dd = k; }
  m /= n; const sd = Math.sqrt(Math.max(0, m2 / n - m * m));
  const final = eq[n - 1], yrs = n / ppy;
  return { ret: final / cap - 1, cagr: final > 0 ? Math.pow(final / cap, 1 / Math.max(yrs, 1 / ppy)) - 1 : -1, dd, sharpe: sd > 0 ? m / sd * Math.sqrt(ppy) : 0,
    rt: r.rt, win: r.rt ? r.wins / r.rt : 0, fills: r.fills, expo: r.inMkt / n, bust: r.bust, final, cost: r.cost || 0, calls: r.calls || 0, forced: r.forced || 0, expired: r.expired || 0, intra: r.intra || 0, stops: r.stops || 0, takes: r.takes || 0 };
}
// fitness for selection (training period only): risk-adjusted return, punished for deep drawdowns and for (almost) never trading
// target mode (cfg.target = yearly return to beat, e.g. 0.2): falling short of it costs 3 points per 100% of shortfall,
// so the evolution looks for bots above the target while still preferring smooth ones among them
// style 'growth': yearly return counts instead of the Sharpe ratio (5 x CAGR - 1.2 x drawdown). Measured on 27 stocks/futures/FX x 4 end
// dates x 3 seeds (walk-forward, see claude/tradelab-spec.md): for cash stock accounts the bots it picks did clearly better on unseen
// data (Sharpe 0.18 -> 0.59 JP, 0.73 -> 0.90 US), at the price of deeper drawdowns; with leverage it only deepened the drawdowns.
function fitness(M, target, style) {
  let f = style === 'growth' ? 5 * M.cagr - 1.2 * M.dd : M.sharpe - 1.2 * M.dd;
  if (M.rt < 3) f -= 0.6; if (M.bust) f -= 5; if (target && M.cagr < target) f -= 0.5 + 3 * (target - M.cagr); return f;
}

// 'ens' (ensemble 分散運用): ONE account that holds the average of its member bots' targets - 10 members, 6 of them long = 60% invested.
// The members' own exit orders are not used (the account holds one net position). p: {m: [bots]}. Measured (walk-forward, claude/tradelab-spec.md): against the single best bot the
// drawdown gets shallower (stocks 27% -> 22%), the yearly return lower (18.6% -> 15.5%), the Sharpe ratio stays the same.
function signals(d, b, short) {
  if (b.f === 'ens') return cache(d)('E' + JSON.stringify(b.p.m) + (short ? 's' : ''), () => { const n = d.c.length, r = new Float64Array(n), M = b.p.m;
    for (const x of M) { const s = signals(d, x, short); for (let i = 0; i < n; i++) { const v = s[i]; if (v === v) r[i] += v; } }
    for (let i = 0; i < n; i++) r[i] = Math.round(r[i] / M.length * 1000) / 1000; return r; });
  const P = Object.assign({}, b.p); delete P.sl; delete P.tp;   // exits do not change the signal
  const key = 'S' + b.f + JSON.stringify(P) + (short ? 's' : ''); return cache(d)(key, () => FAM[b.f].sig(d, P, short)); }

// ---------- evolution ----------
function snap(v, lo, hi, st) { v = Math.round((Math.min(hi, Math.max(lo, v)) - lo) / st) * st + lo; return +v.toFixed(4); }
// exit orders every evolved bot may carry (0 = none): a stop-loss (逆指値) and a take-profit limit, in % from the entry price.
// They rest in the market and fill during the day (hourly path), unlike the bot's own decisions that wait for the close.
const EXIT = [['sl', 1, 15, 0.5], ['tp', 2, 40, 1]];
const hasExit = f => f !== 'mky' && f !== 'hold';
// Off unless cfg.exits: in the same walk-forward measurement, letting the evolution tune these two extra numbers made the
// selected bots worse on unseen data (stop-losses most of all), so they are an option, not the default.
let EXITS = false;
function randExit(p, R) { for (const [nm, lo, hi, st] of EXIT) p[nm] = !EXITS || R() < .5 ? 0 : snap(lo + R() * (hi - lo), lo, hi, st); return p; }
function randBot(f, R) {
  const F = FAM[f];
  for (let k = 0; k < 50; k++) { const p = {}; for (const [nm, lo, hi, st] of F.p) p[nm] = snap(lo + R() * (hi - lo), lo, hi, st); if (F.ok(p)) return { f, p: hasExit(f) ? randExit(p, R) : p }; }
  const p = {}; for (const [nm, lo, hi] of F.p) p[nm] = lo; return { f, p: hasExit(f) ? randExit(p, R) : p };
}
function mutate(b, R, amt) {
  const F = FAM[b.f];
  for (let k = 0; k < 50; k++) {
    const p = Object.assign({}, b.p);
    for (const [nm, lo, hi, st] of F.p) if (R() < .7 || F.p.length === 1) { const g = (R() + R() + R() - 1.5) * 1.15; p[nm] = snap(p[nm] + g * (hi - lo) * amt, lo, hi, st); }
    if (b.f === 'mky') p.seed = 1 + Math.floor(R() * 99999);
    if (hasExit(b.f) && EXITS) for (const [nm, lo, hi, st] of EXIT) if (R() < .3) {   // switch an exit on/off now and then, or move it
      if (!p[nm] || R() < .15) p[nm] = p[nm] ? 0 : snap(lo + R() * (hi - lo), lo, hi, st);
      else p[nm] = snap(p[nm] + (R() + R() + R() - 1.5) * 1.15 * (hi - lo) * amt, lo, hi, st);
    }
    if (F.ok(p) && JSON.stringify(p) !== JSON.stringify(b.p)) return { f: b.f, p };
  }
  return randBot(b.f, R);
}
const key = b => b.f + JSON.stringify(b.p);

// sets: [{d, a, split, b}] — a..split = training, split..b = validation, on each symbol (the first is the chosen symbol)
function evaluate(sets, b, cfg, part) {
  let fs = 0; const per = [];
  for (const S of sets) {
    const sig = signals(S.d, b, cfg.short), lo = part === 'test' ? S.split : S.a, hi = part === 'test' ? S.b : S.split;
    const M = metrics(sim(S.d, sig, lo, hi, b.f === 'hold' ? noGate(cfg) : cfg, false, b.p), cfg.cap, S.d.ppy || 252); per.push(M); fs += fitness(M, cfg.target, cfg.style);
  }
  return { fit: fs / sets.length, M: per[0], per };
}
const noGate = cfg => cfg.gate ? Object.assign({}, cfg, { gate: 0 }) : cfg;   // buy & hold stays the plain benchmark
function avgM(per) { const o = {}; for (const k of ['ret', 'dd', 'sharpe', 'rt', 'win', 'cagr', 'cost', 'calls', 'forced']) o[k] = per.reduce((s, m) => s + m[k], 0) / per.length; return o; }

function evolve(sets, cfg, onProg) {
  EXITS = !!cfg.exits;
  const R = rng(cfg.seed), N = cfg.pop, gens = cfg.gens, fams = cfg.fams || EVOLVE;
  // monkeys (random bots) are the control group: a few fresh ones every generation; they never survive or have children,
  // so the line "how far can pure luck get?" stays visible without letting lottery tickets take over the population
  const breed = fams.filter(f => f !== 'mky'), nMky = fams.includes('mky') ? Math.max(2, Math.round(N * .08)) : 0;
  const monkeys = () => { const a = []; for (let i = 0; i < nMky; i++) a.push(randBot('mky', R)); return a; };
  let pop = []; for (let i = 0; i < N - nMky; i++) pop.push(randBot(breed[i % breed.length], R)); pop.push(...monkeys());
  const hist = [], seen = new Map();
  const score = b => { const k = key(b); let s = seen.get(k); if (!s) { s = evaluate(sets, b, cfg, 'train'); seen.set(k, s); } return s; };
  let ranked = null;
  for (let g = 0; g < gens; g++) {
    ranked = pop.map(b => ({ b, s: score(b) })).sort((x, y) => y.s.fit - x.s.fit);
    const best = ranked.find(x => x.b.f !== 'mky') || ranked[0], tb = evaluate(sets, best.b, cfg, 'test');
    const fitArr = ranked.map(x => x.s.fit);
    hist.push({ g, best: best.s.fit, med: fitArr[fitArr.length >> 1], tTrain: best.s.M.sharpe, tTest: tb.M.sharpe, rTrain: best.s.M.ret, rTest: tb.M.ret, name: botName(best.b),
      fams: fams.reduce((o, f) => (o[f] = pop.filter(b => b.f === f).length, o), {}) });
    if (onProg) onProg(g + 1, gens, hist[g]);
    if (g === gens - 1) break;
    // selection: the top quarter survives; children are mutations of survivors (stronger parents get more children); a few brand-new bots each generation
    const elite = ranked.filter(x => x.b.f !== 'mky'), M = N - nMky;
    const keep = Math.max(2, Math.round(M * .25)), next = [], have = new Set();
    // niche cap: one family may hold at most a third of the survivors, so several kinds of bots keep competing
    const cap = Math.max(2, Math.ceil(keep / 3)), per = {}, par = [];
    for (const x of elite) { if (par.length >= keep) break; if ((per[x.b.f] = (per[x.b.f] || 0) + 1) > cap) continue; par.push(x); next.push(x.b); have.add(key(x.b)); }
    const fresh = Math.round(M * .12), amt = 0.22 * (1 - g / gens) + 0.05;
    let guard = 0;
    while (next.length < M - fresh && guard++ < N * 20) {
      const pi = Math.floor(Math.pow(R(), 1.6) * par.length), c = mutate(par[pi].b, R, amt);
      if (!have.has(key(c))) { have.add(key(c)); next.push(c); }
    }
    while (next.length < M && guard++ < N * 60) { const c = randBot(breed[Math.floor(R() * breed.length)], R); if (!have.has(key(c))) { have.add(key(c)); next.push(c); } }
    pop = next.concat(monkeys());
  }
  // final report: top of the last generation (one per distinct bot), the best monkey and buy & hold, each on training AND validation
  const out = [], cnt = {};
  let top = ranked.filter(x => x.b.f !== 'mky' && (cnt[x.b.f] = (cnt[x.b.f] || 0) + 1) <= 3).slice(0, cfg.show || 12), reached = 0;
  if (cfg.target) {   // every bot tried in any generation that beat the target in training (average over the symbols), best first
    const fromKey = k => { const i = k.indexOf('{'); return { f: k.slice(0, i), p: JSON.parse(k.slice(i)) }; }, c2 = {};
    const hit = [...seen.entries()].filter(([k, v]) => !k.startsWith('mky') && avgM(v.per).cagr >= cfg.target).sort((x, y) => y[1].fit - x[1].fit);
    reached = hit.length;
    if (hit.length) top = hit.filter(([k]) => { const f = fromKey(k).f; return (c2[f] = (c2[f] || 0) + 1) <= 4; }).slice(0, 20).map(([k, v]) => ({ b: fromKey(k), s: v }));
  }
  const bestMonkey = [...seen.entries()].filter(([k]) => k.startsWith('mky')).sort((x, y) => y[1].fit - x[1].fit)[0];
  const list = top.map(x => x.b);
  if (bestMonkey && !list.some(b => key(b) === bestMonkey[0])) list.push(JSON.parse('{"f":"mky","p":' + bestMonkey[0].slice(3) + '}'));
  list.push({ f: 'hold', p: {} });
  if (cfg.ens > 1 && top.length > 1) list.unshift({ f: 'ens', p: { m: top.slice(0, cfg.ens).map(x => x.b) } });
  for (const b of list) {
    const tr = evaluate(sets, b, cfg, 'train'), te = evaluate(sets, b, cfg, 'test');
    out.push({ b, name: botName(b), fit: tr.fit, train: tr.M, test: te.M, trainAll: avgM(tr.per), testAll: avgM(te.per), testFit: te.fit });
  }
  return { rows: out, hist, tested: seen.size, reached };
}

// one bot over a span, with its equity and trades (for charts)
function run(d, b, a, bEnd, cfg) { const r = sim(d, signals(d, b, cfg.short), a, bEnd, b.f === 'hold' ? noGate(cfg) : cfg, true, b.p); return { r, M: metrics(r, cfg.cap, d.ppy || 252) }; }

const API = { FAM, EVOLVE, CTXFAM, LABEL, botName, sim, metrics, fitness, evolve, run, signals, key, rng };
G.TLE = API;

// ---------- worker side ----------
if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof importScripts === 'function') {
  self.onmessage = e => {
    const m = e.data;
    if (m.cmd === 'evolve') {
      const sets = m.sets.map(S => ({ d: S.d, a: S.a, split: S.split, b: S.b }));
      try {
        const res = evolve(sets, m.cfg, (g, n, h) => self.postMessage({ type: 'prog', g, n, h }));
        self.postMessage({ type: 'done', res, job: m.job });
      } catch (err) { self.postMessage({ type: 'err', msg: String(err && err.stack || err), job: m.job }); }
    }
  };
}
})(typeof window !== 'undefined' ? window : self);
