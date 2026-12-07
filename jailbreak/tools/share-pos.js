/* だつごくスライダー！ — 結果のシェアボタンの位置の検査 (2026-12-08 ユーザー「シェアボタンをつけて、レイアウトには注意」).
   node jailbreak/tools/share-pos.js [base] → 320×568・375×667・390×844・430×932・1440×900 × ja/en で、ステージ・デイリー・サーチライト（KINDS=…,stage0,ta でタイムアタックも）の
   結果カードを出し、シェアボタンとほかのボタンの重なり・中心の elementFromPoint・文字のはみ出し・44px を測る。
   base：配っている URL（既定 http://127.0.0.1:8761/）。SHOTS=<dir> で画像を保存、NOSHARE=1 でシェアボタンがない前の版も撮れる。 */
'use strict';
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://127.0.0.1:8761/', SHOTS = process.env.SHOTS || '', NOSHARE = !!process.env.NOSHARE;
const VP = [[320, 568], [375, 667], [390, 844], [430, 932], [1440, 900]];
const KINDS = (process.env.KINDS || 'daily,stage,sl').split(',');
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const host = new URL(BASE).host;
  for (const [w, h] of VP) for (const lg of ['ja', 'en']) for (const kind of KINDS) {
    const pc = w > 900;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: pc ? 1 : 2, isMobile: !pc, hasTouch: !pc, locale: lg });
    await ctx.route(u => new URL(u).host !== host, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
    await p.addInitScript(([t, lg, nm]) => { if (!sessionStorage.getItem('pre')) { sessionStorage.setItem('pre', 1); localStorage.setItem('jailbreak-slide-v1', JSON.stringify({ v: 1, name: nm, login: t, lbs: 1, set: { snd: 0, anim: 0, lang: lg }, tut: { basic: 1, first: 1, r_sl: 1 } })); } }, [ymd(new Date()), lg, kind.startsWith('stage') ? 'たろう' : '']);
    await p.goto(BASE + 'jailbreak/?nofreeze&notut&lang=' + lg); await p.waitForFunction(() => window.JBApp && JBApp.ST);
    await p.evaluate(k => { const A = JBApp; if (k === 'daily') A.startDaily('h'); else if (k === 'stage') A.startStage('halden', 12); else if (k === 'stage0') A.startStage('halden', 3); else if (k === 'ta') A.startTA(); else A.startSearch(false); }, kind);
    await p.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.hidden) { const ok = m.querySelector('#tOk,.btn.org'); if (ok) ok.click(); } });
    if (kind === 'ta') { await p.waitForTimeout(2600); await p.evaluate(() => { JBApp.G.run.k = 9; JBApp.G.run.perf = 8; }); }
    if (kind === 'sl') { await p.waitForTimeout(2600); await p.evaluate(() => { JBApp.G.run.score = 12345; JBApp.G.run.n = 7; JBApp.G.run.tEnd = performance.now(); }); }
    else for (let i = 0; i < 80; i++) { const done = await p.evaluate(() => { const G = JBApp.G; if (!G || G.over) return true; if (G.busy) return false; const m = JBApp.nextMove(); if (!m) return true; JBApp.doMove(m); return false; }); if (done) break; await p.waitForTimeout(260); }
    await p.waitForSelector('#gameMsg .result', { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const card = document.querySelector('#gameMsg .result'); if (!card) return null;
      const s = card.querySelector('.scbtn'), bs = [...card.querySelectorAll('.rbtns .btn:not(.scbtn), .nudge')], R = e => e.getBoundingClientRect();
      const out = { btns: bs.map(e => Math.round(R(e).height)), cardFits: R(card).top >= -1 && R(card).bottom <= innerHeight + 1 };
      // text overflow anywhere on the card's buttons
      out.overflow = [...card.querySelectorAll('.btn, .btn span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim());
      if (!s) return out;
      const a = R(s); let ov = 0;
      // (the card's body scrolls under the band: what is in it is measured only where it shows)
      const body = card.querySelector('.rbody'), clip = (e, c) => { if (!body || !body.contains(e)) return c; const q = R(body); return { left: c.left, right: c.right, top: Math.max(c.top, q.top), bottom: Math.min(c.bottom, q.bottom) }; };
      for (const e of bs) { const c = clip(e, R(e)); const x = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)), y = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)); ov = Math.max(ov, Math.min(x, y)); }
      const top = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return Object.assign(out, { ov: Math.round(ov), hit: !!(top && s.contains(top)), h: Math.round(a.height), w: Math.round(a.width), inView: a.top >= 0 && a.bottom <= innerHeight });
    });
    let opened = null;
    if (r && r.hit && !NOSHARE) {
      await p.click('#gameMsg .scbtn'); await p.waitForSelector('.shcv.on .scimg img', { timeout: 8000 }).catch(() => {});
      await p.waitForSelector('.shcv.on .scp:not(.scw)', { timeout: 14000 }).catch(() => {}); await p.waitForTimeout(300);   // (the link's wait: the Worker is out of reach here)
      // the card is made, and every button of the sheet sits inside the sheet and answers at its centre
      opened = await p.evaluate(() => { const i = document.querySelector('.shcv.on .scimg img'), P = document.querySelector('.shcv.on .scp'); if (!(i && i.naturalWidth === 1200 && P)) return false; const q = P.getBoundingClientRect();
        return [...P.querySelectorAll('.sca button, .scx')].every(e => { const c = e.getBoundingClientRect(), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return c.left >= q.left - 1 && c.right <= q.right + 1 && c.top >= q.top - 1 && c.bottom <= q.bottom + 1 && t && e.contains(t); }); });
      if (SHOTS && w !== 375 && w !== 430) await p.screenshot({ path: `${SHOTS}/jb-${kind}-${lg}-${w}x${h}-sheet.png` });
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    }
    if (SHOTS && w !== 375 && w !== 430) await p.screenshot({ path: `${SHOTS}/jb-${kind}-${lg}-${w}x${h}${NOSHARE ? '-before' : ''}.png` });
    const ok = r && (NOSHARE || (r.ov === 0 && r.hit && r.h >= 44 && r.inView && opened)) && !r.overflow.length;
    if (!ok) bad++;
    console.log(`${ok ? 'ok' : 'NG'} ${w}x${h} ${lg} ${kind}`, JSON.stringify(Object.assign({}, r, { sheet: opened })));
    await ctx.close();
  }
  console.log(bad ? `NG ${bad}` : 'OK'); await b.close();
})();
