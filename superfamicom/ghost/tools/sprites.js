// GHOST TRAIN (SFC): draw the sprites with the browser game's own code (sprites.js through BB.D.spr, game.js shapes)
// and save every frame the Super Famicom shows: build/spr/<group>.json = [{ k: key, w, h, ox, oy, b64 (RGBA) }]
// (ox, oy) = where the actor's origin is inside the picture. tools/sprpack.js turns them into OBJ tiles.
// usage: NODE_PATH=$(npm root -g) node tools/sprites.js
const fs = require('fs'), path = require('path');
const { open } = require('./page');
const OUT = path.join(__dirname, '../build/spr');

// each group: a function run in the page: draw(g, key) for every key; the canvas is 96×96 with the origin at (48, 56)
const GROUPS = {
  // the cart's three layers, at each lean (ang = k × 0.09, k = -11 … 11, as game.js drawCart rounds it)
  stella: `(() => { const out = []; for (let k = -11; k <= 11; k++) for (const v of ['lumi', 'lumi_blink', 'lumi_jump', 'lumi_jump_blink', 'lumi_ouch']) for (const b of (v.startsWith('lumi_jump') ? [-1] : v === 'lumi_ouch' ? [0] : [0, 1]))
      out.push({ key: v + ':' + k + ':' + b, draw: (g) => { g.translate(0, -7); g.rotate(k * 0.09); BB.D.spr(v, -15, -21 + b); } }); return out; })()`,
  cart: `(() => { const out = []; for (let k = -11; k <= 11; k++) for (const w of [0, 1]) out.push({ key: 'cart' + w + ':' + k, draw: (g) => { g.translate(0, -7); g.rotate(k * 0.09); BB.D.spr('cart' + w, -16, -7); } }); return out; })()`,
  // the arm and the flashlight, about the shoulder, at the absolute aim (16 steps over AIM.u … AIM.d); lit / unlit
  arm: `(() => { const out = []; for (let i = 0; i < 16; i++) for (const lit of [0, 1]) { const a = -0.72 + (0.32 + 0.72) * i / 15;
      out.push({ key: 'arm' + i + ':' + lit, draw: (g) => { const ex = Math.cos(a) * 9, ey = Math.sin(a) * 9; GT.line(g, 0, 0, ex, ey, 'm', 2); GT.line(g, 0, 1, ex, ey + 1, 'n');
        GT.Rrot(g, ex, ey, a, -1, -2, 6, 4, '1'); GT.Rrot(g, ex, ey, a, 0, -1, 4, 2, '8'); GT.Rrot(g, ex, ey, a, 4, -2, 2, 4, lit ? 'l' : '9'); } }); } return out; })()`,
  // the ghosts: each face's frames about its centre (game.js drawGhost: x - w, y - w; the imp 6 higher), and the lit
  // face shrinking as it is caught (scale k, drawn at x - 8k)
  ghosts: `(() => { const out = [], W = { sheet: 8, pop: 4, imp: 6, peek: 8, bal: 6, splash: 6, comet: 5, frame: 8, spider: 6 };
      for (const k in W) { const w = W[k], dy = k === 'imp' ? -6 : 0;
        for (const f of ['0', '1', '_lit']) if (BB.SPR[k + f]) out.push({ key: k + f, draw: () => BB.D.spr(k + f, -w, -w + dy) });
        for (const s of [0.75, 0.5, 0.3]) out.push({ key: k + '_c' + s, draw: () => BB.D.spr(k + '_lit', -8 * s, -8 * s, { s }) }); }
      return out; })()`,
  life: `[{ key: 'life', draw: () => BB.D.spr('life', 0, 0) }]`,
  items: `[['ticket', -4, -3], ['ticket1', -4, -3], ['battery', -4, -6], ['candy', -6, -6], ['apple', -5, -6]].map(([n, x, y]) => ({ key: n, draw: () => BB.D.spr(n, x, y) }))`,
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  const want = process.argv.slice(2);
  for (const name of Object.keys(GROUPS)) {
    if (want.length && !want.includes(name)) continue;
    const frames = await page.evaluate((src) => {
      // game.js keeps its drawing helpers private: the few the frames need, the same code
      const PAL = BB.PAL;
      window.GT = window.GT || {
        R(g, x, y, w, h, c) { g.fillStyle = PAL[c] || c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
        // a rectangle in a frame turned by a about (ox, oy), filled pixel by pixel (no antialiased edges: the dots a
        // rotated fillRect covers by more than half)
        Rrot(g, ox, oy, a, x, y, w, h, c) { g.fillStyle = PAL[c] || c; const ca = Math.cos(a), sa = Math.sin(a);
          for (let py = -20; py <= 20; py++) for (let px = -20; px <= 20; px++) { const dx = px + 0.5 - ox, dy = py + 0.5 - oy, u = dx * ca + dy * sa, v = -dx * sa + dy * ca; if (u >= x && u < x + w && v >= y && v < y + h) g.fillRect(px, py, 1, 1); } },
        line(g, x0, y0, x1, y1, c, w) { g.fillStyle = PAL[c] || c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; w = w || 1; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w, w); } },
      };
      const list = eval(src), res = [];
      const c = document.createElement('canvas'); c.width = 96; c.height = 96; const g = c.getContext('2d');
      for (const f of list) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96); g.imageSmoothingEnabled = false;
        g.translate(48, 56); const old = BB.D.use(g); f.draw(g); BB.D.use(old);
        const d = g.getImageData(0, 0, 96, 96).data;
        let x0 = 96, y0 = 96, x1 = -1, y1 = -1;
        for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (d[(y * 96 + x) * 4 + 3] >= 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 < 0) { res.push({ k: f.key, w: 0, h: 0, ox: 0, oy: 0, b64: '' }); continue; }
        const w = x1 - x0 + 1, h = y1 - y0 + 1, im = g.getImageData(x0, y0, w, h).data;
        let s = ''; for (let i = 0; i < im.length; i++) s += String.fromCharCode(im[i]);
        res.push({ k: f.key, w, h, ox: 48 - x0, oy: 56 - y0, b64: btoa(s) });
      }
      return res;
    }, GROUPS[name]);
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(frames));
    console.log(name, frames.length, 'frames');
  }
  await browser.close();
})();
