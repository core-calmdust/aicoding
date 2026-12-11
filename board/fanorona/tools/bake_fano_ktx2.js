#!/usr/bin/env node
/* ファノロナの3D盤（atlas/models/fanorona.js の5種）の盤面を KTX2（GPU圧縮）にする（2026-12-11）。
   入力: fanorona/tools/gen_fano3d.py が書く /tmp/fano3d/<look>-<rule>-{c,n,r}.png（長辺2048）
   出力: fanorona/img/k/<look>-<rule>-{c,n,r}.ktx2（2048）と -h.ktx2（スマホ用 1024）… ETC1S（q255・ミップマップ込み・上下反転）
         fanorona/img/3d-<look>-<rule>-{c,n,r}.webp（1024、KTX2 が読めないときの代役）
   使い方: node fanorona/tools/bake_fano_ktx2.js [look ...]   （npm で ktx2-encoder を一時フォルダに。縮小は Python の Pillow）
   絵を作り直したら models/fanorona.js の KV（KTX2）と V（WebP）を上げる。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), IMG = path.join(ROOT, 'board/fanorona/img'), OUT = path.join(IMG, 'k'), SRC = process.env.FN_OUT || '/tmp/fano3d';
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
fs.mkdirSync(OUT, { recursive: true });
const LOOKS = process.argv.slice(2).length ? process.argv.slice(2) : ['stone', 'compo', 'lamba', 'palis', 'labra'];
const RULES = process.env.RULES ? process.env.RULES.split(',') : ['sivy', 'dimy', 'telo'];
// the half-size copy (normals put back to unit length) and the WebP stand-in, by Pillow
const HALF = `import sys, numpy as np
from PIL import Image
src, k, out, webp = sys.argv[1:5]
im = Image.open(src).convert('RGB'); h = im.resize((im.width // 2 // 4 * 4, im.height // 2 // 4 * 4), Image.LANCZOS)
if k == 'n':
    a = np.asarray(h, np.float32) / 127.5 - 1; a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6)
    h = Image.fromarray(np.clip((a + 1) * 127.5 + .5, 0, 255).astype(np.uint8))
h.save(out); h.save(webp, quality={'c': 90, 'n': 86, 'r': 90}[k], method=6)`;
(async () => {
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  const dec = f => async () => { const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, f + '.raw']).toString()); return { data: new Uint8Array(fs.readFileSync(f + '.raw')), width: r[0], height: r[1] }; };
  for (const look of LOOKS) for (const rule of RULES) for (const k of ['c', 'n', 'r']) {
    const f = path.join(SRC, `${look}-${rule}-${k}.png`); if (!fs.existsSync(f)) { console.log('missing', f); continue; }
    const fh = path.join(os.tmpdir(), `fnh-${look}-${rule}-${k}.png`);
    execFileSync('python3', ['-c', HALF, f, k, fh, path.join(IMG, `3d-${look}-${rule}-${k}.webp`)]);
    for (const [src, suf] of [[f, ''], [fh, '-h']]) {
      const o = { imageDecoder: dec(src), generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: k === 'c', isSetKTX2SRGBTransferFunc: k === 'c', isUASTC: false, qualityLevel: 255, compressionLevel: 2 };
      if (k === 'n') o.isNormalMap = true;
      const out = await encodeToKTX2(new Uint8Array(fs.readFileSync(src)), o);
      fs.writeFileSync(path.join(OUT, `${look}-${rule}-${k}${suf}.ktx2`), out);
      console.log(look, rule, k + suf, out.length);
    }
  }
})();
