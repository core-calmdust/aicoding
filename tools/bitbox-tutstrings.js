// BITBOX: every tutorial line of every game in every language, as the hall gives it to the game (game.tutStr), for
// tools/bitbox-tutfont.py. Writes JSON { game: { lang: [line, ...] } } to stdout.
// Needs a local server at the repo root (default http://localhost:8765, env BB_BASE) and Playwright:
//   python3 -m http.server 8765 &   node tools/bitbox-tutstrings.js > /tmp/tut.json   [game ids; default: every game with a tutorial]
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.BB_BASE || 'http://localhost:8765';
(async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto(BASE + '/bitbox/'); await p.waitForFunction(() => window.BB && BB.GAMES && window.BBX);
  let ids = process.argv.slice(2);
  if (!ids.length) ids = await p.evaluate(() => BB_LIST.map(e => e.id));
  const out = {};
  for (const id of ids) {
    await p.goto(BASE + '/bitbox/?g=' + id, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.BBX && BBX.game && BBX.game.boot, null, { timeout: 30000 }).catch(() => {});
    const has = await p.evaluate(() => !!(BBX.game && BBX.game.startTutorial));
    if (!has) continue;
    out[id] = await p.evaluate(() => {
      const G = BBX.game, ls = document.getElementById('langSel'), r = {};
      G.startTutorial(); const n = G.tutInfo().of;
      for (const o of ls.options) {
        ls.value = o.value; ls.dispatchEvent(new Event('change')); r[o.value] = [];
        for (let i = 0; i < n; i++) { G.S.tut.i = i; const k = G.tutInfo().key, t = G.tutStr(k + 't'); r[o.value].push(G.tutStr(k)); if (t !== k + 't') r[o.value].push(t); }   // (+ a touch screen's own line, <key>t)
        for (const L of (G.TUT || [])) for (const k of [L.keyP, L.keyT]) if (k) r[o.value].push(G.tutStr(k));   // (+ the lines a game keeps per device: TUT keyP / keyT, HOOK & LADDER)
      }
      return r;
    });
  }
  process.stdout.write(JSON.stringify(out)); await b.close();
})();
