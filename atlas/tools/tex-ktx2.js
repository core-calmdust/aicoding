#!/usr/bin/env node
/* 焼いた絵（atlas/img/tex/b/<key>.webp）の GPU圧縮版（KTX2、ETC1S・ミップマップ込み・上下反転）を作る（2026-12-11）。
   出力: atlas/img/tex/x/<key>.ktx2 と、スマホ用（img/tex/b に半分の -h.webp がある鍵）の <key>-h.ktx2。table3d.js の KTX_TEX に key → 版 を足すと、その絵はこちらを読む（読めなければ WebP）。
   使い方: Q=128 node atlas/tools/tex-ktx2.js tbl2-oak tbl2-floor …   （Q: ETC1S の品質 1–255、既定 255。部屋の木目・ラグは 128 で見た目の差なし）   （npm で ktx2-encoder を一時フォルダに。Python の Pillow で WebP を開く）
   焼いた絵を作り直したら（texbake）、これも作り直して KTX_TEX の版を上げる。
   絵の中に別の絵として描かれる鍵（tbl2-sbw のように他の絵の材料になるもの）には使わない（KTX2 は描き込めない）。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
(async () => {
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  for (const key of process.argv.slice(2)) for (const h of ['', '-h']) {
    const f = path.join(ROOT, 'atlas/img/tex/b', key.replace(/[^A-Za-z0-9_.-]/g, ch => '_' + ch.charCodeAt(0).toString(16)) + h + '.webp'), raw = path.join(os.tmpdir(), 'tk-' + key + '.raw');
    if (!fs.existsSync(f)) continue;
    const dec = async () => { const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, raw]).toString()); return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] }; };
    const out = await encodeToKTX2(new Uint8Array(fs.readFileSync(f)), { imageDecoder: dec, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, isUASTC: false, qualityLevel: +(process.env.Q || 255), compressionLevel: 2 });
    fs.writeFileSync(path.join(ROOT, 'atlas/img/tex/x', key + h + '.ktx2'), out);
    console.log(key + h, fs.statSync(f).size, '→', out.length);
  }
})();
