// Layout check of the added rules (八八・花合わせ・おいちょかぶ):
//   node hanafuda/tools/layout-v.js <baseURL> <outdir> [skins|langs|all]
// skins: every rule × PC 1920×1080 / 1366×768 and phone 390×844 / 360×740 / 844×390 (landscape) with the default skin, and the
//        other 3 skins (卓 藍の布・漆の盆 × 札の裏 黒・赤) at 1366×768 and 360×740, in Japanese;
// langs: every rule × PC 1366×768 and phone 360×740 × the 14 languages (default skin).
// Each page is played a few steps in (the table filled), and the new-game dialog (game + rule tabs) and the result dialog are
// opened too. Counted problems: an element leaving the window sideways, a button whose label wraps or is cut, text below 11px,
// a dialog leaving the window, a name / tag row of the table that overflows, a pile of おいちょかぶ whose content overflows.
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [BASE, OUT, MODE] = [process.argv[2] || 'http://localhost:8807/card/hanafuda/', process.argv[3] || '/tmp/layout-v', process.argv[4] || 'all'];
require('fs').mkdirSync(OUT, { recursive: true });
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const PC = [[1920, 1080], [1366, 768]], PH = [[390, 844], [360, 740], [844, 390]];
const SKINS = [['indigo', 'black'], ['lacquer', 'red'], ['indigo', 'red'], ['lacquer', 'black']];
const CHECK = () => {
  const bad = [];
  const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const lines = e => { const r = document.createRange(); r.selectNodeContents(e); const ys = [...r.getClientRects()].map(x => x.top).sort((a, b) => a - b); let n = ys.length ? 1 : 0; for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] > 8) n++; return n; };
  const W = document.documentElement.clientWidth;
  document.querySelectorAll('#tableV *, .overlay.on .modal *').forEach(e => {
    if (!vis(e)) return; const r = e.getBoundingClientRect();
    if (r.right > W + 1.5 || r.left < -1.5) bad.push('outside sideways: ' + (e.className || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  document.querySelectorAll('#tableV button, .overlay.on button, .controls .btn').forEach(b => {
    if (!vis(b) || !b.textContent.trim() || b.closest('.o-pile') || b.closest('.gcard') || b.closest('.ls-item')) return;
    const lab = b.closest('.controls') ? b.querySelector('span') || b : b;   // the phone menu: icon above the label by design
    if (lines(lab) > 1) bad.push('button wraps: ' + b.textContent.trim().slice(0, 30));
    if (b.scrollWidth > b.clientWidth + 2) bad.push('button cut: ' + b.textContent.trim().slice(0, 30));
  });
  document.querySelectorAll('#tableV *, .overlay.on .modal *, .side *').forEach(e => {
    if (!vis(e) || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 11) bad.push('small text ' + fs + 'px: ' + e.textContent.trim().slice(0, 20));
  });
  document.querySelectorAll('.overlay.on .modal').forEach(m => { const r = m.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push('dialog leaves the window'); });
  document.querySelectorAll('#tableV .v-who, #tableV .o-by, #tableV .o-name, #tableV .o-val, .o-flow li').forEach(e => { if (vis(e) && e.scrollWidth > e.clientWidth + 2) bad.push('row overflows: ' + e.textContent.trim().slice(0, 24)); });
  document.querySelectorAll('#tableV .o-pile').forEach(e => { if (vis(e) && (e.scrollWidth > e.clientWidth + 2)) bad.push('pile overflows: ' + e.textContent.trim().slice(0, 24)); });
  // PC: the variant table must fit the screen (no page scroll), cards must not overlap each other between rows
  if (document.documentElement.classList.contains('hb-on')) { const tb = document.querySelector('#tableV'); if (tb && tb.scrollHeight > tb.clientHeight + 2) bad.push('table content cut (height) ' + tb.scrollHeight + '>' + tb.clientHeight); }
  const field = document.querySelector('#tableV .field'), me = document.querySelector('#tableV .row.me');
  if (field && me && field.children.length) { const a = field.getBoundingClientRect(), b = me.getBoundingClientRect(); if (a.bottom > b.top + 2) bad.push('field overlaps my row'); }
  return [...new Set(bad)];
};
async function play(p, steps) {
  for (let i = 0; i < steps; i++) {
    const did = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      if (q('#resOverlay.on') || q('#sageOverlay.on')) return 'dialog';
      const c = q('#tableV .my-hand .hf.can') || q('#tableV .field .hf.pickable') || q('#tableV .o-pile.pick') || q('#tableV [data-o=draw]');
      if (c) { c.click(); return 'ok'; } return 'wait';
    });
    if (did === 'dialog') break;
    await p.waitForTimeout(did === 'wait' ? 700 : 450);
  }
}
(async () => {
  const b = await chromium.launch();
  const jobs = [];
  for (const g of ['hachi', 'hana', 'oicho']) {
    // sizes: every size with the default skin; skins: the other 3 skins at PC 1366×768 and phone 360×740 (the layout does not depend on the skin)
    if (MODE !== 'langs') { for (const [w, h] of PC.concat(PH)) jobs.push({ g, w, h, lang: 'ja', table: 'indigo', back: 'black' });
      for (const [w, h] of [[1366, 768], [360, 740]]) for (const [table, back] of SKINS.slice(1)) jobs.push({ g, w, h, lang: 'ja', table, back }); }
    if (MODE !== 'skins') for (const L of LANGS) for (const [w, h] of [[1366, 768], [360, 740]]) jobs.push({ g, w, h, lang: L, table: 'indigo', back: 'black' });
  }
  let total = 0; const rows = [];
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  const todo = jobs.filter(J => !only || only.test(`${J.g}-${J.w}x${J.h}-${J.lang}-${J.table}-${J.back}`));
  const N = +process.env.PAR || 2;
  let next = 0;
  await Promise.all(Array.from({ length: N }, async () => { while (next < todo.length) { const J = todo[next++]; await one(J); } }));
  console.log(`\n${todo.length} pages, ${total} problems`);
  await b.close();
  async function one(J) {
    const mob = J.w < 1040 || J.h > J.w * 1.34;
    const ctx = await b.newContext({ viewport: { width: J.w, height: J.h }, hasTouch: mob, isMobile: mob });
    await ctx.addInitScript(J2 => { if (sessionStorage.getItem('lv')) return; sessionStorage.setItem('lv', 1); localStorage.setItem('aicoding-hanafuda-tut', 'seen'); localStorage.setItem('aicoding-hanafuda-rules-seen', '1'); localStorage.setItem('aicoding-lang', J2.lang);
      localStorage.setItem('aicoding-hanafuda', JSON.stringify({ set: { game: J2.g, table: J2.table, back: J2.back, coach: 1, sound: false, vlv: { hachi: 1, hana: 1, oicho: 1 } } })); }, J);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    for (let k = 0; k < 3; k++) { try { await p.goto(BASE + '?lang=' + J.lang, { waitUntil: 'domcontentloaded', timeout: 20000 }); break; } catch (e) { if (k === 2) throw e; } }
    await p.waitForTimeout(2200);
    await play(p, 8);
    const tag = `${J.g}-${J.w}x${J.h}-${J.lang}-${J.table}-${J.back}`;
    const bad = (await p.evaluate(CHECK)).map(x => 'table: ' + x);
    await p.screenshot({ path: path.join(OUT, tag + '.png') });
    // the new-game dialog: game tab and rule tab
    await p.evaluate(() => document.querySelector('#btnNew').click()); await p.waitForTimeout(300);
    bad.push(...(await p.evaluate(CHECK)).map(x => 'new/game: ' + x));
    if (J.lang === 'ja' || J.w < 400) await p.screenshot({ path: path.join(OUT, tag + '-new.png') });
    await p.evaluate(() => { const t = document.querySelector('#ngTabs [data-tab=rule]'); t && t.click(); }); await p.waitForTimeout(200);
    bad.push(...(await p.evaluate(CHECK)).map(x => 'new/rule: ' + x));
    await p.evaluate(() => document.querySelector('#btnNewClose').click());
    // play on to a result
    await play(p, +process.env.LATER || 14);
    await p.waitForTimeout(900);
    bad.push(...(await p.evaluate(CHECK)).map(x => 'later: ' + x));
    await p.screenshot({ path: path.join(OUT, tag + '-later.png') });
    errs.forEach(e => bad.push('page error: ' + e));
    total += bad.length; rows.push(`${tag}: ${bad.length ? bad.join(' | ') : 'ok'}`);
    console.log(rows[rows.length - 1]);
    await ctx.close();
  }
})();
