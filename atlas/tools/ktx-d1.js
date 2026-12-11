/* PC の段階読み込み用の写し（2026-12-11 ユーザー「PCの通信量を最適化」）
   node atlas/tools/ktx-d1.js            … KTX_IMG / KTX_TEX の PC 用の大きな絵に <名前>-d1.ktx2（いちばん細かい段を除いたもの）を作り、
                                            一覧（ktximg.json / ktxtex.json）に d:1 を付ける（そのあと img-ktx2.js write・tex-ktx2.js write）
   PC はまず -d1 を読み（画素はもとの絵の2段目以下とまったく同じ。通信量は約1/4）、盤が大きく映って細かい段が要るときだけ
   もとの絵を読む（table3d.js ktxUp）。対象：長辺 1024 以上・縦横比 2.5 以下・最も細かい段が 150KB 以上。半分の大きさが4の倍数に
   ならない絵（WebGL の圧縮テクスチャの決まり）は、UASTC なら縮めて作り直し、ETC1S なら作らない。
   各ゲームの焼いた盤（tafl・konane・alquerque・fanorona の img/k、Table3D.ktx2 で読む）にも作り、table3d.js の KTX_D1 に書く。 */
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '../..'), TEX = path.join(ROOT, 'atlas/img/tex');
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
const { read, write } = require(path.join(tmp, 'node_modules/ktx-parse'));
const ktxFile = key => key.replace(/[^A-Za-z0-9_.-]/g, ch => '_' + ch.charCodeAt(0).toString(16));
const MIN_DIM = 1024, MAX_ASPECT = 2.5, MIN_L0 = 150000;
let decodeP = null;
function decoder() {   // the site's own transcoder, level 0 → RGBA (rows bottom-up, as stored)
  if (decodeP) return decodeP;
  const vm = require('vm'), D = path.join(ROOT, 'atlas/vendor/basis/'), sb = { console, WebAssembly, performance, TextDecoder, setTimeout, clearTimeout };
  sb.self = sb; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(D + 'basis_transcoder.js', 'utf8') + ';this.BASIS=BASIS;', sb);
  return (decodeP = sb.BASIS({ wasmBinary: fs.readFileSync(D + 'basis_transcoder.wasm') }).then(M => { M.initializeBasis(); return M; }));
}
async function decode(buf) {
  const M = await decoder(), f = new M.KTX2File(new Uint8Array(buf)), w = f.getWidth(), h = f.getHeight();
  f.startTranscoding(); const n = f.getImageTranscodedSizeInBytes(0, 0, 0, 13), d = new Uint8Array(n);
  f.transcodeImage(d, 0, 0, 0, 13, 0, -1, -1); f.close(); f.delete(); return { w, h, data: d };
}
function slice(k) {   // drop level 0 (UASTC + zstd: the levels stand alone; ETC1S: also the level's slice descriptions in the global data)
  const per = Math.max(1, k.layerCount) * k.faceCount * Math.max(1, k.pixelDepth);
  k.levels = k.levels.slice(1); k.levelCount = k.levels.length;
  k.pixelWidth = Math.max(1, k.pixelWidth >> 1); k.pixelHeight = Math.max(1, k.pixelHeight >> 1);
  if (k.globalData && k.globalData.imageDescs) k.globalData.imageDescs = k.globalData.imageDescs.slice(per);
  if (k.supercompressionScheme === 2) { const z = require('zlib');   // (zstd at its highest level: the same pixels, about 7% smaller)
    for (const L of k.levels) { const c = z.zstdCompressSync(z.zstdDecompressSync(L.levelData), { params: { [z.constants.ZSTD_c_compressionLevel]: 22 } });
      if (c.length < L.levelData.length) { L.levelData = new Uint8Array(c); L.uncompressedByteLength = L.uncompressedByteLength; } } }
  return write(k);
}
async function reencode(buf, k) {   // UASTC whose half size is not a multiple of 4: level 0 shrunk to one, encoded as the original was
  const enc = (await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'))).encodeToKTX2;
  const d = await decode(buf), w = d.w, h = d.h, W = Math.max(4, Math.round(w / 8) * 4), H = Math.max(4, Math.round(h / 8) * 4);
  const src = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) src.set(d.data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  const out = new Uint8Array(W * H * 4);   // box-filtered shrink (area average)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = x * w / W, x1 = (x + 1) * w / W, y0 = y * h / H, y1 = (y + 1) * h / H, s = [0, 0, 0, 0]; let a = 0;
    for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
      const wy = Math.min(yy + 1, y1) - Math.max(yy, y0), wx = Math.min(xx + 1, x1) - Math.max(xx, x0), q = wx * wy, i = (yy * w + xx) * 4;
      for (let c = 0; c < 4; c++) s[c] += src[i + c] * q; a += q; }
    for (let c = 0; c < 4; c++) out[(y * W + x) * 4 + c] = Math.round(s[c] / a); }
  const lin = k.dataFormatDescriptor[0].transferFunction !== 2;
  return enc(new Uint8Array(4), { imageDecoder: async () => ({ width: W, height: H, data: out }), generateMipmap: true, isYFlip: true, isKTX2File: true,
    isPerceptual: !lin, isSetKTX2SRGBTransferFunc: !lin, isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2 });
}
const GAME_DIRS = ['board/tafl/img/k', 'board/konane/img/k', 'board/alquerque/img/k', 'board/fanorona/img/k'];
async function one(f, d1) {   // f's -d1 copy (made if missing or older), or null when f is not worth one
  const buf = fs.readFileSync(f), k = read(new Uint8Array(buf)), w = k.pixelWidth, h = k.pixelHeight;
  if (Math.max(w, h) < MIN_DIM || Math.max(w, h) / Math.min(w, h) > MAX_ASPECT || k.levels[0].levelData.length < MIN_L0) { if (fs.existsSync(d1)) fs.unlinkSync(d1); return null; }
  let out = null;
  if (fs.existsSync(d1) && fs.statSync(d1).mtimeMs >= fs.statSync(f).mtimeMs) out = fs.readFileSync(d1);
  else if ((w >> 1) % 4 === 0 && (h >> 1) % 4 === 0) out = slice(k);
  else if (k.supercompressionScheme === 2) out = await reencode(buf, k);
  if (!out) { if (fs.existsSync(d1)) fs.unlinkSync(d1); return null; }
  if (!fs.existsSync(d1) || fs.statSync(d1).mtimeMs < fs.statSync(f).mtimeMs) fs.writeFileSync(d1, out);
  return out;
}
(async () => {
  const lists = [['ktximg.json', k => path.join(ROOT, k + '.ktx2')], ['ktxtex.json', k => path.join(TEX, 'x', ktxFile(k) + '.ktx2')]];
  let n = 0, full = 0, first = 0;
  for (const [lf, fileOf] of lists) {
    const L = JSON.parse(fs.readFileSync(path.join(TEX, lf), 'utf8'));
    for (const key of Object.keys(L)) {
      const e = L[key], f = fileOf(key), d1 = f.replace(/\.ktx2$/, '-d1.ktx2');
      delete e.d;
      if (/-h$/.test(key) || !fs.existsSync(f)) { if (fs.existsSync(d1)) fs.unlinkSync(d1); continue; }
      const out = await one(f, d1); if (!out) continue;
      e.d = 1; n++; full += fs.statSync(f).size; first += out.length;
    }
    fs.writeFileSync(path.join(TEX, lf), '{\n' + Object.keys(L).sort().map(k => JSON.stringify(k) + ': ' + JSON.stringify(L[k])).join(',\n') + '\n}\n');
  }
  // the games' own baked boards (<game>/img/k, read with Table3D.ktx2): the same copies, and their list in table3d.js KTX_D1
  const G = [];
  for (const dir of GAME_DIRS) {
    const D = path.join(ROOT, dir); if (!fs.existsSync(D)) continue;
    for (const fn of fs.readdirSync(D).sort()) {
      if (!/\.ktx2$/.test(fn) || /-(h|d1)\.ktx2$/.test(fn)) continue;
      const f = path.join(D, fn), d1 = f.replace(/\.ktx2$/, '-d1.ktx2'), out = await one(f, d1);
      if (out) { G.push(dir + '/' + fn.replace(/\.ktx2$/, '')); n++; full += fs.statSync(f).size; first += out.length; }
    }
  }
  const T3 = path.join(ROOT, 'atlas/table3d.js'), s3 = fs.readFileSync(T3, 'utf8'), A = '/*KTXD1*/', i = s3.indexOf(A), j = s3.indexOf(A, i + 1);
  fs.writeFileSync(T3, s3.slice(0, i + A.length) + JSON.stringify(G) + s3.slice(j));
  console.log(`d1: ${n} 枚、もとの絵 ${(full / 1e6).toFixed(1)}MB → 最初に読む写し ${(first / 1e6).toFixed(1)}MB`);
})();
