/* BIT8YTE — the key map: each action has its keys (two at most), which the person can change in the key dialog
   (gear menu); the changes are kept in localStorage 'chipstudio-keys' as { action: [combo, …] } over the defaults.
   A combo is 'Mod+Alt+Shift+Code' (Mod: ⌘ on a Mac, Ctrl elsewhere; Code: KeyboardEvent.code, so the keys stay put
   on any layout). The arrangement and the editors ask find(e) which action a key press is, and do that action their
   own way (copy in the arrangement copies regions, in the roll notes). The piano keys while recording and the
   tracker's note entry are not in the map. */
(function (G) {
'use strict';
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
// [action, default keys, group]
const ACTIONS = [
  ['play', ['Space'], 'trans'], ['home', ['Home', 'KeyW'], 'trans'], ['rec', ['KeyR'], 'trans'], ['metro', ['KeyK'], 'trans'], ['cycle', ['KeyL'], 'trans'], ['autoRec', ['Shift+KeyR'], 'trans'], ['follow', ['Shift+KeyF'], 'trans'],
  ['barPrev', ['Comma'], 'trans'], ['barNext', ['Period'], 'trans'], ['end', ['End'], 'trans'], ['playSel', ['Shift+Enter'], 'trans'],
  ['secPrev', ['Shift+Comma'], 'mark'], ['secNext', ['Shift+Period'], 'mark'], ['secAdd', ['Alt+Quote'], 'mark'], ['cycSel', ['Mod+KeyU'], 'mark'],
  ['solo', ['KeyS'], 'track'], ['mute', ['KeyM'], 'track'],
  ['undo', ['Mod+KeyZ'], 'edit'], ['redo', ['Mod+Shift+KeyZ', 'Mod+KeyY'], 'edit'],
  ['copy', ['Mod+KeyC'], 'edit'], ['cut', ['Mod+KeyX'], 'edit'], ['paste', ['Mod+KeyV'], 'edit'], ['pasteLink', ['Mod+Shift+KeyV'], 'edit'],
  ['dup', ['Mod+KeyD'], 'edit'], ['link', ['Mod+KeyL'], 'edit'], ['unlink', ['Mod+Shift+KeyL'], 'edit'],
  ['selAll', ['Mod+KeyA'], 'edit'], ['del', ['Delete', 'Backspace'], 'edit'], ['quant', ['KeyQ'], 'edit'], ['desel', ['Escape'], 'edit'],
  ['velUp', ['Alt+ArrowUp'], 'edit'], ['velDown', ['Alt+ArrowDown'], 'edit'], ['lenUp', ['Alt+Shift+ArrowRight'], 'edit'], ['lenDown', ['Alt+Shift+ArrowLeft'], 'edit'], ['rename', ['Shift+KeyN'], 'edit'],
  ['up', ['ArrowUp'], 'move'], ['down', ['ArrowDown'], 'move'], ['left', ['ArrowLeft'], 'move'], ['right', ['ArrowRight'], 'move'],
  ['upX', ['Shift+ArrowUp'], 'move'], ['downX', ['Shift+ArrowDown'], 'move'], ['leftX', ['Shift+ArrowLeft'], 'move'], ['rightX', ['Shift+ArrowRight'], 'move'],
  ['zoomXIn', ['Mod+ArrowRight'], 'view'], ['zoomXOut', ['Mod+ArrowLeft'], 'view'], ['zoomYIn', ['Mod+ArrowUp'], 'view'], ['zoomYOut', ['Mod+ArrowDown'], 'view'],
  ['viewArr', ['KeyA'], 'view'], ['viewTrk', ['KeyT'], 'view'], ['viewMix', ['KeyX'], 'view'], ['viewSide', ['KeyI'], 'view'], ['meter', ['KeyP'], 'view'], ['autoView', ['F3'], 'view'], ['full', ['KeyF'], 'view'], ['winClose', ['Mod+KeyW', 'Alt+KeyW'], 'view'], ['zoomFit', ['Shift+KeyZ'], 'view'],
  ['ring', ['Tab'], 'tool'],
  ['tool_select', ['KeyV'], 'tool'], ['tool_draw', ['KeyB'], 'tool'], ['tool_erase', ['KeyE'], 'tool'], ['tool_scissors', ['KeyC'], 'tool'],
  ['tool_glue', ['KeyJ'], 'tool'], ['tool_curve', ['KeyU'], 'tool'], ['tool_velocity', ['KeyY'], 'tool'], ['tool_zoom', ['KeyZ'], 'tool'],
  ['save', ['Mod+KeyS'], 'file'], ['open', ['Mod+KeyO'], 'file'], ['keysDlg', ['Alt+KeyK'], 'file'],
];
const DEF = {}, GROUP = {}; for (const [k, d, g] of ACTIONS) { DEF[k] = d; GROUP[k] = g; }
const LS = 'chipstudio-keys';
let user = {}; try { const u = JSON.parse(localStorage.getItem(LS) || '{}'); if (u && typeof u === 'object') user = u; } catch (e) {}
let map = null;   // combo → action

function keysOf(a) { return user[a] ? user[a].slice() : DEF[a].slice(); }
function build() { map = {}; for (const [a] of ACTIONS) for (const c of keysOf(a)) if (c && !map[c]) map[c] = a; }
function save() { try { localStorage.setItem(LS, JSON.stringify(user)); } catch (e) {} build(); }
// the combo a key press makes (null for a modifier key alone)
function combo(e) {
  const c = e.code || ''; if (!c || /^(Shift|Control|Alt|Meta|OS)/.test(c)) return null;
  return (e.ctrlKey || e.metaKey ? 'Mod+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + c;
}
function find(e) { if (!map) build(); const c = combo(e); return c ? map[c] || null : null; }
const NAMES = { Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Backspace: '⌫', Delete: 'Del', Enter: '↵', Tab: 'Tab', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`' };
function label(c) {
  if (!c) return '';
  const p = c.split('+'), code = p.pop(); let s = '';
  for (const m of p) s += m === 'Mod' ? (MAC ? '⌘' : 'Ctrl+') : m === 'Alt' ? (MAC ? '⌥' : 'Alt+') : m === 'Shift' ? (MAC ? '⇧' : 'Shift+') : '';
  return s + (NAMES[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num'));
}
function set(a, list) {
  list = list.filter(Boolean).slice(0, 2);
  // a key given to one action is taken from any other that had it
  for (const [b] of ACTIONS) if (b !== a) { const k = keysOf(b), f = k.filter(c => !list.includes(c)); if (f.length !== k.length) user[b] = f; }
  if (JSON.stringify(list) === JSON.stringify(DEF[a])) delete user[a]; else user[a] = list;
  for (const b in user) if (JSON.stringify(user[b]) === JSON.stringify(DEF[b])) delete user[b];
  save();
}
function owner(c) { if (!map) build(); return map[c] || null; }
function reset() { user = {}; save(); }
// a Mac's Control-click (the browser may call it the right button): here it is a left press with Control held
const ctrlClick = e => MAC && e.ctrlKey && e.button === 2;
G.StudioKeys = { ctrlClick, ACTIONS: ACTIONS.map(a => a[0]), GROUP, find, combo, label, keysOf, set, owner, reset, MAC, changed: a => !!user[a], defOf: a => DEF[a].slice(), GROUPS: ['trans', 'mark', 'track', 'edit', 'move', 'view', 'tool', 'file'] };
})(typeof globalThis !== 'undefined' ? globalThis : this);
