/* コントラクトブリッジ — game controller (bridge/app.js)
   You sit South; North is your partner, West and East the opponents (all computer players). One deck, 13 cards each.
   A board: the auction (bidding box, the auction table in the middle of the felt), then the play — the opening lead, dummy goes
   face up, 13 tricks. When your side wins the contract you play both your hand and North's (as declarer and dummy).
   Scoring: rubber bridge, Chicago (4 deals) or duplicate (IMPs against the same deal played at another table by the computer).
   Rules: engine.js · bidding: bidsys.js · card play / coach: ai.js (+ dds.js) in worker.js · rules tour rules.js · lessons lessons.js
   · puzzles puzzles.js · the play-along tutorial tutorial.js. The shell is the hearts / guandan / poker one. */
(function () {
'use strict';
const BR = window.BR, BS = window.BS, AI = window.BAI, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'aicoding-bridge', SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const FELTS = ['purple', 'blue', 'green', 'teal', 'charcoal', 'claret', 'mocha', 'wine'];
const BACKS = ['ornate', 'rose', 'crimson', 'ornateBlack', 'floral', 'floralBlack', 'azure', 'azureBlack', 'hex', 'cube', 'red', 'blue', 'navy', 'skullBlack', 'skull', 'gangsta'];
const COURTS = ['classic', 'antique', 'flat', 'gangsta'];
const MODES = ['rubber', 'chicago', 'dup'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { suit, rank, side, partner } = BR;

/* ---------------- storage ---------------- */
function load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
const D = load();
D.set = Object.assign({ lvl: 10, mode: 'rubber', boards: 8, honors: 1, felt: 'purple', back: 'ornate', court: 'classic', cmode: 'simple', sound: true, anim: 1, speed: 'normal', coach: 1, tap1: 0, mTab: 'coach', lang: '' }, D.set || {});
const ST0 = () => ({ games: 0, gwins: 0, boards: 0, decl: 0, made: 0, def: 0, set: 0, passout: 0, slams: 0, imps: 0, pts: 0, byLv: {}, byM: {} });
D.stats = Object.assign(ST0(), D.stats || {});
const set = D.set;
['felt', 'back', 'court', 'cmode'].forEach(k => { document.documentElement.dataset[k] = set[k]; });
function save() { try { localStorage.setItem(STORE, JSON.stringify(D.cur && D.cur.tut ? Object.assign({}, D, { cur: D.prevCur || null, prevCur: null }) : D)); } catch (e) {} }

/* ---------------- language ---------------- */
let LANG = (() => { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo)\b|^zh-hant/.test(n)) return 'zh-TW'; return SUPPORTED.find(c => c !== 'zh-TW' && n.startsWith(c.toLowerCase())) || 'en'; })();
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) LANG = q; }
function t(k, v) {
  let x = (I18N[LANG] || I18N.en)[k]; if (x === undefined) x = I18N.en[k]; if (x === undefined) x = I18N.ja[k]; if (x === undefined) return k;
  if (v) x = String(x).replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x;
}
window.t = t;
const SHORT = { es: { 'btn.stats': 'Datos', 'btn.lesson': 'Clases', 'btn.resign': 'Rendir' }, pt: { 'btn.stats': 'Dados', 'btn.puzzle': 'Enigmas' }, ru: { 'btn.stats': 'Итоги', 'btn.hint': 'Совет' }, tr: { 'btn.puzzle': 'Sorular' }, de: { 'btn.lesson': 'Lernen' } };
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  const narrow = innerWidth <= 480;   // phones: shorter words for the seven header buttons where the usual one is long
  $$('[data-i18n]').forEach(e => { const k = e.dataset.i18n, sh = narrow && e.closest('.controls') && (SHORT[LANG] || {})[k]; e.textContent = sh || t(k); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  requestAnimationFrame(() => fitLabels());
  $('#langSel').value = LANG; document.title = t('meta.title');
  $('#brandTitle').textContent = t('title'); $('#brandSub').textContent = LANG === 'en' ? '' : 'Contract Bridge';
  if (window.PZBook) PZBook.setLang(LANG);
}
const SEATN = s => t('seat.' + s);                         // 南 / 西 / 北 / 東
const NAMES = () => [t('you'), t('bot.1'), t('bot.2'), t('bot.3')];
const lvLabel = n => 'Lv.' + n;
const SY = s => Cards.sym(s);
const strainTxt = s => s === 4 ? t('nt') : BR.SYM[s];
const callHtml = c => c === BR.PASS ? `<span class="cl pass">${esc(t('call.pass'))}</span>` : c === BR.DBL ? `<span class="cl dbl">X</span>` : c === BR.RDBL ? `<span class="cl dbl">XX</span>` : `<span class="cl b">${BR.level(c)}${BR.strainOf(c) === 4 ? `<i class="nt">${esc(t('nt'))}</i>` : SY(BR.strainOf(c))}</span>`;
const callTxt = c => c === BR.PASS ? t('call.pass') : c === BR.DBL ? 'X' : c === BR.RDBL ? 'XX' : BR.level(c) + strainTxt(BR.strainOf(c));
const ctHtml = ct => !ct ? esc(t('passout')) : `${ct.level}${ct.strain === 4 ? `<i class="nt">${esc(t('nt'))}</i>` : SY(ct.strain)}${ct.dbl === 2 ? 'XX' : ct.dbl ? 'X' : ''}`;
const ctTxt = ct => !ct ? t('passout') : ct.level + strainTxt(ct.strain) + (ct.dbl === 2 ? 'XX' : ct.dbl ? 'X' : '');
const cname = c => BR.RKN(rank(c)) + BR.SYM[suit(c)];
const fmt = (x, d) => (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0);
// the meaning of a call in words (bidsys explain → text)
function meaning(m) {
  if (!m) return '';
  const parts = [];
  const title = t('bm.' + m.k, { s: m.v && m.v.s != null ? strainTxt(m.v.s) : '', n: m.v && m.v.n != null ? m.v.n : '' });
  if (title && !/^bm\./.test(title)) parts.push(title);
  const det = [];
  const hh = m.hd || m.h;   // the range as taught (not the wider one the computer uses to read hands)
  if (hh && (hh[0] > 0 || hh[1] < 37)) det.push(hh[1] >= 37 ? t('m.hcpMin', { a: hh[0] }) : hh[0] <= 0 ? t('m.hcpMax', { b: hh[1] }) : t('m.hcp', { a: hh[0], b: hh[1] }));
  if (m.mn) m.mn.forEach((n, s) => { if (n >= 3) det.push(t('m.len', { s: BR.SYM[s], n })); });
  if (m.mx) m.mx.forEach((n, s) => { if (n <= 3 && !(m.mn && m.mn[s] >= n)) det.push(t('m.lenMax', { s: BR.SYM[s], n })); });
  if (m.bal) det.push(t('m.bal'));
  if (m.f === 2) det.push(t('m.gf')); else if (m.f === 1) det.push(t('m.forcing'));
  if (m.cv) det.push(t('m.conv'));
  return parts.concat(det.length ? [det.join(' · ')] : []).join(' — ');
}

/* ---------------- sound ---------------- */
let AC = null, gest = false;
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { gest = true; }, { capture: true, passive: true }));
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') set.sound = sp === '1'; } catch (e) {}
function ac() { if (!AC && !gest) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended' && !document.hidden) AC.resume(); return AC; }
document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
const SND = {}, SND_SRC = { place: '../../puzzle/solitaire/snd/place.mp3?v=2', shuffle: '../../puzzle/solitaire/snd/shuffle.mp3?v=2', flip: '../../puzzle/solitaire/snd/flip.mp3?v=1', draw: '../../puzzle/solitaire/snd/draw.mp3?v=1', win: '../../puzzle/solitaire/snd/win.mp3?v=1' };
function loadSnd(a) { for (const k in SND_SRC) if (!SND[k]) { SND[k] = 'loading'; fetch(SND_SRC[k]).then(r => r.arrayBuffer()).then(b => new Promise((ok, ng) => a.decodeAudioData(b, ok, ng))).then(buf => { SND[k] = buf; }).catch(() => { SND[k] = null; }); } }
function playB(a, k, tm, gain, rate) { const b = SND[k]; if (!b || b === 'loading') return false; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = gain == null ? 1 : gain; s.connect(g).connect(a.destination); s.start(tm); return true; }
function noise(a, t0, dur, f, q, g) { const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = a.createBufferSource(), bp = a.createBiquadFilter(), gn = a.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gn.gain.value = g; s.connect(bp).connect(gn).connect(a.destination); s.start(t0); }
function tone(a, t0, f, dur, g, type) { const o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(g, t0 + .01); gn.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(gn).connect(a.destination); o.start(t0); o.stop(t0 + dur + .05); }
const vary = () => .93 + Math.random() * .14;
function sfx(k) {
  if (!set.sound || document.hidden) return; const a = ac(); if (!a) return; loadSnd(a); const n = a.currentTime + .005;
  if (k === 'play') { if (!playB(a, 'place', n, .9, vary())) noise(a, n, .06, 2600, 1, .35); }
  else if (k === 'deal') { if (!playB(a, 'draw', n, .7, vary())) noise(a, n, .05, 3600, 1.2, .3); }
  else if (k === 'shuffle') { if (!playB(a, 'shuffle', n, 1)) for (let i = 0; i < 9; i++) noise(a, n + i * .045, .06, 2600 + Math.random() * 800, .9, .35); }
  else if (k === 'take') { if (!playB(a, 'flip', n, .55, vary() * .9)) noise(a, n, .08, 1800, 1, .25); }
  else if (k === 'bid') { tone(a, n, 740, .09, .045, 'triangle'); noise(a, n, .03, 3000, 1, .12); }
  else if (k === 'pass') tone(a, n, 520, .08, .03, 'sine');
  else if (k === 'dbl') { tone(a, n, 392, .2, .07, 'triangle'); tone(a, n + .08, 523, .25, .06, 'triangle'); }
  else if (k === 'contract') { [523.3, 659.3, 784].forEach((f, i) => tone(a, n + i * .07, f, .45, .06, 'triangle')); }
  else if (k === 'dummy') { if (!playB(a, 'shuffle', n, .5, 1.2)) noise(a, n, .12, 2400, 1, .2); }
  else if (k === 'ruff') { tone(a, n, 330, .22, .07, 'triangle'); tone(a, n + .06, 247, .3, .06, 'triangle'); }
  else if (k === 'sel') tone(a, n, 1500, .05, .03, 'triangle');
  else if (k === 'turn') { tone(a, n, 880, .14, .05, 'triangle'); tone(a, n + .09, 1175, .2, .05, 'triangle'); }
  else if (k === 'win') { if (!playB(a, 'win', n, .9)) [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(a, n + i * .09, f, .8, .08, 'triangle')); }
  else if (k === 'slam') [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(a, n + i * .11, f, .9, .07, 'triangle'));
  else if (k === 'ok') { tone(a, n, 1046.5, .5, .12, 'triangle'); tone(a, n + .2, 1318.5, .7, .12, 'triangle'); }
  else if (k === 'ng' || k === 'bad') tone(a, n, 220, .3, .08, 'sine');
}
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { const a = ac(); if (a) loadSnd(a); }, { once: true, passive: true }));

/* ---------------- DOM patching (no flicker) ---------------- */
const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function same(a, b) { return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && keyOf(a) === keyOf(b))); }
function morphNode(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  morphKids(a, b);
}
function morphKids(a, b) {
  const old = [...a.childNodes], keyed = new Map();
  old.forEach(n => { const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); });
  const used = new Set(), nb = [...b.childNodes];
  let idx = 0;
  const pairs = nb.map(n => {
    const k = keyOf(n); let m = null;
    if (k) { m = keyed.get(k); if (m && (used.has(m) || !same(m, n))) m = null; }
    else { while (idx < old.length && (keyOf(old[idx]) || used.has(old[idx]))) idx++; if (idx < old.length && same(old[idx], n)) m = old[idx++]; }
    if (m) used.add(m);
    return [m, n];
  });
  old.forEach(n => { if (!used.has(n)) n.remove(); });
  pairs.forEach(([m, n], i) => { if (m) morphNode(m, n); else m = n; const at = a.childNodes[i]; if (at !== m) a.insertBefore(m, at || null); });
}
function patch(el, html) { const tm = document.createElement(el.tagName); tm.innerHTML = html; morphKids(el, tm); }

/* ---------------- the thinking workers ---------------- */
// one for the computer players and the coach, one for the duplicate "other table"
function mkWorker() { let W = null; const cb = new Map(); try { W = new Worker('worker.js?v=1'); W.onmessage = e => { const f = cb.get(e.data.id); if (f) { cb.delete(e.data.id); f(e.data.r); } }; W.onerror = () => { W = null; }; } catch (e) { W = null; } return { get w() { return W; }, cb }; }
const WK = mkWorker(), WK2 = mkWorker();
let wkN = 0;
const plainS = S => JSON.parse(JSON.stringify(S));
function think(job, S, p, lv, o, wk) {
  wk = wk || WK;
  return new Promise(res => {
    const msg = { id: ++wkN, job, S: plainS(S), p, lv, o };
    if (wk.w) { wk.cb.set(msg.id, r => res(r)); wk.w.postMessage(msg); return; }
    setTimeout(() => {   // no worker (file://): the same work on the page
      let r = null;
      try {
        if (job === 'decide') r = AI.decide(msg.S, p, lv);
        else if (job === 'eval') { const x = AI.evalCards(msg.S, p, Object.assign({ n: 16, ms: 900 }, o || {})); r = { list: x.map(y => ({ c: y.c, make: y.make, more: y.more, n: y.n })), worlds: x.worlds }; }
        else if (job === 'other') r = otherTable(o);
      } catch (e) { console.error(e); }
      res(r);
    }, 0);
  });
}
// the other table of a duplicate match: the same deal, the computer in all four seats (used without a worker only)
function otherTable(o) {
  const S = BR.newBoard(o.hands, o.dealer, o.vul, o.no);
  while (S.phase === 'auction') BR.call(S, S.turn, BS.choose(S, S.turn, o.lv).c);
  while (S.phase === 'play') BR.play(S, S.turn, AI.decide(S, S.turn, Math.min(o.lv, 9)));
  return { contract: S.contract, won: S.won, ns: BR.dupScoreNS(S), calls: S.calls };
}

/* ---------------- the game state ---------------- */
let G = null, S = null;
const U = { sel: null, bidSel: null, bidLv: 0, res: null, timer: 0, think: false, coach: null, last: null, trickShow: null, dec: [], other: null, deal: 0, puzzle: null };
const LV = () => G ? G.lvl : set.lvl;
const pace = () => !set.anim ? .4 : set.speed === 'slow' ? 1.5 : set.speed === 'fast' ? .55 : 1;
const frozen = () => !!(window.__focusGate && window.__focusGate.frozen) || !!document.querySelector('.overlay.show:not(#resOverlay)');
const TUT = () => !!(window.BrTut && BrTut.on());
const PZ = () => !!U.puzzle;
let schedN = 0;
function sched(fn, ms) {
  clearTimeout(U.timer); const my = ++schedN, end = performance.now() + (ms || 0);
  const tick = () => { if (my !== schedN) return; const left = end - performance.now(); if (left <= 0 && !frozen()) { fn(); return; } U.timer = setTimeout(tick, Math.max(16, Math.min(left, 150))); };
  U.timer = setTimeout(tick, Math.max(0, Math.min(ms || 0, 150)));
}
function unsched() { schedN++; clearTimeout(U.timer); }
function persist() { if (!G || TUT() || PZ()) return; D.cur = { G, S, res: U.res, other: U.other }; save(); }
// which seats you control: South always; North too when your side declares (declarer + dummy)
function mine(s) {
  if (!S) return s === 0;
  if (U.puzzle) return side(s) === 0;
  if (S.phase === 'auction') return s === 0;
  if (S.contract && side(S.contract.decl) === 0) return s === 0 || s === 2;
  return s === 0;
}
const isDummy = s => S && S.contract && S.phase !== 'auction' && s === BR.dummyOf(S);
// can you see this seat's cards
function shown(s) {
  if (s === 0) return true;
  if (!S) return false;
  if (S.phase === 'end' && (U.res || PZ())) return true;
  if (PZ()) return U.puzzle.see[s];
  if (S.phase === 'play' || S.phase === 'end') {
    if (BR.dummyShown(S) && isDummy(s)) return true;
    if (S.contract && side(S.contract.decl) === 0 && s === 2 && BR.dummyShown(S)) return true;
  }
  return false;
}
function newGame(o) {
  if (TUT()) { BrTut.drop(); D.cur = D.prevCur || null; D.prevCur = null; }
  if (PZ()) leavePuzzle(true);
  unsched(); recordAbandon();
  o = o || {};
  G = BR.newGame({ mode: o.mode || set.mode, boards: set.boards, honors: set.honors });
  G.lvl = o.lvl || set.lvl; G.id = Date.now();
  startBoard();
}
function startBoard() {
  S = BR.deal(G, Math.random);
  U.sel = null; U.bidSel = null; U.bidLv = 0; U.res = null; U.coach = null; U.trickShow = null; U.dec = []; U.other = null; U.deal = Date.now(); U.last = null;
  sfx('shuffle'); setTimeout(() => sfx('deal'), 250);
  if (G.R.mode === 'dup') requestOther();
  persist(); render();
  sched(loop, Math.round(900 * Math.max(.6, pace())));
}
function requestOther() {
  const my = G.id, no = S.no;
  think('other', S, 0, LV(), { hands: S.dealt, dealer: S.dealer, vul: S.vul, no: S.no, lv: LV() }, WK2).then(r => {
    if (!G || G.id !== my || !S || S.no !== no || !r) return;
    U.other = r; persist(); if (S.phase === 'end' && !U.res) boardEnd();
  });
}

/* ---------------- the loop ---------------- */
let thinking = 0;
function loop() {
  unsched();
  if (!S || U.res) return;
  if (S.phase === 'auction') {
    if (TUT() && BrTut.hold()) { render(); return; }
    if (mine(S.turn)) { sfx('turn'); render(); if (!TUT()) requestCoach(); return; }
    const seat = S.turn;
    U.think = true; render();
    const r = TUT() ? { c: BrTut.callOf(seat) } : BS.choose(S, seat, LV());
    sched(() => { U.think = false; doCall(seat, r.c); }, (TUT() ? 650 : 520) * pace());
    return;
  }
  if (S.phase === 'play') {
    if (U.trickShow) return;
    if (TUT() && BrTut.hold()) { U.think = false; render(); return; }
    if (PZ() && U.puzzle.done) { render(); return; }
    if (TUT() && BrTut.auto()) { const seat = S.turn, c = BrTut.cardOf(S, seat); sched(() => act(seat, c), 280); return; }
    if (mine(S.turn)) { sfx('turn'); render(); if (!TUT() && !PZ()) requestCoach(); return; }
    const seat = S.turn, my = ++thinking, key = S.log.length;
    if (TUT()) { const c = BrTut.cardOf(S, seat); U.think = true; render(); sched(() => { U.think = false; act(seat, c); }, 560 * pace()); return; }
    if (PZ()) { const c = window.BrPuzzles.defend(S, seat); U.think = true; render(); sched(() => { U.think = false; act(seat, c); }, 420 * pace()); return; }
    U.think = true; render();
    const t0 = performance.now();
    think('decide', S, seat, LV()).then(c => {
      if (my !== thinking || !S || S.phase !== 'play' || S.turn !== seat || S.log.length !== key) return;
      if (c == null || !BR.legal(S, seat).includes(c)) c = AI.heur(S, seat);
      // no pretend thinking: only wait for the previous card's animation (and keep the four cards of a trick readable)
      const wait = Math.max(0, (S.trick.length ? 300 : 380) * pace() - (performance.now() - t0));
      sched(() => { U.think = false; act(seat, c); }, wait);
    });
  }
}
function doCall(seat, c) {
  if (!S || S.phase !== 'auction' || S.turn !== seat) return;
  let r; try { r = BR.call(S, seat, c); } catch (e) { console.error(e); return; }
  U.bidSel = null; U.bidLv = 0; U.coach = null; U.last = { s: seat, c };
  sfx(c === BR.PASS ? 'pass' : c >= 3 ? 'bid' : 'dbl');
  if (r.end === 'passout') { persist(); render(); sched(boardEnd, 900 * pace()); return; }
  if (r.end === 'contract') { setTimeout(() => sfx('contract'), 160); persist(); render(); if (!TUT() && !PZ()) toast(t('msg.contract', { c: ctTxt(S.contract), d: SEATN(S.contract.decl) })); sched(loop, 1300 * pace()); return; }
  persist(); render();
  sched(loop, 120);
}
function act(seat, c) {
  if (!S || S.phase !== 'play' || S.turn !== seat) return;
  const first = !S.log.length, ls = S.trick.length ? suit(S.trick[0].c) : -1;
  let ev; try { ev = BR.play(S, seat, c); } catch (e) { console.error(e); toast(t('err.illegal')); return; }
  U.sel = null; U.coach = null;
  const tr = BR.trumpOf(S);
  sfx(ls >= 0 && suit(c) !== ls && suit(c) === tr ? 'ruff' : 'play');
  if (first) setTimeout(() => sfx('dummy'), 200);
  if (ev.trick) {
    U.trickShow = { cards: ev.trick.cards.slice(), win: ev.trick.win, at: Date.now() };
    persist(); render();
    if (PZ()) window.BrPuzzles.after(S);
    const collect = () => { if (TUT() && BrTut.hold()) { sched(collect, 150); return; } sfx('take'); U.trickShow.go = 1; render(); sched(() => { U.trickShow = null; render(); if (ev.end) boardEnd(); else loop(); }, 380 * Math.max(.6, pace())); };
    sched(collect, (TUT() && BrTut.auto() ? 500 : 950) * pace());
    return;
  }
  persist(); render();
  if (PZ()) window.BrPuzzles.after(S);
  sched(loop, 60);
}

/* ---------------- end of a board / of the game ---------------- */
function boardEnd() {
  if (PZ()) { window.BrPuzzles.end(S); render(); return; }
  if (TUT()) { U.res = { tut: 1, r: BR.resultOf(S) }; sfx('win'); render(); return; }
  if (G.R.mode === 'dup' && !U.other) { render(); return; }   // waiting for the other table (requestOther calls back)
  const rec = BR.finishBoard(G, S, U.other);
  U.res = rec;
  const st = D.stats; st.boards++;
  if (!S.contract) st.passout++;
  else {
    const ds = side(S.contract.decl), r = BR.resultOf(S);
    if (ds === 0) { st.decl++; if (r.made) st.made++; } else { st.def++; if (!r.made) st.set++; }
    if (r.made && S.contract.level >= 6) st.slams++;
  }
  st.pts += BR.dupScoreNS(S);
  if (rec.imp != null) st.imps += rec.imp;
  const lk = String(LV()); st.byLv[lk] = st.byLv[lk] || { b: 0, g: 0, w: 0, p: 0 }; st.byLv[lk].b++; st.byLv[lk].p += BR.dupScoreNS(S);
  const mk = G.R.mode; st.byM[mk] = st.byM[mk] || { b: 0, g: 0, w: 0 }; st.byM[mk].b++;
  if (G.over) {
    st.games++; const w = gameWinner(); if (w === 0) { st.gwins++; st.byLv[lk].w++; st.byM[mk].w++; } st.byLv[lk].g++; st.byM[mk].g++;
    recordGame(w);
  }
  const ns = BR.dupScoreNS(S);
  sfx(S.contract && S.contract.level >= 6 && BR.resultOf(S).made ? 'slam' : ns > 0 ? 'win' : ns < 0 ? 'bad' : 'take');
  persist(); render();
  if (G.over) setTimeout(showGameEnd, 1100);
}
function gameWinner() { const a = G.R.mode === 'dup' ? G.imps : G.total; return a[0] > a[1] ? 0 : a[0] < a[1] ? 1 : -1; }
function nextBoard() {
  if (PZ()) return;
  if (!G) return; if (TUT()) { BrTut.finish(); return; }
  if (G.over) { if (!document.querySelector('#resOverlay.show')) showGameEnd(); return; }
  U.res = null; startBoard();
}
function recordGame(w) {
  if (!window.GameRecord || !G || G.recorded) return;
  G.recorded = true;
  const res = w === 0 ? 'w' : w === 1 ? 'l' : 'd', a = G.R.mode === 'dup' ? G.imps : G.total;
  try { GameRecord.add({ mode: 'ai', res, opp: 'CPU ' + lvLabel(LV()), key: 'ai:' + LV(), n: G.no, why: t('rec.score', { a: a[0], b: a[1] }) }); } catch (e) {}
}
function recordAbandon() {
  if (!G || G.tut || G.over || G.recorded || !G.no || (S && S.phase === 'auction' && G.no === 1 && !S.calls.length)) return;
  D.stats.games++; G.recorded = true;
  try { window.GameRecord && GameRecord.add({ mode: 'ai', res: 'l', opp: 'CPU ' + lvLabel(LV()), key: 'ai:' + LV(), n: G.no, why: t('rec.resign') }); } catch (e) {}
}
function showGameEnd() {
  if (!G || !G.over) return;
  const w = gameWinner(), a = G.R.mode === 'dup' ? G.imps : G.total, unit = G.R.mode === 'dup' ? 'IMP' : t('pts');
  $('#resBody').innerHTML = `<div class="res-ico">${w === 0 ? '🏆' : w === 1 ? '🃏' : '🤝'}</div><h2>${esc(t(w === 0 ? 'g.win' : w === 1 ? 'g.lose' : 'g.draw'))}</h2>` +
    `<ol class="res-rank br-res"><li class="me"><b>${esc(t('side.ns'))}</b><span>${a[0]} ${esc(unit)}</span></li><li><b>${esc(t('side.ew'))}</b><span>${a[1]} ${esc(unit)}</span></li></ol>` +
    `<p>${esc(t('g.sum.' + G.R.mode, { n: G.no }))}</p>`;
  openOv('#resOverlay');
}
$('#resClose').onclick = () => closeOv('#resOverlay');
$('#resAgain').onclick = () => { closeOv('#resOverlay'); newGame({ mode: G ? G.R.mode : set.mode, lvl: LV() }); };

/* ---------------- your input ---------------- */
function myLegal() { return S && S.phase === 'play' && mine(S.turn) && !U.trickShow && !(PZ() && U.puzzle.done) ? BR.legal(S, S.turn) : []; }
function tapCard(c, seat) {
  if (!S || U.res) return;
  if (S.phase !== 'play') return;
  const L = myLegal(); if (!L.length) { toast(t('ck.notTurn')); return; }
  if (seat !== S.turn) { if (mine(seat) && BR.legal(S, S.turn).length) { sfx('bad'); say(t('why.turn', { n: SEATN(S.turn) })); shake(c); } return; }
  if (!L.includes(c)) { sfx('bad'); say(illegalWhy(c)); shake(c); return; }
  if (TUT() && !BrTut.allow('select', [c])) return;
  if (TUT() && U.sel !== c) { U.sel = c; sfx('sel'); render(); return; }
  if (U.sel === c || set.tap1) { playMine(c); return; }
  U.sel = c; sfx('sel'); render();
}
function say(m) { if (TUT()) BrTut.say(m); else toast(m); }
function illegalWhy(c) { const ls = suit(S.trick[0].c); return t('why.follow', { s: BR.SYM[ls] }); }
function shake(c) { const e = document.querySelector(`#brTable .cd[data-c="${c}"]`); if (!e) return; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
function playMine(c) {
  const L = myLegal(); if (!L.includes(c)) return;
  const seat = S.turn;
  if (TUT()) { if (!BrTut.allow('play', [c])) return; act(seat, c); BrTut.after('play'); return; }
  if (PZ()) { window.BrPuzzles.mine(S, seat, c); act(seat, c); return; }
  act(seat, c);
}
function myCall(c) {
  if (!S || S.phase !== 'auction' || !mine(S.turn)) return;
  if (!BR.legalCalls(S, 0).includes(c)) { sfx('bad'); return; }
  if (TUT() && !BrTut.allow('call', [c])) return;
  doCall(0, c);
  if (TUT()) BrTut.after('call');
}
function hint() {
  if (!S || U.res) return;
  if (S.phase === 'auction' && !mine(S.turn) && !TUT() && !PZ()) { toast(t('ck.notTurn')); return; }
  if (TUT()) { const w = BrTut.want(); if (!w) { BrTut.allow('hint', []); return; } if (S.phase === 'auction') { U.bidSel = w[0]; U.bidLv = BR.isBid(w[0]) ? BR.level(w[0]) : 0; } else U.sel = w[0]; sfx('sel'); render(); return; }
  if (PZ()) { window.BrPuzzles.hint(); return; }
  if (S.phase === 'auction' && mine(S.turn)) { const r = BS.choose(S, 0, 20); U.bidSel = r.c; U.bidLv = BR.isBid(r.c) ? BR.level(r.c) : 0; sfx('sel'); render(); return; }
  const L = myLegal(); if (!L.length) return;
  const C = U.coach && U.coach.key === stateKey() && U.coach.list && U.coach.list.length ? U.coach.list.slice().sort((a, b) => AI.scoreOf(b) - AI.scoreOf(a) || rank(a.c) - rank(b.c))[0].c : AI.heur(S, S.turn);
  U.sel = C; sfx('sel'); render();
}
const stateKey = () => S ? S.no + ':' + S.phase + ':' + S.calls.length + ':' + S.log.length : '';

/* ---------------- the coach (sampling in the worker) ---------------- */
let coachN = 0;
function requestCoach() {
  if (!S || !set.coach) return;
  const key = stateKey();
  if (U.coach && U.coach.key === key) return;
  U.coach = { key, busy: 1 };
  if (S.phase === 'auction') { U.coach.rec = BS.choose(S, 0, 20); U.coach.busy = 0; renderSide(); return; }
  const my = ++coachN, seat = S.turn, n = BR.legal(S, seat).length;
  if (S.hands[seat].length > 11 || n <= 1) { U.coach.busy = 0; U.coach.list = null; U.coach.early = n > 1; renderSide(); return; }
  think('eval', S, seat, 0, { n: S.hands[seat].length >= 10 ? 12 : 20, ms: 1400 }).then(r => {
    if (my !== coachN || !U.coach || U.coach.key !== key) return;
    Object.assign(U.coach, { list: r ? r.list : [], worlds: r ? r.worlds : 0, busy: 0 }); renderSide();
  });
}

/* ---------------- the table ---------------- */
// positions on the felt (fractions): the trick cards of each seat
const TP = { 0: [.5, .64], 1: [.37, .51], 2: [.5, .41], 3: [.63, .51] };
function layoutHand(W, H, n, suits) {
  const gaps = Math.max(0, suits - 1);
  let cw = Math.min(W > 900 ? 100 : 84, H / 1.42);
  const maxStep = cw * 1.04;
  let step = n > 1 ? Math.min(maxStep, (W - cw - gaps * cw * .18) / (n - 1)) : 0;
  if (step < cw * .34 && n > 1) { cw = Math.max(40, (W - gaps * 8) / (1 + (n - 1) * .36)); step = (W - cw - gaps * cw * .12) / (n - 1); }
  return { cw, ch: cw * 1.4, step, gap: Math.min(cw * .18, step * .4) };
}
function plateHtml(s) {
  const N = NAMES(), nm = N[s];
  const act = S.turn === s && !U.trickShow && !U.res && S.phase !== 'end';
  const tags = [];
  if (S.dealer === s && S.phase === 'auction') tags.push(`<i class="tg dl" title="${esc(t('dealer'))}">${esc(t('dealerS'))}</i>`);
  if (S.contract && S.phase !== 'auction') { if (S.contract.decl === s) tags.push(`<i class="tg dc">${esc(t('declS'))}</i>`); else if (isDummy(s)) tags.push(`<i class="tg dm">${esc(t('dummyS'))}</i>`); }
  const vul = S.vul[side(s)];
  const thinking = act && !mine(s) && U.think ? '<span class="think"><i></i><i></i><i></i></span>' : '';
  const sub = s === 0 ? SEATN(0) : SEATN(s) + ' · ' + (s === 2 ? t('partner') : lvLabel(LV()));
  return `<div class="plate${vul ? ' vul' : ''}"><span class="ava av${s}">${BR.SEATL[s]}</span><span class="pn"><b>${esc(nm)}</b><small>${esc(sub)}</small></span>${thinking}${tags.join('')}</div>`;
}
// a face-up hand as suit columns (North at the top) or suit rows (West / East)
function handBlock(s, W, H, cw, vertical) {
  const hand = BR.sortDisp(S.hands[s], BR.trumpOf(S) >= 0 ? BR.trumpOf(S) : null);
  const bySuit = []; hand.forEach(c => { const k = suit(c); let g = bySuit.find(x => x.s === k); if (!g) bySuit.push(g = { s: k, cs: [] }); g.cs.push(c); });
  const L = mine(s) && S.phase === 'play' && S.turn === s && !U.trickShow ? new Set(myLegal()) : null;
  const ch = cw * 1.4;
  let h = '';
  if (vertical) {
    // columns side by side, each column's cards overlapping downwards
    const colW = cw * 1.06, maxN = Math.max(1, ...bySuit.map(g => g.cs.length));
    // the tutorial spreads the columns more (the card to play must show more than its corner) and brings that card to the front
    const off = TUT() ? Math.max(cw * .5, Math.min(cw * .62, (H * 1.5 - ch) / Math.max(1, maxN - 1))) : Math.max(cw * .3, Math.min(cw * .42, (H - ch) / Math.max(1, maxN - 1)));
    const tot = bySuit.length * colW;
    bySuit.forEach((g, i) => g.cs.forEach((c, j) => {
      const cls = cardCls(c, s, L);
      h += Cards.html(c, { cls, k: 'h' + c, style: `left:${i * colW}px;top:${j * off}px;z-index:${/tut-want/.test(cls) ? 60 : j + 1};--d:${(i * 4 + j) * 24}ms` });
    }));
    return { h, w: tot, hh: ch + (maxN - 1) * off };
  }
  // rows, one per suit, cards overlapping sideways
  const maxN = Math.max(1, ...bySuit.map(g => g.cs.length)), rowH = PZ() ? Math.min(ch * 1.04, H / Math.max(1, bySuit.length)) : Math.min(ch * .62, H / Math.max(4, bySuit.length));   // puzzles: few cards, rows side by side without overlapping
  const off = Math.max(cw * .28, Math.min(cw * .44, (W - cw) / Math.max(1, maxN - 1)));
  bySuit.forEach((g, i) => g.cs.forEach((c, j) => {
    const cls = cardCls(c, s, L);
    h += Cards.html(c, { cls, k: 'h' + c, style: `left:${j * off}px;top:${i * rowH}px;z-index:${i * 13 + j + 1};--d:${(i * 4 + j) * 24}ms` });
  }));
  return { h, w: cw + (maxN - 1) * off, hh: (bySuit.length - 1) * rowH + ch };
}
function cardCls(c, s, L) {
  let cls = '';
  if (U.sel === c) cls += 'sel ';
  if (L) cls += L.has(c) ? 'can ' : 'dim ';
  if (TUT() && BrTut.glow && BrTut.glow(c)) cls += 'tut-want ';
  if (PZ() && U.puzzle.glow && U.puzzle.glow.includes(c)) cls += 'tut-want ';
  return cls;
}
function backFan(s, n, cw, vertical) {
  let h = ''; const step = vertical ? cw * .1 : cw * .12;
  for (let i = 0; i < n; i++) h += `<span class="cd pc dn" data-k="b${s}_${i}" style="${vertical ? `top:${i * step}px` : `left:${i * step}px`};z-index:${i}"><span class="in"><div class="fr"></div><div class="bk"></div></span></span>`;
  return h;
}
function trickHtml(cw, W, H) {
  const tr = U.trickShow ? U.trickShow.cards : S.trick;
  if (!tr.length) return '';
  const w = Math.min(cw * .9, W * .17, H * .15), go = U.trickShow && U.trickShow.go;
  return tr.map((p, i) => {
    const [fx, fy] = TP[p.s];
    let st = `left:${(fx * 100).toFixed(2)}%;top:${(fy * 100).toFixed(2)}%;--cw:${w.toFixed(1)}px;--chh:${(w * 1.4).toFixed(1)}px;z-index:${10 + i}`;
    if (go) { const [gx, gy] = TP[U.trickShow.win]; const dx = (gx - fx) * 3.2, dy = (gy - fy) * 3.2; st += `;--gx:${(dx * 100).toFixed(1)}%;--gy:${(dy * 100).toFixed(1)}%`; }
    const win = U.trickShow && U.trickShow.win === p.s && !go;
    return `<div class="htr s${p.s}${go ? ' go' : ''}${win ? ' win' : ''}" style="${st}" data-k="tr${p.c}">${Cards.html(p.c, { cls: 'in-trick', k: 'tc' + p.c })}</div>`;
  }).join('');
}
// the auction table in the middle of the felt (W N E S columns)
function auctionHtml(small) {
  const order = [1, 2, 3, 0], rows = [];
  let row = [], col = order.indexOf(S.dealer);
  for (let i = 0; i < col; i++) row.push('<td></td>');
  S.calls.forEach((x, i) => {
    const m = BS.explain(S.calls, i);
    const last = i === S.calls.length - 1;
    row.push(`<td class="${last ? 'last' : ''}${side(x.s) === 0 ? ' ns' : ''}" data-ci="${i}" title="${esc(SEATN(x.s) + ' ' + callTxt(x.c) + ': ' + meaning(m))}">${callHtml(x.c)}</td>`);
    if (row.length === 4) { rows.push(row); row = []; }
  });
  if (S.phase === 'auction') { const cur = `<td class="cur"><i class="dots"><b></b><b></b><b></b></i></td>`; row.push(cur); }
  if (row.length) { while (row.length < 4) row.push('<td></td>'); rows.push(row); }
  const head = order.map(s => `<th class="${s === S.dealer ? 'dl' : ''}${S.vul[side(s)] ? ' vul' : ''}${side(s) === 0 ? ' ns' : ''}">${esc(SEATN(s))}</th>`).join('');
  return `<table class="br-auc${small ? ' small' : ''}"><thead><tr>${head}</tr></thead><tbody>${rows.map(r => `<tr>${r.join('')}</tr>`).join('')}</tbody></table>`;
}
function centerHtml(W, H) {
  if (S.phase === 'auction') { const v = S.vul[0] && S.vul[1] ? t('vul.both') : S.vul[0] ? t('vul.ns') : S.vul[1] ? t('vul.ew') : t('vul.none'); return `<div class="br-mid" data-k="mid">${auctionHtml()}<div class="au-cap">${esc(t('board.no', { n: S.no }))} · ${esc(v)}</div></div>`; }
  if (PZ()) return '';
  if (U.res && !TUT()) return resHtml();
  if (U.res && TUT()) return tutResHtml();
  return '';
}
// the contract chip in the corner: contract, declarer, tricks
function chipHtml() {
  if (PZ()) { const P = U.puzzle.P, ds = S.won[0]; return `<div class="br-chip ct pz" data-k="chip"><span class="bc-b">${esc(t('pz.goalS'))}</span><span class="bc-c">${P.tr === 4 ? `<i class="nt">${esc(t('nt'))}</i>` : SY(P.tr)}</span><span class="bc-t"><b class="me">${ds}</b>/${P.n} · <span>${esc(t('pz.of', { k: P.k }))}</span></span></div>`; }
  if (!S.contract || S.phase === 'auction') {
    const v = S.vul[0] && S.vul[1] ? t('vul.both') : S.vul[0] ? t('vul.ns') : S.vul[1] ? t('vul.ew') : t('vul.none');
    return `<div class="br-chip" data-k="chip"><span class="bc-b">${esc(t('board.no', { n: S.no }))}</span><span class="bc-v">${esc(v)}</span><span class="bc-d">${esc(t('dealer'))}: ${esc(SEATN(S.dealer))}</span></div>`;
  }
  const ct = S.contract, ds = side(ct.decl), need = ct.level + 6;
  return `<div class="br-chip ct" data-k="chip"><span class="bc-c">${ctHtml(ct)}</span><span class="bc-d">${esc(SEATN(ct.decl))}${S.vul[ds] ? ` · <em class="vv">${esc(t('vulS'))}</em>` : ''}</span>` +
    `<span class="bc-t"><b class="${ds === 0 ? 'me' : ''}">${S.won[ds]}</b>/${need} · <span>${esc(t('def'))} ${S.won[1 - ds]}</span></span></div>`;
}
function resHtml() {
  const R = U.res; if (!R) return '';
  const ct = S.contract;
  let head, sub = '', cls = '';
  if (!ct) { head = t('res.passout'); cls = 'even'; }
  else {
    const r = BR.resultOf(S), ds = side(ct.decl), d = r.diff;
    head = d >= 0 ? (d === 0 ? t('res.made', { c: ctTxt(ct) }) : t('res.over', { c: ctTxt(ct), n: d })) : t('res.down', { c: ctTxt(ct), n: -d });
    const ns = BR.dupScoreNS(S);
    sub = `${SEATN(ct.decl)} · ${t('res.tricks', { n: S.won[ds] })} · ${t('side.ns')} ${ns > 0 ? '+' : ''}${ns}`;
    cls = (ds === 0) === (d >= 0) ? 'win' : 'lose';
  }
  // the score, line by line (Law 77): trick points, overtricks, the bonuses — or the undertricks for the defenders
  let parts = '';
  if (ct) {
    const ds = side(ct.decl), p = BR.scoreParts(ct, S.won[ds], S.vul[ds]), rows = [], dup = G.R.mode === 'dup';
    const who = k => t(k === 0 ? 'side.ns' : 'side.ew');
    if (p.made) {
      rows.push([t(dup ? 'res.p.below' : 'res.p.belowL'), p.below, ds]);
      if (p.over) rows.push([t('res.p.over'), p.over, ds]);
      if (p.insult) rows.push([t('res.p.insult'), p.insult, ds]);
      if (p.slam) rows.push([t('res.p.slam'), p.slam, ds]);
      if (dup && p.game) rows.push([t('res.p.game'), p.game, ds]);
      if (dup && p.part) rows.push([t('res.p.part'), p.part, ds]);
    } else rows.push([t('res.p.under', { n: p.need - p.tricks }), p.under, 1 - ds]);
    if (!dup && R.honors) rows.push([t('res.p.honors'), R.honors.pts, side(R.honors.s)]);
    if (!dup && R.gameBonus) rows.push([t('res.p.game'), R.gameBonus, R.game]);
    if (!dup && R.part4 != null) rows.push([t('res.p.part4'), 100, R.part4]);
    if (!dup && R.rubber) rows.push([t('res.p.rubber'), R.rubber.bonus, R.rubber.w]);
    parts = `<table class="br-parts">${rows.map(([l, v, sd]) => `<tr><th>${esc(l)}</th><td class="${sd === 0 ? 'ns' : 'ew'}">${esc(who(sd))}</td><td>+${v}</td></tr>`).join('')}</table>`;
  }
  let extra = parts;
  if (G.R.mode === 'dup' && R.other) {
    const o = R.other;
    extra += `<div class="hres-o"><span>${esc(t('res.other'))}</span><b>${ctHtml(o.contract)}${o.contract ? ' ' + esc(SEATN(o.contract.decl)) : ''}</b><em>${o.ns > 0 ? '+' : ''}${o.ns}</em><strong class="${R.imp > 0 ? 'pos' : R.imp < 0 ? 'neg' : ''}">${R.imp > 0 ? '+' : ''}${R.imp} IMP</strong></div>`;
  } else if (G.R.mode !== 'dup') {
    const bits = [];
    if (R.honors) bits.push(t('res.honors', { n: R.honors.pts, s: SEATN(R.honors.s) }));
    if (R.game != null) bits.push(t('res.game', { s: t(R.game === 0 ? 'side.ns' : 'side.ew') }));
    if (R.rubber) bits.push(t('res.rubber', { s: t(R.rubber.w === 0 ? 'side.ns' : 'side.ew'), n: R.rubber.bonus }));
    if (R.part4 != null) bits.push(t('res.part4'));
    extra += `<div class="hres-o"><span>${esc(t('side.ns'))} ${G.total[0]}</span><span>${esc(t('side.ew'))} ${G.total[1]}</span></div>` + (bits.length ? `<p>${esc(bits.join(' · '))}</p>` : '');
  }
  return `<div class="hres br-hres ${cls}" data-k="hres"><b class="hres-h">${esc(head)}</b>${sub ? `<p class="hres-s">${esc(sub)}</p>` : ''}${extra}` +
    `<div class="hres-b">${G.over ? `<button class="abtn go" id="hrNext">${esc(t('r.final'))}<kbd>Space</kbd></button>` : `<button class="abtn go" id="hrNext">${esc(t('r.next'))}<kbd>Space</kbd></button>`}</div></div>`;
}
function tutResHtml() { const r = U.res.r; return `<div class="hres br-hres win" data-k="hres"><b class="hres-h">${esc(r.made ? t('res.made', { c: ctTxt(S.contract) }) : t('res.down', { c: ctTxt(S.contract), n: -r.diff }))}</b></div>`; }
function render() {
  if (!S) return;
  const box = $('#brTable'), W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  const pc = matchMedia(window.HeaderBar && HeaderBar.MEDIA || '(min-width:1040px)').matches;
  // your hand (South) along the bottom
  const hand = BR.sortDisp(S.hands[0], BR.trumpOf(S) >= 0 && S.phase !== 'auction' ? BR.trumpOf(S) : null), nS = new Set(hand.map(suit)).size;
  const handW = W - (pc ? 60 : 16), handH = H * (pc ? .25 : .2);
  const lay = layoutHand(handW, handH, Math.max(hand.length, 1), nS);
  const L0 = S.phase === 'play' && S.turn === 0 && mine(0) ? new Set(myLegal()) : null;
  let h = '';
  // seats
  const small = Math.max(34, Math.min(lay.cw * .62, W * .085));
  for (const s of [1, 2, 3]) {
    let inner = '';
    const n = S.hands[s].length;
    if (shown(s) && n) {
      if (s === 2) { const b = handBlock(2, Math.min(W * (pc ? .62 : .56), 6 * small * 1.1), H * .25, small, true); inner = `<div class="br-hand n" style="width:${b.w.toFixed(0)}px;height:${b.hh.toFixed(0)}px;--cw:${small.toFixed(1)}px;--chh:${(small * 1.4).toFixed(1)}px">${b.h}</div>`; }
      else { const b = handBlock(s, W * (pc || !PZ() ? .26 : .3), H * (pc ? .42 : PZ() ? .48 : .34), small * .92, false); inner = `<div class="br-hand ${s === 1 ? 'w' : 'e'}" style="width:${b.w.toFixed(0)}px;height:${b.hh.toFixed(0)}px;--cw:${(small * .92).toFixed(1)}px;--chh:${(small * .92 * 1.4).toFixed(1)}px">${b.h}</div>`; }
    } else if (n) inner = `<div class="br-backs ${s === 2 ? 'n' : s === 1 ? 'w' : 'e'}" style="--cw:${(small * .62).toFixed(1)}px;--chh:${(small * .62 * 1.4).toFixed(1)}px">${backFan(s, n, small * .62, s !== 2)}</div>`;
    h += `<div class="br-seat s${s}${S.turn === s && S.phase !== 'end' && !U.trickShow ? ' act' : ''}" data-k="seat${s}">${plateHtml(s)}${inner}</div>`;
  }
  h += `<div class="me-plate br-me" data-k="me" style="bottom:${Math.round(lay.ch + (pc ? 22 : 12))}px"><div class="br-seat s0${S.turn === 0 && S.phase !== 'end' && !U.trickShow ? ' act' : ''}">${plateHtml(0)}</div></div>`;
  h += chipHtml().replace('data-k="chip"', `data-k="chip" style="bottom:max(calc(var(--rail,20px) + ${pc ? 30 : 31}%),${Math.round(lay.ch + (pc ? 22 : 12) + (pc ? 52 : 42))}px)"`);
  h += trickHtml(lay.cw, W, H);
  h += centerHtml(W, H);
  // South's hand
  const tot = lay.cw + Math.max(0, hand.length - 1) * lay.step + (nS - 1) * lay.gap;
  let x = (handW - tot) / 2, prevS = -1;
  const deal = U.deal && Date.now() - U.deal < 1400;
  const cards = hand.map((c, i) => {
    if (prevS >= 0 && suit(c) !== prevS) x += lay.gap;
    prevS = suit(c);
    const lift = lay.ch * .24 + (U.sel === c ? -lay.ch * .22 : 0);
    const cls = cardCls(c, 0, L0) + (deal ? 'dealing' : '');
    const el = Cards.html(c, { cls, k: 'h' + c, style: `transform:translate(${x.toFixed(1)}px,${lift.toFixed(1)}px);z-index:${i + 1};--d:${i * 30}ms` });
    x += lay.step; return el;
  }).join('');
  h += `<div class="ghand hhand${L0 && L0.size ? ' turn' : ''}${isDummy(0) ? ' dummy' : ''}" id="brHand" data-k="hand" style="--cw:${lay.cw.toFixed(1)}px;--chh:${lay.ch.toFixed(1)}px;height:${(lay.ch * 1.24).toFixed(0)}px;width:${handW}px">${cards}</div>`;
  patch(box, h);
  box.classList.toggle('small', lay.cw < 60);
  box.classList.toggle('auction', S.phase === 'auction'); document.body.classList.toggle('auc-on', S.phase === 'auction' && !U.res);
  wireTable();
  const nx = $('#hrNext'); if (nx) nx.onclick = nextBoard;
  renderActbar(); renderSide(); renderNums();
  if (window.BrTut) BrTut.ev('render');
}
function wireTable() {
  const tb = $('#brTable'); if (tb._w) return; tb._w = 1;
  tb.addEventListener('click', e => {
    const cd = e.target.closest('.cd[data-c]'); if (!cd) return;
    const seatEl = cd.closest('.br-seat'), seat = cd.closest('#brHand') ? 0 : seatEl ? +seatEl.className.match(/\bs(\d)\b/)[1] : -1;
    if (seat >= 0 && !cd.closest('.htr')) tapCard(+cd.dataset.c, seat);
  });
  tb.addEventListener('dblclick', e => { const cd = e.target.closest('.cd[data-c]'); if (cd && S && S.phase === 'play' && !cd.closest('.htr')) { const c = +cd.dataset.c; if (myLegal().includes(c)) playMine(c); } });
  tb.addEventListener('contextmenu', e => { e.preventDefault(); U.sel = null; render(); });
}

/* ---------------- the action bar: the bidding box / play ---------------- */
function renderActbar() {
  const bar = $('#actbar'); if (!S) return;
  if (U.res) { patch(bar, `<div class="ab-msg">${esc(t(G && G.over ? 'ab.over' : 'ab.boardEnd'))}</div>`); return; }
  if (PZ()) { patch(bar, `<div class="ab-msg">${esc(window.BrPuzzles.barMsg())}</div>` + (myLegal().length ? `<div class="ab-btns main"><button class="abtn go" id="abPlay"${U.sel != null && myLegal().includes(U.sel) ? '' : ' disabled'}>${esc(U.sel != null ? t('btn.playC', { c: cname(U.sel) }) : t('btn.play'))}<kbd>Space</kbd></button></div>` : '')); const ap = $('#abPlay'); if (ap) ap.onclick = () => { if (U.sel != null) playMine(U.sel); }; return; }
  if (S.phase === 'auction') {
    if (!mine(S.turn)) { patch(bar, `<div class="ab-msg wait">${esc(t('ab.waitBid', { n: SEATN(S.turn) }))}</div>`); return; }
    const L = new Set(BR.legalCalls(S, 0)), lb = BR.lastBidInfo(S.calls).bid;
    const minLv = lb < 0 ? 1 : BR.level(lb) + (BR.strainOf(lb) === 4 ? 1 : 0);
    const lv = U.bidLv || 0, sel = U.bidSel;
    const lvBtns = [1, 2, 3, 4, 5, 6, 7].map(l => `<button type="button" class="bb-lv${lv === l ? ' sel' : ''}" data-lv="${l}"${l < minLv ? ' disabled' : ''}>${l}</button>`).join('');
    const stBtns = [0, 1, 2, 3, 4].map(st => { const c = lv ? BR.bid(lv, st) : -1; return `<button type="button" class="bb-st st${st}${sel === c ? ' sel' : ''}" data-st="${st}"${!lv || !L.has(c) ? ' disabled' : ''}>${st === 4 ? esc(t('nt')) : SY(st)}</button>`; }).join('');
    const other = [[BR.PASS, t('call.pass'), 'ps'], [BR.DBL, 'X', 'x'], [BR.RDBL, 'XX', 'xx']].map(([c, lab, k]) => `<button type="button" class="bb-o ${k}${sel === c ? ' sel' : ''}" data-call="${c}"${L.has(c) ? '' : ' disabled'}>${esc(lab)}</button>`).join('');
    const mean = sel != null && set.coach ? meaningOfMine(sel) : '';
    const msg = sel != null ? `<b class="bb-cur">${callHtml(sel)}</b>${mean ? `<span class="bb-mean">${esc(mean)}</span>` : ''}` : esc(t('ab.bid'));
    patch(bar, `<div class="ab-msg bb-msg">${msg}</div><div class="bbox"><div class="bb-row lv">${lvBtns}</div><div class="bb-row ot">${other}</div><div class="bb-row st">${stBtns}</div><button type="button" class="abtn go bb-go" id="abBid"${sel != null ? '' : ' disabled'}>${esc(sel != null ? t('btn.bidC', { c: callTxt(sel) }) : t('btn.bid'))}<kbd>Space</kbd></button></div>`);
    bar.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { U.bidLv = +b.dataset.lv; if (U.bidSel != null && BR.isBid(U.bidSel) && BR.level(U.bidSel) !== U.bidLv) U.bidSel = null; sfx('sel'); renderActbar(); });
    bar.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const c = BR.bid(U.bidLv, +b.dataset.st); if (U.bidSel === c && (set.tap1)) { myCall(c); return; } U.bidSel = c; sfx('sel'); renderActbar(); });
    bar.querySelectorAll('[data-call]').forEach(b => b.onclick = () => { const c = +b.dataset.call; U.bidSel = c; U.bidLv = 0; sfx('sel'); renderActbar(); });
    $('#abBid').onclick = () => { if (U.bidSel != null) myCall(U.bidSel); };
    return;
  }
  if (U.trickShow) { patch(bar, `<div class="ab-msg wait">${esc(t('ab.took', { n: SEATN(U.trickShow.win) }))}</div>`); return; }
  if (S.phase !== 'play') { patch(bar, `<div class="ab-msg wait">${esc(t('ab.waitOther'))}</div>`); return; }
  if (!mine(S.turn)) { patch(bar, `<div class="ab-msg wait">${esc(t('ab.wait', { n: SEATN(S.turn) }))}</div>`); return; }
  let msg;
  const from = S.turn === 0 ? '' : t('ab.fromN');
  if (!S.trick.length) msg = (S.log.length ? t('ab.lead') : t('ab.openLead')) + from;
  else { const ls = suit(S.trick[0].c); msg = (S.hands[S.turn].some(c => suit(c) === ls) ? t('ab.follow', { s: BR.SYM[ls] }) : t('ab.void', { s: BR.SYM[ls] })) + from; }
  const sel = U.sel != null && myLegal().includes(U.sel);
  patch(bar, `<div class="ab-msg">${esc(msg)}</div><div class="ab-btns main"><button class="abtn" id="abHint">${esc(t('btn.hint'))}<kbd>H</kbd></button><button class="abtn go" id="abPlay"${sel ? '' : ' disabled'}>${esc(sel ? t('btn.playC', { c: cname(U.sel) }) : t('btn.play'))}<kbd>Space</kbd></button></div>`);
  $('#abPlay').onclick = () => { if (U.sel != null) playMine(U.sel); }; $('#abHint').onclick = hint;
}
// what my call would show (the system's meaning at this point of the auction)
function meaningOfMine(c) { const calls = S.calls.concat([{ s: 0, c }]); try { return meaning(BS.explain(calls, calls.length - 1)); } catch (e) { return ''; } }

/* ---------------- side panel ---------------- */
const coachSw = () => `<button type="button" class="ck-sw${set.coach ? ' on' : ''}" data-csw role="switch" aria-checked="${set.coach ? 'true' : 'false'}" title="${esc(t('set.coach'))}"><b>${set.coach ? 'ON' : 'OFF'}</b><i></i></button>`;
function renderSide() {
  if (!S) return;
  const pz = PZ();
  $('#puzzleCard').hidden = !pz;
  let h = '';
  if (!pz) {
    if (set.coach) h += `<div class="card coach-card" data-pt="coach" data-k="coach"><h3>${esc(t(S.phase === 'auction' ? 'side.bidhelp' : 'side.coach'))}${coachSw()}</h3>${coachHtml()}</div>`;
    else h += `<div class="card coach-card ck-off" data-pt="coach" data-k="coach"><h3>${esc(t('side.coach'))}${coachSw()}</h3><p class="muted">${esc(t('coach.off'))}</p></div>`;
  }
  if (!pz) h += `<div class="card auc-card" data-pt="auc" data-k="auc"><h3>${esc(t('side.auc'))}<span class="h3s">${esc(t('board.no', { n: S.no }))}</span></h3>${aucSideHtml()}</div>`;
  if (!pz) h += `<div class="card sc-card" data-pt="score" data-k="score"><h3>${esc(t('side.score'))}<span class="h3s">${esc(t('mode.' + G.R.mode))}</span></h3>${scoreHtml()}</div>`;
  h += `<div class="card log-card" data-pt="log" data-k="log"><h3>${esc(t('side.log'))}</h3><div class="pk-log" id="brLog">${logHtml()}</div></div>`;
  patch($('#side'), h);
  const lg = $('#brLog'); if (lg) lg.scrollTop = lg.scrollHeight;
  $$('#side [data-pick]').forEach(b => b.onclick = () => { const c = +b.dataset.pick; if (S.phase === 'play' && myLegal().includes(c)) { U.sel = c; render(); } });
  const rb = $('#ckBidPick'); if (rb) rb.onclick = () => { const c = +rb.dataset.c; U.bidSel = c; U.bidLv = BR.isBid(c) ? BR.level(c) : 0; render(); };
  mTabs();
}
function aucSideHtml() {
  if (!S.calls.length) return `<p class="muted">${esc(t('auc.none'))}</p>`;
  const list = S.calls.map((x, i) => { const m = BS.explain(S.calls, i); return `<div class="au-row s${x.s}${side(x.s) === 0 ? ' ns' : ''}"><span class="au-who">${esc(SEATN(x.s))}</span>${callHtml(x.c)}<span class="au-m">${esc(meaning(m)) || '—'}</span></div>`; }).join('');
  return `<div class="au-list">${list}</div>`;
}
function scoreHtml() {
  const R = G.R;
  if (R.mode === 'dup') {
    const rows = G.hist.slice(-8).map(r => `<tr><td>${r.no}</td><td>${ctHtml(r.contract)}${r.contract ? `<small>${esc(BR.SEATL[r.contract.decl])}</small>` : ''}</td><td>${r.ns > 0 ? '+' : ''}${r.ns}</td><td>${r.other ? (r.other.ns > 0 ? '+' : '') + r.other.ns : '…'}</td><td class="${r.imp > 0 ? 'pos' : r.imp < 0 ? 'neg' : ''}">${r.imp != null ? (r.imp > 0 ? '+' : '') + r.imp : ''}</td></tr>`).join('');
    return `<table class="sc-tbl br-sc"><tr><th>#</th><th>${esc(t('sc.contract'))}</th><th>${esc(t('sc.ns'))}</th><th>${esc(t('sc.other'))}</th><th>IMP</th></tr>${rows}<tr class="tot"><td>Σ</td><td colspan="3">${esc(t('side.ns'))} ${G.imps[0]} − ${G.imps[1]} ${esc(t('side.ew'))}</td><td>${G.imps[0] - G.imps[1] > 0 ? '+' : ''}${G.imps[0] - G.imps[1]}</td></tr></table>` +
      `<div class="sc-bar"><i style="width:${(Math.min(G.no, R.boards) / R.boards * 100).toFixed(1)}%"></i><span>${esc(t('sc.boards', { n: G.no, m: R.boards }))}</span></div>`;
  }
  // rubber / Chicago: we / they, above and below the line
  const above = G.above, below = G.below, done = G.done || [0, 0];
  const v = S.vul;
  return `<div class="br-rub"><div class="rb-h"><span class="${v[0] ? 'vul' : ''}">${esc(t('sc.we'))}</span><span class="${v[1] ? 'vul' : ''}">${esc(t('sc.they'))}</span></div>` +
    `<div class="rb-a"><b>${above[0]}</b><b>${above[1]}</b></div><div class="rb-line"></div><div class="rb-b"><b>${done[0]}${below[0] ? ` <small>+${below[0]}</small>` : ''}</b><b>${done[1]}${below[1] ? ` <small>+${below[1]}</small>` : ''}</b></div>` +
    `<div class="rb-t"><span>${esc(t('sc.total'))}</span><b>${G.total[0]}</b><b>${G.total[1]}</b></div>` +
    `<p class="diff-desc">${esc(R.mode === 'chicago' ? t('sc.chicago', { n: ((G.no - 1) % 4) + 1 }) : t('sc.rubber', { a: G.games[0], b: G.games[1] }))}</p></div>`;
}
function logHtml() {
  let h = '';
  for (const tr of S.tricks) {
    const k = S.tricks.indexOf(tr) + 1;
    h += `<div class="lg t${side(tr.win) === 0 ? ' me' : ''}"><b>${esc(t('log.trick', { n: k }))}</b><span class="mc-row">${tr.cards.map(x => Cards.mini(x.c, x.s === tr.win ? 'w' : '')).join('')}</span><em>${esc(SEATN(tr.win))}</em></div>`;
  }
  if (S.trick.length) h += `<div class="lg cur"><b>${esc(t('log.trick', { n: S.tn + 1 }))}</b><span class="mc-row">${S.trick.map(x => Cards.mini(x.c)).join('')}</span></div>`;
  if (!h) h = `<p class="muted">${esc(t('log.none'))}</p>`;
  return h;
}
/* ---- the coach ---- */
function coachHtml() {
  if (U.res) return `<p class="muted">${esc(t('ck.boardEnd'))}</p>` + tipsHtml(tipList('end'));
  if (TUT()) return `<p class="muted">${esc(t('ck.tut'))}</p>`;
  const C = U.coach && U.coach.key === stateKey() ? U.coach : null;
  if (S.phase === 'auction') {
    let h = '';
    if (S.calls.length) { const i = S.calls.length - 1, x = S.calls[i]; h += `<div class="ck-last"><span class="au-who">${esc(SEATN(x.s))}</span>${callHtml(x.c)}<p>${esc(meaning(BS.explain(S.calls, i))) || esc(t('m.none'))}</p></div>`; }
    if (mine(S.turn)) {
      const rec = C && C.rec;
      if (rec) h += `<div class="rec"><span class="rb">${callHtml(rec.c)}</span><p>${esc(t('ck.recBid'))}<br>${esc(meaning(Object.assign({ k: rec.k, v: rec.v }, rec.sh)))}</p><button type="button" class="sbtn" id="ckBidPick" data-c="${rec.c}">${esc(t('ck.pickBid'))}</button></div>`;
      h += handFacts();
    } else h += `<p class="muted">${esc(t('ck.notTurn'))}</p>` + handFacts();
    return h + tipsHtml(tipList('auction'));
  }
  let h = '';
  const myTurn = S.phase === 'play' && mine(S.turn) && !U.trickShow;
  if (myTurn) {
    if (!C || C.busy) h += `<p class="muted ck-busy">${esc(t('ck.calc'))}</p>`;
    else if (C.early) h += `<p class="muted">${esc(t('ck.early'))}</p>`;
    else if (C.list && C.list.length && C.worlds) {
      const L = C.list.slice().sort((a, b) => AI.scoreOf(b) - AI.scoreOf(a) || rank(a.c) - rank(b.c)), b = L[0];
      const ds = side(S.contract.decl) === side(S.turn);
      h += `<div class="rec"><span class="rb">${Cards.mini(b.c)}</span><p>${esc(t(ds ? 'ck.makeRec' : 'ck.setRec', { p: Math.round(b.make / b.n * 100) }))}</p></div>`;
      const seen = new Set();
      h += `<div class="ev-list"><div class="tips-h">${esc(t(ds ? 'ck.make' : 'ck.set', { n: C.worlds }))}</div>` + L.filter(x => { if (seen.has(x.grp)) return false; seen.add(x.grp); return true; }).map((x, i) => evRow(Cards.mini(x.c), x.make / Math.max(1, x.n), i === 0, U.sel === x.c, x.c)).join('') + `<p class="diff-desc">${esc(t('ck.evHelp'))}</p></div>`;
    }
  } else h += `<p class="muted">${esc(t('ck.notTurn'))}</p>`;
  return h + tipsHtml(tipList('play'));
}
function handFacts() {
  const f = BS.feat(S.hands[0]);
  return `<div class="ck-facts"><span>${esc(t('ck.hcp'))}<b>${f.hcp}</b></span><span>${esc(t('ck.shape'))}<b>${[3, 2, 1, 0].map(s => f.L[s]).join('-')}</b></span><span>${esc(t('ck.bal'))}<b>${esc(t(f.bal ? 'yes' : 'no'))}</b></span></div>`;
}
function evRow(lab, p, best, mine, c) {
  return `<div class="evr${best ? ' best' : ''}${mine ? ' mine' : ''}"${c != null ? ` data-pick="${c}" role="button" tabindex="0"` : ''}><span class="evl">${lab}</span><span class="evb"><i style="width:${(6 + p * 94).toFixed(1)}%"></i></span><b>${Math.round(p * 100)}%</b></div>`;
}
function tipList(ph) {
  const out = [];
  if (ph === 'auction') {
    const f = BS.feat(S.hands[0]);
    if (!S.calls.some(x => BR.isBid(x.c))) out.push(t(f.hcp >= 12 ? 'tip.open' : 'tip.noOpen'));
    out.push(t('tip.hcp'), t('tip.major'), t('tip.game'));
  } else if (ph === 'play' && S.contract) {
    const ds = side(S.contract.decl) === 0;
    if (ds) { out.push(t('tip.plan')); if (BR.trumpOf(S) >= 0) out.push(t('tip.trumps')); out.push(t('tip.finesse'), t('tip.entries')); }
    else out.push(t('tip.lead'), t('tip.second'), t('tip.third'), t('tip.signal'));
  } else out.push(t('tip.end1'), t('tip.end2'));
  return out;
}
function tipsHtml(tips) {
  if (!tips.length) return '';
  const n = 2, open = !!set.tipsOpen, show = open ? tips : tips.slice(0, n);
  return `<div class="tips"><div class="tips-h">💡 ${esc(t('tips.h'))}</div><ul>${show.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` +
    (tips.length > n ? `<button type="button" class="tips-more" id="tipsMore">${esc(open ? t('tips.less') : t('tips.more', { n: tips.length - n }))}</button>` : '') + `</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#tipsMore'); if (!b) return; set.tipsOpen = set.tipsOpen ? 0 : 1; save(); renderSide(); });

/* phones: the side cards become tabs */
function mTabs() {
  const side = $('#sideWrap'), have = new Set($$('#sideWrap [data-pt]').filter(e => !e.hidden).map(e => e.dataset.pt));
  const cur = set.mTab && have.has(set.mTab) ? set.mTab : 'coach';
  side.dataset.pt = cur; $('#side').dataset.pt = cur;
  $$('#mTabs [data-pt]').forEach(b => { b.hidden = !have.has(b.dataset.pt); b.classList.toggle('sel', b.dataset.pt === cur); });
}
$('#mTabRec').onclick = () => window.GameRecord && GameRecord.open();
$$('#mTabs [data-pt]').forEach(b => b.onclick = () => {
  const sc = $('.stage'), pt = b.dataset.pt, same = $('#side').dataset.pt === pt;
  if (same) { sc.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  set.mTab = pt; save(); mTabs();
  const box = $(`#sideWrap [data-pt="${pt}"]:not([hidden])`) || $('#sideWrap');
  const top = sc.scrollTop + box.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8;
  sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
});
function fitLabels() {
  $$('.controls .btn span').forEach(sp => { sp.style.fontSize = ''; if (!sp.offsetParent) return; let f = parseFloat(getComputedStyle(sp).fontSize); while (sp.scrollWidth > sp.clientWidth + .5 && f > 8) { f -= .5; sp.style.fontSize = f + 'px'; } });
}
addEventListener('resize', () => requestAnimationFrame(fitLabels));
{ const sc = $('.stage'), upd = () => { const h = sc.clientHeight; if (h) document.documentElement.style.setProperty('--sh', h + 'px'); };
  if (window.ResizeObserver) new ResizeObserver(upd).observe(sc); upd(); }
if (window.ResizeObserver) { let lw = 0, lh = 0, q = 0; new ResizeObserver(() => { const b = $('#brTable'); if (!b || (b.clientWidth === lw && b.clientHeight === lh)) return; lw = b.clientWidth; lh = b.clientHeight; if (!q) q = requestAnimationFrame(() => { q = 0; if (S) render(); }); }).observe($('#brTable')); }
let HB = null;
function renderNums() {
  const game = `<span class="sg"><b>${esc(t('mode.' + G.R.mode))}</b><em>${esc('CPU ' + lvLabel(LV()))}</em></span>`;
  const stat = (lab, val, cls) => `<span class="ss${cls ? ' ' + cls : ''}"><small>${esc(lab)}</small><b>${val}</b></span>`;
  const ct = S.contract && S.phase !== 'auction' ? ctHtml(S.contract) + ' ' + esc(BR.SEATL[S.contract.decl]) + (S.phase === 'play' && !PZ() ? ` · ${S.won[side(S.contract.decl)]}/${S.contract.level + 6}` : '') : '—';
  const sc = G.R.mode === 'dup' ? `${G.imps[0]}–${G.imps[1]}` : `${G.total[0]}–${G.total[1]}`;
  const stats = stat(t('board.short'), '#' + S.no) + stat(t('sc.contract'), ct) + stat(t('side.score'), sc, 'me');
  $('#infobar').innerHTML = game + stats;
  // phones: the contract and the tricks live here (the chip on the felt is hidden there, it would cover the dummy)
  let ms;
  if (PZ()) { const P = U.puzzle.P; ms = `${esc(t('pz.goalS'))} ${S.won[0]}/${P.n}`; }
  else if (S.contract && S.phase !== 'auction') { const ds = side(S.contract.decl); ms = `#${S.no} · ${esc(ctTxt(S.contract))} ${esc(BR.SEATL[S.contract.decl])} · ${S.won[ds]}/${S.contract.level + 6}`; }
  else ms = `#${S.no} · ${esc(t('auc.s'))}`;
  const mg = `<b>${esc(t('title'))}</b><em>${ms}</em>`;
  if ($('#mGame').innerHTML !== mg) $('#mGame').innerHTML = mg;
  if (HB && HB.on) HB.setInfo(game + `<span class="sdiv"></span>` + stats);
}

/* ---------------- statistics dialog ---------------- */
function openStats() { renderStats(); openOv('#statsOverlay'); }
function renderStats() {
  const st = D.stats;
  if (!st.boards) { $('#statsBody').innerHTML = `<p class="muted center">${esc(t('st.none'))}</p>`; return; }
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const cells = [['st.games', st.games], ['st.gwin', pc(st.gwins, st.games)], ['st.boards', st.boards], ['st.made', pc(st.made, st.decl)], ['st.set', pc(st.set, st.def)], ['st.slams', st.slams], ['st.avg', fmt(st.pts / st.boards)], ['st.imps', st.imps]];
  const lvRows = Object.keys(st.byLv).sort((a, b) => a - b).map(l => { const b = st.byLv[l]; return `<tr><td>Lv.${l}</td><td>${b.g}</td><td>${pc(b.w, b.g)}</td><td>${b.b}</td><td>${fmt(b.p / Math.max(1, b.b))}</td></tr>`; }).join('');
  const mRows = MODES.filter(m => st.byM[m]).map(m => { const b = st.byM[m]; return `<tr><td>${esc(t('mode.' + m))}</td><td>${b.g}</td><td>${pc(b.w, b.g)}</td><td>${b.b}</td><td></td></tr>`; }).join('');
  const th = `<tr><th></th><th>${esc(t('st.games'))}</th><th>${esc(t('st.gwin'))}</th><th>${esc(t('st.boards'))}</th><th>${esc(t('st.avgS'))}</th></tr>`;
  $('#statsBody').innerHTML = `<div class="st-grid">${cells.map(([k, v]) => `<div><small>${esc(t(k))}</small><b>${v}</b></div>`).join('')}</div>` +
    `<div class="st-two"><div><span class="lab">${esc(t('st.byLv'))}</span><table class="st-tbl">${th}${lvRows}</table></div><div><span class="lab">${esc(t('st.byM'))}</span><table class="st-tbl">${th}${mRows}</table></div></div>` +
    `<p class="diff-desc">${esc(t('st.help'))}</p>`;
}
$('#btnStatsClose').onclick = () => closeOv('#statsOverlay');
$('#btnStatsReset').onclick = () => confirmBox(t('st.resetQ'), () => { D.stats = ST0(); save(); renderStats(); });

/* ---------------- dialogs ---------------- */
function openOv(sel) { $$('.overlay.show').forEach(o => o.classList.remove('show')); $(sel).classList.add('show'); }
function closeOv(sel) { $(sel).classList.remove('show'); if (S && !document.querySelector('.overlay.show')) { if (S.phase !== 'end' && !U.trickShow) sched(loop, 200); } }
$$('.overlay').forEach(o => o.addEventListener('pointerdown', e => { if (e.target === o && o.id !== 'rulesOverlay') { if (o.id === 'confirmOverlay') cfDone(false); closeOv('#' + o.id); } }));
let cfCb = null;
function confirmBox(msg, yes) { $('#cfMsg').textContent = msg; cfCb = yes; openOv('#confirmOverlay'); setTimeout(() => $('#cfNo').focus(), 30); }
function cfDone(ok) { closeOv('#confirmOverlay'); const f = cfCb; cfCb = null; if (ok && f) f(); }
$('#cfNo').onclick = () => cfDone(false); $('#cfYes').onclick = () => cfDone(true);
let toastT = 0;
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600); }

/* new game */
let NG = null, ngTab = 'game';
function openNew() { NG = { mode: G ? G.R.mode : set.mode, lvl: LV() }; ngTab = 'game'; renderNew(); openOv('#newOverlay'); }
function seg(items, cur, attr) { return `<div class="seg">${items.map(([val, lab]) => `<button type="button" data-${attr}="${esc(val)}" class="${String(val) === String(cur) ? 'sel' : ''}">${esc(lab)}</button>`).join('')}</div>`; }
const GART = { rubber: ['AS', 'KH', 'QD', 'JC'], chicago: ['AH', 'AS', 'AD', 'AC'], dup: ['10S', 'JS', 'QS', 'KS'] };
const ROT = [[0, .15, -10], [.5, .05, -3], [1.05, .05, 4], [1.6, .15, 10]];
function gArt(k) { return `<span class="garts">` + (GART[k] || GART.rubber).map((s, i) => { const [x, y, r] = ROT[i]; return `<span class="cd" style="left:calc(var(--cw)*${x});top:calc(var(--cw)*${y});transform:rotate(${r}deg)"><span class="in">${Cards.face(BR.C(s))}</span></span>`; }).join('') + `</span>`; }
function lvDesc(l) { return t(l <= 3 ? 'lvd.1' : l <= 7 ? 'lvd.2' : l <= 11 ? 'lvd.3' : l <= 15 ? 'lvd.4' : l <= 17 ? 'lvd.5' : 'lvd.6'); }
function renderNew() {
  $('#ngTabs').innerHTML = ['game', 'rules', 'design'].map(k => `<button type="button" class="${k === ngTab ? 'sel' : ''}" data-tab="${k}">${esc(t('tab.' + k))}${k === 'rules' ? `<small>${esc(t('mode.' + NG.mode))}</small>` : ''}</button>`).join('');
  let h;
  if (ngTab === 'game') h = `<div class="ng-games ht4 br3">` + MODES.map(k => `<button type="button" class="gcard${k === NG.mode ? ' sel' : ''}" data-g="${k}"><span class="gart">${gArt(k)}</span><b>${esc(t('mode.' + k))}</b><p>${esc(t('mode.' + k + '.d'))}</p><span class="gpick">${k === NG.mode ? '✓' : ''}</span></button>`).join('') +
    `<div class="ht-online" aria-disabled="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9s1.2-6.2 3.8-9z"/></svg><div><b>${esc(t('ol.h'))}</b><p>${esc(t('ol.d'))}</p></div><em>${esc(t('ol.tag'))}</em></div></div>`;
  else if (ngTab === 'rules') {
    const row = (lab, help, html) => `<div class="rl"><div class="rl-t"><b>${esc(lab)}</b>${help ? `<small>${esc(help)}</small>` : ''}</div>${html}</div>`;
    h = `<div class="rl-list">` +
      row(t('o.level'), '', `<div class="lvsl"><input type="range" min="1" max="20" step="1" value="${NG.lvl}" id="ngLv"><b id="ngLvN">${lvLabel(NG.lvl)}</b></div><p class="lv-desc" id="ngLvD">${esc(lvDesc(NG.lvl))}</p>`) +
      (NG.mode === 'dup' ? row(t('o.boards'), t('o.boards.h'), seg([[4, '4'], [8, '8'], [12, '12'], [16, '16']], set.boards, 'bd')) : '') +
      (NG.mode !== 'dup' ? row(t('o.honors'), t('o.honors.h'), seg([[1, t('on')], [0, t('off')]], set.honors, 'hn')) : '') +
      row(t('o.system'), t('o.system.h'), `<p class="lv-desc">${esc(t('o.system.d'))}</p>`) +
      `</div>`;
  } else h = designHtml();
  const body = $('#ngBody'); body.innerHTML = h; body.dataset.tab = ngTab;
  $$('#ngTabs [data-tab]').forEach(b => b.onclick = () => { ngTab = b.dataset.tab; renderNew(); });
  $$('#ngBody [data-g]').forEach(b => { b.onclick = () => { NG.mode = b.dataset.g; renderNew(); }; b.ondblclick = () => $('#btnStart').click(); });
  const lv = $('#ngLv'); if (lv) lv.oninput = () => { NG.lvl = +lv.value; $('#ngLvN').textContent = lvLabel(NG.lvl); $('#ngLvD').textContent = lvDesc(NG.lvl); };
  $$('#ngBody [data-bd]').forEach(b => b.onclick = () => { set.boards = +b.dataset.bd; save(); renderNew(); });
  $$('#ngBody [data-hn]').forEach(b => b.onclick = () => { set.honors = +b.dataset.hn; save(); renderNew(); });
  if (ngTab === 'design') wireDesign(body);
}
$('#btnNewClose').onclick = () => closeOv('#newOverlay');
$('#btnStart').onclick = () => {
  set.mode = NG.mode; set.lvl = NG.lvl; save(); closeOv('#newOverlay');
  const go = () => newGame({ mode: NG.mode, lvl: NG.lvl });
  if (G && !G.over && G.no > 0 && (G.hist.length || (S && (S.calls.length || S.log.length))) && !TUT() && !PZ()) confirmBox(t('ng.abandonQ'), go); else go();
};
/* design (shared with the poker / guandan / hearts pages) */
function designHtml() {
  const felt = FELTS.map(f => `<button type="button" class="tile${set.felt === f ? ' sel' : ''}" data-felt="${f}"><span class="pv felt-pv" style="${feltStyle(f)}"></span><small>${esc(t('felt.' + f))}</small></button>`).join('');
  const back = BACKS.map(b => `<button type="button" class="tile${set.back === b ? ' sel' : ''}" data-back="${b}"><span class="pv"><span class="mini-card bk-pv" data-b="${b}"><span class="bk"></span></span></span><small>${esc(t('back.' + b))}</small></button>`).join('');
  const court = COURTS.map(k => `<button type="button" class="tile${set.court === k ? ' sel' : ''}" data-court="${k}"><span class="pv">${['K', 'Q', 'J'].map((r, i) => `<img class="ct-pv${Cards.FULL_DECKS.includes(k) ? ' full' : ''}" src="${Cards.IMG}${Cards.COURT_DIR[k]}${Cards.FULL_DECKS.includes(k) ? ['A', '7', 'K'][i] : r}${'hsd'[i]}.webp" alt="">`).join('')}</span><small>${esc(t('court.' + k))}</small></button>`).join('');
  return `<div class="dz"><div class="dz-l"><div class="sec"><span class="lab">${esc(t('new.back'))}</span><div class="tiles backs">${back}</div></div></div><div class="dz-r"><div class="sec"><span class="lab">${esc(t('new.court'))}</span><div class="tiles faces">${court}</div></div></div></div><div class="sec dz-felt"><span class="lab">${esc(t('new.felt'))}</span><div class="tiles felts">${felt}</div></div>`;
}
function feltStyle(f) {
  const c = { claret: ['#7d2236', '#2c0812'], green: ['#1d7a4c', '#073020'], blue: ['#2a5cbc', '#0b1f58'], wine: ['#5a2a52', '#200a1e'], charcoal: ['#3a3f45', '#16191c'], teal: ['#1d7474', '#0b3535'], purple: ['#56357f', '#24123d'], mocha: ['#6e4a2f', '#2e1b0f'] }[f];
  return `background:radial-gradient(120% 90% at 50% 20%,${c[0]},${c[1]})`;
}
function wireDesign(root) {
  const re = () => { root.innerHTML = designHtml(); wireDesign(root); if (S) render(); };
  root.querySelectorAll('[data-felt]').forEach(b => b.onclick = () => { set.felt = b.dataset.felt; document.documentElement.dataset.felt = set.felt; save(); re(); });
  root.querySelectorAll('[data-court]').forEach(b => b.onclick = () => { set.court = b.dataset.court; document.documentElement.dataset.court = set.court; save(); re(); });
  root.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { set.back = b.dataset.back; document.documentElement.dataset.back = set.back; save(); re(); });
  root.querySelectorAll('.bk-pv').forEach(e => { e.querySelector('.bk').style.cssText = backCss(e.dataset.b); });
}
function backCss(b) {
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } for (const r of rules) if (r.selectorText === `html[data-back="${b}"] .bk` || r.selectorText === `html[data-back=${b}] .bk`) return r.style.cssText.replace(/var\(--cw\)/g, '26px') + ';transform:none;position:absolute;inset:0;border-radius:3px'; }
  return '';
}
/* settings */
let setTab = 'play';
function openSettings() {
  const sw = (k, lab, help) => `<div class="rl"><div class="rl-t"><b>${esc(lab)}</b>${help ? `<small>${esc(help)}</small>` : ''}</div><label class="tgl"><input type="checkbox" data-k="${k}"${set[k] ? ' checked' : ''}><i></i></label></div>`;
  $('#setTabs').innerHTML = ['play', 'design'].map(k => `<button type="button" class="${k === setTab ? 'sel' : ''}" data-st="${k}">${esc(t('tab.' + k))}</button>`).join('');
  let h;
  if (setTab === 'play') h = `<div class="set-cols"><div class="rl-list">` + sw('coach', t('set.coach'), t('set.coach.h')) + sw('tap1', t('set.tap1'), t('set.tap1.h')) + `</div><div class="rl-list">` + sw('anim', t('set.anim')) + sw('sound', t('set.sound')) +
    `<div class="rl"><div class="rl-t"><b>${esc(t('set.speed'))}</b></div>${seg([['slow', t('sp.slow')], ['normal', t('sp.normal')], ['fast', t('sp.fast')]], set.speed, 'sp')}</div></div></div><p class="credit">${esc(t('credit'))}</p>`;
  else h = designHtml();
  $('#setBody').innerHTML = h;
  $$('#setTabs [data-st]').forEach(b => b.onclick = () => { setTab = b.dataset.st; openSettings(); });
  $$('#setBody [data-k]').forEach(c => c.onchange = () => { set[c.dataset.k] = c.checked ? 1 : 0; if (c.dataset.k === 'sound') { set.sound = c.checked; try { localStorage.setItem('atlas-sfx', c.checked ? '1' : '0'); } catch (e) {} } save(); render(); });
  $$('#setBody [data-sp]').forEach(b => b.onclick = () => { set.speed = b.dataset.sp; save(); openSettings(); });
  if (setTab === 'design') wireDesign($('#setBody'));
  openOv('#setOverlay');
}
$('#btnSetClose').onclick = () => closeOv('#setOverlay');

/* ---------------- buttons & keys ---------------- */
$('#btnNew').onclick = openNew;
$('#btnSettings').onclick = openSettings;
$('#btnSound').onclick = () => { set.sound = !set.sound; try { localStorage.setItem('atlas-sfx', set.sound ? '1' : '0'); } catch (e) {} save(); $('#btnSound').classList.toggle('on', !!set.sound); };
$('#btnHint').onclick = hint;
$('#btnResign').onclick = () => {
  if (!G) return;
  if (TUT()) { BrTut.quit(); return; }
  if (PZ()) { leavePuzzle(); return; }
  if (G.over) { newGame(); return; }
  const go = () => { unsched(); recordAbandon(); toast(t('resigned')); newGame({ mode: G.R.mode, lvl: G.lvl }); };
  if (window.Resign) Resign.confirm({ lang: LANG }).then(ok => { if (ok) go(); }); else confirmBox(t('resignQ'), go);
};
$('#btnStats').onclick = openStats;
$('#btnLesson').onclick = () => window.BrLessons && BrLessons.open();
$('#btnPuzzle').onclick = () => window.BrPuzzles && BrPuzzles.open();
$('#langSel').onchange = () => { LANG = $('#langSel').value; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyI18n(); render(); if (window.BrRules && BrRules.relang) BrRules.relang(); if (window.BrLessons && BrLessons.relang) BrLessons.relang(); if (window.BrPuzzles && BrPuzzles.relang) BrPuzzles.relang(); if (window.GameRecord) GameRecord.relabel(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.defaultPrevented) { const o = [...document.querySelectorAll('.overlay.show')].pop(); if (o && o.id !== 'confirmOverlay') { e.preventDefault(); if (o.id === 'rulesOverlay' && window.BrRules && BrRules.close) BrRules.close(); else closeOv('#' + o.id); return; } }
  if (e.target.closest('input, select, textarea') || $('.overlay.show') || !S) return;
  const k = e.key.toLowerCase();
  if (TUT() && (e.target.closest('#tutLayer') || U.res)) return;
  if (U.res && (k === ' ' || k === 'enter')) { e.preventDefault(); nextBoard(); return; }
  if (k === 'h') { hint(); return; }
  if (S.phase === 'auction') {
    if (!mine(S.turn)) return;
    if ((k === ' ' || k === 'enter') && U.bidSel != null) { e.preventDefault(); myCall(U.bidSel); }
    else if (k === 'p') { U.bidSel = BR.PASS; U.bidLv = 0; renderActbar(); }
    else if (/^[1-7]$/.test(k)) { U.bidLv = +k; renderActbar(); }
    return;
  }
  const L = myLegal(); if (!L.length) return;
  if (k === ' ' || k === 'enter') { e.preventDefault(); if (U.sel != null) playMine(U.sel); }
  else if (k === 'arrowleft' || k === 'arrowright') {
    e.preventDefault(); const hs = BR.sortDisp(S.hands[S.turn]).filter(c => L.includes(c)); let i = hs.indexOf(U.sel);
    i = i < 0 ? (k === 'arrowleft' ? hs.length - 1 : 0) : (i + (k === 'arrowleft' ? -1 : 1) + hs.length) % hs.length; U.sel = hs[i]; sfx('sel'); render();
  } else if (k === 'escape') { U.sel = null; render(); }
});

/* ---------------- tutorial / puzzle hooks ---------------- */
function startTutorial(setup) {
  unsched(); thinking++;
  if (PZ()) leavePuzzle(true);
  if (!D.cur || !D.cur.tut) D.prevCur = D.cur || null;
  const o = setup();   // { G, S }
  G = o.G; S = o.S; D.cur = { tut: true };
  U.sel = null; U.bidSel = null; U.bidLv = 0; U.res = null; U.coach = null; U.trickShow = null; U.think = false; U.deal = Date.now(); U.other = null;
  sfx('deal'); render();
}
function endTutorial() {
  unsched(); thinking++;
  const p = D.prevCur; D.prevCur = null; D.cur = p || null; save();
  U.trickShow = null; U.think = false; U.sel = null; U.bidSel = null;
  if (p && p.G && p.S) { G = p.G; S = p.S; U.res = p.res || null; U.other = p.other || null; U.coach = null; render(); if (!U.res) sched(loop, 500); if (G.R.mode === 'dup' && !U.other) requestOther(); }
  else newGame();
}
// a puzzle on the real table: { G, S, see, ... } — your saved game comes back afterwards
function startPuzzle(P) {
  unsched(); thinking++;
  if (TUT()) { BrTut.drop(); }
  if (!U.puzzle) { U.prev = { G, S, res: U.res, other: U.other }; }
  U.puzzle = P; G = P.G; S = P.S;
  U.sel = null; U.res = null; U.coach = null; U.trickShow = null; U.think = false; U.deal = Date.now();
  document.body.classList.add('in-puzzle');
  sfx('deal'); render(); sched(loop, 500);
}
function leavePuzzle(silent) {
  if (!U.puzzle) return;
  unsched(); thinking++;
  U.puzzle = null; document.body.classList.remove('in-puzzle');
  const p = U.prev; U.prev = null;
  U.trickShow = null; U.think = false; U.sel = null;
  if (p && p.G) { G = p.G; S = p.S; U.res = p.res || null; U.other = p.other || null; U.coach = null; if (!silent) { render(); if (!U.res && S.phase !== 'end') sched(loop, 400); } }
  else if (!silent) newGame();
}

/* ---------------- start ---------------- */
applyI18n();
if (window.GameRecord) GameRecord.init({ game: 'bridge', lang: () => LANG, menu: '.controls', variant: () => { const k = G ? G.R.mode : set.mode; return { k, n: t('mode.' + k) }; }, variants: () => MODES, variantName: k => t('mode.' + k), defVariant: 'rubber' });
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle', '#btnStats'], lang: () => LANG }) : null;
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'bridge', keys: [{ k: STORE, p: 'cur' }], flush: persist, lang: () => LANG, showPly: false,
  can: () => !!G && !TUT() && !PZ(), live: () => !!G && !G.over, ply: () => G ? G.hist.length * 1000 + (S ? S.log.length : 0) : 0,
  info: () => ({ mode: 'ai', level: G ? G.lvl : 0 }), drop: () => { unsched(); D.cur = null; save(); G = null; } });
if (HB) HB.onChange(() => setTimeout(() => { if (S) render(); }, 0));
if (window.RulesOffer) RulesOffer.init({ game: 'bridge', lang: () => LANG, open: () => window.BrRules && BrRules.open(), watch: '#rulesOverlay' });
$('#btnSound').classList.toggle('on', !!set.sound);
if (D.cur && D.cur.G && D.cur.S) {
  G = D.cur.G; S = D.cur.S; U.res = D.cur.res || null; U.other = D.cur.other || null;
  if (S.phase === 'end' && !U.res) { render(); boardEnd(); }
  else { render(); if (!U.res) sched(loop, 700); if (G.R.mode === 'dup' && !U.other) requestOther(); }
} else newGame();

window.BrApp = { startTutorial, endTutorial, startPuzzle, leavePuzzle, act, doCall, get G() { return G; }, get S() { return S; }, set S(v) { S = v; }, get LANG() { return LANG; }, t, esc, sfx, openOv, closeOv, toast, confirmBox, set, D, save, render, renderSide, gArt, cname, NAMES, SEATN, callHtml, callTxt, ctHtml, ctTxt, meaning, newGame, nextBoard, loop, sched, unsched, U, lvLabel, think, fmt, AI, BR, BS, SY, strainTxt,
  showTab(pt) { set.mTab = pt; mTabs(); } };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-csw]'); if (!b || !S) return; e.preventDefault(); const sc = document.querySelector('.stage'), st = sc ? sc.scrollTop : 0; set.coach = set.coach ? 0 : 1; save(); render(); toast(t('side.coach') + ' ' + (set.coach ? 'ON' : 'OFF')); if (set.coach) requestCoach(); if (sc) sc.scrollTop = st; });
})();
