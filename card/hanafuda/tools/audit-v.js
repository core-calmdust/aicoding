// node hanafuda/tools/audit-v.js <table|rules|lessons|all> [outdir] [filter-regexp]
// Layout audit of the added rules (八八・花合わせ・おいちょかぶ), wider than layout-v.js (2026-12-04, after the independent review):
//  table   : each rule × sizes (PC 1920×1080・1366×768, iPhone 390×844 at DPR 3 with touch, 360×740, landscape 844×390) × skins / languages;
//            the table a few moves in, then the 下げる dialog (八八), the month / round result (精算) — finished by the engine in the page
//  rules   : every page of the three rule courses (answered), at 1366×768, iPhone 390×844 DPR3, 360×740, 844×390, in ja / en / de / ar
//  lessons : every lesson of the three rules (answered) at the same sizes and languages
// Checks: sideways overflow, a button label that wraps or is cut, text under 11px, text clipped by its box, text / buttons
// overlapping each other, the おいちょかぶ controls over a pile, a dialog leaving the window, mini-board cards under 30px.
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [MODE = 'all', OUT = '/tmp/audit-v', FILT] = process.argv.slice(2);
const BASE = process.env.BASE || 'http://localhost:8807/card/hanafuda/';
fs.mkdirSync(OUT, { recursive: true });
const filt = FILT ? new RegExp(FILT) : null;
const SIZES = [[1920, 1080, 1], [1366, 768, 1], [390, 844, 3], [360, 740, 2], [844, 390, 3]];
const SKINS = [['indigo', 'black'], ['lacquer', 'red'], ['indigo', 'red'], ['lacquer', 'black']];
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const CHECK = () => {
  const bad = [], W = document.documentElement.clientWidth, H = innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!(r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none')) return false;
    for (let q = e; q && q !== document.body; q = q.parentElement) if (+getComputedStyle(q).opacity === 0) return false; return true; };
  const roots = [...document.querySelectorAll('.overlay.on .modal')];
  const scope = roots.length ? roots : [document.querySelector('#tableV'), document.querySelector('#side')].filter(Boolean);
  const lines = e => { const r = document.createRange(); r.selectNodeContents(e); const ys = [...r.getClientRects()].map(x => Math.round(x.top)); return new Set(ys.filter((y, i, a) => !a.some(z => z < y && y - z < 8))).size; };
  const els = scope.flatMap(s => [...s.querySelectorAll('*')]).filter(vis);
  for (const e of els) { const r = e.getBoundingClientRect(); if (r.right > W + 1.5 || r.left < -1.5) bad.push('sideways:' + String(e.className || e.tagName).slice(0, 30)); }
  for (const b of els.filter(e => e.tagName === 'BUTTON' && e.textContent.trim() && !e.closest('.o-pile,.gcard,.ls-item,.hfr-pile,.rt-steps'))) {
    if (lines(b) > 1) bad.push('btnwrap:' + b.textContent.trim().slice(0, 20));
    if (b.scrollWidth > b.clientWidth + 2) bad.push('btncut:' + b.textContent.trim().slice(0, 20)); }
  const texts = els.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  for (const e of texts) { const cs = getComputedStyle(e), fz = parseFloat(cs.fontSize); if (fz < 11) bad.push('small' + fz + ':' + e.textContent.trim().slice(0, 14));
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && !/auto|scroll/.test(cs.overflowY)) bad.push('clip:' + e.textContent.trim().slice(0, 16)); }
  const cand = texts.concat(els.filter(e => e.tagName === 'BUTTON')).filter((e, i, a) => a.indexOf(e) === i);
  // the visible part only (scrolling boxes clip their content)
  const clipR = e => { const r = e.getBoundingClientRect(); let a = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.overflow !== 'visible' || cs.overflowY !== 'visible') { const z = q.getBoundingClientRect(); a = { left: Math.max(a.left, z.left), top: Math.max(a.top, z.top), right: Math.min(a.right, z.right), bottom: Math.min(a.bottom, z.bottom) }; } }
    return a; };
  const R = cand.map(clipR);
  for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
    const a = cand[i], b = cand[j]; if (a.contains(b) || b.contains(a)) continue;
    if (a.closest('#logBox,.rt-steps') || b.closest('#logBox,.rt-steps')) continue;
    const x = Math.min(R[i].right, R[j].right) - Math.max(R[i].left, R[j].left), y = Math.min(R[i].bottom, R[j].bottom) - Math.max(R[i].top, R[j].top);
    if (x > 3 && y > 3) bad.push('overlap:"' + a.textContent.trim().slice(0, 12) + '"×"' + b.textContent.trim().slice(0, 12) + '"');
  }
  document.querySelectorAll('#tableV .o-ctl').forEach(c => { if (!vis(c)) return; const r = c.getBoundingClientRect();
    document.querySelectorAll('#tableV .o-pile,#tableV .o-dealer').forEach(p => { const q = p.getBoundingClientRect(); if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2) bad.push('controls over a pile'); }); });
  // phone landscape: the table (board, piles, controls) fits one screen — no scrolling to play
  if (innerWidth > innerHeight * 1.3 && innerHeight < 560 && !document.querySelector('.overlay.on')) { const t = [...document.querySelectorAll('#tableV,#table')].find(vis);
    if (t && (t.scrollHeight > t.clientHeight + 1 || t.getBoundingClientRect().bottom > innerHeight + 1 || scrollY > 0)) bad.push('landscape: the table needs scrolling ' + [t.scrollHeight, t.clientHeight, Math.round(t.getBoundingClientRect().bottom), scrollY].join('/')); }
  for (const m of roots) { const r = m.getBoundingClientRect(); if (r.top < -1 || r.bottom > H + 1 || r.left < -1 || r.right > W + 1) bad.push('dialog out'); }
  // every card and answer button of a mini board is shown whole (not squashed or cut by the board)
  document.querySelectorAll('.overlay.on .hfr .hf, .overlay.on .hfr-btns .mbtn').forEach(c => { if (!vis(c)) return; const r = c.getBoundingClientRect(), v = clipR(c);
    if (v.bottom < r.bottom - 2 || v.top > r.top + 2 || v.right < r.right - 2 || v.left > r.left + 2) bad.push('cut:' + (c.dataset.id || c.textContent.trim().slice(0, 12)));
    const hb = document.querySelector('.m-tabs'); if (hb && vis(hb)) { const q = hb.getBoundingClientRect(); if (r.bottom > q.top + 2 && r.top < q.bottom && r.right > q.left && r.left < q.right && getComputedStyle(hb).zIndex > 1999) bad.push('under the tab bar'); } });
  document.querySelectorAll('.overlay.on .hfr .hf').forEach(c => { const w = c.getBoundingClientRect().width; if (w && w < 30) bad.push('card ' + Math.round(w) + 'px'); });
  return [...new Set(bad)];
};
// finish the month / round in the page with random legal moves (the result dialog / settle screen is then measured)
const FINISH = target => {
  const D = HFApp.data(), m = D.mv[HFApp.set.game]; HFVApp.halt(); let s = m.s, n = 0;
  if (s.g === 'oicho') { while (s.phase !== 'over' && n++ < 50) { const A = HFV.oicho.actions(s); s = HFV.oicho.apply(s, A[Math.floor(Math.random() * A.length)]); } }
  else while (n++ < 300) {
    if (target === 'sage' && s.phase === 'sage' && s.turn === 0) break;
    if (s.phase === 'over') { if (target === 'sage') { s = HFV.deal(s.g, (Math.random() * 1e9) | 0, m.oya, m.o, 0); continue; } break; }
    if (s.phase === 'sage' && s.turn !== 0) { s = HFV.apply(s, 'stop'); continue; }
    const A = HFV.actions(s); s = HFV.apply(s, A[Math.floor(Math.random() * A.length)]);
  }
  m.s = s; HFVApp.resume(); return s.phase;
};
const jobs = [];
const ctxFor = async (b, w, h, dpr, J) => {
  const mob = w < 1040 || h > w * 1.34 || dpr > 1;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: mob, isMobile: mob });
  await ctx.addInitScript(J2 => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1); localStorage.setItem('aicoding-hanafuda-tut', 'seen'); localStorage.setItem('aicoding-hanafuda-rules-seen', '1'); localStorage.setItem('aicoding-lang', J2.lang);
    localStorage.setItem('aicoding-hanafuda', JSON.stringify({ set: { game: J2.g || 'koikoi', table: J2.table || 'indigo', back: J2.back || 'black', coach: 1, sound: false, vlv: { hachi: 1, hana: 1, oicho: 1 } } })); }, J);
  return ctx;
};
async function open(ctx, lang) { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  for (let k = 0; k < 4; k++) { try { await p.goto(BASE + '?lang=' + lang, { waitUntil: 'domcontentloaded', timeout: 45000 }); break; } catch (e) { if (k === 3) throw e; } }
  await p.waitForTimeout(2200); return p; }
if (MODE === 'table' || MODE === 'all') for (const g of ['hachi', 'hana', 'oicho']) {
  for (const [w, h, d] of SIZES) jobs.push({ k: 'table', g, w, h, d, lang: 'ja', table: 'indigo', back: 'black' });
  for (const [w, h, d] of [[1366, 768, 1], [390, 844, 3]]) for (const [t, bk] of SKINS.slice(1)) jobs.push({ k: 'table', g, w, h, d, lang: 'ja', table: t, back: bk });
  for (const L of LANGS.slice(1)) for (const [w, h, d] of [[1366, 768, 1], [390, 844, 3]]) jobs.push({ k: 'table', g, w, h, d, lang: L });
  for (const [w, h] of [[844, 390], [667, 375]]) for (const L of ['en', 'de', 'ar', 'ru']) jobs.push({ k: 'table', g, w, h, d: 3, lang: L });
  jobs.push({ k: 'table', g, w: 667, h: 375, d: 3, lang: 'ja', table: 'indigo', back: 'black' });
}
for (const k of ['rules', 'lessons']) if (MODE === k || MODE === 'all') for (const L of ['ja', 'en', 'de', 'ar', 'ru']) for (const [w, h, d] of [[1366, 768, 1], [390, 844, 3], [360, 740, 2], [844, 390, 3], [667, 375, 3]]) jobs.push({ k, w, h, d, lang: L });
const RT_ANS = { hachi: ['.hfr .hf[data-id="28"]', '[data-a="zeppa"]', '[data-a="sanbon"]', '.hfr > .hfr-row .hf[data-id="9"]', '[data-a="stop"]', '[data-a="2"]'],
  hana: ['.hfr-row:last-child .hf[data-id="25"]', '.hfr .hf[data-id="41"]', '.hfr > .hfr-row .hf[data-id="8"]', '[data-a="40"]'],
  oicho: ['.hfr .hf[data-id="32"]', '[data-a="5"]', '[data-p="2"]', '[data-a="draw"]', '[data-p="0"]', '[data-p="1"]'] };
const LS = { hachi: [['hp'], ['h1', '.hf.tap[data-id="9"]'], ['h2', '[data-va="haneken"]'], ['h3', '[data-va="stop"]']],
  hana: [['np'], ['n1', '.hf.tap[data-id="10"]'], ['n2', '.hf.tap[data-id="23"]'], ['n3', '.hf.tap[data-id="11"]']],
  oicho: [['op'], ['o1', '[data-va="draw"]'], ['o2', '[data-va="stand"]'], ['o3', '.hf.tap[data-id="2"]']] };
(async () => {
  const b = await chromium.launch(); let total = 0; const out = [];
  const todo = jobs.filter(J => { J.tag = `${J.k}-${J.g || ''}-${J.w}x${J.h}@${J.d}-${J.lang}-${J.table || ''}${J.back || ''}`; return !filt || filt.test(J.tag); });
  let next = 0;
  await Promise.all(Array.from({ length: +process.env.PAR || 2 }, async () => { while (next < todo.length) { const J = todo[next++]; try { await one(J); } catch (e) { out.push(J.tag + ': ERROR ' + e.message.split('\n')[0]); total++; console.log(out[out.length - 1]); } } }));
  console.log(`\n${todo.length} pages, ${total} problems`); fs.writeFileSync(path.join(OUT, `audit-${MODE}.txt`), out.join('\n')); await b.close();
  async function one(J) {
    const ctx = await ctxFor(b, J.w, J.h, J.d, J), p = await open(ctx, J.lang), bad = [];
    const shot = async n => { try { await p.screenshot({ path: path.join(OUT, `${J.tag}-${n}.png`), timeout: 90000 }); } catch (e) { bad.push('screenshot timeout ' + n); } };
    if (J.k === 'table') {
      for (let i = 0; i < 6; i++) { await p.evaluate(() => { const q = s => document.querySelector(s); const c = q('#tableV .my-hand .hf.can') || q('#tableV .field .hf.pickable') || q('#tableV .o-pile.pick') || q('#tableV [data-o=draw]'); c && c.click(); }); await p.waitForTimeout(700); }
      bad.push(...(await p.evaluate(CHECK)).map(x => 'table:' + x)); await shot('table');
      if (J.g === 'hachi') { const ph = await p.evaluate(FINISH, 'sage'); await p.waitForTimeout(900); if (ph === 'sage') { bad.push(...(await p.evaluate(CHECK)).map(x => 'sage:' + x)); await shot('sage'); await p.evaluate(() => document.querySelector('#btnSageStop').click()); await p.waitForTimeout(1200); } }
      else { await p.evaluate(FINISH, 'over'); await p.waitForTimeout(1300); }
      bad.push(...(await p.evaluate(CHECK)).map(x => 'result:' + x)); await shot('result');
      await p.evaluate(() => { const c = document.querySelector('#resOverlay.on #resClose'); c && c.click(); }); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('#btnNew').click()); await p.waitForTimeout(300);
      bad.push(...(await p.evaluate(CHECK)).map(x => 'new:' + x)); if (J.lang === 'ja') await shot('new');
    } else if (J.k === 'rules') {
      for (const c of ['hachi', 'hana', 'oicho']) {
        await p.evaluate(c => HFRules.open(c, 0), c); await p.waitForTimeout(600);
        // the shared course (#4954): walk with 次へ; on a task page click the answer that is on it
        for (let i = 0; i < 12; i++) {
          bad.push(...(await p.evaluate(CHECK)).map(x => `${c}${i}:` + x));
          const hit = await p.evaluate(S => { for (const sel of S) { const x = [...document.querySelectorAll('.rt-course:not([hidden]) ' + sel)].find(e => e.offsetParent); if (x) { x.click(); return true; } } return false; }, RT_ANS[c]);
          if (hit) { await p.waitForTimeout(1400); bad.push(...(await p.evaluate(CHECK)).map(x => `${c}${i}ok:` + x)); }
          await shot(`${c}${i}`);
          const more = await p.evaluate(() => { const x = [...document.querySelectorAll('.rt-course:not([hidden]) [data-rt-act="next"]')].find(e => e.offsetParent && !e.disabled); x && x.click(); return !!x; });
          if (!more) break; await p.waitForTimeout(700);
        }
        await p.keyboard.press('Escape'); await p.evaluate(() => HFApp.closeOv('#rulesOverlay'));
      }
    } else {
      for (const r of ['hachi', 'hana', 'oicho']) {
        await p.evaluate(r => HFLessons.open(r), r); await p.waitForTimeout(500);
        bad.push(...(await p.evaluate(CHECK)).map(x => `${r}-list:` + x)); await shot(`${r}-list`);
        for (const [id, good] of LS[r]) {
          await p.evaluate(id => document.querySelector(`[data-vit="${id}"]`).click(), id); await p.waitForTimeout(450);
          if (good) await p.evaluate(sel => { const x = document.querySelector('#lessonModal ' + sel); x && x.click(); }, good); await p.waitForTimeout(350);
          bad.push(...(await p.evaluate(CHECK)).map(x => `${id}:` + x)); await shot(id);
          await p.evaluate(() => document.querySelector('[data-vlist]').click()); await p.waitForTimeout(300);
        }
      }
    }
    p.errs.forEach(e => bad.push('pageerror:' + e));
    total += bad.length; out.push(J.tag + ': ' + (bad.length ? bad.join(' | ') : 'ok')); console.log(out[out.length - 1]);
    await ctx.close();
  }
})();
