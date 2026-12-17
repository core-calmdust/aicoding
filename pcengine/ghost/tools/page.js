// GHOST TRAIN (PC Engine): open the browser version in headless Chromium and hand back the page, so the tools can run
// the game's own drawing code (the same canvases the browser bakes) and read its stages. Files are served straight from
// the repository (http://t.local/...). game.js is served with THEMES exposed as window.GhostTHEMES, and its R, disc and
// line as window.GhostR, GhostDisc, GhostLine, and the helpers scenery.js is given as window.GhostSceneryH().
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// xf: { 'path suffix': (text) => text } changes a served file on the way (tools/extract-select.js)
async function open(xf) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  await ctx.route('http://t.local/**', (r) => {
    const u = new URL(r.request().url()); let p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(p);
    if (xf) for (const [k, f] of Object.entries(xf)) if (p.endsWith(path.join(...k.split('/')))) body = Buffer.from(f(body.toString()));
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
      // (THE MANOR's, the same way: O.body draws the house alone (its parts to a canvas of nowhere), O.part one part alone
      //  ('smoke', 'vane', 'win' with O.wi, 'door', 'ring', 'spokes', 'dust', 'hint'); O.wob, O.wa (the wheels' turn), O.m
      //  (the mouth))
      const MN = [['const x = Math.round(B.sx), y = this.manorY(), h = 96, fx = B.dead ? Math.min(1, B.t2 / 80) : 0;',
          (m) => m + " const O = window.GhostOff || {}, g0 = g, gd = document.createElement('canvas').getContext('2d'), P = (n) => O.part ? (O.part === n ? g0 : gd) : (O.body ? gd : g0); if (O.part) g = gd;"],
        ['if (B.dead) { g.globalAlpha = 1 - fx; }', (m) => m.replace('if (B.dead)', 'if (B.dead && !O.body)')],
        ['wob = run ? Math.sin(S.frame / 4) * 1.5 : 0;', (m) => m.replace('wob = ', 'wob = O.wob != null ? O.wob : ')],
        ["{ const vx = x + 48, vy = y - 8 + Math.round(wob);", (m) => 'g = P(\'vane\'); ' + m],
        ["R(g, x + 66, y - 2, 8, 20, '1');", (m) => 'g = O.part ? gd : g0; ' + m],
        ['if (!B.dead) for (let k = 0; k < 4; k++) { const t = (S.frame + k * 12) % 48,', (m) => 'g = P(\'smoke\'); ' + m],
        ['const open0 = i => B.wo === i && B.st === \'win\';', (m) => 'g = O.part ? gd : g0; ' + m],
        ['const w = this.manorWin(i), wx = x + w.x, wy = y + w.y;', (m) => 'g = O.part ? gd : g0; ' + m],
        // (a window's inside a part; shut and unlit (O.wlit −1) the house's too, under the sprite of the others)
        ["if (!B.win[i]) { R(g, wx - 8, wy - 8, 16, 16, '0');", (m) => 'g = O.part ? (O.part === \'win\' && O.wi === i ? g0 : gd) : g0; ' + m],
        ["(S.frame >> 4) % 3 === i ? 'm' : 'n'", () => "(O.wlit != null ? O.wlit : (S.frame >> 4) % 3) === i ? 'm' : 'n'"],
        ['const dx = x + 38, dy = y + 54;', (m) => 'g = O.part ? gd : g0; ' + m],
        // (the eye: its black and white the house's (in its last poses), its red ring of the wind-up a part ('ring', a band:
        //  the white cut out of it), the pupil the door's; the mouth's brown the house's, its gap and teeth the door's)
        ["if (B.st === 'door' && B.t > 40) { R(g, dx, dy, 20, 36, '0'); const r = 9; if (B.dwind > 0 && (S.frame >> 2) & 1) disc(g, dx + 10, dy + 16, r + 2, 'p'); disc(g, dx + 10, dy + 16, r, '7');",
          () => "g = P('door'); if (B.st === 'door' && B.t > 40) { const gq = g; g = O.part ? gd : g0; R(g, dx, dy, 20, 36, '0'); const r = 9; g = P('ring'); if (B.dwind > 0 && (S.frame >> 2) & 1) disc(g, dx + 10, dy + 16, r + 2, 'p'); if (O.part === 'ring') { g.save(); g.globalCompositeOperation = 'destination-out'; disc(g, dx + 10, dy + 16, r, '7'); g.restore(); } g = O.part ? gd : g0; disc(g, dx + 10, dy + 16, r, '7'); g = gq;"],
        ["R(g, dx, dy, 20, 36, 'e'); R(g, dx, dy + 14 - m / 2, 20, m + 4, '0');", (m) => "{ const gq = g; g = O.part ? gd : g0; R(g, dx, dy, 20, 36, 'e'); g = gq; } R(g, dx, dy + 14 - m / 2, 20, m + 4, '0');"],
        ['const m = B.fw > 0 ?', (m) => 'const m = O.m != null ? O.m : B.fw > 0 ?'],
        ['for (const wx of [x + 18, x + 78]) { const a = S.frame / (run ? 3 : 5);', (m) => 'g = O.part ? gd : g0; ' + m.replace('const a = ', 'const a = O.wa != null ? O.wa : ')],
        // (the wheels' spokes a part: 'spokes')
        ["for (let k = 0; k < 4; k++) line(g, wx, y + h - 6, wx + Math.cos(a + k * 1.57) * 6, y + h - 6 + Math.sin(a + k * 1.57) * 6, '8');", (m) => "{ const gq = g; g = P('spokes'); " + m + ' g = gq; }'],
        ['if (run && !B.dead) for (let k = 0; k < 3; k++) { const t = (S.frame + k * 5 + wx) % 15;', (m) => '{ const gs = g; g = P(\'dust\'); ' + m],
        ["R(g, wx - 10 - t, y + h - 4 - (t >> 2), 1, 1, t < 5 ? 'l' : '9'); } }", (m) => m.slice(0, -1) + 'g = gs; } }'],
        ["if (!B.dead && !B.hit && (S.frame >> 3) & 1 && S.mode === 'play') {\n        let tx = null, ty = 0;", (m) => 'g = P(\'hint\'); ' + m],
        ["if (B.st === 'door') this.bossBar('THE MANOR', B.core / B.coreMax);", (m) => 'g = g0; ' + m]];
      { const a = s2.indexOf('const x = Math.round(B.sx), y = this.manorY(), h = 96'), b = s2.indexOf('drawThunder(g, x, y, B, fl) {', a);
        if (a < 0 || b < 0) throw new Error('game.js: the manor\'s drawing not found');
        let f = s2.slice(a, b);
        for (const [k, to] of MN) { if (f.split(k).length !== 2) throw new Error('game.js THE MANOR changed: ' + k); f = f.replace(k, to); }
        s2 = s2.slice(0, a) + f + s2.slice(b); }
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
      // (the title's little track and Stella on it, for tools/extract-front.js: window.GhostQ puts its wave on a 256-dot
      //  period at a whole dot a frame step (⌊1.6 t⌋), so the ROM can play it as one 256-dot pattern; 1.8 % wider)
      { const a = s2.indexOf('drawAttract() {'), b = s2.indexOf("} else if (S.mode === 'cast')", a);
        if (a < 0 || b < 0) throw new Error('game.js: drawAttract not found');
        let f = s2.slice(a, b);
        for (const v of ['x', 'kx']) { const k = 'Math.sin((' + v + ' + t * 1.6) / 40) * 4)';
          if (f.split(k).length !== 2) throw new Error('game.js: the title track changed: ' + k);
          f = f.replace(k, 'Math.sin(window.GhostQ ? (' + v + ' + (t * 1.6 | 0)) * Math.PI / 128 : (' + v + ' + t * 1.6) / 40) * 4)'); }
        s2 = s2.slice(0, a) + f + s2.slice(b); }
      // (the PC Engine's buttons: the browser's B is II (CAST's line); A, START are I, RUN in the select and the OP's tools)
      if (!s2.includes("'GHOST CATCHER - B = LIGHT'")) throw new Error('game.js: CAST\'s B = LIGHT not found');
      s2 = s2.replace("'GHOST CATCHER - B = LIGHT'", "'GHOST CATCHER - II = LIGHT'");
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
