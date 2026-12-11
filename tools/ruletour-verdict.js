// ルールコースの判定文の検査：node tools/ruletour-verdict.js game WxH[,WxH…] [lang] [skin] [スクショするページ "3,5"]（RT_BASE 既定 http://localhost:8833）
// 各ページで：判定文（長め2行）を出して、操作帯・画面下・課題の札の外に隠れないか／本文が課題の札の下にもぐらないか／
// 12px 未満の文字（盤の外）／本文の切れ を数える。
const path = require('path'), { execSync } = require('child_process');
const { fixUrl } = require('./gamedirs.js');   // (a page opened by the game's old folder → its folder now, board/chess/…)
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const [g, SIZES, LANG = 'ja', SKIN = '', SHOT = ''] = process.argv.slice(2);
const BASE = process.env.RT_BASE || 'http://localhost:8833', OUT = process.env.RT_OUT || '/tmp/rt-verdict';
const HOOK = `(() => { let _rt; Object.defineProperty(window, 'RuleTour', { configurable: true, get() { return _rt; }, set(v) {
  if (v && v.create && !v.create.__hooked) { const c = v.create; v.create = function (o) { (o.pages || []).forEach(P => { if (P.setup && !P.setup.__h) { const s = P.setup; P.setup = function (api) { window.__rtApi = api; return s.apply(this, arguments); }; P.setup.__h = 1; } }); const t = c.call(this, o); (window.__rtT = window.__rtT || []).push({ t, o }); return t; }; v.create.__hooked = 1; } _rt = v; } });
  window.__rtVis = () => (window.__rtT || []).find(x => { const m = typeof x.o.mount === 'string' ? document.querySelector(x.o.mount) : x.o.mount; const r = m && m.querySelector('.rt'); return r && r.getClientRects().length && r.getBoundingClientRect().width > 0; }); })();`;
const MSG = { ja: 'ちがいます。ビショップはナナメにしか進めません。', en: 'Not quite. The bishop only moves diagonally.', ar: 'ليس تماماً. الفيل يتحرك قطرياً فقط لأي عدد من المربعات. حاول مرة أخرى.' };
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sizes = SIZES.split(',').map(s => s.split('x').map(Number));
  const out = [];
  for (const [W, H] of sizes) {
    const mob = W < 900 || H < 500;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: mob ? 3 : 1, isMobile: mob, hasTouch: mob });
    await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 120)));
    await p.addInitScript(HOOK + `try{localStorage.setItem('aicoding-lang','${LANG}');localStorage.setItem('aicoding-${g}-rules-seen','1');localStorage.setItem('atlas-profile-asked','1');}catch(e){}`);
    await p.goto(fixUrl(`${BASE}/${g}/?lang=${LANG}${SKIN ? '&skin=' + SKIN : ''}`), { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(SKIN ? 8000 : 2500);
    const n = await p.evaluate(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms));
      for (let k = 0; k < 60 && !(window.__rtT && window.__rtT.length) && !document.getElementById('btnRules') && !document.querySelector('[data-v=rules]'); k++) await sleep(100);
      document.querySelectorAll('.overlay.show, .overlay.on').forEach(o => { if (/land|tip|prof|tuOffer/i.test(o.id)) o.classList.remove('show', 'on'); });
      for (const c of [() => document.getElementById('btnRules'), () => document.getElementById('btnLearn')]) { if (window.__rtVis()) break; const el = c(); if (el) { el.click(); for (let k = 0; k < 30 && !window.__rtVis(); k++) await sleep(200); } }
      if (!window.__rtVis()) { const t = document.querySelector('[data-v=rules]'); if (t) { t.click(); await sleep(800); } }
      const v = window.__rtVis(); return v ? v.t.pages.length : 0; });
    await p.exposeFunction('__shotNg', async () => { const i = await p.evaluate(() => window.__rtVis().t.page + 1); if (SHOT && SHOT.split(',').map(Number).includes(i)) await p.screenshot({ path: `${OUT}/${g}-${W}x${H}-${LANG}${SKIN ? '-' + SKIN : ''}-p${i}-ng.png` }); });
    const res = { size: `${W}x${H}`, n, issues: [], errs };
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => { window.__rtApi = null; window.__rtVis().t.open(i); }, i);
      await p.waitForTimeout(450);
      const r = await p.evaluate(async ({ msg }) => {
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const v = window.__rtVis(), m = typeof v.o.mount === 'string' ? document.querySelector(v.o.mount) : v.o.mount, rt = m.querySelector('.rt');
        const R = el => el.getBoundingClientRect(), iss = [];
        // tiny text outside the board
        rt.querySelectorAll('*').forEach(el => { if (el.closest('.rt-board') || el.closest('svg') || el.closest('[data-art]')) return;   // (pictures: a card's printed letters are art, not text) if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = R(el); if (!r.width) return; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return; const fs = parseFloat(cs.fontSize); if (fs < 12) iss.push(`tiny ${fs}px "${el.textContent.trim().slice(0, 10)}"`); });
        const api = window.__rtApi; const task = rt.querySelector('.rt-task'), text = rt.querySelector('.rt-text'), bar = rt.querySelector('.rt-bar');
        const vis = (el) => { const r = R(el); const y = Math.min(r.bottom - 2, innerHeight - 1); const x = r.left + Math.min(20, r.width / 2); const h = document.elementFromPoint(x, y); return h && (el.contains(h) || h.contains(el)); };
        const check = (tag) => {
          if (text && task) { const tr = R(text), kr = R(task); const sc = text.scrollHeight - text.clientHeight; if (getComputedStyle(task).display !== 'none' && tr.bottom > kr.top + 1 && tr.right > kr.left && tr.left < kr.right) iss.push(`${tag}: 本文が課題の下 ${Math.round(tr.bottom - kr.top)}px`); if (sc > 3 && getComputedStyle(text).overflowY !== 'visible' && innerHeight > 560) iss.push(`${tag}: 本文スクロール ${sc}px`); }   // (held sideways the text may scroll in its card with a fade: tools/ruletour-audit.js)
          const msgEl = rt.querySelector('.rt-msg:not(.is-empty)');
          if (msgEl) { const mr = R(msgEl), br = R(bar); if (mr.bottom > br.top + 1 && mr.right > br.left && mr.left < br.right) iss.push(`${tag}: 判定文が操作帯の下 ${Math.round(mr.bottom - br.top)}px`); if (mr.bottom > innerHeight) iss.push(`${tag}: 判定文が画面外`); if (!vis(msgEl)) iss.push(`${tag}: 判定文が隠れる(elementFromPoint)`);
            // clipped by a scrolling ancestor?
            for (let a = msgEl.parentElement; a && a !== rt; a = a.parentElement) { const cs = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(cs.overflowY)) { const ar = R(a); if (mr.bottom > ar.bottom + 1 || mr.top < ar.top - 1) { iss.push(`${tag}: 判定文が${a.className.split(' ')[0]}で切れる ${Math.round(mr.bottom - ar.bottom)}px`); break; } } } }
        };
        check('通常');
        if (api) { api.say(msg, ''); await sleep(200); check('案内'); api.ng(msg, { reset: false }); await sleep(250); check('不正解'); if (window.__shotNg) { await window.__shotNg(); } window.__rtVis().o.nextDelay = 600000; api.ok(msg); await sleep(250); check('正解'); }
        return iss;
      }, { msg: MSG[LANG] || MSG.en });
      if (r.length) res.issues.push({ p: i + 1, r });
      if (SHOT && SHOT.split(',').map(Number).includes(i + 1)) await p.screenshot({ path: `${OUT}/${g}-${W}x${H}-${LANG}${SKIN ? '-' + SKIN : ''}-p${i + 1}.png` });
    }
    out.push(res); await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify({ g, LANG, SKIN, out }, null, 0));
})().catch(e => { console.log('fatal', String(e).slice(0, 300)); process.exit(1); });
