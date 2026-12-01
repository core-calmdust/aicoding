/* 共通スキンの絵を描く：shared/skins/img/<id>.webp（タイル 512px・情景 1920×1200）、<id>-p.webp（縦 1080×1920）、t/<id>.webp（サムネ 360×225）、
   一覧 claude/shared-skins-sheet.webp。 node tools/shared-skins/render.js [id,id,…]（tools/shared-chars/fredoka.ttf を使う） */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'shared', 'skins', 'img');
fs.mkdirSync(path.join(OUT, 't'), { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1920 } });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('file://' + path.join(__dirname, 'render.html')); await page.waitForFunction(() => window.READY);
  const all = await page.evaluate(() => SharedSkins.list.map(id => [id, SharedSkins.info(id).tile, SharedSkins.rarity(id), SharedSkins.name(id, 'ja')]));
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  for (const [id, tile] of all) {
    if (only && !only.includes(id)) continue;
    if (tile) {
      await page.evaluate(id => window.show(id, 512, 512), id);
      const png = await page.locator('svg').screenshot();
      await sharp(png).webp({ quality: 82 }).toFile(path.join(OUT, id + '.webp'));
      const b = await sharp(png).resize(180, 180).toBuffer();
      const big = await sharp({ create: { width: 360, height: 360, channels: 3, background: '#fff' } }).composite([[0, 0], [180, 0], [0, 180], [180, 180]].map(([x, y]) => ({ input: b, left: x, top: y }))).png().toBuffer();
      await sharp(big).extract({ left: 0, top: 0, width: 360, height: 225 }).webp({ quality: 80 }).toFile(path.join(OUT, 't', id + '.webp'));
    } else {
      for (const [W, H, suf] of [[1920, 1200, ''], [1080, 1920, '-p']]) {
        await page.setViewportSize({ width: W, height: H });
        await page.evaluate(([id, W, H]) => window.show(id, W, H), [id, W, H]);
        const png = await page.locator('svg').screenshot();
        await sharp(png).webp({ quality: 78 }).toFile(path.join(OUT, id + suf + '.webp'));
        if (!suf) await sharp(png).resize(360, 225).webp({ quality: 80 }).toFile(path.join(OUT, 't', id + '.webp'));
      }
    }
    console.log(id);
  }
  await browser.close();
  // the sheet
  const RB = { R: '#eaf2fb', SR: '#f1eafb', SSR: '#fff3d6', UR: '#ffe8f4' }, C = 6, cw = 360, ch = 225 + 34, comps = [];
  for (let k = 0; k < all.length; k++) {
    const [id, , r, nm] = all[k], x = (k % C) * (cw + 12) + 12, y = Math.floor(k / C) * (ch + 12) + 12;
    comps.push({ input: await sharp({ create: { width: cw, height: ch, channels: 4, background: RB[r] } }).png().toBuffer(), left: x, top: y });
    comps.push({ input: await sharp(path.join(OUT, 't', id + '.webp')).png().toBuffer(), left: x, top: y });
    comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="34"><text x="${cw / 2}" y="23" font-family="Noto Sans CJK JP, sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#2f2b45">${r} ${nm}</text></svg>`), left: x, top: y + 225 });
  }
  const rows = Math.ceil(all.length / C);
  await sharp({ create: { width: C * (cw + 12) + 12, height: rows * (ch + 12) + 12, channels: 4, background: '#ffffff' } }).composite(comps).webp({ quality: 82 }).toFile(path.join(ROOT, 'claude', 'shared-skins-sheet.webp'));
  console.log('sheet');
})();
