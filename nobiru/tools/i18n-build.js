#!/usr/bin/env node
/* にょろろんアナゴン — builds nobiru/i18n.js: ひとふでライン's shared page words (puzzle/hitofude/i18n.js) without its game words, and this game's
   own words (tools/i18n-src.js) over them. node nobiru/tools/i18n-build.js */
'use strict';
const fs = require('fs'), path = require('path');
global.window = {};
require(path.join(__dirname, '../../puzzle/hitofude/i18n.js'));
const H = window.HITO_I18N, SRC = require('./i18n-src.js');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const DROP = /^(shape|pal|v|th|lv|rule)\.|^(g\.miss|g\.hintStart|s\.theme|s\.hq|h\.lines)$/;
const out = {};
for (const l of LANGS) {
  out[l] = {};
  for (const k in H[l]) if (!DROP.test(k)) out[l][k] = H[l][k];
  for (const k in SRC) { const v = SRC[k][LANGS.indexOf(l)]; if (v == null) throw new Error('missing ' + k + ' ' + l); out[l][k] = v; }
}
const body = `/* にょろろんアナゴン — words in 14 languages (ja en zh zh-TW ko es fr pt de ru tr id hi ar). Made by tools/i18n-build.js
   (the shared page words of ひとふでライン + tools/i18n-src.js); edit those, not this file. */
window.NOBI_I18N = ${JSON.stringify(out)};
`;
fs.writeFileSync(path.join(__dirname, '../i18n.js'), body);
console.log('i18n.js', Object.keys(out.ja).length, 'keys ×', LANGS.length);
