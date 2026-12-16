// GHOST TRAIN (PC Engine): open the browser version in headless Chromium and hand back the page, so the tools can run
// the game's own drawing code (the same canvases the browser bakes) and read its stages. Files are served straight from
// the repository (http://t.local/...). game.js is served with THEMES exposed as window.GhostTHEMES, and its R, disc and
// line as window.GhostR, GhostDisc, GhostLine, and the helpers scenery.js is given as window.GhostSceneryH().
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
async function open() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  await ctx.route('http://t.local/**', (r) => {
    const u = new URL(r.request().url()); let p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(p);
    if (p.endsWith(path.join('ghost', 'game.js'))) {
      // (the helpers scenery.js is given: the same object literal the game passes it, taken from its source)
      const src = body.toString(), hm = src.match(/window\.GhostScenery\((\{[^}]*\})\)/);
      if (!hm) throw new Error('game.js: the GhostScenery(...) call not found');
      // (the sky without its moon, for tools/dump-themes.js: window.GhostNoMoon leaves out moon(), the ferris crescent and
      //  its rings, the stars' great moon and the cemetery moon's ring of haze; the ROM's moon is a sprite, tools/moon.py)
      let s2 = src.replace('const THEMES = {', `window.GhostR = R; window.GhostDisc = disc; window.GhostLine = line; window.GhostBakeStation = bakeStation; window.GhostBakeTheme = bakeTheme; window.GhostSceneryH = () => (${hm[1]});\nconst THEMES = window.GhostTHEMES = {`);
      for (const [re, to] of [[/function moon\(g, x, y, r\) \{/, (m) => m + ' if (window.GhostNoMoon) return;'],
        [/crescent\(sg, (\d+), (\d+), (\d+), -?\d+, -?\d+, '\w'\); for \(let k = 2;/, (m) => 'if (!window.GhostNoMoon) ' + m.replace('; for', '; if (!window.GhostNoMoon) for')],
        [/\{ const mx = \d+, my = \d+, r = \d+; for \(let k = 3;/, (m) => 'if (!window.GhostNoMoon) ' + m],
        [/\{ const gr = sg\.createRadialGradient\(\d+, \d+, \d+, \d+, \d+, \d+\);/, (m) => 'if (!window.GhostNoMoon) ' + m]]) {
        if (!re.test(s2)) throw new Error('game.js: a moon to leave out not found: ' + re);
        s2 = s2.replace(re, to);
      }
      // (KING CUCKOO's parts one at a time, for tools/dump-boss.js and dump-shots.js: window.GhostOff = { part: 1 } leaves
      //  that part out of drawCuckoo; each piece of its source checked, so a change to it is not missed)
      const CK = [['drawCuckoo(g, x, y, B, fl) {', (m) => m + ' const O = window.GhostOff || {};'],
        ['for (let yy = -6; yy < 66; yy++) for (let xx = -44;', (m) => 'if (!O.ring) ' + m],
        ['for (const [dx, ph] of [[-15, 0], [15, 2]])', (m) => 'if (!O.weights) ' + m],
        ['const wy = y + 70 + Math.round(Math.sin(f / 30 + ph) * 3);', (m) => m.replace('const wy = ', 'const wy = O.wy ? y + O.wy : ')],
        ["R(g, x + dx - 1, wy - 3, 3, 3, '9'); g.drawImage(this.baked('pinecone', 12, 22, 6, 0, (h, cx) => this.pineCone(h, cx, 0)), x + dx - 6, wy);", (m) => 'if (!O.cone) { ' + m + ' }'],
        ["line(g, px, py, bx, by, '1', 2); line(g, px, py, bx, by, 'F');", (m) => 'if (!O.rod) { ' + m + ' }'],
        ['if (live) { glow(g, bx, by,', (m) => m.replace('if (live)', 'if (live && !O.glow)')],
        ["disc(g, bx, by, 9, '1');", (m) => 'if (!O.bob) { ' + m],
        ["R(g, bx, by + 3, 1, 1, live ? 'q' : 'e'); }", (m) => m + ' }'],
        ["g.drawImage(this.baked(fl ? 'cuckooF'", (m) => 'if (!O.house) ' + m],
        ['if (((f >> 3) % 5) === 0) {', (m) => 'if (!O.twinkle && ((f >> 3) % 5) === 0) {'],
        ['{ const tw = chime ? f / 6 : f / 40;', (m) => 'if (!O.dancers) ' + m],
        ["R(g, X - 6, y + 1, 12, 12, '1');", (m) => 'if (!O.door) { ' + m],
        ["const dx0 = X, dy0 = y + 31;", (m) => '} ' + m + ' if (!O.dial) {'],
        ["const ma = f / (chime ? 3 : 12)", (m) => '} ' + m],
        ["line(g, dx0, dy0, dx0 + Math.cos(ma) * 9, dy0 + Math.sin(ma) * 9, '1');", (m) => 'if (!O.mhand) ' + m],
        ["line(g, dx0, dy0, dx0 + Math.cos(ha) * 6, dy0 + Math.sin(ha) * 6, '1', 2); R(g, dx0, dy0, 1, 1, 'n');", (m) => 'if (!O.hhand) { ' + m + ' }']];
      // (THUNDERHEAD's parts, the same way: O.rain, O.body (the cloud and its face drawn to a canvas of nowhere, but for the mouth's glow), O.mglow, O.flick,
      //  O.hglow, O.hdisc, O.rays, and a strike's O.col, O.outl, O.num, O.crk, O.dots, O.ring, O.mark, O.hint)
      const TH = [['drawThunder(g, x, y, B, fl) {', (m) => m + ' const O = window.GhostOff || {};'],
        ["fill(g, '3'); for (let i = 0; i < 40; i++)", () => "if (!O.rain) for (let i = 0, _f = fill(g, '3'); i < 40; i++)"],
        ['const puffs = [', (m) => 'const g0 = g; if (O.body) g = document.createElement(\'canvas\').getContext(\'2d\'); ' + m],
        ['if (ch && (f % 23 < 3 || f % 37 < 2))', () => 'if (!O.flick && ch && (f % 23 < 3 || f % 37 < 2))'],
        ["if (ch) { glow(g, x, my + 5, 14, 'n', 0.55 + 0.15 * Math.sin(f / 3)); haze(g, x, my + 5, 18, 5, 'l', 0.6); }",
          () => "if (ch && !O.mglow) { const gm = O.body ? g0 : g; glow(gm, x, my + 5, 14, 'n', 0.55 + 0.15 * Math.sin(f / 3)); haze(gm, x, my + 5, 18, 5, 'l', 0.6); }"],
        ['// the heart in a rent of the cloud while it charges', (m) => 'g = g0; ' + m],
        ["glow(g, hx, hy, 30 + Math.sin(f / 5) * 3, 'm', 0.5);", (m) => 'if (!O.hglow) ' + m],
        ["disc(g, hx, hy, 10, '1'); disc(g, hx, hy, 9, fl ? '7' : k ? 'l' : 'm'); disc(g, hx - 2, hy - 2, 4, '7');", (m) => 'if (!O.hdisc) { ' + m + ' }'],
        ['for (let i = 0; i < 4; i++) { const a = f / 7 + i * 1.57;', (m) => 'if (!O.rays) ' + m],
        ["if (hgt > 0) { g.fillStyle = rgba('p', a0);", (m) => m.replace('if (hgt > 0)', 'if (!O.col && hgt > 0)')],
        ['if (on || u < 0.7) { g.globalAlpha = 0.85; dash(', (m) => m.replace('if (on || u < 0.7)', 'if (!O.outl && (on || u < 0.7))')],
        ['D.text(String(n), sx, sy - 34,', (m) => 'if (!O.num) ' + m],
        ["if (u > 0.45) { fill(g, u > 0.75 && on ? 'l' : 'n');", (m) => m.replace('if (u > 0.45)', 'if (!O.crk && u > 0.45)')],
        ['for (let yy = y + 44; yy < sy - 6; yy += 6) {', (m) => 'if (!O.dots) ' + m],
        ['const rr = 12 - Math.round(u * 4); for (let i = 0; i < 12; i++)', (m) => m.replace('; for', '; if (!O.ring) for')],
        ["R(g, sx - 1, sy - 22, 3, 12, on ? 'l' : 'n'); R(g, sx - 1, sy - 8, 3, 3, on ? 'l' : 'n');", (m) => 'if (!O.mark) { ' + m + ' }'],
        ["if (B.cyc < 2) { D.text('", (m) => m.replace('if (B.cyc < 2)', 'if (!O.hint && B.cyc < 2)')]];
      { const a = s2.indexOf('drawThunder(g, x, y, B, fl) {'), b = s2.indexOf('pineCone(g, x, y) {', a);
        if (a < 0 || b < 0) throw new Error('game.js: drawThunder not found');
        let f = s2.slice(a, b);
        for (const [k, to] of TH) { if (f.split(k).length !== 2) throw new Error('game.js drawThunder changed: ' + k); f = f.replace(k, to); }
        s2 = s2.slice(0, a) + f + s2.slice(b); }
      { const a = s2.indexOf('drawCuckoo(g, x, y, B, fl) {'), b = s2.indexOf('ringOpen(B)', a);
        if (a < 0 || b < 0) throw new Error('game.js: drawCuckoo not found');
        let f = s2.slice(a, b);
        for (const [k, to] of CK) { if (f.split(k).length !== 2) throw new Error('game.js drawCuckoo changed: ' + k); f = f.replace(k, to); }
        s2 = s2.slice(0, a) + f + s2.slice(b); }
      body = Buffer.from(s2);
    }
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' } });
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.error('page error:', e.message));
  await pg.goto('http://t.local/bitbox/index.html'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => BBX.goGame('ghost', 0)); await pg.waitForTimeout(2000);
  for (let k = 0; k < 40 && !(await pg.evaluate(() => !!(window.BBX && BBX.game && BBX.game.drawWorld))); k++) await pg.waitForTimeout(500);   // (the game can take longer to come up)
  return { browser, pg, close: () => browser.close() };
}
// a data: URL to a Buffer
const png = (url) => Buffer.from(url.split(',')[1], 'base64');
module.exports = { open, png, ROOT };
