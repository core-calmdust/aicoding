// GHOST TRAIN (PC Engine): capture the mode select (bitbox/games/ghost/select.js: the park's ticket booth) from the browser
// game's own drawing, layer by layer → build/front/select.bin, for tools/select.js (claude/pce-ghost-spec.md §6.8).
// The PC Engine's screen is the browser's 320 × 240, so the layout is the browser's own. The drawing is split into
// sections (markers put into select.js on the way in: __m(name)); a picture is drawn with some sections muted (SKIP):
//   bga      the screen less the tickets, the plate, the sprites (the wheel, Stella, the ride, the conductor, the clock),
//            frame by frame from t = T0 (the booth, the peep-show and the sign at rest) on: the sign's and the strings'
//            bulbs, the frame's bulbs, the hint's arrows (as the ROM plays them, per cell)
//   plate    the ride's name and best under the peep-show, per mode (the numbers left out: the ROM writes them)
//   tickets  each ticket alone (off, on, its letters alone, punched, torn), its stub falling
//   window   the peep-show's backdrop alone, its curtains alone (each frame of their swish), the beam's light per aim
//   looks    the sprites' pictures (Stella, the ride's things, the conductor, PUNCH!, the clock's parts)
//   wheel    the ferris wheel per step of its turn (32 a spoke, as the title's), with the sky under it
// usage: node tools/extract-select.js   (about a minute)
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page');
const OUT = path.join(__dirname, '../build/front');
const T0 = 26, NB = 330;        // (the frames of the background taken: from T0 on)
const VX = 212, VY = 54, VW = 100, VH = 90;
const FP = 600 * Math.PI * 2 / 10 / 32;   // (the wheel's step in frames: front.js)
// the beam's aims per mode (game.js storyCart's o.aim, in steps of 0.05, as the CONTINUE? scene's): [len, lv, aims]
const BEAMS = [[56, 6, [-0.35]], [60, 7, []], [60, 8, []], [52, 6, [-0.9, -0.15]]];
for (let a = -0.6; a <= 0.2 + 1e-9; a += 0.05) BEAMS[1][2].push(Math.round(a * 100) / 100);
for (let a = -1.2; a <= 0 + 1e-9; a += 0.05) BEAMS[2][2].push(Math.round(a * 100) / 100);

const XF = {
  'games/ghost/select.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-select: select.js changed: no ' + a); s = s.split(a).join(b); };
    rep("'A / START = GO'", "'I / RUN = GO'");   // (the PC Engine's buttons)
    rep("    D.clear('0');\n", "    __m('bk'); D.clear('0');\n");
    rep("    g.drawFerris(gg, 262, 196);\n", "    __m('fe'); g.drawFerris(gg, 262, 196); __m('bs');\n");
    rep('    // ---- the title: a bulb sign\n', "    __m('sg');\n");
    rep('    // ---- the booth: red and white awning', "    __m('bo');\n    // ---- the booth: red and white awning");
    rep('    // ---- the tickets\n', "    __m('tk');\n");
    rep('    rows.forEach((r, i) => {\n', "    rows.forEach((r, i) => { if (SKIP.only != null && i !== SKIP.only) return;\n");
    rep("        D.text(r.name, lx, tyy + 5, 'q', { s: 2, sh: 's' });", "        __m('tt'); D.text(r.name, lx, tyy + 5, 'q', { s: 2, sh: 's' });");
    rep("D.text(r.l1, lx + 10, tyy + 22, 'r', { sh: false });\n      } else {", "D.text(r.l1, lx + 10, tyy + 22, 'r', { sh: false }); __m('tk');\n      } else {");
    rep('          const fk = K.k(st.gf, 16, 40), sx = x,', "          __m('sb'); const fk = K.k(st.gf, 16, 40), sx = x,");
    rep("K.disc(0, TH / 2 - 8, 2, 'I'); gg.restore();", "K.disc(0, TH / 2 - 8, 2, 'I'); gg.restore(); __m('tk');");
    // (the falling stub: on whole pixels, turned in steps of 0.15 rad: its looks come back, as the SFC port's)
    rep('gg.translate(sx + stub / 2, sy + TH / 2); gg.rotate(-fk * 1.2);', 'gg.translate(Math.round(sx + stub / 2), Math.round(sy + TH / 2)); gg.rotate(Math.round(-fk * 1.2 / 0.15) * 0.15);');
    rep('    // ---- Stella, the cursor\n', "    __m('st');\n");
    rep('    // Fuwarin the conductor comes to punch the chosen ticket\n', "    __m('co');\n");
    rep('    // ---- the peep-show window: a little stage with red curtains and a bulb frame\n', "    __m('fr');\n");
    rep("  D.rect(x0, VY, VW, VH, 'I'); K.dith(x0, VY, VW, 30, '2', 6);", "__m('rb'); D.rect(x0, VY, VW, VH, 'I'); K.dith(x0, VY, VW, 30, '2', 6);");
    rep('  g.storyRail(ry, x0, x1);\n', "  g.storyRail(ry, x0, x1);\n  __m('ro');\n");
    rep('      // curtains: swish shut and open on a change, rest gathered at the sides\n', "      __m('cu');\n");
    rep("      gg.restore();\n      // the ride's name and the best score under it\n", "      gg.restore(); __m('pl');\n");
    rep("D.text('BEST ' + SL.num(st.best(st.sel)),", "D.text('BEST ' + (window.NUMX ? '' : SL.num(st.best(st.sel))),");
    rep("D.text('CONTINUE x' + r.cont,", "D.text('CONTINUE x' + (window.NUMX ? '' : r.cont),");
    rep('    if (!go) SL.hint(', "    __m('hi'); if (!go) SL.hint(");
    rep('    if (go) K.dim(', "    __m('dm'); if (go) K.dim(");
    rep('SL.shine(', 'if (!SKIP.sh) SL.shine(');
    return s;
  },
};
module.exports = { XF, T0, VX, VY, VW, VH, BEAMS, FP };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { pg, close } = await open(XF);
  try {
    const r = await pg.evaluate(([T0, NB, VX, VY, VW, VH, BEAMS, FP]) => {
      const G = BBX.game, K = BBCard, D = BB.D, SL = BBSel, W = 320, H = 240;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
      const DRAW = new Set(['fillRect', 'drawImage', 'putImageData', 'fill', 'strokeRect', 'fillText', 'stroke', 'clearRect']);
      window.SKIP = {}; let cur = 'bk';
      window.__m = (n) => { cur = n; };
      const ck0 = SL.clock; SL.clock = function () { cur = 'ck'; return ck0.apply(this, arguments); };
      const fake = new Proxy({}, { get(_, k) { if (k === 'canvas') return cv; const v = cx[k]; if (typeof v !== 'function') return v;
          if (DRAW.has(k)) return (...a) => { if (SKIP[cur]) return; return cx[k](...a); }; return (...a) => cx[k](...a); },
        set(_, k, v) { cx[k] = v; return true; } });
      const real = D.use(fake);
      // the 8 × 8 tiles of the screen: ids into one dictionary ('rrggbb.' a dot, '-' clear)
      const tiles = [], tmap = new Map();
      const grab = () => { const d = cx.getImageData(0, 0, W, H).data, ids = new Int32Array(1200);
        for (let ty = 0; ty < 30; ty++) for (let tx = 0; tx < 40; tx++) { let s = '', any = false;
          for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = ((ty * 8 + y) * W + tx * 8 + x) * 4;
            if (d[o + 3] >= 128) { any = true; s += d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + '.'; } else s += '-'; }
          if (!any) { ids[ty * 40 + tx] = -1; continue; }
          let id = tmap.get(s); if (id === undefined) { id = tiles.length; tiles.push(s); tmap.set(s, id); } ids[ty * 40 + tx] = id; }
        return Array.from(ids); };
      // a whole picture's box ('WxH:' hex, its place)
      const crop = () => { const d = cx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        let hx = (x1 - x0 + 1) + 'x' + (y1 - y0 + 1) + ':';
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * W + x) * 4; hx += d[o + 3] >= 128 ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + '.' : '-'; }
        return [hx, x0, y0]; };
      const st0 = (sel, t, o) => { G.selectMode(); const S = G.S; S.sel = sel; S.t = t; S.selLim = 1200; S.selClk = 1; Object.assign(S, o || {}); return S; };
      const draw = (skip, sel, t, o, how) => { st0(sel, t, o); window.SKIP = skip; window.NUMX = !!(o && o.numx); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H); cur = 'bk'; G.drawSelect(); window.NUMX = false; return how === 'crop' ? crop() : grab(); };
      const ALL = ['bk', 'fe', 'bs', 'sg', 'bo', 'tk', 'tt', 'sb', 'st', 'co', 'fr', 'rb', 'ro', 'cu', 'pl', 'hi', 'dm', 'ck'];
      const only = (...on) => { const o = {}; for (const n of ALL) if (!on.includes(n)) o[n] = 1; return o; };
      const out = { T0, NB };
      // ---- the background frame by frame
      const BG = { fe: 1, tk: 1, tt: 1, sb: 1, st: 1, co: 1, ro: 1, ck: 1, pl: 1, dm: 1, sh: 1 };
      out.bga = []; for (let t = T0; t < T0 + NB; t++) out.bga.push(draw(BG, 1, t));
      out.nohint = draw(Object.assign({ hi: 1 }, BG), 1, T0);
      // ---- the plate per mode (the numbers out), the TUTORIAL's NEW! in its two colours; the background under it
      out.plate = []; for (let s = 0; s < 4; s++) out.plate.push([0, 16].map((p) => draw(only('pl'), s, 96 + p, { numx: 1 })));
      // the numbers' places: BEST's and the continues' first digit, and the digits' pictures in their colours
      { st0(1, 96); const ny = VY + VH + 14; out.num = { best: [VX + 14 + D.tw('BEST '), ny + 20], cont: [VX + 14 + D.tw('CONTINUE x'), ny + 30] }; }
      const pic = (fn) => { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); window.SKIP = {}; cur = 'bk'; fn(); return crop(); };
      out.digits = {}; for (const c of ['m', 'D']) out.digits[c] = [...Array(10).keys()].map((d) => pic(() => D.text(String(d), 40, 40, c, { sh: '1' })));
      // ---- the tickets: each alone; on (no sheen), its letters alone, punched, torn; and the go's falling stub
      out.tickets = [];
      for (let i = 0; i < 4; i++) {
        const sk = (on) => Object.assign(only(...on), { only: i, sh: 1 });
        const o = {};
        o.off = draw(sk(['tk']), (i + 1) % 4, 200);
        o.on = draw(sk(['tk', 'tt']), i, 200);
        o.text = draw(sk(['tt']), i, 200);
        o.hole = draw(sk(['tk', 'tt']), i, 200, { go: 10, selT: 0 });
        o.torn = draw(sk(['tk', 'tt']), i, 200, { go: 20, selT: 0 });
        o.stub = []; for (let gf = 17; gf <= 52; gf++) o.stub.push(draw(sk(['sb']), i, 200, { go: gf, selT: 0 }, 'crop'));
        out.tickets.push(o);
      }
      // ---- the tutorial cleared (modesel.js st.done: the record's tut): its plate CLEARED!, its ticket's stub a check
      { const L0 = BB.load; BB.load = function () { const r = L0.apply(this, arguments); return Object.assign({}, r, { tut: new Proxy({}, { get: () => 1 }) }); };
        out.plate[3].push(draw(only('pl'), 3, 96, { numx: 1 }));
        const sk = (on) => Object.assign(only(...on), { only: 3, sh: 1 });
        out.tdone = { on: draw(sk(['tk', 'tt']), 3, 200), hole: draw(sk(['tk', 'tt']), 3, 200, { go: 10, selT: 0 }), torn: draw(sk(['tk', 'tt']), 3, 200, { go: 20, selT: 0 }) };
        BB.load = L0; }
      // ---- the peep-show: its backdrop alone; the curtains (and the valance) alone per frame of the swish, at rest
      out.backdrop = draw(only('rb'), 1, 200);
      out.curtains = []; for (let c = 0; c <= 18; c++) out.curtains.push(draw(only('cu'), 1, 200, c < 18 ? { selT: 200 - c, selOld: 1, selFrom: 1 } : {}));
      // the beam: its light alone (game.js beamPix's picture, before it is laid on with 'screen'), per mode and aim, from
      // an origin at (100, 120), the breath at its middle
      out.beams = BEAMS.map(([len, lv, aims]) => aims.map((a) => {
        G.S.frame = 0; const bf = G.beamPix(100, 120, a, len, 0.32 * 0.8, (lv / 7) * 0.97, false, false, H);
        const d = G._bc[1].getImageData(bf.x, bf.y, bf.w, bf.h).data; let hx = bf.w + 'x' + bf.h + ':';
        for (let i = 0; i < d.length; i += 4) hx += d[i].toString(16).padStart(2, '0') + d[i + 1].toString(16).padStart(2, '0') + d[i + 2].toString(16).padStart(2, '0') + d[i + 3].toString(16).padStart(2, '0') + '.';
        return [hx, bf.x - 100, bf.y - 120]; }));
      // ---- the sprites' pictures (each with its box's place)
      const L = out.looks = {};
      for (const n of ['lumi', 'lumi_jump', 'lumi_cheer', 'cart0', 'cart1', 'sheet0', 'sheet1', 'sheet_lit', 'pop0', 'pop1', 'pop_lit', 'imp0', 'imp1', 'imp_lit', 'peek0', 'peek1'])
        for (const fl of [0, 1]) L[n + (fl ? '_f' : '')] = pic(() => D.spr(n, 100, 100, { flip: !!fl }));
      L.spark = pic(() => K.spark(100, 100, 3, 'l', 'D'));
      L.bang = pic(() => D.text('!', 100, 100, 'p', { sh: '1' }));
      // the lamp per aim (storyCart alone, its beam on: the lamp's head lit), at (x 100, rail 120)
      { const spr = D.spr, sb = G.storyBeam; D.spr = () => {}; G.storyBeam = () => {}; L.lamp = {};
        for (const aims of BEAMS.map((b) => b[2])) for (const a of aims) L.lamp[a] = pic(() => G.storyCart(100, 120, 0, { aim: a, beam: 1 }));
        D.spr = spr; G.storyBeam = sb; }
      // the conductor (game.js conductor: a sheet ghost and its cap bob together by b = round(sin(t / 9 + 5.1) × 2), its punch
      // hand does not): the ghost's two frames; the cap and the hand per b (−2 … 2) and punch, at (100, 100)
      { const ga = G.ghostAt; G.ghostAt = function () {};
        L.cond = {};
        for (let b = -2; b <= 2; b++) { let t = 0; while (Math.round(Math.sin(t / 9 + 5.1) * 2) !== b) t++;
          for (const punch of [0, 1]) L.cond['cap' + punch + '_' + (b + 2)] = pic(() => G.conductor(100, 100, t, !!punch, false)); }
        G.ghostAt = ga;
        for (const fr of [0, 1]) L.cond['ghost' + fr] = pic(() => D.spr(fr ? 'sheet1' : 'sheet0', 92, 92, { flip: true })); }
      L.punch = ['l', 'm'].map((c) => pic(() => D.text('PUNCH!', 100, 100, c, { sh: '1' })));
      // the tutorial's prompt box (in the peep-show): UP / A, lit or not
      L.prompt = [];
      for (const s of ['UP', 'I'])   /* (the PC Engine's I for the browser's A) */
        for (const c of ['l', 'm']) L.prompt.push(pic(() => { const bx = 100, by = 100; D.rect(bx, by, 22, 11, '1'); D.frame(bx, by, 22, 11, '9'); D.text(s, bx + 11, by + 2, c, { a: 'c', sh: false }); }));
      // the clock (BBSel.clock, the big one in the top right): its box with TIME (white / red), the two digits (big), the bar
      { const bw = 37, bh = 30, x = W - bw - 4, y = 4, ccx = x + Math.floor(bw / 2) + 1; out.clock = { x, y, bw, bh, cx: ccx };
        L.ckBox = ['6', 'p'].map((c) => pic(() => { SL.box(x, y, bw, bh, '0', '3', '1', '1'); D.text('TIME', ccx, y + 3, c, { a: 'c', sh: false }); }));
        L.ckNum = {}; for (const c of ['m', 'p']) L.ckNum[c] = [...Array(100).keys()].filter((n) => n <= 20).map((n) => pic(() => D.text(String(n).padStart(2, '0'), ccx, y + 12, c, { a: 'c', s: 2, sh: '1' })));
        L.ckBar = ['n', 'q'].map((c) => pic(() => D.rect(x + 3, y + bh - 3, bw - 6, 1, c))); }
      // ---- the ferris wheel: per step (32 a spoke) its picture alone, at (262, 196); the sky under it alone
      out.wheel = []; for (let k = 0; k < 32; k++) { const pr = pic(() => { G.S.frame = k * FP; G.S.stage = 0; G.drawFerris(fake, 262, 196); }); out.wheel.push(pr); }
      out.sky = draw(only('bk'), 1, T0);
      out.tiles = tiles;
      D.use(real);
      return out;
    }, [T0, NB, VX, VY, VW, VH, BEAMS, FP]);
    fs.writeFileSync(path.join(OUT, 'select.bin'), v8.serialize(r));
    console.log('select: tiles', r.tiles.length, 'bga', r.bga.length, 'looks', Object.keys(r.looks).length);
  } finally { await close(); }
})();
