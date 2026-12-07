/* Trade Lab — screen: settings, running the selection in a Worker, results (cards, charts, table), paper trading, the "how it works" page. */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const E = window.TLE, D = window.TLData, I = window.TLI18N;
const CAP0 = 100000, WARM = 260;
const KEY_SET = 'tradelab-set', KEY_PAPER = 'tradelab-paper';

// ---------- language ----------
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
let lang = (() => { let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {} if (!l) { const n = (navigator.language || 'ja').toLowerCase(); l = n.startsWith('zh') ? (/tw|hk|hant/.test(n) ? 'zh-TW' : 'zh') : n.slice(0, 2); } return LANGS.includes(l) ? l : 'en'; })();
const t = (k, v) => { let s = (I[lang] && I[lang][k]) ?? I.en[k] ?? I.ja[k] ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const symName = it => (lang === 'ja' ? it.ja : it.en) || it.en;
const nf = (x, d = 0) => x.toLocaleString(lang === 'ar' ? 'en' : lang, { minimumFractionDigits: d, maximumFractionDigits: d });
const yen = x => '¥' + nf(Math.round(x));
const pct = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x * 100), d) + '%';
const cls = x => x > 0 ? 'up' : x < 0 ? 'dn' : '';
const dstr = n => { const s = String(n); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  $$('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); });
  document.title = t('title') + ' TRADE LAB | CALMDUST COLLECTION';
  const ls = $('#langSel'); if (ls.value !== lang) ls.value = lang;
  renderSetup(); renderAbout(); if (last) renderResult(); renderPaper();
}
$('#langSel').addEventListener('change', e => { lang = e.target.value; try { localStorage.setItem('aicoding-lang', lang); } catch (er) {} applyLang(); });

// ---------- settings ----------
let CFG = null;
const ST = Object.assign({ market: 'jp', sym: {}, period: 10, split: 0.3, gens: 12, pop: 48, lev: {}, fee: {}, slip: {}, all: false, target: 0, style: {}, exits: {}, cap: CAP0, acct: {}, mlev: {}, rate: {}, loan: {} },
  (() => { try { return JSON.parse(localStorage.getItem(KEY_SET) || '{}'); } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem(KEY_SET, JSON.stringify(ST)); } catch (e) {} };
const COSTS = [0, 0.0001, 0.0002, 0.0003, 0.0005, 0.001, 0.0015, 0.002, 0.003, 0.005, 0.01];
const LEVS = { fut: [1, 2, 3, 5, 10], fx: [1, 2, 5, 10, 25] };
const CAPS = [100000, 300000, 500000, 1000000, 3000000, 10000000];
const RATES = [0, 0.005, 0.01, 0.0115, 0.015, 0.018, 0.02, 0.025, 0.028, 0.03, 0.035, 0.04, 0.045, 0.05, 0.06, 0.08, 0.1];
const ICON = {
  jp: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.4"/></svg>',
  us: '<svg viewBox="0 0 24 24"><path d="M4 20V9M9 20V5M14 20v-8M19 20V7"/><path d="M3 20h18"/></svg>',
  fut: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/><path d="M4 4l2 2M20 4l-2 2"/></svg>',
  fx: '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  crypto: '<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>',
};
const mkt = () => CFG.markets.find(m => m.id === ST.market);
const curSym = () => { const m = mkt(); return m.sym.find(s => s.s === ST.sym[m.id]) || m.sym[0]; };
const fee = () => ST.fee[ST.market] ?? mkt().fee, slip = () => ST.slip[ST.market] ?? mkt().slip;
// stock margin account (信用取引): the market's rules with the user's interest / loan fee
const margin = () => { const m = mkt(); if (!m.margin || ST.acct[m.id] !== 'margin') return null;
  return Object.assign({}, m.margin, { buy: ST.rate[m.id] ?? m.margin.buy, borrow: ST.loan[m.id] ?? m.margin.borrow }); };
const lev = () => { const m = mkt(), g = margin(); if (g) { const v = ST.mlev[m.id] ?? 1; return g.levs.includes(v) ? v : 1; } return m.short ? (ST.lev[ST.market] ?? m.lev) : 1; };
// what the selection rewards: 'growth' (yearly return) or 'steady' (Sharpe ratio). Default by what the walk-forward measurement
// showed: growth for cash stock accounts, steady wherever leverage is involved (and crypto, not measured).
const styleKey = () => ST.market + (margin() ? ':m' : '');
const style = () => ST.style[styleKey()] || ((ST.market === 'jp' || ST.market === 'us') && !margin() ? 'growth' : 'steady');
if (typeof ST.exits !== 'object' || !ST.exits) ST.exits = {};
// stop-loss / take-profit orders: measured to help only on FX (leveraged), to hurt on stocks and futures
const exits = () => ST.exits[ST.market] ?? ST.market === 'fx';
const capOf = () => { const g = margin(); return g && ST.cap < g.min ? CAPS.find(v => v >= g.min * 3) : ST.cap; };   // margin below the minimum: 1,000,000 (with just the minimum, one loss stops new positions)
const cjk = () => lang === 'ja' || lang === 'zh' || lang === 'zh-TW';
const ycap = v => cjk() && v >= 1e4 ? nf(v / 1e4, v % 1e4 ? 1 : 0) + (lang === 'ja' ? '万円' : '万') : yen(v);

function seg(el, opts, cur, fmt, on, off) {
  el.innerHTML = opts.map(v => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}"${off && off(v) ? ' disabled' : ''}>${fmt(v)}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const v = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; on(v); save(); renderSetup(); };
}
function renderSetup() {
  if (!CFG) return;
  $('#mkList').innerHTML = CFG.markets.map(m => `<button type="button" data-m="${m.id}" class="${m.id === ST.market ? 'on' : ''}">${ICON[m.id]}<span><b>${t('mk.' + m.id)}</b><small>${t('mkd.' + m.id)}</small></span></button>`).join('');
  const m = mkt(), s = curSym();
  $('#symDD .dd-cur').innerHTML = `${esc(symName(s))}<small>${esc(s.s)}</small>`;
  $('#symDD .dd-list').innerHTML = m.sym.map(x => `<button type="button" role="option" class="dd-opt ${x.s === s.s ? 'on' : ''}" data-s="${esc(x.s)}"><span>${esc(symName(x))}</span><small>${esc(x.s)}</small></button>`).join('');
  $('#srcNote').innerHTML = m.src === 'binance' ? `<span class="live">LIVE</span> ${t('src.b')}` : t('src.y') + (m.cur === 'USD' || s.cur === 'USD' ? ' ' + t('src.fx') : '');
  seg($('#segPeriod'), [3, 5, 10, 0], ST.period, v => v ? t('per.y', { n: v }) : t('per.all'), v => ST.period = v);
  seg($('#segSplit'), [0.2, 0.3, 0.4], ST.split, v => Math.round(v * 100) + '%', v => ST.split = v);
  seg($('#segGens'), [5, 12, 25, 40], ST.gens, v => String(v), v => ST.gens = v);
  seg($('#segPop'), [24, 48, 96], ST.pop, v => String(v), v => ST.pop = v);
  seg($('#segStyle'), ['steady', 'growth'], style(), v => t('st.' + v), v => ST.style[styleKey()] = v);
  $('#chkExits').checked = exits();
  seg($('#segTarget'), [0, 0.05, 0.1, 0.2, 0.3, 0.5, 1], ST.target, v => v ? Math.round(v * 100) + '%' : t('tg.off'), v => ST.target = v);
  const g = margin();
  $('#fldAcct').hidden = !m.margin;
  if (m.margin) seg($('#segAcct'), ['cash', 'margin'], g ? 'margin' : 'cash', v => t('acct.' + v), v => ST.acct[m.id] = v);
  $('#fldLev').hidden = !m.short && !g;
  if (g) seg($('#segLev'), g.levs, lev(), v => nf(v, v % 1 ? 1 : 0) + '×', v => ST.mlev[m.id] = v);
  else if (m.short) seg($('#segLev'), LEVS[m.id], lev(), v => v + '×', v => ST.lev[m.id] = v);
  $('#mgInfo').hidden = !g;
  if (g) $('#mgInfo').innerHTML = [t('mg.info', { init: nf(g.init * 100), maint: nf(g.maint * 100), lot: nf(g.lot), min: ycap(g.min) }),
    t(g.fill === 'c' ? 'mg.callC' : 'mg.callO', { n: g.call }), g.lc ? t('mg.lc', { lc: nf(g.lc * 100) }) : '', g.days ? t('mg.days') : t('mg.nodays')].filter(Boolean).join(cjk() ? '' : ' ');
  $$('.costs .mgr').forEach(el => el.hidden = !g);
  $('.step[data-k=fee] b').textContent = nf(fee() * 100, 2) + '%';
  $('.step[data-k=slip] b').textContent = nf(slip() * 100, 2) + '%';
  if (g) { $('.step[data-k=rate] b').textContent = nf(g.buy * 100, 2) + '%'; $('.step[data-k=loan] b').textContent = nf(g.borrow * 100, 2) + '%'; }
  seg($('#segCap'), CAPS, capOf(), ycap, v => ST.cap = v, v => g && v < g.min);
  $('#capHint').hidden = !g; if (g) $('#capHint').textContent = t('set.capMin', { min: ycap(g.min) });
  $('#chkAll').checked = !!ST.all;
  if (!last) $('#emptyTxt').innerHTML = t('res.empty', { n: E.EVOLVE.length - 1 + (mkt().ctx ? E.CTXFAM.length : 0) });
}
$('#mkList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ST.market = b.dataset.m; save(); renderSetup(); });
const dd = $('#symDD');
dd.querySelector('.dd-btn').addEventListener('click', e => { e.stopPropagation(); const o = !dd.classList.contains('open'); dd.classList.toggle('open', o); dd.querySelector('.dd-btn').setAttribute('aria-expanded', o); });
dd.querySelector('.dd-list').addEventListener('click', e => { const b = e.target.closest('.dd-opt'); if (!b) return; ST.sym[ST.market] = b.dataset.s; save(); dd.classList.remove('open'); renderSetup(); });
document.addEventListener('click', e => { if (!dd.contains(e.target)) dd.classList.remove('open'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') dd.classList.remove('open'); });
$$('.step').forEach(st => st.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const k = st.dataset.k, g = margin();
  const L = k === 'rate' || k === 'loan' ? RATES : COSTS, cur = k === 'fee' ? fee() : k === 'slip' ? slip() : k === 'rate' ? g.buy : g.borrow;
  let i = L.findIndex(x => x >= cur - 1e-9); if (i < 0) i = L.length - 1;
  if (+b.dataset.d < 0 && L[i] > cur + 1e-9) i--; else i += +b.dataset.d;
  i = Math.max(0, Math.min(L.length - 1, i));
  ST[k][ST.market] = L[i]; save(); renderSetup();
}));
$('#chkAll').addEventListener('change', e => { ST.all = e.target.checked; save(); });
$('#chkExits').addEventListener('change', e => { ST.exits[ST.market] = e.target.checked; save(); });

// ---------- tabs ----------
function showTab(id) {
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  $$('.page').forEach(p => p.classList.toggle('on', p.id === 'pg-' + id));
  if (id === 'arena' && last) requestAnimationFrame(drawCharts);
  if (id === 'paper') refreshPaper();
}
$('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.tab); });

// ---------- run ----------
let worker = null, last = null, selRow = 0, running = false;
const idxOnOrAfter = (tt, d) => { let lo = 0, hi = tt.length; while (lo < hi) { const m = (lo + hi) >> 1; if (tt[m] < d) lo = m + 1; else hi = m; } return lo; };
function windowOf(d, from, splitDate) {
  const a = Math.max(WARM, idxOnOrAfter(d.t, from)), b = d.t.length;
  const sp = splitDate ? idxOnOrAfter(d.t, splitDate) : Math.floor(a + (b - a) * (1 - ST.split));
  return { a, split: Math.max(a + 1, Math.min(b - 1, sp)), b };
}
function setProg(p, txt) { const el = $('#prog'); el.hidden = false; el.querySelector('i').style.width = Math.round(p * 100) + '%'; el.querySelector('span').textContent = txt; }

async function run() {
  if (running) return;
  running = true; const btn = $('#btnRun'); btn.disabled = true;
  const m = mkt(), s = curSym();
  try {
    setProg(0.02, t('data.loading'));
    const syms = ST.all ? [s.s, ...m.sym.map(x => x.s).filter(x => x !== s.s)] : [s.s];
    let done = 0;
    const ds = await Promise.all(syms.map(x => D.load(m.id, x).then(d => { done++; setProg(0.02 + 0.18 * done / syms.length, t('data.loading') + ` ${done}/${syms.length}`); return d; }).catch(() => null)));
    const main = ds[0]; if (!main) throw new Error('nodata');
    const lastD = main.t[main.t.length - 1], from = ST.period ? lastD - ST.period * 10000 : 0;
    const W = windowOf(main, from);
    if (W.b - W.a < 250) throw new Error('short');
    const splitDate = main.t[W.split];
    const sets = [{ d: main, ...W }];
    for (let i = 1; i < ds.length; i++) { const d = ds[i]; if (!d || d.t.length < WARM + 300) continue; const w = windowOf(d, Math.max(from, main.t[W.a]), splitDate); if (w.b - w.split > 40 && w.split - w.a > 200) sets.push({ d, ...w }); }
    setProg(0.2, t('data.intra'));
    await Promise.all(sets.map(S => D.intraday(m.id, S.d, S.d.t[S.a]).catch(e => { console.warn(e); S.d.hs = null; })));
    const mg = margin(), cfg = { cap: capOf(), fee: fee(), slip: slip(), lev: lev(), lot: m.lot, short: m.short || !!mg, margin: mg, seed: (Math.random() * 1e9) | 0, pop: ST.pop, gens: ST.gens, show: 10, ens: 10, target: ST.target, style: style(), exits: exits(), mm: m.mm };
    // market-context families join the pool where the context loaded (stocks, futures)
    if (sets.every(S => S.d.vix && S.d.ix)) cfg.fams = E.EVOLVE.filter(f => f !== 'mky').concat(E.CTXFAM, 'mky');
    if (worker) worker.terminate();
    worker = new Worker('engine.js?v=8');
    const strip = S => ({ d: { s: S.d.s, t: S.d.t, o: S.d.o, h: S.d.h, l: S.d.l, c: S.d.c, fxo: S.d.fxo, fxc: S.d.fxc, ppy: S.d.ppy, vix: S.d.vix, ix: S.d.ix, hs: S.d.hs, ho: S.d.ho, hh: S.d.hh, hl: S.d.hl, hc: S.d.hc }, a: S.a, split: S.split, b: S.b });
    const res = await new Promise((ok, ng) => {
      worker.onmessage = e => { const x = e.data; if (x.type === 'prog') setProg(0.2 + 0.8 * x.g / x.n, t('btn.running', { g: x.g, n: x.n })); else if (x.type === 'done') ok(x.res); else ng(new Error(x.msg)); };
      worker.onerror = e => ng(new Error(e.message));
      worker.postMessage({ cmd: 'evolve', sets: sets.map(strip), cfg });
    });
    last = { res, sets, cfg, market: m.id, sym: s.s, symItem: s, n: sets.length };
    selRow = res.rows[0].b.f === 'ens' ? 1 : 0;   // the single best bot; the ensemble is the row above it
    $('#prog').hidden = true;
    renderResult();
    if (matchMedia('(max-width: 1039px)').matches) $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    console.error(err);
    setProg(0, err.message === 'short' ? t('data.short') : t('data.err'));
  } finally { running = false; btn.disabled = false; }
}
$('#btnRun').addEventListener('click', run);

// ---------- results ----------
function verdict(r, hold) {
  if (r.b.f === 'hold') return ['ref', t('v.bench')];
  if (r.b.f === 'mky') return ['ref', t('v.luck')];
  const tg = last.cfg.target;
  if (tg) {   // target mode: did the bot beat the yearly target on the validation period too?
    if (!r.test.bust && r.test.cagr >= tg) return ['good', t('v.goal')];
    return r.test.bust || r.test.ret < 0 ? ['loss', t('v.loss')] : ['weak', t('v.miss')];
  }
  if (r.test.bust || r.test.ret < 0) return ['loss', t('v.loss')];
  if (!r.test.fills) return ['weak', t('v.idle')];
  if (r.test.sharpe >= hold.test.sharpe && r.test.ret > 0) return ['good', t('v.good')];
  if (r.train.sharpe - r.test.sharpe > 0.6) return ['over', t('v.over')];
  return ['weak', t('v.weak')];
}
function renderResult() {
  if (!last) return;
  $('#resEmpty').hidden = true; $('#resOut').hidden = false;
  const R = last.res.rows, hold = R.find(r => r.b.f === 'hold'), mky = R.find(r => r.b.f === 'mky'), ens = R.find(r => r.b.f === 'ens'), best = R.find(r => r.b.f !== 'ens');
  const S0 = last.sets[0], d = S0.d, per = `${dstr(d.t[S0.split])} – ${dstr(d.t[S0.b - 1])}`;
  const mgTxt = M => last.cfg.margin ? `<div class="sub mg">${t('res.cost')} ${yen(M.cost)} · ${t('res.calls')} ${M.calls} · ${t('res.forced')} ${M.forced}</div>` : '';
  const card = (h, r, c) => r ? `<div class="sc ${c || ''}"><h4>${h}</h4><div class="nm">${esc(r.name)}</div><div class="big ${cls(r.test.ret)}">${yen(r.test.final)}</div><div class="sub"><span class="${cls(r.test.ret)}">${pct(r.test.ret)}</span> · DD ${pct(-r.test.dd)} · ${t('col.sharpe')} ${nf(r.test.sharpe, 2)}</div>${mgTxt(r.test)}</div>` : '';
  const tg = last.cfg.target, bots = R.filter(r => r.b.f !== 'hold' && r.b.f !== 'mky' && r.b.f !== 'ens');
  const goal = !tg ? '' : `<div class="goal">${last.res.reached ? t('res.goal', { p: Math.round(tg * 100) + '%', n: bots.filter(r => verdict(r, hold)[0] === 'good').length, m: bots.length, k: last.res.reached })
    + (mky && mky.test.cagr >= tg ? ' ' + t('res.goalLuck') : '') : t('res.goalNone', { p: Math.round(tg * 100) + '%' })}</div>`;
  $('#sum').classList.toggle('four', !!ens);
  $('#sum').innerHTML = goal + card(t('res.best'), best, 'best') + (ens ? card(t('res.ens', { n: ens.b.p.m.length }), ens, 'ens') : '') + card(t('res.hold'), hold) + card(t('res.monkey'), mky);
  // table
  const head = `<thead><tr><th>#</th><th>${t('col.bot')}</th><th>${t('col.trainRet')}</th><th>${t('col.testRet')}</th><th>${t('col.final')}</th><th>${t('col.dd')}</th><th>${t('col.sharpe')}</th><th>${t('col.trades')}</th><th>${t('col.win')}</th><th>${t('col.verdict')}</th><th></th></tr></thead>`;
  let no = 0;
  const rows = R.map((r, i) => {
    const [vc, vt] = verdict(r, hold), ref = r.b.f === 'hold' || r.b.f === 'mky', isE = r.b.f === 'ens';
    const avg = (last.n > 1 ? `<br><small class="${cls(r.testAll.ret)}">${t('col.avg')} ${pct(r.testAll.ret)}</small>` : '') + (last.cfg.target ? `<br><small class="${r.test.cagr >= last.cfg.target ? 'up' : 'dim'}">${t('col.cagr')} ${pct(r.test.cagr)}</small>` : '');
    const avgTr = last.cfg.target ? `<br><small class="${r.train.cagr >= last.cfg.target ? 'up' : 'dim'}">${t('col.cagr')} ${pct(r.train.cagr)}</small>` : '';
    return `<tr data-i="${i}" class="${i === selRow ? 'sel' : ''} ${ref ? 'ref' : ''} ${isE ? 'ens' : ''}"><td>${ref ? '–' : isE ? '◆' : ++no}</td><td class="bot"><b>${esc(r.name)}</b><small>${t('fam.' + r.b.f)}</small></td>
      <td class="${cls(r.train.ret)}">${pct(r.train.ret)}${avgTr}</td><td class="${cls(r.test.ret)}">${pct(r.test.ret)}${avg}</td><td>${yen(r.test.final)}</td>
      <td>${pct(-r.test.dd)}</td><td>${nf(r.test.sharpe, 2)}</td><td>${r.test.rt}${r.test.forced ? `<br><small class="dn">${t('res.forced')} ${r.test.forced}</small>` : ''}</td><td>${r.test.rt ? nf(r.test.win * 100, 0) + '%' : '–'}</td>
      <td><span class="vd ${vc}">${vt}</span></td><td>${r.b.f === 'mky' ? '' : `<button type="button" class="mbtn pp" data-i="${i}">${t('btn.paper')}</button>`}</td></tr>`;
  }).join('');
  $('#tbl').innerHTML = head + '<tbody>' + rows + '</tbody>';
  $('#hPrice').textContent = t('chart.price', { bot: R[selRow].name, per });
  $('#hEq').textContent = t('chart.eq', { cap: ycap(last.cfg.cap) });
  $('#intraNote').textContent = d.hFrom ? t('res.intra', { d: dstr(Math.max(d.hFrom, d.t[S0.a])) }) : t('res.intraNone');
  $('#lgForced').hidden = !last.cfg.margin && !(last.cfg.lev > 1);
  $('#lgEq').innerHTML = eqLines().map(x => `<span><i style="background:${x.col}${x.dash ? ';opacity:.7' : ''}"></i>${esc(x.r.name)}</span>`).join('');
  requestAnimationFrame(drawCharts);
}
$('#tbl').addEventListener('click', e => {
  const pp = e.target.closest('.pp'); if (pp) { startPaper(last.res.rows[+pp.dataset.i]); pp.textContent = t('paper.added'); pp.disabled = true; return; }
  const tr = e.target.closest('tr[data-i]'); if (!tr) return; selRow = +tr.dataset.i; renderResult();
});

// ---------- charts ----------
const COLS = ['#4fd8bd', '#7fa8ff', '#c792ff', '#ff8fb8', '#ffad7a'];
function eqLines() {
  const R = last.res.rows, pick = R.filter(r => r.b.f !== 'hold' && r.b.f !== 'mky').slice(0, 4);
  if (!pick.includes(R[selRow]) && R[selRow].b.f !== 'hold') pick.push(R[selRow]);
  const L = pick.map((r, i) => ({ r, col: COLS[i % COLS.length], w: R[selRow] === r ? 2.6 : 1.4 }));
  L.push({ r: R.find(r => r.b.f === 'hold'), col: '#9fb0ba', dash: true, w: R[selRow].b.f === 'hold' ? 2.6 : 1.4 });
  return L;
}
function canvas(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = +(cv.dataset.h || (cv.dataset.h = cv.getAttribute('height')));   // the drawing height (cv.height below is in device pixels)
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.font = '12px "JetBrains Mono", monospace'; return { g, w, h };
}
const fmtY = v => { const cjk = lang === 'ja' || lang === 'zh' || lang === 'zh-TW';
  if (cjk && v >= 1e4) return nf(v / 1e4, v >= 1e5 || v % 1e4 === 0 ? 0 : 1) + '万';
  return v >= 1e6 ? nf(v / 1e6, 1) + 'M' : v >= 1e3 ? nf(v / 1e3, 0) + 'K' : nf(v); };
function yAxis(g, lo, hi, x0, x1, y0, y1, log, f) {
  const Y = v => log ? y1 - (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) * (y1 - y0) : y1 - (v - lo) / (hi - lo) * (y1 - y0);
  g.strokeStyle = 'rgba(190,225,235,.08)'; g.fillStyle = '#6b7f8b'; g.lineWidth = 1; g.textAlign = 'right'; g.textBaseline = 'middle';
  const ticks = [];
  if (log) { const p0 = Math.floor(Math.log10(lo)), p1 = Math.ceil(Math.log10(hi)); for (let p = p0; p <= p1; p++) for (const m of [1, 2, 5]) { const v = m * 10 ** p; if (v >= lo && v <= hi) ticks.push(v); } }
  else { const step = niceStep((hi - lo) / 4); for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v); }
  for (const v of ticks.slice(-8)) { const y = Y(v); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.fillText(f(v), x0 - 6, y); }
  return Y;
}
function niceStep(x) { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function xDates(g, tt, X, a, b, y) {
  g.fillStyle = '#6b7f8b'; g.textAlign = 'center'; g.textBaseline = 'top';
  const span = b - a, yrs = span / 252, every = yrs > 12 ? 3 : yrs > 5 ? 1 : 0;
  let prev = null, lastX = -1e9;
  for (let i = a; i < b; i++) {
    const yy = Math.floor(tt[i] / 10000), mm = Math.floor(tt[i] / 100) % 100;
    const keyv = every ? yy : yy * 100 + (mm - 1) - (mm - 1) % 6;
    if (prev !== null && keyv !== prev && (!every || yy % every === 0)) {
      const s = every ? String(yy) : `${yy}/${String(mm).padStart(2, '0')}`, x = X(i), wd = g.measureText(s).width;
      if (x - lastX > wd + 10) { g.fillText(s, x, y); lastX = x; }   // skip labels that would overlap on narrow screens
    }
    prev = keyv;
  }
}
function drawEq() {
  const cv = $('#cvEq'), { g, w, h } = canvas(cv), S = last.sets[0], d = S.d, cfg = last.cfg;
  const L = eqLines().map(x => { const tr = E.run(d, x.r.b, S.a, S.split, cfg), te = E.run(d, x.r.b, S.split, S.b, cfg); return Object.assign(x, { tr: tr.r.eq, te: te.r.eq }); });
  let lo = Infinity, hi = -Infinity; for (const x of L) for (const a of [x.tr, x.te]) for (const v of a) { if (v > 0 && v < lo) lo = v; if (v > hi) hi = v; }
  const CAP = cfg.cap; lo = Math.min(lo, CAP * .9); hi = Math.max(hi, CAP * 1.1);
  const log = hi / lo > 4, x0 = 56, x1 = w - 8, y0 = 10, y1 = h - 22;
  const X = i => x0 + (i - S.a) / (S.b - 1 - S.a) * (x1 - x0);
  // validation area
  g.fillStyle = 'rgba(79,216,189,.05)'; g.fillRect(X(S.split), y0, x1 - X(S.split), y1 - y0);
  const Y = yAxis(g, lo, hi, x0, x1, y0, y1, log, fmtY);
  g.strokeStyle = 'rgba(79,216,189,.5)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(S.split), y0); g.lineTo(X(S.split), y1); g.stroke(); g.setLineDash([]);
  g.font = 'bold 12px "Zen Kaku Gothic New", sans-serif'; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = '#7fa8ff'; g.fillText(t('res.train'), x0 + 6, y0 + 2);
  g.fillStyle = '#4fd8bd'; g.fillText(t('res.test'), X(S.split) + 6, y0 + 2);
  g.font = '12px "JetBrains Mono", monospace';
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x0, Y(CAP)); g.lineTo(x1, Y(CAP)); g.stroke();
  for (const x of [...L].sort((p, q) => p.w - q.w)) {
    g.strokeStyle = x.col; g.lineWidth = x.w; g.setLineDash(x.dash ? [5, 4] : []);
    for (const [arr, off] of [[x.tr, S.a], [x.te, S.split]]) { g.beginPath(); arr.forEach((v, k) => { const px = X(off + k), py = Y(Math.max(v, lo)); k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); }
  }
  g.setLineDash([]); xDates(g, d.t, X, S.a, S.b, y1 + 6);
}
function drawPx() {
  const cv = $('#cvPx'), { g, w, h } = canvas(cv), S = last.sets[0], d = S.d, r = last.res.rows[selRow];
  const res = E.run(d, r.b, S.split, S.b, last.cfg), a = S.split, b = S.b;
  let lo = Infinity, hi = -Infinity; for (let i = a; i < b; i++) { lo = Math.min(lo, d.l[i]); hi = Math.max(hi, d.h[i]); }
  const pad = (hi - lo) * .06; lo -= pad; hi += pad;
  const x0 = 64, x1 = w - 8, y0 = 8, y1 = h - 22, X = i => x0 + (i - a) / Math.max(1, b - 1 - a) * (x1 - x0);
  // position shading
  let pos = 0, from = a; const tr = res.r.trades;
  const shade = (i0, i1, p) => { if (!p) return; g.fillStyle = p > 0 ? 'rgba(61,220,151,.07)' : 'rgba(255,107,107,.08)'; g.fillRect(X(i0), y0, X(i1) - X(i0), y1 - y0); };
  for (const x of tr) { shade(from, x.i, pos); pos = x.pos; from = x.i; } shade(from, b - 1, pos);
  const Y = yAxis(g, lo, hi, x0, x1, y0, y1, false, v => nf(v, v < 10 ? 3 : v < 1000 ? 1 : 0));
  g.strokeStyle = '#cfdbe1'; g.lineWidth = 1.3; g.beginPath(); for (let i = a; i < b; i++) { const px = X(i), py = Y(d.c[i]); i === a ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke();
  for (const x of tr) {
    const px = X(x.i), up = x.q > 0, py = up ? Y(d.l[x.i]) + 8 : Y(d.h[x.i]) - 8;
    if (x.k === 'call' || x.k === 'lc') {   // forced liquidation (margin call / loss cut)
      g.strokeStyle = '#ffb347'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(px - 5, py - 5); g.lineTo(px + 5, py + 5); g.moveTo(px + 5, py - 5); g.lineTo(px - 5, py + 5); g.stroke(); continue;
    }
    g.fillStyle = up ? '#3ddc97' : '#ff6b6b'; g.beginPath();
    if (up) { g.moveTo(px, py - 5); g.lineTo(px - 5, py + 4); g.lineTo(px + 5, py + 4); } else { g.moveTo(px, py + 5); g.lineTo(px - 5, py - 4); g.lineTo(px + 5, py - 4); }
    g.fill();
  }
  xDates(g, d.t, X, a, b, y1 + 6);
}
function drawGen() {
  const cv = $('#cvGen'), { g, w, h } = canvas(cv), H = last.res.hist;
  let lo = 0, hi = 0; for (const x of H) { lo = Math.min(lo, x.tTrain, x.tTest); hi = Math.max(hi, x.tTrain, x.tTest); }
  lo = Math.floor(lo * 2) / 2 - .25; hi = Math.ceil(hi * 2) / 2 + .25;
  const x0 = 40, x1 = w - 8, y0 = 8, y1 = h - 22, X = i => x0 + i / Math.max(1, H.length - 1) * (x1 - x0);
  const Y = yAxis(g, lo, hi, x0, x1, y0, y1, false, v => nf(v, 1));
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke();
  for (const [k, col] of [['tTrain', '#7fa8ff'], ['tTest', '#4fd8bd']]) {
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); H.forEach((x, i) => i ? g.lineTo(X(i), Y(x[k])) : g.moveTo(X(i), Y(x[k]))); g.stroke();
    g.fillStyle = col; H.forEach((x, i) => { g.beginPath(); g.arc(X(i), Y(x[k]), 2.6, 0, 7); g.fill(); });
  }
  g.fillStyle = '#6b7f8b'; g.textAlign = 'center'; g.textBaseline = 'top';
  H.forEach((x, i) => { if (H.length <= 15 || i % Math.ceil(H.length / 12) === 0 || i === H.length - 1) g.fillText(String(i + 1), X(i), y1 + 6); });
}
function drawCharts() { if (!last || !$('#pg-arena').classList.contains('on')) return; drawEq(); drawPx(); drawGen(); }
let rT = 0; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { drawCharts(); renderPaper(); }, 150); });

// ---------- paper trading ----------
const loadP = () => { try { return JSON.parse(localStorage.getItem(KEY_PAPER) || '[]'); } catch (e) { return []; } };
const saveP = a => { try { localStorage.setItem(KEY_PAPER, JSON.stringify(a)); } catch (e) {} };
let REPS = [];
const pdata = new Map();   // "market:sym" → engine series
function startPaper(r) {
  const S = last.sets[0], a = loadP();
  a.unshift({ id: Date.now().toString(36), f: r.b.f, p: r.b.p, name: r.name, market: last.market, sym: last.sym, start: S.d.t[S.d.t.length - 1],
    fee: last.cfg.fee, slip: last.cfg.slip, lev: last.cfg.lev, cap: last.cfg.cap, margin: last.cfg.margin, mm: last.cfg.mm, created: new Date().toISOString() });
  saveP(a.slice(0, 12)); updCnt();
}
function updCnt() { const n = loadP().length, c = $('#paperCnt'); c.hidden = !n; c.textContent = n; }
async function refreshPaper(fresh) {
  const a = loadP(), need = [...new Set(a.map(x => x.market + ':' + x.sym))];
  REPS = await D.reports(fresh);
  await Promise.all(need.map(async k => {
    const [m, s] = k.split(':');
    try {
      let d = pdata.get(k);
      if (!d || fresh) { d = await D.load(m, s, fresh && m !== 'crypto'); pdata.set(k, d); }
      if (m === 'crypto' && fresh) { if (await D.binanceTail(d.raw)) D.rebuild(d); }
      const st = Math.min(...a.filter(x => x.market + ':' + x.sym === k).map(x => x.start));
      D.reportGate(d, m, REPS);   // the daily market report as a second, separate run (with / without)
      await D.intraday(m, d, st, fresh).catch(() => { d.hs = null; });
    } catch (e) { console.warn(e); }
  }));
  renderPaper();
}
function paperEval(x) {
  const d = pdata.get(x.market + ':' + x.sym); if (!d) return null;
  const m = CFG.markets.find(q => q.id === x.market), cfg = { cap: x.cap || CAP0, fee: x.fee, slip: x.slip, lev: x.lev, lot: m.lot, short: m.short || !!x.margin, margin: x.margin || null, mm: x.mm ?? m.mm };
  let i0 = d.t.lastIndexOf(x.start); if (i0 < 0) i0 = Math.max(0, idxOnOrAfter(d.t, x.start) - 1);
  const b = d.t.length, bot = { f: x.f, p: x.p };
  const sig = E.signals(d, bot, cfg.short);
  if (b - 1 <= i0) return { d, wait: true, sig: sig[i0], i0, order: nextOrder(x, d, sig[b - 1], { q: 0, last: 0, avgL: 0 }, cfg.cap, cfg) };
  const r = E.run(d, bot, i0 + 1, b, cfg), h = E.run(d, { f: 'hold', p: {} }, i0 + 1, b, cfg);
  const g = bot.f !== 'hold' && d.repFrom && d.t[b - 1] >= d.repFrom ? E.run(d, bot, i0 + 1, b, Object.assign({}, cfg, { gate: 1 })) : null;
  return { d, r, h, g, i0, sig: sig[b - 1], cap: cfg.cap, cfg, order: nextOrder(x, d, sig[b - 1], r.r, r.M.final, cfg) };
}
// the order the bot would place for the next trading day (shown only: nothing is sent anywhere). Same rules as the engine:
// it trades only when its target moved enough; size from today's close (the real fill is the next open); lot and margin limits.
function nextOrder(x, d, tg, R, eqY, cfg) {
  const L = d.t.length - 1, c = d.c[L], fx = d.fxc[L], mg = cfg.margin, P = x.p || {};
  let tgt = tg !== tg ? 0 : tg; if (!cfg.short && tgt < 0) tgt = 0;
  const last = R.last, q = R.q;
  const move = Math.abs(tgt - last) > 0.15 || (tgt === 0) !== (last === 0) || tgt * last < 0;
  let want = q;
  if (move && eqY > 0) {
    want = tgt * cfg.lev * eqY / (c * fx);
    if (mg) { const maxQ = Math.max(0, eqY / mg.init / (c * fx)); if (Math.abs(want) > maxQ) want = Math.sign(want) * maxQ; }
    const lot = mg ? mg.lot || 0 : cfg.lot || 0; if (lot) want = Math.trunc(want / lot) * lot;
  }
  const dq = want - q, after = want;
  const entry = after && Math.sign(after) === Math.sign(q) && q ? R.avgL : c;   // new position: about today's close
  const est = !(after && Math.sign(after) === Math.sign(q) && q);
  const stop = after && P.sl ? entry * (after > 0 ? 1 - P.sl / 100 : 1 + P.sl / 100) : 0;
  const take = after && P.tp ? entry * (after > 0 ? 1 + P.tp / 100 : 1 - P.tp / 100) : 0;
  return { dq, after, q, stop, take, est, price: c, date: d.t[L], lot: mg ? mg.lot || 0 : cfg.lot || 0 };
}
// API-ready form of the same order (for a later step that sends it through a broker's API; not used for sending here)
function orderJSON(x, o) {
  const it = { symbol: x.sym, market: x.market, account: x.margin ? 'margin' : 'cash', bot: x.name, basedOnClose: dstr(o.date), orders: [] };
  if (o.dq) it.orders.push({ side: o.dq > 0 ? 'buy' : 'sell', qty: +Math.abs(o.dq).toFixed(6), type: 'market', timing: 'next_open',
    intent: !o.q ? 'open' : !o.after ? 'close' : Math.sign(o.q) !== Math.sign(o.after) ? 'close_and_reverse' : Math.abs(o.after) > Math.abs(o.q) ? 'add' : 'reduce' });
  const qa = Math.abs(o.after), side = o.after > 0 ? 'sell' : 'buy';
  if (o.after && o.stop) it.orders.push({ side, qty: +qa.toFixed(6), type: 'stop', stopPrice: +o.stop.toPrecision(6), timing: 'gtc', intent: 'stop_loss' });
  if (o.after && o.take) it.orders.push({ side, qty: +qa.toFixed(6), type: 'limit', limitPrice: +o.take.toPrecision(6), timing: 'gtc', intent: 'take_profit' });
  return JSON.stringify(it, null, 2);
}
function orderHTML(x, o, m) {
  const unit = x.market === 'jp' || x.market === 'us' ? t('ord.sh') : t('ord.unit');
  const qf = v => nf(Math.abs(v), o.lot ? 0 : Math.abs(v) < 10 ? 4 : 2) + unit;
  const pf = v => nf(v, v < 10 ? 4 : v < 1000 ? 2 : 0) + (m.cur === 'USD' || (m.sym.find(z => z.s === x.sym) || {}).cur === 'USD' ? ' USD' : m.id === 'crypto' ? ' USDT' : '');
  const pos = v => v > 0 ? t('paper.long') + ' ' + qf(v) : v < 0 ? t('paper.short') + ' ' + qf(v) : t('paper.flat');
  let main;
  if (!o.dq) main = `<div class="ord-l"><b>${t('ord.none')}</b><span>${t('paper.pos')}: ${pos(o.q)}</span></div>`;
  else {
    const kind = !o.q ? (o.after > 0 ? (x.margin ? 'ord.mBuy' : 'ord.buy') : 'ord.mSell') : !o.after ? (o.q > 0 ? (x.margin ? 'ord.mCloseL' : 'ord.sell') : 'ord.mCloseS')
      : Math.sign(o.q) !== Math.sign(o.after) ? 'ord.flip' : Math.abs(o.after) > Math.abs(o.q) ? 'ord.add' : 'ord.reduce';
    main = `<div class="ord-l"><b class="${o.dq > 0 ? 'up' : 'dn'}">${t(kind)} ${qf(o.dq)}</b><span>${t('ord.mkt')}</span></div>
      <div class="ord-l"><span>${t('ord.after')}</span><span>${pos(o.after)}</span></div>`;
  }
  const side = o.after > 0 ? t('ord.sell') : t('ord.buy'), rl = (k, v) => `<div class="ord-l"><span>${t(k)}</span><span>${side} ${qf(o.after)} @ ${o.est ? '≈' : ''}${pf(v)}</span></div>`;
  const rest = o.after ? (o.stop ? rl('ord.stop', o.stop) : '') + (o.take ? rl('ord.take', o.take) : '') : '';
  return `<div class="ord"><div class="ord-h">${t('ord.h', { d: dstr(o.date) })}</div>${main}${rest}
    <div class="ord-f"><small>${t('ord.note')}${o.est && (o.stop || o.take) ? ' ' + t('ord.est') : ''}</small><button type="button" class="mbtn" data-copy="${x.id}">${t('ord.copy')}</button></div></div>`;
}
function renderPaper() {
  if (!CFG) return;
  const a = loadP(), el = $('#plist'); updCnt(); renderReport();
  if (!a.length) { el.innerHTML = `<div class="pempty">${t('paper.empty')}</div>`; $('#paperUpd').textContent = ''; return; }
  let newest = '';
  el.innerHTML = a.map(x => {
    const m = CFG.markets.find(q => q.id === x.market), it = m.sym.find(q => q.s === x.sym) || { s: x.sym, ja: x.sym, en: x.sym }, ev = paperEval(x);
    const head = `<div class="pc-h"><b>${esc(x.name)}</b><small>${esc(symName(it))} · ${t('mk.' + x.market)}${x.margin ? ' · ' + t('acct.margin') + ' ' + nf(x.lev, x.lev % 1 ? 1 : 0) + '×' : ''}</small></div>`;
    if (!ev) return `<div class="pc">${head}<div class="row">${t('data.loading')}</div></div>`;
    if (ev.d.upd && ev.d.upd > newest) newest = ev.d.upd;
    const live = ev.d.live ? ` <span class="live">LIVE</span>` : '';
    const posTxt = q => q > 0 ? t('paper.long') : q < 0 ? t('paper.short') : t('paper.flat');
    const stop = `<button type="button" class="mbtn" data-stop="${x.id}">${t('paper.stop')}</button>`;
    if (ev.wait) return `<div class="pc">${head}<div class="big">${yen(x.cap || CAP0)}</div><div class="row"><span>${t('paper.start', { d: dstr(x.start) })}${live}</span></div><div class="row"><span>${t('paper.wait')}</span></div>${orderHTML(x, ev.order, m)}${stop}</div>`;
    const M = ev.r.M, HM = ev.h.M, n = ev.r.r.eq.length;
    return `<div class="pc">${head}<div class="big ${cls(M.ret)}">${yen(M.final)}</div>
      <div class="row"><span>${t('paper.start', { d: dstr(x.start) })} · ${t('paper.days', { n })}${live}</span><b class="${cls(M.ret)}">${pct(M.ret, 2)}</b></div>
      <div class="row"><span>${t('paper.vs')}</span><b class="${cls(HM.ret)}">${pct(HM.ret, 2)}</b></div>
${ev.g ? `<div class="row"><span>${t('rep.with')}</span><b class="${cls(ev.g.M.ret)}">${pct(ev.g.M.ret, 2)}</b></div>` : ''}
      <div class="row"><span>${t('paper.pos')}</span><b>${posTxt(ev.r.r.q)}</b></div>
      <canvas height="70" style="height:70px" data-pc="${x.id}"></canvas>${orderHTML(x, ev.order, m)}${stop}</div>`;
  }).join('');
  $('#paperUpd').textContent = newest ? t('paper.upd', { d: newest.replace('T', ' ').slice(0, 16) + ' UTC' }) : '';
  a.forEach(x => { const cv = el.querySelector(`canvas[data-pc="${x.id}"]`); if (!cv) return; const ev = paperEval(x); if (!ev || ev.wait) return; mini(cv, ev.r.r.eq, ev.h.r.eq, ev.cap); });
}
// the latest market report (written every weekday morning, Japan time) and its view per market
function renderReport() {
  const box = $('#repBox'), R = (REPS || []).slice().sort((x, y) => y.d - x.d)[0];
  if (!R) { box.innerHTML = `<h3>${t('rep.h')}</h3><p class="dim">${t('rep.none')}</p>`; return; }
  const chip = id => { const v = R.v && R.v[id]; return v === undefined ? '' : `<span class="rv ${v > 0 ? 'bull' : v < 0 ? 'bear' : ''}">${t('mk.' + id)}<b>${t(v > 0 ? 'rep.bull' : v < 0 ? 'rep.bear' : 'rep.neutral')}</b></span>`; };
  box.innerHTML = `<h3>${t('rep.h')}<small>${dstr(R.d)}</small></h3><div class="rvs">${CFG.markets.map(m => chip(m.id)).join('')}</div><p>${esc(lang === 'ja' ? R.ja || R.en || '' : R.en || R.ja || '')}</p><p class="dim">${t('rep.note', { n: REPS.length })}</p>`;
}
function mini(cv, e1, e2, CAP) {
  const { g, w, h } = canvas(cv); let lo = CAP, hi = CAP;
  for (const arr of [e1, e2]) for (const v of arr) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const pad = (hi - lo) * .1 || CAP * .01; lo -= pad; hi += pad;
  const X = i => 2 + (w - 4) * (e1.length > 1 ? i / (e1.length - 1) : 1), Y = v => h - 4 - (v - lo) / (hi - lo) * (h - 8);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(0, Y(CAP)); g.lineTo(w, Y(CAP)); g.stroke();
  const line = (arr, col, dash) => { g.strokeStyle = col; g.lineWidth = 1.8; g.setLineDash(dash ? [4, 3] : []); g.beginPath(); g.moveTo(X(0) - (arr.length < 2 ? w : 0), Y(CAP)); arr.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); };
  line(e2, '#9fb0ba', true); line(e1, '#4fd8bd'); g.setLineDash([]);
}
$('#plist').addEventListener('click', e => {
  const cp = e.target.closest('[data-copy]');
  if (cp) { const x = loadP().find(z => z.id === cp.dataset.copy), ev = x && paperEval(x); if (!ev || ev.wait) return;
    const txt = orderJSON(x, ev.order), done = () => { cp.textContent = t('ord.copied'); setTimeout(() => { cp.textContent = t('ord.copy'); }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => {}); return; }
  const b = e.target.closest('[data-stop]'); if (!b) return; saveP(loadP().filter(x => x.id !== b.dataset.stop)); renderPaper(); });
// live crypto: refresh every minute while the paper page is visible
setInterval(() => { if (document.hidden || !$('#pg-paper').classList.contains('on')) return; if (loadP().some(x => x.market === 'crypto')) refreshPaper(true); }, 60000);

// ---------- how it works ----------
function renderAbout() {
  const fams = [...E.EVOLVE.filter(f => f !== 'mky'), ...E.CTXFAM, 'mky', 'hold'].map(f => `<li><b>${E.LABEL[f]}</b> ${t('fam.' + f)} — ${t('famd.' + f)}</li>`).join('');
  $('#about').innerHTML = ['a1', 'a2', 'a3', 'a4', 'am', 'ai', 'ae', 'ar', 'a5'].map(k => `<section><h3>${t(k + '.h')}</h3><p>${t(k + '.p', { n: E.EVOLVE.length - 1, m: E.EVOLVE.length - 1 + E.CTXFAM.length })}</p>${k === 'a2' ? `<p>${t('a2.c')}</p><ul>${fams}</ul>` : ''}</section>`).join('')
    + `<section class="disc"><h3>${t('a6.h')}</h3><p>${t('a6.p')}</p></section>`;
}

// ---------- start ----------
(async () => {
  try { CFG = await D.config(); } catch (e) { $('#emptyTxt').textContent = t('data.err'); return; }
  applyLang(); updCnt();
  refreshPaper();
})();
})();
