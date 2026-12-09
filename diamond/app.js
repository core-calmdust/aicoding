/* ダイヤモンドゲーム — the 2D game page (diamond/). Engine: engine.js (rules, AI) in a Worker (worker.js).
   Modes: AI (you + 1–5 AIs), みんなで対戦 (every seat on this device), レート戦 (2 players, standard rules, an AI near your
   rating). Rules: std / jp / p15 / super (engine RULES). Puzzles: puzzles.json through shared/pzbook.js.
   The board turns so that your point is at the bottom; marbles hop along their path in arcs, with a click on each landing. */
(function () {
'use strict';
const E = window.DiamondEngine, B = window.DiaBoard, I = window.DIA_I18N, LANGS = window.DIA_LANGS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'aicoding-diamond', PZS = 'aicoding-diamond-puzzles', PZ_LAST = 'aicoding-diamond-pz-last', PZ_TAB = 'aicoding-diamond-pz-tab', RT_STORE = 'aicoding-diamond-rated';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let saved = {}; try { saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
const settings = Object.assign({ rule: 'std', n: 2, mode: 'ai', lv: 4, color: 0, spoil: 'fill', cap: E.DEF_CAP, lock: 0, bd: 'walnut', pc: 'glass', sound: true }, saved.settings || {});
let LANG = (() => { const q = new URLSearchParams(location.search).get('lang'); let s = q || settings.lang || localStorage.getItem('aicoding-lang') || (navigator.language || 'ja'); if (LANGS.includes(s)) return s; s = String(s).toLowerCase(); if (/^zh-(tw|hk|hant)/.test(s)) return 'zh-TW'; s = s.slice(0, 2); return LANGS.includes(s) ? s : 'en'; })();
function t(k, v) { const o = I[k]; let s = o ? (o[LANG] || o.en || o.ja) : k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : ''); return s; }
const LV_TIER = { ja: ['入門', '初級', '中級', '上級', '最上級'], en: ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Expert'], zh: ['入门', '初级', '中级', '高级', '专家'], ko: ['입문', '초급', '중급', '상급', '전문가'], es: ['Iniciación', 'Principiante', 'Intermedio', 'Avanzado', 'Experto'], fr: ['Initiation', 'Débutant', 'Intermédiaire', 'Avancé', 'Expert'], pt: ['Iniciação', 'Iniciante', 'Intermediário', 'Avançado', 'Especialista'], de: ['Einstieg', 'Anfänger', 'Mittelstufe', 'Fortgeschritten', 'Experte'], hi: ['परिचय', 'शुरुआती', 'मध्यम', 'उन्नत', 'विशेषज्ञ'], ar: ['تمهيدي', 'مبتدئ', 'متوسط', 'متقدم', 'خبير'], ru: ['Начальный', 'Новичок', 'Средний', 'Продвинутый', 'Эксперт'], 'zh-TW': ['入門', '初級', '中級', '高級', '最高級'], id: ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'], tr: ['Başlangıç', 'Acemi', 'Orta', 'İleri', 'Uzman'] };
const lvName = n => 'Lv.' + n + ' ' + (LV_TIER[LANG] || LV_TIER.en)[Math.min(4, Math.floor((n - 1) * 5 / E.LV_MAX))];
// rated: the AI's rating per level (measured ladder, claude/diamond-spec.md); K 32; start 1000
const RT_LV = [0, 520, 610, 700, 780, 860, 930, 1000, 1070, 1140, 1210, 1280, 1350, 1420, 1490, 1560, 1630, 1700, 1770, 1840, 1910];
// the record is shared with the portal's 3D rated game (atlas/app.js RTG.diamond): { r, n, w, l, d, hist: [{ t, lv, or, s, d, r }], f: 2 }
function rtLoad() { let o = null; try { o = JSON.parse(localStorage.getItem(RT_STORE) || 'null'); } catch (e) {} if (!o || typeof o.r !== 'number') o = { r: 1000, n: 0, w: 0, l: 0, d: 0, hist: [] }; if (!Array.isArray(o.hist)) o.hist = []; o.f = 2; return o; }
function rtSave(o) { try { localStorage.setItem(RT_STORE, JSON.stringify(o)); } catch (e) {} }
const rtLevel = r => { const u = Math.random(), v = Math.random(), off = u < .1 ? 150 + v * 150 : u < .2 ? -(150 + v * 150) : (v * 2 - 1) * 100, tg = r + off; let best = 1, bd = 1e9; for (let lv = 1; lv <= E.LV_MAX; lv++) { const d = Math.abs(RT_LV[lv] - tg); if (d < bd) { bd = d; best = lv; } } return best; };   // (the portal's rtPickG: mostly within ±100)

/* ---------------------------------------------------------------- sound */
let AC = null; const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } };
function tone(f0, f1, dur, vol, type, d = 0) { if (!settings.sound) return; const C = ac(); if (!C) return; const t0 = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(C.destination); o.start(t0); o.stop(t0 + dur + .02); }
function clink(d = 0, p = 1) { tone(2400 * p, 1900 * p, .05, .06, 'sine', d); tone(3600 * p, 0, .03, .025, 'triangle', d); tone(260, 120, .07, .08, 'sine', d); }
const SND = { pick: () => tone(1500, 1800, .05, .035, 'triangle'), step: () => clink(0, .9), hop: k => clink(0, 1 + k * .06), land: () => { clink(0, .85); tone(180, 80, .12, .14); }, win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0, .32, .08, 'triangle', i * .11)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0, .36, .07, 'sine', i * .16)), soft: () => tone(440, 330, .2, .05) };

/* ---------------------------------------------------------------- game state */
let lsMk = null, LSN = null; let G = null, puzzle = null, busy = false, sel = -1, hintMark = null, worker = null, wid = 0; const wcb = {};
function W() { if (worker) return worker; try { worker = new Worker('worker.js?v=4'); worker.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data); }; } catch (e) { worker = null; } return worker; }
function ask(q) { return new Promise(res => { const w = W(); if (!w) { const s = E.fromJSON(q.s); if (q.cmd === 'solve') { const r = E.solveExact(s, q.si || 0, q.t, q.max || 10); res({ n: r.n, line: r.line }); } else { const r = E.think(s, q.lv, q.ms ? { ms: q.ms } : {}); res({ m: r && r.m }); } return; } const id = ++wid; wcb[id] = res; w.postMessage(Object.assign({ id }, q)); }); }
const seatName = si => G && G.human && G.human[si] && G.mode !== 'pvp' ? t('you') : t('c.' + G.s.pts[si]);
const seatCol = si => B.COL[G.s.pts[si]];
function save() {
  settings.lang = LANG;
  const o = { settings }; if (G && !puzzle) o.game = { s: E.toJSON(G.s), hist: G.hist.map(m => ({ f: m.f, t: m.t, path: m.path, j: m.j, sw: m.sw })), mode: G.mode, lv: G.lv, human: G.human, me: G.me, over: G.over, rated: G.rated || null, s0: G.s0 };
  try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {}
}
function newGame(opt = {}) {
  const mode = opt.mode || settings.mode, rated = mode === 'rated';
  const rule = rated ? 'std' : settings.rule, R = E.RULES[rule]; let n = rated ? 2 : settings.n; if (R.players.indexOf(n) < 0) n = R.players[0];
  const house = rated ? null : { spoil: settings.spoil, cap: settings.cap, lock: settings.lock };
  const s = E.newGame(rule, n, house);
  let me = 0; if (mode === 'ai') { const k = s.pts.indexOf(settings.color); me = k >= 0 ? k : 0; } else if (rated) me = Math.random() < .5 ? 0 : 1;
  const human = s.pts.map((_, i) => mode === 'pvp' || i === me);
  let lv = settings.lv; if (rated) lv = rtLevel(rtLoad().r);
  G = { s, s0: E.toJSON(s), hist: [], mode, lv, human, me, over: false, rated: rated ? { lv } : null };
  document.body.classList.toggle('rated', rated);
  sel = -1; hintMark = null; build(); update(); save(); kick();
}
function replay() { const s = E.fromJSON(G.s0); G.hist.forEach(m => E.apply(s, m)); G.s = s; }

/* ---------------------------------------------------------------- the board (SVG) */
let SV = null, ID = '', ROT = 0, pcEl = {};
const rotP = (x, y) => { const a = ROT * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const P = i => rotP(B.X(i), B.Y(i));
function viewSeat() { if (puzzle) return 0; if (G.mode === 'pvp') return 0; return G.me; }
function build() {
  const look = settings.bd, pts = G.s.pts; ROT = -60 * pts[viewSeat()]; ID = B.newId();
  let h = `<svg viewBox="${B.VB.join(' ')}" xmlns="http://www.w3.org/2000/svg"><defs>${B.defs(ID, look)}</defs><g transform="rotate(${ROT})">${B.base(ID, look, { used: puzzle ? [3] : pts })}</g><g id="gMarks"></g><g id="gPcs"></g><g id="gTop"></g></svg>`;
  $('#board').innerHTML = h; SV = $('#board svg');
  // the holes are drawn rotated inside the group; their data-i stays the engine index
  const gp = SV.querySelector('#gPcs'); pcEl = {}; let s = '';
  for (let i = 0; i < E.N; i++) { const v = G.s.b[i]; if (!v) continue; s += pieceHTML(i, v); }
  gp.innerHTML = s; gp.querySelectorAll('.pc').forEach(el => pcEl[+el.dataset.i] = el);
  marks();
}
function pieceHTML(i, v) {
  const se = E.seatOf(v), k = puzzle ? (se === 0 ? 0 : -1) : G.s.pts[se], [x, y] = P(i);
  return `<g class="pc" data-i="${i}" data-s="${se}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="ring" r="${B.U * .5}"/>${B.marble(ID, k, E.isKing(v), settings.pc)}</g>`;
}
function marks() {
  if (!SV) return; const g = SV.querySelector('#gMarks'), top = SV.querySelector('#gTop'); let s = '', s2 = '';
  const last = G.hist[G.hist.length - 1];
  if (last && !puzzle) { const pts = last.path.map(P); s += `<polyline class="lastp" points="${pts.map(p => p.join(',')).join(' ')}"/>`; const [x, y] = P(last.f); s += `<circle class="lastp" cx="${x}" cy="${y}" r="${B.U * .36}"/>`; }
  if (puzzle && puzzle.P.t.length === 1) { const [x, y] = P(puzzle.P.t[0]); s += `<circle class="tgt" cx="${x}" cy="${y}" r="${B.U * .46}"/>`; s2 += B.starMark(x, y); }
  const ms = myMoves();
  Object.values(pcEl).forEach(el => { el.classList.remove('sel', 'can', 'mine', 'hintp'); });
  if (canAct()) { const fs = new Set(ms.map(m => m.f)); fs.forEach(f => { const el = pcEl[f]; if (el) el.classList.add('can', 'mine'); }); }
  if (sel >= 0 && pcEl[sel]) { pcEl[sel].classList.add('sel'); ms.filter(m => m.f === sel).forEach(m => { const [x, y] = P(m.t); s += `<g class="dst" data-t="${m.t}"><circle cx="${x}" cy="${y}" r="${B.U * .3}"/></g>`; }); }
  if (hintMark) { if (pcEl[hintMark.f]) pcEl[hintMark.f].classList.add('hintp'); if (hintMark.t >= 0) { const [x, y] = P(hintMark.t); s += `<circle class="hinth" cx="${x}" cy="${y}" r="${B.U * .42}"/>`; } }
  if (lsMk) {   // a lesson: the right move green, yours red, the hint's rings
    const pl = (path, c) => { const q = path.map(P); return `<polyline class="ls-path ${c}" points="${q.map(p => p.join(',')).join(' ')}"/><circle class="ls-end ${c}" cx="${q[q.length - 1][0]}" cy="${q[q.length - 1][1]}" r="${B.U * .44}"/><circle class="ls-from ${c}" cx="${q[0][0]}" cy="${q[0][1]}" r="${B.U * .2}"/>`; };
    if (lsMk.ok) s2 += pl(lsMk.ok, 'ok'); if (lsMk.ng) s2 += pl(lsMk.ng, 'ng');
    (lsMk.rings || []).forEach(i => { const [x, y] = P(i); s += `<circle class="ls-ring" cx="${x}" cy="${y}" r="${B.U * .5}"/>`; });
  }
  g.innerHTML = s; top.innerHTML = s2;
}
function myMoves() { if (!G || G.over || busy || !G.human[G.s.turn]) return []; return E.moves(G.s); }
const canAct = () => G && !G.over && !busy && G.human[G.s.turn];
function holeAt(e) {
  const pt = SV.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(SV.getScreenCTM().inverse());
  let best = -1, bd = 1e9; for (let i = 0; i < E.N; i++) { const [x, y] = P(i), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = i; } }
  return bd < B.U * .62 ? best : -1;
}
function onTap(e) {
  if (!SV || !canAct()) return; const i = holeAt(e); if (i < 0) return;
  const ms = myMoves(), v = G.s.b[i];
  if (sel >= 0) { const m = ms.find(x => x.f === sel && x.t === i); if (m) { sel = -1; userMove(m); return; } }
  if (v && E.seatOf(v) === G.s.turn && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; SND.pick(); marks(); say(sel >= 0 ? t('msg.dest') : ''); return; }
  if (sel >= 0) { sel = -1; marks(); }
}

/* ---------------------------------------------------------------- moving: arcs along the path */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function anim(dur, f) { return new Promise(res => { const t0 = performance.now(); (function s(n) { const k = Math.min(1, (n - t0) / dur); f(k); if (k < 1) requestAnimationFrame(s); else res(); })(t0); }); }
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
async function animMove(m) {
  const el = pcEl[m.f]; if (!el) return; delete pcEl[m.f]; pcEl[m.t] = el; el.dataset.i = m.t;
  SV.querySelector('#gPcs').appendChild(el);   // on top while it flies
  if (m.sw) { const other = pcEl[m.f] || [...SV.querySelectorAll('.pc')].find(x => +x.dataset.i === m.t && x !== el); }
  const segs = m.path.length - 1;
  for (let k = 0; k < segs; k++) {
    const [x0, y0] = P(m.path[k]), [x1, y1] = P(m.path[k + 1]), d = Math.hypot(x1 - x0, y1 - y0) / B.U, hop = m.j;
    const dur = hop ? 200 + d * 45 : 170, H = hop ? B.U * (.5 + d * .22) : 0;
    await anim(dur, q => { const e = ease(q), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, z = Math.sin(Math.PI * q) * H, sc = 1 + z / B.U * .22; el.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - z).toFixed(1)}) scale(${sc.toFixed(3)})`); });
    if (hop && k < segs - 1) SND.hop(k);
  }
  const [x, y] = P(m.t); el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  if (m.j) SND.land(); else SND.step();
  await anim(140, q => { const s = 1 + Math.sin(q * Math.PI) * .06; el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)} ${(2 - s).toFixed(3)})`); });
  el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
}
async function doMove(m) {
  busy = true; hintMark = null; marks();
  const sw = m.sw ? G.s.b[m.t] : 0;
  await animMove(m);
  E.apply(G.s, m); G.hist.push(m);
  if (sw) build();   // a swap: the other marble jumps to the hole we left
  busy = false;
}
async function userMove(m) {
  if (puzzle) return puzzleMove(m);
  await doMove(m); afterMove();
}
function afterMove() {
  update(); save();
  if (G.s.done) { G.over = true; update(); save(); finish(); return; }
  kick();
}
async function kick() {
  if (!G || G.over || puzzle || G.human[G.s.turn]) { update(); return; }
  const tok = G; busy = true; update();
  const t0 = Date.now(); const r = await ask({ cmd: 'think', s: E.toJSON(G.s), lv: G.lv });
  const wait = 420 - (Date.now() - t0); if (wait > 0) await sleep(wait);
  if (G !== tok || G.over) { busy = false; return; }
  busy = false;
  if (!r.m) { G.s.turn = (G.s.turn + 1) % G.s.n; kick(); return; }
  const m = E.moves(G.s).find(x => x.f === r.m.f && x.t === r.m.t) || r.m;
  await doMove(m); afterMove();
}

/* ---------------------------------------------------------------- side panel */
function say(h) { $('#stMsg').innerHTML = h || ''; }
function update() {
  if (!G) return;
  const s = G.s, rk = s.done ? E.ranking(s) : null;
  $('#plCard').classList.toggle('many', s.n > 2);
  $('#plCard').innerHTML = s.pts.map((k, si) => {
    const human = G.human[si], name = puzzle ? t('you') : G.mode === 'pvp' ? t('c.' + k) : human ? t('you') : 'AI', sub = puzzle ? '' : G.mode === 'pvp' ? '' : human ? t('c.' + k) : lvName(G.lv);
    const r = rk ? `<span class="rk">${esc(t('res.rank', { i: rk.indexOf(si) + 1 }))}</span>` : `<span class="lf" title="${esc(t('left.t'))}">${esc(s.n > 2 ? String(E.left(s, si)) : t('left', { n: E.left(s, si) }))}</span>`;
    return `<div class="pl-row${!s.done && s.turn === si ? ' on' : ''}"><i class="dk" style="background:${puzzle && si ? '#8b9099' : B.COL[k]}"></i><span class="nm">${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${puzzle ? '' : r}<i class="tm"></i></div>`;
  }).slice(0, puzzle ? 1 : 6).join('');
  $('#stRule').textContent = t('rule.' + s.rule) + (s.rule === 'std' || s.rule === 'super' ? ' · ' + t('ng.pl', { n: s.n }) : '');
  $('#stMoves').textContent = t('moves', { n: G.hist.length + 1 });
  if (!puzzle) {
    if (s.done) say('');
    else if (busy && !G.human[s.turn]) say(`<span style="color:${seatCol(s.turn)}">●</span> ${esc(t('think'))}`);
    else if (G.human[s.turn]) say(`<span style="color:${seatCol(s.turn)}">●</span> ${esc(t('turn', { p: seatName(s.turn) }))} · ${esc(sel >= 0 ? t('msg.dest') : t('msg.pick'))}`);
  }
  if (G.rated) { const o = rtLoad(); $('#rtCard').innerHTML = `${esc(t('mode.rated'))} · <b>${o.r}</b> <span>vs ${esc(lvName(G.lv))}</span>`; }
  const ai = G.mode !== 'pvp';
  $('#btnUndo').disabled = !!puzzle || !!G.rated || busy || !G.hist.length || (ai && !G.hist.some((_, i) => humanAt(i)));
  $('#btnHint').disabled = !puzzle && (G.rated || G.over || busy || !G.human[s.turn]);
  if (puzzle) $('#btnHint').disabled = busy || puzzle.solved;
  $('#btnResign').disabled = !!puzzle || G.over || busy && G.mode === 'pvp' || !G.hist.length && !G.rated;
  marks();
}
function humanAt(i) { const s = E.fromJSON(G.s0); return G.human[(s.turn + i) % s.n]; }

/* ---------------------------------------------------------------- undo / hint / resign */
function undo() {
  if (!G || busy || puzzle || G.rated || !G.hist.length) return;
  if (G.mode === 'pvp') G.hist.pop();
  else { // back to the start of my last turn
    let k = G.hist.length - 1; while (k >= 0 && !humanAt(k)) k--; if (k < 0) return; G.hist.length = k;
  }
  G.over = false; replay(); sel = -1; hintMark = null; build(); update(); save(); kick();
}
async function hint() {
  if (puzzle && puzzle.ls) return lsHint();
  if (puzzle) return puzzleHint();
  if (!canAct() || G.rated) return; busy = true; update();
  const r = await ask({ cmd: 'think', s: E.toJSON(G.s), lv: 18, ms: 900 }); busy = false;
  if (r.m) { hintMark = { f: r.m.f, t: r.m.t }; toast(t('msg.hint'), 2600); } update();
}
function resign() {
  if (!G || G.over || puzzle) return;
  const go = () => { G.over = true; const si = G.mode === 'pvp' ? G.s.turn : G.me; G.resigned = si; G.s.done = { win: G.s.n === 2 ? 1 - si : -1, why: 'resign', lost: si }; save(); finish(); update(); };
  if (window.Resign) Resign.confirm({ lang: LANG }).then(ok => { if (ok) go(); }); else go();
}

/* ---------------------------------------------------------------- end of the game */
function finish() {
  const s = G.s, d = s.done, rk = d.why === 'resign' ? E.ranking(s).filter(x => x !== d.lost).concat([d.lost]) : E.ranking(s);
  if (d.why === 'resign' && s.n === 2) { rk.length = 0; rk.push(1 - d.lost, d.lost); }
  const winner = d.draw ? -1 : rk[0], meWon = G.mode !== 'pvp' && winner === G.me, meLost = G.mode !== 'pvp' && !meWon && !d.draw;
  const title = G.mode === 'pvp' ? (d.draw ? t('res.draw') : t('res.winner', { p: t('c.' + s.pts[winner]) })) : d.draw ? t('res.draw') : meWon ? t('res.win') : t('res.lose');
  $('#resBadge').textContent = d.draw ? '🤝' : meLost ? '…' : '🏆';
  $('#resTitle').textContent = title;
  $('#resSub').textContent = t('why.' + (d.why || 'goal'));
  $('#resRanks').innerHTML = s.n > 2 || G.mode === 'pvp' ? rk.map((si, i) => `<div class="${si === G.me && G.mode !== 'pvp' ? 'me' : ''}"><b>${esc(t('res.rank', { i: i + 1 }))}</b><i style="background:${B.COL[s.pts[si]]}"></i>${esc(seatName(si))}</div>`).join('') : '';
  // rating
  let rtTx = '';
  if (G.rated) { const o = rtLoad(), old = o.r, ea = 1 / (1 + Math.pow(10, (RT_LV[G.lv] - o.r) / 400)), sc = d.draw ? .5 : meWon ? 1 : 0, K = o.n < 10 ? 48 : 24, dl = Math.round(K * (sc - ea)); o.r = Math.max(0, old + dl); o.n++; if (sc === 1) o.w++; else if (sc === 0) o.l++; else o.d = (o.d || 0) + 1; o.hist.push({ t: Date.now(), lv: G.lv, or: RT_LV[G.lv], s: sc, d: o.r - old, r: o.r, via: '2d' }); if (o.hist.length > 100) o.hist = o.hist.slice(-100); rtSave(o); rtTx = ` ${t('rt.rate', { r: o.r })} (${dl >= 0 ? '+' : ''}${dl})`; $('#resSub').textContent += ' ·' + rtTx; }
  if (G.mode !== 'pvp' && window.GameRecord) try { GameRecord.add({ mode: G.rated ? 'rated' : 'ai', res: d.draw ? 'd' : meWon ? 'w' : 'l', side: G.me, opp: 'AI ' + lvName(G.lv), key: (G.rated ? 'rated:' : 'ai:') + G.lv, n: G.hist.length, why: t('why.' + (d.why || 'goal')), variant: s.rule + s.n }); } catch (e) {}
  if (meLost) { SND.lose(); $('#frame').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 320 }); }
  else { SND.win(); confetti(); }
  setTimeout(() => { if (G && G.over && !puzzle) show('#resultOverlay'); }, 900);
}
function confetti() { const c = $('#confetti'); let h = ''; for (let i = 0; i < 46; i++) h += `<i style="left:${Math.random() * 100}%;background:${B.COL[i % 6]};animation-delay:${(Math.random() * .5).toFixed(2)}s;animation-duration:${(1.2 + Math.random()).toFixed(2)}s"></i>`; c.innerHTML = h; setTimeout(() => c.innerHTML = '', 2600); }

/* ---------------------------------------------------------------- new-game dialog */
let draft = null; let uid = 0;
function ruleArt(rule) {
  const s = E.newGame(rule, E.RULES[rule].players[0]); return B.svg(s, { look: settings.bd, mini: true, pc: settings.pc });
}
function openNew() { draft = Object.assign({}, settings); renderNew(); show('#newOverlay'); }
function renderNew() {
  const d = draft, R = E.RULES[d.rule], rated = d.mode === 'rated';
  $('#ngRules').innerHTML = E.RULE_ORDER.map(r => `<button type="button" class="ngt-gcard${r === d.rule ? ' sel' : ''}" data-r="${r}"><span class="gart">${ruleArt(r)}</span><b>${esc(t('rule.' + r))}</b><p>${esc(t('rule.' + r + '.d'))}</p></button>`).join('');
  $('#ngRules').closest('.field').classList.toggle('hidden', rated);
  $$('#segModeB button').forEach(b => b.classList.toggle('sel', b.dataset.v === d.mode));
  if (R.players.indexOf(d.n) < 0) d.n = R.players[0];
  $('#segPlayers').innerHTML = [2, 3, 4, 6].map(n => `<button data-v="${n}"${R.players.indexOf(n) < 0 ? ' disabled' : ''} class="${n === d.n ? 'sel' : ''}">${esc(t('ng.pl', { n }))}</button>`).join('');
  $('#fPlayers').classList.toggle('hidden', rated);
  $('#fLevel').classList.toggle('hidden', d.mode !== 'ai'); $('#lvRange').max = E.LV_MAX; $('#lvRange').value = d.lv; $('#lvName').textContent = lvName(d.lv);
  $('#fRated').classList.toggle('hidden', !rated); $('#rtNote').textContent = t('rt.d') + ' ' + t('rt.rate', { r: rtLoad().r });
  $('#rtRs').innerHTML = rated && window.Placement ? Placement.resetBtn({ key: RT_STORE, start: 1000, noPl: true, after: renderNew, live: () => !!(G && G.rated && !G.over && !puzzle) }) : '';   // (レートのリセット 2026-12-09)
  const pts = E.SEATS[d.n]; if (pts.indexOf(d.color) < 0) d.color = pts[0];
  $('#swColor').innerHTML = pts.map(k => `<button data-v="${k}" class="${k === d.color ? 'sel' : ''}" title="${esc(t('c.' + k))}"><i style="background:${B.COL[k]}"></i></button>`).join('');
  $('#fColor').classList.toggle('hidden', d.mode !== 'ai');
  ['#fSpoil', '#fCap', '#fLock'].forEach(s => $(s).classList.toggle('hidden', rated));
  $$('#segSpoil button').forEach(b => b.classList.toggle('sel', b.dataset.v === d.spoil)); $('#spoilNote').textContent = t('spoil.' + d.spoil + '.d');
  $('#segCap').innerHTML = E.HOUSE.cap.map(c => `<button data-v="${c}" class="${c === d.cap ? 'sel' : ''}">${esc(c ? t('cap.n', { n: c }) : t('cap.0'))}</button>`).join('');
  $('#chkLock').checked = !!d.lock;
  $('#bdRow').innerHTML = B.LOOKS.map(l => `<button data-v="${l}" class="${l === settings.bd ? 'sel' : ''}"><span class="sw">${B.svg(E.newGame('std', 2), { look: l, mini: true, pc: settings.pc })}</span>${esc(t('bd.' + l))}</button>`).join('');
  $('#pcRow').innerHTML = ['glass', 'peg'].map(p => `<button data-v="${p}" class="${p === settings.pc ? 'sel' : ''}"><span class="sw"><svg viewBox="-30 -18 60 36">${(() => { const id = B.newId(); return `<defs>${B.defs(id, settings.bd)}</defs><g transform="translate(-14 0)">${B.marble(id, 0, false, p)}</g><g transform="translate(14 0)">${B.marble(id, 3, false, p)}</g>`; })()}</svg></span>${esc(t('pc.' + p))}</button>`).join('');
}
$('#ngRules').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; draft.rule = b.dataset.r; renderNew(); };
$('#segModeB').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.mode = b.dataset.v; renderNew(); };
$('#segPlayers').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; draft.n = +b.dataset.v; renderNew(); };
$('#lvRange').oninput = e => { draft.lv = +e.target.value; $('#lvName').textContent = lvName(draft.lv); };
$('#swColor').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.color = +b.dataset.v; renderNew(); };
$('#segSpoil').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.spoil = b.dataset.v; renderNew(); };
$('#segCap').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.cap = +b.dataset.v; renderNew(); };
$('#chkLock').onchange = e => { draft.lock = e.target.checked ? 1 : 0; };
$('#bdRow').onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.bd = draft.bd = b.dataset.v; document.documentElement.dataset.bd = settings.bd; save(); if (G) build(); renderNew(); };
$('#pcRow').onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.pc = draft.pc = b.dataset.v; save(); if (G) build(); renderNew(); };
$('#btnCancelNew').onclick = () => hide('#newOverlay');
$('#btnStartNew').onclick = () => { ['rule', 'n', 'mode', 'lv', 'color', 'spoil', 'cap', 'lock'].forEach(k => settings[k] = draft[k]); save(); hide('#newOverlay'); if (puzzle) quitPuzzle(true); newGame(); };

/* ---------------------------------------------------------------- puzzles (PZBook) */
let PUZZLES = null;
const pzReady = fetch('puzzles.json?v=2').then(r => r.json()).then(d => {
  const by = id => (d.themes.find(T => T.id === id) || { list: [] }).list;
  PUZZLES = { themes: [{ id: 'chain', grp: 'jump', list: by('chain') }, { id: 'reach', grp: 'goal', list: by('reach') }, { id: 'all', grp: 'goal', list: by('all') }] }; return PUZZLES;
}).catch(() => null);
const GRPS = ['jump', 'goal'];
const PZ_IC = {
  chain: '<svg viewBox="0 0 24 24"><circle cx="5" cy="18" r="2.4"/><path d="M6.5 15.5C8 10 11 10 12 14M12.5 13C14 7.5 17 7.5 18.5 12"/><path d="M17 10.5l1.6 1.8 1.9-1.5"/></svg>',
  reach: '<svg viewBox="0 0 24 24"><path d="M12 3l3 5H9z"/><circle cx="12" cy="18" r="2.6"/><path d="M12 15V10"/></svg>',
  all: '<svg viewBox="0 0 24 24"><path d="M12 3l4 7H8z"/><circle cx="7" cy="18" r="2.3"/><circle cx="12" cy="19" r="2.3"/><circle cx="17" cy="18" r="2.3"/></svg>',
  jump: '<svg viewBox="0 0 24 24"><circle cx="6" cy="17" r="2.6"/><circle cx="12" cy="12" r="2.6"/><path d="M6 13C7 6 15 4 18 9"/></svg>',
  goal: '<svg viewBox="0 0 24 24"><path d="M12 3 21 18H3z"/></svg>',
};
const pzKey = (T, j) => T.id + ':' + j;
function pzRecMap() { try { return JSON.parse(localStorage.getItem(PZS) || '{}') || {}; } catch (e) { return {}; } }
const pzRecs = (T, m) => T.list.map((_, j) => (m || pzRecMap())[pzKey(T, j)] || 0);
const pzThumb = P => B.svg({ b: P.b, pts: [0, 3] }, { mini: true, used: P.t.length === 1 ? [] : [3], look: settings.bd, star: P.t.length === 1 ? P.t : null });
const thName = T => t('pz.th.' + T.id), thSub = T => t('pz.th.' + T.id + '.sub');
const pzGoal = P => P.t.length === 1 ? t('pz.goal.chain') : P.b.split('').filter(c => c === 'a').length > 1 ? t('pz.goal.all', { n: P.n }) : t('pz.goal.reach', { n: P.n });
async function openPuzzles() {
  const d = await pzReady; if (!d) { toast(t('msg.loadfail')); return; }
  PZBook.setLang(LANG); const m = pzRecMap(), Ts = d.themes, idx = Ts.map((_, i) => i);
  let cur = ''; try { cur = localStorage.getItem(PZ_TAB) || ''; } catch (e) {} if (!GRPS.includes(cur)) cur = GRPS[0];
  const cont = PZBook.resume(idx.map(i => ({ key: String(i), recs: pzRecs(Ts[i], m), cat: Ts[i].grp })), PZ_LAST);
  const box = $('#pzLevels');
  box.innerHTML = PZBook.home({
    title: t('pz.title'), lead: t('pz.lead'), all: idx.map(i => pzRecs(Ts[i], m)),
    cont: cont && { key: cont.key + ':' + cont.j, no: cont.j + 1, name: thName(Ts[+cont.key]) }, daily: [],
    cats: GRPS.map(g => { const r = Ts.filter(T => T.grp === g).map(T => pzRecs(T, m)).flat(); return { key: g, icon: PZ_IC[g], name: t('pz.grp.' + g), done: r.filter(x => x > 0).length, total: r.length }; }),
    cur, catDesc: t('pz.grp.' + cur + '.sub'),
    cards: idx.filter(i => Ts[i].grp === cur).map(i => { const T = Ts[i], r = pzRecs(T, m), nx = Math.max(0, PZBook.nextIndex(r)); return { key: i, badge: PZ_IC[T.id], name: thName(T), desc: thSub(T), recs: r, tier: i + 1, board: pzThumb(T.list[nx]) }; }),
  });
  PZBook.bindHome(box, { cat: k => { try { localStorage.setItem(PZ_TAB, k); } catch (e) {} openPuzzles(); }, cont: x => { const [i, j] = x.split(':'); startPuzzle(+i, +j); }, card: i => openPzGrid(+i) });
  learn('puzzle', '#pzListView');
}
let pzLevel = 0;
function openPzGrid(i, cur) {
  pzLevel = i; const T = PUZZLES.themes[i]; PZBook.setLang(LANG);
  $('#pzLevelHead').innerHTML = PZBook.ghead({ badge: PZ_IC[T.id], name: thName(T), desc: thSub(T), chips: [t('pz.grp.' + T.grp), PZBook.t('count', { n: T.list.length })], tier: i + 1 });
  $('#pzGrid').innerHTML = PZBook.grid({ recs: pzRecs(T), cur });
  $('#pzGrid').querySelectorAll('.pb-tile[data-j]').forEach(el => { const P = T.list[+el.dataset.j]; if (P) el.insertAdjacentHTML('afterbegin', `<span class="th">${pzThumb(P)}</span>`); });
  learn('puzzle', '#pzGridView');
}
$('#pzGrid').onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; if (b.getAttribute('aria-disabled')) { toast(PZBook.t('locked')); return; } startPuzzle(pzLevel, +b.dataset.j); };
$('#pzBack').onclick = () => openPuzzles();
$('#pzClose').onclick = $('#pzClose2').onclick = () => hide('#puzzleOverlay');
function pzState(P) { const s = E.newGame('std', 2); s.b.fill(0); s.o.cap = 0; for (let i = 0; i < E.N; i++) s.b[i] = P.b[i] === 'a' ? 1 : P.b[i] === 'x' ? 2 : 0; s.turn = 0; return s; }
function enterPuzzle(P, pz) {
  hide('#puzzleOverlay'); hide('#resultOverlay'); if (!puzzle) save();
  const s = pzState(P); G = { s, s0: E.toJSON(s), hist: [], mode: 'puzzle', lv: 1, human: [true, false], me: 0, over: false };
  puzzle = Object.assign({ P, hinted: false, failed: false, answered: false, solved: false, hl: 0 }, pz);
  document.body.classList.add('in-puzzle'); document.body.classList.remove('rated'); sel = -1; hintMark = null;
  build(); update(); renderPuzzleCard(); pzStatus(esc(t('pz.start')));
}
function startPuzzle(i, j) { const T = PUZZLES.themes[i]; PZBook.lastSet(PZ_LAST, i); enterPuzzle(T.list[j], { L: i, j, T }); }
const PZ_CAP = { ja: ['ヒント', 'やり直し', '答え', '一覧', 'やめる'], en: ['Hint', 'Retry', 'Answer', 'List', 'Quit'], zh: ['提示', '重试', '答案', '列表', '退出'], 'zh-TW': ['提示', '重試', '答案', '列表', '退出'], ko: ['힌트', '다시', '정답', '목록', '그만'], es: ['Pista', 'Otra vez', 'Solución', 'Lista', 'Salir'], fr: ['Indice', 'Rejouer', 'Solution', 'Liste', 'Quitter'], pt: ['Dica', 'De novo', 'Solução', 'Lista', 'Sair'], de: ['Tipp', 'Nochmal', 'Lösung', 'Liste', 'Beenden'], hi: ['संकेत', 'फिर से', 'उत्तर', 'सूची', 'छोड़ें'], ar: ['تلميح', 'أعد', 'الحل', 'القائمة', 'خروج'], ru: ['Подсказка', 'Ещё раз', 'Ответ', 'Список', 'Выйти'], id: ['Petunjuk', 'Ulangi', 'Jawaban', 'Daftar', 'Keluar'], tr: ['İpucu', 'Tekrar', 'Çözüm', 'Liste', 'Çık'] };
function renderPuzzleCard() {
  const p = puzzle; if (!p) return; const C = PZ_CAP[LANG] || PZ_CAP.en;
  ['#pzHint', '#pzRetry', '#pzAnswer', '#pzList'].forEach((k, i) => { $(k + ' span').textContent = C[i]; }); $('#pzQuitL').textContent = C[4];
  $('#pzStep').textContent = `${thName(p.T)} · ${PZBook.t('stage', { n: Math.floor(p.j / PZBook.STAGE) + 1 })} · No.${p.j + 1}`;
  $('#pzTitle').textContent = pzGoal(p.P); $('#pzNo').textContent = t('pz.moves', { m: G.hist.length, n: p.P.n });
  const st = pzRecMap()[pzKey(p.T, p.j)] || 0; $('#pzStars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
  $('#pzNext').disabled = p.j + 1 >= p.T.list.length || !(p.solved || p.answered || PZBook.isOpen(pzRecs(p.T), p.j + 1));
  $('#pzNext').classList.toggle('go', !!(p.solved || p.answered));
  $('#pzRetry').disabled = busy || !G.hist.length; $('#pzHint').disabled = busy || p.solved || p.answered; $('#pzAnswer').disabled = busy || p.answered;
}
function pzStatus(h) { $('#pzStatus').innerHTML = h; }
const pzDone = () => { const tg = new Set(puzzle.P.t); for (let i = 0; i < E.N; i++) if (G.s.b[i] && E.seatOf(G.s.b[i]) === 0 && !tg.has(i)) return false; return true; };
async function puzzleMove(m) {
  if (puzzle.ls) return lsMoved(m);
  await doMove(m); G.s.turn = 0; G.s.done = null; hintMark = null; puzzle.hl = 0;
  const p = puzzle, n = G.hist.length;
  if (pzDone()) {
    G.over = true;
    if (n <= p.P.n && !p.answered) {
      p.solved = true; SND.win(); confetti(); const stars = PZBook.starsFor(p), mm = pzRecMap(), k = pzKey(p.T, p.j), before = pzRecs(p.T, mm); if (!mm[k] || mm[k] < stars) mm[k] = stars;
      try { localStorage.setItem(PZS, JSON.stringify(mm)); } catch (e) {}
      const after = pzRecs(p.T, mm); pzStatus(`<b class="ok">${esc(t('pz.solved'))}</b>` + PZBook.solved({ stars, recs: after, j: p.j, events: PZBook.events(before, after, p.j) }));
    } else { p.failed = true; SND.soft(); pzStatus(esc(t('pz.late', { n: p.P.n, m: n }))); }
  } else if (n === p.P.n) { p.failed = true; pzStatus(esc(t('pz.over', { n: p.P.n }))); }
  update(); renderPuzzleCard();
}
async function puzzleHint() {
  const p = puzzle; if (!p || busy || p.solved) return; p.hinted = true; p.hl = Math.min(3, p.hl + 1);
  if (p.hl === 1) { pzStatus(esc(t('pz.hint1'))); renderPuzzleCard(); return; }
  busy = true; const r = await ask({ cmd: 'solve', s: E.toJSON(G.s), si: 0, t: p.P.t, max: Math.max(1, p.P.n - G.hist.length + 3) }); busy = false;
  const m = r.line && r.line[0]; if (m) { hintMark = { f: m.f, t: p.hl >= 3 ? m.t : -1 }; pzStatus(esc(t(p.hl >= 3 ? 'pz.hint3' : 'pz.hint2'))); }
  update(); renderPuzzleCard();
}
function pzReset() { if (!puzzle || busy) return; G.s = pzState(puzzle.P); G.hist = []; G.over = false; sel = -1; hintMark = null; puzzle.hl = 0; build(); update(); renderPuzzleCard(); pzStatus(esc(t('pz.start'))); }
async function showAnswer() {
  if (!puzzle || busy) return; puzzle.answered = true; pzReset();
  busy = true; const r = await ask({ cmd: 'solve', s: E.toJSON(G.s), si: 0, t: puzzle.P.t, max: puzzle.P.n + 2 }); busy = false;
  for (const m0 of r.line || []) { await sleep(300); const m = E.moves(G.s).find(x => x.f === m0.f && x.t === m0.t) || m0; await doMove(m); G.s.turn = 0; G.s.done = null; update(); }
  G.over = true; update(); renderPuzzleCard(); pzStatus(esc(t('pz.shown')));
}
$('#pzHint').onclick = () => puzzleHint();
$('#pzRetry').onclick = () => { if (puzzle) { puzzle.failed = puzzle.failed || G.hist.length > 0; pzReset(); } };
$('#pzAnswer').onclick = showAnswer;
$('#pzNext').onclick = () => { if (puzzle && puzzle.T) startPuzzle(puzzle.L, puzzle.j + 1); };
$('#pzList').onclick = () => { if (puzzle && puzzle.T) openPzGrid(puzzle.L, puzzle.j); else openPuzzles(); };
function quitPuzzle(noLoad) { puzzle = null; lsMk = null; LSN = null; clearTimeout(lsAutoT); document.body.classList.remove('in-puzzle', 'in-lesson'); if (!noLoad) loadSaved(); }
$('#pzQuit').onclick = () => quitPuzzle();
function backToBoard() { $$('.overlay.show').forEach(o => o.classList.remove('show')); if (puzzle) quitPuzzle(); }
{ const h = $('.brand h1.to-board'); if (h) { h.addEventListener('click', backToBoard); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); backToBoard(); } }); } }
function selTab(v) { $$('.ls-tabs').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === v))); }
function learn(v, view) {
  if (v !== 'rules' && window.DiaRules) DiaRules.stop();
  ['#rulesView', '#lsListView', '#pzListView', '#pzGridView'].forEach(x => { $(x).hidden = x !== (v === 'rules' ? '#rulesView' : view); });
  selTab(v); show('#puzzleOverlay');
}
$$('.ls-tabs').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.classList.contains('sel')) return; if (b.dataset.v === 'rules') openRules(); else if (b.dataset.v === 'lesson') openLessons(); else openPuzzles(); }));
function openRules() { if (window.DiaRules) DiaRules.open(); }

/* ---------------------------------------------------------------- lessons (diamond/lessons.js · lessons.json, 2026-11-30)
   concept → procedure: the intro tells the idea on its first position, then five problems, easier → harder. A move is
   judged at once (DiaLessons.say: the facts of the board for that move), then the position comes back with the right
   move green and yours red. Right → on to the next problem by itself after a moment (a tap stops it). */
const LSX = (k, v) => DiaLessons.t(LANG, k, v);
let lessonsData = null, lsAutoT = 0;
const lsReady = () => lessonsData ? Promise.resolve(lessonsData) : fetch('lessons.json?v=1').then(r => r.json()).then(d => (lessonsData = d)).catch(() => null);
async function openLessons() {
  const d = await lsReady(); if (!d) { toast(t('msg.loadfail')); return; }
  const pr = DiaLessons.progress(); let h = `<h2 class="ls-h">${esc(LSX('ls.title'))}</h2><p class="ls-lead">${esc(LSX('ls.lead'))}</p>`;
  for (const c of ['basic', 'strategy']) {
    h += `<h4 class="ls-course">${esc(LSX('course.' + c))}</h4><div class="ls-list">`;
    d.steps.forEach((L, i) => { if (L.course !== c) return; const st = pr[L.id]; const P = L.problems[0];
      h += `<button class="ls-item" data-i="${i}"><span class="no">${i + 1}</span><span class="th">${B.svg({ b: P.s.split(':')[0], pts: [0, 3] }, { mini: true, used: [3], look: settings.bd })}</span><span class="tx"><b>${esc(LSX('ls.' + L.id + '.title'))}</b><small>${esc(LSX('ls.' + L.id + '.sub'))}</small></span><span class="st ${st && st.clear ? 'ok' : st ? 'try' : ''}">${st ? esc(LSX(st.clear ? 'ls.done' : 'ls.try')) + (st.best ? ' ' + st.best + '/5' : '') : ''}</span></button>`; });
    h += '</div>';
  }
  $('#lsBody').innerHTML = h;
  $('#lsBody').querySelectorAll('.ls-item').forEach(b => b.onclick = () => startLesson(+b.dataset.i));
  learn('lesson', '#lsListView');
}
$('#lsClose').onclick = () => hide('#puzzleOverlay');
function lsBoard(P) {
  const [b, tg] = P.s.split(':'); const s = DiaLessons.state(E, P.s);
  G = { s, s0: E.toJSON(s), hist: [], mode: 'puzzle', lv: 1, human: [true, false], me: 0, over: false };
  puzzle = { P: { b, t: tg.split(',').map(Number), n: 1 }, ls: true }; sel = -1; hintMark = null; build(); update();
}
function startLesson(i) {
  const L = lessonsData.steps[i]; if (!L) return;
  hide('#puzzleOverlay'); hide('#resultOverlay'); if (!puzzle) save();
  LSN = { i, L, k: -1, res: [] }; lsMk = null; clearTimeout(lsAutoT);
  document.body.classList.add('in-puzzle', 'in-lesson'); document.body.classList.remove('rated');
  lsBoard(L.problems[0]); G.over = true; update(); lsCard();
}
function lsCard() {
  const S = LSN; if (!S) return; const L = S.L, n = L.problems.length;
  $('#lsQuitL').textContent = LSX('ls.quit'); $('#lsHint span').textContent = LSX('ls.hint'); $('#lsList span').textContent = LSX('ls.list');
  $('#lsStep').textContent = `${LSX('course.' + L.course)} · ${S.i + 1}. ${LSX('ls.' + L.id + '.title')}`;
  $('#lsDots').innerHTML = L.problems.map((_, j) => `<i class="${S.res[j] === true ? 'ok' : S.res[j] === false ? 'ng' : ''}${j === S.k ? ' on' : ''}"></i>`).join('');
  const over = S.k >= n;
  if (S.k < 0) { $('#lsTitle').textContent = LSX('ls.' + L.id + '.title'); $('#lsNo').textContent = ''; $('#lsText').innerHTML = LSX('ls.' + L.id + '.intro'); $('#lsNext span').textContent = LSX('ls.start'); }
  else if (over) { const k = S.res.filter(x => x).length; $('#lsTitle').textContent = LSX('ls.' + L.id + '.title'); $('#lsNo').textContent = ''; $('#lsText').innerHTML = `<b class="${k >= 4 ? 'ok' : ''}">${esc(LSX(k >= 4 ? 'ls.pass' : 'ls.fail', { k, n }))}</b>`; $('#lsNext span').textContent = LSX(k >= 4 && S.i + 1 < lessonsData.steps.length ? 'ls.next' : 'ls.again'); }
  else { $('#lsTitle').textContent = LSX('ls.' + L.id + '.goal', { N: L.problems[S.k].N }); $('#lsNo').textContent = LSX('ls.q', { i: S.k + 1, n }); if (S.k >= 0 && S.res[S.k] === undefined && !S.said) $('#lsText').innerHTML = ''; $('#lsNext span').textContent = LSX(S.k + 1 < n ? 'ls.next' : 'ls.result'); }
  $('#lsHint').disabled = !(S.k >= 0 && !over && S.res[S.k] === undefined) || busy;
  $('#lsNext').disabled = S.k >= 0 && !over && S.res[S.k] === undefined;
}
function lsGo() {
  const S = LSN; if (!S) return; clearTimeout(lsAutoT); const n = S.L.problems.length;
  if (S.k >= n) { const k = S.res.filter(x => x).length; if (k >= 4 && S.i + 1 < lessonsData.steps.length) startLesson(S.i + 1); else startLesson(S.i); return; }
  S.k++; S.said = false; lsMk = null;
  if (S.k >= n) { const k = S.res.filter(x => x).length; DiaLessons.save(S.L.id, k, n); if (k >= 4) { SND.win(); confetti(); } G.over = true; update(); lsCard(); return; }
  lsBoard(S.L.problems[S.k]); lsCard();
}
$('#lsNext').onclick = () => lsGo();
$('#lsList').onclick = () => openLessons();
$('#lsQuit').onclick = () => quitPuzzle();
function lsHint() {
  const S = LSN; if (!S || S.k < 0 || S.res[S.k] !== undefined) return; const P = S.L.problems[S.k];
  lsMk = { rings: DiaLessons.hintPts(E, S.L.id, P) }; S.hinted = true; marks(); $('#lsText').innerHTML = esc(DiaLessons.hintTx(S.L.id, P, LANG)); S.said = true;
}
$('#lsHint').onclick = () => lsHint();
async function lsMoved(m) {
  const S = LSN; if (!S || S.k < 0) return; const P = S.L.problems[S.k], u = m.f + '.' + m.t; lsMk = null;
  await doMove(m); G.over = true; update();
  const r = DiaLessons.say(E, S.L.id, P, u, LANG); S.res[S.k] = r.right; S.said = true;
  if (r.right) SND.win(); else SND.soft();
  $('#lsText').innerHTML = r.html; lsCard();
  const fb = DiaLessons.fact(E, S.L.id, P, P.best), k0 = S.k;
  setTimeout(() => { if (LSN !== S || S.k !== k0) return; lsBoard(P); G.over = true; lsMk = { ok: fb.path, ng: r.right ? null : r.f.path }; marks(); update(); lsCard(); }, 900);
  if (r.right) { const stop = () => { clearTimeout(lsAutoT); document.removeEventListener('pointerdown', stop, true); }; lsAutoT = setTimeout(() => { document.removeEventListener('pointerdown', stop, true); if (LSN === S && S.k === k0) lsGo(); }, 3200); setTimeout(() => document.addEventListener('pointerdown', stop, true), 0); }
}

/* ---------------------------------------------------------------- the rest */
function loadSaved() {
  let ok = false;
  try { const g = saved.game || (JSON.parse(localStorage.getItem(STORE) || '{}').game); if (g && g.s0) { G = { s: null, s0: g.s0, hist: g.hist || [], mode: g.mode, lv: g.lv, human: g.human, me: g.me || 0, over: !!g.over, rated: g.rated }; replay(); if (G.over && !G.s.done) G.s.done = g.s.done; ok = true; } } catch (e) { ok = false; }
  if (!ok) { newGame({ mode: settings.mode === 'rated' ? 'ai' : settings.mode }); return; }
  document.body.classList.toggle('rated', !!G.rated); build(); update(); kick();
}
function toast(m, ms) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 2000); }
function show(s) { $(s).classList.add('show'); }
function hide(s) { $(s).classList.remove('show'); }
$('#btnNew').onclick = openNew; $('#btnUndo').onclick = undo; $('#btnHint').onclick = hint; $('#btnPuzzle').onclick = openPuzzles; $('#btnLesson').onclick = () => openLessons(); $('#btnRules').onclick = openRules; $('#btnResign').onclick = resign;
$('#resClose').onclick = () => hide('#resultOverlay'); $('#resNew').onclick = () => { hide('#resultOverlay'); openNew(); }; $('#resAgain').onclick = () => { hide('#resultOverlay'); newGame({ mode: G && G.mode !== 'puzzle' ? G.mode : settings.mode }); };
['#newOverlay', '#resultOverlay', '#puzzleOverlay'].forEach(s => $(s).addEventListener('click', e => { if (e.target === $(s)) { if (s === '#puzzleOverlay' && window.DiaRules) DiaRules.stop(); hide(s); } }));
$('#btnSound').onclick = () => { settings.sound = !settings.sound; $('#btnSound').classList.toggle('off', !settings.sound); save(); };
$('#btnSound').classList.toggle('off', !settings.sound);
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if ($$('.overlay.show').length) { if (e.key === 'Escape') $$('.overlay.show').forEach(o => o.classList.remove('show')); return; }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); undo(); } else if (e.key === 'h') hint(); else if (e.key === 'Escape' && sel >= 0) { sel = -1; marks(); }
});
function applyI18n() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); }); $$('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  if (window.Resign) { $('#btnResignL').textContent = Resign.label(LANG); $('#btnResign .rsg-ic').innerHTML = Resign.icon; $('#btnResign').title = Resign.label(LANG); }
  document.title = t('title') + ' — ' + t('series'); $('#langSel').value = LANG;
  if (window.DiaLessons) { $$('.ls-tab-l').forEach(el => { el.textContent = DiaLessons.t(LANG, 'ls.tab'); }); $('#btnLesson').title = DiaLessons.t(LANG, 'ls.tab'); }
}
$('#langSel').onchange = e => { LANG = e.target.value; try { localStorage.setItem('aicoding-lang', LANG); } catch (x) {} save(); applyI18n(); update(); if (puzzle && puzzle.ls) lsCard(); else if (puzzle) renderPuzzleCard(); if (HB && HB.relabel) HB.relabel(); };
if (window.GameRecord) GameRecord.init({ game: 'diamond', lang: () => LANG, menu: '.controls', sides: () => [0, 1, 2, 3, 4, 5].map(k => t('c.' + k)), variant: () => ({ k: G ? G.s.rule + G.s.n : 'std2', n: G ? t('rule.' + G.s.rule) + ' ' + t('ng.pl', { n: G.s.n }) : '' }), defVariant: 'std2' });
const HB = window.HeaderBar ? HeaderBar.init({ brand: '.brand', controls: '.controls', order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
if (window.RulesOffer) RulesOffer.init({ game: 'diamond', lang: () => LANG, open: openRules, watch: '#puzzleOverlay' });
applyI18n();
$('#board').addEventListener('click', onTap);
window.DiaApp = { get LANG() { return LANG; }, t, SND, learn, newGame: () => { hide('#puzzleOverlay'); if (puzzle) quitPuzzle(true); newGame({ mode: 'ai' }); }, show, hide };
window.__diaDbg = { G: () => G, E, lesson: i => lsReady().then(() => startLesson(i)), lsGo: () => lsGo(), startPuzzle: (i, j) => pzReady.then(() => startPuzzle(i, j)), move: (f, to) => { const m = E.moves(G.s).find(x => x.f === f && x.t === to); if (m) return userMove(m); }, newGame: o => newGame(o || {}) };
loadSaved();
})();
