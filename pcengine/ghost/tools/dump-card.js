// GHOST TRAIN (PC Engine): the pieces of the screens between rides (game.js drawClear: the bulb sign on its chains,
// Fuwarin the conductor, the rubber stamp, the twinkles; BBCard's discs and rings), drawn by the browser version's own
// code into canvases and read back as palette letters (build/art/card.json).
//   signs[text]: the board at 0,0 (px, pw, ph: where the browser puts it, its box): dim / lit / hot (every letter in that
//     style, every bulb out) and b0 b1 b2 (only the bulbs of phase k % 3 lit), each rows of letters ('.' clear)
//   ui[name]: [x of the anchor in the picture, y, rows]: sprites of their own (tools/sprites.py's second group)
//   masks[name]: rows of '#' (a disc or ring of BBCard, its centre at the middle)
//     node pcengine/ghost/tools/dump-card.js
'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const P = await open();
  const r = await P.pg.evaluate(() => {
    const G = BBX.game, K = BBCard, S0 = G.S, inv = {};
    for (const k in BB.PAL) inv[parseInt(BB.PAL[k].slice(1, 7), 16)] = k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
    const read = (g, x, y, w, h) => { const d = g.getImageData(x, y, w, h).data, rows = []; for (let yy = 0; yy < h; yy++) { let s = ''; for (let xx = 0; xx < w; xx++) { const p = (yy * w + xx) * 4; s += d[p + 3] < 250 ? '.' : (inv[(d[p] << 16) | (d[p + 1] << 8) | d[p + 2]] || '?'); } rows.push(s); } return rows; };
    const draw = (w, h, f) => { const [c, g] = cv(w, h); const o = BB.D.use(g); try { f(g); } finally { BB.D.use(o); } return g; };
    const out = { signs: {}, ui: {}, masks: {} };
    G.S = { frame: 0, t: 0 };
    // the signs: the board's top at y 40 (its chains apart)
    const PYS = 40;
    for (const txt of ['STAGE CLEAR', 'PARADE OVER']) {
      const n = txt.length, lit = (t) => ({ s: 2, padX: 32, chains: false, on0: t - 40 - 3 * n });
      let box;
      const shot = (o, t) => { let b; const g = draw(320, 120, () => { b = G.bulbSign(txt, PYS, t, o); }); box = b; return g; };
      const hot = { s: 2, bulb: 1.8, fill: ['D'], ol: 'l' };
      const V = {
        dim: shot({ s: 2, padX: 32, chains: false, on0: 1e6, bulbOff: () => true }, 0),
        lit: shot(Object.assign(lit(0), { bulbOff: () => true }), 0),
        hot: shot(Object.assign(lit(0), { bulbOff: () => true, lit: hot }), 0),
      };
      // bulb k is lit when (k + (t >> 2)) % 3 != 0: phase p alone, with t >> 2 = c, (p + c) % 3 = 1
      for (let p = 0; p < 3; p++) { const c = (1 - p + 3) % 3; V['b' + p] = shot({ s: 2, padX: 32, chains: false, on0: 1e6, bulbOff: (k) => k % 3 !== p }, c * 4); }
      const W = box.pw + 2, H = box.ph + 4, S = { px: box.px, pw: box.pw, ph: box.ph };
      for (const k in V) S[k] = read(V[k], box.px, PYS, W, H);
      out.signs[txt] = S;
    }
    // the chain: 32 rows of it hanging from a board at y 40 (its links every 4 px, from py - 2 up)
    { let b; const g = draw(320, 120, () => { b = G.bulbSign('STAGE CLEAR', 60, 0, { s: 2, padX: 32, on0: 1e6 }); });
      out.ui.chain = [1, 32, read(g, b.px + 18 - 1, 60 - 32, 3, 32)]; }
    // Fuwarin's conductor things (game.js conductor, facing right): the cap (moves with her bob) and the ticket punch,
    // open and shut; her body is the sheet sprite
    { const ga = G.ghostAt; G.ghostAt = () => {};
      try {
        // (bob 0: sin(t / 9 + 5.1) = 0 → t = 9 (π · 2 − 5.1))
        const t0 = Math.round(9 * (Math.PI * 2 - 5.1));
        for (const punch of [0, 1]) {
          const g = draw(64, 64, () => G.conductor(32, 32, t0, !!punch, true));
          if (!punch) out.ui.ccap = [32 - 25, 32 - 8 - 4 - 20, read(g, 25, 20, 16, 12)];
          out.ui['cpunch' + punch] = [32 - 30, 32 - 30, read(g, 30, 30, 16, 8)];
        }
      } finally { G.ghostAt = ga; } }
    // the rubber stamps, over the ticket's paper (drawClear: rotated -0.1, scaled 1 + (1 - k) · 1.4, 0.6 → 0.9 opaque),
    // at three sizes for the slam
    for (const [nm, st] of [['stampnm', 'NO MISS'], ['stamppf', 'PERFECT!']]) for (const [si, sc, al] of [[0, 1.4, 0.7], [1, 1, 0.9]]) {
      const w = BB.D.tw(st) + 14, Wc = 200, Hc = 80;
      const g = draw(Wc, Hc, (g) => {
        g.fillStyle = BB.PAL['D']; g.fillRect(0, 0, Wc, Hc);
        g.save(); g.translate(100, 40); g.rotate(-0.1); g.scale(sc, sc); g.globalAlpha = al;
        BB.D.frame(-w / 2, -8, w, 16, 'q'); BB.D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); BB.D.text(st, 0, -3, 'q', { a: 'c', sh: false });
        g.restore();
      });
      // (the rotation blends the stamp's edges into the paper: a pixel more stamp than paper is the stamp, in the palette
      //  colour nearest its ink over the paper at this opacity; the paper is clear)
      const d = g.getImageData(0, 0, Wc, Hc).data, hx = (c) => { const v = parseInt(BB.PAL[c].slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
      const pa = hx('D'), ink = hx('q'), mix = ink.map((v, i) => pa[i] + (v - pa[i]) * al);
      let ic = 'q', bd = 1e9; for (const k in BB.PAL) { const v = hx(k), e = v.reduce((a, x, i) => a + (x - mix[i]) ** 2, 0); if (e < bd) { bd = e; ic = k; } }
      const L2 = ink.reduce((a, x, i) => a + (x - pa[i]) ** 2, 0);
      let x0 = Wc, y0 = Hc, x1 = 0, y1 = 0; const px = [];
      for (let y = 0; y < Hc; y++) { const row = []; for (let x = 0; x < Wc; x++) { const p = (y * Wc + x) * 4, t = [0, 1, 2].reduce((a, i) => a + (d[p + i] - pa[i]) * (ink[i] - pa[i]), 0) / L2 / al, on = t >= 0.5;
        row.push(on ? ic : '.'); if (on) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } px.push(row); }
      out.ui[nm + si] = [100 - x0, 40 - y0, px.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1).join(''))];
    }
    // the twinkles round the sign (K.spark r 2 and 1, 'l' with 'm')
    for (const rr of [1, 2]) { const g = draw(8, 8, () => K.spark(3, 3, rr, 'l', 'm')); out.ui['spark' + rr] = [3, 3, read(g, 0, 0, 8, 8)]; }
    // the sheet ghost again, in the screens' own palettes (not dimmed with the ride's)
    for (const f of [0, 1]) { const g = draw(16, 16, () => BB.D.spr('sheet' + f, 0, 0)); out.ui['usheet' + f] = [0, 0, read(g, 0, 0, 16, 16)]; }
    // the torn ring round a hole just punched (drawClear: 'E', radius 3 + (ago >> 1)), a sprite over the ticket's BG
    for (const rr of [3, 4, 5]) { const g = draw(17, 17, () => K.ring(8, 8, rr, 'E')); out.ui['tear' + rr] = [8, 8, read(g, 0, 0, 17, 17)]; }
    // discs and rings (the holes the conductor punches)
    for (const [nm, f] of [['disc2', (g) => K.disc(8, 8, 2, '1')], ['disc3', (g) => K.disc(8, 8, 3, '1')], ['ring2', (g) => K.ring(8, 8, 2, '1')], ['ring3', (g) => K.ring(8, 8, 3, '1')], ['ring4', (g) => K.ring(8, 8, 4, '1')], ['ring5', (g) => K.ring(8, 8, 5, '1')]]) {
      const g = draw(17, 17, f); out.masks[nm] = read(g, 0, 0, 17, 17).map((s) => s.replace(/[^.]/g, '#'));
    }
    // the stage card's bulb letters (drawIntro's sign at the PC Engine's size: bulbSign s 2, lit), one 16 × 16 picture a
    // letter (its body 14 × 14 at 1, 1, the outline round it): tools/cardsign.py makes them the ROM's glyphs
    out.glyphs = {};
    for (const ch of 'STAGEBONU0123456789-') {
      const g = draw(20, 20, () => K.big(ch, 1, 1, { s: 2, bulb: 1.8, fill: ['l'], hi: 'D', ol: 'n' }));
      out.glyphs[ch] = read(g, 0, 0, 16, 16);
    }
    G.S = S0;
    return out;
  });
  let bad = 0; const chk = (nm, rows) => { if (rows.join('').includes('?')) { console.log('off-palette pixels in', nm); bad++; } };
  for (const t in r.signs) for (const k of ['dim', 'lit', 'hot', 'b0', 'b1', 'b2']) chk(t + ' ' + k, r.signs[t][k]);
  for (const k in r.ui) chk(k, r.ui[k][2]);
  fs.writeFileSync(path.join(OUT, 'card.json'), JSON.stringify(r));
  console.log('card: signs', Object.keys(r.signs).length, 'ui', Object.keys(r.ui).length, bad ? `(${bad} with off-palette pixels)` : '');
  await P.close();
})();
