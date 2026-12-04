// drive the page: South bids / plays by the system and the rules of thumb; screenshots along the way
// node bridge/tools/autoplay.js url outprefix w h phone
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const [url, out, w, h, phone] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const ctx = await b.newContext({ viewport: { width: +w || 1440, height: +h || 900 }, hasTouch: !!+phone, isMobile: !!+phone });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(1500);
  await p.evaluate(() => { localStorage.clear(); });
  await p.goto(url); await p.waitForTimeout(1500);
  let shots = 0;
  for (let i = 0; i < 400; i++) {
    const st = await p.evaluate(() => { const A = window.BrApp, S = A.S; if (!S) return 'none'; if (A.U.res) return 'res'; if (S.phase === 'auction' && S.turn === 0) { A.doCall(0, A.BS.choose(S, 0, 20).c); return 'bid'; } if (S.phase === 'play' && !A.U.trickShow) { const ds = S.contract && (S.contract.decl & 1) === 0; const mine = S.turn === 0 || (ds && S.turn === 2); if (mine) { A.act(S.turn, A.AI.heur(S, S.turn)); return 'play' + S.log.length; } } return S.phase + S.log.length; });
    if (st === 'play8' && shots === 0) { await p.waitForTimeout(700); await p.screenshot({ path: out + '-play.png' }); shots++; }
    if (st === 'res') { await p.waitForTimeout(800); await p.screenshot({ path: out + '-res.png' }); break; }
    await p.waitForTimeout(250);
  }
  console.log('errors:', errs.join(' | ') || 'none');
  await b.close();
})();
