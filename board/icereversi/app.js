/* =====================================================================
   カーリングリバーシ (Curling Reversi, icereversi/) — the page: the game against the AI / two players / AI vs AI, the flick by pointer, the
   record of flicks, the new-game dialog, the hands-on rules (shared/ruletour.js), sounds. Rules and AI: engine.js;
   drawing: render.js. Spec: claude/icereversi-spec.md
   ===================================================================== */
(function () {
'use strict';
const E = window.ICE, $ = s => document.querySelector(s);
const STORE = 'aicoding-icereversi';
const SUPPORTED = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const BOARDS = ['rink', 'lake', 'glacier', 'frost'], STONES = ['classic', 'ice', 'granite', 'glass'];
let LANG = 'ja';
const t = (k, v) => {
  const L = window.IR_I18N; let x = (L[LANG] && L[LANG][k]); if (x == null) x = L.en[k]; if (x == null) x = L.ja[k]; if (x == null) return k;
  if (v && typeof x === 'string') x = x.replace(/\{(\w+)\}/g, (_, y) => v[y] != null ? v[y] : '');
  return x;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cname = p => t(p === 1 ? 'black' : 'white');

/* ---------------------------------------------------------------- settings & the game */
const settings = { mode: 'ai', color: 1, level: 3, level2: 6, targets: true, guide: true, bd: 'rink', st: 'classic', sound: true, wall: false };
// the game: the flicks from the start ({ s, t, a, p }); who plays what. v: 2 = the flicking rules (2026-12-08; a game saved
// under the first rules is dropped). rules: { house, wall } — the optional rules of this game (engine.js), fixed when it starts
let game = null;
const NORULES = { house: true, wall: false, chain: false };   // the house is the rule (2026-12-08), the wall the one option
const ru = () => (game && game.rules) || NORULES;
function newGameObj() {
  const human = settings.mode === 'ai' ? (settings.color === 0 ? (Math.random() < .5 ? 1 : 2) : settings.color) : 0;
  return { v: 2, acts: [], rules: { house: true, wall: !!settings.wall, chain: false }, mode: settings.mode, human, lv: settings.mode === 'watch' ? { 1: settings.level, 2: settings.level2 } : { 1: settings.level, 2: settings.level }, over: false, resigned: 0, recorded: false };
}
let G = null;        // replayed state of game.acts
let viewIdx = null;  // showing the board after this many actions (null: the game as it is)
function rebuild() { G = E.replay(game.acts, ru()); view.rules = ru(); }
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE) || '{}') || {};
    if (o.settings) Object.assign(settings, o.settings);
    // a game under the rules before 2026-12-08 (no house, or the chain) is dropped: it would replay differently now
    if (o.game && o.game.v === 2 && Array.isArray(o.game.acts) && o.game.rules && o.game.rules.house && !o.game.rules.chain) game = o.game;
  } catch (e) {}
  if (!BOARDS.includes(settings.bd)) settings.bd = 'rink';
  if (!STONES.includes(settings.st)) settings.st = 'classic';
}
function save() { try { localStorage.setItem(STORE, JSON.stringify({ settings, game })); } catch (e) {} }
const rkey = () => ru().wall ? 'hw' : 'h';
const isAI = p => !!game && (game.mode === 'watch' || (game.mode === 'ai' && p !== game.human));
const pname = p => !game ? cname(p) : game.mode === 'pvp' ? cname(p) : isAI(p) ? t('ai', { n: game.lv[p] }) : t('you');

/* ---------------------------------------------------------------- the view */
const cv = $('#cv');
const view = new IceView(cv, { bd: settings.bd, st: settings.st });
function layout() {
  const pc = !!(HB && HB.on);
  const root = document.documentElement;
  let size;
  if (pc) {
    const cs = getComputedStyle(root), pad = parseFloat(cs.getPropertyValue('--pad')) || 32, gap = parseFloat(cs.getPropertyValue('--gap')) || 30;
    const hb = HB.bar ? HB.bar.offsetHeight : 56;
    const h = innerHeight - hb - pad * 2 - 60, w = innerWidth - 360 - gap - pad * 2;
    size = Math.max(320, Math.min(h, w, 920));
  } else {
    // the visual viewport: innerWidth grows with anything that sticks out, and the board would then feed on itself
    const vw = Math.min(innerWidth, document.documentElement.clientWidth || 1e9, (window.visualViewport && visualViewport.width) || 1e9);
    // the whole board and the line under it in one screen when it fits (the cards above keep their height)
    const fr = $('#frame'), top = fr ? fr.getBoundingClientRect().top + scrollY : 0, vh = (window.visualViewport && visualViewport.height) || innerHeight;
    size = Math.max(280, Math.min(vw - 20, vh - top - 80, 720));
  }
  size = Math.floor(size);
  root.style.setProperty('--board', size + 'px');
  view.resize(size);
}
addEventListener('resize', () => layout());

/* ---------------------------------------------------------------- sounds (made on the spot, Web Audio) */
const SND = (() => {
  let ac = null, noise = null, slide = null;
  const ok = () => settings.sound;
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    if (!noise) { const n = ac.sampleRate; noise = ac.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    return ac;
  }
  function burst(f, q, g, dur, type) {
    const c = ctx(); if (!c) return;
    const s = c.createBufferSource(); s.buffer = noise;
    const bp = c.createBiquadFilter(); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const gn = c.createGain(); const t0 = c.currentTime; gn.gain.setValueAtTime(g, t0); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(bp); bp.connect(gn); gn.connect(c.destination); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
  }
  function tone(f, g, dur, type, f2) {
    const c = ctx(); if (!c) return;
    const o = c.createOscillator(); o.type = type || 'sine'; const t0 = c.currentTime; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const gn = c.createGain(); gn.gain.setValueAtTime(.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t0 + .008); gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(gn); gn.connect(c.destination); o.start(t0); o.stop(t0 + dur + .02);
  }
  return {
    unlock() { if (ok()) ctx(); },
    // the hiss of the disc on the ice, with its speed (cells / s)
    slide(v) {
      if (!ok()) { if (slide) { slide.g.gain.value = 0; } return; }
      const c = ctx(); if (!c) return;
      if (!slide) {
        const s = c.createBufferSource(); s.buffer = noise; s.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = .7;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
        const g = c.createGain(); g.gain.value = 0; s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(c.destination); s.start();
        slide = { s, g, bp };
      }
      const k = Math.min(1, v / 30);
      slide.g.gain.setTargetAtTime(v > .05 ? .02 + .07 * k : 0, c.currentTime, .03);
      slide.bp.frequency.setTargetAtTime(1600 + 2400 * k, c.currentTime, .05);
    },
    // a disc off the wall: a duller knock than disc on disc
    wall(v) { if (!ok()) return; const k = Math.min(1, v / 30); burst(900, 2, .3 * k + .05, .09); tone(330, .12 * k + .02, .09, 'triangle', 240); },
    disc(v) { if (!ok()) return; const k = Math.min(1, v / 30); burst(3200, 3, .35 * k + .05, .07); tone(1250, .1 * k + .02, .06, 'triangle'); },
    // a disc into the water: a plop, then a little splash
    fall() { if (!ok()) return; tone(260, .16, .22, 'sine', 90); setTimeout(() => burst(1400, .9, .14, .22, 'lowpass'), 60); },
    place() { if (!ok()) return; burst(1900, 2.5, .22, .06); tone(520, .1, .09, 'sine', 380); },
    // a flip; further down a chain (w ≥ 1) a little higher each time
    flip(d, w) { if (!ok()) return; burst(2600 + (d % 3) * 300 + Math.min(4, w || 0) * 260, 4, .12, .045); if (w) tone(880 * 2 ** (Math.min(5, w) / 6), .035, .09, 'triangle'); },
    end(win) { if (!ok()) return; const n = win ? [523, 659, 784, 1046] : [392, 330, 262]; n.forEach((f, i) => setTimeout(() => tone(f, .09, .35, 'triangle'), i * 120)); },
  };
})();
addEventListener('pointerdown', () => SND.unlock(), { once: true, capture: true });

/* ---------------------------------------------------------------- the AI worker */
let worker = null, wid = 0;
const waiting = new Map();
function ask(msg) {
  if (!worker) {
    try { worker = new Worker('worker.js?v=29'); worker.onmessage = e => { const f = waiting.get(e.data.id); if (f) { waiting.delete(e.data.id); f(e.data.res); } }; }
    catch (e) { worker = null; }
  }
  const id = ++wid;
  if (!worker) return new Promise(res => setTimeout(() => { const b = Int8Array.from(msg.b); res((r => ({ th: r.th, shot: r.shot }))(E.think(b, msg.p, msg.lv, msg.seed, msg.left, msg.rules))); }, 30));
  return new Promise(res => { waiting.set(id, res); worker.postMessage(Object.assign({ id }, msg, { b: Array.from(msg.b) })); });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------- the throw by pointer (game and tour boards) */
// A slingshot, as the flick of the crokinole / carrom hand: press the rim → the disc waits there (slide along the rim to move
// it); pull BACK, away from where it should go → the arrow (direction, power) points the other way from the pull; let go →
// onThrow({ s, t, a, p }). Back onto the disc → no throw. Once the disc is on the rim, a pull may start anywhere (press and
// pull back from that point): there is little room outside the board, least of all on a phone.
function ThrowInput(v, o) {
  const MAXP = 3.6, DEAD = .35;
  let drag = null;
  const rimBand = () => IceView.M / IceView.U + .25;
  const inward = s => [[0, 1], [-1, 0], [0, -1], [1, 0]][s];
  // the rules of the board it is on (the wall: no disc starts in line with a corner hole)
  const RU = () => (o.rules && o.rules()) || null, st = g => E.startOf(g, RU());
  const tMin = () => { const r = RU(); return r && r.wall ? 1 + E.R : E.R; };
  const clampT = t => Math.max(tMin(), Math.min(E.N - tMin(), t));
  // the pull from (ax, ay) to the pointer: the flick goes the opposite way
  function aimFrom(g, ax, ay, x, y) {
    const vx = ax - x, vy = ay - y, d = Math.hypot(vx, vy);
    if (d < DEAD) return null;
    const [ix, iy] = inward(g.s);
    if (ix * vx + iy * vy <= 0) return null;   // pulled into the board: that would flick it straight into the water behind
    let a = Math.atan2(ix * vy - iy * vx, ix * vx + iy * vy), lim = false;
    if (Math.abs(a) > E.DIM.ANG_MAX) { a = Math.sign(a) * E.DIM.ANG_MAX; lim = true; }
    return { s: g.s, t: g.t, a, p: Math.min(1, (d - DEAD) / MAXP), lim };
  }
  // where a disc flicked along (pointer → anchor) starts: back from the anchor to the nearest rim line it crosses
  function rimBehind(an, x, y) {
    const vx = an[0] - x, vy = an[1] - y, d = Math.hypot(vx, vy); if (d < DEAD) return null;
    const ux = vx / d, uy = vy / d, N = E.N, R = E.R, m = tMin(); let best = null;
    const tryS = (s, k, t) => { if (k > -1e-9 && (!best || k < best.k)) best = { s, k, t: Math.max(m, Math.min(N - m, t)) }; };
    if (ux > 1e-6) { const k = (an[0] + R) / ux; tryS(3, k, an[1] - uy * k); }
    if (ux < -1e-6) { const k = (an[0] - N - R) / ux; tryS(1, k, an[1] - uy * k); }
    if (uy > 1e-6) { const k = (an[1] + R) / uy; tryS(0, k, an[0] - ux * k); }
    if (uy < -1e-6) { const k = (an[1] - N - R) / uy; tryS(2, k, an[0] - ux * k); }
    return best;
  }
  function down(e) {
    if (!o.can()) { if (o.blocked) o.blocked(e); return; }
    const [x, y] = v.toField(e);
    const g = v.ghost;
    let mode = null, anchor = null;
    if (g) { const [gx, gy] = st(g); if (Math.hypot(x - gx, y - gy) < .95) { mode = 'aim'; anchor = [gx, gy]; } }
    if (!mode) {
      const rim = v.rimAt(x, y);
      if (rim && rim.out <= rimBand()) { v.ghost = { s: rim.s, t: clampT(rim.t), p: o.color() }; mode = 'slide'; v.aim = null; if (o.placed) o.placed(); }
      else if (g) { mode = 'aim'; anchor = [x, y]; }   // the disc is waiting: pull back from here
      else { mode = 'free'; anchor = [x, y]; }           // no disc yet: it will start from the rim behind this point
    }
    e.preventDefault();
    try { cv0().setPointerCapture(e.pointerId); } catch (_) {}
    drag = { id: e.pointerId, mode, anchor };
    v.rimHover = null; v.aim = null;
    v.draw(); cv0().classList.add('aiming');
  }
  const cv0 = () => v.cv;
  function move(e) {
    const [x, y] = v.toField(e);
    if (!drag) {   // the mouse over the rim: where the disc would go
      if (e.pointerType === 'mouse' && o.can() && !v.ghost) { const rim = v.rimAt(x, y); v.rimHover = rim && rim.out <= rimBand() ? { s: rim.s, t: clampT(rim.t), p: o.color() } : null; cv0().classList.toggle('can-throw', !!v.rimHover); v.draw(); }
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (drag.mode === 'free') {   // the line from the pointer through the pressed point: the disc starts where it crosses the rim behind
      const s0 = rimBehind(drag.anchor, x, y);
      v.ghost = s0 ? { s: s0.s, t: s0.t, p: o.color() } : null;
      const A0 = s0 ? aimFrom(v.ghost, drag.anchor[0], drag.anchor[1], x, y) : null;
      if (!A0) v.ghost = null;
      v.aim = A0 ? Object.assign(A0, { guide: o.guide(), from: drag.anchor, to: [x, y] }) : null;
      if (o.prompt) o.prompt(A0);
      v.draw(); return;
    }
    const g = v.ghost; if (!g) return;
    const [ix, iy] = inward(g.s), [gx, gy] = st(g);
    if (drag.mode === 'slide') {
      const back = -((x - gx) * ix + (y - gy) * iy);
      if (back < DEAD + .1) {   // not pulled back yet: slide the disc along the rim
        const tt = g.s === 0 || g.s === 2 ? x : y;
        g.t = clampT(tt); v.aim = null; v.draw(); if (o.prompt) o.prompt(null); return;
      }
      drag.mode = 'aim'; drag.anchor = st(g);
    }
    const A = aimFrom(g, drag.anchor[0], drag.anchor[1], x, y);
    v.aim = A ? Object.assign(A, { guide: o.guide(), from: drag.anchor, to: [x, y] }) : null;
    if (o.prompt) o.prompt(A);
    v.draw();
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    cv0().classList.remove('aiming');
    const A = v.aim, free = drag.mode === 'free'; drag = null;
    if (A && !A.hint && A.p >= 0) { v.aim = null; o.onThrow({ s: A.s, t: A.t, a: A.a, p: A.p }); }
    else { v.aim = null; if (free) v.ghost = null; v.draw(); if (o.prompt) o.prompt(null); }
  }
  function cancel(e) { if (drag && e.pointerId === drag.id) { if (drag.mode === 'free') v.ghost = null; drag = null; v.aim = null; cv0().classList.remove('aiming'); v.draw(); if (o.prompt) o.prompt(null); } }
  v.cv.addEventListener('pointerdown', down);
  v.cv.addEventListener('pointermove', move);
  v.cv.addEventListener('pointerup', up);
  v.cv.addEventListener('pointercancel', cancel);
  // the pull is followed on the window too, so it goes on (and ends) outside the board's picture whatever the pointer is over
  const off = e => drag && e.pointerId === drag.id && e.target !== v.cv;
  addEventListener('pointermove', e => { if (off(e)) move(e); }, true);
  addEventListener('pointerup', e => { if (off(e)) up(e); }, true);
  addEventListener('pointercancel', e => { if (off(e)) cancel(e); }, true);
  // a pull may also start off the picture (o.zone(): the page round the board), anywhere that is not a button or a panel
  if (o.zone) addEventListener('pointerdown', e => {
    if (drag || e.target === v.cv || !o.can() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const z = o.zone(), tg = e.target;
    if (!z || !z.contains(tg) || (tg.closest && tg.closest('button,a,input,select,textarea,label,[role=button],[role=dialog],.card,.overlay,.hb,header'))) return;
    down(e);
  });
  v.cv.addEventListener('pointerleave', () => { if (!drag && v.rimHover) { v.rimHover = null; v.draw(); } });
  return { reset() { drag = null; v.ghost = null; v.aim = null; v.rimHover = null; v.draw(); }, get dragging() { return !!drag; } };
}

/* ---------------------------------------------------------------- playing a throw / a pick (animated) */
// the animation of a flick already decided: returns the simulate() result
async function animateThrow(v, b, p, th, opt) {
  opt = opt || {};
  const r = E.simulate(b, p, th, { frames: true, rules: opt.rules });
  await v.throwAnim(r, p, b, { onEvent: ev => { if (ev.k === 'hit') SND.disc(ev.v); else if (ev.k === 'wall') SND.wall(ev.v); }, onFall: () => SND.fall(), onFrame: sp => SND.slide(sp) });
  SND.slide(0);
  await v.settle(r, p);
  if (r.cell >= 0) SND.place();
  if (r.cell >= 0 || r.flips.length) await v.place(r.cell, r.board, r.steps, { onFlip: (d, w) => SND.flip(d, w) });
  else { v.set(r.board); await sleep(300); }
  return r;
}
// cells where p's disc would flip something (the yellow dots)
function targetsOf(b, p) { const o = []; for (let i = 0; i < 64; i++) if (!b[i] && E.flipsAt(b, i, p).length) o.push(i); return o; }

/* ---------------------------------------------------------------- the game flow */
let busy = 0, token = 0;
const input = ThrowInput(view, {
  zone: () => document.body,
  rules: () => ru(),
  can: () => canHumanThrow(),
  color: () => G.turn,
  guide: () => settings.guide,
  prompt: A => renderPrompt(A),
  placed: () => { hintShown = false; },
  onThrow: th => humanThrow(th),
});
function canHumanThrow() { return !!game && !game.over && viewIdx === null && !busy && G.turn && !isAI(G.turn); }
let hintShown = false;
async function humanThrow(th) {
  if (!canHumanThrow()) return;
  hintShown = false;
  await playThrow(th);
}
async function playThrow(th) {
  const my = ++token; busy++;
  const b = G.board, p = G.turn;
  view.targets = null; renderPrompt();
  const r = await animateThrow(view, b, p, th, { rules: ru() });
  busy--;
  if (my !== token) return;
  game.acts.push({ s: th.s, t: th.t, a: th.a, p: th.p });
  rebuild(); save();
  // what happened: discs knocked into the water (theirs / one's own), the flicked disc lost, flips
  const theirs = r.fell.filter(f => f.c !== p && f.sq >= 0).length, mine = r.fell.filter(f => f.c === p && f.sq >= 0).length, parts = [];
  if (r.cell < 0) parts.push(t('msg.lost'));
  if (theirs) parts.push(t('msg.knock', { n: theirs }));
  if (mine) parts.push(t('msg.own', { n: mine }));
  const got = r.by[p], lost = r.by[3 - p], chained = r.steps.some(s => s.wave > 0);
  if (got) parts.push(t(chained ? 'msg.chain' : 'msg.ok', { n: got }));
  if (lost) parts.push(t('msg.back', { n: lost }));
  // the sweep (over) or a sweep still to be answered (judged when both have flicked as often): a line of its own, above the rest
  const sw = !G.turn && E.sweepOf(G.board, G.n), pend = G.turn && E.pendingOf(G.board, G.n);
  const head = sw ? t('msg.sweep', { c: cname(sw) }) : pend ? t('msg.sweepP', { c: cname(pend), o: cname(3 - pend) }) : '';
  if (head || parts.length) toast([head, parts.join('　')].filter(Boolean).join('\n'), theirs || got > lost ? 'ok' : r.cell < 0 || mine || lost ? 'ng' : '', head ? 2800 : 1900);
  sync();
  next();
}
async function next() {
  sync();
  if (!game || viewIdx !== null) return;
  if (!G.turn) { finish(); return; }
  const my = token;
  if (isAI(G.turn)) {
    busy++; setThinking(G.turn, true); renderPrompt();
    const p = G.turn, lv = game.lv[p];
    const [res] = await Promise.all([ask({ kind: 'think', b: G.board, p, lv, left: G.left[p], rules: ru(), seed: (Math.random() * 2 ** 31) | 0 }), sleep(game.mode === 'watch' ? 350 : 550)]);
    setThinking(p, false);
    if (my !== token) { busy--; return; }
    await view.showAim(res.shot, p, 650);
    await sleep(120);
    busy--;
    if (my !== token) { view.ghost = null; view.aim = null; view.draw(); return; }
    await playThrow(res.shot);
    return;
  }
  // the human flicks: the water's edge lights up
  view.targets = settings.targets ? targetsOf(G.board, G.turn) : null;
  view.draw();
}
function finish() {
  if (!game) return;
  if (!game.over) {
    game.over = true; save();
    const sc = E.score(G.board, ru(), G.n), w = game.resigned ? 3 - game.resigned : sc.winner;
    if (!game.recorded && window.GameRecord && game.mode === 'ai') {
      game.recorded = true; save();
      GameRecord.add({ mode: 'ai', res: !w ? 'd' : w === game.human ? 'w' : 'l', side: game.human - 1, opp: t('ai', { n: game.lv[3 - game.human] }), key: 'ai:' + game.lv[3 - game.human] + (rkey() ? ':' + rkey() : ''), n: game.acts.length, why: game.resigned ? 'resign' : '' });
    }
    SND.end(game.mode !== 'ai' || w === game.human);
    setTimeout(showResult, 700);
  }
  sync();
}
function showResult() {
  const sc = E.score(G.board, ru(), G.n), w = game.resigned ? 3 - game.resigned : sc.winner;
  $('#resultDisc').innerHTML = w ? `<span class="pdisc p${w}"></span>` : '<span class="pdisc p1"></span><span class="pdisc p2"></span>';
  $('#resultTitle').textContent = !w ? t('res.draw') : game.mode === 'ai' ? (w === game.human ? t('res.you') : t('res.lose')) : t('res.win', { c: cname(w) });
  $('#resultSub').innerHTML = (game.resigned ? esc(t('res.resign', { c: cname(game.resigned) })) + '<br>' : '') + (sc.sweep && !game.resigned ? `<b class="sweep">${esc(t('res.sweep', { c: cname(sc.sweep) }))}</b><br>` : '') + t(sc.komi ? 'res.score' : 'res.score0', { b: sc.b, w: sc.w, k: sc.komi }) + rulesChips();
  show('#resultOverlay');
}
function setThinking(p, on) { const el = $('#pl' + p); if (el) el.classList.toggle('thinking', on); const st = $('#status' + p); if (st) st.textContent = on ? t('think') : ''; }

/* ---------------------------------------------------------------- what the page shows */
let toastT = 0;
function toast(msg, cls, ms) {
  const el = $('#toast'); el.textContent = msg; el.className = 'toast show ' + (cls || '');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms || 1500);
}
function renderPrompt(A) {
  const el = $('#prompt');
  if (viewIdx !== null) { el.innerHTML = `<span class="view-bar">${esc(t('view.at', { n: moveNo(viewIdx) }))}<button id="btnViewBack">${esc(t('view.back'))}</button></span>`; $('#btnViewBack').onclick = () => setView(null); return; }
  if (!game) { el.innerHTML = esc(t('pr.start')); return; }
  if (game.over || !G.turn) { el.innerHTML = esc(t('pr.over')); return; }
  // a sweep waiting for the answer: say so above whatever else the line says, until the answer is flicked
  const pd = E.pendingOf(G.board, G.n), pend = pd ? `<b class="pend">${esc(t('pr.pend', { c: cname(pd), o: cname(3 - pd) }))}</b>` : '';
  if (game.mode === 'watch') { el.innerHTML = pend || esc(t('pr.watch')); return; }
  if (isAI(G.turn)) { el.innerHTML = pend || esc(t('think')); return; }
  if (A) { const pc = Math.round(A.p * 100); el.innerHTML = `<b>${esc(t('pr.pull'))}</b><span class="pw">${esc(t('pr.power'))} <i style="--p:${pc}%"></i> ${pc}%</span>`; return; }
  el.innerHTML = (pend ? pend + '<br>' : '') + '<span>' + (game.mode === 'pvp' ? `<b>${esc(t('turn', { c: cname(G.turn) }))}</b>　` : '') + t('pr.place') + '</span>';
}
function moveNo(n) { return n; }
function sync() {
  if (!game) { renderPrompt(); return; }
  const VW = viewIdx !== null ? E.replay(game.acts.slice(0, viewIdx), ru()) : G, b = VW.board, K = E.komiOf(ru());
  view.rules = ru();
  if (!busy) { view.set(b); view.last = lastCell(viewIdx !== null ? viewIdx : game.acts.length); }
  const [x, o] = E.points(b, ru());
  $('#count1').textContent = x; $('#count2').textContent = o;
  $('#komi1').textContent = K ? t('komi.short', { k: K }) : '';
  const left = VW.left;
  for (const p of [1, 2]) { const st = $('#stock' + p); if (st) st.textContent = t('stock', { n: left[p] }); }
  $('#name1').textContent = pname(1); $('#name2').textContent = pname(2);
  for (const p of [1, 2]) {
    const el = $('#pl' + p), act = !game.over && viewIdx === null && G.turn === p;
    el.classList.toggle('active', act);
    const sc = E.score(b, ru(), VW.n); el.classList.toggle('won', game.over && (game.resigned ? 3 - game.resigned : sc.winner) === p);
  }
  $('#komiLine').innerHTML = rulesChips() + (K ? t(ru().house ? 'komi.line.h' : 'komi.line', { k: K }) : t('rule.line', { n: E.STOCK }));
  view.rimGlow = canHumanThrow() ? 1 : 0;
  if (!canHumanThrow()) { if (!input.dragging && !hintShown) { view.ghost = view.ghost && busy ? view.ghost : null; } view.targets = null; }
  cv.classList.toggle('can-throw', canHumanThrow());
  $('#btnUndo').disabled = undoTarget() == null;
  $('#btnHint').disabled = !canHumanThrow();
  $('#btnResign').disabled = !game || game.over || game.mode === 'watch';
  renderKifu(); renderPrompt(); renderInfo();
}
function lastCell(n) { const h = G.hist[Math.min(n, G.hist.length) - 1]; return h ? h.cell : -1; }
function renderKifu() {
  const el = $('#kifu');
  if (!game || !game.acts.length) { el.innerHTML = `<div class="empty">${esc(t('kf.empty'))}</div>`; navSync(); return; }
  let h = '';
  G.hist.forEach((e, i) => {
    const num = i + 1, theirs = e.fell.filter(f => f.c !== e.p && f.sq >= 0).length, mine = e.fell.filter(f => f.c === e.p && f.sq >= 0).length, bits = [];
    const got = e.by[e.p], lost = e.by[3 - e.p];
    if (got) bits.push(`<span>${esc(t('kf.ok', { n: got }))}</span>`);
    if (e.steps.some(s => s.wave > 0)) bits.push(`<span class="ch">${esc(t('kf.chain'))}</span>`);
    if (lost) bits.push(`<span class="x">${esc(t('kf.back', { n: lost }))}</span>`);
    if (theirs) bits.push(`<span class="ko">${esc(t('kf.knock', { n: theirs }))}</span>`);
    if (mine) bits.push(`<span class="x">${esc(t('kf.own', { n: mine }))}</span>`);
    if (e.cell < 0) bits.push(`<span class="x">${esc(t('kf.lost'))}</span>`);
    const what = `<span class="sq">${E.sqName(e.cell)}</span>` + bits.join('');
    const cur = viewIdx === i + 1 || (viewIdx === null && i === G.hist.length - 1);
    h += `<button data-i="${i + 1}" class="${cur ? 'cur' : ''}"><em>${num}</em><span class="pdisc p${e.p}"></span>${what}</button>`;
  });
  el.innerHTML = h;
  const c = el.querySelector('.cur'); if (c) { const top = c.offsetTop - el.offsetTop; if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 30) el.scrollTop = top - el.clientHeight / 2; }
  navSync();
}
function navSync() {
  const n = game ? game.acts.length : 0, cur = viewIdx === null ? n : viewIdx;
  document.querySelectorAll('#navBar button').forEach(b => { const k = b.dataset.n; b.disabled = !n || ((k === 'first' || k === 'prev') ? cur <= 0 : cur >= n); });
}
$('#kifu').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) setView(+b.dataset.i); });
$('#navBar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !game) return; const n = game.acts.length, cur = viewIdx === null ? n : viewIdx;
  const k = b.dataset.n; setView(k === 'first' ? 0 : k === 'prev' ? cur - 1 : k === 'next' ? cur + 1 : n);
});
function setView(i) {
  if (!game) return;
  const n = game.acts.length;
  if (i !== null) i = Math.max(0, Math.min(n, i));
  if (busy && i !== null && i !== n) return;
  if (i === n) i = null;
  const was = viewIdx; viewIdx = i;
  input.reset();
  sync();
  if (was !== null && i === null) next();
}
addEventListener('keydown', e => {
  if (document.querySelector('.overlay.show') || /input|textarea|select/i.test((e.target || {}).tagName || '')) return;
  if (!game || !game.acts.length) return;
  const n = game.acts.length, cur = viewIdx === null ? n : viewIdx;
  if (e.key === 'ArrowLeft') { setView(cur - 1); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { setView(cur + 1); e.preventDefault(); }
  else if (e.key === 'Escape' && view.ghost && canHumanThrow()) { input.reset(); renderPrompt(); }
});
// the optional rules of this game, as small labels
function rulesChips() { const r = ru(), a = []; if (r.wall) a.push(t('ru.wall')); return a.length ? `<span class="ru-chips">${a.map(x => `<i>${esc(x)}</i>`).join('')}</span>` : ''; }
function renderInfo() {
  if (!HB || !HB.on || !game) { if (HB) HB.setInfo(''); return; }
  const [x, o] = E.points(G.board, ru()), K = E.komiOf(ru());
  let h = `<span class="hb-chip"><span class="pdisc p1" style="width:14px;height:14px"></span><b>${x}</b>${K ? `<small>+${K}</small>` : ''} – <b>${o}</b><span class="pdisc p2" style="width:14px;height:14px"></span></span>`;
  if (!game.over && G.turn) h += `<span class="hb-chip">${esc(t('turn', { c: cname(G.turn) }))} · ${esc(t('stock', { n: G.left[G.turn] }))}</span>`;
  HB.setInfo(h);
}

/* ---------------------------------------------------------------- buttons */
function undoTarget() {
  if (!game || game.mode === 'watch' || !game.acts.length || viewIdx !== null) return null;
  if (game.mode === 'pvp') return game.acts.length - 1;
  // back to before the human's latest flick
  for (let k = game.acts.length - 1; k >= 0; k--) if (E.turnOf(k) === game.human) return k;
  return null;
}
$('#btnUndo').onclick = () => {
  const k = undoTarget(); if (k == null) return;
  token++; busy = 0; setThinking(1, false); setThinking(2, false);
  game.acts = game.acts.slice(0, k); game.over = false; game.resigned = 0;
  rebuild(); input.reset(); view.hl = null; view.moving = null; view.scene = null; view.falls = []; view.flip.clear(); save(); hide('#resultOverlay');
  next();
};
$('#btnHint').onclick = async () => {
  if (!canHumanThrow()) return;
  const my = token; busy++; renderPrompt();
  $('#btnHint').classList.add('on');
  const res = await ask({ kind: 'think', b: G.board, p: G.turn, lv: E.LV_MAX, left: G.left[G.turn], rules: ru(), seed: 12345 });
  busy--; $('#btnHint').classList.remove('on');
  if (my !== token) return;
  hintShown = true;
  view.ghost = { s: res.th.s, t: res.th.t, p: G.turn };
  view.aim = Object.assign({}, res.th, { hint: true, guide: true });
  view.draw(); sync();
  toast(t('btn.hint.t'), '', 1800);
};
$('#btnResign').onclick = () => {
  if (!game || game.over || game.mode === 'watch') return;
  Resign.confirm({ lang: LANG }).then(ok => {
    if (!ok) return;
    token++; busy = 0;
    game.resigned = game.mode === 'ai' ? game.human : G.turn || 1;
    input.reset(); finish();
  });
};
$('#btnSound').onclick = () => { settings.sound = !settings.sound; try { localStorage.setItem('atlas-sfx', settings.sound ? '1' : '0'); } catch (e) {} soundSync(); save(); if (settings.sound) SND.unlock(); else SND.slide(0); };
function soundSync() { $('#btnSound').classList.toggle('on', settings.sound); }
$('#btnNew').onclick = () => openNew();
$('#btnRules').onclick = () => openRules(0);
$('#btnReview').onclick = () => hide('#resultOverlay');
$('#btnAgain').onclick = () => { hide('#resultOverlay'); openNew(); };

/* ---------------------------------------------------------------- dialogs */
function show(s) { $(s).classList.add('show'); }
function hide(s) { $(s).classList.remove('show'); }
document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => {
  if (e.target !== o) return;
  if (o.id === 'newOverlay') hide('#newOverlay'); else if (o.id === 'resultOverlay') hide('#resultOverlay'); else if (o.id === 'rulesOverlay') closeRules();
}));
let draft = {};
function openNew() {
  draft = { mode: settings.mode, color: settings.color, level: settings.level, level2: settings.level2, wall: !!settings.wall };
  $('#optTargets').checked = settings.targets; $('#optGuide').checked = settings.guide;
  ngSync(); designPickers(); show('#newOverlay');
}
const lvHTML = v => `Lv.${v}<small>${esc(t('lvd')[v] || '')}</small>`;
function ngSync() {
  document.querySelectorAll('#segMode button').forEach(b => b.classList.toggle('sel', b.dataset.v === draft.mode));
  document.querySelectorAll('#segColor button').forEach(b => b.classList.toggle('sel', +b.dataset.v === draft.color));
  $('#fColor').classList.toggle('hidden', draft.mode !== 'ai');
  $('#fLevel').classList.toggle('hidden', draft.mode === 'pvp');
  $('#fLevel2').classList.toggle('hidden', draft.mode !== 'watch');
  $('#levelLabel').textContent = draft.mode === 'watch' ? t('ng.levelB') : t('ng.level');
  $('#levelRange').value = draft.level; $('#levelName').innerHTML = lvHTML(draft.level);
  $('#levelRange2').value = draft.level2; $('#levelName2').innerHTML = lvHTML(draft.level2);
  document.querySelectorAll('#optRules button').forEach(b => { const on = !!draft[b.dataset.v]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
}
$('#optRules').onclick = e => { const b = e.target.closest('button'); if (b) { draft[b.dataset.v] = !draft[b.dataset.v]; ngSync(); } };
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b) { draft.mode = b.dataset.v; ngSync(); } };
$('#segColor').onclick = e => { const b = e.target.closest('button'); if (b) { draft.color = +b.dataset.v; ngSync(); } };
$('#levelRange').oninput = e => { draft.level = +e.target.value; ngSync(); };
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; ngSync(); };
function designPickers() {
  $('#bdRow').innerHTML = BOARDS.map(k => `<button data-bd="${k}" class="${settings.bd === k ? 'sel' : ''}"><img src="img/bd-${k}.webp?v=2" alt="" loading="lazy"><span>${esc(t('bd.' + k))}</span></button>`).join('');
  $('#stRow').innerHTML = STONES.map(k => `<button data-st="${k}" class="${settings.st === k ? 'sel' : ''}"><img src="img/st-${k}-b.webp?v=1" alt="" loading="lazy"><span>${esc(t('st.' + k))}</span></button>`).join('');
}
$('#bdRow').addEventListener('click', e => { const b = e.target.closest('button[data-bd]'); if (!b) return; settings.bd = b.dataset.bd; designApply(); designPickers(); save(); });
$('#stRow').addEventListener('click', e => { const b = e.target.closest('button[data-st]'); if (!b) return; settings.st = b.dataset.st; designApply(); designPickers(); save(); });
function designApply() {
  document.documentElement.dataset.bd = settings.bd;
  view.setDesign(settings.bd, settings.st);
  document.querySelectorAll('.pdisc.p1').forEach(el => el.style.backgroundImage = `url(img/st-${settings.st}-b.webp?v=1)`);
  document.querySelectorAll('.pdisc.p2').forEach(el => el.style.backgroundImage = `url(img/st-${settings.st}-w.webp?v=1)`);
  let st = document.getElementById('pdiscCss'); if (!st) { st = document.createElement('style'); st.id = 'pdiscCss'; document.head.appendChild(st); }
  st.textContent = `.pdisc.p1{background-image:url(img/st-${settings.st}-b.webp?v=1)!important}.pdisc.p2{background-image:url(img/st-${settings.st}-w.webp?v=1)!important}`;
}
$('#btnCancelNew').onclick = () => hide('#newOverlay');
$('#btnStart').onclick = () => {
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2, wall: !!draft.wall, targets: $('#optTargets').checked, guide: $('#optGuide').checked });
  hide('#newOverlay');
  startGame();
};
function startGame() {
  token++; busy = 0; setThinking(1, false); setThinking(2, false);
  game = newGameObj(); viewIdx = null; rebuild();
  input.reset(); view.hl = null; view.moving = null; view.scene = null; view.falls = []; view.trail = null; view.flip.clear(); view.last = -1;
  save(); sync(); next();
}

/* ---------------------------------------------------------------- rules: hands-on tour */
let TOUR = null;
function boardOf(spec) { const b = new Int8Array(64); for (const [cells, p] of spec) for (const c of cells.split(' ')) { if (!c) continue; b[(+c[1] - 1) * 8 + 'abcdefgh'.indexOf(c[0])] = p; } return b; }
// a small board inside a tour page: canvas sized to the page's box, the same throw as in the game
function tourBoard(api, b, o) {
  o = o || {};
  const c = document.createElement('canvas'); api.board.appendChild(c);
  const v = new IceView(c, { bd: settings.bd, st: settings.st }); v.rules = o.rules || NORULES; v.set(b);
  const fit = () => { const w = api.board.clientWidth, h = api.board.clientHeight; const s = Math.max(120, Math.floor(Math.min(w || 300, h || w || 300))); v.resize(s); };
  fit(); requestAnimationFrame(fit);
  const ro = new ResizeObserver(() => { if (api.alive()) fit(); else ro.disconnect(); }); ro.observe(api.board);
  return v;
}
function throwPage(id, spec, judge, opt) {
  opt = opt || {};
  return {
    id, title: () => t('tr.' + id + '.t'), body: () => t('tr.' + id + '.b'), task: () => esc(t('tr.' + id + '.task')),
    setup(api) {
      const b0 = boardOf(spec), v = tourBoard(api, b0);
      let busyT = false;
      if (opt.targets) v.targets = targetsOf(b0, 1);
      if (opt.hl) v.hl = opt.hl.map(q => boardOf([[q, 1]]).indexOf(1));
      v.rimGlow = 1;
      ThrowInput(v, {
        can: () => api.alive() && !busyT && !api.state.done, color: () => 1, guide: () => true,
        onThrow: async th => {
          busyT = true; v.rimGlow = 0; v.targets = null; v.hl = null;
          const r = await animateThrow(v, b0, 1, th);
          if (!api.alive()) return;
          judge(api, r, v);
        },
      });
    },
  };
}
// the tour's knocks: the white discs (on the board before the flick) that went into the water
const knocked = (r, c) => r.fell.filter(f => f.c === c && f.sq >= 0).length;
const TOUR_PAGES = () => [
  { id: 'intro', title: () => t('intro.t'), body: '', html: () => RuleTour.intro({ lang: LANG, img: '../../images/icereversi.webp?v=5', origin: t('intro.origin'), players: t('intro.players'), time: t('intro.time'), history: t('intro.hist'), win: E.KOMI ? t('intro.win.k', { k: E.KOMI }) : t('intro.win'), culture: t('intro.cult') }) },
  throwPage('throw', [['d5 e4', 1], ['d4 e5', 2]], (api, r) => { if (r.cell >= 0) api.ok(esc(t('tr.throw.ok'))); else api.ng(esc(t('tr.throw.ng'))); }),
  throwPage('flip', [['c3 d4 e5 f6 d6', 1], ['d5 e4 c5 e6 f4 c4', 2]], (api, r) => {
    if (r.by[1]) api.ok(esc(t('tr.flip.ok', { n: r.by[1] })));
    else api.ng(esc(t(r.cell < 0 ? 'tr.flip.ng0' : 'tr.flip.ng')));
  }, { targets: true }),
  throwPage('knock', [['d5 e4 b2', 1], ['d4 e5 g3 g6', 2]], (api, r) => {
    const n = knocked(r, 2);
    if (n) api.ok(esc(t('tr.knock.ok', { n })));
    else api.ng(esc(t('tr.knock.ng')));
  }, { hl: ['g3', 'g6'] }),
  // a knocked disc sandwiches: black f4 knocked on to e4 closes d4 c4 against b4 (a4 behind keeps the row from sliding away)
  throwPage('chain', [['b4 f4', 1], ['a4 c4 d4', 2]], (api, r) => {
    if (r.steps.some(s => s.wave === 1)) api.ok(esc(t('tr.chain.ok', { n: r.by[1] })));
    else api.ng(esc(t('tr.chain.ng')));
  }, { hl: ['f4'] }),
  {
    id: 'water', title: () => t('tr.water.t'), body: () => t('tr.water.b'), task: () => esc(t('tr.water.task')),
    async setup(api) {
      const b0 = boardOf([['d5 e4 b7 c7', 1], ['d4 e5 f3', 2]]), v = tourBoard(api, b0);
      api.watch();
      await api.sleep(700);
      // 1) too hard down an empty lane: the flicked disc slides off the far edge   2) a hard flick into one's own pair: the front one is knocked off
      for (const th of waterShots(b0)) {
        if (!api.alive()) return;
        v.set(b0); await api.sleep(250);
        await v.showAim(th, 1, 700); await api.sleep(150);
        await animateThrow(v, b0, 1, th);
        await api.sleep(700);
      }
      if (!api.alive()) return;
      api.done(); api.say(esc(t('tr.water.done')), 'ok');
    },
  },
  {
    // the two optional rules, shown on a board with both on: a flick off the wall into the house, then a white disc into a corner hole
    id: 'opt', title: () => t('tr.opt.t'), body: () => t('tr.opt.b'), task: () => esc(t('tr.opt.task')),
    async setup(api) {
      const b0 = boardOf([['e4 f6 g5', 1], ['e5 f4 b2', 2]]), v = tourBoard(api, b0, { rules: OPT_RULES });
      api.watch();
      await api.sleep(700);
      for (const th of optShots(b0)) {
        if (!api.alive()) return;
        v.set(b0); await api.sleep(250);
        await v.showAim(th, 1, 700); await api.sleep(150);
        await animateThrow(v, b0, 1, th, { rules: OPT_RULES });
        await api.sleep(900);
      }
      if (!api.alive()) return;
      api.done(); api.say(esc(t('tr.opt.done')), 'ok');
    },
  },
  { id: 'end', title: () => t('tr.end.t'), body: () => t(E.KOMI ? 'tr.end.bk' : 'tr.end.b', { n: E.STOCK, k: E.KOMI }) + t('tr.end.sweep', { n: E.SWEEP }), html: () => { const b = endBoard(), [x, o] = E.points(b, NORULES), w = x + E.KOMI > o ? 1 : 2; return `<figure class="tour-end">${boardSVG(b)}<figcaption>${esc(t(E.KOMI ? 'tr.end.capk' : 'tr.end.cap', { b: x, w: o, k: E.KOMI, s: x + E.KOMI, c: t(w === 1 ? 'black' : 'white') }))}</figcaption></figure>`; } },
];
// a still picture of a board (the board and stone pictures of the chosen design)
function boardSVG(b) {
  const M = IceView.M, U = IceView.U, S = 1000, r = E.R * U * S / (2 * .44);   // half the stone picture (the stone fills .44 of it each way)
  let h = `<svg viewBox="0 0 ${S} ${S}" role="img"><image href="img/bd-${settings.bd}.webp?v=2" width="${S}" height="${S}"/>`;
  // the house (the rule since 2026-12-08), as render.js paints it: blue ring 2 points, red circle 3
  { const C = U * S, m = S / 2, r2 = 2.14 * C, r1 = 1.1 * C, lw = Math.max(1.5, C * .035), ty = k => (M + U * (E.N / 2 - k)) * S;
    h += `<path d="M${m - r2} ${m}a${r2} ${r2} 0 1 0 ${2 * r2} 0a${r2} ${r2} 0 1 0 ${-2 * r2} 0M${m - r1} ${m}a${r1} ${r1} 0 1 0 ${2 * r1} 0a${r1} ${r1} 0 1 0 ${-2 * r1} 0" fill="rgba(40,110,215,.22)" fill-rule="evenodd"/>`
      + `<circle cx="${m}" cy="${m}" r="${r1}" fill="rgba(225,60,55,.30)"/><circle cx="${m}" cy="${m}" r="${r2}" fill="none" stroke="rgba(30,90,190,.75)" stroke-width="${lw}"/><circle cx="${m}" cy="${m}" r="${r1}" fill="none" stroke="rgba(200,45,45,.8)" stroke-width="${lw}"/><circle cx="${m}" cy="${m}" r="${C * .07}" fill="rgba(200,45,45,.85)"/>`
      + [[.5, '3', 'rgba(170,30,30,.95)'], [1.62, '2', 'rgba(20,70,165,.95)'], [2.6, '1', 'rgba(40,60,80,.8)']].map(([k, s, col]) => `<text x="${m}" y="${ty(k)}" font-size="${Math.round(C * .2)}" font-weight="700" font-family="system-ui,sans-serif" text-anchor="middle" dominant-baseline="middle" fill="${col}" stroke="rgba(255,255,255,.85)" stroke-width="${C * .05}" paint-order="stroke">${s}</text>`).join(''); }
  for (let i = 0; i < 64; i++) if (b[i]) { const x = (M + U * E.cellX(i)) * S, y = (M + U * E.cellY(i)) * S; h += `<image href="img/st-${settings.st}-${b[i] === 1 ? 'b' : 'w'}.webp?v=1" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`; }
  return h + '</svg>';
}
// a position at the end of a game: gaps where discs went into the water (. = empty)
function endBoard() {
  const b = new Int8Array(64);
  const rows = ['.1211..1', '2221111.', '.21221.1', '1121221.', '22.21211', '.2212.22', '1112122.', '..1.22.2'];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r * 8 + c] = rows[r][c] === '.' ? 0 : +rows[r][c];
  return b;
}
// the 'water' page's two flicks for black on b: found by search so they keep working if the physics is retuned
function waterShots(b) {
  let lost = null, own = null;
  // along the empty top row (rank 8) from the left, hard: off the far side
  for (let p = .75; p > .3 && !lost; p -= .05) { const th = { s: 3, t: 7.5, a: 0, p }, r = E.simulate(b, 1, th); if (r.cell < 0 && !r.fell.some(f => f.sq >= 0)) lost = th; }
  // from the left along rank 7 into b7 c7: one of black's own discs goes into the water
  for (let p = .9; p > .3 && !own; p -= .05) for (const a of [0, .03, -.03, .06, -.06]) { const th = { s: 3, t: 6.5, a, p }, r = E.simulate(b, 1, th); if (knocked(r, 1)) { own = th; break; } }
  return [lost, own].filter(Boolean);
}
// the 'opt' page's two flicks for black on b (both rules on), found by search so they keep working if the physics is retuned
const OPT_RULES = { house: true, wall: true };
function optShots(b) {
  let bounce = null, hole = null;
  // down the empty file b from the top: off the far wall and back up the board
  for (let p = .95; p > .4 && !bounce; p -= .025) for (const tt of [2.5, 5.5, 6.5]) { const th = { s: 0, t: tt, a: 0, p }, r = E.simulate(b, 1, th, { rules: OPT_RULES, frames: true }); if (r.cell >= 0 && !r.fell.length && r.moves.length === 1 && r.events.some(e => e.k === 'wall') && (r.cell >> 3) < 6) { bounce = th; break; } }
  // from the bottom at b2, on the line to the corner hole a1: the white disc goes in, the flicked disc stays
  const q = 9, X = E.cellX(q), Y = E.cellY(q);
  for (const tt of [6.2, 5.6, 6.6, 5]) { if (hole) break; const x0 = tt, y0 = E.N + E.R, a = Math.atan2(X - x0, -(Y - y0));
    for (let p = .9; p > .35 && !hole; p -= .025) for (const da of [0, .01, -.01, .02, -.02]) { const th = { s: 2, t: tt, a: a + da, p }, r = E.simulate(b, 1, th, { rules: OPT_RULES }); if (r.cell >= 0 && r.fell.length === 1 && r.fell[0].sq === q && r.moves.length === 1) { hole = th; break; } } }
  return [bounce, hole].filter(Boolean);
}
function tourFor() {
  if (TOUR) return TOUR;
  const el = document.createElement('div'); el.className = 'tour-mount'; $('#rulesBody').appendChild(el);
  return (TOUR = RuleTour.create({
    mount: el, store: STORE + '-rules', lang: () => LANG, pages: TOUR_PAGES(),
    close: () => closeRules(),
    play: () => { closeRules(); openNew(); },
  }));
}
function openRules(page) { show('#rulesOverlay'); const tour = tourFor(); tour.open(page == null ? tour.page : page); }
function closeRules() { if (TOUR) TOUR.stop(); hide('#rulesOverlay'); }

/* ---------------------------------------------------------------- language */
function applyI18n() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  { const b = $('#btnResign'); if (window.Resign) { b.innerHTML = Resign.icon + '<span></span>'; b.lastChild.textContent = Resign.label(LANG); b.title = Resign.label(LANG); } }
  document.title = t('title') + (LANG === 'ja' ? ' — Curling Reversi' : '');
  $('#langSel').value = LANG;
}

/* ---------------------------------------------------------------- boot */
load();
try { const sp = localStorage.getItem('atlas-sfx'); if (sp === '0' || sp === '1') settings.sound = sp === '1'; } catch (e) {}
try { const g = localStorage.getItem('aicoding-lang'); if (SUPPORTED.includes(g)) LANG = g; } catch (e) {}
{ const q = new URLSearchParams(location.search).get('lang'); if (SUPPORTED.includes(q)) { LANG = q; try { localStorage.setItem('aicoding-lang', q); } catch (e) {} } }
if (!SUPPORTED.includes(LANG)) LANG = 'ja';
applyI18n(); soundSync();
if (window.RulesOffer) RulesOffer.init({ game: 'icereversi', lang: () => LANG, open: () => openRules(0), watch: '#rulesOverlay' });
if (window.GameRecord) GameRecord.init({ game: 'icereversi', lang: () => LANG, menu: '.controls', sides: () => [t('rec.b'), t('rec.w')] });
var HB = window.HeaderBar ? HeaderBar.init({ order: ['#btnNew', '#btnUndo', '#btnResign', '#btnHint', '#btnRules'], lang: () => LANG }) : null;
if (HB) HB.onChange(() => { layout(); renderInfo(); });
designApply();
layout();
$('#langSel').onchange = e => {
  LANG = SUPPORTED.includes(e.target.value) ? e.target.value : 'ja';
  try { localStorage.setItem('aicoding-lang', LANG); } catch (_) {}
  applyI18n(); sync();
  if ($('#newOverlay').classList.contains('show')) { ngSync(); designPickers(); }
  if ($('#rulesOverlay').classList.contains('show') && TOUR) TOUR.render();
  if (HB) HB.relabel();
  if (window.GameRecord) GameRecord.relabel();
};
if (game) { rebuild(); sync(); if (!game.over) next(); }
else { sync(); if (!localStorage.getItem('aicoding-icereversi-rules-seen')) setTimeout(() => openNew(), 300); }
window.__ir = { get game() { return game; }, get G() { return G; }, view, settings, playThrow, startGame, setView, openRules, E };
})();
