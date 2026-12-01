/* メモリの目安（2026-12-02、iPhone で開けない調査用。main には入れない）: スマホ相当（375×812, DPR 3）でページを開き、
   20 秒後の Chrome の各プロセスの RSS・JS ヒープ・canvas / WebGL / 画像の大きさ・読み込んだバイト数を出す。 */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import { execSync } from 'child_process';
const ROOT = process.argv[2], LABEL = process.argv[3] || '';
const SC = process.env.QUICK ? [['reversi', ['reversi/']], ['atlas>reversi', ['atlas/', 'reversi/?skin=atlas&lv=19&side=1']], ['top', ['']]] : [
  ['reversi', ['reversi/']],
  ['atlas', ['atlas/']],
  ['atlas>reversi', ['atlas/', 'reversi/?skin=atlas&lv=19&side=1']],
  ['atlas>go', ['atlas/', 'go/?skin=atlas&side=1']],
  ['chess', ['chess/']], ['shogi', ['shogi/']], ['go', ['go/']], ['checkers', ['checkers/']], ['gomoku', ['gomoku/']],
  ['backgammon', ['backgammon/']], ['mahjong', ['mahjong/']], ['sudoku', ['sudoku/']], ['xiangqi', ['xiangqi/']], ['ur', ['ur/']], ['top', ['']],
];
const kids = pid => { let out = []; try { out = execSync(`pgrep -P ${pid}`).toString().trim().split('\n').filter(Boolean).map(Number); } catch (e) {} return out.flatMap(k => [k, ...kids(k)]); };
function rss(pid) {
  const r = {}; for (const p of [pid, ...kids(pid)]) { try { const cmd = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8'); const t = (/--type=([a-z-]+)/.exec(cmd) || [, 'browser'])[1] + (/--utility-sub-type=([\w.]+)/.exec(cmd) || [, ''])[1].replace(/^/, (s) => s ? ':' : ''); const kb = +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')) || [, 0])[1]; r[t] = (r[t] || 0) + kb; } catch (e) {} }
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v / 1024)]));
}
const host = new URL(ROOT).host;
for (const [name, path] of SC) {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.emulate({ viewport: { width: 375, height: 812, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1' });
  await p.setRequestInterception(true);
  const bytes = {};
  p.on('request', r => { const u = new URL(r.url()); if (u.host === host || /^(data|blob):/.test(r.url())) r.continue(); else r.abort(); });
  p.on('response', async r => { try { const u = new URL(r.url()); if (u.host !== host) return; const n = (await r.buffer()).length; bytes[u.pathname] = (bytes[u.pathname] || 0) + n; } catch (e) {} });
  const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)));
  let ok = true;
  for (const [i, pg] of path.entries()) {
    try { if (i === 0) await p.goto(ROOT + pg, { waitUntil: 'load', timeout: 90000 }); else { await p.evaluate(u => { location.href = u; }, ROOT + pg); await p.waitForNavigation({ waitUntil: 'load', timeout: 90000 }); } } catch (e) { ok = false; errs.push('open: ' + e.message.slice(0, 80)); }
    await new Promise(r => setTimeout(r, i === path.length - 1 ? 20000 : 8000));
  }
  if (name.includes('reversi')) {
    try {
      const t = await p.evaluate(async () => {
        const wt = await new Promise(r => onWeights(r));
        const cells = Array(64).fill(0); cells[27] = 2; cells[36] = 2; cells[28] = 1; cells[35] = 1;
        const r = await think(cells, 1, 12, () => {});
        return { kind: wt ? (wt.gz ? 'gz' : 'buf') : 'none', mainMB: wt ? Math.round(((wt.gz || wt.buffer).byteLength) / 1048576) : 0, move: r.move, score: r.score, depth: r.depth, eval: r.eval };
      });
      errs.push('think ' + JSON.stringify(t));
      const a = await p.evaluate(async () => {
        const lazy = typeof anaWorker === 'undefined' ? 'n/a' : anaWorker === null;
        const cells = Array(64).fill(0); cells[27] = 2; cells[36] = 2; cells[28] = 1; cells[35] = 1;
        const list = await new Promise(res => { const t = setTimeout(() => res('timeout'), 20000); analyze(cells, 1, 1500, (l, done) => { if (done) { clearTimeout(t); res(l); } }); });
        return { lazyBefore: lazy, made: !!anaWorker, n: Array.isArray(list) ? list.length : list, top: Array.isArray(list) && list[0] ? list[0] : null };
      });
      errs.push('analyze ' + JSON.stringify(a));
    } catch (e) { errs.push('think error ' + e.message.slice(0, 100)); }
    await new Promise(r => setTimeout(r, 3000));
  }
  let info = {};
  try {
    info = await p.evaluate(() => {
      const cs = [...document.querySelectorAll('canvas')]; let px = 0, gl = 0;
      for (const c of cs) { px += c.width * c.height; }
      const imgs = [...document.images]; let ipx = 0; for (const im of imgs) ipx += (im.naturalWidth || 0) * (im.naturalHeight || 0);
      const m = performance.memory || {};
      return { canvases: cs.length, canvasMB: Math.round(px * 4 / 1048576), imgs: imgs.length, imgMB: Math.round(ipx * 4 / 1048576), heapMB: Math.round((m.usedJSHeapSize || 0) / 1048576), dom: document.getElementsByTagName('*').length };
    });
  } catch (e) {}
  const met = await p.metrics().catch(() => ({}));
  const r = rss(b.process().pid);
  const tot = Object.values(bytes).reduce((a, c) => a + c, 0);
  const top = Object.entries(bytes).sort((a, c) => c[1] - a[1]).slice(0, 6).map(([k, v]) => `${k.replace('/aicoding', '')}:${(v / 1048576).toFixed(1)}`).join(' ');
  console.log(`${LABEL}\t${name}\trss ${JSON.stringify(r)}\theap ${Math.round((met.JSHeapUsedSize || 0) / 1048576)}MB\t${JSON.stringify(info)}\tbytes ${(tot / 1048576).toFixed(1)}MB\t${top}\t${errs.slice(0, 2).join(' | ')}`);
  await b.close();
}
