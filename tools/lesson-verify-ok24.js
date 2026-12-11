// (2026-12-12 担当A) 追24 for every language: the 3D lessons' right-answer headline okLine() (atlas/lessons3d.js) draws from the puzzle
// lines AtlasPuzzleLines[game][lang].solved (atlas/puzzle-lines.js) minus the mate lines. The filter once knew only ja / en words, so a
// capture or best-move problem was praised 「Quel joli mat !」「Was für ein Matt!」「멋진 메이트야!」「漂亮的将杀！」 in 12 languages.
// Check: every solved line the filter lets through, in every game and language, has no word of mate / the king giving up (a wider
// lexicon than the filter, so a new line in a new language is caught here first). Called from tools/lesson-verify.js near53.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const MATE = /詰|参りました|降参|投了|mate|メイト|메이트|외통|杀|殺|將死|将死|matt|мат|मात|مات|(^|[^a-z])mat([^a-z]|$)|gives? up|bows|resign|surrender|认输|認輸|항복|se rinde|abandonne|desiste|gibt auf|сдаётся|हार मान|يستسلم|teslim|menyerah|şah mat|skakmat/i;
function verify() {
  const out = [], src = fs.readFileSync(path.join(ROOT, 'atlas/lessons3d.js'), 'utf8');
  const m = src.match(/const okLine = \(\) => \{ const a = \(LN\.solved \|\| \[\]\)\.filter\(t => !(\/.+?\/i)\.test\(t\)\)/);
  if (!m) return [{ step: 'okLine', q: 0, msg: 'atlas/lessons3d.js okLine() not found (the filter changed)' }];
  const RE = vm.runInNewContext(m[1]);
  const w = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'atlas/puzzle-lines.js'), 'utf8'), w);
  const A = w.window.AtlasPuzzleLines || {};
  for (const g of Object.keys(A)) for (const l of Object.keys(A[g])) {
    const S = A[g][l].solved || [], keep = S.filter(t => !RE.test(t));
    keep.filter(t => MATE.test(t)).forEach(t => out.push({ step: `${g}/${l}`, q: 0, msg: `追24 okLine() keeps the mate line 「${t}」` }));
    if (S.length && !keep.length) out.push({ step: `${g}/${l}`, q: 0, msg: '追24 okLine() keeps no line (falls back to X.good)' });
  }
  return out;
}
module.exports = { verify };
if (require.main === module) { const f = verify(); f.forEach(x => console.log(`NG ${x.step}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'okLine (追24): every kept line is free of mate words'); process.exitCode = f.length ? 1 : 0; }
