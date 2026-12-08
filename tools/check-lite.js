#!/usr/bin/env node
/* 大百科ポータルの「軽い代役」と本体の食い違いを見つける（2026-12-09）。
   使い方: node tools/check-lite.js
   atlas/index.html はヒストリア（atlas/historia.js）を最初に読まず、軽い Historia が IDS（ヒストリアのあるゲーム）で has() に答える。
   トップの「ヒストリアを見る」はこの IDS で出るので、historia.js の IDS と同じでなければならない。違えば両方を出して終了コード1。
   ヒストリアを足したら historia.js の IDS と atlas/index.html の IDS の両方に足す。 */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'atlas');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const ids = (s, re, what) => { const m = re.exec(s); if (!m) { console.error(`::error::${what} に IDS が見つかりません`); process.exit(1); } return new Set(m[1].trim().split(/\s+/)); };
const real = ids(read('historia.js'), /const IDS = new Set\('([^']*)'/, 'atlas/historia.js');
const lite = ids(read('index.html'), /var IDS = '([^']*)'\.split/, 'atlas/index.html（軽い Historia）');
const onlyReal = [...real].filter(x => !lite.has(x)), onlyLite = [...lite].filter(x => !real.has(x));
if (onlyReal.length || onlyLite.length) {
  if (onlyReal.length) console.log(`::error::historia.js の IDS にあって atlas/index.html の IDS にない: ${onlyReal.join(' ')}`);
  if (onlyLite.length) console.log(`::error::atlas/index.html の IDS にあって historia.js の IDS にない: ${onlyLite.join(' ')}`);
  process.exit(1);
}
console.log(`軽い代役の確認: ヒストリア ${real.size} ゲーム、一致`);
