// PauseVeil — the puzzles' pause screen, one look for all (2026-12-05 ユーザー「一時停止中は背景がぼかされたような感じで一時停止中と表示が出るように」).
// The game's own pause layer (any element with data-pveil; its resume button: data-pveil-go, else its first button) becomes, while it
// is shown, a veil over the board and the screen — blurred so the board can't be read, a little darker — that starts under the top
// bars (the series bar, the game's bar with ‹ and the timer: they stay as they are), with the game's own text (一時停止中) and
// button (つづける) on a card in the middle. The card takes the game's colours (--pv-card / --pv-ink, else --card / --text).
// Keys while it is shown: Esc · Space · Enter · P resume. The browser's back (iOS edge swipe) resumes too: the veil has a history
// entry while it is shown (taken off again when つづける closes it).
// A game that leaves the paused screen by its own ‹ asks PauseVeil.leave() first (2026-12-11 ユーザー「戻るボタンが効かない」): it
// returns 1 when the veil's entry is on top — the game goes back one step more and hides its pause layer; the veil gives up the
// entry (no back of its own) and lets that move through to the game. Before, the veil took the game's back for a back swipe,
// resumed and stopped it there; the game's ‹ came only after its 650 ms fallback (a blank moment, a dead-feeling press).
// Load before the game's script: <script src="../shared/pauseveil.js?v=4"></script>
(function () {
  'use strict';
  if (window.PauseVeil) return;
  const CSS = `
[data-pveil].pv-on{position:fixed!important;left:var(--pv-left,0px)!important;right:0!important;bottom:0!important;top:var(--pv-top,0px)!important;width:auto!important;height:auto!important;inset:var(--pv-top,0px) 0 0 var(--pv-left,0px)!important;margin:0!important;border-radius:0!important;z-index:60!important;align-items:center!important;justify-content:center!important;place-items:center!important;padding:16px!important;box-sizing:border-box;
  background:color-mix(in srgb,#05070c 30%,transparent)!important;-webkit-backdrop-filter:blur(22px) saturate(.8)!important;backdrop-filter:blur(22px) saturate(.8)!important;animation:pvIn .22s ease}
@keyframes pvIn{from{opacity:0}to{opacity:1}}
[data-pveil].pv-on > .pv-card{display:flex;flex-direction:column;align-items:center;gap:16px;min-width:min(280px,calc(100vw - 48px));max-width:calc(100vw - 32px);box-sizing:border-box;padding:26px 30px 24px;border-radius:22px;
  background:var(--pv-card,var(--card,#fff));color:var(--pv-ink,var(--text,var(--ink,#23262f)));box-shadow:0 24px 60px -20px rgba(0,0,0,.55),0 0 0 1px color-mix(in srgb,currentColor 10%,transparent);text-align:center;animation:pvCard .28s cubic-bezier(.2,.9,.3,1.2)}
@keyframes pvCard{from{transform:translateY(10px) scale(.96);opacity:0}to{transform:none;opacity:1}}
[data-pveil].pv-on > .pv-card > :is(b,h2,strong,.pv-title):first-child{font-size:22px;font-weight:800;letter-spacing:.06em;line-height:1.3}
[data-pveil].pv-on > .pv-card > :is(button,.btn){min-height:48px;min-width:180px}
@media (prefers-reduced-motion:reduce){[data-pveil].pv-on,[data-pveil].pv-on > .pv-card{animation:none}}`;
  const st = document.createElement('style'); st.id = 'pauseveil-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  const BARS = 'header.top, .hb, .atlas-top, .pbar, .gbar, .sgbar, .lbar, .tbar, header.bar, [role=banner]';
  const vis = e => { if (!e || !e.isConnected || e.hidden) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getClientRects().length > 0; };
  // the top bars, from the top of the window down (each starts where the one above ends, give or take a gap)
  function topOf() {
    const l = [...document.querySelectorAll(BARS)].filter(b => !b.closest('[data-pveil]') && vis(b)).map(b => b.getBoundingClientRect()).filter(r => r.width >= innerWidth * .5 && r.height < 160 && r.bottom > 0).sort((a, b) => a.top - b.top);
    let y = 0; for (const r of l) { if (r.top > y + 28) break; y = Math.max(y, r.bottom); }
    return Math.round(y);
  }
  // (2026-12-06 はちみつスイーパー・橋をかけろ: on PC the bar with ‹ and the clock stands in a left column, not across the top — the veil
  // covered it and ‹ could not be pressed while paused) the veil starts right of that column; a game can name the column with data-pveil-keep
  function keepOut(v) {
    const k = document.querySelector('[data-pveil-keep]') || document.getElementById('pBack');
    v.style.removeProperty('--pv-left');
    if (!k || k.closest('[data-pveil]') || !vis(k)) return;
    const col = k.closest('[data-pveil-keep], .pleft') || k, r = col.getBoundingClientRect();
    if (r.width > 0 && r.height > innerHeight * .3 && r.right < innerWidth * .4 && r.left < innerWidth * .2) v.style.setProperty('--pv-left', Math.round(r.right + 8) + 'px');
  }
  function card(v) {
    if (v.querySelector(':scope > .pv-card')) return;
    const kids = [...v.children];
    if (kids.length === 1 && kids[0].tagName === 'DIV') { kids[0].classList.add('pv-card'); return; }
    const c = document.createElement('div'); c.className = 'pv-card'; kids.forEach(k => c.appendChild(k)); v.appendChild(c);
  }
  const goOf = v => v.querySelector('[data-pveil-go]') || v.querySelector('button, .btn');
  const shown = v => on.has(v);
  let open = null, skip = 0, pushed = false, pass = 0;
  const on = new Set();   // the veils shown now
  const N = { show: 0, hide: 0 };   // (counts, for the tests)
  function check() {
    q = 0;
    document.querySelectorAll('[data-pveil]').forEach(v => {
      if (vis(v) && !on.has(v)) {
        on.add(v); card(v); N.show++;
        // an ancestor that makes its own box for fixed things (a transform, a filter …) would hold the veil inside it: the veil goes
        // to the page's root while it is shown (back to its place when it hides)
        for (let n = v.parentElement; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.transform !== 'none' || cs.filter !== 'none' || cs.perspective !== 'none' || (cs.backdropFilter && cs.backdropFilter !== 'none') || /paint|layout|strict|content/.test(cs.contain || '') || cs.willChange.includes('transform')) { v._pvHome = document.createComment('pv'); v.before(v._pvHome); document.body.appendChild(v); break; } }
        v.style.setProperty('--pv-top', topOf() + 'px'); keepOut(v); v.classList.add('pv-on'); open = v;
        // an entry for the back, only after a tap / key (one added without the user is skipped by the browser's back)
        // (2026-12-06) not while the page is hidden (a game that pauses itself when the app goes to the background must not leave an entry the user never saw)
        if (document.visibilityState === 'visible' && (!navigator.userActivation || navigator.userActivation.isActive)) { try { history.pushState(Object.assign({}, history.state, { pv: 1 }), ''); pushed = true; } catch (e) {} }
      }
    });
    for (const v of [...on]) {
      if (v.isConnected && v.hasAttribute('data-pveil') && vis(v)) { if (!v.classList.contains('pv-on')) v.classList.add('pv-on'); continue; }
      on.delete(v); v.classList.remove('pv-on'); if (open === v) open = null; N.hide++;
      if (v._pvHome) { if (v._pvHome.isConnected) v._pvHome.replaceWith(v); v._pvHome = null; }
      if (pushed && history.state && history.state.pv) { skip = Date.now(); try { history.back(); } catch (e) { skip = 0; } }
      pushed = false;
    }
  }
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(check); };
  const start = () => {
    new MutationObserver(later).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'data-pveil'] });
    check();
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  addEventListener('resize', () => { if (open) { open.style.setProperty('--pv-top', topOf() + 'px'); keepOut(open); } });
  const resume = () => { const b = open && goOf(open); if (b) b.click(); };
  addEventListener('keydown', e => {
    if (!open || !shown(open)) return;
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key === 'p' || e.key === 'P') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) resume(); }
  }, true);
  addEventListener('popstate', e => {
    if (skip) { const t = skip; skip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); return; } }
    if (pass) { const t = pass; pass = 0; if (Date.now() - t < 1500) return; }   // the game's own back (leave): the game's
    // (2026-12-11) only a veil still on screen: the game may have left the paused screen by its own button (the title → home) a
    // moment ago, its history move still on the way — that move is the game's, not a back swipe to resume (the veil hides on the next frame)
    if (open && shown(open) && vis(open) && !(history.state && history.state.pv)) { pushed = false; e.stopImmediatePropagation(); resume(); }
  }, true);
  function leave() { if (!(pushed && history.state && history.state.pv)) return 0; pushed = false; skip = 0; pass = Date.now(); return 1; }
  window.PauseVeil = { check, topOf, N, leave };
})();
