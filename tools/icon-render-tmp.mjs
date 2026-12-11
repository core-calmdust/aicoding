import puppeteer from 'puppeteer-core';
import fs from 'fs';
fs.mkdirSync('out', { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
{ const p = await b.newPage(); await p.setViewport({ width: 900, height: 520, deviceScaleFactor: 2 }); await p.goto('http://localhost:8000/tools/dtmp/cmp.html', { waitUntil: 'networkidle0' }); await p.screenshot({ path: 'out/cmp.png' }); await p.close(); }
const jobs = [['model', 'id=sumcross&kind=model&s=1600']];
for (const [n, q] of jobs) {
  const p = await b.newPage(); await p.setViewport({ width: 1700, height: 1700 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => errs.push('console: ' + m.text()));
  await p.goto('http://localhost:8000/atlas/tools/icons.html?' + q, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction('window.SHOT', { timeout: 240000 }).catch(e => errs.push('timeout'));
  const d = await p.evaluate(() => window.SHOT || '');
  if (d) fs.writeFileSync(`out/${n}.png`, Buffer.from(d.split(',')[1], 'base64'));
  fs.writeFileSync(`out/${n}.log`, errs.join('\n'));
  console.log(n, d.length, errs.slice(0, 5));
  await p.close();
}
await b.close();
