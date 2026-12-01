/* さんすうクロス — the page (home, play, rules tour, rankings). claude/mathcross-spec.md */
(function () {
'use strict';
const E = window.MathCrossEngine, PL = window.MathCrossPools, I18N = window.MATHCROSS_I18N, ON = window.MathCrossOnline;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANG_NAME = { ja: '日本語', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Indonesian', hi: 'हिन्दी', ar: 'العربية' };
const KEY = 'aicoding-mathcross', PZK = 'aicoding-mathcross-pz', DLK = 'aicoding-mathcross-daily', RSK = 'aicoding-mathcross-rules-seen';
const J = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const S = Object.assign({ set: {}, dl: {}, free: { diff: 'easy', shape: 'auto' }, ta: {}, cur: {}, best: {} }, J(KEY) || {});
S.set = Object.assign({ input: 'tile', mist: true, eqok: true, snd: true, skin: 'paper', lang: null }, S.set);
const save = () => W(KEY, S);
const PZ = J(PZK) || {};   // 'chapter:i' → stars
const savePz = () => W(PZK, PZ);

/* ---------- language ---------- */
function detect() {
  const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS.includes(q)) return q;
  if (S.set.lang && LANGS.includes(S.set.lang)) return S.set.lang;
  try { const a = (JSON.parse(localStorage.getItem('atlas-v1') || '{}') || {}).lang; if (a && LANGS.includes(a)) return a; } catch (e) {}
  for (const l of navigator.languages || [navigator.language || 'ja']) {
    const x = String(l).toLowerCase();
    if (x.startsWith('zh')) return /tw|hk|hant/.test(x) ? 'zh-TW' : 'zh';
    const b = x.slice(0, 2); if (LANGS.includes(b)) return b;
  }
  return 'en';
}
let lang = detect();
const t = (k, v) => { const d = I18N[k]; let s = d ? (d[lang] != null ? d[lang] : d.en != null ? d.en : '') : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  document.title = t('title') + ' — ' + t('series');
}

/* ---------- small helpers ---------- */
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const fmtT = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + pad2(m) : m) + ':' + pad2(s % 60); };
const dateLabel = ds => { try { return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(ds + 'T00:00:00')); } catch (e) { return ds; } };
const OPS = E.OPS_TXT;
const LV = { e: 'easy', m: 'normal', h: 'hard' };
const DIFF_NAME = d => t('d.' + d);
let toastT = 0;
function toast(s, ms) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms || 2200); }
const SVG = {
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 3h5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>',
  l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M20 5H9l-6 7 6 7h11z"/><path d="M13 9l5 6M18 9l-5 6"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const medal = (c, on) => `<svg class="md" viewBox="0 0 40 40"><path d="M13 2h6l-3 12h-6zM21 2h6l4 12h-6z" fill="${on ? '#c8483a' : '#c9c1b2'}"/><circle cx="20" cy="25" r="12" fill="${on ? c : '#ddd5c4'}"/><circle cx="20" cy="25" r="8.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><path d="M20 19.5l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.9-3.4 1.9.7-3.8-2.8-2.6 3.8-.5z" fill="#fff" fill-opacity="${on ? .9 : .7}"/></svg>`;
const MED = { e: '#c48451', m: '#a7b3c2', h: '#e3b043' };

/* ---------- sound ---------- */
const SFX = (() => {
  let C = null;
  const ac = () => { if (!S.set.snd || document.hidden) return null; try { C = C || new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
  function tone(f, dur, vol, type, d = 0, f2) { const c = ac(); if (!c) return; const t0 = c.currentTime + d, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .006); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + .02); }
  document.addEventListener('visibilitychange', () => { if (C) { if (document.hidden) C.suspend(); else C.resume(); } });
  return {
    tap: () => tone(880, .05, .05, 'triangle'),
    put: () => { tone(1250, .05, .06, 'triangle'); tone(620, .07, .04, 'sine', .01); },
    eq: () => { tone(988, .1, .05, 'sine'); tone(1319, .14, .05, 'sine', .07); },
    no: () => tone(260, .14, .05, 'triangle', 0, 200),
    clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .32, .06, 'sine', i * .09)),
    good: () => { tone(784, .18, .06, 'sine'); tone(1047, .3, .06, 'sine', .14); },
  };
})();

/* ---------- the board (play and the rules tour) ---------- */
function Board(el, P, o) {
  o = o || {};
  const B = E.model(P), Wc = P.W, Hc = P.H;
  el.innerHTML = '';
  el.style.gridTemplateColumns = Array.from({ length: Wc }, (_, c) => c % 2 ? 'var(--uo)' : 'var(--un)').join(' ');
  el.style.gridTemplateRows = Array.from({ length: Hc }, (_, r) => r % 2 ? 'var(--uo)' : 'var(--un)').join(' ');
  const cellAt = {}, nodeEl = [], eqCells = B.eqs.map(() => []);
  B.eqs.forEach((e, k) => e.cells.forEach(([r, c], tt) => {
    const key = r * Wc + c;
    if (tt % 2 === 0) { eqCells[k].push(key); return; }
    const d = document.createElement('div'); const isEq = tt === e.cells.length - 2;
    d.className = 'c op' + (isEq ? ' eq' : ''); d.textContent = isEq ? '=' : OPS[P.ops[k][(tt - 1) / 2]];
    d.style.gridArea = `${r + 1}/${c + 1}`; el.appendChild(d); cellAt[key] = d; eqCells[k].push(key);
  }));
  B.nodes.forEach(([r, c], v) => {
    const d = document.createElement('div'), g = P.given[v] != null;
    d.className = 'c num' + (g ? '' : ' bl'); d.dataset.v = v; d.style.gridArea = `${r + 1}/${c + 1}`;
    if (g) { d.textContent = P.given[v]; if (P.given[v] >= 100) d.classList.add(P.given[v] >= 1000 ? 'v4' : 'v3'); }
    else d.setAttribute('role', 'gridcell');
    el.appendChild(d); nodeEl[v] = d; cellAt[r * Wc + c] = d;
  });
  const nn = (Wc + 1) / 2, no = (Wc - 1) / 2, mn = (Hc + 1) / 2, mo = (Hc - 1) / 2, OR = .62;
  function fit(w, h) {
    const padF = .42, ux = w / (nn + OR * no + 2 * padF), uy = h / (mn + OR * mo + 2 * padF);
    const u = Math.max(16, Math.min(o.max || 88, Math.floor(Math.min(ux, uy))));
    el.style.setProperty('--un', u + 'px'); el.style.setProperty('--uo', Math.round(u * OR) + 'px'); el.style.setProperty('--u', u + 'px');
    el.style.setProperty('--fn', Math.round(u * .54) + 'px'); el.style.setProperty('--fo', Math.round(u * .46) + 'px'); el.style.setProperty('--fm', Math.max(9, Math.round(u * .25)) + 'px'); el.style.setProperty('--bp', Math.round(u * padF) + 'px');
    return u;
  }
  return { B, el, nodeEl, cellAt, eqCells, fit };
}

/* ---------- puzzle sources ---------- */
let DAILY = null, STAGES = null;
const getJSON = (u, k) => fetch(u + '?v=1').then(r => r.json());
async function dailyPuzzle(ds, lv) {
  try { DAILY = DAILY || await getJSON('daily.json'); const k = Math.round((Date.parse(ds + 'T00:00:00Z') - Date.parse(DAILY.from + 'T00:00:00Z')) / 864e5); if (k >= 0 && k < DAILY.days.length) return E.decode(DAILY.days[k][['e', 'm', 'h'].indexOf(lv)]); } catch (e) {}
  // beyond the file: the same recipe as tools/mathcross-build.js
  const [diff, shapes] = PL.DAILY[lv];
  for (let salt = 0; salt < 30; salt++) { const R = E.rngOf(`mx-daily:${ds}:${lv}:s${salt}`), shape = shapes[Math.floor(R() * shapes.length)]; const p = E.generate({ diff, shape, seed: `mx-daily:${ds}:${lv}:${salt}` }); if (p && p.meta.ok) return p; }
  return E.generate({ diff, seed: ds + lv });
}
async function stagePuzzle(c, i) { STAGES = STAGES || await getJSON('stages.json'); return E.decode(STAGES.chapters[c][i]); }

/* ---------- progress ---------- */
const chStars = c => { let n = 0, cl = 0; for (let i = 0; i < PL.PER; i++) { const s = PZ[PL.CHAPTERS[c].id + ':' + i] || 0; n += s; if (s) cl++; } return { stars: n, clear: cl }; };
const chOpen = c => c === 0 || chStars(c - 1).clear >= PL.NEED;
const stOpen = (c, i) => chOpen(c) && (i === 0 || (PZ[PL.CHAPTERS[c].id + ':' + (i - 1)] || 0) > 0);
const nextStage = () => { for (let c = 0; c < PL.CHAPTERS.length; c++) { if (!chOpen(c)) break; for (let i = 0; i < PL.PER; i++) if (!PZ[PL.CHAPTERS[c].id + ':' + i]) return [c, i]; } let c = 0; while (c + 1 < PL.CHAPTERS.length && chOpen(c + 1)) c++; return [c, PL.PER - 1]; };
const totalStars = () => Object.values(PZ).reduce((a, v) => a + (+v || 0), 0);
const parTime = P => Math.round((20 + P.meta.blanks * ({ easy: 7, normal: 10, hard: 13, order: 12, expert: 16 }[P.diff] || 10)) / 5) * 5000;
function dailyStreak(ds) {   // the common daily record ('aicoding-mathcross-daily': days, streak, best, last) — today's puzzles only
  const D = J(DLK) || { days: {}, streak: 0, best: 0 }; if (D.days[ds]) return;
  const y = ymd(new Date(Date.parse(ds + 'T00:00:00') - 864e5));
  D.streak = D.last === y ? (D.streak || 0) + 1 : 1; D.best = Math.max(D.best || 0, D.streak); D.days[ds] = 1; D.last = ds; W(DLK, D);
}
const streakNow = () => { const D = J(DLK); if (!D || !D.last) return 0; const y = ymd(new Date(Date.now() - 864e5)); return D.last === today() || D.last === y ? D.streak : 0; };
function playerName() {
  if (S.name) return S.name;
  try { const a = J('atlas-v1'); if (a && a.name) return String(a.name).slice(0, 12); } catch (e) {}
  try { const s = J('mainichi-sudoku-v1'); if (s && s.prof && s.prof.name) return s.prof.name; } catch (e) {}
  return '';
}

/* ---------- home ---------- */
let calYM = null, freeSel = null;
function shapeSvg(shape, size) {
  const B = E.build(shape), w = B.W, h = B.H, m = Math.max(w, h), u = 100 / m, ox = (m - w) * u / 2, oy = (m - h) * u / 2;
  let s = `<svg viewBox="-4 -4 108 108" width="${size || 56}" height="${size || 56}">`;
  B.eqs.forEach(e => e.cells.forEach(([r, c], k) => { const x = ox + c * u, y = oy + r * u; s += k % 2 ? `<rect x="${x + u * .3}" y="${y + u * .3}" width="${u * .4}" height="${u * .4}" rx="${u * .1}" fill="var(--ink3)" opacity=".6"/>` : ''; }));
  B.nodes.forEach(([r, c]) => { s += `<rect x="${ox + c * u + u * .06}" y="${oy + r * u + u * .06}" width="${u * .88}" height="${u * .88}" rx="${u * .18}" fill="var(--accent)"/>`; });
  return s + '</svg>';
}
function renderHome() {
  const ds = today(), D = S.dl[ds] || {}, st = streakNow();
  const RS = localStorage.getItem(RSK) === '1';
  $('#dailyCard').innerHTML = `${RS ? '' : `<div class="chbar" style="background:color-mix(in srgb,var(--accent) 10%,var(--card2))"><span style="flex:1;font-weight:700;font-size:14.5px">${esc(t('firstTime'))}</span><button class="btn pri" id="hRules" type="button">${esc(t('seeRules'))}</button></div>`}
    <h2>${SVG.cal}${esc(t('daily'))}</h2>
    <p class="sub"><span>${esc(dateLabel(ds))}</span><span class="chip fire">🔥 ${esc(st ? t('streak', { n: st }) : t('streak0'))}</span></p>
    <div class="lvrow">${['e', 'm', 'h'].map(lv => { const r = D[lv]; return `<button class="lv ${lv}${r ? ' done' : ''}" type="button" data-lv="${lv}">${medal(MED[lv], !!r)}<b>${esc(t('lv.' + lv))}</b><small>${r ? esc(fmtT(r.t)) : esc(t('lvs.' + lv))}</small>${r ? '<span class="tick">✓</span>' : ''}</button>`; }).join('')}</div>
    <div class="row"><button class="btn wide" id="hRank" type="button">${SVG.trophy}${esc(t('ranking'))}</button></div>`;
  const [nc, ni] = nextStage(), CH = PL.CHAPTERS[nc], cs = chStars(nc);
  $('#stageCard').innerHTML = `<h2>${SVG.book}${esc(t('stages'))}</h2><p class="sub">${esc(t('stagesSub', { n: PL.CHAPTERS.length * PL.PER }))}<span class="chip">★ ${totalStars()} / ${PL.CHAPTERS.length * PL.PER * 3}</span></p>
    <div class="chbar"><span class="ci" style="background:${CH.color}">${nc + 1}</span><div style="flex:1;min-width:0"><b>${esc(t('ch.' + CH.id))}</b><small>${esc(t('chd.' + CH.id))}</small><div class="prog"><i style="width:${cs.clear / PL.PER * 100}%"></i></div></div></div>
    <div class="row" style="margin:0 0 12px"><button class="btn pri wide" id="hCont" type="button">${SVG.play}${esc(t('stageN', { c: nc + 1, n: ni + 1 }))}</button></div>
    <div class="chgrid">${PL.CHAPTERS.map((ch, c) => { const o = chOpen(c), x = chStars(c); return `<button class="chb${o ? '' : ' lock'}" type="button" data-ch="${c}"><i style="background:${ch.color}">${o ? c + 1 : '🔒'}</i>${esc(t('ch.' + ch.id))}<span style="font-family:var(--num)">${x.clear}/${PL.PER}</span></button>`; }).join('')}</div>`;
  const FD = ['easy', 'normal', 'hard', 'order', 'expert'];
  freeSel = freeSel || { diff: S.free.diff || 'easy', shape: S.free.shape || 'auto' };
  const pool = PL.SHAPES[freeSel.diff];
  if (freeSel.shape !== 'auto' && !pool.includes(freeSel.shape)) freeSel.shape = 'auto';
  $('#freeCard').innerHTML = `<h2>${SVG.dice}${esc(t('free'))}</h2><p class="sub">${esc(t('freeSub'))}</p>
    <div class="seg" id="fDiff">${FD.map(d => `<button type="button" data-d="${d}" class="${freeSel.diff === d ? 'on' : ''}">${esc(DIFF_NAME(d))}</button>`).join('')}</div>
    <div class="lbl">${esc(t('shape'))}</div>
    <div class="shgrid" id="fShape"><button type="button" class="shb${freeSel.shape === 'auto' ? ' on' : ''}" data-s="auto">${esc(t('auto'))}</button>${pool.map(s => `<button type="button" class="shb${freeSel.shape === s ? ' on' : ''}" data-s="${s}" title="${esc(s)}">${shapeSvg(E.SHAPES[s][0])}</button>`).join('')}</div>
    <div class="row"><button class="btn pri wide" id="fGo" type="button">${SVG.play}${esc(t('start'))}</button></div>`;
  const tb = S.ta.best;
  $('#taCard').innerHTML = `<h2>${SVG.clock}${esc(t('ta'))}</h2><p class="sub">${esc(t('taSub'))}</p>
    <div class="tabig"><small style="color:var(--ink2);font-weight:800">${esc(t('best'))}</small><b>${tb ? esc(fmtT(tb)) : '--:--'}</b></div>
    <div class="row"><button class="btn pri wide" id="taGo" type="button">${SVG.play}${esc(t('start'))}</button></div>`;
  renderCal();
  // events
  document.querySelectorAll('#dailyCard .lv').forEach(b => b.onclick = () => startDaily(ds, b.dataset.lv));
  $('#hRank').onclick = () => openRank(ds);
  const hr = $('#hRules'); if (hr) hr.onclick = openRules;
  $('#hCont').onclick = () => startStage(nc, ni);
  document.querySelectorAll('#stageCard .chb').forEach(b => b.onclick = () => openStages(+b.dataset.ch));
  document.querySelectorAll('#fDiff button').forEach(b => b.onclick = () => { freeSel.diff = b.dataset.d; SFX.tap(); renderHome(); });
  document.querySelectorAll('#fShape .shb').forEach(b => b.onclick = () => { freeSel.shape = b.dataset.s; SFX.tap(); document.querySelectorAll('#fShape .shb').forEach(x => x.classList.toggle('on', x === b)); });
  $('#fGo').onclick = () => { S.free = { diff: freeSel.diff, shape: freeSel.shape }; save(); startFree(); };
  $('#taGo').onclick = startTA;
}
function renderCal() {
  const now = new Date(), first = new Date('2026-12-01T00:00:00');
  if (!calYM) calYM = [now.getFullYear(), now.getMonth()];
  const [y, m] = calYM, d1 = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = d1.getDay();
  let title; try { title = new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long' }).format(d1); } catch (e) { title = y + '-' + pad2(m + 1); }
  const wds = []; for (let k = 0; k < 7; k++) { try { wds.push(new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2026, 10, 29 + k))); } catch (e) { wds.push('SMTWTFS'[k]); } }
  let cells = wds.map(w => `<span class="wd">${esc(w)}</span>`).join('');
  for (let k = 0; k < lead; k++) cells += '<span></span>';
  const td = today();
  for (let d = 1; d <= days; d++) {
    const ds = y + '-' + pad2(m + 1) + '-' + pad2(d), r = S.dl[ds] || {}, ok = ds <= td && new Date(ds + 'T00:00:00') >= first;
    cells += `<button type="button" data-d="${ds}" class="${ds === td ? 'today' : ''}" ${ok ? '' : 'disabled'}>${d}<span class="dots">${['e', 'm', 'h'].map(l => `<i class="${l}${r[l] ? ' on' : ''}"></i>`).join('')}</span></button>`;
  }
  const prevOk = new Date(y, m, 1) > first, nextOk = new Date(y, m + 1, 1) <= now;
  $('#calCard').innerHTML = `<h2>${SVG.cal}${esc(t('calendar'))}</h2><p class="sub">${esc(t('calSub'))}</p><div class="calh"><button type="button" id="cPrev" ${prevOk ? '' : 'disabled style="opacity:.3"'} aria-label="prev">${lang === 'ar' ? SVG.r : SVG.l}</button><b>${esc(title)}</b><button type="button" id="cNext" ${nextOk ? '' : 'disabled style="opacity:.3"'} aria-label="next">${lang === 'ar' ? SVG.l : SVG.r}</button></div><div class="calg">${cells}</div>`;
  $('#cPrev').onclick = () => { if (!prevOk) return; calYM = m ? [y, m - 1] : [y - 1, 11]; renderCal(); };
  $('#cNext').onclick = () => { if (!nextOk) return; calYM = m === 11 ? [y + 1, 0] : [y, m + 1]; renderCal(); };
  document.querySelectorAll('#calCard .calg button[data-d]').forEach(b => b.onclick = () => pickDay(b.dataset.d));
}
function pickDay(ds) {
  const r = S.dl[ds] || {};
  dialog(`<div class="dh"><h3>${esc(dateLabel(ds))}</h3></div><div class="db"><div class="lvrow">${['e', 'm', 'h'].map(lv => `<button class="lv ${lv}${r[lv] ? ' done' : ''}" type="button" data-lv="${lv}">${medal(MED[lv], !!r[lv])}<b>${esc(t('lv.' + lv))}</b><small>${r[lv] ? esc(fmtT(r[lv].t)) : esc(t('lvs.' + lv))}</small></button>`).join('')}</div>${ds !== today() ? `<p class="note">${esc(t('pastNote'))}</p>` : ''}</div><div class="df"><button class="btn" type="button" data-x>${esc(t('close'))}</button></div>`);
  document.querySelectorAll('#dlg .lv').forEach(b => b.onclick = () => { closeDlg(); startDaily(ds, b.dataset.lv); });
}

/* ---------- dialogs ---------- */
let dlgClose = null;
function dialog(html, cls, onClose) {
  const ov = $('#ov'), d = $('#dlg'); d.className = 'dlg' + (cls ? ' ' + cls : ''); d.innerHTML = html; ov.hidden = false; dlgClose = onClose || null;
  d.querySelectorAll('[data-x]').forEach(b => b.onclick = closeDlg);
  ov.onclick = e => { if (e.target === ov) closeDlg(); };
  return d;
}
function closeDlg() { const ov = $('#ov'); if (ov.hidden) return; ov.hidden = true; $('#dlg').innerHTML = ''; const f = dlgClose; dlgClose = null; if (f) f(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ov').hidden && !tourOn) closeDlg(); });

function openSettings() {
  const row = (k, lbl) => `<div class="setrow"><span>${esc(t(lbl))}</span><button type="button" class="tog${S.set[k] ? ' on' : ''}" data-k="${k}" aria-pressed="${!!S.set[k]}"></button></div>`;
  dialog(`<div class="dh"><h3>${esc(t('settings'))}</h3></div><div class="db">
    <div class="setrow"><span>${esc(t('input'))}</span><div class="seg" style="margin:0;flex:none"><button type="button" data-in="tile" class="${S.set.input === 'tile' ? 'on' : ''}">${esc(t('tiles'))}</button><button type="button" data-in="key" class="${S.set.input === 'key' ? 'on' : ''}">${esc(t('keypad'))}</button></div></div>
    ${row('mist', 'setMist')}${row('eqok', 'setEqok')}${row('snd', 'sound')}
    <div class="setrow"><span>${esc(t('skin'))}</span><div class="seg" style="margin:0;flex:none"><button type="button" data-sk="paper" class="${S.set.skin !== 'night' ? 'on' : ''}">${esc(t('paper'))}</button><button type="button" data-sk="night" class="${S.set.skin === 'night' ? 'on' : ''}">${esc(t('night'))}</button></div></div>
    <div class="setrow" style="border:0;padding-bottom:0"><span>${esc(t('rankName'))}</span></div><div class="namein"><input id="nmIn" maxlength="12" value="${esc(playerName())}" placeholder="${esc(t('namePh'))}"><button class="btn" type="button" id="nmOk">${esc(t('ok'))}</button></div><p class="note">${esc(t('nameNote'))}</p>
    <div class="setrow" style="border:0;padding-bottom:0"><span>${esc(t('language'))}</span></div><div class="langs">${LANGS.map(l => `<button type="button" data-l="${l}" class="${l === lang ? 'on' : ''}">${LANG_NAME[l]}</button>`).join('')}</div>
  </div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, '', () => { renderHome(); if (G) { G.redraw(); } });
  const d = $('#dlg');
  d.querySelectorAll('.tog').forEach(b => b.onclick = () => { S.set[b.dataset.k] = !S.set[b.dataset.k]; b.classList.toggle('on', S.set[b.dataset.k]); save(); SFX.tap(); if (G) G.redraw(); });
  d.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { S.set.input = b.dataset.in; save(); d.querySelectorAll('[data-in]').forEach(x => x.classList.toggle('on', x === b)); if (G) G.redraw(); });
  d.querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { S.set.skin = b.dataset.sk; save(); document.documentElement.dataset.skin = S.set.skin; d.querySelectorAll('[data-sk]').forEach(x => x.classList.toggle('on', x === b)); });
  d.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lang = b.dataset.l; S.set.lang = lang; save(); applyLang(); closeDlg(); openSettings(); });
  $('#nmOk').onclick = () => { const v = $('#nmIn').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (v) { S.name = v; save(); toast(t('saved')); } };
}

/* ---------- rankings ---------- */
const avColor = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 45% 55%)`; };
function openRank(ds, lv0) {
  let tab = lv0 || 'e';
  dialog(`<div class="dh"><h3>${esc(t('ranking'))}</h3></div><div class="tabs" id="rkTabs">${['e', 'm', 'h'].map(l => `<button type="button" data-t="${l}">${esc(t('lv.' + l))}</button>`).join('')}<button type="button" data-t="s">★ ${esc(t('stages'))}</button></div><div class="db" id="rkBody"></div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, 'big');
  const show = async () => {
    document.querySelectorAll('#rkTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const body = $('#rkBody'); body.innerHTML = `<p class="note">${tab === 's' ? esc(t('rkStars')) : esc(dateLabel(ds))}</p><p class="note">${esc(t('loading'))}</p>`;
    if (!ON || !ON.available) { body.innerHTML = `<p class="note">${esc(t('rkOff'))}</p>`; return; }
    const r = tab === 's' ? await ON.topStars(50) : await ON.topDaily(ds, tab, 50);
    if (r.off) { body.innerHTML = `<p class="note">${esc(t('rkOff'))}</p>`; return; }
    const L = r.list || [];
    body.innerHTML = `<p class="note">${tab === 's' ? esc(t('rkStars')) : esc(dateLabel(ds)) + ' · ' + esc(t('rkRule'))}</p>` + (L.length ? `<ol class="rk">${L.map((x, k) => `<li class="${x.uid === r.uid ? 'me' : ''}"><span class="no">${k + 1}</span><span class="av" style="background:${avColor(x.n)}">${esc(String(x.n || '?').slice(0, 1))}</span><span class="nm">${esc(x.n)}${x.uid === r.uid ? ' · ' + esc(t('you')) : ''}</span><span class="tm">${tab === 's' ? '★ ' + (x.s | 0) : esc(fmtT(x.t))}</span></li>`).join('')}</ol>` : `<p class="note">${esc(t('rkEmpty'))}</p>`);
  };
  document.querySelectorAll('#rkTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; show(); });
  show();
}

/* ---------- stage map ---------- */
function openStages(c0) {
  let c = c0 || 0;
  dialog(`<div class="dh"><h3>${esc(t('stages'))}</h3></div><div class="chtabs" id="stTabs"></div><div class="db" id="stBody"></div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, 'big');
  const show = () => {
    $('#stTabs').innerHTML = PL.CHAPTERS.map((ch, k) => `<button type="button" data-c="${k}" class="${k === c ? 'on' : ''}${chOpen(k) ? '' : ' lock'}"><i style="background:${ch.color}">${chOpen(k) ? k + 1 : '🔒'}</i>${esc(t('ch.' + ch.id))}</button>`).join('');
    const ch = PL.CHAPTERS[c], o = chOpen(c), x = chStars(c);
    const [nc, ni] = nextStage();
    $('#stBody').innerHTML = `<div class="chbar"><span class="ci" style="background:${ch.color}">${c + 1}</span><div style="flex:1;min-width:0"><b>${esc(t('ch.' + ch.id))}</b><small>${esc(t('chd.' + ch.id))} · ${esc(DIFF_NAME(ch.diff))}</small><div class="prog"><i style="width:${x.clear / PL.PER * 100}%"></i></div></div><span class="chip">★ ${x.stars}</span></div>
      ${o ? '' : `<p class="note">🔒 ${esc(t('lockNote', { n: PL.NEED, c }))}</p>`}
      <div class="stgrid">${Array.from({ length: PL.PER }, (_, i) => { const s = PZ[ch.id + ':' + i] || 0, op = stOpen(c, i); return `<button type="button" class="stb${op ? '' : ' lock'}${nc === c && ni === i && !s ? ' next' : ''}" data-i="${i}" ${op ? '' : 'disabled'}>${op ? i + 1 : '🔒'}<small>${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></small></button>`; }).join('')}</div>
      <p class="note">${esc(t('starNote'))}</p>`;
    document.querySelectorAll('#stTabs button').forEach(b => b.onclick = () => { c = +b.dataset.c; show(); });
    document.querySelectorAll('#stBody .stb').forEach(b => b.onclick = () => { if (b.disabled) return; closeDlg(); startStage(c, +b.dataset.i); });
    const on = $('#stTabs .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  show();
}

/* ---------- play ---------- */
let G = null;
function showView(v) { $('#home').hidden = v !== 'home'; $('#play').hidden = v !== 'play'; document.body.classList.toggle('playing', v === 'play'); if (v === 'home') { G && G.stop(); G = null; renderHome(); scrollTo(0, 0); } }
async function startDaily(ds, lv) { const P = await dailyPuzzle(ds, lv); play({ key: `d:${ds}:${lv}`, mode: 'daily', ds, lv, P, title: t('daily') + ' · ' + t('lv.' + lv), sub: dateLabel(ds) }); }
async function startStage(c, i) { if (!stOpen(c, i)) return; const P = await stagePuzzle(c, i); const ch = PL.CHAPTERS[c]; play({ key: `s:${c}:${i}`, mode: 'stage', c, i, P, title: t('stageN', { c: c + 1, n: i + 1 }), sub: t('ch.' + ch.id) + ' · ' + t('target', { t: fmtT(parTime(P)) }) }); }
function genFree(diff, shape) {
  const pool = PL.SHAPES[diff], sh = shape && shape !== 'auto' ? shape : (Math.random() < .25 ? null : pool[Math.floor(Math.random() * pool.length)]);
  for (let k = 0; k < 6; k++) { const p = E.generate({ diff, shape: sh || undefined }); if (p && p.meta.ok) return p; }
  return E.generate({ diff, shape: pool[0] });
}
function startFree(resume) {
  const sv = S.cur.f;
  if (resume !== false && sv && sv.P && !sv.done) return play({ key: 'f', mode: 'free', P: E.decode(sv.P), title: t('free') + ' · ' + DIFF_NAME(E.decode(sv.P).diff), sub: t('freeSub2') });
  toast(t('making'), 900);
  setTimeout(() => { const P = genFree(S.free.diff, S.free.shape); delete S.cur.f; play({ key: 'f', mode: 'free', P, title: t('free') + ' · ' + DIFF_NAME(P.diff), sub: t('freeSub2') }); }, 30);
}
function startTA() {
  const list = ['easy', 'easy', 'normal', 'normal', 'normal'].map((d, k) => E.generate({ diff: d, shape: (k < 2 ? ['ibeam', 'hbar', 'cup', 'zig', 'ring'] : ['ring', 'ibeam', 'zig', 'stairs', 'ladder'])[Math.floor(Math.random() * 5)] }));
  const ta = { list, i: 0, total: 0 };
  playTA(ta);
}
function playTA(ta) { play({ key: 'ta', mode: 'ta', ta, P: ta.list[ta.i], title: t('ta') + ' ' + (ta.i + 1) + '/5', sub: t('taSub'), t0: ta.total }); }

function play(o) {
  if (G) G.stop();
  G = new Game(o); showView('play'); G.start();
}
function Game(o) {
  const P = o.P, self = this, B = E.model(P);
  const blanks = []; for (let v = 0; v < P.given.length; v++) if (P.given[v] == null) blanks.push(v);
  const sv = o.mode !== 'ta' && S.cur[o.key] && S.cur[o.key].P === E.encode(P) ? S.cur[o.key] : null;
  let cur = sv ? sv.cur.slice() : P.given.map(() => null);
  let memo = sv && sv.memo ? sv.memo.map(a => a ? new Set(a) : null) : P.given.map(() => null);
  let el = sv ? sv.t : 0, hints = sv ? sv.h : 0, done = !!(sv && sv.done), paused = false, last = 0, tick = 0, sel = null, armed = null, memoOn = false, hintAt = null;
  const undo = [];
  const brd = $('#board'); const BD = Board(brd, P);
  $('#pTitle').textContent = o.title; $('#pSub').textContent = o.sub || '';
  // ---- drawing
  function fitBoard() { const w = $('#bwrap'), r = w.getBoundingClientRect(); BD.fit(Math.max(120, r.width - 4), Math.max(120, r.height - 4)); }
  function draw() {
    const es = E.eqState(P, cur), hlEq = new Set(sel != null ? B.eqOf[sel] : []);
    blanks.forEach(v => {
      const d = BD.nodeEl[v], x = cur[v];
      d.classList.toggle('sel', v === sel); d.classList.toggle('bad', S.set.mist && x != null && x !== P.ans[v]);
      d.classList.remove('v3', 'v4'); if (x != null && x >= 100) d.classList.add(x >= 1000 ? 'v4' : 'v3');
      if (x != null) d.textContent = x;
      else if (memo[v] && memo[v].size) d.innerHTML = `<span class="mm">${[...memo[v]].sort((a, b) => a - b).slice(0, 4).map(m => `<span>${m}</span>`).join('')}</span>`;
      else d.textContent = '';
    });
    Object.values(BD.cellAt).forEach(c => c.classList.remove('hl', 'ok', 'ng', 'hintc'));
    B.eqs.forEach((e, k) => BD.eqCells[k].forEach(key => { const c = BD.cellAt[key]; if (hlEq.has(k)) c.classList.add('hl'); if (c.classList.contains('op') && S.set.eqok) { if (es[k] === true) c.classList.add('ok'); else if (es[k] === false) c.classList.add('ng'); } }));
    if (hintAt) { hintAt.eqs.forEach(k => BD.eqCells[k].forEach(key => BD.cellAt[key].classList.add('hintc'))); }
    const left = blanks.filter(v => cur[v] == null).length;
    $('#pLeft').textContent = t('left', { n: left });
    drawPad();
    $('#tMemo').classList.toggle('on', memoOn);
    $('#tModeL').textContent = S.set.input === 'tile' ? t('keypad') : t('tiles');
  }
  function tileCounts() { const m = new Map(); P.tiles.forEach(x => m.set(x, (m.get(x) || 0) + 1)); blanks.forEach(v => { if (cur[v] != null && m.has(cur[v])) m.set(cur[v], m.get(cur[v]) - 1); }); return m; }
  function drawPad() {
    const pad = $('#pad');
    if (S.set.input === 'tile') {
      const m = tileCounts(), vals = [...m.keys()].sort((a, b) => a - b), n = vals.length;
      pad.className = 'pad tiles' + (memoOn ? ' memo' : ''); pad.style.setProperty('--tc', Math.min(7, Math.max(5, Math.ceil(n / 3))));
      pad.innerHTML = vals.map(x => { const c = m.get(x), tot = P.tiles.filter(y => y === x).length; return `<button type="button" class="tile${c <= 0 && !memoOn ? ' used' : ''}${armed === x ? ' armed' : ''}" data-x="${x}">${x}${tot > 1 ? `<span class="n">×${Math.max(0, c)}</span>` : ''}</button>`; }).join('');
    } else {
      pad.className = 'pad keys' + (memoOn ? ' memo' : ''); pad.style.removeProperty('--tc');
      pad.innerHTML = [1, 2, 3, 4, 5].map(k => `<button type="button" class="tile k" data-k="${k}">${k}</button>`).join('') + `<button type="button" class="tile k" data-k="bs" aria-label="⌫">${SVG.back}</button>` + [6, 7, 8, 9, 0].map(k => `<button type="button" class="tile k" data-k="${k}">${k}</button>`).join('') + `<button type="button" class="tile k" data-k="nx" aria-label="→">${lang === 'ar' ? SVG.l : SVG.next}</button>`;
    }
  }
  // ---- state
  const store = () => { if (o.mode === 'ta') return; S.cur[o.key] = { P: E.encode(P), cur, memo: memo.map(s => s && s.size ? [...s] : null), t: el, h: hints, done }; save(); };
  const push = () => { undo.push({ cur: cur.slice(), memo: memo.map(s => s ? new Set(s) : null) }); if (undo.length > 500) undo.shift(); };
  function nextBlank(from) {
    // first an empty cell of the equations through this one, then the next empty in reading order
    if (from != null) for (const k of B.eqOf[from]) for (const v of B.eqs[k].nodes) if (P.given[v] == null && cur[v] == null && v !== from) return v;
    const order = blanks.slice().sort((a, b) => B.nodes[a][0] - B.nodes[b][0] || B.nodes[a][1] - B.nodes[b][1]);
    const k0 = from != null ? order.indexOf(from) : -1;
    for (let k = 1; k <= order.length; k++) { const v = order[(k0 + k + order.length) % order.length]; if (cur[v] == null) return v; }
    return null;
  }
  function put(v, x, opts) {
    if (done || paused || v == null || P.given[v] != null) return;
    hintAt = null;
    if (memoOn && !(opts && opts.real)) { if (x == null) return; push(); memo[v] = memo[v] || new Set(); memo[v].has(x) ? memo[v].delete(x) : memo[v].add(x); SFX.tap(); store(); draw(); return; }
    push(); const before = E.eqState(P, cur);
    cur[v] = x; if (x != null) memo[v] = null;
    // clear the memo of the same number around (only from the equations of this cell)
    const after = E.eqState(P, cur);
    BD.nodeEl[v].classList.remove('pop'); void BD.nodeEl[v].offsetWidth; if (x != null) BD.nodeEl[v].classList.add('pop');
    if (x != null && after.some((s, k) => s === true && before[k] !== true)) SFX.eq(); else if (x != null) SFX.put();
    store(); draw(); checkDone();
  }
  function checkDone() {
    if (blanks.some(v => cur[v] == null)) { msg(''); return; }
    const es = E.eqState(P, cur);
    if (es.every(s => s === true)) finish();
    else { msg(t('notYet'), true); SFX.no(); }
  }
  function msg(s, warn) { const m = $('#pMsg'); m.textContent = s || ''; m.classList.toggle('warn', !!warn); }
  // ---- input
  function onCell(v) {
    if (done || paused) return;
    if (P.given[v] != null) return;
    if (armed != null && S.set.input === 'tile') { const x = armed; if (!memoOn) armed = null; sel = v; put(v, x); if (!memoOn && cur[v] != null) { sel = nextBlank(v); } draw(); return; }
    sel = v; hintAt = hintAt && hintAt.v === v ? hintAt : null; SFX.tap(); draw();   // (tapping the selected cell keeps it: a tile pressed next always lands)
  }
  function onTile(x) {
    if (done || paused) return;
    if (sel == null) { armed = armed === x ? null : x; SFX.tap(); draw(); return; }
    const v = sel; put(v, x);
    if (!memoOn && cur[v] === x) { const n = nextBlank(v); sel = n; draw(); }
  }
  function onKey(k) {
    if (done || paused) return;
    if (k === 'nx') { sel = nextBlank(sel); SFX.tap(); draw(); return; }
    if (sel == null) { sel = nextBlank(null); draw(); if (k === 'bs') return; }
    const v = sel; if (v == null) return;
    if (memoOn && k !== 'bs') { put(v, +k); return; }
    if (k === 'bs') { const x = cur[v]; if (x == null) return; const s = String(x).slice(0, -1); put(v, s ? +s : null, { real: true }); return; }
    const s = (cur[v] == null ? '' : String(cur[v])) + k, n = +s;
    put(v, s.length > 3 || n === 0 ? (+k || null) : n, { real: true });
  }
  function erase() { if (sel == null || done) return; if (cur[sel] != null) put(sel, null, { real: true }); else if (memo[sel] && memo[sel].size) { push(); memo[sel] = null; store(); draw(); } }
  function doUndo() { if (done || !undo.length) return; const u = undo.pop(); cur = u.cur; memo = u.memo; hintAt = null; SFX.tap(); store(); draw(); msg(''); }
  function hint() {
    if (done || paused) return;
    const h = E.hint(P, blanks.reduce((a, v) => (a[v] = cur[v], a), P.given.map(() => null)));
    if (!h) return;
    hints++;
    if (h.wrong != null) { sel = h.wrong; hintAt = null; msg(t('hintWrong')); }
    else if (hintAt && hintAt.v === h.v) { sel = h.v; const keep = memoOn; memoOn = false; put(h.v, h.x, { real: true }); memoOn = keep; hintAt = null; msg(t('hintFill', { x: h.x })); sel = nextBlank(h.v); }
    else { hintAt = h; sel = h.v; msg(h.depth > 1 ? t('hint2', { n: h.eqs.length }) : t('hint1')); }
    store(); draw();
  }
  // ---- clock
  function loop() {
    const now = performance.now();
    if (!paused && !done && !document.hidden && last) el += now - last;
    last = now;
    $('#pTime').textContent = fmtT((o.t0 || 0) + el);
    if (!done) tick = setTimeout(loop, 250);
  }
  function setPause(p) { if (done) return; paused = p; $('#pauseCv').hidden = !p; last = performance.now(); store(); }
  // ---- finish
  function finish() {
    done = true; sel = null; hintAt = null; draw(); msg(''); clearTimeout(tick); $('#pTime').textContent = fmtT((o.t0 || 0) + el);
    store(); SFX.clear();
    blanks.concat().forEach((v, k) => BD.nodeEl[v].style.setProperty('--k', k));
    B.nodes.forEach((_, v) => BD.nodeEl[v].style.setProperty('--k', v % 12));
    brd.classList.add('solved');
    if (o.mode !== 'ta') delete S.cur[o.key];
    setTimeout(() => result(), 750);
  }
  function result() {
    const T = Math.round(el), tr = T + hints * 30000;
    if (o.mode === 'daily') {
      const r = S.dl[o.ds] = S.dl[o.ds] || {}; const first = !r[o.lv]; if (first || T < r[o.lv].t) r[o.lv] = { t: T, h: hints }; save();
      const isToday = o.ds === today(); if (isToday) dailyStreak(o.ds);
      const nm = playerName();
      const html = `<div class="dh"><h3>${esc(t('clear'))}</h3></div><div class="db"><div class="res">${medal(MED[o.lv], true).replace('class="md"', 'class="md" style="width:64px;height:64px"')}<div class="big">${esc(fmtT(T))}</div><p>${esc(t('lv.' + o.lv))} · ${esc(dateLabel(o.ds))}</p><p>${esc(t('hintsUsed', { n: hints }))}</p>${isToday ? `<p>🔥 ${esc(t('streak', { n: streakNow() }))}</p>` : `<p class="note">${esc(t('pastNote'))}</p>`}</div><div id="rkMine"></div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rRank">${esc(t('ranking'))}</button></div>`;
      dialog(html, '', null);
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      $('#rRank').onclick = () => { closeDlg(); openRank(o.ds, o.lv); };
      if (isToday && first && ON && ON.available) {
        const send = async name => {
          const box = $('#rkMine'); if (box) box.innerHTML = `<p class="note">${esc(t('sending'))}</p>`;
          const s = await ON.submitDaily(o.ds, o.lv, { n: name, i: 0, t: tr, h: hints });
          const m = s.off ? s : await ON.myDaily(o.ds, o.lv);
          const b2 = $('#rkMine'); if (!b2) return;
          b2.innerHTML = m.off || !m.me ? `<p class="note" style="text-align:center">${esc(t('rkOff'))}</p>` : `<p class="note" style="text-align:center;font-size:16px;font-weight:800;color:var(--ink)">${esc(t('myRank', { n: m.rank }))}</p>`;
        };
        if (nm) send(nm);
        else { $('#rkMine').innerHTML = `<p class="note">${esc(t('askName'))}</p><div class="namein"><input id="rkName" maxlength="12" placeholder="${esc(t('namePh'))}"><button class="btn pri" type="button" id="rkSend">${esc(t('ok'))}</button></div><p class="note">${esc(t('nameNote'))}</p>`;
          $('#rkSend').onclick = () => { const v = $('#rkName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) return; S.name = v; save(); send(v); }; }
      }
    } else if (o.mode === 'stage') {
      const par = parTime(P), st = 1 + (hints ? 0 : 1) + (!hints && T <= par ? 1 : 0), id = PL.CHAPTERS[o.c].id + ':' + o.i, prev = PZ[id] || 0;
      if (st > prev) { PZ[id] = st; savePz(); }
      const nm = playerName(); if (nm && ON && ON.available) ON.putStars({ n: nm, i: 0, s: totalStars() });
      let nx = o.i + 1 < PL.PER ? [o.c, o.i + 1] : o.c + 1 < PL.CHAPTERS.length && chOpen(o.c + 1) ? [o.c + 1, 0] : null;
      if (nx && !stOpen(nx[0], nx[1])) nx = null;
      const unlocked = o.i + 1 === PL.PER || (chStars(o.c).clear === PL.NEED && prev === 0 && o.c + 1 < PL.CHAPTERS.length);
      dialog(`<div class="dh"><h3>${esc(t('clear'))}</h3></div><div class="db"><div class="res"><div class="stars">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div><div class="big">${esc(fmtT(T))}</div><p>${esc(t('stageN', { c: o.c + 1, n: o.i + 1 }))} · ${esc(t('target', { t: fmtT(par) }))}</p><p>${esc(t('hintsUsed', { n: hints }))}</p>${unlocked && chStars(o.c).clear >= PL.NEED && o.c + 1 < PL.CHAPTERS.length ? `<p style="color:var(--accent2)">🔓 ${esc(t('chOpen', { c: t('ch.' + PL.CHAPTERS[o.c + 1].id) }))}</p>` : ''}<p class="note">${esc(t('starNote'))}</p></div></div><div class="df"><button class="btn" type="button" id="rList">${esc(t('toList'))}</button>${nx ? `<button class="btn pri" type="button" id="rNext">${esc(t('nextStage'))}</button>` : `<button class="btn pri" type="button" id="rHome">${esc(t('toHome'))}</button>`}</div>`);
      $('#rList').onclick = () => { closeDlg(); showView('home'); openStages(o.c); };
      if (nx) $('#rNext').onclick = () => { closeDlg(); startStage(nx[0], nx[1]); }; else $('#rHome').onclick = () => { closeDlg(); showView('home'); };
    } else if (o.mode === 'free') {
      const k = P.diff, b = S.best[k], nb = !b || T < b; if (nb) { S.best[k] = T; save(); }
      dialog(`<div class="dh"><h3>${esc(t('clear'))}</h3></div><div class="db"><div class="res"><div class="big">${esc(fmtT(T))}</div><p>${esc(DIFF_NAME(P.diff))}${nb ? ' · ' + esc(t('newBest')) : ' · ' + esc(t('best')) + ' ' + esc(fmtT(b))}</p><p>${esc(t('hintsUsed', { n: hints }))}</p></div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rAgain">${esc(t('another'))}</button></div>`);
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      $('#rAgain').onclick = () => { closeDlg(); startFree(false); };
    } else if (o.mode === 'ta') {
      const ta = o.ta; ta.total += T + hints * 30000;
      if (ta.i + 1 < ta.list.length) { ta.i++; toast(t('taNext', { n: ta.i + 1 }), 1100); setTimeout(() => playTA(ta), 600); return; }
      const b = S.ta.best, nb = !b || ta.total < b; if (nb) { S.ta.best = ta.total; save(); }
      dialog(`<div class="dh"><h3>${esc(t('taDone'))}</h3></div><div class="db"><div class="res"><div class="big">${esc(fmtT(ta.total))}</div><p>${nb ? esc(t('newBest')) : esc(t('best')) + ' ' + esc(fmtT(b))}</p><p class="note">${esc(t('taRule'))}</p></div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rAgain">${esc(t('again'))}</button></div>`);
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      $('#rAgain').onclick = () => { closeDlg(); startTA(); };
    }
  }
  // ---- wire
  const onBoard = e => { const c = e.target.closest('.c.num.bl'); if (c) onCell(+c.dataset.v); };
  const onPad = e => { const b = e.target.closest('.tile'); if (!b) return; if (b.dataset.x != null) onTile(+b.dataset.x); else onKey(b.dataset.k); };
  const onKeyDown = e => {
    if (!$('#ov').hidden || $('#play').hidden) return;
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); return; }
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); if (S.set.input === 'tile' && !memoOn) { // typing works in both modes
        onKey(e.key); } else onKey(e.key); return; }
    if (e.key === 'Backspace') { e.preventDefault(); onKey('bs'); return; }
    if (e.key === 'Delete') { erase(); return; }
    if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); onKey('nx'); return; }
    if (e.key === 'm' || e.key === 'M') { memoOn = !memoOn; draw(); return; }
    if (e.key === 'h' || e.key === 'H') { hint(); return; }
    const dir = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (dir) { e.preventDefault(); const [r0, c0] = sel != null ? B.nodes[sel] : [0, -2]; let best = null, bd = 1e9; blanks.forEach(v => { const [r, c] = B.nodes[v], dr = r - r0, dc = c - c0; if (dir[0] ? Math.sign(dr) !== dir[0] : Math.sign(dc) !== dir[1]) return; const d = dir[0] ? Math.abs(dr) * 4 + Math.abs(dc) * 9 : Math.abs(dc) * 4 + Math.abs(dr) * 9; if (d < bd) { bd = d; best = v; } }); if (best != null) { sel = best; draw(); } }
  };
  const onVis = () => { if (document.hidden && !done) store(); last = performance.now(); };
  const onResize = () => fitBoard();
  this.start = () => {
    brd.classList.remove('solved'); brd.addEventListener('click', onBoard); $('#pad').addEventListener('click', onPad); addEventListener('keydown', onKeyDown); document.addEventListener('visibilitychange', onVis); addEventListener('resize', onResize);
    $('#tUndo').onclick = doUndo; $('#tErase').onclick = erase; $('#tMemo').onclick = () => { memoOn = !memoOn; armed = null; SFX.tap(); draw(); }; $('#tHint').onclick = hint;
    $('#tMode').onclick = () => { S.set.input = S.set.input === 'tile' ? 'key' : 'tile'; save(); armed = null; draw(); requestAnimationFrame(fitBoard); };
    $('#pClock').onclick = () => setPause(!paused); $('#pResume').onclick = () => setPause(false);
    $('#pauseCv').hidden = true; msg('');
    draw(); requestAnimationFrame(() => { fitBoard(); requestAnimationFrame(fitBoard); });
    last = performance.now(); loop();
    if (done) { brd.classList.add('solved'); }
    if (!sv && o.mode !== 'ta') store();
    if (sel == null && matchMedia('(hover:hover)').matches) { sel = nextBlank(null); draw(); }
  };
  this.stop = () => { clearTimeout(tick); if (!done) store(); brd.removeEventListener('click', onBoard); $('#pad').removeEventListener('click', onPad); removeEventListener('keydown', onKeyDown); document.removeEventListener('visibilitychange', onVis); removeEventListener('resize', onResize); };
  this.redraw = () => { draw(); requestAnimationFrame(fitBoard); };
  this.debug = () => ({ P, cur, blanks, sel, done, hints, el });
  this.solveAll = () => { blanks.forEach(v => { cur[v] = P.ans[v]; }); draw(); checkDone(); };
}

/* ---------- rules tour (tutorial style: tasks, auto next with a meter, swipe, ← →) ---------- */
let tourOn = false;
function tp(shape, ops, ans, givenMask) { const B = E.build(shape); return { v: 1, diff: 'easy', shape, W: B.W, H: B.H, ops, ans, given: ans.map((x, i) => givenMask[i] ? x : null), tiles: [], meta: {} }; }
function openRules() {
  tourOn = true;
  const pages = [
    { k: 'intro' },
    { k: 'r1', P: tp([[0, 0, 'h', 3]], [['+']], [3, 4, 7], [1, 0, 1]), tiles: [2, 4, 5] },
    { k: 'r2', P: null, tiles: [5, 6, 8] },
    { k: 'r3', P: null, tiles: [7, 9, 21] },
    { k: 'r4', P: tp([[0, 0, 'h', 4]], [['+', '*']], [2, 3, 4, 14], [1, 1, 1, 0]), tiles: [9, 14, 20], wrong: { 20: 'r4w' } },
    { k: 'r5' },
    { k: 'last' },
  ];
  // r2: plus shape — H(1,0): nodes (1,0)=4 (1,1)=? (1,2)=10 ; V(0,1): (0,1)=18 (1,1) (2,1)=12
  { const B = E.build(E.SHAPES.plus[0]); const val = B.nodes.map(([r, c]) => ({ '2,0': 4, '2,2': 6, '2,4': 10, '0,2': 18, '4,2': 12 })[r + ',' + c]); const ops = B.eqs.map(e => e.dir === 'h' ? ['+'] : ['-']); pages[2].P = { v: 1, diff: 'easy', shape: E.SHAPES.plus[0], W: B.W, H: B.H, ops, ans: val, given: val.map((x, v) => B.nodes[v][0] === 2 && B.nodes[v][1] === 2 ? null : x), tiles: [], meta: {} }; }
  // r3: ell — H(0,0): ? + 5 = 12 ; V(0,0): ? × 3 = ?
  { const sh = E.SHAPES.ell[0], B = E.build(sh); const map = { '0,0': 7, '0,2': 5, '0,4': 12, '2,0': 3, '4,0': 21 }; const val = B.nodes.map(([r, c]) => map[r + ',' + c]); const ops = B.eqs.map(e => e.dir === 'h' ? ['+'] : ['*']); pages[3].P = { v: 1, diff: 'easy', shape: sh, W: B.W, H: B.H, ops, ans: val, given: val.map((x, v) => { const k = B.nodes[v].join(','); return k === '0,0' || k === '4,0' ? null : x; }), tiles: [], meta: {} }; }
  let pg = 0, meter = 0, solved = false;
  const d = dialog(`<div class="tour"><div class="dh"><h3>${esc(t('rules'))}</h3><span class="chip" id="tStep"></span></div><div class="tp" id="tPage"></div><div class="meter" id="tMeter"><i></i></div><div class="steps" id="tDots"></div><div class="df"><button class="btn" type="button" id="tPrev">${esc(t('prev'))}</button><button class="btn" type="button" data-x>${esc(t('close'))}</button><button class="btn pri" type="button" id="tNext">${esc(t('next'))}</button></div></div>`, 'big', () => { tourOn = false; clearTimeout(meter); });
  function go(n, dir) {
    if (n < 0 || n >= pages.length) return;
    clearTimeout(meter); $('#tMeter').classList.remove('run'); pg = n; solved = false;
    const p = pages[pg], box = $('#tPage');
    box.style.transition = 'none'; box.style.transform = `translateX(${(dir || 1) * (lang === 'ar' ? -40 : 40)}px)`; box.style.opacity = '0';
    requestAnimationFrame(() => { box.style.transition = ''; box.style.transform = ''; box.style.opacity = '1'; });
    $('#tStep').textContent = (pg + 1) + ' / ' + pages.length;
    $('#tDots').innerHTML = pages.map((_, k) => `<i class="${k === pg ? 'on' : ''}"></i>`).join('');
    $('#tPrev').disabled = pg === 0; $('#tNext').hidden = pg === pages.length - 1;
    if (p.k === 'intro') {
      box.className = 'tp';
      box.innerHTML = `<div class="intro"><img class="ico" src="../images/atlas/mathcross.webp" alt="" onerror="this.style.display='none'"><div><h4>${esc(t('title'))}</h4><p>${esc(t('r0'))}</p></div></div><div class="ibox"><div><b>✏️ ${esc(t('r0a'))}</b>${esc(t('r0ad'))}</div><div><b>🏆 ${esc(t('r0b'))}</b>${esc(t('r0bd'))}</div><div><b>🌏 ${esc(t('r0c'))}</b>${esc(t('r0cd'))}</div></div><div class="mini intro-b"><div class="board" id="tBoard"></div></div>`;
      { const sh = E.SHAPES.ring[0], B = E.build(sh), map = { '0,0': 3, '0,2': 11, '0,4': 14, '2,0': 2, '4,0': 6, '4,2': 2, '4,4': 12, '2,4': 2 }, val = B.nodes.map(([r, c]) => map[r + ',' + c]);
        const ops = B.eqs.map(e => e.dir === 'h' ? (e.cells[0][0] === 0 ? ['+'] : ['*']) : (e.cells[0][1] === 0 ? ['*'] : ['-']));
        const P = { v: 1, diff: 'easy', shape: sh, W: B.W, H: B.H, ops, ans: val, given: val, tiles: [], meta: {} }, BD = Board($('#tBoard'), P, { max: 52 });
        requestAnimationFrame(() => { const mi = $('#tPage .mini'), r = mi.getBoundingClientRect(); if (r.height < 110) { mi.style.display = 'none'; return; } BD.fit(Math.min(r.width, 420), r.height - 8); }); }
      return;
    }
    if (p.k === 'r5') {
      box.className = 'tp';
      box.innerHTML = `<h4>${esc(t('r5'))}</h4><div class="ibox" style="grid-template-columns:1fr 1fr"><div><b>🔢 ${esc(t('tiles'))}</b>${esc(t('r5a'))}</div><div><b>⌨️ ${esc(t('keypad'))}</b>${esc(t('r5b'))}</div><div><b>✏️ ${esc(t('memo'))}</b>${esc(t('r5c'))}</div><div><b>💡 ${esc(t('hint'))}</b>${esc(t('r5d'))}</div></div><div class="toolsdemo" aria-hidden="true">${['#tUndo', '#tErase', '#tMemo', '#tHint'].map(id => { const b = document.querySelector(id); return b ? `<div class="tl">${b.querySelector('svg').outerHTML}<span>${esc(b.querySelector('span').textContent || '')}</span></div>` : ''; }).join('')}</div><div class="pad tiles" aria-hidden="true" style="grid-template-columns:repeat(5,1fr);margin-top:8px;pointer-events:none">${[3, 7, 12, 24, 48].map(x => `<span class="tile">${x}</span>`).join('')}</div>`;
      return;
    }
    if (p.k === 'last') {
      box.className = 'tp last'; try { localStorage.setItem(RSK, '1'); } catch (e) {}
      box.innerHTML = `<h4>${esc(t('rLast'))}</h4><p>${esc(t('rLastD'))}<br>${esc(t('rLastD2'))}</p><div class="row" style="justify-content:center"><button class="btn pri" type="button" id="tGoD">${esc(t('daily'))}</button><button class="btn" type="button" id="tGoS">${esc(t('stages'))}</button></div>`;
      $('#tGoD').onclick = () => { closeDlg(); renderHome(); startDaily(today(), 'e'); };
      $('#tGoS').onclick = () => { closeDlg(); renderHome(); startStage(0, 0); };
      return;
    }
    box.className = 'tp';
    box.innerHTML = `<h4>${esc(t(p.k))}</h4><p>${esc(t(p.k + 'd'))}</p><p class="task">${esc(t(p.k + 't'))}</p><div class="mini"><div class="board" id="tBoard"></div></div><div class="pad tiles" id="tPad" style="grid-template-columns:repeat(3,1fr);max-width:300px;margin:0 auto;width:100%">${p.tiles.map(x => `<button type="button" class="tile" data-x="${x}">${x}</button>`).join('')}</div><div class="tfb" id="tFb"></div>`;
    const BD = Board($('#tBoard'), p.P, { max: 64 }), cur = p.P.given.map(() => null);
    const blanks = []; p.P.given.forEach((x, v) => { if (x == null) blanks.push(v); });
    let sel = blanks[0];
    const paint = () => blanks.forEach(v => { BD.nodeEl[v].textContent = cur[v] == null ? '' : cur[v]; BD.nodeEl[v].classList.toggle('sel', v === sel && !solved); });
    const mini = $('#tPage .mini'); requestAnimationFrame(() => { const r = mini.getBoundingClientRect(); BD.fit(Math.min(r.width, 520), Math.max(140, r.height)); });
    paint();
    $('#tBoard').onclick = e => { const c = e.target.closest('.c.num.bl'); if (!c || solved) return; sel = +c.dataset.v; SFX.tap(); paint(); };
    $('#tPad').onclick = e => {
      const b = e.target.closest('.tile'); if (!b || solved || sel == null) return; const x = +b.dataset.x;
      cur[sel] = x; SFX.put(); const fb = $('#tFb');
      if (x !== p.P.ans[sel]) { fb.className = 'tfb ng'; fb.textContent = t((p.wrong && p.wrong[x]) || 'tryAgain'); SFX.no(); setTimeout(() => { if (cur[sel] === x) { cur[sel] = null; paint(); } }, 900); paint(); return; }
      fb.textContent = ''; sel = blanks.find(v => cur[v] == null); paint();
      if (sel === undefined) { solved = true; sel = null; paint(); fb.className = 'tfb ok'; fb.textContent = t('good') + ' ' + t(p.k + 'ok'); SFX.good(); $('#tBoard').classList.add('solved'); $('#tMeter').classList.add('run'); meter = setTimeout(() => go(pg + 1, 1), 1900); }
    };
  }
  $('#tPrev').onclick = () => go(pg - 1, -1); $('#tNext').onclick = () => go(pg + 1, 1);
  const onK = e => { if (!tourOn) { removeEventListener('keydown', onK); return; } if (e.key === 'ArrowRight') go(pg + (lang === 'ar' ? -1 : 1), 1); else if (e.key === 'ArrowLeft') go(pg + (lang === 'ar' ? 1 : -1), -1); else if (e.key === 'Escape') closeDlg(); };
  addEventListener('keydown', onK);
  // swipe (left = next, right = back; mirrored in Arabic). Not from the board or the buttons.
  let sx = 0, sy = 0, st = 0, sOk = false;
  d.addEventListener('touchstart', e => { const tt = e.touches[0]; sOk = !e.target.closest('.board,button'); sx = tt.clientX; sy = tt.clientY; st = Date.now(); }, { passive: true });
  d.addEventListener('touchend', e => { if (!sOk) return; const tt = e.changedTouches[0], dx = tt.clientX - sx, dy = tt.clientY - sy; if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - st > 900) return; const fwd = (dx < 0) !== (lang === 'ar'); if (fwd) { if (pg < pages.length - 1) go(pg + 1, 1); } else go(pg - 1, -1); }, { passive: true });
  go(0, 1);
}

/* ---------- boot ---------- */
function boot() {
  applyLang();
  const setTop = () => document.documentElement.style.setProperty('--toph', ($('.top').getBoundingClientRect().height | 0) + 'px'); setTop(); addEventListener('resize', setTop);
  $('#btnRules').onclick = openRules; $('#btnSet').onclick = openSettings;
  $('#logo').onclick = () => { closeDlg(); showView('home'); };
  $('#pBack').onclick = () => showView('home');
  renderHome();
  window.MathCross = { get G() { return G; }, S, PZ, testPlay: P => play({ key: 'test', mode: 'free', P, title: t('free'), sub: '' }), startDaily, startStage, startFree, startTA, openRules, openRank, openStages, openSettings, showView };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
