// ルールコース（shared/ruletour.js）の全ゲーム計測：node tools/ruletour-audit.js [--out dir] [--games a,b] [--quick] [--shots]
// ローカルサーバー（既定 http://localhost:8822、env RT_BASE）で各ゲームを開き、ルール画面の全ページを順に開いて数える：
//   ・はみ出し（画面・ダイアログの外）・ボタン文字の改行／文字切れ・12px 未満の文字・本文 15px 未満（スマホ）
//   ・主要ボタン（前へ・次へ・×・もう一度・最後のページのボタン）のタップ領域 44px 未満
//   ・文の札と盤の重なり、盤の上を別の要素がふさいでいる点（盤の上 5×5 点を elementFromPoint で確かめる＝課題が押せるか）
//   ・盤が画面端から 8px 未満 ・盤の大きさ（縦向き：盤の幅／使える幅、横向き：盤の高さ／使える高さ）
//   ・本文がスクロールしないと読めないページの数（参考）・コンソールエラー ・アラビア語の右から左
// （アゴンの本体の矢印 svgArrow が出す MNaN のエラーは旧版からあり、ルールコースとは関係ないので数えない）
// 画面：スマホ 390×844・360×740・844×390（タッチ）、PC 1920×1080・1366×768。言語：ja（全画面）、en/ar/de/ru（390×844）。
// スキン：ゲーム単体（暗い）と大百科（?skin=atlas、明るい：390×844・1366×768）。問題が1件でもあれば exit 1。
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = process.env.RT_BASE || 'http://localhost:8822', ROOT = path.join(__dirname, '..');
const LITE = process.argv.includes('--lite');   // --lite：ja（スマホ3・PC2）と ar（390）だけ（負荷が高いとき）
const OUT = arg('--out') || '/tmp/rt-audit', QUICK = process.argv.includes('--quick'), SHOTS = process.argv.includes('--shots');
fs.mkdirSync(OUT, { recursive: true });
// dots（ドット＆ボックス）は自前のルール画面（board/dots/learn.js、RuleTour.intro・box だけを使う）、peg（ペグ）は大百科の3D卓へ転送するページなので対象外
const ALL = require('./gamedirs.js')(ROOT).filter(d => !/(^|\/)(dots|peg)$/.test(d) && (() => { try { return /ruletour\.js/.test(fs.readFileSync(path.join(ROOT, d, 'index.html'), 'utf8')); } catch (e) { return false; } })()).sort();
const GAMES = arg('--games') ? arg('--games').split(',') : ALL;
const PHONE = [[390, 844], [360, 740], [844, 390], [667, 375]], PC = [[1920, 1080], [1366, 768]];
// one load = one game × language × skin × device (phone sizes / PC sizes by resizing the same page)
const RUNS = [];
const PHONEONLY = process.argv.includes('--phone');   // --phone：ja のスマホ3サイズだけ（修正の途中の確認用）
const OLANGS = arg('--only-langs'), OPC = process.argv.includes('--only-pc'), OATLAS = process.argv.includes('--only-atlas');   // 分けて流すとき：言語だけ（390×844）／PC だけ（ja）／大百科スキンだけ
for (const g of GAMES) {
  if (OLANGS || OPC || OATLAS) {
    if (OLANGS) for (const lang of OLANGS.split(',')) RUNS.push({ g, lang, skin: '', mob: 1, sizes: arg('--lang-size') ? [arg('--lang-size').split('x').map(Number)] : [[390, 844]] });   // --lang-size 360x740
    if (OPC) RUNS.push({ g, lang: 'ja', skin: '', mob: 0, sizes: PC });
    if (OATLAS) { RUNS.push({ g, lang: 'ja', skin: 'atlas', mob: 1, sizes: [[390, 844]] }); RUNS.push({ g, lang: 'ja', skin: 'atlas', mob: 0, sizes: [[1366, 768]] }); }
    continue;
  }
  if (PHONEONLY) { RUNS.push({ g, lang: 'ja', skin: '', mob: 1, sizes: PHONE }); continue; }
  RUNS.push({ g, lang: 'ja', skin: '', mob: 1, sizes: QUICK ? [[390, 844]] : PHONE });
  RUNS.push({ g, lang: 'ja', skin: '', mob: 0, sizes: QUICK ? [[1366, 768]] : PC });
  if (!QUICK) for (const lang of LITE ? ['ar'] : ['en', 'ar', 'de', 'ru', 'hi']) RUNS.push({ g, lang, skin: '', mob: 1, sizes: [[390, 844]] });
  if ((!QUICK && !LITE) || process.argv.includes('--atlas')) { RUNS.push({ g, lang: 'ja', skin: 'atlas', mob: 1, sizes: [[390, 844]] }); RUNS.push({ g, lang: 'ja', skin: 'atlas', mob: 0, sizes: [[1366, 768]] }); }
}
// 旧版の ruletour.js（2026-12-04 以前）でも同じように出る、ゲーム本体のエラー（ルールコースとは別の不具合。報告済み）
const KNOWN = { konane: /undefined is not iterable/, chaturaji: /reading '0'/, connect4: /Execution context was destroyed/ };
const knownOld = (g, msg) => !!(KNOWN[g] && KNOWN[g].test(msg));
const HOOK = `(() => { let _rt; Object.defineProperty(window, 'RuleTour', { configurable: true, get() { return _rt; }, set(v) {
  if (v && v.create && !v.create.__hooked) { const c = v.create; v.create = function (o) { const t = c.call(this, o); (window.__rtT = window.__rtT || []).push({ t, o }); return t; }; v.create.__hooked = 1; } _rt = v; } });
  window.__rtVis = () => (window.__rtT || []).find(x => { const m = typeof x.o.mount === 'string' ? document.querySelector(x.o.mount) : x.o.mount; const r = m && m.querySelector('.rt'); return r && r.getClientRects().length && r.getBoundingClientRect().width > 0; }); })();`;
async function openRules(page) {
  return page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let k = 0; k < 60 && !(window.__rtT && window.__rtT.length) && !document.getElementById('btnRules') && !document.querySelector('[data-v=rules]'); k++) await sleep(100);
    document.querySelectorAll('.overlay.show, .overlay.on').forEach(o => { if (/land|tip|prof|tuOffer/i.test(o.id)) o.classList.remove('show', 'on'); });   // first-visit tips (landscape tip, profile …)
    const vis = () => window.__rtVis();
    const cands = [() => document.getElementById('btnRules'), () => document.getElementById('btnLearn'),
      () => [...document.querySelectorAll('button,[role=menuitem]')].find(b => /^\s*(ルール|ルールを見る)\s*$/.test(b.textContent) && b.offsetParent)];
    for (const c of cands) { if (vis()) break; const el = c(); if (el) { el.click(); for (let k = 0; k < 30 && !vis(); k++) await sleep(200); } }
    if (!vis()) { const t = document.querySelector('.overlay.show [data-v=rules], .show [data-v=rules]'); if (t) { t.click(); await sleep(800); } }
    const v = vis(); return v ? v.t.pages.length : 0;
  });
}
// measures the page on screen (runs in the page)
function measure(mob) {
  const W = innerWidth, H = innerHeight, bad = [], info = {};
  const v = window.__rtVis(); if (!v) return { bad: ['ルール画面が見えない'], info };
  const mt = typeof v.o.mount === 'string' ? document.querySelector(v.o.mount) : v.o.mount, rt = mt && mt.querySelector('.rt'); if (!rt) return { bad: ['.rt がない'], info };
  const R = el => el.getBoundingClientRect();
  const shown = el => { for (let x = el; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } const r = R(el); return r.width > 0 && r.height > 0; };
  const nm = el => (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName) + ' "' + (el.textContent || '').trim().slice(0, 18) + '"';
  const modal = rt.closest('.modal') || rt.parentElement, mr = R(modal);
  // primary controls: ≥ 44 × 44
  rt.querySelectorAll('.rt-bar button, .rt-x, .rt-again, .rt-finish button').forEach(b => { if (!shown(b)) return; const r = R(b); if (r.height < 43.5 || r.width < 43.5) bad.push(`タップ領域 ${Math.round(r.width)}×${Math.round(r.height)}: ${nm(b)}`); });
  { const sg = rt.querySelector('.rt-seg'); if (sg && getComputedStyle(sg).pointerEvents !== 'none') { const r = R(sg), n = sg.children.length; if (r.height < 43.5) bad.push(`ステップ帯の高さが44px未満 ${Math.round(r.height)}`); if (r.width / n < 10.5) bad.push(`ステップ帯の1区切りが細い ${(r.width / n).toFixed(1)}px`); } }
  // text: off screen / outside the dialog, cut, wrapped button labels, tiny text
  const board = rt.querySelector('.rt-main > .rt-board');
  rt.querySelectorAll('h2, p, b, span, small, button, li, .rt-body, .rt-q, .rt-msg, .rt-count').forEach(el => {
    if (!shown(el) || el.closest('svg') || (board && board.contains(el)) || el.closest('.rt-html [aria-hidden=true], .rt-html [class*=card], .rt-html figure, .rt-html [class*=art]')) return;   // (letters drawn on a card picture count as the picture)
    const r = R(el);
    if (r.right > W + 1 || r.left < -1) bad.push('画面の外へはみ出し: ' + nm(el));
    else if (r.right > mr.right + 1 || r.left < mr.left - 1) bad.push('ダイアログの外へはみ出し: ' + nm(el));
    const cs = getComputedStyle(el), own = [...el.childNodes].some(x => x.nodeType === 3 && x.textContent.trim());
    if (own && parseFloat(cs.fontSize) < 12) bad.push(`12px未満 ${cs.fontSize}: ${nm(el)}`);
    if (el.matches('button') && el.textContent.trim()) {
      if (el.scrollWidth > el.clientWidth + 1) bad.push('ボタンの文字切れ: ' + nm(el));
      const tops = new Set(); const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let tn;
      while ((tn = tw.nextNode())) { if (!tn.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tn); for (const q of rg.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top / 4)); }
      if (tops.size > 1 && !el.closest('.rt-board, .rt-html, .rt-intro, .rt-extra')) bad.push('ボタン文字の改行: ' + nm(el));
    }
  });
  const body = rt.querySelector('.rt-text .rt-body, .rt-main > .rt-body');
  if (mob && body && body.textContent.trim() && parseFloat(getComputedStyle(body).fontSize) < 14.9) bad.push('本文が15px未満: ' + getComputedStyle(body).fontSize);
  const q = rt.querySelector('.rt-q'); if (mob && q && parseFloat(getComputedStyle(q).fontSize) < 14.9) bad.push('課題文が15px未満');
  // board: overlaps, covered points, edges, size
  const side = rt.querySelector('.rt-main > .rt-side'), main = rt.querySelector('.rt-main'), bar = rt.querySelector('.rt-bar');
  if (board && side) {
    const b = R(board), s = R(side), ov = (a, c) => Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
    if (ov(b, s) > 4) bad.push('文の札と盤が重なる');
    const task = rt.querySelector('.rt-task'); if (task && shown(task) && ov(R(task), b) > 4) bad.push('課題の札と盤が重なる');
    if (bar && ov(R(bar), b) > 4) bad.push('盤と下のボタンが重なる');
    // the drawn board inside the box (svg / canvas / the game's own element)
    const inner = board.querySelector('svg, canvas') || board.firstElementChild || board; const ir = R(inner);
    const br = ir.width > 10 ? ir : b;
    if (br.left < 8 || br.right > W - 8 || br.top < 4 || br.bottom > H - 4) bad.push(`盤が画面端に近い (${Math.round(br.left)},${Math.round(W - br.right)})`);
    let cov = 0;
    for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) { const x = b.left + b.width * i / 6, y = b.top + b.height * j / 6; if (x < 0 || y < 0 || x > W || y > H) continue; const e = document.elementFromPoint(x, y); if (e && !board.contains(e)) { cov++; info.covBy = info.covBy || ((e.closest('[id]') || e).id || e.className || e.tagName); } }
    if (cov) bad.push(`盤の上が別の要素でふさがれている点 ${cov}/25（${String(info.covBy).slice(0, 30)}）`);
    const mn = R(main);
    info.row = rt.classList.contains('rt-row');
    info.ratio = info.row ? +(b.height / mn.height).toFixed(2) : +(b.width / mn.width).toFixed(2);
    const tx = rt.querySelector('.rt-text'); info.scroll = tx && tx.scrollHeight > tx.clientHeight + 2 ? 1 : 0;
  }
  info.board = !!(board && side);
  // (2026-12-05 独立レビューの追加) ダイアログと × の上端・下端が画面の中
  { const x = rt.querySelector('.rt-x'); if (mr.top < -0.5 || mr.bottom > H + 0.5) bad.push(`ダイアログが画面の外 (top ${Math.round(mr.top)}, bottom ${Math.round(H - mr.bottom)})`);
    if (x) { const xr = R(x); if (xr.top < -0.5 || xr.top < mr.top - 0.5) bad.push(`× の上端が切れる (${Math.round(xr.top)})`); }
    const hd = rt.querySelector('.rt-hd'); if (hd) { let cl = null; for (let p = hd.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflow !== 'visible' || cs.overflowY !== 'visible') { cl = p; break; } } if (cl && x && R(x).top < R(cl).top - 0.5) bad.push('× が親の枠で切れる'); } }
  // 盤の中・課題の札の中の押せるもの（button・cursor:pointer）の短辺 ≥ 44px（スマホ）。
  // 例外（info.grid に数える）：盤の目（同じ大きさの押せるものが N 列に並び、目の間隔が「盤の幅 ÷ 列数」いっぱい＝これ以上大きくできない）
  if (mob) {
    const roots = [board, rt.querySelector('.rt-task')].filter(Boolean), tg = [];
    for (const rr of roots) rr.querySelectorAll('*').forEach(el => {
      if (!shown(el)) return; const cs = getComputedStyle(el); if (cs.pointerEvents === 'none') return;
      if (el.closest('.rt-again') || el.disabled) return;
      // 押せるもの＝button、または cursor:pointer を自分で持つもの（svg の子は親の pointer を受け継ぐので、親が pointer なら親が的）
      const pe = el.parentElement, peP = pe && rr.contains(pe) && pe !== rr && getComputedStyle(pe).cursor === 'pointer';
      if (el.tagName === 'BUTTON') { if (el.parentElement.closest('button')) return; }
      else if (cs.cursor !== 'pointer' || peP) return;
      const r = R(el); if (r.width < 2 || r.height < 2) return;
      tg.push({ el, w: r.width, h: r.height, x: r.left, y: r.top });
    });
    const small = tg.filter(t => Math.min(t.w, t.h) < 43.5);
    if (small.length) {
      const br = board ? R(board) : null;
      // 盤の目（例外、info.grid に数える）：同じ親の下に同じ大きさのマス・点（押せないものも含む）が9つ以上並び、目の間隔が44px未満、
      // 的が間隔いっぱい（92%以上）で、盤がこれ以上大きくできない（盤の箱が使える幅の80%以上、または文のカードの残りの高さの90%以上）
      const mn0 = R(main), sd0 = side ? R(side) : null, gap0 = parseFloat(getComputedStyle(main).rowGap) || 8;
      // (side by side on a short screen the step bar sits over the board column: the board's room is below it)
      const hd0 = rt.querySelector('.rt-hd'), hdAbs = hd0 && getComputedStyle(hd0).position === 'absolute';
      const room = info.row ? (hdAbs ? mn0.bottom - R(hd0).bottom : mn0.height) : mn0.height - (sd0 ? sd0.height + gap0 : 0);
      // (+ the room the layout gave the board's row / column, rt.dataset.room: a fixed-size board sized for the longest page text)
      const room2 = +rt.dataset.room || 0;
      const full = br && (br.width >= mn0.width * 0.8 || br.height >= room * 0.9 || br.height >= mn0.height * 0.86 || (room2 && br.height >= room2 * 0.88) || (+rt.dataset.roomW && br.width >= +rt.dataset.roomW * 0.88));
      const grid = t => { if (!br || !full || !t.el.parentElement) return false;
        const same = [...t.el.parentElement.children].filter(u => u.tagName === t.el.tagName).map(u => u.getBoundingClientRect()).filter(u => Math.abs(u.width - t.w) < 1.5 && Math.abs(u.height - t.h) < 1.5);
        if (same.length < 9) return false;
        const xs = [...new Set(same.map(u => Math.round(u.left)))].sort((p, q) => p - q), ys = [...new Set(same.map(u => Math.round(u.top)))].sort((p, q) => p - q);
        const dif = a => { let m = 1e9; for (let i = 1; i < a.length; i++) if (a[i] - a[i - 1] > 2) m = Math.min(m, a[i] - a[i - 1]); return m; };
        const pitch = Math.min(dif(xs), dif(ys));
        return pitch < 44 && Math.min(t.w, t.h) >= pitch * 0.92; };
      const real = small.filter(t => !grid(t)); info.grid = small.length - real.length;
      if (real.length) { const m0 = real.sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h))[0]; bad.push(`盤の中の押せるものが44px未満 ${real.length}個 (最小 ${Math.round(m0.w)}×${Math.round(m0.h)} ${nm(m0.el)})`); }
    }
  }
  // 本文の切れ（盤のあるページ：文のカードがスクロールしないと読めない）。スマホは全サイズで 0 件
  if (mob && board && side) { const tx = rt.querySelector('.rt-text'); const cut = Math.max(tx ? tx.scrollHeight - tx.clientHeight : 0, side.scrollHeight - side.clientHeight);
    // held sideways (height ≤ 560) a text too long for the card may scroll inside it (2026-12-05, the board's squares come first) when it
    // shows a fade at its foot and the task card stays in sight; upright it must not
    const sideways = H <= 560, fade = tx && (tx.classList.contains('rt-more') || getComputedStyle(tx).overflowY !== 'visible'), tk = rt.querySelector('.rt-task');
    const tkIn = !tk || getComputedStyle(tk).display === 'none' || (R(tk).bottom <= R(side).bottom + 1 && R(tk).top >= R(side).top - 1);
    if (cut > 3 && sideways && fade && tkIn) { info.cardScroll = (info.cardScroll || 0) + 1; }
    else if (cut > 3) bad.push(`本文が切れる ${cut}px`); }
  // 正誤の札（フィードバック）が下の操作帯（前へ・次へ）・画面の外に隠れない：2行の判定文を仮に出して確かめる（花札担当の指摘 2026-12-05）
  if (board && side && bar) {
    const task = rt.querySelector('.rt-task'), msg = task && task.querySelector('.rt-msg'), ag = task && task.querySelector('.rt-again');
    if (msg) {
      const keep = [msg.className, msg.innerHTML, ag && ag.className, task.dataset.st];
      msg.className = 'rt-msg ok'; msg.innerHTML = '<i class="rt-mi"></i><span>正解！ これで相手の駒を取れます。次のページへ進みましょう。</span>'; if (ag) ag.classList.remove('is-idle'); task.dataset.st = 'ok';
      const sr = R(side); side.scrollTop = side.scrollHeight;   // (the card may scroll inside: it shows its foot)
      const mr2 = R(msg), barR = R(bar), ovX = Math.min(mr2.right, barR.right) - Math.max(mr2.left, barR.left) > 4;
      if (mr2.height < 4) bad.push('正誤の文が見えない');
      else if ((ovX && mr2.bottom > barR.top + 1) || mr2.bottom > H || mr2.bottom > R(side).bottom + 1) bad.push(`正誤の文が操作帯・画面の下に隠れる (${Math.round(mr2.bottom - Math.min(barR.top, R(side).bottom))}px)`);
      side.scrollTop = 0; msg.className = keep[0]; msg.innerHTML = keep[1]; if (ag) ag.className = keep[2]; if (keep[3]) task.dataset.st = keep[3]; else delete task.dataset.st;
    }
  }
  // 最初の紹介ページ：スクロール量（スマホは 0 件。続きは中で切り替える）
  if (rt.querySelector('.rt-intro')) { const mn = rt.querySelector('.rt-main'); const ov = mn.scrollHeight - mn.clientHeight; info.introScroll = ov; if (ov > 3) bad.push(`紹介ページのスクロール ${ov}px`); }   // (read-only pages — the intro with its history — may scroll: only board pages count)
  if (document.documentElement.scrollWidth > W + 1) bad.push('横スクロール');
  if (document.documentElement.lang === 'ar' && getComputedStyle(rt.querySelector('h2') || rt).direction !== 'rtl') bad.push('アラビア語が右から左でない');
  return { bad, info };
}
(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const probs = [], stats = { pages: 0, scroll: 0, ratioMin: {}, loads: 0, bySize: {} };
  const runOne = async (J, attempt) => {
    const [w0, h0] = J.sizes[0];
    const ctx = await browser.newContext({ viewport: { width: w0, height: h0 }, deviceScaleFactor: 1, isMobile: !!J.mob, hasTouch: !!J.mob });
    await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => { if (!knownOld(J.g, e.message)) errs.push(e.message); }); page.on('console', m => { if (m.type() === 'error' && !/favicon|net::|Failed to load resource|firebase|app-check|recaptcha|gstatic/i.test(m.text()) && !(J.g === 'agon' && /MNaN/.test(m.text())) && !knownOld(J.g, m.text())) errs.push(m.text()); });
    await page.addInitScript(HOOK + `try{if(!sessionStorage.getItem('rta')){localStorage.clear();sessionStorage.setItem('rta','1');}localStorage.setItem('aicoding-lang','${J.lang}');localStorage.setItem('aicoding-${J.g}-rules-seen','1');localStorage.setItem('atlas-profile-asked','1');}catch(e){}`);
    const tag0 = `${J.g}-${J.lang}${J.skin ? '-' + J.skin : ''}`;
    try {
      await page.goto(`${BASE}/${J.g}/?lang=${J.lang}${J.skin ? '&skin=' + J.skin : ''}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
      await page.waitForTimeout(J.skin ? 9000 : 2500); stats.loads++;
      // (a game that reloads itself once after loading — chess・ugolki under load: wait for that load and open again)
      let n; try { n = await openRules(page); } catch (e) { await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(4000); n = await openRules(page); }
      if (!n) { probs.push({ case: tag0 + (J.mob ? '-phone' : '-pc'), bad: ['ルール画面を開けない'] }); throw 0; }
      for (const [w, h] of J.sizes) {
        if (w !== page.viewportSize().width) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); }
        for (let i = 0; i < n; i++) {
          if (!(await page.evaluate(() => !!window.__rtVis()))) { await page.waitForTimeout(1500); if (!(await page.evaluate(() => !!window.__rtVis()))) await openRules(page); }   // (the dialog closed by a relayout after a resize: open it again)
          await page.evaluate(i => { const v = window.__rtVis(); if (v) v.t.open(i); }, i);
          await page.waitForTimeout(320);
          const r = await page.evaluate(measure, J.mob);
          const tag = `${tag0}-${w}x${h}-p${i + 1}`; stats.pages++; stats.scroll += r.info.scroll || 0; if (r.info.cardScroll) (stats.card = stats.card || []).push(tag);
          const bs = stats.bySize[`${w}x${h}`] = stats.bySize[`${w}x${h}`] || { pages: 0, scroll: 0, scrollList: [] }; if (r.info.board) bs.pages++; if (r.info.scroll) { bs.scroll++; bs.scrollList.push(tag); }
          if (r.info.ratio != null) { const k = `${w}x${h}`; stats.ratioMin[k] = stats.ratioMin[k] || []; stats.ratioMin[k].push([r.info.ratio, tag]); }
          if (r.bad.length) probs.push({ case: tag, bad: [...new Set(r.bad)].slice(0, 8) });
          if (SHOTS && i === 1) await page.screenshot({ path: `${OUT}/${tag}.png`, timeout: 60000 }).catch(() => {});
        }
      }
    } catch (e) { if (e && !knownOld(J.g, String(e.message || e))) probs.push({ case: tag0, bad: ['例外: ' + String(e.message || e).slice(0, 140)] }); }
    errs.forEach(e => probs.push({ case: tag0, bad: ['エラー: ' + e.slice(0, 140)] }));
    if (attempt === 0 && probs.length > before && probs.slice(before).some(x => /Execution context was destroyed|ルール画面を開けない|Target crashed/.test(x.bad.join(' ')))) {   // the page reloaded itself / opened late: once more
      probs.length = before; stats.pages = pages0; await ctx.close(); return runOne(J, 1); }
    process.stderr.write(`${tag0} ${J.mob ? 'phone' : 'pc'} problems=${probs.length}\n`);
    fs.writeFileSync(path.join(OUT, 'partial.json'), JSON.stringify(probs, null, 1));
    await ctx.close();
  };
  let before = 0, pages0 = 0;
  for (const J of RUNS) { before = probs.length; pages0 = stats.pages; await runOne(J, 0); }
  await browser.close();
  const rmin = {}; for (const k in stats.ratioMin) { const a = stats.ratioMin[k].sort((x, y) => x[0] - y[0]); rmin[k] = { min: a[0], p10: a[Math.floor(a.length * .1)][0], median: a[Math.floor(a.length / 2)][0] }; }
  const res = { games: GAMES.length, loads: stats.loads, pages: stats.pages, scrollPages: stats.scroll, scrollBySize: stats.bySize, cardScroll: stats.card || [], boardRatio: rmin, problems: probs };
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ ...res, problems: probs.length }, null, 1));
  process.exit(probs.length ? 1 : 0);
})();
