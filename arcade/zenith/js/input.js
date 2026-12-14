/* ZENITH — keys, pads and touch, all turned into one set of buttons (claude/zenith-spec.md §1).
   l r u d: steer / menus · a: accel (OK in menus) · b: boost (back in menus) · sl sr: side attack · st: pause / start.
   ax: the analog steer of a pad's left stick or the touch lever (−1 … 1), null when none is in use. */
const KEYS = {
  ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
  KeyZ: 'a', Space: 'a', KeyX: 'b', ShiftLeft: 'b', ShiftRight: 'b', KeyQ: 'sl', KeyE: 'sr',
  Enter: 'ok', Escape: 'esc', KeyP: 'st', Backspace: 'esc',
};
export const IN = {
  down: new Set(), was: new Set(), now: new Set(), ax: null, last: 'key', touchAuto: false,
  h(k) { return this.now.has(k) || (k === 'a' && this.touchAuto); },
  p(k) { return this.now.has(k) && !this.was.has(k); },
  // menus: OK = Enter / Z / Space / pad A; back = Esc / X / pad B
  ok() { return this.p('ok') || this.p('a'); },
  back() { return this.p('esc') || this.p('b'); },
};
const touch = new Set();
let padPrev = null;
export function initInput(stage) {
  addEventListener('keydown', e => {
    const k = KEYS[e.code]; if (!k) return;
    if (!e.repeat) IN.down.add(k); IN.last = 'key'; IN.touchAuto = false;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) IN.down.delete(k); });
  addEventListener('blur', () => IN.down.clear());
  initTouch(stage);
}
// one poll a frame: what is held now (keys + pad + touch), and what was held a frame ago
export function pollInput() {
  IN.was = IN.now; const now = new Set(IN.down);
  for (const k of touch) now.add(k);
  IN.ax = IN.last === 'touch' ? lever.ax : null;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4);
    const sx = p.axes[0] || 0, sy = p.axes[1] || 0;
    const any = p.buttons.some(x => x && x.pressed) || Math.abs(sx) > 0.3 || Math.abs(sy) > 0.5;
    if (any) IN.last = 'pad', IN.touchAuto = false;
    if (b(0) || b(7)) now.add('a');                // A / RT: accel
    if (b(1) || b(2) || b(5)) now.add('b');        // B / X / RB: boost
    if (b(6)) now.add('d');                         // LT: air brake
    if (b(4)) now.add('sl');                        // LB: side attack left (RB is boost; the right one is a quick double tap →→ or E)
    if (b(9)) now.add('st');
    if (b(14) || sx < -0.5) now.add('l');
    if (b(15) || sx > 0.5) now.add('r');
    if (b(12) || sy < -0.6) now.add('u');
    if (b(13) || sy > 0.6) now.add('d');
    if (b(0)) now.add('ok');
    if (b(1)) now.add('esc');
    if (IN.last === 'pad') IN.ax = Math.abs(sx) > 0.12 ? Math.sign(sx) * Math.min(1, (Math.abs(sx) - 0.12) / 0.8) : 0;
    padPrev = p;
  }
  IN.now = now;
}
export function rumble(ms, k) {
  try {
    const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q && q.connected);
    if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: Math.min(1, k + 0.2) });
    else if (IN.last === 'touch' && navigator.vibrate) navigator.vibrate(Math.min(60, ms));
  } catch (e) { /* no rumble here */ }
}

/* touch (phones, landscape): the left half is a lever — put a thumb down anywhere and slide it left / right (relative to
   where it came down); a quick flick sideways is the side attack. The right side has BOOST (big) and BRAKE.
   The accel is automatic. Menus are tapped (the page's own buttons). */
const lever = { id: null, x0: 0, ax: 0, t0: 0, lastX: 0 };
function initTouch(stage) {
  const el = document.getElementById('touch-ui'); if (!el) return;
  const zone = document.getElementById('t-lever'), knob = document.getElementById('t-knob');
  const btn = (id, key) => {
    const b = document.getElementById(id); if (!b) return;
    const on = e => { e.preventDefault(); touch.add(key); b.classList.add('down'); IN.last = 'touch'; IN.touchAuto = true; };
    const off = e => { e.preventDefault(); touch.delete(key); b.classList.remove('down'); };
    b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off); b.addEventListener('touchcancel', off);
  };
  btn('t-boost', 'b'); btn('t-brake', 'd');
  const W = () => zone.getBoundingClientRect().width;
  zone.addEventListener('touchstart', e => {
    e.preventDefault(); IN.last = 'touch'; IN.touchAuto = true;
    if (lever.id != null) return; const t = e.changedTouches[0];
    lever.id = t.identifier; lever.x0 = t.clientX; lever.lastX = t.clientX; lever.t0 = performance.now(); lever.ax = 0;
    knob.style.left = (t.clientX - zone.getBoundingClientRect().left) + 'px'; knob.style.top = (t.clientY - zone.getBoundingClientRect().top) + 'px'; knob.classList.add('on');
  }, { passive: false });
  zone.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === lever.id) {
      const span = W() * 0.22, d = t.clientX - lever.x0;
      lever.ax = Math.max(-1, Math.min(1, d / span));
      // a flick: far and fast → the side attack that way
      const now = performance.now();
      lever.hist = (lever.hist || []).filter(q => now - q[0] < 110); lever.hist.push([now, t.clientX]);
      const dx = t.clientX - lever.hist[0][1];
      if (Math.abs(dx) > W() * 0.16 && now - (lever.flickAt || 0) > 400) { const k = dx > 0 ? 'sr' : 'sl'; touch.add(k); setTimeout(() => touch.delete(k), 60); lever.flickAt = now; lever.hist = []; }
      knob.style.transform = `translate(-50%,-50%) translateX(${lever.ax * 34}px)`;
    }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === lever.id) { lever.id = null; lever.ax = 0; knob.classList.remove('on'); knob.style.transform = 'translate(-50%,-50%)'; } };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
}
