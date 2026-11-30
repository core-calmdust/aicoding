/* the portal's per-language word files: node domino/tools/i18n-split.js
   domino/i18n-more.js → domino/i18n-more/<lang>.js and domino/i18n-mt.js → domino/i18n-mt/<lang>.js (one language each, the
   lines of that language as they are). The 2D page keeps loading the whole files; the portal (atlas/lazy.js, '{lang}' in a
   path = the page's language) loads ja, en and the page's language only, and another language when it is switched to
   (atlas/games/domino.js: DOMINO_I18N.load). Run it after changing either file, and bump ?v= of those entries in atlas/lazy.js. */
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..');
const L14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
let total = 0;
for (const name of ['i18n-more', 'i18n-mt']) {
  const src = fs.readFileSync(path.join(D, name + '.js'), 'utf8').split('\n');
  const out = path.join(D, name); fs.mkdirSync(out, { recursive: true });
  const seen = new Set();
  for (const lg of L14) {
    const re = new RegExp('^\\s*(T\\["' + lg.replace('-', '\\-') + '"\\] = |Object\\.assign\\(T\\["' + lg.replace('-', '\\-') + '"\\])');
    const lines = src.filter(l => re.test(l)); lines.forEach(l => seen.add(l));
    const txt = `/* made by domino/tools/i18n-split.js from domino/${name}.js — do not edit */\n(function (W) {\n  const T = W.DOMINO_I18N; if (!T) return;\n${lines.join('\n')}\n  (T.loaded = T.loaded || {})['${name}:${lg}'] = 1;\n})(typeof window !== 'undefined' ? window : globalThis);\n`;
    fs.writeFileSync(path.join(out, lg + '.js'), txt); total += txt.length;
  }
  const left = src.filter(l => /^\s*(T\["|Object\.assign\(T\[")/.test(l) && !seen.has(l));
  if (left.length) { console.log('lines of no language in ' + name + ': ' + left.length); process.exit(1); }
  console.log(name + ': ' + L14.length + ' files');
}
console.log('done', total, 'bytes');
