// Home button of a game page opened from the World Board Game Atlas: back to the Atlas (opened from the top page: back to the top page as before).
// The Atlas stores where to come back to in sessionStorage ('aicoding-home'); the top page clears it.
// Usage: <script src="../shared/homeback.js?v=2"></script> before </body> (home links: a.home, a.homebtn, #homeLink)
(function () {
  let h = null; try { h = sessionStorage.getItem('aicoding-home'); } catch (e) {}
  if (!h || !/^\/[^\s"'<>]*$/.test(h)) return;
  const fix = () => document.querySelectorAll('a.home, a.homebtn, #homeLink').forEach(a => { a.href = h; });
  fix(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix);
})();
// (2026-12-07 ユーザー「ホームアイコンだけボックスで括られてるので外して統一してください」) the home link looks like the header's other
// icon buttons beside it: when they are flat (no background, border or shadow) and it alone sits in a box, the box goes and it takes
// their size and their icon's size (its tap area stays the buttons' own). Looked at again when the page's size or its skin changes.
(function () {
  const SEL = 'a.home, a.homebtn, #homeLink';
  const alpha = c => { if (!c || c === 'transparent') return 0; let m = /\/\s*([\d.]+)(%?)\s*\)$/.exec(c); if (m) return parseFloat(m[1]) / (m[2] ? 100 : 1);   // (rgb(), rgba(), color(srgb …) from color-mix)
    m = /^rgba\([^)]*,\s*([\d.]+)\s*\)$/.exec(c); return m ? parseFloat(m[1]) : 1; };
  const boxed = el => { const cs = getComputedStyle(el); return alpha(cs.backgroundColor) > .05 || cs.boxShadow !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && alpha(cs.borderTopColor) > .05); };
  const st = document.createElement('style');
  st.textContent = '.hbk-flat:not(#_){background:transparent!important;box-shadow:none!important;border-color:transparent!important}';
  function flat() {
    document.querySelectorAll(SEL).forEach(a => {
      a.dataset.hbk = '1';
      const near = el => [...(el ? el.querySelectorAll('a, button') : [])].filter(x => x !== a && !x.contains(a) && x.offsetWidth && x.offsetWidth <= 72 && x.offsetHeight <= 72 && x.querySelector('svg, i'));
      let sib = near(a.parentNode); if (!sib.length) sib = near(a.closest('header, .top, .hdr, .topbar'));   // (the header's other icon buttons: beside it, else anywhere in the header)
      a.style.setProperty('transition', 'none', 'important');   // (looked at without our class: no colour transition half-way back to its box)
      a.classList.remove('hbk-flat'); a.style.removeProperty('width'); a.style.removeProperty('height');
      requestAnimationFrame(() => requestAnimationFrame(() => a.style.removeProperty('transition')));
      const svg = a.querySelector('svg'); if (svg) { svg.style.removeProperty('width'); svg.style.removeProperty('height'); }
      const fl = sib.filter(x => !boxed(x));
      if (!a.offsetWidth || !boxed(a) || fl.length <= sib.length - fl.length) return;   // (most of the other icons are flat: the home one follows them)
      const s = fl[fl.length - 1], sr = s.getBoundingClientRect();
      a.classList.add('hbk-flat');
      a.style.setProperty('width', sr.width + 'px', 'important'); a.style.setProperty('height', sr.height + 'px', 'important');
      const ss = s.querySelector('svg'); if (svg && ss) { const q = ss.getBoundingClientRect(); svg.style.setProperty('width', q.width + 'px', 'important'); svg.style.setProperty('height', q.height + 'px', 'important'); }
    });
  }
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(flat, 60); };
  const go = () => {
    document.head.appendChild(st); flat(); [600, 2000, 5000].forEach(ms => setTimeout(flat, ms)); addEventListener('load', later);   // (the icons and the skin's colours come from the game's own scripts, a moment after)
    try { new MutationObserver(later).observe(document.head, { childList: true }); } catch (e) {}   // (a skin's stylesheet added: the home's colours change)
    addEventListener('resize', later);
    try { const mo = new MutationObserver(later); [document.documentElement, document.body].forEach(n => mo.observe(n, { attributes: true, attributeFilter: ['class', 'data-skin', 'data-theme', 'style'] })); } catch (e) {}
    // (a header drawn again by the game — its language, its skin: a new home link) — only when one not looked at yet appears
    // (looked for at most every 250 ms: a page that changes its text on every frame — a clock, a play position — made
    // this search run on every frame)
    try { const Q = SEL.split(', ').map(x => x + ':not([data-hbk])').join(', '); let q = 0; new MutationObserver(() => { if (q) return; q = setTimeout(() => { q = 0; if (document.querySelector(Q)) later(); }, 250); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
