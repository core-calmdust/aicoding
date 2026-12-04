// チャトラジ 3D卓のボタンのタップ試験（iPhone 相当 390×844・DPR 3・タッチ）: node chaturaji/tools/buttons3d.js [ピクセル比]
// 大百科（/atlas/#games/chaturaji）で卓を始め、あなた（赤）の番に
//   ①サイコロ横の「振る」を指でタップ → 目が出る ②「番を終える」をタップ → 次の席へ
//   ③駒を選んで Esc → 選択が外れるだけで卓は残る ④歩兵が端に着く局面（成りは自由）で駒→行き先をタップ → 成りの札が出て、札のタップで成る
//   ⑤対局中の Esc 1回では卓は閉じない
// を確かめる。ボタンは実際の画面座標（elementFromPoint がそのボタンであること＝ほかの層に隠れていないこと）でタップする。
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const HOST = process.env.CHT_HOST || 'http://localhost:8804', DPR = +(process.argv[2] || 3);
(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => r.request().url().startsWith(HOST) ? r.continue() : r.abort());
  const page = await ctx.newPage(), errs = [], bad = [], ok = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(`try{localStorage.setItem('aicoding-lang','ja');localStorage.setItem('atlas-profile-asked','portal');localStorage.setItem('atlas-npc','0');}catch(e){}`);
  await page.goto(HOST + '/atlas/#games/chaturaji', { waitUntil: 'domcontentloaded', timeout: 900000 });
  const until = async (f, ms, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await page.evaluate(f, arg)) return true; } catch (e) {} await page.waitForTimeout(1000); } return false; };
  await until(() => document.getElementById('bvStart') || document.getElementById('bvFull'), 600000);
  await page.waitForTimeout(4000);
  await page.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/受け取る|閉じる|OK/.test(b.textContent) && b.offsetParent && b.closest('[class*=pop],[class*=sheet],[class*=modal],[role=dialog]')) b.click(); }));
  await page.evaluate(() => (document.getElementById('bvStart') || document.getElementById('bvFull')).click());
  const S = () => page.evaluate(() => { const a = window.__chaturajiTable; if (!a) return null; const s = a._debug.st(); return s && { turn: s.turn, ph: s.ph, nt: s.nt, dice: s.dice }; });
  // tap a DOM button at its centre — only if the button itself is the topmost element there
  const tapBtn = async sel => { const r = await page.evaluate(sel => { const b = document.querySelector(sel); if (!b) return null; const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y); return { x, y, hit: !!top && (top === b || b.contains(top)), over: top ? (top.id || top.className || top.tagName) + '' : '' }; }, sel); if (!r) return { found: false }; if (r.hit) await page.touchscreen.tap(r.x, r.y); return Object.assign({ found: true }, r); };
  // ① roll
  if (!(await until(() => { const a = window.__chaturajiTable; if (!a) return false; const s = a._debug.st(); return s && s.turn === 3 && s.ph === 'roll' && document.querySelector('.chdock button'); }, 900000))) bad.push('あなたの番（振る）まで来ない');
  else {
    const r = await tapBtn('.chdock button.roll');
    if (!r.found) bad.push('「振る」が見つからない'); else if (!r.hit) bad.push('「振る」がほかの層に隠れている: ' + r.over); else {
      const done = await until(() => { const s = window.__chaturajiTable._debug.st(); return s.ph === 'move' || s.turn !== 3; }, 60000);
      (done ? ok : bad).push('振る' + (done ? '：目が出た ' + JSON.stringify((await S()).dice) : '：反応なし'));
    }
    // ② end the turn
    if ((await S()).turn === 3 && (await S()).ph === 'move') {
      await until(() => document.querySelector('.chdock button.end'), 20000);
      const r2 = await tapBtn('.chdock button.end');
      if (!r2.found) bad.push('「番を終える」が見つからない'); else if (!r2.hit) bad.push('「番を終える」がほかの層に隠れている: ' + r2.over);
      else { const d2 = await until(() => window.__chaturajiTable._debug.st().turn !== 3, 30000); (d2 ? ok : bad).push('番を終える' + (d2 ? '' : '：反応なし')); }
    }
  }
  // ③④ a set position: red (seat 3, moving left) pawn on b4 → a4 promotes; free promotion = three kinds to choose
  const E = 'window.ChaturajiEngine';
  await page.evaluate(() => { const E = window.ChaturajiEngine, s = E.newGame('biruni', { promo: 'free' }, 3); s.b.fill(0); const P = (c, r, k, t) => s.b[r * 8 + c] = E.PC(k, t);
    P(1, 3, 3, E.PA); P(7, 3, 3, E.K); P(3, 0, 0, E.K); P(0, 4, 1, E.K); P(4, 7, 2, E.K); P(5, 5, 3, E.HO); s.turn = 3; s.ph = 'move'; s.dice = [5, 3]; s.used = [0, 0];
    window.__chaturajiTable._debug.pos(E.toJSON(s)); });
  await page.waitForTimeout(3000);
  const tapSq = async i => { const p = await page.evaluate(i => window.__chaturajiTable._debug.at(i), i); if (p) await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(1200); };
  await tapSq(5 * 8 + 5);   // the horse: picked
  await page.keyboard.press('Escape'); await page.waitForTimeout(1200);
  const alive = await page.evaluate(() => !!window.__chaturajiTable && document.getElementById('bv') && document.getElementById('bv').classList.contains('playing'));
  (alive ? ok : bad).push('駒を選んで Esc' + (alive ? '：選択だけ外れ、卓は残る' : '：卓が閉じた'));
  await tapSq(3 * 8 + 1); await tapSq(3 * 8 + 0);
  const promo = await until(() => document.querySelector('.chpromo button'), 10000);
  if (!promo) bad.push('成りの札が出ない'); else {
    const r3 = await tapBtn('.chpromo button');
    if (!r3.hit) bad.push('成りの札がほかの層に隠れている: ' + r3.over); else { await page.waitForTimeout(2500); const t = await page.evaluate(() => { const E = window.ChaturajiEngine, s = window.__chaturajiTable._debug.st(); return E.typeOf(s.b[3 * 8 + 0]); }); (t && t !== 5 ? ok : bad).push('成りの札をタップ：' + (t && t !== 5 ? '成った（種類 ' + t + '）' : '成らない')); }
  }
  // ⑤ one Esc in a game under way keeps the table
  await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
  const still = await page.evaluate(() => document.getElementById('bv').classList.contains('playing'));
  (still ? ok : bad).push('対局中の Esc 1回' + (still ? '：卓は閉じない（2回目で閉じる）' : '：卓が閉じた'));
  errs.forEach(e => bad.push('エラー: ' + e.slice(0, 120)));
  await page.screenshot({ path: '/tmp/chbtn3d.png' });
  console.log(JSON.stringify({ ok, problems: bad }, null, 1)); await browser.close(); process.exit(bad.length ? 1 : 0);
})();
