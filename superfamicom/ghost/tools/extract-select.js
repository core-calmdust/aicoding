// GHOST TRAIN (SFC): capture the mode select (bitbox/games/ghost/select.js: the park's ticket booth) from the browser game,
// laid out again for the SFC's 256 × 224 (claude/sfc-ghost-spec.md §17b) → build/select/cap.bin, for tools/select.js.
//   The browser draws on 320 × 240; the booth, its tickets and the peep-show window side by side are 312 px wide, so the
//   layout's constants are changed on the way in (XF below): tickets 140 wide with an 18 px stub, the peep-show 70 wide
//   (its ride drawn 4 px to the left, as the browser's is clipped by its curtains anyway), 3 tickets (the SFC has no
//   tutorial), the best and the continues on one line under the booth. The SFC screen is the browser's x 32-287, y 8-231.
//   The drawing is split into sections (markers put into select.js: __m(name)); a picture is drawn with some sections
//   muted. The things that move in the peep-show and the conductor's visit are drawn one call at a time on canvases of
//   their own (deduped images and their places per frame); the beam's calls are recorded.
// usage: NODE_PATH=$(npm root -g) node tools/extract-select.js
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page');
const OUT = path.join(__dirname, '../build/select');
const SX = 32, SY = 8, SW = 256, SH = 224;
// the ride loops: frames recorded per mode (the browser's ride repeats roughly; the SFC plays this many and starts again)
const RIDE_T = 480, GO_T = 53;
const CKX = 215, CKY = 172;   // the time's clock (small) on the SFC screen

const XF = {
  'games/ghost/select.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-select: no ' + a); s = s.split(a).join(b); };
    rep('const BX = 8, BY = 44, BW = 196, BH = 172;', 'const BX = 34, BY = 40, BW = 170, BH = 149;');
    rep('const TX = 32, TW = 162, TH = 34, TG = 4, TY = 60;', 'const TX = 58, TW = 140, TH = 31, TG = 1, TY = 56;');
    rep('const VX = 212, VY = 54, VW = 100, VH = 90;', 'const VX = 212, VY = 60, VW = 70, VH = 90;');
    rep('const stub = 22;', 'const stub = 18;');
    // (4 tickets in 4 tile rows each: 31 high, not lifted (the pop only slides), the lines closer; the tutorial's ticket
    // says LESSONS (TUTORIAL is too wide for it at the SFC's width; the plate keeps TUTORIAL))
    rep("lv: 0 },\n];", "lv: 0, tk: 'LESSONS', tl: 'LEARN TO RIDE' },\n];");
    rep('tyy = y - 1 - Math.round(fly * 30);', 'tyy = y - Math.round(fly * 30);');
    rep("D.text(r.name, lx, tyy + 5,", "D.text(r.tk || r.name, lx, tyy + 4,");
    rep("SL.icon(r.ic, lx, tyy + 22, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D'); D.text(r.l1, lx + 10, tyy + 22,", "SL.icon(r.ic, lx, tyy + 20, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D'); D.text(r.tl || r.l1, lx + 10, tyy + 20,");
    rep("D.text(r.name, x + stub + 6, y + 6,", "D.text(r.tk || r.name, x + stub + 6, y + 4,");
    rep("D.text(r.l1, x + stub + 6, y + 22,", "D.text(r.tl || r.l1, x + stub + 6, y + 20,");
    rep("SL.icon('star', sx + 7, sy + 5 + s2 * 8,", "SL.icon('star', sx + 7, sy + 5 + s2 * 7,");
    rep("'book', sx + 7, sy + 13,", "'book', sx + 7, sy + 12,");
    rep("g.bulbSign('SELECT MODE', 4 - ", "g.bulbSign('SELECT MODE', 8 - ");
    rep('D.spr(sp, 6, fy', 'D.spr(sp, 32, fy');
    rep('const ry = VY + VH - 10, x0 = VX, x1 = VX + VW;', 'const ry = VY + VH - 10, x0 = VX - 4, x1 = VX + VW;');
    rep("D.rect(x0, VY, VW, VH, 'I'); K.dith(x0, VY, VW, 30, '2', 6);", "__m('rb'); D.rect(VX, VY, VW, VH, 'I'); K.dith(VX, VY, VW, 30, '2', 6);");
    rep('  g.storyRail(ry, x0, x1);\n', "  g.storyRail(ry, x0, x1);\n  __m('ro');\n");
    rep("if (r.board) { SL.icon('crown', VX + 4, ny + 20, 'm', 'n'); D.text('BEST ' + SL.num(st.best(st.sel)), VX + 14, ny + 20, 'm', { sh: '1' });\n          SL.icon('heart', VX + 4, ny + 30, 'q', 's'); D.text('CONTINUE x' + r.cont, VX + 14, ny + 30, 'D', { sh: '1' }); }",
        "if (r.board) { const lx = 160 - 106, ly = BY + BH + 14; SL.icon('crown', lx, ly, 'm', 'n'); D.text('BEST', lx + 10, ly, 'm', { sh: '1' });\n          SL.icon('heart', lx + 112, ly, 'q', 's'); D.text('CONTINUE x', lx + 122, ly, 'D', { sh: '1' }); }");
    // (the tutorial's NEW! / CLEARED!: on the best's line, sprites (it flashes): section 'nw')
    rep("else D.text(st.done ? 'CLEARED!' : 'NEW!', VX + VW / 2, ny + 20,", "else { __m('nw'); D.text(st.done ? 'CLEARED!' : 'NEW!', 160, BY + BH + 14,");
    rep("{ a: 'c', sh: '1' });\n      }\n    }\n", "{ a: 'c', sh: '1' }); }\n      }\n    }\n");
    // (the tutorial's ride: the prompt box and its letters one picture)
    rep("const bx = x0 + 39, by = VY + 9; D.rect(bx, by, 22, 11, '1'); D.frame(bx, by, 22, 11, '9'); D.text(up ? 'UP' : 'A', bx + 11, by + 2, (t >> 3) & 1 ? 'l' : 'm', { a: 'c', sh: false });",
        "const bx = x0 + 39, by = VY + 9; (g.__lamp || ((f) => f()))(() => { D.rect(bx, by, 22, 11, '1'); D.frame(bx, by, 22, 11, '9'); D.text(up ? 'UP' : 'A', bx + 11, by + 2, (t >> 3) & 1 ? 'l' : 'm', { a: 'c', sh: false }); });");
    rep('if (!go) SL.hint(BX + BW / 2, H - 13,', "__m('hi'); if (!go) SL.hint(BX + BW / 2, H - 20,");
    // the sections
    rep("    D.clear('0');\n", "    __m('bk'); D.clear('0');\n");
    rep('    // ---- the tickets\n', "    __m('tk');\n");
    rep('    // ---- Stella, the cursor\n', "    __m('st');\n");
    rep('    // Fuwarin the conductor comes to punch the chosen ticket\n', "    __m('co');\n");
    rep('    // ---- the peep-show window: a little stage with red curtains and a bulb frame\n', "    __m('fr');\n");
    rep('      // curtains: swish shut and open on a change, rest gathered at the sides\n', "      __m('cu');\n");
    rep('      gg.restore();\n      // the ride\'s name and the best score under it\n', "      gg.restore(); __m('pl');\n");
    rep('    if (go) K.dim(', "    __m('dm'); if (go) K.dim(");
    rep('SL.shine(', 'if (!SKIP.sh) SL.shine(');
    rep('if (S.frame == null) S.frame = 0; S.frame = t;', 'S.frame = SKIP.wf || 0;');   // (the wheel: at rest, see below)
    // the falling stub: on whole pixels, turned in steps of 0.15 rad (its looks come back: sprites)
    rep('gg.translate(sx + stub / 2, sy + TH / 2); gg.rotate(-fk * 1.2);', 'gg.translate(Math.round(sx + stub / 2), Math.round(sy + TH / 2)); gg.rotate(Math.round(-fk * 1.2 / 0.15) * 0.15);');
    // the chosen ticket's parts when torn: its body, its stub
    rep('g.ticketCard(torn ? tx + stub : tx, tyy,', 'if (!SKIP.body) g.ticketCard(torn ? tx + stub : tx, tyy,');
    rep('          const fk = K.k(st.gf, 16, 40), sx = x,', "          __m('stub'); const fk = K.k(st.gf, 16, 40), sx = x,");
    rep('        if (go && st.gf > 6 && !torn) K.disc(', "        __m('tk'); if (SKIP.body) return; if (go && st.gf > 6 && !torn) K.disc(");
    rep('      if (x > W) return;', '      if (x > W || (SKIP.oth && !on)) return;');
    return s;
  },
  // the cart's lamp (its arm turns with the aim) drawn as a call of its own (G.__lamp), apart from Stella and the cart
  'games/ghost/game.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-select: no ' + a); s = s.split(a).join(b); };
    rep('    D.rect(tx + 2, ty + 2, tw, th, \'1\');', '    D.rect(tx + 2, ty + 2, tw, th - 1, \'1\');');   // (the tickets' shadow: in their own tile rows)
    // the conductor in two pictures (G.__cpart): the ghost and its cap bob together, the punching arm stays put
    rep("    this.ghostAt(x, y, t, 3, { flip: !right });\n", "    const CP = this.__cpart || ((f) => f()); CP(() => {\n    this.ghostAt(x, y, t, 3, { flip: !right });\n");
    rep("D.px(x - m, by - 2, 'D');\n    R(g, X(-13, 6),", "D.px(x - m, by - 2, 'D'); });\n    CP(() => { R(g, X(-13, 6),");
    rep("R(g, X(-14, 2), y + (punch ? 3 : 0), 2, 1, 'E');\n  },", "R(g, X(-14, 2), y + (punch ? 3 : 0), 2, 1, 'E'); });\n  },");
    rep('    if (o.light !== false) {\n      const a = o.aim, sx = x + 2,', '    if (o.light !== false) (this.__lamp || ((f) => f()))(() => {\n      const a = o.aim, sx = x + 2,');
    rep("      g.save(); g.translate(ex, ey); g.rotate(a); R(g, -1, -2, 6, 4, '1'); R(g, 0, -1, 4, 2, '8'); R(g, 4, -2, 2, 4, o.beam > 0 ? 'l' : '9'); g.restore();\n    }\n",
        "      g.save(); g.translate(ex, ey); g.rotate(a); R(g, -1, -2, 6, 4, '1'); R(g, 0, -1, 4, 2, '8'); R(g, 4, -2, 2, 4, o.beam > 0 ? 'l' : '9'); g.restore();\n    });\n");
    return s;
  },
};

module.exports = { XF };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open(XF);
  const r = await page.evaluate(([SX, SY, SW, SH, RIDE_T, GO_T, CKX, CKY]) => {
    const G = BBX.game, K = BBCard, D = BB.D, W = 320, H = 240;
    const real = D.g, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
    const DRAW = new Set(['fillRect', 'drawImage', 'putImageData', 'fill', 'strokeRect', 'fillText', 'stroke', 'clearRect']);
    window.SKIP = {}; let cur = 'bk', target = cx;
    window.__m = (n) => { cur = n; };
    const fake = new Proxy({}, {
      get(_, k) {
        if (k === 'canvas') return cv;
        const v = target[k]; if (typeof v !== 'function') return v;
        if (DRAW.has(k)) return (...a) => { if (SKIP[cur]) return; return target[k](...a); };
        return (...a) => target[k](...a);
      },
      set(_, k, v) { target[k] = v; return true; },
    });
    D.use(fake);
    const st0 = (sel, t, o) => { G.selectMode(); const S = G.S; S.sel = sel; S.t = t; S.frame = 0; S.selLim = 0; Object.assign(S, o || {}); return S; };
    const crop = () => { const d = cx.getImageData(SX, SY, SW, SH).data; let b = ''; for (let i = 0; i < d.length; i += 8192) b += String.fromCharCode.apply(null, d.subarray(i, i + 8192)); return btoa(b); };
    const draw = (skip, sel, t, o) => { st0(sel, t, o); window.SKIP = skip; target = cx; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); G.drawSelect(); return crop(); };
    const out = { bg: {}, tk: {}, ride: [], go: [], imgs: [] };
    // ---- BG2: the screen less the tickets, Stella, the conductor and the ride's moving things; t past the entry (> 30)
    // by the bulbs' phase (t = 96 + 4p: the strings step each 8 frames, the frame's bulbs each 4, the hint each 16: 24
    // phases make the whole round), the mode (the plate) and the curtains (since = 0 .. 17 swishing, 18 at rest)
    const BGSKIP = { nw: 1, tk: 1, st: 1, co: 1, ro: 1, stub: 1, dm: 1, sh: 1 };
    for (let s = 0; s < 4; s++) for (let p = 0; p < 24; p++) out.bg[`s${s}p${p}c18`] = draw(BGSKIP, s, 96 + 4 * p);
    for (let c = 0; c < 18; c++) out.bg[`s0p0c${c}`] = draw(BGSKIP, 0, 96, { selT: 96 - c, selOld: 0, selFrom: 0 });
    out.bg.go = draw(BGSKIP, 0, 96, { go: 1, selT: 0 });
    // the front (BG2's high priority: the ride's sprites go behind it): the peep-show's frame, its bulbs, the curtains
    const FRSKIP = Object.assign({}, BGSKIP, { bk: 1, rb: 1, pl: 1, hi: 1 });
    out.front = {}; for (let c = 0; c <= 18; c++) out.front[`c${c}`] = draw(FRSKIP, 0, 96, c < 18 ? { selT: 96 - c, selOld: 0, selFrom: 0 } : {});
    // (the frame is a filled box under the window: inside the window only the curtains are in front)
    const CUSKIP = Object.assign({}, FRSKIP, { fr: 1 });
    out.curt = {}; for (let c = 0; c <= 18; c++) out.curt[`c${c}`] = draw(CUSKIP, 0, 96, c < 18 ? { selT: 96 - c, selOld: 0, selFrom: 0 } : {});
    // ---- BG1: each ticket alone: off, on (no shine), and for the go: punched (the hole), torn (the body without its stub)
    const TKSKIP = { nw: 1, bk: 1, st: 1, co: 1, fr: 1, rb: 1, ro: 1, cu: 1, pl: 1, hi: 1, dm: 1, stub: 1, sh: 1 };
    for (let s = 0; s < 4; s++) {
      out.tk[`off${s}`] = draw(Object.assign({ oth: 0 }, TKSKIP), (s + 1) % 4, 200);
      out.tk[`on${s}`] = draw(Object.assign({ oth: 1 }, TKSKIP), s, 200, { selT: 0 });
      out.tk[`hole${s}`] = draw(Object.assign({ oth: 1 }, TKSKIP), s, 200, { selT: 0, go: 10 });
      out.tk[`torn${s}`] = draw(Object.assign({ oth: 1 }, TKSKIP), s, 200, { selT: 0, go: 20 });
    }
    // the tutorial's ticket once its lessons are done (a check on its stub)
    { const l = BB.load; BB.load = () => Object.assign({}, l(), { tut: { ghost: 1 } }); try { out.tk.ond3 = draw(Object.assign({ oth: 1 }, TKSKIP), 3, 200, { selT: 0 }); out.tk.hod3 = draw(Object.assign({ oth: 1 }, TKSKIP), 3, 200, { selT: 0, go: 10 }); } finally { BB.load = l; } }
    // ---- the shine on the chosen ticket: per frame of its round (110) the band's place (SL.shine: per, wd), drawn by the ROM
    // ---- things drawn one call at a time: the ride's (per mode, RIDE_T frames), the conductor's and the stub's (per mode,
    // the go's frames)
    const imgs = new Map(), idOf = (k) => { let i = imgs.get(k); if (i === undefined) { i = imgs.size; imgs.set(k, i); } return i; };
    const icv = document.createElement('canvas'); icv.width = W; icv.height = H; const ix = icv.getContext('2d'); ix.imageSmoothingEnabled = false;
    let rec = null, depth = 0;
    const one = (fn) => function () {
      if (!rec || depth || SKIP[cur]) return fn.apply(this, arguments);
      depth++; const keep = target; target = ix; const m = cx.getTransform(); ix.setTransform(1, 0, 0, 1, 0, 0); ix.clearRect(0, 0, W, H); ix.setTransform(m);
      ix.globalAlpha = cx.globalAlpha; ix.globalCompositeOperation = cx.globalCompositeOperation;
      try { return fn.apply(this, arguments); } finally {
        target = keep; depth--;
        const d = ix.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 >= 0) { const w = x1 - x0 + 1, h = y1 - y0 + 1; let hx = w + 'x' + h + ':';
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * W + x) * 4; hx += d[o + 3] >= 128 ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + '.' : '-'; }
          rec.push([cur, idOf(hx), x0 - SX, y0 - SY]); }
      }
    };
    const beams = []; let beamNow = null;
    const saved = { storyCart: G.storyCart, conductor: G.conductor, storyBeam: G.storyBeam, spr: D.spr, text: D.text, spark: K.spark, disc: K.disc, rect: D.rect, frame: D.frame };
    G.storyBeam = function (ox, oy, a, len, h, lv) { if (beamNow) beamNow.push([ox - SX, oy - SY, Math.round(a * 1000) / 1000, len, h, lv]); };
    // (the cart: Stella, the cart and the lamp each a picture; the aim in steps of 0.05, as the CONTINUE? scene's)
    G.storyCart = function (x, ry, t, o) { return saved.storyCart.call(this, x, ry, t, Object.assign({}, o, { aim: Math.round(o.aim / 0.05) * 0.05 })); };
    G.__lamp = one((f) => f()); G.__cpart = one((f) => f()); D.spr = one(saved.spr); D.text = one(saved.text); K.spark = one(saved.spark);
    // (the stub: its drawing calls are one picture: the section 'stub' drawn alone)
    try {
      const RSKIP = { nw: 1, bk: 1, tk: 1, st: 1, co: 1, fr: 1, rb: 1, cu: 1, pl: 1, hi: 1, dm: 1, stub: 1, sh: 1 };
      for (let s = 0; s < 4; s++) { const fr = [], bm = [];
        for (let t = 0; t < RIDE_T; t++) { rec = []; beamNow = []; st0(s, 1000 + t); window.SKIP = RSKIP; target = cx; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); G.S.frame = 1000 + t; G.drawSelect(); fr.push(rec); bm.push(beamNow); }
        out.ride.push({ frames: fr, beams: bm }); }
      // Stella (the cursor): her three looks
      { const SS = { nw: 1, bk: 1, tk: 1, co: 1, fr: 1, rb: 1, ro: 1, cu: 1, pl: 1, hi: 1, dm: 1, stub: 1, sh: 1 }; out.stella = {};
        for (const [k, o] of [['lumi', {}], ['lumi_jump', { go: 16, selT: 0 }], ['lumi_cheer', { go: 8, selT: 0 }]]) {
          rec = []; beamNow = null; st0(1, 200, o); window.SKIP = SS; target = cx; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); G.drawSelect(); out.stella[k] = rec[0]; } }
      const GSKIP = { nw: 1, bk: 1, tk: 1, st: 1, fr: 1, rb: 1, ro: 1, cu: 1, pl: 1, hi: 1, dm: 1, sh: 1 };
      for (let s = 0; s < 4; s++) { const fr = [], stub = [];
        for (let gf = 1; gf <= GO_T; gf++) {
          rec = []; beamNow = null; st0(s, 300 + gf, { go: gf, selT: 0 }); window.SKIP = GSKIP; target = cx; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); G.drawSelect(); fr.push(rec);
          // the stub alone
          rec = null; window.SKIP = Object.assign({}, TKSKIP, { stub: 0, oth: 1, body: 1, tk: 1 }); st0(s, 300 + gf, { go: gf, selT: 0 }); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); G.drawSelect();
          const d = cx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          if (x1 < 0) { stub.push(null); continue; }
          const w = x1 - x0 + 1, h = y1 - y0 + 1; let hx = w + 'x' + h + ':';
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * W + x) * 4; hx += d[o + 3] >= 128 ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + '.' : '-'; }
          stub.push([idOf(hx), x0 - SX, y0 - SY]);
        }
        out.go.push({ frames: fr, stub }); }
      // whole pictures drawn by fn alone (the digits of the best and the continues, the time's clock)
      const pic = (fn) => { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); window.SKIP = {}; target = cx; fn();
        const d = cx.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const w = x1 - x0 + 1, h = y1 - y0 + 1; let hx = w + 'x' + h + ':';
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const o = (y * W + x) * 4; hx += d[o + 3] >= 128 ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + '.' : '-'; }
        return [idOf(hx), x0 - SX, y0 - SY]; };
      rec = null; D.use(cx);
      const lx = 160 - 106, ly = 40 + 149 + 14;   // (XF: BY + BH + 14)
      out.best = [...Array(10).keys()].map(dg => pic(() => D.text(String(dg), lx + 10 + D.tw('BEST '), ly, 'm', { sh: '1' })));
      out.cont = [...Array(10).keys()].map(dg => pic(() => D.text(String(dg), lx + 122 + D.tw('CONTINUE x'), ly, 'D', { sh: '1' })));
      // the tutorial's NEW! (flashing 'l' / 'm') and CLEARED!
      out.nw = [['NEW!', 'l'], ['NEW!', 'm'], ['CLEARED!', 'C']].map(([s, c]) => pic(() => D.text(s, 160, ly, c, { a: 'c', sh: '1' })));
      // the clock (BBSel.clock, small: 37 × 21, the two digits with room round them): at the SFC's x 215, y 172
      const CX = CKX + SX, CY = CKY + SY, bw = 37, bh = 21, ccx = CX + 19;
      out.ckBox = pic(() => BBSel.box(CX, CY, bw, bh, '0', '3', '1', '1'));
      out.ckL = {}; out.ckR = {};
      for (const c of ['m', 'p']) { out.ckL[c] = [...Array(10).keys()].map(dg => pic(() => D.text(dg + ' ', ccx, CY + 3, c, { a: 'c', s: 2, sh: '1' })));
        out.ckR[c] = [...Array(10).keys()].map(dg => pic(() => D.text(' ' + dg, ccx, CY + 3, c, { a: 'c', s: 2, sh: '1' }))); }
      out.ck = { x: CKX, y: CKY, bx: CKX + 3, by: CKY + bh - 3, bw: bw - 6 };
      D.use(fake);
    } finally { Object.assign(G, { storyCart: saved.storyCart, conductor: saved.conductor, storyBeam: saved.storyBeam }); delete G.__lamp; delete G.__cpart; D.spr = saved.spr; D.text = saved.text; K.spark = saved.spark; D.use(real); }
    out.imgs = [...imgs.keys()];
    return out;
  }, [SX, SY, SW, SH, RIDE_T, GO_T, CKX, CKY]);
  await browser.close();
  r.T = RIDE_T; r.GO_T = GO_T;
  fs.writeFileSync(path.join(OUT, 'cap.bin'), v8.serialize(r));
  console.log('select: bg', Object.keys(r.bg).length, 'tk', Object.keys(r.tk).length, 'imgs', r.imgs.length,
    'ride objs/frame', r.ride.map(m => Math.max(...m.frames.map(f => f.length))).join(','), 'beams/frame', r.ride.map(m => Math.max(...m.beams.map(f => f.length))).join(','));
})();
