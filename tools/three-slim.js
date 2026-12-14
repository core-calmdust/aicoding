#!/usr/bin/env node
/* three.js の「使っている分だけ」のビルド（2026-12-04）: atlas/vendor/three-r187-slim.min.js
   three@0.187 の全部（atlas/vendor/three-r187-slim.min.js、750 KB）から、サイトのコードに出てくる名前だけを取り出した IIFE ビルド
   （window.THREE。読み方・three-compat.js との組み合わせは今までと同じ）。

   使い方:
     node tools/three-slim.js           サイトのコードを調べ直して、ビルドを作り直す（npm で three@0.187.0 と esbuild を一時フォルダに入れる）
     node tools/three-slim.js --check   ビルドにない three の名前をコードが使っていないかだけ見る（npm 不要。PR の自動チェック）

   取り出し方: リポジトリの .js / .html / .mjs に、three の書き出し名（Mesh・BoxGeometry・SRGBColorSpace …）と同じ単語が
   1回でも出てくれば入れる（THREE.X・T.X・分割代入のどれで書いても拾う。関係ない同名の単語も入るが、多めに入る側にしか外れない）。
   arcade/comet-plus/・arcade/wyrm/・arcade/zenith/ は自分で CDN の ES モジュール版（three@0.170）を読むので数えない。
   新しいゲームで three の新しいクラスを使ったら、--check が落ちる → このスクリプトを実行してビルドを作り直し、
   読み込み側の ?v= を上げる（atlas/index.html の CORE と、各ゲームのページの load(...)）。
   ?three=full を付けると全部入りの three-r187.min.js を読む（足りない名前を疑うときの比較用）。 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'atlas/vendor/three-r187-slim.min.js');
const VER = '0.187.0', ESBUILD = '0.28.2';
const SKIP = /(^|\/)(node_modules|\.git|comet-plus|wyrm)(\/|$)|^arcade\/zenith(\/|$)|^atlas\/vendor\/three-r\d+(-slim)?\.min\.js$/;

function words() {
  const seen = new Set();
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name), r = path.relative(ROOT, p).split(path.sep).join('/');
      if (SKIP.test(r)) continue;
      if (e.isDirectory()) walk(p);
      else if (/\.(js|html|mjs)$/.test(e.name)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/[A-Za-z_$][\w$]*/g)) seen.add(m[0]);
    }
  })(ROOT);
  return seen;
}
// the names the bundle exports: written in its first line
const listOf = src => { const m = /^\/\* three\.js r187 slim \(three@[\d.]+\): ([^*]*)\*\//.exec(src); return m ? m[1].trim().split(/\s+/) : null; };
// every name three@0.187 exports (kept here so --check needs no npm)
const EXF = path.join(__dirname, 'three-slim-exports.txt');
const ALL = fs.existsSync(EXF) ? fs.readFileSync(EXF, 'utf8').trim().split(/\s+/) : [];

if (process.argv.includes('--check')) {
  const have = new Set(listOf(fs.readFileSync(OUT, 'utf8')) || []), w = words();
  const miss = ALL.filter(k => w.has(k) && !have.has(k));
  // the site reads one three: the slim build. A page (not a tool page) that reads a whole build (three-rNNN.min.js) or the old CDN r128
  // as its default downloads a second copy — only a ?three=full switch (within 90 characters before) may name one
  const old = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), r = path.relative(ROOT, p).split(path.sep).join('/');
    if (SKIP.test(r) || /(^|\/)tools(\/|$)|^atlas\/vendor\//.test(r)) continue; if (e.isDirectory()) walk(p);
    else if (/\.(js|html)$/.test(e.name)) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/vendor\/three-r\d+\.min\.js/g)) if (!/three=full/.test(l.slice(Math.max(0, m.index - 90), m.index))) old.push(`${r}:${i + 1}`); }); } })(ROOT);
  if (old.length) { console.log(`::error::three.js の全部入りのビルドを読んでいるページがあります（vendor/three-r187-slim.min.js にしてください）: ${old.join(' ')}`); process.exit(1); }
  if (miss.length) {
    console.log(`::error::three.js の使っている分だけのビルドに入っていない名前があります: ${miss.join(' ')}\n  → node tools/three-slim.js を実行してビルドを作り直し、読み込み側の ?v= を上げてください`);
    process.exit(1);
  }
  console.log(`ok  three-r187-slim: コードに出てくる three の名前 ${ALL.filter(k => w.has(k)).length} 個はすべてビルドにあります`);
  process.exit(0);
}

const tmp = path.join(os.tmpdir(), 'three-slim-' + VER);
if (!fs.existsSync(path.join(tmp, 'node_modules/three/package.json')) || !fs.existsSync(path.join(tmp, 'node_modules/esbuild'))) {
  fs.mkdirSync(tmp, { recursive: true });
  execFileSync('npm', ['i', '--prefix', tmp, '--no-save', '--no-package-lock', `three@${VER}`, `esbuild@${ESBUILD}`], { stdio: 'inherit' });
}
const req = require('module').createRequire(path.join(tmp, 'x.js'));
const ex = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', "import * as T from 'three'; console.log(JSON.stringify(Object.keys(T)))"], { cwd: tmp }).toString());
if (ex.slice().sort().join() !== ALL.slice().sort().join()) fs.writeFileSync(path.join(__dirname, 'three-slim-exports.txt'), ex.join('\n') + '\n');
const w = words(), use = ex.filter(k => w.has(k)).sort();
const entry = path.join(tmp, 'entry.js');
fs.writeFileSync(entry, `export { ${use.join(', ')} } from 'three';\n`);
const r = req('esbuild').buildSync({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, absWorkingDir: tmp, legalComments: 'eof' });
const head = `/* three.js r187 slim (three@${VER}): ${use.join(' ')} */\n`;
fs.writeFileSync(OUT, head + r.outputFiles[0].text);
const z = require('zlib'), b = fs.readFileSync(OUT);
console.log(`${path.relative(ROOT, OUT)}: ${use.length} / ${ex.length} names, ${b.length} B (gzip ${z.gzipSync(b, { level: 9 }).length} B)`);
