#!/usr/bin/env node
// STORM HERDER (bitbox/games/storm) check: an autopilot herds the flock in the browser and reports what happened.
//   npx http-server -p 8123 -s -c-1   (repo root), then   node tools/bitbox-storm-check.js [--shots DIR] [--gm normal] [--frames N]
// Without a browser: --node runs the same in Node, drawing with @napi-rs/canvas (CANVAS=path to its folder).
// The dog collects a straggler (goes behind it, away from the flock's middle), otherwise drives the flock from behind
// towards the gate's mouth and then in; it runs at a wolf that is close or has a sheep, barking when near. Reports
// errors, per farm the sheep penned / lost / time left, misses, and (with --shots) saves frames of every screen.
const fs = require('fs'), path = require('path');
const chromium = () => require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright').chromium;
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots'), GM = arg('--gm') || 'normal', MAXF = +(arg('--frames') || 60 * 600);
const NODE = process.argv.includes('--node');
// the autopilot; runs in the page (playwright) or in Node (--node)
async function body({ GM, shots, MAXF }) {
    const G = BB.GAMES.find(g => g.id === 'storm'), IN = BB.IN;
    window.Chip.play = () => {}; window.Chip.sfx = () => {}; window.Chip.stop = () => {};
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const ctx = cv.getContext('2d');
    const out = { frames: [], log: [], farms: [] };
    const snap = (tag) => { G.draw(ctx); out.frames.push([tag, cv.toDataURL('image/png')]); };
    G.S = G.attractState(); for (let i = 0; i < 200; i++) G.step(); if (shots) snap('title');
    G.selectMode(); for (let i = 0; i < 40; i++) G.step(); if (shots) snap('select');
    IN.press.a = true; G.step(); IN.endStep(); for (let i = 0; i < 40; i++) G.step(); if (shots) snap('select-go');
    if (G.S.mode === 'select') G.newGame(GM);
    for (let i = 0; i < 100; i++) G.step(); if (shots) snap('intro');
    let held = {}; const set = (a, on) => { if (on && !held[a]) { IN.down(a, 1); held[a] = 1; } else if (!on && held[a]) { IN.up(a, 1); delete held[a]; } };
    let f = 0, misses = 0, barks = 0, lastShot = 0, stormShot = 0, aPrev = 0, stage = -1;
    G.S.lives = 99; G.S.cont = 9;
    while (f < MAXF) {
      f++; const S = G.S;
      if (S.mode === 'intro' && S.t > 70) IN.press.a = true;
      if (S.mode === 'continue') IN.press.a = true;
      if (S.mode === 'gameover' || S.mode === 'entry' || S.mode === 'title' || S.mode === 'scores') break;
      if (S.mode === 'miss' && S.t === 1) { misses++; out.log.push('miss f' + S.stage + ' ' + S.why + ' pen' + S.penned + ' lost' + S.lost); if (shots && misses === 1) { for (let i = 0; i < 70; i++) G.step(); snap('miss'); } }
      if (S.mode === 'clear' && S.t === 1) out.farms.push({ farm: S.stage + 1, penned: S.penned, lost: S.lost, left: Math.round(S.storm / 60), saved: S.saved });
      if (shots && S.mode === 'clear' && S.t === 150) snap('clear' + (S.stage + 1));
      if (S.mode === 'intro' && S.stage !== stage) { stage = S.stage; if (shots && stage > 0) { for (let i = 0; i < 60; i++) G.step(); snap('intro' + (stage + 1)); } }
      let bark = false, dash = false, tx = S.P ? S.P.x : 0, ty = S.P ? S.P.y : 0;
      if (S.mode === 'play') {
        const P = S.P, L = G.L, m = L.mouth, free = S.sh.filter(s => s.st === 'free');
        // a wolf to deal with?
        let wolf = null, wd = 1e9;
        for (const w of S.wo) { if (w.st === 'gone' || w.st === 'flee') continue; const d = Math.hypot(w.x - P.x, w.y - P.y); const pr = w.st === 'carry' || w.st === 'lunge' ? d - 120 : d; if (pr < wd && (w.st === 'carry' || w.st === 'lunge' || d < 70)) { wd = pr; wolf = w; } }
        if (wolf) { tx = wolf.x; ty = wolf.y; dash = Math.hypot(wolf.x - P.x, wolf.y - P.y) > 40; bark = Math.hypot(wolf.x - P.x, wolf.y - P.y) < 60; }
        else if (free.length) {
          let cx = 0, cy = 0; for (const s of free) { cx += s.x; cy += s.y; } cx /= free.length; cy /= free.length;
          let far = null, fd = 0; for (const s of free) { const d = Math.hypot(s.x - cx, s.y - cy); if (d > fd) { fd = d; far = s; } }
          if (far && fd > 42) { const d = fd || 1; tx = far.x + (far.x - cx) / d * 26; ty = far.y + (far.y - cy) / d * 26; dash = Math.hypot(tx - P.x, ty - P.y) > 90; }
          else {
            const lat0 = (cx - m.x) * -m.dy + (cy - m.y) * m.dx, dep0 = (cx - m.x) * m.dx + (cy - m.y) * m.dy;
            const near = Math.abs(lat0) < (L.pen.g1 - L.pen.g0) / 2 - 4 && dep0 > -14 && dep0 < 40;
            let gx = near ? m.x + m.dx * 40 : m.x, gy = near ? m.y + m.dy * 40 : m.y;
            // the pen in the way (the flock behind or beside it): round its corner first
            const pn = L.pen, pcx = pn.x + pn.w / 2, pcy = pn.y + pn.h / 2, tx0 = -m.dy, ty0 = m.dx;
            const depth = (cx - m.x) * -m.dx + (cy - m.y) * -m.dy, half = (m.dx ? pn.h : pn.w) / 2, lat = (cx - pcx) * tx0 + (cy - pcy) * ty0;
            if (!near && depth < 6) {
              if (Math.abs(lat) < half + 24) { const s = lat < 0 ? -1 : 1; gx = cx + tx0 * (s * (half + 40) - lat); gy = cy + ty0 * (s * (half + 40) - lat); }
              else { gx = cx + -m.dx * (30 - depth); gy = cy + -m.dy * (30 - depth); }
            }
            const d = Math.hypot(gx - cx, gy - cy) || 1, back = 22 + Math.min(30, fd);
            tx = cx - (gx - cx) / d * back; ty = cy - (gy - cy) / d * back;
            if (Math.hypot(tx - P.x, ty - P.y) < 10 && (f % 50) === 0) bark = true;
          }
        }
        // Smoke's own way there: round the pen (by its nearest corner) rather than into its fence; out by the gate if inside
        {
          const pn = L.pen, e = 10, x0 = pn.x - e, y0 = pn.y - e, x1 = pn.x + pn.w + e, y1 = pn.y + pn.h + e;
          const inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
          if (inside(P.x, P.y) && P.x > pn.x && P.x < pn.x + pn.w && P.y > pn.y && P.y < pn.y + pn.h) { tx = L.mouth.x; ty = L.mouth.y; }
          else { let hit = 0; for (let i = 1; i < 20; i++) if (inside(P.x + (tx - P.x) * i / 20, P.y + (ty - P.y) * i / 20)) hit = 1;
            if (hit) { let best = 1e9, bx = tx, by = ty; for (const [cx2, cy2] of [[x0 - 4, y0 - 4], [x1 + 4, y0 - 4], [x0 - 4, y1 + 4], [x1 + 4, y1 + 4]]) { if (cx2 < 8 || cx2 > 312 || cy2 < 46 || cy2 > 220) continue; const d = Math.hypot(cx2 - P.x, cy2 - P.y) + Math.hypot(tx - cx2, ty - cy2); if (d < best) { best = d; bx = cx2; by = cy2; } } tx = bx; ty = by; } }
        }
        const dx = tx - P.x, dy = ty - P.y;
        set('l', dx < -3); set('r', dx > 3); set('u', dy < -3); set('d', dy > 3); set('b', dash);
        if (shots && S.phase === 'storm' && !stormShot && S.bolts.length) { stormShot = 1; snap('storm'); }
        if (shots && f - lastShot > 900) { snap('f' + f); lastShot = f; }
      } else { for (const k of ['l', 'r', 'u', 'd', 'b']) set(k, false); }
      if (bark && !aPrev) { IN.press.a = true; set('a', true); barks++; } else set('a', false);
      aPrev = bark && !aPrev;
      G.step(); IN.endStep();
    }
    for (const a in held) IN.up(a, 1);
    const S = G.S;
    Object.assign(out, { f, mode: S.mode, stage: S.stage, misses, barks, score: S.score, cleared: S.fin ? 1 : 0 });
    if (shots) {
      const keep = G.S;
      G.S = JSON.parse(JSON.stringify(keep)); G.S.mode = 'continue'; G.S.t = 250; G.S.cs = 0; snap('continue');
      G.S.mode = 'gameover'; G.S.fin = 0; G.S.t = 200; snap('over');
      G.S.fin = 1; G.S.t = 260; snap('theend');
      G.S = G.attractState(); G.S.t = 100; snap('title2');
      G.S.mode = 'cast'; G.S.t = 300; snap('cast');
      G.S.mode = 'scores'; G.S.t = 10; snap('scores');
      G.S = { mode: 'entry', t: 20, score: 12345, name: ['S', 'M', 'K'], ni: 1, gm: 'normal' }; snap('entry');
    }
    return out;
}
function save(res) {
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); for (const [tag, url] of res.frames) fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(url.split(',')[1], 'base64')); }
  delete res.frames; console.log(JSON.stringify(res));
}
if (NODE) {
  // the bitbox core, the shared card and select parts and the game's files, with a canvas from @napi-rs/canvas
  const vm = require('vm'), ROOT = path.join(__dirname, '..', 'bitbox');
  const { createCanvas } = require(process.env.CANVAS || '@napi-rs/canvas'), store = {};
  Object.assign(global, { window: global, addEventListener() {}, removeEventListener() {}, location: { search: '' },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
    document: { createElement: () => createCanvas(1, 1), addEventListener() {} }, Chip: { play() {}, sfx() {}, stop() {} } });
  const ent = fs.readFileSync(path.join(ROOT, 'js/games.js'), 'utf8').match(/id: 'storm'.*files: \[([^\]]*)\]/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1).split('?')[0]);
  for (const f of ['js/core.js', 'js/stagecard.js', 'js/modesel.js'].concat(ent)) vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  const doc = global.document; doc.createElement = () => createCanvas(320, 240);
  body({ GM, shots: !!SHOTS, MAXF }).then(save).catch(e => { console.log('ERR', e.stack); process.exit(1); });
} else (async () => {
  const b = await chromium().launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 500, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/bitbox/?g=storm', { waitUntil: 'load' });
  await p.waitForFunction(() => window.BB && BB.GAMES.find(g => g.id === 'storm'), null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  const res = await p.evaluate(body, { GM, shots: !!SHOTS, MAXF });
  save(res);
  if (errs.length) console.log(errs.slice(0, 10).join('\n'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
})();
