// makes i18n-src/zh-TW.tsv from zh.tsv: simplified → traditional characters (a map learned from the zh / zh-TW texts of the
// other games, tools/s2t.json) + the bridge words used in Taiwan (夢家, 王牌, 王吃, 身價, 首引).
const fs = require('fs'), path = require('path');
const M = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 's2t.json'), 'utf8'));
const src = fs.readFileSync(path.join(__dirname, '../i18n-src/zh.tsv'), 'utf8');
const TERMS = [['定约桥牌', '合約橋牌'], ['明手', '夢家'], ['将吃', '王吃'], ['将牌', '王牌'], ['清将', '清王'], ['有局', '有身價'], ['无局', '無身價'], ['首攻', '首引'], ['盘局', '盤局'], ['软件', '軟體'], ['信息', '資訊'], ['点两下', '點兩下']];
const out = src.split('\n').map(line => {
  const i = line.indexOf('\t'); if (i < 0) return line;
  let v = line.slice(i + 1);
  for (const [a, b] of TERMS) v = v.split(a).join(b);
  v = [...v].map(ch => M[ch] || ch).join('');
  return line.slice(0, i) + '\t' + v;
}).join('\n');
fs.writeFileSync(path.join(__dirname, '../i18n-src/zh-TW.tsv'), out);
const left = [...new Set([...out].filter(ch => /[一-鿿]/.test(ch)))];
console.log('written; distinct chars', left.length);
