// PETTANTAN! (Famicom): the title logo as dot art, from the arcade cabinet's own printed logo (bitbox/games/mochi/cab/
// cabinet.js logo(): bouncing letters, ink rim, white rim, candy fill with a gloss, the "!" with googly eyes and pop
// lines, the sweat drop). It is drawn small in a browser with marker colours in place of the gradients so every
// pixel can be told by its part, then written to tools/logo.json as rows of letters (tools/title.py colours them):
//   . nothing   k ink   w white   g candy gloss   p candy   y "!" gloss   o "!"   l pop line   b drop   h its gloss
// Run from the repository root after the cabinet logo changes:  node famicom/mochi/tools/logo-render.js
// (needs Playwright's Chromium; claude/mochi-famicom-spec.md §20)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.join(__dirname, 'logo.json');
// [lang, maxW, size, centre y] on a 256-wide canvas: the arcade's dotLogo sizes (236 wide on its 320 screen) scaled to
// the Famicom's 256, a little larger so the letters keep their shapes at this size
const JOBS = [['ja', 200, 42, 44], ['en', 200, 38, 44]];
const W = 256, H = 96;
const PAGE = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<script src="/bitbox/games/mochi/cab/art.js"></script><script src="/bitbox/games/mochi/cab/cabinet.js"></script>
<script>
window.ready = fetch('/bitbox/games/mochi/cab/cabinet.js').then(r => r.text()).then(s => {
  const a = s.indexOf('function logo('), b = s.indexOf('return sz;\\n}', a) + 12;
  const rep = (f, x, y) => { if (!f.includes(x)) throw new Error('logo() changed: ' + x); return f.replace(x, y); };
  let f = s.slice(a, b);
  f = rep(f, "const cols = [['#ff9cc0', '#ff3d6e', '#d81b52'], ['#ffe27a', '#ffb52e', '#f07a12']];", "const cols = [['#ff0000', '#ff0000', '#ff0000'], ['#00ff00', '#00ff00', '#00ff00']];");
  f = rep(f, "g.strokeStyle = '#ffd23f';", "g.strokeStyle = '#0000ff';");
  f = rep(f, "g.fillStyle = '#8fe0ff';", "g.fillStyle = '#00ffff';");
  f = rep(f, "g.fillStyle = '#fff'; g.beginPath(); g.arc(-d * 0.35", "g.fillStyle = '#ff00ff'; g.beginPath(); g.arc(-d * 0.35");
  const INK = '#2a1838', FDL = "'BB Dela', sans-serif", CAB = window.MOCHI_CAB;
  window.flatLogo = eval('(' + f + ')');
});
window.render = (lang, maxW, size, cy) => { const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H}; const g = c.getContext('2d');
  const CA = window.MOCHI_CAB, was = CA.lang; CA.lang = lang; try { window.flatLogo(g, ${W} / 2, cy, maxW, size); } finally { CA.lang = was; }
  return Array.from(g.getImageData(0, 0, ${W}, ${H}).data); };
</script></body></html>`;
// the marker colours (unpremultiplied); the gloss is 45% white over the fill
const KEYS = [['k', [0x2a, 0x18, 0x38]], ['w', [255, 255, 255]], ['p', [255, 0, 0]], ['g', [255, 115, 115]], ['o', [0, 255, 0]], ['y', [115, 255, 115]],
  ['l', [0, 0, 255]], ['b', [0, 255, 255]], ['h', [255, 0, 255]]];
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/logo.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); }
  const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
server.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('http://localhost:' + server.address().port + '/logo.html');
  await p.waitForFunction(() => window.MOCHI_CAB && window.MOCHI_CAB.ready, null, { timeout: 20000 });
  await p.evaluate(() => window.ready); await p.evaluate(() => document.fonts.ready);
  const out = {};
  for (const [lang, maxW, size, cy] of JOBS) {
    const d = await p.evaluate(a => window.render(...a), [lang, maxW, size, cy]);
    const rows = [];
    for (let y = 0; y < H; y++) {
      let s = '';
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, al = d[i + 3];
        if (al < 128) { s += '.'; continue; }
        const c = [0, 1, 2].map(k => d[i + k] * 255 / al); let best = null;
        // the edge between the ink and the white is grey: by its brightness, not by the nearest marker (a pink)
        if (Math.max(...c) - Math.min(...c) < 64) { s += c[0] + c[1] + c[2] > 3 * 150 ? 'w' : 'k'; continue; }
        for (const [ch, q] of KEYS) { const e = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (!best || e < best[0]) best = [e, ch]; }
        s += best[1];
      }
      rows.push(s);
    }
    // trim to the logo's box
    const used = rows.map(r => /[^.]/.test(r)); const y0 = used.indexOf(true), y1 = used.lastIndexOf(true) + 1;
    let x0 = W, x1 = 0; rows.slice(y0, y1).forEach(r => { const a = r.search(/[^.]/), z = r.length - r.split('').reverse().join('').search(/[^.]/); if (a >= 0) { x0 = Math.min(x0, a); x1 = Math.max(x1, z); } });
    out[lang] = { x: x0, y: y0, rows: rows.slice(y0, y1).map(r => r.slice(x0, x1)) };
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/","/g, '",\n"').replace(/\["/g, '[\n"') + '\n');
  console.log('wrote', OUT, Object.entries(out).map(([k, v]) => `${k} ${v.rows[0].length}x${v.rows.length} at ${v.x},${v.y}`).join('; '));
  await b.close(); server.close();
});
