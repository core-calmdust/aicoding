// チャトラジ 3D「ひとりで2軍」（ルール5）を実タップで1局最後まで: node chaturaji/tools/duo3d.js [幅] [高さ]
// 大百科カード → あそぶ → ルールのプルダウンで「ひとりで2軍」→ ちゃぶ台で遊ぶ。赤・緑の番は、振る（ボタンを指でタップ）→ 駒 → 行き先を
// 画面座標でタップ（取れる駒の高いものを優先）。確かめること：赤と緑の両方を自分で動かせる・番の軍が手前に来る（盤が回る）・
// 味方を取る手が出ない・ヘッダーはチームの合計点・最後に結果のカードが出る。
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const HOST = process.env.CHT_HOST || 'http://localhost:8804', W = +(process.argv[2] || 390), H = +(process.argv[3] || 844), SHOT = process.env.SHOT || '/tmp/chduo';
(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => r.request().url().startsWith(HOST) ? r.continue() : r.abort());
  const page = await ctx.newPage(), errs = [], bad = [], ok = [];
  page.setDefaultTimeout(240000);
  page.on('pageerror', e => errs.push(e.message)); page.on('crash', () => console.log('PAGE CRASH'));
  await page.addInitScript(`try{localStorage.setItem('aicoding-lang','ja');localStorage.setItem('atlas-profile-asked','portal');localStorage.setItem('atlas-npc','0');}catch(e){}`);
  await page.goto(HOST + '/atlas/#games/chaturaji', { waitUntil: 'domcontentloaded', timeout: 900000 });
  const until = async (f, ms, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await page.evaluate(f, arg); if (v) return v; } catch (e) {} await page.waitForTimeout(800); } return false; };
  const tapAt = async (x, y) => { await page.touchscreen.tap(x, y); };
  // tap the visible element (its centre, only when it is the topmost element there)
  const tapEl = async (sel, txt) => { const r = await page.evaluate(([sel, txt]) => { const el = [...document.querySelectorAll(sel)].find(b => b.offsetParent && (!txt || b.textContent.includes(txt)) && b.getBoundingClientRect().width > 0); if (!el) return null; const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y); return { x, y, hit: !!top && (top === el || el.contains(top)) }; }, [sel, txt || '']); if (r && r.hit) await tapAt(r.x, r.y); return r; };
  await until(() => document.getElementById('bvStart') || document.getElementById('bvFull'), 600000); await page.waitForTimeout(5000);
  await page.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/受け取る|閉じる|OK/.test(b.textContent) && b.offsetParent && b.closest('[class*=pop],[class*=sheet],[class*=modal],[role=dialog]')) b.click(); }));
  await page.waitForTimeout(1500);
  // the play sheet (phones): あそぶ
  const vis = () => page.evaluate(() => { const s = document.getElementById('bvSize'), b = s && s.nextElementSibling; if (!b || !b.offsetParent) return false; const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; if (y < 0 || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (top === b || b.contains(top)); });
  const pick = await vis();
  if (!pick) { const r = await tapEl('button', 'あそぶ'); if (!r || !r.hit) bad.push('「あそぶ」が押せない'); await until(vis, 20000); await page.waitForTimeout(1200); }
  const rp = await page.evaluate(() => { const s = document.getElementById('bvSize'), b = s && s.nextElementSibling; if (!b || !b.offsetParent) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, n: s.options.length, txt: [...s.options].map(o => o.textContent).join('|') }; });
  if (!rp) bad.push('ルールのプルダウンが見えない'); else {
    ok.push('ルールの選択肢: ' + rp.txt); await tapAt(rp.x, rp.y); await page.waitForTimeout(1500);
    await page.screenshot({ path: SHOT + '-rules.png', timeout: 240000 });
    await page.evaluate(() => { const b = document.querySelector('.lvsheet [data-v="5"], .lvdrop [data-v="5"]'); if (b) b.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(800);   // (a short screen: the list scrolls, as a finger would)
    const r = await tapEl('.lvsheet [data-v="5"], .lvdrop [data-v="5"]'); if (!r || !r.hit) bad.push('「ひとりで2軍」が押せない'); await page.waitForTimeout(1500);
  }
  const sel5 = await page.evaluate(() => document.getElementById('bvSize').value); (sel5 === '5' ? ok : bad).push('ルール選択: ' + sel5);
  await page.screenshot({ path: SHOT + '-sheet.png', timeout: 240000 });
  const startR = await tapEl('button', 'ちゃぶ台で遊ぶ'); if (!startR || !startR.hit) { bad.push('ちゃぶ台で遊ぶ が押せない'); console.log(JSON.stringify(bad)); await browser.close(); process.exit(1); }
  if (!(await until(() => window.__chaturajiTable && window.__chaturajiTable._debug.st(), 600000))) bad.push('卓が始まらない');
  const D = () => page.evaluate(() => { const a = window.__chaturajiTable, s = a._debug.st(); return { turn: s.turn, ph: s.ph, done: !!s.done, duo: a._debug.duo(), busy: a._debug.busy() }; });
  const d0 = await D(); (d0.duo.duo && d0.duo.mine.join() === '1,3' ? ok : bad).push('ひとりで2軍：自分の軍 ' + JSON.stringify(d0.duo.mine));
  const moved = { 1: 0, 3: 0 }, faced = new Set(); let shots = 0, friendCap = 0, hudBad = 0, loops = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 2400000 && loops++ < 3000) {
    const s = await D(); if (s.done) break;
    if (!s.duo.mine.includes(s.turn) || s.busy.busy || s.busy.over) { await page.waitForTimeout(700); continue; }
    if (s.ph === 'roll') {
      const b = await until(() => document.querySelector('.cjdock button.roll'), 15000); if (!b) continue;
      const s2 = await D(); if (s2.duo.facing === s2.turn) faced.add(s2.turn); else bad.push('番の軍が手前にない: ' + s2.turn + '（手前 ' + s2.duo.facing + '）');
      const r = await tapEl('.cjdock button.roll'); if (!r || !r.hit) { bad.push('「振る」が隠れている'); break; }
      await until(k => { const x = window.__chaturajiTable._debug.st(); return x.ph !== 'roll' || x.turn !== k || x.done; }, 30000, s.turn); await page.waitForTimeout(600); continue;
    }
    // a move: the most valuable capture, else a random move
    const m = await page.evaluate(() => { const E = window.ChaturajiEngine, s = window.__chaturajiTable._debug.st(), ms = E.moves(s); if (!ms.length) return null;
      const fr = ms.filter(m => s.b[m.t] && E.friend(s, E.seatOf(s.b[m.t]), s.turn)).length;
      ms.sort((a, b) => (s.b[b.t] ? E.VAL[E.typeOf(s.b[b.t])] : 0) - (s.b[a.t] ? E.VAL[E.typeOf(s.b[a.t])] : 0) || Math.random() - .5); return { f: ms[0].f, t: ms[0].t, fr, k: s.turn }; });
    if (!m) { await tapEl('.cjdock button.end'); await page.waitForTimeout(1500); continue; }
    friendCap += m.fr;
    const hud = await page.evaluate(() => { const a = window.__chaturajiTable._debug.st(), tp = [...document.querySelectorAll('.cjteam')]; if (tp.length !== 2) return 'チームのピルがない'; const sum = x => [0, 1, 2, 3].filter(k => (k & 1) === x).reduce((q, k) => q + a.pts[k], 0); const shown = tp.map(e => +e.querySelector('b').textContent); return shown[0] === sum(1) && shown[1] === sum(0) ? '' : 'チーム点がずれる ' + shown + ' / ' + a.pts; });
    if (hud) hudBad++;
    const pf = await page.evaluate(i => window.__chaturajiTable._debug.at(i), m.f); await tapAt(pf.x, pf.y); await page.waitForTimeout(700);
    const pt = await page.evaluate(i => window.__chaturajiTable._debug.at(i), m.t); await tapAt(pt.x, pt.y);
    if (shots < 2 && m.k === 1) { shots++; await page.waitForTimeout(400); await page.screenshot({ path: SHOT + '-green' + shots + '.png', timeout: 240000 }); }
    const went = await until(([f, k]) => { const s = window.__chaturajiTable._debug.st(); return !s.b[f] || s.turn !== k || s.done; }, 20000, [m.f, m.k]);
    if (went) moved[m.k]++; else { await page.mouse.click(5, H / 2); await page.waitForTimeout(500); }
    await page.waitForTimeout(500);
  }
  const fin = await D();
  (fin.done ? ok : bad).push('1局の終わりまで: ' + (fin.done ? '終局' : '終わらない') + '（' + Math.round((Date.now() - t0) / 1000) + '秒）');
  (moved[1] && moved[3] ? ok : bad).push('赤 ' + moved[3] + '手・緑 ' + moved[1] + '手を指で動かした');
  (faced.has(1) && faced.has(3) ? ok : bad).push('番の軍が手前に来た: ' + [...faced]);
  (friendCap ? bad : ok).push('味方を取る手: ' + friendCap);
  (hudBad ? bad : ok).push('ヘッダーのチーム合計点のずれ: ' + hudBad);
  const end = await until(() => { const e = document.getElementById('endc'); return e && e.classList.contains('on') && e.innerText.slice(0, 200); }, 60000);
  (end ? ok : bad).push('結果のカード: ' + (end || '出ない').replace(/\s+/g, ' '));
  await page.waitForTimeout(800); await page.screenshot({ path: SHOT + '-end.png', timeout: 240000 });
  errs.forEach(e => bad.push('エラー: ' + e.slice(0, 160)));
  console.log(JSON.stringify({ size: W + '×' + H, ok, problems: bad }, null, 1)); await browser.close(); process.exit(bad.length ? 1 : 0);
})();
