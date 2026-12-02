/* 共通キャラ図鑑：全キャラ（または指定した id）を描いて shared/chars/img/<id>.webp（全身 320px）と <id>-b.webp（顔の寄り 128px）に、
   一覧画像 claude/shared-chars-sheet.webp（レア度順）と小さいアイコンの一覧 claude/shared-chars-small.webp（32px と 64px）を作る。
   node tools/shared-chars/render.js [id,id,…] [--sheet-only] [--from N] [--to N]
   要るもの：playwright・sharp（/opt/npm-tools）、tools/shared-chars/fredoka.ttf（なければ Google Fonts から取ってくる）。 */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'shared', 'chars', 'img');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const font = path.join(__dirname, 'fredoka.ttf');
  if (!fs.existsSync(font)) { const css = await (await fetch('https://fonts.googleapis.com/css2?family=Fredoka:wght@700', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } })).text(); const u = css.match(/https:[^)]+\.ttf/g).pop(); fs.writeFileSync(font, Buffer.from(await (await fetch(u)).arrayBuffer())); }
  const R = require(path.join(ROOT, 'shared', 'chars', 'roster.js'));
  const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].split(',') : null;
  const from = +(arg('--from') || 0), to = +(arg('--to') || R.length);
  const list = R.map((d, i) => Object.assign({ i }, d)).filter(d => only ? only.includes(d.id) : d.i >= from && d.i < to);
  if (!process.argv.includes('--sheet-only')) {
    fs.mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
    const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
    page.on('pageerror', e => console.log('pageerror', e.message));
    await page.goto('file://' + path.join(__dirname, 'render.html')); await page.waitForFunction(() => window.READY);
    for (const d of list) {
      await page.evaluate(D => window.show(D), d); await page.waitForTimeout(30);
      const full = await page.locator('svg').screenshot({ omitBackground: true });
      await sharp(full).trim({ threshold: 1 }).resize(300, 300, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).extend({ top: 10, bottom: 10, left: 10, right: 10, background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 76, alphaQuality: 80, effort: 6 }).toFile(path.join(OUT, d.id + '.webp'));
      await page.evaluate(D => window.show(D, true), d); await page.waitForTimeout(30);
      const bust = await page.locator('svg').screenshot({ omitBackground: true });
      await sharp(bust).resize(128, 128).webp({ quality: 76, alphaQuality: 80, effort: 6 }).toFile(path.join(OUT, d.id + '-b.webp'));
      if (d.i % 50 === 0) console.log(d.i, d.id);
    }
    await browser.close();
  }
  // contact sheets (all characters, by rarity) — the full bodies, and the small icons
  const all = R.map((d, i) => Object.assign({ i }, d)).filter(d => fs.existsSync(path.join(OUT, d.id + '.webp'))).sort((a, b) => a.r - b.r || (a.k || a.i + 1) - (b.k || b.i + 1));
  const RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'SP'], bg = ['#f6f2ea', '#eaf2fb', '#f1eafb', '#fff3d6', '#ffe8f4', '#ffeede'];
  const C = 16, cell = 150, lab = 24, rows = Math.ceil(all.length / C), comps = [];
  for (let k = 0; k < all.length; k++) {
    const d = all[k], x = (k % C) * cell, y = Math.floor(k / C) * (cell + lab);
    comps.push({ input: await sharp({ create: { width: cell, height: cell + lab, channels: 4, background: bg[d.r] } }).png().toBuffer(), left: x, top: y });
    comps.push({ input: await sharp(path.join(OUT, d.id + '.webp')).resize(cell - 8, cell - 8).png().toBuffer(), left: x + 4, top: y + 2 });
    comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${lab}"><text x="${cell / 2}" y="17" font-family="Noto Sans CJK JP, sans-serif" font-size="12" font-weight="700" text-anchor="middle" fill="#2f2b45">${d.k || d.i + 1} ${RAR[d.r]} ${d.n.ja}</text></svg>`), left: x, top: y + cell });
  }
  await sharp({ create: { width: C * cell, height: rows * (cell + lab), channels: 4, background: '#ffffff' } }).composite(comps).webp({ quality: 78 }).toFile(path.join(ROOT, 'claude', 'shared-chars-sheet.webp'));
  const S = 24, sc = [];
  for (let k = 0; k < all.length; k++) { const d = all[k], x = (k % S) * 104, y = Math.floor(k / S) * 72; const b = path.join(OUT, d.id + '-b.webp'); sc.push({ input: await sharp(b).resize(64, 64).png().toBuffer(), left: x + 2, top: y + 4 }, { input: await sharp(b).resize(32, 32).png().toBuffer(), left: x + 68, top: y + 20 }); }
  await sharp({ create: { width: S * 104, height: Math.ceil(all.length / S) * 72, channels: 4, background: '#fbf8f2' } }).composite(sc).webp({ quality: 82 }).toFile(path.join(ROOT, 'claude', 'shared-chars-small.webp'));
  console.log(all.length + ' characters on the sheets');
  // the face rule: nothing over the eyes, mouth and cheeks of what was drawn (warns; tools/shared-chars-test.js fails on it)
  if (!process.argv.includes('--sheet-only')) { const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'facecheck.js'), ...(only ? [only.join(',')] : [])], { encoding: 'utf8' }); console.log((r.stdout || '').trim()); }
})();
