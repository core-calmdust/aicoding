// node hanafuda/tools/flow-v.js [baseURL] : switching rules does not break こいこい (play, save, reload, rated, rules, lessons)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = process.argv[2] || 'http://localhost:8807/hanafuda/';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { localStorage.setItem('aicoding-hanafuda-tut', 'seen'); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '?lang=ja', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  const st = () => p.evaluate(() => ({ k: !document.querySelector('#table').hidden, v: !document.querySelector('#tableV').hidden, sub: document.querySelector('#brandSub').textContent, game: JSON.parse(localStorage.getItem('aicoding-hanafuda')).set.game }));
  let s = await st(); ok(s.k && !s.v && s.sub === 'こいこい', 'first visit: こいこい table');
  // play one こいこい card
  await p.waitForSelector('#myHand .hf.can', { timeout: 20000 }); await p.click('#myHand .hf.can'); await p.waitForTimeout(800);
  const mlog = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-hanafuda')).m.s.log.length); ok(mlog >= 1, 'こいこい: a card was played');
  // switch to 八八
  const pick = async g => { await p.click('#btnNew'); await p.waitForTimeout(300); await p.click(`.gcard[data-game="${g}"]`); await p.waitForTimeout(200); await p.click('#btnStart'); await p.waitForTimeout(1500); };
  await pick('hachi'); s = await st(); ok(!s.k && s.v && s.sub === '八八' && s.game === 'hachi', '八八: its own table');
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-hanafuda')).m.s.log.length); ok(kept === mlog || kept >= mlog, 'こいこい save kept while 八八 is played');
  await p.waitForSelector('#tableV .my-hand .hf.can', { timeout: 30000 }); await p.click('#btnHint'); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => document.querySelector('#toast').classList.contains('on') || !!document.querySelector('#tableV .hf.hint')), '八八: hint');
  await p.click('#tableV .my-hand .hf.can'); await p.waitForTimeout(600);
  // resign
  await p.click('#btnResign'); await p.waitForTimeout(400);
  await p.evaluate(() => { const y = [...document.querySelectorAll('button')].find(x => /はい/.test(x.textContent) && x.offsetParent); y && y.click(); }); await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.querySelector('#resOverlay').classList.contains('on') && /対局終了/.test(document.querySelector('#resBody').textContent)), '八八: resign ends the match');
  await p.click('#resClose');
  // おいちょかぶ and 花合わせ start
  await pick('oicho'); s = await st(); ok(s.v && s.sub === 'おいちょかぶ', 'おいちょかぶ: table'); ok(await p.evaluate(() => !!document.querySelector('#tableV .o-piles')), 'おいちょかぶ: piles');
  await pick('hana'); s = await st(); ok(s.v && s.sub === '花合わせ', '花合わせ: table');
  // reload keeps 花合わせ
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500); s = await st(); ok(s.v && s.game === 'hana', 'reload: 花合わせ resumes');
  // back to こいこい: a new こいこい match on the こいこい table
  await pick('koikoi'); s = await st(); ok(s.k && !s.v && s.sub === 'こいこい' && s.game === 'koikoi', 'back to こいこい');
  await p.waitForSelector('#myHand .hf.can', { timeout: 20000 }); await p.click('#myHand .hf.can'); await p.waitForTimeout(500); ok(true, 'こいこい: playable again');
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500); s = await st(); ok(s.k && s.game === 'koikoi', 'reload: こいこい resumes');
  // rated: only こいこい
  await p.click('#btnNew'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.ng-mode [data-v=\'"rated"\']').click()); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('.gcard[data-game]').length === 1 && !!document.querySelector('.gcard[data-game="koikoi"]')), 'rated: こいこい only');
  await p.evaluate(() => document.querySelector('.ng-mode [data-v=\'"ai"\']').click()); await p.click('#btnNewClose');
  // rules: 4 courses, こいこい 7 pages
  await p.click('#btnRules'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.querySelectorAll('#hfRtPick button').length === 4 && document.querySelectorAll('.rt-course:not([hidden]) .rt-steps button').length >= 7), 'rules: 4 courses, こいこい shown');
  await p.click('#hfRtPick [data-c="oicho"]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelector('.rt-course:not([hidden])').dataset.c === 'oicho'), 'rules: switch to おいちょかぶ');
  await p.keyboard.press('Escape');
  // lessons: rule row; こいこい list then 八八
  await p.click('#btnLesson'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelectorAll('[data-lrule]').length === 4 && document.querySelectorAll('.ls-item[data-it]').length === 4), 'lessons: rule row + こいこい list');
  await p.click('[data-lrule="hachi"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('.ls-item[data-vit]').length === 4), 'lessons: 八八 list');
  errs.forEach(e => ok(false, 'page error: ' + e));
  console.log(fail ? fail + ' FAILED' : 'all flow checks ok');
  await b.close(); process.exit(fail ? 1 : 0);
})();
