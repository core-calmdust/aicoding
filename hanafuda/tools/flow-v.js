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
  // every "back" / close: lesson → 一覧へ戻る, quit; rules 次へ → 前へ, 閉じる; result / new-game 閉じる; the home link
  await p.click('[data-vit="h1"]'); await p.waitForTimeout(300); await p.click('[data-vlist]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('.ls-item[data-vit]').length === 4), 'lesson: 一覧へ戻る works');
  await p.click('[data-vit="h2"]'); await p.waitForTimeout(300); await p.click('#lessonModal .ls-quit'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('#lessonOverlay').classList.contains('on')), 'lesson: やめる closes');
  await p.click('#btnRules'); await p.waitForTimeout(500); await p.click('#hfRtPick [data-c="hana"]'); await p.waitForTimeout(500);
  const pg = () => p.evaluate(() => [...document.querySelectorAll('.rt-course:not([hidden]) .rt-steps button')].findIndex(b => b.classList.contains('on') || b.getAttribute('aria-current')));
  const nextB = () => p.evaluate(() => { const b = [...document.querySelectorAll('.rt-course:not([hidden]) button')].find(x => x.offsetParent && x.dataset.a === 'next' || x.offsetParent && /^(次へ)$/.test(x.textContent.trim())); b && b.click(); return !!b; });
  const prevB = () => p.evaluate(() => { const b = [...document.querySelectorAll('.rt-course:not([hidden]) button')].find(x => x.offsetParent && /^(前へ)$/.test(x.textContent.trim())); b && b.click(); return !!b; });
  const t0 = await p.evaluate(() => document.querySelector('.rt-course:not([hidden]) .rt-main').textContent.slice(0, 40));
  ok(await nextB(), 'rules: 次へ exists'); await p.waitForTimeout(600);
  const t1 = await p.evaluate(() => document.querySelector('.rt-course:not([hidden]) .rt-main').textContent.slice(0, 40)); ok(t1 !== t0, 'rules: 次へ changes the page');
  ok(await prevB(), 'rules: 前へ exists'); await p.waitForTimeout(600);
  const t2 = await p.evaluate(() => document.querySelector('.rt-course:not([hidden]) .rt-main').textContent.slice(0, 40)); ok(t2 === t0, 'rules: 前へ goes back');
  await p.evaluate(() => { const b = [...document.querySelectorAll('.rt-course:not([hidden]) button')].find(x => x.offsetParent && /^(閉じる)$/.test(x.textContent.trim())); b && b.click(); }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !document.querySelector('#rulesOverlay').classList.contains('on')), 'rules: 閉じる closes');
  await p.click('#btnNew'); await p.waitForTimeout(300); await p.click('#btnNewClose'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.querySelector('#newOverlay').classList.contains('on')), 'new game: 閉じる closes');
  ok(await p.evaluate(() => /\.\.\/?$/.test(document.querySelector('a.home').getAttribute('href'))), 'home link goes to the top page');
  // 続きから: a こいこい match left behind is offered again after another rule
  await p.click('#btnNew'); await p.waitForTimeout(300); await p.click('.gcard[data-game="oicho"]'); await p.click('#btnStart'); await p.waitForTimeout(1200);
  await p.click('#btnNew'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !!document.querySelector('[data-resume="koikoi"]')), 'こいこい card offers 続きから');
  const logK = await p.evaluate(() => JSON.parse(localStorage.getItem('aicoding-hanafuda')).m.s.log.length);
  await p.click('[data-resume="koikoi"]'); await p.waitForTimeout(800);
  ok(await p.evaluate(n => !document.querySelector('#table').hidden && JSON.parse(localStorage.getItem('aicoding-hanafuda')).m.s.log.length >= n, logK), '続きから: the same こいこい match');
  errs.forEach(e => ok(false, 'page error: ' + e));
  console.log(fail ? fail + ' FAILED' : 'all flow checks ok');
  await b.close(); process.exit(fail ? 1 : 0);
})();
