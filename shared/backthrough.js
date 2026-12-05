// BackThrough — the header's back / home works while a result card (or any dimmed layer) is over the page (2026-12-05).
// ユーザー「クリア後に『もう一度』『ランキング』『次の問題』以外で、上の戻るボタンが効かずホームに戻れない」: the clear / result card is a
// fixed layer over the whole window (the dimmed backdrop and the card), so the ‹ / Home still seen at the top lay under the
// backdrop — a tap on it only reached the backdrop (nothing happened, or the card closed and the game stayed).
// Now a tap on a layer's bare backdrop, right over a back / home button of the page, is that button's tap: the button is clicked
// (its own handler closes the card and goes back, as from the game). A tap on the card itself, or anywhere else on the backdrop,
// is unchanged.
// Back / home buttons: a.home, a.homebtn, #homeLink, #pBack, #lvBack, #gBack, #sBack, .hb-home, and any element with data-backthrough.
// The phones' bottom tabs (.mtabs / #mtabs: 盤・コーチ・形勢・棋譜・戦績 …, 2026-12-05 ユーザー「下タブが効かない」) the same way: the
// tap closes the layer (its own close button, else its .show comes off — shared/overlayback.js then drops its history entry) and
// the tab is clicked, instead of the tap only closing the card.
// Loaded by shared/headerbar.js; pages without the bar load it themselves:
//   <script src="../shared/backthrough.js?v=2"></script>
(function () {
  'use strict';
  if (window.BackThrough) return;
  const SEL = 'a.home, a.homebtn, #homeLink, #pBack, #lvBack, #gBack, #sBack, .hb-home, [data-backthrough]';
  const TAB = '#mtabs button, .mtabs button, .mtabs [role=tab]';
  const CLOSE = '[data-close], .close, .closeBtn, .close-btn, .modal-close, .x, .mclose, .ov-close, [data-ovback-close], [data-a="close"], button[aria-label="閉じる"], button[aria-label="Close"]';
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  // a layer's bare backdrop: a fixed element covering most of the window, the tap on itself (not on its card)
  const backdrop = t => { if (!t || t.nodeType !== 1 || t === document.body || t === document.documentElement) return false; const s = getComputedStyle(t); if (s.position !== 'fixed') return false; const r = t.getBoundingClientRect(); return r.width * r.height >= innerWidth * innerHeight * 0.4; };
  const under = (x, y, top) => {
    let l; try { l = document.elementsFromPoint(x, y); } catch (e) { return null; }
    for (const e of l) { if (e === top || top.contains(e)) continue; const b = e.closest(SEL) || e.closest(TAB); if (b && !top.contains(b) && vis(b)) return b; }
    return null;
  };
  let fired = 0;
  const take = e => {
    const x = e.clientX, y = e.clientY; if (x == null) return;
    const t = e.target; if (!backdrop(t)) return;
    const b = under(x, y, t); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type !== 'click' || Date.now() - fired < 600) return; fired = Date.now();
    if (!b.matches(TAB)) { try { b.click(); } catch (er) {} return; }
    // a tab: the layer goes first (as its ✕ would close it), then the tab
    const c = [...t.querySelectorAll(CLOSE)].find(vis); try { if (c) c.click(); } catch (er) {}
    if (t.isConnected && t.classList.contains('show') && vis(t)) t.classList.remove('show');
    setTimeout(() => { try { b.click(); } catch (er) {} }, 30);
  };
  // the backdrop's own handlers (close on a tap outside the card, stop the auto-advance …) must not run first: pointerdown /
  // mousedown / touchend of the same tap are taken too, and the button is clicked on the click
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(k => addEventListener(k, take, true));
  window.BackThrough = { SEL, TAB };
})();
