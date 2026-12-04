// node hanafuda/tools/i18n-v-build.js : builds i18n-v-more.js / rules-v-more.js / lessons-v-more.js from tools/i18n-v/<lang>.json
// (the 12 languages other than ja / en; each JSON has the sections ui / rules / lessons keyed like the ja objects).
// Arrays are written in the order of the ja keys; a missing key falls back to English (and is reported).
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..');
global.self = global; global.window = { HFApp: { LANG: () => 'ja', t: k => k, esc: s => s }, HF: require('../engine.js'), HFCards: {}, HFV: {} }; global.document = { addEventListener() {} };
require('../i18n-v.js'); require('../rules-v.js'); require('../lessons-v.js');
const SEC = { ui: [self.HF_I18N_V.KEYS, self.HF_I18N_V.en], rules: [self.HF_RULES_V.KEYS, self.HF_RULES_V.RV.en], lessons: [self.HF_LESSONS_V.KEYS, self.HF_LESSONS_V.LV.en] };
const LANGS = ['zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const out = { ui: [], rules: [], lessons: [] };
let miss = 0;
for (const L of LANGS) {
  const f = path.join(__dirname, 'i18n-v', L + '.json');
  if (!fs.existsSync(f)) { console.log('missing language file', L); continue; }
  const J = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const s in SEC) {
    const [K, en] = SEC[s], src = J[s] || {};
    const extra = Object.keys(src).filter(k => !K.includes(k)); if (extra.length) console.log(L, s, 'unknown keys', extra.join(' '));
    const arr = K.map(k => { if (src[k] == null) { miss++; console.log(L, s, 'missing', k); return null; } return src[k]; });
    out[s].push(`X.add(${JSON.stringify(L)}, ${JSON.stringify(arr)});`);
  }
}
const head = { ui: '/* 花札の追加ルールの画面の文：ほかの12言語（tools/i18n-v/<言語>.json から tools/i18n-v-build.js で生成。直接直さない） */', rules: '/* 花札の追加ルールのルールコースの文：ほかの12言語（tools/i18n-v-build.js で生成。直接直さない） */', lessons: '/* 花札の追加ルールのレッスンの文：ほかの12言語（tools/i18n-v-build.js で生成。直接直さない） */' };
const glob = { ui: 'HF_I18N_V', rules: 'HF_RULES_V', lessons: 'HF_LESSONS_V' };
const tail = { ui: `
// merge into the page's I18N (app.js reads I18N[LANG][key], then en, then ja); null = not translated (English is used)
const merge = (L, o) => { if (typeof I18N === 'undefined') return; I18N[L] = I18N[L] || {}; Object.assign(I18N[L], o); };
merge('ja', X.ja); merge('en', X.en);
for (const L in X.OTHER) { const a = X.OTHER[L], o = {}; if (a.length !== X.KEYS.length) console.warn('i18n-v', L, a.length, X.KEYS.length); X.KEYS.forEach((k, i) => { if (a[i] != null) o[k] = a[i]; }); merge(L, o); }`, rules: '', lessons: '' };
const fixAdd = { ui: '', rules: '', lessons: '' };
for (const s in out) {
  const file = { ui: 'i18n-v-more.js', rules: 'rules-v-more.js', lessons: 'lessons-v-more.js' }[s];
  const body = `${head[s]}\n(function () {\nconst X = self.${glob[s]};\n${out[s].join('\n')}${tail[s]}\n})();\n`;
  fs.writeFileSync(path.join(D, file), body);
}
console.log(miss ? miss + ' missing (English used)' : 'all keys present');
