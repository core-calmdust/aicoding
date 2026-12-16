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
    rep('BB.add(G);', 'window.__GTD = { R, disc, line, poly, opoly, D, gearCanvas, fill }; BB.add(G);');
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
  // ---- KING CUCKOO (clock): game.js drawCuckoo taken apart. The body: the house
  // (baked), the door shut or open, the dial's face with its eyes (amber / red when angry or
  // chiming) but without its hands. The rest are small sprites: the hands, the pendulum's rod (by angle) and bob, the
  // bob's glow (dithered), the weights on their chains, the dancers, the crown's twinkle, the cuckoo coming out, the
  // cogs, the "LIGHT IT!" pointer.
  const clock = await page.evaluate(() => {
    const G = BBX.game; G.newGame('normal'); const S = G.S; S.stage = 7; G.loadStage(true);
    const { R, disc, line, poly, D, gearCanvas, fill } = window.__GTD;
    const body = [], sm = [], W = 200, H = 220, X0 = 100, Y0 = 70;
    const grab = (key, draw, w, h, ox, oy) => window.__grab((g, X, Y) => draw(g, X, Y), w || W, h || H, ox == null ? X0 : ox, oy == null ? Y0 : oy, key);
    // the dithered glow (game.js glow: a soft disc added with 'screen'): kept where its strength beats a 4×4 Bayer
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const dglow = (g, x, y, r, c, a) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.sqrt(dx * dx + dy * dy) / r; if (d >= 1) continue;
      const v = a * (1 - d) * (1 - d) * 1.6; if (v * 16 > BAY[((y + dy) & 3) * 4 + ((x + dx) & 3)] + 0.5) R(g, x + dx, y + dy, 1, 1, c); } };
    const fl = 0;   // (the hit flash: OBJ palette 5 swapped for a white one, spec §14)
    // (the ghostly glow round it, a sparse dither ring, is left out: its 9 more cells do not fit the slots beside the
    // hands, the pendulum and the weights)
    for (const eye of [0, 1]) for (const door of [0, 1]) body.push(grab(`c:${eye}:${door}`, (g, x, y) => {
      g.drawImage(G.baked(fl ? 'cuckooF' : 'cuckoo', 120, 104, 60, 34, (h, cx, cy) => G.cuckooHouse(h, cx, cy, fl)), x - 60, y - 34);
      R(g, x - 6, y + 1, 12, 12, '1'); R(g, x - 5, y + 2, 10, 10, door ? '0' : 'F');
      if (!door) { R(g, x - 1, y + 2, 1, 10, '1'); R(g, x - 4, y + 6, 1, 2, 'n'); R(g, x + 2, y + 6, 1, 2, 'n'); }
      const dx0 = x, dy0 = y + 31;
      disc(g, dx0, dy0, 13, '1'); disc(g, dx0, dy0, 12, 'n'); disc(g, dx0, dy0, 10, fl ? '7' : 'D'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(g, Math.round(dx0 + Math.cos(a) * 8.5), Math.round(dy0 + Math.sin(a) * 8.5), 1, 1, 'F'); }
      const ec = eye ? 'p' : 'q';
      poly(g, [[dx0 - 8, dy0 - 4], [dx0 - 2, dy0 - 1], [dx0 - 3, dy0 + 2], [dx0 - 8, dy0 + 1]], '1'); poly(g, [[dx0 + 8, dy0 - 4], [dx0 + 2, dy0 - 1], [dx0 + 3, dy0 + 2], [dx0 + 8, dy0 + 1]], '1');
      R(g, dx0 - 6, dy0 - 1, 3, 2, ec); R(g, dx0 + 4, dy0 - 1, 3, 2, ec); R(g, dx0 - 6, dy0 - 1, 1, 1, 'l'); R(g, dx0 + 4, dy0 - 1, 1, 1, 'l');
      R(g, dx0 - 5, dy0 + 4, 11, 4, '1'); for (let i = 0; i < 4; i++) { R(g, dx0 - 4 + i * 3, dy0 + 4, 2, 2, '7'); R(g, dx0 - 3 + i * 3, dy0 + 6, 1, 2, '7'); }
    }));
    // the hands (16 angles each), about the dial's centre; the minute hand carries the hub
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
      sm.push(grab('mh' + i, (g, x, y) => { line(g, x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, '1'); R(g, x, y, 1, 1, 'n'); }, 40, 40, 20, 20));
      sm.push(grab('hh' + i, (g, x, y) => line(g, x, y, x + Math.cos(a) * 6, y + Math.sin(a) * 6, '1', 2), 40, 40, 20, 20)); }
    // the pendulum's rod: a 16 px stretch of it about its middle, at 12 slants over −0.95 … 0.95 (three of them are put
    // end to end from the pivot); the bob (live, dark, lit, wincing)
    for (let i = 0; i < 12; i++) { const a = -0.95 + i / 11 * 1.9, sx = Math.sin(a), cy = Math.cos(a);
      sm.push(grab('rod' + i, (g, x, y) => { line(g, x - sx * 8, y - cy * 8, x + sx * 8, y + cy * 8, '1', 2); line(g, x - sx * 8, y - cy * 8, x + sx * 8, y + cy * 8, 'F'); }, 40, 40, 20, 20)); }
    // (live: with its glow behind it, game.js glow(): one sprite group fewer to draw)
    for (const [k, live, fl, hit] of [['bl', 1, 0, 0], ['bw', 1, 0, 1], ['bf', 1, 1, 1], ['bd', 0, 0, 0], ['be', 0, 0, 1]]) sm.push(grab(k, (g, bx, by) => {
      if (live) { dglow(g, bx, by, 24, 'm', 0.5); dglow(g, bx, by, 14, 'l', 0.45); }
      disc(g, bx, by, 9, '1'); disc(g, bx, by, 8, fl ? '7' : live ? 'm' : 'F'); disc(g, bx - 2, by - 2, 4, fl ? '7' : live ? 'l' : 'n'); disc(g, bx + 2, by + 3, 3, live ? 'n' : 'f');
      if (hit) { R(g, bx - 4, by - 1, 3, 1, '1'); R(g, bx + 2, by - 1, 3, 1, '1'); R(g, bx - 1, by + 3, 3, 1, '1'); }
      else { R(g, bx - 4, by - 2, 2, 3, '1'); R(g, bx + 2, by - 2, 2, 3, '1'); R(g, bx - 1, by + 2, 3, 3, '1'); R(g, bx, by + 3, 1, 1, live ? 'q' : 'e'); }
    }, 64, 64, 32, 32));
    // a weight on its chain: the chain from 54 below the house's origin (at its longest, the cone bobbing −3 … 3 hides
    // the rest of it), and the cone with its cap (drawn in front of the chain, 16 + d below its top): both weights
    // share the two pictures
    // (16 px: down to the cap at its lowest; its dark links in the outline colour '1', so that it is one sprite of
    // palette A)
    sm.push(grab('wc', (g, x, y) => { for (let yy = y; yy < y + 16; yy += 3) { R(g, x, yy, 1, Math.min(2, y + 16 - yy), '8'); if (yy + 2 < y + 16) R(g, x, yy + 2, 1, 1, '1'); } }, 32, 32, 16, 4));
    sm.push(grab('wk', (g, x, wy) => { R(g, x - 1, wy - 3, 3, 3, '9');
      g.drawImage(G.baked('pinecone', 12, 22, 6, 0, (h, cx) => G.pineCone(h, cx, 0)), x - 6, wy); }, 32, 48, 16, 8));
    // a dancer, the crown's twinkle
    sm.push(grab('dn', (g, fx, fy) => { R(g, fx - 2, fy - 7, 5, 6, '1'); R(g, fx - 1, fy - 7, 3, 5, '7'); R(g, fx - 2, fy - 2, 5, 1, '6'); R(g, fx - 1, fy - 5, 1, 1, '1'); R(g, fx + 1, fy - 5, 1, 1, '1'); R(g, fx - 1, fy - 1, 3, 1, '8'); }, 16, 16, 8, 10));   // (its feet '8' for the browser's '9': one sprite of palette A)
    sm.push(grab('tw', (g, x, y) => { R(g, x - 1, y, 3, 1, '7'); R(g, x, y - 1, 1, 3, '7'); }, 16, 16, 8, 8));
    // the cuckoo (its beak shut or open) put out of its door by `out` px, and its perch (out 2 … 14) about the door (X, y)
    for (let out = 2; out <= 14; out += 2) sm.push(grab('pr' + out, (g, X, y) => { for (let k = 0; k < out; k += 3) R(g, X - k, y + 9 + ((k / 3) & 1), 2, 1, '9'); }, 40, 32, 24, 8));
    for (const op of [0, 1]) sm.push(grab('bd' + op, (g, X, y) => {
      const cx0 = X;
      R(g, cx0 - 10, y - 1, 16, 13, '1'); R(g, cx0 - 9, y, 14, 11, '7'); R(g, cx0 - 9, y + 8, 14, 3, '6'); R(g, cx0 + 2, y - 4, 3, 4, '1'); R(g, cx0 + 3, y - 3, 1, 3, '7'); R(g, cx0 - 1, y - 3, 3, 4, '1'); R(g, cx0, y - 2, 1, 3, '7');
      R(g, cx0 - 7, y + 2, 3, 3, '1'); R(g, cx0 - 6, y + 3, 1, 1, 'p'); poly(g, [[cx0 - 10, y + 4], [cx0 - 19, y + 3 - op * 3], [cx0 - 10, y + 7]], 'n'); poly(g, [[cx0 - 10, y + 7], [cx0 - 17, y + 10 + op * 3], [cx0 - 10, y + 9]], 'o'); R(g, cx0 + 4, y + 6, 4, 3, '6');
      R(g, cx0 - 9, y - 3, 7, 3, '1'); R(g, cx0 - 8, y - 2, 5, 1, 'm'); for (const k of [0, 2, 4]) { R(g, cx0 - 9 + k, y - 6, 3, 3, '1'); R(g, cx0 - 8 + k, y - 5, 1, 3, k === 2 ? 'l' : 'm'); } R(g, cx0 - 6, y - 2, 1, 1, 'q');
    }, 64, 40, 40, 10));
    // a cog (game.js drawShot 'cog': 8 turns of gearCanvas), its centre 9 above its foot; its light bar (0-6 of 6)
    for (let i = 0; i < 8; i++) sm.push(grab('cog' + i, (g, x, y) => { const im = gearCanvas(8, 8, 4, i / 8 * Math.PI * 2 / 4, ['1', 'm', 'l', 'n']); g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - 9 - im.height / 2)); }, 40, 40, 20, 28));
    for (let c = 0; c <= 6; c++) sm.push(grab('cb' + c, (g, x, y) => { R(g, x - 5, y - 20, 10, 2, '1'); if (c) R(g, x - 5, y - 20, Math.round(10 * c / 6), 2, 'l'); }, 32, 40, 16, 28));
    // the pointer at the bob (drawStage: at bob − 13, blinking) and its LIGHT IT!
    sm.push(grab('ptr', (g, x, y) => { const tx = x, ty = y;
      fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
      fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
      R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm'); }, 40, 32, 24, 16));
    sm.push(grab('lit', (g, x, y) => { const o = D.use(g); D.text('LIGHT IT!', x, y, 'm', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    sm.push(grab('ck', (g, x, y) => { const o = D.use(g); D.text('CUCKOO!', x, y, 'l', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    // the battery's canopy (as Mr. Midnight's)
    for (const k of [0, 1]) sm.push(grab('cell' + k, (g, X, Y) => { line(g, X, Y - 14, X - 6, Y - 6, '8'); line(g, X, Y - 14, X + 6, Y - 6, '8'); disc(g, X, Y - 16, 6, k ? '7' : 'D'); }, 32, 40, 16, 28));
    return { body, sm };
  });
  fs.writeFileSync(path.join(OUT, 'boss-clock.json'), JSON.stringify(clock.body));
  fs.writeFileSync(path.join(OUT, 'boss-clock-sm.json'), JSON.stringify(clock.sm));
  console.log('clock: poses', clock.body.length, 'small', clock.sm.length);
  await browser.close();
})();
