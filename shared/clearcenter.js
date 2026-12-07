/* shared/clearcenter.js — the clear card in the middle of the screen (2026-12-07 ユーザー「CLEARのボックスを中央に出してください」).
   The free area is the screen below the bars at the top (the common header, the game's bar) and above the band at the bottom (the
   game's buttons), counting only those that cross the card's column (a PC side column does not take room from the card). The card's
   overlay gets that area as its padding and centres the card in it; a card taller than the area scrolls inside it.
   Use: ClearCenter(overlay, { card: '.cbox', top: 'header.top, #play .pbar', band: '#play .pctl', gap: 12 }) when the overlay is shown;
   it follows resizes and rotations while the overlay is up. Inline !important, so a game's own media rules for the overlay do not win. */
(() => {
  if (window.ClearCenter) return;
  const live = new Set();
  function place(ov, o) {
    if (!ov || ov.hidden || !ov.isConnected) { live.delete(ov); return; }
    const R = ov.getBoundingClientRect(), H = innerHeight, cx = (R.left + R.right) / 2, gap = o.gap == null ? 12 : o.gap;   // (the overlay may itself start below the bar or beside a side bar)
    const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.left < cx && r.right > cx ? r : null; };
    let top = 0, bot = H;
    if (o.top) document.querySelectorAll(o.top).forEach(e => { if (ov.contains(e)) return; const r = vis(e); if (r && r.top < H * .3 && r.bottom < H * .45 && r.bottom > top) top = r.bottom; });
    if (o.band) document.querySelectorAll(o.band).forEach(e => { if (ov.contains(e)) return; const r = vis(e); if (r && r.top > H * .55 && r.top < bot) bot = r.top; });
    top = Math.max(top, R.top); bot = Math.min(bot, R.bottom);
    const s = ov.style; s.setProperty('place-items', 'center', 'important'); s.setProperty('align-content', 'center', 'important');
    s.setProperty('padding-top', Math.round(top - R.top + gap) + 'px', 'important'); s.setProperty('padding-bottom', Math.round(R.bottom - bot + gap) + 'px', 'important'); s.setProperty('box-sizing', 'border-box', 'important');
    const c = o.card && ov.querySelector(o.card); if (c) { c.style.setProperty('max-height', Math.max(160, Math.round(bot - top - 2 * gap)) + 'px', 'important'); c.style.setProperty('margin', '0', 'important'); }
  }
  window.ClearCenter = (ov, o) => { if (!ov) return; ov.__cc = o || {}; live.add(ov); place(ov, ov.__cc); requestAnimationFrame(() => place(ov, ov.__cc)); setTimeout(() => place(ov, ov.__cc), 300); };
  const again = () => live.forEach(ov => place(ov, ov.__cc));
  addEventListener('resize', again); addEventListener('orientationchange', () => setTimeout(again, 250));
  if (window.visualViewport) visualViewport.addEventListener('resize', again);
})();
