/* BIT8YTE — the dividers between the boxes: drag one to make the box beside it larger or smaller (the channel list,
   the instrument panel, the arrangement, the velocity lane, the instrument list). Each divider says the CSS variable it
   sets, the side its box is on (data-dir 1: before it, -1: after it) and the limits (data-keep: the space the boxes
   that stretch must keep, so the arrangement can take all the rest and no more; data-fold: dragged narrower than this
   the box folds away, and is dragged out again from the same divider); a double-click puts it back.
   A corner grip (.grip) sizes a window by its corner: data-w / data-h name the dividers' variables it moves (data-ws /
   data-hs: +1 when the pointer going right / down makes it larger, -1 the other way). The sizes are kept between visits. */
(function () {
'use strict';
const KEY = 'chipstudio-layout';
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
const root = document.documentElement;
const put = (v, px) => { if (px == null) root.style.removeProperty(v); else root.style.setProperty(v, px + 'px'); };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
// the box a divider sizes: its neighbour on the data-dir side
const boxOf = el => (+el.dataset.dir > 0 ? el.previousElementSibling : el.nextElementSibling);
const splitOf = v => document.querySelector('.split[data-var="' + v + '"]');
// a folded box is out of the layout; its variable is 0
function fold(el, on) { const b = boxOf(el); if (b) b.classList.toggle('folded', !!on); el.classList.toggle('folded', !!on); }
// a divider's size now and its limits (keep: as much as the stretching boxes leave)
function lim(el) {
  const horiz = el.classList.contains('h'), b = boxOf(el), lo = +el.dataset.min || 40, hi = +el.dataset.max || 800, fd = +el.dataset.fold || 0;
  const folded = b.classList.contains('folded'), r = b.getBoundingClientRect(), s0 = folded ? 0 : horiz ? r.height : r.width;
  let top = hi;
  if (el.dataset.keep) {
    const P = el.parentElement, pr = P.getBoundingClientRect(); let fixed = 0;
    for (const c of P.children) { if (c === b || c.hidden) continue; const cs = getComputedStyle(c); if (cs.display === 'none' || parseFloat(cs.flexGrow) > 0) continue; const q = c.getBoundingClientRect(); fixed += horiz ? q.height : q.width; }
    top = Math.max(lo, Math.min(hi, (horiz ? pr.height : pr.width) - fixed - (+el.dataset.keep)));
  }
  return { el, v: el.dataset.var, horiz, lo, top, fd, s0 };
}
// the size s0 + d, kept in the limits (or folded away)
function apply(L, d) {
  const want = L.s0 + d;
  if (L.fd && want < L.fd) { if (!L.el.classList.contains('folded')) { fold(L.el, true); saved[L.v] = 0; put(L.v, 0); } return; }
  if (L.el.classList.contains('folded')) fold(L.el, false);
  const px = Math.round(Math.max(L.lo, Math.min(L.top, want))); saved[L.v] = px; put(L.v, px);
}
function drag(e, el, Ls, axis) {
  e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('on');
  document.body.classList.add(axis === 'h' ? 'resizing-h' : axis === 'v' ? 'resizing-v' : 'resizing-hv');
  const x0 = e.clientX, y0 = e.clientY;
  const mv = ev => { for (const [L, s] of Ls) apply(L, ((L.horiz ? ev.clientY - y0 : ev.clientX - x0)) * s); };
  const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('on'); document.body.classList.remove('resizing-h', 'resizing-v', 'resizing-hv'); store(); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function hook(el) {
  if (el.__split) return; el.__split = true;
  const v = el.dataset.var, dir = +el.dataset.dir || 1;
  if (saved[v] === 0 && el.dataset.fold) fold(el, true);
  el.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('.grip')) return; drag(e, el, [[lim(el), dir]], el.classList.contains('h') ? 'h' : 'v'); });
  el.addEventListener('dblclick', e => { if (e.target.closest('.grip')) return; delete saved[v]; put(v, null); fold(el, false); store(); });
  el.title = el.title || (window.T ? window.T('splitH') : '');
  el.querySelectorAll('.grip').forEach(grip);
}
// a corner grip: both of its dividers at once
function grip(g) {
  if (g.__grip) return; g.__grip = true;
  g.title = g.title || (window.T ? window.T('gripHelp') : '');
  g.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; const Ls = [];
    for (const [k, ks] of [['w', 'ws'], ['h', 'hs']]) { const v = g.dataset[k]; if (!v) continue; const sp = splitOf(v); if (!sp || sp.hidden || sp.offsetParent === null && !sp.classList.contains('folded')) continue; Ls.push([lim(sp), (+g.dataset[ks] || 1) * (+sp.dataset.dir || 1)]); }
    if (Ls.length) drag(e, g, Ls, Ls.length > 1 ? 'hv' : Ls[0][0].horiz ? 'h' : 'v');
  });
  g.addEventListener('dblclick', e => { e.stopPropagation(); for (const k of ['w', 'h']) { const v = g.dataset[k]; if (!v) continue; delete saved[v]; put(v, null); const sp = splitOf(v); if (sp) fold(sp, false); } store(); });
}
for (const v in saved) if (typeof saved[v] === 'number') put(v, saved[v]);
const Split = { hook, grip, scan(rootEl) { (rootEl || document).querySelectorAll('.split').forEach(hook); (rootEl || document).querySelectorAll('.grip').forEach(grip); } };
window.StudioSplit = Split;
document.addEventListener('DOMContentLoaded', () => Split.scan());
if (document.readyState !== 'loading') Split.scan();
})();
