// カードの絵（cards.js の svgOf）を 1024×768 の webp に焼いて abyss/art/ に置く。絵を変えたら実行し、cards.js の ART_V を上げる
// node tools/bakeart.js [BASE]   （BASE は リポジトリの根を配るサーバー。既定 http://localhost:8737/）
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://localhost:8737/', OUT = path.join(__dirname, '..', 'art');
(async () => { const b = await chromium.launch(); try {
  fs.mkdirSync(OUT, { recursive: true });
  const p = await b.newPage({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 });
  await p.goto(BASE + 'abyss/tools/thumb.html'); await p.waitForFunction(() => window.ScrawlCards);
  const ids = await p.evaluate(() => Object.keys(ScrawlCards.ART));
  for (const id of ids) {
    await p.evaluate(id => { document.body.innerHTML = `<div id="a" style="position:fixed;left:0;top:0;width:1024px;height:768px">${ScrawlCards.svgOf(id).replace('<svg ', '<svg style="display:block;width:100%;height:100%" ')}</div>`; document.body.style.margin = 0; }, id);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const png = `/tmp/bake-${id}.png`; await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 1024, height: 768 } });
    execSync(`python3 -c "from PIL import Image; Image.open('${png}').convert('RGB').save('${OUT}/${id}.webp', quality=82, method=6)"`);
    console.log(id, fs.statSync(`${OUT}/${id}.webp`).size);
  }
} finally { await b.close(); } })();
