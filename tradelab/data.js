/* Trade Lab — market data.
   - Stocks / futures / FX: daily bars that GitHub Actions (.github/workflows/trade-data.yml) fetches every weekday into the
     trade-data branch; read from raw.githubusercontent.com (CORS open). ?data=<url/> overrides the folder (local tests).
   - Crypto: Binance public API, straight from the browser (live; the last bar is today's, still moving).
   - Everything is valued in yen: USD prices are converted with USD/JPY of the same day (forward-filled over weekends/holidays). */
(function () {
'use strict';
const q = new URLSearchParams(location.search);
const RAW = q.get('data') || 'https://raw.githubusercontent.com/core-calmdust/aicoding/trade-data/';
const BINANCE = 'https://data-api.binance.vision/api/v3/klines';
const fname = s => s.replace(/[^A-Za-z0-9.]/g, '_') + '.json';
const mem = new Map();
let CFG = null;

async function config() { if (!CFG) CFG = await (await fetch('symbols.json?v=2')).json(); return CFG; }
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
  return { s: sym, t: raw.t.slice(), o: Float64Array.from(raw.o), h: Float64Array.from(raw.h), l: Float64Array.from(raw.l), c: Float64Array.from(raw.c),
    fxo: F.fxo, fxc: F.fxc, ppy: m.src === 'binance' ? 365 : 252, live: !!raw.live, upd: raw.upd, cur, raw, fxRaw: fx };
}
// rebuild an engine series after binanceTail() changed the raw bars
function rebuild(d) {
  const F = withFx(d.raw, d.fxRaw);
  Object.assign(d, { t: d.raw.t.slice(), o: Float64Array.from(d.raw.o), h: Float64Array.from(d.raw.h), l: Float64Array.from(d.raw.l), c: Float64Array.from(d.raw.c), fxo: F.fxo, fxc: F.fxc, upd: d.raw.upd });
  delete d._k;
  return d;
}
window.TLData = { config, load, binanceTail, rebuild, clean, RAW };
})();
