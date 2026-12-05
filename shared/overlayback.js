// OverlayBack — the browser's back closes the dialog on top, in every game built on shared/headerbar.js (2026-12-04).
// ユーザー「戻るボタンが効かないのが複数のゲームで多発」: in these games the dialogs (ルール・レッスン・パズル・設定・新規対局・戦績 …,
// all `.overlay` + `.show`) had no history entry, so the browser's back — the iPhone's edge swipe, Android's back — left the game
// with the dialog still open (to the top page or the portal) instead of closing it.
// Now each dialog that opens gets one entry; the back closes the one on top (its ✕ / 閉じる button, else Esc, else the class comes
// off) and nothing else moves. A dialog closed any other way takes its entry off again (history.back, our own popstate ignored —
// for 1.5 s only, so that a back that never came cannot eat the user's next one).
// The card games' tutorial (#tutLayer): the back asks to end it (its skip button), as the skip does.
// Pages without the header bar can load it themselves (mahjong).
// Loaded by shared/headerbar.js (nothing to add to the pages). Only fixed layers that cover most of the window count as dialogs.
(function () {
  'use strict';
  if (window.OverlayBack || typeof MutationObserver === 'undefined') return;
  const stack = [];   // [{ el, id }] oldest first
  let swapTo = null, reshown = false, skip = 0, popping = null, lastPop = null, lastInput = 0, backT = 0, backId = '';
  const pushPend = () => { stack.slice().forEach(x => { if (!x.pend) return; delete x.pend; if (!shown(x.el)) { stack.splice(stack.indexOf(x), 1); return; } try { history.pushState(Object.assign({}, history.state, { ovBack: x.id, mTop: x.id }), ''); } catch (e) {} }); };
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { lastInput = Date.now(); }, { capture: true, passive: true }));
  const OB = el => !!(el.dataset && 'ovback' in el.dataset);   // a game's own layer that opts in: data-ovback, shown while .on / .show (its close button: data-ovback-close)
  // the header's ⚙ panel (shared/headerbar.js .hbo-pop: 全画面・言語・音 …, 2026-12-05): small, but the back closes it (and only it) —
  // before, the back with the panel open left the page. Shown while .on; closed through its own close (el._obClose: the gear's state too)
  const POP = el => !!(el.classList && el.classList.contains('hbo-pop'));
  const ON = el => OB(el) || POP(el);
  const shown = el => el === PAGE ? pageOn() : el.classList.contains('show') || (ON(el) && el.isConnected && el.classList.contains('on'));
  const LAYER = el => el.classList && (el.classList.contains('overlay') || el.classList.contains('rsg-ov') || el.classList.contains('grc-ov') || el.id === 'tutLayer' || ON(el));   // (rsg-ov: shared/resign.js's confirm)
  // phones: the bottom tabs' full pages over the board — 戦績 (shared/record.js, body[data-it=rec]) and オンライン (body.mtab-online) —
  // count as one layer too: the back returns to the board's tab (the one that was chosen before), not off the game
  const PAGE = { page: 1 };
  const B = () => document.body;
  const pageOn = () => !!B() && (B().classList.contains('mtab-online') || (B().classList.contains('it-on') && B().dataset.it === 'rec'));
  let pageWas = false, retIt = '';
  const isDialog = el => {
    if (!el.isConnected) return false;
    const cs = getComputedStyle(el); if (cs.position !== 'fixed') return false;
    if (POP(el)) return true;
    const r = el.getBoundingClientRect(); return r.width * r.height >= innerWidth * innerHeight * 0.5;
  };
  function opened(el) {
    if (popping === el) { reshown = true; return; }   // (shown again while the back closes it: decided when that ends)
    if (stack.some(s => s.el === el) || (el !== PAGE && !isDialog(el))) return;
    if (lastPop && lastPop.el === el && lastInput < lastPop.t) return;   // (shown again by the game itself, not by a tap — a tip — it must not trap the back)
    const id = 'ob' + Date.now() + '_' + stack.length;
    // one dialog closing as another opens (a button of one opens the next): the closing one's entry is handed over, no back + push
    if (backT && history.state && history.state.ovBack === backId) { clearTimeout(backT); backT = 0; try { history.replaceState(Object.assign({}, history.state, { ovBack: id, mTop: id }), ''); } catch (e) {} stack.push({ el, id }); return; }
    // the closing one's back is already on its way: push once it has landed (pushed now, that late back would take the new entry off)
    if (skip && Date.now() - skip < 1500) { stack.push({ el, id, pend: 1 }); setTimeout(pushPend, 1600); return; }
    try { history.pushState(Object.assign({}, history.state, { ovBack: id, mTop: id }), ''); } catch (e) { return; }
    stack.push({ el, id, t: Date.now() });
  }
  function closed(el) {
    const i = stack.findIndex(s => s.el === el); if (i < 0) return;
    const [s] = stack.splice(i, 1);
    if (popping === el) return;   // closed by the back itself: its entry is already gone
    if (s.pend) return;
    if (history.state && history.state.ovBack === s.id) {
      clearTimeout(backT); backId = s.id;
      backT = setTimeout(() => { backT = 0; if (history.state && history.state.ovBack === backId) { skip = Date.now(); try { history.back(); } catch (e) {} } }, 0);
    } else if (i === stack.length - 1 && !stack[i].pend && history.state && history.state.ovBack === stack[i].id && Date.now() - (stack[i].t || 0) < 600) {
      // the one just under the top closed right after the top opened over it (a tab between two dialogs: the new one first, then the
      // old one goes): its entry, now under the top's, would be a dead back — the top's entry is taken off and the old one becomes it
      swapTo = stack[i]; skip = Date.now(); try { history.back(); } catch (e) { swapTo = null; }
    }
  }
  function closeIt(el) {
    popping = el; reshown = false; lastPop = { el, t: Date.now() };
    const vis = b => b && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden';
    if (el === PAGE) {
      const bar = document.querySelector('#mtabs, .mtabs'), vis0 = b => b && b.getClientRects().length && getComputedStyle(b).display !== 'none';
      const bs = bar ? [...bar.querySelectorAll('button')].filter(vis0) : [];
      const to = bs.find(b => retIt && b.dataset.it === retIt) || bs.find(b => b.dataset.it && b.dataset.it !== 'rec') || bs.find(b => b.dataset.t === 'game');
      try { if (to) to.click(); } catch (e) {}
      setTimeout(() => { popping = null; }, 60); return;
    }
    if (typeof el._obClose === 'function') { try { el._obClose(); } catch (e) {} setTimeout(() => { popping = null; }, 60); return; }
    const btn = [...el.querySelectorAll('[data-close], .close, .closeBtn, .close-btn, .modal-close, .x, .mclose, .ov-close, [data-rt-act="close"], #tutSkip, [data-ovback-close], [data-a="close"], button[aria-label="閉じる"], button[aria-label="Close"]')].find(vis);
    try { if (btn) btn.click(); } catch (e) {}
    if (shown(el)) { try { (document.activeElement && document.activeElement !== document.documentElement ? document.activeElement : document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true })); } catch (e) {} }
    setTimeout(() => {
      popping = null;
      if (!shown(el)) return;
      // the game's own back went one step inside the dialog (a puzzle grid → its list) and showed it again: it stays, with a new entry
      if (reshown || OB(el)) { lastPop = null; opened(el); return; }   // (a game's own layer with no way to close it here — a question to answer — stays)
      el.classList.remove('show');
    }, 80);
  }
  addEventListener('popstate', e => {
    if (skip) { const t = skip; skip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); if (swapTo) { const w = swapTo; swapTo = null; try { history.replaceState(Object.assign({}, history.state, { ovBack: w.id, mTop: w.id }), ''); } catch (er) {} } pushPend(); return; } swapTo = null; }
    pushPend();
    const st = history.state || {};
    // every dialog of ours whose entry is no longer under us closes (newest first) — the back passed over it
    let hit = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      const s = stack[i]; if (st.ovBack === s.id || s.pend) break;
      stack.splice(i, 1); hit = true; if (shown(s.el)) closeIt(s.el);
    }
    if (hit) e.stopImmediatePropagation();
  }, true);
  const mo = new MutationObserver(recs => {
    for (const r of recs) {
      if (r.type === 'childList') { if (stack.length) r.removedNodes.forEach(n => { if (stack.some(x => x.el === n)) closed(n); }); continue; }   // (a layer taken out of the page while open)
      const el = r.target;
      if (el === document.body) { const on = pageOn(); if (on !== pageWas) { pageWas = on; if (on) opened(PAGE); else closed(PAGE); } if (!on && B().dataset.it && B().dataset.it !== 'rec') retIt = B().dataset.it; continue; }
      if (!LAYER(el)) continue;
      const old = (r.oldValue || '').split(/\s+/), was = old.includes('show') || (ON(el) && old.includes('on')), now = shown(el);
      if (now && !was) opened(el); else if (!now && was) closed(el);
    }
  });
  const start = () => {
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-it'], attributeOldValue: true });
    document.querySelectorAll('.overlay.show, .rsg-ov.show, .grc-ov.show, #tutLayer.show').forEach(opened);
    pageWas = pageOn(); if (B().dataset.it && B().dataset.it !== 'rec') retIt = B().dataset.it;   // (one already open when the page came up)
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.OverlayBack = { stack };
})();
