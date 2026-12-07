/* Trade Lab — market data.
   - Stocks / futures / FX: daily bars that GitHub Actions (.github/workflows/trade-data.yml) fetches every weekday into the
     trade-data branch; read from raw.githubusercontent.com (CORS open). ?data=<url/> overrides the folder (local tests).
   - Crypto: Binance public API, straight from the browser (live; the last bar is today's, still moving).
   - Everything is valued in yen: USD prices are converted with USD/JPY of the same day (forward-filled over weekends/holidays). */
(function () {
'use strict';
const q = new URLSearchParams(location.search);
const REP = q.get('report') || 'https://raw.githubusercontent.com/core-calmdust/aicoding/trade-report/reports.json';
const RAW = q.get('data') || 'https://raw.githubusercontent.com/core-calmdust/aicoding/trade-data/';
const BINANCE = 'https://data-api.binance.vision/api/v3/klines';
const fname = s => s.replace(/[^A-Za-z0-9.]/g, '_') + '.json';
const mem = new Map();
let CFG = null;

async function config() { if (!CFG) CFG = await (await fetch('symbols.json?v=4')).json(); return CFG; }
const ymd = ms => { const d = new Date(ms); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };

async function yahoo(s, fresh) {
  const k = 'y:' + s; if (!fresh && mem.has(k)) return mem.get(k);
  const p = fetch(RAW + fname(s) + (fresh ? '?t=' + Date.now() : ''), { cache: fresh ? 'no-store' : 'default' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + s); return r.json(); });
  mem.set(k, p); p.catch(() => mem.delete(k)); return p;
}
async function binance(s, fresh) {
  const k = 'b:' + s; if (!fresh && mem.has(k)) return mem.get(k);
  const p = (async () => {
    const out = { s, t: [], o: [], h: [], l: [], c: [], live: true };
    let start = Date.UTC(2017, 0, 1);
    for (let guard = 0; guard < 12; guard++) {
      const r = await fetch(`${BINANCE}?symbol=${s}&interval=1d&limit=1000&startTime=${start}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + s);
      const a = await r.json(); if (!a.length) break;
      for (const k of a) { out.t.push(ymd(k[0])); out.o.push(+k[1]); out.h.push(+k[2]); out.l.push(+k[3]); out.c.push(+k[4]); }
      if (a.length < 1000) break;
      start = a[a.length - 1][0] + 86400000;
    }
    out.upd = new Date().toISOString();
    return out;
  })();
  mem.set(k, p); p.catch(() => mem.delete(k)); return p;
}
// refresh only the last bars of a crypto series (live paper trading)
async function binanceTail(d) {
  const r = await fetch(`${BINANCE}?symbol=${d.s}&interval=1d&limit=3`, { cache: 'no-store' }); if (!r.ok) return false;
  const a = await r.json();
  for (const k of a) {
    const t = ymd(k[0]); let i = d.t.lastIndexOf(t);
    if (i < 0) { if (t < d.t[d.t.length - 1]) continue; d.t.push(t); d.o.push(+k[1]); d.h.push(+k[2]); d.l.push(+k[3]); d.c.push(+k[4]); }
    else { d.o[i] = +k[1]; d.h[i] = +k[2]; d.l[i] = +k[3]; d.c[i] = +k[4]; }
  }
  d.upd = new Date().toISOString();
  return true;
}
// Market filter (a "gate" for long positions) from the context series (symbols.json ctx: index, VIX). Returns one factor per day of d:
// 1 = trade as usual, 0 (or spec.half: 0.5) = risk-off. spec: {idx: context symbol whose close must be above its n-day average, n,
// vix: level above which it is risk-off}. lag: use only context days BEFORE the bar's date (a Tokyo close cannot know the same date's US close).
function gate(d, C, spec, lag) {
  const n = d.t.length, g = new Float64Array(n).fill(1), off = spec.half ? 0.5 : 0;
  const map = (S, f) => { let j = -1; for (let i = 0; i < n; i++) { while (j + 1 < S.t.length && (lag ? S.t[j + 1] < d.t[i] : S.t[j + 1] <= d.t[i])) j++; if (j >= 0 && f(j)) g[i] = off; } };
  if (spec.idx && C[spec.idx]) { const S = C[spec.idx], N = spec.n || 200, m = new Float64Array(S.t.length); let s = 0;
    for (let i = 0; i < S.t.length; i++) { s += S.c[i]; if (i >= N) s -= S.c[i - N]; m[i] = i >= N - 1 ? s / N : NaN; }
    map(S, j => S.c[j] < m[j]); }
  if (spec.vix && C['^VIX']) { const S = C['^VIX']; map(S, j => S.c[j] > spec.vix); }
  return g;
}
// context for the market-context bot families: d.vix (VIX close) and d.ix (the market's index close) on the bars of d (forward-filled)
function attachCtx(d, C, ixSym, lag) {
  const al = S => { if (!S) return null; const n = d.t.length, r = new Float64Array(n).fill(NaN); let j = -1;
    for (let i = 0; i < n; i++) { while (j + 1 < S.t.length && (lag ? S.t[j + 1] < d.t[i] : S.t[j + 1] <= d.t[i])) j++; if (j >= 0) r[i] = S.c[j]; } return r; };
  d.vix = al(C['^VIX']); d.ix = al(C[ixSym]); return d;
}
// Daily market reports (branch trade-report, written every weekday morning JST): [{d: YYYYMMDD, at, v: {jp, us, fut, fx, crypto: -1|0|1}, ja, en}].
// Paper trading compares each bot with and without them. The rule is fixed in advance: bearish (-1) halves the long targets, bullish (+1) halves
// the short targets, from the report's date on, for at most 5 calendar days (an old report says nothing).
async function reports(fresh) {
  const k = 'rep'; if (!fresh && mem.has(k)) return mem.get(k);
  const p = fetch(REP + (fresh ? '?t=' + Date.now() : ''), { cache: fresh ? 'no-store' : 'default' }).then(r => r.ok ? r.json() : []).catch(() => []);
  mem.set(k, p); return p;
}
function reportGate(d, market, R) {
  const n = d.t.length; d.gate = new Float64Array(n).fill(1); d.gateS = new Float64Array(n).fill(1); d.repFrom = 0;
  const A = (R || []).filter(r => r && r.v && r.v[market] !== undefined).sort((x, y) => x.d - y.d); if (!A.length) return d;
  const day = t => Date.UTC(Math.floor(t / 10000), Math.floor(t / 100) % 100 - 1, t % 100) / 864e5;
  let j = -1; d.repFrom = A[0].d;
  for (let i = 0; i < n; i++) { while (j + 1 < A.length && A[j + 1].d <= d.t[i]) j++; if (j < 0 || day(d.t[i]) - day(A[j].d) > 5) continue;
    const v = A[j].v[market]; if (v < 0) d.gate[i] = 0.5; else if (v > 0) d.gateS[i] = 0.5; }
  return d;
}
// Yahoo's daily history sometimes holds bars in the wrong unit (a few days ×10 or ÷10, e.g. ETFs around a split) or an old
// fragment before a long gap. Such a bar would look like a +900% day to the bots, so: walk back from today, undo jumps that are
// a clean power of ten (whole bars, and single fields inside a bar), and drop everything before a gap of 60+ days.
function clean(raw) {
  const n = raw.t.length; if (n < 2) return raw;
  const F = ['o', 'h', 'l', 'c'], o = Object.assign({}, raw), D = t => Date.UTC(Math.floor(t / 10000), Math.floor(t / 100) % 100 - 1, t % 100) / 864e5;
  for (const k of F) o[k] = raw[k].slice();
  const p10 = r => { if (!(r > 0)) return 0; const L = Math.log10(r), e = Math.round(L); return e && Math.abs(L - e) < 0.12 ? e : 0; };
  let sc = 1, cut = 0, fixed = 0;
  for (let i = n - 1; i >= 0; i--) {
    for (const k of F) o[k][i] = raw[k][i] * sc;
    for (const k of ['o', 'h', 'l']) { const e = p10(o[k][i] / o.c[i]); if (e) { o[k][i] /= 10 ** e; fixed++; } }
    o.h[i] = Math.max(o.h[i], o.o[i], o.c[i]); o.l[i] = Math.min(o.l[i], o.o[i], o.c[i]);
    if (i && D(raw.t[i]) - D(raw.t[i - 1]) > 60) { cut = i; break; }
    if (i) { const e = p10(raw.c[i - 1] * sc / o.o[i]); if (e) { sc /= 10 ** e; fixed++; } }
  }
  if (!cut && !fixed) return raw;
  for (const k of ['t', ...F]) o[k] = (k === 't' ? raw.t : o[k]).slice(cut);
  return o;
}
// align USD/JPY to the asset's days
function withFx(raw, fx) {
  const n = raw.t.length, fxo = new Float64Array(n), fxc = new Float64Array(n);
  if (!fx) { fxo.fill(1); fxc.fill(1); return { fxo, fxc }; }
  let j = 0, last = fx.c[0];
  for (let i = 0; i < n; i++) {
    const t = raw.t[i];
    while (j < fx.t.length && fx.t[j] < t) { last = fx.c[j]; j++; }
    if (j < fx.t.length && fx.t[j] === t) { fxo[i] = fx.o[j]; fxc[i] = fx.c[j]; }
    else { fxo[i] = last; fxc[i] = last; }   // no FX quote that day (weekend / holiday): last known rate
  }
  return { fxo, fxc };
}
// one symbol, ready for the engine: {s, t, o, h, l, c (Float64Array), fxo, fxc, ppy, live, upd}
async function load(market, sym, fresh) {
  const cfg = await config(), m = cfg.markets.find(x => x.id === market), it = m.sym.find(x => x.s === sym);
  const cur = it.cur || m.cur;
  let [raw, fx] = await Promise.all([m.src === 'binance' ? binance(sym, fresh) : yahoo(sym, fresh), cur === 'USD' ? yahoo(cfg.fx, fresh) : null]);
  if (m.src !== 'binance') raw = clean(raw); if (fx) fx = clean(fx);
  const F = withFx(raw, fx);
  let C = null;   // market context for the fear / rg families (symbols.json: market.ctx = {ix, lag})
  if (m.ctx) try { const [v, x] = await Promise.all([yahoo('^VIX', fresh), yahoo(m.ctx.ix, fresh)]); C = { '^VIX': clean(v), [m.ctx.ix]: clean(x) }; } catch (e) { console.warn(e); }
  const d = await base();
  if (C) attachCtx(d, C, m.ctx.ix, !!m.ctx.lag);
  return d;
  async function base() { return { s: sym, t: raw.t.slice(), o: Float64Array.from(raw.o), h: Float64Array.from(raw.h), l: Float64Array.from(raw.l), c: Float64Array.from(raw.c),
    fxo: F.fxo, fxc: F.fxc, ppy: m.src === 'binance' ? 365 : 252, live: !!raw.live, upd: raw.upd, cur, raw, fxRaw: fx }; }
}
// ---------- intraday (hourly) path ----------
// Stocks / futures / FX: h1/<symbol>.json in the trade-data branch (Actions keep adding to it: Yahoo serves only ~2 years of
// hourly bars, so the file grows from there). Crypto: Binance 1h klines from the start of the run.
// Raw hourly bar: {ts: unix s, d: session date YYYYMMDD, o,h,l,c}.
async function hourlyYahoo(s, fresh) {
  const k = 'h:' + s; if (!fresh && mem.has(k)) return mem.get(k);
  const p = fetch(RAW + 'h1/' + fname(s) + (fresh ? '?t=' + Date.now() : ''), { cache: fresh ? 'no-store' : 'default' }).then(r => r.ok ? r.json() : null).catch(() => null);
  mem.set(k, p); return p;
}
async function hourlyBinance(s, from, fresh) {
  const k = 'hb:' + s + ':' + from; if (!fresh && mem.has(k)) return mem.get(k);
  const p = (async () => {
    const start = Date.UTC(Math.floor(from / 10000), Math.floor(from / 100) % 100 - 1, from % 100), now = Date.now(), step = 1000 * 3600e3;
    const pages = []; for (let a = start; a < now; a += step) pages.push(a);
    const out = { s, d: [], o: [], h: [], l: [], c: [] }, res = new Array(pages.length);
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(6, pages.length) }, async () => {   // a few requests at a time
      while (i < pages.length) { const j = i++; const r = await fetch(`${BINANCE}?symbol=${s}&interval=1h&limit=1000&startTime=${pages[j]}`, { cache: 'no-store' }); res[j] = r.ok ? await r.json() : []; }
    }));
    for (const a of res) for (const x of a) { out.d.push(ymd(x[0])); out.o.push(+x[1]); out.h.push(+x[2]); out.l.push(+x[3]); out.c.push(+x[4]); }
    return out;
  })();
  mem.set(k, p); p.catch(() => mem.delete(k)); return p;
}
// attach hourly bars to a daily series: d.hs[t]..d.hs[t+1] are day t's bars in d.ho/hh/hl/hc. Each day's bars are scaled so
// the last close equals the daily close (adjusted daily prices vs raw hourly ones), and kept inside the day's high-low.
function attachHourly(d, H) {
  const n = d.t.length, hs = new Int32Array(n + 1);
  if (!H || !H.d || !H.d.length) { d.hs = null; return d; }
  const ho = [], hh = [], hl = [], hc = [];
  let j = 0;
  for (let t = 0; t < n; t++) {
    hs[t] = ho.length;
    while (j < H.d.length && H.d[j] < d.t[t]) j++;
    let e = j; while (e < H.d.length && H.d[e] === d.t[t]) e++;
    if (e > j && H.c[e - 1] > 0) {
      const k = d.c[t] / H.c[e - 1], lo = d.l[t], hi = d.h[t];
      const cl = v => Math.min(hi, Math.max(lo, v * k));
      if (Math.abs(Math.log(k)) < 0.25) for (let i = j; i < e; i++) { ho.push(cl(H.o[i])); hh.push(cl(H.h[i])); hl.push(cl(H.l[i])); hc.push(cl(H.c[i])); }
    }
    j = e;
  }
  hs[n] = ho.length;
  Object.assign(d, { hs, ho: Float64Array.from(ho), hh: Float64Array.from(hh), hl: Float64Array.from(hl), hc: Float64Array.from(hc) });
  d.hFrom = 0; for (let t = 0; t < n; t++) if (hs[t + 1] > hs[t]) { d.hFrom = d.t[t]; break; }
  return d;
}
async function intraday(market, d, from, fresh) {
  const cfg = await config(), m = cfg.markets.find(x => x.id === market);
  const H = m.src === 'binance' ? await hourlyBinance(d.s, from, fresh) : await hourlyYahoo(d.s, fresh);
  return attachHourly(d, H);
}
// rebuild an engine series after binanceTail() changed the raw bars
function rebuild(d) {
  const F = withFx(d.raw, d.fxRaw);
  Object.assign(d, { t: d.raw.t.slice(), o: Float64Array.from(d.raw.o), h: Float64Array.from(d.raw.h), l: Float64Array.from(d.raw.l), c: Float64Array.from(d.raw.c), fxo: F.fxo, fxc: F.fxc, upd: d.raw.upd });
  delete d._k;
  return d;
}
window.TLData = { config, load, binanceTail, rebuild, clean, intraday, attachHourly, gate, attachCtx, reports, reportGate, RAW };
})();
