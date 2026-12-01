/* ひと通り開けるかの確認（2026-12-01）: ポータル（atlas/）と主なゲームのページをヘッドレスの Chrome で開き、
   ページのエラー（捕まらなかった例外）が出ないこと、ポータルのゲーム一覧が並ぶことを見る。
   使い方: サイトのルートを http で出してから  node tools/smoke.mjs http://localhost:8000/
   要るもの: puppeteer-core と Chrome（CHROME=実行ファイル。GitHub の ubuntu-latest には google-chrome がある）。
   外のサイト（Google Fonts の残り・Firebase など）への通信は止めて見る（CI では届かない・遅いことがあるため）。 */
import puppeteer from 'puppeteer-core';
const ROOT = (process.argv[2] || 'http://localhost:8000/').replace(/\/?$/, '/');
const PAGES = ['', 'atlas/', 'atlas/#games', 'atlas/#museum', 'shogi/', 'chess/', 'reversi/', 'go/', 'sudoku/', 'riichi/'];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const host = new URL(ROOT).host;
let fail = 0;
for (const pg of PAGES) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  await p.setRequestInterception(true);
  p.on('request', r => { const u = new URL(r.url()); if (u.host === host || /^(data|blob):/.test(r.url())) r.continue(); else r.abort(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 300)));
  try {
    await p.goto(ROOT + pg, { waitUntil: 'load', timeout: 90000 });
    await new Promise(r => setTimeout(r, 4000));
    if (pg.startsWith('atlas/')) {
      const n = await p.evaluate(() => document.querySelectorAll('#iconGrid .ic[data-g], #allGames [data-g]').length);
      if (pg === 'atlas/' && n < 10) errs.push(`ゲーム一覧が ${n} 件しか出ていない`);
    }
  } catch (e) { errs.push('開けない: ' + e.message); }
  if (errs.length) { fail++; console.log(`::error::${pg || '/'}: ${errs.join(' | ')}`); } else console.log(`ok  ${pg || '/'}`);
  await p.close();
}
await b.close();
process.exit(fail ? 1 : 0);
