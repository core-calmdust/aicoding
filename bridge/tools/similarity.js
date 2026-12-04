// パズルの「似ている度」を数値化し、近くに似た問題が来ていないか調べる（--fix で並べ直して puzzles-data.js を書き換える）
// node bridge/tools/similarity.js [--fix]
// 似ている度 0〜1：切り札が同じ .25、リード席 .1、ディクレアラー .1、枚数 .1、各席のスート枚数の形の近さ .25、
// 解答の最初の札のスートと最初の勝ち札の席 .2（同じ筋の問題か）。.8 以上を「似ている」とし、同じテーマで 3 問以内に来たら不合格。
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'puzzles-data.js');
const src = fs.readFileSync(FILE, 'utf8');
const head = src.slice(0, src.indexOf('window.BR_PUZZLES'));
const ALL = new Function('window', src + ';return window.BR_PUZZLES;')({});
const SU = { '♠': 3, '♥': 2, '♦': 1, '♣': 0 };
const shape = P => P.h.map(h => h.split('.').map(x => x === '-' ? 0 : x.length));
const first = P => { const m = P.line.split(' ')[0]; return SU[m.slice(-1)]; };
function sim(a, b) {
  let s = 0;
  if (a.tr === b.tr) s += .25;
  if (a.lead === b.lead) s += .1;
  if (a.decl === b.decl) s += .1;
  if (a.k === b.k) s += .1;
  const A = shape(a), B = shape(b); let d = 0, tot = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { d += Math.abs(A[i][j] - B[i][j]); tot += A[i][j] + B[i][j]; }
  s += .25 * (1 - d / Math.max(1, tot));
  if (first(a) === first(b)) s += .1;
  if (a.line.split(' ').slice(0, 4).join() === b.line.split(' ').slice(0, 4).join()) s += .1; else if (a.n === b.n && a.gr === b.gr) s += .05;
  return s;
}
const WIN = 3, TH = .8;
function check(list) {
  const bad = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j <= Math.min(list.length - 1, i + WIN); j++) { const v = sim(list[i], list[j]); if (v >= TH) bad.push([list[i].id, list[j].id, v.toFixed(2)]); }
  return bad;
}
// 並べ直し：難しさ（枚数・唯一手の数）の順をおおむね保ったまま、直前 WIN 問と似ていない問題を先に取る
function reorder(list) {
  const key = P => P.k * 10 + P.only;
  const rest = list.slice().sort((a, b) => key(a) - key(b)), out = [];
  while (rest.length) {
    const lo = key(rest[0]);
    const cands = rest.filter(P => key(P) <= lo + 20).slice(0, 12);
    let best = cands[0], bv = 9;
    for (const P of cands) { const v = Math.max(0, ...out.slice(-WIN).map(Q => sim(P, Q))); if (v < bv) { bv = v; best = P; } }
    out.push(best); rest.splice(rest.indexOf(best), 1);
  }
  return out;
}
const themes = [...new Set(ALL.map(P => P.th))];
let total = 0, maxAdj = 0, sumAdj = 0, nAdj = 0;
const fixed = [];
for (const th of themes) {
  let L = ALL.filter(P => P.th === th);
  if (process.argv.includes('--fix')) { L = reorder(L); L.forEach((P, i) => { P.id = th + '-' + (i + 1); }); }
  fixed.push(...L);
  const bad = check(L); total += bad.length;
  for (let i = 1; i < L.length; i++) { const v = sim(L[i - 1], L[i]); maxAdj = Math.max(maxAdj, v); sumAdj += v; nAdj++; }
  console.log(`${th}: ${L.length} 問、${WIN} 問以内の似た組 ${bad.length}` + (bad.length ? '  ' + bad.slice(0, 6).map(x => x.join('~')).join(' ') : ''));
}
// まったく同じ配り（同形）がないか
const keyOf = P => P.h.join('|') + P.tr + P.lead;
const dup = ALL.length - new Set(ALL.map(keyOf)).size;
console.log(`隣どうしの似ている度：平均 ${(sumAdj / nAdj).toFixed(2)}・最大 ${maxAdj.toFixed(2)}、同じ配り ${dup}、似た組 合計 ${total}`);
if (process.argv.includes('--fix')) {
  fs.writeFileSync(FILE, head + 'window.BR_PUZZLES = [' + fixed.map(P => JSON.stringify(P)).join(',\n') + '];\n');
  console.log('puzzles-data.js を並べ直した');
}
process.exit(total || dup ? 1 : 0);
