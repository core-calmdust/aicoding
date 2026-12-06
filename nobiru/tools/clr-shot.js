/* にょろろんアナゴン — the clear card on an iPhone-sized page (390×844, DPR 3): finishes stages and saves pictures to /tmp/nobi/clr. node nobiru/tools/clr-shot.js "L,S;L,S" (0-based) */
const W = require('./pw.js');
(async () => {
  const b = await W.browser(); const ctx = await W.context(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
  await p.goto(W.BASE + 'nobiru/?mock=1'); await p.waitForFunction(() => document.body.classList.contains('ready'));
  for (const [l, s] of (process.argv[2] || '0,3;11,29').split(';').map(x => x.split(',').map(Number))) {
    await p.evaluate(([l, s]) => NobiApp.play(l, s), [l, s]); await p.waitForTimeout(400);
    await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E, sol = P.sol, st = E.newState(P); for (let i = 1; i < sol.length - 1; i++) { if (st.path.length > i) continue; E.move(P, st, E.dirOf(P, st.path[st.path.length - 1], sol[i])); } B.load(P, st); NobiApp.G.running = true; NobiApp.G.t0 = performance.now() - 8400; });
    await p.waitForTimeout(200); await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, st = B.state, d = NobiApp.E.legal(P, st)[0]; B.go(d); });
    await p.waitForTimeout(4500); await p.screenshot({ path: `/tmp/nobi/clr/${l + 1}-${s + 1}.png` }); await p.evaluate(() => NobiApp.closeClear());
  }
  await b.close();
})();
