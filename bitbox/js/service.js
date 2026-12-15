/* BITBOX — the operator's side of the cabinet: the TEST MODE (soft DIP switches, coin settings, bookkeeping, the input,
   sound, colour and monitor tests) and the coins and credits (claude/bitbox-spec.md §1「テストモード」).
   こあ2 2026-12-15「本物のACっぽくランク調整などをいじれるDIPメニューを実装して、NEOGEOとかでもコインオペ用のコイン数チェックとか
   ボタン入力テストとかランクをいじれるようにしたい。現在の難易度はNORMALで、それを前後できる」「あとサウンドテストもか」.
   Like a real board: the TEST switch (F2, the settings menu's TEST MODE, or SELECT + START at the title on a pad) takes
   the screen over with a menu in the arcade font; EXIT restarts the cabinet (the boot logo again).
   - SW1 (per game, read by a new run through core.js BB.dipRun): DIFFICULTY LEVEL-1 … LEVEL-8 (LEVEL-4 NORMAL = the game
     as tuned; the rank multiplies the game's own pace functions, BB.rk), LIVES 2–5, BONUS LIFE (the game's own scores ×1,
     ×0.5, ×2, or none). SW2 (per game): GAME MODE (the mode select, or one mode only), CONTINUE (as the mode / unlimited /
     3 / none), SELECT TIME (js/modesel.js). Drawn as banks of eight switches; the factory setting is all OFF.
   - SW3 (the whole cabinet): COIN (FREE PLAY, the factory setting, or 1 COIN 1 CREDIT …), DEMO SOUND.
   - With coins: the screen shows CREDIT n (and INSERT COIN); 5 drops a coin, 9 is the SERVICE button (a credit for
     nothing), a pad's SELECT and the touch COIN button drop one too. START at the title takes a credit (given back if the
     mode select is left without playing); YES at CONTINUE? needs one.
   - Bookkeeping counts coins, credits, plays per mode, continues, tutorials and play time, per game and for the cabinet.
   Everything is kept in localStorage 'bitbox-svc' (the DIP banks in core.js); credits live only while the page is open, as
   in a board's RAM. */
(function () {
'use strict';
const { D, IN } = BB;

/* ---------------- settings ---------------- */
const SYS0 = { coin: 0, demo: 0 };
const COINS = [[0, 0, 'FREE PLAY'], [1, 1, '1 COIN 1 CREDIT'], [1, 2, '1 COIN 2 CREDITS'], [1, 3, '1 COIN 3 CREDITS'], [2, 1, '2 COINS 1 CREDIT'], [2, 3, '2 COINS 3 CREDITS'], [3, 1, '3 COINS 1 CREDIT'], [4, 1, '4 COINS 1 CREDIT']];
const LV_NAME = ['EASIEST', '', '', 'NORMAL', '', '', '', 'HARDEST'];
const EXT_NAME = ['STANDARD', 'EARLY X0.5', 'LATE X2', 'NONE'];
let sysC = null;   // (read every frame for the screen's CREDIT line: kept until the next save)
const sys = () => sysC || (sysC = Object.assign({}, SYS0, BB.svcLoad().sys));
const save = o => { BB.svcSave(o); sysC = null; };
function setSys(k, v) { const o = BB.svcLoad(); o.sys = Object.assign({}, SYS0, o.sys); o.sys[k] = v; save(o); }
function setDip(id, k, v) { const o = BB.svcLoad(); o.dip = o.dip || {}; o.dip[id] = Object.assign({}, BB.DIP0, o.dip[id]); o.dip[id][k] = v; save(o); }
// a game reads SW1 if its new runs go through BB.dipRun (the dev games do not yet)
const hasDip = g => !!g && /dipRun/.test(String(g.newGame));

/* ---------------- bookkeeping ---------------- */
function book() { const o = BB.svcLoad(); return o.book || { since: Date.now(), coin: 0, svc: 0, g: {} }; }
function bookEdit(f) { const o = BB.svcLoad(); o.book = o.book || { since: Date.now(), coin: 0, svc: 0, g: {} }; f(o.book); save(o); }
const gBook = (b, id) => b.g[id] || (b.g[id] = { plays: 0, conts: 0, tut: 0, time: 0, longest: 0, coins: 0, credits: 0, modes: {} });

/* ---------------- coins and credits ---------------- */
let credits = 0, coinPart = 0, held = 0, flash = 0;   // held: a credit taken by START, until the run starts (or is given back)
const free = () => sys().coin === 0;
const rate = () => COINS[sys().coin] || COINS[0];
function coin(gid) {
  const [c, cr] = rate();
  bookEdit(b => { b.coin++; if (gid) gBook(b, gid).coins++; });
  if (!c) return;   // (free play: counted, nothing to buy)
  coinPart++; if (coinPart >= c) { coinPart -= c; credits = Math.min(99, credits + cr); }
  Chip.sfx('coin');
}
function service() { bookEdit(b => { b.svc++; }); credits = Math.min(99, credits + 1); Chip.sfx('coin'); }
// START at the title: a credit is held for the run about to begin
function take() { if (free()) return true; if (credits < 1) { flash = 90; Chip.sfx('move'); return false; } credits--; held++; return true; }
function giveBack() { if (held) { credits += held; held = 0; } }

/* ---------------- following the game (app.js calls track() after each step) ---------------- */
let run = null;   // { sid, gid, t, conts }
function track(g, frames) {
  const S = g.S, on = !!(S && S.sid && g.playing());
  if (on && (!run || run.sid !== S.sid || run.gid !== g.id)) {
    if (run) endRun();
    run = { sid: S.sid, gid: g.id, t: 0, conts: S.conts || 0, tut: !!S.tut };
    held = 0;   // the credit is spent
    bookEdit(b => { const e = gBook(b, g.id); if (S.tut) e.tut++; else { e.plays++; e.modes[S.gm || 'normal'] = (e.modes[S.gm || 'normal'] || 0) + 1; } e.credits++; });
  }
  if (run && on && run.sid === S.sid) {
    if (!['continue', 'gameover', 'entry', 'ending'].includes(S.mode)) run.t += frames;   // (the time played, not spent on the screens after)
    if ((S.conts || 0) > run.conts) {   // a continue: a credit (paid at YES, see gate())
      const n = S.conts - run.conts; run.conts = S.conts;
      if (S.contAll) S.cont = 9;   // CONTINUE UNLIMITED (SW2): the stock never runs down
      if (!free()) credits = Math.max(0, credits - n);
      bookEdit(b => { const e = gBook(b, g.id); e.conts += n; e.credits += n; });
    }
  }
  let ret = null;
  if (!on && run && run.tut && !free() && S && S.mode === 'select') ret = 'tutOver';
  if (!on) { if (run) endRun(); if (held && g.S && !['select'].includes(g.S.mode) && !g.playing()) giveBack(); }
  if (flash > 0) flash--;
  return ret;
}
function endRun() {
  const r = run; run = null; if (!r || r.t < 1) return;
  bookEdit(b => { const e = gBook(b, r.gid); e.time += r.t; e.longest = Math.max(e.longest, r.t); });
}
// the CONTINUE? screen with no credit: YES cannot be taken (the game's YES is S.cs 0)
function gate(g) {
  if (free() || credits > 0) return;
  const S = g.S; if (!S || S.mode !== 'continue' || !(S.cs === 0 || S.cs == null)) return;
  if (IN.press.a || IN.press.st) { IN.press.a = IN.press.st = false; flash = 90; Chip.sfx('move'); }
}
// the games print the coins themselves (core.js BB.coinTxt / startTxt / contN: FREE PLAY or CREDIT nn at the title, PUSH
// START or INSERT COIN, the credits at CONTINUE?). What is left to the hall: a START or YES refused for want of a credit
// flashes INSERT COIN over the screen for a moment and a beep
// (a 640×480 game, BB.u 2: drawn by app.js into a 320×240 picture through BB.lowUI, w h its size; ovOn says when)
const ovOn = () => !free() && flash && ((flash >> 3) & 1);
function overlay(g, vw, vh) {
  if (!ovOn()) return;
  const W = vw || g.w, H = vh || g.h, t = 'INSERT COIN', w = D.tw(t, 2) + 16, y = Math.round(H * 0.42);
  D.rect(W / 2 - w / 2, y - 6, w, 26, '0'); D.frame(W / 2 - w / 2, y - 6, w, 26, 'm'); D.text(t, W / 2, y, 'm', { a: 'c', s: 2, sh: false });
}

/* ---------------- the TEST MODE ---------------- */
const VER = 'BITBOX BIOS 1.00';
const tm = f => { const s = Math.floor(f / 60), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s % 60).padStart(2, '0'); };
const dateOf = t => { const d = new Date(t); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
const clean = s => String(s).toUpperCase().replace(/[^A-Z0-9 .,!?:'\/()&+-]/g, ' ').replace(/\s+/g, ' ').trim();

function make(g, o) {
  // (a 640×480 game: the menu is laid out at 320×240 and doubled — app.js draws it through BB.lowUI)
  const W = g.w / BB.u(g), H = g.h / BB.u(g), X0 = W > 300 ? 24 : 12, XR = W - X0;
  const TITLE = clean(((window.BB_LIST || []).find(e => e.id === g.id) || {}).title || g.title || g.id);
  let page = 'main', sel = 0, t = 0, msg = null, ask = null, sub = 0;
  const cnt = {}; let holdSt = 0, lastDev = IN.last;
  const go = (p, s) => { page = p; sel = s || 0; t = 0; ask = null; sub = 0; Chip.sfx('select'); };
  const back = () => { if (page === 'main') return; if (page === 'sound') Chip.stop(); go('main', Math.max(0, MAIN.findIndex(m => m.p === page))); };
  const MAIN = [
    { l: 'INPUT TEST', p: 'input' }, { l: 'SOUND TEST', p: 'sound' }, { l: 'COLOR TEST', p: 'color' }, { l: 'MONITOR TEST', p: 'monitor' },
    { l: 'GAME SETTINGS 1', p: 'sw1', r: 'SW1' }, { l: 'GAME SETTINGS 2', p: 'sw2', r: 'SW2' }, { l: 'COIN SETTINGS', p: 'sw3', r: 'SW3' }, { l: 'BOOKKEEPING', p: 'book' }, { l: 'DATA CLEAR', p: 'clear' }, { l: 'EXIT', p: 'exit' },
  ];
  // the songs and effects of the game in the cabinet
  const songs = Object.keys(g.music.songs), sfxs = Object.keys(g.music.sfx);
  let bgm = 0, se = 0, playing = null, playT = 0;
  Chip.stop();

  /* ---- drawing helpers ---- */
  const head = (title, right) => {
    D.rect(0, 0, W, 22, '1');
    for (let i = 0; i < 3; i++) D.rect(0, 22 + i, W, 1, ['t', 'y', 'm'][i]);   // the cube's three colours
    D.text(title, X0, 8, 'l', { sh: '0' });
    if (right) D.text(right, XR, 8, '6', { a: 'r', sh: false });
  };
  const foot = (txt) => { D.rect(0, H - 14, W, 14, '1'); D.text(txt, W / 2, H - 10, '5', { a: 'c', sh: false }); };
  const row = (y, label, val, on, opt) => {
    opt = opt || {};
    if (on) { D.rect(X0 - 8, y - 2, XR - X0 + 16, 11, '2'); D.text('>', X0 - 8, y, 'm', { sh: false }); }
    D.text(label, X0 + 2, y, on ? 'l' : opt.dim ? '9' : '7', { sh: false });
    if (val != null) D.text(val, XR, y, opt.vc || (on ? 'x' : '6'), { a: 'r', sh: false });
  };
  // a bank of eight DIP switches: bits[i] 1 = ON (knob up); mark: the switches of the item chosen
  const BANK_H = 40;
  const bankY = () => H - (H > 260 ? 92 : 76);
  const bank = (y, name, bits, mark) => {
    const sw = W > 300 ? 16 : 13, bw = sw * 8 + 8, bx = Math.round(W / 2 - bw / 2) + 12;
    D.text(name, bx - 30, y + 16, '6', { sh: false });
    D.rect(bx + 2, y + 2, bw, BANK_H, '1');   // (its shadow)
    D.rect(bx, y, bw, BANK_H, 'q'); D.frame(bx, y, bw, BANK_H, 'r'); D.rect(bx + 1, y + 1, bw - 2, 1, 'p');
    D.text('ON', bx + 4, y + 2, '7', { sh: false }); D.text('↑', bx + 22, y + 2, '7', { sh: false });
    for (let i = 0; i < 8; i++) {
      const x = bx + 4 + i * sw, on = !!bits[i], mk = mark && mark.includes(i), lit = mk && ((t >> 4) & 1);
      D.rect(x + 1, y + 11, sw - 4, 16, '0');
      D.rect(x + 2, y + (on ? 12 : 19), sw - 6, 7, lit ? 'l' : 'D'); D.rect(x + 2, y + (on ? 18 : 25), sw - 6, 1, lit ? 'n' : 'E');
      D.text(String(i + 1), x + (sw - 4) / 2 - 3, y + 30, mk ? 'l' : 'a', { sh: false });
    }
  };
  const box = (x, y, w, h, c) => { D.frame(x, y, w, h, c || '4'); };

  /* ---- the banks: SW1 and SW2 (this game), SW3 (the cabinet). A row: k (the setting), its n values, v (its words),
     bits (its switches); the value as an index (the GAME MODE is kept as the mode's key, kept here as its place in MODES) ---- */
  const lifeWord = g.dipLives || 'LIVES';
  const MODES = [''].concat(g.selOpts ? g.selOpts.rows(g).filter(r => r.board).map(r => r.key) : []);
  const modeName = k => { if (!k) return 'SELECT'; const r = g.selOpts.rows(g).find(x => x.key === k); return clean(r ? r.name : k) + ' ONLY'; };
  const enc = (v, n) => [v & 1, v >> 1 & 1, v >> 2 & 1].slice(0, n);   // (the factory setting is all OFF)
  const BANKS = {
    sw1: {
      name: 'SW1', title: 'GAME SETTINGS', game: true,
      get: () => BB.dip(g.id), set: (k, v) => setDip(g.id, k, v), def: BB.DIP0,
      rows: [
        { k: 'diff', l: 'DIFFICULTY', n: 8, v: d => 'LEVEL-' + (d.diff + 1) + (LV_NAME[d.diff] ? ' ' + LV_NAME[d.diff] : ''), bits: [0, 1, 2] },
        { k: 'lives', l: lifeWord, n: 4, v: d => String((g.dipLivesV || BB.DIP_LIVES)[d.lives]), bits: [3, 4] },   // (dipLivesV: a game with no spare lives sets its own, RAPID RAFTERS' START LOGS)
        { k: 'ext', l: g.dipExt || 'BONUS LIFE', n: 4, v: d => EXT_NAME[d.ext], bits: [5, 6] },
        { l: 'FACTORY SETTINGS', act: 'reset', keys: ['diff', 'lives', 'ext'] }, { l: 'EXIT', act: 'back' },
      ],
      bits: d => [...enc((d.diff + 5) % 8, 3), ...enc((d.lives + 3) % 4, 2), ...enc(d.ext, 2), 0],
      note: '8 UNUSED  FACTORY: ALL OFF',
    },
    sw2: {
      name: 'SW2', title: 'GAME SETTINGS', game: true,
      get: () => { const d = BB.dip(g.id); return Object.assign(d, { mode: Math.max(0, MODES.indexOf(d.mode)) }); },
      set: (k, v) => setDip(g.id, k, k === 'mode' ? MODES[v] : v), def: Object.assign({}, BB.DIP0, { mode: 0 }),
      rows: [
        { k: 'mode', l: 'GAME MODE', n: MODES.length, v: d => modeName(MODES[d.mode]), bits: [0, 1, 2] },
        { k: 'cont', l: 'CONTINUE', n: 4, v: d => ['AS THE MODE', 'UNLIMITED', '3 TIMES', 'NONE'][d.cont], bits: [3, 4] },
        { k: 'time', l: 'SELECT TIME', n: 4, v: d => BB.DIP_TIME[d.time] ? BB.DIP_TIME[d.time] + ' SEC' : 'NONE', bits: [5, 6] },
        { l: 'FACTORY SETTINGS', act: 'reset', keys: ['mode', 'cont', 'time'] }, { l: 'EXIT', act: 'back' },
      ],
      bits: d => [...enc(d.mode, 3), ...enc(d.cont, 2), ...enc(d.time, 2), 0],
      note: '8 UNUSED  FACTORY: ALL OFF',
      tip: d => MODES[d.mode] && d.cont === 0 && MODES[d.mode] === 'arcade' && !g.arcadeCont ? 'ARCADE: NO CONTINUE AS IT IS' : null,   // (arcadeCont: a game whose ARCADE continues, ぺったんたん！)
    },
    sw3: {
      name: 'SW3', title: 'COIN SETTINGS', sub: 'THE WHOLE CABINET',
      get: sys, set: (k, v) => { setSys(k, v); if (k === 'coin') coinPart = 0; }, def: SYS0,
      rows: [
        { k: 'coin', l: 'COIN', n: 8, v: s => COINS[s.coin][2], bits: [0, 1, 2] },
        { k: 'demo', l: 'DEMO SOUND', n: 2, v: s => s.demo ? 'OFF' : 'ON', bits: [3] },
        { l: 'CREDITS', info: () => free() ? 'FREE PLAY' : String(credits) },
        { l: 'FACTORY SETTINGS', act: 'reset', keys: ['coin', 'demo'] }, { l: 'EXIT', act: 'back' },
      ],
      bits: s => [...enc(s.coin, 3), s.demo, 0, 0, 0, 0],
      note: '5-8 UNUSED  FACTORY: ALL OFF', keys: 'KEY 5 COIN  KEY 9 SERVICE',
    },
  };
  /* ---- DATA CLEAR ---- */
  const CLR = [
    { l: 'BOOKKEEPING CLEAR', act: 'clrBook', say: 'BOOKKEEPING CLEARED' },
    { l: 'HIGH SCORE CLEAR', act: 'clrScore', say: 'HIGH SCORES CLEARED', dim: !g.boardKey },
    { l: 'SETTINGS CLEAR', act: 'clrSet', say: 'ALL SETTINGS TO FACTORY' },
    { l: 'EXIT', act: 'back' },
  ];
  function doAct(a) {
    if (a === 'back') return back();
    if (a === 'reset') { const B = BANKS[page]; for (const r of B.rows) if (r.k) B.set(r.k, B.def[r.k]); msg = { s: B.name + ' FACTORY SETTINGS', t: 90 }; Chip.sfx('select'); return; }
    if (a === 'clrBook') { const o = BB.svcLoad(); delete o.book; save(o); }
    if (a === 'clrScore') {   // every board of this game (the base key and its -easy, -arcade, -daily-… boards)
      const base = g.boardKey('normal'), r = BB.load();
      if (r.scores) for (const k of Object.keys(r.scores)) if (k === base || k.startsWith(base + '-')) delete r.scores[k];
      BB.save(r);
    }
    if (a === 'clrSet') { const o = BB.svcLoad(); delete o.dip; delete o.sys; save(o); credits = 0; coinPart = 0; }
    msg = { s: CLR.find(c => c.act === a).say, t: 100 }; Chip.sfx('coin');
  }

  /* ---- step ---- */
  function step() {
    t++; if (msg && --msg.t <= 0) msg = null;
    if (IN.last !== lastDev) lastDev = IN.last;
    const p = k => IN.p(k);
    const nav = list => {
      if (p('u')) { do sel = (sel + list.length - 1) % list.length; while (list[sel].info); Chip.sfx('move'); }
      if (p('d')) { do sel = (sel + 1) % list.length; while (list[sel].info); Chip.sfx('move'); }
    };
    if (page === 'main') {
      nav(MAIN);
      if (p('a') || p('st')) { const m = MAIN[sel]; if (m.p === 'exit') { Chip.sfx('select'); return 'exit'; } go(m.p); }
      return;
    }
    if (page === 'input') {   // every input is the thing tested: only START held (or the pause button) leaves
      for (const k of ['u', 'd', 'l', 'r', 'a', 'b', 'st', 'sel', 'coin', 'svc', 'test']) if (IN.p(k)) cnt[k] = (cnt[k] || 0) + 1;
      if (IN.h('st')) { if (++holdSt >= 90) { holdSt = 0; back(); } } else holdSt = 0;
      return;
    }
    if (page === 'sound') {
      const R = 3;
      if (p('u')) { sel = (sel + R - 1) % R; Chip.sfx('move'); }
      if (p('d')) { sel = (sel + 1) % R; Chip.sfx('move'); }
      if (sel < 2 && (p('l') || p('r'))) { const d = p('r') ? 1 : -1; if (sel === 0) bgm = (bgm + d + songs.length) % songs.length; else se = (se + d + sfxs.length) % sfxs.length; }
      if (p('a')) { if (sel === 0 && songs.length) { Chip.play(songs[bgm]); playing = songs[bgm]; playT = 0; } else if (sel === 1 && sfxs.length) Chip.sfx(sfxs[se]); else if (sel === 2) { Chip.stop(); return back(); } }
      if (p('b')) { Chip.stop(); playing = null; }
      if (p('st')) { Chip.stop(); return back(); }
      if (playing) { if (Chip.cur !== playing) playing = null; else playT++; }
      return;
    }
    if (page === 'color' || page === 'monitor') {
      const N = page === 'color' ? 3 : 7;
      if (p('a') || p('r') || p('d')) { sub = (sub + 1) % N; t = 0; Chip.sfx('move'); }
      if (p('l') || p('u')) { sub = (sub + N - 1) % N; t = 0; Chip.sfx('move'); }
      if (p('b') || p('st')) back();
      return;
    }
    if (BANKS[page]) {
      const B = BANKS[page], list = B.rows;
      if (B.game && !hasDip(g)) { if (p('a') || p('b') || p('st')) back(); return; }
      nav(list);
      const it = list[sel];
      if (it.k && (p('l') || p('r') || p('a'))) { const v = (B.get()[it.k] + (p('l') ? -1 : 1) + it.n) % it.n; B.set(it.k, v); Chip.sfx('move'); }
      else if (it.act && (p('a') || p('st'))) doAct(it.act);
      if (p('b')) back();
      return;
    }
    if (page === 'book') { if (p('l') || p('r')) { sub ^= 1; Chip.sfx('move'); } if (p('a') || p('b') || p('st')) back(); return; }
    if (page === 'clear') {
      if (ask) {
        if (p('l') || p('r')) { ask.yes ^= 1; Chip.sfx('move'); }
        if (p('a') || p('st')) { const a = ask.act, y = ask.yes; ask = null; if (y) doAct(a); else Chip.sfx('select'); }
        if (p('b')) ask = null;
        return;
      }
      nav(CLR);
      const it = CLR[sel];
      if (p('a') || p('st')) { if (it.act === 'back') back(); else if (!it.dim) { ask = { act: it.act, yes: 0 }; Chip.sfx('select'); } }
      if (p('b')) back();
    }
  }

  /* ---- draw ---- */
  function draw(ctx) {
    const o = D.use(ctx); D.clear('0');
    try { PAGES[page](); } finally { D.use(o); }
  }
  const PAGES = {
    main() {
      head('TEST MODE', free() ? 'FREE PLAY' : 'CREDIT ' + credits);
      D.text(TITLE, W / 2, 34, 'x', { a: 'c', sh: false });
      D.text((g.h > g.w ? 'TATE ' : 'YOKO ') + g.w + 'X' + g.h, W / 2, 46, '9', { a: 'c', sh: false });
      const y0 = H > 260 ? 72 : 58, dy = H > 260 ? 20 : 14;
      MAIN.forEach((m, i) => row(y0 + i * dy, String(i + 1).padStart(2) + '. ' + m.l, m.r || null, i === sel));
      D.text(VER, W / 2, H - 28, '3', { a: 'c', sh: false });
      foot('↑↓ CHOOSE  A ENTER');
    },
    input() {
      head('INPUT TEST', lastDev === 'pad' ? 'GAMEPAD' : lastDev === 'touch' ? 'TOUCH' : 'KEYBOARD');
      const tall = H > 260, cx = tall ? W / 2 : X0 + 56, cy = tall ? 92 : 88, R = 34;
      // the lever: an eight-way gate with the ball where it is pushed
      const lx = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0), ly = (IN.h('d') ? 1 : 0) - (IN.h('u') ? 1 : 0);
      for (let a = 0; a < 8; a++) {
        const a0 = a * Math.PI / 4 + Math.PI / 8, a1 = a0 + Math.PI / 4;
        const x0 = cx + Math.cos(a0) * R, y0 = cy + Math.sin(a0) * R, x1 = cx + Math.cos(a1) * R, y1 = cy + Math.sin(a1) * R;
        for (let k = 0; k <= 12; k++) D.px(x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12, '4');
      }
      const dirOn = (dx, dy) => lx === dx && ly === dy;
      for (const [dx, dy] of [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]) {
        const n = Math.hypot(dx, dy), x = cx + dx / n * (R - 8), y = cy + dy / n * (R - 8);
        D.rect(x - 2, y - 2, 4, 4, dirOn(dx, dy) ? 'm' : '2');
      }
      const n = Math.hypot(lx, ly) || 1, bx = cx + lx / n * 16, by = cy + ly / n * 16;
      D.rect(cx - 2, cy - 2, 4, 4, '9'); for (let k = 0; k <= 8; k++) D.rect(cx + (bx - cx) * k / 8 - 1, cy + (by - cy) * k / 8 - 1, 3, 3, '8');
      BBCard.disc(bx, by, 7, '0'); BBCard.disc(bx, by, 6, lx || ly ? 'p' : 'q'); D.rect(bx - 3, by - 4, 2, 2, 's');
      D.text('UP', cx, cy - R - 12, IN.h('u') ? 'm' : '9', { a: 'c', sh: false }); D.text('DOWN', cx, cy + R + 6, IN.h('d') ? 'm' : '9', { a: 'c', sh: false });
      D.text('L', cx - R - 12, cy - 3, IN.h('l') ? 'm' : '9', { a: 'c', sh: false }); D.text('R', cx + R + 12, cy - 3, IN.h('r') ? 'm' : '9', { a: 'c', sh: false });
      // the buttons, with how many times each was pressed
      const BT = [['a', 'A', 'p'], ['b', 'B', 'y'], ['st', 'START', 'm'], ['sel', 'SELECT', 'w'], ['coin', 'COIN', 'n'], ['svc', 'SERVICE', 'h']];
      const bx0 = tall ? X0 + 4 : X0 + 128, by0 = tall ? 160 : 44, bdy = tall ? 20 : 19;
      BT.forEach(([k, l, c], i) => {
        const y = by0 + i * bdy, on = IN.h(k);
        BBCard.disc(bx0 + 6, y + 3, 6, '0'); BBCard.disc(bx0 + 6, y + 3, 5, on ? c : '2'); if (on) D.rect(bx0 + 3, y, 2, 2, '7');
        D.text(l, bx0 + 18, y, on ? 'l' : '7', { sh: false });
        D.text(on ? 'ON ' : 'OFF', bx0 + 88, y, on ? 'l' : '9', { sh: false });
        D.text(String(cnt[k] || 0).padStart(3, '0'), XR, y, '6', { a: 'r', sh: false });
      });
      // the second stick of a twin-stick game: a pad's right stick, or the touch aim stick
      const s2 = IN.stick2, ay = tall ? 296 : 170;
      let ax = null; if (s2) ax = Math.atan2(s2[1], s2[0]); else if (IN.aim2 != null) ax = IN.aim2;
      const sx = tall ? XR - 20 : cx, sy = tall ? 92 : ay + 12;
      if (!tall) D.text('STICK 2', cx, ay - 16, '9', { a: 'c', sh: false });
      else D.text('STICK 2', sx, sy - 30, '9', { a: 'c', sh: false });
      BBCard.ring(sx, sy, 16, '4'); const m = s2 ? Math.min(1, Math.hypot(s2[0], s2[1])) : IN.aim2m || 1;
      if (ax != null) { BBCard.disc(sx + Math.cos(ax) * 11 * m, sy + Math.sin(ax) * 11 * m, 4, 'x'); } else BBCard.disc(sx, sy, 3, '2');
      // the pad in use, by name
      if (lastDev === 'pad') { const ps = navigator.getGamepads ? navigator.getGamepads() : []; let q = null; for (const x of ps) if (x && x.connected) { q = x; break; } if (q) D.text(clean(q.id).slice(0, (W - 2 * X0) / 8 | 0), W / 2, H - 40, '3', { a: 'c', sh: false }); }
      const k = holdSt / 90; if (k > 0) { D.rect(X0, H - 26, (XR - X0) * k, 3, 'm'); }
      foot('HOLD START TO EXIT');
    },
    sound() {
      head('SOUND TEST', W > 300 ? TITLE.slice(0, 18) : null);
      const y0 = 40, list = [['BGM', songs[bgm], songs.length ? bgm + 1 : 0], ['SE', sfxs[se], sfxs.length ? se + 1 : 0]];
      list.forEach(([l, nm, k], i) => {
        const y = y0 + i * 18, on = sel === i;
        if (on) { D.rect(X0 - 8, y - 2, XR - X0 + 16, 11, '2'); D.text('>', X0 - 8, y, 'm', { sh: false }); }
        D.text(l, X0 + 2, y, on ? 'l' : '7', { sh: false });
        D.text(String(k).padStart(2, '0'), X0 + 34, y, on ? 'x' : '6', { sh: false });
        const name = clean(nm || '-').slice(0, W > 300 ? 22 : 15);
        D.text((on ? '< ' : '  ') + name + (on ? ' >' : ''), X0 + 58, y, on ? 'x' : '6', { sh: false });
      });
      row(y0 + 36, 'EXIT', null, sel === 2);
      // the oscilloscope and the spectrum
      const ox = X0 - 4, ow = XR - X0 + 8, oy = y0 + 52, oh = H > 260 ? 96 : 56;
      D.rect(ox, oy, ow, oh, '1'); box(ox, oy, ow, oh, '3');
      for (let x = 1; x < 8; x++) D.rect(ox + Math.round(ow * x / 8), oy + 1, 1, oh - 2, '2');
      D.rect(ox + 1, oy + (oh >> 1), ow - 2, 1, '2');
      const sc = Chip.scope && Chip.scope();
      if (sc) {
        sc.an.getByteTimeDomainData(sc.wave); sc.an.getByteFrequencyData(sc.freq);
        let py = null; const N = sc.wave.length;
        for (let x = 0; x < ow - 4; x++) {
          const v = sc.wave[Math.floor(x / (ow - 4) * N)], y = oy + 2 + Math.round((255 - v) / 255 * (oh - 5));
          if (py == null) py = y; const a = Math.min(py, y), b = Math.max(py, y);
          D.rect(ox + 2 + x, a, 1, b - a + 1, 'C'); py = y;
        }
        const sy = oy + oh + 4, sh = H > 260 ? 64 : 34, nb = W > 300 ? 32 : 24, bw = Math.floor(ow / nb);
        for (let i = 0; i < nb; i++) {
          // a log scale: the chip's notes sit in the low bins
          const f0 = Math.floor(Math.pow(i / nb, 2) * 300) + 1, f1 = Math.floor(Math.pow((i + 1) / nb, 2) * 300) + 2;
          let m = 0; for (let f = f0; f < f1; f++) m = Math.max(m, sc.freq[f] || 0);
          const hgt = Math.round(m / 255 * sh);
          for (let yy = 0; yy < hgt; yy += 3) D.rect(ox + i * bw + 1, sy + sh - yy - 2, bw - 2, 2, yy > sh * 0.8 ? 'p' : yy > sh * 0.55 ? 'm' : 'h');
        }
      } else D.text('NO SOUND YET - PRESS A', W / 2, oy + oh / 2 - 3, '9', { a: 'c', sh: false });
      const ny = H - 27;
      if (Chip.musVol === 0) D.text('SOUND IS OFF (SETTINGS)', W / 2, ny, 'p', { a: 'c', sh: false });
      else if (playing) D.text('PLAYING ' + clean(playing).slice(0, 14) + ' ' + tm(playT), W / 2, ny, 'l', { a: 'c', sh: false });
      foot('A PLAY  B STOP  START EXIT');
    },
    color() {
      const P = Object.keys(BB.PAL);
      if (sub === 0) {   // the palette, every colour with its letter
        const cols = W > 300 ? 8 : 6, cw = Math.floor((W - 16) / cols), ch = Math.floor((H - 40) / Math.ceil(P.length / cols));
        P.forEach((k, i) => {
          const x = 8 + (i % cols) * cw, y = 8 + Math.floor(i / cols) * ch;
          D.rect(x, y, cw - 3, ch - 3, k); D.frame(x, y, cw - 3, ch - 3, '9');
          D.text(String(i), x + 3, y + 3, ['0', '1', '2', '3', '9', 'e', 'f', 'i', 'j', 'k', 'q', 'r', 'u', 'v', 'z', 'A', 'H', 'I', 'd', '4', 'F'].includes(k) ? '7' : '0', { sh: false });
        });
      } else if (sub === 1) {   // colour bars
        const B = ['7', 'l', 'x', 'h', 'w', 'p', 'z', '0'];
        B.forEach((c, i) => D.rect(Math.floor(i * W / 8), 0, Math.ceil(W / 8), H * 0.7, c));
        const B2 = ['z', '0', 'w', '0', 'x', '0', '7', '0'];
        B2.forEach((c, i) => D.rect(Math.floor(i * W / 8), H * 0.7, Math.ceil(W / 8), H * 0.1, c));
        for (let i = 0; i < 8; i++) D.rect(Math.floor(i * W / 8), H * 0.8, Math.ceil(W / 8), H * 0.2, ['1', '2', '3', '4', '5', '6', '8', '7'][i]);
      } else {   // the colour families as ramps
        const R = [['0', '1', '2', '3', '4', '5', '6', '7'], ['f', 'e', 'd', 'c', 'b', 'a', 'D'], ['k', 'j', 'i', 'h', 'g'], ['r', 'q', 'p', 't', 's'], ['o', 'n', 'm', 'l'], ['A', 'z', 'y', 'x'], ['I', 'H', 'v', 'u', 'w'], ['9', '8', 'E', 'F', 'G', 'B', 'C']];
        const rh = Math.floor((H - 30) / R.length);
        R.forEach((r, j) => r.forEach((c, i) => D.rect(Math.floor(8 + i * (W - 16) / r.length), 8 + j * rh, Math.ceil((W - 16) / r.length), rh - 3, c)));
      }
      if (t < 120) { const nm = ['PALETTE ' + P.length + ' COLORS', 'COLOR BARS', 'RAMPS'][sub]; const w = D.tw(nm) + 10; D.rect(W / 2 - w / 2, H - 22, w, 12, '0'); D.text(nm, W / 2, H - 20, '7', { a: 'c', sh: false }); }
    },
    monitor() {
      const N = ['CROSSHATCH', 'DOTS', 'WHITE', 'RED', 'GREEN', 'BLUE', 'BLACK'];
      if (sub === 0 || sub === 1) {
        const gs = 16, nx = W / gs, ny = H / gs;
        if (sub === 0) {
          for (let i = 0; i <= nx; i++) D.rect(Math.min(W - 1, i * gs), 0, 1, H, '7');
          for (let j = 0; j <= ny; j++) D.rect(0, Math.min(H - 1, j * gs), W, 1, '7');
          const r = Math.min(W, H) / 2 - 8; BBCard.ring(W / 2, H / 2, r, 'm'); BBCard.ring(W / 2, H / 2, 6, 'p');
          D.rect(W / 2 - 1, H / 2 - 1, 2, 2, 'p');
          for (const [x, y] of [[2, 2], [W - 10, 2], [2, H - 10], [W - 10, H - 10]]) D.rect(x, y, 8, 8, 'x');
        } else for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) D.rect(Math.min(W - 1, i * gs), Math.min(H - 1, j * gs), 1, 1, '7');
      } else D.clear(['7', 'q', 'h', 'z', '0'][sub - 2]);
      if (t < 120) { const nm = N[sub] + '  ' + W + 'X' + H, w = D.tw(nm) + 10; D.rect(W / 2 - w / 2, H - 22, w, 12, '0'); D.text(nm, W / 2, H - 20, '7', { a: 'c', sh: false }); }
    },
    sw1() { PAGES.bank('sw1'); }, sw2() { PAGES.bank('sw2'); }, sw3() { PAGES.bank('sw3'); },
    bank(id) {
      const B = BANKS[id];
      head(B.title, B.name);
      D.text(B.sub || TITLE, W / 2, 32, B.sub ? '9' : 'x', { a: 'c', sh: false });
      if (B.game && !hasDip(g)) { D.text('NO SETTINGS IN THIS GAME YET', W / 2, H / 2 - 4, '9', { a: 'c', sh: false }); foot('A / B EXIT'); return; }
      const d = B.get(), dy = H > 260 ? 22 : 16;
      let y = 50;
      B.rows.forEach((it, i) => {
        if (it.l === 'FACTORY SETTINGS') y += 6;
        const ch = it.k && d[it.k] !== B.def[it.k];
        row(y, it.l, it.v ? it.v(d) : it.info ? it.info() : null, i === sel, { vc: it.info ? '9' : ch && i !== sel ? 'p' : null });
        if (it.k === 'diff') {   // the rank, as a row of eight lamps and what it does to the pace
          y += 12; const bw = W > 300 ? 12 : 9, bx = X0 + 2;
          for (let k = 0; k < 8; k++) D.rect(bx + k * (bw + 2), y, bw, 5, k <= d.diff ? (k < 3 ? 'h' : k === 3 ? 'm' : k < 6 ? 'n' : 'p') : '2');
          D.text('PACE ' + Math.round(BB.rk({ rk: d.diff - 3 }, 0.08) * 100) + '%', XR, y - 1, d.diff === 3 ? '9' : 'p', { a: 'r', sh: false });
          y += 2;
        }
        y += dy;
      });
      const tip = B.tip && B.tip(d);
      if (B.keys || tip) D.text(tip || B.keys, W / 2, y - dy + 16, tip ? 'n' : '3', { a: 'c', sh: false });
      const it = B.rows[sel];
      bank(bankY(), B.name, B.bits(d), it && it.bits);
      D.text(msg ? msg.s : B.note, W / 2, H - 27, msg ? 'l' : '3', { a: 'c', sh: false });
      foot('←→ CHANGE  B EXIT');
    },
    book() {
      const b = book();
      head('BOOKKEEPING', (sub + 1) + '/2');
      const tall = H > 260, dy = tall ? 15 : 12;
      if (sub === 0) {
        const e = gBook(b, g.id);
        D.text(TITLE, W / 2, 32, 'x', { a: 'c', sh: false });
        const L = [
          ['COINS IN', e.coins], ['CREDITS', e.credits], ['GAMES PLAYED', e.plays],
          ...Object.keys(e.modes).sort().map(m => ['  ' + clean(g.modeName ? g.modeName(m) : m).slice(0, 12), e.modes[m]]),
          ['CONTINUES', e.conts], ['TUTORIALS', e.tut], ['PLAY TIME', tm(e.time)],
          ['AVERAGE GAME', e.plays + e.tut ? tm(e.time / (e.plays + e.tut)) : '-'], ['LONGEST GAME', tm(e.longest)],
        ];
        L.forEach(([l, v], i) => { const y = 48 + i * dy; D.text(l, X0, y, l.startsWith('  ') ? '9' : '7', { sh: false }); D.text(String(v), XR, y, '6', { a: 'r', sh: false }); });
      } else {   // the cabinet: every game, most played first
        D.text('THE WHOLE CABINET', W / 2, 32, '9', { a: 'c', sh: false });
        const ids = BB.GAMES.map(x => x.id).filter(id => b.g[id] || (window.BB_LIST || []).some(e => e.id === id && !e.dev));
        ids.sort((p, q) => ((b.g[q] || {}).credits || 0) - ((b.g[p] || {}).credits || 0));
        const all = (window.BB_LIST || []).filter(e => !e.dev).map(e => e.id); for (const id of all) if (!ids.includes(id)) ids.push(id);
        const show = ids.slice(0, tall ? 16 : 11), nameOf = id => clean(((window.BB_LIST || []).find(e => e.id === id) || {}).title || id);
        D.text('TITLE', X0, 46, '9', { sh: false }); D.text('PLAY', XR - 56, 46, '9', { a: 'r', sh: false }); D.text('TIME', XR, 46, '9', { a: 'r', sh: false });
        show.forEach((id, i) => {
          const e = b.g[id] || {}, y = 58 + i * (tall ? 13 : 11), hr = Math.floor((e.time || 0) / 216000);
          D.text(nameOf(id).slice(0, tall ? 14 : 18), X0, y, id === g.id ? 'l' : '7', { sh: false });
          D.text(String((e.plays || 0) + (e.tut || 0)), XR - 56, y, '6', { a: 'r', sh: false });
          D.text(hr + ':' + String(Math.floor((e.time || 0) / 3600) % 60).padStart(2, '0'), XR, y, '6', { a: 'r', sh: false });
        });
        const tot = Object.values(b.g).reduce((s, e) => ({ p: s.p + e.plays + e.tut, t: s.t + e.time }), { p: 0, t: 0 });
        const yt = 58 + show.length * (tall ? 13 : 11) + 4;
        D.rect(X0, yt - 3, XR - X0, 1, '3');
        D.text('TOTAL', X0, yt + 1, 'm', { sh: false }); D.text(String(tot.p), XR - 56, yt + 1, 'm', { a: 'r', sh: false }); D.text(tm(tot.t).replace(/:\d\d$/, ''), XR, yt + 1, 'm', { a: 'r', sh: false });
        D.text('COINS ' + b.coin + '  SERVICE ' + b.svc, W / 2, H - 40, '6', { a: 'c', sh: false });
      }
      D.text('SINCE ' + dateOf(b.since), W / 2, H - 28, '3', { a: 'c', sh: false });
      foot('←→ PAGE  B EXIT');
    },
    clear() {
      head('DATA CLEAR');
      D.text(TITLE, W / 2, 32, 'x', { a: 'c', sh: false });
      const y0 = 56, dy = H > 260 ? 22 : 18;
      CLR.forEach((it, i) => row(y0 + i * dy, it.l, null, i === sel && !ask, { dim: it.dim }));
      if (ask) {
        const bw = W - 2 * X0 + 8, by = y0 + CLR.length * dy + 8;
        D.rect(X0 - 4, by, bw, 40, '1'); box(X0 - 4, by, bw, 40, 'p');
        D.text('ARE YOU SURE?', W / 2, by + 8, 'p', { a: 'c', sh: false });
        D.text((ask.yes ? '  NO   >YES' : ' >NO    YES'), W / 2, by + 24, 'l', { a: 'c', sh: false });
      } else if (msg) D.text(msg.s, W / 2, y0 + CLR.length * dy + 14, 'l', { a: 'c', sh: false });
      foot(ask ? '←→ CHOOSE  A OK' : '↑↓ CHOOSE  A ENTER');
    },
  };
  return { step, draw, get page() { return page; }, back };
}

window.BBSvc = {
  make, track, gate, overlay, ovOn, coin, service, take, giveBack, hasDip, sys, book,
  free, get credits() { return credits; }, set credits(v) { credits = v; },
  demoOff: () => sys().demo === 1,
};
})();
