// The 2D rules tour: every task page can be solved on its board (playwright). node diamond/tools/rules_test.js
const open = require(process.env.PW_OPEN || '/home/claude/gtools/pw.js');
const T = [   // page → [tap, tap, …] as cube (x, z); 'goal' taps a hole of the top point
  [1, 'goal'], [2, [[0, 0], [1, 0]]], [3, [[0, 2], [0, 0]]], [4, [[0, 4], [0, -4]]], [5, [[-1, 2], [-1, 0]]], [6, 'win'], [7, 'win'], [8, [[-3, 3], [1, -1]]],
];
(async () => {
  const { browser, page, logs } = await open({ url: '/board/diamond/?lang=ja', w: 1366, h: 768 });
  await page.waitForTimeout(1200);
  const res = [];
  for (const [pg, taps] of T) {
    await page.evaluate(n => window.DiaRules.open(n), pg); await page.waitForTimeout(700);
    const cells = await page.evaluate(tp => {
      const E = window.DiamondEngine, at = (x, z) => E.CELLS.findIndex(c => c.x === x && c.z === z);
      if (tp === 'goal') return [E.CAMP10[3][0]];
      if (tp === 'win') { const R3 = E.CAMP10[3]; const hole = R3.slice().sort((a, b) => E.ROWS[3][b] - E.ROWS[3][a]).find(i => true); const svg = document.querySelector('#rulesBody svg'); const occ = new Set([...svg.querySelectorAll('.pc')].map(g => +g.dataset.i)); const empty = R3.filter(i => !occ.has(i)); const from = [...occ].find(i => !R3.includes(i)); return [from, empty[0]]; }
      return tp.map(([x, z]) => at(x, z));
    }, taps);
    for (const i of cells) {
      const p = await page.evaluate(i => { const B = window.DiaBoard, svg = document.querySelector('#rulesBody svg'); const pt = svg.createSVGPoint(); pt.x = B.X(i); pt.y = B.Y(i); const q = pt.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; }, i);
      await page.mouse.click(p.x, p.y); await page.waitForTimeout(1100);
    }
    await page.waitForTimeout(600);
    const ok = await page.evaluate(() => { const r = document.querySelector('#rulesBody'); return /rt-ok|ok/.test([...r.querySelectorAll('[class*=ok]')].map(e => e.className).join(' ')) || /そう、ここ|いいね！|ぴょん！|ぴょんぴょんぴょん|そのとおり|上がり！|ズドン|これで上がり/.test(r.textContent); });
    res.push(pg + ':' + (ok ? 'ok' : 'NG')); if (pg === 2) await page.screenshot({ path: '/tmp/rt2.png' });
  }
  console.log(res.join(' '), logs.filter(l => /pageerror/.test(l)).slice(0, 3));
  await browser.close();
  process.exit(res.some(r => /NG/.test(r)) ? 1 : 0);
})();
