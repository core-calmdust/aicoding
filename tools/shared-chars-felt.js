/* フェルトと毛糸の手芸風 v2 の試作一覧 → claude/shared-chars-style-felt-v2.webp
   --v3：目を縫い付けボタンに（→ shared-chars-style-felt-v3.webp）。上段：3体（にっこり）＋64px・32px、中段：同じ3体の表情違い、下段：表情13種（イチカ）。 node tools/shared-chars-felt.js */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..');
const EXJ = { smile: 'にっこり', happy: '満面', calm: 'おだやか', fight: '決意', wink: 'ウインク', pout: 'ぷんすか', cry: '涙', wow: 'びっくり', shy: '照れ', proud: '得意げ', sleepy: '眠い', yum: 'もぐもぐ', sparkle: 'キラキラ目' };
(async () => {
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
  const V4 = process.argv.includes('--v4'), V3 = V4 || process.argv.includes('--v3');
  await page.goto('file://' + path.join(ROOT, 'tools/shared-chars-felt.html')); await page.waitForFunction(() => window.READY);
  const EXPR = await page.evaluate(() => window.EXPR);
  const shot = async (who, ex) => { const svg = await page.evaluate(([w, e, b]) => { window.BTN = b; return window.draw(w, e); }, [who, ex, V4 ? 'x' : V3]); await page.goto('file://' + path.join(ROOT, 'tools/shared-chars-felt.html')); await page.evaluate(h => { document.body.innerHTML = h; }, svg); await page.waitForTimeout(150); return page.locator('svg').screenshot({ omitBackground: true }); await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&display=swap" rel="stylesheet"></head><body style="margin:0;background:transparent">${svg}</body></html>`); await page.waitForTimeout(150); return page.locator('svg').screenshot({ omitBackground: true }); };
  const R1 = [['one', 'smile', '数字の子 イチカ（N）'], ['pen', 'smile', '文房具の子 エンピ（N）'], ['box', 'wow', 'SRの子 マスミ（数独のマス）']];
  const R2 = [['one', 'happy', 'イチカ：満面'], ['pen', 'wink', 'エンピ：ウインク'], ['box', 'fight', 'マスミ：決意']];
  const img = {};
  for (const [w, e] of [...R1, ...R2]) img[w + e] = await shot(w, e);
  for (const e of EXPR) img['ex' + e] = await shot('one', e);
  const ORIG = V4 ? [] : null;
  if (V4) { await page.goto('file://' + path.join(ROOT, 'tools/shared-chars-style.html')); await page.waitForFunction(() => window.READY);
    for (const w of ['one', 'pen', 'box']) { const svg = await page.evaluate(w => window.draw('craft', w), w); await page.evaluate(h => { document.body.innerHTML = h; }, svg); await page.waitForTimeout(150); ORIG.push(await page.locator('svg').screenshot({ omitBackground: true })); } }
  await browser.close();
  const cell = 300, lab = 30, head = 56, side = 210, OW = V4 ? 3 * 200 + 40 : 0, W = side + 3 * cell + 200 + OW, ecell = Math.floor((W - 20) / 7), H = head + 2 * (cell + lab) + 30 + 2 * (ecell + 26) + 16;
  const txt = (s, w, h, size, weight, anchor = 'middle', x = 8) => { const L = s.split('\n'), y0 = h / 2 - (L.length - 1) * size * .65 + size * .35; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text font-family="Noto Sans CJK JP, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="#3a3352">${L.map((l, k) => `<tspan x="${anchor === 'middle' ? w / 2 : x}" y="${y0 + k * size * 1.3}">${l}</tspan>`).join('')}</text></svg>`); };
  const comps = [{ input: txt(V4 ? 'フェルトと毛糸の手芸風 v4：最初の案3のボタン目（小さめの暗い丸ボタン＋白い糸の×）に、v2 の淡いフェルトと白い縫い目' : V3 ? 'フェルトと毛糸の手芸風 v3：v2 の淡い色と縫い目のまま、目を縫い付けボタンに（閉じ目は糸のアーチ・まぶた、キラキラは星のボタン）' : 'フェルトと毛糸の手芸風 v2：淡いフェルト・明るい糸の縫い目・刺繍の目（ハイライトつき）・眉とほっぺと口で表情', W, head, 20, 700, 'start', 16), left: 0, top: 0 }];
  const band = async (y, h, c) => comps.push({ input: await sharp({ create: { width: W, height: h, channels: 4, background: c } }).png().toBuffer(), left: 0, top: y });
  const rows = [[R1, 'ふだんの顔', '#fbf7f0'], [R2, '表情違い', '#f4f8fb']];
  for (let r = 0; r < 2; r++) {
    const [R, label, bg] = rows[r], y = head + r * (cell + lab);
    await band(y, cell + lab, bg);
    comps.push({ input: txt(label, side, cell, 20, 700, 'start', 16), left: 0, top: y });
    for (let c = 0; c < 3; c++) {
      const [w, e, l] = R[c];
      comps.push({ input: await sharp(img[w + e]).resize(cell, cell).png().toBuffer(), left: side + c * cell, top: y });
      comps.push({ input: txt(l, cell, lab, 14, 500), left: side + c * cell, top: y + cell });
      const fy = w === 'pen' ? 216 : w === 'box' ? 196 : 196;
      const face = await sharp(img[w + e]).extract({ left: 170, top: fy, width: 260, height: 260 }).flatten({ background: '#ffffff' }).png().toBuffer();
      comps.push({ input: await sharp(face).resize(64, 64).png().toBuffer(), left: side + 3 * cell + 24, top: y + 16 + c * 94 });
      comps.push({ input: await sharp(face).resize(32, 32).png().toBuffer(), left: side + 3 * cell + 110, top: y + 32 + c * 94 });
    }
  }
  if (V4) {   // the first proposal (案3) beside the new rows, for comparison
    const x0 = side + 3 * cell + 200 + 20, y = head;
    comps.push({ input: await sharp({ create: { width: OW, height: 2 * (cell + lab), channels: 4, background: '#f1ece4' } }).png().toBuffer(), left: x0 - 20, top: y });
    comps.push({ input: txt('比較：最初の案3', OW - 20, 40, 18, 700), left: x0, top: y + 10 });
    for (let c = 0; c < 3; c++) comps.push({ input: await sharp(ORIG[c]).resize(200, 200).png().toBuffer(), left: x0 + c * 200, top: y + 70 });
    for (let c = 0; c < 3; c++) {
      const face = await sharp(ORIG[c]).extract({ left: 170, top: c === 1 ? 216 : 196, width: 260, height: 260 }).flatten({ background: '#ffffff' }).png().toBuffer();
      comps.push({ input: await sharp(face).resize(64, 64).png().toBuffer(), left: x0 + c * 200 + 30, top: y + 300 });
      comps.push({ input: await sharp(face).resize(32, 32).png().toBuffer(), left: x0 + c * 200 + 120, top: y + 316 });
    }
  }
  const ey = head + 2 * (cell + lab);
  await band(ey, H - ey, '#fdf5f7');
  comps.push({ input: txt('表情13種（性格から振り分ける）', W, 30, 17, 700, 'start', 16), left: 0, top: ey });
  for (let k = 0; k < EXPR.length; k++) {
    const x = 10 + (k % 7) * ecell, y = ey + 30 + Math.floor(k / 7) * (ecell + 26);
    comps.push({ input: await sharp(img['ex' + EXPR[k]]).extract({ left: 90, top: 50, width: 420, height: 420 }).resize(ecell, ecell).png().toBuffer(), left: x, top: y });
    comps.push({ input: txt(EXJ[EXPR[k]], ecell, 24, 13, 500), left: x, top: y + ecell });
  }
  const out = path.join(ROOT, 'claude', V4 ? 'shared-chars-style-felt-v4.webp' : V3 ? 'shared-chars-style-felt-v3.webp' : 'shared-chars-style-felt-v2.webp');
  await sharp({ create: { width: W, height: H, channels: 4, background: '#ffffff' } }).composite(comps).webp({ quality: 88 }).toFile(out);
  console.log(out);
})();
