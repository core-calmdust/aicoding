/* BITBOX core (format v2) — what every BITBOX game shares, so the whole cabinet line reads as one series.
   claude/bitbox-spec.md §2 is the format: screens 320×240 (YOKO, 4:3) or 240×320 (TATE, 3:4); colours only from PAL
   (one character per colour, used directly in sprite strings); the 8×8 arcade font below for everything drawn on the
   screen; sprites outlined in '0'/'1'. Games draw into a low-res canvas; app.js scales it to the cabinet screen.
   Input is latched: a press made between two 60 Hz steps is never lost, and the step that reads it runs within one frame. */
(function () {
'use strict';

/* ---------------- palette ---------------- */
const PAL = {
  '0': '#000000', '1': '#1a1028', '2': '#2b2350', '3': '#3d3a7a', '4': '#5b5fb5', '5': '#8a91e0', '6': '#c3c8ff', '7': '#ffffff',
  '8': '#9aa0b5', '9': '#5d6278',
  a: '#ffe8d0', b: '#f5c6a0', c: '#e08a5a', d: '#a8532e', e: '#6b2e1b', f: '#3a1a12',
  g: '#c8f070', h: '#6cc644', i: '#2f8a3a', j: '#164a2a', k: '#0b2418',
  l: '#fff27a', m: '#ffd23f', n: '#f29b1d', o: '#d9561c', p: '#ff4d6d', q: '#c81e3a', r: '#7a0f2a',
  s: '#ffb3c7', t: '#ff7aa8', u: '#b63a8c', v: '#6b2a7a', w: '#b07ae0',
  x: '#7ee8ff', y: '#2ec4e6', z: '#1a7fa8', A: '#0e4a73', B: '#a6ffd8', C: '#45d6a0',
  D: '#f9f6e8', E: '#d8d2b8', F: '#8f7a52', G: '#ffcf9e', H: '#4a2a6e', I: '#241640',
};
const RGB = {}; for (const k in PAL) { const h = PAL[k]; RGB[k] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

/* ---------------- 8×8 font (7×7 glyphs in an 8×8 cell) ---------------- */
const G7 = {"A": "..###...##.##.##...####...###########...####...##", "B": "######.##...####...########.##...####...########.", "C": "..####..##..####.....##.....##......##..##..####.", "D": "#####..##..##.##...####...####...####..##.#####..", "E": "#########.....##.....######.##.....##.....#######", "F": "#########.....##.....######.##.....##.....##.....", "G": "..#####.##....##.....##..#####...##.##..##..#####", "H": "##...####...####...###########...####...####...##", "I": ".######...##.....##.....##.....##.....##...######", "J": "....###.....##.....##.....####...####...##.#####.", "K": "##...####..##.##.##..####...#####..##.###.##..###", "L": ".##.....##.....##.....##.....##.....##.....######", "M": "##...#####.###################.#.####...####...##", "N": "##...#####..######.###########.######..#####...##", "O": ".#####.##...####...####...####...####...##.#####.", "P": "######.##...####...####...########.##.....##.....", "Q": ".#####.##...####...####...####.######..##..####.#", "R": "######.##...####...####..########..##.###.##..###", "S": ".####..##..##.##......#####......####...##.#####.", "T": ".######...##.....##.....##.....##.....##.....##..", "U": "##...####...####...####...####...####...##.#####.", "V": "##...####...####...#####.###.#####...###.....#...", "W": "##...####...####.#.###################.#####...##", "X": "##...#####.###.#####...###...#####.###.#####...##", "Y": ".##..##.##..##.##..##..####....##.....##.....##..", "Z": "#######....###...###...###...###...###....#######", "0": "..###...#..##.##..#####.#.#####..##.##..#...###..", "1": "...##....###.....##.....##.....##.....##...######", "2": ".#####.##...##....###..####..####..###....#######", "3": ".######....##....##....####......####...##.#####.", "4": "...###...####..##.##.##..##.#######....##.....##.", "5": "######.##.....######......##.....####...##.#####.", "6": "..####..##....##.....######.##...####...##.#####.", "7": "#########...##....##....##....##.....##.....##...", "8": ".####..##...#.###..#..####..#..#####....##.#####.", "9": ".#####.##...####...##.######.....##....##..####..", "-": "......................#####......................", ".": "....................................##.....##....", ",": ".............................##.....##....##.....", "!": "...##.....##.....##.....##.....##............##..", "?": ".#####.##...##....###...###....##............##..", ":": ".........##.....##............##.....##..........", "'": "...##.....##....##...............................", "/": ".....##....##....##....##....##....##............", "x": ".......##...##.##.##...###...##.##.##...##.......", "♥": ".##.##.#####################.#####...###.....#...", "=": "..............#######.......#######..............", "+": ".........##.....##...######...##.....##..........", ">": ".##......##......##......##....##....##....##....", "<": "....##....##....##....##......##......##......##.", "_": "..........................................#######", "★": "...#.....###..#######.#####...###...##.##..#...#.", "(": "...##....##....##.....##.....##......##......##..", ")": ".##......##......##.....##.....##....##....##....", "&": ".###...##.##..##.##...###.####.###.##..##..###.##", "#": ".##.##.#######.##.##..##.##.#######.##.##........", "©": ".#####.#.###.###.#..###.#..###.###.#.....#.#####.", "*": "........#.#.#...###..#######..###...#.#.#........", "↑": "...#.....###...#####....#......#......#..........", "↓": "...#......#......#....#####...###.....#..........", "→": "..........#.......##.#######....##....#..........", "←": "..........#....##....#######.##.......#.........."};
/* the arcade font's other letters (こあ2 2026-12-13「もっとインゲームっぽいフォントに」): accented capitals for es/fr/pt/de/tr,
   the Russian capitals and a few marks, so those languages are spelt on the screen in the same 7×7 letters as English.
   A mark sits in the two rows above the letter (row -2, -1) and a cedilla in the row under it (7): such glyphs are 10 rows. */
const MARK = {
  '́': ['....##.', '...##..'], '̀': ['.##....', '..##...'], '̂': ['..###..', '.##.##.'], '̃': ['.###.##', '##.###.'],
  '̈': ['.##.##.', '.......'], '̆': ['.##.##.', '..###..'], '̇': ['...##..', '.......'],
};
const CYR = {
  'Б': '#######|##.....|##.....|######.|##...##|##...##|######.', 'Г': '#######|##.....|##.....|##.....|##.....|##.....|##.....',
  'Д': '.#####.|.##.##.|.##.##.|.##.##.|.##.##.|#######|##...##', 'Ж': '##.#.##|##.#.##|.#####.|..###..|.#####.|##.#.##|##.#.##',
  'З': '.#####.|##...##|.....##|..####.|.....##|##...##|.#####.', 'И': '##...##|##..###|##.####|#######|####.##|###..##|##...##',
  'Л': '..#####|.##..##|.##..##|.##..##|.##..##|.##..##|##...##', 'П': '#######|##...##|##...##|##...##|##...##|##...##|##...##',
  'У': '##...##|##...##|##...##|.######|.....##|##...##|.#####.', 'Ф': '...#...|.#####.|##.#.##|##.#.##|.#####.|...#...|...#...',
  'Ц': '##..##.|##..##.|##..##.|##..##.|##..##.|#######|.....##', 'Ч': '##...##|##...##|##...##|.######|.....##|.....##|.....##',
  'Ш': '##.#.##|##.#.##|##.#.##|##.#.##|##.#.##|##.#.##|#######', 'Щ': '##.#.#.|##.#.#.|##.#.#.|##.#.#.|##.#.#.|#######|......#',
  'Ъ': '###....|.##....|.##....|.#####.|.##..##|.##..##|.#####.', 'Ы': '##...##|##...##|##...##|####.##|##.#.##|##.#.##|####.##',
  'Ь': '##.....|##.....|##.....|######.|##...##|##...##|######.', 'Э': '.#####.|##...##|.....##|..#####|.....##|##...##|.#####.',
  'Ю': '##.###.|##.#.##|##.#.##|####.##|##.#.##|##.#.##|##.###.', 'Я': '.######|##...##|##...##|###..##|..#####|.###.##|###..##',
};
const SAME = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X' };
const PUNCT = {
  ';': '.......|..##...|..##...|.......|..##...|..##...|.##....', '¡': '...##..|.......|...##..|...##..|...##..|...##..|...##..',
  '¿': '..##...|.......|..##...|.###...|###....|##...##|.#####.', '—': '.......|.......|.......|#######|.......|.......|.......',
  '«': '.......|..#..#.|.##.##.|##.##..|.##.##.|..#..#.|.......', '»': '.......|.#..#..|.##.##.|..##.##|.##.##.|.#..#..|.......',
  '%': '##...##|##..##.|...##..|..##...|.##....|##..##.|#...##.', '"': '.##.##.|.##.##.|.#..#..|.......|.......|.......|.......',
};
function g7more(G7) {
  const rows = s => s.split('|');
  for (const k in CYR) G7[k] = rows(CYR[k]).join('');
  for (const k in SAME) G7[k] = G7[SAME[k]];
  for (const k in PUNCT) G7[k] = rows(PUNCT[k]).join('');
  // a letter and its mark (NFD: É = E + U+0301); the cedilla takes the letter's bottom row in and hangs a hook under it
  const tall = (top, body, under) => top.join('') + body + (under || '.......');
  for (const ch of 'ÁÉÍÓÚÀÈÂÊÎÔÛÃÕÑÄÖÜĞİ') {
    const [b, m] = ch.normalize('NFD'); G7[ch] = tall(MARK[m], G7[b]);
  }
  G7['Й'] = tall(MARK['̆'], G7['И']); G7['Ё'] = tall(MARK['̈'], G7['E']);
  const ced = b => tall(['.......', '.......'], G7[b].slice(0, 42) + '..###..', '...##..');
  G7['Ç'] = ced('C'); G7['Ş'] = ced('S');
}
g7more(G7);
const FONT = G7;

/* ---------------- sprites ---------------- */
// A sprite is rows of palette characters, '.' transparent. Canvases are cached per (sprite, flip, tint).
// The hall holds several games in one page (switched without reloading, app.js): each game's sprites are kept under its
// id (BB.loading names the game whose scripts are running) and put back with BB.useSprites(id) when it is played or drawn
// an offscreen canvas kept in memory (a CPU canvas, like the game's own low screen, app.js SCR2D). A plain canvas lives on
// the GPU in a desktop browser, and drawing it into the CPU screen reads its pixels back — every frame for one redrawn
// every frame (IRON ZEPPELIN's aurora, the ship, the rain), a stall that made a stage stutter (2026-12-13). Every little
// canvas a game stamps into its screen comes from here.
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
const SPR = {}, SCACHE = new Map(), SPRSETS = {};
function defSprites(map) {
  const set = BB.loading ? (SPRSETS[BB.loading] = SPRSETS[BB.loading] || {}) : null;
  for (const k in map) { const rows = Array.isArray(map[k]) ? map[k] : map[k].trim().split(/\s+/); SPR[k] = { rows, w: rows[0].length, h: rows.length }; if (set) set[k] = SPR[k]; }
  SCACHE.clear(); sprNow = null;   // the table now mixes in the game being loaded: the next useSprites puts its set back
}
let sprNow = null;
function useSprites(id) { if (id === sprNow || !SPRSETS[id]) return; sprNow = id; Object.assign(SPR, SPRSETS[id]); SCACHE.clear(); }
function sprCanvas(name, flip, tint) {
  const key = name + '|' + (flip ? 1 : 0) + '|' + (tint || '');
  let c = SCACHE.get(key); if (c) return c;
  const s = SPR[name]; if (!s) throw new Error('no sprite ' + name);
  c = cv(s.w, s.h);
  const g = c.getContext('2d'), im = g.createImageData(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let ch = s.rows[y][flip ? s.w - 1 - x : x]; if (ch === '.' || ch == null) continue;
    if (tint) ch = typeof tint === 'string' ? (ch === '0' || ch === '1' ? ch : tint) : (tint[ch] || ch);
    const rgb = RGB[ch]; if (!rgb) continue; const o = (y * s.w + x) * 4;
    im.data[o] = rgb[0]; im.data[o + 1] = rgb[1]; im.data[o + 2] = rgb[2]; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); SCACHE.set(key, c); return c;
}

/* ---------------- drawing (into whichever 2D context is current) ---------------- */
const GLYPHS = new Map();   // glyph pattern → colour → scale → canvas (no keys built per call: no garbage a frame)
function glyph(ch, f, col, s) {
  let a = GLYPHS.get(f); if (!a) GLYPHS.set(f, a = new Map());
  let b = a.get(col); if (!b) a.set(col, b = []);
  let c = b[s]; if (c) return c;
  const n = f.length / 7;   // 7 rows, or 10 for a letter with a mark (rows -2 … 7): drawn 2·s higher
  c = b[s] = cv(7 * s, n * s); const gg = c.getContext('2d'); gg.fillStyle = col;
  for (let r = 0; r < n; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') gg.fillRect(q * s, r * s, s, s);
  return c;
}
let g = null;
const D = {
  get g() { return g; },
  use(ctx) { const o = g; g = ctx; if (g) g.imageSmoothingEnabled = false; return o; },
  clear(c) { g.fillStyle = PAL[c || '0']; g.fillRect(0, 0, g.canvas.width, g.canvas.height); },
  rect(x, y, w, h, c) { g.fillStyle = PAL[c] || c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
  frame(x, y, w, h, c) { D.rect(x, y, w, 1, c); D.rect(x, y + h - 1, w, 1, c); D.rect(x, y, 1, h, c); D.rect(x + w - 1, y, 1, h, c); },
  px(x, y, c) { g.fillStyle = PAL[c] || c; g.fillRect(Math.round(x), Math.round(y), 1, 1); },
  spr(name, x, y, o) {
    o = o || {}; const c = sprCanvas(name, o.flip, o.tint);
    if (o.a != null && o.a < 1) { g.globalAlpha = o.a; }
    if (o.rot) { g.save(); g.translate(Math.round(x) + c.width / 2, Math.round(y) + c.height / 2); g.rotate(o.rot); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); }
    else if (o.s && o.s !== 1) g.drawImage(c, Math.round(x), Math.round(y), c.width * o.s, c.height * o.s);
    else g.drawImage(c, Math.round(x), Math.round(y));
    g.globalAlpha = 1;
  },
  // text in the arcade font; o: { a: 'l'|'c'|'r', s: scale, sh: shadow colour or false }
  text(str, x, y, c, o) {
    if (coinAsk) { coinAsk = false; if (BB.rankLine) D.text(BB.rankLine, x, y - BB.rankUp * 10 * ((o && o.s) || 1), c, o); }   // (the rank over FREE PLAY: rankLine below)
    o = o || {}; str = String(str).toUpperCase(); const s = o.s || 1, w = D.tw(str, s);
    let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    if (o.sh !== false) D._t(str, x0 + s, Math.round(y) + s, o.sh || '0', s);
    D._t(str, x0, Math.round(y), c || '7', s);
    return w;
  },
  // each glyph is stamped from a little canvas made once per character, colour and scale (the same dots as filling them
  // one by one, which cost a fillRect a dot: some 2,500 a frame for a HUD — IRON ZEPPELIN frame rate, 2026-12-13)
  _t(str, x, y, c, s) {
    const col = PAL[c] || c;
    g.fillStyle = col;
    const m = g.getTransform();   // stamped only where the dots land on whole pixels unscaled, as they would be filled
    if (typeof col !== 'string' || s !== (s | 0) || x !== (x | 0) || y !== (y | 0) || m.a !== 1 || m.d !== 1 || m.b || m.c || m.e !== (m.e | 0) || m.f !== (m.f | 0)) { for (const ch of str) { const f = FONT[ch]; if (f) { const n = f.length / 7, t = n === 10 ? -2 : 0; for (let r = 0; r < n; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') g.fillRect(x + q * s, y + (r + t) * s, s, s); } x += 8 * s; } return; }
    for (const ch of str) {
      const f = FONT[ch];
      if (f) g.drawImage(glyph(ch, f, col, s), x, f.length === 70 ? y - 2 * s : y);
      x += 8 * s;
    }
  },
  tw(str, s) { return String(str).length * 8 * (s || 1) - (s || 1); },
  num(n, d) { return String(Math.max(0, Math.floor(n))).padStart(d || 6, '0'); },
};

/* ---------------- input ---------------- */
// actions: l r u d a (jump/confirm) b (fan/back) st (start/pause) sel (a pad's SELECT: back to the hall at the title, the
// pause menu in a game, close a menu — what Esc does on a keyboard; こあ 2026-12-11「selectボタンを押してもESCと同じように」)
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
  KeyZ: 'a', Space: 'a', KeyK: 'a', KeyX: 'b', KeyJ: 'b', KeyC: 'b', ShiftLeft: 'b', Enter: 'st', Escape: 'st', KeyP: 'st',
  // the operator's keys, as on MAME (js/service.js): 5 drops a coin, 9 the SERVICE button (a credit not paid for), F2 the TEST switch
  Digit5: 'coin', Numpad5: 'coin', Digit9: 'svc', Numpad9: 'svc', F2: 'test' };
const IN = {
  held: { l: 0, r: 0, u: 0, d: 0, a: 0, b: 0, st: 0, sel: 0 },   // bit sources: 1 keyboard, 2 pad, 4 touch
  press: {}, rel: {}, last: 'key',
  // for twin-stick games (HOOK & LADDER, こあ2 2026-12-12「アケ版はツインスティックでも」): the keys held by their code (so a
  // game can tell WASD from the arrows), and a pad's right stick (stick2: [x, y] past the dead zone, else null)
  codes: {}, stick2: null, ax: null, stick1: null,   // stick1: the left stick as [x, y] past a small dead zone (a gun game's sight)
  // a game can move actions to other keys (game.keys, set by app.js): ぺったんたん！ jumps with X and fans with Z
  // (こあ2 2026-12-14「Xでジャンプ、Zで攻撃の方がいいかも」). A key keeps the action it pressed until let go.
  keys: null,
  // the key / pad config (js/menus.js KEYS.apply): map = code → action for every key, padMap = { a, b, st, sel: [button] };
  // null = the tables here
  map: null, padMap: null,
  // and on a touch screen the aim stick that stands in for B in a game asking for it (app.js twinCheck; IRON ZEPPELIN):
  // the way it is pushed as an angle, null when centred or let go
  aim2: null, aim2m: 0,   // aim2m: how far past the middle it is pushed, 0..1
  down(act, src) { if (!(this.held[act] & src)) { if (!this.held[act]) this.press[act] = true; this.held[act] |= src; } },
  up(act, src) { if (this.held[act] & src) { this.held[act] &= ~src; if (!this.held[act]) this.rel[act] = true; } },
  h(act) { return !!this.held[act]; },
  p(act) { return !!this.press[act]; },
  r(act) { return !!this.rel[act]; },
  endStep() { this.press = {}; this.rel = {}; },
  clear() { for (const k in this.held) this.held[k] = 0; this.press = {}; this.rel = {}; },
};
// the player's own keys (the key / pad config, js/menus.js: IN.map is every key then, the operator's kept), else the game's
const keyAct = c => IN.map ? IN.map[c] : (IN.keys && IN.keys[c]) || KEYMAP[c];
addEventListener('keydown', e => {
  const a = keyAct(e.code); if (!a) return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  e.preventDefault(); if (e.repeat) return; IN.last = 'key'; IN.codes[e.code] = a; IN.down(a, 1);
});
addEventListener('keyup', e => { const a = IN.codes[e.code] || keyAct(e.code); if (a) { e.preventDefault(); delete IN.codes[e.code]; IN.up(a, 1); } });
addEventListener('blur', () => { IN.clear(); IN.codes = {}; IN.stick2 = null; IN.stick1 = null; IN.aim2 = null; });
let padPrev = {};
function pollPad(padR, padL) {
  const ps = navigator.getGamepads ? navigator.getGamepads() : []; let p = null;
  for (const q of ps) if (q && q.connected) { p = q; break; }
  if (!p) { IN.stick2 = null; IN.stick1 = null; IN.ax = null; return; }
  const rx = p.axes[2] || 0, ry = p.axes[3] || 0; IN.stick2 = Math.hypot(rx, ry) > 0.4 ? [rx, ry] : null;
  // A・B (bottom/right) = A (jump), X・Y (left/top) and RB/RT = B (fan) — the console versions use the same (こあ 2026-12-11)
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = i => !!(p.buttons[i] && p.buttons[i].pressed);
  IN.ax = Math.abs(ax) > 0.1 ? ax : 0;
  IN.stick1 = Math.hypot(ax, ay) > 0.16 ? [ax, ay] : null; if (IN.stick1) IN.last = 'pad';   // the left stick's sideways push, for a game that steers with it (ZENITH GP)
  // a game with padR: 'a' takes RB/RT and the right-stick click (R3) as A instead (IRON ZEPPELIN: the broadside, こあ 2026-12-12);
  // with padL: 'b' LB/LT are B as well (made for a pinball: the left flipper on the left shoulder)
  const rA = padR === 'a', rr = b(5) || b(7), lB = padL === 'b' && (b(4) || b(6));
  const pm = IN.padMap, any = l => l.some(b);
  const now = { l: ax < -0.4 || b(14), r: ax > 0.4 || b(15), u: ay < -0.5 || b(12), d: ay > 0.5 || b(13),
    a: pm ? any(pm.a) : b(0) || b(1) || (rA && (rr || b(11))), b: pm ? any(pm.b) : b(2) || b(3) || (!rA && rr) || lB, st: pm ? any(pm.st) : b(9), sel: pm ? any(pm.sel) : b(8) };
  for (const k in now) { if (now[k] && !padPrev[k]) { IN.last = 'pad'; IN.down(k, 2); } else if (!now[k] && padPrev[k]) IN.up(k, 2); }
  padPrev = now;
}

/* ---------------- randomness (seeded, so a saved game resumes exactly) ---------------- */
function rng(S) { S.seed = (Math.imul(S.seed ^ (S.seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; let t = S.seed; t = Math.imul(t ^ (t >>> 12), 0x297a2d39); t ^= t >>> 15; return (t >>> 0) / 4294967296; }

/* ---------------- records ---------------- */
const STORE = 'bitbox-v2';
function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
function save(o) { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }

/* ---------------- the operator's settings (the soft DIP switches, js/service.js) ---------------- */
// こあ2 2026-12-15「本物のACっぽくランク調整などをいじれるDIPメニュー」: each game has its bank SW1 (DIFFICULTY in 8 levels with
// LEVEL-4 = NORMAL, the game as tuned; LIVES; BONUS LIFE; CONTINUE), set in the TEST MODE and kept in 'bitbox-svc'.
// A new run takes them in (dipRun) and keeps them in its state, so a saved run resumes as it was set. The rank is read by
// the game's own pace functions through BB.rk(S, k): 1 + k·rank, rank = level − 4 (−3 … +4); 0 without settings
// (attract, tutorials, an older save)
const SVC = 'bitbox-svc';
function svcLoad() { try { return JSON.parse(localStorage.getItem(SVC)) || {}; } catch (e) { return {}; } }
function svcSave(o) { try { localStorage.setItem(SVC, JSON.stringify(o)); } catch (e) {} }
// SW2 (per game too, こあ2 2026-12-15「アーケードモードだけという選択肢もあり（コインオペなのでコンティニューはあり）など幅広い選択」):
// GAME MODE ('' = the mode select, else the one mode a START plays, by its key: js/modesel.js), CONTINUE (as the mode has
// it / unlimited / 3 / none) and the mode select's clock (20 / 10 / 30 seconds / none)
const DIP0 = { diff: 3, lives: 1, ext: 0, mode: '', cont: 0, time: 0 }, DIP_LIVES = [2, 3, 4, 5], DIP_EXT = [1, 0.5, 2, 0], DIP_TIME = [20, 10, 30, 0];   // (ext 0: none)
function dip(id) { const o = svcLoad(); return Object.assign({}, DIP0, o.dip && o.dip[id]); }
function dipRun(S, id) {
  const d = dip(id);
  S.rk = d.diff - 3; S.lv0 = DIP_LIVES[d.lives]; S.exm = DIP_EXT[d.ext];
  if (S.lives != null) S.lives = S.lv0;
  if (d.cont === 1) { S.cont = 9; S.contAll = 1; }   // UNLIMITED (kept at 9 after each continue: js/service.js track)
  else if (d.cont === 2) S.cont = 3;
  else if (d.cont === 3) S.cont = 0;
  return S;
}
const rk = (S, k) => Math.max(0.4, 1 + k * ((S && S.rk) || 0));
const ext = S => !S || S.exm == null ? 1 : S.exm || Infinity;   // the BONUS LIFE scores are the game's own × this
// the words a game prints for the coins (js/service.js COIN SETTINGS): FREE PLAY or CREDIT 02 at the title, PUSH START or
// INSERT COIN when there is no credit, and at CONTINUE? the credits there are (with coins) in place of the continues left
const svcOn = () => window.BBSvc && !BBSvc.free();
// The rank at the title (こあ2 2026-12-16「ランクを変えた時にタイトル画面にランクが表示されるように」): while app.js sets BB.rankLine
// (the title of a game whose DIFFICULTY is not LEVEL-4 NORMAL), the text a game prints with coinTxt() gets that line over
// it, in the same place, colour and size — every title prints its coins, so the rank lands beside them with no game changed
let coinAsk = false;
const coinTxt = () => { coinAsk = true; return svcOn() ? 'CREDIT ' + String(BBSvc.credits).padStart(2, '0') : 'FREE PLAY'; };
const RANK_NAME = ['EASIEST', 'EASIER', 'EASY', 'NORMAL', 'HARD', 'HARDER', 'VERY HARD', 'HARDEST'];
const rankTxt = (id, short) => { const d = dip(id).diff; return d === 3 ? '' : 'RANK ' + (d + 1) + (short ? '' : ' ' + RANK_NAME[d]); };   // short: a 240-wide upright screen, where the copyright shares the line
const startTxt = () => svcOn() && BBSvc.credits < 1 ? 'INSERT COIN' : 'PUSH START';
const contN = S => svcOn() ? BBSvc.credits : S.cont;
// the board's dot scale (claude/bitbox-spec.md §1「高解像度の基板」): 1 for the 320×240 / 240×320 games, 2 for a game whose
// screen is 640×480 / 480×640 (こあ 2026-12-15「解像度は異例の640x480でやります」). The hall's own pictures over a game's
// screen (the boot logo, the TEST MODE, INSERT COIN, DEMONSTRATION) are drawn at 320×240 and doubled (BB.lowUI)
const u = g => Math.max(1, Math.round(Math.min((g && g.w) || 320, (g && g.h) || 240) / 240));
// lowUI(ctx, u, fn, keep): run fn(w, h) drawing into a 1/u-size picture, then lay it over ctx with every dot u×u. keep:
// lay it over what is there (transparent where fn drew nothing), else fn paints the whole picture
const UIC = {};
function lowUI(ctx, k, fn, keep) {
  if (k <= 1) { const o = D.use(ctx); try { fn(ctx.canvas.width, ctx.canvas.height); } finally { D.use(o); } return; }
  const w = Math.round(ctx.canvas.width / k), h = Math.round(ctx.canvas.height / k), key = w + 'x' + h;
  const c = UIC[key] || (UIC[key] = cv(w, h)), cg = c.getContext('2d');
  cg.clearRect(0, 0, w, h);
  const o = D.use(cg); try { fn(w, h); } finally { D.use(o); }
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (!keep) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(c, 0, 0, w * k, h * k); ctx.imageSmoothingEnabled = sm;
}

/* A printed (smooth canvas) logo turned into dot art in the palette `keys` (ぺったんたん！・GHOST TRAIN・IRON ZEPPELIN・ぺったんたたん！).
   draw(g) paints it at W×H; it is painted 4× big and each 4×4 block takes the palette colour most of its sub-pixels snap to,
   or stays see-through. (こあ2 2026-12-19「ロゴの周囲に赤いドット」: snapping the small drawing pixel by pixel turned soft edge
   pixels into stray dots — the dark rim's faint edge, its colour divided by alpha twice, came out red, and half-white half-rim pixels cyan.) */
function snapLogo(draw, W, H, keys) {
  const U = 4, big = document.createElement('canvas'); big.width = W * U; big.height = H * U; const bg = big.getContext('2d');
  bg.scale(U, U); draw(bg);
  const sd = bg.getImageData(0, 0, W * U, H * U).data, pal = [...keys].map(k => RGB[k]), P = pal.length, cls = new Uint8Array(W * U * H * U);
  for (let i = 0, o = 0; o < sd.length; i++, o += 4) {   // getImageData is not premultiplied: the colour is used as it is
    if (sd[o + 3] < 128) { cls[i] = P; continue; }
    const r = sd[o], g = sd[o + 1], b = sd[o + 2]; let best = 0, bd = 1e9;
    for (let j = 0; j < P; j++) { const q = pal[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - g) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < bd) { bd = e; best = j; } }
    cls[i] = best;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, n = new Uint8Array(P + 1);   // votes: the middle 2×2 sub-pixels count 3× so a dot-sized detail (an eye, a rivet) stays
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    n.fill(0); for (let v = 0; v < U; v++) { const row = (y * U + v) * W * U + x * U; for (let u = 0; u < U; u++) n[cls[row + u]] += (u === 1 || u === 2) && (v === 1 || v === 2) ? 3 : 1; }
    let best = P; for (let j = 0; j < P; j++) if (n[j] > n[best]) best = j;
    if (best === P) continue; const o = (y * W + x) * 4; d[o] = pal[best][0]; d[o + 1] = pal[best][1]; d[o + 2] = pal[best][2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

window.BB = { cv, snapLogo, ahead: false, PAL, RGB, FONT, SPR, D, IN, KEYMAP, defSprites, useSprites, sprCanvas, loading: null, pollPad, rng, load, save, svcLoad, svcSave, DIP0, DIP_LIVES, DIP_EXT, DIP_TIME, dip, dipRun, rk, ext, coinTxt, rankTxt, rankLine: '', rankUp: 1, startTxt, contN, u, lowUI, GAMES: [], add(g) { this.GAMES.push(g); } };
})();
