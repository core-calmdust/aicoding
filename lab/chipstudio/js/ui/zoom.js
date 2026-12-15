/* BIT8YTE — the zoom sliders in the lower right corner of a box (the arrangement, the piano roll, the tracker), as in
   a DAW: the horizontal zoom lies along the bottom edge, the vertical zoom stands up the right edge. Each slider runs on a
   log scale between its limits; drag or click it, turn the wheel over it, double-click to put the zoom back.
   attach(box, { h: axis, v: axis }) — axis: { get(), set(value), min(), max(), reset(), tip }; the box must be positioned.
   The returned object's sync() moves the thumbs to the values now (the box calls it when it draws). */
(function () {
'use strict';
const ICON = {
  h: '<svg viewBox="0 0 16 16"><path d="M2 3v10M14 3v10M4.5 8h7M6.5 6l-2 2 2 2M9.5 6l2 2-2 2"/></svg>',
  v: '<svg viewBox="0 0 16 16"><path d="M3 2h10M3 14h10M8 4.5v7M6 6.5l2-2 2 2M6 9.5l2 2 2-2"/></svg>'
};
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

function slider(box, dir, ax) {
  const wrap = el('div', 'zm zm' + dir), ic = el('i', 'zi', ICON[dir]), tr = el('div', 'zt'), th = el('b');
  tr.appendChild(th); if (dir === 'h') { wrap.appendChild(ic); wrap.appendChild(tr); } else { wrap.appendChild(tr); wrap.appendChild(ic); }
  box.appendChild(wrap);
  const lo = () => Math.log(Math.max(1e-6, ax.min())), hi = () => Math.log(Math.max(1e-6, ax.max()));
  const pos = () => { const a = lo(), b = hi(); return b - a < 1e-9 ? 0 : Math.max(0, Math.min(1, (Math.log(Math.max(1e-6, ax.get())) - a) / (b - a))); };
  const put = p => { const a = lo(), b = hi(); p = Math.max(0, Math.min(1, p)); ax.set(Math.exp(a + (b - a) * p)); sync(); };
  let last = -1;
  function sync() {
    const p = pos(); if (Math.abs(p - last) < 1e-4) return; last = p;
    if (dir === 'h') th.style.left = 'calc((100% - 10px) * ' + p.toFixed(4) + ')';
    else th.style.top = 'calc((100% - 10px) * ' + (1 - p).toFixed(4) + ')';
  }
  const at = e => { const r = tr.getBoundingClientRect(); return dir === 'h' ? (e.clientX - r.left - 5) / Math.max(1, r.width - 10) : 1 - (e.clientY - r.top - 5) / Math.max(1, r.height - 10); };
  tr.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
    tr.setPointerCapture(e.pointerId); wrap.classList.add('on'); put(at(e));
    const mv = ev => put(at(ev)), up = () => { wrap.classList.remove('on'); tr.removeEventListener('pointermove', mv); tr.removeEventListener('pointerup', up); tr.removeEventListener('pointercancel', up); };
    tr.addEventListener('pointermove', mv); tr.addEventListener('pointerup', up); tr.addEventListener('pointercancel', up);
  });
  wrap.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : -e.deltaY); put(pos() + Math.sign(d) * 0.04); }, { passive: false });
  wrap.addEventListener('dblclick', e => { e.preventDefault(); e.stopPropagation(); ax.reset(); last = -1; sync(); });
  wrap.addEventListener('pointerdown', e => e.stopPropagation());
  wrap.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
  const tip = () => { wrap.title = (window.T ? window.T(dir === 'h' ? 'zoomH' : 'zoomV') : ''); };
  tip(); wrap.addEventListener('pointerenter', tip);
  sync();
  return { sync, el: wrap, put, pos };
}

function attach(box, axes) {
  const S = {};
  for (const d of ['h', 'v']) if (axes[d]) S[d] = slider(box, d, axes[d]);
  return { sync() { for (const d in S) S[d].sync(); }, h: S.h, v: S.v };
}
window.StudioZoom = { attach };
})();
