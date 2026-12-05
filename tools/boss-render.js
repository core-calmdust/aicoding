#!/usr/bin/env node
/* アトラモ（ボス・案内役）の画像を書き出す（atlas/tools/bosses.html を headless Chromium で開いて描く）。
   使い方（リポジトリのルートで、別の端末で python3 -m http.server 8765 を起動しておく）：
     node tools/boss-render.js golf                 → images/atlas/av/boss-golf-<n>-<0..3>.webp（256px）を全部書き出す
     node tools/boss-render.js golf --png /tmp/a    → 640px の PNG を /tmp/a に書き出すだけ（見た目の確認・差分比較用。webp は触らない）
     node tools/boss-render.js --id greenmo-1       → 1枚だけ（ボス以外の id も可：案内役など。tier は id の末尾 -0〜3）
     オプション：--port 8765（サーバーのポート）
   three.js r128 は cdnjs から読むページなので、/tmp/three-r128.min.js に置いた写しに差し替える（無ければ一度だけ取りに行く）。
   256px への縮小と webp 化は Python（Pillow、LANCZOS・quality 90）。ブラウザは1つだけ開き、終わったら閉じる。 */
'use strict';
const path = require('path'), fs = require('fs'), { execSync, execFileSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const port = opt('--port') || '8765', pngDir = opt('--png'), one = opt('--id');
const game = args[0];
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', THREE_LOCAL = '/tmp/three-r128.min.js';
if (!fs.existsSync(THREE_LOCAL)) execFileSync('curl', ['-s', '-o', THREE_LOCAL, THREE_URL]);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.route(THREE_URL, r => r.fulfill({ path: THREE_LOCAL, contentType: 'application/javascript' }));
    page.on('pageerror', e => console.error('pageerror:', e.message));
    await page.goto(`http://localhost:${port}/atlas/tools/bosses.html`);
    await page.waitForFunction(() => window.READY, null, { timeout: 60000 });
    const ids = one ? [one] : await page.evaluate(g => { const L = AtlasNPC.BOSSES[g] || []; const o = [];
      L.forEach((b, i) => { for (let t = 0; t < 4; t++) if (!b.cel || t === 3) o.push(`boss-${g}-${i + 1}-${t}`); }); return o; }, game);
    if (!ids.length) throw new Error('no ids for ' + game);
    if (pngDir) fs.mkdirSync(pngDir, { recursive: true });
    for (const id of ids) {
      const url = await page.evaluate(id => window.render(id), id);
      const buf = Buffer.from(url.split(',')[1], 'base64');
      if (pngDir) { fs.writeFileSync(path.join(pngDir, id + '.png'), buf); console.log('png', id); continue; }
      const tmp = `/tmp/boss-render-${process.pid}.png`; fs.writeFileSync(tmp, buf);
      const out = path.join(ROOT, 'images/atlas/av', id + '.webp');
      execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGBA").resize((256,256),Image.LANCZOS).save(sys.argv[2],"WEBP",quality=90,method=6)', tmp, out]);
      fs.unlinkSync(tmp); console.log('webp', path.relative(ROOT, out));
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
