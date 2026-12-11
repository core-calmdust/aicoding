/* キャラをタップすると喋る（shared/chars/talk.js）の確認：4作 × 1366/390/360/320 幅 × 14言語。
   ホームのキャラ・図鑑の大きい絵・ガチャの結果のキャラをタップ → 大きく出て吹き出しで喋る。吹き出しが画面に収まる（はみ出し0）、
   続けてタップしても同じセリフが続かない、外側タップ・Esc・戻るで閉じる。画像は OUTDIR、一覧は claude/shared-talk-check/。
   node tools/shared-chars/talk-check.js [OUTDIR]（ML=ja,de / MW=390 で一部だけ） */
const fs = require('fs'), path = require('path');
const { fixUrl } = require('../gamedirs.js');   // (games moved into category folders: open them where they are now)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2] || '/tmp/talk-check';
const PART = !!(process.env.MW || process.env.ML), SHEETS = PART ? path.join(OUT, 'sheets') : path.join(ROOT, 'claude', 'shared-talk-check');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const LANGS = process.env.ML ? process.env.ML.split(',') : ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const WIDTHS = process.env.MW ? process.env.MW.split(',').map(Number) : [1366, 390, 360, 320];
const SHOT = ['ja', 'de', 'ru', 'hi', 'ar'];
const GAMES = { sudoku: ['puzzle/sudoku/?debug', '#pAv'], speed: ['puzzle/speed-sudoku/?debug', '#pAv'], mathcross: ['puzzle/mathcross/', '#pfAv'], hitofude: ['puzzle/hitofude/', '#pAv'] };
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHEETS, { recursive: true });
const bad = []; let runs = 0; const shots = {};
(async () => {
  const browser = await chromium.launch();
  for (const w of WIDTHS) for (const L of LANGS) {
    const phone = w < 500, ctx = await browser.newContext({ viewport: { width: w, height: phone ? 760 : 768 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, locale: 'ja-JP' });
    await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(L => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', L);
      localStorage.setItem('mainichi-sudoku-v1', JSON.stringify({ pts: 200000, ch: { 0: 1, 12: 1, 120: 1, 300: 1 }, prof: { name: 'Mika', ch: 12 }, mig2: { at: 1, n: 0, coins: 0, rows: {}, gift: -1, seen: 1 }, set: {}, seenHelp: 1, seenTut: 1, f10: { id: '2026-12', at: 1 } }));
      localStorage.setItem('aicoding-mathcross', JSON.stringify({ name: 'Mika', gift: 1, migSeen: 1, mxcMoved: 1, set: { lang: L }, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1');
      localStorage.setItem('aicoding-hitofude', JSON.stringify({ name: 'Mika', gift: 1, migSeen: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } })); }, L);
    for (const [g, [url, avSel]] of Object.entries(GAMES)) {
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
      await page.goto(fixUrl('http://local.test/' + url + (url.includes('?') ? '&' : '?') + 'lang=' + L)); await page.waitForTimeout(1300);
      await page.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const mw = document.getElementById('mw'); if (mw && !mw.hidden) mw.hidden = true; const ov = document.getElementById('ov'); if (ov && !ov.hidden) ov.hidden = true; });
      const tag = `${g} ${w} ${L}`;
      const measure = () => page.evaluate(() => {
        const o = document.querySelector('.stalk'); if (!o) return null;
        const b = o.querySelector('.stk-bub').getBoundingClientRect(), m = o.querySelector('.stk-me').getBoundingClientRect(), W = innerWidth, H = innerHeight;
        return { text: o.querySelector('.stk-bub').textContent, inB: b.left >= 0 && b.right <= W + .5 && b.top >= 0 && b.bottom <= H + .5, inM: m.left >= -1 && m.right <= W + 1 && m.top >= -1 && m.bottom <= H + 1, over: document.documentElement.scrollWidth - W, raw: /\{(me|name|n|x)\}/.test(o.querySelector('.stk-bub').textContent) };
      });
      // 1. the home's character
      const av = await page.$(avSel);
      if (!av) { bad.push(`${tag}: no home character (${avSel})`); await page.close(); continue; }
      await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), avSel);
      await page.evaluate(s => document.querySelector(s).click(), avSel); await page.waitForTimeout(700);
      let m = await measure();
      if (!m) { bad.push(`${tag}: tapping the home character did not open the talk`); await page.close(); continue; }
      if (!m.text.trim()) bad.push(`${tag}: empty bubble`);
      if (!m.inB) bad.push(`${tag}: bubble off screen`); if (!m.inM) bad.push(`${tag}: character off screen`); if (m.over > 1) bad.push(`${tag}: sideways overflow ${m.over}`);
      if (m.raw) bad.push(`${tag}: unfilled template "${m.text}"`);
      if (SHOT.includes(L) && w !== 320) { const f = path.join(OUT, `${g}-${w}-${L}.png`); await page.waitForTimeout(250); await page.screenshot({ path: f }); (shots[`${g}-${w}`] = shots[`${g}-${w}`] || []).push([f, L]); }
      // tap again and again: never the same line twice in a row
      const lines = [m.text];
      for (let k = 0; k < 6; k++) { await page.evaluate(() => document.querySelector('.stalk .stk-me').click()); await page.waitForTimeout(120); const x = await measure(); if (!x) { bad.push(`${tag}: closed by tapping the character`); break; } if (!x.inB) bad.push(`${tag}: bubble off screen ("${x.text.slice(0, 30)}")`); if (x.raw) bad.push(`${tag}: unfilled template "${x.text}"`); lines.push(x.text); }
      for (let k = 1; k < lines.length; k++) if (lines[k] === lines[k - 1]) { bad.push(`${tag}: the same line twice "${lines[k]}"`); break; }
      // outside tap closes
      await page.mouse.click(4, 4); await page.waitForTimeout(300);
      if (await page.$('.stalk:not(.out)')) bad.push(`${tag}: outside tap did not close`);
      // 2. the book's big picture, Esc closes
      await page.evaluate(g => { const fn = g === 'mathcross' ? window.MathCross.M : g === 'hitofude' ? window.HitoApp.M : window.__sudokuCore; fn.openZukan(); }, g); await page.waitForTimeout(450);
      const zi = await page.$('#zkBody .zdet .ic');
      if (!zi) bad.push(`${tag}: no big picture in the book`);
      else { await page.evaluate(() => document.querySelector('#zkBody .zdet .ic').click()); await page.waitForTimeout(600); if (!(await measure())) bad.push(`${tag}: the book's picture does not talk`); await page.keyboard.press('Escape'); await page.waitForTimeout(300); if (await page.$('.stalk:not(.out)')) bad.push(`${tag}: Esc did not close`); }
      // 3. a pulled character (one pull)
      if (L === 'ja' || L === 'ar') {
        await page.evaluate(g => { const fn = g === 'mathcross' ? window.MathCross.M : g === 'hitofude' ? window.HitoApp.M : window.__sudokuCore; if (fn.closeModals) fn.closeModals(); fn.openGacha(); }, g); await page.waitForTimeout(400);
        await page.evaluate(() => document.querySelector('#ga10').click()); await page.waitForTimeout(1200); await page.evaluate(() => document.querySelector('#greveal').click()); await page.waitForTimeout(900);
        const card = await page.evaluate(() => { const c = [...document.querySelectorAll('#greveal .gcard:not(.skin)')][0]; if (!c) return false; c.click(); return true; }); await page.waitForTimeout(600);
        if (card && !(await measure())) bad.push(`${tag}: a pulled character does not talk`);
        if (card && w === 390 && L === 'ja') { const f = path.join(OUT, `${g}-gacha-${w}-${L}.png`); await page.screenshot({ path: f }); (shots[`gacha-${w}`] = shots[`gacha-${w}`] || []).push([f, g]); }
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      }
      if (errs.length) bad.push(`${tag}: page errors ${errs.slice(0, 2).join(' | ')}`);
      runs++; await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  for (const [k, list] of Object.entries(shots)) {
    const cw = k.includes('1366') ? 480 : 300, comps = [];
    for (let i = 0; i < list.length; i++) { const img = await sharp(list[i][0]).resize({ width: cw }).toBuffer(); const meta = await sharp(img).metadata(); comps.push({ input: img, left: i * (cw + 10) + 10, top: 34, h: meta.height }); comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="30"><text x="${cw / 2}" y="22" font-size="18" font-family="sans-serif" font-weight="700" text-anchor="middle">${list[i][1]}</text></svg>`), left: i * (cw + 10) + 10, top: 2 }); }
    const H = Math.max(...comps.filter(c => c.h).map(c => c.h)) + 44;
    await sharp({ create: { width: list.length * (cw + 10) + 10, height: H, channels: 3, background: '#ffffff' } }).composite(comps.map(({ input, left, top }) => ({ input, left, top }))).webp({ quality: 70 }).toFile(path.join(SHEETS, k + '.webp'));
  }
  bad.forEach(b => console.log('  ✗ ' + b));
  console.log(`talk check: ${runs} pages, ${bad.length} problems`);
  process.exit(bad.length ? 1 : 0);
})();
