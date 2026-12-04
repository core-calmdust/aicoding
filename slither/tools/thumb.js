#!/usr/bin/env node
/* すうじループ — render the card picture images/slither.webp from tools/thumb.html (needs the local server on 8801) */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await p.goto('http://127.0.0.1:8801/slither/tools/thumb.html', { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  const out = path.join(__dirname, '..', '..', 'images', 'slither.png'); await p.screenshot({ path: out }); await b.close();
  require('child_process').execSync(`python3 -c "from PIL import Image; Image.open('${out}').save('${out.replace('.png', '.webp')}', 'WEBP', quality=86)" && rm '${out}'`);
  console.log('written', out.replace('.png', '.webp'));
})();
