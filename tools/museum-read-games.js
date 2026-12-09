// 博物館「読み物」: ゲーム → そのゲームの物語の一覧（atlas/museum.js の READ_G）を atlas/museum/read.js の STORIES から作り直す (2026-12-09)。
// 地図・系統樹のカードの「読み物 n」ボタンが、read.js（約570KB）を読まずに数を出し、押すとそのゲームで絞った物語の一覧を開くのに使う。
// 物語のゲーム = 表紙の g と links の g（絵画の gamesOf と同じ考え方）。並びは「そのゲームが最初に出る物語」→ それ以外、どちらも STORIES の順。
// read.js の STORIES を変えたら: node tools/museum-read-games.js を実行し、atlas/index.html の museum.js?v= を上げる。
// CI: node tools/museum-read-games.js --check（ずれていたら exit 1）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), MJS = path.join(root, 'atlas/museum.js');
const window = {}, document = { createElement: () => ({}), head: { appendChild() {} } }, localStorage = { getItem: () => null, setItem() {} };
new Function('window', 'document', 'localStorage', fs.readFileSync(path.join(root, 'atlas/museum/read.js'), 'utf8'))(window, document, localStorage);
const S = window.AtlasRead.STORIES, main = {}, rest = {};
for (const s of S) {
  const gs = [...new Set([s.cover && s.cover.g, ...(s.links || []).map(L => L.g)].filter(Boolean))];
  gs.forEach((g, i) => ((i ? rest : main)[g] = (i ? rest : main)[g] || []).push(s.id));
}
const G = {}; for (const g of [...new Set([...Object.keys(main), ...Object.keys(rest)])].sort()) G[g] = [...(main[g] || []), ...(rest[g] || [])].join(' ');
const line = `  const READ_G = ${JSON.stringify(G)};`;
const src = fs.readFileSync(MJS, 'utf8'), re = /^  const READ_G = .*;$/m;
if (!re.test(src)) { console.error('atlas/museum.js: no `  const READ_G = …;` line'); process.exit(1); }
const now = src.match(re)[0];
if (process.argv.includes('--check')) {
  if (now !== line) { console.error('atlas/museum.js READ_G is out of step with read.js STORIES — run: node tools/museum-read-games.js'); process.exit(1); }
  console.log('READ_G ok (' + Object.keys(G).length + ' games)'); process.exit(0);
}
if (now === line) { console.log('READ_G unchanged'); process.exit(0); }
fs.writeFileSync(MJS, src.replace(re, () => line)); console.log('READ_G updated (' + Object.keys(G).length + ' games, ' + line.length + ' chars)');
