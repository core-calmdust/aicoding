/* BITBOX — the DEBUG MENU (claude/bitbox-spec.md §5「デバッグモード」). window.BBDbg.
   こあ2 2026-12-16「全ゲーム：デバッグモードを追加してください（任意のステージからプレー可能とか）開発中はF3キーで入れるように」.
   F3 opens it over the game's screen (the game stands still under it; F3, B or Esc closes it). In it:
   - STAGE SELECT: a new run from any stage (in any mode, and any round / loop where the game has them).
   - STAGE (in a run): go to another stage keeping the run (score, lives); RESTART STAGE.
   - INFINITE LIVES / FREEZE TIMER / INVINCIBLE (what the game offers), GAME SPEED (STOP, ×1/4 … ×4; F4 steps one frame
     while stopped, or opens the stepping at once), INFO (FPS, mode, stage, frame, speed in the corner), the game's own
     extras (a bonus stage, the ending …).
   Which builds have it: while BITBOX is in BETA (const BETA below, the one switch) every game opens it with F3; after
   that only a game still being made — its row in js/games.js has pre, alpha or dev. ?debug=1 or localStorage
   'bitbox-debug' = '1' turns it on for every game (a released one too), ?debug=0 / '0' off for all.
   A game tells the menu about its stages with game.dbg (each game's game.js; every function is called with this = the game):
     dbg: {
       stages() → ['NAME', …]       the stages in order (their names, arcade English; required for the stage items)
       cur(S) → i                   the stage being played (default S.stage, else S.si)
       rounds: n                    the loops a run can be started on (S.round 1…n; default none)
       jump(i, o)                   in a run: go to stage i (o.round) keeping the run. Default: S.stage = i; loadStage(true)
                                    (S.si = i; startStage() for a game with startStage)
       go(i, o)                     a new run from stage i in mode o.mode. Default: newGame(o.mode), then jump(i, o)
       hold: { lives: 'lives', time: 'time' }   the S keys ('R.logs' for one further in) INFINITE LIVES / FREEZE TIMER keep from going down (timeWord:
                                    the item's name for a gauge that is not a clock, INFINITE AIR …)
       invOf(S) → obj               INVINCIBLE: the thing whose .inv is the game's safety blink after a miss (default S.P);
                                    raised for each step, put back after it (no blinking). inv: false — no INVINCIBLE
       cheats: ['lives'], cheat(S, set)   a game's own way to keep its lives (set.lives / set.time / set.inv on), after each step
       extra: [{ l: 'BONUS STAGE', run(o) }]   more items (o.mode, o.round); run starts what it names
     }
   Runs started here are ordinary runs (the bookkeeping counts them); S.dbg = 1 marks them. */
(function () {
'use strict';
const { D, IN } = BB;
const LS = 'bitbox-debug', LS_SET = 'bitbox-debug-set';

/* ---------------- on or off ---------------- */
function forced() {
  let q = null, l = null;
  try { q = new URLSearchParams(location.search).get('debug'); } catch (e) {}
  try { l = localStorage.getItem(LS); } catch (e) {}
  return q === '1' || q === '0' ? q : l === '1' || l === '0' ? l : null;
}
const FORCED = forced();
// THE SWITCH (こあ2 2026-12-16「正式版でも機能させてOKです（BitBOX本体のベータを外した時に取り除きます）」): while BITBOX itself is
// in BETA (the BETA tag by the logo, index.html) F3 works in every game, released ones too. When BETA comes off, set this
// to false: then only the games still marked pre / alpha / dev in games.js open it (or remove the menu altogether)
const BETA = true;
function enabled(g) {
  if (!g) return false;
  if (FORCED) return FORCED === '1';
  if (BETA) return true;
  const e = (window.BB_LIST || []).find(x => x.id === g.id);
  return !!(e && (e.pre || e.alpha || e.dev));
}

/* ---------------- settings (kept while the page is open, and in localStorage) ---------------- */
const SPEEDS = [[0, 'STOP'], [0.25, 'X1/4'], [0.5, 'X1/2'], [1, 'X1'], [2, 'X2'], [4, 'X4']];
const SET = Object.assign({ lives: 0, time: 0, inv: 0, info: 0, spd: 3 }, (() => { try { return JSON.parse(localStorage.getItem(LS_SET)) || {}; } catch (e) { return {}; } })());
SET.spd = 3;   // (the speed is never kept: a page always opens at ×1)
const keep = () => { try { const o = Object.assign({}, SET); delete o.spd; localStorage.setItem(LS_SET, JSON.stringify(o)); } catch (e) {} };

/* ---------------- the keys: F3 the menu, F4 one frame ---------------- */
let wantOpen = false, wantStep = 0;
addEventListener('keydown', e => {
  if (e.code !== 'F3' && e.code !== 'F4') return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (!enabled(window.BBX && window.BBX.game)) return;
  e.preventDefault(); e.stopPropagation();
  if (e.repeat && e.code === 'F3') return;
  if (e.code === 'F3') wantOpen = true;
  else { if (SET.spd !== 0) SET.spd = 0; else wantStep++; }   // F4: stop, then a frame a press
}, { capture: true });

/* ---------------- what the game offers ---------------- */
const clean = s => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9 .,!?:'\/\-&#()+=]/g, '').replace(/\s+/g, ' ').trim();
function info(g) {
  const d = g.dbg || {};
  let st = [];
  try { st = d.stages ? d.stages.call(g).map(clean) : []; } catch (e) { st = []; }
  const modes = [];
  try { if (g.selOpts) for (const r of g.selOpts.rows(g)) if (r.board) modes.push({ key: r.key, name: clean(r.name) || clean(r.key) }); } catch (e) {}
  if (!modes.length) for (const k of d.modes || ['normal']) modes.push({ key: k, name: clean(k) });
  const hold = d.hold || { lives: 'lives' };
  return { d, st, modes, hold };
}
const curOf = (g, d) => { const S = g.S || {}; try { if (d.cur) return d.cur.call(g, S) | 0; } catch (e) {} return (S.stage != null ? S.stage : S.si != null ? S.si : 0) | 0; };
function jump(g, d, i, o) {
  const S = g.S;
  if (d.jump) { d.jump.call(g, i, o); return; }
  if (g.loadStage && S.stage != null) { S.stage = i; if (o.round) S.round = o.round; g.loadStage(true); return; }
  if (g.startStage) { S.si = i; g.startStage(); return; }
  throw new Error('no way to start a stage');
}
function go(g, d, i, o) {
  if (d.go) d.go.call(g, i, o);
  else { g.newGame(o.mode); jump(g, d, i, o); }
  if (g.S) g.S.dbg = 1;
}

/* ---------------- holding lives / time / invincibility (around each step) ---------------- */
let held = {}, heldSid = null;
// INVINCIBLE: the game's own safety blink (the frames after a miss when nothing hurts) is raised for the step and put back
// after it, so the collisions see it and the picture does not blink
let invObj = null, invWas = 0;
const invOf = (g, d, S) => { try { return d.invOf ? d.invOf.call(g, S) : S.P; } catch (e) { return null; } };
function pre(g) {
  invObj = null;
  const S = g.S; if (!S || !g.playing() || !SET.inv) return;
  const d = g.dbg || {}, o = invOf(g, d, S);
  if (o && typeof o.inv === 'number' && o.inv < 2) { invObj = o; invWas = o.inv; o.inv = 2; }
}
function post(g) {
  const S = g.S; if (!S || !g.playing()) { heldSid = null; return; }
  if (S.sid !== heldSid) { heldSid = S.sid; held = {}; }
  const { d, hold } = info(g);
  for (const [k, on] of [['lives', SET.lives], ['time', SET.time]]) {
    const key = hold[k]; if (!key) continue;
    const path = key.split('.'), last = path.pop(); let o = S; for (const p of path) o = o && o[p];   // ('R.logs': a key further in)
    const v = o && o[last]; if (typeof v !== 'number') continue;
    if (!on || held[key] == null || v > held[key]) held[key] = v;   // (the most it has been while on: a 1UP raises it)
    else if (v < held[key]) o[last] = held[key];
  }
  if (d.cheat) { try { d.cheat.call(g, S, SET); } catch (e) {} }   // (a game's own way: SKY PINBALL's balls)
  if (invObj) { const o = invOf(g, d, S); if (o === invObj && o.inv <= 2) o.inv = Math.max(0, invWas - 1); invObj = null; }
}

/* ---------------- the frame rate, for INFO ---------------- */
let fps = 60, fT = performance.now(), fN = 0;
function tick() { fN++; const t = performance.now(); if (t - fT >= 500) { fps = Math.round(fN * 1000 / (t - fT)); fN = 0; fT = t; } }

/* ---------------- the menu ---------------- */
// api (from app.js): { start(fn) } — a new run through fn, the hall's front end set for play (resumed, the view, the hooks)
function make(g, api) {
  const W = g.w / BB.u(g), H = g.h / BB.u(g), tall = H > W;
  const I = info(g), { d, st, modes } = I;
  const inRun = () => g.playing() && g.S && !['select', 'entry'].includes(g.S.mode);
  let page = 'main', sel = 0, top = 0, t = 0, msg = null, msgT = 0;
  const cur0 = curOf(g, d);
  let mode = Math.max(0, modes.findIndex(m => m.key === ((g.S && g.S.gm) || 'normal'))); if (!modes[mode]) mode = 0;
  let round = Math.max(1, (g.S && g.S.round) | 0 || 1), jumpTo = inRun() ? cur0 : 0;
  const say = s => { msg = s; msgT = 120; };
  const run = f => { try { api.start(f); return 'close'; } catch (e) { console.error('BITBOX debug', e); say('FAILED: ' + clean(e.message).slice(0, 30)); Chip.sfx('move'); return null; } };
  const opt = () => ({ mode: modes[mode].key, round: d.rounds ? round : 0 });

  function mainRows() {
    const R = [];
    if (st.length) R.push({ l: 'STAGE SELECT', v: st.length + ' STAGES', act: () => { page = 'stage'; sel = 0; top = 0; } });
    else R.push({ l: 'STAGE SELECT', v: 'NONE', dim: true });
    if (inRun() && st.length) {
      R.push({ l: 'GO TO ' + st[jumpTo], v: () => '< ' + String(jumpTo + 1).padStart(2, '0') + ' >', lr: k => { jumpTo = (jumpTo + k + st.length) % st.length; }, act: () => run(() => { jump(g, d, jumpTo, { round: g.S.round }); g.S.dbg = 1; }) });
      R.push({ l: 'RESTART STAGE', act: () => run(() => { jump(g, d, curOf(g, d), { round: g.S.round }); g.S.dbg = 1; }) });
    }
    if (I.hold.lives || (d.cheats || []).includes('lives')) R.push({ l: 'INFINITE LIVES', tg: 'lives' });
    if (I.hold.time) R.push({ l: d.timeWord || 'FREEZE TIMER', tg: 'time' });
    if (d.inv !== false) R.push({ l: 'INVINCIBLE', tg: 'inv' });
    R.push({ l: 'GAME SPEED', v: () => '< ' + SPEEDS[SET.spd][1] + ' >', lr: k => { SET.spd = Math.max(0, Math.min(SPEEDS.length - 1, SET.spd + k)); } });
    R.push({ l: 'INFO DISPLAY', tg: 'info' });
    for (const x of d.extra || []) R.push({ l: clean(x.l), act: () => run(() => { x.run.call(g, opt()); if (g.S) g.S.dbg = 1; }) });
    R.push({ l: 'CLOSE', v: 'F3', act: () => 'close' });
    return R;
  }
  function stageRows() {
    const R = [];
    if (modes.length > 1) R.push({ l: 'MODE', v: () => '< ' + modes[mode].name + ' >', lr: k => { mode = (mode + k + modes.length) % modes.length; } });
    if (d.rounds) R.push({ l: d.roundWord || 'ROUND', v: () => '< ' + round + ' >', lr: k => { round = Math.max(1, Math.min(d.rounds, round + k)); } });
    st.forEach((n, i) => R.push({ l: String(i + 1).padStart(2, '0') + ' ' + n, stage: i, act: () => run(() => go(g, d, i, opt())) }));
    for (const x of d.extra || []) R.push({ l: clean(x.l), act: () => run(() => { x.run.call(g, opt()); if (g.S) g.S.dbg = 1; }) });
    R.push({ l: 'BACK', act: () => { page = 'main'; sel = 0; top = 0; } });
    return R;
  }
  const rows = () => page === 'main' ? mainRows() : stageRows();
  // where the list starts and how many rows fit
  const RY = 34, RH = 11, VIS = Math.floor((H - RY - 22) / RH);

  function step() {
    t++; if (msgT > 0) msgT--;
    const R = rows(); if (sel >= R.length) sel = R.length - 1;
    if (IN.p('u')) { sel = (sel - 1 + R.length) % R.length; Chip.sfx('move'); }
    if (IN.p('d')) { sel = (sel + 1) % R.length; Chip.sfx('move'); }
    const r = R[sel];
    if (r && (IN.p('l') || IN.p('r'))) {
      const k = IN.p('r') ? 1 : -1;
      if (r.lr) { r.lr(k); Chip.sfx('move'); }
      else if (r.tg) { SET[r.tg] ^= 1; keep(); Chip.sfx('move'); }
    }
    if (IN.p('a') || (IN.p('st') && page === 'stage' && r && r.stage != null)) {
      if (r && r.tg) { SET[r.tg] ^= 1; keep(); Chip.sfx('select'); }
      else if (r && r.act && !r.dim) { Chip.sfx('select'); const o = r.act(); if (o === 'close') return 'close'; }
    }
    if (IN.p('b') || IN.p('sel') || (IN.p('st') && !(page === 'stage' && r && r.stage != null))) {
      if (page !== 'main') { page = 'main'; sel = 0; top = 0; Chip.sfx('move'); }
      else return 'close';
    }
    if (sel < top) top = sel; if (sel >= top + VIS) top = sel - VIS + 1;
    return null;
  }

  function draw(ctx) {
    const o = D.use(ctx), x = ctx;
    try {
      x.save(); x.globalAlpha = 0.72; x.fillStyle = BB.PAL['0']; x.fillRect(0, 0, W, H); x.restore();
      const X0 = W > 300 ? 28 : 12, XR = W - X0;
      D.rect(0, 0, W, 22, '1');
      for (let i = 0; i < 3; i++) D.rect(0, 22 + i, W, 1, ['t', 'y', 'm'][i]);
      const head = page === 'main' ? 'DEBUG MENU' : 'STAGE SELECT', fit = Math.floor((XR - X0 - D.tw(head) - 16) / 8);
      const name = clean(((window.BB_LIST || []).find(e => e.id === g.id) || {}).title || g.id);
      D.text(head, X0, 8, 'l', { sh: '0' });
      if (name.length <= fit) D.text(name, XR, 8, '6', { a: 'r', sh: false });   // (the game's name where it fits)
      const R = rows();
      for (let k = 0; k < VIS && top + k < R.length; k++) {
        const i = top + k, r = R[i], y = RY + k * RH, on = i === sel;
        if (on) { D.rect(X0 - 8, y - 2, XR - X0 + 16, RH, '2'); D.text('>', X0 - 8, y, 'm', { sh: false }); }
        const cur = r.stage != null && inRun() && r.stage === curOf(g, d);
        const lw = Math.floor((XR - X0 - (r.v || r.tg ? 64 : 0)) / 8);
        D.text(r.l.slice(0, lw), X0 + 2, y, r.dim ? '9' : on ? 'l' : cur ? 'y' : '7', { sh: false });
        const v = r.tg ? (SET[r.tg] ? 'ON' : 'OFF') : typeof r.v === 'function' ? r.v() : r.v;
        if (v != null) D.text(v, XR, y, r.tg && SET[r.tg] ? 'm' : on ? 'x' : '6', { a: 'r', sh: false });
      }
      if (top > 0) D.text('↑', W / 2, RY - 9, '6', { a: 'c', sh: false });
      if (top + VIS < R.length) D.text('↓', W / 2, RY + VIS * RH - 1, '6', { a: 'c', sh: false });
      D.rect(0, H - 14, W, 14, '1');
      const foot = msgT > 0 ? msg : page === 'main' ? (tall ? 'A OK  B CLOSE' : 'A OK  <> CHANGE  B/F3 CLOSE') : (tall ? 'A PLAY  B BACK' : 'A PLAY FROM THERE  B BACK');
      D.text(foot, W / 2, H - 10, msgT > 0 ? 'm' : '5', { a: 'c', sh: false });
    } finally { D.use(o); }
  }
  return { step, draw };
}

/* ---------------- INFO, in the corner while playing ---------------- */
function hud(g, ctx) {
  if (!SET.info && SET.spd === 3) return;
  const o = D.use(ctx);
  try {
    const S = g.S || {}, d = g.dbg || {}, L = [];
    const sp = SPEEDS[SET.spd][1];
    if (SET.info) {
      L.push('FPS ' + fps);
      L.push('MODE ' + clean(S.mode).slice(0, 10));
      if (g.playing()) {
        L.push('STAGE ' + (curOf(g, d) + 1) + (S.round > 1 ? ' R' + S.round : ''));
        if (S.frame != null) L.push('F ' + S.frame);
        const c = [SET.lives && 'L', SET.time && 'T', SET.inv && 'I'].filter(Boolean).join('');
        if (c) L.push('CHEAT ' + c);
      }
    }
    if (SET.spd !== 3) L.push(SET.spd === 0 ? 'STOP F4' : 'SPEED ' + sp);
    const w = Math.max(...L.map(s => D.tw(s))) + 6, h = L.length * 9 + 4;
    ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = BB.PAL['0']; ctx.fillRect(2, 2, w, h); ctx.restore();
    L.forEach((s, i) => D.text(s, 5, 5 + i * 9, i === L.length - 1 && SET.spd !== 3 ? 'm' : 'x', { sh: false }));
  } finally { D.use(o); }
}

window.BBDbg = {
  enabled, make, pre, post, hud, tick,
  info, go: (g, i, o) => go(g, g.dbg || {}, i, o), jump: (g, i, o) => jump(g, g.dbg || {}, i, o),   // (also for scripts that check the stages)
  get speed() { return SPEEDS[SET.spd][0]; },
  get stopped() { return SET.spd === 0; },
  takeOpen() { const w = wantOpen; wantOpen = false; return w; },
  takeStep() { if (wantStep > 0) { wantStep--; return true; } return false; },
  set: SET,
};
})();
