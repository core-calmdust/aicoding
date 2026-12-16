/* BITBOX ARCADE — the menus laid over the screen: the controls drawn as pictures (how to play), the pause menu's icons, and
   the key / pad config (こあ2 2026-12-16「遊び方：グラフィカルにわかりやすいUIに」「ストップボタン時のUI自体グラフィカルに」
   「BITBOXロゴに合うUIに全体をリデザイン」「キー・パッドコンフィグをつけて欲しい」).
   window.BBMenu: KEYS (the config: defaults, storage, applying it to core.js's input), glyphs (keycaps, the d-pad, the four
   face buttons, the touch buttons) and how(game, dev, T) — a game's howKeys rows turned into cards of pictures for a keyboard,
   a pad or a touch screen. The menus themselves (overlay, pause, how, config) are app.js's. */
(function () {
'use strict';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- the config ---------------- */
// actions (core.js): l r u d a b st sel. A keyboard sets the four ways, A, B and START; a pad sets A, B, START and SELECT
// (its stick and d-pad stay the ways). Kept per game (a jump in one is a shot in another; ぺったんたん！ swaps Z and X):
// localStorage bitbox-keys = { <game id>: { kb: { u: [codes] … }, pad: { a: [button indices] … } } }; a part not set is the
// game's own layout, and core.js reads its own tables as before.
const KB_ACTS = ['u', 'd', 'l', 'r', 'a', 'b', 'st'], PAD_ACTS = ['a', 'b', 'st', 'sel'];
const KB_SLOTS = 4, PAD_SLOTS = 5;
// keys the hall itself answers to (full screen, the list, the TEST switch, a coin, SERVICE) and the browser's own
const RESERVED = new Set(['KeyF', 'KeyL', 'F2', 'Digit5', 'Digit9', 'Numpad5', 'Numpad9', 'Tab', 'MetaLeft', 'MetaRight', 'F1', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'CapsLock', 'ContextMenu']);
const PAD_OK = i => i >= 0 && i <= 11;   // the d-pad (12–15) moves, HOME (16) belongs to the system
const STORE = 'bitbox-keys';
function kbDef(g) {
  const out = {}; KB_ACTS.forEach(a => out[a] = []);
  const own = (g && g.keys) || {};
  for (const c in own) if (out[own[c]]) out[own[c]].push(c);   // the game's own keys first (they name its buttons)
  for (const c in BB.KEYMAP) { const a = c in own ? own[c] : BB.KEYMAP[c]; if (out[a] && !out[a].includes(c)) out[a].push(c); }
  // the big keys next after the first (Z / Space, X / Shift), as the cards and the how-to always named them
  for (const a of ['a', 'b']) for (const big of ['Space', 'ShiftLeft']) { const i = out[a].indexOf(big); if (i > 1) { out[a].splice(i, 1); out[a].splice(1, 0, big); } }
  return out;
}
function padDef(g) {
  const rA = g && g.padR === 'a', lB = g && g.padL === 'b';   // IRON ZEPPELIN: RB / RT / R3 fire the broadside; SKY PINBALL: LB / LT are B (core.js pollPad)
  return { a: rA ? [0, 1, 5, 7, 11] : [0, 1], b: (rA ? [2, 3] : [2, 3, 5, 7]).concat(lB ? [4, 6] : []), st: [9], sel: [8] };
}
function loadAll() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
function get(g) {
  const s = loadAll()[g.id] || {};
  const ok = (v, acts) => v && acts.every(a => Array.isArray(v[a]));
  return { kb: ok(s.kb, KB_ACTS) ? s.kb : kbDef(g), pad: ok(s.pad, PAD_ACTS) ? s.pad : padDef(g), kbSet: ok(s.kb, KB_ACTS), padSet: ok(s.pad, PAD_ACTS) };
}
function put(g, part, val) {
  const all = loadAll(), s = all[g.id] || {};
  if (val) s[part] = val; else delete s[part];
  if (Object.keys(s).length) all[g.id] = s; else delete all[g.id];
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) {}
  apply(g);
}
// into core.js: IN.map (every key, the operator's kept) and IN.padMap; null = the built-in tables
function apply(g) {
  const c = get(g), IN = BB.IN;
  if (c.kbSet) {
    const m = {};
    for (const code in BB.KEYMAP) if (!KB_ACTS.includes(BB.KEYMAP[code])) m[code] = BB.KEYMAP[code];   // coin / SERVICE / TEST
    for (const a of KB_ACTS) for (const code of c.kb[a]) if (!RESERVED.has(code)) m[code] = a;
    IN.map = m;
  } else IN.map = null;
  IN.padMap = c.padSet ? c.pad : null;
  IN.clear();
}
// one key or button put in an action's slot: taken from wherever else it was. Pressing what the slot already holds clears
// it. No action is left without anything: a key taken from one that had only it gives that one the slot's old key.
// Returns the new table, or a reason: 'need' (the last one of an action) / 'same' (nothing changed)
function assign(tab, acts, act, slot, v) {
  const t = {}; acts.forEach(a => t[a] = tab[a].slice());
  const list = t[act], old = list[slot];
  if (old === v) { if (list.length < 2) return 'need'; list.splice(slot, 1); return t; }
  let from = null;
  for (const a of acts) { const i = t[a].indexOf(v); if (i >= 0) { from = a; t[a].splice(i, 1); if (a === act && i < slot) slot--; } }
  if (slot < list.length) list[slot] = v; else list.push(v);
  if (from && from !== act && !t[from].length) { if (old == null) return 'need'; t[from].push(old); }
  return t;
}
function clear(tab, acts, act, slot) {
  const t = {}; acts.forEach(a => t[a] = tab[a].slice());
  if (slot >= t[act].length) return 'same';
  if (t[act].length < 2) return 'need';
  t[act].splice(slot, 1); return t;
}

/* ---------------- names ---------------- */
const KN = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R-Shift', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'Alt', AltRight: 'R-Alt',
  Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Esc', Backspace: 'BS', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlRo: '\\', IntlYen: '¥',
  Minus: '-', Equal: '=', Backquote: '`', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
  NumpadAdd: 'Num+', NumpadSubtract: 'Num-', NumpadMultiply: 'Num*', NumpadDivide: 'Num/', NumpadDecimal: 'Num.' };
const kname = c => KN[c] || (/^Key[A-Z]$/.test(c) ? c.slice(3) : /^Digit\d$/.test(c) ? c.slice(5) : /^Numpad\d$/.test(c) ? 'Num' + c.slice(6) : c);
const PN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'L3', 'R3', '↑', '↓', '←', '→', 'HOME'];
const pname = i => PN[i] || 'B' + i;

/* ---------------- glyphs ---------------- */
const COL = { a: 'ye', b: 'cy', st: 'st', sel: 'st' };
const cap = (txt, cls) => `<kbd class="kc${txt.length > 2 ? ' w' : ''}${cls ? ' ' + cls : ''}" dir="ltr">${esc(txt)}</kbd>`;
// the d-pad (pad and touch): a plus, the arms asked for lit pink
function dpad(set, cls) {
  const arm = { u: 'M15.6 4.6h8.8V14h-8.8z', d: 'M15.6 26h8.8v9.4h-8.8z', l: 'M4.6 15.6H14v8.8H4.6z', r: 'M26 15.6h9.4v8.8H26z' };
  const P = 'M14 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v9h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-9v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-9H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h9z';
  return `<svg class="mg dp${cls ? ' ' + cls : ''}" viewBox="0 0 40 40" aria-hidden="true"><path class="pl" d="${P}"/>${
    'udlr'.split('').map(d => set.includes(d) ? `<path class="on" d="${arm[d]}"/>` : '').join('')}<path class="ar" d="M20 6.6l-2.7 3.7h5.4zM20 33.4l-2.7-3.7h5.4zM6.6 20l3.7-2.7v5.4zM33.4 20l-3.7-2.7v5.4z"/><circle class="hub" cx="20" cy="20" r="3"/><path class="rim" d="${P}"/></svg>`;
}
// the four face buttons of a pad (A below, B right, X left, Y top), the ones given lit in the action's colour
function face(lit, col) {
  const at = [[20, 31.5], [31.5, 20], [8.5, 20], [20, 8.5]];
  return `<svg class="mg fc" viewBox="0 0 40 40" aria-hidden="true">${at.map(([x, y], i) => `<circle class="${lit.includes(i) ? 'on ' + col : 'off'}" cx="${x}" cy="${y}" r="6.6"/><text x="${x}" y="${y + 2.9}">${PN[i]}</text>`).join('')}</svg>`;
}
// a mouse: moved (arrows round it), or its left button pressed (lit)
const mouse = click => `<svg class="mg ms" viewBox="0 0 40 40" aria-hidden="true">${click ? '' : '<path class="mv" d="M5 20l3-2.5v5zM35 20l-3-2.5v5zM20 3.5l-2.5 3h5zM20 36.5l-2.5-3h5z"/>'}<rect class="bd" x="12" y="9" width="16" height="23" rx="8"/><path class="${click ? 'on' : 'bt'}" d="M20 9.6a7.4 7.4 0 0 0-7.4 7.4v1.6H20z"/><path class="ln" d="M20 9.5v9.2M12.5 18.7h15"/></svg>`;
const pill = (txt, cls) => `<b class="pp${cls ? ' ' + cls : ''}" dir="ltr">${esc(txt)}</b>`;
const tbtn = (a) => `<b class="tb ${COL[a]}" dir="ltr">${a.toUpperCase()}</b>`;
// a pad's buttons for an action: the face buttons as a diamond, shoulders and the rest as pills
function padBtns(list, a) {
  const f = list.filter(i => i < 4), o = list.filter(i => i >= 4);
  return (f.length ? face(f, COL[a]) : '') + o.map(i => pill(pname(i), COL[a])).join('');
}
// keys for an action: the first as a big cap, one more small
function kbBtns(list, a, lean) {
  if (!list.length) return cap('—');
  return cap(kname(list[0]), COL[a]) + (list[1] && !lean ? `<span class="or">/</span>` + cap(kname(list[1]), COL[a] + ' sm') : '');
}
// the four ways on a keyboard: an inverted T of caps, or a pair, from the first key of each
function kbDirs(kb, set) {
  const k = d => cap(kname(kb[d][0] || ''), 'dr');
  const sec = 'uldr'.split('').filter(d => set.includes(d)).map(d => kb[d][1]).filter(Boolean);   // (W A S D order)
  let main;
  if (set.length === 4) main = `<span class="tee"><span>${k('u')}</span><span>${k('l')}${k('d')}${k('r')}</span></span>`;
  else main = `<span class="rw">${set.split('').map(k).join('')}</span>`;
  // the other keys (W A S D) small underneath
  return `<span class="dk">${main}${sec.length === set.length && set.length > 1 ? `<span class="sm2">${sec.map(c => cap(kname(c), 'sm dr')).join('')}</span>` : ''}</span>`;
}
// a phone held sideways with one half of its screen lit; a fingertip; the aim stick's ring
const half = s => `<svg class="mg hf" viewBox="0 0 56 40" aria-hidden="true"><rect class="ph" x="2" y="6" width="52" height="28" rx="6"/><path class="on" d="${s === 'l' ? 'M8 10h19v20H8z' : 'M29 10h19v20H29z'}"/><path class="sc" d="M8 10h40v20H8zM28 10v20"/></svg>`;
const FINGER = '<svg class="mg fg" viewBox="0 0 40 40" aria-hidden="true"><path d="M16.5 21V8.5a2.5 2.5 0 0 1 5 0v9.5l7.6 1.6c2 .4 3.2 2.3 2.8 4.3l-1.7 7.8c-.3 1.3-1.4 2.3-2.8 2.3H18.6c-1 0-2-.5-2.5-1.4l-4.8-7.6c-.8-1.3-.4-3 .9-3.7 1.1-.6 2.5-.4 3.3.6z"/><path class="tp2" d="M13.5 9.5a5.5 5.5 0 0 1 11 0"/></svg>';
const STICK = '<svg class="mg sk" viewBox="0 0 40 40" aria-hidden="true"><circle class="rg" cx="20" cy="20" r="15"/><circle class="dt" cx="25" cy="15" r="6.5"/></svg>';
const HOLD = '<i class="hold" aria-hidden="true"><b></b></i>';
const PAUSE_IC = '<svg class="mg tp" viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="9"/><path d="M16 13v14M24 13v14"/></svg>';

/* ---------------- how to play: a game's rows as pictures ---------------- */
// game.howKeys(touch) gives [[keys, i18n key]] written for a keyboard ('Z / Space', '← → ↑ ↓ / WASD', 'X / Shift + ← → ↑ ↓',
// '↓ + X', 'X → X', 'X ———' …) or a touch screen ('✚', 'A', 'B (CLOSE)' …). Read into parts joined by '+', each a choice of
// alternatives ('/'), each a run of atoms: the ways, a button (by the game's own default keys, so it follows a changed
// config), 'then', a hold, or a word kept as it is (a mouse word only on a keyboard, a stick or shoulder only on a pad)
const ARROW = { '←': 'l', '→': 'r', '↑': 'u', '↓': 'd' };
const TOK = { Space: 'Space', Shift: 'ShiftLeft', Enter: 'Enter', Esc: 'Escape' };
const MOUSEW = /🖱|click|mouse/i, PADW = /STICK|^[LR][123]$|^[LR]B$|^[LR]T$/;
function atoms(alt, mode, def) {
  const toks = alt.trim().split(/\s+/).filter(Boolean), out = [];
  const isBtn = t => mode === 'touch' ? /^[AB]$/.test(t) : !!def[TOK[t] || (/^[A-Z]$/.test(t) ? 'Key' + t : '')];
  toks.forEach((t, i) => {
    if (t === '———') { out.push({ t: 'hold' }); return; }
    if (t === '✚') { out.push({ t: 'dirs', s: 'udlr' }); return; }
    // a touch screen's own signs: a half of the screen (L / R), a finger (☝), the aim stick (◎)
    if (mode === 'touch' && (t === 'L' || t === 'R')) { out.push({ t: 'half', s: t.toLowerCase() }); return; }
    if (mode === 'touch' && (t === '☝' || t === '👆')) { out.push({ t: 'finger' }); return; }
    if (mode === 'touch' && t === '◎') { out.push({ t: 'stick' }); return; }
    if (ARROW[t]) {
      // an arrow between two buttons reads 'then' (X → X)
      if (t === '→' && i > 0 && i < toks.length - 1 && !ARROW[toks[i - 1]] && !ARROW[toks[i + 1]]) { out.push({ t: 'then' }); return; }
      out.push({ t: 'dir', d: ARROW[t] }); return;
    }
    if (mode !== 'touch' && /^[WASD]{2,4}$/.test(t)) { const ds = t.split('').map(c => ({ W: 'u', A: 'l', S: 'd', D: 'r' })[c]).join(''); out.push({ t: 'dirs', s: 'udlr'.split('').filter(d => ds.includes(d)).join('') }); return; }
    if (isBtn(t)) {
      const a = mode === 'touch' ? t.toLowerCase() : def[TOK[t] || 'Key' + t];
      if ('udlr'.includes(a)) out.push({ t: 'dir', d: a }); else out.push({ t: 'btn', a });
      return;
    }
    const last = out[out.length - 1];
    if (last && last.t === 'raw') last.s += ' ' + t; else out.push({ t: 'raw', s: t });
  });
  out.forEach(o => { if (o.t === 'raw') o.dev = MOUSEW.test(o.s) ? 'kb' : o.s.split(' ').every(w => PADW.test(w)) ? 'pad' : null; });
  // '✚ ← →' on a touch screen: the d-pad, those ways of it
  if (out.length > 1 && out[0].t === 'dirs' && out[0].s === 'udlr' && toks[0] === '✚' && out.slice(1).every(o => o.t === 'dir')) out.shift();
  // distinct ways side by side are one set (← → ↑ ↓, A D); the same way twice is a run (← → ← →, ← ←)
  if (out.length > 1 && out.every(o => o.t === 'dir' || o.t === 'dirs')) {
    const ds = out.map(o => o.t === 'dir' ? o.d : o.s).join('');
    if (new Set(ds).size === ds.length) return [{ t: 'dirs', s: 'udlr'.split('').filter(d => ds.includes(d)).join('') }];
  }
  return out;
}
function parse(s, mode, def) {
  return String(s).split(/\s*\+\s*/).map(part => {
    const seen = new Set();
    return part.split(/\s+\/\s+/).map(a => atoms(a, mode, def)).filter(al => { const k = JSON.stringify(al); if (seen.has(k)) return false; seen.add(k); return al.length; });
  }).filter(p => p.length);
}
function drawAtom(o, dev, c, lean) {   // lean: one of a run (X → X): the first key only
  if (o.t === 'hold') return HOLD;
  if (o.t === 'half') return half(o.s);
  if (o.t === 'finger') return FINGER;
  if (o.t === 'stick') return STICK;
  if (o.t === 'then') return '<span class="th">›</span>';
  if (o.t === 'raw') { const w = o.s.replace(/🖱|CLICK/gi, '').trim(); return /🖱/.test(o.s) ? mouse(/CLICK/i.test(o.s)) + (w ? pill(w, 'raw') : '') : pill(o.s, 'raw'); }
  if (o.t === 'dir' || o.t === 'dirs') { const s = o.t === 'dir' ? o.d : o.s; return dev === 'kb' ? kbDirs(c.kb, s) : dpad(s, dev === 'touch' ? 'tc' : ''); }
  if (o.t === 'btn') {
    if (dev === 'touch') return tbtn(o.a);
    if (dev === 'pad') return padBtns(c.pad[o.a] || [], o.a);
    return kbBtns(c.kb[o.a] || [], o.a, lean);
  }
  return '';
}
// one row on one device: null if nothing of it is for that device
function drawRow(parts, dev, c) {
  const ps = parts.map(alts => {
    alts = alts.filter(al => al.every(o => !o.dev || o.dev === dev));
    // a pad's shoulder words beside a button that is drawn already (R1 R2 R3 with A: its pills show them)
    if (dev === 'pad' && alts.some(al => al.some(o => o.t === 'btn'))) alts = alts.filter(al => !al.every(o => o.t === 'raw' && o.dev === 'pad'));
    return alts;
  }).filter(a => a.length);
  if (!ps.length) return null;
  return ps.map(alts => alts.map(al => `<span class="al">${al.map(o => drawAtom(o, dev, c, al.length > 1)).join('')}</span>`).join('<span class="or">/</span>')).join('<span class="plus">+</span>');
}
// the cards: [{ g: html of the picture, v: words }]
function how(g, dev, T, padl) {
  const c = get(g), def = {};
  const kd = kbDef(g); for (const a in kd) for (const code of kd[a]) def[code] = a;
  const touch = dev === 'touch';
  const rows = g.howKeys ? g.howKeys(touch)
    : touch ? [['✚', 'kMove'], ['A', padl.a], ['B', padl.b]] : [['← → ↑ ↓ / WASD', 'kMove'], ['Z / Space', padl.a], ['X / Shift', padl.b]];
  const out = [];
  for (const [k, v] of rows) {
    if (v === 'kPause' || v === 'kFull') continue;   // the hall adds these below (some games listed them too: twice over)
    const html = drawRow(parse(k, touch ? 'touch' : 'kb', def), dev, c);
    if (html) out.push({ g: html, v: T(v) });
  }
  if (dev === 'kb') { out.push({ g: kbBtns(c.kb.st, 'st'), v: T('kPause'), sys: 1 }); out.push({ g: cap('F'), v: T('kFull'), sys: 1 }); }
  if (dev === 'pad') { out.push({ g: padBtns(c.pad.st, 'st'), v: T('kPause'), sys: 1 }); }
  if (dev === 'touch') out.push({ g: PAUSE_IC, v: T('kPause'), sys: 1 });
  return out;
}

/* ---------------- icons (24×24, stroked) ---------------- */
const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  play: I('<path class="f" d="M8 5.2v13.6l10.6-6.8z"/>'),
  power: I('<path d="M12 3.5v8"/><path d="M7.2 6.6a7.5 7.5 0 1 0 9.6 0"/>'),
  restart: I('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path class="f" d="M3.6 3.6l.6 5.4 5.3-.8z"/>'),
  how: I('<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.5c-.8.4-1.2 1-1.2 1.9M12 16.6v.2"/>'),
  pad: I('<path d="M7.2 7h9.6c2.4 0 3.9 1.8 4.3 4.3l.8 5.1c.3 2-1.6 3.4-3.2 2.1L16.2 16H7.8l-2.5 2.5c-1.6 1.3-3.5-.1-3.2-2.1l.8-5.1C3.3 8.8 4.8 7 7.2 7z"/><path d="M7.5 10v4M5.5 12h4"/><circle class="f" cx="15.6" cy="10.6" r="1.1"/><circle class="f" cx="17.8" cy="13" r="1.1"/>'),
  save: I('<path d="M5 3.8h11.2L20.2 7.8V19a1.2 1.2 0 0 1-1.2 1.2H5A1.2 1.2 0 0 1 3.8 19V5A1.2 1.2 0 0 1 5 3.8z"/><path d="M7.5 3.8v4.6h7.2V3.8M7.2 20.2v-6h9.6v6"/>'),
  quit: I('<path d="M13.5 4H6.2A1.7 1.7 0 0 0 4.5 5.7v12.6A1.7 1.7 0 0 0 6.2 20h7.3"/><path d="M10 12h10M16.5 8.3 20.2 12l-3.7 3.7"/>'),
  kb: I('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 9.5h.1M9.4 9.5h.1M12.8 9.5h.1M16.2 9.5h.1M6.5 14.5h11"/>'),
  touch: I('<rect x="6" y="2.8" width="12" height="18.4" rx="2.8"/><path d="M10.5 18h3"/><circle cx="12" cy="10.5" r="2.6"/>'),
  close: I('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  reset: I('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path class="f" d="M3.6 3.6l.6 5.4 5.3-.8z"/>'),
  tut: I('<path d="M3.5 7.5 12 4l8.5 3.5L12 11z"/><path d="M7 9.2V14c0 1.6 2.2 3 5 3s5-1.4 5-3V9.2M20.5 7.5v5"/>'),
};
// the slot pictures of the config: an action's sign
function actSign(a, padl, T) {
  if ('udlr'.includes(a)) return dpad(a, 'one');
  if (a === 'st') return pill('START', 'st');
  if (a === 'sel') return pill('SELECT', 'st');
  return `<b class="tb ${COL[a]}" dir="ltr">${a.toUpperCase()}</b>`;
}

window.BBMenu = { KEYS: { KB_ACTS, PAD_ACTS, KB_SLOTS, PAD_SLOTS, RESERVED, PAD_OK, kbDef, padDef, get, put, apply, assign, clear, kname, pname }, how, ICON, cap, pill, dpad, face, actSign, esc };
})();
