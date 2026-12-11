#!/usr/bin/env node
/* ひとふでライン — how much of the screen the play area takes (2026-12-02 「画面に占めるゲーム画面の大きさ」)
   node hitofude/tools/playfit.js [baseURL] [--shots dir]
   Play area = the top bar + the board panel + the controls. For PC sizes (1280×720 … 2560×1440, a tall 1820×1870) and phones
   (390×844, 360×640), on the first stage and the biggest one, it measures the play area's share of the free height, the board panel's
   share, the drawn figure's size, the gaps above / below, and whether the bar and the controls line up with the board panel.
   Checks on PC: play area ≥ 80 % of the height or ≥ 85 % of the width, board panel ≥ 60 % of the height (or ≥ 80 % of the width),
   the figure ≥ 60 % of the board panel (2026-12-02: small figures grow on PC), bar and controls as wide as the board panel (±2 px) and right against it (≤ 14 px), every point inside the panel, nothing off screen.
   Phones: nothing off screen and the figure inside the board. Exit 1 on a failure. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const SIZES = [[1280, 720, 0], [1366, 768, 0], [1440, 900, 0], [1920, 1080, 0], [2560, 1440, 0], [1820, 1870, 0], [390, 844, 1], [360, 640, 1]];
const STAGES = [['first', 0, 0], ['big', 23, 19]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const fails = [], rows = [];
  for (const [w, h, mob] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: mob ? 2 : 1 });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('pf')) return; sessionStorage.setItem('pf', '1'); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hitofude', JSON.stringify({ seenRule: { o: 1, d: 1, c: 1 }, name: 'テスト' })); });
    const p = await ctx.newPage(); await p.goto(`${base}hitofude/?mock=1`, { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    for (const [nm, l, s] of STAGES) {
      await p.evaluate(([l, s]) => { document.querySelectorAll('.mw').forEach(e => { e.hidden = true; }); HitoApp.play(l, s); }, [l, s]); await p.waitForTimeout(900); await p.evaluate(() => document.querySelectorAll('.mw').forEach(e => { e.hidden = true; }));
      const m = await p.evaluate(() => {
        const R = q => document.querySelector(q).getBoundingClientRect(), bar = R('#play .pbar'), bd = R('#pBoardWrap'), ct = R('#play .pctl'), vh = innerHeight, vw = innerWidth;
        const B = HitoApp.board, pts = []; for (let i = 0; i < B.puzzle.N; i++) pts.push(B.nodeXY(i));
        const fx = Math.min(...pts.map(q => q[0])), Fx = Math.max(...pts.map(q => q[0])), fy = Math.min(...pts.map(q => q[1])), Fy = Math.max(...pts.map(q => q[1]));
        const top = Math.min(bar.top, bd.top), bot = Math.max(ct.bottom, bd.bottom);
        return { barH: bar.height, vw, vh, occH: (bot - top) / vh, occW: bd.width / vw, boardH: bd.height / vh, boardW: bd.width / vw, fig: Math.round(Math.max(Fx - fx, Fy - fy)), figB: Math.max((Fx - fx) / bd.width, (Fy - fy) / bd.height), figH: (Fy - fy) / vh, gapTop: top, gapBot: vh - bot,
          barW: bar.width - bd.width, barL: bar.left - bd.left, ctW: ct.width - bd.width, ctL: ct.left - bd.left, barGap: (document.getElementById('pRule').hidden ? bd.top : R('#pRule').top) - bar.bottom, ctGap: ct.top - bd.bottom,
          outPts: pts.some(q => q[0] < bd.left || q[0] > bd.right || q[1] < bd.top || q[1] > bd.bottom), off: [bar, bd, ct].some(r => r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1), pc: vw >= 1040 };
      });
      const tag = `${w}×${h} ${nm}`, f = x => fails.push(`${tag}: ${x}`), pc = (x, d = 0) => (x * 100).toFixed(d) + '%';
      rows.push(`${tag.padEnd(16)} occH ${pc(m.occH)} board ${pc(m.boardH)}×${pc(m.boardW)} figure ${m.fig}px (${pc(m.figH)} of h, ${pc(m.figB)} of the board) gaps ${Math.round(m.gapTop)}/${Math.round(m.gapBot)} bar Δw ${Math.round(m.barW)} gap ${Math.round(m.barGap)} · ctl Δw ${Math.round(m.ctW)} gap ${Math.round(m.ctGap)}`);
      if (m.barH < 44) f(`top bar collapsed (${Math.round(m.barH)} px)`);   // 2026-12-02: a progress-bar rule sharing the class squashed it
      if (m.off) f('something off screen'); if (m.outPts) f('a point outside the board');
      if (m.pc) {
        if (m.occH < .8 && m.occW < .85) f(`play area small (${pc(m.occH)})`);
        if (m.boardH < .6 && m.boardW < .8) f(`board panel small (${pc(m.boardH)} of the height)`);
        if (m.figB < .6) f(`figure small (${pc(m.figB)} of the board panel)`);   // 2026-12-02: small figures grow on PC too
        if (Math.abs(m.barW) > 2 || Math.abs(m.barL) > 2) f(`bar not as wide as the board (Δ ${Math.round(m.barW)})`);
        if (Math.abs(m.ctW) > 2 || Math.abs(m.ctL) > 2) f(`controls not as wide as the board (Δ ${Math.round(m.ctW)})`);
        if (m.barGap > 14 || m.ctGap > 14) f(`bar / controls apart from the board (${Math.round(m.barGap)} / ${Math.round(m.ctGap)} px)`);
      }
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${nm}.png`) });
    }
    await ctx.close();
  }
  await b.close();
  rows.forEach(r => console.log(r));
  console.log(`playfit: ${rows.length} screens, ${fails.length} problems`); fails.forEach(x => console.log('  ' + x));
  process.exit(fails.length ? 1 : 0);
})();
