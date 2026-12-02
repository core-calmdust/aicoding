#!/usr/bin/env node
/* html / body / :root を起点にした :has() の検出（2026-12-03）。
   使い方: node tools/check-root-has.js [dir...]   （既定: atlas）
   html:has(…) や body:has(…) は、ページのどこかでクラス（on など）・hidden・要素・文字が変わるたびに、ページ全体のスタイル
   再計算を起こす（大百科のポータルで約1,100要素、1回 数十ms。claude/game-conventions-addendum.md）。状態は <html> のクラス
   （atlas/index.html の html.bv-on・cov-on・mu-ov など）で表す。CSS ファイル・HTML・JS の中の CSS 文字列を見る。
   コメントの中は見ない。見つかったらファイル:行を出して終了コード1。 */
const fs = require('fs'), path = require('path');
const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['atlas'];
const SKIP = /(^|\/)(node_modules|vendor|\.git)(\/|$)/;
// a selector whose first compound is html / body / :root (with classes, attributes, :is()/:not()/:where() …) and contains :has(
const RE = /(^|[\s,{}>;"'`(])(html|body|:root)((?:[.#\[:][^\s,{}>~+]*?)?):has\(/g;
const files = [];
const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (SKIP.test(p)) continue; if (f.isDirectory()) walk(p); else if (/\.(css|html|js|mjs)$/.test(f.name)) files.push(p); } };
roots.forEach(r => fs.existsSync(r) && (fs.statSync(r).isDirectory() ? walk(r) : files.push(r)));
const bad = [];
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  // blank out comments (keep the line breaks so the line numbers stay right)
  s = s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  if (/\.(js|mjs|html)$/.test(f)) s = s.replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + m.slice(a.length).replace(/./g, ' '));
  let m; RE.lastIndex = 0;
  while ((m = RE.exec(s))) { const line = s.slice(0, m.index + m[1].length).split('\n').length; bad.push(`${f}:${line}: ${s.split('\n')[line - 1].trim().slice(0, 140)}`); }
}
if (bad.length) { console.error('html / body / :root を起点にした :has() があります（ページ全体の再計算になる。<html> の状態クラスを使う）:\n' + bad.join('\n')); process.exit(1); }
console.log(`:has() の確認: ${files.length} ファイル、問題なし`);
