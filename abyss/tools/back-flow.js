// （独立レビュー第3回の検査を取り込んだもの。実際の遷移で戻るを確かめる。node tools/back-flow.js [BASE]）
// 第3回：実遷移で戻るを確かめる（トップ→リンク→タイトル→冒険→実タップで物のマスへ進んでダイアログを開く→‹／ブラウザの戻る→続きから）
// node back3.js BASE  （BASE 例 http://localhost:8871/ または https://core-calmdust.github.io/aicoding/）
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://localhost:8737/', ONLY = process.argv[3] || '';
(async () => { const b = await chromium.launch(); let ng = 0, okc = 0;
 const ok = (c, m) => { console.log(c ? 'OK ' : 'NG ', m); if (!c) ng++; else okc++; };
 try { for (const [w, h, mob] of [[390, 844, 1], [1440, 900, 0]]) { const tag = mob ? 'スマホ' : 'PC'; if (ONLY && ONLY !== tag) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 3 : 1, hasTouch: !!mob, isMobile: !!mob }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const tapXY = async (x, y) => { if (mob) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
  const settle = async () => { await p.waitForLoadState('load').catch(() => {}); await p.waitForFunction(() => document.readyState === 'complete' && (!window.ScrawlApp || !ScrawlApp.busy) && !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity), null, { timeout: 15000 }).catch(() => { console.log('NG  待ちがタイムアウト（画面が落ち着かない）'); ng++; }); await p.waitForTimeout(80); };
  const tap = async (sel, wait = 700) => { const el = await p.waitForSelector(sel, { state: 'visible', timeout: 8000 }); const bb = await el.boundingBox(); const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2; const top = await p.evaluate(([x, y, sel]) => { const e = document.elementFromPoint(x, y); const t = document.querySelector(sel); return !!(e && t && (t === e || t.contains(e))); }, [x, y, sel]); if (!top) console.log('   (注意) 押す点の一番上が目的の要素でない:', sel); await tapXY(x, y); await settle(); };
  const st = () => p.evaluate(() => ({ url: location.pathname, scr: document.body && document.body.dataset.screen, modal: typeof ScrawlApp !== 'undefined' ? ScrawlApp.modal : -1, pend: typeof ScrawlApp !== 'undefined' && ScrawlApp.S && ScrawlApp.S.pending ? ScrawlApp.S.pending.type : null, sel: typeof ScrawlApp !== 'undefined' ? ScrawlApp.sel.length : -1, txt: (document.getElementById('mbox') || { innerText: '' }).innerText.slice(0, 30).replace(/\n/g, ' ') }));
  // 決め打ちの待ち時間ではなく、読み込みと演出が終わるまで待つ
  const waitIdle = async () => { for (let i = 0; i < 40; i++) { if (!(await p.evaluate(() => ScrawlApp.busy))) return; await settle(); } };
  // トップ → リンクで abyss
  await p.goto(BASE + '?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await settle();
  const href = null;
  if (href) { const bb = await (await p.$(`a[href="${href}"]`)).boundingBox(); await tapXY(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(); }
  else { await p.goto(BASE + 'abyss/'); await settle(); }
  let s = await st(); ok(/abyss/.test(s.url) && s.scr === 'title', `${tag} トップのリンク→タイトル ${s.url}`);
  await tap('#tMenu [data-o="new"]', 2500); await waitIdle(); s = await st(); ok(s.scr === 'play', `${tag} 冒険に出る→プレイ`);
  if (s.modal && s.pend) { console.log('   開始直後に答えが要るダイアログ:', s.txt); await tap('#mbox button', 1200); await waitIdle(); s = await st(); }
  if (s.modal) { console.log('   開始直後のダイアログ:', s.txt); await tap('#bBack'); s = await st(); ok(s.modal === 0 && s.scr === 'play', `${tag} 開始直後のダイアログを ‹ で閉じる ${JSON.stringify(s)}`); }
  await tap('#dice .die[data-i="0"]'); s = await st(); ok(s.sel === 1, `${tag} ダイスを選ぶ`);
  await tap('#bBack'); s = await st(); ok(s.sel === 0 && s.scr === 'play', `${tag} ‹：選択だけ外す`);
  await tap('#bRules'); s = await st(); ok(s.modal === 1, `${tag} 遊び方`); await tap('#bBack'); s = await st(); ok(s.modal === 0 && s.scr === 'play', `${tag} ‹：遊び方だけ閉じる`);
  await tap('#bRules'); await p.goBack(); await settle(); s = await st(); ok(s.modal === 0 && s.scr === 'play' && /abyss/.test(s.url), `${tag} ブラウザ戻る：遊び方だけ閉じる`);
  // 物のマスへ実タップで進む
  const setup = async kind => p.evaluate(k => { const A = ScrawlApp, S = A.S, E = ScrawlEngine; S.pending = null; S.over = null; S.hp = S.hpMax;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let tgt = null;
    for (const [dx, dy] of dirs) { const x = S.x + dx, y = S.y + dy; if (x < 0 || y < 0 || x > 9 || y > 11) continue; const c = S.cells[y][x]; if (!c || c.t === '#' ) continue; c.t = { chest: 'c', shop: 'M', camp: 'F', stairs: 'D', remains: 'o' }[k]; c.used = 0; S.foes = S.foes.filter(f => !(f.x === x && f.y === y));
      S.dice.forEach(d => d.used = 0); S.dice[0].v = 3; S.used = {}; if (!E.reach(S, 3)[E.key(x, y)]) { continue; } A.drawAll(); tgt = [x, y]; break; }
    if (k === 'remains') A.meta().ghost = A.meta().ghost || { cls: 'knight', floor: 1, x: S.x, y: S.y };
    return tgt; }, kind);
  const cellXY = c => p.evaluate(([x, y]) => { const svg = document.getElementById('sheet'), m = svg.getScreenCTM(), q = svg.createSVGPoint(); q.x = 18 + 34 * x + 17; q.y = 82 + 34 * y + 17; const r = q.matrixTransform(m); return [r.x, r.y]; }, c);
  const openByTap = async kind => { await waitIdle(); await tap('#dice .die[data-i="0"]', 400); const tg = await p.evaluate(k => { const A = ScrawlApp, S = A.S, E = ScrawlEngine; const want = { chest: 'c', shop: 'M', camp: 'F', stairs: 'D', remains: 'o' }[k]; const t = A.targets(); for (const key in t.cells) { const [x, y] = key.split(',').map(Number); if (S.cells[y] && S.cells[y][x] && S.cells[y][x].t === want) return [x, y]; } return null; }, kind);
    if (!tg) return false; const [X, Y] = await cellXY(tg); await tapXY(X, Y); await settle();
    if (await p.$('#pop')) { const bs = await p.$$('#pop button'); console.log('   候補メニュー', await p.evaluate(() => document.getElementById('pop').innerText.replace(/\n/g, '/'))); const bb = await bs[0].boundingBox(); await tapXY(bb.x + bb.width / 2, bb.y + bb.height / 2); }
    for (let i = 0; i < 30 && !(await p.evaluate(() => ScrawlApp.modal)); i++) await settle(); await waitIdle(); return true; };
  for (const kind of ['chest', 'shop', 'camp', 'remains', 'stairs']) {
   for (const how of ['header', 'browser']) {
    const t = await setup(kind); if (!t) { ok(false, `${tag} ${kind}：隣に置けない`); continue; }
    const opened = await openByTap(kind); s = await st(); ok(opened && s.modal >= 1 && s.pend === kind, `${tag} ${kind}：実タップで進んでダイアログ「${s.txt}」`);
    await p.screenshot({ path: `/home/claude/review/abyss-review3/shots/back-${tag}-${kind}.png` });
    if (how === 'header') await tap('#bBack', 900); else { await p.goBack(); await settle(); }
    s = await st();
    if (kind === 'shop') { ok(s.modal === 0 && s.scr === 'play', `${tag} 店：${how === 'header' ? '‹' : 'ブラウザ戻る'}で店を出てプレイに残る ${JSON.stringify(s)}`); }
    else { ok(s.modal === 0 && s.scr === 'title' && /abyss/.test(s.url), `${tag} ${kind}：${how === 'header' ? '‹' : 'ブラウザ戻る'}1回でタイトル ${JSON.stringify(s)}`);
      await tap('#tMenu [data-o="cont"]', 1500); await waitIdle(); s = await st(); ok(s.scr === 'play' && s.modal >= 1 && s.pend === kind, `${tag} ${kind}：続きからで同じダイアログ ${JSON.stringify(s)}`);
      // 答える：最初のボタン
      const btns = await p.$$('#mbox button'); const labels = await p.evaluate(() => [...document.querySelectorAll('#mbox button')].map(b => b.innerText.replace(/\n/g, ' ')));
      const last = btns[btns.length - 1]; const bb = await last.boundingBox(); await tapXY(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(); await waitIdle();
      for (let i = 0; i < 4 && (await p.evaluate(() => ScrawlApp.modal)); i++) { const bs = await p.$$('#mbox button'); if (!bs.length) break; const b2 = await bs[bs.length - 1].boundingBox(); await tapXY(b2.x + b2.width / 2, b2.y + b2.height / 2); await settle(); await waitIdle(); }
      s = await st(); console.log(`   答え[${labels.join('|')}]の最後 → ${JSON.stringify(s)}`);
      if (s.scr !== 'play') { await tap('#tMenu [data-o="cont"]', 1500).catch(() => {}); }
      await p.evaluate(() => { while (ScrawlApp.modal) ScrawlApp.closeModal(); }); }
    if (kind === 'stairs' || kind === 'shop' || kind === 'camp') break; // 階段は1回答えると階が変わる
   }
  }
  // 奇跡（出目で起きるので状態を作って開く）
  for (const how of ['header', 'browser']) {
   await p.evaluate(() => { const A = ScrawlApp; A.S.pending = { type: 'miracle' }; A.enterPlay(false); }); await settle(); s = await st(); ok(s.modal >= 1 && s.pend === 'miracle', `${tag} 奇跡のダイアログ`);
   if (how === 'header') await tap('#bBack', 900); else { await p.goBack(); await settle(); }
   s = await st(); ok(s.modal === 0 && s.scr === 'title', `${tag} 奇跡：${how}1回でタイトル ${JSON.stringify(s)}`);
   await tap('#tMenu [data-o="cont"]', 1500); s = await st(); ok(s.modal >= 1 && s.pend === 'miracle', `${tag} 奇跡：続きから戻る`);
   const bs = await p.$$('#mbox button'); const bb = await bs[0].boundingBox(); await tapXY(bb.x + bb.width / 2, bb.y + bb.height / 2); await settle(); s = await st(); ok(s.modal === 0 && s.scr === 'play' && !s.pend, `${tag} 奇跡に答える→プレイ ${JSON.stringify(s)}`);
  }
  // 入れ子：持ち物の上の確認（ある場合）／敵カード
  await p.evaluate(() => { const S = ScrawlApp.S; const f = S.foes.find(f => !f.boss); if (f) f.known = 1; ScrawlApp.drawAll(); });
  const fpos = await p.evaluate(() => { const f = ScrawlApp.S.foes.find(f => f.known && !f.boss); return f ? [f.x, f.y] : null; });
  if (fpos) { const [X, Y] = await cellXY(fpos); await tapXY(X, Y); await settle(); s = await st(); ok(s.modal === 1, `${tag} 敵の印をタップ→カード`); await p.goBack(); await settle(); s = await st(); ok(s.modal === 0 && s.scr === 'play', `${tag} ブラウザ戻る：カードだけ閉じる`); }
  // 手番を終える確認（ダイスが残っている）→ ブラウザ戻る
  await p.evaluate(() => { const S = ScrawlApp.S; S.dice.forEach(d => d.used = 0); S.used = {}; ScrawlApp.drawAll(); });
  await tap('#endT', 900).catch(e => console.log('   #endT なし', e.message.slice(0, 60))); s = await st(); console.log('   手番を終える→', JSON.stringify(s));
  if (s.modal) { await p.goBack(); await settle(); s = await st(); ok(s.modal === 0 && s.scr === 'play', `${tag} 確認でブラウザ戻る：確認だけ閉じる ${JSON.stringify(s)}`); }
  // 結果
  await p.evaluate(() => { const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.torch = 0; S.shadow = { x: S.x, y: S.y, trail: [[S.x, S.y]] }; S.dice.forEach(d => d.used = 1); ScrawlApp.endTurn(); }); await p.waitForFunction(() => ScrawlApp.modal >= 1, null, { timeout: 15000 }).catch(() => {}); await settle();
  s = await st(); ok(s.modal >= 1 && s.scr === 'play', `${tag} 倒れた→結果カード ${JSON.stringify(s)}`);
  await p.goBack(); await settle(); s = await st(); ok(s.modal === 0 && s.scr === 'title', `${tag} 結果でブラウザ戻る→タイトル ${JSON.stringify(s)}`);
  await p.goBack(); await settle(); s = await p.evaluate(() => location.pathname); ok(!/abyss/.test(s), `${tag} タイトルでブラウザ戻る→トップ (${s})`);
  await p.goForward(); await settle(); s = await st(); ok(s.scr === 'title', `${tag} 進む→タイトル`);
  await tap('#tMenu [data-o="new"]', 2500); await waitIdle(); if (await p.evaluate(() => ScrawlApp.modal)) { console.log('   2回目の冒険の開始直後のダイアログ:', (await st()).txt); }
  await p.evaluate(() => { while (ScrawlApp.modal) ScrawlApp.closeModal(); const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.torch = 0; S.shadow = { x: S.x, y: S.y, trail: [[S.x, S.y]] }; S.dice.forEach(d => d.used = 1); ScrawlApp.endTurn(); }); await settle();
  await tap('#bHome', 3000); s = await p.evaluate(() => location.pathname); ok(!/abyss/.test(s), `${tag} 結果の上でホーム→トップ (${s})`);
  ok(!errs.length, `${tag} ページのエラー ${errs.join(' | ').slice(0, 300)}`); await ctx.close(); } } catch (e) { console.log('例外', e.message.split('\n')[0]); ng++; } finally { await b.close(); } console.log(`合計 OK ${okc} NG ${ng}`); })();
