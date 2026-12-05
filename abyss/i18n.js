/* SCRAWL — text loader. The words live in i18n/<lang>.js (window.SCRAWL_L[lang] = {...}); English is the fallback.
   t(lang, key, vars): {n}-style placeholders. */
(function () {
'use strict';
const V = 10;
const NAMES = { ja: '日本語', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Bahasa Indonesia', hi: 'हिन्दी', ar: 'العربية' };
window.SCRAWL_L = window.SCRAWL_L || {};
const L = window.SCRAWL_L, pending = {};
function load(lang) {
  const need = [lang, 'en'].filter((l, i, a) => a.indexOf(l) === i && !L[l]);
  return Promise.all(need.map(l => pending[l] || (pending[l] = new Promise(res => { const s = document.createElement('script'); s.src = 'i18n/' + l + '.js?v=' + V; s.onload = res; s.onerror = res; document.head.appendChild(s); }))));
}
function t(lang, k, v, alt) {
  let s = (L[lang] && L[lang][k]);
  if (s == null && alt) s = (L[lang] && L[lang][alt]);
  if (s == null) s = L.en && L.en[k];
  if (s == null && alt) s = L.en && L.en[alt];
  if (s == null) return k;
  if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] != null ? v[x] : m);
  return s;
}
const has = (lang, k) => !!(L[lang] && L[lang][k] != null) || !!(L.en && L.en[k] != null);
window.ScrawlI18n = { load, t, has, name: l => NAMES[l] || l, V };
})();
