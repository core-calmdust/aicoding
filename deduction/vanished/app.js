/* 消えた所蔵品 The Missing Exhibit — the game page (vanished/app.js)
   You and 3–5 computer detectives walk the museum (the 3 × 3 floor, img/board.webp: the 3D model seen from above),
   ask in the room you stand in, and cross cards off in the detective's notebook. Rules and the deduction core: engine.js;
   the computer detectives: ai.js; the rules tour: rules.js; words: i18n.js.
   Flow of a turn: (accuse?) → walk to a neighbouring room → ask "<suspect> took <exhibit> and hid it in this room" →
   the others answer in turn from your left (the first who holds one of the three shows one card) → (accuse?) → end. */
(function () {
'use strict';
const VN = window.VN, VNAI = window.VNAI, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'aicoding-vanished', SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { OF, NC, ROOMS, SUSPECTS, ITEMS, ADJ, HALL } = VN;

/* ---------------- storage ---------------- */
function load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
const D = load();
D.set = Object.assign({ lvl: 6, cpus: 3, assist: 1, speed: 'normal', sound: true, mTab: 'note' }, D.set || {});
D.stats = Object.assign({ games: 0, wins: 0, solved: 0, byLvl: {} }, D.stats || {});
const set = D.set;
function save() { try { localStorage.setItem(STORE, JSON.stringify(D)); } catch (e) {} }

/* ---------------- language ---------------- */
let LANG = (() => { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo)\b|^zh-hant/.test(n)) return 'zh-TW'; return SUPPORTED.find(c => c !== 'zh-TW' && n.startsWith(c.toLowerCase())) || 'en'; })();
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) LANG = q; }
function t(k, v) {
  let x = (I18N[LANG] || I18N.en)[k]; if (x === undefined) x = I18N.en[k]; if (x === undefined) x = I18N.ja[k]; if (x === undefined) return k;
  if (v) x = String(x).replace(/\{(\w+)\}/g, (_, y) => v[y] !== undefined ? v[y] : ''); return x;
}
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  $('#langSel').value = LANG; document.title = t('meta.title');
  $('#brandTitle').textContent = t('title'); $('#brandSub').textContent = LANG === 'en' ? '' : 'The Missing Exhibit';
}

/* ---------------- the cards and the people ---------------- */
const CARD_ID = c => VN.CARDS[c].id;
const cardName = c => t('c.' + CARD_ID(c));
const kindOf = VN.kindOf;
const SUS_COL = { curator: '#7a4ab0', guard: '#2a4a8a', restorer: '#2a8a5a', janitor: '#c8902a', donor: '#1a8a90', director: '#b8283a' };
const DET = ['d1', 'd2', 'd3', 'd4', 'd5'];
const DET_COL = { d1: '#3a6ad8', d2: '#3a9a5a', d3: '#c9a032', d4: '#d86a9a', d5: '#8a5ad0' };
const IMGV = 1;
function cardImg(c) {
  const id = CARD_ID(c), k = kindOf(c);
  return k === 0 ? `img/fig-${id}.webp?v=${IMGV}` : k === 1 ? `../../images/atlas/ex/${id}.webp` : `img/room-${id}.webp?v=${IMGV}`;
}
const nameOf = p => p === 0 ? t('you') : t('det.' + DET[p - 1]);
const detOf = p => p === 0 ? null : DET[p - 1];
const avaHtml = (p, cls) => p === 0 ? `<span class="ava you ${cls || ''}"><i>${esc(t('you.s'))}</i></span>` : `<span class="ava ${cls || ''}" style="--pc:${DET_COL[detOf(p)]}"><img src="img/fig-${detOf(p)}.webp?v=${IMGV}" alt=""></span>`;
// a card face: picture + name, colour band of its kind
function cardHtml(c, o) {
  o = o || {}; const k = kindOf(c), id = CARD_ID(c);
  const col = k === 0 ? SUS_COL[id] : k === 1 ? '#b8903a' : '#3a7a86';
  return `<span class="vc k${k}${o.cls ? ' ' + o.cls : ''}" data-c="${c}" style="--kc:${col}"${o.k ? ` data-k="${o.k}"` : ''}><span class="vc-art"><img src="${cardImg(c)}" alt="" loading="lazy"></span><b>${esc(cardName(c))}</b>${o.badge || ''}</span>`;
}
/* card labels: a long word (Gänsespiel, Direktorbüro…) shrinks to fit instead of breaking mid-word */
function fitCards(root) {
  (root || document).querySelectorAll('.vc > b').forEach(b => {
    if (!b.clientWidth) return;
    const key = b.textContent + '|' + b.clientWidth; if (b._fit === key) return;
    b.style.fontSize = ''; b.classList.remove('fit-any');
    let fs = parseFloat(getComputedStyle(b).fontSize), n = 0;
    while (b.scrollWidth > b.clientWidth + 0.5 && n++ < 12 && fs > 7.5) { fs -= 0.5; b.style.fontSize = fs + 'px'; }
    if (b.scrollWidth > b.clientWidth + 0.5) b.classList.add('fit-any');
    b._fit = key;
  });
  (root || document).querySelectorAll('.pk-row').forEach(r => {   // one size per picker row, so the names line up
    const bs = [...r.querySelectorAll('.vc > b')].filter(b => b.clientWidth); if (bs.length < 2) return;
    const fs = Math.min(...bs.map(b => parseFloat(getComputedStyle(b).fontSize)));
    bs.forEach(b => { if (parseFloat(getComputedStyle(b).fontSize) !== fs) b.style.fontSize = fs + 'px'; });
  });
  (root || document).querySelectorAll('.room .plq').forEach(b => {
    const w = b.parentNode.clientWidth * .95; if (!w) return;
    const key = b.textContent + '|' + w; if (b._fit === key) return;
    b.style.fontSize = ''; let fs = parseFloat(getComputedStyle(b).fontSize), n = 0;
    while (b.offsetWidth > w && n++ < 14 && fs > 7) { fs -= 0.5; b.style.fontSize = fs + 'px'; }
    b._fit = key;
  });
}
{ let q = 0; const mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; fitCards(); }); });
  mo.observe(document.documentElement, { childList: true, characterData: true, subtree: true }); addEventListener('resize', () => fitCards()); }
const backHtml = cls => `<span class="vc back ${cls || ''}"><span class="vc-emb"><svg viewBox="0 0 24 24"><path d="M3 9 12 4l9 5"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/></svg></span></span>`;

/* ---------------- sound ---------------- */
let AC = null, gest = false;
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { gest = true; }, { capture: true, passive: true }));
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') set.sound = sp === '1'; } catch (e) {}
function ac() { if (!AC && !gest) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended' && !document.hidden) AC.resume(); return AC; }
document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
function noise(a, t0, dur, f, q, g, type) { const n = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = a.createBufferSource(), bp = a.createBiquadFilter(), gn = a.createGain(); s.buffer = b; bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gn.gain.value = g; s.connect(bp).connect(gn).connect(a.destination); s.start(t0); }
function tone(a, t0, f, dur, g, type) { const o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(g, t0 + .01); gn.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(gn).connect(a.destination); o.start(t0); o.stop(t0 + dur + .05); }
function sfx(k) {
  if (!set.sound || document.hidden) return; const a = ac(); if (!a) return; const n = a.currentTime + .005;
  if (k === 'step') { noise(a, n, .07, 260, .9, .35, 'lowpass'); noise(a, n + .17, .07, 240, .9, .3, 'lowpass'); }
  else if (k === 'ask') { tone(a, n, 587, .14, .045, 'triangle'); tone(a, n + .08, 784, .2, .045, 'triangle'); }
  else if (k === 'pass') tone(a, n, 330, .12, .035, 'sine');
  else if (k === 'show') { noise(a, n, .09, 2400, 1.2, .18); tone(a, n + .02, 988, .18, .04, 'triangle'); }
  else if (k === 'sel') tone(a, n, 1500, .05, .03, 'triangle');
  else if (k === 'turn') { tone(a, n, 880, .14, .05, 'triangle'); tone(a, n + .09, 1175, .2, .05, 'triangle'); }
  else if (k === 'accuse') { noise(a, n, .25, 120, .8, .8, 'lowpass'); tone(a, n, 196, .5, .08, 'sawtooth'); tone(a, n + .14, 233, .5, .06, 'sawtooth'); }
  else if (k === 'win') [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(a, n + i * .1, f, .9, .08, 'triangle'));
  else if (k === 'lose') { tone(a, n, 311, .4, .07, 'sine'); tone(a, n + .2, 233, .6, .07, 'sine'); }
  else if (k === 'bad') tone(a, n, 220, .3, .08, 'sine');
}

/* ---------------- DOM patching (no flicker; keyed nodes keep their transitions) ---------------- */
const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function same(a, b) { return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && keyOf(a) === keyOf(b))); }
function morphNode(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name) && !(a._fit && (at.name === 'style' || at.name === 'class'))) a.removeAttribute(at.name);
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

/* ---------------- the game state ----------------
   M = { G (engine.js), lvl, lvls: [per seat], id, marks: { 'c:o': mark }, shownTo: [[cards you showed to p]], over, recorded }
   U = the page's passing state: phase, the question being answered (cur), the computer thinking (think), timers */
let M = null, AG = [];
const U = { phase: 'idle', cur: null, think: -1, acc: null, timer: 0, hint: null, kKey: '', K: null, hl: -1 };
const G = () => M && M.G;
const pace = () => set.speed === 'slow' ? 1.5 : set.speed === 'fast' ? .5 : 1;
const frozen = () => !!(window.__focusGate && window.__focusGate.frozen) || !!document.querySelector('.overlay.show:not(#resOverlay)');
let schedN = 0;
function sched(fn, ms) {
  clearTimeout(U.timer); const my = ++schedN, end = performance.now() + (ms || 0);
  const tick = () => { if (my !== schedN) return; const left = end - performance.now(); if (left <= 0 && !frozen()) { fn(); return; } U.timer = setTimeout(tick, Math.max(16, Math.min(left, 150))); };
  U.timer = setTimeout(tick, Math.max(0, Math.min(ms || 0, 150)));
}
function unsched() { schedN++; clearTimeout(U.timer); }
function persist() { if (!M || M.tut) return; D.cur = M; save(); }
// the computer detectives (not saved: rebuilt from the deal and the game's log — they read the log again)
function buildAgents() { const g = G(); AG = [null]; for (let p = 1; p < g.n; p++) AG.push(new VNAI.Agent(g, p, M.lvls[p])); }

function newGame(o) {
  unsched(); closeAll();
  recordAbandon();
  o = o || {};
  const cpus = o.cpus || set.cpus, lvl = o.lvl || set.lvl, n = cpus + 1;
  const g = VN.newGame({ players: n, seed: o.seed, first: o.first });
  M = { G: g, lvl, lvls: [0].concat(Array(cpus).fill(lvl)), id: Date.now().toString(36), marks: {}, shownTo: Array.from({ length: n }, () => []), over: false, recorded: false, tut: !!o.tut };
  U.cur = null; U.acc = null; U.think = -1; U.hint = null; U.kKey = ''; U.hl = -1;
  buildAgents(); persist(); render();
  sched(loop, 500);
}

/* ---------------- what you know (the notebook's printed marks) ----------------
   assist 0: your hand and the cards shown to you · 1: + who could not answer, and simple counting ·
   2: everything (the clauses "showed one of these three", hand sizes, probing) */
function myKnow() {
  const g = G(), key = g.log.length + ':' + set.assist + ':' + M.id;
  if (U.K && U.kKey === key) return U.K;
  const K = new VN.Know(g.n, g.sizes);
  for (let c = 0; c < NC; c++) { if (g.hands[0].includes(c)) K.has(0, c); else K.hasNot(0, c); }
  if (set.assist < 2) K.noSizes = true;
  for (const ev of g.log) {
    if (ev.t === 'suggest') {
      if (ev.p === 0 && ev.by > 0) K.has(ev.by, ev.shown);
      if (set.assist >= 1) for (const q of ev.passed) if (q) for (const c of ev.trio) K.hasNot(q, c);
      if (set.assist >= 2 && ev.by > 0 && ev.p !== 0) K.oneOf(ev.by, ev.trio);
    } else if (ev.t === 'accuse' && !ev.ok && set.assist >= 2) K.wrong.push(ev.trio.slice());
  }
  if (set.assist === 0) {
    // only the plain facts: a card with a known holder is nobody else's
    for (let c = 0; c < NC; c++) { const o = K.owner(c); if (o >= 0) for (let q = 0; q <= g.n; q++) if (q !== o) K.set(c, q, -1); }
  } else if (!K.solve(set.assist >= 2)) { /* (cannot happen with true facts) */ }
  U.K = K; U.kKey = key; return K;
}
// the case file as far as your notebook knows: per kind the card, or the cards still possible
function caseView() {
  const K = myKnow(), g = G(), n = g.n;
  return OF.map(list => {
    const yes = list.find(c => K.get(c, n) === 1);
    if (yes != null) return { c: yes, left: [yes] };
    // a card is out when its holder is known (or you marked it out by hand: ✕ in the case file column or ● on someone)
    const left = list.filter(c => K.get(c, n) !== -1 && !markOut(c));
    return { c: left.length === 1 && set.assist ? left[0] : -1, left };
  });
}
const markOut = c => { const g = G(); if (M.marks[c + ':' + g.n] === 'x') return true; for (let p = 0; p < g.n; p++) if (M.marks[c + ':' + p] === 'y') return true; return false; };

/* ---------------- the loop ---------------- */
function loop() {
  unsched();
  const g = G(); if (!g || g.over || M.over) return;
  const p = g.turn;
  if (p === 0) {
    U.think = -1;
    if (g.phase === 'move') { U.phase = 'move'; sfx('turn'); render(); }
    else if (g.phase === 'suggest') { U.phase = 'ask'; render(); openAsk(); }
    else { U.phase = 'after'; render(); }
    return;
  }
  cpuTurn(p);
}
function cpuTurn(p) {
  const g = G(), A = AG[p];
  U.phase = 'cpu'; U.think = p; render();
  if (g.phase === 'move') {
    sched(() => {
      A.sync(g);
      const acc = A.accusation(g);
      if (acc) { doAccuse(p, acc); return; }
      const r = A.chooseMove(g); VN.move(g, r); sfx('step'); U.cur = null; persist(); render();
      sched(() => cpuAsk(p), 750 * pace());
    }, 650 * pace());
  } else if (g.phase === 'suggest') sched(() => cpuAsk(p), 300);
  else sched(() => cpuAfter(p), 300);
}
function cpuAsk(p) { const g = G(), A = AG[p]; A.sync(g); const [s, i] = A.chooseSuggest(g); startAsk(p, s, i); }
function cpuAfter(p) {
  const g = G(), A = AG[p]; A.sync(g);
  const acc = A.accusation(g);
  if (acc) { doAccuse(p, acc); return; }
  VN.endTurn(g); U.think = -1; persist(); render();
  sched(loop, 350 * pace());
}

/* ---------------- a question: the others answer one by one ---------------- */
function startAsk(p, s, i) {
  const g = G(), trio = [s, i, VN.roomCard(g.pos[p])], order = VN.askOrder(g, p);
  let by = -1, m = [];
  for (const q of order) { m = VN.matching(g.hands[q], trio); if (m.length) { by = q; break; } }
  U.cur = { p, trio, order, step: 0, by, m, shown: -1, done: false, no: g.no };
  U.think = -1; sfx('ask'); render();
  const per = 520 * pace();
  const next = () => {
    const c = U.cur; if (!c || c.p !== p) return;
    const q = c.order[c.step];
    if (q === c.by) {
      // the one who answers: you choose (two or three cards), a computer chooses at once
      if (q === 0) {
        if (m.length > 1) { render(); openShow(); return; }
        finishAsk(m[0]); return;
      }
      AG[q].sync(g); finishAsk(AG[q].chooseShow(m.slice(), p)); return;
    }
    c.step++; sfx('pass'); render();
    if (c.step >= c.order.length) { finishAsk(-1); return; }
    sched(next, per);
  };
  sched(next, per * 1.3);
}
function finishAsk(card) {
  const g = G(), c = U.cur, p = c.p;
  const ev = VN.suggest(g, c.trio[0], c.trio[1], () => card);
  c.ev = ev; c.done = true; c.shown = ev.shown; c.step = c.by >= 0 ? c.order.indexOf(c.by) : c.order.length;
  if (ev.by === 0) { M.shownTo[p] = M.shownTo[p] || []; if (!M.shownTo[p].includes(ev.shown)) M.shownTo[p].push(ev.shown); }
  if (ev.by >= 0) sfx('show');
  persist(); render();
  if (p === 0) { U.phase = 'after'; render(); return; }
  sched(() => cpuAfter(p), 1500 * pace());
}

/* ---------------- accusations ---------------- */
function doAccuse(p, trio) {
  const g = G();
  const ev = VN.accuse(g, trio[0], trio[1], trio[2]);
  U.acc = { ev, at: Date.now() }; U.cur = null; U.think = -1;
  sfx('accuse'); persist(); render();
  if (g.over) { sched(endGame, 1400 * pace()); return; }
  toast(t(p === 0 ? 'acc.youOut' : 'acc.wrongT', { n: nameOf(p) }));
  sched(() => { U.acc = null; render(); loop(); }, 2200 * pace());
}
// you are out (or watching): finish the game at once
function fastForward() {
  const g = G(); if (!g || g.over) return;
  unsched(); closeAll();
  let guard = 0;
  AG.forEach(a => a && a.sync(g));
  // a question half way: answer it as it would be answered
  if (U.cur && !U.cur.done) { const c = U.cur; const card = c.by < 0 ? -1 : c.by === 0 ? c.m[0] : AG[c.by].chooseShow(c.m.slice(), c.p); finishAsk(card); unsched(); }
  if (g.phase === 'after' && g.turn !== 0) { const A = AG[g.turn]; A.sync(g); const acc = A.accusation(g); if (acc) VN.accuse(g, ...acc); else VN.endTurn(g); }
  while (!g.over && guard++ < 2000) {
    if (g.turn === 0) { if (!g.out[0]) break; VN.endTurn(g); continue; }
    VNAI.playTurn(g, AG.map((a, i) => i === 0 ? { sync() {}, chooseShow: cs => cs[0] } : a));
  }
  U.cur = null; U.acc = null; persist(); render();
  if (g.over) endGame(); else loop();
}

/* ---------------- end of the game ---------------- */
function endGame() {
  const g = G(); if (!g || M.over) return;
  M.over = true; U.phase = 'over'; U.cur = null;
  const win = g.winner === 0;
  if (!M.tut) {
    const st = D.stats; st.games++; if (win) st.wins++;
    const lk = String(M.lvl); st.byLvl[lk] = st.byLvl[lk] || { g: 0, w: 0 }; st.byLvl[lk].g++; if (win) st.byLvl[lk].w++;
    recordGame(win ? 'w' : 'l');
  }
  persist(); render();
  sfx(win ? 'win' : 'lose');
  setTimeout(showResult, 700);
 
}
function recordGame(res) {
  if (!window.GameRecord || !M || M.recorded || M.tut) return;
  M.recorded = true;
  const g = G();
  try { GameRecord.add({ mode: 'ai', res, opp: 'AI Lv.' + M.lvl, key: 'p' + g.n, n: g.no, why: g.winner === 0 ? t('rec.solved') : g.winner > 0 ? t('rec.by', { n: nameOf(g.winner) }) : g.out[0] ? t('rec.out') : t('rec.none') }); } catch (e) {}
}
function recordAbandon() {
  if (!M || M.over || M.recorded || M.tut || !G() || G().log.length < 2) return;
  D.stats.games++; recordGame('l'); save();
}
function showResult() {
  if (!M || !M.over) return;
  const g = G(), win = g.winner === 0;
  const head = win ? t('res.win') : g.winner > 0 ? t('res.lose', { n: nameOf(g.winner) }) : t('res.none');
  const who = g.winner > 0 ? avaHtml(g.winner, 'big') : win ? avaHtml(0, 'big') : '';
  $('#resBody').innerHTML = `<div class="res-top">${who}<div><h2>${esc(head)}</h2><p class="res-sub">${esc(t('res.sub', { r: g.no, n: g.n }))}</p></div></div>` +
    `<div class="res-case"><small>${esc(t('res.case'))}</small><div class="res-cards">${g.env.map((c, k) => cardHtml(c, { cls: 'big', badge: `<em>${esc(t('kind.' + k))}</em>` })).join('')}</div>` +
    `<p class="res-story">${esc(t('res.story', { s: cardName(g.env[0]), i: cardName(g.env[1]), r: cardName(g.env[2]) }))}</p></div>`;
  openOv('#resOverlay');
}
$('#resClose').onclick = () => closeOv('#resOverlay');
$('#resAgain').onclick = () => { closeOv('#resOverlay'); newGame({ cpus: G() ? G().n - 1 : set.cpus, lvl: M ? M.lvl : set.lvl }); };

/* ---------------- your turn ---------------- */
function moveMe(r) {
  const g = G(); if (!g || g.turn !== 0 || g.phase !== 'move' || U.phase !== 'move') return;
  if (!ADJ[g.pos[0]].includes(r)) { sfx('bad'); toast(t('msg.notNext')); return; }
  if (tutBlock({ t: 'move', r })) return;
  VN.move(g, r); sfx('step'); U.hint = null; U.phase = 'ask'; persist(); render();
 
  setTimeout(() => { if (G() === g && g.phase === 'suggest' && g.turn === 0) openAsk(); }, 420);
}
function endMe() {
  const g = G(); if (!g || g.turn !== 0 || g.phase !== 'after') return;
  if (tutBlock({ t: 'end' })) return;
  VN.endTurn(g); U.cur = null; U.phase = 'cpu'; persist(); render(); sched(loop, 300);
 
}

/* the question / accusation / showing dialog */
let ASK = null;   // { mode: 'ask' | 'acc' | 'show', s, i, r }
function openAsk(pre) {
  const g = G(); if (!g || g.turn !== 0 || g.phase !== 'suggest') return;
  ASK = Object.assign({ mode: 'ask', s: -1, i: -1, r: g.pos[0] }, ASK && ASK.mode === 'ask' ? { s: ASK.s, i: ASK.i } : {}, pre || {});
  ASK.r = g.pos[0];
  openOv('#askOverlay'); renderAsk();
}
function openAcc() {
  const g = G(); if (!g || g.turn !== 0 || g.over || g.out[0] || !(g.phase === 'move' || g.phase === 'after')) return;
  const cv = caseView();
  ASK = { mode: 'acc', s: cv[0].c, i: cv[1].c, r: cv[2].c };
  openOv('#askOverlay'); renderAsk();
}
function openShow() {
  const c = U.cur; ASK = { mode: 'show', pick: -1 };
  openOv('#askOverlay'); renderAsk();
}
// a picker tile: the card, the notebook's word on it
function tileHtml(c, sel) {
  const K = myKnow(), g = G(), n = g.n, o = K.owner(c);
  let tag = '';
  if (o === n) tag = `<em class="tg env">${esc(t('tg.env'))}</em>`;
  else if (o === 0) tag = `<em class="tg mine">${esc(t('tg.mine'))}</em>`;
  else if (o > 0) tag = `<em class="tg held">${esc(nameOf(o))}</em>`;
  else if (markOut(c)) tag = `<em class="tg held">${esc(t('tg.memo'))}</em>`;
  return `<button type="button" class="pk-t${sel ? ' sel' : ''}${o >= 0 && o !== n ? ' out' : ''}" data-pc="${c}">${cardHtml(c)}${tag}</button>`;
}
function renderAsk() {
  const g = G(), A = ASK, box = $('#askModal'); if (!A || !g) return;
  let h = '';
  if (A.mode === 'show') {
    const c = U.cur, cards = c.m;
    const before = M.shownTo[c.p] || [];
    h = `<h2>${esc(t('show.h'))}</h2><p class="ask-q">${esc(t('show.q', { n: nameOf(c.p) }))}</p><div class="ask-trio">${c.trio.map(x => cardHtml(x, { cls: 'sm' })).join('')}</div>` +
      `<p class="ask-help">${esc(t('show.help', { n: nameOf(c.p) }))}</p><div class="pk-row show">${cards.map(x => `<button type="button" class="pk-t${A.pick === x ? ' sel' : ''}" data-sh="${x}">${cardHtml(x)}${before.includes(x) ? `<em class="tg seen">${esc(t('show.before'))}</em>` : ''}</button>`).join('')}</div>` +
      `<div class="modal-actions"><button class="mbtn go" id="askGo"${A.pick < 0 ? ' disabled' : ''}>${esc(t('show.go'))}</button></div>`;
    patch(box, h);
    box.querySelectorAll('[data-sh]').forEach(b => { b.onclick = () => { A.pick = +b.dataset.sh; sfx('sel'); renderAsk(); }; b.ondblclick = () => { A.pick = +b.dataset.sh; $('#askGo').click(); }; });
    $('#askGo').onclick = () => { if (A.pick < 0) return; const pick = A.pick; ASK = null; closeOv('#askOverlay'); finishAsk(pick); };
    return;
  }
  const acc = A.mode === 'acc';
  const rowS = OF[0].map(c => tileHtml(c, A.s === c)).join(''), rowI = OF[1].map(c => tileHtml(c, A.i === c)).join('');
  const rowR = acc ? OF[2].map(c => tileHtml(c, A.r === c)).join('') : '';
  const ready = A.s >= 0 && A.i >= 0 && (!acc || A.r >= 0);
  const room = VN.roomCard(g.pos[0]);
  h = `<h2>${esc(t(acc ? 'acc.h' : 'ask.h'))}</h2>` +
    (acc ? `<p class="ask-warn">${esc(t('acc.warn'))}</p>` : `<div class="ask-room">${cardHtml(room, { cls: 'sm' })}<p>${esc(t('ask.room', { r: cardName(room) }))}</p></div>`) +
    `<div class="pk-sec"><span class="lab">${esc(t('kind.0'))}</span><div class="pk-row">${rowS}</div></div>` +
    `<div class="pk-sec"><span class="lab">${esc(t('kind.1'))}</span><div class="pk-row">${rowI}</div></div>` +
    (acc ? `<div class="pk-sec"><span class="lab">${esc(t('kind.2'))}</span><div class="pk-row rooms">${rowR}</div></div>` : '') +
    `<p class="ask-say">${ready ? esc(t(acc ? 'acc.say' : 'ask.say', { s: cardName(A.s), i: cardName(A.i), r: cardName(acc ? A.r : room) })) : esc(t(acc ? 'acc.pick' : 'ask.pick'))}</p>` +
    `<div class="modal-actions half"><button class="mbtn" id="askNo">${esc(t(acc ? 'cancel' : 'ask.later'))}</button><button class="mbtn go${acc ? ' danger' : ''}" id="askGo"${ready ? '' : ' disabled'}>${esc(t(acc ? 'acc.go' : 'ask.go'))}</button></div>`;
  patch(box, h);
  box.dataset.mode = A.mode;
  box.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => {
    const c = +b.dataset.pc, k = kindOf(c); if (k === 0) A.s = c; else if (k === 1) A.i = c; else A.r = c; sfx('sel'); renderAsk();
  });
  $('#askNo').onclick = () => { closeOv('#askOverlay'); if (!acc) render(); };
  $('#askGo').onclick = () => {
    if (!ready) return;
    if (acc) {
      if (tutBlock({ t: 'acc', trio: [A.s, A.i, A.r] })) return;
      const tr = [A.s, A.i, A.r]; ASK = null; closeOv('#askOverlay'); doAccuse(0, tr); return;
    }
    if (tutBlock({ t: 'ask', s: A.s, i: A.i })) return;
    const s = A.s, i = A.i; ASK = null; closeOv('#askOverlay'); U.phase = 'asking'; startAsk(0, s, i);
  };
}

/* the hint: the computer's best detective, from your seat (your hand, your questions — nothing hidden) */
function hintMe() {
  const g = G(); if (!g || g.over || g.turn !== 0 || g.out[0]) { toast(t('hint.wait')); return; }
  if (M.tut) { if (window.VnTut) VnTut.hint(); return; }
  const A = new VNAI.Agent(g, 0, 20, Math.random); A.P.gamble = 0; A.P.eps = 0; A.sync(g);
  const acc = A.accusation(g);
  if (acc) { toast(t('hint.acc', { s: cardName(acc[0]), i: cardName(acc[1]), r: cardName(acc[2]) })); return; }
  if (g.phase === 'move') { const r = A.chooseMove(g); U.hl = r; const [s, i] = A.question(g, r); U.hint = { r, s, i }; render(); toast(t('hint.move', { r: cardName(VN.roomCard(r)), s: cardName(s), i: cardName(i) })); }
  else if (g.phase === 'suggest') { const [s, i] = A.question(g, g.pos[0]); openAsk({ s, i }); toast(t('hint.ask', { s: cardName(s), i: cardName(i) })); }
  else toast(t('hint.end'));
}

/* ---------------- the board ---------------- */
const B0 = .5, PIT = .3026, RW = .285;   // room centres and size as parts of the picture (atlas/models/vanished.js: PITCH / plinth)
const roomXY = r => [B0 + ((r % 3) - 1) * PIT, B0 + (((r / 3) | 0) - 1) * PIT];
const TRAP = { 0: [1, 1], 2: [-1, 1], 6: [1, -1], 8: [-1, -1] };
// where a detective stands in a room: two rows of three, in seat order
function pawnXY(p, r) {
  const g = G(), here = []; for (let q = 0; q < g.n; q++) if (g.pos[q] === r) here.push(q);
  const k = here.indexOf(p), cols = Math.min(3, here.length), row = Math.floor(k / 3), col = k % 3, inRow = Math.min(3, here.length - row * 3);
  const [x, y] = roomXY(r), dx = .074;
  return [x + (col - (inRow - 1) / 2) * dx, y + .045 + row * .075 - (here.length > 3 ? .035 : 0)];
}
function render() {
  const g = G(); if (!g) return;
  const box = $('#board');
  const legal = U.phase === 'move' && g.turn === 0 && g.phase === 'move' && !M.over ? ADJ[g.pos[0]] : [];
  let h = `<img class="vn-map" src="img/board.webp?v=${IMGV}" alt="" data-k="map" draggable="false">`;
  for (let r = 0; r < 9; r++) {
    const [x, y] = roomXY(r), on = legal.includes(r), here = g.pos[0] === r && !g.out[0];
    const asked = U.cur && g.pos[U.cur.p] === r && !U.cur.done ? ' asking' : '';
    h += `<button type="button" class="room${on ? ' legal' : ''}${here ? ' here' : ''}${U.hl === r && on ? ' hint' : ''}${asked}" data-r="${r}" data-k="room${r}" style="left:${((x - RW / 2) * 100).toFixed(2)}%;top:${((y - RW / 2) * 100).toFixed(2)}%;width:${RW * 100}%;height:${RW * 100}%"${on ? '' : ' tabindex="-1"'}>` +
      `<span class="plq">${esc(cardName(VN.roomCard(r)))}</span>${on && VN.isPassage(g.pos[0], r) ? `<span class="psg">${esc(t('passage'))}</span>` : ''}</button>`;
  }
  // the trapdoors of the secret passages
  for (const r in TRAP) { const [x, y] = roomXY(+r), [ax, ay] = TRAP[r]; h += `<span class="trap${legal.includes(+r) && VN.isPassage(g.pos[0], +r) ? ' on' : ''}" data-k="trap${r}" style="left:${((x + ax * .1) * 100).toFixed(2)}%;top:${((y + ay * .1) * 100).toFixed(2)}%"></span>`; }
  // the detectives
  for (let p = 0; p < g.n; p++) {
    const [x, y] = pawnXY(p, g.pos[p]), act = g.turn === p && !g.over;
    h += `<span class="pawn${p === 0 ? ' me' : ''}${act ? ' act' : ''}${g.out[p] ? ' out' : ''}${U.think === p ? ' think' : ''}" data-k="pawn${p}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%;--pc:${p ? DET_COL[detOf(p)] : '#e2b85a'}" title="${esc(nameOf(p))}">${p === 0 ? `<i>${esc(t('you.s'))}</i>` : `<img src="img/fig-${detOf(p)}.webp?v=${IMGV}" alt="">`}</span>`;
  }
  // a question being asked: a speech bubble over the room
  if (U.cur) { const c = U.cur, [x, y] = roomXY(g.pos[c.p]);
    h += `<div class="bub" data-k="bub${c.p}-${c.no}" style="left:${(Math.min(.8, Math.max(.2, x)) * 100).toFixed(2)}%;top:${((y - .045) * 100).toFixed(2)}%">${avaHtml(c.p, 'sm')}<span class="bub-c">${c.trio.map(x2 => `<img src="${cardImg(x2)}" alt="" title="${esc(cardName(x2))}">`).join('')}</span><b>?</b></div>`; }
  if (U.acc) { const e = U.acc.ev;
    h += `<div class="accb ${e.ok ? 'ok' : 'ng'}" data-k="acc${e.p}-${e.no}"><small>${esc(t('acc.by', { n: nameOf(e.p) }))}</small><div class="accb-c">${e.trio.map(c => cardHtml(c, { cls: 'sm' })).join('')}</div><b>${esc(t(e.ok ? 'acc.right' : 'acc.wrong'))}</b></div>`; }
  patch(box, h);
  box.querySelectorAll('.room.legal').forEach(b => b.onclick = () => moveMe(+b.dataset.r));
  renderActbar(); renderSide(); renderNums();
 
}

/* under the board: what to do, the buttons */
function renderActbar() {
  const g = G(), bar = $('#actbar'); let btns = '', msg = '';
  if (M.over) msg = g.winner === 0 ? t('msg.won') : g.winner > 0 ? t('msg.lost', { n: nameOf(g.winner) }) : t('msg.nobody');
  else if (g.out[0]) msg = t('msg.out');
  else if (g.turn === 0 && g.phase === 'move') msg = t('msg.move', { r: cardName(VN.roomCard(g.pos[0])) });
  else if (g.turn === 0 && g.phase === 'suggest') msg = U.cur ? t('msg.asking') : t('msg.ask', { r: cardName(VN.roomCard(g.pos[0])) });
  else if (g.turn === 0) msg = t('msg.after');
  else msg = t('msg.cpu', { n: nameOf(g.turn), r: cardName(VN.roomCard(g.pos[g.turn])) });
  const mine = g.turn === 0 && !g.over && !g.out[0] && !M.over;
  if (M.over) btns = `<button class="abtn go" id="abAgain">${esc(t('btn.again'))}</button>`;
  else if (g.out[0]) btns = `<button class="abtn" id="abFast">${esc(t('btn.fast'))}</button>`;
  else if (mine && g.phase === 'move') btns = `<button class="abtn danger" id="abAcc">${esc(t('btn.acc'))}<kbd>A</kbd></button>`;
  else if (mine && g.phase === 'suggest' && !U.cur) btns = `<button class="abtn go" id="abAsk">${esc(t('btn.ask'))}<kbd>Space</kbd></button>`;
  else if (mine && g.phase === 'after') btns = `<button class="abtn danger" id="abAcc">${esc(t('btn.acc'))}<kbd>A</kbd></button><button class="abtn go" id="abEnd">${esc(t('btn.end'))}<kbd>Space</kbd></button>`;
  const who = M.over ? '' : avaHtml(g.turn, 'sm' + (g.turn === 0 ? '' : ''));
  patch(bar, `<div class="ab-msg${mine ? ' turn' : ''}" data-k="msg">${who}<span>${esc(msg)}</span></div><div class="ab-btns">${btns}</div>`);
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#abAcc', openAcc); on('#abAsk', () => openAsk()); on('#abEnd', endMe); on('#abFast', fastForward); on('#abAgain', () => $('#resAgain').click());
  renderLcol();
}
/* your hand, and the question being answered (or the last one) */
function lastAsk() {
  const g = G();
  for (let k = g.log.length - 1; k >= 0; k--) { const e = g.log[k]; if (e.t === 'suggest') return { p: e.p, trio: e.trio, order: VN.askOrder(g, e.p), by: e.by, shown: e.shown, done: true, ev: e, last: true }; }
  return null;
}
function renderLcol() {
  const g = G(), c = U.cur || lastAsk();
  const hand = `<div class="card hand-card" data-k="hand"><h3>${esc(t('hand'))}<span class="h3s">${esc(t('hand.n', { n: g.hands[0].length }))}</span></h3><div class="hand-c">${g.hands[0].map(x => cardHtml(x, { cls: 'sm', k: 'h' + x })).join('')}</div></div>`;
  let q = '';
  if (c) {
    const rows = c.order.map((p, k) => {
      let st = 'wait', lab = '';
      const byK = c.by >= 0 ? c.order.indexOf(c.by) : c.order.length;
      if (c.done ? k < byK : k < c.step) { st = 'pass'; lab = t('ans.pass'); }
      else if (c.done && p === c.by) { st = 'show'; lab = t('ans.show'); }
      else if (!c.done && k === c.step) { st = 'now'; lab = p === 0 && c.by === 0 ? t('ans.you') : t('ans.think'); }
      else if (c.done) { st = 'skip'; lab = '—'; }
      const card = st === 'show' ? (c.p === 0 || p === 0 ? cardHtml(c.shown, { cls: 'xs' + (c.last ? '' : ' flip'), k: 'sh' + c.shown }) : backHtml('xs')) : '';
      return `<div class="qa-r ${st}" data-k="qa${p}">${avaHtml(p, 'xs')}<b>${esc(nameOf(p))}</b><small>${esc(lab)}</small>${card}</div>`;
    }).join('');
    const out = c.done ? (c.by < 0 ? t('ans.none') : c.p === 0 ? t('ans.toYou', { n: nameOf(c.by), c: cardName(c.shown) }) : c.by === 0 ? t('ans.youShowed', { n: nameOf(c.p), c: cardName(c.shown) }) : t('ans.showed', { n: nameOf(c.by), p: nameOf(c.p) })) : '';
    q = `<div class="card qa-card${c.last ? ' last' : ''}" data-k="qa"><h3>${esc(t(c.last ? 'qa.last' : 'qa.now'))}</h3><div class="qa-ask">${avaHtml(c.p, 'sm')}<b>${esc(nameOf(c.p))}</b><span class="qa-trio">${c.trio.map(x => cardHtml(x, { cls: 'xs' })).join('')}</span></div>` +
      `<div class="qa-rows">${rows}</div>${out ? `<p class="qa-out${c.by < 0 ? ' none' : ''}">${esc(out)}</p>` : ''}</div>`;
  } else q = `<div class="card qa-card last" data-k="qa"><h3>${esc(t('qa.now'))}</h3><p class="muted">${esc(t('log.empty'))}</p></div>`;
  patch($('#lcol'), hand + q);
}

/* ---------------- the side: the detective's notebook, the log ---------------- */
const MARKS = ['', 'x', 'y', 'q'];   // your own marks, one tap each: ✕ (does not have) → ● (has) → ? → none
const MARK_TXT = { x: '✕', y: '●', q: '?' };
function noteHtml() {
  const g = G(), K = myKnow(), n = g.n, cv = caseView();
  const cols = [...Array(n).keys()];
  let h = `<div class="nb-case">${cv.map((v, k) => `<div class="nb-cs${v.c >= 0 ? ' got' : ''}"><small>${esc(t('kind.' + k))}</small>${v.c >= 0 ? `<b>${esc(cardName(v.c))}</b>` : `<b class="left">${esc(t('nb.left', { n: v.left.length }))}</b>`}</div>`).join('')}</div>`;
  h += `<table class="nb"><colgroup><col class="nm">${cols.map(() => '<col>').join('')}<col></colgroup><thead><tr><th></th>${cols.map(p => `<th title="${esc(nameOf(p))}">${avaHtml(p, 'xs')}</th>`).join('')}<th class="envh" title="${esc(t('nb.env'))}"><span>?</span></th></tr></thead><tbody>`;
  OF.forEach((list, k) => {
    h += `<tr class="nb-k"><td colspan="${n + 2}">${esc(t('kind.' + k))}</td></tr>`;
    for (const c of list) {
      const o = K.owner(c), envNo = K.get(c, n) === -1 || markOut(c);
      const rowCls = o === n ? 'env' : envNo ? 'no' : '';
      h += `<tr class="${rowCls}${U.cur && U.cur.trio.includes(c) ? ' asked' : ''}"><th><span class="nb-n" style="--kc:${k === 0 ? SUS_COL[CARD_ID(c)] : k === 1 ? '#b8903a' : '#3a7a86'}">${esc(cardName(c))}</span></th>`;
      for (const p of cols.concat([n])) {
        const v = K.get(c, p), mk = M.marks[c + ':' + p] || '';
        let cell = '', cls = '';
        if (v === 1) { cell = p === n ? '★' : '●'; cls = 'auto y'; }
        else if (v === -1) { cell = '·'; cls = 'auto x'; }
        else if (mk) { cell = MARK_TXT[mk]; cls = 'pen ' + mk; }
        h += `<td class="${cls}${p === n ? ' envc' : ''}" data-cell="${c}:${p}">${cell}</td>`;
      }
      h += `</tr>`;
    }
  });
  h += `</tbody></table><p class="nb-help">${esc(t('nb.help.' + set.assist))}</p>`;
  return h;
}
function logHtml() {
  const g = G(); let h = '';
  const evs = g.log.filter(e => e.t !== 'move').slice(-40);
  for (const e of evs) {
    if (e.t === 'suggest') {
      const res = e.by < 0 ? `<em class="none">${esc(t('log.none'))}</em>` : e.p === 0 ? `<em>${esc(t('log.toYou', { n: nameOf(e.by), c: cardName(e.shown) }))}</em>` : e.by === 0 ? `<em class="me">${esc(t('log.youShowed', { c: cardName(e.shown) }))}</em>` : `<em>${esc(t('log.showed', { n: nameOf(e.by) }))}</em>`;
      const pass = e.passed.length ? `<small>${esc(t('log.passed', { n: e.passed.map(nameOf).join('・') }))}</small>` : '';
      h += `<div class="lg${e.p === 0 ? ' me' : ''}">${avaHtml(e.p, 'xs')}<div><span>${e.trio.map(c => `<b>${esc(cardName(c))}</b>`).join('<i>·</i>')}</span>${pass}${res}</div></div>`;
    } else if (e.t === 'accuse') h += `<div class="lg acc ${e.ok ? 'ok' : 'ng'}">${avaHtml(e.p, 'xs')}<div><span><strong>${esc(t('log.acc'))}</strong> ${e.trio.map(c => `<b>${esc(cardName(c))}</b>`).join('<i>·</i>')}</span><em>${esc(t(e.ok ? 'acc.right' : 'acc.wrong'))}</em></div></div>`;
  }
  return h || `<p class="muted">${esc(t('log.empty'))}</p>`;
}
function renderSide() {
  const g = G();
  const assistSeg = `<span class="nb-as">${[0, 1, 2].map(a => `<button type="button" data-as="${a}" class="${set.assist === a ? 'sel' : ''}" title="${esc(t('as.' + a + '.h'))}">${esc(t('as.' + a))}</button>`).join('')}</span>`;
  let h = `<div class="card note-card" data-pt="note" data-k="note"><h3>${esc(t('side.note'))}${assistSeg}</h3>${noteHtml()}</div>`;
  h += `<div class="card log-card" data-pt="log" data-k="log"><h3>${esc(t('side.log'))}<span class="h3s">${esc(t('round.no', { n: g.no }))}</span></h3><div class="vn-log" id="vnLog">${logHtml()}</div></div>`;
  patch($('#side'), h);
  const lg = $('#vnLog'); if (lg) lg.scrollTop = lg.scrollHeight;
  $$('#side [data-cell]').forEach(td => td.onclick = () => {
    if (td.classList.contains('auto') || !M) return;
    const k = td.dataset.cell, cur = M.marks[k] || '', nx = MARKS[(MARKS.indexOf(cur) + 1) % MARKS.length];
    if (nx) M.marks[k] = nx; else delete M.marks[k];
    sfx('sel'); persist(); renderSide();
  });
  $$('#side [data-as]').forEach(b => b.onclick = () => { set.assist = +b.dataset.as; save(); U.kKey = ''; render(); toast(t('as.' + set.assist + '.h')); });
  mTabs();
}
function mTabs() {
  const side = $('#side'), cur = set.mTab === 'log' ? 'log' : 'note';
  side.dataset.pt = cur;
  $$('#mTabs [data-pt]').forEach(b => b.classList.toggle('sel', b.dataset.pt === cur));
}
$('#mTabRec').onclick = () => window.GameRecord && GameRecord.open();
$$('#mTabs [data-pt]').forEach(b => b.onclick = () => {
  const sc = $('.stage'), pt = b.dataset.pt;
  set.mTab = pt; save(); mTabs();
  const box = $(`#side [data-pt="${pt}"]`) || $('#side');
  const top = sc.scrollTop + box.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8;
  sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
});
let HB = null;
function renderNums() {
  const g = G();
  const cv = caseView();
  const stat = (lab, val) => `<span class="ss"><small>${esc(lab)}</small><b>${val}</b></span>`;
  const info = `<span class="sg"><b>${esc(t('mode.ai'))}</b><em>Lv.${M.lvl} · ${esc(t('n.det', { n: g.n - 1 }))}</em></span><span class="sdiv"></span>` +
    stat(t('round.short'), g.no) + cv.map((v, k) => stat(t('kind.' + k), v.c >= 0 ? '✓' : v.left.length)).join('');
  const mg = `<b>${esc(t('title'))}</b><em>${esc(t('round.no', { n: g.no }))} · AI Lv.${M.lvl}</em>`;
  if ($('#mGame').innerHTML !== mg) $('#mGame').innerHTML = mg;
  if (HB && HB.on) HB.setInfo(info);
}

/* ---------------- dialogs ---------------- */
function openOv(sel) { $$('.overlay.show').forEach(o => o.classList.remove('show')); $(sel).classList.add('show'); }
function closeOv(sel) { $(sel).classList.remove('show'); }
function closeAll() { $$('.overlay.show').forEach(o => o.classList.remove('show')); ASK = null; }
$$('.overlay').forEach(o => o.addEventListener('pointerdown', e => {
  if (e.target !== o || o.id === 'rulesOverlay') return;
  if (o.id === 'askOverlay' && ASK && ASK.mode === 'show') return;   // a card must be shown
  if (o.id === 'confirmOverlay') cfDone(false);
  o.classList.remove('show');
}));
let cfCb = null;
function confirmBox(msg, yes) { $('#cfMsg').textContent = msg; cfCb = yes; openOv('#confirmOverlay'); }
function cfDone(ok) { closeOv('#confirmOverlay'); const f = cfCb; cfCb = null; if (ok && f) f(); }
$('#cfNo').onclick = () => cfDone(false); $('#cfYes').onclick = () => cfDone(true);
let toastT = 0;
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3200); }

/* new game: the number of computer detectives, their level */
let NG = null;
const lvBand = L => L <= 2 ? 'a' : L <= 6 ? 'b' : L <= 11 ? 'c' : L <= 15 ? 'd' : 'e';
function seg(items, cur, attr) { return `<div class="seg">${items.map(([val, lab]) => `<button type="button" data-${attr}="${esc(val)}" class="${String(val) === String(cur) ? 'sel' : ''}">${esc(lab)}</button>`).join('')}</div>`; }
function openNew() { NG = { cpus: set.cpus, lvl: set.lvl }; openOv('#newOverlay'); renderNew(); }
function renderNew() {
  const dets = [...Array(NG.cpus).keys()].map(k => `<span class="ng-det" style="--pc:${DET_COL[DET[k]]}"><img src="img/fig-${DET[k]}.webp?v=${IMGV}" alt=""><b>${esc(t('det.' + DET[k]))}</b></span>`).join('');
  $('#ngBody').innerHTML = `<div class="ng-hero"><img src="img/board-s.webp?v=${IMGV}" alt=""><div><p>${esc(t('new.lead'))}</p><div class="ng-dets">${avaHtml(0, 'md')}${dets}</div></div></div>` +
    `<div class="rl"><div class="rl-t"><b>${esc(t('o.cpus'))}</b><small>${esc(t('o.cpus.h'))}</small></div>${seg([3, 4, 5].map(n => [n, t('n.det', { n })]), NG.cpus, 'np')}</div>` +
    `<div class="rl lvrow"><div class="rl-t"><b>${esc(t('o.level'))}</b><small>${esc(t('o.level.h'))}</small></div><div class="lvsel"><button type="button" class="qb" data-lvd="-1">−</button><input type="range" min="1" max="20" value="${NG.lvl}" id="ngLv"><button type="button" class="qb" data-lvd="1">+</button><b id="ngLvV">Lv.${NG.lvl}</b></div><p class="lv-desc" id="ngLvD">${esc(t('lvd.' + lvBand(NG.lvl)))}</p></div>`;
  $$('#ngBody [data-np]').forEach(b => b.onclick = () => { NG.cpus = +b.dataset.np; renderNew(); });
  const lv = $('#ngLv'); lv.oninput = () => { NG.lvl = +lv.value; $('#ngLvV').textContent = 'Lv.' + NG.lvl; $('#ngLvD').textContent = t('lvd.' + lvBand(NG.lvl)); };
  $$('#ngBody [data-lvd]').forEach(b => b.onclick = () => { NG.lvl = Math.max(1, Math.min(20, NG.lvl + +b.dataset.lvd)); renderNew(); });
}
$('#btnNewClose').onclick = () => closeOv('#newOverlay');
$('#btnStart').onclick = () => {
  Object.assign(set, { cpus: NG.cpus, lvl: NG.lvl }); save();
  closeOv('#newOverlay');
  const go = () => newGame({ cpus: NG.cpus, lvl: NG.lvl });
  if (M && !M.over && !M.tut && G().log.length > 1) confirmBox(t('ng.abandonQ'), go); else go();
};

/* settings */
function openSettings() {
  const sw = (k, lab, help) => `<div class="rl"><div class="rl-t"><b>${esc(lab)}</b>${help ? `<small>${esc(help)}</small>` : ''}</div><label class="tgl"><input type="checkbox" data-k="${k}"${set[k] ? ' checked' : ''}><i></i></label></div>`;
  $('#setBody').innerHTML = `<div class="rl"><div class="rl-t"><b>${esc(t('set.assist'))}</b><small>${esc(t('as.' + set.assist + '.h'))}</small></div>${seg([0, 1, 2].map(a => [a, t('as.' + a)]), set.assist, 'as')}</div>` +
    `<div class="rl"><div class="rl-t"><b>${esc(t('set.speed'))}</b><small>${esc(t('set.speed.h'))}</small></div>${seg([['slow', t('sp.slow')], ['normal', t('sp.normal')], ['fast', t('sp.fast')]], set.speed, 'sp')}</div>` +
    sw('sound', t('set.sound'), t('set.sound.h'));
  openOv('#setOverlay');
  $$('#setBody [data-k]').forEach(c => c.onchange = () => { set[c.dataset.k] = c.checked; if (c.dataset.k === 'sound') { try { localStorage.setItem('atlas-sfx', c.checked ? '1' : '0'); } catch (e) {} } save(); });
  $$('#setBody [data-sp]').forEach(b => b.onclick = () => { set.speed = b.dataset.sp; save(); openSettings(); });
  $$('#setBody [data-as]').forEach(b => b.onclick = () => { set.assist = +b.dataset.as; U.kKey = ''; save(); openSettings(); render(); });
}
$('#btnSetClose').onclick = () => closeOv('#setOverlay');

/* ---------------- the tutorial (rules.js drives a fixed deal through this) ---------------- */
function tutBlock(a) { return !!(window.VnTut && VnTut.on() && !VnTut.allow(a)); }

/* ---------------- buttons & keys ---------------- */
$('#btnNew').onclick = openNew;
$('#btnSettings').onclick = openSettings;
$('#btnHint').onclick = hintMe;
$('#btnRules').onclick = () => window.VnRules && VnRules.open();
$('#btnResign').onclick = () => {
  if (!M || M.over || M.tut) return;
  const go = () => { unsched(); closeAll(); recordAbandon(); M.over = true; U.phase = 'over'; U.cur = null; persist(); render(); toast(t('resigned')); };
  if (window.Resign) Resign.confirm({ lang: LANG }).then(ok => { if (ok) go(); }); else confirmBox(t('resignQ'), go);
};
$('#langSel').onchange = () => { LANG = $('#langSel').value; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyI18n(); render(); if (ASK) renderAsk(); if (window.VnRules && VnRules.relang) VnRules.relang(); if (window.GameRecord) GameRecord.relabel(); };
document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || $('.overlay.show') || !G()) return;
  const k = e.key.toLowerCase(), g = G();
  if ((k === ' ' || k === 'enter') && g.turn === 0 && g.phase === 'after' && !M.over) { e.preventDefault(); endMe(); }
  else if ((k === ' ' || k === 'enter') && g.turn === 0 && g.phase === 'suggest' && !M.over) { e.preventDefault(); openAsk(); }
  else if (k === 'a' && g.turn === 0 && !M.over) openAcc();
  else if (k === 'h') hintMe();
});
if (window.ResizeObserver) new ResizeObserver(() => fitBoard()).observe($('#boardWrap'));
// the board is square: as big as the box allows
function fitBoard() { const w = $('#boardWrap'), b = $('#board'); const s = Math.floor(Math.min(w.clientWidth, w.clientHeight)); if (s > 0) { b.style.width = s + 'px'; b.style.height = s + 'px'; } }

/* ---------------- start ---------------- */
applyI18n();
if (window.GameRecord) GameRecord.init({ game: 'vanished', lang: () => LANG, menu: '.controls', sides: () => [t('you'), 'AI'] });
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnResign', '#btnHint', '#btnRules'], lang: () => LANG }) : null;
// 途中セーブ (shared/gamesave.js page(), 2026-12-10): the menu's セーブ, the question on leaving in the middle of a game, the portal's 続きから
if (window.GameSave) GameSave.page({ id: 'vanished', keys: [{ k: STORE, p: 'cur' }], flush: persist, lang: () => LANG, showPly: false,
  can: () => !!M && !M.tut, live: () => !!M && !M.over, ply: () => M && M.G ? M.G.log.length : 0,
  info: () => ({ mode: 'ai', level: M ? M.lvl : 0 }), drop: () => { unsched(); D.cur = null; save(); M = null; } });
if (HB) HB.onChange(() => setTimeout(() => { fitBoard(); if (G()) render(); }, 0));
if (window.RulesOffer) RulesOffer.init({ game: 'vanished', lang: () => LANG, open: () => window.VnRules && VnRules.open(), watch: '#rulesOverlay' });
function resume() {
  const c = D.cur;
  if (!c || !c.G || !c.G.hands || c.tut) return false;
  M = c; M.marks = M.marks || {}; M.shownTo = M.shownTo || Array.from({ length: c.G.n }, () => []);
  buildAgents();
  if (M.over || M.G.over) { M.over = true; U.phase = 'over'; render(); return true; }
  render(); sched(loop, 400); return true;
}
fitBoard();
if (!resume()) newGame();

window.VnApp = { get M() { return M; }, get G() { return G(); }, get LANG() { return LANG; }, get U() { return U; }, t, esc, sfx, openOv, closeOv, toast, confirmBox, set, D, save, render, nameOf, cardName, cardHtml, cardImg, avaHtml, backHtml,
  newGame, loop, sched, unsched, persist, myKnow, setM(m) { M = m; buildAgents(); }, resume, roomXY, DET, DET_COL, SUS_COL };
})();
