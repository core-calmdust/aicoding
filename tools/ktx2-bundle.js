#!/usr/bin/env node
/* KTX2（GPU圧縮テクスチャ）の読み込み部品のビルド（2026-12-11）: atlas/vendor/ktx2.js
   three@0.187 の examples/jsm/loaders/KTX2Loader.js（ktx-parse・zstddec 込み）を IIFE にして window.THREE.KTX2Loader に置く。
   'three' の import は window.THREE（使っている分だけのビルド）を読む。KTX2Loader が使う三の名前（CompressedTexture・各圧縮形式の定数・FileLoader …）が
   このファイルに出てくるので、node tools/three-slim.js がビルドに入れる。
   変換器（Basis Universal）は atlas/vendor/basis/basis_transcoder.{js,wasm}（three@0.187 の examples/jsm/libs/basis をそのまま）。
   使い方: node tools/ktx2-bundle.js   （npm で three@0.187.0 と esbuild を一時フォルダに入れる）
   読み方: Table3D.ktx2(url, srgb) → Promise<Texture|null>（atlas/table3d.js。最初の1回だけこのファイルと変換器を読む） */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), VER = '0.187.0', ESBUILD = '0.28.2';
const tmp = path.join(os.tmpdir(), 'three-slim-' + VER);
if (!fs.existsSync(path.join(tmp, 'node_modules/three/package.json')) || !fs.existsSync(path.join(tmp, 'node_modules/esbuild'))) {
  fs.mkdirSync(tmp, { recursive: true });
  execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', `three@${VER}`, `esbuild@${ESBUILD}`], { stdio: 'inherit' });
}
const req = require('module').createRequire(path.join(tmp, 'x.js'));
fs.writeFileSync(path.join(tmp, 'ktx2-shim.js'), 'module.exports = window.THREE;\n');
fs.writeFileSync(path.join(tmp, 'ktx2-entry.js'), "import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';\nwindow.THREE.KTX2Loader = KTX2Loader;\n");
req('esbuild').build({ entryPoints: [path.join(tmp, 'ktx2-entry.js')], bundle: true, minify: true, format: 'iife', write: false, absWorkingDir: tmp, legalComments: 'eof', define: { 'import.meta.url': 'document.baseURI' },   // (its default transcoder path: we set our own)
  plugins: [{ name: 'global-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(tmp, 'ktx2-shim.js') })); } }]
}).then(r => {
const OUT = path.join(ROOT, 'atlas/vendor/ktx2.js');
fs.writeFileSync(OUT, `/* three.js r187 KTX2Loader (three@${VER} examples/jsm/loaders/KTX2Loader.js, MIT) — built by tools/ktx2-bundle.js */\n` + r.outputFiles[0].text);
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) fs.copyFileSync(path.join(tmp, 'node_modules/three/examples/jsm/libs/basis', f), path.join(ROOT, 'atlas/vendor/basis', f));
console.log(`${path.relative(ROOT, OUT)}: ${fs.statSync(OUT).size} B`);
});
