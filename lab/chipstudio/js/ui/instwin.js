/* BIT8YTE — the instrument as a plugin window ([12-19 こあ「右の音色エディタはこのまま、プラグインスタイルで音色編集
   できる画面も（全音源）。サンプラー形式はそちらでサンプルエディットまで。右側にボタン、ミキサーにインストプラグインを
   入れたようにそこをクリックすると出る（DAW のミキサーにインストを挿した時と同じスタイル）」]).
   [12-19 こあ「インストのプラグインは複数開けるように」「デザイン性はこんな感じで（市販のシンセの画面）、キーボードは
   下につける」] One window per channel (Plugs id 'inst:<channel>'), each on its own channel and instrument: the same
   editor (inst.js Panel.renderEditor, every chip's modules) as a view of its own (its channel, instrument and layer,
   the rest of the app's state shared), laid out wide — the voice on the left, the articulation map and the macros on
   the right, each section a card in a colour of its own (an FM's four operators four colours), for the sample players
   (S-DSP, SPU, Paula) the SAMPLER (sampler.js) under them — and a keyboard across the foot that plays the window's
   channel with the window's instrument (lower on a key: louder). Opened by the ⧉ on the side panel's instrument
   header (the channel picked) and by a channel strip's INST slot in the mixer. A window on the picked channel follows
   the side panel's instrument; edits in any editor show in the others. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const SMP = { brr: 1, vag: 1, paula: 1 };
// the sections' colours (the voice's in order; the map and the macros keep theirs) and the FM operators'
const SEC = ['#ffb14a', '#5fd38d', '#4fb3ff', '#ff6b7a', '#c58cff', '#ffd75a'], OPC = ['#4fd1e0', '#b48cff', '#ffb14a', '#ff6b8b'];
const MAPC = '#c58cff', MACC = '#4fd6b8';
let app = null;
const wins = new Map();   // channel id → { ch, id, el, w, body, sc, kb, view, own, smp, lastKind }

const hex = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()); const n = m ? parseInt(m[1], 16) : 0x5ee0c0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); };

// the instrument a channel's window opens on: the side panel's for the picked channel, else the one its notes use most
function instFor(A, chId) {
  const ch = CS.chan(chId); if (!ch) return 0;
  if (chId === A.S.ch && CS.instFits(A.P.insts[A.S.inst], ch.kind)) return A.S.inst;
  const tr = A.song().tracks[chId], n = {}; if (tr) for (const x of tr.notes) if (CS.instFits(A.P.insts[x.i], ch.kind)) n[x.i] = (n[x.i] || 0) + 1;
  const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (k != null) return +k;
  const j = A.P.insts.findIndex(I => CS.instFits(I, ch.kind)); return j >= 0 ? j : 0;
}
// the editor in a window: a Panel on the window's own channel, instrument and layer (the rest of S is the app's)
function makeView(A, X) {
  const V = Object.create(window.StudioPanel.prototype);
  V.app = A; V.isWin = true; V.edBox = h('div', 'box insted iwed');
  const own = X.own, S = new Proxy(A.S, { get: (t, k) => (k in own ? own[k] : t[k]), set: (t, k, v) => { if (k in own) { own[k] = v; if (X.ch === A.S.ch && (k === 'inst' || k === 'layer')) A.S[k] = v; } else t[k] = v; return true; } });
  Object.defineProperty(V, 'S', { get: () => S });
  Object.defineProperty(V, 'samples', { get: () => A.panel.samples });
  V.chan = () => CS.chan(X.ch) || A.chan();
  // the window's own knobs (instpro.js: larger, ticks and a cap)
  V.knob = function (o) { return window.StudioInstPro.dressKnob(window.StudioPanel.prototype.knob.call(this, o)); };
  // a note on the window's channel with the window's instrument (vel: where on the key), let go with p null
  V.hear = (p, on, vel) => {
    if (p == null || !on) { A.audio.post({ type: 'live', ch: X.ch, ev: null }); return; }
    A.ensureAudio(); const I = V.inst(); if (!I) return; vel = vel != null ? vel : A.S.vel;
    const li = CS.layerOf(I, vel), L = I.layers[li], vol = L.velVol === false ? 15 : CS.velVol(vel, L.curve || 1);
    A.audio.post({ type: 'live', ch: X.ch, ev: [0, p, 0, 0, vol, 0, 0, 0, -1, 0, null], insts: [CS.resolve(I)[li]], pure: false });
  };
  // the sample module's buttons: ▶ as in the side panel, サンプル… picks the sample in the window's own sampler
  V.smpBtns = function (Sm, lib) {
    const k = () => Math.min(Sm.smp, Math.max(0, lib.length - 1));
    const ap = h('button', 'tb sm ico smpaud', '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>'); ap.title = T('smpAud'); ap.disabled = !lib.length; ap.onclick = () => A.panel.samples.audition(k());
    const lb = h('button', 'tb sm', T('spcLib')); lb.title = T('spcLibH'); lb.onclick = () => { if (!X.smp) return; X.smp.sel = k(); X.smp.render(); X.smp.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    return [ap, lb];
  };
  return V;
}

/* ---------- the keyboard across the foot ---------- */
const BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
function keyboard(X) {
  const kb = h('div', 'iwkb'), lo = h('button', 'iwko', '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>'), hi = h('button', 'iwko', '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>');
  const ov = h('b', 'iwkov'), keys = h('div', 'iwkeys'); keys.title = T('iwKbH');
  lo.title = hi.title = T('iwKbOct');
  const side = h('div', 'iwkside'); side.append(lo, ov, hi); kb.append(side, keys);
  let held = null, drawn = '';
  const draw = () => {
    const fz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fz')) || 1, cw = keys.clientWidth || 800, n = Math.max(14, Math.floor(cw / (20 * fz)));
    const key = [n, X.own.oct].join(); if (key === drawn) return; drawn = key; keys.innerHTML = '';
    let wi = 0; const list = [];
    for (let p = X.own.oct * 12; wi < n && p <= 127; p++) { const b = BLACK[p % 12]; list.push([p, b, wi]); if (!b) wi++; }
    const W = 100 / wi;
    for (const [p, b, i] of list) {
      const k = h('i', b ? 'bk' : 'wk'); k.dataset.p = p;
      if (b) { k.style.left = (i * W - W * 0.3) + '%'; k.style.width = (W * 0.6) + '%'; } else { k.style.left = (i * W) + '%'; k.style.width = W + '%'; if (p % 12 === 0) k.append(h('em', '', CS.noteName(p))); }
      keys.append(k);
    }
    ov.textContent = CS.noteName(X.own.oct * 12);
  };
  const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const k = el && el.closest && el.closest('.iwkeys > i'); if (!k) return null; const r = k.getBoundingClientRect(); return { p: +k.dataset.p, el: k, vel: Math.round(30 + 97 * Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))) }; };
  const lit = el => { for (const k of keys.querySelectorAll('.on')) k.classList.remove('on'); if (el) el.classList.add('on'); };
  keys.onpointerdown = e => {
    if (e.button !== 0) return; e.preventDefault(); keys.setPointerCapture(e.pointerId); const k = at(e); if (!k) return;
    held = k.p; lit(k.el); X.view.hear(k.p, true, k.vel);
    const mv = ev => { const q = at(ev); if (q && q.p !== held) { held = q.p; lit(q.el); X.view.hear(q.p, true, q.vel); } };
    const up = () => { keys.removeEventListener('pointermove', mv); keys.removeEventListener('pointerup', up); keys.removeEventListener('pointercancel', up); held = null; lit(null); X.view.hear(null); };
    keys.addEventListener('pointermove', mv); keys.addEventListener('pointerup', up); keys.addEventListener('pointercancel', up);
  };
  lo.onclick = () => { X.own.oct = Math.max(0, X.own.oct - 1); draw(); };
  hi.onclick = () => { X.own.oct = Math.min(8, X.own.oct + 1); draw(); };
  kb.draw = draw;
  return kb;
}

/* ---------- a window's contents ---------- */
// the sections as cards, each in a colour of its own (its knobs, LED, graph and header)
function paint(L, R, E) {
  [...L.querySelectorAll(':scope > .mod')].forEach((m, i) => { m.classList.add('iwc'); m.style.setProperty('--acc', SEC[i % SEC.length]); m.style.setProperty('--acc2', SEC[i % SEC.length]); });
  for (const m of R.querySelectorAll(':scope > .mod')) { const c = m.querySelector('canvas.zones') ? MAPC : MACC; m.classList.add('iwc'); m.style.setProperty('--acc', c); m.style.setProperty('--acc2', c); }
  // the FM operators: one colour each, their envelope's glass tinted in it
  E.querySelectorAll('.op').forEach((o, i) => { const c = OPC[i % OPC.length]; o.classList.add('iwop'); o.style.setProperty('--acc', c); o.style.setProperty('--acc2', c); o.style.setProperty('--scr', mix('#0b0f15', c, 0.1)); });
}
function render(X) {
  const A = app, ch = CS.chan(X.ch), body = X.sc; body.innerHTML = '';
  if (ch && !(X.own.inst < A.P.insts.length && CS.instFits(A.P.insts[X.own.inst], ch.kind))) { X.own.inst = instFor(A, X.ch); X.own.layer = 0; }
  const I = X.view.inst();
  if (!ch || !I || ch.kind === 'dpcm' || !CS.instFits(I, ch.kind)) { body.append(h('div', 'iwnone', T('iwNone'))); look(X); return; }
  X.view.renderEditor();
  window.StudioInstPro.dress(X.view, X.view.edBox, ch);
  const E = X.view.edBox, hd = E.querySelector('.devhd'), mods = [...E.querySelectorAll(':scope > .mod')];
  const grid = h('div', 'iwgrid'), L = h('div', 'iwL'), R = h('div', 'iwR');
  const voice = mods.slice(1, -1), side = [mods[0], mods[mods.length - 1]].filter((m, i, a) => m && a.indexOf(m) === i && !voice.includes(m));
  // the FMs: the operators across the whole width, the map and the macros side by side under them
  const wide = (ch.kind === 'fm4' || ch.kind === 'fm') && voice.length && side.length === 2;
  if (wide) { const top = h('div', 'iwT'); top.append(...voice); grid.classList.add('wide'); L.append(side[0]); R.append(side[1]); grid.append(top, L, R); }
  else {
    if (voice.length) { L.append(...voice); grid.append(L, R); } else { grid.classList.add('one'); grid.append(R); }
    R.append(...side);
  }
  E.innerHTML = ''; if (hd) { pick(X, hd); E.append(hd); } E.append(grid);
  if (wide) { paint(grid.firstChild, h('div'), E); paint(h('div'), L, E); paint(h('div'), R, E); } else paint(L, R, E);
  body.append(E);
  // the columns evened: the right's last cards move left while that shortens the taller column
  if (voice.length && !wide) for (;;) { const m = R.lastElementChild; if (!m || R.children.length < 2) break; const a = L.offsetHeight, b = R.offsetHeight, d = m.offsetHeight + 8; if (!(a + d < b)) break; L.append(m); }
  // the sampler (the sample players): the library and the sample, in the window
  if (SMP[ch.kind]) {
    const box = h('div', 'iwsmp smpw'); body.append(box);
    if (!X.smp || X.smp.kind !== ch.kind) { const s0 = X.smp ? X.smp.sel : null; X.smp = new window.StudioSampler.Sampler(A, box, ch.kind); if (s0 != null) X.smp.sel = s0; } else X.smp.el = box;
    const L0 = I.layers[Math.min(X.own.layer, I.layers.length - 1)]; if (X.smp.selFor !== I) { X.smp.selFor = I; if (L0 && L0.spc) X.smp.sel = L0.spc.smp || 0; }
    X.smp.render();
  } else X.smp = null;
  look(X); if (ch.kind !== X.lastKind) { X.lastKind = ch.kind; fitH(X); }
  requestAnimationFrame(() => redraw(X));
}
function redraw(X) { const V = X.view; if (V.zones) V.drawZones(); if (V.graphs) for (const G of V.graphs) V.drawGraph(G); if (X.smp) X.smp.drawWave(); X.kb.draw(); }
// the instrument the window edits: a list of the channel's family by the name
function pick(X, hd) {
  const A = app, ch = CS.chan(X.ch), s = h('select', 'iwpick'); s.title = T('iwPick');
  A.P.insts.forEach((I, k) => { if (!CS.instFits(I, ch.kind)) return; const o = h('option', '', ''); o.textContent = I.name; o.value = k; s.append(o); });
  s.value = String(X.own.inst);
  s.onchange = () => { X.own.inst = +s.value; X.own.layer = CS.layerOf(A.P.insts[X.own.inst], A.S.vel); if (X.ch === A.S.ch) { A.S.inst = X.own.inst; A.S.layer = X.own.layer; A.panel.refresh(['list', 'ed']); } else render(X); };
  const nm = hd.querySelector('.nmIn'); if (nm) nm.after(s); else hd.append(s);
}

/* ---------- the faceplate and the title: the chip's machine ([12-19 こあ「音源のテーマ性＋BIT8YTE の洗練」]) ---------- */
const TH_CHIP = { VRC6: 'cart', VRC7: 'cart', N163: 'cart', '5B': 'cart', FDS: 'fds' };
const TH_HW = { fc: 'fc', gb: 'gb', pce: 'pce', msx: 'msx', md: 'md', sms: 'sms', pc88: 'pc88', pc98: 'pc98', aes: 'aes', x68k: 'x68k', c64: 'c64', sfc: 'sfc', bubble: 'pcb', amiga: 'amiga', ps1: 'ps1' };
const themeOf = ch => (ch && (TH_CHIP[ch.chip] || TH_HW[ch.hw])) || '';
function plate(X, ch) {
  let P = X.body.querySelector('.ithp');
  if (!P) { P = h('div', 'ithp', '<i class="ithd"></i><span class="ithn"><b></b><small></small></span><span class="ithx"><i></i><i></i><i></i><i></i></span>'); X.body.prepend(P); }
  P.querySelector('b').textContent = ch ? ch.chip : '';
  P.querySelector('small').textContent = ch ? CS.kindLabel(ch) + ' · ' + CS.trackName(app.song(), ch) : '';
}
function look(X) {
  const A = app, ch = CS.chan(X.ch), I = X.view.inst(), acc = ch ? A.chipColor(ch.chip) : '#5ee0c0', th = themeOf(ch);
  X.el.style.setProperty('--pa', acc);
  X.el.classList.toggle('ith', !!th); if (th) X.el.dataset.th = th; else delete X.el.dataset.th;
  if (ch) X.el.dataset.chip = ch.chip; else delete X.el.dataset.chip;
  if (th) plate(X, ch); else { const P = X.body.querySelector('.ithp'); if (P) P.remove(); }
  const b = X.el.querySelector('.pwnm b'), s = X.el.querySelector('.pwnm small');
  if (b) b.textContent = ch ? CS.trackName(A.song(), ch) : 'INSTRUMENT';
  if (s) s.textContent = 'BIT8YTE · ' + (ch ? ch.short + ' · ' + CS.kindLabel(ch) : '') + (I ? ' · ' + I.name : '');
}

function open(A, chId) {
  app = A || app; if (!app) return;
  chId = chId || app.S.ch;
  const P = window.Plugs, X0 = wins.get(chId);
  if (X0 && P.isOpen(X0.id)) { X0.w.raise(); X0.w.flash(); render(X0); return X0.w; }
  const X = { ch: chId, id: 'inst:' + chId, own: { ch: chId, inst: instFor(app, chId), layer: 0, oct: 4 }, smp: null, lastKind: null };
  const I0 = app.P.insts[X.own.inst]; X.own.layer = I0 ? CS.layerOf(I0, app.S.vel) : 0;
  X.view = makeView(app, X);
  const body = h('div', 'iwb'), sc = h('div', 'iwsc'); X.kb = keyboard(X); body.append(sc, X.kb);
  Object.assign(X, { body, sc });
  const w = P.win({ id: X.id, name: 'INSTRUMENT', kind: 'BIT8YTE', acc: '#5ee0c0', w: 1120, body, help: T('iwH'),
    free: { w: 1120, h: 700, minW: 760, minH: 420 },
    valid: () => CS.channels(app.P).some(c => c.id === chId),
    sync: () => sync1(X), resized: () => redraw(X),
    onClose: () => { X.view.hear(null); wins.delete(chId); upd(); } });
  Object.assign(X, { el: w.el, w });
  wins.set(chId, X);
  render(X); upd(); fitH(X);
  return w;
}
// the window's height to its contents when they are shorter (on opening and when the channel's kind changes); the corner
// still sets it after
function fitH(X) {
  const w = X.w;
  requestAnimationFrame(() => {
    if (wins.get(X.ch) !== X) return; const z = w.z || 1, top = X.body.getBoundingClientRect().top, kids = [...X.sc.children]; if (!kids.length) return;
    const need = Math.ceil((Math.max(...kids.map(k => k.getBoundingClientRect().bottom)) - top) / z) + X.kb.offsetHeight + 34, t = need < w.fh ? need : Math.min(need, Math.max(w.fh, innerHeight - 24));
    if (Math.abs(t - w.fh) > 4) { w.fsize(w.fw, t); w.fit(); const r = w.el.getBoundingClientRect(); if (r.bottom > innerHeight - 8) w.el.style.top = Math.max(8, innerHeight - 8 - r.height) / z + 'px'; } redraw(X);
  });
}
// the slots and the side panel's button show which channels have a window open
function upd() { for (const b of document.querySelectorAll('.mxis[data-ch], .iwbtn')) b.classList.toggle('open', wins.has(b.dataset.ch || (app && app.S.ch))); }
// a window on the picked channel follows the side panel's instrument and layer
function sync1(X) { if (!X.el) return; const A = app, ch = CS.chan(X.ch), I = A.P.insts[A.S.inst]; if (X.ch === A.S.ch && ch && I && CS.instFits(I, ch.kind)) { X.own.inst = A.S.inst; X.own.layer = A.S.layer; } render(X); }
// a change anywhere: every window again
function sync() { if (!app) return; for (const X of wins.values()) sync1(X); upd(); }
window.StudioInstWin = { open, sync, upd, isOpen: chId => (chId ? wins.has(chId) : wins.size > 0), views: () => [...wins.values()].map(X => X.view) };
})();
