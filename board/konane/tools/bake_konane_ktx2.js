#!/usr/bin/env node
/* コナネの3D盤（atlas/models/konane.js の焼いた4種）の盤面を KTX2（GPU圧縮）にする（2026-12-11）。
   入力: konane/tools/gen_konane3d.py が書き出す全寸の PNG（既定 /tmp/konane3d-png/3d-<look>-<n>-{c,n,r}.png、PNG=dir で変更）
   出力: konane/img/k/<look>-<n>-{c,n,r}.ktx2（高さ2048、PC）と -h.ktx2（高さ1024、スマホ）。色・法線・R=クリアコート/G=粗さ/B=金属 は
         ETC1S q255（PC の粗さ -r だけ UASTC＋zstd、2026-12-11）・ミップマップ込み・上下反転で保存（タフルと同じ。docs: claude/game-conventions-addendum.md「GPU圧縮テクスチャ」）
   使い方: NODE_PATH=$(npm root -g) node konane/tools/bake_konane_ktx2.js [look ...]   （npm で ktx2-encoder を一時フォルダに）
   盤面の絵を作り直したら焼き直し、models/konane.js の KV を上げる。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), OUT = path.join(ROOT, 'board/konane/img/k'), PNG = process.env.PNG || '/tmp/konane3d-png';
fs.mkdirSync(OUT, { recursive: true });
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
const LOOKS = process.argv.slice(2).length ? process.argv.slice(2) : ['alii', 'horizon', 'surf', 'heirloom'];
const NS = (process.env.NS || '6,8,10').split(','), MAPS = (process.env.MAPS || 'c,n,r').split(','), HALF = (process.env.HALF || '0,1').split(',').map(x => x === '1');   // (MAPS=r HALF=0: the PC's roughness only)
(async () => {
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  for (const look of LOOKS) for (const n of NS) for (const k of MAPS) for (const half of HALF) {
    const f = path.join(PNG, `3d-${look}-${n}-${k}.png`); if (!fs.existsSync(f)) { console.log('missing', f); continue; }
    const raw = f + (half ? '.h' : '') + '.raw';
    // decode (and halve, renormalising the normals) with PIL: RGBA bytes
    const dec = async () => { const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
import numpy as np
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB')
if sys.argv[3]=='1':
  im=im.resize((im.width//2//4*4, im.height//2), Image.LANCZOS)
  if sys.argv[4]=='n':
    a=np.asarray(im,np.float32)/127.5-1; a/=np.maximum(np.linalg.norm(a,axis=2,keepdims=True),1e-6); im=Image.fromarray(np.clip((a+1)*127.5+.5,0,255).astype(np.uint8))
im=im.convert('RGBA'); open(sys.argv[2],'wb').write(im.tobytes()); print(json.dumps(im.size))`, f, raw, half ? '1' : '0', k]).toString()); return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] }; };
    // the PC's roughness / clearcoat / metal map in UASTC (zstd): ETC1S's 4 × 4 blocks turn hard edges in it (brass and silver lines, the
    // gloss of the grain) into stairs a close look shows (こあ 2026-12-11「ガタつき」, as alquerque PR 5806); phones keep ETC1S everywhere
    const uastc = k === 'r' && !half;
    const o = Object.assign({ imageDecoder: dec, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: k === 'c', isSetKTX2SRGBTransferFunc: k === 'c' },
      uastc ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2 } : { isUASTC: false, qualityLevel: 255, compressionLevel: 2 });
    if (k === 'n') o.isNormalMap = true;
    const t0 = Date.now(), out = await encodeToKTX2(new Uint8Array(fs.readFileSync(f)), o);
    const name = `${look}-${n}-${k}${half ? '-h' : ''}.ktx2`; fs.writeFileSync(path.join(OUT, name), out); fs.unlinkSync(raw);
    console.log(name, out.length, (Date.now() - t0) + 'ms');
  }
})();
