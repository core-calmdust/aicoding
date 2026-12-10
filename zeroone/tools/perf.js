#!/usr/bin/env node
/* 橋をかけろ — the battery check (node hashi/tools/perf.js [baseURL]).
   A phone (390×844, DPR 3, CPU ×4 slower) on a big stage: (1) a still board draws nothing for 2 s; (2) the frame time while bridges
   are laid (p50 / p95 of the board's own draw); (3) back to still: nothing drawn again after the animations end. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://localhost:8802/').replace(/\/?$/, '/');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => { localStorage.setItem('aicoding-hashi', JSON.stringify({ seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 }, gift: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); });
  await p.goto(base + 'hashi/?stage=18-20', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.HashiApp && HashiApp.board && HashiApp.board.puzzle, null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const idle = await p.evaluate(async () => { const m0 = HashiApp.board.metrics.draws; await new Promise(r => setTimeout(r, 2000)); return HashiApp.board.metrics.draws - m0; });
  const busy = await p.evaluate(async () => { const B = HashiApp.board, P = B.puzzle, ms = []; let e = 0;
    for (let i = 0; i < 8; i++) { while (e < P.E && !P.sol[e]) e++; if (e >= P.E) break; B.set(e, 1); e++; const t0 = performance.now(); let last = B.metrics.draws;
      while (performance.now() - t0 < 500) { await new Promise(r => requestAnimationFrame(r)); const m = B.metrics; if (m.draws !== last) { ms.push(m.drawMs); last = m.draws; } } }
    ms.sort((a, b) => a - b); return { frames: ms.length, p50: ms[ms.length >> 1], p95: ms[Math.floor(ms.length * .95)] }; });
  await p.waitForTimeout(1500);
  const idle2 = await p.evaluate(async () => { const m0 = HashiApp.board.metrics.draws; await new Promise(r => setTimeout(r, 2000)); return HashiApp.board.metrics.draws - m0; });
  console.log(`still: ${idle} draws in 2 s · laying 8 bridges: ${busy.frames} frames, draw p50 ${busy.p50.toFixed(1)} ms p95 ${busy.p95.toFixed(1)} ms (CPU ×4) · still again: ${idle2} draws`);
  await b.close();
  process.exit(idle || idle2 ? 1 : 0);
})();
