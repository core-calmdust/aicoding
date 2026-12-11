/* だつごくスライダー！ — 実績の種類「脱出」（2026-12-09、実績をミッションの2ペインに）。14 languages; wins over earlier files. */
(function () {
'use strict';
const I = window.JB_I18N = window.JB_I18N || {};
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const W = { 'at.esc': ['脱出', 'Escapes', '逃脱', '逃脫', '탈출', 'Fugas', 'Évasions', 'Fugas', 'Ausbrüche', 'Побеги', 'Kaçışlar', 'Pelarian', 'पलायन', 'الهروب'] };
L.forEach((l, i) => { I[l] = I[l] || {}; for (const k in W) I[l][k] = W[k][i]; });
})();
