/* さんすうクロス — how much of the screen the play area takes (2026-12-02 「画面に占めるゲーム画面の大きさ」)
   node tools/mathcross-playfit.js [baseURL] [--shots DIR]
   Play area = the stage bar + the board + the tools / keypad panel. For each window size and board (the smallest easy shape up to the
   biggest expert one) it measures: the play area's share of the free height (window − header), the board's share, the empty space
   above / below, the bar's gap to the board and whether it spans the board's width, the panel's top / bottom against the board's,
   and the cell size. Checks (PC): play area ≥ 75 % of the free height or ≥ 85 % of the free width (whichever binds) — for small boards too (2026-12-02: no cell cap), bar ≤ 14 px above
   the board and as wide as it (±2 px), panel top / bottom within 4 px of the board's, cells ≥ 40 px, the digits ≥ 45 % of the cell, nothing off screen;
   phones: everything on screen, cells ≥ 26 px. Exit 1 on a failure. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const SIZES = [[1280, 720, 0], [1366, 768, 0], [1440, 900, 0], [1920, 1080, 0], [2560, 1440, 0], [1820, 1870, 0], [390, 844, 1], [360, 640, 1]];
const BOARDS = [['easy', 'plus'], ['easy', 'ladder'], ['normal', 'snake'], ['hard', 'four'], ['expert', 'chain4']];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const fails = [], rows = [];
  for (const [w, h, mob] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: mob ? 2 : 1 });
    await ctx.route(/googleapis|firebase|gstatic\.com\/firebasejs/, r => r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-mathcross-rules-seen', '1'); localStorage.setItem('atlas-profile-asked', '1'); } catch (e) {} });
    const p = await ctx.newPage(); await p.goto(`${base}mathcross/?lang=ja`); await p.waitForTimeout(700);
    for (const [diff, shape] of BOARDS) {
      await p.evaluate(({ diff, shape }) => { const ov = document.querySelector('#ov'); if (ov) ov.hidden = true; MathCross.S.set.input = 'key'; MathCross.testPlay(MathCrossEngine.generate({ diff, shape, seed: 'fit-' + shape })); }, { diff, shape });
      await p.waitForTimeout(900);
      const m = await p.evaluate(mob => {
        const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
        const top = R('header.top'), bar = R('.gbar'), side = R('#side'), sheet = R('#board'), cells = [...document.querySelectorAll('#board .c.num')].map(e => e.getBoundingClientRect().width);
        const hh = top ? top.bottom : 0, free = innerHeight - hh, items = [bar, side, sheet].filter(Boolean);
        const t = Math.min(...items.map(r => r.top)), bt = Math.max(...items.map(r => r.bottom)), l = Math.min(...items.map(r => r.left)), rr = Math.max(...items.map(r => r.right));
        const kb = R('#kbHelp');
        return { vw: innerWidth, vh: innerHeight, hh, occH: (bt - t) / free, occW: (rr - l) / innerWidth, boardH: sheet.height / free, gapTop: t - hh, gapBot: innerHeight - Math.max(bt, kb ? kb.bottom : 0), barGap: sheet.top - bar.bottom, barW: bar.width - sheet.width, barL: bar.left - sheet.left,
          sideTop: side.top - sheet.top, sideL: side.left - sheet.left, sideW: side.width - sheet.width, sideBot: side.bottom - sheet.bottom, cell: Math.round(Math.min(...cells)), fr: (() => { const c = document.querySelector('#board .c.num'); return c ? parseFloat(getComputedStyle(c).fontSize) / c.getBoundingClientRect().width : 1; })(), cap: typeof LAY !== 'undefined' ? LAY.cap : 999, off: items.some(r => r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1) || (kb && kb.bottom > innerHeight + 1), compact: document.body.classList.contains('compact'), tall: document.body.classList.contains('tallpc') };
      }, !!mob);
      const tag = `${w}×${h} ${shape}`, f = x => fails.push(`${tag}: ${x}`);
      rows.push(`${tag.padEnd(22)} occH ${(m.occH * 100).toFixed(0)}% occW ${(m.occW * 100).toFixed(0)}% board ${(m.boardH * 100).toFixed(0)}% gaps ${Math.round(m.gapTop)}/${Math.round(m.gapBot)} bar ${Math.round(m.barGap)}px Δw ${Math.round(m.barW)} side ${Math.round(m.sideTop)}/${Math.round(m.sideBot)} cell ${m.cell} (digits ${(m.fr * 100).toFixed(0)}%)${m.compact ? ' (compact)' : m.tall ? ' (tall)' : ''}`);
      if (m.off) f('something off screen');
      if (!mob && !m.compact) {
        if (m.occH < .75 && m.occW < .85) f(`play area small (${(m.occH * 100).toFixed(0)}% of the height, ${(m.occW * 100).toFixed(0)}% of the width)`);
        if (m.barGap > 14 || m.barGap < 0) f(`bar ${Math.round(m.barGap)} px from the board`);
        if (Math.abs(m.barW) > 2 || Math.abs(m.barL) > 2) f(`bar not as wide as the board (Δ ${Math.round(m.barW)} px)`);
        if (m.tall ? (Math.abs(m.sideL) > 2 || Math.abs(m.sideW) > 2) : (Math.abs(m.sideTop) > 4 || Math.abs(m.sideBot) > 4)) f(`panel not level with / not as wide as the board (top ${Math.round(m.sideTop)}, bottom ${Math.round(m.sideBot)})`);
        if (m.cell < 40 || m.cell > 400) f(`cell ${m.cell} px`);
        if (m.fr < .45 || m.fr > .62) f(`digits ${(m.fr * 100).toFixed(0)} % of the cell`);
      } else if (m.cell < 26) f(`cell ${m.cell} px`);
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${shape}.png`) });
    }
    await ctx.close();
  }
  await b.close();
  rows.forEach(r => console.log(r));
  console.log(`playfit: ${rows.length} screens, ${fails.length} problems`); fails.forEach(x => console.log('  ' + x));
  process.exit(fails.length ? 1 : 0);
})();
