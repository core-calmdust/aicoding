/* パズルの見出し（header.top の .logo）のタイトルを1行に収める（2026-12-11、ユーザー「ほしぞらパ／ッチワーク」と語の途中で改行される件）。
   タイトルは折らずに1行で置き、入らなければ .logo の文字を 0.5px ずつ小さく（12px まで。印 .lgmark は em なので一緒に縮む）。
   12px でも入らない言語だけ、従来どおり2行（.tlwrap：語の切れ目で折り、text-wrap:balance）に戻す。
   幅が変わったとき・言語を変えたとき（タイトルの文字が変わる）・フォントが読み込まれたときに測り直す。
   使い方：<script src="../shared/titlefit.js?v=1" defer></script>（CSS 側は .top .logo span を white-space:nowrap に） */
(() => {
  'use strict';
  const MIN = 12;
  let busy = false, raf = 0;
  const over = e => e && e.scrollWidth > e.clientWidth + 1;
  function fit() {
    raf = 0;
    const logo = document.querySelector('header.top .logo'); if (!logo || busy) return;
    const tx = logo.querySelector('[data-i18n="title"]') || logo.querySelector('span, b');
    if (!logo.offsetParent) return;   // 見えていない（別の画面）ときは測れない
    busy = true;
    logo.classList.remove('tlwrap'); logo.style.removeProperty('font-size');
    let fs = parseFloat(getComputedStyle(logo).fontSize) || 17;
    while ((over(logo) || over(tx)) && fs > MIN) { fs = Math.max(MIN, fs - .5); logo.style.setProperty('font-size', fs + 'px', 'important'); }
    if (over(logo) || over(tx)) { logo.style.removeProperty('font-size'); logo.classList.add('tlwrap'); }
    busy = false;
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
  function init() {
    const logo = document.querySelector('header.top .logo'); if (!logo) return;
    fit();
    addEventListener('resize', later);
    new MutationObserver(later).observe(logo, { childList: true, characterData: true, subtree: true });
    new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    if (document.fonts) { document.fonts.ready.then(later); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', later); }
    if (window.ResizeObserver) new ResizeObserver(later).observe(logo.parentElement || logo);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
