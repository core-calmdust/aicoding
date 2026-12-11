/* さんすうクロス — 改行・はみ出し・ヘッダーの透けの検査（2026-12-07、ユーザー「改行やらはみ出しやらがあるので修正してください」）
   node tools/mathcross-wrapcheck.js [--vp sp390,pc1440] [--lang ja,de] [--shots DIR] [--json out.json] [--base URL]
   既定ではリポジトリをディスクから配る（Playwright の route、サーバー不要）。--base を付けると公開版などの URL を測る。
   画面：ホーム（ホーム・問題集・変わり種・記録・マイページ）、問題集の一覧、変わり種の一覧、ランキング、設定、ルール（全ページ）、
         ガチャ、図鑑、実績、称号、プレイ（今日の問題・ステージ・変わり種）、クリアの結果、一時停止
   幅：スマホ 375×812・390×844・430×932（タッチ）、PC 1440×900・1024×768 × 14言語
   見るもの（文字のある要素すべて。盤のマス・キー・SVG は除く）
     over  : 文字が自分の箱（ボタン・札・背景や枠のある要素）や画面の外にはみ出す（1文字ずつの矩形で比較）
     clip  : overflow が隠す要素で scrollWidth > clientWidth（省略記号で切れている）
     short : 2行以上に折れて、どこかの行が1文字（日中韓）・2文字以下（ほか）（「はじめ／る」）
     brk   : 括弧の直後・閉じ括弧や句読点の直前・数字の途中・ラテン文字やキリル文字の単語の途中での改行
     hdr   : 固定ヘッダーの背景の不透明度が 0.95 未満（後ろの文字が透けて読める）
   終了コード：見つかった件数が 0 なら 0、それ以外は 1。 */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.resolve(__dirname, '..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base'), HOST = 'http://local.test', URL0 = BASE ? BASE.replace(/\/?$/, '/') : HOST + '/puzzle/mathcross/';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const VPS = [['sp375', 375, 812, true], ['sp390', 390, 844, true], ['sp430', 430, 932, true], ['pc1440', 1440, 900, false], ['pc1024', 1024, 768, false]];
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'id', 'tr'];
const onlyVp = arg('--vp'), onlyLang = arg('--lang'), SHOTS = arg('--shots'), JSONOUT = arg('--json');
const vps = VPS.filter(v => !onlyVp || onlyVp.split(',').includes(v[0])), langs = onlyLang ? onlyLang.split(',') : LANGS;

// ---- in the page
function scanFn() {
  window.__wrapScan = (rootSel) => {
    const out = [], root = rootSel ? document.querySelector(rootSel) : document.body; if (!root) return out;
    const vw = document.documentElement.clientWidth;
    const SKIP = 'svg, .board, #pad, .mural, .cal7 .cg, script, style, [data-wrapok]';
    const shown = el => el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : !!el.getClientRects().length;
    const desc = el => { const id = el.id ? '#' + el.id : ''; const c = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + id + c; };
    const isBox = el => { if (/^(BUTTON|A|LABEL|INPUT|SELECT)$/.test(el.tagName)) return true; const cs = getComputedStyle(el);
      if (cs.overflowX !== 'visible') return true;
      const bg = cs.backgroundColor; if (bg && !/^rgba\(0, 0, 0, 0\)$|transparent/.test(bg) && !/,\s*0\)$/.test(bg)) return true;
      if (cs.backgroundImage !== 'none') return true; if (parseFloat(cs.borderLeftWidth) > 0 && parseFloat(cs.borderRightWidth) > 0) return true; return false; };
    const blockOf = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const d = getComputedStyle(e).display; if (d !== 'inline' && d !== 'contents') return e; } return document.body; };
    const scroller = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return e; } return null; };
    const blocks = new Map();
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 2 });
    for (let n; (n = tw.nextNode());) { const p = n.parentElement; if (!p || p.closest(SKIP) || !shown(p)) continue; const b = blockOf(p); if (!blocks.has(b)) blocks.set(b, []); blocks.get(b).push(n); }
    const rg = document.createRange();
    const seen = new Set(); const push = (k, el, msg) => { const key = k + '|' + desc(el) + '|' + msg; if (seen.has(key)) return; seen.add(key); out.push({ k, el: desc(el), msg }); };
    for (const [b, nodes] of blocks) {
      const chars = [];
      for (const n of nodes) { const s = n.nodeValue; for (let i = 0; i < s.length; i++) { const cp = s.codePointAt(i), w = cp > 0xffff ? 2 : 1; const ch = s.substr(i, w); if (/\s/.test(ch)) { chars.push({ ch: ' ', n }); i += w - 1; continue; } rg.setStart(n, i); rg.setEnd(n, i + w); const rs = rg.getClientRects(); const r = rs[rs.length - 1]; if (r && r.width + r.height > 0) chars.push({ ch, n, r }); i += w - 1; } }
      const vis = chars.filter(c => c.r); if (!vis.length) continue;
      // over: each text node must sit inside its nearest box (and inside the screen unless a sideways scroller holds it)
      const byNode = new Map(); vis.forEach(c => { if (!byNode.has(c.n)) byNode.set(c.n, []); byNode.get(c.n).push(c.r); });
      for (const [n, rs] of byNode) {
        let box = null; for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) if (isBox(e)) { box = e; break; }
        const L = Math.min(...rs.map(r => r.left)), R = Math.max(...rs.map(r => r.right)), T = Math.min(...rs.map(r => r.top)), B = Math.max(...rs.map(r => r.bottom));
        const txt = n.nodeValue.trim().slice(0, 24);
        if (box) { const q = box.getBoundingClientRect(), ox = getComputedStyle(box).overflowY, scr = ox === 'auto' || ox === 'scroll'; const dl = q.left - L, dr = R - q.right, dt = scr ? 0 : q.top - T, db = scr ? 0 : B - q.bottom; const m = Math.max(dl, dr, dt, db); if (m > 1.5) push('over', box, `「${txt}」が箱から ${Math.round(m)}px はみ出す`); }
        if (!scroller(n.parentElement) && (L < -1 || R > vw + 1)) push('over', n.parentElement, `「${txt}」が画面の外（${Math.round(L)}〜${Math.round(R)} / ${vw}）`);
      }
      // lines (by vertical centre)
      const lines = []; let cur = null;
      for (const c of chars) { if (!c.r) { if (cur) cur.chars.push(c); continue; } const cy = (c.r.top + c.r.bottom) / 2, h = c.r.height;
        if (!cur || Math.abs(cy - cur.cy) > Math.max(cur.h, h) * .55) { cur = { cy, h, chars: [c] }; lines.push(cur); } else cur.chars.push(c); }
      if (lines.length < 2) continue;
      const txtAll = chars.map(c => c.ch).join('').replace(/\s+/g, ' ').trim();
      const nn = l => l.chars.filter(c => c.ch !== ' ').length;
      const lim = /^(ja|zh|ko)/.test(document.documentElement.lang || '') ? 1 : 2;   // 日中韓は1文字、ほかは2文字以下の行
      if (txtAll.replace(/\s/g, '').length >= 4) lines.forEach((l, i) => { const k = nn(l); if (k && k <= lim) push('short', b, `${lines.length}行目中${i + 1}行目が${k}文字：「${l.chars.map(c => c.ch).join('').trim()}」（${txtAll.slice(0, 30)}）`); });
      // CJK: a word (Intl.Segmenter) cut across two lines — 「ル／ール」
      const lg = document.documentElement.lang || 'ja';
      if (/^(ja|zh)/.test(lg) && window.Intl && Intl.Segmenter) { const sg = new Intl.Segmenter(lg, { granularity: 'word' });
        for (const n of nodes) { const s = n.nodeValue; const lineOf = []; let ci = 0; chars.forEach(c => { if (c.n === n) lineOf.push(c); });
          let pos = 0; const per = []; for (let i = 0; i < s.length; i++) { const cp = s.codePointAt(i), w = cp > 0xffff ? 2 : 1; per.push(i); i += w - 1; }
          const liAt = new Map(); per.forEach((i, k) => { const c = lineOf[k]; if (c && c.r) { const L2 = lines.findIndex(l => l.chars.includes(c)); liAt.set(i, L2); } });
          for (const seg of sg.segment(s)) { if (!seg.isWordLike || seg.segment.length < 2) continue; const ls = new Set(); for (let i = seg.index; i < seg.index + seg.segment.length; i++) if (liAt.has(i)) ls.add(liAt.get(i)); if (ls.size > 1) push('brk', b, `語の途中で改行「${seg.segment}」（${txtAll.slice(0, 30)}）`); } } }
      // breaks
      let depth = 0, open = -1; const flat = [];
      lines.forEach((l, li) => l.chars.forEach(c => flat.push({ c, li })));
      const inner = i => { let j = i + 1; while (j < flat.length && !')）'.includes(flat[j].c.ch)) j++; return flat.slice(open + 1, j).filter(x => x.c.ch !== ' ').length; };   // 括弧の中身の文字数
      for (let i = 0; i < flat.length; i++) { const ch = flat[i].c.ch; if ('(（[「'.includes(ch)) { if (!depth) open = i; depth++; } if (')）]」'.includes(ch)) depth = Math.max(0, depth - 1);
        const nx = flat[i + 1]; if (!nx || nx.li === flat[i].li) continue;
        const a = ch, b2 = nx.c.ch; let why = '';
        if (a === ' ' || b2 === ' ') { if (depth && inner(i) <= 6) why = '短い括弧の中'; }
        else if ('(（[「'.includes(a)) why = '開き括弧の直後';
        else if (')）]」、。，,.:：!?！？%'.includes(b2)) why = '閉じ括弧・句読点の直前';
        else if (/\d/.test(a) && /\d/.test(b2)) why = '数字の途中';
        else if (/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(a) && /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(b2) && flat[i].c.n === nx.c.n) why = '単語の途中';
        else if (depth && inner(i) <= 6) why = '短い括弧の中';
        else if (/\d/.test(a) && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(b2) && b2.length) why = '数と単位の間';
        if (why) push('brk', b, `${why}で改行「…${flat.slice(Math.max(0, i - 4), i + 1).map(x => x.c.ch).join('')}／${flat.slice(i + 1, i + 5).map(x => x.c.ch).join('')}…」`);
      }
    }
    // clip: overflow hides text (ellipsis or cut)
    root.querySelectorAll('*').forEach(el => { if (el.closest(SKIP) || !shown(el)) return; const cs = getComputedStyle(el); if (cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') return;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && !el.querySelector(':scope > b, :scope > span, :scope > small, :scope > i, :scope > em')) return;
      if (el.scrollWidth > el.clientWidth + 1) push('clip', el, `scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}「${el.textContent.trim().slice(0, 24)}」`); });
    return out;
  };
  window.__hdrAlpha = () => { const h = document.querySelector('.top'); if (!h) return 1; const cs = getComputedStyle(h);
    const al = s => { const a = []; (s.match(/rgba?\([^)]*\)|color\([^)]*\)/g) || []).forEach(c => { const m = c.match(/\/\s*([\d.]+)\)$/) || c.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/); a.push(m ? +m[1] : 1); }); return a; };
    const a = al(cs.backgroundColor).concat(cs.backgroundImage !== 'none' ? al(cs.backgroundImage) : []).filter(x => x > 0);
    if (!a.length) return 0; const bgA = al(cs.backgroundColor)[0] || 0; const imgA = cs.backgroundImage !== 'none' ? Math.min(...al(cs.backgroundImage)) : 0;
    return +(1 - (1 - bgA) * (1 - imgA)).toFixed(3); };
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  const rows = [], all = [];
  for (const [tag, w, h, mob] of vps) for (const lang of langs) {
    const where = `${tag}/${lang}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, deviceScaleFactor: mob ? 2 : 1, serviceWorkers: 'block' });
    if (!BASE) await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    // the user's state in the report: 20 stages of chapter 1 cleared, the rules not seen yet (so the 「はじめての方へ」 card shows)
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('wc')) { sessionStorage.setItem('wc', '1'); localStorage.clear(); const pz = {}; for (let i = 0; i < 20; i++) pz['first:' + i] = 3; localStorage.setItem('aicoding-mathcross-pz', JSON.stringify(pz)); localStorage.setItem('aicoding-mathcross', JSON.stringify({ set: { skin: 'paper' }, login: { last: new Date().toLocaleDateString('sv'), n: 1 }, gift: 1, name: 'Test' })); localStorage.setItem('atlas-profile-asked', '1'); } } catch (e) {} });
    await ctx.addInitScript(scanFn);
    const page = await ctx.newPage(); page.setDefaultTimeout(15000);
    const res = { where, n: { over: 0, clip: 0, short: 0, brk: 0, hdr: 0 }, items: [] };
    // 傾けたハンコ（.rstamp・.stamp）は行の高さがそろわないので、測るあいだだけ傾きと動きを止める
    const scan = async (scr, sel) => { const f = await page.evaluate(s => { const st = document.createElement('style'); st.textContent = '.rstamp,.stamp,.rstamp *,.stamp *{transform:none!important;animation:none!important;rotate:none!important}'; document.head.appendChild(st); try { return window.__wrapScan(s); } finally { st.remove(); } }, sel).catch(e => [{ k: 'err', el: '', msg: e.message.slice(0, 80) }]); f.forEach(x => { if (res.n[x.k] != null) res.n[x.k]++; res.items.push(Object.assign({ scr }, x)); }); };
    const closeAll = async () => { await page.evaluate(() => { for (let i = 0; i < 4; i++) { const ov = document.querySelector('#ov'); if (ov && !ov.hidden) MathCrossApp.closeDlg(); } document.querySelectorAll('.greveal').forEach(g => { g.hidden = true; g.style.display = ''; }); }).catch(() => {}); await page.waitForTimeout(250); };
    const dlg = async (scr, fn) => { await closeAll(); try { await page.evaluate(fn); } catch (e) { res.items.push({ scr, k: 'err', el: '', msg: e.message.slice(0, 80) }); return; } await page.waitForTimeout(700); await scan(scr, '#ov:not([hidden])') ; if (SHOTS && lang === 'ja' && mob) await page.screenshot({ path: path.join(SHOTS, `${tag}-${scr}.png`) }); };
    try {
      await page.goto(URL0 + '?nofreeze&lang=' + lang, { waitUntil: 'load' }); await page.waitForTimeout(1200);
      await page.evaluate(() => { document.querySelectorAll('.toasts, .toast').forEach(t => t.remove()); }); await closeAll();
      const ha = await page.evaluate(() => window.__hdrAlpha()); if (ha < .95) { res.n.hdr++; res.items.push({ scr: 'header', k: 'hdr', el: 'header.top', msg: `背景の不透明度 ${ha}` }); }
      for (const tab of ['daily', 'book', 'var', 'rec', 'me']) {
        await page.evaluate(t => { const b = document.querySelector(`#htabs button[data-p="${t}"]`); if (b && b.offsetParent) b.click(); else { window.scrollTo(0, 0); } }, tab); await page.waitForTimeout(450);
        await scan('home-' + tab, '#app');
        if (SHOTS && lang === 'ja' && mob) await page.screenshot({ path: path.join(SHOTS, `${tag}-home-${tab}.png`), fullPage: tab === 'daily' });
      }
      if (SHOTS && lang === 'ja' && mob) { await page.evaluate(() => { document.querySelector('#htabs button[data-p="daily"]').click(); }); await page.waitForTimeout(300); await page.evaluate(() => scrollTo(0, 200)); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `${tag}-home-scrolled.png`) }); await page.evaluate(() => scrollTo(0, 0)); }
      await page.evaluate(() => { const b = document.querySelector('#htabs button[data-p="daily"]'); if (b) b.click(); }); await page.waitForTimeout(300);
      await dlg('stages', () => MathCross.openStages());
      await dlg('varlist', () => { MathCross.showView('home'); document.querySelector('#htabs button[data-p="var"]').click(); MathCross.S.vseen = Object.assign({}, MathCross.S.vseen, { [document.querySelector('#varCard [data-v]').dataset.v]: 1 }); document.querySelector('#varCard [data-v]').click(); });
      await dlg('varrule', () => { MathCross.showView('home'); document.querySelector('#htabs button[data-p="var"]').click(); const v = [...document.querySelectorAll('#varCard [data-v]')][1]; MathCross.S.vseen = Object.assign({}, MathCross.S.vseen); delete MathCross.S.vseen[v.dataset.v]; v.click(); });
      await page.evaluate(() => { MathCross.showView('home'); const b = document.querySelector('#htabs button[data-p="daily"]'); if (b) b.click(); });
      await dlg('rank', () => MathCross.openRank(new Date().toLocaleDateString('sv')));
      await dlg('settings', () => MathCross.openSettings());
      await dlg('gacha', () => MathCross.M.openGacha());
      await dlg('zukan', () => MathCross.M.openZukan());
      await dlg('ach', () => MathCross.M.openAch());
      await dlg('titles', () => MathCross.M.openTitles());
      await closeAll();
      await page.evaluate(() => MathCross.openRules()); await page.waitForTimeout(600);
      const np = await page.evaluate(() => { const n = document.querySelector('#dlg') && document.querySelector('#dlg').textContent.match(/(\d+)\s*\/\s*(\d+)/); return n ? +n[2] : 7; });
      for (let p = 0; p < np; p++) { await page.evaluate(p => { MathCrossApp.closeDlg(); MathCross.openRules(); }, p).catch(() => {}); await page.evaluate(p => window.MathCrossRules && MathCrossRules.open ? null : null, p);
        await page.evaluate(p => { const b = document.querySelectorAll('#dlg [data-go]')[p]; if (b) b.click(); }, p); await page.waitForTimeout(700); await scan('rules-' + (p + 1), '#ov:not([hidden])');
        if (SHOTS && lang === 'ja' && mob && (p === 0 || p === np - 1)) await page.screenshot({ path: path.join(SHOTS, `${tag}-rules-${p + 1}.png`) }); }
      await closeAll();
      // play
      for (const [scr, fn] of [['play-daily', () => MathCross.startDaily(new Date().toLocaleDateString('sv'), 'e')], ['play-stage', () => MathCross.startStage(0, 20)], ['play-var', async () => { document.querySelector('#htabs button[data-p="var"]').click(); const v = document.querySelector('#varCard [data-v]'); MathCross.S.vseen = Object.assign({}, MathCross.S.vseen, { [v.dataset.v]: 1 }); v.click(); for (let k = 0; k < 40 && !document.querySelector('#vBody .stb'); k++) await new Promise(r => setTimeout(r, 100)); document.querySelector('#vBody .stb').click(); }]]) {
        await page.evaluate(() => MathCross.showView('home')); await closeAll();
        try { await page.evaluate(fn); } catch (e) { res.items.push({ scr, k: 'err', el: '', msg: e.message.slice(0, 80) }); continue; }
        await page.waitForTimeout(1100); await closeAll(); await scan(scr, '#app');
        if (SHOTS && lang === 'ja' && mob) await page.screenshot({ path: path.join(SHOTS, `${tag}-${scr}.png`) });
        if (scr === 'play-stage') {
          await page.evaluate(() => { const c = document.querySelector('#pClock'); if (c) c.click(); }); await page.waitForTimeout(400); await scan('pause', '#app'); await page.evaluate(() => { const c = document.querySelector('#pResume'); if (c) c.click(); }); await page.waitForTimeout(300);
          await page.evaluate(() => MathCross.G.solveAll()); await page.waitForTimeout(6000); await scan('clear', '#ov:not([hidden])'); await scan('clear-board', '#app');
          if (SHOTS && lang === 'ja' && mob) await page.screenshot({ path: path.join(SHOTS, `${tag}-clear.png`) });
        }
      }
      await page.evaluate(() => MathCross.showView('home')).catch(() => {});
    } catch (e) { res.items.push({ scr: '-', k: 'err', el: '', msg: e.message.slice(0, 120) }); }
    await ctx.close();
    rows.push(res); all.push(...res.items.map(x => Object.assign({ where }, x)));
    const tot = Object.values(res.n).reduce((a, b) => a + b, 0), errs = res.items.filter(x => x.k === 'err').length;
    console.log(`${where.padEnd(14)} over ${res.n.over} clip ${res.n.clip} short ${res.n.short} brk ${res.n.brk} hdr ${res.n.hdr}${errs ? ' err ' + errs : ''}  = ${tot}`);
  }
  await browser.close();
  const sum = { over: 0, clip: 0, short: 0, brk: 0, hdr: 0 }; rows.forEach(r => { for (const k in sum) sum[k] += r.n[k]; });
  console.log('TOTAL', JSON.stringify(sum));
  if (JSONOUT) fs.writeFileSync(JSONOUT, JSON.stringify({ sum, rows, items: all }, null, 1));
  const errs = all.filter(x => x.k === 'err'); if (errs.length) console.log('errors:', errs.slice(0, 10));
  process.exit(Object.values(sum).some(v => v) ? 1 : 0);
})();
