/* ドミノ — the 2D page's controller (domino/app.js)
   You (bottom) against 1–3 computer players, or with a partner opposite. Rules: engine.js · players: ai.js · the line of
   tiles: layout.js (the same places as on the 3D table) · tiles: tiles2d.js · puzzles: puzzles.js (+ solver.js) ·
   rated games: rated.js · lessons: lessons.js · the rules tour: rules.js.
   The shell is the poker / liar's dice one (header bar, new-game dialog with ゲーム | ルール | デザイン, the side column, phone tabs). */
(function () {
'use strict';
const E = window.DominoEngine, AI = window.DominoAI, LY = window.DominoLayout, TL = window.DominoTiles, PZL = window.DominoPuzzles;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'aicoding-domino', SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RULES = ['draw', 'block', 'fives', 'partner'];

/* ---------------- storage ---------------- */
function load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
const D = load();
D.set = Object.assign({ rule: 'block', players: 2, lvl: 6, tgt: {}, free: 0, tiles: 'ivory', mat: 'cafe', sound: true, anim: 1, speed: 'normal', coach: 1, mTab: 'coach' }, D.set || {});
D.stats = Object.assign({ games: 0, wins: 0, hands: 0, handsWon: 0, dominoes: 0 }, D.stats || {});
const set = D.set;
function applyLook() { const d = document.documentElement.dataset; d.mat = set.mat; d.tiles = set.tiles; }
applyLook();
function save() { try { localStorage.setItem(STORE, JSON.stringify(D)); } catch (e) {} }

/* ---------------- language ---------------- */
let LANG = (() => { const n = (navigator.language || 'ja').toLowerCase(); if (/^zh-(tw|hk|mo)\b|^zh-hant/.test(n)) return 'zh-TW'; return SUPPORTED.find(c => c !== 'zh-TW' && n.startsWith(c.toLowerCase())) || 'en'; })();
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) LANG = q; }
const t = (k, v) => window.DOMINO_I18N.t(LANG, k, v);
function applyI18n() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  $('#langSel').value = LANG; document.title = t('meta.title');
  $('#brandTitle').textContent = t('title'); $('#brandSub').textContent = LANG === 'en' ? '' : 'Dominoes';
  requestAnimationFrame(fitLabels);
}

/* ---------------- sound ---------------- */
let AC = null, gest = false;
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { gest = true; }, { capture: true, passive: true }));
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') set.sound = sp === '1'; } catch (e) {}
function ac() { if (!AC && !gest) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended' && !document.hidden) AC.resume(); return AC; }
document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
function noise(a, t0, dur, f, q, g, type) { const n = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = a.createBufferSource(), bp = a.createBiquadFilter(), gn = a.createGain(); s.buffer = b; bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gn.gain.value = g; s.connect(bp).connect(gn).connect(a.destination); s.start(t0); }
function tone(a, t0, f, dur, g, type, f1) { const o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(g, t0 + .006); gn.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(gn).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02); }
function sfx(k) {
  if (!set.sound || document.hidden) return; const a = ac(); if (!a) return; const n = a.currentTime + .005;
  if (k === 'click') { noise(a, n, .018, 3500, 2.5, .55); tone(a, n, 215, .07, .09, 'triangle', 120); noise(a, n + .045, .012, 4200, 3, .18); }
  else if (k === 'lift') noise(a, n, .03, 2600, 1.5, .1);
  else if (k === 'draw') { noise(a, n, .09, 1200, .8, .15, 'lowpass'); noise(a, n + .1, .015, 3600, 2.5, .3); }
  else if (k === 'knock') { [0, .13].forEach(d => { tone(a, n + d, 120, .09, .22, 'sine', 70); noise(a, n + d, .03, 500, .8, .25, 'lowpass'); }); }
  else if (k === 'shuffle') { for (let i = 0; i < 18; i++) noise(a, n + i * .045 + Math.random() * .03, .02, 2200 + Math.random() * 2400, 2, .25 + Math.random() * .2); }
  else if (k === 'score') [659.25, 830.6, 987.8].forEach((f, i) => tone(a, n + i * .08, f, .45, .06, 'triangle'));
  else if (k === 'turn') tone(a, n, 880, .16, .035, 'triangle');
  else if (k === 'count') tone(a, n, 1320, .05, .03, 'triangle');
  else if (k === 'win') [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(a, n + i * .09, f, .8, .08, 'triangle'));
  else if (k === 'lose') { noise(a, n, .1, 1200, 2, .25); tone(a, n + .03, 196, .45, .07, 'sine'); }
  else if (k === 'ok') { tone(a, n, 1046.5, .5, .12, 'triangle'); tone(a, n + .2, 1318.5, .7, .12, 'triangle'); }
  else if (k === 'ng') tone(a, n, 220, .3, .08, 'sine');
}

/* ---------------- the game state ----------------
   S.M: the match (engine.js) · S.mode: 'ai' | 'rated' | 'puzzle' | 'lesson' · S.lvl · S.PZ (a puzzle) · S.snap (待った) */
const S = { M: null, mode: 'ai', lvl: 6, PZ: null, snap: null, sel: -1, hint: -1, busy: false, log: [], coach: null, coachKey: '', lastGrade: null, timer: 0, says: {}, newTile: -1, fresh: new Set(), sum: null, over: false, recorded: false, rt: null };
const G = () => S.M && S.M.G;
const drawOf = g => E.legal(g).find(m => m.t === 'draw');   // (a forced draw, or the free-draw option)
const pace = () => !set.anim ? .35 : set.speed === 'slow' ? 1.45 : set.speed === 'fast' ? .6 : 1;
const frozen = () => !!(window.__focusGate && window.__focusGate.frozen) || !!document.querySelector('.overlay.show:not(#resOverlay)');
let schedN = 0;
function sched(fn, ms) { clearTimeout(S.timer); const my = ++schedN, end = performance.now() + (ms || 0) * pace(); const tick = () => { if (my !== schedN) return; const left = end - performance.now(); if (left <= 0 && !frozen()) { fn(); return; } S.timer = setTimeout(tick, Math.max(16, Math.min(left, 150))); }; S.timer = setTimeout(tick, Math.max(0, Math.min((ms || 0) * pace(), 150))); }
function unsched() { schedN++; clearTimeout(S.timer); }
const ruleOf = () => S.M ? S.M.rule : set.rule;
const teams = () => S.M ? S.M.teams : [0, 1];
const paired = () => S.M && S.M.teams.length === 4 && S.M.teams[0] === S.M.teams[2];
const nameOf = s => s === 0 ? t('you') : paired() && s === 2 ? t('partner') : S.M.n === 2 ? t('ai') : t('cpu', { n: s });
const teamName = k => paired() ? (k === 0 ? t('teamYou') : t('teamOpp')) : nameOf(k);
// the seats' places: you at the bottom; the next player on your left (clockwise), or on your right in the Latin partnership game
const sides = () => { const n = S.M.n, ccw = S.M.rule === 'partner'; return n === 2 ? ['S', 'N'] : n === 3 ? (ccw ? ['S', 'E', 'W'] : ['S', 'W', 'E']) : (ccw ? ['S', 'E', 'N', 'W'] : ['S', 'W', 'N', 'E']); };

function persist() { if (!S.M || S.mode === 'puzzle' || S.mode === 'lesson') return; D.cur = { M: S.M, mode: S.mode, lvl: S.lvl, log: S.log.slice(-60), rt: S.rt }; save(); }
function newGame(o) {
  unsched(); o = o || {};
  if (window.DmRated && S.mode === 'rated' && !S.over && G() && G().log.length) DmRated.settle(0, 'abandon');
  recordAbandon();
  const rule = RULES.includes(o.rule) ? o.rule : set.rule, R = E.RULES[rule];
  const players = R.players.includes(+o.players) ? +o.players : R.players.includes(set.players) ? set.players : R.players[0];
  const target = +o.target || (set.tgt[rule + players] || 0) || undefined;
  S.M = E.newMatch({ rule, players, target, free: o.mode === 'rated' ? 0 : o.free != null ? o.free : set.free }); S.mode = o.mode || 'ai'; S.lvl = o.lvl || set.lvl; S.PZ = null; S.snap = null; S.log = []; S.over = false; S.recorded = false; S.rt = o.rt || null; S.lastGrade = null;
  if (S.mode === 'rated') S.lvl = o.lvl;
  deal();
}
function deal(fix) {
  unsched(); hideSum();
  const M = S.M;
  if (S.PZ) S.PZ.setup(E, M); else E.newHand(M, Math.random, fix);
  S.sel = -1; S.hint = -1; S.coach = null; S.fresh = new Set(); S.newTile = -1;
  logLine(t('log.hand', { n: M.hand }), 'h');
  if (!S.PZ) { const g = G(); logLine(g.forced >= 0 && g.first ? (M.rule === 'partner' ? t('st.lead66', { p: nameOf(g.turn) }) : t('st.lead', { p: nameOf(g.turn) })) : t('st.lead', { p: nameOf(g.turn) })); }
  sfx('shuffle'); dealAnim = true; persist(); render(); setTimeout(() => { dealAnim = false; }, 700);
  sched(loop, 700);
}
let dealAnim = false;
/* the loop: whoever is to move moves (the computer players after a short pause) */
function loop() {
  const g = G(); if (!g || S.over) return;
  if (S.sum) return;
  if (S.mode === 'lesson' && (g.turn !== 0 || g.over)) { S.busy = true; render(); return; }   // (a lesson: one move, then the reason)
  if (g.over || (S.PZ && S.PZ.done(g))) { endHand(); return; }
  const L = E.legal(g);
  if (g.turn === 0 && S.mode !== 'lesson-watch') {
    S.busy = false;
    if (L[0].t === 'pass') { S.busy = true; say(0, t('st.pass')); sfx('knock'); sched(() => doAct(L[0]), 700); render(); return; }
    if (L[0].t === 'draw' && set.autoDraw) { S.busy = true; sched(() => doAct(L[0]), 260); render(); return; }
    sfx('turn'); render(); coachSoon(); return;
  }
  S.busy = true; render();
  if (L[0].t === 'pass') { sched(() => { say(g.turn, t('st.pass')); sfx('knock'); sched(() => doAct(L[0]), 420); }, 360); return; }
  if (L[0].t === 'draw') { sched(() => doAct(L[0]), 320); return; }
  sched(() => {
    const lv = S.PZ ? 20 : paired() && g.turn === 2 ? Math.max(S.lvl, 12) : S.lvl;
    if (S.PZ || (window.DmLessons && S.mode === 'lesson' && DmLessons.reply)) { doAct(S.PZ ? S.PZ.reply(E, AI, g) : DmLessons.reply(g)); return; }
    const h0 = g.log.length;
    (AI.chooseAsync ? AI.chooseAsync(g, lv, { budget: 700 }) : Promise.resolve(AI.choose(g, lv, Math.random, { budget: 700 }))).then(m => { if (G() === g && !g.over && g.log.length === h0) doAct(m); });
  }, 380 + Math.random() * 260);
}
function doAct(m, fromEl) {
  const g = G(); if (!g || g.over || S.over) return;
  const s = g.turn;
  if (s === 0 && m.t === 'play' && S.mode === 'ai') S.snap = { M: E.cloneMatch(S.M), log: S.log.slice() };
  if (s === 0 && m.t === 'play' && S.coach && S.coach.key === coachKeyOf(g)) S.lastGrade = gradeOf(m, S.coach.R);
  else if (s === 0 && m.t === 'play') S.lastGrade = null;
  const r = E.apply(g, m);
  if (m.t === 'draw') { sfx('draw'); if (s === 0) S.fresh.add(r.drew); logLine(t('log.draw', { p: nameOf(s) }), s === 0 ? 'me' : ''); }
  else if (m.t === 'pass') { logLine(t('st.passed', { p: nameOf(s) }), s === 0 ? 'me' : ''); if (S.PZ) S.PZ.after(g, m); }
  else {
    S.newTile = m.id; const [a, b] = E.TILES[m.id];
    logLine(t('log.play', { p: nameOf(s), t: `[${a}|${b}]` }) + (r.scored ? ' +' + r.scored : ''), (s === 0 ? 'me' : '') + (r.scored ? ' sc' : ''));
    if (S.PZ) S.PZ.after(g, m);
    if (window.DmLessons && S.mode === 'lesson') DmLessons.after(g, m, s);
  }
  E.settle(S.M);
  S.sel = -1; S.hint = -1; S.coach = null;
  persist();
  const from = fromEl ? fromEl.getBoundingClientRect() : seatRect(s);
  render();
  if (m.t === 'play') { flyIn(m.id, from); sfx('click'); if (r.scored) { sfx('score'); floatScore(r.scored); } }
  if (S.M.over && !g.res) { finishMatch(); return; }
  sched(loop, m.t === 'play' ? (r.scored ? 650 : 320) : m.t === 'draw' ? 240 : 380);
}
function endHand() {
  const g = G(); S.busy = true; render();
  if (S.PZ) { finishPuzzle(); return; }
  if (window.DmLessons && S.mode === 'lesson') { DmLessons.handEnd(g); return; }
  E.settle(S.M);
  const res = g.res || {};
  D.stats.hands++; if (res.win === 0) D.stats.handsWon++; if (res.out === 0) D.stats.dominoes++; save();
  logLine(res.blocked ? t('st.block') : t('st.domino', { p: nameOf(res.out) }), 'h');
  logLine(res.win >= 0 ? t('st.handWin', { p: teamName(res.win), n: res.pts }) : t('st.handTie'), 'sc');
  sfx(res.blocked ? 'knock' : 'count');
  showSum(res);
  persist();
}
function nextHand() {
  hideSum();
  if (S.M.over) { finishMatch(); return; }
  deal();
}
function finishMatch(resign) {
  if (S.over) return; S.over = true; unsched(); hideSum();
  const M = S.M, win = !resign && M.winner === 0;
  D.stats.games++; if (win) D.stats.wins++; save();
  if (S.mode === 'rated' && window.DmRated) S.rtRes = DmRated.settle(win ? 1 : 0, resign ? 'resign' : 'end');
  record(win);
  sfx(win ? 'win' : 'lose'); persist(); render();
  setTimeout(showResult, resign ? 50 : 500);
}
function record(win) {
  if (!window.GameRecord || S.recorded || S.mode === 'puzzle' || S.mode === 'lesson') return; S.recorded = true;
  try { GameRecord.add({ mode: S.mode === 'rated' ? 'rated' : 'ai', res: win ? 'w' : 'l', opp: 'AI Lv.' + S.lvl, key: S.M.rule + S.M.n, n: S.M.hand, why: S.M.score.join(' - ') }); } catch (e) {}
}
// leaving a match half played (a new game, a puzzle): counts as a loss in the record (rated: settled by rated.js)
function recordAbandon() { if (S.M && !S.over && S.mode === 'ai' && G() && (G().log.length > 2 || S.M.hand > 1)) { S.over = true; record(false); } }
function showResult() {
  const M = S.M, win = M.winner === 0;
  const rows = M.score.map((x, i) => `<div class="sc-row${i === 0 ? ' me' : ''}"><span>${esc(teamName(i))}</span><b>${x}</b></div>`).join('');
  const rt = S.rtRes && window.DmRated ? DmRated.resHtml(S.rtRes) : '';
  $('#resBody').innerHTML = `<div class="res-h ${win ? 'win' : 'lose'}"><b>${esc(win ? (paired() ? t('st.teamWin') : t('st.youWin')) : t('st.youLose'))}</b><small>${esc(t('rule.' + M.rule))} · ${esc(t('hud.target', { n: M.target }))}</small></div>${rows}${rt}`;
  $('#resOverlay').classList.add('show');
}
$('#resClose').onclick = () => $('#resOverlay').classList.remove('show');
$('#resAgain').onclick = () => { $('#resOverlay').classList.remove('show'); if (S.mode === 'rated' && window.DmRated) DmRated.start(); else newGame({ rule: S.M.rule, players: S.M.n, lvl: S.lvl }); };

/* ---------------- the hand-end summary (over the table) ---------------- */
function showSum(res) {
  const M = S.M, g = G(), k = M.score.length;
  const rows = []; for (let i = 0; i < k; i++) rows.push(`<tr class="${i === 0 ? 'me' : ''}${res.win === i ? ' win' : ''}"><td>${esc(teamName(i))}</td><td>${res.teamPips ? res.teamPips[i] : '-'}</td><td>${g.pts[i] ? '+' + g.pts[i] : '0'}</td><td><b>${M.score[i]}</b></td></tr>`);
  S.sum = `<div class="dm-sum" role="dialog"><h4>${esc(t('sum.title'))} · ${esc(res.blocked ? t('sum.blocked') : t('sum.out'))}</h4><div class="why">${esc(res.win >= 0 ? t('st.handWin', { p: teamName(res.win), n: res.pts }) : t('st.handTie'))}</div><table><tr><th></th><th>${esc(t('sum.pips'))}</th><th>${esc(t('sum.gain'))}</th><th>${esc(t('sum.total'))} / ${M.target}</th></tr>${rows.join('')}</table><div class="acts"><button type="button" id="sumNext">${esc(M.over ? t('btn.result') : t('btn.next'))}</button></div></div>`;
  render(); setTimeout(() => { const b = $('#sumNext'); if (b) b.focus(); }, 50);
}
function hideSum() { S.sum = null; }

/* ---------------- drawing the table ---------------- */
const tileW = () => { const b = $('#dmTable'); const w = b.clientWidth, h = b.clientHeight; return Math.max(50, Math.min(104, Math.min(w / 8.5, h / 4.6))); };
function seatRect(s) { const el = document.querySelector(`.seat[data-s="${s}"] .plate`); return el ? el.getBoundingClientRect() : null; }
function render() {
  const g = G(); if (!g) return;
  const box = $('#dmTable'), W = box.clientWidth, H = box.clientHeight, portrait = H > W * 1.05;
  const SD = sides(), set0 = set.tiles;
  let h = '';
  // the line of tiles
  const P = LY.place(g, { w: 24, h: 16 });
  const myPlays = !S.busy && g.turn === 0 && !g.over ? E.legal(g).filter(m => m.t === 'play') : [];
  const ghosts = S.sel >= 0 ? myPlays.filter(m => m.id === S.sel).map(m => ghostPlace(g, m)).filter(Boolean) : [];
  h += `<div class="dm-lay">${laySvg(P, ghosts, portrait)}</div>`;
  // the seats
  const tw = tileW();
  for (let s = 0; s < g.n; s++) {
    const sd = SD[s], on = !g.over && g.turn === s, cnt = g.hands[s].length;
    const pos = sd === 'S' ? (portrait ? 'left:3%;top:2%;transform:none' : 'left:3%;bottom:2.5%;transform:none') : sd === 'N' ? 'left:50%;top:2%' : sd === 'W' ? 'left:9%;top:34%' : 'left:91%;top:34%';
    const open = (S.PZ && S.PZ.open) || g.over;
    const backs = s === 0 ? '' : `<div class="backs">${g.hands[s].map(id => TL.svg(...E.TILES[id], { set: set0, w: Math.round(tw * (sd === 'N' ? .62 : .5)), v: sd === 'N', back: !open })).join('')}</div>`;
    const sayTxt = S.says[s] && S.says[s].until > performance.now() ? `<span class="say">${esc(S.says[s].txt)}</span>` : '';
    h += `<div class="seat${on ? ' on' : ''}${sd === 'W' || sd === 'E' ? ' side' : ''}" data-s="${s}" style="${pos}">${sayTxt}<span class="plate">${esc(nameOf(s))}<small>${cnt}</small></span>${backs}</div>`;
  }
  // the boneyard
  if (E.RULES[g.rule].draw && !S.PZ) {
    const can = !S.busy && g.turn === 0 && !g.over && !!drawOf(g);
    h += `<div class="bone"><button type="button" id="boneBtn" class="${can ? 'go' : ''}" ${can ? '' : 'disabled'} aria-label="${esc(t('btn.draw'))}"><span class="stack">${[0, 1, 2].map(i => `<span style="top:${i * -3}px;left:${i * 3}px;position:absolute">${TL.svg(0, 0, { set: set0, w: 34, back: true })}</span>`).join('')}</span>${esc(t('hud.bone', { n: g.bone.length }))}</button></div>`;
  }
  // your hand
  const ids = handOrder(g.hands[0]);
  const n = ids.length, wv = Math.min(tw * 1.08, (W - 24) / Math.max(1, n) * 2 - 6), gap = Math.max(4, Math.min(10, wv * .1));
  const canIds = new Set(myPlays.map(m => m.id));
  h += `<div class="dm-hand" style="--hg:${gap}px">${ids.map(id => { const ok = canIds.has(id), [a, b] = E.TILES[id]; return `<button type="button" data-id="${id}" class="${ok ? 'ok' : myPlays.length ? 'no' : ''}${id === S.sel ? ' sel' : ''}${id === S.hint ? ' hint' : ''}${S.fresh.has(id) ? ' in' : ''}" aria-label="${a}|${b}">${TL.svg(a, b, { set: set0, w: Math.round(Math.max(54, Math.min(wv, tw * 1.08))), v: true })}</button>`; }).join('')}</div>`;
  if (S.sum) h += S.sum;
  box.innerHTML = h; S.fresh.clear();
  const nt = box.querySelector('.tl.new'); if (nt) { S.newTile = -1; }
  renderInfo(); renderAct(); renderSide();
}
const handOrder = ids => ids.slice().sort((a, b) => (E.TILES[a][0] - E.TILES[b][0]) || (E.TILES[a][1] - E.TILES[b][1]));
function ghostPlace(g, m) { const g2 = E.clone(g); g2.hands = g2.hands.map(h => h.slice()); E.apply(g2, m); const p = LY.place(g2, { w: 24, h: 16 }).find(x => x.id === m.id); return p ? Object.assign({ m }, p) : null; }
// the SVG of the layout: each tile placed by its centre and long axis; the tile's a-half toward the half that shows a
function laySvg(P, ghosts, portrait) {
  const set0 = set.tiles, b = P.box; let x0 = -7.5, y0 = -4.6, x1 = 7.5, y1 = 4.6;
  [...P, ...ghosts].forEach(p => { x0 = Math.min(x0, p.cx - 1.2); x1 = Math.max(x1, p.cx + 1.2); y0 = Math.min(y0, p.cy - 1.2); y1 = Math.max(y1, p.cy + 1.2); });
  void b;
  const tile = p => {
    const [a] = E.TILES[p.id], hA = p.h1[2] === a ? p.h1 : p.h2, dx = hA[0] - p.cx, dy = hA[1] - p.cy, ang = Math.atan2(-dy, -dx) * 180 / Math.PI;
    return `translate(${p.cx.toFixed(3)} ${p.cy.toFixed(3)}) rotate(${ang.toFixed(1)}) scale(.0102) translate(-100 -48)`;
  };
  const sets = new Set([set0]);
  let s = `<svg viewBox="${portrait ? `${-y1} ${x0} ${y1 - y0} ${x1 - x0}` : `${x0} ${y0} ${x1 - x0} ${y1 - y0}`}" preserveAspectRatio="xMidYMid meet"><defs>${[...sets].map(TL.defs).join('')}</defs><g${portrait ? ' transform="rotate(90)"' : ''}>`;
  P.forEach(p => { const [a, bb] = E.TILES[p.id]; s += `<g class="tl${p.id === S.newTile ? ' new' : ''}" data-id="${p.id}"><g transform="${tile(p)}">${TL.inner(a, bb, set0, false)}</g></g>`; });
  ghosts.forEach((p, i) => { const ang = Math.atan2(p.ay, p.ax) * 180 / Math.PI; s += `<g class="gh${S.hint === p.m.id ? ' hint' : ''}" data-gh="${i}" data-k="${p.m.k}"><rect x="-1" y="-.5" width="2" height="1" rx=".14" transform="translate(${p.cx} ${p.cy}) rotate(${ang})"/></g>`; });
  s += '</g></svg>';
  return s;
}
// a played tile flies from where it was (your hand or the player's plate) to its place in the line
function flyIn(id, from) {
  if (!set.anim || !from) return;
  const el = document.querySelector(`.dm-lay .tl[data-id="${id}"]`); if (!el) return;
  const to = el.getBoundingClientRect(); if (!to.width) return;
  el.style.opacity = '0';
  const [a, b] = E.TILES[id], w = Math.max(to.width, to.height);
  const fly = document.createElement('div'); fly.className = 'dm-fly'; fly.innerHTML = TL.svg(a, b, { set: set.tiles, w: Math.round(w) });
  document.body.appendChild(fly);
  const fx = from.left + from.width / 2, fy = from.top + from.height / 2, tx = to.left + to.width / 2, ty = to.top + to.height / 2;
  fly.style.left = (fx - w / 2) + 'px'; fly.style.top = (fy - w / 4) + 'px';
  const vert = to.height > to.width * 1.2;
  const anim = fly.animate([{ transform: `translate(0,0) rotate(${vert ? 0 : 90}deg) scale(1.08)` }, { offset: .55, transform: `translate(${(tx - fx) * .6}px,${(ty - fy) * .6 - 40}px) rotate(${vert ? 70 : 20}deg) scale(1.12)` }, { transform: `translate(${tx - fx}px,${ty - fy}px) rotate(${vert ? 90 : 0}deg) scale(1)` }], { duration: 420 * pace(), easing: 'cubic-bezier(.3,.6,.3,1)' });
  anim.onfinish = () => { fly.remove(); el.style.opacity = ''; el.classList.add('new'); };
}
function floatScore(n) {
  const L = $('.dm-lay'); if (!L) return; const el = document.createElement('div'); el.className = 'dm-float'; el.textContent = '+' + n; el.style.left = '50%'; el.style.top = '40%'; L.appendChild(el); setTimeout(() => el.remove(), 1600);
}
function say(s, txt) { S.says[s] = { txt, until: performance.now() + 1300 }; render(); setTimeout(() => { if (S.says[s] && S.says[s].until <= performance.now()) render(); }, 1350); }
function renderInfo() {
  const M = S.M, g = G();
  const sc = M.score.map((x, i) => x + (g && !g.settled ? g.pts[i] : 0));
  const stat = (lab, val) => `<span class="ss"><small>${esc(lab)}</small><b>${val}</b></span>`;
  const game = `<span class="sg"><b>${esc(t('rule.' + M.rule))}</b><em>${esc(S.mode === 'puzzle' ? S.PZ.title(LANG) : S.mode === 'lesson' ? t('btn.lesson') : (S.mode === 'rated' ? t('mode.rated') : 'AI') + ' Lv.' + S.lvl)}</em></span>`;
  const stats = sc.map((x, i) => stat(teamName(i), x)).join('') + stat(t('hud.targetS'), M.target) + stat(t('hud.handS'), M.hand) + (E.RULES[M.rule].draw && !S.PZ ? stat(t('boneyard'), g.bone.length) : '');
  $('#infobar').innerHTML = game + stats;
  $('#mGame').innerHTML = `<b>${esc(t('rule.' + M.rule))}</b><em>${esc(sc.join(' - '))} / ${M.target}</em>`;
  if (HB && HB.on) HB.setInfo(game + '<span class="sdiv"></span>' + stats);
}
function renderAct() {
  const g = G(), M = S.M; let msg = '', btn = '';
  if (S.over) msg = M.winner === 0 ? t('st.youWin') : t('st.youLose');
  else if (S.PZ) msg = S.PZ.goalText(LANG) + ' · ' + S.PZ.leftText(LANG);
  else if (g.over) msg = t('sum.title');
  else if (g.turn === 0 && !S.busy) { const L = E.legal(g); msg = L[0].t === 'draw' ? t('st.draw') : S.sel >= 0 ? t('st.yourPick') : t('st.your'); if (drawOf(g)) btn = `<button type="button" class="btn ab" id="actDraw">${esc(t('btn.draw'))}</button>`; }
  else msg = t('st.think', { p: nameOf(g.turn) });
  if (window.DmLessons && S.mode === 'lesson') { const lm = DmLessons.actHtml(); if (lm) { $('#actbar').innerHTML = lm; return; } }
  $('#actbar').innerHTML = `<span class="msg">${esc(msg)}</span>${btn}`;
}
/* ---------------- the side column ---------------- */
function renderSide() {
  const M = S.M, g = G();
  let h = '';
  // the coach
  const rest = S.mode === 'rated' || S.mode === 'puzzle' || S.mode === 'lesson';
  h += `<div class="card coach" data-pt="coach" data-k="coach"><h3>${esc(t('side.coach'))}<button type="button" class="csw${set.coach ? ' on' : ''}" data-csw aria-label="coach"></button></h3>${coachHtml(rest)}</div>`;
  // the score
  const sc = M.score.map((x, i) => x + (g && !g.settled ? g.pts[i] : 0));
  h += `<div class="card" data-pt="score" data-k="score"><h3>${esc(t('side.score'))} <small>${esc(t('hud.target', { n: M.target }))}</small></h3>${sc.map((x, i) => `<div class="sc-row${i === 0 ? ' me' : ''}"><span>${esc(teamName(i))}</span><span class="bar"><i style="width:${Math.min(100, x / M.target * 100)}%"></i></span><b>${x}</b></div>`).join('')}<div class="hist">${M.hist.slice(-6).map(x => `<span>${esc(t('log.hand', { n: x.hand }))}: ${x.win >= 0 ? esc(teamName(x.win)) + ' +' + x.pts[x.win] : esc(t('st.handTie'))}</span>`).join('')}</div><div class="sc-sub">${esc(t('rule.' + M.rule + '.d'))}</div></div>`;
  h += `<div class="card" data-pt="log" data-k="log"><h3>${esc(t('side.log'))}</h3><div class="log">${S.log.slice(-40).map(x => `<span class="${x.c}">${esc(x.s)}</span>`).join('')}</div></div>`;
  if (window.DmRated) h += `<div class="card rate-card" data-pt="rate" data-k="rate"><h3>${esc(t('side.rate'))}</h3>${DmRated.cardHtml()}</div>`;
  patch($('#side'), h);
  const lg = $('#side .log'); if (lg) lg.scrollTop = lg.scrollHeight;
  mTabs();
  if (window.DmRated) DmRated.wire();
}
function logLine(s, c) { S.log.push({ s, c: c || '' }); if (S.log.length > 120) S.log.splice(0, S.log.length - 120); }
/* the coach: the candidates by Monte Carlo (the same as the strongest computer player), the reasons from the position */
const coachKeyOf = g => g.log.length + ':' + g.hands[0].join('.');
let coachT = 0;
function coachSoon() {
  const g = G(); if (!set.coach || !g || g.turn !== 0 || g.over || S.mode === 'rated' || S.mode === 'puzzle' || S.mode === 'lesson') return;
  const P = E.legal(g); if (P[0].t !== 'play' || P.length < 2) return;
  const key = coachKeyOf(g); if (S.coach && S.coach.key === key) return;
  clearTimeout(coachT); coachT = setTimeout(() => { if (G() !== g || coachKeyOf(g) !== key) return; (AI.rankAsync ? AI.rankAsync(g, { n: 48, budget: 450 }) : Promise.resolve(AI.rank(g, { n: 48, budget: 450 }))).then(R => { if (G() !== g || coachKeyOf(g) !== key) return; S.coach = { key, R }; renderSide(); }); }, 60);
}
function whyOf(g, m) {
  const out = [], rest = g.hands[0].filter(x => x !== m.id), ne = AI.afterEnds(g, m), nm = ne.reduce((q, e) => q | (1 << e.v), 0);
  if (E.isDbl(m.id)) out.push(t('why.double'));
  if (E.pipsOf(m.id) >= 9) out.push(t('why.heavy', { n: E.pipsOf(m.id) }));
  const keep = rest.filter(x => E.tmask(x) & nm).length; if (keep >= 2) out.push(t('why.keep', { n: keep }));
  const B = AI.beliefs(g, 0), V = AI.voidsOf(B), nx = (g.turn + 1) % g.n; if (g.teams[nx] !== g.teams[0] && (nm & ~V[nx]) === 0 && V[nx]) out.push(t('why.block', { p: nameOf(nx) }));
  if (E.RULES[g.rule].fives) { const c = AI.countAfter(g, m); if (c % 5 === 0 && c > 0) out.push(t('why.fives', { n: c })); }
  return out.slice(0, 2).join(' · ');
}
function gradeOf(m, R) { if (!R || !R.length) return null; const best = R[0].v, mine = R.find(x => x.m.id === m.id && x.m.k === m.k) || R.find(x => x.m.id === m.id); if (!mine) return null; const d = best - mine.v; return d <= .6 ? 'best' : d <= 2.5 ? 'good' : d <= 6 ? 'dubious' : 'bad'; }
function coachHtml(rest) {
  if (!set.coach) return `<div class="why">${esc(t('coach.off'))}</div>`;
  if (rest) return `<div class="why">${esc(t('coach.rest'))}</div>`;
  const g = G(); let h = '';
  if (S.lastGrade) h += `<div class="grade">${esc(t('grade.prev'))}: <b>${{ best: '◎', good: '○', dubious: '△', bad: '✕' }[S.lastGrade]}</b> ${esc(t('grade.' + S.lastGrade))}</div>`;
  if (!g || g.over || g.turn !== 0) return h + `<div class="why">${esc(t('coach.wait'))}</div>`;
  const L = E.legal(g); if (L[0].t !== 'play') return h + `<div class="why">${esc(L[0].t === 'draw' ? t('hint.draw') : t('st.pass'))}</div>`;
  if (L.length === 1) return h + `<div class="why">${esc(t('coach.only'))}</div>`;
  if (!S.coach) return h + `<div class="why">${esc(t('coach.think'))}</div>`;
  S.coach.R.slice(0, 3).forEach((r, i) => { if (r.m.t !== 'play') { h += `<div class="opt${i ? '' : ' best'}" data-cid="draw"><div><b>${esc(t('btn.draw'))}</b><div class="why">${esc(t('why.draw'))}</div></div><span class="v">${r.v >= 0 ? '+' : ''}${r.v.toFixed(1)}</span></div>`; return; } const [a, b] = E.TILES[r.m.id], e = E.ends(g).find(x => x.k === r.m.k); h += `<div class="opt${i ? '' : ' best'}" data-cid="${r.m.id}" data-ck="${r.m.k}">${TL.svg(a, b, { set: set.tiles, w: 46 })}<div><b>${a}|${b}</b>${e ? ` → ${esc(t('end'))} ${e.v}` : ''}<div class="why">${esc(whyOf(g, r.m))}</div></div><span class="v">${r.v >= 0 ? '+' : ''}${r.v.toFixed(1)}</span></div>`; });
  return h + `<div class="why">${esc(t('coach.note'))}</div>`;
}
/* DOM patching (no flicker) */
const keyOf = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function same(a, b) { return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && keyOf(a) === keyOf(b))); }
function morphNode(a, b) { if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; } for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); morphKids(a, b); }
function morphKids(a, b) { const old = [...a.childNodes], keyed = new Map(); old.forEach(n => { const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); }); const used = new Set(), nb = [...b.childNodes]; let idx = 0; const pairs = nb.map(n => { const k = keyOf(n); let m = null; if (k) { m = keyed.get(k); if (m && (used.has(m) || !same(m, n))) m = null; } else { while (idx < old.length && (keyOf(old[idx]) || used.has(old[idx]))) idx++; if (idx < old.length && same(old[idx], n)) m = old[idx++]; } if (m) used.add(m); return [m, n]; }); old.forEach(n => { if (!used.has(n)) n.remove(); }); pairs.forEach(([m, n], i) => { if (m) morphNode(m, n); else m = n; const at = a.childNodes[i]; if (at !== m) a.insertBefore(m, at || null); }); }
function patch(el, html) { const tm = document.createElement(el.tagName); tm.innerHTML = html; morphKids(el, tm); }

/* ---------------- input ---------------- */
$('#dmTable').addEventListener('click', e => {
  const g = G(); if (!g) return;
  if (e.target.closest('#sumNext')) { nextHand(); return; }
  if (e.target.closest('#boneBtn')) { const d = drawOf(g); if (!S.busy && g.turn === 0 && d) doAct(d); return; }
  if (S.busy || g.turn !== 0 || g.over || S.over) return;
  const gh = e.target.closest('.gh'); if (gh) { const m = E.legal(g).find(x => x.t === 'play' && x.id === S.sel && String(x.k) === gh.dataset.k); if (m) { lessonGate(m) && doAct(m, document.querySelector(`.dm-hand [data-id="${m.id}"]`)); } return; }
  const b = e.target.closest('.dm-hand button'); if (!b) { if (S.sel >= 0) { S.sel = -1; render(); } return; }
  const id = +b.dataset.id, P = E.legal(g).filter(m => m.t === 'play' && m.id === id);
  if (!P.length) { toast(E.legal(g)[0].t === 'draw' ? t('st.draw') : t('st.noFit')); sfx('ng'); return; }
  if (P.length === 1) { if (lessonGate(P[0])) doAct(P[0], b); return; }
  S.sel = id; sfx('lift'); render();
});
const lessonGate = m => !(window.DmLessons && S.mode === 'lesson') || DmLessons.gate(m);
$('#actbar').addEventListener('click', e => { if (e.target.closest('#actDraw')) { const g = G(), d = g && drawOf(g); if (!S.busy && g.turn === 0 && d) doAct(d); } });
document.addEventListener('click', e => { const o = e.target.closest && e.target.closest('.coach .opt'); if (!o) return; const g = G(); if (!g || g.turn !== 0 || S.busy) return; S.sel = +o.dataset.cid; S.hint = S.sel; render(); });
function hintMe() {
  const g = G(); if (!g || g.turn !== 0 || S.busy || g.over || S.mode === 'rated') return;
  const L = E.legal(g); if (L[0].t !== 'play') { toast(L[0].t === 'draw' ? t('hint.draw') : t('st.pass')); return; }
  if (!S.PZ && !(S.mode === 'lesson' && window.DmLessons) && AI.rankAsync) { const h0 = g.log.length; AI.rankAsync(g, { n: 60, budget: 700 }).then(R => { if (G() === g && g.log.length === h0) showHint(g, R); }); return; }
  showHint(g, S.PZ ? S.PZ.hint(E, AI, g) : S.mode === 'lesson' && window.DmLessons ? DmLessons.hint(g) : AI.rank(g, { n: 60, budget: 700 }));
}
function showHint(g, R) {
  const m = R && R[0] && R[0].m; if (!m) return;
  if (m.t !== 'play') { toast(t('hint.drawBest')); return; }
  S.hint = m.id; S.sel = m.id; render(); toast(t('hint.best'));
}
document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || $('.overlay.show')) return;
  const k = e.key.toLowerCase(), g = G(); if (!g) return;
  if (S.sum && (k === ' ' || k === 'enter')) { e.preventDefault(); nextHand(); return; }
  if (k === 'h') hintMe();
  else if (k === 'd') { const d = drawOf(g); if (!S.busy && g.turn === 0 && d) doAct(d); }
  else if (k === 'escape' && S.sel >= 0) { S.sel = -1; render(); }
});

/* ---------------- phones: the side cards become tabs ---------------- */
function mTabs() {
  const side = $('#side'), have = new Set($$('#side [data-pt]').map(e => e.dataset.pt));
  const cur = set.mTab && have.has(set.mTab) ? set.mTab : 'coach';
  side.dataset.pt = cur;
  $$('#mTabs [data-pt]').forEach(b => { b.hidden = !have.has(b.dataset.pt); b.classList.toggle('sel', b.dataset.pt === cur); });
}
$('#mTabRec').onclick = () => window.GameRecord && GameRecord.open();
$$('#mTabs [data-pt]').forEach(b => b.onclick = () => {
  const sc = $('.stage'), pt = b.dataset.pt, sm = $('#side').dataset.pt === pt;
  if (sm) { sc.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  set.mTab = pt; save(); mTabs();
  const box = $(`#side [data-pt="${pt}"]`) || $('#side'); const top = sc.scrollTop + box.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8;
  sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
});
function fitLabels() { $$('.controls .btn span').forEach(sp => { sp.style.fontSize = ''; if (!sp.offsetParent) return; let f = parseFloat(getComputedStyle(sp).fontSize); while (sp.scrollWidth > sp.clientWidth + .5 && f > 8) { f -= .5; sp.style.fontSize = f + 'px'; } }); }
addEventListener('resize', () => requestAnimationFrame(() => { fitLabels(); if (G()) render(); }));
{ const sc = $('.stage'), upd = () => { const h = sc.clientHeight; if (h) document.documentElement.style.setProperty('--sh', h + 'px'); }; if (window.ResizeObserver) new ResizeObserver(upd).observe(sc); upd(); }
let HB = null;

/* ---------------- dialogs ---------------- */
function openOv(sel) { $$('.overlay.show').forEach(o => o.classList.remove('show')); $(sel).classList.add('show'); }
function closeOv(sel) { $(sel).classList.remove('show'); if (G()) render(); }
$$('.overlay').forEach(o => o.addEventListener('pointerdown', e => { if (e.target === o && o.id !== 'rulesOverlay' && o.id !== 'lessonOverlay') { if (o.id === 'confirmOverlay') cfDone(false); o.classList.remove('show'); } }));
let cfCb = null;
function confirmBox(msg, yes) { $('#cfMsg').textContent = msg; cfCb = yes; openOv('#confirmOverlay'); setTimeout(() => $('#cfNo').focus(), 30); }
function cfDone(ok) { closeOv('#confirmOverlay'); const f = cfCb; cfCb = null; if (ok && f) f(); }
$('#cfNo').onclick = () => cfDone(false); $('#cfYes').onclick = () => cfDone(true);
let toastT = 0;
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2400); }

/* new game: ゲーム (the four ways to play, with pictures) | ルール (mode, players, level, target) | デザイン (tiles, table) */
let NG = null, ngTab = 'game';
function openNew() { NG = { mode: 'ai', rule: set.rule, players: set.players, lvl: set.lvl, tgt: Object.assign({}, set.tgt), free: set.free ? 1 : 0 }; ngTab = 'game'; openOv('#newOverlay'); renderNew(); }
function seg(items, cur, attr) { return `<div class="seg">${items.map(([val, lab]) => `<button type="button" data-${attr}="${esc(val)}" class="${String(val) === String(cur) ? 'sel' : ''}">${esc(lab)}</button>`).join('')}</div>`; }
// a small picture of each way to play: a few tiles in a line (fives: a spinner cross)
function ruleArt(r) {
  const L = { draw: [[3, 5], [5, 5], [5, 1], [1, 6]], block: [[2, 4], [4, 4], [4, 0], [0, 3]], fives: [[6, 6], [6, 4], [6, 1], [6, 2]], partner: [[6, 6], [6, 3], [6, 0], [0, 5]] }[r];
  let s = `<svg class="mini" viewBox="-5.2 -2.4 10.4 4.8"><defs>${TL.defs(set.tiles)}</defs>`;
  const put = (a, b, cx, cy, ang) => `<g transform="translate(${cx} ${cy}) rotate(${ang}) scale(.0102) translate(-100 -48)">${TL.inner(a, b, set.tiles)}</g>`;
  if (r === 'fives') { s += put(6, 6, 0, 0, 90) + put(6, 4, 1.5, 0, 0) + put(6, 1, -1.5, 0, 180) + put(6, 2, 0, -1.5, -90) + put(6, 5, 0, 1.5, 90); }
  else { const [d] = L; s += put(...L[0], -3.05, 0, 0) + put(...L[1], -1.55, 0, 90) + put(...L[2], .05, 0, 0) + put(...L[3], 2.15, 0, 0); void d; }
  if (r === 'partner') s += `<g fill="#f0b43c" font-size=".8" font-weight="900" text-anchor="middle" font-family="sans-serif"><text x="-4.2" y="2.1">A</text><text x="4.2" y="2.1">A</text><text x="-4.2" y="-1.6" fill="#7fb8ff">B</text><text x="4.2" y="-1.6" fill="#7fb8ff">B</text></g>`;
  if (r === 'draw') s += `<g transform="translate(4.2 -1.4)">${[0, 1, 2].map(i => `<g transform="translate(${i * .18} ${i * -.18}) scale(.0062) translate(-100 -48)">${TL.inner(0, 0, set.tiles, true)}</g>`).join('')}</g>`;
  if (r === 'fives') s += `<text x="3.6" y="-1.5" fill="#ffd35c" font-size="1" font-weight="900" font-family="sans-serif">+15</text>`;
  return s + '</svg>';
}
function ngHtml(tab, mode) {
  if (tab === 'game') return `<div class="ng-games dm4">${RULES.map(r => `<button type="button" class="gcard${r === NG.rule ? ' sel' : ''}" data-g="${r}"><span class="gart">${ruleArt(r)}</span><b>${esc(t('rule.' + r))}</b><p>${esc(t('rule.' + r + '.d'))}</p></button>`).join('')}</div><a class="mtlink" href="../../atlas/#games/domino">🚂 <b>${esc(t('rule.mexican'))}</b> — ${esc(t('mt.only3d'))}</a>`;
  if (tab === 'design') return designHtml();
  const row = (lab, help, html) => `<div class="rl"><div class="rl-t"><b>${esc(lab)}</b>${help ? `<small>${esc(help)}</small>` : ''}</div>${html}</div>`;
  const R = E.RULES[NG.rule], pls = R.players, pl = pls.includes(NG.players) ? NG.players : pls[0];
  const tg = E.TARGETS[NG.rule].map(x => [x, x + ' ' + t('pts')]), tcur = NG.tgt[NG.rule + pl] || R.target[pl];
  const lvRow = mode === 'rated' ? (window.DmRated ? `<div class="rl rl-rated">${DmRated.ngHtml()}</div>` : '') :
    `<div class="rl lvrow"><div class="rl-t"><b>${esc(t('o.level'))}</b><small>${esc(t('lv.' + (NG.lvl <= 3 ? 0 : NG.lvl <= 8 ? 1 : NG.lvl <= 12 ? 2 : 3)))}</small></div><div class="lvsel"><button type="button" class="qb" data-lvd="-1">−</button><input type="range" min="1" max="20" value="${NG.lvl}" id="ngLv"><button type="button" class="qb" data-lvd="1">+</button><b id="ngLvV">Lv.${NG.lvl}</b></div></div>`;
  return `<div class="ng-mode">${seg([['ai', t('mode.ai')], ['rated', t('mode.rated')], ['online', t('mode.online')]], mode, 'md')}</div>` +
    (mode === 'online' ? `<div class="soon"><b>${esc(t('online.soon'))}</b><p>${esc(t('online.soon.d'))}</p></div>` :
    `<div class="rl-list two"><div>${lvRow}${mode === 'rated' ? '' : row(t('o.players'), NG.rule === 'partner' ? t('rule.partner.d') : t('o.players.h'), seg(pls.map(n => [n, n === 4 && E.RULES[NG.rule].teams4 ? t('pl.pairs') : t('pl.n', { n })]), pl, 'np'))}</div><div>${mode === 'rated' ? row(t('mode.rated'), t('rated.rule'), '') : row(t('o.target'), t('o.target.h'), seg(tg, tcur, 'tg')) + (NG.rule === 'draw' ? row(t('o.free'), t('o.free.h'), seg([[0, t('o.free.0')], [1, t('o.free.1')]], NG.free ? 1 : 0, 'fr')) : '')}</div></div>`);
}
const TABMIN = {};
function tabMin(id, body, variants) { const key = LANG + '|' + innerWidth + 'x' + innerHeight; body.style.minHeight = ''; body.style.maxHeight = ''; if (TABMIN[id] && TABMIN[id].key === key) return TABMIN[id].h; if (!body.offsetParent) return 0; let mx = 0; for (const [tb, html] of variants) { body.dataset.tab = tb; body.innerHTML = html(); mx = Math.max(mx, body.scrollHeight); } if (mx > 40) TABMIN[id] = { key, h: mx }; return mx; }
function applyMin(body, mn) { if (!mn) return; const md = body.closest('.modal'), chrome = md.offsetHeight - body.offsetHeight, avail = Math.max(200, innerHeight - 24 - chrome); body.style.minHeight = Math.min(mn, avail) + 'px'; body.style.maxHeight = avail + 'px'; }
function renderNew() {
  $('#ngTabs').innerHTML = ['game', 'rules', 'design'].map(k => `<button type="button" class="${k === ngTab ? 'sel' : ''}" data-tab="${k}">${esc(t('tab.' + k))}${k === 'rules' ? `<small>${esc(t('rule.' + NG.rule))}</small>` : ''}</button>`).join('');
  const body = $('#ngBody');
  const mn = innerWidth <= 760 ? 0 : tabMin('ng', body, [['game', () => ngHtml('game')], ['rules', () => ngHtml('rules', 'ai')], ['rules', () => ngHtml('rules', 'rated')], ['design', () => ngHtml('design')]]);
  body.innerHTML = ngHtml(ngTab, NG.mode); body.dataset.tab = ngTab; if (innerWidth > 760) applyMin(body, mn);
  $('#btnStart').disabled = NG.mode === 'online';
  $$('#ngTabs [data-tab]').forEach(b => b.onclick = () => { ngTab = b.dataset.tab; renderNew(); });
  $$('#ngBody [data-g]').forEach(b => { b.onclick = () => { NG.rule = b.dataset.g; const pl = E.RULES[NG.rule].players; if (!pl.includes(NG.players)) NG.players = pl[0]; renderNew(); }; b.ondblclick = () => $('#btnStart').click(); });
  $$('#ngBody [data-md]').forEach(b => b.onclick = () => { NG.mode = b.dataset.md; renderNew(); });
  $$('#ngBody [data-np]').forEach(b => b.onclick = () => { NG.players = +b.dataset.np; renderNew(); });
  $$('#ngBody [data-fr]').forEach(b => b.onclick = () => { NG.free = +b.dataset.fr; renderNew(); });
  $$('#ngBody [data-tg]').forEach(b => b.onclick = () => { const pl = E.RULES[NG.rule].players.includes(NG.players) ? NG.players : E.RULES[NG.rule].players[0]; NG.tgt[NG.rule + pl] = +b.dataset.tg; renderNew(); });
  const lv = $('#ngLv'); if (lv) lv.oninput = () => { NG.lvl = +lv.value; $('#ngLvV').textContent = 'Lv.' + NG.lvl; };
  $$('#ngBody [data-lvd]').forEach(b => b.onclick = () => { NG.lvl = Math.max(1, Math.min(20, NG.lvl + +b.dataset.lvd)); renderNew(); });
  if (ngTab === 'design') wireDesign(body);
  if (window.DmRated && NG.mode === 'rated') DmRated.wire();
}
$('#btnNewClose').onclick = () => closeOv('#newOverlay');
$('#btnStart').onclick = () => {
  if (NG.mode === 'online') return;
  const pl = E.RULES[NG.rule].players.includes(NG.players) ? NG.players : E.RULES[NG.rule].players[0];
  Object.assign(set, { rule: NG.rule, players: pl, lvl: NG.lvl, tgt: NG.tgt, free: NG.free ? 1 : 0 }); save();
  closeOv('#newOverlay');
  const go = () => { if (NG.mode === 'rated' && window.DmRated) DmRated.start(); else newGame({ rule: NG.rule, players: pl, lvl: NG.lvl }); };
  if (S.M && !S.over && G() && (G().log.length > 2 || S.M.hand > 1) && S.mode !== 'puzzle' && S.mode !== 'lesson') confirmBox(t('ng.abandonQ'), go); else go();
};
/* design: the tile set and the table (pictures; applied at once) */
const MATS = ['cafe', 'felt', 'walnut', 'leather', 'talavera', 'slate'];
function designHtml() {
  const tile = (attr, k, cur, pv, lab) => `<button type="button" class="tile${cur === k ? ' sel' : ''}" data-${attr}="${k}"><span class="pv">${pv}</span><small>${esc(lab)}</small></button>`;
  const sets = TL.LIST.map(k => tile('tset', k, set.tiles, `<span style="display:flex;gap:4px">${TL.svg(6, 6, { set: k, w: 58, v: true })}${TL.svg(3, 5, { set: k, w: 58, v: true })}</span>`, t('tset.' + k))).join('');
  const mats = MATS.map(k => tile('mat', k, set.mat, `<span class="mat-pv dm-felt" data-matpv="${k}"></span>`, t('mat.' + k))).join('');
  return `<div class="dz"><div class="dz-l"><div class="sec"><span class="lab">${esc(t('new.tiles'))}</span><div class="tiles dmsets">${sets}</div></div></div><div class="dz-r"><div class="sec"><span class="lab">${esc(t('new.mat'))}</span><div class="tiles dmmats">${mats}</div></div></div></div>`;
}
function wireDesign(root) {
  root.querySelectorAll('[data-matpv]').forEach(el => { const k = el.dataset.matpv, d = document.documentElement.dataset.mat; document.documentElement.dataset.mat = k; el.style.background = getComputedStyle(document.querySelector('.board-wrap > .dm-felt')).background; document.documentElement.dataset.mat = d; });
  const re = () => { root.innerHTML = designHtml(); wireDesign(root); if (G()) render(); };
  root.querySelectorAll('[data-tset]').forEach(b => b.onclick = () => { set.tiles = b.dataset.tset; applyLook(); save(); re(); });
  root.querySelectorAll('[data-mat]').forEach(b => b.onclick = () => { set.mat = b.dataset.mat; applyLook(); save(); re(); });
}
/* settings (the gear) */
let setTab = 'play';
function openSettings() {
  const sw = (k, lab, help) => `<div class="rl"><div class="rl-t"><b>${esc(lab)}</b>${help ? `<small>${esc(help)}</small>` : ''}</div><label class="tgl"><input type="checkbox" data-k="${k}"${set[k] ? ' checked' : ''}><i></i></label></div>`;
  $('#setTabs').innerHTML = ['play', 'design'].map(k => `<button type="button" class="${k === setTab ? 'sel' : ''}" data-st="${k}">${esc(t('tab.' + k))}</button>`).join('');
  const html = tab => tab === 'play' ? `<div class="set-cols"><div class="rl-list">${sw('coach', t('set.coach'), t('set.coach.h'))}${sw('autoDraw', t('set.autoDraw'), t('set.autoDraw.h'))}</div><div class="rl-list">${sw('anim', t('set.anim'), t('set.anim.h'))}${sw('sound', t('set.sound'), '')}<div class="rl"><div class="rl-t"><b>${esc(t('set.speed'))}</b></div>${seg([['slow', t('sp.slow')], ['normal', t('sp.normal')], ['fast', t('sp.fast')]], set.speed, 'sp')}</div></div></div>` : designHtml();
  openOv('#setOverlay');
  const body = $('#setBody'), mn = tabMin('set', body, [['play', () => html('play')], ['design', () => html('design')]]);
  body.innerHTML = html(setTab); body.dataset.tab = setTab; applyMin(body, mn);
  $$('#setTabs [data-st]').forEach(b => b.onclick = () => { setTab = b.dataset.st; openSettings(); });
  $$('#setBody [data-k]').forEach(c => c.onchange = () => { set[c.dataset.k] = c.checked ? 1 : 0; if (c.dataset.k === 'sound') { set.sound = c.checked; try { localStorage.setItem('atlas-sfx', c.checked ? '1' : '0'); } catch (e) {} } save(); render(); });
  $$('#setBody [data-sp]').forEach(b => b.onclick = () => { set.speed = b.dataset.sp; save(); openSettings(); });
  if (setTab === 'design') wireDesign($('#setBody'));
}
$('#btnSetClose').onclick = () => closeOv('#setOverlay');

/* ---------------- puzzles (詰めドミノ) ---------------- */
function startPuzzle(id) {
  unsched(); if (S.mode === 'ai' || S.mode === 'rated') persistKeep();
  const PZ = PZL.get(id); if (!PZ) return;
  S.PZ = PZ; S.mode = 'puzzle'; S.over = false; S.recorded = true; S.log = []; S.snap = null;
  const P = PZ.P; S.M = E.newMatch({ rule: P.r, players: P.n, target: 999 }); S.M.hand = 1; S.lvl = 20;
  deal(); toast(PZ.goalText(LANG));
}
function finishPuzzle() {
  const g = G(), r = S.PZ.result(g); S.over = true; render();
  sfx(r.win ? 'ok' : 'ng');
  const next = r.next ? `<button class="mbtn go" id="pzNext">${esc(r.next.label)}</button>` : '';
  $('#resBody').innerHTML = `<div class="res-h ${r.win ? 'win' : 'lose'}"><b>${esc(r.title)}</b><small>${esc(r.score)}</small></div><p class="cf-msg">${esc(r.goal)}</p>${next ? `<div class="modal-actions">${next}</div>` : ''}`;
  $('#resOverlay').classList.add('show');
  const nx = $('#pzNext'); if (nx) nx.onclick = () => { $('#resOverlay').classList.remove('show'); startPuzzle(PZL.nextOf(S.PZ.id)); };
  $('#resAgain').textContent = PZL.tx(LANG, 'again'); $('#resAgain').onclick = () => { $('#resOverlay').classList.remove('show'); $('#resAgain').textContent = t('btn.again'); $('#resAgain').onclick = againDefault; startPuzzle(S.PZ.id); };
}
const againDefault = $('#resAgain').onclick;
let kept = null;
function persistKeep() { if (S.M && !S.over) kept = { M: S.M, mode: S.mode, lvl: S.lvl, log: S.log }; }
function backToGame() { unsched(); S.PZ = null; if (kept) { Object.assign(S, { M: kept.M, mode: kept.mode, lvl: kept.lvl, log: kept.log, over: false }); kept = null; render(); sched(loop, 300); } else if (!resume()) newGame(); }

/* ---------------- buttons ---------------- */
$('#btnNew').onclick = openNew;
$('#btnSettings').onclick = openSettings;
$('#btnHint').onclick = hintMe;
$('#btnUndo').onclick = () => {
  if (S.mode !== 'ai' || !S.snap || S.busy && G().turn === 0) { toast(t('undo.no')); return; }
  unsched(); S.M = S.snap.M; S.log = S.snap.log; S.snap = null; S.over = false; hideSum(); persist(); render(); sched(loop, 200);
};
$('#btnResign').onclick = () => {
  if (!S.M || S.over || S.mode === 'puzzle' || S.mode === 'lesson') return;
  const go = () => { unsched(); finishMatch(true); };
  if (window.Resign) Resign.confirm({ lang: LANG }).then(ok => { if (ok) go(); }); else confirmBox(t('resignQ'), go);
};
$('#btnPuzzle').onclick = () => PZL.sheet(LANG, id => startPuzzle(id));
$('#btnLesson').onclick = () => window.DmLessons && DmLessons.open();
$('#btnRules').onclick = () => window.DmRules && DmRules.open();
$('#langSel').onchange = () => { LANG = $('#langSel').value; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} applyI18n(); render(); if (window.GameRecord) GameRecord.relabel(); };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-csw]'); if (!b || !G()) return; e.preventDefault(); set.coach = set.coach ? 0 : 1; save(); S.coach = null; render(); coachSoon(); toast(t('side.coach') + ' ' + (set.coach ? 'ON' : 'OFF')); });

/* ---------------- start ---------------- */
applyI18n();
if (window.GameRecord) GameRecord.init({ game: 'domino', lang: () => LANG, menu: '.controls', sides: () => [t('you'), 'AI'] });
HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
if (HB) HB.onChange(() => setTimeout(() => { if (G()) render(); }, 0));
if (window.RulesOffer) RulesOffer.init({ game: 'domino', lang: () => LANG, open: () => window.DmRules && DmRules.open(), watch: '#rulesOverlay' });
function resume() {
  const c = D.cur; if (!c || !c.M || !c.M.G) return false;
  S.M = c.M; S.mode = c.mode || 'ai'; S.lvl = c.lvl || set.lvl; S.log = c.log || []; S.rt = c.rt || null; S.over = !!c.M.over; S.recorded = S.over;
  if (S.M.G.over && !S.M.over) { render(); showSum(S.M.G.res || {}); return true; }
  render(); if (!S.over) sched(loop, 400); return true;
}
// a deep link from the Atlas: ?mode=puzzle&sub=…, ?mode=lesson, ?mode=rated, ?lv=
const QS = new URLSearchParams(location.search);
if (!resume()) newGame({ lvl: +QS.get('lv') || set.lvl });
setTimeout(() => { const md = QS.get('mode'); if (md === 'puzzle') startPuzzle(QS.get('sub') === 'list' ? null : PZL.dailyId()); else if (md === 'lesson' && window.DmLessons) DmLessons.open(); else if (md === 'rated' && window.DmRated) DmRated.start(); else if (QS.get('rules') && window.DmRules) DmRules.open(); }, 50);

window.DmApp = { get S() { return S; }, get G() { return G(); }, get M() { return S.M; }, get LANG() { return LANG; }, t, esc, sfx, openOv, closeOv, toast, confirmBox, set, D, save, render, nameOf, teamName, newGame, deal, loop, doAct, sched, unsched, persist, startPuzzle, backToGame, persistKeep, record,
  setMode(m) { S.mode = m; }, setLvl(l) { S.lvl = l; }, showTab(pt) { set.mTab = pt; mTabs(); } };
})();
