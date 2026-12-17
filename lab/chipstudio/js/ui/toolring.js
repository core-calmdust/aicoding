/* BIT8YTE — the tools, and the ring that picks them. The left button works with the tool picked (S.toolL); the right
   button, held, opens a ring of the eight tools around the pointer: move toward one and let go to pick it. A right
   click that does not move leaves the ring open: click a tool, or the middle for the place's own menu (where it has
   one), or anywhere else to close it. The toolbar's tool button opens the same ring. */
(function (G) {
'use strict';
// clockwise from the top
const TOOLS = [
  ['select', '<path d="M5 3l14 8-6 2-2 6z"/>'],
  ['draw', '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'],
  ['erase', '<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H7z"/><path d="M9 11l5 5"/>'],
  ['scissors', '<circle cx="6" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M8.2 7.8L20 18M8.2 16.2L20 6"/>'],
  ['glue', '<path d="M9 4h6v4l-1 2h-4l-1-2z"/><path d="M10 10v3a2 2 0 0 0 4 0v-3"/><path d="M12 15v3"/><path d="M5 21h14"/>'],
  ['curve', '<path d="M3 19c5 0 6-14 18-14"/><circle cx="3" cy="19" r="1.6"/><circle cx="21" cy="5" r="1.6"/>'],
  ['velocity', '<path d="M6 20V10M12 20V4M18 20v-7"/><path d="M3 20h18"/>'],
  ['zoom', '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M8 10.5h5M10.5 8v5"/>'],
];
const ICON = {}; for (const [k, p] of TOOLS) ICON[k] = p;
const R0 = 26, R1 = 86;   // the middle, and the ring's outer edge (px)

class Ring {
  constructor(app) {
    this.app = app; this.el = null; this.open = false;
    addEventListener('keydown', e => { if (this.open && e.key === 'Escape') { e.stopPropagation(); this.close(); } }, true);
  }
  build(cx, cy, center) {
    this.close();
    const el = this.el = document.createElement('div'); el.className = 'tring';
    const x = Math.max(R1 + 4, Math.min(innerWidth - R1 - 4, cx)), y = Math.max(R1 + 4, Math.min(innerHeight - R1 - 4, cy));
    this.cx = x; this.cy = y; el.style.left = x + 'px'; el.style.top = y + 'px';
    const cur = this.app.S.toolL;
    TOOLS.forEach(([k], i) => {
      const a = -Math.PI / 2 + i * Math.PI / 4, r = (R0 + R1) / 2 + 2, b = document.createElement('button');
      b.className = 'tr' + (k === cur ? ' cur' : ''); b.dataset.t = k; b.style.left = Math.cos(a) * r + 'px'; b.style.top = Math.sin(a) * r + 'px';
      b.innerHTML = '<svg viewBox="0 0 24 24">' + ICON[k] + '</svg><span>' + G.T('tool_' + k) + '</span>';
      b.title = G.T('tool_' + k + 'H');
      b.onpointerup = e => { if (this.mode === 'click') { e.stopPropagation(); this.pick(k); } };
      el.append(b);
    });
    const mid = document.createElement('button'); mid.className = 'trm' + (center ? '' : ' off'); mid.innerHTML = center ? '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>' : '';
    if (center) { mid.title = G.T('ringMenu'); mid.onpointerup = e => { if (this.mode === 'click') { e.stopPropagation(); const at = [this.cx, this.cy]; this.close(); center(at[0], at[1]); } }; }
    el.append(mid);
    document.body.append(el); this.open = true; this.hot = null;
    this.outside = e => { if (!this.el || this.el.contains(e.target)) return; this.close(); };
    setTimeout(() => { if (this.open) addEventListener('pointerdown', this.outside, true); }, 0);
  }
  // the tool the pointer points at from the middle (null inside the middle)
  aim(x, y) { const dx = x - this.cx, dy = y - this.cy; if (Math.hypot(dx, dy) < R0) return null; const i = Math.round((Math.atan2(dy, dx) + Math.PI / 2) / (Math.PI / 4)); return TOOLS[((i % 8) + 8) % 8][0]; }
  light(k) { if (k === this.hot) return; this.hot = k; for (const b of this.el.querySelectorAll('.tr')) b.classList.toggle('hot', b.dataset.t === k); }
  // a right press on an editing surface: the ring opens there and follows the pointer until it is let go
  press(e, center) {
    e.preventDefault(); e.stopImmediatePropagation();
    this.build(e.clientX, e.clientY, center); this.mode = 'drag'; const x0 = e.clientX, y0 = e.clientY; let far = false;
    const mv = ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) far = true; this.light(this.aim(ev.clientX, ev.clientY)); };
    const up = ev => {
      removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true);
      const k = this.aim(ev.clientX, ev.clientY);
      if (far && k) { ev.stopPropagation(); this.pick(k); } else if (far) this.close(); else setTimeout(() => { if (this.el) this.mode = 'click'; }, 0);   // (after this release, which lands on the middle)
    };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
  }
  // opened from a button: it stays until a tool is clicked
  show(cx, cy) { this.build(cx, cy, null); this.mode = 'click'; }
  pick(k) { this.close(); this.app.setTool('toolL', k); }
  close() { if (this.el) this.el.remove(); this.el = null; this.open = false; this.mode = null; if (this.outside) removeEventListener('pointerdown', this.outside, true); this.outside = null; }
  /* the ring on an element: a right press where `where(e)` says the place edits (else the element's own right
     click works as before); center(e) is the place's own menu (center.when(e): whether it has one there) */
  attach(el, where, center) {
    el.addEventListener('pointerdown', e => { if (e.button !== 2 || (where && !where(e)) || window.StudioKeys.ctrlClick(e)) return; this.press(e, center && (!center.when || center.when(e)) ? () => center(e) : null); }, true);
  }
}
Ring.TOOLS = TOOLS.map(t => t[0]); Ring.ICON = ICON;
// a tool's icon as the mouse cursor (dark outline, white line), its hot spot where the tool works
const HOT = { select: [5, 3], draw: [4, 20], erase: [6, 18], scissors: [12, 12], glue: [12, 20], curve: [3, 19], velocity: [12, 12], zoom: [10, 10] }, CUR = {};
Ring.cursor = k => {
  if (!ICON[k]) return 'default'; if (CUR[k]) return CUR[k];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#0a0d12" stroke-width="4">${ICON[k]}</g><g stroke="#fff" stroke-width="1.8">${ICON[k]}</g></svg>`;
  const h = HOT[k] || [12, 12]; return (CUR[k] = `url("data:image/svg+xml,${encodeURIComponent(s)}") ${h[0]} ${h[1]}, crosshair`);
};
G.StudioRing = Ring;
})(typeof globalThis !== 'undefined' ? globalThis : this);
