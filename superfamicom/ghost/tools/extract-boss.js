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
    // THUNDERHEAD: the rain, the heart and the strikes are sprites of their own (drawn by boss.s); the heart's glow
    // stays in the body (__hglow), its core is a small picture at a set colour and turn (__hk, __ha)
    rep("fill(g, '3'); for (let i = 0; i < 40; i++) {", "if (window.__rain) { fill(g, '3'); for (let i = 0; i < 40; i++) {");
    rep("g.fillRect(rx - ((ry - y) >> 3), ry, 1, 4); }", "g.fillRect(rx - ((ry - y) >> 3), ry, 1, 4); } }");
    // (the heart is bared a moment at each call since 2026-12-19, B.open / op: taken out here whole, as before)
    rep("const op = B.dead ? 1 : ", "const op = window.__heart ? 1 : B.dead ? 1 : ");
    rep("if (op > 0) { const hx = x, hy = y + 30, k = (f >> 2) & 1, r = Math.max(2, Math.round(9 * op)); glow(g, hx, hy, (30 + Math.sin(f / 5) * 3) * op, 'm', 0.5); disc(g, hx, hy, r + 1, '1');",
      "if (window.__hglow && (ch || B.dead)) glow(g, x, y + 30, 30 + Math.sin(f / 5) * 3, 'm', 0.5); if (window.__heart) { const hx = x, hy = y + 30, k = window.__hk, r = 9; disc(g, hx, hy, r + 1, '1');");
    rep("for (let i = 0; i < 4; i++) { const a = f / 7 + i * 1.57; line(g, hx + Math.cos(a) * 11", "for (let i = 0; i < 4; i++) { const a = window.__ha + i * 1.57; line(g, hx + Math.cos(a) * 11");
    // THE MANOR: the house taken apart (__mx): no fade (PalFade), the roof's sway from outside (__wob), the rooster on
    // the vane (__sw: null leaves it out), the smoke, the window's blink (__blink), the door's inside (__mdoor) and the
    // wheels (__mwheel) only when asked; the parts are cut out of the whole drawing by a clip
    rep('if (B.dead) { g.globalAlpha = 1 - fx; }', 'if (B.dead && !window.__mx) { g.globalAlpha = 1 - fx; }');
    rep('wob = run ? Math.sin(S.frame / 4) * 1.5 : 0;', 'wob = window.__mx ? window.__wob : run ? Math.sin(S.frame / 4) * 1.5 : 0;');
    rep('const sw = Math.round(Math.sin(S.frame / 23) * 2);', 'const sw = window.__mx ? window.__sw : Math.round(Math.sin(S.frame / 23) * 2); if (!window.__mx || window.__sw != null) {');
    rep("R(g, vx + 3 + sw, vy - 15, 1, 1, 'p'); }", "R(g, vx + 3 + sw, vy - 15, 1, 1, 'p'); } }");
    rep('if (!B.dead) for (let k = 0; k < 4; k++) { const t = (S.frame + k * 12) % 48', 'if (!B.dead && !window.__mx) for (let k = 0; k < 4; k++) { const t = (S.frame + k * 12) % 48');
    rep('g.globalAlpha = B.dead ? 1 - fx : 1;', 'g.globalAlpha = B.dead && !window.__mx ? 1 - fx : 1;');
    rep("(S.frame >> 4) % 3 === i ? 'm' : 'n'", "(window.__mx ? window.__blink : (S.frame >> 4) % 3) === i ? 'm' : 'n'");
    rep("if (B.st === 'door' && B.t > 40) { R(g, dx, dy, 20, 36, '0');", "if (window.__mx && !window.__mdoor) { R(g, dx, dy, 20, 36, window.__mdark ? '0' : 'e'); } else if (B.st === 'door' && B.t > 40) { R(g, dx, dy, 20, 36, '0');");
    rep('for (const wx of [x + 18, x + 78]) {', 'for (const wx of (window.__mx && !window.__mwheel ? [] : [x + 18, x + 78])) {');
    rep('for (let k = 0; k < 4; k++) line(g, wx, y + h - 6,', 'if (window.__mwheel !== 2) for (let k = 0; k < 4; k++) line(g, wx, y + h - 6,');
    rep('if (run && !B.dead) for (let k = 0; k < 3; k++)', 'if (run && !B.dead && window.__mwheel !== 2) for (let k = 0; k < 3; k++)');
    // the drawing helpers for the small sprites
    rep('BB.add(G);', 'window.__GTD = { R, disc, line, poly, opoly, D, gearCanvas, fill, dither, rgba, canvas }; BB.add(G);');
    return s;
  },
};

// in the page: grab(draw, W, H, X, Y) → the picture cropped to what was drawn, with the origin (X, Y) as (ox, oy)
const GRAB = `window.__grab = (draw, W, H, X, Y, key) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const old = BB.D.use(g); try { draw(g, X, Y); } finally { BB.D.use(old); }
  if (window.__qk) window.__quant(g, W, H, window.__qk, window.__qm);
  const d = g.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] >= 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { k: key, w: 0, h: 0, ox: 0, oy: 0, b64: '' };
  const w = x1 - x0 + 1, h = y1 - y0 + 1, im = g.getImageData(x0, y0, w, h).data;
  let s = ''; for (let i = 0; i < im.length; i += 0x8000) s += String.fromCharCode.apply(null, im.subarray(i, i + 0x8000));
  return { k: key, w, h, ox: X - x0, oy: Y - y0, b64: btoa(s) };
};
// __quant: what a soft light ('screen' glow, haze, a see-through fill) left between the palette's colours, as an ordered
// dither (4×4 Bayer, by the canvas's own pixel) between the two nearest of the keys allowed; part-covered pixels the same
// way between their colour and nothing
window.__quant = (g, W, H, keys, mix) => {
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], toRgb = k => String(BB.RGB[k]).split(',').map(Number);
  const exact = new Set(keys.map(k => toRgb(k).join(','))), rgb = (mix || keys).map(toRgb);   // (mix: the colours a blend is dithered from)
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, a = d[i + 3]; if (!a) continue;
    const th = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    if (a < 250) { if (a / 255 <= th) { d[i + 3] = 0; continue; } d[i] = d[i] * 255 / a; d[i + 1] = d[i + 1] * 255 / a; d[i + 2] = d[i + 2] * 255 / a; }
    d[i + 3] = 255;
    if (exact.has(d[i] + ',' + d[i + 1] + ',' + d[i + 2])) continue;
    // the pair of colours whose segment passes nearest the blend, and where along it
    const p = [d[i], d[i + 1], d[i + 2]];
    let best = 1e9, c = rgb[0];
    for (let u = 0; u < rgb.length; u++) for (let v = u; v < rgb.length; v++) {
      const a0 = rgb[u], e = [rgb[v][0] - a0[0], rgb[v][1] - a0[1], rgb[v][2] - a0[2]], ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
      const t = ee ? Math.max(0, Math.min(1, ((p[0] - a0[0]) * e[0] + (p[1] - a0[1]) * e[1] + (p[2] - a0[2]) * e[2]) / ee)) : 0;
      const q = [a0[0] + e[0] * t - p[0], a0[1] + e[1] * t - p[1], a0[2] + e[2] * t - p[2]], r = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + ee * 0.06;
      if (r < best) { best = r; c = t > th ? rgb[v] : a0; }
    }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  g.putImageData(im, 0, 0);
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
    window.__qk = null;
    sm.push(grab('lit', (g, x, y) => { const o = D.use(g); D.text('LIGHT IT!', x, y, 'm', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    sm.push(grab('ck', (g, x, y) => { const o = D.use(g); D.text('CUCKOO!', x, y, 'l', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    // the battery's canopy (as Mr. Midnight's)
    for (const k of [0, 1]) sm.push(grab('cell' + k, (g, X, Y) => { line(g, X, Y - 14, X - 6, Y - 6, '8'); line(g, X, Y - 14, X + 6, Y - 6, '8'); disc(g, X, Y - 16, 6, k ? '7' : 'D'); }, 32, 40, 16, 28));
    return { body, sm };
  });
  fs.writeFileSync(path.join(OUT, 'boss-clock.json'), JSON.stringify(clock.body));
  fs.writeFileSync(path.join(OUT, 'boss-clock-sm.json'), JSON.stringify(clock.sm));
  console.log('clock: poses', clock.body.length, 'small', clock.sm.length);

  // ---- THUNDERHEAD (storm): game.js drawThunder. The body: the cloud and its face, drifting (eyes amber, blinking) or
  // charging (lit paler, eyes yellow, the snarl glowing, the heart's glow through the rent), and fallen (the heart's
  // glow). Its soft lights are dithered into its colours (__quant). The rest are small sprites: the heart (a colour and a
  // turn of its sparks), the flicker inside, a raindrop, and the strikes' marks: the column the bolt will fill (16 rows
  // at four strengths, the crackle in two phases), the cart's dotted outline, the count, the ring of sparks, the post,
  // a dot of the charge line, the hint; and the bolt: a step of it (8 down, dx across, hot / cooling), a fork, the
  // burst where it hits, a spark of its ring.
  const storm = await page.evaluate((RAW) => {
    const G = BBX.game; G.newGame('normal'); const S = G.S; S.stage = 11; G.loadStage(true);
    const { R, disc, line, D, rgba } = window.__GTD;
    const body = [], sm = [], KEYS = ['1', '2', '3', '4', '5', '6', '7', 'x', 'y', 'l', 'n', 'q', 'm', 'p'];
    const grab = (key, draw, w, h, ox, oy) => window.__grab((g, X, Y) => draw(g, X, Y), w, h, ox, oy, key);
    S.cam.x = 0; S.cam.y = 0;
    window.__rain = 0; window.__heart = 0; window.__qk = RAW ? null : KEYS; window.__qm = ['1', '2', '3', '4', '5', '6', '7', 'n', 'm', 'l', 'F'];
    for (const [key, st, f, dead, hg] of [['d', 'drift', 10, false, 0], ['b', 'drift', 2, false, 0], ['c', 'charge', 10, false, 1], ['x', 'drift', 10, true, 1]]) {
      body.push(grab(key, (g, X, Y) => { S.frame = f; S.C.x = X - 80; window.__hglow = hg; G.drawThunder(g, X, Y, { st, dead, strikes: [] }, 0); }, 200, 140, 100, 40));
    }
    window.__qk = null; window.__qm = null;
    // (two turns 45° apart, one each 4 frames, the colour (f >> 2) & 1 with them: VRAM's slots are short while it
    // charges, so its sparks twinkle where the browser's turn)
    for (let p = 0; p < 2; p++) sm.push(grab('h' + p, (g, hx, hy) => { const k = p & 1;
      disc(g, hx, hy, 10, '1'); disc(g, hx, hy, 9, k ? 'l' : 'm'); disc(g, hx - 2, hy - 2, 4, '7');
      for (let i = 0; i < 4; i++) { const a = p * Math.PI / 4 + i * 1.57; line(g, hx + Math.cos(a) * 11, hy + Math.sin(a) * 11, hx + Math.cos(a + 0.4) * 17, hy + Math.sin(a + 0.4) * 17, 'l'); } }, 48, 48, 24, 24));
    // the flicker inside while it charges (f % 7 = 0, 2, 5), from its start point
    for (const [i, f] of [0, 2, 5].entries()) sm.push(grab('fk' + i, (g, X, Y) => { let bx = X, by = Y; for (let k = 0; k < 4; k++) { const nx = bx + 5, ny = by + ((k * 7 + f) % 7) - 3; line(g, bx, by, nx, ny, '7'); bx = nx; by = ny; } }, 40, 32, 8, 16));
    // a raindrop
    sm.push(grab('rn', (g, X, Y) => R(g, X, Y, 1, 4, '3'), 16, 16, 0, 0));
    // the column (game.js: fill 'p' at a0, its edges at min(0.7, a0 × 2.2), the crackle 'n' / 'l' over u 0.45) as 16 rows
    // about the spot's x: level 0 (u 0.2, no crackle), 1 (u 0.6), 2 (u 0.85), 3 (u 0.85, on); crackle phase ph
    for (const [lv, u, on] of [[0, 0.3, 0], [1, 0.6, 0], [2, 0.85, 0], [3, 0.85, 1]]) for (const ph of [0]) sm.push(grab('cl' + lv + ph, (g, X, Y) => {
      const a0 = 0.06 + 0.22 * u * u + (u > 0.75 && on ? 0.08 : 0), f = ph * 2;
      g.fillStyle = rgba('p', a0); g.fillRect(X - 13, Y, 26, 16); g.fillStyle = rgba('p', Math.min(0.7, a0 * 2.2)); g.fillRect(X - 13, Y, 1, 16); g.fillRect(X + 12, Y, 1, 16);
      window.__quant(g, 64, 32, ['p']);
      if (u > 0.45) { const w = u > 0.75 ? 4 : 2; for (let yy = 0; yy < 16; yy += 2) if (((yy >> 1) + (f >> 1)) % (u > 0.75 ? 2 : 4) === 0) R(g, X - w + ((yy * 5 + f) % (w * 2 + 1)), Y + yy, 1, 1, u > 0.75 && on ? 'l' : 'n'); }
    }, 64, 32, 32, 8));
    // the cart's outline standing in the column (about the spot on the rail)
    sm.push(grab('gc', (g, sx, sy) => { const gx = sx - 14, gy = sy - 26, dash = (x0, y0, w, h) => { for (let i = 0; i < w; i += 3) { R(g, x0 + i, y0, 2, 1, 'p'); R(g, x0 + i, y0 + h - 1, 2, 1, 'p'); } for (let i = 0; i < h; i += 3) { R(g, x0, y0 + i, 1, 2, 'p'); R(g, x0 + w - 1, y0 + i, 1, 2, 'p'); } };
      dash(gx + 2, gy + 10, 26, 13); disc(g, gx + 8, gy + 23, 3, '1'); disc(g, gx + 22, gy + 23, 3, '1'); }, 64, 48, 32, 40));
    // the count (1-4) in 'l', and in 'p' once it is near
    for (const c of ['l', 'p']) for (let n = 1; n <= 4; n++) sm.push(grab('n' + c + n, (g, sx, sy) => { const o = D.use(g); D.text(String(n), sx, sy - 34, c, { a: 'c' }); D.use(o); }, 32, 64, 16, 48));
    // the ring of sparks (12 dots on rr × 0.4) at rr 12, 10, 8, two colours; the post
    // (not turning: VRAM's slots are short while it charges)
    for (const rr of [12, 10, 8]) for (const c of ['n', 'l']) sm.push(grab('rg' + rr + c, (g, sx, sy) => {
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(g, Math.round(sx + Math.cos(a) * rr), Math.round(sy - 3 + Math.sin(a) * rr * 0.4), 1, 1, c); } }, 48, 32, 24, 16));
    for (const c of ['n', 'l']) sm.push(grab('mk' + c, (g, sx, sy) => { R(g, sx - 1, sy - 22, 3, 12, c); R(g, sx - 1, sy - 8, 3, 3, c); }, 32, 40, 16, 32));
    for (const c of ['5', 'l']) sm.push(grab('cd' + c, (g, X, Y) => R(g, X, Y, 1, 2, c), 16, 16, 0, 0));
    sm.push(grab('hint', (g, sx, sy) => { const o = D.use(g); D.text('← SLOW   FAST →', sx, sy - 48, 'l', { a: 'c' }); D.use(o); }, 128, 64, 64, 56));
    // the bolt: a step 8 down and dx across (−20 … 20 by 4), its glow (see-through 'l') and core ('l', then '7'), hot
    // (bolt > 5) or cooling; game.js line() fills w × w squares from each point
    for (const hot of [1, 0]) for (let dx = -20; dx <= 20; dx += 4) sm.push(grab('bs' + hot + (dx + 20) / 4, (g, X, Y) => {
      g.globalAlpha = hot ? 0.45 : 0.25; line(g, X, Y, X + dx, Y + 8, 'l', 7); g.globalAlpha = 1; window.__quant(g, 64, 48, ['l']);
      line(g, X, Y, X + dx, Y + 8, 'l', hot ? 4 : 3); line(g, X, Y, X + dx, Y + 8, '7', hot ? 2 : 1); }, 64, 48, 32, 16));
    for (const hot of [1, 0]) for (const dir of [-1, 1]) sm.push(grab('bf' + hot + (dir > 0 ? 1 : 0), (g, X, Y) => { let fx = X, fy = Y; for (let m = 0; m < 3; m++) { const nx = fx + dir * (5 + m * 2), ny = fy + 6; line(g, fx, fy, nx, ny, hot ? '7' : 'l'); fx = nx; fy = ny; } }, 64, 40, 32, 8));
    for (const hot of [1, 0]) sm.push(grab('bi' + hot, (g, sx, sy) => { disc(g, sx, sy - 2, hot ? 9 : 6, 'l'); disc(g, sx, sy - 2, hot ? 5 : 3, '7'); }, 32, 32, 16, 16));
    for (const c of ['7', 'l']) sm.push(grab('bk' + c, (g, X, Y) => R(g, X, Y, 2, 2, c), 16, 16, 0, 0));
    // the pointer at the heart and its LIGHT IT!, the battery's canopy (as the others')
    const { fill } = window.__GTD;
    window.__qk = ['1', 'm']; window.__qm = null;   // (the canvas's soft edges brought to its two colours)
    sm.push(grab('ptr', (g, tx, ty) => {
      fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
      fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
      R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm'); }, 40, 32, 24, 16));
    window.__qk = null;
    sm.push(grab('lit', (g, x, y) => { const o = D.use(g); D.text('LIGHT IT!', x, y, 'm', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    for (const k of [0, 1]) sm.push(grab('cell' + k, (g, X, Y) => { line(g, X, Y - 14, X - 6, Y - 6, '8'); line(g, X, Y - 14, X + 6, Y - 6, '8'); disc(g, X, Y - 16, 6, k ? '7' : 'D'); }, 32, 40, 16, 28));
    return { body, sm };
  }, !!process.env.RAW);
  if (process.env.RAW) { fs.writeFileSync('/tmp/boss-storm-raw.json', JSON.stringify(storm.body)); await browser.close(); return; }
  fs.writeFileSync(path.join(OUT, 'boss-storm.json'), JSON.stringify(storm.body));
  fs.writeFileSync(path.join(OUT, 'boss-storm-sm.json'), JSON.stringify(storm.sm));
  console.log('storm: poses', storm.body.length, 'small', storm.sm.length);

  // ---- THE MANOR (manor): game.js drawBoss's house taken apart (__mx). The body: the house with its windows shut, the
  // door's frame and the vane's post, the roof swaying (3 steps of wob: a step loads a dozen cells). Small sprites cut out of the same drawing by a
  // clip: a pane (blinking, open with its ghost, the ghost lit, broken), an open shutter's boards, the capture bar, the
  // door's inside (the mouth's gape, the eye: its pupil, lit, ringed red as it winds up), a wheel (8 turns of its
  // spokes), the dust behind it, the rooster on the vane (5 swings); and drawn as game.js draws them: the smoke's puffs,
  // the furniture (8 turns, lit), its lit bar, the mark where it lands, the orbs, the pointer, the battery's canopy.
  const manor = await page.evaluate(() => {
    const G = BBX.game; G.newGame('normal'); const S = G.S; S.stage = 15; G.loadStage(true);
    const { R, disc, D, fill, line } = window.__GTD;
    G.bossBar = () => {}; S.mode = 'x';
    const KEYS = ['0', '1', '2', '3', '4', '6', '7', '8', '9', 'd', 'c', 'e', 'F', 'u', 'v', 'w', 'H', 'I', 'j', 'i', 'h', 'l', 'm', 'n', 'q', 'p', 'x', 'B', 'C'];
    const body = [], sm = [];
    const grab = (key, draw, w, h, ox, oy) => window.__grab((g, X, Y) => draw(g, X, Y), w, h, ox, oy, key);
    const boss = o => Object.assign({ k: 'manor', st: 'win', t: 0, hp: 3, max: 3, core: 120, coreMax: 120, sx: 0, sy: 0, my: 0, hit: 0, win: [1, 1, 1], wo: -1, wcap: [0, 0, 0], open: 0, fn: 0, fw: 0, fq: null, dwind: 0 }, o);
    // the house at (X, Y) = its (x, manorY()), clipped to [cx, cy, cw, ch] about it when asked
    const house = (g, X, Y, B, clip) => { S.boss = boss(Object.assign({ sx: X, my: Y }, B)); S.cam.x = 0; S.cam.y = 0;
      g.save(); if (clip) { g.beginPath(); g.rect(X + clip[0], Y + clip[1], clip[2], clip[3]); g.clip(); } G.drawBoss(g); g.restore(); };
    window.__mx = 1; window.__sw = null; window.__blink = -1; window.__mdoor = 0; window.__mwheel = 0; window.__qk = KEYS; window.__qm = null;
    S.frame = 0;
    // (the wheels' rims and hubs are the body's: only their spokes turn, one 16×16 piece each, so that the lines the
    // cart shares with the house's bottom carry few sprites; at bay the door's dark inside is the body's too)
    window.__mwheel = 2;
    for (const [i, wob] of [-1.5, 0, 1.5].entries()) { window.__wob = wob; body.push(grab('w' + i, (g, X, Y) => house(g, X, Y, {}), 128, 144, 12, 30)); }
    window.__wob = 0; window.__mdark = 1;
    body.push(grab('wd', (g, X, Y) => house(g, X, Y, {}), 128, 144, 12, 30));
    window.__mdark = 0; window.__mwheel = 0;
    const W0 = G.manorWin(0);
    // a pane (the left window's), its states
    // (the blinking one only its lit quarter, over the body's shut pane)
    for (const [key, B, blink, f] of [['pb', {}, 0, 0], ['po', { wo: 0, open: 20 }, -1, 0], ['ph', { wo: 0, open: 20, hit: 1 }, -1, 0], ['px', { win: [0, 1, 1] }, -1, 0]]) {
      window.__blink = blink; S.frame = f; sm.push(grab(key, (g, X, Y) => house(g, X - W0.x, Y - W0.y, B, key === 'pb' ? [W0.x - 7, W0.y - 7, 6, 6] : [W0.x - 8, W0.y - 8, 16, 16]), 32, 32, 16, 16)); }
    window.__blink = -1;
    // an open shutter's boards (the left one of the left window)
    sm.push(grab('su', (g, X, Y) => house(g, X - W0.x, Y - W0.y, { wo: 0, open: 20 }, [W0.x - 15 + 1, W0.y - 8, 3, 16]), 32, 32, 16, 16));
    // the capture bar under the open window: 0 … 16 px by 2
    for (let k = 0; k <= 8; k++) sm.push(grab('cb' + k, (g, X, Y) => house(g, X - W0.x, Y - W0.y, { wo: 0, open: 20, wcap: [k / 8 * 75 - 0.01, 0, 0] }, [W0.x - 8, W0.y + 10, 16, 2]), 32, 32, 16, 16));
    // the door's inside (dx = x + 38, dy = y + 54; 20 × 36): the mouth gaping m (idle 2-5, 10 entering, 6-16 by 2 winding up)
    window.__mdoor = 1;
    for (const m of [2, 3, 4, 5, 6, 8, 10, 12, 14, 16]) {
      const B = m <= 5 ? {} : { fw: (24 - m) / 2 }; S.frame = m <= 5 ? 11 * Math.asin((m - 2) / 3) : 0;
      sm.push(grab('dm' + m, (g, X, Y) => house(g, X - 38, Y - 54, B, [38, 54 + 14 - Math.floor(m / 2), 20, m + 4]), 48, 64, 8, 8)); }
    // the eye (at dx + 10, dy + 16): the white, ringed red as it winds up; the pupil (drawn over it at ±2, +1 towards
    // the cart), red or lit
    for (const w of [0, 1]) sm.push(grab('ew' + w, (g, X, Y) => { if (w) disc(g, X, Y, 11, 'p'); disc(g, X, Y, 9, '7'); }, 32, 32, 16, 16));
    for (const fl of [0, 1]) sm.push(grab('ep' + fl, (g, X, Y) => { disc(g, X, Y, 5, fl ? 'l' : 'q'); disc(g, X, Y, 2, '0'); }, 32, 32, 16, 16));
    window.__mdoor = 0; S.C.x = 0;
    // a wheel (the left one: x + 18, y + 90), 8 turns of its spokes (a = f / 5, a quarter turn repeats)
    window.__mwheel = 1;
    for (let p = 0; p < 8; p++) { S.frame = p / 8 * Math.PI / 2 * 5;
      sm.push(grab('wh' + p, (g, X, Y) => house(g, X - 18, Y - 90, { st: 'door' }, [18 - 7, 90 - 7, 15, 15]), 32, 32, 16, 16)); }
    // the dust thrown up behind it while it runs: (f + 5k + wx) % 15
    for (let p = 0; p < 15; p++) { S.frame = p - 18;
      sm.push(grab('du' + p, (g, X, Y) => house(g, X - 18, Y - 90, { st: 'win' }, [18 - 26, 90 - 4, 16, 8]), 48, 32, 24, 16)); }
    window.__mwheel = 0;
    // the rooster on the vane (vx = x + 48, vy = y − 8 + wob), 5 swings
    for (let sw = -2; sw <= 2; sw++) { window.__sw = sw;
      sm.push(grab('vn' + (sw + 2), (g, X, Y) => house(g, X - 48, Y + 8, { st: 'door' }, [48 - 8, -8 - 17, 17, 7]), 32, 32, 16, 24)); }
    window.__sw = null; window.__mx = 0;
    // the smoke: a puff at t (0-47 by 4) of its rise, standing or running (game.js: r = 2 + (t >> 4) + run, alpha 0.6 − t / 96)
    window.__qk = ['9'];
    for (const run of [0, 1]) for (let b = 0; b < 12; b++) { const t = b * 4 + 2;
      sm.push(grab('sm' + run + b, (g, X, Y) => { g.globalAlpha = 0.6 - t / 96; disc(g, X, Y, 2 + (t >> 4) + run, '9'); g.globalAlpha = 1; }, 32, 32, 16, 16)); }
    window.__qk = KEYS;
    // the furniture: chair and wardrobe, 8 turns in the air (about the middle), and lit (upright)
    for (const kind of ['chair', 'robe']) {
      for (let r = 0; r < 8; r++) sm.push(grab('f' + kind[0] + r, (g, X, Y) => { const im = G.furnCanvas(kind, false); g.save(); g.translate(X, Y); g.rotate(r * Math.PI / 4); g.drawImage(im, -Math.round(im.width / 2), -Math.round(im.height / 2)); g.restore(); }, 48, 48, 24, 24));
      sm.push(grab('f' + kind[0] + 'h', (g, X, Y) => { const im = G.furnCanvas(kind, true); g.drawImage(im, X - Math.round(im.width / 2), Y - Math.round(im.height / 2)); }, 48, 48, 24, 24));
    }
    window.__qk = null;
    // its lit bar (14 wide) 0 … 14 by 2
    for (let k = 0; k <= 7; k++) sm.push(grab('fb' + k, (g, X, Y) => { R(g, X - 7, Y, 14, 2, '1'); R(g, X - 7, Y, k * 2, 2, 'l'); }, 32, 16, 16, 4));
    // where it will land: the blinking cross on the rail and the "!" over it (chair 8, wardrobe 10)
    for (const W2 of [8, 10]) for (const on of [0, 1]) sm.push(grab('lm' + (W2 === 10 ? 1 : 0) + on, (g, tx, ty) => {
      fill(g, on ? 'p' : 'q'); for (let i = -W2; i <= W2; i += 2) g.fillRect(tx + i, ty - 2, 1, 1); R(g, tx - W2 - 1, ty - 4, 1, 4, on ? 'p' : 'q'); R(g, tx + W2 + 1, ty - 4, 1, 4, on ? 'p' : 'q');
      R(g, tx - 1, ty - 26, 3, 10, on ? 'p' : 'l'); R(g, tx - 1, ty - 13, 3, 3, on ? 'p' : 'l'); }, 32, 40, 16, 32));
    // the orbs from the eye (game.js drawShot's last case)
    for (const k of [0, 1]) sm.push(grab('ob' + k, (g, x, y) => { disc(g, x, y, 5, '1'); disc(g, x, y, 4, k ? 'B' : 'C'); disc(g, x - 1, y - 1, 2, '7'); }, 16, 16, 8, 8));
    // the pointer, its LIGHT IT!, the battery's canopy (as the others')
    window.__qk = ['1', 'm'];
    sm.push(grab('ptr', (g, tx, ty) => {
      fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
      fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
      R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm'); }, 40, 32, 24, 16));
    window.__qk = null;
    sm.push(grab('lit', (g, x, y) => { const o = D.use(g); D.text('LIGHT IT!', x, y, 'm', { a: 'c' }); D.use(o); }, 96, 24, 48, 4));
    for (const k of [0, 1]) sm.push(grab('cell' + k, (g, X, Y) => { line(g, X, Y - 14, X - 6, Y - 6, '8'); line(g, X, Y - 14, X + 6, Y - 6, '8'); disc(g, X, Y - 16, 6, k ? '7' : 'D'); }, 32, 40, 16, 28));
    return { body, sm };
  });
  fs.writeFileSync(path.join(OUT, 'boss-manor.json'), JSON.stringify(manor.body));
  fs.writeFileSync(path.join(OUT, 'boss-manor-sm.json'), JSON.stringify(manor.sm));
  console.log('manor: poses', manor.body.length, 'small', manor.sm.length);
  await browser.close();
})();
