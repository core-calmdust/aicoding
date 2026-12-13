// BITBOX CONSOLE (arcade/retro): the sound after the page was away (arcade/retro/app.js audioFresh, こあ2 2026-12-13
// 「ブラウザからホームに戻って再び復活すると音が遅延することがある」). Boots the Famicom, Mega Drive and NEOGEO ROMs in Chrome and checks:
//   phone  — hidden → the context is suspended; shown → a tap builds a new context (the old one closed) and sound flows into it
//   frozen — a 'running' context whose worklet stops reporting: nothing is queued meanwhile, a tap rebuilds it
//   pc     — hidden → shown → a click leaves a healthy context alone
//   node tools/retro-fresh-test.js [pettantan-fc pettantan-md pettantan-ng]      (needs Playwright; serves the repo itself)
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const root = path.join(__dirname, '..');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['pettantan-fc', 'pettantan-md', 'pettantan-ng'];
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tap = p => p.evaluate(() => {
  const t = new Touch({ identifier: 7, target: document.body, clientX: 5, clientY: 5 });
  document.body.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true }));
  document.body.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t], bubbles: true }));
});
async function open(b, id, phone) {
  const ctx = await b.newContext(phone ? { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log(id, 'page error', e.message); fails++; });
  await p.addInitScript(() => {
    let hid = false;
    Object.defineProperty(Document.prototype, 'hidden', { get: () => hid, configurable: true });
    Object.defineProperty(Document.prototype, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible'), configurable: true });
    window.__away = h => { hid = h; document.dispatchEvent(new Event('visibilitychange')); };
    // count what reaches the worklets
    const P = MessagePort.prototype, pm = P.postMessage; window.__fed = 0;
    P.postMessage = function (m) { if (m && m.l) window.__fed++; return pm.apply(this, arguments); };
  });
  await p.goto('http://localhost:' + srv.address().port + '/arcade/retro/?g=' + id);
  await p.waitForFunction(() => window.RetroAudio && RetroAudio.on && RetroAudio.node && RetroAudio.ctx.state === 'running', null, { timeout: 30000 });
  await sleep(800);
  return p;
}
(async () => {
  await new Promise(r => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const id of ids) {
      let p = await open(b, id, true);
      await p.evaluate(() => { window.__c0 = RetroAudio.ctx; __away(true); }); await sleep(300);
      ok(await p.evaluate(() => __c0.state) === 'suspended', id + ' phone: hidden → the context is suspended');
      await p.evaluate(() => __away(false)); await sleep(300);
      // (focusgate may have paused the game on the way: carry on as the pause menu's "resume" would)
      await tap(p);
      await p.waitForFunction(() => RetroAudio.ctx !== __c0, null, { timeout: 5000 }).catch(() => {});
      await sleep(400);
      let r = await p.evaluate(() => ({ sw: RetroAudio.ctx !== __c0, old: __c0.state, now: RetroAudio.ctx.state, on: RetroAudio.on, log: RetroAudio.log.join(' | ') }));
      ok(r.sw && r.old === 'closed', id + ' phone: a tap after coming back → a new context, the old one closed (' + r.log + ', now ' + r.now + ', game ' + (r.on ? 'running' : 'paused') + ')');
      if (!r.on) { await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /つづける|Resume/.test(x.textContent)); if (b) b.click(); }); await sleep(300); }
      const f0 = await p.evaluate(() => __fed); await sleep(500);
      r = await p.evaluate(() => ({ fed: __fed, st: RetroAudio.ctx.state, frozen: RetroAudio.frozen }));
      ok(r.fed - f0 > 15 && r.st === 'running' && !r.frozen, id + ' phone: sound flows into the new context (' + (r.fed - f0) + ' frames in 0.5 s)');
      // frozen clock: the worklet stops reporting
      await p.evaluate(() => { window.__c1 = RetroAudio.ctx; RetroAudio.node.port.onmessage = null; });
      await sleep(500);
      const g0 = await p.evaluate(() => __fed); await sleep(400);
      r = await p.evaluate(() => ({ fed: __fed, frozen: RetroAudio.frozen }));
      ok(r.frozen && r.fed === g0, id + ' frozen: no reports → nothing is queued to come out late (' + (r.fed - g0) + ')');
      await sleep(1700); await tap(p);
      await p.waitForFunction(() => RetroAudio.ctx !== __c1, null, { timeout: 5000 }).catch(() => {});
      await sleep(500);
      r = await p.evaluate(() => ({ sw: RetroAudio.ctx !== __c1, frozen: RetroAudio.frozen, log: RetroAudio.log.join(' | ') }));
      ok(r.sw && !r.frozen, id + ' frozen: a tap rebuilds it (' + r.log + ')');
      await p.close();
      p = await open(b, id, false);
      await p.evaluate(() => { window.__c0 = RetroAudio.ctx; __away(true); }); await sleep(300); await p.evaluate(() => __away(false)); await sleep(300);
      await p.mouse.click(5, 5); await sleep(500);
      r = await p.evaluate(() => ({ same: RetroAudio.ctx === __c0, log: RetroAudio.log.length }));
      ok(r.same && !r.log, id + ' pc: a healthy context is left alone after coming back');
      await p.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
