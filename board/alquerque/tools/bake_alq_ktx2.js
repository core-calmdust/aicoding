#!/usr/bin/env node
/* アルケルケの3D盤（atlas/models/alquerque.js）の盤面の絵を KTX2（GPU圧縮、ETC1S）にする（2026-12-11、同日 PC を 4096 に）。
   入力: PC の色・法線は /tmp/alq-src/3d-<look>-{c,n}.png（4096、gen_alq3d.py が ALQ_RES=2 で書く。場所は環境変数 ALQ_SRC）、
         PC の粗さは alquerque/img/3d-<look>-r.webp（2048）、スマホは 3d-<look>-{c,n,r}-h.webp（1024）— どれも gen_alq3d.py が作る
   出力: alquerque/img/k/<look>-{c,n,r}.ktx2（PC）と <look>-{c,n,r}-h.ktx2（スマホ）。色・法線は ETC1S、粗さ・金属は UASTC。ミップマップ込み・上下反転。色は sRGB、法線は normal_map
   エンコーダ: Basis Universal のコマンド basisu（npm の ktx2-encoder の WASM は約1200万画素までで 4096 を扱えない）。
     ない時は git clone https://github.com/BinomialLLC/basis_universal /tmp/bu && cd /tmp/bu && mkdir build && cd build && cmake .. && make basisu
     （できた /tmp/bu/bin/basisu を使う。別の場所なら環境変数 BASISU）
   使い方: node alquerque/tools/bake_alq_ktx2.js [look ...]
   盤面の絵を作り直したら、これも回して models/alquerque.js の KV を上げる。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), IMG = path.join(ROOT, 'board/alquerque/img'), OUT = path.join(IMG, 'k');
const SRC = process.env.ALQ_SRC || '/tmp/alq-src', BASISU = process.env.BASISU || '/tmp/bu/bin/basisu';
if (!fs.existsSync(BASISU)) { console.error('basisu がない: ' + BASISU + '（このファイル先頭の作り方を参照）'); process.exit(1); }
const LOOKS = process.argv.slice(2).length ? process.argv.slice(2) : ['cloister', 'alhambra', 'triangles', 'astrolabe', 'hardedge'];
fs.mkdirSync(OUT, { recursive: true });
const KS = (process.env.ALQ_MAPS || 'c,n,r').split(','), HS = (process.env.ALQ_SIZES || 'pc,phone').split(',').map(x => x === 'pc' ? '' : '-h');   // (ALQ_MAPS=r / ALQ_SIZES=phone: only those)
for (const look of LOOKS) for (const h of HS) for (const k of KS) {
  let f = !h && k !== 'r' ? path.join(SRC, `3d-${look}-${k}.png`) : path.join(IMG, `3d-${look}-${k}${h}.webp`);
  if (!fs.existsSync(f)) { console.error('ない: ' + f); process.exit(1); }
  if (f.endsWith('.webp')) {   // basisu does not read WebP: through a PNG
    const p = path.join(os.tmpdir(), `alq-${look}-${k}${h}.png`);
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2])', f, p]); f = p;
  }
  const out = path.join(OUT, `${look}-${k}${h}.ktx2`), t0 = Date.now();
  // the roughness / metalness in UASTC, the rest in ETC1S: ETC1S's 4×4 blocks turn the hard metal / matt edges (the inlaid lines) into
  // stairs a close look shows (こあ 2026-12-11「結構線がガクガクしてる」); UASTC keeps them smooth (up to 2 MB a board at 2048; phones keep ETC1S: their pixels are too small to show it, and their data is dear)
  const args = k === 'r' && !h ? ['-ktx2', '-uastc', '-uastc_level', '2', '-uastc_rdo_l', '1', '-ktx2_zstandard_level', '18', '-mipmap', '-y_flip', '-file', f, '-output_file', out]
    : ['-ktx2', '-etc1s', '-q', '255', '-comp_level', '2', '-mipmap', '-y_flip', '-file', f, '-output_file', out];
  if (k === 'c') args.push('-srgb'); else if (k === 'n') args.push('-normal_map'); else args.push('-linear');
  execFileSync(BASISU, args, { stdio: 'ignore' });
  console.log(look, k + h, '→', fs.statSync(out).size, (Date.now() - t0) + 'ms');
}
