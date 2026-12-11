/* 共通キャラ図鑑（shared/chars）のテスト：旧キャラの払い戻し・二重払い戻しの防止（再読み込み・同期・大百科アカウントの統合）・
   台帳（さんすうクロス → まいにち数独）・ランキングの番号。 node tools/shared-chars-test.js [--shots DIR] */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) fails++; };

(async () => {
  /* ---------- node: the pure parts ---------- */
  global.window = global; global.document = { currentScript: null }; global.localStorage = (() => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m }; })();
  window.SharedCharsRoster = require(path.join(ROOT, 'shared/chars/roster.js')); require(path.join(ROOT, 'shared/chars/chars.js'));
  const SC = window.SharedChars;
  console.log('node:');
  const icons = { 0: 1, 260: 3, 410: 1, 480: 1, 497: 1, 505: 1 };
  const exp = 1000 + 1200 + 2000 + 4000 + 8000 + 2000;
  ok(SC.oldRefund(icons).coins === exp, 'oldRefund = ' + exp + ' (copies do not count)');
  const D = { pts: 500, icons: Object.assign({}, icons), prof: { name: 'a', icon: 480 } };
  const m1 = SC.migrate(D); ok(m1 && D.pts === 500 + exp && !Object.keys(D.icons).length && D.ch[SC.GIFT] === 1 && D.prof.ch === SC.GIFT, 'migrate pays once, gives the gift and sets it as the icon');
  ok(SC.migrate(D) === null && D.pts === 500 + exp, 'migrate again: nothing');
  D.icons = Object.assign({}, icons); ok(SC.migrate(D) === null && D.pts === 500 + exp && !Object.keys(D.icons).length, 'old characters brought back by a merge: dropped, no coins');
  const N = { pts: 0, prof: {} }; ok(SC.migrate(N) === null && N.mig2 && N.mig2.seen === 1 && N.prof.ch === -1, 'a new player: no notice, no icon');
  // numbers for the rankings
  let uniq = true; const seen = new Set(); for (let i = 0; i < SC.COUNT; i++) { const n = SC.num(i); if (n < 0 || n >= 1000 || seen.has(n) || SC.fromNum(n) !== i) uniq = false; seen.add(n); }
  ok(uniq, 'num() is 0–999, unique, and fromNum(num(i)) = i for all ' + SC.COUNT);
  ok([0, 123, 499, 536, 999].every(n => SC.ok(SC.fromNum(n))), 'old numbers still draw some character');
  ok(SC.fromNum(600 + 5) === 5, 'さんすうクロス rows (600 + index) keep their character');
  // ledger + view
  localStorage.setItem(SC.SAVE, JSON.stringify({ pts: 100, icons: { 3: 1 }, prof: { name: 'b', icon: 3 } }));
  localStorage.setItem(SC.LEDGER, JSON.stringify({ earn: 50, spend: 20, refund: 5, ch: { zerolin: 1 }, chMax: { hoshino: 2 }, icon2: 'hoshino' }));
  const V = SC.view(); ok(V.pts === 100 + 1000 + 35 && V.ch[SC.index('zerolin')] === 1 && V.ch[SC.index('hoshino')] === 2 && V.icon === SC.index('hoshino'), 'view = unmigrated save as if paid + ledger');
  ok(JSON.parse(localStorage.getItem(SC.SAVE)).icons[3] === 1, 'view never writes the sudoku save');

  /* ---------- browser ---------- */
  console.log('browser:');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ja-JP' });
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host !== 'local.test') return route.abort();
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
  });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const set = async (kv) => { await page.goto('http://local.test/__blank'); return page.evaluate(kv => { localStorage.clear(); for (const k in kv) localStorage.setItem(k, typeof kv[k] === 'string' ? kv[k] : JSON.stringify(kv[k])); }, kv); };
  const get = k => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const open = async (u) => { await page.goto('http://local.test/' + u); await page.waitForTimeout(1600); };

  // A. an old まいにち数独 player
  await open('puzzle/sudoku/?debug');
  const oldSave = { pts: 1000, ptsAll: 5000, icons: Object.assign({}, icons), prof: { name: 'テスト', icon: 480 }, set: {}, daily: {}, col: {}, sp: {}, login: { last: new Date().toLocaleDateString('sv'), n: 1 } };   // today's stamp already taken (gacha-econ), so only the refund moves the coins
  await set({ 'mainichi-sudoku-v1': oldSave });
  await open('puzzle/sudoku/?debug');
  let S = await get('mainichi-sudoku-v1');
  ok(S.pts === 1000 + exp && S.mig2 && S.mig2.coins === exp && !Object.keys(S.icons).length, 'sudoku: paid ' + exp + ' once ' + JSON.stringify([S.pts, S.mig2, errs]));
  ok(S.prof.ch === SC.GIFT && S.ch[SC.GIFT] === 1, 'sudoku: the gift is the new icon');
  ok(await page.evaluate(() => document.querySelector('#mMig.on') != null), 'sudoku: the renewal notice is shown');
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'mig-sudoku-pc.png') }); }
  await page.click('#migGet'); await page.waitForTimeout(400);
  S = await get('mainichi-sudoku-v1'); ok(S.mig2.seen === 1 && S.pts === 1000 + exp, 'sudoku: 受け取る only marks it seen');
  await open('puzzle/sudoku/?debug'); S = await get('mainichi-sudoku-v1');
  ok(S.pts === 1000 + exp && !(await page.evaluate(() => document.querySelector('#mMig.on') != null)), 'sudoku: reload — no second payment, no second notice');
  // B. the atlas account merge (deep union, numbers max) brings the old characters back
  const merged = Object.assign({}, S, { icons: Object.assign({}, icons), pts: Math.max(S.pts, 1000) });
  await set({ 'mainichi-sudoku-v1': merged }); await open('puzzle/sudoku/?debug'); S = await get('mainichi-sudoku-v1');
  ok(S.pts === 1000 + exp && !Object.keys(S.icons).length, 'account merge with old characters: dropped, not paid again');
  // C. sudoku's own cloud sync (mergeDB): newer cloud that was never migrated + local migrated
  const r = await page.evaluate(([old, exp]) => {
    const C = window.__sudokuCore, loc = JSON.parse(localStorage.getItem('mainichi-sudoku-v1'));
    const cloudOld = Object.assign(JSON.parse(JSON.stringify(old)), { mt: (loc.mt || 0) + 1000, pts: 1500 });   // newer, not migrated, played on: 1500 coins
    const a = C.mergeDB(loc, cloudOld); const A = JSON.parse(JSON.stringify(a)); window.SharedChars.migrate(A);
    const cloudNew = Object.assign(JSON.parse(JSON.stringify(loc)), { mt: (loc.mt || 0) + 1000 });          // newer, migrated
    const b = C.mergeDB(Object.assign(JSON.parse(JSON.stringify(old)), { mt: 1 }), cloudNew); const B = JSON.parse(JSON.stringify(b)); const mb = window.SharedChars.migrate(B);
    return { a: A.pts, aIcons: Object.keys(A.icons).length, b: B.pts, mb, bIcons: Object.keys(B.icons).length };
  }, [oldSave, exp]);
  ok(r.a === 1500 + exp && r.aIcons === 0, 'sync: the newer unmigrated save is paid once after the merge (' + r.a + ')');
  ok(r.b === 1000 + exp && r.mb === null && r.bIcons === 0, 'sync: the newer migrated save wins; the old side is not paid again (' + r.b + ')');

  // D. さんすうクロス v10 player (own S.mxc) + an unmigrated sudoku save
  await set({ 'mainichi-sudoku-v1': oldSave, 'aicoding-mathcross': { name: 'テスト', mxc: { zerolin: 2, hoshino: 1 }, icon: 'm:hoshino', gift: 1, set: {} } });
  await open('puzzle/mathcross/');
  const L1 = await page.evaluate(() => window.SharedChars.ledger()), MX = await get('aicoding-mathcross');   // the ledger is append-only (one key per change): read the sum
  ok(L1 && L1.chMax && L1.chMax.zerolin === 2 && L1.icon2 === 'hoshino' && MX.mxcMoved === 1 && !MX.mxc, 'mathcross: v10 characters moved to the ledger once');
  const W1 = await page.evaluate(() => { const v = SharedChars.view(); return { pts: v.pts, n: Object.keys(v.ch).length, icon: v.icon }; });
  ok(W1.pts === 1000 + exp && W1.icon === SC.index('hoshino'), 'mathcross: wallet = sudoku as if paid (' + W1.pts + '), icon kept');
  ok(await page.evaluate(() => !!document.querySelector('.migbox')), 'mathcross: the renewal notice is shown');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'mig-mathcross-pc.png') });
  await open('puzzle/mathcross/'); ok(!(await page.evaluate(() => !!document.querySelector('.migbox'))), 'mathcross: notice only once');
  // a gacha pull in mathcross (coins through the ledger)
  const before = W1.pts;
  // fold into sudoku
  await open('puzzle/sudoku/?debug'); S = await get('mainichi-sudoku-v1');
  ok(S.pts === before && S.ch[SC.index('zerolin')] === 2 && S.ch[SC.index('hoshino')] === 1 && S.prof.ch === SC.index('hoshino') && !(await get('atlas-sudoku-ledger')), 'sudoku: takes the ledger (coins, characters, icon) — the same wallet');
  await open('puzzle/mathcross/'); const W2 = await page.evaluate(() => SharedChars.view().pts); ok(W2 === before, 'mathcross after the fold: same coins (' + W2 + ')');

  // E. ranking numbers drawn from old rows
  await open('puzzle/sudoku/?debug');
  const av = await page.evaluate(() => [0, 480, 536, 600, 650].map(n => window.__sudokuCore.rkAvatar(n, 30)).every(h => /<img class="sci/.test(h)));
  ok(av, 'ranking rows with old numbers draw a shared character');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();
  // F. nothing drawn over a face (eyes, mouth, cheeks): labels' letters, stitches, patterns, a second felt colour (tools/shared-chars/facecheck.js)
  const fc = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'shared-chars', 'facecheck.js')], { encoding: 'utf8' });
  ok(fc.status === 0, 'faces are clear of lines and letters: ' + ((fc.stdout || '').trim().split('\n').slice(-4).join(' / ')));
  console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
