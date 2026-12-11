/* チャトラジ（4人制チャトランガ）— the 2D page (chaturaji/). Engine: engine.js (rules, AI) in a Worker (worker.js).
   Modes: AI (you, your partner — the AI or yourself — against two AIs), みんなで (every army on this device), レート戦
   (the partnership game with stick dice: you and an AI partner against two AIs of one strength; shared/placement.js).
   The turn: roll the two long dice (the tray by the army whose turn it is), then move the pieces the dice name; the
   turn ends by itself when the dice are used up (or with 「手番を終える」). Puzzles: puzzles.json (PZBook). Lessons:
   lessons.json + lessons.js. */
(function () {
'use strict';
const E = window.ChaturajiEngine, B = window.ChtBoard, I = window.CHT_I18N, LANGS = window.CHT_LANGS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'aicoding-chaturaji', PZS = 'aicoding-chaturaji-puzzles', PZ_LAST = 'aicoding-chaturaji-pz-last', PZ_TAB = 'aicoding-chaturaji-pz-tab', RT_STORE = 'aicoding-chaturaji-rated';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let saved = {}; try { saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) {}
const settings = Object.assign({ rule: 'biruni', mode: 'ai', lv: 5, color: 3, ally: 'ai', promo: '', em: 'std', swap: 1, cap: 150, bd: 'sandal', sound: true, anim: true }, saved.settings || {});
let LANG = (() => { const q = new URLSearchParams(location.search).get('lang'); let s = q || settings.lang || localStorage.getItem('aicoding-lang') || (navigator.language || 'ja'); if (LANGS.includes(s)) return s; s = String(s).toLowerCase(); if (/^zh-(tw|hk|hant)/.test(s)) return 'zh-TW'; s = s.slice(0, 2); return LANGS.includes(s) ? s : 'en'; })();
function t(k, v) { const o = I[k]; let s = o ? (o[LANG] || o.en || o.ja) : k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] !== undefined ? v[x] : ''); return s; }
const LV_TIER = { ja: ['入門', '初級', '中級', '上級', '最上級'], en: ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Expert'], zh: ['入门', '初级', '中级', '高级', '专家'], ko: ['입문', '초급', '중급', '상급', '전문가'], es: ['Iniciación', 'Principiante', 'Intermedio', 'Avanzado', 'Experto'], fr: ['Initiation', 'Débutant', 'Intermédiaire', 'Avancé', 'Expert'], pt: ['Iniciação', 'Iniciante', 'Intermediário', 'Avançado', 'Especialista'], de: ['Einstieg', 'Anfänger', 'Mittelstufe', 'Fortgeschritten', 'Experte'], hi: ['परिचय', 'शुरुआती', 'मध्यम', 'उन्नत', 'विशेषज्ञ'], ar: ['تمهيدي', 'مبتدئ', 'متوسط', 'متقدم', 'خبير'], ru: ['Начальный', 'Новичок', 'Средний', 'Продвинутый', 'Эксперт'], 'zh-TW': ['入門', '初級', '中級', '高級', '最高級'], id: ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'], tr: ['Başlangıç', 'Acemi', 'Orta', 'İleri', 'Uzman'] };
const lvName = n => 'Lv.' + n + ' ' + (LV_TIER[LANG] || LV_TIER.en)[Math.min(4, Math.floor((n - 1) * 5 / E.LV_MAX))];
const AIW = () => LANG === 'ru' ? 'ИИ' : LANG === 'tr' ? 'YZ' : 'AI';
// rated: the AI's rating per level (claude/chaturaji-spec.md: a dice game, so the ladder is narrow and has no ceiling level)
const RT_LV = [0, 600, 675, 740, 800, 845, 885, 920, 960, 1005, 1045, 1085, 1125, 1160, 1195, 1225];   // (2026-12-04: fitted to the self-play ladder, claude/chaturaji-quality.md; the same in atlas/games/chaturaji.js RATING)
function rtLoad() { let o = null; try { o = JSON.parse(localStorage.getItem(RT_STORE) || 'null'); } catch (e) {} if (!o || typeof o.r !== 'number') o = { r: 1000, n: 0, w: 0, l: 0, d: 0, hist: [] }; if (!Array.isArray(o.hist)) o.hist = []; o.f = 2; return o; }
function rtSave(o) { try { localStorage.setItem(RT_STORE, JSON.stringify(o)); } catch (e) {} }
function rtPick() {
  const S = rtLoad(); if (window.Placement && Placement.on(S)) { const p = Placement.pick(S, RT_LV.map((x, i) => [i, x]).slice(1)); rtSave(S); return p; }
  const u = Math.random(), v = Math.random(), off = u < .1 ? 40 + v * 40 : u < .2 ? -(40 + v * 40) : (v * 2 - 1) * 30, tg = S.r + off; let best = 1, bd = 1e9;
  for (let lv = 1; lv <= E.LV_MAX; lv++) { const d = Math.abs(RT_LV[lv] - tg); if (d < bd) { bd = d; best = lv; } } return { lv: best, or: RT_LV[best] };
}

/* ---------------------------------------------------------------- sound: wood on wood, the dice on the board */
let AC = null; const ac = () => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } };
document.addEventListener('visibilitychange', () => { if (AC) { if (document.hidden) AC.suspend(); else AC.resume(); } });
function tone(f0, f1, dur, vol, type, d = 0) { if (!settings.sound || document.hidden) return; const C = ac(); if (!C) return; const t0 = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(C.destination); o.start(t0); o.stop(t0 + dur + .02); }
function knock(d = 0, f = 1) { if (!settings.sound || document.hidden) return; const C = ac(); if (!C) return; const t0 = C.currentTime + d, n = C.createBufferSource(), b = C.createBuffer(1, C.sampleRate * .08 | 0, C.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 6); n.buffer = b; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 * f; bp.Q.value = 2.4; const g = C.createGain(); g.gain.value = .5; n.connect(bp).connect(g).connect(C.destination); n.start(t0); tone(240 * f, 120 * f, .09, .12, 'sine', d); }
const SND = {
  pick: () => tone(900, 1200, .05, .04, 'triangle'),
  place: () => knock(0, 1),
  cap: () => { knock(0, .8); knock(.06, 1.25); tone(180, 70, .18, .12); },
  dice: () => { for (let i = 0; i < 6; i++) knock(i * .07 + Math.random() * .03, 1.6 + Math.random() * .6); },
  king: () => [392, 311, 262, 196].forEach((f, i) => tone(f, 0, .4, .08, 'triangle', i * .12)),
  boat: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0, .45, .06, 'sine', i * .07)),
  throne: () => [440, 554, 659, 880].forEach((f, i) => tone(f, 0, .5, .06, 'triangle', i * .09)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0, .32, .08, 'triangle', i * .11)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0, .36, .07, 'sine', i * .16)),
  ok: () => { tone(1318, 0, .35, .07, 'sine'); tone(1046, 0, .5, .07, 'sine', .22); },
  soft: () => tone(330, 247, .25, .06),
};

/* ---------------------------------------------------------------- game state */
let G = null, puzzle = null, busy = false, sel = -1, hintMark = null, worker = null, wid = 0, lsMk = null; const wcb = {};
function W() { if (worker) return worker; try { worker = new Worker('worker.js?v=1'); worker.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; if (f) f(e.data); }; } catch (e) { worker = null; } return worker; }
function ask(q) { return new Promise(res => { const w = W(); if (!w) { const s = E.fromJSON(q.s); const r = E.think(s, q.lv, q.ms ? { ms: q.ms } : {}); res({ plan: r ? r.plan : [] }); return; } const id = ++wid; wcb[id] = res; w.postMessage(Object.assign({ id }, q)); }); }
const isHuman = k => !!(G && G.human[G.s.ctrl[k] >= 0 ? G.s.ctrl[k] : k]);
const canAct = () => G && !G.over && !busy && !G.s.done && isHuman(G.s.turn);
function seatName(k) { if (puzzle) return k === puzzle.me ? t('you') : t('c.' + k); if (G.mode === 'pvp') return t('c.' + k); if (k === G.me) return t('you'); if (E.partner(k) === G.me && G.human[k]) return t('ally'); return t('c.' + k); }
function save() {
  settings.lang = LANG;
  const o = { settings }; if (G && !puzzle) o.game = { s0: G.s0, hist: G.hist, mode: G.mode, lv: G.lv, human: G.human, me: G.me, over: G.over, rated: G.rated || null, done: G.s.done };
  try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {}
}
function house() { const R = E.RULES[settings.rule] || E.RULES.biruni, h = { em: settings.em, cap: settings.cap }; if (settings.promo) h.promo = settings.promo; if (R.team) h.swap = settings.swap ? 1 : 0; return h; }
function newGame(opt = {}) {
  const mode = opt.mode || settings.mode, rated = mode === 'rated';
  const rule = rated ? 'biruni' : settings.rule, R = E.RULES[rule];
  const s = E.newGame(rule, rated ? null : house());
  let me = rated ? [0, 1, 2, 3][Math.floor(Math.random() * 4)] : settings.color;
  const human = [0, 1, 2, 3].map(k => mode === 'pvp' || k === me || (!rated && R.team && settings.ally === 'me' && k === E.partner(me)));
  let lv = settings.lv, pk = null; if (rated) { pk = rtPick(); lv = pk.lv; }
  G = { s, s0: E.toJSON(s), hist: [], mode, lv, human, me, over: false, rated: rated ? { lv, or: pk.or, id: Date.now().toString(36) } : null };
  document.body.classList.toggle('rated', rated);
  sel = -1; hintMark = null; build(); update(); save(); later(kick, 500);
}
function replay() { const s = E.fromJSON(G.s0); for (const h of G.hist) { if (h.r) E.roll(s, h.r); else if (h.m) { const m = E.moves(s).find(x => x.f === h.m.f && x.t === h.m.t && (x.pr | 0) === (h.m.pr | 0)); if (m) E.apply(s, m); } else if (h.p) E.pass(s); } G.s = s; }
const timers = []; function later(f, ms) { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); f(); }, ms); timers.push(id); return id; }

/* ---------------------------------------------------------------- the board (SVG) */
let SV = null, ID = '', ROT = 0, pcEl = {};
const rotP = (x, y, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const P = i => rotP(B.X(i & 7), B.Y(i >> 3), ROT);
const viewSeat = () => puzzle ? puzzle.me : G.mode === 'pvp' ? settings.color : G.me;
function build() {
  const look = settings.bd; ROT = -90 * viewSeat(); ID = B.newId();
  const h = `<svg viewBox="${B.VB.join(' ')}" xmlns="http://www.w3.org/2000/svg"><defs>${B.defs(ID, look)}</defs><g transform="rotate(${ROT})">${B.base(ID, look, { thrones: B.throneArr(E) })}</g><g id="gMarks"></g><g id="gPcs"></g><g id="gTop"></g><g id="gTray"></g></svg>`;
  $('#board').innerHTML = h; SV = $('#board svg');
  const gp = SV.querySelector('#gPcs'); pcEl = {}; let s = '';
  for (let i = 0; i < 64; i++) { const v = G.s.b[i]; if (v) s += pieceHTML(i, v); }
  gp.innerHTML = s; gp.querySelectorAll('.pc').forEach(el => pcEl[+el.dataset.i] = el);
  marks(); tray();
}
function pieceHTML(i, v) { const [x, y] = P(i); return `<g class="pc" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="ring" r="${B.U * .47}"/>${B.piece(ID, E.seatOf(v), E.typeOf(v))}</g>`; }
function sqAt(e) {
  const pt = SV.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(SV.getScreenCTM().inverse());
  const [x, y] = rotP(p.x, p.y, -ROT), c = Math.floor(x / B.U + 4), r = 7 - Math.floor(y / B.U + 4);
  return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1;
}
function myMoves() { return canAct() ? E.moves(G.s) : []; }
function marks() {
  if (!SV) return; const g = SV.querySelector('#gMarks'), top = SV.querySelector('#gTop'); let s = '', s2 = '';
  const last = G.s.last;
  if (last && !lsMk) { for (const i of [last.f, last.t]) { const [x, y] = P(i); s += `<rect class="lastm" x="${x - B.U / 2 + 4}" y="${y - B.U / 2 + 4}" width="${B.U - 8}" height="${B.U - 8}" rx="8"/>`; } }
  const ms = myMoves();
  Object.values(pcEl).forEach(el => el.classList.remove('sel', 'can', 'hintp'));
  if (ms.length) { new Set(ms.map(m => m.f)).forEach(f => { const el = pcEl[f]; if (el) el.classList.add('can'); }); }
  if (sel >= 0 && pcEl[sel]) { pcEl[sel].classList.add('sel'); const seen = new Set(); ms.filter(m => m.f === sel).forEach(m => { if (seen.has(m.t)) return; seen.add(m.t); const [x, y] = P(m.t); s += G.s.b[m.t] ? `<g class="dst cap"><circle cx="${x}" cy="${y}" r="${B.U * .46}"/></g>` : `<g class="dst"><circle cx="${x}" cy="${y}" r="${B.U * .17}"/></g>`; }); }
  if (hintMark) { if (pcEl[hintMark.f]) pcEl[hintMark.f].classList.add('hintp'); if (hintMark.t >= 0) { const [x, y] = P(hintMark.t); s += `<circle class="hinth" cx="${x}" cy="${y}" r="${B.U * .42}"/>`; } }
  if (lsMk) {   // lessons: the right move green, yours red, rings for the hint
    const arrow = (f, to, c) => { const [x0, y0] = P(f), [x1, y1] = P(to); return `<line class="ls-path ${c}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/><circle class="ls-end ${c}" cx="${x1}" cy="${y1}" r="${B.U * .44}"/><circle class="ls-from ${c}" cx="${x0}" cy="${y0}" r="${B.U * .12}"/>`; };
    (lsMk.ok || []).forEach(m => { s2 += arrow(m.f, m.t, 'ok'); }); (lsMk.ng || []).forEach(m => { s2 += arrow(m.f, m.t, 'ng'); });
    (lsMk.rings || []).forEach(i => { const [x, y] = P(i); s += `<circle class="ls-ring" cx="${x}" cy="${y}" r="${B.U * .48}"/>`; });
  }
  g.innerHTML = s; top.innerHTML = s2;
}
// the dice tray: in the margin, on the right half of the army whose turn it is (seen from that army)
let rolling = null;   // { v: [a, b] } while the dice tumble
const KIND_IC = (kinds, x, y, r) => kinds.map((k, n) => `<g transform="translate(${(x + (n - (kinds.length - 1) / 2) * r * 2.3).toFixed(1)} ${y.toFixed(1)})">${B.piece(ID, G.s.turn, k, { r })}</g>`).join('');
function tray() {
  if (!SV) return; const g = SV.querySelector('#gTray'); const s = G.s;
  if (!s || s.done || s.o.dice === 'none' || G.over) { g.innerHTML = ''; return; }
  const A = 90 * s.turn + ROT, at = (x, y) => rotP(x, y, A), mid = 4 * B.U + B.M / 2 - 8;
  const human = isHuman(s.turn) && !busy, dv = rolling ? rolling.v : s.dice;
  let h = `<g class="tray">`;
  const [bx, by] = at(1.75 * B.U, mid); h += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${A})"><rect class="tray-bg" x="-215" y="-52" width="430" height="104" rx="30"/></g>`;
  for (let d = 0; d < 2; d++) {
    const used = s.used[d], lost = used === 2, v = dv ? dv[d] : 0;
    const [x, y] = at((.6 + d * 1.75) * B.U, mid - 13);
    h += `<g class="dieg${used ? ' used' : ''}${lost ? ' lost' : ''}${rolling ? ' tumble' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${A + (rolling ? (Math.random() * 16 - 8) : 0)})">${B.die(ID, v || 0, { w: 128 })}</g>`;
    if (v && !rolling) { const kinds = E.kindsOf(s.o, v), [ix, iy] = at((.6 + d * 1.75) * B.U, mid + 33); h += `<g class="kinds${used ? ' used' : ''}">${KIND_IC(kinds, ix, iy, 15)}</g>`; if (lost) { h += `<text class="lostx" x="${x}" y="${y + 9}">${esc(t('die.lost'))}</text>`; } }
  }
  // the button: roll (before) / end turn (after, while a die is left)
  const [px, py] = at(3.55 * B.U, mid);
  if (human && s.ph === 'roll' && !rolling) h += `<g class="tbtn roll" data-act="roll" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="44"/><path d="M-16 -8a18 18 0 1 1 -2 16" /><path d="M-22 -18l6 10 10 -6"/><title>${esc(t('roll'))}</title></g>`;
  else if (human && s.ph === 'move' && (!s.used[0] || !s.used[1]) && !rolling) h += `<g class="tbtn end" data-act="pass" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="38"/><path d="M-14 0l9 10 18 -20"/><title>${esc(t('pass'))}</title></g>`;
  g.innerHTML = h + '</g>';
}
function onTap(e) {
  if (!SV) return;
  const b = e.target.closest && e.target.closest('.tbtn'); if (b) { if (b.dataset.act === 'roll') userRoll(); else userPass(); return; }
  if (e.target.closest && e.target.closest('.dieg') && G && G.s.ph === 'roll' && canAct()) { userRoll(); return; }
  if (!canAct() || G.s.ph !== 'move') return; const i = sqAt(e); if (i < 0) return;
  const ms = myMoves(), v = G.s.b[i];
  if (sel >= 0) { const cand = ms.filter(x => x.f === sel && x.t === i); if (cand.length) { const f = sel; sel = -1; if (cand.length > 1 && cand[0].pr) { promoPick(cand); return; } userMove(cand[0]); return; } }
  if (v && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; SND.pick(); marks(); say(sel >= 0 ? t('msg.dest') : t('msg.pick')); return; }
  if (sel >= 0) { sel = -1; marks(); }
}
function promoPick(cand) {
  const box = $('#promoBox'); const id = B.newId(); const [x, y] = P(cand[0].t);
  box.innerHTML = `<p>${esc(t('msg.promo'))}</p><div>` + cand.map((m, n) => `<button data-n="${n}" title="${esc(t('p.' + m.pr))}"><svg viewBox="-50 -50 100 100"><defs>${B.defs(id, settings.bd, { mini: true })}</defs>${B.piece(id, G.s.turn, m.pr)}</svg><span>${esc(t('p.' + m.pr))}</span></button>`).join('') + '</div>';
  const fr = $('#frame').getBoundingClientRect(), k = fr.width / B.VB[2];
  box.style.left = Math.max(8, Math.min(fr.width - 220, (x - B.VB[0]) * k - 110)) + 'px'; box.style.top = Math.max(8, Math.min(fr.height - 120, (y - B.VB[1]) * k - 130)) + 'px';
  box.classList.add('on'); say(t('msg.promo'));
  box.onclick = ev => { const bt = ev.target.closest('button'); if (!bt) return; box.classList.remove('on'); userMove(cand[+bt.dataset.n]); };
}

/* ---------------------------------------------------------------- animation */
const sleep = ms => new Promise(r => later(r, ms));
function anim(dur, f) { return new Promise(res => { const t0 = performance.now(); (function s(n) { const k = Math.min(1, (n - t0) / dur); f(k); if (k < 1) requestAnimationFrame(s); else res(); })(t0); }); }
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
async function animMove(m) {
  const el = pcEl[m.f]; if (!el) return; const tgt = pcEl[m.t];
  SV.querySelector('#gPcs').appendChild(el);
  const [x0, y0] = P(m.f), [x1, y1] = P(m.t), d = Math.hypot(x1 - x0, y1 - y0) / B.U, t = E.typeOf(G.s.b[m.f]);
  const jump = t === E.HO || (t === (G.s.o.em === 'swap' ? E.EL : E.BO)), dur = settings.anim ? 200 + d * 55 : 0, H = jump ? B.U * (.35 + d * .12) : B.U * .12;
  if (dur) await anim(dur, q => { const e = ease(q), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, z = Math.sin(Math.PI * q) * H, sc = 1 + z / B.U * .25; el.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - z).toFixed(1)}) scale(${sc.toFixed(3)})`); });
  el.setAttribute('transform', `translate(${x1.toFixed(1)} ${y1.toFixed(1)})`);
  if (tgt) { tgt.animate([{ opacity: 1, transform: tgt.getAttribute('transform') ? '' : '' }, { opacity: 0 }], { duration: 260 }); later(() => tgt.remove(), 250); }
  delete pcEl[m.f]; pcEl[m.t] = el; el.dataset.i = m.t;
  if (tgt) SND.cap(); else SND.place();
  if (settings.anim) await anim(120, q => { const s = 1 + Math.sin(q * Math.PI) * .06; el.setAttribute('transform', `translate(${x1.toFixed(1)} ${y1.toFixed(1)}) scale(${s.toFixed(3)} ${(2 - s).toFixed(3)})`); });
  el.setAttribute('transform', `translate(${x1.toFixed(1)} ${y1.toFixed(1)})`);
}
async function doMove(m) {
  busy = true; hintMark = null; marks(); tray();
  await animMove(m);
  const ev = E.apply(G.s, m); G.hist.push({ m: { f: m.f, t: m.t, pr: m.pr | 0 } });
  busy = false; build(); events(ev, m); return ev;
}
function events(ev, m) {
  if (!ev) return; const k = E.seatOf(G.s.b[m.t]);
  const kingCap = (ev.capv || []).concat(ev.boatv || []).find(v => E.typeOf(v) === E.K);
  if (ev.boat) { SND.boat(); flash(ev.boat, '#f6d27a'); toast(t('ev.boat'), 3000); }
  if (kingCap) { SND.king(); toast(t('ev.king', { p: t('c.' + E.seatOf(kingCap)) }), 2800); shake(); }
  if (ev.promo || ev.late) toast(t('ev.promo'), 1800);
  if (ev.throne !== undefined) { SND.throne(); toast(t('ev.throne', { p: t('c.' + ev.throne) }), 2800); flash([m.t], B.COL[ev.throne]); }
  if (ev.cmd !== undefined) { SND.throne(); toast(t('ev.cmd', { p: t('c.' + ev.cmd) }), 3000); }
  if (ev.swap) { SND.throne(); toast(t('ev.swap'), 3000); }
}
function flash(sqs, col) { const g = SV && SV.querySelector('#gTop'); if (!g) return; sqs.forEach(i => { const [x, y] = P(i), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', B.U * .4); c.setAttribute('fill', 'none'); c.setAttribute('stroke', col); c.setAttribute('stroke-width', 8); g.appendChild(c); c.animate([{ r: B.U * .3, opacity: 1 }, { r: B.U * .9, opacity: 0 }], { duration: 900 }); setTimeout(() => c.remove(), 950); }); }
function shake() { $('#frame').animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(5px,-2px)' }, { transform: 'translate(0,0)' }], { duration: 300 }); }
async function rollAnim(v) {
  SND.dice();
  if (settings.anim) { const F = E.FACES[G.s.o.dice]; const t0 = performance.now(); while (performance.now() - t0 < 620) { rolling = { v: [F[Math.random() * F.length | 0], F[Math.random() * F.length | 0]] }; tray(); await sleep(70); } }
  rolling = null;
}

/* ---------------------------------------------------------------- the flow */
async function userRoll() {
  if (!canAct() || G.s.ph !== 'roll' || rolling) return; busy = true;
  await rollAnim(); busy = false;
  const d = E.roll(G.s); G.hist.push({ r: d }); afterAct(true);
}
function userPass() { if (puzzle && !puzzle.ls) return puzzleEndTurn(); if (!canAct() || G.s.ph !== 'move') return; sel = -1; E.pass(G.s); G.hist.push({ p: 1 }); afterAct(); }
async function userMove(m) {
  if (puzzle && puzzle.ls) return lsMoved(m);
  if (puzzle) return puzzleMove(m);
  await doMove(m); afterAct();
}
function afterAct(rolled) {
  build(); update(); save();
  if (rolled && G.s.ph === 'move' && G.s.used.some(u => u === 2)) toast(t('msg.lost'), 1800);
  if (G.s.done) { G.over = true; update(); save(); finish(); return; }
  kick();
}
let tok = 0;
async function kick() {
  if (!G || G.over || puzzle || G.s.done) { update(); return; }
  const s = G.s, k = s.turn;
  if (isHuman(k)) { update(); return; }
  const my = ++tok; busy = true; update();
  if (s.ph === 'roll') { await sleep(300); if (my !== tok) return; await rollAnim(); if (my !== tok) return; const d = E.roll(G.s); G.hist.push({ r: d }); busy = false; build(); update(); save(); await sleep(380); if (my !== tok) return; if (G.s.done) return afterAct(); return kick(); }
  const t0 = Date.now(); const r = await ask({ cmd: 'think', s: E.toJSON(s), lv: G.lv });
  const wait = 350 - (Date.now() - t0); if (wait > 0) await sleep(wait);
  if (my !== tok || G.over) { busy = false; return; }
  for (const pm of (r.plan || [])) {
    const m = E.moves(G.s).find(x => x.f === pm.f && x.t === pm.t && (x.pr | 0) === (pm.pr | 0)); if (!m || G.s.turn !== k) break;
    await doMove(m); if (my !== tok) return; update(); save();
    if (G.s.done || G.s.turn !== k || G.s.ph !== 'move') break; await sleep(260);
  }
  if (!G.s.done && G.s.turn === k && G.s.ph === 'move') { E.pass(G.s); G.hist.push({ p: 1 }); }
  busy = false; afterAct();
}

/* ---------------------------------------------------------------- side panel */
function say(h) { $('#stMsg').innerHTML = h || ''; }
function update() {
  if (!G) return;
  const s = G.s; tray();
  const order = puzzle ? [puzzle.me] : [0, 1, 2, 3];
  $('#plCard').innerHTML = order.map(k => {
    const out = s.ctrl[k] < 0, cmd = !out && s.ctrl[k] !== k, kingLost = !E.kingOn(s, k);
    const sub = puzzle ? '' : G.mode === 'pvp' ? '' : isHuman(k) && G.human[k] ? '' : AIW() + ' ' + lvName(G.lv);
    const st = kingLost && out ? `<span class="pst out">${esc(t('st.out'))}</span>` : cmd ? `<span class="pst cmd">${esc(t('st.cmd', { p: t('c.' + s.ctrl[k]) }))}</span>` : '';
    const tm = s.team && !puzzle ? `<span class="tmk t${E.team(k)}"></span>` : '';
    return `<div class="pl-row${!s.done && s.turn === k ? ' on' : ''}${out ? ' dead' : ''}"><i class="dk" style="background:${B.COL[k]}"></i>${tm}<span class="nm">${esc(seatName(k))}${sub ? `<small>${esc(sub)}</small>` : ''}${st}</span>${puzzle ? '' : `<span class="lf">${esc(t('pts', { n: s.pts[k] }))}</span>`}<i class="tm"></i></div>`;
  }).join('') + (s.team && !puzzle ? (() => {   // (2026-12-05) the partnership game: the two teams' totals — points and the result are the team's
    const us = G.mode === 'pvp' ? -1 : E.team(G.me), sum = x => [0, 1, 2, 3].filter(k => E.team(k) === x).reduce((a, k) => a + s.pts[k], 0);
    return `<div class="pl-tot">${[us < 0 ? 1 : us, us < 0 ? 0 : 1 - us].map(x => `<span>${[0, 1, 2, 3].filter(k => E.team(k) === x).map(k => `<i style="background:${B.COL[k]}"></i>`).join('')}${esc(us < 0 ? t('team.' + x) : x === us ? t('duo.us') : t('duo.them'))}<b>${esc(t('pts', { n: sum(x) }))}</b></span>`).join('')}</div>`; })() : '');
  $('#stRule').textContent = t('rule.' + s.rule);
  $('#stMoves').textContent = puzzle ? '' : t('moves', { n: Math.floor(s.nt / 4) + 1 });
  if (!puzzle) {
    if (s.done) say('');
    else if (busy && !isHuman(s.turn)) say(`<span style="color:${B.COL[s.turn]}">●</span> ${esc(t('turn', { p: seatName(s.turn) }))} · ${esc(t('think'))}`);
    else if (isHuman(s.turn)) say(`<span style="color:${B.COL[s.turn]}">●</span> ${esc(t('turn', { p: seatName(s.turn) }))} · ${esc(s.ph === 'roll' ? t('msg.roll') : sel >= 0 ? t('msg.dest') : t('msg.pick'))}`);
  }
  if (G.rated) { const o = rtLoad(); $('#rtCard').innerHTML = `${esc(t('mode.rated'))} · <b>${o.r}</b> <span>vs ${esc(lvName(G.lv))}</span>${window.Placement ? Placement.badge(o) : ''}`; }
  $('#btnUndo').disabled = !!puzzle || !!G.rated || busy || !undoPoint();
  $('#btnHint').disabled = puzzle ? (busy || puzzle.done) : (!!G.rated || G.over || busy || !isHuman(s.turn) || s.ph !== 'move');
  $('#btnResign').disabled = !!puzzle || G.over || G.mode === 'pvp' && busy || !G.hist.length && !G.rated;
  marks();
}
// the undo point: just after the roll of the latest turn a human played (the dice stay as thrown)
function undoPoint() {
  if (!G || !G.hist.length) return 0;
  const s = E.fromJSON(G.s0), marksAt = [];
  for (let i = 0; i < G.hist.length; i++) { const h = G.hist[i]; if (h.r) { E.roll(s, h.r); if (isHumanIn(s, s.turn)) marksAt.push(i + 1); } else if (h.m) { const m = E.moves(s).find(x => x.f === h.m.f && x.t === h.m.t && (x.pr | 0) === (h.m.pr | 0)); if (s.o.dice === 'none' && isHumanIn(s, s.turn)) marksAt.push(i); if (m) E.apply(s, m); } else if (h.p) { if (s.o.dice === 'none' && isHumanIn(s, s.turn)) marksAt.push(i); E.pass(s); } }
  for (let j = marksAt.length - 1; j >= 0; j--) if (marksAt[j] < G.hist.length) return marksAt[j];
  return 0;
}
const isHumanIn = (s, k) => !!G.human[s.ctrl[k] >= 0 ? s.ctrl[k] : k];

/* ---------------------------------------------------------------- undo / hint / resign */
function undo() {
  if (!G || busy || puzzle || G.rated) return; const k = undoPoint(); if (!k) return;
  tok++; G.hist.length = k; G.over = false; replay(); sel = -1; hintMark = null; build(); update(); save(); kick();
}
async function hint() {
  if (puzzle && puzzle.ls) return lsHint();
  if (puzzle) return puzzleHint();
  if (!canAct() || G.rated || G.s.ph !== 'move') return; busy = true; update();
  const r = await ask({ cmd: 'think', s: E.toJSON(G.s), lv: E.LV_MAX, ms: 1200 }); busy = false;
  const m = r.plan && r.plan[0]; if (m) { hintMark = { f: m.f, t: m.t }; toast(t('msg.hint'), 2600); } update();
}
function resign() {
  if (!G || G.over || puzzle) return;
  const go = () => { tok++; busy = false; G.over = true; const k = G.mode === 'pvp' ? G.s.turn : G.me; G.s.done = G.s.team ? { win: 1 - E.team(k), why: 'resign', lost: k } : { win: -1, why: 'resign', lost: k, rank: E.ranking(G.s).filter(x => x !== k).concat([k]) }; save(); finish(); update(); };
  if (window.Resign) Resign.confirm({ lang: LANG }).then(ok => { if (ok) go(); }); else go();
}

/* ---------------------------------------------------------------- end of the game */
function finish() {
  const s = G.s, d = s.done; build();
  let meWon = false, title = '', ranks = '';
  if (s.team) {
    const w = d.win, names = tm => t('team.' + tm);
    meWon = G.mode !== 'pvp' && !d.draw && w === E.team(G.me);
    title = d.draw ? t('res.draw') : G.mode === 'pvp' ? t('res.winner', { p: names(w) }) : meWon ? t('res.win') : t('res.lose');
    ranks = [0, 1].map(tm => `<div class="${!d.draw && tm === w ? 'me' : ''}"><b>${!d.draw && tm === w ? '🏆' : ''}</b><i style="background:${B.COL[tm]}"></i><i style="background:${B.COL[tm + 2]}"></i>${esc(names(tm))}<span>${esc(t('pts', { n: s.pts[tm] + s.pts[tm + 2] }))}</span></div>`).join('');
  } else {
    const rk = d.rank || E.ranking(s); meWon = G.mode !== 'pvp' && rk[0] === G.me && !d.draw;
    title = d.draw ? t('res.draw') : G.mode === 'pvp' ? t('res.winner', { p: t('c.' + rk[0]) }) : meWon ? t('res.win') : t('res.lose');
    ranks = rk.map((k, i) => `<div class="${k === G.me && G.mode !== 'pvp' ? 'me' : ''}"><b>${esc(t('res.rank', { i: i + 1 }))}</b><i style="background:${B.COL[k]}"></i>${esc(seatName(k))}<span>${esc(t('pts', { n: s.pts[k] }))}</span></div>`).join('');
  }
  const meLost = G.mode !== 'pvp' && !meWon && !d.draw;
  $('#resBadge').textContent = d.draw ? '🤝' : meLost ? '…' : '🏆';
  $('#resTitle').textContent = title;
  const wk = d.why === 'kings' && !s.team ? 'last' : d.why || 'kings', wn = d.win < 0 ? '' : s.team ? t('c.' + d.win) + (/^(ja|zh)/.test(LANG) ? '・' : ' & ') + t('c.' + (d.win + 2)) : t('c.' + d.win);   // (2026-12-04 review: say who did it — the loser saw "took both enemy kings")
  $('#resSub').textContent = t('why.' + wk, { w: wn });
  $('#resRanks').innerHTML = ranks;
  if (G.rated && !G.rated.done) {
    const o = rtLoad(), old = o.r, sc = d.draw ? .5 : meWon ? 1 : 0, pl = window.Placement && Placement.on(o) ? Placement.record(o, G.rated.or, sc) : null;
    const ea = 1 / (1 + Math.pow(10, (G.rated.or - o.r) / 400)), K = o.n < 10 ? 32 : 16, now = pl ? pl.r : Math.max(0, Math.round(old + K * (sc - ea)));
    o.r = now; o.n++; if (sc === 1) o.w++; else if (sc === 0) o.l++; else o.d = (o.d || 0) + 1;
    o.hist.push({ t: Date.now(), lv: G.lv, or: G.rated.or, s: sc, d: now - old, r: now, via: '2d' }); if (o.hist.length > 100) o.hist = o.hist.slice(-100); rtSave(o);
    G.rated.done = { old, now, pl }; if (pl && pl.final && window.Placement) Placement.reveal(o, lvName(G.lv));
    $('#resSub').textContent += ' · ' + t('rt.rate', { r: now }) + ` (${now - old >= 0 ? '+' : ''}${now - old})`; save();
  }
  if (G.mode !== 'pvp' && window.GameRecord && !G.recorded) { G.recorded = 1; try { GameRecord.add({ mode: G.rated ? 'rated' : 'ai', res: d.draw ? 'd' : meWon ? 'w' : 'l', side: G.me, opp: 'AI ' + lvName(G.lv), key: (G.rated ? 'rated:' : 'ai:') + G.lv, n: G.hist.length, why: $('#resSub').textContent, variant: s.rule }); } catch (e) {} }
  if (meLost) { SND.lose(); shake(); } else { SND.win(); confetti(); }
  const g0 = G; setTimeout(() => { if (G === g0 && G.over && !puzzle) show('#resultOverlay'); }, 1000);
}
function confetti() { const c = $('#confetti'); let h = ''; for (let i = 0; i < 46; i++) h += `<i style="left:${Math.random() * 100}%;background:${B.COL[i % 4] === '#2a2623' ? '#f6d27a' : B.COL[i % 4]};animation-delay:${(Math.random() * .5).toFixed(2)}s;animation-duration:${(1.2 + Math.random()).toFixed(2)}s"></i>`; c.innerHTML = h; setTimeout(() => c.innerHTML = '', 2600); }

/* ---------------------------------------------------------------- new-game dialog */
let draft = null;
const ruleArt = rule => { const s = E.newGame(rule); return B.svg(s, { look: settings.bd, mini: true }) ; };
function openNew() { draft = Object.assign({}, settings); renderNew(); show('#newOverlay'); }
function renderNew() {
  const d = draft, rated = d.mode === 'rated', R = E.RULES[d.rule] || E.RULES.biruni;
  $('#ngRules').innerHTML = E.RULE_ORDER.map(r => `<button type="button" class="ngt-gcard${r === d.rule ? ' sel' : ''}" data-r="${r}"><span class="gart">${ruleArt(r)}</span><b>${esc(t('rule.' + r))}</b><p>${esc(t('rule.' + r + '.d'))}</p></button>`).join('');
  $('#ngRules').closest('.field').classList.toggle('hidden', rated);
  $$('#segModeB button').forEach(b => b.classList.toggle('sel', b.dataset.v === d.mode));
  $('#fLevel').classList.toggle('hidden', d.mode !== 'ai'); $('#lvRange').max = E.LV_MAX; $('#lvRange').value = d.lv; $('#lvName').textContent = lvName(d.lv);
  $('#fRated').classList.toggle('hidden', !rated); $('#rtNote').textContent = t('rt.d') + ' ' + t('rt.rate', { r: rtLoad().r });
  $('#rtRs').innerHTML = rated && window.Placement ? Placement.resetBtn({ key: RT_STORE, start: 1000, after: renderNew, live: () => !!(G && G.rated && !G.over && !puzzle) }) : '';   // (レートのリセット 2026-12-09)
  $('#swColor').innerHTML = [3, 0, 1, 2].map(k => `<button data-v="${k}" class="${k === d.color ? 'sel' : ''}" title="${esc(t('c.' + k))}"><i style="background:${B.COL[k]}"></i><span>${esc(t('c.' + k))}</span></button>`).join('');
  $('#fColor').classList.toggle('hidden', rated);
  $('#fAlly').classList.toggle('hidden', d.mode !== 'ai' || !R.team);
  $$('#segAlly button').forEach(b => b.classList.toggle('sel', b.dataset.v === d.ally));
  $('#fHouse').classList.toggle('hidden', rated);
  const promo = d.promo || R.o.promo;
  $$('#segPromo button').forEach(b => b.classList.toggle('sel', b.dataset.v === promo)); $('#promoNote').textContent = t('promo.' + promo + '.d');
  $$('#segEm button').forEach(b => b.classList.toggle('sel', b.dataset.v === d.em)); $('#emNote').textContent = t('em.' + d.em + '.d');
  $('#chkSwap').checked = !!d.swap; $('#fSwap').classList.toggle('hidden', !R.team);
  $('#segCap').innerHTML = E.HOUSE.cap.map(c => `<button data-v="${c}" class="${c === d.cap ? 'sel' : ''}">${esc(t('cap.n', { n: c }))}</button>`).join('');
  // (2026-12-04) the Atlas 3D table's board and pieces (the same keys as atlas/tables3d.js: atlas-chaturaji-look / -pc3)
  const lg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const b3 = lg('atlas-chaturaji-look') || 'sandal', p3 = lg('atlas-chaturaji-pc3') || 'lac';
  $('#bd3Row').innerHTML = LOOK3.map(l => `<button data-v="${l}" class="${l === b3 ? 'sel' : ''}"><span class="sw"><img src="../../atlas/img/boardic-chaturaji-${l}.webp?v=3" alt="" loading="lazy"></span>${esc(t('b3.' + l))}</button>`).join('');
  $('#pc3Row').innerHTML = SET3.map(l => `<button data-v="${l}" class="${l === p3 ? 'sel' : ''}"><span class="sw"><img src="../../atlas/img/pc3-chaturaji-${l}.webp?v=3" alt="" loading="lazy"></span>${esc(t('p3.' + l))}</button>`).join('');
  $('#bdRow').innerHTML = B.LOOKS.map(l => `<button data-v="${l}" class="${l === settings.bd ? 'sel' : ''}"><span class="sw">${B.svg(E.newGame('biruni'), { look: l, mini: true })}</span>${esc(t('bd.' + l))}</button>`).join('');
}
$('#ngRules').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; draft.rule = b.dataset.r; draft.promo = ''; draft.swap = E.RULES[draft.rule].o.swap; renderNew(); };
$('#segModeB').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.mode = b.dataset.v; renderNew(); };
$('#lvRange').oninput = e => { draft.lv = +e.target.value; $('#lvName').textContent = lvName(draft.lv); };
$('#swColor').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.color = +b.dataset.v; renderNew(); };
$('#segAlly').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.ally = b.dataset.v; renderNew(); };
$('#segPromo').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.promo = b.dataset.v; renderNew(); };
$('#segEm').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.em = b.dataset.v; renderNew(); };
$('#chkSwap').onchange = e => { draft.swap = e.target.checked ? 1 : 0; };
$('#segCap').onclick = e => { const b = e.target.closest('button'); if (!b) return; draft.cap = +b.dataset.v; renderNew(); };
const LOOK3 = ['sandal', 'sadeli', 'marble', 'cloth', 'bidri', 'sandstone'], SET3 = ['lac', 'bone', 'brass', 'gem', 'meena', 'silver'];
for (const [row, key] of [['#bd3Row', 'atlas-chaturaji-look'], ['#pc3Row', 'atlas-chaturaji-pc3']]) $(row).onclick = e => { const b = e.target.closest('button'); if (!b) return; try { localStorage.setItem(key, b.dataset.v); } catch (er) {} renderNew(); };
$('#bdRow').onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.bd = draft.bd = b.dataset.v; document.documentElement.dataset.bd = settings.bd; save(); if (G) build(); renderNew(); };
$('#btnCancelNew').onclick = () => hide('#newOverlay');
$('#btnStartNew').onclick = () => {
  ['rule', 'mode', 'lv', 'color', 'ally', 'promo', 'em', 'swap', 'cap'].forEach(k => settings[k] = draft[k]); save(); hide('#newOverlay'); if (puzzle) quitPuzzle(true);
  if (settings.mode === 'rated' && window.Placement && Placement.gate(rtLoad(), rtSave, () => { tok++; newGame(); })) return;
  tok++; newGame();
};

/* ---------------------------------------------------------------- puzzles (PZBook) */
let PUZZLES = null;
const pzReady = fetch('puzzles.json?v=2').then(r => r.json()).then(d => (PUZZLES = d)).catch(() => null);
const GRPS = ['attack', 'defend'];
const PZ_IC = {
  king: '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 0 1 14 0z"/><path d="M12 5V3M12 12v7M8 19h8"/></svg>',
  max: '<svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="4"/><circle cx="15" cy="14" r="5"/><path d="M4 20h16"/></svg>',
  boat: '<svg viewBox="0 0 24 24"><path d="M3 13h18c-1 4-4 6-9 6s-8-2-9-6z"/><path d="M12 13V4l6 7h-6"/></svg>',
  safe: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/></svg>',
  attack: '<svg viewBox="0 0 24 24"><path d="M4 20 15 9M14 4h6v6M9 15l-3-3"/></svg>',
  defend: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/></svg>',
};
const pzKey = (T, j) => T.id + ':' + j;
function pzRecMap() { try { return JSON.parse(localStorage.getItem(PZS) || '{}') || {}; } catch (e) { return {}; } }
const pzRecs = (T, m) => T.list.map((_, j) => (m || pzRecMap())[pzKey(T, j)] || 0);
function pzStateOf(P) { const s = E.newGame('biruni', P.o || null); s.b = Int8Array.from(P.b); s.turn = P.me; s.ph = 'roll'; s.ctrl = [0, 1, 2, 3].map(k => E.kingOn(s, k) ? k : -1); if (s.ctrl[P.me] < 0) s.ctrl[P.me] = P.me; s.kc = s.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s, P.d); return s; }
const pzThumb = P => B.svg({ b: P.b }, { mini: true, look: settings.bd, rot: -90 * P.me });
const thName = T => t('pz.th.' + T.id), thSub = T => t('pz.th.' + T.id + '.sub');
const pzGoal = P => P.g === 'max' ? t('pz.goal.max', { n: P.n }) : t('pz.goal.' + P.g);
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
function enterPuzzle(P, pz) {
  hide('#puzzleOverlay'); hide('#resultOverlay'); tok++; busy = false;
  const s = pzStateOf(P);
  G = { s, s0: null, hist: [], mode: 'puzzle', lv: 1, human: [0, 1, 2, 3].map(k => k === P.me), me: P.me, over: false };
  puzzle = Object.assign({ P, me: P.me, hinted: false, failed: false, answered: false, solved: false, done: false, hl: 0, got: 0, ev: [] }, pz);
  document.body.classList.add('in-puzzle'); document.body.classList.remove('rated', 'in-lesson'); sel = -1; hintMark = null; say('');
  build(); update(); renderPuzzleCard(); pzStatus(esc(t('pz.start')));
}
function startPuzzle(i, j) { const T = PUZZLES.themes[i]; PZBook.lastSet(PZ_LAST, i); enterPuzzle(T.list[j], { L: i, j, T }); }
const PZ_CAP = { ja: ['ヒント', 'やり直し', '答え', '一覧', 'パズルをやめる'], en: ['Hint', 'Retry', 'Answer', 'List', 'Quit puzzles'], zh: ['提示', '重试', '答案', '列表', '退出谜题'], 'zh-TW': ['提示', '重試', '答案', '列表', '退出謎題'], ko: ['힌트', '다시', '정답', '목록', '퍼즐 그만'], es: ['Pista', 'Otra vez', 'Solución', 'Lista', 'Salir'], fr: ['Indice', 'Rejouer', 'Solution', 'Liste', 'Quitter'], pt: ['Dica', 'De novo', 'Solução', 'Lista', 'Sair'], de: ['Tipp', 'Nochmal', 'Lösung', 'Liste', 'Beenden'], hi: ['संकेत', 'फिर से', 'उत्तर', 'सूची', 'छोड़ें'], ar: ['تلميح', 'أعد', 'الحل', 'القائمة', 'خروج'], ru: ['Подсказка', 'Ещё раз', 'Ответ', 'Список', 'Выйти'], id: ['Petunjuk', 'Ulangi', 'Jawaban', 'Daftar', 'Keluar'], tr: ['İpucu', 'Tekrar', 'Çözüm', 'Liste', 'Çık'] };
function renderPuzzleCard() {
  const p = puzzle; if (!p || p.ls) return; const C = PZ_CAP[LANG] || PZ_CAP.en;
  ['#pzHint', '#pzRetry', '#pzAnswer', '#pzList'].forEach((k, i) => { $(k + ' span').textContent = C[i]; }); $('#pzQuitL').textContent = C[4];
  $('#pzStep').textContent = `${thName(p.T)} · ${PZBook.t('stage', { n: Math.floor(p.j / PZBook.STAGE) + 1 })} · No.${p.j + 1}`;
  $('#pzTitle').textContent = pzGoal(p.P); $('#pzNo').textContent = t('pz.moves', { m: p.ev.length, n: 2 });
  const st = pzRecMap()[pzKey(p.T, p.j)] || 0; $('#pzStars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
  $('#pzNext').disabled = p.j + 1 >= p.T.list.length || !(p.solved || p.answered || PZBook.isOpen(pzRecs(p.T), p.j + 1));
  $('#pzNext').classList.toggle('go', !!(p.solved || p.answered));
  $('#pzRetry').disabled = busy || !p.ev.length && !p.done; $('#pzHint').disabled = busy || p.solved || p.answered; $('#pzAnswer').disabled = busy || p.answered;
}
function pzStatus(h) { $('#pzStatus').innerHTML = h; }
// the goal: king — an enemy king taken · max — the points reached · boat — the boat triumph · safe — at the end of the turn no enemy piece attacks your king
function pzCheck(final) {
  const p = puzzle, P = p.P, s = G.s;
  if (P.g === 'king') return p.ev.some(e => (e.capv || []).concat(e.boatv || []).some(v => E.typeOf(v) === E.K));
  if (P.g === 'max') return p.got >= P.n;
  if (P.g === 'boat') return p.ev.some(e => e.boat);
  if (P.g === 'safe') { if (!final) return false; const k = E.kingSq(s, p.me); if (k < 0) return false; for (let i = 0; i < 64; i++) { const v = s.b[i]; if (!v || E.friend(s, E.seatOf(v), p.me) || s.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(s, i, []).includes(k)) return false; } return true; }
  return false;
}
async function puzzleMove(m) {
  const p = puzzle; const ev = await doMove(m); p.ev.push(ev); p.got += ((ev.capv || []).concat(ev.boatv || [])).reduce((a, v) => a + E.VAL[E.typeOf(v)], 0);
  // the enemies never play: keep the turn on you
  const over = G.s.turn !== p.me || G.s.ph !== 'move' || G.s.done || p.ev.length >= 2;
  if (pzCheck(over)) return pzSolved();
  if (over) pzEnd(); else { update(); renderPuzzleCard(); }
}
function pzSolved() {
  const p = puzzle; p.done = true; G.over = true; hintMark = null;
  if (p.answered) { pzStatus(esc(t('pz.shown'))); update(); renderPuzzleCard(); return; }
  p.solved = true; SND.ok(); confetti(); const stars = PZBook.starsFor(p), mm = pzRecMap(), k = pzKey(p.T, p.j), before = pzRecs(p.T, mm); if (!mm[k] || mm[k] < stars) mm[k] = stars;
  try { localStorage.setItem(PZS, JSON.stringify(mm)); } catch (e) {}
  const after = pzRecs(p.T, mm); pzStatus(`<b class="ok">${esc(t('pz.solved'))}</b>` + PZBook.solved({ stars, recs: after, j: p.j, events: PZBook.events(before, after, p.j) }));
  update(); renderPuzzleCard();
}
function pzEnd() { const p = puzzle; p.done = true; p.failed = true; G.over = true; SND.soft(); pzStatus(esc(t('pz.miss'))); update(); renderPuzzleCard(); }
function puzzleEndTurn() { const p = puzzle; if (!p || p.done || busy) return; if (pzCheck(true)) return pzSolved(); pzEnd(); }
async function puzzleHint() {
  const p = puzzle; if (!p || busy || p.solved) return; p.hinted = true; p.hl = Math.min(3, p.hl + 1);
  if (p.hl === 1) { pzStatus(esc(t('pz.hint1'))); renderPuzzleCard(); return; }
  const m = p.P.s[p.ev.length] || p.P.s[0]; if (m) { hintMark = { f: m.f, t: p.hl >= 3 ? m.t : -1 }; pzStatus(esc(t(p.hl >= 3 ? 'pz.hint3' : 'pz.hint2'))); }
  update(); renderPuzzleCard();
}
function pzReset() { if (!puzzle || busy) return; const p = puzzle; tok++; G.s = pzStateOf(p.P); G.over = false; p.ev = []; p.got = 0; p.done = false; sel = -1; hintMark = null; p.hl = 0; build(); update(); renderPuzzleCard(); pzStatus(esc(t('pz.start'))); }
async function showAnswer() {
  if (!puzzle || busy) return; puzzle.answered = true; pzReset(); const p = puzzle;
  for (const m0 of p.P.s) { await sleep(420); const m = E.moves(G.s).find(x => x.f === m0.f && x.t === m0.t && (x.pr | 0) === (m0.pr | 0)); if (!m) break; const ev = await doMove(m); p.ev.push(ev); }
  p.done = true; G.over = true; update(); renderPuzzleCard(); pzStatus(esc(t('pz.shown')));
}
$('#pzHint').onclick = () => puzzleHint();
$('#pzRetry').onclick = () => { if (puzzle && !puzzle.ls) { puzzle.failed = puzzle.failed || puzzle.ev.length > 0; pzReset(); } };
$('#pzAnswer').onclick = showAnswer;
$('#pzNext').onclick = () => { if (puzzle && puzzle.T) startPuzzle(puzzle.L, puzzle.j + 1); };
$('#pzList').onclick = () => { if (puzzle && puzzle.T) openPzGrid(puzzle.L, puzzle.j); else openPuzzles(); };
function quitPuzzle(noLoad) { puzzle = null; lsMk = null; LSN = null; tok++; busy = false; clearTimeout(lsAutoT); document.body.classList.remove('in-puzzle', 'in-lesson'); if (!noLoad) loadSaved(); }
$('#pzQuit').onclick = () => quitPuzzle();
function backToBoard() { $$('.overlay.show').forEach(o => o.classList.remove('show')); if (puzzle) quitPuzzle(); }
{ const h = $('.brand h1.to-board'); if (h) { h.addEventListener('click', backToBoard); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); backToBoard(); } }); } }
function selTab(v) { $$('.ls-tabs').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === v))); }
function learn(v, view) {
  if (v !== 'rules' && window.ChtRules) ChtRules.stop();
  ['#rulesView', '#lsListView', '#pzListView', '#pzGridView'].forEach(x => { $(x).hidden = x !== (v === 'rules' ? '#rulesView' : view); });
  selTab(v); show('#puzzleOverlay');
}
$$('.ls-tabs').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.classList.contains('sel')) return; if (b.dataset.v === 'rules') openRules(); else if (b.dataset.v === 'lesson') openLessons(); else openPuzzles(); }));
function openRules() { if (window.ChtRules) ChtRules.open(); }

/* ---------------------------------------------------------------- lessons (lessons.json + lessons.js: concept → practice)
   Each lesson: the idea on its first position (intro), then five problems, easier → harder. A problem is one turn with the
   dice given; the first move is judged at once (ChtLessons.say: what the move did on the board), then the position comes
   back with the right move green and yours red. Right → on to the next problem by itself after a moment (a tap stops it). */
const LX = (k, v) => window.ChtLessons ? ChtLessons.t(LANG, k, v) : k;
let lessonsData = null, lsAutoT = 0, LSN = null;
const lsReady = () => lessonsData ? Promise.resolve(lessonsData) : fetch('lessons.json?v=1').then(r => r.json()).then(d => (lessonsData = d)).catch(() => null);
async function openLessons() {
  const d = await lsReady(); if (!d || !window.ChtLessons) { toast(t('msg.loadfail')); return; }
  const pr = ChtLessons.progress(); let h = `<h2 class="ls-h">${esc(LX('ls.title'))}</h2><p class="ls-lead">${esc(LX('ls.lead'))}</p>`;
  for (const c of ['basic', 'strategy']) {
    h += `<h4 class="ls-course">${esc(LX('course.' + c))}</h4><div class="ls-list">`;
    d.steps.forEach((L, i) => { if (L.course !== c) return; const st = pr[L.id]; const P = L.problems[0];
      h += `<button class="ls-item" data-i="${i}"><span class="no">${i + 1}</span><span class="th">${L.icon ? ChtLessons.icon(L) : B.svg({ b: P.b }, { mini: true, look: settings.bd, rot: -90 * P.me })}</span><span class="tx"><b>${esc(LX('ls.' + L.id + '.title'))}</b><small>${esc(LX('ls.' + L.id + '.sub'))}</small></span><span class="st ${st && st.clear ? 'ok' : st ? 'try' : ''}">${st ? esc(LX(st.clear ? 'ls.done' : 'ls.try')) + (st.best ? ' ' + st.best + '/5' : '') : ''}</span></button>`; });
    h += '</div>';
  }
  $('#lsBody').innerHTML = h;
  $('#lsBody').querySelectorAll('.ls-item').forEach(b => b.onclick = () => startLesson(+b.dataset.i));
  learn('lesson', '#lsListView');
}
$('#lsClose').onclick = () => hide('#puzzleOverlay');
function lsBoard(P) {
  const s = pzStateOf(P); tok++; busy = false;
  G = { s, s0: null, hist: [], mode: 'puzzle', lv: 1, human: [0, 1, 2, 3].map(k => k === P.me), me: P.me, over: false };
  puzzle = { P, me: P.me, ls: true, ev: [] }; sel = -1; hintMark = null; say(''); build(); update();
}
function startLesson(i) {
  const L = lessonsData.steps[i]; if (!L) return;
  hide('#puzzleOverlay'); hide('#resultOverlay'); if (!puzzle) save();
  LSN = { i, L, k: -1, res: [] }; lsMk = null; clearTimeout(lsAutoT);
  document.body.classList.add('in-puzzle', 'in-lesson'); document.body.classList.remove('rated');
  lsBoard(L.problems[0]); G.over = true; lsMk = { rings: L.problems[0].ring || [] }; update(); lsCard();
}
function lsCard() {
  const S = LSN; if (!S) return; const L = S.L, n = L.problems.length;
  $('#lsQuitL').textContent = LX('ls.quit'); $('#lsHint span').textContent = LX('ls.hint'); $('#lsList span').textContent = LX('ls.list');
  $('#lsStep').textContent = `${LX('course.' + L.course)} · ${S.i + 1}. ${LX('ls.' + L.id + '.title')}`;
  $('#lsDots').innerHTML = L.problems.map((_, j) => `<i class="${S.res[j] === true ? 'ok' : S.res[j] === false ? 'ng' : ''}${j === S.k ? ' on' : ''}"></i>`).join('');
  const over = S.k >= n;
  if (S.k < 0) { $('#lsTitle').textContent = LX('ls.' + L.id + '.title'); $('#lsNo').textContent = ''; $('#lsText').innerHTML = esc(LX('ls.' + L.id + '.intro')); $('#lsNext span').textContent = LX('ls.start'); }
  else if (over) { const k = S.res.filter(x => x).length; $('#lsTitle').textContent = LX('ls.' + L.id + '.title'); $('#lsNo').textContent = ''; $('#lsText').innerHTML = `<b class="${k >= 4 ? 'ok' : ''}">${esc(LX(k >= 4 ? 'ls.pass' : 'ls.fail', { k, n }))}</b>`; $('#lsNext span').textContent = LX(k >= 4 && S.i + 1 < lessonsData.steps.length ? 'ls.next' : 'ls.again'); }
  else { $('#lsTitle').textContent = LX('ls.' + L.id + '.goal'); $('#lsNo').textContent = LX('ls.q', { i: S.k + 1, n }); if (S.res[S.k] === undefined && !S.said) $('#lsText').innerHTML = ''; $('#lsNext span').textContent = LX(S.k + 1 < n ? 'ls.next' : 'ls.result'); }
  $('#lsHint').disabled = !(S.k >= 0 && !over && S.res[S.k] === undefined) || busy;
  $('#lsNext').disabled = S.k >= 0 && !over && S.res[S.k] === undefined;
}
function lsGo() {
  const S = LSN; if (!S) return; clearTimeout(lsAutoT); const n = S.L.problems.length;
  if (S.k >= n) { const k = S.res.filter(x => x).length; if (k >= 4 && S.i + 1 < lessonsData.steps.length) startLesson(S.i + 1); else startLesson(S.i); return; }
  S.k++; S.said = false; lsMk = null;
  if (S.k >= n) { const k = S.res.filter(x => x).length; ChtLessons.save(S.L.id, k, n); if (k >= 4) { SND.win(); confetti(); } G.over = true; update(); lsCard(); return; }
  lsBoard(S.L.problems[S.k]); lsCard();
}
$('#lsNext').onclick = () => lsGo();
$('#lsList').onclick = () => openLessons();
$('#lsQuit').onclick = () => quitPuzzle();
function lsHint() {
  const S = LSN; if (!S || S.k < 0 || S.res[S.k] !== undefined) return; const P = S.L.problems[S.k];
  lsMk = { rings: ChtLessons.hintPts(P) }; S.hinted = true; marks(); $('#lsText').innerHTML = esc(LX('ls.' + S.L.id + '.hint')); S.said = true;
}
$('#lsHint').onclick = () => lsHint();
async function lsMoved(m) {
  const S = LSN; if (!S || S.k < 0) return; const P = S.L.problems[S.k]; lsMk = null;
  const before = E.clone(G.s); await doMove(m); G.over = true; update();
  const r = ChtLessons.say(E, S.L.id, P, before, m, LANG); S.res[S.k] = r.right; S.said = true;
  if (r.right) SND.ok(); else SND.soft();
  $('#lsText').innerHTML = r.html; lsCard();
  const k0 = S.k;
  setTimeout(() => { if (LSN !== S || S.k !== k0) return; lsBoard(P); G.over = true; lsMk = { ok: [P.best], ng: r.right ? [] : [m] }; marks(); update(); lsCard(); }, 900);
  if (r.right) { const stop = () => { clearTimeout(lsAutoT); document.removeEventListener('pointerdown', stop, true); }; lsAutoT = setTimeout(() => { document.removeEventListener('pointerdown', stop, true); if (LSN === S && S.k === k0) lsGo(); }, 3200); setTimeout(() => document.addEventListener('pointerdown', stop, true), 0); }
}

/* ---------------------------------------------------------------- the rest */
function loadSaved() {
  let ok = false;
  try { const g = saved.game || (JSON.parse(localStorage.getItem(STORE) || '{}').game); if (g && g.s0) { G = { s: null, s0: g.s0, hist: g.hist || [], mode: g.mode, lv: g.lv, human: g.human, me: g.me, over: !!g.over, rated: g.rated }; replay(); if (G.over && !G.s.done) G.s.done = g.done; ok = true; } } catch (e) { ok = false; }
  saved = {};
  if (!ok) { newGame({ mode: settings.mode === 'rated' ? 'ai' : settings.mode }); return; }
  document.body.classList.toggle('rated', !!G.rated); build(); update(); later(kick, 400);
}
function toast(m, ms) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 2000); }
function show(s) { $(s).classList.add('show'); }
function hide(s) { $(s).classList.remove('show'); }
$('#btnNew').onclick = openNew; $('#btnUndo').onclick = undo; $('#btnHint').onclick = hint; $('#btnPuzzle').onclick = openPuzzles; $('#btnLesson').onclick = () => openLessons(); $('#btnRules').onclick = openRules; $('#btnResign').onclick = resign;
$('#resClose').onclick = () => hide('#resultOverlay'); $('#resNew').onclick = () => { hide('#resultOverlay'); openNew(); }; $('#resAgain').onclick = () => { hide('#resultOverlay'); tok++; if (G && G.rated && window.Placement && Placement.gate(rtLoad(), rtSave, () => newGame({ mode: 'rated' }))) return; newGame({ mode: G && G.mode !== 'puzzle' ? G.mode : settings.mode }); };
['#newOverlay', '#resultOverlay', '#puzzleOverlay'].forEach(s => $(s).addEventListener('click', e => { if (e.target === $(s)) { if (s === '#puzzleOverlay' && window.ChtRules) ChtRules.stop(); hide(s); } }));
$('#btnSound').onclick = () => { settings.sound = !settings.sound; $('#btnSound').classList.toggle('off', !settings.sound); save(); };
$('#btnSound').classList.toggle('off', !settings.sound);
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if ($$('.overlay.show').length) { if (e.key === 'Escape') $$('.overlay.show').forEach(o => o.classList.remove('show')); return; }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' || e.key === 'Backspace') { e.preventDefault(); undo(); } else if (e.key === 'h') hint(); else if (e.key === ' ' && G && G.s.ph === 'roll' && canAct()) { e.preventDefault(); userRoll(); } else if (e.key === 'Escape' && sel >= 0) { sel = -1; marks(); }
});
function applyI18n() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); }); $$('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  if (window.Resign) { $('#btnResignL').textContent = Resign.label(LANG); $('#btnResign .rsg-ic').innerHTML = Resign.icon; $('#btnResign').title = Resign.label(LANG); }
  document.title = t('title') + ' — ' + t('series'); $('#langSel').value = LANG;
  if (window.Placement && Placement.setLang) Placement.setLang(() => LANG);
}
$('#langSel').onchange = e => { LANG = e.target.value; try { localStorage.setItem('aicoding-lang', LANG); } catch (x) {} save(); applyI18n(); if (G) { build(); update(); } if (puzzle && puzzle.ls) lsCard(); else if (puzzle) renderPuzzleCard(); if (HB && HB.relabel) HB.relabel(); };
if (window.GameRecord) GameRecord.init({ game: 'chaturaji', lang: () => LANG, menu: '.controls', sides: () => [0, 1, 2, 3].map(k => t('c.' + k)), variant: () => ({ k: G && G.s ? G.s.rule : 'biruni', n: G && G.s ? t('rule.' + G.s.rule) : '' }), defVariant: 'biruni' });
const HB = window.HeaderBar ? HeaderBar.init({ brand: '.brand', controls: '.controls', order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules', '#btnLesson', '#btnPuzzle'], lang: () => LANG }) : null;
if (window.RulesOffer) RulesOffer.init({ game: 'chaturaji', lang: () => LANG, open: openRules, watch: '#puzzleOverlay' });
applyI18n();
$('#board').addEventListener('click', onTap);
window.ChtApp = { get LANG() { return LANG; }, t, SND, learn, newGame: () => { hide('#puzzleOverlay'); if (puzzle) quitPuzzle(true); tok++; newGame({ mode: 'ai' }); }, show, hide };
window.__chtDbg = { G: () => G, E, end: d => { tok++; busy = false; G.over = true; G.s.done = d; save(); finish(); update(); }, lesson: i => lsReady().then(() => startLesson(i)), lsGo: () => lsGo(), startPuzzle: (i, j) => pzReady.then(() => startPuzzle(i, j)), roll: d => { if (G.s.ph === 'roll') { const r = E.roll(G.s, d); G.hist.push({ r }); afterAct(true); } }, move: (f, to, pr) => { const m = E.moves(G.s).find(x => x.f === f && x.t === to && (!pr || x.pr === pr)); if (m) return userMove(m); }, newGame: o => { tok++; newGame(o || {}); }, settings };
loadSaved();
})();
