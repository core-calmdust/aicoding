// GHOST TRAIN (SFC): take the bosses out of the browser game (game.js drawMidnight …), claude/sfc-ghost-spec.md §14.
//   build/spr/boss-<k>.json     the body's poses: [{ k: key, w, h, ox, oy, b64 (RGBA) }], (ox, oy) = the boss's own
//                               (x, y) in the picture, as sprites.js. tools/bosspack.js cuts them into 16×16 pieces.
//   build/spr/boss-<k>-sm.json  its small separate sprites (balls, the wind-up, the hat …), the same form
// The flutter of capes and tails runs on its own clock in the browser (sin(f / 9), sin(f / 8 + i …)); here it is put
// on a loop of NPH phases (the same shapes, on one period), so a few poses cover it.
// usage: NODE_PATH=$(npm root -g) node tools/extract-boss.js
const fs = require('fs'), path = require('path');
const { open } = require('./page');
const OUT = path.join(__dirname, '../build/spr');
const NPH = 6;

const XF = {
  'ghost/game.js': (s) => {
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('extract-boss: game.js changed, not found: ' + a); s = s.replace(a, b); };
    // MR. MIDNIGHT: no aura (a canvas haze; the colour math is the flashlight's), the flutter on the loop, the hat's
    // tilt from outside, and the hat left out when asked (__nohat: drawn as its own sprites while raised)
    rep(/haze\(g, x, y \+ 38[^\n]*\n/.exec(s)[0], '\n');
    rep('const f = this.S.frame, w = Math.sin(f / 9), w2 = Math.sin(f / 9 + 1.3);', 'const f = this.S.frame, w = Math.sin(window.__ph), w2 = Math.sin(window.__ph + 1.3);');
    rep('Math.sin(f / 8 + i * 1.7)', 'Math.sin(window.__ph + i * 1.7)');
    rep('tl = open ? Math.sin(f / 7) * 1.5 : 0;', 'tl = open ? window.__tl : 0; if (!window.__nohat) {');
    rep("R(g, x - 21, hy + 3, 42, 5, '1'); R(g, x - 20, hy + 4, 40, 2, '2'); R(g, x - 22, hy + 2, 3, 2, '1'); R(g, x + 19, hy + 2, 3, 2, '1');",
      "R(g, x - 21, hy + 3, 42, 5, '1'); R(g, x - 20, hy + 4, 40, 2, '2'); R(g, x - 22, hy + 2, 3, 2, '1'); R(g, x + 19, hy + 2, 3, 2, '1'); }");
    // the drawing helpers for the small sprites
    rep('BB.add(G);', 'window.__GTD = { R, disc, line }; BB.add(G);');
    return s;
  },
};

// in the page: grab(draw, W, H, X, Y) → the picture cropped to what was drawn, with the origin (X, Y) as (ox, oy)
const GRAB = `window.__grab = (draw, W, H, X, Y, key) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const old = BB.D.g; BB.D.g = g; try { draw(g, X, Y); } finally { BB.D.g = old; }
  const d = g.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] >= 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { k: key, w: 0, h: 0, ox: 0, oy: 0, b64: '' };
  const w = x1 - x0 + 1, h = y1 - y0 + 1, im = g.getImageData(x0, y0, w, h).data;
  let s = ''; for (let i = 0; i < im.length; i += 0x8000) s += String.fromCharCode.apply(null, im.subarray(i, i + 0x8000));
  return { k: key, w, h, ox: X - x0, oy: Y - y0, b64: btoa(s) };
};`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open(XF);
  await page.evaluate(GRAB);
  // ---- MR. MIDNIGHT (ring) ----
  const ring = await page.evaluate((NPH) => {
    const G = BBX.game; G.newGame('normal'); const S = G.S; S.stage = 3; G.loadStage(true);
    S.shots = [{ k: 'ball' }];                      // (the juggling balls are their own sprites)
    const body = [], sm = [];
    const B = { wind: 0, dead: false };
    const pose = (key, f, ph, open, fl, nohat) => body.push(window.__grab((g, X, Y) => { S.frame = f; window.__ph = ph; window.__tl = 0; window.__nohat = nohat; G.drawMidnight(g, X, Y, B, open, 10, fl); }, 160, 200, 80, 90, key));
    for (let k = 0; k < NPH; k++) {
      const ph = k / NPH * Math.PI * 2;
      // hat down: the eyes glow in two shades ((f >> 3) & 1); hit: the face lit
      for (const eye of [0, 1]) for (const fl of [0, 1]) pose(`c:${k}:${eye}:${fl}`, eye * 8, ph, false, !!fl, false);
      // hat raised: the roar's three sizes (5 + |sin(f / 6)| × 2: f = 0, 3, 9 give 5, 6, 7)
      for (const m of [0, 1, 2]) for (const fl of [0, 1]) pose(`o:${k}:${m}:${fl}`, [0, 3, 9][m], ph, true, !!fl, true);
    }
    // the raised hat (hy = y − 22 − 10 here) at five tilts: drawn with the open pose, cropped above the collar
    for (const [i, tl] of [-1.5, -0.75, 0, 0.75, 1.5].entries()) sm.push(window.__grab((g, X, Y) => {
      S.frame = 0; window.__ph = 0; window.__tl = tl; window.__nohat = false; G.drawMidnight(g, X, Y, B, true, 10, false);
      g.clearRect(0, Y - 20, 160, 200);
    }, 160, 200, 80, 90, 'hat' + i));
    const { R, disc } = window.__GTD;
    // the juggling balls (k = colour) and their wind-up glow; a thrown ball (game.js drawShots 'ball')
    for (const [i, c] of [...'pmx'].entries()) {
      sm.push(window.__grab((g, X, Y) => { disc(g, X, Y, 3, '1'); disc(g, X, Y, 2, c); R(g, X - 1, Y - 1, 1, 1, '7'); }, 24, 24, 12, 12, 'jb' + i));
      for (const gl of ['l', 'm']) sm.push(window.__grab((g, X, Y) => { disc(g, X, Y, 5, gl); disc(g, X, Y, 3, '1'); disc(g, X, Y, 2, c); R(g, X - 1, Y - 1, 1, 1, '7'); }, 24, 24, 12, 12, 'jw' + i + gl));
      sm.push(window.__grab((g, X, Y) => { disc(g, X, Y, 4, '1'); disc(g, X, Y, 3, c); R(g, X - 1, Y - 2, 2, 1, '7'); }, 24, 24, 12, 12, 'shot' + i));
    }
    // the wind-up's "!" over his hand
    for (const k of [0, 1]) sm.push(window.__grab((g, X, Y) => { disc(g, X, Y, 7, '1'); disc(g, X, Y, 6, k ? 'q' : 'p'); R(g, X - 1, Y - 4, 3, 5, '7'); R(g, X - 1, Y + 2, 3, 2, '7'); }, 24, 24, 12, 12, 'bang' + k));
    // where a ball will come down: the blinking target on the track, its arrow bobbing 2 px (on = (f >> 2) & 1)
    for (const on of [0, 1]) for (const bob of [0, 1]) sm.push(window.__grab((g, X, Y) => {
      const c1 = on ? 'l' : 'q', c2 = on ? 'q' : 'l', ty = Y - 2, tx = X, by = ty - 10 - bob * 2;
      for (let k = -8; k <= 8; k += 2) R(g, tx + k, ty - (Math.abs(k) > 5 ? 0 : 1), 2, 1, (k >> 1) & 1 ? c1 : c2);
      R(g, tx - 5, ty + 1, 11, 1, '1');
      R(g, tx - 4, by, 9, 2, '1'); R(g, tx - 3, by, 7, 1, c1); R(g, tx - 2, by + 2, 5, 2, '1'); R(g, tx - 1, by + 2, 3, 1, c1); R(g, tx, by + 4, 1, 1, c1);
    }, 32, 32, 16, 24, 'mark' + on + bob));
    // a battery let down on a little parachute when the light runs low (game.js drawShot 'cell'; the battery itself is
    // the item's frame): the canopy's two shades ((f >> 3) & 1)
    for (const k of [0, 1]) sm.push(window.__grab((g, X, Y) => { const { line } = window.__GTD; line(g, X, Y - 14, X - 6, Y - 6, '8'); line(g, X, Y - 14, X + 6, Y - 6, '8'); disc(g, X, Y - 16, 6, k ? '7' : 'D'); }, 32, 40, 16, 28, 'cell' + k));
    return { body, sm };
  }, NPH);
  fs.writeFileSync(path.join(OUT, 'boss-ring.json'), JSON.stringify(ring.body));
  fs.writeFileSync(path.join(OUT, 'boss-ring-sm.json'), JSON.stringify(ring.sm));
  console.log('ring: poses', ring.body.length, 'small', ring.sm.length);
  await browser.close();
})();
