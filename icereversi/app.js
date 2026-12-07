/* =====================================================================
   氷上リバーシ (Ice Reversi) — the page: the game against the AI / two players / AI vs AI, the throw by pointer, the
   record of throws, the new-game dialog, the hands-on rules (shared/ruletour.js), sounds. Rules and AI: engine.js;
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
const settings = { mode: 'ai', color: 1, level: 3, level2: 6, targets: true, guide: true, bd: 'rink', st: 'classic', sound: true };
// the game: the actions from the start (throws { s, t, a, p } and picks { q }); who plays what
let game = null;
function newGameObj() {
  const human = settings.mode === 'ai' ? (settings.color === 0 ? (Math.random() < .5 ? 1 : 2) : settings.color) : 0;
  return { acts: [], mode: settings.mode, human, lv: settings.mode === 'watch' ? { 1: settings.level, 2: settings.level2 } : { 1: settings.level, 2: settings.level }, over: false, resigned: 0, recorded: false };
}
let G = null;        // replayed state of game.acts
let viewIdx = null;  // showing the board after this many actions (null: the game as it is)
function rebuild() { G = E.replay(game.acts); }
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE) || '{}') || {};
    if (o.settings) Object.assign(settings, o.settings);
    if (o.game && Array.isArray(o.game.acts)) game = o.game;
  } catch (e) {}
  if (!BOARDS.includes(settings.bd)) settings.bd = 'rink';
  if (!STONES.includes(settings.st)) settings.st = 'classic';
}
function save() { try { localStorage.setItem(STORE, JSON.stringify({ settings, game })); } catch (e) {} }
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
      const k = Math.min(1, v / 12);
      slide.g.gain.setTargetAtTime(v > .05 ? .02 + .07 * k : 0, c.currentTime, .03);
      slide.bp.frequency.setTargetAtTime(1600 + 2400 * k, c.currentTime, .05);
    },
    wall(v) { if (!ok()) return; const k = Math.min(1, v / 10); tone(120, .25 * k + .04, .16, 'sine', 70); burst(900, 1.2, .12 * k + .02, .08); },
    disc(v) { if (!ok()) return; const k = Math.min(1, v / 10); burst(3200, 3, .35 * k + .05, .07); tone(1250, .1 * k + .02, .06, 'triangle'); },
    place() { if (!ok()) return; burst(1900, 2.5, .22, .06); tone(520, .1, .09, 'sine', 380); },
    flip(d) { if (!ok()) return; burst(2600 + (d % 3) * 300, 4, .12, .045); },
    miss() { if (!ok()) return; tone(330, .09, .28, 'triangle', 180); },
    pick() { if (!ok()) return; tone(660, .07, .16, 'sine'); setTimeout(() => tone(440, .07, .22, 'sine'), 110); },
    end(win) { if (!ok()) return; const n = win ? [523, 659, 784, 1046] : [392, 330, 262]; n.forEach((f, i) => setTimeout(() => tone(f, .09, .35, 'triangle'), i * 120)); },
  };
})();
addEventListener('pointerdown', () => SND.unlock(), { once: true, capture: true });

/* ---------------------------------------------------------------- the AI worker */
let worker = null, wid = 0;
const waiting = new Map();
function ask(msg) {
  if (!worker) {
    try { worker = new Worker('worker.js?v=1'); worker.onmessage = e => { const f = waiting.get(e.data.id); if (f) { waiting.delete(e.data.id); f(e.data.res); } }; }
    catch (e) { worker = null; }
  }
  const id = ++wid;
  if (!worker) return new Promise(res => setTimeout(() => { const b = Int8Array.from(msg.b); res(msg.kind === 'pick' ? { q: E.pickFor(b, msg.p, msg.lv) } : (r => ({ th: r.th, shot: r.shot }))(E.think(b, msg.p, msg.lv, msg.seed, msg.tr))); }, 30));
  return new Promise(res => { waiting.set(id, res); worker.postMessage(Object.assign({ id }, msg, { b: Array.from(msg.b) })); });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------- the throw by pointer (game and tour boards) */
// press the rim → the disc waits there (slide along the rim to move it); pull into the board → the arrow (direction, power);
// let go → onThrow({ s, t, a, p }). Back onto the disc → no throw.
function ThrowInput(v, o) {
  const MAXP = 3.6, DEAD = .35;
  let drag = null;
  const rimBand = () => IceView.M / IceView.U + .25;
  const inward = s => [[0, 1], [-1, 0], [0, -1], [1, 0]][s];
  function aimFrom(g, x, y) {
    const [x0, y0] = E.startOf(g), vx = x - x0, vy = y - y0, d = Math.hypot(vx, vy);
    if (d < DEAD) return null;
    const [ix, iy] = inward(g.s);
    let a = Math.atan2(ix * vy - iy * vx, ix * vx + iy * vy), lim = false;
    if (Math.abs(a) > E.DIM.ANG_MAX) { a = Math.sign(a) * E.DIM.ANG_MAX; lim = true; }
    return { s: g.s, t: g.t, a, p: Math.min(1, (d - DEAD) / MAXP), lim };
  }
  function down(e) {
    if (!o.can()) { if (o.blocked) o.blocked(e); return; }
    const [x, y] = v.toField(e);
    const g = v.ghost;
    let mode = null;
    if (g) { const [gx, gy] = E.startOf(g); if (Math.hypot(x - gx, y - gy) < .95) mode = 'aim'; }
    if (!mode) {
      const rim = v.rimAt(x, y);
      if (rim && rim.out <= rimBand()) { v.ghost = { s: rim.s, t: rim.t, p: o.color() }; mode = 'slide'; v.aim = null; if (o.placed) o.placed(); }
      else if (g) mode = 'aim';
      else { if (o.inside) o.inside(); return; }
    }
    e.preventDefault();
    try { cv0().setPointerCapture(e.pointerId); } catch (_) {}
    drag = { id: e.pointerId, mode, x0: x, y0: y };
    v.rimHover = null; v.aim = null;
    if (mode === 'aim') move(e);
    v.draw(); cv0().classList.add('aiming');
  }
  const cv0 = () => v.cv;
  function move(e) {
    const [x, y] = v.toField(e);
    if (!drag) {   // the mouse over the rim: where the disc would go
      if (e.pointerType === 'mouse' && o.can() && !v.ghost) { const rim = v.rimAt(x, y); v.rimHover = rim && rim.out <= rimBand() ? { s: rim.s, t: rim.t, p: o.color() } : null; cv0().classList.toggle('can-throw', !!v.rimHover); v.draw(); }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const g = v.ghost; if (!g) return;
    const [ix, iy] = inward(g.s), [gx, gy] = E.startOf(g);
    if (drag.mode === 'slide') {
      const inn = (x - gx) * ix + (y - gy) * iy;
      if (inn < DEAD + .1) {   // still on the rim: slide the disc along it
        const tt = g.s === 0 || g.s === 2 ? x : y;
        g.t = Math.max(E.R, Math.min(E.N - E.R, tt)); v.aim = null; v.draw(); if (o.prompt) o.prompt(null); return;
      }
      drag.mode = 'aim';
    }
    const A = aimFrom(g, x, y);
    v.aim = A ? Object.assign(A, { guide: o.guide() }) : null;
    if (o.prompt) o.prompt(A);
    v.draw();
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    cv0().classList.remove('aiming');
    const A = v.aim; drag = null;
    if (A && !A.hint && A.p >= 0) { v.aim = null; o.onThrow({ s: A.s, t: A.t, a: A.a, p: A.p }); }
    else { v.aim = null; v.draw(); if (o.prompt) o.prompt(null); }
  }
  function cancel(e) { if (drag && e.pointerId === drag.id) { drag = null; v.aim = null; cv0().classList.remove('aiming'); v.draw(); if (o.prompt) o.prompt(null); } }
  v.cv.addEventListener('pointerdown', down);
  v.cv.addEventListener('pointermove', move);
  v.cv.addEventListener('pointerup', up);
  v.cv.addEventListener('pointercancel', cancel);
  v.cv.addEventListener('pointerleave', () => { if (!drag && v.rimHover) { v.rimHover = null; v.draw(); } });
  return { reset() { drag = null; v.ghost = null; v.aim = null; v.rimHover = null; v.draw(); }, get dragging() { return !!drag; } };
}

/* ---------------------------------------------------------------- playing a throw / a pick (animated) */
// the animation of a throw already decided: returns the simulate() result
async function animateThrow(v, b, p, th, opt) {
  opt = opt || {};
  const r = E.simulate(b, p, th, { frames: true });
  await v.throwAnim(r, p, { onEvent: ev => { if (ev.k === 'wall') SND.wall(ev.v); else SND.disc(ev.v); }, onFrame: sp => SND.slide(sp) });
  SND.slide(0);
  if (r.ok) { await v.settle(r.stop, p); SND.place(); await v.place(r.stop, r.board, r.flips, { onFlip: d => SND.flip(d) }); }
  else { SND.miss(); await v.fail(r); }
  return r;
}
async function animatePick(v, b, p, q) {
  const nb = E.play(b, p, q), fl = E.flipsAt(b, q, p);
  v.hl = null; v.targets = null;
  SND.pick(); SND.place();
  await v.place(q, nb, fl, { onFlip: d => SND.flip(d) });
  return { board: nb, flips: fl };
}

/* ---------------------------------------------------------------- the game flow */
let busy = 0, token = 0;
const input = ThrowInput(view, {
  can: () => canHumanThrow(),
  color: () => G.turn,
  guide: () => settings.guide,
  prompt: A => renderPrompt(A),
  inside: () => toast(t('pr.place').replace(/<[^>]+>/g, ''), '', 1600),
  placed: () => { hintShown = false; },
  onThrow: th => humanThrow(th),
});
function canHumanThrow() { return !!game && !game.over && viewIdx === null && !busy && G.turn && !G.pick && !isAI(G.turn); }
function canHumanPick() { return !!game && !game.over && viewIdx === null && !busy && G.turn && G.pick && !isAI(3 - G.turn); }
let hintShown = false;
async function humanThrow(th) {
  if (!canHumanThrow()) return;
  hintShown = false;
  await playThrow(th);
}
async function playThrow(th) {
  const my = ++token; busy++;
  const b = G.board, p = G.turn, tr = G.tr;
  view.targets = null; renderPrompt();
  const r = await animateThrow(view, b, p, th);
  busy--;
  if (my !== token) return;
  game.acts.push({ s: th.s, t: th.t, a: th.a, p: th.p });
  rebuild(); save();
  if (r.ok) toast(t('msg.ok', { n: r.flips.length }), 'ok');
  else { const left = E.TRIES - tr; toast((r.lost ? t('msg.out') : t('msg.miss')) + (left > 0 && G.turn === p && !G.pick ? '　' + t('msg.left', { n: left }) : ''), 'ng'); }
  afterAction(p, r.ok);
}
async function playPick(q) {
  const my = ++token; busy++;
  const b = G.board, p = G.turn;
  await animatePick(view, b, p, q);
  busy--;
  if (my !== token) return;
  game.acts.push({ q });
  rebuild(); save();
  toast(t('msg.picked', { o: cname(3 - p), sq: E.sqName(q) }), '');
  afterAction(p, true);
}
// after a throw / pick by p: passes, the end, then whoever acts next
function afterAction(p, placed) {
  let d = 900;
  if (placed && G.turn === p && G.turn) { setTimeout(() => toast(t('msg.pass', { c: cname(3 - p) }), '', 1700), d); d += 1900; }
  if (G.pick && pickWhy() === 'noreach') setTimeout(() => toast(t('msg.noreach', { c: cname(G.turn) }), '', 1900), d);
  sync();
  next();
}
async function next() {
  sync();
  if (!game || viewIdx !== null) return;
  if (!G.turn) { finish(); return; }
  const my = token;
  if (G.pick) {
    const chooser = 3 - G.turn;
    if (isAI(chooser)) {
      busy++; renderPrompt();
      view.hl = E.targets(G.board, G.turn); view.draw();
      const [res] = await Promise.all([ask({ kind: 'pick', b: G.board, p: G.turn, lv: game.lv[chooser] }), sleep(900)]);
      busy--;
      if (my !== token) return;
      view.hl = null;
      await playPick(res.q);
    } else { view.hl = E.targets(G.board, G.turn); view.targets = null; view.draw(); renderPrompt(); }
    return;
  }
  view.hl = null;
  if (isAI(G.turn)) {
    busy++; setThinking(G.turn, true); renderPrompt();
    const p = G.turn, lv = game.lv[p];
    const [res] = await Promise.all([ask({ kind: 'think', b: G.board, p, lv, tr: G.tr, seed: (Math.random() * 2 ** 31) | 0 }), sleep(game.mode === 'watch' ? 350 : 550)]);
    setThinking(p, false);
    if (my !== token) { busy--; return; }
    await view.showAim(res.shot, p, 650);
    await sleep(120);
    busy--;
    if (my !== token) { view.ghost = null; view.aim = null; view.draw(); return; }
    await playThrow(res.shot);
    return;
  }
  // the human throws: the rim lights up
  view.targets = settings.targets ? E.targets(G.board, G.turn) : null;
  view.draw();
}
function finish() {
  if (!game) return;
  if (!game.over) {
    game.over = true; save();
    const sc = E.score(G.board), w = game.resigned ? 3 - game.resigned : sc.winner;
    if (!game.recorded && window.GameRecord && game.mode === 'ai') {
      game.recorded = true; save();
      GameRecord.add({ mode: 'ai', res: !w ? 'd' : w === game.human ? 'w' : 'l', side: game.human - 1, opp: t('ai', { n: game.lv[3 - game.human] }), key: 'ai:' + game.lv[3 - game.human], n: game.acts.length, why: game.resigned ? 'resign' : '' });
    }
    SND.end(game.mode !== 'ai' || w === game.human);
    setTimeout(showResult, 700);
  }
  sync();
}
function showResult() {
  const sc = E.score(G.board), w = game.resigned ? 3 - game.resigned : sc.winner;
  $('#resultDisc').innerHTML = w ? `<span class="pdisc p${w}"></span>` : '<span class="pdisc p1"></span><span class="pdisc p2"></span>';
  $('#resultTitle').textContent = !w ? t('res.draw') : game.mode === 'ai' ? (w === game.human ? t('res.you') : t('res.lose')) : t('res.win', { c: cname(w) });
  $('#resultSub').innerHTML = (game.resigned ? esc(t('res.resign', { c: cname(game.resigned) })) + '<br>' : '') + t('res.score', { b: sc.b, w: sc.w, k: E.KOMI });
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
  if (game.mode === 'watch') { el.innerHTML = esc(t('pr.watch')); return; }
  if (G.pick) { const c = cname(G.turn), o = cname(3 - G.turn), w = pickWhy() === 'miss' ? '' : 'nr'; el.innerHTML = '<span>' + (isAI(3 - G.turn) ? esc(t('pr.picking' + w, { c, o })) : t('pr.pick' + w, { c, o })) + '</span>'; return; }
  if (isAI(G.turn)) { el.innerHTML = esc(t('think')); return; }
  if (A) { const pc = Math.round(A.p * 100); el.innerHTML = `${pips()}<b>${esc(t('pr.pull'))}</b><span class="pw">${esc(t('pr.power'))} <i style="--p:${pc}%"></i> ${pc}%</span>`; return; }
  el.innerHTML = pips() + '<span>' + (game.mode === 'pvp' ? `<b>${esc(t('turn', { c: cname(G.turn) }))}</b>　` : '') + t('pr.place') + '</span>';
}
// why the opponent picks: three misses, or no cell to flip can be reached ('noreach')
function pickWhy() { const h = G.hist[G.hist.length - 1]; return h && !h.ok && h.p === G.turn ? 'miss' : 'noreach'; }
function pips() { let h = '<span class="pips">'; for (let i = 1; i <= E.TRIES; i++) h += `<i class="${i >= G.tr ? 'on' : 'x'}"></i>`; return h + '</span>'; }
function moveNo(n) { let k = 0; for (let i = 0; i < n && i < G.hist.length; i++) if (G.hist[i].ok) k++; return k; }
function sync() {
  if (!game) { renderPrompt(); return; }
  const b = viewIdx !== null ? E.replay(game.acts.slice(0, viewIdx)).board : G.board;
  if (!busy) { view.set(b); view.last = lastCell(viewIdx !== null ? viewIdx : game.acts.length); }
  const [x, o] = E.count(b);
  $('#count1').textContent = x; $('#count2').textContent = o;
  $('#komi1').textContent = t('komi.short', { k: E.KOMI });
  $('#name1').textContent = pname(1); $('#name2').textContent = pname(2);
  for (const p of [1, 2]) {
    const el = $('#pl' + p), act = !game.over && viewIdx === null && (G.pick ? 3 - G.turn : G.turn) === p;
    el.classList.toggle('active', act);
    const sc = E.score(b); el.classList.toggle('won', game.over && (game.resigned ? 3 - game.resigned : sc.winner) === p);
  }
  $('#komiLine').innerHTML = t('komi.line', { k: E.KOMI });
  view.rimGlow = canHumanThrow() ? 1 : 0;
  if (!canHumanThrow()) { if (!input.dragging && !hintShown) { view.ghost = view.ghost && busy ? view.ghost : null; } view.targets = null; }
  if (canHumanPick()) view.hl = E.targets(G.board, G.turn);
  cv.classList.toggle('can-throw', canHumanThrow() || canHumanPick());
  $('#btnUndo').disabled = !undoTarget();
  $('#btnHint').disabled = !canHumanThrow();
  $('#btnResign').disabled = !game || game.over || game.mode === 'watch';
  renderKifu(); renderPrompt(); renderInfo();
}
function lastCell(n) { for (let i = Math.min(n, G.hist.length) - 1; i >= 0; i--) if (G.hist[i].ok) return G.hist[i].stop; return -1; }
function renderKifu() {
  const el = $('#kifu');
  if (!game || !game.acts.length) { el.innerHTML = `<div class="empty">${esc(t('kf.empty'))}</div>`; navSync(); return; }
  let h = '', k = 0;
  G.hist.forEach((e, i) => {
    let num = '', what;
    if (e.ok) { k++; num = k; }
    if (e.pick) what = `<span class="sq">${E.sqName(e.stop)}</span><span class="pk">${esc(t('kf.pick'))}</span>`;
    else if (e.ok) what = `<span class="sq">${E.sqName(e.stop)}</span><span>${esc(t('kf.ok', { n: e.flips.length }))}</span>`;
    else what = `<span class="sq">${e.lost ? '—' : E.sqName(e.stop)}</span><span class="x">${esc(e.lost ? t('kf.out') : t('kf.miss'))}</span>`;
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
function renderInfo() {
  if (!HB || !HB.on || !game) { if (HB) HB.setInfo(''); return; }
  const [x, o] = E.count(G.board);
  let h = `<span class="hb-chip"><span class="pdisc p1" style="width:14px;height:14px"></span><b>${x}</b><small>+${E.KOMI}</small> – <b>${o}</b><span class="pdisc p2" style="width:14px;height:14px"></span></span>`;
  if (!game.over && G.turn) h += `<span class="hb-chip">${esc(t('turn', { c: cname(G.pick ? 3 - G.turn : G.turn) }))}${G.pick ? '' : ' · ' + esc(t('throwN', { n: G.tr }))}</span>`;
  HB.setInfo(h);
}

/* ---------------------------------------------------------------- picks by the human (after the AI's / the other player's three misses) */
cv.addEventListener('click', e => {
  if (!canHumanPick()) return;
  const [x, y] = view.toField(e); if (x < 0 || y < 0 || x >= 8 || y >= 8) return;
  const q = (y | 0) * 8 + (x | 0);
  if (!E.targets(G.board, G.turn).includes(q)) return;
  playPick(q);
});

/* ---------------------------------------------------------------- buttons */
function undoTarget() {
  if (!game || game.mode === 'watch' || !game.acts.length || viewIdx !== null) return null;
  if (game.mode === 'pvp') return game.acts.length - 1;
  // back to the last time the human acted (a throw, or a pick for the AI), before their latest action
  for (let k = game.acts.length - 1; k >= 0; k--) {
    const s = E.replay(game.acts.slice(0, k));
    if (!s.turn) continue;
    const actor = s.pick ? 3 - s.turn : s.turn;
    if (actor === game.human) return k;
  }
  return null;
}
$('#btnUndo').onclick = () => {
  const k = undoTarget(); if (k == null) return;
  token++; busy = 0; setThinking(1, false); setThinking(2, false);
  game.acts = game.acts.slice(0, k); game.over = false; game.resigned = 0;
  rebuild(); input.reset(); view.hl = null; view.moving = null; view.flip.clear(); save(); hide('#resultOverlay');
  next();
};
$('#btnHint').onclick = async () => {
  if (!canHumanThrow()) return;
  const my = token; busy++; renderPrompt();
  $('#btnHint').classList.add('on');
  const res = await ask({ kind: 'think', b: G.board, p: G.turn, lv: E.LV_MAX, tr: G.tr, seed: 12345 });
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
    game.resigned = game.mode === 'ai' ? game.human : (G.pick ? 3 - G.turn : G.turn) || 1;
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
  draft = { mode: settings.mode, color: settings.color, level: settings.level, level2: settings.level2 };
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
}
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b) { draft.mode = b.dataset.v; ngSync(); } };
$('#segColor').onclick = e => { const b = e.target.closest('button'); if (b) { draft.color = +b.dataset.v; ngSync(); } };
$('#levelRange').oninput = e => { draft.level = +e.target.value; ngSync(); };
$('#levelRange2').oninput = e => { draft.level2 = +e.target.value; ngSync(); };
function designPickers() {
  $('#bdRow').innerHTML = BOARDS.map(k => `<button data-bd="${k}" class="${settings.bd === k ? 'sel' : ''}"><img src="img/bd-${k}.webp?v=1" alt="" loading="lazy"><span>${esc(t('bd.' + k))}</span></button>`).join('');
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
  Object.assign(settings, { mode: draft.mode, color: draft.color, level: draft.level, level2: draft.level2, targets: $('#optTargets').checked, guide: $('#optGuide').checked });
  hide('#newOverlay');
  startGame();
};
function startGame() {
  token++; busy = 0; setThinking(1, false); setThinking(2, false);
  game = newGameObj(); viewIdx = null; rebuild();
  input.reset(); view.hl = null; view.moving = null; view.trail = null; view.flip.clear(); view.last = -1;
  save(); sync(); next();
}

/* ---------------------------------------------------------------- rules: hands-on tour */
let TOUR = null;
function boardOf(spec) { const b = new Int8Array(64); for (const [cells, p] of spec) for (const c of cells.split(' ')) { if (!c) continue; b[(+c[1] - 1) * 8 + 'abcdefgh'.indexOf(c[0])] = p; } return b; }
// a small board inside a tour page: canvas sized to the page's box, the same throw as in the game
function tourBoard(api, b, o) {
  o = o || {};
  const c = document.createElement('canvas'); api.board.appendChild(c);
  const v = new IceView(c, { bd: settings.bd, st: settings.st }); v.set(b);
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
      if (opt.targets) v.targets = E.targets(b0, 1);
      v.rimGlow = 1;
      ThrowInput(v, {
        can: () => api.alive() && !busyT && !api.state.done, color: () => 1, guide: () => true,
        onThrow: async th => {
          busyT = true; v.rimGlow = 0; v.targets = null;
          const r = await animateThrow(v, b0, 1, th);
          if (!api.alive()) return;
          judge(api, r, v);
        },
      });
    },
  };
}
const TOUR_PAGES = () => [
  { id: 'intro', title: () => t('intro.t'), body: '', html: () => RuleTour.intro({ lang: LANG, img: '../images/icereversi.webp?v=1', origin: t('intro.origin'), players: t('intro.players'), time: t('intro.time'), history: t('intro.hist'), win: t('intro.win'), culture: t('intro.cult') }) },
  throwPage('throw', [['d5 e4', 1], ['d4 e5', 2]], (api, r) => { if (r.stop >= 0) api.ok(esc(t('tr.throw.ok'))); else api.ng(esc(t('tr.throw.ng'))); }),
  throwPage('flip', [['c3 d4 e5 f6 d6', 1], ['d5 e4 c5 e6 f4 c4', 2]], (api, r) => { if (r.ok) api.ok(esc(t('tr.flip.ok', { n: r.flips.length }))); else api.ng(esc(t('tr.flip.ng'))); }, { targets: true }),
  {
    id: 'miss', title: () => t('tr.miss.t'), body: () => t('tr.miss.b'), task: () => esc(t('tr.miss.task')),
    async setup(api) {
      const b0 = boardOf([['c3 d4 e5 f6 d6', 1], ['d5 e4 c5 e6 f4 c4', 2]]), v = tourBoard(api, b0);
      api.watch();
      await api.sleep(700);
      // three misses (a throw that stops where it flips nothing, one over the rim, one more short), then white picks
      const shots = missShots(b0);
      for (const th of shots) {
        if (!api.alive()) return;
        await v.showAim(th, 1, 600); await api.sleep(150);
        await animateThrow(v, b0, 1, th);
        await api.sleep(350);
      }
      if (!api.alive()) return;
      v.hl = E.targets(b0, 1); v.draw();
      await api.sleep(1100);
      if (!api.alive()) return;
      const q = E.pickFor(b0, 1, 6);
      await animatePick(v, b0, 1, q);
      api.done(); api.say(esc(t('tr.miss.done')) + ` (${E.sqName(q)})`, 'ok');
    },
  },
  throwPage('bounce', [['c4 b6 f2', 1], ['d4', 2]], (api, r, v) => {
    if (r.ok && r.hits.length) api.ok(esc(t('tr.bounce.ok')));
    else if (r.ok) api.ng(esc(t('tr.bounce.ng0')));
    else api.ng(esc(t('tr.bounce.ng')));
  }, { targets: true }),
  { id: 'end', title: () => t('tr.end.t'), body: () => t('tr.end.b'), html: () => `<figure class="tour-end">${boardSVG(endBoard())}<figcaption>${esc(t('tr.end.cap'))}</figcaption></figure>` },
];
// a still picture of a board (the board and stone pictures of the chosen design)
function boardSVG(b) {
  const M = IceView.M, U = IceView.U, S = 1000, r = E.R * U * S / (2 * .44);   // half the stone picture (the stone fills .44 of it each way)
  let h = `<svg viewBox="0 0 ${S} ${S}" role="img"><image href="img/bd-${settings.bd}.webp?v=1" width="${S}" height="${S}"/>`;
  for (let i = 0; i < 64; i++) if (b[i]) { const x = (M + U * E.cellX(i)) * S, y = (M + U * E.cellY(i)) * S; h += `<image href="img/st-${settings.st}-${b[i] === 1 ? 'b' : 'w'}.webp?v=1" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`; }
  return h + '</svg>';
}
// a position at the end: black 30, white 34 (the komi example)
function endBoard() {
  const b = new Int8Array(64);
  const rows = ['22221111', '22211111', '22122111', '21212211', '22121221', '22212122', '11121222', '11112222'];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r * 8 + c] = +rows[r][c];
  return b;
}
// three throws that miss on b (for black): found by trying throws until one stops on a cell that flips nothing, one goes out
function missShots(b) {
  const rnd = E.rng(4242), out = []; let stop = null, lost = null, k = 0;
  while ((!stop || !lost) && k++ < 4000) {
    const th = { s: (rnd() * 4) | 0, t: .6 + rnd() * 6.8, a: (rnd() * 2 - 1) * .7, p: rnd() };
    const r = E.simulate(b, 1, th);
    if (!r.ok && r.stop >= 0 && !stop && r.hits.length === 0) stop = th;
    if (!r.ok && r.lost && !lost && th.p > .55) lost = th;
  }
  let stop2 = null; k = 0;
  while (!stop2 && k++ < 4000) { const th = { s: (rnd() * 4) | 0, t: .6 + rnd() * 6.8, a: (rnd() * 2 - 1) * .5, p: rnd() * .4 }; const r = E.simulate(b, 1, th); if (!r.ok && r.stop >= 0 && th.s !== (stop && stop.s)) stop2 = th; }
  return [stop, lost, stop2].filter(Boolean);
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
  document.title = t('title') + (LANG === 'ja' ? ' — Ice Reversi' : '');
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
window.__ir = { get game() { return game; }, get G() { return G; }, view, settings, playThrow, startGame, setView, E };
})();
