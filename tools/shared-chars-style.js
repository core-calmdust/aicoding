/* 共通キャラ図鑑の絵柄の試作4案を描いて一覧にする → claude/shared-chars-style-proposals.webp
   node tools/shared-chars-style.js */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..');
const STYLES = [['sofubi', '案1 つやのあるソフビ人形風'], ['book', '案2 厚塗りの絵本風'], ['craft', '案3 フェルトと毛糸の手芸風'], ['stamp', '案4 消しゴムはんこのシール風']];
const WHO = [['one', '数字の子（イチカ・N）'], ['pen', '文房具の子（エンピ・N）'], ['box', 'SRの子（マスミ・数独のマス）']];
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
  await page.goto('file://' + path.join(ROOT, 'tools/shared-chars-style.html')); await page.waitForFunction(() => window.READY);
  const png = {};
  for (const [st] of STYLES) for (const [w] of WHO) {
    const svg = await page.evaluate(([s, w]) => window.draw(s, w), [st, w]);
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.waitForTimeout(120);
    png[st + w] = await page.locator('svg').screenshot({ omitBackground: true });
  }
  await browser.close();
  const cell = 300, small = 110, lab = 34, head = 60, W = 250 + WHO.length * cell + small * 2, H = head + STYLES.length * (cell + lab);
  const bgs = ['#fff7ee', '#f3f7ff', '#f6f1e8', '#f7f2fb'];
  const comps = [];
  const txt = (s, w, h, size, weight, anchor = 'start', x = 8) => { const L = s.split('\n'), y0 = h / 2 - (L.length - 1) * size * .65 + size * .35; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text font-family="Noto Sans CJK JP, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="#2f2b45">${L.map((l, k) => `<tspan x="${anchor === 'middle' ? w / 2 : x}" y="${y0 + k * size * 1.3}">${l}</tspan>`).join('')}</text></svg>`); };
  comps.push({ input: txt('共通キャラ図鑑：絵柄の試作（同じ3体を4つの絵柄で）　右端＝顔の寄りを 64px・32px に縮めたもの', W, head, 22, 700, 'start', 16), left: 0, top: 0 });
  for (let r = 0; r < STYLES.length; r++) {
    const [st, label] = STYLES[r], y = head + r * (cell + lab);
    comps.push({ input: await sharp({ create: { width: W, height: cell + lab, channels: 4, background: bgs[r] } }).png().toBuffer(), left: 0, top: y });
    comps.push({ input: txt(label.replace(' ', '\n'), 250, cell, 20, 700, 'start', 16), left: 0, top: y });
    for (let c = 0; c < WHO.length; c++) {
      comps.push({ input: await sharp(png[st + WHO[c][0]]).resize(cell, cell).png().toBuffer(), left: 250 + c * cell, top: y });
      comps.push({ input: txt(WHO[c][1], cell, lab, 14, 500, 'middle'), left: 250 + c * cell, top: y + cell });
    }
    // small icons: the face region of each character at 64 and 32 px
    for (let c = 0; c < WHO.length; c++) {
      const face = await sharp(png[st + WHO[c][0]]).extract({ left: 170, top: WHO[c][0] === 'pen' ? 210 : WHO[c][0] === 'box' ? 190 : 190, width: 260, height: 260 }).flatten({ background: '#ffffff' }).png().toBuffer();
      comps.push({ input: await sharp(face).resize(64, 64).png().toBuffer(), left: 250 + WHO.length * cell + 10, top: y + 20 + c * 92 });
      comps.push({ input: await sharp(face).resize(32, 32).png().toBuffer(), left: 250 + WHO.length * cell + 90, top: y + 36 + c * 92 });
    }
  }
  const out = path.join(ROOT, 'claude', 'shared-chars-style-proposals.webp');
  await sharp({ create: { width: W, height: H, channels: 4, background: '#ffffff' } }).composite(comps).webp({ quality: 86 }).toFile(out);
  console.log(out);
})();
