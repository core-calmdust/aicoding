// PC trackpads: a two-finger swipe to the right (horizontal wheel events, deltaX < 0) goes back one step inside the game,
// like the edge swipe on phones (2026-12-02 ユーザー「左右スワイプで一つ前のページに戻る…スマホで出来た気がするんですがPCだと効かない」).
// The page shows the screen sliding with the fingers; past a third of the width (or a quick flick) it goes back, else springs back.
// The gesture is taken from the browser (preventDefault) only when the game has a step to go back to, so on the top screen the
// browser's own swipe still leaves the page. Never over a board, a canvas or anything that scrolls sideways; never with ctrl (pinch zoom).
// Usage: WheelBack.init({ can: () => bool, el: () => element to slide or null, back: () => void, skip: '#board, .bwrap' })
(function () {
  const IDLE = 180;              // ms without a wheel event: the gesture (and its momentum) has ended
  let g = null, tEnd = 0;
  const scrollsX = (n, stop) => { for (; n && n !== stop && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1) return true; } return false; };
  function init(o) {
    const reset = el => { if (!el) return; el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; el.style.boxShadow = ''; }, 240); };
    const fire = () => {
      if (!g || g.fired) return; g.fired = true; const el = g.el;
      if (!el) { o.back(); return; }
      el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s'; el.style.transform = `translateX(${innerWidth}px)`;
      setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.boxShadow = ''; o.back(); requestAnimationFrame(() => { el.style.transition = ''; }); }, 220);
    };
    const far = () => g.el ? Math.min(innerWidth / 3, 260) : 90;   // with nothing to slide (a tab), a shorter swipe is enough
    const end = () => { if (!g) return; if (g.on && !g.fired) { const v = g.dx / Math.max(1, g.last - g.t0); if (g.dx > far() || (v > 1.2 && g.dx > 100)) fire(); else reset(g.el); } g = null; };
    addEventListener('wheel', e => {
      const now = performance.now();
      if (g && now - g.last > IDLE) end();
      if (!g) {
        // a new gesture: decided on its first events — mostly sideways, to the right, nothing under it that wants the wheel
        if (e.ctrlKey || now - tEnd < 60) return;
        const dx = -e.deltaX * (e.deltaMode === 1 ? 16 : 1), dy = e.deltaY;
        if (Math.abs(dx) < 1 || Math.abs(dx) <= Math.abs(dy)) return;
        if (dx < 0) { g = { off: true, last: now }; return; }   // to the left: the browser's (forward)
        const t = e.target;
        if ((o.skip && t.closest && t.closest(o.skip)) || scrollsX(t) || !o.can()) { g = { off: true, last: now }; return; }
        g = { on: false, dx: 0, t0: now, last: now, el: o.el ? o.el() : null };
      }
      g.last = now;
      if (g.off) return;
      e.preventDefault();
      if (g.fired) return;   // the rest of the swipe's momentum
      g.dx = Math.max(0, g.dx - e.deltaX * (e.deltaMode === 1 ? 16 : 1));
      const el = g.el;
      if (el) { if (!g.on) { el.style.transition = 'none'; el.style.boxShadow = '-10px 0 30px rgba(0,0,0,.18)'; } el.style.transform = `translateX(${Math.min(g.dx, innerWidth)}px)`; }
      g.on = true;
      if (g.dx > (g.el ? Math.min(innerWidth * .45, 420) : 140)) fire();
      clearTimeout(g.tm); g.tm = setTimeout(() => { if (g && performance.now() - g.last >= IDLE - 5) { end(); tEnd = performance.now(); } }, IDLE);
    }, { passive: false });
  }
  window.WheelBack = { init };
})();
