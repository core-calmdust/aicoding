/* 顔の上の線・文字・模様の検査（2026-12-02、ユーザー指摘「顔に変な線が入って汚して見える」：インク瓶のラベルと INK の文字が目と口に重なっていた）。
   全キャラを描き、顔（目・口・ほっぺ）を外した絵で、顔の外接矩形を少し広げた楕円の中に
     ・顔の層以外の線・文字・模様（細部・飾り・柄・内側のステッチ）の不透明な画素
     ・地の色から大きく外れた画素（別の色の帯の境目、文字、濃い線）
   がどれだけあるかを数える。基準を超えたキャラを一覧にする（終了コード 1）。
   node tools/shared-chars/facecheck.js [--before] [--json OUT.json] [id,id,…]
     --before：顔の余白のルールを入れる前の描き方（draw の opt.noClear）で数える（直す前後の比較用） */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const before = process.argv.includes('--before'), out = arg('--json');
const only = process.argv.slice(2).find(a => !a.startsWith('--') && a !== out) ? process.argv.slice(2).find(a => !a.startsWith('--') && a !== out).split(',') : null;
// looked at one by one (2026-12-02): the colour change is the body's own edge / a hat brim next to the face, nothing on the face
const REVIEWED = new Set(['paidon', 'shiira', 'ikori', 'kiruru', 'karigura', 'garasupe', 'komarin']);
// limits: share of the face zone
const LIM = { lines: .012, off: .045 };
(async () => {
  const R = require(path.join(ROOT, 'shared', 'chars', 'roster.js'));
  const list = R.map((d, i) => Object.assign({ i }, d)).filter(d => !only || only.includes(d.id));
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('file://' + path.join(__dirname, 'render.html')); await page.waitForFunction(() => window.READY);
  await page.evaluate(() => {
    const raster = async (svg, hide, keep) => {
      const c = svg.cloneNode(true);
      c.setAttribute('width', 300); c.setAttribute('height', 300);
      c.querySelectorAll('[data-l]').forEach(g => { const l = g.getAttribute('data-l'); if ((hide && hide.includes(l)) || (keep && !keep.includes(l))) g.setAttribute('display', 'none'); });
      if (keep) [...c.children].forEach(e => { if (e.tagName !== 'defs' && e.tagName !== 'style' && !e.hasAttribute('data-l') && !e.querySelector('[data-l]')) e.setAttribute('display', 'none'); });
      const img = new Image(); img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode();
      const cv = document.createElement('canvas'); cv.width = cv.height = 300; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 300, 300); return x.getImageData(0, 0, 300, 300).data;
    };
    window.faceScore = async (D, noClear) => {
      const svgStr = await SCDraw.draw(D, { noClear }); document.body.innerHTML = svgStr; await document.fonts.ready;
      const svg = document.querySelector('svg'), Z = window.SC_LAST.zone;
      // the face's own box (eyes, mouth, cheeks; not the sleepy z's far off)
      const F = await raster(svg, null, ['face']);
      let l = 300, r = 0, t = 300, b = 0;
      for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) { const dx = (x - Z.x) / (Z.rx * 1.05), dy = (y - Z.y) / (Z.ry * 1.1); if (dx * dx + dy * dy > 1) continue; if (F[(y * 300 + x) * 4 + 3] > 60) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } }
      if (r <= l) return { none: true };
      const m = 7, ex = { x: (l + r) / 2, y: (t + b) / 2, rx: (r - l) / 2 + m, ry: (b - t) / 2 + m };
      const inZ = (x, y) => { const dx = (x - ex.x) / ex.rx, dy = (y - ex.y) / ex.ry; return dx * dx + dy * dy <= 1; };
      // lines, letters, patterns: the layers drawn over the felt
      const Lr = await raster(svg, null, ['st', 'det', 'deco', 'pat']);
      // the whole drawing without the face: colours far from the zone's own felt colour
      const A = await raster(svg, ['face']);
      const FL = await raster(svg, null, ['fill', 'patch']);   // the body's own felt (no capes, props, hats)
      let n = 0, lines = 0; const lum = [];
      for (let y = Math.floor(ex.y - ex.ry); y <= ex.y + ex.ry; y++) for (let x = Math.floor(ex.x - ex.rx); x <= ex.x + ex.rx; x++) {
        if (x < 0 || y < 0 || x >= 300 || y >= 300 || !inZ(x, y)) continue; const i = (y * 300 + x) * 4;
        if (A[i + 3] < 200) continue;
        // the body's own edge (a face close to the outline) is not a mark on the face: skip 5 px from the silhouette
        let edge = false; for (let dy = -5; dy <= 5 && !edge; dy += 1) for (let dx = -5; dx <= 5; dx += 1) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= 300 || yy >= 300 || FL[(yy * 300 + xx) * 4 + 3] < 120) { edge = true; break; } }
        if (edge) continue; n++;
        if (Lr[i + 3] > 90 && F[i + 3] < 60) lines++;
        lum.push([A[i], A[i + 1], A[i + 2]]);
      }
      if (!n) return { none: true };
      const med = [0, 1, 2].map(k => { const v = lum.map(p => p[k]).sort((a, b) => a - b); return v[v.length >> 1]; });
      const off = lum.filter(p => Math.abs(p[0] - med[0]) + Math.abs(p[1] - med[1]) + Math.abs(p[2] - med[2]) > 70).length;
      const per = {}; for (const l of ['st', 'det', 'deco', 'pat']) { const X = await raster(svg, null, [l]); let c = 0; for (let y = Math.floor(ex.y - ex.ry); y <= ex.y + ex.ry; y++) for (let x = Math.floor(ex.x - ex.rx); x <= ex.x + ex.rx; x++) { if (x < 0 || y < 0 || x >= 300 || y >= 300 || !inZ(x, y)) continue; const i = (y * 300 + x) * 4; if (X[i + 3] > 90 && F[i + 3] < 60) c++; } if (c) per[l] = c; }
      return { lines: lines / n, off: off / n, patched: window.SC_LAST.patched, per, ex, Z };
    };
  });
  const bad = [], rows = [];
  for (const d of list) {
    const s = await page.evaluate(([D, b]) => window.faceScore(D, b), [d, before]);
    if (s.none) continue;
    const hit = (s.lines > LIM.lines || s.off > LIM.off) && (before || !REVIEWED.has(d.id));
    rows.push({ id: d.id, i: d.i, b: d.b, lines: +s.lines.toFixed(4), off: +s.off.toFixed(4), patched: !!s.patched, hit, per: s.per, ex: s.ex, Z: s.Z });
    if (hit) bad.push(rows[rows.length - 1]);
  }
  await browser.close();
  if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 0));
  bad.sort((a, b) => (b.lines + b.off) - (a.lines + a.off)).forEach(x => console.log(`  ✗ ${x.id} (${x.b}) lines ${(x.lines * 100).toFixed(1)}% off-colour ${(x.off * 100).toFixed(1)}%`));
  console.log(`face check${before ? ' (before the rule)' : ''}: ${rows.length} characters, ${bad.length} with something on the face`);
  process.exit(bad.length ? 1 : 0);
})();
