// チャトラジ 2D のレイアウト検査: node chaturaji/tools/layout.js [outdir] [filter]
// ページを開く関数は env PW_OPEN（open({ url, w, h, mobile, init }) → { browser, page, logs, shot } を返すモジュール。ローカルサーバー 8804）。
// 5画面（1920×1080・1366×768・390×844・360×740・844×390）× 画面（盤・対局設定・デザイン・ルール・パズル一覧・パズル中・レッスン一覧・
// レッスン中・みんなで）× 盤のスキン4種（盤の画面）× ja/de/ar で、
//   ・画面の外へのはみ出し ・文字の切れ（scrollWidth > clientWidth）・ボタン文字の改行（1行のはずのボタンが2行）・12px 未満の文字
//   ・盤と右欄の重なり（PC）・盤が画面端・ヘッダーに接する ・横スクロール ・コンソールエラー
// を数える。ケースごとにスクリーンショット、最後に JSON の要約。問題があれば exit 1。
const open = require(process.env.PW_OPEN || '/home/claude/cht-tools/pw.js');
const out = process.argv[2] || '/tmp/chtlayout', only = process.argv[3] ? new RegExp(process.argv[3]) : null;
require('fs').mkdirSync(out, { recursive: true });
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]];
const CASES = [
  ['board', null],
  ['new', () => document.getElementById('btnNew').click()],
  ['new-rule', () => { document.getElementById('btnNew').click(); return new Promise(r => setTimeout(() => { const t = [...document.querySelectorAll('.ngt-bar [role=tab]')][1]; if (t) t.click(); r(); }, 400)); }],
  ['new-design', () => { document.getElementById('btnNew').click(); return new Promise(r => setTimeout(() => { const t = [...document.querySelectorAll('.ngt-bar [role=tab]')][2]; if (t) t.click(); r(); }, 400)); }],
  ['rules', () => document.getElementById('btnRules').click()],
  ['puzzles', () => document.getElementById('btnPuzzle').click()],
  ['puzzle-play', () => window.__chtDbg.startPuzzle(0, 3)],
  ['lessons', () => document.getElementById('btnLesson').click()],
  ['lesson-play', () => window.__chtDbg.lesson(9).then(() => window.__chtDbg.lsGo())],
  ['pvp', () => window.__chtDbg.newGame({ mode: 'pvp' })],
];
const LOOKS = ['sandal', 'cloth', 'marble', 'teak'];
const jobs = [];
for (const [w, h, mob] of SIZES) for (const [name, act] of CASES) for (const lang of ['ja', 'de', 'ar']) {
  if (lang !== 'ja' && !/^(board|new|new-rule|puzzle-play|lesson-play)$/.test(name)) continue;
  for (const bd of name === 'board' && lang === 'ja' ? LOOKS : ['sandal']) jobs.push({ w, h, mob, name, act, lang, bd });
}
(async () => {
  const probs = []; let n = 0;
  const { browser, page: p0 } = await open({ url: '/board/chaturaji/', w: 800, h: 600 }); await p0.close();
  const ctxOf = {};
  for (const J of jobs) {
    const tag = `${J.w}x${J.h}-${J.name}-${J.lang}${J.bd !== 'sandal' ? '-' + J.bd : ''}`; if (only && !only.test(tag)) continue; n++;
    const key = J.w + 'x' + J.h;
    if (!ctxOf[key]) { ctxOf[key] = await browser.newContext({ viewport: { width: J.w, height: J.h }, deviceScaleFactor: 1, isMobile: !!J.mob, hasTouch: !!J.mob });
      await ctxOf[key].route('**/*', r => r.request().url().startsWith('http://localhost:8804') ? r.continue() : r.abort()); }
    const page = await ctxOf[key].newPage(), errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FAILED|net::/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(`try{localStorage.clear();localStorage.setItem('aicoding-lang','${J.lang}');localStorage.setItem('aicoding-chaturaji-rules-seen','1');localStorage.setItem('aicoding-chaturaji',JSON.stringify({settings:{bd:'${J.bd}'}}));}catch(e){}`);
    await page.goto(`http://localhost:8804/board/chaturaji/?lang=${J.lang}`, { waitUntil: 'load', timeout: 600000 });
    await page.waitForTimeout(1500);
    if (J.act) { await page.evaluate(J.act); await page.waitForTimeout(1800); }
    const r = await page.evaluate(() => {
      const W = innerWidth, H = innerHeight, bad = [];
      const vis = el => { for (let x = el; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H; };
      const shown = [...document.querySelectorAll('.overlay.show')];
      const scope = shown.length ? shown : [document.body];
      const name = el => (el.id || (typeof el.className === 'string' ? el.className : '') || el.tagName) + ' "' + (el.textContent || '').trim().slice(0, 24) + '"';
      scope.forEach(root => root.querySelectorAll('button, label, h1, h2, h3, p, .btn, .pl-row, .st-line, .seg button, b, span').forEach(el => {
        if (!vis(el) || el.closest('[hidden]') || el.closest('svg')) return; const r = el.getBoundingClientRect();
        if (r.right > W + 1 || r.left < -1) bad.push('はみ出し: ' + name(el));
        const cs = getComputedStyle(el);
        if (el.childNodes.length && [...el.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()) && parseFloat(cs.fontSize) < 12) bad.push('12px未満 ' + cs.fontSize + ': ' + name(el));
        if (cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap') { if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !el.querySelector('svg')) bad.push('文字切れ: ' + name(el)); }
        if (el.matches('button, .btn') && el.textContent.trim()) {   // the text's lines: a Range over each text node, distinct line tops
          const tops = new Set(); const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim() || tn.parentElement.closest('svg')) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const q of rg.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top / 4)); }
          const multi = el.matches('.mbtn, .ngt-gcard, .pl-row, .card, [class*=card]') || el.querySelector('.sw, img') || el.querySelectorAll('b, small, br, p, div').length;   // (picture tiles: the name under the picture may take two lines)   // (cards and two-line buttons are meant to wrap)
          if (!multi && tops.size > 1) bad.push('ボタン文字の改行: ' + name(el)); }
      }));
      if (!shown.length) {
        const fr = document.getElementById('frame').getBoundingClientRect();
        const side = document.querySelector('.side-in'); const sr = side && side.getBoundingClientRect();
        if (fr.left < 2 || fr.right > W - 2) bad.push('盤が画面端に接する');
        if (sr && sr.width && innerWidth >= 1040 && !(sr.left >= fr.right - 1 || sr.right <= fr.left + 1)) bad.push('盤と右欄が重なる');
        const hbr = document.documentElement.classList.contains('hb-on') ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-h')) || 0 : 0;
        if (hbr && fr.top < hbr + 4) bad.push('盤がヘッダーに接する');
      }
      return { bad, sw: document.documentElement.scrollWidth, W, rtl: document.documentElement.dir };
    });
    if (r.sw > r.W + 1) r.bad.push('横スクロール ' + r.sw + ' > ' + r.W);
    if (J.lang === 'ar' && r.rtl !== 'rtl') r.bad.push('アラビア語が右から左になっていない');
    errs.forEach(e => r.bad.push('エラー: ' + e.slice(0, 120)));
    const cdp = await page.context().newCDPSession(page); const sc = await cdp.send('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(`${out}/${tag}.png`, Buffer.from(sc.data, 'base64'));
    if (r.bad.length) probs.push({ case: tag, bad: [...new Set(r.bad)].slice(0, 10) });
    process.stderr.write(`${tag} ${r.bad.length}\n`);
    await page.close();
  }
  console.log(JSON.stringify({ cases: n, problems: probs }, null, 1));
  await browser.close(); process.exit(probs.length ? 1 : 0);
})();
