/* BIT8YTE — the pull-down lists drawn by the page (12-19 こあ「こうやって選択する部分も独自のUIにしたい」).
   Every <select> keeps its value, its options and its change event as before: a press on it (or Space / Enter /
   Alt+↓ while it has the focus) opens this list in place of the browser's own. The list: the options under their
   groups, the one chosen lit with a tick, an option's colour (data-c) as a swatch; ↑ ↓ Home End move, Enter picks,
   Esc / a press elsewhere / the window scrolled or resized closes it, a typed letter jumps to the next option that
   starts with it. Picking sets the select's value and fires its input and change events, as the browser's list does. */
(function () {
'use strict';
let pop = null, sel = null, items = [], cur = -1, typed = '', typedT = 0;
const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const close = refocus => {
  if (!pop) return; pop.remove(); pop = null; items = []; cur = -1;
  removeEventListener('pointerdown', outside, true); removeEventListener('keydown', key, true); removeEventListener('resize', lost); removeEventListener('blur', lost);
  document.removeEventListener('scroll', scrolled, true);
  const s = sel; sel = null; if (s) { s.classList.remove('spop-on'); if (refocus) s.focus({ preventScroll: true }); }
};
const lost = () => close(false);
const scrolled = e => { if (pop && !pop.contains(e.target)) close(false); };
const outside = e => { if (pop && !pop.contains(e.target)) { const onSel = e.target === sel; close(false); if (onSel) { e.preventDefault(); e.stopPropagation(); } } };
const mark = (i, scroll) => {
  if (cur >= 0 && items[cur]) items[cur].classList.remove('hi'); cur = i; const it = items[cur]; if (!it) return;
  it.classList.add('hi'); if (scroll) it.scrollIntoView({ block: 'nearest' });
};
const pick = i => {
  const it = items[i], s = sel; if (!it || !s) return; const changed = s.selectedIndex !== it._ix;
  close(true); if (!changed) return;
  s.selectedIndex = it._ix; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
};
const step = (i, d) => { for (let k = i + d; k >= 0 && k < items.length; k += d) if (!items[k]._off) return k; return i; };
function key(e) {
  if (!pop) return; const k = e.key; e.stopPropagation();
  if (k === 'Escape' || k === 'Tab') { e.preventDefault(); close(true); return; }
  if (k === 'ArrowDown') { e.preventDefault(); mark(step(cur, 1), true); return; }
  if (k === 'ArrowUp') { e.preventDefault(); mark(step(cur, -1), true); return; }
  if (k === 'Home') { e.preventDefault(); mark(step(-1, 1), true); return; }
  if (k === 'End') { e.preventDefault(); mark(step(items.length, -1), true); return; }
  if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); let i = cur; for (let n = 0; n < 8; n++) i = step(i, k === 'PageDown' ? 1 : -1); mark(i, true); return; }
  if (k === 'Enter' || k === ' ') { e.preventDefault(); if (k === ' ' && typed) { typedKey(' '); return; } pick(cur); return; }
  if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); typedKey(k); }
}
const typedKey = c => {
  const now = performance.now(); typed = now - typedT < 700 ? typed + c.toLowerCase() : c.toLowerCase(); typedT = now;
  const n = items.length, from = typed.length > 1 ? cur : cur + 1;
  for (let k = 0; k < n; k++) { const i = (Math.max(0, from) + k) % n; if (!items[i]._off && items[i]._t.startsWith(typed)) { mark(i, true); return; } }
};
const open = s => {
  close(false); if (s.disabled) return; sel = s; s.classList.add('spop-on');
  pop = h('div', 'spop'); pop.setAttribute('role', 'listbox');
  const acc = getComputedStyle(s).getPropertyValue('--acc').trim(); if (acc) pop.style.setProperty('--acc', acc);
  const add = (o, inGrp) => {
    if (o.hidden) return;
    const it = h('div', 'spi' + (o.selected ? ' on' : '') + (o.disabled ? ' off' : '') + (inGrp ? ' ing' : '')); it.setAttribute('role', 'option');
    const ck = h('i', 'spk'); it.append(ck);
    if (o.dataset.c) { const sw = h('i', 'spc'); sw.style.background = o.dataset.c; it.append(sw); }
    it.append(h('span', 'spt', o.textContent)); if (o.title) it.title = o.title;
    it._ix = o.index; it._off = o.disabled; it._t = o.textContent.trim().toLowerCase();
    const i = items.length; items.push(it);
    it.onpointermove = () => { if (cur !== i && !it._off) mark(i, false); };
    it.onclick = () => { if (!it._off) pick(i); };
    pop.append(it);
  };
  for (const c of s.children) {
    if (c.tagName === 'OPTGROUP') { const g = h('div', 'spg', c.label); pop.append(g); for (const o of c.children) add(o, true); }
    else if (c.tagName === 'OPTION') add(c, false);
  }
  document.body.append(pop);
  // under the select (above it when there is no room), at least as wide, kept in the window
  const r = s.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  pop.style.minWidth = Math.max(r.width, 120) + 'px';
  const pw = pop.offsetWidth, below = H - r.bottom - 10, above = r.top - 10, up = below < 220 && above > below;
  pop.style.maxHeight = Math.max(120, Math.min(H * 0.7, up ? above : below)) + 'px';
  const ph = pop.offsetHeight;
  pop.style.left = Math.max(6, Math.min(W - pw - 6, r.left)) + 'px';
  pop.style.top = (up ? r.top - ph - 4 : r.bottom + 4) + 'px';
  pop.classList.add(up ? 'up' : 'dn');
  const on = items.findIndex(it => it.classList.contains('on')); mark(on >= 0 ? on : step(-1, 1), false);
  if (items[cur]) { const it = items[cur]; pop.scrollTop = Math.max(0, it.offsetTop - pop.clientHeight / 2 + it.offsetHeight / 2); }
  addEventListener('pointerdown', outside, true); addEventListener('keydown', key, true); addEventListener('resize', lost); addEventListener('blur', lost);
  document.addEventListener('scroll', scrolled, true);
};
const ours = t => t && t.tagName === 'SELECT' && !t.multiple && !(t.size > 1) && !t.classList.contains('native');
addEventListener('mousedown', e => {
  const s = e.target; if (!ours(s) || e.button !== 0) return;
  e.preventDefault(); s.focus({ preventScroll: true });
  if (sel === s) close(false); else open(s);
}, true);
addEventListener('keydown', e => {
  const s = e.target; if (pop || !ours(s)) return;
  if (e.key === ' ' || e.key === 'Enter' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))) { e.preventDefault(); e.stopPropagation(); open(s); }
}, true);
window.StudioSelPop = { open, close };
})();
