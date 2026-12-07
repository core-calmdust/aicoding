/* さめが〜め POP! — 結果のシェアボタンの位置の検査 (2026-12-08 ユーザー「シェアボタンをつけて、レイアウトには注意」).
   node samegame/tools/share-pos.js [base] → 320×568・375×667・390×844・430×932・1440×900 × ja/en で、ステージ（CLEAR!）・デイリーパズル・
   もう消せない・フリー・デイリーアクション（BLITZ）・FUSE・DIVE・ミッション（成功・失敗）の結果カードを出し、カード全体（星形の見出しを含む）が
   画面に収まるか（はみ出し px）、全ボタンが中心で押せるか、シェアボタンとほかのボタンの重なり・中心の elementFromPoint・文字のはみ出し・44px・
   カードが画面に収まるか、を測る。base：配っている URL（既定 http://127.0.0.1:8762/）。SHOTS=<dir> で画像を保存、NOSHARE=1 で前の版も撮れる。 */
'use strict';
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://127.0.0.1:8762/', SHOTS = process.env.SHOTS || '', NOSHARE = !!process.env.NOSHARE;
const VP = (process.env.VP || '320x568,375x667,390x844,430x932,1440x900').split(',').map(s => s.split('x').map(Number));
const KINDS = (process.env.KINDS || 'daily,stage,stuck,free,blitz,fuse,dive,mission,mfail').split(','), LANGS = (process.env.LANGS || 'ja,en').split(',');
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const host = new URL(BASE).host;
  for (const [w, h] of VP) for (const lg of LANGS) for (const kind of KINDS) {
    const pc = w > 900;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: pc ? 1 : 2, isMobile: !pc, hasTouch: !pc, locale: lg });
    await ctx.route(u => new URL(u).host !== host, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
    await p.addInitScript(([t, lg, nm]) => { if (!sessionStorage.getItem('pre')) { sessionStorage.setItem('pre', 1); localStorage.setItem('samegame-pop-v1', JSON.stringify({ v: 1, name: nm, login: t, lbs: 1, set: { snd: 0, anim: 0, emb: 1, lang: lg, skin: '' }, tut: { basic: 1, action: 1, m_order: 1, m_fuse: 1, m_dive: 1, th_cl: 1 } })); } }, [ymd(new Date()), lg, kind === 'stage' ? 'たろう' : '']);
    await p.goto(BASE + 'samegame/?nofreeze'); await p.waitForFunction(() => window.SameApp && document.querySelector('#home'));
    await p.waitForTimeout(600);
    await p.evaluate(([k, t]) => { const A = SameApp; if (k === 'daily') A.startDaily('e'); else if (k === 'stage' || k === 'stuck') A.startStage('cl', 0); else if (k === 'free') A.startFree();
      else if (k === 'fuse' || k === 'dive') A.startAction({ kind: 'action', m: k, k: 4, t: 60, g: [], seed: 7, tipped: 1 });
      else if (k === 'blitz') A.startAction({ kind: 'dblitz', m: 'blitz', k: 4, t: 60, g: [], seed: 7, date: t, tipped: 1 });
      else A.startAction({ kind: 'mission', m: A.MIS[0].mode || 'blitz', k: A.MIS[0].k || 4, t: A.MIS[0].t || 60, g: A.MIS[0].g || [], mis: A.MIS[0], tipped: 1 }); }, [kind, ymd(new Date())]);
    if (kind === 'stuck') await p.evaluate(() => { window.__stuck = 1; });
    await p.evaluate(() => { const m = document.querySelector('.modal:not([hidden])'); if (m) { const ok = m.querySelector('.btn.red,.btn.big'); if (ok) ok.click(); } });
    if (kind === 'mfail') { await p.waitForTimeout(2800); await p.evaluate(() => { const G = SameApp.G; G.score = 0; G.tLeft = .05; G.riseT = 1e9; }); }
    else if (kind === 'fuse') { await p.waitForTimeout(2800); await p.evaluate(() => { const G = SameApp.G; G.score = 23456; G.maxCombo = 9; G.elapsed = 75; G.fuse = 0; }); await p.waitForTimeout(2500); }
    else if (kind === 'dive') { await p.waitForTimeout(2800); await p.evaluate(() => { const G = SameApp.G; G.score = 23456; G.pearlN = 4; G.tLeft = .05; }); }
    else if (kind === 'blitz' || kind === 'mission') { await p.waitForTimeout(2800); await p.evaluate(() => { const G = SameApp.G; G.score = 23456; G.maxCombo = 9; G.big = 3; G.tLeft = .05; G.riseT = 1e9; }); }
    else for (let i = 0; i < 400; i++) {
      const done = await p.evaluate(() => { const G = SameApp.G; if (!G || G.over) return true; if (G.busy) return false;
        if (G.kind === 'stage' && !window.__stuck && G.sol && (G.pi || 0) >= 0 && G.sol[G.pi || 0] !== undefined) { const v = G.sol[G.pi || 0]; SameApp.play(v >> 4, v & 15); return false; }
        for (let x = 0; x < G.board.length; x++) for (let y = 0; y < G.board[x].length; y++) { try { const before = JSON.stringify(G.board); SameApp.play(x, y); if (JSON.stringify(G.board) !== before) return false; } catch (e) {} }
        return true; });
      if (done) break; await p.waitForTimeout(140);
    }
    await p.waitForSelector('#gameMsg .result', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const card = document.querySelector('#gameMsg .result'); if (!card) return null;
      const s = card.querySelector('.scbtn'), bs = [...card.querySelectorAll('.rbtns .btn:not(.scbtn), .nudge')], R = e => e.getBoundingClientRect(), c0 = R(card);
      // the whole card (with its star-shaped heading over the top edge) on the screen, and every button seen and answering at its centre
      const hd = R(card.querySelector('.rhead')), top = Math.min(c0.top, hd.top), bot = Math.max(c0.bottom, hd.bottom);
      const all = [...card.querySelectorAll('button')], hitAll = all.every(e => { const c = R(e), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return t && e.contains(t) && c.top >= 0 && c.bottom <= innerHeight; });
      const out = { head: card.querySelector('.rhead b').textContent, btns: bs.map(e => Math.round(R(e).height)), out: Math.round(Math.max(0, -top, bot - innerHeight, -c0.left, c0.right - innerWidth)), allBtns: hitAll, small: all.filter(e => R(e).height < 44 && !e.classList.contains('nudge')).length, cardH: Math.round(bot - top) };
      out.overflow = [...card.querySelectorAll('.btn, .btn span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim());
      if (!s) return out;
      const a = R(s); let ov = 0;
      for (const e of bs) { const c = R(e); const x = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)), y = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)); ov = Math.max(ov, Math.min(x, y)); }
      const tp = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return Object.assign(out, { ov: Math.round(ov), hit: !!(tp && s.contains(tp)), h: Math.round(a.height), w: Math.round(a.width), inView: a.top >= 0 && a.bottom <= innerHeight });
    });
    let opened = null;
    if (r && r.hit && !NOSHARE) {
      await p.click('#gameMsg .scbtn'); await p.waitForSelector('.shcv.on .scimg img', { timeout: 8000 }).catch(() => {});
      await p.waitForSelector('.shcv.on .scp:not(.scw)', { timeout: 14000 }).catch(() => {}); await p.waitForTimeout(300);   // (the link's wait: the Worker is out of reach here)
      opened = await p.evaluate(() => { const i = document.querySelector('.shcv.on .scimg img'), P = document.querySelector('.shcv.on .scp'); if (!(i && i.naturalWidth === 1200 && P)) return false; const q = P.getBoundingClientRect();
        return [...P.querySelectorAll('.sca button, .scx')].every(e => { const c = e.getBoundingClientRect(), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return c.left >= q.left - 1 && c.right <= q.right + 1 && c.top >= q.top - 1 && c.bottom <= q.bottom + 1 && t && e.contains(t); }); });
      if (SHOTS && w !== 375 && w !== 430) await p.screenshot({ path: `${SHOTS}/sg-${kind}-${lg}-${w}x${h}-sheet.png` });
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    }
    if (SHOTS && w !== 375 && w !== 430) await p.screenshot({ path: `${SHOTS}/sg-${kind}-${lg}-${w}x${h}${NOSHARE ? '-before' : ''}.png` });
    const share = kind !== 'stuck' && kind !== 'mfail';
    const ok = r && (NOSHARE || ((share ? (r.ov === 0 && r.hit && r.h >= 44 && r.inView && opened) : r.h === undefined) && r.out === 0 && r.allBtns)) && !r.overflow.length;
    if (!ok) bad++;
    console.log(`${ok ? 'ok' : 'NG'} ${w}x${h} ${lg} ${kind}`, JSON.stringify(Object.assign({}, r, { sheet: opened })));
    await ctx.close();
  }
  console.log(bad ? `NG ${bad}` : 'OK'); await b.close();
})();
