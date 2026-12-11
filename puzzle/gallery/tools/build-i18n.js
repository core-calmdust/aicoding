#!/usr/bin/env node
/* ともしびギャラリー — writes gallery/i18n.js: the portal's shared words (from ひとふでライン's i18n, the game words removed) + tools/i18n-src.js. */
const path = require('path'), fs = require('fs');
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
global.window = {}; require(path.join(__dirname, '..', '..', 'hitofude', 'i18n.js')); const W0 = window.HITO_I18N;
const SRC = require('./i18n-src.js');
const DROP = /^(shape\.|pal\.|th\.|lv\.|v\.(ord|two|mir|warp|gate|str|hid)|rule\.[odcnlft](\.|$)|g\.[px](\.s)?$|h\.lines$|g\.(miss|dead|hintBack|hintStart|first)$|v\.(lift|stroke|again)$|s\.(hq|theme)$)/;
const W = {};
for (const l of L) { W[l] = {}; for (const k in W0[l] || {}) if (!DROP.test(k)) W[l][k] = W0[l][k];
  for (const k in SRC) if (k !== 'LV') { const v = SRC[k][L.indexOf(l)]; if (v == null) throw new Error(k + ' ' + l); W[l][k] = v; }
  SRC.LV[l].forEach((n, i) => { W[l]['lv.' + (i + 1)] = n; });
  W[l]['v.lock'] = W0[l]['v.lock']; }
// one hitofude phrase to fix: the welcome ("線") texts are generic already; check every key exists in every language
const keys = new Set(); L.forEach(l => Object.keys(W[l]).forEach(k => keys.add(k)));
const miss = []; L.forEach(l => keys.forEach(k => { if (W[l][k] == null) miss.push(l + ':' + k); }));
if (miss.length) console.log('missing', miss.length, miss.slice(0, 20).join(' '));
const out = `/* ともしびギャラリー — words in 14 languages (ja en zh zh-TW ko es fr pt de ru tr id hi ar). Built by tools/build-i18n.js — edit tools/i18n-src.js. */\nwindow.GALLERY_I18N = ${JSON.stringify(W)};\n`;
fs.writeFileSync(path.join(__dirname, '..', 'i18n.js'), out);
console.log('keys', keys.size, 'bytes', out.length);
