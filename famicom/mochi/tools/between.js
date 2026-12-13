// PETTANTAN! (Famicom): the between scenes as the arcade tells them (bitbox/games/mochi/screens.js since #6214):
// CONTINUE? (Kurobane flicks a bill a second while the incense burns down; YES pays: PAID!, the bills burn, TCH!; NO or
// the time running out: the avalanche of bills, PAST DUE, her ears and a white flag), GAME OVER (the clouds gather, the
// Mochi King rises laughing, his seal slams GAME OVER) and STAGE CLEAR (the scroll, CLEAR!, the ledger, the soroban).
// The arcade's own drawing helpers draw every picture (megadrive/mochi/tools/mdart.js: the arcade code against a fake
// canvas that records palette letters); this tool lays them out for the Famicom and compiles them for src/between.s:
//   src/gen/between.inc   streams of frames (VRAM writes, CHR banks, palettes, sprites) and the metasprites
//   build/between-chr.json  the tiles, 64 to a CHR bank (tools/build-chr.py places them: CHR_BT)
// claude/mochi-famicom-spec.md §28 says how each move of the arcade is made in the Famicom's means.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../../..');
const OUT = path.join(__dirname, '../build'), GEN = path.join(__dirname, '../src/gen');

/* ================= the arcade's drawing ================= */
const { load, FCanvas } = require(path.join(ROOT, 'megadrive/mochi/tools/mdart.js'));
const A = load();
for (const f of ['bitbox/js/stagecard.js', 'bitbox/games/mochi/scenery.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), A.sb, { filename: f });
const D = A.BB.D, K = A.sb.BBCard, SC = A.scr, G = A.G, ART = SC.art();
const NA = SC.NA;
const W = 256, H = 240;
const range = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
const gm = S => { const g = Object.create(G); g.S = Object.assign({ stage: 0, round: 1, score: 0, bonus: 0, cont: 2, t: 0 }, S || {}); return g; };
const draw = (fn, w, h) => { const c = new FCanvas(w || W, h || H), prev = D.use(c.ctx); try { fn(c.ctx, c); } finally { D.use(prev); } return c; };

/* ================= the NES colours (the site's emulator, arcade/retro/nes/nes.js) ================= */
global.window = global;
require(path.join(ROOT, 'arcade/retro/nes/nes.js'));
const NESRGB = (() => { const N = new window.RetroNES(new Uint8Array(fs.readFileSync(path.join(__dirname, '../pettantan.nes')))); return range(0, 63).map(i => { const v = N.palette[i]; return [v & 255, (v >> 8) & 255, (v >> 16) & 255]; }); })();
const LRGB = {}; for (const k in A.PAL) LRGB[k] = [1, 3, 5].map(j => parseInt(A.PAL[k].slice(j, j + 2), 16));
const cdist = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;
const BLK = 0x0F;

// A palette set: 4 palettes of [backdrop, c1, c2, c3] and for each its letter roles (letter -> index; '-' = the
// backdrop); a letter without a role takes the nearest of the palette's colours.
function palset(pals, roles, spr) {
  const P = { pals, roles: roles || pals.map(() => ({})), memo: new Map() };
  P.idx = (l, p) => {
    if (l == null) return 0;
    const k = l + p; let v = P.memo.get(k); if (v != null) return v;
    const r = P.roles[p][l];
    if (r != null) v = r;
    else { const c = LRGB[l]; let be = 1e18; v = 0; for (let i = spr ? 1 : 0; i < 4; i++) { const e = cdist(c, NESRGB[P.pals[p][i]]); if (e < be) { be = e; v = i; } } }
    P.memo.set(k, v); return v;
  };
  P.err = (l, p) => l == null ? 0 : cdist(LRGB[l], NESRGB[P.pals[p][P.idx(l, p)]]);
  return P;
}

/* ================= cells ================= */
// a cell of a picture in a palette: 64 indices as a string key
function cellKey(cv, cx, cy, P, p) {
  let s = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += P.idx(cv.get(cx * 8 + x, cy * 8 + y), p);
  return s;
}
const BLANK = '0'.repeat(64);
// the palette of each 16×16 square that suits its pixels best (pinned: { block: p } decided by the scene)
function blockPals(cv, P, pinned, allowed) {
  const out = new Array(240);
  for (let b = 0; b < 240; b++) {
    if (pinned && pinned[b] != null) { out[b] = pinned[b]; continue; }
    const bx = (b % 16) * 16, by = ((b / 16) | 0) * 16;
    let best = 0, be = 1e18;
    for (const p of allowed || [0, 1, 2, 3]) {
      let e = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) e += P.err(cv.get(bx + x, by + y), p);
      if (e < be) { be = e; best = p; }
    }
    out[b] = best;
  }
  return out;
}
const blockOf = (cx, cy) => (cy >> 1) * 16 + (cx >> 1);

/* ================= CONTINUE? / GAME OVER: the Famicom's layout ================= */
// The arcade's scene (320 wide) moved 48 left; the pile is narrower (its bills from TX ± 52, the arcade's ± 60) and the
// censer further right, so that no 16×16 square holds both the paper (white, red, brown) and the brass (gold, orange).
const DX = 48;
const TX = 148, GY = 204, CX = 224, KX = 206, KY = 14;
const PRE = SC.PRE, CR = SC.CR;
const preA = i => (i * 5 + 3) % 3 === 0 ? 0 : (i * 5 + 3) % 3 === 1 ? NA - 1 : NA >> 1;
const PX = 28, PY = 38, PW = 168, PH = 74, PMID = PX + PW / 2;   // the plaque
const RY = 120, TABX = [56, 118];                                // the rope and the tablets
const CREDIT_Y = 216;
// the pile: the arcade's pileOf (screens.js) with the Famicom's TX and spread
const PILE = (() => {
  const NB = SC.NB, r = K.rnd(7), Hm = new Float32Array(240), off = TX - 120, list = [];
  const at = x => Hm[x - off] || 0;
  for (let i = 0; i < NB; i++) {
    let x = Math.round(TX + ((r() + r()) / 2 - 0.5) * 104);
    for (let n = 0; n < 40; n++) { const l = at(x - 5), c = at(x), rr = at(x + 5); if (l < c - 2.5 && l <= rr) x -= 2; else if (rr < c - 2.5) x += 2; else break; }
    let top = 0; for (let k = -5; k <= 5; k++) top = Math.max(top, at(x + k));
    for (let k = -8; k <= 8; k++) { const j = x - off + k; if (j >= 0 && j < 240) Hm[j] = Math.max(Hm[j], top + 3 - Math.abs(k) * 0.2); }
    list.push({ x, y: GY - top - 5, v: (r() * 4) | 0, a: (r() * NA) | 0, s: 28 + i * 0.75 + r() * 7, d: 15 + r() * 9, ph: r() * 6.3, sw: 4 + r() * 8, back: r() < 0.22 });
  }
  return { list, surf: x => GY - (Hm[Math.round(x) - off] || 0) };
})();

const CO = {
  floor() { D.rect(0, GY, W, 2, 'e'); D.rect(0, GY, W, 1, 'd'); K.dith(0, GY + 2, W, 4, 'f', 10); for (let x = 23 - DX; x < W; x += 57) if (x >= 0) D.rect(x, GY, 1, 2, 'f'); },
  plaque(strings) {
    const px = PX, py = PY, pw = PW, ph = PH;
    if (strings) for (const rx of [px + 30, px + pw - 31]) D.rect(rx, 16, 1, py - 16, 'F');
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
    for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
    D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
    for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
    K.big('CONTINUE?', PMID, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
  },
  digit(n, shake, at0) {
    const late = n <= 3;
    K.big(String(n), at0 ? 24 : PMID + shake, at0 ? 0 : PY + 30, { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: at0 ? false : '0', sd: 2, a: 'c' });
  },
  rope() { for (let x = 70 - DX; x < 212 - DX; x += 2) D.px(x, RY + Math.round(Math.sin((x - 70 + DX) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n'); },
  tablet(i, on) {
    const x = TABX[i], w = ['YES', 'NO'][i], g = D.g, w2 = 40, h2 = 26, x2 = x - w2 / 2, y2 = RY + 8;
    D.rect(x - 1, RY + 4, 1, 4, 'F');
    D.rect(x2 + 2, y2 + 2, w2, h2, '0');
    D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
    D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
    D.text(w, x, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
    if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
  },
  cursor(i) { D.text('>', TABX[i] - 32, RY + 16, 'm', { sh: 'f' }); },
  censer(len, ember, t) { gm().censer(CX, GY - 15, len, ember, 0, t); },
  lyingPre(i) { SC.lying(TX + PRE[i], GY - 3, i & 3, preA(i), false); },
  credit(n) { D.text('CREDIT ' + n, 80, CREDIT_Y, 'm', { sh: 'f' }); },
};
// the count: what the arcade's drawContinue shows at t (te = t), the tablets and her and Kurobane left out
const cnt = t => { const n = Math.max(0, 9 - Math.floor(t / 60)); return { n, late: n <= 3, shake: n <= 3 ? (t >> 1) & 1 : 0, len: Math.round(52 * Math.max(0, 1 - t / 600)), landed: Math.min(PRE.length, Math.max(0, Math.floor((t - 34) / 60))) }; };
function bgCount(t, cred) {
  const c = cnt(t);
  return draw(() => {
    CO.floor(); CO.plaque(true); CO.rope(); CO.tablet(0, false); CO.tablet(1, false);
    CO.censer(c.len, true, t);
    for (let i = 0; i < c.landed; i++) CO.lyingPre(i);
    if (cred != null) CO.credit(cred);
  });
}

/* ================= sprites ================= */
// A sprite picture: drawn at (0, 0)..(w, h) by fn, cut into 8×16 sprites on a grid from its top-left ink, in one
// sprite palette (SP: a palset of the 4 sprite palettes; p: which). Tiles are pairs of 8×8 (top, bottom) as 128-char
// keys; a tile and its mirror image are one tile. Its parts are put relative to the picture's origin (ox, oy).
function sprSet(SP) {
  const S = { SP, tiles: [], tkey: new Map(), pics: [], pkey: new Map() };
  const mir = k => { let o = ''; for (let r = 0; r < 16; r++) o += k.slice(r * 8, r * 8 + 8).split('').reverse().join(''); return o; };
  S.tile = k => { if (S.tkey.has(k)) return { t: S.tkey.get(k), h: 0 }; const m = mir(k); if (S.tkey.has(m)) return { t: S.tkey.get(m), h: 1 }; S.tkey.set(k, S.tiles.length); S.tiles.push(k); return { t: S.tiles.length - 1, h: 0 }; };
  // name: a key (the same name is the same picture); layers: [{ p, fn, back }] drawn into their own canvases (front first)
  S.pic = (name, w, h, ox, oy, layers) => {
    if (S.pkey.has(name)) return S.pkey.get(name);
    const parts = [];
    for (const L of layers) {
      const cv = draw(L.fn, w, h);
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cv.get(x, y) != null && SP.idx(cv.get(x, y), L.p)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < 0) continue;
      const gx = L.gx != null ? L.gx : x0, gy = L.gy != null ? L.gy : y0;
      for (let ty = gy; ty <= y1; ty += 16) for (let tx = gx; tx <= x1; tx += 8) {
        let k = '', any = 0;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const v = SP.idx(cv.get(tx + x, ty + y), L.p); k += v; any |= v; }
        if (!any) continue;
        const T = S.tile(k);
        parts.push({ dx: tx - ox, dy: ty - oy, t: T.t, at: (T.h ? 0x40 : 0) | L.p | (L.back ? 0x20 : 0) });
      }
    }
    const id = S.pics.length; S.pics.push({ name, parts }); S.pkey.set(name, id); return id;
  };
  return S;
}
// the lines each frame's sprites cover: [count per line]
function sprLines(S, list) {
  const n = new Array(240).fill(0);
  for (const e of list) for (const q of S.pics[e.id].parts) { const y = e.y + q.dy, x = e.x + q.dx; if (x <= -8 || x >= 256) continue; for (let l = Math.max(0, y); l < Math.min(240, y + 16); l++) n[l]++; }
  return n;
}

/* ================= the background stream ================= */
const VB_COST = 100, VB_ENTRY = 4, VBUF = 159;
// A BG phase compiles frames ({ bg: FCanvas, pins, ... }) against the nametable state into per-frame writes. Cells and
// attributes are kept as keys until the tiles get their CHR places.
// writes for the cells that differ (want vs st.nt) and attribute bytes: [{ a: PPU address, down, keys | bytes, cost }]
function diffWrites(st, want, wantBp) {
  const ch = new Set();
  for (let i = 0; i < 960; i++) if (st.nt[i] !== want[i]) ch.add(i);
  const out = [];
  // across: runs in a row, a gap of up to 3 same cells written through
  const used = new Set();
  for (let r = 0; r < 30; r++) {
    let c = 0;
    while (c < 32) {
      if (!ch.has(r * 32 + c)) { c++; continue; }
      let e = c; for (let j = c + 1; j < 32; j++) { if (ch.has(r * 32 + j)) e = j; else if (j - e > 3) break; }
      const cells = range(c, e).map(j => r * 32 + j);
      out.push({ cells, down: 0 }); c = e + 1;
    }
  }
  // single cells stacked in a column: one write down it
  const singles = out.filter(w => w.cells.length === 1), rest = out.filter(w => w.cells.length > 1);
  const byCol = new Map(); for (const w of singles) { const i = w.cells[0]; (byCol.get(i & 31) || byCol.set(i & 31, []).get(i & 31)).push(i); }
  for (const [, list] of byCol) {
    list.sort((a, b) => a - b);
    let run = [list[0]];
    const flush = () => { if (run.length > 1) rest.push({ cells: run, down: 1 }); else rest.push({ cells: run, down: 0 }); };
    for (let k = 1; k < list.length; k++) { if (list[k] - run[run.length - 1] <= 64) { for (let i = run[run.length - 1] + 32; i < list[k]; i += 32) run.push(i); run.push(list[k]); } else { flush(); run = [list[k]]; } }
    flush();
  }
  for (const w of rest) { w.a = 0x2000 + w.cells[0]; w.keys = w.cells.map(i => want[i]); w.cost = w.cells.length + VB_ENTRY; }
  // attributes
  const atw = []; const atb = bp => { const o = []; for (let i = 0; i < 64; i++) { const bx = (i & 7) * 2, by = (i >> 3) * 2, g = (x, y) => y < 15 ? bp[y * 16 + x] : 0; o.push(g(bx, by) | g(bx + 1, by) << 2 | g(bx, by + 1) << 4 | g(bx + 1, by + 1) << 6); } return o; };
  const A0 = atb(st.bp), A1 = atb(wantBp);
  for (let i = 0; i < 64; i++) if (A0[i] !== A1[i]) atw.push(i);
  for (let k = 0; k < atw.length;) { let e = k; while (e + 1 < atw.length && atw[e + 1] - atw[e] <= 2) e++; const i0 = atw[k], i1 = atw[e]; rest.push({ a: 0x23C0 + i0, down: 0, bytes: range(i0, i1).map(i => A1[i]), cost: i1 - i0 + 1 + VB_ENTRY, at: range(i0, i1) }); k = e + 1; }
  return rest;
}
// schedule a phase: the frames' wanted pictures against the state, writes in the V-blank's budget (what does not fit
// waits for the next frame, top rows first). Returns per frame the writes made and the state shown.
function schedule(st, want, budget, extra) {
  const res = [];
  for (let f = 0; f < want.length; f++) {
    const W2 = want[f];
    let ws = diffWrites(st, W2.nt, W2.bp);
    ws.sort((a, b) => (b.a >= 0x23C0) - (a.a >= 0x23C0) || a.a - b.a);
    let left = budget - (extra && extra[f] || 0); const done = [];
    for (const w of ws) {
      if (w.cost > left) continue;
      left -= w.cost; done.push(w);
      if (w.keys) w.cells.forEach((i, j) => { st.nt[i] = w.keys[j]; });
      else w.at.forEach((i, j) => { const v = w.bytes[j], bx = (i & 7) * 2, by = (i >> 3) * 2; for (const [dx, dy, sh] of [[0, 0, 0], [1, 0, 2], [0, 1, 4], [1, 1, 6]]) if (by + dy < 15) st.bp[(by + dy) * 16 + bx + dx] = (v >> sh) & 3; });
    }
    res.push({ writes: done, nt: st.nt.slice(), bp: st.bp.slice(), late: ws.length - done.length });
  }
  return res;
}
function bgFrames(P, frames, init) {
  const st = init ? { nt: init.nt.slice(), bp: init.bp.slice() } : { nt: new Array(960).fill(BLANK), bp: new Array(240).fill(0) };
  const want = frames.map(f => {
    const bp = blockPals(f.bg, P, f.pins), nt = new Array(960);
    for (let cy = 0; cy < 30; cy++) for (let cx = 0; cx < 32; cx++) nt[cy * 32 + cx] = cellKey(f.bg, cx, cy, P, bp[blockOf(cx, cy)]);
    return { nt, bp };
  });
  return { st, want };
}

/* ================= the palettes ================= */
// BG: 0 the plaque's wood (and the tablets, the floor), 1 Kurobane and the bubbles (the crush, where he is background),
// 2 the paper (bills, PAST DUE, the chosen tablet, white letters), 3 brass (the censer, the rope, CREDIT)
const PAL_CO = palset([[BLK, 0x07, 0x17, 0x37], [BLK, 0x16, 0x02, 0x30], [BLK, 0x07, 0x16, 0x30], [BLK, 0x07, 0x17, 0x38]], [
  { d: 1, e: 1, f: 1, F: 1, c: 2, b: 3, a: 3, D: 3, G: 3, '0': 0, '1': 0, n: 2, l: 3, m: 3 },
  { '1': 0, '0': 0, q: 1, p: 1, r: 1, '2': 2, '3': 2, '4': 2, H: 2, D: 3, '7': 3, E: 3, f: 2, F: 2, e: 2, m: 3, n: 1, '6': 3 },
  { D: 3, E: 3, '7': 3, '9': 1, '8': 1, q: 2, r: 2, p: 2, n: 2, H: 1, f: 1, '1': 1, '0': 0, t: 3, a: 3, b: 3, d: 1, e: 1, c: 2, F: 1 },
  { f: 1, e: 1, d: 1, c: 2, b: 3, a: 3, G: 3, i: 2, j: 1, p: 3, o: 2, l: 3, m: 3, n: 2, E: 3, D: 3, '0': 0, F: 1 }]);
// sprites (colours 1-3; 0 is clear): 0 Tsukimi and the paper and smoke, 1-2 Kurobane, 3 the seconds (gold; red at 3..0)
const SPAL_CO = palset([[0, 0x30, 0x25, 0x00], [0, 0x01, 0x16, 0x30], [0, 0x01, 0x28, 0x30], [0, 0x07, 0x27, 0x38]], [
  { '1': 0, '0': 0, '7': 1, D: 1, E: 1, '6': 1, x: 1, s: 2, t: 2, p: 2, q: 2, r: 2, m: 2, n: 2, '3': 3, '9': 3, '8': 3, H: 3, F: 3, e: 3, f: 3 },
  { '1': 0, '0': 0, '2': 1, '3': 1, '4': 1, '5': 1, H: 1, I: 1, q: 2, p: 2, r: 2, t: 2, o: 2, D: 3, '7': 3, E: 3, '6': 3, m: 2, n: 2, l: 3, e: 1, F: 1, f: 1 },
  { '1': 0, '0': 0, '2': 1, '3': 1, '4': 1, '5': 1, H: 1, I: 1, m: 2, n: 2, l: 2, o: 2, D: 3, '7': 3, E: 3, '6': 3, q: 2, p: 2, e: 1, F: 2, f: 1 },
  { f: 1, e: 1, '0': 1, l: 3, m: 3, n: 2, o: 2, D: 3, p: 2, q: 2, r: 1, t: 3 }], true);
const SPAL_LATE = [0, 0x07, 0x16, 0x30];
const pinMap = list => { const m = {}; for (const [c0, c1, r0, r1, p] of list) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) m[r * 16 + c] = p; return m; };
// the count: plaque 0; rope row 3; tablets 0; bills on the floor 2; the censer and stick 3; CREDIT 3
const PIN_COUNT = pinMap([[0, 15, 0, 14, 0], [0, 15, 7, 7, 3], [13, 15, 8, 12, 3], [5, 12, 12, 12, 2], [0, 15, 13, 14, 3]]);

/* ================= the count's sprites ================= */
const SS_CO = sprSet(SPAL_CO);
const sprBest = (name, w, h, fn, pals, o) => {   // each 8×16 in the palette (of pals) that suits it best
  o = o || {};
  if (SS_CO.pkey.has(name)) return SS_CO.pkey.get(name);
  const cv = draw(fn, w, h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cv.get(x, y) != null) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const parts = [];
  if (o.gx != null) x0 = Math.min(x0, o.gx) - ((Math.min(x0, o.gx) - o.gx) & 7); if (o.gy != null) y0 = o.gy + Math.floor((y0 - o.gy) / 16) * 16;
  if (x1 >= 0) for (let ty = y0; ty <= y1; ty += 16) for (let tx = x0; tx <= x1; tx += 8) {
    let bp = pals[0], be = 1e18, any = false;
    for (const p of pals) { let e = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const l = cv.get(tx + x, ty + y); if (l != null) { any = true; e += SPAL_CO.err(l, p); } } if (e < be) { be = e; bp = p; } }
    if (!any) continue;
    let k = ''; for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) k += SPAL_CO.idx(cv.get(tx + x, ty + y), bp);
    if (!/[123]/.test(k)) continue;
    const T = SS_CO.tile(k);
    parts.push({ dx: tx - (o.ox || 0), dy: ty - (o.oy || 0), t: T.t, at: (T.h ? 0x40 : 0) | bp | (o.back ? 0x20 : 0) });
  }
  const id = SS_CO.pics.length; SS_CO.pics.push({ name, parts }); SS_CO.pkey.set(name, id); return id;
};
const kuro = (pose, flip) => sprBest('k_' + pose, 48, 48, () => D.spr('tg_' + pose, 0, 0, { s: 2, flip: flip !== false }), [1, 2]);
const tsuki = (pose, flip, back) => sprBest('p_' + pose + (flip ? 'f' : '') + (back ? 'b' : ''), 32, 32, () => D.spr('py_' + pose, 0, 0, { s: 2, flip }), [0], { back });
const BILL_H = [15, 11, 7, 3];
const billPic = (h, back) => sprBest('bill' + h + (back ? 'b' : ''), 12, 16, () => D.g.drawImage(back ? ART.flatBack : ART.flat[0], 0, 8 - (h >> 1), 12, h), [0], { oy: 8 });
const digitPic = n => sprBest('dig' + n, 48, 48, () => CO.digit(n, 0, true), [3]);
const sweatPic = () => sprBest('sweat', 2, 4, () => { D.rect(0, 1, 2, 3, 'x'); D.px(0, 0, '6'); }, [0]);
// the incense smoke: the arcade's 14 motes (censer()) relative to the tip, in 3 bands of 16 lines above it and 8 phases
// (the motes rise 0.6 a frame: 16 lines in 26 frames — a phase every 3 frames and a bit)
const SMOKE_PH = 8;
const smokePic = (band, ph) => sprBest('smoke' + band + '_' + ph, 8, 16, () => {
  const t = ph * (16 / 0.6) / SMOKE_PH;
  for (let i = 0; i < 14; i++) { const p = (t * 0.6 + i * 5) % 70, y = 16 * (band + 1) - 2 - p; if (y < 0 || y >= 16) continue; const x = 3 + Math.sin((p + 30) / 9) * Math.min(3, 1 + p / 18); D.rect(x, y, p < 24 ? 2 : 1, 1, p < 24 ? '6' : p < 48 ? '8' : '9'); }
}, [0], { ox: 3, oy: 16 * (band + 1), gx: 0, gy: 0 });

/* ================= the count, frame by frame ================= */
const SMOKE_BANDS = 3;
function frameCount(t, cred) {
  const c = cnt(t), k = K.out(K.k(t, 0, 18)), yo = Math.round((1 - k) * 30);
  const spr = [];
  // the seconds: pop on a new one, shake when 3 or less
  { const f = (t % 60) / 60, pop = f < 0.1 ? 1 - f / 0.1 : 0;
    spr.push({ id: digitPic(c.n), x: PMID - 24 + c.shake, y: PY + 30 + yo - Math.round(pop * 4), pal: c.late ? 'late' : null }); }
  // Kurobane hovers, throws a bill each second
  { const throwing = t >= 60 && t % 60 < 10, bob = Math.round(Math.sin(t / 9) * 2);
    spr.push({ id: kuro(throwing ? 'throw' : (t >> 3) & 1 ? 'fly0' : 'fly1'), x: KX, y: KY + bob - Math.round((1 - k) * 60) }); }
  for (let i = 0; i < PRE.length; i++) {
    const t0 = (i + 1) * 60; if (t0 > t || t >= t0 + 34) continue;
    const kk = (t - t0) / 34, sx = KX + 6, sy = KY + 30, ex = TX + PRE[i], ey = GY - 3;
    const x = sx + (ex - sx) * kk, y = sy + (ey - sy) * kk - Math.sin(kk * Math.PI) * 26, cc = Math.cos(t * 0.35 + i);
    const h = BILL_H.reduce((a, b) => Math.abs(b - Math.abs(cc) * 15) < Math.abs(a - Math.abs(cc) * 15) ? b : a);
    spr.push({ id: billPic(h, cc < 0), x: Math.round(x - 6), y: Math.round(y) });
  }
  { const pose = (t >> 5) % 3 === 2 ? 'blink' : 'stand'; spr.push({ id: tsuki(pose), x: TX - 16, y: GY - 32 + yo }); }
  if (c.late) { const d = (t % 24) / 24; spr.push({ id: sweatPic(), x: TX - 15, y: Math.round(GY - 31 + d * 8) + yo }); }
  { const tip = GY - 15 - 4 - c.len + yo, ph = Math.floor(t * 0.6 * SMOKE_PH / 16) % SMOKE_PH;
    for (let b = 0; b < SMOKE_BANDS; b++) spr.push({ id: smokePic(b, ph), x: CX, y: tip, low: 1 }); }
  return { bg: bgCount(Math.max(t, 18), t >= 18 ? cred : null), pins: PIN_COUNT, spr, scrollY: (240 - yo) % 240, late: c.late };
}

/* ================= a preview of what the Famicom shows (from the compiled state) ================= */
function simFrame(P, SP, SS, shown, spr, scrollY, sprPal) {
  const img = new Uint8Array(W * H * 3), bgi = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ny = (y + (scrollY || 0)) % 240, cx = x >> 3, cy = ny >> 3, k = shown.nt[cy * 32 + cx], v = +k[(ny & 7) * 8 + (x & 7)], p = shown.bp[(cy >> 1) * 16 + (cx >> 1)];
    const c = NESRGB[v ? P.pals[p][v] : P.pals[0][0]]; const o = (y * W + x) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; bgi[y * W + x] = v;
  }
  const lines = new Array(H).fill(0), drawn = new Uint8Array(W * H);
  for (const e of spr) for (const q of SS.pics[e.id].parts) {
    const sx = e.x + q.dx, sy = e.y + q.dy; if (sx <= -8 || sx >= 256 || sy <= -16 || sy >= 240) continue;
    const k = SS.tiles[q.t], pal = (sprPal && sprPal[q.at & 3]) || SP.pals[q.at & 3];
    for (let y = 0; y < 16; y++) { const Y = sy + y; if (Y < 0 || Y >= H) continue; if (y === 0 || Y === Math.max(0, sy)) {} 
      if (lines[Y] >= 8 && !(y > 0)) {} }
    // the 8-per-line rule
    let vis = []; for (let y = 0; y < 16; y++) { const Y = sy + y; if (Y >= 0 && Y < H) { lines[Y]++; vis[y] = lines[Y] <= 8; } }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const X = sx + x, Y = sy + y; if (X < 0 || X >= W || Y < 0 || Y >= H || !vis[y] || drawn[Y * W + X]) continue;
      const v = +k[y * 8 + ((q.at & 0x40) ? 7 - x : x)]; if (!v) continue;
      drawn[Y * W + X] = 1; if ((q.at & 0x20) && bgi[Y * W + X]) continue;
      const c = NESRGB[pal[v]]; const o = (Y * W + X) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2];
    }
  }
  return img;
}
function sheet(file, imgs, cols, scale) {
  const png = require(path.join(ROOT, 'megadrive/mochi/tools/png.js'));
  cols = Math.min(cols || 4, imgs.length); scale = scale || 1; const rows = Math.ceil(imgs.length / cols), Wd = W * cols * scale, Hd = H * rows * scale, o = new Uint8Array(Wd * Hd * 3);
  imgs.forEach((im, i) => { const ox = (i % cols) * W * scale, oy = Math.floor(i / cols) * H * scale; for (let y = 0; y < H * scale; y++) for (let x = 0; x < W * scale; x++) { const s = ((y / scale | 0) * W + (x / scale | 0)) * 3, d = ((oy + y) * Wd + ox + x) * 3; o[d] = im[s]; o[d + 1] = im[s + 1]; o[d + 2] = im[s + 2]; } });
  png.write(file, Wd, Hd, o);
}

/* ================= YES: PAID! ================= */
// the arcade's: PAID! bounces in letter by letter (here a row of cells up, then down: the letters keep their tiles), the
// coin flips into the censer, the bills burn (here the paper's palette catches fire and burns to black, then they go),
// a fresh stick, Kurobane off in a huff (TCH!), then READY! (yes 57)
const YES_END = 57;
const PAID_STY = { s: 4, fill: ['l', 'l', 'm', 'm', 'm', 'm', 'o'], hi: 'D', ol: 'f', ol2: 'e', sh: '0', sd: 2, a: 'c' };
const BURN0 = 18;
const TCH = 'TCH!';
const bubX = w => 252 - D.tw(w) - 10, BUB_Y = KY + 54;
// the paper's palette (2) as it burns: white and red to flame, to ember, to black
const BURN = [[0x30, 0x16], [0x38, 0x27], [0x37, 0x27], [0x28, 0x16], [0x27, 0x06], [0x17, 0x06], [0x06, 0x0F], [0x07, 0x0F], [0x0F, 0x0F]];
const BURN_STEP = 3, BURN_GONE = BURN0 + BURN.length * BURN_STEP;
function bgYes(y) {
  const relit = K.k(y, 18, 34), len = Math.round(52 * relit);
  return draw(() => {
    CO.floor(); CO.plaque(true); CO.rope(); CO.tablet(0, false); CO.tablet(1, false);
    K.big('PAID!', PMID, PY + 34, Object.assign({}, PAID_STY, { fx: i => { const kk = K.k(y, 4 + i * 2, 12 + i * 2); return kk <= 0 ? { hide: 1 } : { dy: -8 * Math.round((1 - K.bounce(kk)) * 10 / 8) }; } }));
    CO.censer(len, true, y);
    if (y < BURN_GONE) for (let i = 0; i < PRE.length; i++) CO.lyingPre(i);
    if (y < 26) SC.bubble(bubX(TCH), BUB_Y, TCH, 'f');
  });
}
const PIN_YES = Object.assign({}, PIN_COUNT, pinMap([[1, 12, 4, 6, 3], [12, 15, 4, 5, 1]]));
const PIN_YES_GONE = Object.assign({}, PIN_YES, pinMap([[12, 15, 4, 5, 0]]));
const coinPic = w => sprBest('coin' + w, 8, 8, () => { const x = 4, y = 3; D.rect(x - w, y - 3, w * 2 + 1, 7, 'n'); D.rect(x - w, y - 3, w * 2 + 1, 1, 'l'); if (w > 1) D.px(x, y, 'o'); }, [3], { ox: 4, oy: 3 });
const sparkPic = r => sprBest('spark' + r, 16, 16, () => r === 4 ? K.spark(8, 8, 2, 'l', 'm') : K.spark(8, 8, r, 'D', 'l'), [3], { ox: 8, oy: 8 });
const ashPic = f => sprBest('ash' + f, 8, 16, () => { const r = K.rnd(f * 7 + 3); for (let i = 0; i < 4; i++) D.px(1 + r() * 6, 2 + r() * 12, r() < 0.5 ? '8' : '9'); }, [0], { ox: 4, oy: 8, gx: 0, gy: 0 });
function frameYes(y) {
  const spr = [];
  { const kk = K.inn(K.k(y, 8, 50)); spr.push({ slot: 1, id: kuro(y < 20 ? 'angry' : (y >> 2) & 1 ? 'fly0' : 'fly1'), x: Math.round(KX + kk * 90), y: Math.round(KY - kk * 70) }); }
  spr.push({ slot: 3, id: tsuki(y < 16 ? 'fan' : 'cheer', y < 16), x: TX - 16, y: GY - 32 });
  if (y < 18) { const kk = y / 16, w = Math.max(1, Math.round(Math.abs(Math.cos(y * 0.6)) * 3)), x = TX - 10 + (CX - TX + 10) * kk, yy = GY - 24 - Math.sin(kk * Math.PI) * 30 + kk * 6;
    spr.push({ slot: 4, id: coinPic(w), x: Math.round(x), y: Math.round(yy) }); }
  if (y >= 16 && y < 30) { spr.push({ slot: 2, id: sparkPic(3 - ((y - 16) >> 2)), x: CX, y: GY - 22 }); spr.push({ slot: 0, id: sparkPic(4), x: CX - 8, y: GY - 30 }); }
  const relit = K.k(y, 18, 34), len = Math.round(52 * relit), tip = GY - 15 - 4 - len, ph = Math.floor(y * 0.6 * SMOKE_PH / 16) % SMOKE_PH;
  for (let b = 0; b < SMOKE_BANDS; b++) spr.push({ slot: 5 + b, id: smokePic(b, ph), x: CX, y: tip, low: 1 });
  if (y >= BURN0 + 6 && y < BURN_GONE + 6) for (const [j, hx] of [[0, TX - 36], [1, TX + 32]]) { const f = y - BURN0 - 6; spr.push({ slot: 8 + j, id: ashPic((f >> 1) & 3), x: hx, y: GY - 10 - Math.round(f * 0.5), low: 1 }); }
  const bi = y < BURN0 ? 0 : Math.min(BURN.length - 1, Math.floor((y - BURN0) / BURN_STEP));
  return { bg: bgYes(y), pins: y < 26 ? PIN_YES : PIN_YES_GONE, spr, pal: { 11: BURN[bi][0], 10: BURN[bi][1] } };
}

/* ================= NO / the count runs out: the avalanche ================= */
// The arcade's 84 bills rain from the sky, up to 29 in the air at once: more than 8 sprites a line can show. Here the
// bills pour out from under the plaque (sprites from line BILL_Y0 down, behind its wood while they come out): one in
// three of the arcade's bills flies (its start put off a frame at a time while a line would hold more than 8 sprites),
// and lands with the two that follow it in the arcade's list, the pile in the background the arcade's very pile.
// Kurobane is background while he cries PAY UP! / HAW! (his sprites would fill the top lines).
const BILL_Y0 = 124, TSU_END = 56;
const CRUSH = (() => {
  const L = PILE.list, carriers = [];
  for (let i = 0; i < L.length; i += 3) carriers.push({ i, group: range(i, Math.min(L.length - 1, i + 2)) });
  const occ = range(0, CR + 200).map(() => new Array(240).fill(0));
  // fixed sprites: the seconds (5 a line, lines 68..115), Tsukimi (4, lines 172..203, until she is under)
  for (let u = 0; u <= CR + 199; u++) { for (let l = PY + 30; l < PY + 30 + 48; l++) occ[u][l] += 5; if (u < TSU_END) for (let l = GY - 32; l < GY; l++) occ[u][l] += 4; }
  const path = (b, s, u) => { const k = (u - s) / b.d; if (k < 0 || k >= 1) return null; const y = BILL_Y0 + (b.y - BILL_Y0) * (0.45 * k + 0.55 * k * k), x = b.x + Math.sin(u * 0.2 + b.ph) * b.sw * (1 - k); return { x: Math.round(x - 6), y: Math.round(y) }; };
  for (const c of carriers) {
    const b = L[c.i];
    for (let s = Math.round(b.s); ; s++) {
      let ok = true;
      for (let u = s; u < s + b.d && ok; u++) { const p = path(b, s, u); if (!p) continue; for (let l = Math.max(0, p.y - 8); l < Math.min(240, p.y + 8); l++) if (occ[u][l] + 2 > 8) { ok = false; break; } }
      if (ok) { c.s = s; for (let u = s; u < s + b.d; u++) { const p = path(b, s, u); if (p) for (let l = Math.max(0, p.y - 8); l < Math.min(240, p.y + 8); l++) occ[u][l] += 2; } break; }
    }
    c.land = c.s + Math.ceil(b.d);
  }
  return { carriers, path, occ };
})();
const crushLanded = u => { const on = new Set(); for (const c of CRUSH.carriers) if (u >= c.land) c.group.forEach(i => on.add(i)); return on; };
const PD_X = 88, PD_Y = 112;
const pdY = u => { const k = Math.min(1, (u - 100) / 10); return PD_Y - 8 * Math.round((1 - k * k) * 50 / 8); };
const flagTop = u => { const fx = TX + 46, fy = Math.round(PILE.surf(fx + 4)) + 2; return { fx, fy, top: fy - 4 * Math.round(26 * K.out(K.k(u, 138, 146)) / 4) }; };
const earsAt = u => ({ ex: TX + 22, ey: Math.round(PILE.surf(TX + 22)) + 2, h: 2 * Math.round(5 * K.out(K.k(u, 124, 132))), tw: ((u >> 4) % 4 === 0) ? 2 : 0 });
const kuroBG = pose => D.spr('tg_' + pose, KX, KY, { s: 2, flip: true });
const kuroPose = u => u < 60 ? 'throw' : (u >> 3) & 1 ? 'angry' : 'idle0';
function drawPile(on) { PILE.list.forEach((b, i) => { if (on.has(i)) SC.lying(b.x, b.y, b.v, b.a, b.back); }); }
function drawEars(u) {
  const { ex, ey, h, tw } = earsAt(u), s = A.SPR.py_stand, rows = Array.isArray(s) ? s : s.trim().split(/\s+/);
  const ear = (x0, dx, dy) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) { const l = rows[y >> 1][x0 + (x >> 1)]; if (l !== '.' && dy + y < ey + 1) D.px(dx + x, dy + y, l); } };
  ear(4, ex - 9, ey - h + tw); ear(9, ex + 1, ey - h);
  SC.lying(ex - 4, ey + 3, 1, 2, false); SC.lying(ex + 6, ey + 4, 3, NA - 3, false);
}
function drawPole(u) { const { fx, fy, top } = flagTop(u); if (fy > top) { D.rect(fx, top, 1, fy - top, 'F'); D.rect(fx + 1, top, 1, fy - top, 'e'); } K.disc(fx + 1, fy - 1, 2, '7'); D.px(fx - 1, fy - 2, '1'); D.px(fx + 3, fy - 2, '1'); SC.lying(fx + 2, fy + 4, 2, NA >> 1, false); }
function bgCrush(u, o) {
  o = o || {};
  const shu = u <= 24 ? 0 : 24 + Math.min(20, Math.ceil((u - 24) / 4) * 4);
  const cv = draw(() => {
    CO.floor();
    if (!o.over) CO.plaque(true);
    if (!o.direct) { CO.censer(0, u < 14, u); }
    if (u < 40 && !o.over && !o.direct) { CO.rope(); CO.tablet(0, false); CO.tablet(1, false); }
    if (shu) SC.shadowAt(TX, GY - 1, Math.min(58, (shu - 24) * 3), 4, Math.min(10, (shu - 24) / 2));
    if (!o.direct) for (let i = 0; i < PRE.length; i++) CO.lyingPre(i);
    drawPile(crushLanded(u));
    if (u >= 124) drawEars(u);
    if (u >= 138) drawPole(u);
    if (!o.over) { if (u >= 6 && u < 76) SC.bubble(bubX('PAY UP!'), BUB_Y, 'PAY UP!', 'q'); else if (u >= 80 && u < CR) SC.bubble(bubX('HAW!'), BUB_Y, 'HAW!', 'f'); }
  });
  if (u >= 100) { const y = pdY(u), nb = draw(() => D.g.drawImage(ART.big, PD_X, y)); for (let yy = PD_Y; yy < H; yy++) for (let x = 0; x < W; x++) { const l = nb.get(x, yy); if (l != null) cv.set(x, yy, l); } }
  return cv;
}
const PIN_CRUSH = pinMap([[0, 15, 0, 14, 0], [0, 15, 7, 7, 3], [5, 12, 7, 12, 2], [0, 4, 8, 11, 0], [12, 15, 4, 5, 1], [13, 15, 8, 12, 3], [0, 15, 13, 14, 3]]);
const PIN_CRUSH40 = Object.assign({}, PIN_CRUSH, pinMap([[2, 12, 7, 11, 2]]));
const ouchPic = () => tsuki('ouch', false, true);
const dustPic = (r, c) => sprBest('dust' + r + c, 8, 16, () => K.disc(4, 8, r, c), [0], { ox: 4, oy: 8, gx: 0, gy: 0 });
const clothPic = q => sprBest('cloth' + q, 16, 16, () => { const wv = q / 8 * Math.PI * 2; for (let x = 0; x < 13; x++) { const dy = Math.round(Math.sin(wv - x * 0.6) * 1.5 * x / 12); D.rect(2 + x, 3 + dy, 1, 8, x === 12 ? '8' : 'D'); D.px(2 + x, 11 + dy, '8'); } }, [0], { ox: 0, oy: 2, gx: 0, gy: 0 });
function frameCrush(u, o) {
  o = o || {};
  const spr = [];
  if (!o.direct && !o.over) spr.push({ slot: 0, id: digitPic(0), x: PMID - 24, y: PY + 30, pal: 'late' });
  if (!o.over) { const bob = Math.round(Math.sin(u / 9) * 2), ex = o.direct ? Math.round((1 - K.out(K.k(u, 0, 24))) * 90) : 0; spr.push({ slot: 15, id: kuro(kuroPose(u)), x: KX + ex, y: KY + bob }); }
  if (u < TSU_END && !o.over) spr.push({ slot: 1, id: u >= 22 ? ouchPic() : tsuki('stand', false, true), x: TX - 16, y: GY - 32 });
  let bs = 4;
  for (const c of CRUSH.carriers) { const b = PILE.list[c.i], p = CRUSH.path(b, c.s, u); if (!p) continue; const cc = Math.cos(u * 0.45 + b.ph), h = BILL_H.reduce((a, q) => Math.abs(q - Math.abs(cc) * 15) < Math.abs(a - Math.abs(cc) * 15) ? q : a); spr.push({ slot: bs++, id: billPic(h, (cc < 0) !== b.back), x: p.x, y: p.y }); }
  if (bs > 15) throw new Error('crush: ' + (bs - 4) + ' bills in the air at ' + u);
  if (u > 70 && u < 128) { let k = 2; for (let i = 0; i < 6 && k < 4; i++) { const f = (u - 70 + i * 9) % 28, sd = i & 1 ? 1 : -1; if (f >= 24) continue; spr.push({ slot: k++, id: dustPic(Math.min(3, 1 + (f >> 3)), f < 12 ? 'E' : '8'), x: Math.round(TX + sd * (46 + f * 0.9)), y: Math.round(GY - 3 - f * 0.4), low: 1 }); } }
  if (u >= 110 && u < 124) { const f = u - 110; spr.push({ slot: 2, id: dustPic(Math.min(3, 2 + (f >> 2)), f < 7 ? 'E' : '8'), x: PD_X - 6 - Math.round(f * 1.5), y: PD_Y + 44 - Math.round(f * 0.3), low: 1 }); spr.push({ slot: 3, id: dustPic(Math.min(3, 2 + (f >> 2)), f < 7 ? 'E' : '8'), x: PD_X + 80 + Math.round(f * 1.5), y: PD_Y + 44 - Math.round(f * 0.3), low: 1 }); }
  if (u >= 138) { const { fx, top } = flagTop(u); spr.push({ slot: 2, id: clothPic(Math.floor(u * 0.25 / (Math.PI * 2) * 8) % 8), x: fx, y: top }); }
  const shk = u >= 110 && u < 122 ? Math.round(((u & 1) ? 2 : -2) * (1 - (u - 110) / 12)) : 0;
  return { bg: bgCrush(u, o), pins: u < 40 && !o.over ? PIN_CRUSH : PIN_CRUSH40, spr, shk };
}

/* ================= CHR: the BG tiles into banks ================= */
// The tiles a phase shows over time are more than the 256 the four BG windows hold at once. Each window shows one 1 KB
// bank (64 tiles); a tile keeps its window and place while it is on the screen. When new tiles are needed, the windows
// with the most places free (tiles not on the screen now) get a new bank: a copy of the old one with those places
// refilled by the tiles needed soonest (and furthest-used ones go first). A new bank costs 1 KB of CHR, so the new
// banks are filled with what comes next, not just what is needed now.
// seqs: [{ frames: [Set of keys shown], init: resident state or null }] — the start state is the window contents.
function allocBG(frames, init, opt) {
  opt = opt || {};
  const NW = opt.windows || 4;
  const win = init ? init.win.map(w => w.slice()) : range(1, NW).map(() => new Array(64).fill(null));
  if (!init) win[0][0] = BLANK;   // tile 0: blank
  const banks = init ? init.banks.slice() : [];   // bank contents (64 keys)
  const cur = init ? init.cur.slice() : win.map(w => { banks.push(w.slice()); return banks.length - 1; });
  const fresh = new Array(NW).fill(false);   // a bank made this frame (still open to fill)
  // next use of each key after frame f
  const uses = new Map(); frames.forEach((S, f) => { for (const k of S) (uses.get(k) || uses.set(k, []).get(k)).push(f); });
  const nextUse = (k, f) => { const u = uses.get(k); if (!u) return Infinity; let lo = 0, hi = u.length; while (lo < hi) { const m = (lo + hi) >> 1; if (u[m] < f) lo = m + 1; else hi = m; } return lo < u.length ? u[lo] : Infinity; };
  const where = new Map(); win.forEach((w, i) => w.forEach((k, s) => { if (k != null) where.set(k, [i, s]); }));
  const out = [];   // per frame: { sw: [[window, bank]], slot: Map key -> tile byte }
  for (let f = 0; f < frames.length; f++) {
    fresh.fill(false);
    const need = frames[f], miss = [...need].filter(k => !where.has(k));
    const sw = [];
    if (miss.length) {
      // the windows to renew: most free places first
      const free = win.map(w => w.map((k, s) => k == null || !need.has(k) ? s : -1).filter(s => s >= 0));
      const order = range(0, NW - 1).sort((a, b) => free[b].length - free[a].length);
      let room = 0; const pick = [];
      for (const w of order) { if (room >= miss.length) break; if (!free[w].length) continue; pick.push(w); room += free[w].length; }
      if (room < miss.length) throw new Error('BG: ' + need.size + ' tiles on the screen at frame ' + f + ' (' + (opt.name || '') + ')');
      // what comes: the missing now, then the keys first used soonest that are not resident (lookahead)
      const coming = miss.slice(); const seen = new Set(miss);
      for (let g = f + 1; g < frames.length && coming.length < room; g++) for (const k of frames[g]) if (!where.has(k) && !seen.has(k)) { seen.add(k); coming.push(k); }
      // places in the picked windows, the furthest-needed first
      const places = []; for (const w of pick) for (const s of free[w]) places.push([w, s, win[w][s] == null ? Infinity : nextUse(win[w][s], f)]);
      places.sort((a, b) => b[2] - a[2]);
      let j = 0;
      for (const k of coming) {
        if (j >= places.length) break;
        const [w, s, nu] = places[j];
        const ku = nextUse(k, f);
        if (j >= miss.length && !(ku < nu)) break;   // (a prefetch only displaces a tile needed later than it)
        j++;
        if (win[w][s] != null) where.delete(win[w][s]);
        win[w][s] = k; where.set(k, [w, s]);
        if (!fresh[w]) { fresh[w] = true; }
      }
      for (let w = 0; w < NW; w++) if (fresh[w]) { banks.push(win[w].slice()); cur[w] = banks.length - 1; sw.push([w, cur[w]]); }
    }
    out.push({ sw, slot: k => { const p = where.get(k); if (!p) throw new Error('not resident'); return p[0] * 64 + p[1]; } , snap: new Map([...need].map(k => [k, where.get(k)[0] * 64 + where.get(k)[1]])) });
  }
  return { out, banks, state: { win: win.map(w => w.slice()), banks, cur: cur.slice() } };
}

module.exports = { allocBG, frameCrush, CRUSH, frameYes, YES_END, simFrame, sheet, diffWrites, schedule, frameCount, PAL_CO, SPAL_CO, SS_CO, PIN_COUNT, sprSet, sprLines, bgFrames, bgCount, CO, cnt, PILE, TX, GY, CX, KX, KY, PRE, CR, preA, A, D, K, SC, G, ART, FCanvas, draw, gm, range, palset, cellKey, blockPals, blockOf, NESRGB, LRGB, BLK, W, H, NA, BLANK };
