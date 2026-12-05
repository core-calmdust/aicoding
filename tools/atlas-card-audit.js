// 大百科（atlas/）のゲームカードの共通ルール点検：node tools/atlas-card-audit.js [--pc] [--phone] [--games a,b] [--out file] [--shots dir]
// ローカルサーバー（既定 http://localhost:8871、env AC_BASE）でポータルを1回開き、‹ › で全ゲームのカードを順に開いて、
// タブ（対戦｜レート戦｜パズル｜レッスン …）を全部切り替えながら測る：
//   1. 設定側の上端のモードタブ：どのタブでも同じ位置
//   2. 下端のボタン：3D（あそぶ）が上に横いっぱい → 下の段に 左「2Dで遊ぶ」・右「フル機能で遊ぶ」。ないものは詰めて同じ並び
//   3. タブを切り替えてもカード（スマホはあそびかたシート）の大きさ・タブの位置・ボタンの位置が変わらない
//   4. 設定の行の名前：「種目 → 相手 → 時間」の順（名前もこの言葉。AIの強さ・持ち時間・ルール 等の別名は違反）
// PC は 1440×900、スマホは iPhone 13（390×844）。スマホはカードの「あそぶ ▶」であそびかたシートを開いて測る。
// 違反が1件でもあれば exit 1。結果は Markdown（--out、既定 /home/claude/review/atlas-card/RESULT.md）。
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = process.env.AC_BASE || 'http://localhost:8871';
const OUT = arg('--out') || '/home/claude/review/atlas-card/RESULT.md', SHOTS = arg('--shots');
const ONLY = arg('--games') ? arg('--games').split(',') : null;
const DEV = process.argv.includes('--pc') && !process.argv.includes('--phone') ? ['pc'] : process.argv.includes('--phone') && !process.argv.includes('--pc') ? ['phone'] : ['pc', 'phone'];
const JSON_OUT = arg('--json');
// (a lighter 3D view while measuring: no neighbours built ahead, no depth of field / bloom, the plain 2D準拠 room — the card is the same)
const LIGHT = process.argv.includes('--full3d') ? '' : '?noprefetch&nodof&nobo&tbl=1';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// runs in the page: the card's (or the sheet's) layout now
function snap(dev) {
  const R = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
  const shown = el => { if (!el || !el.isConnected) return false; for (let x = el; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden') return false; } const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const ps = document.getElementById('bvPS'), sheet = dev === 'phone' && ps && ps.classList.contains('on') ? ps.querySelector('.ps-in') : null;
  const root = sheet || document.getElementById('bvi'); if (!root) return null;
  const box = R(root);
  const rel = r => ({ x: r.x - box.x, y: r.y - box.y, w: r.w, h: r.h });
  const tabsEl = root.querySelector('#bvMode');
  const tabs = tabsEl && shown(tabsEl) ? [...tabsEl.querySelectorAll('button')].filter(shown).map(b => ({ m: b.dataset.m, t: b.textContent.trim(), on: b.classList.contains('on') })) : [];
  const act = sheet ? sheet.querySelector('.ps-main .ps-act') : root.querySelector('.R .act');
  const kind = b => { const tx = b.textContent.replace(/\s+/g, ' ').trim(); if (/フル機能で遊ぶ/.test(tx)) return 'フル'; if (/2Dで遊ぶ/.test(tx) || (b.tagName === 'A' && !/#games/.test(b.getAttribute('href') || ''))) return '2D'; return '3D'; };   // (a game with no 3D board: its あそぶ opens the 2D page)
  const btns = act ? [...act.children].filter(b => (b.matches('a,button')) && shown(b) && !b.matches('#bvRec, .ring, .achc, .hsplay')).map(b => ({ k: kind(b), id: b.id, t: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 30), dis: !!b.disabled, ...rel(R(b)) })) : [];
  // the setting rows' names in reading order (the label's own text / its .lbt)
  const mb = root.querySelector('#bvMBody');
  const rows = [];
  if (mb && shown(mb)) mb.querySelectorAll('label').forEach(l => { if (!shown(l)) return; const s = l.querySelector(':scope > .lbt'); let nm = s ? s.textContent.trim() : ''; if (!nm) { const n = [...l.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); nm = n ? n.textContent.trim() : ''; } if (!nm) return; const r = R(l); rows.push({ n: nm, y: r.y - box.y, x: r.x - box.x }); });
  rows.sort((a, b) => a.y - b.y || a.x - b.x);
  // content overflowing the card / sheet without a scroller
  const over = root.scrollHeight > root.clientHeight + 2 && getComputedStyle(root).overflowY === 'visible';
  // (phones: the 実績 ring sits beside あそぶ in the short card — not part of the buttons' width)
  const ring = act && act.querySelector(':scope > #bvRec'), ab = act && shown(act) ? rel(R(act)) : null;
  if (ab && ring && shown(ring)) ab.w -= R(ring).w + (parseFloat(getComputedStyle(act).columnGap) || 0);
  return { inSheet: !!sheet, box, tabs, tabsBox: tabsEl && shown(tabsEl) ? rel(R(tabsEl)) : null, actBox: ab, btns, rows, over, vh: innerHeight, vw: innerWidth };
}

const NAMES_OK = ['種目', '相手', '時間'];
const NAMES_BAD = { 'AIの強さ': '相手', 'AI の強さ': '相手', '持ち時間': '時間', 'ルール': '種目', '強さ': '相手', 'レベル': '相手', '碁盤': '種目', '盤の大きさ': '種目', '盤': '種目', 'ルールと人数': '種目', '配置': '種目' };   // (a board size / rule picker is the game's 種目)
function judge(id, dev, snaps, meta) {
  const v = [];
  const first = snaps[0];
  if (!first) return ['カードが測れない'];
  const T = s => s.tab || '(タブなし)';
  for (const s of snaps) {
    const b = s.btns;
    // order: 3D first (full width on its own row), then 2D left · full right on the row below
    const k3 = b.filter(x => x.k === '3D'), k2 = b.filter(x => x.k === '2D'), kf = b.filter(x => x.k === 'フル');
    if (k3.length > 1 || k2.length > 1 || kf.length > 1) v.push(`[${T(s)}] ボタンが重複: ${b.map(x => x.k).join(',')}`);
    const aw = s.actBox ? s.actBox.w : 0;
    if (k3[0]) {
      if (aw && k3[0].w < aw - 4) v.push(`[${T(s)}] 3Dのボタンが横いっぱいでない（${k3[0].w}/${aw}px）`);
      [...k2, ...kf].forEach(x => { if (x.y < k3[0].y + k3[0].h - 2) v.push(`[${T(s)}] 「${x.t}」が3Dボタンの下の段にない`); });
    }
    if (k2[0] && kf[0]) {
      if (Math.abs(k2[0].y - kf[0].y) > 2) v.push(`[${T(s)}] 2D とフル機能が同じ段にない`);
      else if (meta.rtl ? k2[0].x < kf[0].x : k2[0].x > kf[0].x) v.push(`[${T(s)}] 2D が左・フル機能が右になっていない`);
    }
    const lone = (k2[0] && !kf[0]) ? k2[0] : (kf[0] && !k2[0]) ? kf[0] : null;
    if (lone && aw && lone.w < aw - 4) v.push(`[${T(s)}] 「${lone.t}」1つだけなのに横いっぱいでない（${lone.w}/${aw}px）`);
    const EXC = id === 'shanghai' && s.tab === 'stage';   // (上海のステージタブ：パネルがスタートの場所に重なる — ユーザー決定の例外、2026-12-05)
    if (!b.length && !EXC) v.push(`[${T(s)}] 下のボタンがない`);
    if (meta.has2d && !k2.length && !(dev === 'phone' && !s.tabs.length && !s.btns.length)) v.push(`[${T(s)}] 2D版があるのに「2Dで遊ぶ」がない`);
    if (meta.only3d && (k2.length || kf.length)) v.push(`[${T(s)}] 3D専用なのに 2D/フル のボタン`);
    // the rows' names: 種目 → 相手 → 時間
    const nm = s.rows.map(r => r.n);
    nm.forEach(n => { if (NAMES_BAD[n]) v.push(`[${T(s)}] 行の名前「${n}」→「${NAMES_BAD[n]}」に`); });
    const idx = NAMES_OK.map(n => nm.indexOf(n));
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (idx[i] >= 0 && idx[j] >= 0 && idx[i] > idx[j]) v.push(`[${T(s)}] 行の順：「${NAMES_OK[j]}」が「${NAMES_OK[i]}」より上（${nm.join('→')}）`);
    if (s.over) v.push(`[${T(s)}] 中身がカードからはみ出し（スクロールなし）`);
    if (s.box.y + s.box.h > s.vh + 1 || s.box.y < -1) v.push(`[${T(s)}] カード／シートが画面からはみ出し（${s.box.y}〜${s.box.y + s.box.h} / ${s.vh}）`);
  }
  // fixed across tabs
  if (snaps.length > 1) {
    const d = (a, b) => Math.abs(a - b) > 1.5;
    for (const s of snaps.slice(1)) {
      if (d(s.box.h, first.box.h) || d(s.box.w, first.box.w)) v.push(`[${T(first)}→${T(s)}] ${dev === 'phone' ? 'シート' : 'カード'}の大きさが変わる（${first.box.w}×${first.box.h} → ${s.box.w}×${s.box.h}）`);
      if (first.tabsBox && s.tabsBox && (d(s.tabsBox.y, first.tabsBox.y) || d(s.tabsBox.x, first.tabsBox.x))) v.push(`[${T(first)}→${T(s)}] タブの位置が変わる（y ${first.tabsBox.y} → ${s.tabsBox.y}）`);
      const key = x => x.k;
      const A = first.btns.map(key).join(','), B = s.btns.map(key).join(',');
      if (id === 'shanghai' && s.tab === 'stage') continue;
      if (A !== B) v.push(`[${T(first)}→${T(s)}] 下のボタンの組が変わる（${A} → ${B}）`);
      else s.btns.forEach((x, i) => { const y = first.btns[i]; if (d(x.y, y.y) || d(x.x, y.x) || d(x.w, y.w) || d(x.h, y.h)) v.push(`[${T(first)}→${T(s)}] 「${x.k}」ボタンの位置が変わる（${y.x},${y.y} ${y.w}×${y.h} → ${x.x},${x.y} ${x.w}×${x.h}）`); });
    }
  }
  return [...new Set(v)];
}

async function cardOf(page, dev) {
  // waits for the card to settle (its lazy files, the custom pickers)
  let last = '', same = 0;
  for (let k = 0; k < 60; k++) {
    await page.waitForTimeout(250);
    const h = await page.evaluate(() => { const b = document.getElementById('bvi'); return b ? location.hash + '|' + b.innerHTML.length + '|' + !!document.body.classList.contains('lz-wait') : ''; });
    if (h && h === last && !/\|true$/.test(h)) { if (++same >= 4) break; } else same = 0; last = h;
  }
  await page.waitForTimeout(300);
}

const bigs = [];
async function runDev(browser, dev, results) {
  let ctx = null, page = null, errs = [], crashed = false;
  // (re)opens the portal on a game's card: once at the start, again after the page has crashed (a long run over every 3D board)
  const openAt = async id => {
    if (ctx) await ctx.close().catch(() => {});
    ctx = await browser.newContext(dev === 'phone' ? { ...pw.devices['iPhone 13'], deviceScaleFactor: SHOTS ? 3 : 1, locale: 'ja-JP' } : { viewport: { width: 1440, height: 900 }, locale: 'ja-JP' });
    await ctx.addInitScript(() => { try { localStorage.setItem('atlas-profile-asked', 'portal'); localStorage.setItem('atlas-lang', 'ja'); } catch (e) {} });
    page = await ctx.newPage(); crashed = false;
    page.on('pageerror', e => errs.push(e.message)); page.on('crash', () => { crashed = true; });
    await page.goto(BASE + '/atlas/' + LIGHT + '#games/' + id, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForFunction(() => document.getElementById('bvi') && document.querySelector('#bvi .cols'), null, { timeout: 180000 });
    await page.waitForTimeout(3000);
  };
  const start = ONLY ? ONLY[0] : arg('--from') || 'shogi';
  await openAt(start);
  const games = await page.evaluate(() => window.Atlas.byUpdate().map(g => ({ id: g.id, only3d: !!g.only3d, has2d: !/#games/.test(g.href || '') })));
  const order = ONLY ? games.filter(g => ONLY.includes(g.id)) : (() => { const i = games.findIndex(g => g.id === start); return arg('--from') ? games.slice(i) : games.slice(i).concat(games.slice(0, i)); })();   // (--from id: from that game to the end of the list)
  let here = start, fresh = true;
  for (const g of order) for (let att = 0; att < 2; att++) {
    try {
      if (crashed || page.isClosed()) { await openAt(g.id); here = g.id; fresh = true; }
      if (g.id !== here) {
        if (ONLY) { await openAt(g.id); }
        else await page.evaluate(() => document.getElementById('bvNext').click());
        here = g.id;
      }
      fresh = false;
      await cardOf(page, dev);
      const hid = await page.evaluate(() => (location.hash.split('/')[1] || ''));
      if (hid !== g.id) { if (att) { results.push({ id: g.id, dev, v: [`カードが開かない（${hid}）`], snaps: [] }); break; } await openAt(g.id); here = g.id; continue; }
      // popups of the first visit (login bonus …) over the card: out of the way for the pictures (the card is measured either way)
      await page.evaluate(() => { for (let k = 0; k < 4; k++) { let x = document.elementFromPoint(innerWidth / 2, innerHeight * .6); while (x && x.parentElement && x.parentElement !== document.body) x = x.parentElement; if (!x || x === document.body || x.id === 'bv' || x.contains(document.getElementById('bvi'))) break; x.style.display = 'none'; } });
      if (dev === 'phone') {   // the あそびかた sheet
        const opened = await page.evaluate(() => { const go = document.getElementById('bvGo'); if (!go) return false; go.click(); return true; });
        if (opened) await page.waitForTimeout(700);
      }
      const modes = await page.evaluate(dev => { const ps = document.getElementById('bvPS'); const root = dev === 'phone' && ps && ps.classList.contains('on') ? ps : document.getElementById('bvi'); const m = root && root.querySelector('#bvMode'); return m ? [...m.querySelectorAll('button')].map(b => b.dataset.m) : []; }, dev);
      const snaps = [];
      const cur = await page.evaluate(() => { const b = document.querySelector('#bvMode button.on'); return b ? b.dataset.m : null; });
      const seq = modes.length ? [cur, ...modes.filter(m => m !== cur)] : [null];
      for (const m of seq) {
        if (m) { await page.evaluate(m => { const b = document.querySelector(`#bvMode button[data-m="${m}"]`); if (b) b.click(); }, m); await page.waitForTimeout(450); }
        const s = await page.evaluate(snap, dev); if (s) { s.tab = m; snaps.push(s); }
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${g.id}-${dev}${m ? '-' + m : ''}.png`) });
      }
      if (cur && modes.length) await page.evaluate(m => { const b = document.querySelector(`#bvMode button[data-m="${m}"]`); if (b) b.click(); }, cur);
      const ext = await page.evaluate(id => !!(window.Atlas3D && Atlas3D[id] && Atlas3D[id].ext), g.id);
      const v = judge(g.id, dev, snaps, { only3d: g.only3d, has2d: g.has2d && !ext });
      if (dev === 'phone') { await page.evaluate(() => { const ps = document.getElementById('bvPS'); if (ps) ps.classList.remove('on'); }); await page.waitForTimeout(300); }
      { const b3 = snaps.map(s => s.btns.find(b => b.k === '3D' || (s.btns.length === 1 && b))).find(Boolean); if (b3) bigs.push({ id: g.id, dev: dev + (dev === 'phone' && !snaps.some(s => s.inSheet) ? '（カード）' : ''), w: b3.w, h: b3.h, aw: (snaps.find(s => s.actBox) || {}).actBox ? snaps.find(s => s.actBox).actBox.w : 0, ref: v }); }
      results.push({ id: g.id, dev, v, snaps: snaps.map(s => ({ tab: s.tab, box: s.box, tabs: s.tabs.map(x => x.t).join('｜'), btns: s.btns.map(b => b.k + (b.dis ? '(×)' : '')).join(' / '), rows: s.rows.map(r => r.n).join('→') })) });
      process.stderr.write(`${dev} ${g.id}: ${v.length}${v.length ? '  ' + v.join(' | ') : ''}\n`);
      break;
    } catch (e) {
      const msg = e.message.split('\n')[0];
      process.stderr.write(`${dev} ${g.id}: ERR ${msg}\n`);
      // the page went away under this game: open the game alone once more before counting it as a failure
      if (att) { results.push({ id: g.id, dev, v: ['点検エラー: ' + msg], snaps: [] }); break; }
      try { await openAt(g.id); here = g.id; } catch (e2) { results.push({ id: g.id, dev, v: ['点検エラー: ' + msg], snaps: [] }); break; }
    }
  }
  if (errs.length) results.push({ id: '(page)', dev, v: [], errs: [...new Set(errs)].slice(0, 10) });
  await ctx.close().catch(() => {});
}

(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [];
  try { for (const dev of DEV) await runDev(browser, dev, results); } finally { await browser.close(); }
  // the big button (あそぶ / スタート / a 2D game's あそぶ): the same height in every title of a device, across the row (2026-12-05 ユーザー)
  for (const dev of [...new Set(bigs.map(b => b.dev))]) {
    const L = bigs.filter(b => b.dev === dev); if (!L.length) continue;   // (phones: the sheet's big button and the short card's あそぶ (a 2D-only game) are compared each in their own group)
    const cnt = {}; L.forEach(b => { cnt[b.h] = (cnt[b.h] || 0) + 1; }); const mode = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    L.forEach(b => { if (Math.abs(b.h - mode) > 2) { const r = results.find(x => x.id === b.id && dev.startsWith(x.dev)); if (r) r.v.push(`大ボタンの高さ ${b.h}px（ほかは ${mode}px）`); } });
    console.log(`${dev}: 大ボタンの高さ ${mode}px（${L.length}件）`);
  }
  const bad = results.filter(r => r.v.length);
  let md = `# 大百科ゲームカード点検（tools/atlas-card-audit.js）\n\n${new Date().toISOString()}　対象 ${DEV.join('・')}　違反のあるカード ${bad.length} / ${results.filter(r => r.id !== '(page)').length}\n\n`;
  md += '| ゲーム | 端末 | タブ | ボタン | 行 | 違反 |\n|---|---|---|---|---|---|\n';
  for (const r of results.filter(r => r.id !== '(page)')) { const s = r.snaps[0] || {}; md += `| ${r.id} | ${r.dev} | ${s.tabs || '—'} | ${s.btns || '—'} | ${s.rows || '—'} | ${r.v.length ? r.v.join('<br>') : 'なし'} |\n`; }
  const pe = results.filter(r => r.errs); if (pe.length) md += '\n## ページのエラー\n' + pe.map(r => `- ${r.dev}: ${r.errs.join(' / ')}`).join('\n') + '\n';
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, md);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
  console.log(`違反のあるカード: ${bad.length}`); bad.forEach(r => console.log(`${r.dev} ${r.id}: ${r.v.join(' | ')}`));
  process.exit(bad.length ? 1 : 0);
})();
