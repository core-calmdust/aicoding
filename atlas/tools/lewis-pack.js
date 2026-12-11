#!/usr/bin/env node
/* 所蔵品「ルイス島のチェス駒」の3Dスキャン（atlas/museum/glb/lewis-*.glb）を、見た目を変えずに軽くした形に書き出す（2026-12-11 ユーザー「圧縮→お願いします」）。
   出力（atlas/museum/glb/）:
     lewis-<name>.geo        形：位置・法線・UV を 16bit に量子化（駒の大きさに対して 1.5µm・法線 0.003°・UV 1/65535 の差＝見えない）と三角形の番号
                             [u32 'LWG1', u32 頂点数, u32 番号数, f32×3 位置の最小, f32×3 位置の幅, f32×2 UV の最小, f32×2 UV の幅,
                              u16×3×n 位置, i16×3×n 法線, u16×2×n UV, u16|u32×m 番号]（リトルエンディアン）
     lewis-<name>-c|n|o.ktx2 色（sRGB）・法線・遮蔽/粗さ/金属の絵の GPU圧縮版（glTF の向き＝上下反転なし、ミップマップ込み）。
                             ETC1S（品質255）で元の絵との差が大きいもの（PSNR が色 33dB・それ以外 30dB 未満）は UASTC（RDO・zstd）。
   GLB はそのまま残す（KTX2 が読めない端末・?noktx はこれを読む：atlas/museum/ex/lewis.js）。
   使い方: node atlas/tools/lewis-pack.js   （npm で ktx2-encoder を一時フォルダに、Python の Pillow で JPEG を開く） */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), DIR = path.join(ROOT, 'atlas/museum/glb'), NAMES = ['king', 'queen', 'bishop', 'knight', 'castle', 'pawn'];
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
function rgba(buf) {   // JPEG/PNG bytes → { data, width, height } (rows top-down)
  const f = path.join(os.tmpdir(), 'lw-' + process.pid), raw = f + '.raw'; fs.writeFileSync(f, buf);
  const r = JSON.parse(execFileSync('python3', ['-I', '-c', `import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA'); open(sys.argv[2],'wb').write(im.tobytes()); print(json.dumps(im.size))`, f, raw]).toString());
  return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] };
}
let decMod;
async function decode(buf) {
  if (!decMod) { const vm = require('vm'), D = path.join(ROOT, 'atlas/vendor/basis/'), sb = { console, WebAssembly, performance, TextDecoder, setTimeout, clearTimeout };
    sb.self = sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(D + 'basis_transcoder.js', 'utf8') + ';this.BASIS=BASIS;', sb);
    decMod = sb.BASIS({ wasmBinary: fs.readFileSync(D + 'basis_transcoder.wasm') }).then(M => { M.initializeBasis(); return M; }); }
  const M = await decMod, f = new M.KTX2File(new Uint8Array(buf)); f.startTranscoding();
  const out = new Uint8Array(f.getImageTranscodedSizeInBytes(0, 0, 0, 13)); f.transcodeImage(out, 0, 0, 0, 13, 0, -1, -1); f.close(); f.delete(); return out;
}
const psnr = (a, b) => { let se = 0, n = 0; for (let i = 0; i < a.length; i++) { if ((i & 3) === 3) continue; const d = a[i] - b[i]; se += d * d; n++; } return se ? 10 * Math.log10(65025 / (se / n)) : 99; };
let enc;
async function encode(im, lin, mode, normal) {
  if (!enc) { if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
    enc = (await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'))).encodeToKTX2; }
  const o = { imageDecoder: async () => im, generateMipmap: true, isYFlip: false, isKTX2File: true, isPerceptual: !lin, isSetKTX2SRGBTransferFunc: !lin, isNormalMap: !!normal };
  Object.assign(o, mode === 'uastc' ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2 } : { isUASTC: false, qualityLevel: 255, compressionLevel: 2 });
  const out = await enc(new Uint8Array(4), o); return { out, q: psnr(im.data, await decode(out)) };
}
(async () => {
  let before = 0, after = 0;
  for (const name of NAMES) {
    const buf = fs.readFileSync(path.join(DIR, 'lewis-' + name + '.glb')), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), jl = dv.getUint32(12, true);
    const j = JSON.parse(buf.slice(20, 20 + jl).toString()), bin = 20 + jl + 8, p = j.meshes[0].primitives[0], m = j.materials[0];
    const view = i => { const v = j.bufferViews[i]; return buf.slice(bin + (v.byteOffset || 0), bin + (v.byteOffset || 0) + v.byteLength); };
    const acc = (i, T, n) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], o = bin + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(buf.buffer.slice(buf.byteOffset + o, buf.byteOffset + o + a.count * n * T.BYTES_PER_ELEMENT)); };
    const pos = acc(p.attributes.POSITION, Float32Array, 3), nor = acc(p.attributes.NORMAL, Float32Array, 3), uv = acc(p.attributes.TEXCOORD_0, Float32Array, 2), ia = j.accessors[p.indices], idx = acc(p.indices, ia.componentType === 5125 ? Uint32Array : Uint16Array, 1);
    const n = pos.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], umn = [1e9, 1e9], umx = [-1e9, -1e9];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i * 3 + k]); mx[k] = Math.max(mx[k], pos[i * 3 + k]); } for (let k = 0; k < 2; k++) { umn[k] = Math.min(umn[k], uv[i * 2 + k]); umx[k] = Math.max(umx[k], uv[i * 2 + k]); } }
    const sz = mx.map((v, k) => (v - mn[k]) || 1), usz = umx.map((v, k) => (v - umn[k]) || 1), big = idx.BYTES_PER_ELEMENT === 4;
    const head = 4 * 3 + 4 * 10, body = n * 6 + n * 6 + n * 4 + idx.length * (big ? 4 : 2), out = Buffer.alloc(head + body + 3 & ~3), w = new DataView(out.buffer);
    w.setUint32(0, 0x3147574c, true); w.setUint32(4, n, true); w.setUint32(8, idx.length | (big ? 0x80000000 : 0), true);
    [...mn, ...sz, ...umn, ...usz].forEach((v, k) => w.setFloat32(12 + k * 4, v, true));
    let o = head; let err = 0, nerr = 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = Math.round((pos[i * 3 + k] - mn[k]) / sz[k] * 65535); w.setUint16(o, q, true); o += 2; err = Math.max(err, Math.abs(mn[k] + q / 65535 * sz[k] - pos[i * 3 + k])); }
    for (let i = 0; i < n; i++) { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { const q = Math.round(nor[i * 3 + k] / l * 32767); w.setInt16(o, q, true); o += 2; nerr = Math.max(nerr, Math.abs(q / 32767 - nor[i * 3 + k] / l)); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { w.setUint16(o, Math.round((uv[i * 2 + k] - umn[k]) / usz[k] * 65535), true); o += 2; }
    for (let i = 0; i < idx.length; i++) { if (big) { w.setUint32(o, idx[i], true); o += 4; } else { w.setUint16(o, idx[i], true); o += 2; } }
    fs.writeFileSync(path.join(DIR, 'lewis-' + name + '.geo'), out);
    const line = [`${name}: geo ${(out.length / 1024).toFixed(0)}KB (pos err ${(err * 1e6).toFixed(2)}µm of ${(Math.max(...sz) * 100).toFixed(1)}cm, normal ${nerr.toExponential(1)})`];
    let tot = out.length;
    const src = t => j.textures[t.index].source;
    for (const [k, t, lin, normal] of [['c', m.pbrMetallicRoughness.baseColorTexture, false, false], ['n', m.normalTexture, true, true], ['o', m.pbrMetallicRoughness.metallicRoughnessTexture, true, false]]) {
      const im = rgba(view(j.images[src(t)].bufferView)); let r = await encode(im, lin, 'etc1s', normal), mode = 'etc1s';
      if (r.q < (lin ? 30 : 33)) { const u = await encode(im, lin, 'uastc', normal); if (u.q > r.q + 2) { r = u; mode = 'uastc'; } }
      fs.writeFileSync(path.join(DIR, `lewis-${name}-${k}.ktx2`), r.out); tot += r.out.length;
      line.push(`${k} ${im.width}² ${mode} ${(r.out.length / 1024).toFixed(0)}KB ${r.q.toFixed(1)}dB`);
    }
    before += buf.length; after += tot; console.log(line.join(' · ') + ` — ${(buf.length / 1024).toFixed(0)}KB → ${(tot / 1024).toFixed(0)}KB`);
  }
  console.log(`all: ${(before / 1048576).toFixed(2)}MB → ${(after / 1048576).toFixed(2)}MB`);
})();
