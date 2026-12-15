/* BIT8YTE — the dividers between the boxes: drag one to make the box beside it larger or smaller (the channel list,
   the instrument panel, the overview, the velocity lane, the instrument list). Each divider says the CSS variable it
   sets, the side its box is on (data-dir 1: before it, -1: after it) and the limits (data-keep: the space the boxes
   that stretch must keep, so the arrangement can take all the rest and no more); a double-click puts it back.
   The sizes are kept between visits. */
(function () {
'use strict';
const KEY = 'chipstudio-layout';
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
const root = document.documentElement;
const put = (v, px) => { if (px == null) root.style.removeProperty(v); else root.style.setProperty(v, px + 'px'); };
for (const v in saved) if (typeof saved[v] === 'number') put(v, saved[v]);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
// the box a divider sizes: its neighbour on the data-dir side
const boxOf = el => (+el.dataset.dir > 0 ? el.previousElementSibling : el.nextElementSibling);
function hook(el) {
  if (el.__split) return; el.__split = true;
  const horiz = el.classList.contains('h'), v = el.dataset.var, dir = +el.dataset.dir || 1;
  const lo = +el.dataset.min || 40, hi = +el.dataset.max || 800;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); document.body.classList.add(horiz ? 'resizing-h' : 'resizing-v');
    const b = boxOf(el), r = b.getBoundingClientRect(), s0 = horiz ? r.height : r.width, p0 = horiz ? e.clientY : e.clientX;
    let top = hi;
    if (el.dataset.keep) {   // the parent's size less the fixed boxes beside and what the stretching ones keep
      const P = el.parentElement, pr = P.getBoundingClientRect(); let fixed = 0;
      for (const c of P.children) { if (c === b || c.hidden) continue; const cs = getComputedStyle(c); if (cs.display === 'none' || parseFloat(cs.flexGrow) > 0) continue; const q = c.getBoundingClientRect(); fixed += horiz ? q.height : q.width; }
      top = Math.max(lo, Math.min(hi, (horiz ? pr.height : pr.width) - fixed - (+el.dataset.keep)));
    }
    const mv = ev => { const d = ((horiz ? ev.clientY : ev.clientX) - p0) * dir, px = Math.round(Math.max(lo, Math.min(top, s0 + d))); saved[v] = px; put(v, px); };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('on'); document.body.classList.remove('resizing-h', 'resizing-v'); store(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  el.addEventListener('dblclick', () => { delete saved[v]; put(v, null); store(); });
  el.title = el.title || (window.T ? window.T('splitH') : '');
}
const Split = { hook, scan(rootEl) { (rootEl || document).querySelectorAll('.split').forEach(hook); } };
window.StudioSplit = Split;
document.addEventListener('DOMContentLoaded', () => Split.scan());
if (document.readyState !== 'loading') Split.scan();
})();
