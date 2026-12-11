#!/usr/bin/env node
/* 3D の盤・駒の絵（THREE.TextureLoader で読む .webp）の GPU圧縮版（KTX2）を作る（2026-12-11 ユーザー「全てのゲームで同様の対応を」）。
   出力: 絵の隣に <name>.ktx2（同じ大きさ、ミップマップ込み・上下反転で保存）。512 以上でスマホ用の絵（-h.webp）がないものは
   スマホ用に 1024 に収めた <name>-h.ktx2（品質128）も作る（「スマホは全部1024」）。atlas/table3d.js の KTX_IMG に「パス → 絵の版:圧縮版の版(:h)」を書く。
   読み込み側は何も変えなくてよい：TextureLoader が KTX_IMG にある絵を、頼まれた版（?v=）が同じときだけ KTX2 で読む
   （絵を描き直して ?v= を上げたら、もう一度これを回すまでは今までどおり WebP を読む）。
   形式：ETC1S（品質255。スマホ用の絵・写しは品質128、崩れるときは255）。焼いた後に元の絵と比べ、細かい金粉・金線・文字などで差が大きい絵（PSNR が色 33dB・法線や粗さ 30dB 未満）は
   UASTC（RDO・zstd）にする（蒔絵・唐草・宝石の凹凸など）。
   一覧は atlas/img/tex/ktximg.json（パス → { v: 絵の版, lin: 色でない絵（法線・粗さ・凹凸）, mode, k, h, sha: 元の絵の sha1, psnr }）。
   使い方（npm で ktx2-encoder を一時フォルダに。Python の Pillow で WebP を開く）:
     node atlas/tools/img-ktx2.js add images/atlas/shogi3d/end-makie.webp?v=19 …   絵を足して焼く（?v= は読み込み側の版。lin は名前から推定、+lin / +srgb で指定）
     node atlas/tools/img-ktx2.js all          一覧の絵で、元の絵が変わったもの・KTX2 がないものを焼き直す（FORCE=1 で全部）
     node atlas/tools/img-ktx2.js ver <path> <v> 読み込み側の版だけ上げたとき（絵は同じ）
     node atlas/tools/img-ktx2.js redo <path> …  一覧の絵を焼き直す（拡張子なし）
     node atlas/tools/img-ktx2.js check        元の絵が変わったのに焼き直していないものを並べる
     node atlas/tools/img-ktx2.js write        一覧から table3d.js の KTX_IMG を書き直す（add / all / ver の後は自動）
   並列: NOBAKE=1 … add で一覧に足すだけ → SHARD=i/n … all を並べて回す → write。 */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), LIST = path.join(ROOT, 'atlas/img/tex/ktximg.json'), T3 = path.join(ROOT, 'atlas/table3d.js');
const tmp = path.join(os.tmpdir(), 'ktx2-encoder-0.6');
const MIN_PSNR = +(process.env.MIN_PSNR || 33), MIN_LIN = +(process.env.MIN_LIN || 30);   // ETC1S below this (dB, against the picture; colours / the rest) → UASTC
// phones (the -h pictures and copies): UASTC only for what ETC1S really spoils (gold dust, jewels' relief: below 28 / 26 dB) — a UASTC picture is
// 3〜5× the bytes, and the phones' download stays about that of the WebP pictures (2026-12-11「通信量を下げつつ」)
const PH_PSNR = +(process.env.PH_PSNR || 28), PH_LIN = +(process.env.PH_LIN || 26);
// PC roughness / metal maps (-m, -r, -rb, -rough): always UASTC — ETC1S rounds them by 4 × 4 blocks and the reflections along inlay and
// gilt lines step into jags (アルケルケ PR 5806, 2026-12-11). Phones as above.
const RM = /-(m|r|rb|rough)$/;
const readList = () => fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
const saveList = L => fs.writeFileSync(LIST, '{\n' + Object.keys(L).sort().map(k => JSON.stringify(k) + ': ' + JSON.stringify(L[k])).join(',\n') + '\n}\n');
const sha = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
const LIN = /-(m|n|r|sn|sr|rb|nm|rough|bump|ao|h?n)$/;   // normal / roughness / bump pictures (not colours)

function rgba(f, half) {   // → { data, width, height } (rows top-down)
  // (sides rounded to a multiple of 4: WebGL refuses a compressed level 0 that is not — WEBGL_compressed_texture_s3tc)
  const raw = path.join(os.tmpdir(), 'ik-' + process.pid + '.raw');
  const r = JSON.parse(execFileSync('python3', ['-c', `import sys,json
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA')
if sys.argv[3]=='1':
  k=min(1,1024/max(im.size)); im=im.resize((max(4,round(im.width*k)),max(4,round(im.height*k))),Image.LANCZOS)
w,h=(max(4,round(im.width/4)*4),max(4,round(im.height/4)*4))
if (w,h)!=im.size: im=im.resize((w,h),Image.LANCZOS)
open(sys.argv[2],'wb').write(im.tobytes());print(json.dumps(im.size))`, f, raw, half ? '1' : '0']).toString());
  return { data: new Uint8Array(fs.readFileSync(raw)), width: r[0], height: r[1] };
}
let decMod;
async function decode(buf) {   // KTX2 → level 0 RGBA (rows bottom-up: baked with isYFlip)
  if (!decMod) {
    const vm = require('vm'), D = path.join(ROOT, 'atlas/vendor/basis/'), sb = { console, WebAssembly, performance, TextDecoder, setTimeout, clearTimeout };
    sb.self = sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(D + 'basis_transcoder.js', 'utf8') + ';this.BASIS=BASIS;', sb);
    decMod = sb.BASIS({ wasmBinary: fs.readFileSync(D + 'basis_transcoder.wasm') }).then(M => { M.initializeBasis(); return M; });
  }
  const M = await decMod, f = new M.KTX2File(new Uint8Array(buf)); f.startTranscoding();
  const out = new Uint8Array(f.getImageTranscodedSizeInBytes(0, 0, 0, 13)); f.transcodeImage(out, 0, 0, 0, 13, 0, -1, -1); f.close(); f.delete();
  return out;
}
function psnr(src, dec, w, h) {   // RGB (+ alpha where the picture has any), dec bottom-up
  let se = 0, n = 0, alpha = false;
  for (let i = 3; i < src.length; i += 4) if (src[i] < 250) { alpha = true; break; }
  for (let y = 0; y < h; y++) { const a = y * w * 4, b = (h - 1 - y) * w * 4;
    for (let x = 0; x < w * 4; x++) { if ((x & 3) === 3 && !alpha) continue; const d = src[a + x] - dec[b + x]; se += d * d; n++; } }
  return se ? 10 * Math.log10(255 * 255 / (se / n)) : 99;
}
async function encodeOne(enc, file, lin, mode, half, q) {
  const im = rgba(file, half), o = { imageDecoder: async () => im, generateMipmap: true, isYFlip: true, isKTX2File: true, isPerceptual: !lin, isSetKTX2SRGBTransferFunc: !lin, isNormalMap: /-(n|sn|nm)$/.test(file.replace(/(-h)?\.webp$/, '')) };
  Object.assign(o, mode === 'uastc' ? { isUASTC: true, needSupercompression: true, enableRDO: true, rdoQualityLevel: 1, uastcLDRQualityLevel: 2 } : { isUASTC: false, qualityLevel: q || 255, compressionLevel: 2 });
  const out = await enc(new Uint8Array(4), o);
  return { out, q: psnr(im.data, await decode(out), im.width, im.height), w: im.width, h: im.height };
}
// a phone picture: ETC1S at quality 128 (2〜4割軽く、PSNR は 1dB ほど下がるだけ: the phones' download about that of the WebP pictures),
// 255 where that loses too much, UASTC only for a colour picture below PH_PSNR (a normal / roughness / bump map: ETC1S — a UASTC one
// was up to 0.8 MB on a phone for no difference seen there)
async function encodePhone(enc, file, lin, half) {
  let r = await encodeOne(enc, file, lin, 'etc1s', half, 128); r.mode = 'etc1s';
  if (r.q < (lin ? PH_LIN : PH_PSNR) + 1) { const r2 = await encodeOne(enc, file, lin, 'etc1s', half, 255); if (r2.q > r.q) { r = r2; r.mode = 'etc1s'; } }
  if (!lin && r.q < PH_PSNR && process.env.NOUASTC !== '1') { const u = await encodeOne(enc, file, lin, 'uastc', half); if (u.q > r.q + 2) { r = u; r.mode = 'uastc'; } }
  return r;
}
async function bake(L, keys) {
  if (!fs.existsSync(path.join(tmp, 'node_modules/ktx2-encoder/package.json'))) { fs.mkdirSync(tmp, { recursive: true }); execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', 'ktx2-encoder@0.6.0'], { stdio: 'inherit' }); }
  const { encodeToKTX2 } = await import(path.join(tmp, 'node_modules/ktx2-encoder/dist/node/index.js'));
  const [si, sn] = (process.env.SHARD || '0/1').split('/').map(Number);
  for (const [j, key] of keys.entries()) {
    if (j % sn !== si) continue;
    const e = L[key], src = path.join(ROOT, key + '.webp'), t0 = Date.now();
    let r;
    if (key.endsWith('-h')) { r = await encodePhone(encodeToKTX2, src, e.lin); e.mode = r.mode; }   // (a phone picture of its own)
    else if (RM.test(key) && process.env.NOUASTC !== '1') { r = await encodeOne(encodeToKTX2, src, e.lin, 'uastc'); e.mode = 'uastc'; }   // (PC roughness / metal: always UASTC)
    else {
      r = await encodeOne(encodeToKTX2, src, e.lin, 'etc1s'); e.mode = 'etc1s';
      if (r.q < (e.lin ? MIN_LIN : MIN_PSNR) && process.env.NOUASTC !== '1') {   // (fine gold dust and lines, the jewels' relief: the higher quality)
        const u = await encodeOne(encodeToKTX2, src, e.lin, 'uastc');
        if (u.q > r.q + 2) { r = u; e.mode = 'uastc'; }
      }
    }
    fs.writeFileSync(path.join(ROOT, key + '.ktx2'), r.out);
    e.psnr = +r.q.toFixed(1);
    // phones: their own copy (fit in 1024, ETC1S 128) of a picture of 512 or more that has no phone picture (-h.webp) of its own
    e.h = Math.max(r.w, r.h) >= 512 && !key.endsWith('-h') && !fs.existsSync(path.join(ROOT, key + '-h.webp'));
    let hs = 0;
    if (e.h) {
      const rh = await encodePhone(encodeToKTX2, src, e.lin, true);
      fs.writeFileSync(path.join(ROOT, key + '-h.ktx2'), rh.out); hs = rh.out.length;
    }
    else if (fs.existsSync(path.join(ROOT, key + '-h.ktx2')) && !L[key + '-h']) fs.unlinkSync(path.join(ROOT, key + '-h.ktx2'));
    e.sha = sha(src); e.k = (e.k || 0) + 1;
    console.log(`${key} ${r.w}x${r.h} ${e.mode} ${fs.statSync(src).size} → ${r.out.length}${e.h ? ' (+h ' + hs + ')' : ''} psnr ${e.psnr} ${Date.now() - t0}ms`);
    fs.writeFileSync(path.join(os.tmpdir(), 'ik-' + key.replace(/\//g, '_') + '.json'), JSON.stringify(e));   // (shards: merged by write)
  }
}
function write(L) {
  for (const key of Object.keys(L)) {   // (results from shards)
    const f = path.join(os.tmpdir(), 'ik-' + key.replace(/\//g, '_') + '.json');
    if (fs.existsSync(f)) { Object.assign(L[key], JSON.parse(fs.readFileSync(f, 'utf8'))); fs.unlinkSync(f); }
  }
  saveList(L);
  const M = {};
  for (const key of Object.keys(L).sort()) { const e = L[key]; if (e.k && fs.existsSync(path.join(ROOT, key + '.ktx2'))) M[key] = e.v + ':' + e.k + (e.h ? ':h' : '') + (e.d ? ':d' : ''); }   // (:d — a PC copy without its finest level, -d1: atlas/tools/ktx-d1.js)
  const s = fs.readFileSync(T3, 'utf8'), A = '/*KTXIMG*/', i = s.indexOf(A), j = s.indexOf(A, i + 1);
  if (i < 0 || j < 0) throw new Error('KTX_IMG markers not found in table3d.js');
  fs.writeFileSync(T3, s.slice(0, i + A.length) + JSON.stringify(M) + s.slice(j));
  console.log(`KTX_IMG: ${Object.keys(M).length} pictures`);
}
(async () => {
  const [cmd, ...args] = process.argv.slice(2), L = readList();
  if (cmd === 'add') {
    const keys = [];
    for (const a of args) {
      const m = /^(.*?)\.webp(?:\?v=([^+]*))?(?:\+(lin|srgb))?$/.exec(a.replace(/^\.?\//, ''));
      if (!m || !fs.existsSync(path.join(ROOT, m[1] + '.webp'))) { console.error('no picture:', a); continue; }
      const key = m[1], lin = m[3] ? m[3] === 'lin' : LIN.test(key.replace(/-h$/, ''));
      L[key] = Object.assign(L[key] || {}, { v: m[2] || '', lin }); keys.push(key);
    }
    if (process.env.NOBAKE === '1') return saveList(L);   // (only listed: then SHARD=i/n … all, and write)
    await bake(L, keys); write(L);
  } else if (cmd === 'all') {
    const keys = Object.keys(L).filter(k => process.env.FORCE === '1' || !fs.existsSync(path.join(ROOT, k + '.ktx2')) || !fs.existsSync(path.join(ROOT, k + '.webp')) || L[k].sha !== sha(path.join(ROOT, k + '.webp')));
    for (const k of keys) if (!fs.existsSync(path.join(ROOT, k + '.webp'))) { console.log('gone:', k); delete L[k]; }
    await bake(L, keys.filter(k => L[k])); if (!process.env.SHARD) write(L);
  } else if (cmd === 'redo') { await bake(L, args.filter(k => L[k])); if (!process.env.SHARD) write(L);   // (keys again, as they are listed)
  } else if (cmd === 'ver') { L[args[0]].v = args[1]; write(L); }
  else if (cmd === 'check') {
    const bad = Object.keys(L).filter(k => !fs.existsSync(path.join(ROOT, k + '.webp')) || L[k].sha !== sha(path.join(ROOT, k + '.webp')));
    bad.forEach(k => console.log('stale:', k)); process.exit(bad.length ? 1 : 0);
  } else if (cmd === 'write') write(L);
  else console.log('usage: add | all | ver | check | write');
})();
