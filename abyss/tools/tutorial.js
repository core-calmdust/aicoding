// チュートリアルを iPhone 相当（390×844・DPR3・タッチ）の実タップで最後まで。付箋が目的の物を隠さないかも見る。
// node tools/tutorial.js [出力フォルダ] [言語]
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/abyss-tut', LANG = process.argv[3] || 'ja', W = +process.argv[4] || 390, H = +process.argv[5] || 844;
fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); let ng = 0; try {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); }, LANG); await p.reload(); await p.waitForTimeout(600);
  const tap = async sel => { await p.waitForSelector(sel, { timeout: 15000 }); const bb = await (await p.$(sel)).boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(250); };
  const cellPt = c => p.evaluate(c => { const svg = document.getElementById('sheet'), m = svg.getScreenCTM(), pt = svg.createSVGPoint(); pt.x = 18 + c[0] * 34 + 17; pt.y = 82 + c[1] * 34 + 17; const q = pt.matrixTransform(m); return [q.x, q.y]; }, c);
  const tapCell = async c => { const [x, y] = await cellPt(c); await p.touchscreen.tap(x, y); await p.waitForTimeout(900); };
  const idle = () => p.waitForFunction(() => !ScrawlApp.busy, null, { timeout: 15000 });
  // 付箋が目的の物（光る輪）に重なっていないか
  const overlap = async (n) => { const r = await p.evaluate(() => { const a = document.getElementById('coach'), c = document.getElementById('cring'); if (!a || !c || c.hidden) return null; const A = a.getBoundingClientRect(), C = c.getBoundingClientRect(); const hit = !(A.right < C.left || A.left > C.right || A.bottom < C.top || A.top > C.bottom); const tr = document.getElementById('torchRow'); const R = tr && tr.getBoundingClientRect(); const hitT = R && !(A.right < R.left || A.left > R.right || A.bottom < R.top || A.top > R.bottom); return hit || hitT; }); if (r) { ng++; console.log('NG 付箋が目的か松明欄に重なる', n); } };
  await tap('#tMenu [data-o="tut"]'); await p.waitForTimeout(800);
  const T = await p.evaluate(() => ({ coin: ScrawlApp.tut.coin, candle: ScrawlApp.tut.candle }));
  let k = 1; const shot = async () => p.screenshot({ path: `${OUT}/${String(k++).padStart(2, '0')}.png` });
  await shot(); await overlap(1);
  await tap('#dice .die[data-i="0"]'); await overlap('1b'); await shot(); await tapCell(T.coin); await idle();
  await shot(); await overlap(2);
  await tap('#dice .die[data-i="1"]'); await overlap('2b'); await shot(); await tapCell(T.candle); await idle();
  await shot(); await overlap(3);
  await tap('#endT'); await p.waitForTimeout(1600); await idle();
  const rat = await p.evaluate(() => ScrawlApp.tut.rat); await shot(); await overlap(4);
  await tap('#dice .die[data-i="0"]'); await tapCell(rat); if (await p.$('#pop')) { await shot(); await tap('#pop [data-i="0"]'); } await idle(); await p.waitForTimeout(600);
  const chest = await p.evaluate(() => ScrawlApp.tut.chest); await shot(); await overlap(5);
  await tap('#dice .die[data-i="3"]'); await tapCell(chest); await p.waitForTimeout(1200); await shot();
  await tap('#mbox [data-o="roll"]'); await p.waitForTimeout(800); await shot();
  if (await p.$('#mbox [data-o="take"]')) await tap('#mbox [data-o="take"]'); await p.waitForTimeout(600);
  if (await p.$('#mbox [data-x]')) await tap('#mbox [data-x]'); await p.waitForTimeout(800);
  await shot(); await overlap(6);
  // 6〜10：手番を終える → 扉の向こうへ → 削りマスを探る → 構える → 盾打ち
  await tap('#endT'); await p.waitForTimeout(1600); await idle(); await shot(); await overlap(7);
  const into = await p.evaluate(() => ScrawlApp.tut.into[0]);
  await tap('#dice .die[data-i="0"]'); await tapCell(into); if (await p.$('#pop')) await tap('#pop [data-i="0"]'); await idle(); await p.waitForTimeout(700); await shot(); await overlap(8);
  const scr = await p.evaluate(() => ScrawlApp.tut.scr);
  await tap('#dice .die[data-i="1"]'); await tapCell(scr); if (await p.$('#pop')) { const i = await p.evaluate(() => [...document.querySelectorAll('#pop button')].findIndex(b => /探|Search|Such|Busc|Fouill|Procur|Cari|Ara|Поиск|탐색|搜|खोज|بحث/.test(b.textContent))); await tap(`#pop [data-i="${Math.max(0, i)}"]`); } await idle(); await p.waitForTimeout(700);
  while (await p.evaluate(() => ScrawlApp.modal)) { const b = await p.$('#mbox .btn'); if (!b) break; await tap('#mbox .btn'); await p.waitForTimeout(400); }
  await shot(); await overlap(9);
  await tap('#dice .die[data-i="2"]'); const gk = await p.evaluate(() => ScrawlApp.targets().self.findIndex(o => o.a === "guard")); await tap(`#acts [data-k="${gk}"]`); await idle(); await p.waitForTimeout(700); await shot(); await overlap(10);
  const rat2 = await p.evaluate(() => { const f = ScrawlApp.S.foes.find(f => f.id === 901); return [f.x, f.y]; });
  await tap("#dice .die[data-i=\"3\"]"); await tapCell(rat2); if (await p.$("#pop")) { await shot(); const bn = await p.evaluate(l => (window.SCRAWL_L[l] || window.SCRAWL_L.en)['s.bash'], LANG); const i = await p.evaluate(t => [...document.querySelectorAll('#pop button')].findIndex(b => b.textContent.includes(t)), bn); await tap(`#pop [data-i="${Math.max(0, i)}"]`); } await idle(); await p.waitForTimeout(1200);
  await shot();
  const end = await p.evaluate(() => !!document.querySelector('#mbox [data-o="go"]'));
  console.log(end ? 'OK チュートリアルを最後まで' : 'NG 最後の画面が出ない'); if (!end) ng++;
  if (errs.length) { ng++; console.log('ERR', errs.join(' | ')); }
} finally { await b.close(); } process.exit(ng ? 1 : 0); })();
