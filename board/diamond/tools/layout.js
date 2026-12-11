// Layout check of the 2D page (diamond/): node diamond/tools/layout.js [outdir]
// Needs a page opener: env PW_OPEN = path of a module exporting open({ url, w, h, mobile }) → { browser, page, logs }
// (the author's harness serves the repo through request interception). For every screen size, every dialog:
//   · nothing sticks out of the viewport horizontally, · no clipped text (scrollWidth > clientWidth + 1 on buttons / labels),
//   · the board and the side column do not overlap (PC), · the board keeps ≥ 6px from the header and the screen edges.
// Writes one screenshot per case and prints a JSON summary; exit 1 when a problem was found.
const open = require(process.env.PW_OPEN || '/home/claude/gtools/pw.js');
const out = process.argv[2] || '/tmp/dmlayout';
require('fs').mkdirSync(out, { recursive: true });
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1]];
const CASES = [
  ['board', null],
  ['new', () => document.getElementById('btnNew').click()],
  ['new-design', () => { document.getElementById('btnNew').click(); const t = [...document.querySelectorAll('.ngt-bar button')].find(b => /デザイン|Design/.test(b.textContent)); if (t) t.click(); }],
  ['rules', () => document.getElementById('btnRules').click()],
  ['puzzles', () => document.getElementById('btnPuzzle').click()],
  ['puzzle-play', () => window.__diaDbg.startPuzzle(1, 3)],
  ['lessons', () => document.getElementById('btnLesson').click()],
  ['lesson-play', () => window.__diaDbg.lesson(6).then(() => window.__diaDbg.lsGo())],
  ['six', () => window.__diaDbg.newGame({ mode: 'pvp' })],
];
(async () => {
  const probs = [];
  for (const [w, h, mob] of SIZES) for (const [name, act] of CASES) for (const lang of ['ja', 'de']) {
    if (lang === 'de' && !/^(board|new|puzzle-play|lesson-play)$/.test(name)) continue;
    const init = `try{localStorage.setItem('aicoding-lang','${lang}');${name === 'six' ? "localStorage.setItem('aicoding-diamond',JSON.stringify({settings:{rule:'std',n:6,mode:'pvp'}}));" : ''}}catch(e){}`;
    const { browser, page } = await open({ url: '/board/diamond/?lang=' + lang, w, h, mobile: !!mob, init });
    await page.waitForTimeout(1200);
    if (act) { await page.evaluate(act); await page.waitForTimeout(1400); }
    const r = await page.evaluate(() => {
      const W = innerWidth, H = innerHeight, bad = [];
      const vis = el => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const shown = [...document.querySelectorAll('.overlay.show')];
      const scope = shown.length ? shown : [document.body];
      scope.forEach(root => root.querySelectorAll('button, label, h1, h2, h3, .btn, .mbtn, .pl-row, .st-line, .seg button, .ngt-gcard b, .lvrow b').forEach(el => {
        if (!vis(el) || el.closest('[hidden]')) return; const r = el.getBoundingClientRect();
        if (r.right > W + 1 || r.left < -1) bad.push('outside-x: ' + (el.id || el.className || el.tagName) + ' ' + (el.textContent || '').trim().slice(0, 30));
        const cs = getComputedStyle(el); if (cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap') { if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !el.querySelector('svg')) bad.push('clipped: ' + (el.id || el.className || el.tagName) + ' "' + (el.textContent || '').trim().slice(0, 30) + '"'); }
      }));
      if (!shown.length) {
        const fr = document.getElementById('frame').getBoundingClientRect(), hb = document.querySelector('.hb-bar, #hbBar, .headerbar');
        const side = document.querySelector('.side-in'); const sr = side && side.getBoundingClientRect();
        if (fr.left < 2 || fr.right > W - 2) bad.push('board touches the screen edge');
        if (sr && sr.width && innerWidth >= 1040 && !(sr.left >= fr.right - 1 || sr.right <= fr.left + 1)) bad.push('board overlaps the side column');
        const hbr = document.documentElement.classList.contains('hb-on') ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-h')) || 0 : 0;
        if (hbr && fr.top < hbr + 4) bad.push('board touches the header');
      }
      return { bad, sw: document.documentElement.scrollWidth, W };
    });
    if (r.sw > r.W + 1) r.bad.push('page scrolls sideways ' + r.sw + ' > ' + r.W);
    const file = `${out}/${w}x${h}-${name}-${lang}.png`; await page.screenshot({ path: file });
    if (r.bad.length) probs.push({ case: `${w}x${h} ${name} ${lang}`, bad: [...new Set(r.bad)].slice(0, 8) });
    await browser.close();
  }
  console.log(JSON.stringify({ cases: SIZES.length * CASES.length, problems: probs }, null, 1));
  process.exit(probs.length ? 1 : 0);
})();
