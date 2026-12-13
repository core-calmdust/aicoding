// BITBOX ARCADE: the sound after the page was away (bitbox/js/chip.js Fresh, こあ2 2026-12-13「ブラウザからホームに戻って
// 再び復活すると音が遅延することがある」). Runs the real page in Chrome and checks:
//   phone  — hidden → shown → a tap rebuilds the context; the song carries on at the same place; the old context is closed;
//            a song started while the rebuild waits is the one that plays after it
//   frozen — a 'running' context whose clock stands still: effects are dropped (not queued to come out late), a tap rebuilds it
//   pc     — hidden → shown → a click leaves a healthy context alone
//   node tools/bitbox-fresh-test.js            (needs Playwright; serves the repo itself)
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const root = path.join(__dirname, '..');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page(b, phone) {
  const ctx = await b.newContext(phone ? { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('page error', e.message); fails++; });
  await p.addInitScript(() => {
    // hidden / shown on demand (the home screen and back)
    let hid = false;
    Object.defineProperty(Document.prototype, 'hidden', { get: () => hid, configurable: true });
    Object.defineProperty(Document.prototype, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible'), configurable: true });
    window.__away = h => { hid = h; document.dispatchEvent(new Event('visibilitychange')); };
  });
  await p.goto('http://localhost:' + srv.address().port + '/bitbox/?g=mochi');
  await p.waitForFunction(() => window.Chip && Chip.node && Chip.ctx && Chip.ctx.state === 'running', null, { timeout: 20000 });
  await p.evaluate(() => { Chip.release(); Chip.play('title'); });
  return p;
}
// a tap that touches nothing of the page's (the real taps land on the hall / screen, which start and stop songs of their own)
const tap = p => p.evaluate(() => {
  const t = new Touch({ identifier: 7, target: document.body, clientX: 5, clientY: 5 });
  document.body.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true }));
  document.body.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t], bubbles: true }));
});
const snap = p => p.evaluate(() => Chip.fresh.ask(Chip.node, Chip.ctx, 500));

(async () => {
  await new Promise(r => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    // ---- phone
    let p = await page(b, true);
    await sleep(1500);
    await p.evaluate(() => { window.__c0 = Chip.ctx; __away(true); });
    await sleep(300);
    ok(await p.evaluate(() => Chip.ctx.state) === 'suspended', 'phone: hidden → the context is suspended');
    const before = await snap(p);   // (answers null: suspended) — take the place the page left it at from the snapshot taken on hide
    const hs = await p.evaluate(() => Chip.fresh.hideSnap);
    ok(!before && hs && hs.name === 'title' && hs.tick > 30, 'phone: the song\'s place is noted as the page goes away (' + (hs && hs.name) + '@' + (hs && hs.tick) + ')');
    await p.evaluate(() => __away(false));
    await sleep(400);
    const s1 = await snap(p);
    await tap(p);
    await p.waitForFunction(() => Chip.fresh.log.some(l => l.ev === 'swap'), null, { timeout: 5000 }).catch(() => {});
    const r = await p.evaluate(() => ({ swapped: Chip.ctx !== __c0, old: __c0.state, now: Chip.ctx.state, log: Chip.fresh.log.map(l => l.ev + (l.x ? ' ' + l.x : '')) }));
    ok(r.swapped && r.old === 'closed' && r.now === 'running', 'phone: a tap after coming back → a new context, the old one closed (' + r.log.join(' | ') + ')');
    await sleep(300);
    const s2 = await snap(p);
    // (as many 60 Hz ticks on as time went by: no jump back to the start, no part played twice or skipped beyond a few ticks)
    const want = s1 && s2 ? s1.tick + (s2.w - s1.w) * 60 : 0;
    ok(s2 && s2.name === 'title' && s1 && Math.abs(s2.tick - want) < 12, 'phone: the song carries on where it was (' + (s1 && s1.tick) + ' → ' + (s2 && s2.tick) + ', time says ' + Math.round(want) + ')');
    // a second tap does nothing more
    await tap(p); await sleep(300);
    ok(await p.evaluate(() => Chip.fresh.log.filter(l => l.ev === 'rebuild').length) === 1, 'phone: only the first tap after coming back rebuilds');
    // a song asked for while the rebuild waits for the old worklet's answer
    await p.evaluate(() => { __away(true); }); await sleep(200); await p.evaluate(() => __away(false)); await sleep(2200);
    await p.evaluate(() => { window.__c1 = Chip.ctx; addEventListener('touchend', () => setTimeout(() => Chip.play('over'), 0), { once: true }); });
    await tap(p);
    await p.waitForFunction(() => Chip.ctx !== __c1, null, { timeout: 5000 }).catch(() => {});
    await sleep(200);
    const s3 = await snap(p);
    ok(s3 && s3.name === 'over', 'phone: a song started during the rebuild is the one playing after it (' + (s3 && s3.name) + ')');
    // hidden while the game asked for sound: the new context follows the page (suspended while away)
    await p.evaluate(() => { Chip.setAway(true); });
    ok(await p.evaluate(() => Chip.ctx.state === 'suspended' || new Promise(r => setTimeout(() => r(Chip.ctx.state === 'suspended'), 200))), 'phone: the rebuilt context follows the page\'s away (suspended)');
    await p.evaluate(() => Chip.setAway(false));
    await p.close();

    // ---- frozen clock
    p = await page(b, true);
    await sleep(800);
    await p.evaluate(() => { const c = Chip.ctx, t = c.currentTime; window.__c0 = c; Object.defineProperty(c, 'currentTime', { get: () => t, configurable: true }); });
    await sleep(700);
    const fr = await p.evaluate(() => { let n = 0; const post = Chip.node.port.postMessage.bind(Chip.node.port); Chip.node.port.postMessage = m => { if (m.type === 'sfx') n++; post(m); }; Chip.sfx(Object.keys(Chip.sfxs)[0]); return { live: Chip.live(), n }; });
    ok(!fr.live && fr.n === 0, 'frozen: the clock stands still → live() is false and an effect is dropped, not queued');
    await tap(p);
    await p.waitForFunction(() => Chip.ctx !== __c0, null, { timeout: 5000 }).catch(() => {});
    const fz = await p.evaluate(() => ({ sw: Chip.ctx !== __c0, live: Chip.live(), log: Chip.fresh.log.map(l => l.ev + (l.x ? ' ' + l.x : '')) }));
    await sleep(400);
    ok(fz.sw && await p.evaluate(() => Chip.live()), 'frozen: a tap rebuilds it and the sound is live again (' + fz.log.join(' | ') + ')');
    await p.close();

    // ---- PC
    p = await page(b, false);
    await sleep(800);
    await p.evaluate(() => { window.__c0 = Chip.ctx; __away(true); }); await sleep(300); await p.evaluate(() => __away(false)); await sleep(800);
    await p.mouse.click(640, 400); await sleep(600);
    const pc = await p.evaluate(() => ({ same: Chip.ctx === __c0, st: Chip.ctx.state, lag: Chip.fresh.lag() }));
    ok(pc.same && pc.st === 'running', 'pc: a healthy context is left alone after coming back (lag ' + JSON.stringify(pc.lag) + ')');
    await p.close();
  } finally { await b.close(); srv.close(); }
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
