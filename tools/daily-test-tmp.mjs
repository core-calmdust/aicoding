import puppeteer from 'puppeteer-core';
import fs from 'fs';
fs.mkdirSync('out', { recursive: true });
const out = [];
for (const flags of [[], ['--js-flags=--jitless'], ['--js-flags=--no-opt --no-maglev --no-sparkplug']]) {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox', ...flags] });
  const p = await b.newPage(); p.on('pageerror', e => out.push('err ' + e));
  await p.goto('http://localhost:8000/tools/dtmp/t.html', { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction('window.OUT', { timeout: 300000 }).catch(() => out.push('timeout'));
  out.push('== ' + flags.join(' ') + ' ' + (await b.version()), await p.evaluate(() => window.OUT || ''));
  await b.close();
}
fs.writeFileSync('out/daily.txt', out.join('\n'));
console.log(out.join('\n'));
