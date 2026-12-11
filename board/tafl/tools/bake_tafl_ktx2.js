#!/usr/bin/env node
/* ネファタフルの3D盤（models/tafl.js）の盤面を、ルールごとに組み上げて KTX2（GPU圧縮）に焼く（2026-12-11）。
   出力: tafl/img/k/<look>-<rule>-{c,n,r}.ktx2（2048。色 ETC1S・法線 UASTC か ETC1S・粗さ/金属 ETC1S、ミップマップ込み、上下反転で保存）
   rule = n + ('e' 端で脱出) + (独自の初期配置のキー)：11 / 11etawlbwrdd / 9e / 7 / 7ardri
   使い方: NODE_PATH=$(npm root -g) node tafl/tools/bake_tafl_ktx2.js [look ...]   （Playwright の Chromium、npm で ktx2-encoder を一時フォルダに）
     NORMAL=uastc で法線を UASTC に（既定 ETC1S）。SIZE=1024 でスマホ用の <look>-<rule>-{c,n,r}-h.ktx2（1024）。RULES=11,7 で一部だけ。
   焼いたら models/tafl.js の KTX[look] に rule を並べ、KV を上げる。盤面の絵（gen_tafl3d.py）を変えたら焼き直す。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), OUT = path.join(ROOT, 'board/tafl/img/k');
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
const LOOKS = process.argv.slice(2).length ? process.argv.slice(2) : ['royal', 'mono', 'sami', 'steel', 'teak'];
const G = fs.readFileSync(path.join(ROOT, 'atlas/games/tafl.js'), 'utf8'), HOME = JSON.parse(/const HOME = (\{[^}]*\})/.exec(G)[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"'));
const homeOf = v => [...HOME[v]].map((c, i) => c === 'a' ? i : -1).filter(i => i >= 0);
const ALL = { '11': { n: 11 }, '11etawlbwrdd': { n: 11, edge: true, home: homeOf('tawlbwrdd'), key: 'tawlbwrdd' }, '9e': { n: 9, edge: true, key: 'tablut' }, '7': { n: 7 }, '7ardri': { n: 7, home: homeOf('ardri'), key: 'ardri' } };
const W = +(process.env.SIZE || 2048), RULES = process.env.RULES ? process.env.RULES.split(',') : Object.keys(ALL);
const PAGE = `<!doctype html><meta charset="utf-8"><body><script src="/atlas/vendor/three-r187-slim.min.js"></script><script src="/atlas/vendor/three-compat.js"></script>
<script src="/atlas/table3d.js"></script><script src="/atlas/tables3d.js"></script><script src="/atlas/models/tafl.js"></script>`;
(async () => {
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  const { chromium } = require('playwright');
  const b = await chromium.launch(), ctx = await b.newContext();
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 't.local') return r.abort();
    if (u.pathname === '/bake.html') return r.fulfill({ body: PAGE, headers: { 'content-type': 'text/html' } });
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), headers: { 'content-type': { '.js': 'application/javascript', '.webp': 'image/webp' }[path.extname(f)] || 'application/octet-stream' } }); });
  const pg = await ctx.newPage(); await pg.goto('http://t.local/bake.html'); await pg.waitForFunction(() => window.Table3D && Table3D.__taflCompose);
  for (const look of LOOKS) for (const rk of RULES) {
    const png = await pg.evaluate(([look, o, W]) => Table3D.__taflCompose(look, o, W).then(cv => cv.map(c => c.toDataURL('image/png'))), [look, ALL[rk], W]);
    for (const [i, k] of ['c', 'n', 'r'].entries()) {
      const buf = Buffer.from(png[i].split(',')[1], 'base64'), f = path.join(os.tmpdir(), `tk-${look}-${rk}-${k}.png`); fs.writeFileSync(f, buf);
      const dec = async () => { const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, f + '.raw']).toString()); return { data: new Uint8Array(fs.readFileSync(f + '.raw')), width: r[0], height: r[1] }; };
      const uastc = k === 'n' && process.env.NORMAL === 'uastc';
      const o = { imageDecoder: dec, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: k === 'c', isSetKTX2SRGBTransferFunc: k === 'c' };
      Object.assign(o, uastc ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2, isNormalMap: true } : { isUASTC: false, qualityLevel: 255, compressionLevel: 2 }, k === 'n' && !uastc ? { isNormalMap: true } : {});
      const t0 = Date.now(), out = await encodeToKTX2(new Uint8Array(buf), o);
      fs.writeFileSync(path.join(OUT, `${look}-${rk}-${k}${W < 2048 ? '-h' : ''}.ktx2`), out);
      console.log(look, rk, k, out.length, (Date.now() - t0) + 'ms');
    }
  }
  await b.close();
})();
