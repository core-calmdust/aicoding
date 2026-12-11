/* PC wide-window scale for the puzzle portals (すうじループ・橋をかけろ・はちみつスイーパー・ひとふでライン・にょろろんアナゴン・さんすうクロス).
   (2026-12-08 ユーザー「ブラウザサイズを活かしてポータルの幅自体も最適化してほしい（パズルゲーム全部）」)
   The pages are laid out for a 1120–1240 px column; on a big PC window that column sat in the middle with the letters small.
   This sets <html class="pcz" style="--pcz:k"> on wide, mouse-driven windows, and each game's CSS grows its home, stage list and
   dialogs by CSS zoom k (the layout stays the same, everything is k times larger — the letters, the cards, the boards' canvases,
   which draw at the zoomed size). k = min(width / 1640, height / 940) (a game can give its own base: data-w / data-h on the script tag), from 1 (nothing changes up to about 1700 × 980) to 1.75.
   Phones, tablets and touch screens never get it (the zoom is for the pointer:fine + hover case).
   PCZ.of(el) is the zoom an element is drawn at (1 where nothing is zoomed): code that measures with getBoundingClientRect and
   writes the numbers back as CSS lengths inside a zoomed box divides by it. */
(function () {
  'use strict';
  var root = document.documentElement, mq = window.matchMedia ? matchMedia('(hover:hover) and (pointer:fine)') : null, last = -1, last0 = -1,
    me = document.currentScript, BW = +(me && me.dataset.w) || 1640, BH = +(me && me.dataset.h) || 940;   /* data-w / data-h: a game laid out wider (にょろろん: 1560 px) gives its own base */
  function calc() {
    var w = window.innerWidth, h = window.innerHeight, k = 1;
    if (mq && mq.matches && w >= 1500) k = Math.min(w / BW, h / BH, 1.75);
    var k0 = mq && mq.matches && w >= 1500 ? Math.min(w / 1640, h / 940, 1.75) : 1;   /* the standard base, for parts that keep the common size (にょろろん's rule course) */
    k = k < 1.04 ? 1 : Math.round(k * 100) / 100; k0 = k0 < 1.04 ? 1 : Math.round(k0 * 100) / 100;
    if (k === last && k0 === last0) return; last = k; last0 = k0;
    root.classList.toggle('pcz', k > 1 || k0 > 1);
    root.style.setProperty('--pcz', String(k)); root.style.setProperty('--pcz0', String(k0));
  }
  calc();
  addEventListener('resize', calc);
  if (mq && mq.addEventListener) mq.addEventListener('change', calc);
  window.PCZ = {
    get k() { return last > 0 ? last : 1; },
    get k0() { return last0 > 0 ? last0 : 1; },
    of: function (el) { return (el && el.currentCSSZoom) || 1; }
  };
  /* The rules course's board (every puzzle; 2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正、今後も大きめにすること」).
     The example board fills its stage: a game's own largest cell (cap) never keeps it small, because a cell may always grow to a
     third of the board area's shorter side — a 4×4 or 3×3 example reaches the stage's edges, a 2×2 one two thirds of it.
     RuleBoard.cell(el, cap): the largest cell for a board drawn in el (the stage's board box), at least cap. Read it at layout time
     (a getter on the board's options), so a resize or a turned phone gets it again. New puzzles use it the same way. */
  window.RuleBoard = {
    cell: function (el, cap) {
      var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null, w = el ? Math.max(el.clientWidth || 0, r ? r.width : 0) : 0, h = el ? Math.max(el.clientHeight || 0, r ? r.height : 0) : 0;
      if (innerWidth > 760) return +cap || 0;   /* (2026-12-11 ユーザー「PCは多分大丈夫、スマホだけ」) PC keeps each game's own cap */
      return Math.max(+cap || 0, Math.min(w, h) / 3);
    }
  };
})();
