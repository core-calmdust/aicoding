/* BIT8YTE — the dividers between the boxes: drag one to make the box beside it larger or smaller (the channel list,
   the instrument panel, the arrangement, the velocity lane, the instrument list). Each divider says the CSS variable it
   sets, the side its box is on (data-dir 1: before it, -1: after it) and the limits (data-keep: the space the boxes
   that stretch must keep, so the arrangement can take all the rest and no more; data-fold: dragged narrower than this
   the box folds away, and is dragged out again from the same divider); a double-click puts it back.
   The sizes are kept between visits. */
(function () {
'use strict';
const KEY = 'chipstudio-layout';
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
const root = document.documentElement;
const put = (v, px) => { if (px == null) root.style.removeProperty(v); else root.style.setProperty(v, px + 'px'); };
/* [12-16 こあ「xキーで切り替えるピアノロールとミキサーの大きさはそれぞれ状態保存」] some sizes are kept per view (PROF:
   the arrangement's height over the editor), so the roll and the mixer each come back at their own (Split.profile) */
const PROF = { '--arr': true };
let prof = '';
const key = v => (prof && PROF[v] ? v + '@' + prof : v);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
// the box a divider sizes: its neighbour on the data-dir side
const boxOf = el => (+el.dataset.dir > 0 ? el.previousElementSibling : el.nextElementSibling);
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
  if (L.fd && want < L.fd) { if (!L.el.classList.contains('folded')) { fold(L.el, true); saved[key(L.v)] = 0; put(L.v, 0); } return; }
  if (L.el.classList.contains('folded')) fold(L.el, false);
  const px = Math.round(Math.max(L.lo, Math.min(L.top, want))); saved[key(L.v)] = px; put(L.v, px);
}
function drag(e, el, Ls, axis) {
  e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('on');
  document.body.classList.add(axis === 'h' ? 'resizing-h' : axis === 'v' ? 'resizing-v' : 'resizing-hv');
  const x0 = e.clientX, y0 = e.clientY;
  const mv = ev => { for (const [L, s] of Ls) apply(L, ((L.horiz ? ev.clientY - y0 : ev.clientX - x0)) * s); };
  const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('on'); document.body.classList.remove('resizing-h', 'resizing-v', 'resizing-hv'); store(); dispatchEvent(new Event('studio-layout')); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function hook(el) {
  if (el.__split) return; el.__split = true;
  const v = el.dataset.var, dir = +el.dataset.dir || 1;
  if (saved[key(v)] === 0 && el.dataset.fold) fold(el, true);
  el.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag(e, el, [[lim(el), dir]], el.classList.contains('h') ? 'h' : 'v'); });
  el.addEventListener('dblclick', e => { delete saved[key(v)]; put(v, null); fold(el, false); store(); dispatchEvent(new Event('studio-layout')); });
  el.title = el.title || (window.T ? window.T('splitH') : '');
}
for (const v in saved) if (typeof saved[v] === 'number' && v.indexOf('@') < 0) put(v, saved[v]);
// a button's fold / unfold of the box beside a divider (back at the width it had, else its default)
function toggle(el, on) {
  const v = el.dataset.var, b = boxOf(el), was = b.classList.contains('folded'); if (on == null) on = was; if (on === !was) return;
  if (!on) { const w = saved[key(v)]; if (w > 0) el.__w = w; fold(el, true); saved[key(v)] = 0; put(v, 0); }
  else { fold(el, false); const px = el.__w > 0 ? el.__w : +el.dataset.def || null; if (px) { saved[key(v)] = px; put(v, px); } else { delete saved[key(v)]; put(v, null); } }
  store();
}
// a view's own sizes ('' the roll and the tracker, 'mixer'): the first time a view comes it takes the sizes as they are
function profile(name) {
  name = name || ''; if (name === prof) return;
  const was = {}; for (const v in PROF) was[v] = saved[key(v)];
  prof = name;
  for (const v in PROF) {
    const k = key(v); if (saved[k] == null && was[v] != null) saved[k] = was[v];
    if (saved[k] == null) put(v, null); else put(v, saved[k]);
  }
  store(); dispatchEvent(new Event('studio-layout'));
}
const Split = { hook, toggle, profile, folded: el => boxOf(el).classList.contains('folded'), scan(rootEl) { (rootEl || document).querySelectorAll('.split').forEach(hook); } };
window.StudioSplit = Split;
document.addEventListener('DOMContentLoaded', () => Split.scan());
if (document.readyState !== 'loading') Split.scan();
})();
