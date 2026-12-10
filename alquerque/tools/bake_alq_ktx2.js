#!/usr/bin/env node
/* アルケルケの3D盤（atlas/models/alquerque.js）の盤面の絵を KTX2（GPU圧縮）にする（2026-12-11）。
   入力: alquerque/img/3d-<look>-{c,n,r}.webp（2048）と -h.webp（1024、スマホ）— gen_alq3d.py が作る
   出力: alquerque/img/k/<look>-{c,n,r}.ktx2 と <look>-{c,n,r}-h.ktx2（ETC1S・ミップマップ込み・上下反転。色は sRGB、法線は isNormalMap）
   使い方: node alquerque/tools/bake_alq_ktx2.js [look ...]   （npm で ktx2-encoder を一時フォルダに。Python の Pillow で WebP を開く）
   盤面の絵を作り直したら、これも回して models/alquerque.js の KV を上げる。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), IMG = path.join(ROOT, 'alquerque/img'), OUT = path.join(IMG, 'k');
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
const LOOKS = process.argv.slice(2).length ? process.argv.slice(2) : ['cloister', 'alhambra', 'triangles', 'astrolabe', 'shagreen'];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  for (const look of LOOKS) for (const h of ['', '-h']) for (const k of ['c', 'n', 'r']) {
    const f = path.join(IMG, `3d-${look}-${k}${h}.webp`), raw = path.join(os.tmpdir(), `alq-${look}-${k}${h}.raw`);
    const dec = async () => { const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, raw]).toString()); return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] }; };
    const o = { imageDecoder: dec, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: k === 'c', isSetKTX2SRGBTransferFunc: k === 'c', isUASTC: false, qualityLevel: 255, compressionLevel: 2 };
    if (k === 'n') o.isNormalMap = true;
    const t0 = Date.now(), out = await encodeToKTX2(new Uint8Array(fs.readFileSync(f)), o);
    fs.writeFileSync(path.join(OUT, `${look}-${k}${h}.ktx2`), out);
    console.log(look, k + h, fs.statSync(f).size, '→', out.length, (Date.now() - t0) + 'ms');
  }
})();
