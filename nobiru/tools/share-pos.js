/* にょろろんアナゴン — the clear card's share button must not sit under the stuck action bar (2026-12-08).
   node nobiru/tools/share-pos.js → for several phone sizes, finishes stage 4-6 and prints how much the share button and the action buttons overlap. */
const W = require('./pw.js');
(async () => {
  const b = await W.browser(); let bad = 0;
  for (const [w, h] of [[320, 568], [375, 667], [375, 812], [390, 844], [414, 896], [430, 932]]) {
    const ctx = await W.context(b, { viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
    await p.goto(W.BASE + 'nobiru/?mock=1'); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.evaluate(() => NobiApp.play(3, 5)); await p.waitForTimeout(400);
    await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E, sol = P.sol, st = E.newState(P); for (let i = 1; i < sol.length - 1; i++) { if (st.path.length > i) continue; E.move(P, st, E.dirOf(P, st.path[st.path.length - 1], sol[i])); } B.load(P, st); NobiApp.G.running = true; NobiApp.G.t0 = performance.now() - 40000; });
    await p.waitForTimeout(200); await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, st = B.state, d = NobiApp.E.legal(P, st)[0]; B.go(d); });
    await p.waitForTimeout(4500);
    const r = await p.evaluate(() => { const s = document.querySelector('.clearov .scbtn'), bs = [...document.querySelectorAll('.clearov .cact > .btn')]; if (!s) return null; const a = s.getBoundingClientRect(); let ov = 0; for (const e of bs) { const c = e.getBoundingClientRect(); const x = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)), y = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)); ov = Math.max(ov, Math.min(x, y)); } const top = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2); return { ov: Math.round(ov), hit: !!(top && s.contains(top)), h: Math.round(a.height) }; });
    console.log(`${w}x${h}`, JSON.stringify(r)); if (!r || r.ov > 0 || !r.hit) bad++;
    await p.screenshot({ path: `${process.env.OUT || '/tmp/nsh'}/${w}x${h}.png` }); await ctx.close();
  }
  console.log(bad ? `NG ${bad}` : 'OK'); await b.close();
})();
