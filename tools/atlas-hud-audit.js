// 大百科の3D対局中、上の手番表示（#hud）と「やめる」（#bvQuit）の重なり・折れすぎの点検
// node tools/atlas-hud-audit.js [--sizes land,1440,1024] [--langs ja,de,ru,ar] [--games a,b] [--shots dir] [--out file]
// ローカルサーバー（既定 http://localhost:8871、env AC_BASE）。言語×画面ごとにポータルを1回開き、‹ › で全ゲームを順に、
// カードの「あそぶ」（3D）で対局を始めて 1.5 秒後に測り、「やめる」で戻る。NG：
//   ・手番表示と「やめる」が重なる（1px でも）
//   ・手番表示の文（.hm）が3行以上に折れる ／ 手番表示が画面の外にはみ出す
// 3D対局のないゲーム（2D専用のパズル・カードゲーム、専用ページの麻雀）は数えない。NG が1件でもあれば exit 1。
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = process.env.AC_BASE || 'http://localhost:8871';
const SIZES = (arg('--sizes') || 'land,1440,1024').split(','), LANGS = (arg('--langs') || 'ja,de,ru,ar').split(',');
const ONLY = arg('--games') ? arg('--games').split(',') : null, SHOTS = arg('--shots'), OUT = arg('--out') || '/tmp/atlas-hud.md';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const DEVS = { land: { ...pw.devices['iPhone 13 landscape'], deviceScaleFactor: 1 }, 1440: { viewport: { width: 1440, height: 900 } }, 1024: { viewport: { width: 1024, height: 768 } } };

function measure() {
  const R = el => el && el.getBoundingClientRect(), h = document.getElementById('hud'), q = document.getElementById('bvQuit');
  const hr = R(h), qr = R(q), vis = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const hm = h && h.querySelector('.hm');
  let lines = 0; if (hm && hm.textContent.trim()) { const lh = parseFloat(getComputedStyle(hm).lineHeight) || parseFloat(getComputedStyle(hm).fontSize) * 1.25; lines = Math.round(hm.getBoundingClientRect().height / lh); }
  return { hud: vis(h) ? [hr.left, hr.top, hr.right, hr.bottom].map(Math.round) : null, quit: vis(q) ? [qr.left, qr.top, qr.right, qr.bottom].map(Math.round) : null,
    lines, text: hm ? hm.textContent.trim().slice(0, 40) : '', pland: document.getElementById('bv').classList.contains('pland'), W: innerWidth };
}

(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [];
  try {
    for (const size of SIZES) for (const lang of LANGS) {
      let ctx = null, page = null;
      const openAt = async id => {
        if (ctx) await ctx.close().catch(() => {});
        ctx = await browser.newContext({ ...DEVS[size], locale: 'ja-JP' });
        await ctx.addInitScript(l => { try { localStorage.setItem('atlas-profile-asked', 'portal'); localStorage.setItem('aicoding-lang', l); } catch (e) {} }, lang);
        page = await ctx.newPage();
        await page.goto(BASE + '/atlas/?noprefetch&nodof&nobo&tbl=1#games/' + id, { waitUntil: 'domcontentloaded', timeout: 180000 });
        await page.waitForFunction(() => document.querySelector('#bvi .cols'), null, { timeout: 180000 });
        await page.waitForTimeout(2500);
      };
      await openAt(ONLY ? ONLY[0] : 'shogi');
      const games = await page.evaluate(() => window.Atlas.byUpdate().map(g => g.id));
      const order = ONLY ? games.filter(g => ONLY.includes(g)) : (() => { const i = games.indexOf('shogi'); return games.slice(i).concat(games.slice(0, i)); })();
      let here = order[0];
      for (const id of order) {
        try {
          if (page.isClosed()) { await openAt(id); here = id; }
          if (id !== here) { if (ONLY) await openAt(id); else await page.evaluate(() => document.getElementById('bvNext').click()); here = id; }
          for (let k = 0; k < 40; k++) { await page.waitForTimeout(250); const ok = await page.evaluate(id => location.hash.split('/')[1] === id && !document.body.classList.contains('lz-wait'), id); if (ok) break; }
          await page.waitForTimeout(1200);
          // first-visit popups out of the way
          await page.evaluate(() => { for (let k = 0; k < 4; k++) { let x = document.elementFromPoint(innerWidth / 2, innerHeight * .5); while (x && x.parentElement && x.parentElement !== document.body) x = x.parentElement; if (!x || x === document.body || x.id === 'bv' || x.contains(document.getElementById('bvi'))) break; x.style.display = 'none'; } });
          // the 対戦 tab, then the 3D button (the phone card: あそぶ → the sheet's first button)
          const how = await page.evaluate(() => {
            const ai = document.querySelector('#bvMode button[data-m="ai"]'); if (ai) ai.click();
            const go = document.getElementById('bvGo'); if (go && go.offsetParent) { go.click(); return 'sheet'; }
            const b = ['bvFull', 'bvStart'].map(i => document.getElementById(i)).find(x => x && x.offsetParent && !x.disabled); if (b) { b.click(); return b.id; } return '';
          });
          if (!how) continue;   // no 3D play on the card (a 2D page)
          if (how === 'sheet') { await page.waitForTimeout(700); const ok = await page.evaluate(() => { const ps = document.getElementById('bvPS'); const b = ps && [...ps.querySelectorAll('.ps-act > button')].find(x => !x.disabled && x.offsetParent); if (b) { b.click(); return true; } return false; }); if (!ok) continue; }
          let playing = false; for (let k = 0; k < 120; k++) { await page.waitForTimeout(500); playing = await page.evaluate(() => document.getElementById('bv').classList.contains('playing')); if (playing) break; if (!(await page.evaluate(() => location.pathname.includes('/atlas/')))) break; }
          if (!playing) { if (!page.url().includes('/atlas/')) { rows.push({ size, lang, id, skip: '専用ページ' }); await openAt(order[order.indexOf(id) + 1] || id); here = order[order.indexOf(id) + 1] || id; } continue; }
          await page.waitForTimeout(1500);
          const m = await page.evaluate(measure);
          const ng = [];
          if (m.hud && m.quit && m.hud[2] > m.quit[0] && m.hud[0] < m.quit[2] && m.hud[3] > m.quit[1] && m.hud[1] < m.quit[3]) ng.push(`やめると重なる（手番表示 ${m.hud[0]}〜${m.hud[2]} / やめる ${m.quit[0]}〜${m.quit[2]}）`);
          if (m.lines >= 3) ng.push(`手番の文が${m.lines}行`);
          if (m.hud && (m.hud[0] < -1 || m.hud[2] > m.W + 1)) ng.push('手番表示が画面の外');
          rows.push({ size, lang, id, ng, m });
          process.stderr.write(`${size} ${lang} ${id}: ${ng.length ? ng.join(' | ') : 'OK'}\n`);
          if (SHOTS && ng.length) await page.screenshot({ path: path.join(SHOTS, `${id}-${size}-${lang}.png`), timeout: 90000 }).catch(() => {});
          await page.evaluate(() => { const q = document.getElementById('bvQuit'); if (q) q.click(); });
          for (let k = 0; k < 20; k++) { await page.waitForTimeout(300); if (!(await page.evaluate(() => document.getElementById('bv').classList.contains('playing')))) break; }   // (やめる goes straight back to the card)
          if (await page.evaluate(() => document.getElementById('bv').classList.contains('playing'))) { const nx = order[order.indexOf(id) + 1]; if (nx) { await openAt(nx); here = nx; } }
          await page.waitForTimeout(600);
        } catch (e) { rows.push({ size, lang, id, err: e.message.split('\n')[0] }); process.stderr.write(`${size} ${lang} ${id}: ERR ${e.message.split('\n')[0]}\n`); try { const nx = order[order.indexOf(id) + 1]; if (nx) { await openAt(nx); here = nx; } } catch (e2) {} }
      }
      await ctx.close().catch(() => {});
    }
  } finally { await browser.close(); }
  const measured = rows.filter(r => r.m), ng = measured.filter(r => r.ng.length), errs = rows.filter(r => r.err);
  let md = `# 対局中の手番表示と「やめる」の点検（tools/atlas-hud-audit.js）\n\n測った対局 ${measured.length}（画面 ${SIZES.join('・')} × 言語 ${LANGS.join('・')}）、NG ${ng.length}、点検エラー ${errs.length}\n\n`;
  if (ng.length) md += ng.map(r => `- ${r.size} ${r.lang} ${r.id}：${r.ng.join(' / ')}（「${r.m.text}」）`).join('\n') + '\n';
  if (errs.length) md += '\n## 点検エラー\n' + errs.map(r => `- ${r.size} ${r.lang} ${r.id}：${r.err}`).join('\n') + '\n';
  md += '\n## 測ったゲーム（画面・言語ごと）\n' + SIZES.flatMap(s => LANGS.map(l => `- ${s} ${l}：${measured.filter(r => r.size === s && r.lang === l).map(r => r.id).join(' ')}`)).join('\n') + '\n';
  fs.writeFileSync(OUT, md); console.log(md.split('\n## 測った')[0]);
  process.exit(ng.length ? 1 : 0);
})();
