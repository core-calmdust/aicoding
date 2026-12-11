/* さめが〜め POP! — 実績の種類（2026-12-09、実績をミッションの2ペインに）。14 languages. */
(function () {
'use strict';
const I = window.SAME_I18N = window.SAME_I18N || {};
const L = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const W = {
  'at.pop': ['けす', 'Clears', '消除', '消除', '지우기', 'Borrar', 'Effacer', 'Limpar', 'Löschen', 'Удаление', 'Temizleme', 'Hapus', 'हटाना', 'المسح'],
  'at.combo': ['コンボ', 'Combos', '连击', '連擊', '콤보', 'Combos', 'Combos', 'Combos', 'Kombos', 'Комбо', 'Kombolar', 'Kombo', 'कॉम्बो', 'الكومبو'],
  'at.mode': ['モード', 'Modes', '模式', '模式', '모드', 'Modos', 'Modes', 'Modos', 'Modi', 'Режимы', 'Modlar', 'Mode', 'मोड', 'الأوضاع'],
};
L.forEach((l, i) => { I[l] = I[l] || {}; for (const k in W) I[l][k] = W[k][i]; });
})();
