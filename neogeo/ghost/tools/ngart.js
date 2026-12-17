// GHOST TRAIN (NEOGEO): every picture of the cartridge, converted from the browser version's own drawing (bitbox/games/
// ghost, run in headless Chromium by tools/page.js) — the stages' layers (tools/ngbg.js), the actors, the HUD.
//   node neogeo/ghost/tools/ngart.js [--themes midway,...]   -> data/gfx__bank.c (in the second P ROM), gfx.h (committed), build/c.bin, build/s.bin
// Palettes: 0-15 the fix layer (HUD), 16-127 the actors (all stages), 128-254 the stage's backdrop (loaded with the
// stage: TH_PAL), 255 the backdrop colour.
'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
const BG = require('./ngbg.js');
const AMB = require('./ngamb.js'), SCN = require('./ngsc.js');
const Q = require('./ngrgb.js');
const A = require('./ngact.js');
const OUT = path.join(__dirname, '../data'), BUILD = path.join(__dirname, '../build');
fs.mkdirSync(BUILD, { recursive: true });
const THEMES = ['midway', 'mirror', 'circus', 'tunnel', 'carousel', 'lake', 'storm', 'pier', 'stars', 'ferris', 'belfry', 'clock', 'grave', 'halls', 'attic', 'manor'];
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const ONLY = arg('--themes') ? arg('--themes').split(',') : null;
const BGPAL0 = 128, BGNPAL = 127, TXPAL0 = 16, NTXPAL = 16, ACTPAL0 = 32, ACTNPAL = 96;
// the colours text is drawn in (sprite text: palette TXPAL0 + its index here; ink in slot 1, its shadow in slot 2)
const TXC = '7mxCphls8n2qrj9B';

// ---------------- sprite frames ----------------
// a frame: its 16 px columns, each the run of tiles from its first drawn to its last (NgFrame/NgCol in gfx.h)
const frames = [], fnames = new Map();
function cropBox(f) {   // the drawn pixels' box (or null)
  let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.d[(y * f.w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function addFrame(G, f) {   // f: { name, w, h, ox, oy, d: RGBA } (or mode 'idx': d holds an index a pixel)
  if (fnames.has(f.name)) throw new Error('frame twice: ' + f.name);
  const idx = f.mode === 'idx', B = idx ? f.box : cropBox(f);
  const cols = [];
  if (B) for (let c = 0; c < Math.ceil(B.w / 16); c++) {
    const refs = [];
    for (let r = 0; r < Math.ceil(B.h / 16); r++) {
      if (idx) { const ix = new Array(256).fill(0); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const sx = B.x0 + c * 16 + x, sy = B.y0 + r * 16 + y; if (sx < f.w && sy < f.h) ix[y * 16 + x] = f.d[sy * f.w + sx]; } refs.push(Q.idxTile(ix)); continue; }
      const t = Buffer.alloc(1024); let any = false;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const sx = B.x0 + c * 16 + x, sy = B.y0 + r * 16 + y; if (sx >= B.x0 + B.w || sy >= B.y0 + B.h) continue;
        const o = (sy * f.w + sx) * 4; if (!f.d[o + 3]) continue;
        f.d.copy(t, (y * 16 + x) * 4, o, o + 4); any = true;
      }
      refs.push(any ? G.tile(t) : { t: 0, pal: 0, fl: 0 });
    }
    cols.push({ dx: c * 16, refs });
  }
  fnames.set(f.name, frames.length);
  frames.push({ name: f.name, idx, ox: f.ox + (B ? B.x0 : 0), oy: f.oy + (B ? B.y0 : 0), w: B ? B.w : 0, h: B ? B.h : 0, cols });
}
// text in the arcade font as an index picture: 1 the ink, 2 the shadow (+1, +1); centred on x = 0 (or a: 'l' left)
let FONT = null, SBIN = null, kcol = null, FIXPAL = null;
function textFrame(name, str, a) {
  str = String(str).toUpperCase(); const w = str.length * 8, h = 12, d = new Uint8Array(w * h);
  const put = (ox, oy, v) => { let x = ox; for (const ch of str) { const g = FONT[ch]; if (g) { const n = g.length / 7, t = n === 10 ? 0 : 2; for (let r = 0; r < n; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') { const xx = x + q, yy = oy + r + t; if (xx < w && yy < h && (v === 1 || !d[yy * w + xx])) d[yy * w + xx] = v; } } x += 8; } };
  put(0, 0, 1); put(1, 1, 2);
  const tw = str.length * 8 - 1, ox = a === 'l' ? 0 : -Math.round(tw / 2);
  addFrame(null, { name, w, h, ox, oy: -2, mode: 'idx', d, box: { x0: 0, y0: 0, w: tw + 1, h } });
}
// ---------------- the HUD on the fix layer ----------------
// Its pictures are drawn by the page with the browser version's own text and boxes (D.text, D.rect, D.spr), each
// element in each of its states into a 320×16 strip (the top bar: rows 0-15; the bottom bar: screen rows 208-223, the
// bar itself 212-223 as in the original's 228-239). Every 8×8 cell an element touches gets a map word for each
// combination of the states of the elements that touch it (src/hud.c: word = w0 + Σ state × stride). Numbers that
// change go straight in from the font, on the 8 px grid (a pixel or two off the original's places).
function hudPics() {
  const D = BB.D, ST = window.GhostStages, GT = window.__GT, out = {};
  const [c, g] = GT.canvas(320, 16);
  const el = (bar, name, n, fn) => { const pics = []; for (let k = 0; k < n; k++) { g.clearRect(0, 0, 320, 16); const o = D.use(g); fn(k); D.use(o); pics.push(window.__px(c)); } (out[bar] = out[bar] || []).push({ name, n, pics }); };
  const names = []; for (let i = 0; i < ST.count; i++) names.push(ST.DEFS[i].name);
  // the top bar
  el('top', 'oneup', 1, () => D.text('1UP', 8, 0, 'p'));
  el('top', 'lives', 6, k => { for (let i = 0; i < k; i++) D.spr('life', 36 + i * 9, 0); });
  const mid0 = ['HI-SCORE', 'BONUS STAGE']; for (let r = 1; r <= 9; r++) for (let s = 1; s <= ST.count; s++) mid0.push('STAGE ' + (r > 1 ? r + '-' : '') + s);
  el('top', 'mid0', mid0.length, k => D.text(mid0[k], 160, 0, k ? 'm' : 'x', { a: 'c' }));
  el('top', 'mid1', 2 + names.length, k => { if (k) D.text(k === 1 ? 'GHOST PARADE' : names[k - 2], 160, 8, '7', { a: 'c' }); });
  el('top', 'time', 2, k => { if (!k) D.text('TIME', 224, 0, 'l'); });
  el('top', 'ghosts', 1, () => D.text('GHOSTS', 312, 0, 'C', { a: 'r' }));
  // the tutorial's top bar
  el('tut', 'tutw', 1, () => D.text('TUTORIAL', 8, 4, 'm'));
  el('tut', 'lesson', ST.TUT.length, k => D.text((k + 1) + ' / ' + ST.TUT.length, 312, 4, '7', { a: 'r' }));
  el('tut', 'dots', ST.TUT.length * 2, k => { const i0 = k >> 1, ok = k & 1; for (let i = 0; i < ST.TUT.length; i++) D.rect(112 + i * 10, 6, 7, 4, i < i0 || (i === i0 && ok) ? 'm' : i === i0 ? '7' : '2'); });
  // the bottom bar (by = 4 here: the screen's 212)
  const by = 4;
  el('bot', 'bar', 1, () => { D.rect(0, by, 320, 12, '0'); D.rect(0, by, 320, 1, '2'); });
  el('bot', 'batw', 2, k => D.text('BATTERY', 4, by + 3, k ? 'p' : 'l'));
  el('bot', 'gauge', 61 * 3, k => { const w = k % 61, c = 'hmp'[(k / 61) | 0]; D.rect(64, by + 3, 62, 7, '1'); D.rect(65, by + 4, 60, 5, '2'); D.rect(65, by + 4, w, 5, c); D.rect(126, by + 5, 2, 3, '1'); for (let i = 0; i < 6; i++) D.rect(65 + i * 10 + 9, by + 4, 1, 5, '1'); });
  el('bot', 'ticket', 1, () => { D.spr('ticket', 140, by + 4); D.text('x', 152, by + 3, 's'); });
  el('bot', 'speedw', 1, () => D.text('SPEED', 206, by + 3, '8'));
  el('bot', 'speed', 5, k => { const n = k + 1; for (let i = 0; i < 5; i++) D.text('>', 250 + i * 7, by + 3, i < n ? (n >= 4 ? 'p' : 'x') : '2', { sh: false }); });
  el('bot', 'prog', 23, k => { D.rect(292, by + 6, 24, 1, '3'); D.rect(292 + k, by + 4, 3, 5, 'm'); });
  return { out, RGB: BB.RGB };
}
// the texts of the screens that the NEOGEO writes (tools/ngscr.js dyn): their tags
const SCR_TAGS = ['round', 'no', 'name', 'time', 'par', 'credit', 'score'];
for (const k of ['lbl', 'cnt', 'val']) for (let i = 0; i < 8; i++) SCR_TAGS.push(k + i);
SCR_TAGS.push('hiline', 'hsr', 'hsn', 'hss', 'best', 'mround', 'escore', 'eltr', 'start', 'coin');   // the front screens: the title's best scores, the BEST 10's rows
const POPS = ['', 'GOTCHA!', 'CHECK!', 'POWER!', 'ALL CAUGHT!', '1UP!', 'SPEED UP!', 'OK!', 'TRY AGAIN!', 'OUT OF POWER!', 'MR. MIDNIGHT!', 'KING CUCKOO!', 'THUNDERHEAD!', 'THE MANOR AWAKES!', 'BRAVO!', "TIME'S UP!", 'CLEAR SKIES!', 'THE MANOR FALLS!', 'CUCKOO!', 'LIGHT IT!', '← SLOW   FAST →', 'PAUSE'];   // (PAUSE: START in free play, src/game.c)

// a layer that may move: one picture per phase (and 8 of what the hardware steps through over it). Each column keeps
// the rows drawn in any phase; the rows where some phase differs from the first are its band, kept for every phase.
const layers = [];   // { name, cols: [{ r0, refs }], anim: { nph, step, bands: [{ col, b0, bn, refs (phase by phase) }] } }
function layA(g, name, L) {
  // NG8 (the 8 MB C ROM trial): a long clock (16 phases up, even) keeps every other picture at twice the step
  if (process.env.NG8) { const q = +(process.env.NG8_PH || 2), d = L.ims.length >= 32 && !(L.ims.length % q) && L.step * q < 256 ? q : L.ims.length >= 16 && !(L.ims.length & 1) && L.step * 2 < 256 ? 2 : 1;
    if (d > 1) L = Object.assign({}, L, { ims: L.ims.filter((_, k) => !(k % d)), step: L.step * d }); }   /* (NG8_PH=4: the long clocks, 32 phases up, keep one in four) */
  if (process.env.NG8_MAXPH) {   /* (and then every other picture until at most NG8_MAXPH: an odd clock keeps 0, 2, 4, ... at twice the step, one step longer) */
    const mx = +process.env.NG8_MAXPH; while (L.ims.length > mx && L.step * 2 < 256) L = Object.assign({}, L, { ims: L.ims.filter((_, k) => !(k & 1)), step: L.step * 2 }); }
  for (const im of [...L.ims, ...(L.rain || [])]) A.solidAlpha(im.d, im.w, im.h);   // (mist, glows: only what is nearly opaque stays)
  const W = L.ims[0].w, H = L.ims[0].h, nr = Math.ceil(H / 16), nc = Math.ceil(W / 16), P = L.ims.length;
  const tile = (im, c, r) => { const t = Buffer.alloc(1024); let any = false;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const sx = c * 16 + x, sy = r * 16 + y; if (sx >= W || sy >= H) continue; const o = (sy * W + sx) * 4; if (im.d[o + 3]) { im.d.copy(t, (y * 16 + x) * 4, o, o + 4); any = true; } }
    return any ? t : null; };
  const over = (a, b) => { if (!b) return a; const t = a ? Buffer.from(a) : Buffer.alloc(1024); for (let i = 0; i < 256; i++) if (b[i * 4 + 3]) b.copy(t, i * 4, i * 4, i * 4 + 4); return t; };
  const rain = L.rain ? L.rain : null;
  // a tile at phase k: the picture's, or the eight the hardware steps through (when the rain over it differs)
  const cell = (c, r, k) => { const t = tile(L.ims[k], c, r);
    if (!rain) return { key: t ? t.toString('base64') : '', t: t ? [t] : null };
    const e = rain.map(im => over(t, tile(im, c, r))), ks = e.map(x => x ? x.toString('base64') : '');
    if (ks.every(x => x === ks[0])) return { key: ks[0], t: e[0] ? [e[0]] : null };
    return { key: ks.join('|'), t: e.map(x => x || Buffer.alloc(1024)) }; };
  const ref = x => !x.t ? { t: 0, pal: 0, fl: 0 } : x.t.length === 1 ? g.tile(x.t[0]) : g.tile8(x.t);
  const cols = [], bands = [];
  for (let c = 0; c < nc; c++) {
    const cs = []; for (let k = 0; k < P; k++) { const row = []; for (let r = 0; r < nr; r++) row.push(cell(c, r, k)); cs.push(row); }
    let r0 = nr, r1 = -1, b0 = nr, b1 = -1;
    for (let r = 0; r < nr; r++) for (let k = 0; k < P; k++) { if (cs[k][r].t) { if (r < r0) r0 = r; if (r > r1) r1 = r; } if (cs[k][r].key !== cs[0][r].key) { if (r < b0) b0 = r; if (r > b1) b1 = r; } }
    if (r1 < 0) { cols.push({ r0: 0, refs: [] }); continue; }
    cols.push({ r0, refs: cs[0].slice(r0, r1 + 1).map(ref) });
    if (b1 >= 0) { const refs = []; for (let k = 0; k < P; k++) for (let r = b0; r <= b1; r++) refs.push(ref(cs[k][r])); bands.push({ col: c, b0: b0 - r0, bn: b1 - b0 + 1, refs }); }
  }
  layers.push({ name, cols, anim: bands.length ? { nph: P, step: L.step, bands } : null });
  if (bands.length) console.log('  ' + name + ':', bands.length, 'bands,', bands.reduce((a, b) => a + b.refs.length, 0), 'cells,', P, 'phases');
  return name;
}

(async () => {
  const { p, errs, close } = await open();
  await AMB.install(p);
  global.window = global;
  require(path.join(__dirname, '../../../bitbox/games/ghost/physics.js')); require(path.join(__dirname, '../../../bitbox/games/ghost/stages.js'));
  const ST = window.GhostStages;
  const ncourse = ST.count + ST.TUT.length + 1;
  const courseTheme = ci => ci < ST.count ? ST.DEFS[ci].theme : 'midway';
  let c = '/* generated by neogeo/ghost/tools/ngart.js from the browser version\'s art — do not edit */\n#include "md.h"\n#include "gfx.h"\n';
  let h = '/* generated by neogeo/ghost/tools/ngart.js — do not edit */\n#ifndef GFX_H\n#define GFX_H\n#include "md.h"\n';
  h += 'typedef struct { u8 r0, n; const u16 *e; } LCol;   /* a layer\'s 16 px column: n tiles from row r0, e = (tile, attr) × n */\n';
  h += 'typedef struct { u8 col, b0, bn, pad; const u16 *e; } LBand;   /* the rows of a column that change: from b0 (below the column\'s r0), bn tiles, e = (tile, attr) × bn for each phase */\n';
  h += 'typedef struct { const LBand *b; const u8 *ix; u8 nph, step; } LAnim;   /* a layer\'s clock: nph phases of step frames; ix: each column\'s band (255 none) */\n';
  h += 'typedef struct { const LCol *c; const LAnim *a; u16 nc; s16 ox, oy, omax; u8 pp, mid; } PieceArt;   /* the set pieces (tools/ngsc.js): a strip at pp/100 of the scroll, its x at camera 0 is -ox, its row 0 at oy; it stops at omax; mid: in front of the near strip */\n';
  h += 'typedef struct { const LCol *farsky, *mid, *moon; const u16 *pal; const LAnim *fa, *ma, *oa; const PieceArt *pc; u8 skyb, so; } ThemeArt;   /* skyb: the moon layer is the still sky, behind the farsky, its row 0 the sky row so (tools/ngbg.js) */\n';
  h += 'typedef struct { const LCol *c; u16 nc; s16 x0; } RailArt;\n';
  const ent = r => [r.t & 0xFFFF, Q.attr(r)];
  const themeRows = [], railRows = new Array(ncourse).fill(null);
  for (let ti = 0; ti < THEMES.length; ti++) {
    const th = THEMES[ti];
    if (ONLY && !ONLY.includes(th)) { themeRows.push(null); continue; }
    const t0 = Date.now();
    const g = Q.group(th, BGNPAL, BGPAL0), B = await BG.bake(p, th);
    const lay = (name, im) => { const cols = BG.columns(im, 0, im.w).map(col => ({ r0: col.r0, refs: col.rows.map(t => t ? g.tile(t) : { t: 0, pal: 0, fl: 0 }) })); layers.push({ name, cols }); return name; };
    themeRows[ti] = { skyb: B.skyb ? 1 : 0, so: B.so || 0, g, fs: layA(g, 'fs_' + th, B.farsky), mid: layA(g, 'mid_' + th, B.mid), moon: layA(g, 'moon_' + th, B.moon) };
    { const P = await SCN.bake(p, th); if (P) { themeRows[ti].pc = Object.assign({ name: layA(g, 'pc_' + th, P) }, P); delete themeRows[ti].pc.ims; } }
    for (let ci = 0; ci < ncourse; ci++) if (courseTheme(ci) === th) { const R = await BG.rails(p, ci, th); railRows[ci] = { name: lay('rl' + ci, R), x0: BG.X0 }; }
    console.log(th, 'baked in', Date.now() - t0, 'ms');
  }
  // ---- the actors ----
  FONT = await p.evaluate(() => BB.FONT);
  { const RGB = await p.evaluate(() => BB.RGB); kcol = l => Q.key(Q.c5(RGB[l][0]), Q.c5(RGB[l][1]), Q.c5(RGB[l][2])); }
  const GA = Q.group('actors', ACTNPAL, ACTPAL0);
  for (const w of ['cart', 'ghosts', 'world', 'shots', 'beam', 'boss', 'amb']) { const fr = await A.capture(p, w); for (const f of fr) addFrame(GA, f); console.log(w, fr.length, 'frames'); }
  // ---- the screens around the ride (tools/ngscr.js, tools/ngscrdat.js) ----
  const SD = require('./ngscrdat.js')(Q, A);
  { const t0 = Date.now(); for (const s of await require('./ngscr.js').capture(p, arg('--screens'))) SD.add(s.name, s.rec, s.oy, s.group); console.log('screens taken in', Date.now() - t0, 'ms'); }
  { // the texts the NEOGEO writes on them (src/scr.c): the tally's
    const W = [], LBL = ['TICKETS', 'GHOSTS', 'BATTERY', 'TIME BONUS', 'TIME OVER', 'GHOST BONUS', 'ALL TICKETS', 'NO MISS', 'PERFECT!'];
    for (const d of ST.DEFS) W.push([d.name, 'r']); W.push(['GHOST PARADE', 'r']);
    for (let i = 1; i <= ST.count; i++) W.push(['No.' + i, 'F']);
    W.push(['TIME', 'F'], ['PAR', 'F']);
    for (const l of LBL) W.push([l, 'f'], [l, 'E']); W.push(['GHOST BONUS', 'u', 'ul'], ['ALL TICKETS', 'u']);
    W.push(['★', 'n'], ['★', 'E']);
    W.push(['CREDIT', 'm.f'], ['SCORE', '7.1']);   // the continue's credits, the game over's score
    const list = SD.textList(W, ['F', 'q', 'A', 'm.f', '7.1']); SD.addTexts(list, await require('./ngscr.js').bake(p, list.map(it => [it.s, it.c, it.sh || '', it.ex, it.sc]))); }
  { // and on the front screens (their own palettes): the best scores, the title's line of them, the names
    const W = [['NORMAL', 'x.0'], ['ARCADE', 'x.0'], ['BEST', 'm.1'], ['ROUND', 'x.0'], ['SCORE', 'm.0'], ['SCORE', 'F']], AL = 'ABCDEFGHIJKLMNOPQRSTUVWYZ♥★';   // (X . - are in the pairs)
    for (const st of ['m.0', 'E.0', 'n.0', '6.0', '7.0']) for (const ch of AL) W.push([ch, st]);
    for (const st of ['m.0:2', '7.0:2']) for (const ch of AL + 'X.-') W.push([ch, st]);   // (the name entry's big letters)
    // the title's coins (src/svc.c, as BITBOX's core.js startTxt / coinTxt / rankTxt): PUSH START or INSERT COIN, FREE PLAY or
    // CREDIT nn, and the rank over them when the DIFFICULTY is not LEVEL-4
    W.push(['PUSH START', 'm.0'], ['INSERT COIN', 'm.0'], ['FREE PLAY', '9'], ['CREDIT', '9']);
    ['EASIEST', 'EASIER', 'EASY', 'NORMAL', 'HARD', 'HARDER', 'VERY HARD', 'HARDEST'].forEach((n, d) => { if (d !== 3) W.push(['RANK ' + (d + 1) + ' ' + n, '9']); });
    const list = SD.textList(W, ['x.0', 'm.0', 'E.0', 'n.0', '6.0', '7.0', 'm.1', 'F', '9']); SD.addTexts(list, await require('./ngscr.js').bake(p, list.map(it => [it.s, it.c, it.sh || '', it.ex, it.sc])), 'front'); }
  for (let n = 2; n <= 9; n++) textFrame('round_' + (n - 2), 'ROUND ' + n);
  // sprite text: the pops' words; digits two to a tile (a number is a run of pair tiles), the chain's ×n
  POPS.forEach((w, i) => { if (w) textFrame('popw_' + (i - 1), w); });
  for (let n = 2; n <= 12; n++) textFrame('chainx_' + (n - 2), 'x' + n);
  for (let n = 0; n < 100; n++) textFrame('dpair_' + n, String(n).padStart(2, '0'), 'l');
  for (let n = 0; n < 10; n++) textFrame('dsing_' + n, String(n), 'l');
  textFrame('excl', '!', 'l');
  // the BITBOX boot logo (tools/ngboot.js): its pictures as raw-index frames, its palettes in the stage's place
  let BOOT;
  { const RGBb = await p.evaluate(() => BB.RGB);
    BOOT = require('./ngboot.js')({ RGB: RGBb, pal0: BGPAL0, addIdx: (name, w, h, d) => { const n = frames.length; addFrame(null, { name, w, h, ox: 0, oy: 0, mode: 'idx', d, box: { x0: 0, y0: 0, w, h } }); return n; } }); }
  Q.solve();
  // ---- the HUD (fix layer, S ROM) ----
  const HUD = await p.evaluate(hudPics);
  const rgbKey = (r, g, b) => (r << 16) | (g << 8) | b, LET = new Map();
  // the fix palette 0: the HUD's colours (slot 0 see-through)
  const HUDC = ['0', '1', '2', '3', '7', 'p', 'm', 'x', 'l', 'C', '8', 's', 'h', 'n', 'q'], HUDC1 = ['0', '1', '2', '3', '7', 'p', 'm', 'x', 'D', 'd', 'A', 'G', 's', 'n', 'q'];   // (fix palettes 0 and 1: the life icon's colours in 1)
  const stiles = [new Array(64).fill(0)], skeys = new Map([['0'.repeat(64), 0]]);
  const stile = ix => { const k = ix.map(v => v.toString(16)).join(''); if (skeys.has(k)) return skeys.get(k); stiles.push(ix); skeys.set(k, stiles.length - 1); return stiles.length - 1; };
  for (const l of Object.keys(HUD.RGB).filter(l => l.length === 1).sort((a, b) => HUDC.indexOf(b) - HUDC.indexOf(a))) LET.set(rgbKey(...HUD.RGB[l]), l);
  const used = new Set(); let SP = HUDC; const slot = l => { used.add(l); const i = SP.indexOf(l); return i < 0 ? 1 : i + 1; };
  const cellWord = ls => { SP = ls.every(l => !l || HUDC.includes(l)) ? HUDC : HUDC1; const pi = SP === HUDC ? 0 : 1; const t = stile(ls.map(l => l ? slot(l) : 0)); return t ? (pi << 12) | t : 0; };
  const hudOut = {}; process.on('exit', () => console.log('HUD letters', [...used].join('')));
  for (const bar of Object.keys(HUD.out)) {
    const els = HUD.out[bar].map(e => ({ name: e.name, n: e.n, pics: e.pics.map(b => { const d = Buffer.from(b, 'base64'), px = new Array(320 * 16).fill(null); for (let i = 0; i < 320 * 16; i++) if (d[i * 4 + 3] > 127) { const l = LET.get(rgbKey(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); if (!l) throw new Error('HUD colour not in PAL'); px[i] = l; } return px; }) }));
    const cellEls = new Map();
    els.forEach((e, ei) => e.pics.forEach(px => { for (let i = 0; i < 320 * 16; i++) if (px[i]) { const ci = ((i / 320 / 8) | 0) * 40 + ((i % 320) >> 3); if (!cellEls.has(ci)) cellEls.set(ci, []); const l = cellEls.get(ci); if (!l.includes(ei)) l.push(ei); } }));
    const cells = [], words = [];
    for (const ci of [...cellEls.keys()].sort((a, b) => a - b)) {
      const el = cellEls.get(ci).sort((a, b) => a - b), cnt = el.map(ei => els[ei].n), tot = cnt.reduce((a, b) => a * b, 1), cx = ci % 40, cy = (ci / 40) | 0, w0 = words.length;
      if (el.length > 3) throw new Error('HUD cell with ' + el.length + ' elements');
      for (let k = 0; k < tot; k++) {
        let q = k; const st = cnt.map(n => { const v = q % n; q = Math.floor(q / n); return v; });
        const ls = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let l = null; el.forEach((ei, j) => { const v = els[ei].pics[st[j]][(cy * 8 + y) * 320 + cx * 8 + x]; if (v) l = v; }); ls.push(l); }
        words.push(cellWord(ls));
      }
      let sd = 1; cells.push({ ci, w0, el, strides: cnt.map(n => { const r = sd; sd *= n; return r; }) });
    }
    hudOut[bar] = { els, cells, words };
    console.log('HUD', bar, 'cells', cells.length, 'words', words.length);
  }
  // the font for the numbers: on the top bar (a cell: the glyph, its shadow, black round it), and on the bottom bar
  // (its text 3 px down the bar: an upper cell, the bar's edge and the glyph's top row, and a lower one)
  const FCH = '0123456789:/ ', glyphAt = (ch, oy) => { const ix = new Array(8 * 24).fill(0), gl = FONT[ch]; for (let i = 0; i < 8 * 24; i++) ix[i] = 0; return { ix, gl }; };
  const fontTop = [], fontBotU = [], fontBotL = [];
  for (const ch of FCH) {
    for (const [arr, ofs, bot] of [[fontTop, 0, 0], [fontBotU, 7, 1], [fontBotL, -1, 1]]) {
      const ix = []; const gl = FONT[ch];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const ry = arr === fontBotU ? y : y + 8;   // (the bottom pair: rows 208-215 / 216-223; the bar from row 4 of the upper)
        let v = bot ? (ry < 4 ? 0 : ry === 4 ? slot('2') : slot('0')) : slot('0');
        const gy = bot ? ry - 7 : y, on = (gx, gy2) => gl && gx >= 0 && gx < 7 && gy2 >= 0 && gy2 < 7 && gl[gy2 * 7 + gx] === '#';
        if (on(x - 1, gy - 1)) v = slot('0');
        if (on(x, gy)) v = slot('7');
        ix.push(v);
      }
      SP = HUDC; arr.push(stile(ix));
    }
  }
  // the dark of the dark stages (dark.c): 17 steps of black, but no see-through dither (こあ 2026-12-16「無理に半透明を
  // 入れなくて良い」): a cell is black only where no light reaches (step 13 up: the plain dark is 14), clear wherever a
  // light thins it, so that all the browser lets one make out (dimly) is seen here; the edge falls on the 8 px grid
  const darkT = [];
  for (let k = 0; k <= 16; k++) { const ix = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) ix.push(k >= 13 ? HUDC.indexOf('0') + 1 : 0); darkT.push(stile(ix)); }
  // the test mode's (src/svc.c): the font (7×7 on a cell of colour 1, ink 15; the palette sets the colours) and its tiles —
  // solid in each of the colours 1..15, the cross hatch's lines (each set of edges: bit 1 top, 2 left, 4 right, 8 bottom),
  // the hatch's dot, an empty lamp (a box), a lamp (as ぺったんたん！'s, neogeo/mochi/tools/ngart.js)
  { const FCH = [' '].concat(Object.keys(FONT)).slice(0, 64), SYM = { '♥': 1, '★': 2, '©': 3, '↑': 4, '↓': 5, '→': 6, '←': 7 }, idx = new Array(128).fill(0);
    FCH.forEach((ch, i) => { const code = SYM[ch] || ch.charCodeAt(0); if (code < 128) idx[code] = i; });
    const tf = FCH.map(ch => { const px = new Array(64).fill(1), g = FONT[ch]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') px[r * 8 + q] = 15; return stile(px); });
    const T = [];
    for (let k = 1; k < 16; k++) T.push(stile(new Array(64).fill(k)));
    for (let e = 0; e < 16; e++) { const px = new Array(64).fill(0); for (let i = 0; i < 8; i++) { if (e & 1) px[i] = 15; if (e & 2) px[i * 8] = 15; if (e & 4) px[i * 8 + 7] = 15; if (e & 8) px[56 + i] = 15; } T.push(stile(px)); }
    { const px = new Array(64).fill(0); px[0] = px[1] = px[8] = px[9] = 15; T.push(stile(px)); }
    { const px = new Array(64).fill(0); for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) if (y === 1 || y === 6 || x === 1 || x === 6) px[y * 8 + x] = 15; T.push(stile(px)); }
    { const px = new Array(64).fill(0); for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) px[y * 8 + x] = 15; T.push(stile(px)); }
    c += `const u16 TEST_FONT[${tf.length}] = {${tf}};\nconst u8 TEST_FIDX[128] = {${idx}};\nconst u16 TEST_FIX[${T.length}] = {${T}};\n`;
    h += `extern const u16 TEST_FONT[${tf.length}]; extern const u8 TEST_FIDX[128];   /* the test mode's letters (fix tiles; palette: 1 paper, 15 ink) */\n`;
    h += `extern const u16 TEST_FIX[${T.length}];   /* solid 1..15, the hatch's edges ×16, its dot, a box, a lamp */\n#define TF_SOLID(k) TEST_FIX[(k) - 1]\n#define TF_EDGE(e) TEST_FIX[15 + (e)]\n#define TF_DOT TEST_FIX[31]\n#define TF_BOX TEST_FIX[32]\n#define TF_LAMP TEST_FIX[33]\n`; }
  c += `const u16 FIX_DARK[17] = {${darkT}};\n`; h += 'extern const u16 FIX_DARK[17];   /* fix tiles (palette 0): black, 0..16 of 16 */\n';
  if (stiles.length > 4096) throw new Error('S ROM full');
  { const out = Buffer.alloc(128 * 1024); stiles.forEach((ix, t) => { const o = t * 32; for (let y = 0; y < 8; y++) [0x10, 0x18, 0x00, 0x08].forEach((f, pp) => { out[o + f + y] = ix[y * 8 + 2 * pp] | (ix[y * 8 + 2 * pp + 1] << 4); }); }); SBIN = out; }
  { const hc = [], hw = [];
    for (const bar of ['top', 'tut', 'bot']) { const H = hudOut[bar], base = hw.length;
      hw.push(...H.words);
      c += `static const HudCell hud_${bar}[${H.cells.length}] = {${H.cells.map(q => `{${((q.ci / 40) | 0) * 64 + q.ci % 40},${base + q.w0},{${[0, 1, 2].map(j => q.el[j] != null ? q.el[j] : 255)}},{${[0, 1, 2].map(j => q.strides[j] || 0)}}}`).join(',')}};\n`;
      h += H.els.map((e, i) => `#define HE_${bar.toUpperCase()}_${e.name.toUpperCase()} ${i}`).join('\n') + '\n';
      h += `#define HUD_${bar.toUpperCase()}_N ${H.cells.length}\n`; }
    c += `const u16 HUD_W[${hw.length}] = {${hw.join(',')}};\n`;
    c += `const HudCell *const HUD_BAR[3] = {hud_top, hud_tut, hud_bot};\n`;
    c += `const u16 FONT_TOP[${FCH.length}] = {${fontTop}};\nconst u16 FONT_BOTU[${FCH.length}] = {${fontBotU}};\nconst u16 FONT_BOTL[${FCH.length}] = {${fontBotL}};\n`;
    h += 'typedef struct { u16 ci, w0; u8 el[3]; u16 st[3]; } HudCell;   /* a fix cell (row << 6 | col) the HUD draws: word w0 + Σ state[el] × st */\n';
    h += 'extern const u16 HUD_W[]; extern const HudCell *const HUD_BAR[3];\nextern const u16 FONT_TOP[], FONT_BOTU[], FONT_BOTL[];   /* "0123456789:/ " */\n';
    h += `#define FIX_HUDPAL 0\n`;
    // fix palettes: 0 the HUD, 1 its icons, then the HUD's with the font's ink (slot 5) in another colour: 2 'm', 3 '8', 4 's'
    const fp = []; for (const P of [HUDC, HUDC1, HUDC.map(l => l === '7' ? 'm' : l), HUDC.map(l => l === '7' ? '8' : l), HUDC.map(l => l === '7' ? 's' : l)]) { fp.push(0); for (const l of P) fp.push(Q.ngWord(kcol(l))); }
    FIXPAL = fp; h += '#define FIXP_M 2\n#define FIXP_8 3\n#define FIXP_S 4\n';
  }
  // the layers' entries
  const ents = [], entAt = new Map();
  for (const L of layers) {
    const cols = L.cols.map(col => {
      if (!col.refs.length) return `{0,0,0}`;
      const e = col.refs.flatMap(ent), k = e.join(','); let o = entAt.get(k);
      if (o == null) { o = ents.length; ents.push(...e); entAt.set(k, o); }
      return `{${col.r0},${col.refs.length},LE+${o}}`;
    });
    c += `static const LCol ${L.name}[${cols.length}] = {${cols.join(',')}};\n`;
    if (L.anim) { const A = L.anim, ix = new Array(L.cols.length).fill(255);
      const bs = A.bands.map((b, i) => { ix[b.col] = i; const e = b.refs.flatMap(ent), k = e.join(','); let o = entAt.get(k); if (o == null) { o = ents.length; ents.push(...e); entAt.set(k, o); } return `{${b.col},${b.b0},${b.bn},0,LE+${o}}`; });
      c += `static const LBand ${L.name}_b[${bs.length}] = {${bs.join(',')}};\nstatic const u8 ${L.name}_i[${ix.length}] = {${ix.join(',')}};\n`;
      c += `static const LAnim ${L.name}_a = {${L.name}_b,${L.name}_i,${A.nph},${A.step}};\n`; }
  }
  c = c.replace('#include "gfx.h"\n', `#include "gfx.h"\nstatic const u16 LE[${Math.max(1, ents.length)}];\n`);
  c += `static const u16 LE[${Math.max(1, ents.length)}] = {${ents.join(',') || 0}};\n`;
  // the backdrop palettes, one block per theme
  themeRows.forEach((r, ti) => { if (!r) return; const w = []; for (let i = 0; i < BGNPAL; i++) { const P = r.g.pals[i] || []; w.push(0); for (let k = 0; k < 15; k++) w.push(P[k] != null ? Q.ngWord(P[k]) : 0); } c += `static const u16 pal_${THEMES[ti]}[${w.length}] = {${w.join(',')}};\n`; });
  const anOf = n => { const L = layers.find(l => l.name === n); return L && L.anim ? '&' + n + '_a' : '0'; };
  themeRows.forEach(r => { if (r && r.pc) { const P = r.pc; c += `static const PieceArt ${P.name}_p = {${P.name},${anOf(P.name)},${layers.find(l => l.name === P.name).cols.length},${P.ox},${P.oy},${P.pomax},${P.pp},${P.mid}};\n`; } });
  c += `const ThemeArt TH_ART[${THEMES.length}] = {${themeRows.map((r, ti) => r ? `{fs_${THEMES[ti]},mid_${THEMES[ti]},moon_${THEMES[ti]},pal_${THEMES[ti]},${anOf('fs_' + THEMES[ti])},${anOf('mid_' + THEMES[ti])},${anOf('moon_' + THEMES[ti])},${r.pc ? '&' + r.pc.name + '_p' : '0'},${r.skyb},${r.so}}` : '{0,0,0,0,0,0,0,0,0,0}').join(',')}};\n`;
  c += `const RailArt RAIL_ART[${ncourse}] = {${railRows.map(r => r ? `{${r.name},${layers.find(l => l.name === r.name).cols.length},${r.x0}}` : '{0,0,0}').join(',')}};\n`;
  h += `extern const ThemeArt TH_ART[]; extern const RailArt RAIL_ART[];\n#define BG_PAL0 ${BGPAL0}\n#define BG_NPAL ${BGNPAL}\n`;
  // the global palettes (actors, fix): none yet beyond black
  const pw = Q.palWords(); pw[255 * 16 + 15] = 0;
  // the text palettes: ink, then black for the shadow
  const RGB = await p.evaluate(() => BB.RGB), kc = l => Q.key(Q.c5(RGB[l][0]), Q.c5(RGB[l][1]), Q.c5(RGB[l][2]));
  for (let i = 0; i < TXC.length; i++) { pw[(TXPAL0 + i) * 16 + 1] = Q.ngWord(kc(TXC[i])); pw[(TXPAL0 + i) * 16 + 2] = Q.ngWord(kc('0')); }
  // the fireworks' colours in the same palettes' slots 3-5 (src/amb.c: FWPAL0 + j): its colour, the second, white
  for (let j = 0; j < 7; j++) { pw[(TXPAL0 + j) * 16 + 3] = Q.ngWord(kc('pmxlCwt'[j])); pw[(TXPAL0 + j) * 16 + 4] = Q.ngWord(kc('qnzmhvs'[j])); pw[(TXPAL0 + j) * 16 + 5] = Q.ngWord(kc('7')); }
  for (let i = BGPAL0 * 16; i < 255 * 16; i++) pw[i] = 0;
  FIXPAL.forEach((w, i) => { pw[i] = w; });   // (the stage's palettes are loaded with it)
  c += `const u16 NG_PAL[4096] = {${pw.join(',')}};\n`; h += 'extern const u16 NG_PAL[4096];\n';
  h += `#define DIM_KR ${Q.c5(RGB['1'][0])}\n#define DIM_KG ${Q.c5(RGB['1'][1])}\n#define DIM_KB ${Q.c5(RGB['1'][2])}   /* the colour the screens dim toward ('1', 5 bits each) */\n`;
  // frames
  h += 'typedef struct { s16 dx, dy; u16 n; const u16 *e; } NgCol;   /* a 16 px column: n tiles, e = (tile, attr) × n */\n';
  h += 'typedef struct { u16 c0; u8 nc; u8 idx; s16 ox, oy; u16 w, h; } NgFrame;   /* idx: raw-index tiles (text), take a palette when drawn */\n';
  { const fe = [], fc = [], ff = [], at = new Map();
    for (const f of frames) {
      const c0 = fc.length;
      for (const col of f.cols) {
        let a = 0, b = col.refs.length; while (a < b && !col.refs[a].t) a++; while (b > a && !col.refs[b - 1].t) b--; if (a === b) continue;
        const e = col.refs.slice(a, b).flatMap(ent), k = e.join(','); let o = at.get(k);
        if (o == null) { o = fe.length; fe.push(...e); at.set(k, o); }
        fc.push(`{${col.dx},${a * 16},${b - a},NG_ENT+${o}}`);
      }
      ff.push(`{${c0},${fc.length - c0},${f.idx ? 1 : 0},${f.ox},${f.oy},${f.w},${f.h}}`);
    }
    c += `const u16 NG_ENT[${Math.max(1, fe.length)}] = {${fe.join(',') || 0}};\n`;
    c += `const NgCol NG_COL[${Math.max(1, fc.length)}] = {${fc.join(',') || '{0,0,0,NG_ENT}'}};\n`;
    c += `const NgFrame NG_FRAME[${Math.max(1, ff.length)}] = {${ff.join(',') || '{0}'}};\n`;
    h += 'extern const u16 NG_ENT[]; extern const NgCol NG_COL[]; extern const NgFrame NG_FRAME[];\n';
    // the first frame of each run (name_0, name_1 …) and the others by name
    const seen = new Set();
    frames.forEach((f, i) => { const m = f.name.match(/^(.*?)_?(\d+)$/); const base = m ? m[1] : f.name;
      if (m && !seen.has(base) && +m[2] === 0) { seen.add(base); h += `#define F_${base.toUpperCase()} ${i}\n`; }
      if (!m) h += `#define F_${f.name.toUpperCase()} ${i}\n`; });
    ['cart', 'ghosts'].length; h += `#define N_FRAMES ${frames.length}\n#define TXPAL0 ${TXPAL0}\n#define ACTPAL0 ${ACTPAL0}\n`;
    h += `#define TXC "${TXC}"\n#define DOTC "7mxCphls8n9BFtqwyz"\n`;
  }
  { const SC = SD.emit((scr, tag) => { const i = SCR_TAGS.indexOf(tag); if (i < 0) throw new Error('screen text ' + tag); return i; });
    fs.writeFileSync(path.join(OUT, 'scrdat.c'), '/* generated by neogeo/ghost/tools/ngart.js (tools/ngscrdat.js): the screens around the ride — do not edit */\n#include "md.h"\n#include "gfx.h"\n' + SC.c);
    fs.mkdirSync(path.join(OUT, 'bank1'), { recursive: true });
    fs.writeFileSync(path.join(OUT, 'bank1', 'scrfront.c'), '/* generated by neogeo/ghost/tools/ngart.js (tools/ngscrdat.js): the front screens (title, select, story, map, entry, THE END), in P ROM bank 1 — do not edit */\n#include "md.h"\n#include "gfx.h"\n' + SC.cb); h += SC.h; h += SCR_TAGS.map((t, i) => `#define SCT_${t.toUpperCase()} ${i}\n`).join(''); }
  c += BOOT.c; h += BOOT.h;
  c += 'const u8 FONT_IDX[128] = {0};\nconst u16 GL_G1S[1] = {0}, GL_G1[1] = {0}, GL_G2S[1] = {0};\n';
  h += 'extern const u8 FONT_IDX[128];\nextern const u16 GL_G1S[], GL_G1[], GL_G2S[];\n';
  h += '#endif\n';
  fs.writeFileSync(path.join(OUT, 'gfx__bank.c'), c); fs.writeFileSync(path.join(OUT, 'gfx.h'), h);
  if (process.env.NG8) { const L = Q.NEAR_LOG, m = L.filter(x => x >= 0); fs.writeFileSync(path.join(BUILD, 'near.json'), JSON.stringify(L)); console.log('NG8: near tiles taken', m.length, 'of', L.length, 'tried');
    const by = new Map(); for (const T of Q.tiles) if (T.pal != null) { const G = Q.groups.find(G => T.pal >= G.pal0 && T.pal < G.pal0 + G.npal); const n = G ? G.name : '?'; by.set(n, (by.get(n) || 0) + 1); }
    console.log('NG8 tiles by group:', [...by].sort((a, b) => b[1] - a[1]).map(([n, c]) => n + ' ' + c).join(', ')); }
  const cbin = Q.encodeC(); fs.writeFileSync(path.join(BUILD, 'c.bin'), cbin);
  fs.writeFileSync(path.join(BUILD, 's.bin'), SBIN);
  console.log('C ROM', (cbin.length >> 10) + ' KB,', Q.tiles.length, 'tiles; gfx.c', (c.length >> 10) + ' KB', errs.length ? errs : '');
  await close();
})().catch(e => { console.error(e); process.exit(1); });
