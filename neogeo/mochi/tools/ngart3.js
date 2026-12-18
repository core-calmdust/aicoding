// PETTANTAN! (NEOGEO): the screens around the play, drawn ahead of time by the browser version's own code
// (bitbox/games/mochi/game.js drawStory, drawIntro, drawAttract, drawSelect, drawEntry, drawTutCap, run against the fake
// canvas of megadrive/mochi/tools/mdart.js) and cut into pieces the 68000 moves about as sprites:
//   - story scenes: the backdrop as one picture of 20 sprites (NG_PIC), its looks (stars, Kurobane's wings, the bite,
//     the paw) as changed tiles; the king, the contract, the paw, the torn halves as frames
//   - lines of text that type out ("reveals"): the whole line as a frame, and for each number of characters shown the
//     columns that are already whole plus a small frame of the column(s) being written
//   - the stage card (drawIntro): the screen's dither, the paper at each width it unrolls through, the rollers, the
//     lettering one letter at a time (each drops in on its own), the king, the seal, the ribbon, the king's word
//   - the title, cast, best 10, mode select, name entry, THE END; the tutorial's boxes
// The browser's screen is 240 lines: the menus sit 8 px higher here (as on the Mega Drive), the story 14, the play
// screen's banners 16 (its playfield starts under the 16-line HUD).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const { FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
module.exports = function (X) {
  const { N, D, A, G, img, fromCanvas, scale, spr } = X;
  const ROOT = path.join(__dirname, '../../..');
  const C = { c: '', h: '' };
  const JA = A.consts.JA, OPENING = A.consts.OPENING, ENDING = A.consts.ENDING, ENDS = A.consts.ENDS, QUOTES = A.consts.QUOTES;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'bitbox/js/stagecard.js'), 'utf8'), A.sb, { filename: 'stagecard.js' });
  const K = A.sb.BBCard;
  const game = (lang, S) => { const g = Object.create(G); g.lang = lang; g.S = S || {}; g.tutKeys = () => ({ J: 'A', F: 'B' }); g.tutStr = k => A.tutEn[k]; return g; };
  // draw with the browser's primitives into a 320×240 canvas; the picture comes back moved up by dy
  const draw = (dy, fn, w, h) => { const cv = new FCanvas(w || 320, h || 240), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); }
    const o = img(320, 224); for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) o.px[y][x] = cv.get(x, y - dy); return o; };
  const frame = (name, im, ox, oy) => N.addFrame(name, im, ox || 0, oy || 0);
  const scr = (name, dy, fn) => frame(name, draw(dy, fn));
  const def = (k, v) => { C.h += `#define ${k} ${v}\n`; };
  /* ---------------- READY!: the King's scroll unrolling, its letters dropping in, the GO seal (game.js drawReady), one frame
     for each of its 71 frames (F_READY0 + t; the paper's tiles are shared between them) ---------------- */
  for (let t = 0; t <= 70; t++) scr('ready' + t, -16, () => game('en').drawReady(t));
  const fidName = n => 'F_' + n.replace(/@/g, '_R').replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();

  /* ---------------- reveals: a line of text that types out ---------------- */
  const reveals = [];
  // render(sub) draws the first characters; the frames hold the line where render puts it (x0 subtracted: the C code
  // draws a reveal at its x). Returns the reveal's index.
  function reveal(name, str, dy, render, x0) {
    x0 = x0 || 0;
    const chars = [...str], pic = s => { const im = draw(dy, () => render(s)); if (!x0) return im; const o = img(320, 224); for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) o.px[y][x] = x + x0 < 320 && x + x0 >= 0 ? im.px[y][x + x0] : null; return o; };
    const full = pic(str), F = frame('rv_' + name, full), fc = N.frames[F].cols, steps = [];
    const colEq = (a, b, cx) => { for (let y = 0; y < 224; y++) for (let x = cx; x < cx + 16; x++) if ((a.px[y][x] || null) !== (b.px[y][x] || null)) return false; return true; };
    const colEmpty = (a, cx) => { for (let y = 0; y < 224; y++) for (let x = cx; x < cx + 16; x++) if (a.px[y][x] != null) return false; return true; };
    for (let k = 1; k < chars.length; k++) {
      const p = pic(chars.slice(0, k).join(''));
      let n = 0; while (n < fc.length && colEq(p, full, fc[n].dx)) n++;
      const tail = img(320, 224); let any = false;
      for (let cx = 0; cx < 320; cx += 16) { if (colEmpty(p, cx) || colEq(p, full, cx)) continue; any = true; for (let y = 0; y < 224; y++) for (let x = cx; x < cx + 16; x++) tail.px[y][x] = p.px[y][x]; }
      steps.push([n, any ? frame('rv_' + name + '_' + k, tail) : 0xFFFF]);
    }
    reveals.push({ name, F, n: chars.length, steps });
    return reveals.length - 1;
  }

  /* ---------------- the story ---------------- */
  const SCENES = [['opening', 0], ['opening', 1], ['opening', 2], ['opening', 3], ['ending', 0], ['eserve', 0], ['etear', 0]];
  const SPRITES = new Set(['king0', 'king1', 'contract', 'paw']), EXTRA = { 5: 'py_stand', 6: 'py_cheer' };
  const SDY = -14, CUT = 170;
  const ev = () => 0;   // (story.c st_look: the opening's scenes play from tools/ngopen.js)
  const pics = [];   // full-screen pictures (bg layer): ents
  const picOf = im => { const ents = []; for (let r = 0; r < 14; r++) for (let c = 0; c < 20; c++) { const px = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px.push(im.px[r * 16 + y][c * 16 + x]); ents.push(N.ctile(px)); } return ents; };
  const ent = e => [e.t & 0xFFFF, ((e.pal & 255) << 8) | (((e.t >> 16) & 15) << 4) | (e.fl || 0)];
  const scenes = [];
  // The opening's four panels move on every frame (game.js openArt, #6232/#6276): recorded frame by frame in tools/ngopen.js
  const OP = require('./ngopen.js')({ N, D, A, G, K, img, game, pics, picOf, ent });
  SCENES.forEach(([mode, sp], sc) => {
    if (mode === 'opening') { scenes.push({ pic: OP.pic[sc], idx: new Array(28).fill(0xFFFF), diffs: [0] }); return; }
    const back = t => draw(SDY, () => { const g = game('en', { mode, sp, t, shake: 0, ec: 0, frame: 0 }), s0 = D.spr;
      D.spr = function (name, ...r) { if (SPRITES.has(name) || EXTRA[sc] === name) return; return s0.call(D, name, ...r); };
      try { G.drawStory.call(g); } finally { D.spr = s0; } });
    const looks = new Map();
    for (let t = 0; t < 16 * 14 * 2 + 140; t++) { const key = ev(sc, t) * 14 + ((t >> 4) % 14); if (!looks.has(key)) looks.set(key, t); }
    const keys = [...looks.keys()].sort((a, b) => a - b);
    const lookEnts = keys.map(k => { const im = back(looks.get(k)); for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) { if (y - SDY >= CUT || im.px[y][x] === '0') im.px[y][x] = null; } return picOf(im); });
    const base = lookEnts[0], idx = new Array(28).fill(0xFFFF), diffs = [];
    keys.forEach((k, i) => { const d = []; lookEnts[i].forEach((e, t) => { if (e.t !== base[t].t || e.pal !== base[t].pal || (e.fl || 0) !== (base[t].fl || 0)) d.push(t, ...ent(e)); }); idx[k] = diffs.length; diffs.push(d.length / 3, ...d); });
    pics.push(base); scenes.push({ pic: pics.length - 1, idx, diffs });
  });
  // the sprites of the scenes
  const sprImg = n => spr(n);
  const tinted = (s, k) => { const o = scale(s, k); o.px = o.px.map(r => r.map(l => l == null || l === '0' || l === '1' ? l : 'r')); return o; };
  frame('st_k3_0', scale(sprImg('king0'), 3)); frame('st_k3_1', scale(sprImg('king1'), 3));
  frame('st_k2_0', scale(sprImg('king0'), 2)); frame('st_k2_1', scale(sprImg('king1'), 2));
  const CON = scale(sprImg('contract'), 2);   // (the torn halves' source; the opening's contract is tools/ngopen.js's)
  frame('st_pyr', tinted(sprImg('py_stand'), 3)); frame('st_pyc', scale(sprImg('py_cheer'), 2));
  function half(side, k) {   // tools/story.js of the Mega Drive: the contract torn in two, each half turned about its foot
    const cx = side < 0 ? 124 : 172, a = side * k * 0.35, c = Math.cos(a), s = Math.sin(a), ox = cx + 24, oy = 106;
    const pts = [[cx, 70], [cx + 48, 70], [cx, 142], [cx + 48, 142]].map(([x, y]) => [ox + c * (x - ox) - s * (y - oy), oy + s * (x - ox) + c * (y - oy)]);
    const x0 = Math.floor(Math.min(...pts.map(p => p[0]))), y0 = Math.floor(Math.min(...pts.map(p => p[1])));
    const w = Math.ceil(Math.max(...pts.map(p => p[0]))) - x0, h = Math.ceil(Math.max(...pts.map(p => p[1]))) - y0;
    const im = img(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x0 + x + 0.5 - ox, dy = y0 + y + 0.5 - oy, u = ox + c * dx + s * dy, v = oy - s * dx + c * dy;
      if (u < cx || u >= cx + 48) continue;
      const ux = Math.floor(u - 124), vy = Math.floor(v - 70); if (ux >= 0 && vy >= 0 && ux < CON.w && vy < CON.h) im.px[y][x] = CON.px[vy][ux];
    }
    return { im, x: x0, y: y0 };
  }
  const NH = 10; for (let j = 0; j <= NH; j++) for (const side of [-1, 1]) { const h = half(side, j / NH); frame('st_h' + (side < 0 ? 'l' : 'r') + j, h.im, h.x, h.y); }
  def('ST_NH', NH);
  // the text box, its lines, the choice, BAD END
  scr('st_box5', SDY, () => { D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, '5'); });
  scr('st_boxq', SDY, () => { D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, 'q'); });
  scr('st_skip', SDY, () => D.text('START = SKIP', 312, 229, '9', { a: 'r', sh: false }));
  scr('st_chbox', SDY, () => { D.rect(60, 138, 200, 26, '0'); D.frame(60, 138, 200, 26, 'm'); });
  for (const lang of ['en', 'ja']) for (let i = 0; i < 2; i++) for (const on of [0, 1]) scr(`st_ch_${lang}${i}${on}`, SDY, () => {
    const g = game(lang), w = lang === 'ja' ? [JA.serveW, JA.tearW][i] : ['SERVE', 'TEAR IT UP'][i], x = [110, 210][i];
    if (lang === 'ja') g.jtext(w, x, 143, on ? 'm' : '8', { a: 'c' }); else D.text(w, x, 147, on ? 'm' : '8', { a: 'c' }); });
  def('ST_CH_EN_W0', D.tw('SERVE')); def('ST_CH_EN_W1', D.tw('TEAR IT UP')); def('ST_CH_JA_W0', game('ja').jw(JA.serveW)); def('ST_CH_JA_W1', game('ja').jw(JA.tearW));
  scr('st_badend', SDY, () => game('en').banner('BAD END', 'q', -60));
  // (lines 7, 8: round 2, the throne's and the tear's: game.js ENDING2 / TEAR2; 9, 10: round 3 on, ENDING3 / TEAR3; story.c rv_scene)
  const storyLines = (sc, lang) => { const pn = sc === 7 ? A.consts.ENDING2 : sc === 8 ? A.consts.TEAR2 : sc === 9 ? A.consts.ENDING3 : sc === 10 ? A.consts.TEAR3 : (([mode, sp]) => mode === 'opening' ? OPENING[sp] : mode === 'ending' ? ENDING : ENDS[mode === 'eserve' ? 'serve' : 'tear'])(SCENES[sc]); return lang === 'ja' ? JA[pn.jt || pn.sc] : pn.l; };
  const storyRv = [];
  for (let sc = 0; sc < 11; sc++) for (const lang of ['en', 'ja']) { const lines = storyLines(sc, lang);
    lines.forEach((ln, i) => { const c = i === 0 && /[:：]/.test(ln) ? 'p' : '7', g = game(lang);
      storyRv.push(reveal(`st${sc}_${lang}${i}`, ln, SDY, s => { if (lang === 'ja') g.jtext(s, 18, 173 + i * 18, c); else D.text(s, 18, 178 + i * 14, c); })); }); }
  // the most columns a scene's three lines take while they type (story.c pads to it: the box behind keeps its sprites)
  { let mx = 0; for (let k = 0; k < storyRv.length; k += 3) { let n = 0; for (let i = 0; i < 3; i++) { const R = reveals[storyRv[k + i]], fc = N.frames[R.F].cols.length;
      n += Math.max(fc, ...R.steps.map(([w, tf]) => w + (tf === 0xFFFF ? 0 : N.frames[tf].cols.length))); } mx = Math.max(mx, n); }
    def('ST_LINE_COLS', mx); }
  C.c += OP.c; C.h += OP.h;
  C.c += `const NgScene NG_SCENE[7] = {${scenes.map((s, i) => `{${s.pic},{${s.idx.join(',')}},st_diff${i}}`).join(',')}};\n`;
  C.pre = OP.pre + scenes.map((s, i) => `static const u16 st_diff${i}[${s.diffs.length}] = {${s.diffs.join(',')}};\n`).join('');
  C.h += 'typedef struct { u8 pic; u16 idx[28]; const u16 *diff; } NgScene;   /* diff: n, then (tile, word, word) × n */\nextern const NgScene NG_SCENE[7];\n';
  C.c += `const u16 ST_RV[66] = {${storyRv.join(',')}};   /* scene*6 + ja*3 + line (scenes 7, 8: the throne and the tear in round 2; 9, 10: from round 3) */\n`; C.h += 'extern const u16 ST_RV[66];\n';

  /* ---------------- the stage card ---------------- */
  // the notice's paper: y0..y1 (game.js drawIntro, 12-13: taller, for the debtors' row)
  const range18 = f => Array.from({ length: 18 }, (_, t) => f(t)).flat();
  // (on the NEOGEO 14 lower than the arcade's 44: the HUD lies over the play's top 16 lines, and Kurobane sits above y0)
  const CD_Y0 = 58, CD_Y1 = { en: 196, ja: 212 };
  const CY = -16;   // the card is drawn in screen space (game.js drawIntro); the playfield starts 16 lines down
  // the dither over the screen, a 16 px column at a time (all columns are alike): whole, or with the band the paper
  // covers left out (columns inside the unrolled paper), so the lines of the card hold fewer sprites
  for (let lv = 1; lv <= 9; lv++) { frame('cd_dim' + lv, draw(CY, () => K.dim(16, 240, '1', lv, 16, 240), 16, 240));
    for (const lang of ['en', 'ja']) { const y0 = CD_Y0, y1 = CD_Y1[lang]; frame(`cd_dimcut${lv}_${lang}`, draw(CY, () => { K.dim(16, 240, '1', lv, 16, y0 + 4); K.dim(16, 240, '1', lv, y1 - 4, 240); }, 16, 240)); } }
  const HW = [], hwSeen = new Map();
  for (let t = 0; t <= 150; t++) { const open = K.out(K.k(t, 18, 38)) * (1 - K.inn(K.k(t, 132, 150))); HW.push(Math.round(148 * open)); }
  const strip = game('en').cardStrip();
  const paperF = { en: {}, ja: {} };
  for (const lang of ['en', 'ja']) {
    const y0 = CD_Y0, y1 = CD_Y1[lang];
    for (const hw of new Set(HW)) for (let st = 0; st < 5; st++) { if (hw < 2) continue;
      if (st > 0) { (paperF[lang][st] = paperF[lang][st] || {})[hw] = paperF[lang][0][hw]; continue; }   // (the fibres alike on every stage: C ROM)
      (paperF[lang][st] = paperF[lang][st] || {})[hw] = scr(`cd_paper_${lang}${st}_${hw}`, CY, g => {
        const x0 = 160 - hw; D.rect(x0, y0 + 4, hw * 2, y1 - y0 - 8, 'D');
        g.save(); g.beginPath(); g.rect(x0, y0, hw * 2, y1 - y0); g.clip();
        D.rect(x0, y0 + 4, hw * 2, 1, 'E'); D.rect(x0, y1 - 5, hw * 2, 1, 'E');
        g.drawImage(strip, 0, y0 + 2, 320, 10); g.drawImage(strip, 0, y1 - 12, 320, 10);
        D.rect(0, y0 + 13, 320, 1, 'q'); D.rect(0, y0 + 15, 320, 1, 'q'); D.rect(0, y1 - 14, 320, 1, 'q'); D.rect(0, y1 - 16, 320, 1, 'q');
        for (let x = 0; x < 320; x += 23) { D.px(x, y0 + 30 + (x * 7) % 80, 'E'); D.px(x + 9, y0 + 24 + (x * 13) % 90, 'E'); }   // fibres in the washi
        g.restore(); }); }
    // a roller with its caps, drawn at x 1 (the C code puts it at x0 - 5)
    scr('cd_roller_' + lang, CY, () => { const rx = 1; D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
      D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
      D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n'); });
  }
  C.c += `const u8 CD_HW[151] = {${HW.join(',')}};\n`; C.h += 'extern const u8 CD_HW[151];\n';
  const hws = [...new Set(HW)].filter(h => h >= 2).sort((a, b) => a - b);
  C.c += `const u16 CD_PAPER[2][5][149] = {${['en', 'ja'].map(l => '{' + [0, 1, 2, 3, 4].map(st => '{' + Array.from({ length: 149 }, (_, h) => paperF[l][st][h] != null ? paperF[l][st][h] : 0xFFFF).join(',') + '}').join(',') + '}').join(',')}};\n`;
  C.h += 'extern const u16 CD_PAPER[2][5][149];   /* [ja][stage][hw]: the paper (with its fibres) unrolled to half-width hw */\n';
  def('CD_BAND_TOP', CD_Y0 + 4 - 16); def('CD_BAND_BOT_EN', CD_Y1.en - 4 - 16); def('CD_BAND_BOT_JA', CD_Y1.ja - 4 - 16); def('CD_Y0', CD_Y0);
  // the lettering: each letter drops in on its own (K.big with fx)
  // (set as the arcade's: kern, the word centred as STAGE 2 so S T A G E stay put; CD_LX: each stage's letters' x)
  const sty = { s: 3, kern: 9, kernSp: 18, ref: 'STAGE 2', fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2 }, pad = K.pad(sty);
  for (const ch of 'STAGE12345') { const cv = K.glyph(ch, sty); const im = img(cv.width, cv.height); for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) im.px[y][x] = cv.get(x, y); frame('cd_g_' + ch, im, -pad, -pad); }
  { const lx = [0, 1, 2, 3, 4].map(st => { const str = 'STAGE ' + (st + 1), xs = K.kx(str, sty), x0 = Math.round(160 - K.w(str, sty) / 2) - xs.l;   // (as K.big lays it out with a: 'c')
      return [0, 1, 2, 3, 4, 6].map(i => x0 + xs[i]); });
    C.c += `const s16 CD_LX[5][6] = {${lx.map(r => '{' + r.join(',') + '}').join(',')}};\n`; C.h += 'extern const s16 CD_LX[5][6];   /* [stage]: S T A G E and the number, the letters\' x */\n'; }
  C.c += `const s8 CD_DROP[15] = {${Array.from({ length: 15 }, (_, j) => Math.round(-(1 - K.bounce(j / 14)) * 18)).join(',')}};\n`; C.h += 'extern const s8 CD_DROP[15];\n';
  // the seal (by is the lettering's top: frames drawn for by = 0), the ribbon, the king's word, his signature
  const BY = 100, CB = 30 - BY;   // frames of things placed from the lettering's top (by): drawn by the C code at y = by - 30
  frame('cd_king0', spr('king0')); frame('cd_king1', spr('king1'));
  C.c += `const u8 CD_DIM[151] = {${Array.from({ length: 151 }, (_, t) => Math.round(9 * K.k(t, 0, 12) * (1 - K.k(t, 134, 150)))).join(',')}};\n`; C.h += 'extern const u8 CD_DIM[151];\n';
  for (let t = 45; t <= 50; t++) for (let st = 0; st < (t === 50 ? 5 : 1); st++) scr(t === 50 ? 'cd_seal_s' + st : 'cd_seal' + t, CB, () => {
    const by = BY, k = K.k(t, 44, 50), sz = Math.round(24 + (1 - k) * 14), sx = 274 - (sz >> 1), sy = by + 10 - (sz >> 1);
    if (k < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
    D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D'); D.px(sx, sy, 'D'); D.px(sx + sz - 1, sy + sz - 1, 'D'); D.px(sx + sz - 1, sy + 3, 'p'); D.px(sx + 4, sy + sz - 1, 'p');
    if (k >= 1) { game('en').kingCrest(274, by + 10); D.rect(sx + 5, sy + 6, 1, 3, 'p');   // (the King's crest, not the number: the arcade's game.js kingCrest)
      D.rect(sx + sz - 7, sy + sz - 9, 2, 1, 'p'); } });
  for (let st = 0; st < 5; st++) for (let t = 35; t <= 46; t++) scr(`cd_rib${st}_${t}`, CB, () => {
    const name = A.STAGES[st].name, ry = BY + 28, w = D.tw(name) + 28, k = K.out(K.k(t, 34, 46)), rw = Math.round(w * k), rx = 160 - (rw >> 1);
    D.rect(rx, ry, rw, 13, 'H'); D.rect(rx, ry + 1, rw, 1, 'm'); D.rect(rx, ry + 11, rw, 1, 'm');
    for (let i = 0; i < 6; i++) { D.rect(rx - 8 + i, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx - 8 + i, ry + 11 - i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 11 - i, 8 - i, 1, 'I'); }
    if (k >= 1) D.text(name, 160, ry + 3, 'm', { a: 'c', sh: 'I' }); });
  // the quotes type out at half a character a frame (Japanese) or 0.8 (English): reveals, drawn at the line's left
  const qja = s => g => game('ja').jtext(s, 0, BY + 48 - 2, 'f', { layers: [['E', 1, 1], ['f', 0, 0]] });
  const qen = s => () => D.text(s, 0, BY + 48, 'f', { sh: 'E' });
  const qRv = [];
  for (let st = 0; st < 5; st++) { qRv.push(reveal('cdq_en' + st, QUOTES[st], CB, s => qen(s)())); qRv.push(reveal('cdq_ja' + st, JA.quotes[st], CB, s => qja(s)())); }
  C.c += `const u16 CD_QRV[10] = {${qRv.join(',')}};\nconst u16 CD_QW[10] = {${[0, 1, 2, 3, 4].flatMap(st => [D.tw(QUOTES[st]), game('ja').jw(JA.quotes[st])]).join(',')}};\n`;
  C.h += 'extern const u16 CD_QRV[10], CD_QW[10];   /* stage*2 + ja */\n';
  // later rounds on stage 1: "ROUND n: I FOUND MORE DEBTORS." / "n周目：借り手を増やしておいたぞ。" — the number from glyphs
  def('CD_RV_ROUND_EN', reveal('cdq_ren0', 'ROUND ', CB, s => qen(s)()));
  def('CD_RV_ROUND_EN2', reveal('cdq_ren1', ': I FOUND MORE DEBTORS.', CB, s => qen(s)()));
  def('CD_RV_ROUND_JA', reveal('cdq_rja', JA.round, CB, s => qja(s)()));
  // round 3 on: "ROUND n: TH-THIS TIME FOR SURE..." / "n周目：こ、今度こそ逃がさぬぞ…" (game.js ROUND_Q / JA.round3)
  def('CD_RV_ROUND3_EN2', reveal('cdq_r3en1', ': TH-THIS TIME FOR SURE...', CB, s => qen(s)()));
  def('CD_RV_ROUND3_JA', reveal('cdq_r3ja', JA.round3, CB, s => qja(s)()));
  for (let d = 0; d < 10; d++) { scr('cd_den' + d, CB, () => qen(String(d))()); scr('cd_dja' + d, CB, () => qja(JA.digits[d])()); }
  scr('cd_sig_ja', CB, () => game('ja').jtext(JA.sig, 300, BY + 48 + 18, 'q', { a: 'r', layers: [['q', 0, 0]] }));
  scr('cd_sig_en', CB, () => D.text('- MOCHI KING', 300, BY + 48 + 13, 'q', { a: 'r', sh: false }));
  // Kurobane on the card: he swoops in (t < 18: x, y), rides the right roller's cap, and flies off (t 140..150)
  C.c += `const s16 CD_TG_IN[36] = {${range18(t => { const k = K.out(t / 18); return [Math.round(330 - (330 - 152) * k), Math.round(-24 + (CD_Y0 - 24 + 24) * k - Math.sin(k * Math.PI) * 10) - 16]; }).join(',')}};\n`; C.h += 'extern const s16 CD_TG_IN[36];\n';
  C.c += `const s16 CD_TG_OUT[22] = {${Array.from({ length: 11 }, (_, i) => { const k = K.inn(K.k(140 + i, 140, 150)); return [Math.round(-20 - k * 120), Math.round(CD_Y0 - 26 - k * 70) - 16]; }).flat().join(',')}};\n`; C.h += 'extern const s16 CD_TG_OUT[22];   /* (x from the roller: + 160 + hw) */\n';
  // what is owed here: the dango to bring back, and a mugshot of each kind of debtor pinned to the notice (box, face, pin;
  // the frame's top left is the box's), dropping in with a bounce over 8 frames
  for (const sp of ['tanuki0', 'wisp0', 'crow0', 'kasa0', 'oni0', 'daruma0']) scr('cd_mug_' + sp, -98, g => { const mx = 100, my = 99;   // (the box's top left at 100, 1 of the frame: the C code adds mx - 100, my - 1)
    D.rect(mx + 1, my + 1, 18, 18, 'E'); D.rect(mx, my, 18, 18, 'F'); D.rect(mx + 1, my + 1, 16, 16, '9');
    const big = spr(sp).w > 16;
    g.save(); g.beginPath(); g.rect(mx + 1, my + 1, 16, 16); g.clip(); D.spr(sp, mx + 1 - (big ? 4 : 0), my + 1 + (big ? 0 : 1) - (big ? 1 : 0)); g.restore();
    D.px(mx + 8, my - 1, 'F'); });
  C.c += `const s8 CD_MUG_DROP[9] = {${Array.from({ length: 9 }, (_, j) => -Math.round((1 - K.bounce(j / 8)) * 10)).join(',')}};\n`; C.h += 'extern const s8 CD_MUG_DROP[9];\n';
  def('CD_ROUND_W', D.tw('ROUND ')); def('CD_ROUND_W2', D.tw(': I FOUND MORE DEBTORS.')); def('CD_ROUNDJA_W', game('ja').jw(JA.round)); def('CD_ROUND3_W2', D.tw(': TH-THIS TIME FOR SURE...')); def('CD_ROUND3JA_W', game('ja').jw(JA.round3));
  // the play screen's TEXT palette for "ROUND n" over the lettering ('e', no shadow): the text palettes (ngart.js STP)

  /* ---------------- the tutorial's boxes ---------------- */
  const TUTN = A.TUT.length, tutF = [];
  for (const lang of ['en', 'ja']) for (let i = 0; i < TUTN; i++) for (const ok of [0, 1]) {
    const g = game(lang, { tut: { i, ok }, mode: 'play', P: { x: -999, y: -999 } }); let box = null;
    tutF.push(scr(`tut_${lang}${i}_${ok}`, 0, () => { G.drawTutCap.call(g); }));
  }
  C.c += `const u16 TUT_BOX[2][${TUTN}][2] = {${[0, 1].map(l => '{' + Array.from({ length: TUTN }, (_, i) => `{${tutF[(l * TUTN + i) * 2]},${tutF[(l * TUTN + i) * 2 + 1]}}`).join(',') + '}').join(',')}};\n`;
  C.h += `extern const u16 TUT_BOX[2][${TUTN}][2];\n`;
  // where each box is (Pyon under it: the box goes behind her)
  C.c += `const s16 TUT_RECT[2][${TUTN}][4] = {${['en', 'ja'].map(lang => '{' + Array.from({ length: TUTN }, (_, i) => { const g = game(lang, { tut: { i, ok: 0 } }), T = g.tutLines(), lh = T.ja ? 18 : 10, h = T.l.length * lh + (T.ja ? 6 : 8), w = Math.min(312, Math.max(...T.l.map(s => T.ja ? g.jw(s) : D.tw(s))) + 20); return `{${160 - (w >> 1)},20,${w},${h}}`; }).join(',') + '}').join(',')}};\n`;
  C.h += `extern const s16 TUT_RECT[2][${TUTN}][4];\n`;

  /* ---------------- menus ---------------- */
  const FDY = -8;
  // the title: the moon, the logo (the cabinet logo at dot size, art/logo_*.png of the Mega Drive version), DANGO
  // COLLECTOR, the fixed lines; a full-screen picture
  function readPng(file) {
    const b = fs.readFileSync(file); let p = 8, w, h, ct, idat = [];
    while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
      if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d); p += 12 + len; }
    const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), st = w * bpp, prev = Buffer.alloc(st), cur = Buffer.alloc(st);
    for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; raw.copy(cur, 0, y * (st + 1) + 1, (y + 1) * (st + 1));
      for (let x = 0; x < st; x++) { const a = x >= bpp ? cur[x - bpp] : 0, u = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
        const pr = f === 4 ? (() => { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? u : c; })() : 0;
        cur[x] = (cur[x] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? pr : 0)) & 255; }
      for (let x = 0; x < w; x++) { out[(y * w + x) * 4] = cur[x * bpp]; out[(y * w + x) * 4 + 1] = cur[x * bpp + 1]; out[(y * w + x) * 4 + 2] = cur[x * bpp + 2]; out[(y * w + x) * 4 + 3] = bpp === 4 ? cur[x * bpp + 3] : 255; }
      cur.copy(prev); }
    return { w, h, d: out };
  }
  const HEX = {}; for (const k in A.PAL) HEX[A.PAL[k].toLowerCase()] = k;
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  const titlePic = {};
  for (const lang of ['en', 'ja']) {
    const im = draw(FDY, g => {
      g.fillStyle = A.PAL['6']; g.beginPath(); g.arc(160, 74, 46, 0, 7); g.fill(); g.fillStyle = A.PAL.D; g.beginPath(); g.arc(160, 74, 43, 0, 7); g.fill();
      g.fillStyle = A.PAL.E; for (const [x, y, r] of [[146, 60, 7], [176, 82, 5], [170, 56, 3], [150, 92, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      const L = readPng(path.join(ROOT, 'megadrive/mochi/art/logo_' + lang + '.png')), lx = Math.round(160 - L.w / 2), ly = 52 - 46;
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const o = (y * L.w + x) * 4; if (L.d[o + 3] < 128) continue; const l = HEX[hex(L.d[o], L.d[o + 1], L.d[o + 2])]; if (l) D.px(lx + x, ly + y, l); }
      D.text('DANGO COLLECTOR', 160, 82, 'm', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      // (FREE PLAY or CREDIT nn: src/screens.c writes it, the coins being the test mode's, svc.c)
      D.text(lang === 'ja' ? '← JP →' : '← EN →', 8, 222, '9', { sh: false });
    });
    pics.push(picOf(im)); titlePic[lang] = pics.length - 1;
  }
  def('PIC_TITLE_EN', titlePic.en); def('PIC_TITLE_JA', titlePic.ja);
  scr('m_push', FDY, () => D.text('PUSH START', 160, 178, 'm', { a: 'c' }));
  // cast
  scr('m_cast', FDY, () => D.text('- CAST -', 160, 12, 'm', { a: 'c', s: 2 }));
  const CAST = [['TSUKIMI', 'THE MOON RABBIT', 'x'], ['KUROBANE', 'THE MOCHI KING\'S BAILIFF', 'p'], ['YURARIN', 'HITODAMA - FAST, FOLLOWS YOU', 'y'], ['PONTAN', 'TANUKI - ROLLS AT YOU', 'c'], ['AOBEE', 'ONI - TOO BIG TO JUMP OVER', 'x'], ['KORORIN', 'DARUMA - JUMP OVER 100', 'q']];
  for (const lang of ['en', 'ja']) CAST.forEach((r, i) => scr(`m_cast_${lang}${i}`, FDY, () => { const y = 40 + i * 28;
    if (lang === 'ja') { game('ja').jtext(JA.cast[i], 76, y - 4, r[2]); D.text(r[1], 76, y + 13, '8'); } else { D.text(r[0], 76, y + 1, r[2]); D.text(r[1], 76, y + 10, '8'); } }));
  scr('m_cast_foot', FDY, () => { D.text('GET THE FAN - B = GUST', 160, 212, 'm', { a: 'c' }); D.text('200  400  800  1600  3200', 160, 224, '7', { a: 'c' }); });
  // best 10
  scr('m_best', FDY, () => D.text('BEST 10', 160, 8, 'm', { a: 'c', s: 2 }));
  for (const [k, c] of [['normal', 'x'], ['arcade', 'p'], ['easy', 'C']]) scr('m_board_' + k, FDY, () => D.text(k.toUpperCase(), 160, 28, c, { a: 'c' }));
  // name entry, THE END
  scr('m_entry', FDY, () => { D.text('CONGRATULATIONS!', 160, 38, 'm', { a: 'c', s: 2 }); D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' }); });
  scr('m_bar_m', 0, () => D.rect(0, 0, 14, 2, 'm')); scr('m_bar_9', 0, () => D.rect(0, 0, 14, 2, '9'));
  scr('m_end', FDY, () => { const w = D.tw('THE END', 2) + 24, y = 104 + 54; D.rect(160 - w / 2, y, w, 26, '0'); D.frame(160 - w / 2, y, w, 26, 'm'); D.text('THE END', 160, y + 6, 'm', { a: 'c', s: 2 });
    D.text('THANK YOU FOR PLAYING!', 160, 196, 'x', { a: 'c' }); });

  /* ---------------- the screens between stages (tools/ngart4.js) ---------------- */
  require('./ngart4.js')({ N, D, A, K, img, spr, scale, draw, frame, def, game, pics, picOf, C });
  /* ---------------- the background's small life (tools/ngart5.js) ---------------- */
  require('./ngart5.js')({ N, D, img, C });
  /* ---------------- the mode select (tools/ngart6.js) ---------------- */
  require('./ngart6.js')({ N, D, A, K, img, spr, scale, draw, frame, def, game, pics, picOf, C });
  /* ---------------- the BITBOX boot logo (tools/ngart7.js) ---------------- */
  require('./ngart7.js')({ N, C });
  /* ---------------- out ---------------- */
    C.c = `const u16 NG_PIC[${pics.length}][560] = {${pics.map(p => '{' + p.flatMap(ent).join(',') + '}').join(',\n')}};\n` + C.c;
  C.h = `extern const u16 NG_PIC[][560];\n` + C.h;
  C.c = `const NgReveal NG_RV[${reveals.length}] = {${reveals.map((r, i) => `{${r.F},${r.n},rv${i}}`).join(',')}};\n` + C.c;
  C.pre += reveals.map((r, i) => `static const u16 rv${i}[${Math.max(1, r.steps.length * 2)}] = {${r.steps.length ? r.steps.flat().join(',') : 0}};\n`).join('');
  C.h = 'typedef struct { u16 full; u16 n; const u16 *st; } NgReveal;   /* st: (whole columns, tail frame or 0xFFFF) for 1..n-1 characters */\nextern const NgReveal NG_RV[];\n' + C.h;
  console.log('screens: reveals', reveals.length, 'pictures', pics.length, 'frames', N.frames.length);
  return { c: C.pre + C.c, h: C.h };
};
