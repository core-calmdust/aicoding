import puppeteer from 'puppeteer-core';
import fs from 'fs';
fs.mkdirSync('out', { recursive: true });
const out = [];
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox'] });
for (const tz of ['Asia/Tokyo', 'UTC']) for (const run of [1, 2]) {
  const p = await b.newPage(); await p.emulateTimezone(tz); await p.setViewport({ width: run === 1 ? 1240 : 400, height: 900 });
  p.on('pageerror', e => out.push('err ' + e));
  await p.goto('https://core-calmdust.github.io/aicoding/sumcross/?nocache=' + Date.now() + run, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise(r => setTimeout(r, 6000));
  const r = await p.evaluate(() => {
    const o = {};
    try { o.today = today(); } catch (e) { o.today = 'x' + e; }
    try { o.fresh = SumEngine.daily('2026-12-11', 'm').a; } catch (e) { o.fresh = 'x' + e; }
    try { o.cache = Object.fromEntries(Object.entries(dailyCache).map(([k, v]) => [k, v.a])); } catch (e) { o.cache = 'x' + e; }
    try { o.fresh2 = SumEngine.daily('2026-12-11', 'm').a; } catch (e) { o.fresh2 = 'x' + e; }
    return o;
  });
  out.push(tz + ' ' + run + ' ' + JSON.stringify(r));
  await p.close();
}
await b.close();
fs.writeFileSync('out/daily.txt', out.join('\n'));
console.log(out.join('\n'));
