#!/usr/bin/env node
/* ?v= の上げ忘れを見つける（2026-12-01）。
   使い方: node tools/check-v.js <base>   （例: origin/main。CI では PR の base）
   この PR で中身が変わったファイルのうち、どこかの HTML / JS / CSS から「名前?v=…」で読まれているものについて、
   読んでいる側の ?v= が base から1つも変わっていなければエラーにする（ブラウザ・SW が古い版を使い続けるため）。
   Service Worker の本体（sw.js・coi-sw.js）は見ない：ブラウザが更新の確認のたびに HTTP キャッシュを通さず読み直すので、?v= を上げなくても新しい版になる（importScripts で読む shared/mt-sw.js などは見る）。
   読み先の解決は、読む側のファイルの場所からの相対パス（../shared/atlas.js など）。'+ v +' のように組み立てた URL は見ない。 */
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const base = process.argv[2] || 'origin/main';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const changed = new Set(git('diff', '--name-only', '--diff-filter=M', `${base}...HEAD`).split('\n').filter(Boolean));
if (!changed.size) { console.log('変更なし'); process.exit(0); }
const files = git('ls-files').split('\n').filter(f => /\.(html|js|css|mjs)$/.test(f) && !/(^|\/)(node_modules|vendor)\//.test(f));
const RE = /["'(=\s]((?:\.\.?\/|[\w-])[\w./-]*\.(?:js|css|json|webp|png|jpg|svg|woff2|webmanifest|glb|wasm|mp3|ogg|bin))\?v=([\w.-]+)/g;
const refs = new Map();   // target → [{ from, v }]
function scan(text, from, into) {
  for (const m of text.matchAll(RE)) {
    const t = path.posix.normalize(path.posix.join(path.posix.dirname(from), m[1]));
    if (!into.has(t)) into.set(t, []);
    into.get(t).push({ from, v: m[2] });
  }
}
for (const f of files) { let s; try { s = fs.readFileSync(f, 'utf8'); } catch (e) { continue; } scan(s, f, refs); }
const bad = [];
for (const t of changed) {
  if (/(^|\/)(sw|coi-sw)\.js$/.test(t)) continue;   // Service Worker の本体（上の説明）
  const now = refs.get(t); if (!now) continue;
  const old = new Map();
  for (const from of new Set(now.map(r => r.from))) { let s = ''; try { s = git('show', `${base}:${from}`); } catch (e) { continue; } scan(s, from, old); }
  const was = old.get(t) || [];
  if (!was.length) continue;   // 新しく読み始めた
  const a = new Set(was.map(r => r.v)), b = new Set(now.map(r => r.v));
  if ([...b].every(v => a.has(v))) bad.push(`${t}: 中身が変わったのに ?v= がそのまま（${[...new Set(now.map(r => r.from))].slice(0, 4).join(', ')} … ?v=${[...b].join('/')}）`);
}
if (bad.length) { bad.forEach(x => console.log('::error::' + x)); process.exit(1); }
console.log(`?v= の確認: 変更 ${changed.size} ファイル、問題なし`);
