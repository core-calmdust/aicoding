// CHIP STUDIO test: the 12 language files (js/ui/lang/<code>.js) against the English words: every word there (but the
// few that are the same in every language), the same {placeholders}, the same HTML tags, the same list lengths.
//   node lab/chipstudio/tools/langtest.js [code]
const fs = require('fs'), path = require('path'), vm = require('vm');
const HERE = path.join(__dirname, '..');
const sb = { localStorage: { getItem: () => null, setItem() {} }, navigator: { language: 'en' }, document: { documentElement: {} } }; sb.window = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(HERE, 'js/ui/i18n.js'), 'utf8').replace('window.T = T;', 'window.T = T; window.__D = D;'), sb);
const D = sb.__D, EN = D.en, T = sb.T;
const SAME = new Set(['title', 'romBoard', 'nsfPlain', 'bpm', 'humanize']);   // the same in every language (English is used)
const ph = s => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join();
const tags = s => (s.match(/<\/?\w+>/g) || []).join();
let fail = 0; const bad = (l, k, m) => { fail++; console.log('FAIL', l, k, m); };
const only = process.argv[2];
for (const l of T.langs) {
  if (l === 'ja' || l === 'en' || (only && l !== only)) continue;
  const f = path.join(HERE, 'js/ui/lang', l + '.js');
  if (!fs.existsSync(f)) { bad(l, '-', 'no file'); continue; }
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), sb, { filename: f }); } catch (e) { bad(l, '-', e.message); continue; }
  const W = D[l]; if (!W) { bad(l, '-', 'T.add not called'); continue; }
  let n = 0;
  const cmp = (a, b, key) => {
    if (typeof a === 'string') { if (typeof b !== 'string') return bad(l, key, 'missing'); n++; if (a && !b.trim()) bad(l, key, 'empty'); if (ph(a) !== ph(b)) bad(l, key, 'placeholders ' + ph(a) + ' / ' + ph(b)); if (tags(a) !== tags(b)) bad(l, key, 'tags'); return; }
    if (Array.isArray(a)) { if (!Array.isArray(b) || b.length !== a.length) return bad(l, key, 'list length'); a.forEach((x, i) => cmp(x, b[i], key + '[' + i + ']')); return; }
    if (a && typeof a === 'object') { if (!b || typeof b !== 'object') return bad(l, key, 'missing'); for (const k in a) cmp(a[k], b[k], key + '.' + k); }
  };
  for (const k in EN) { if (SAME.has(k)) continue; cmp(EN[k], W[k], k); }
  for (const k in W) if (!(k in EN)) bad(l, k, 'not in English');
  console.log(l.padEnd(6), n, 'words', W.sub);
}
console.log(fail ? fail + ' FAIL' : 'all ok'); process.exit(fail ? 1 : 0);
