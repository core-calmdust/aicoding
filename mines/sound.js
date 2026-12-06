/* MineSound — the sounds of キノコスイーパー, made with Web Audio (no files, no music: effects only).
   The forest by day: soft wooden mallets and plucked notes in a small mossy room (a short generated reverb), leaves and moss as
   filtered noise. Opening cells rings a pentatonic step for each ring of the cascade (a big opening climbs a run of notes); a flag
   is a little stake pushed into the moss with a flutter of cloth; a mushroom going off is a soft "poff" of spores (no explosion
   noise), the clear a breath of wind in the leaves, a wooden strum and a small bird's call. Only whole-number harmonics in the
   pitched sounds. Hidden page → suspended; the iPhone revive/rebuild of ひとふでライン's sound.js (same causes, same cure). */
(function () {
'use strict';
let ctx = null, out = null, wet = null, bus = null, on = true, vol = 0.8;
const PENTA = [0, 2, 4, 7, 9], ROOT = 67;   // G major pentatonic from G4
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC();
  out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination);
  // a small soft room (moss swallows the highs): decaying stereo noise, low-passed
  const len = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 4242 + c * 911, lp = 0; for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const x = (s / 0x7fffffff) * 2 - 1; lp += (x - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 3.4); } }
  const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.26; wet.connect(cv); cv.connect(out);
  newBus();
  ctx.onstatechange = () => { if (ctx && ctx.state !== 'running' && !document.hidden && on) stale = true; };
  return ctx;
}
let stale = false, rebuilding = false, away = false;
function rebuild() {
  if (rebuilding) return; rebuilding = true;
  const old = ctx; ctx = null; out = wet = bus = null;
  // (the old one is closed a little later: a sound it was just given — this tap's own — still rings out if it can)
  if (old) setTimeout(() => { try { if (old.state !== 'closed') old.close(); } catch (e) {} }, 1500);
  init(); if (ctx && ctx.resume) ctx.resume().catch(() => {}); stale = false;
  try { const b = ctx.createBuffer(1, 1, ctx.sampleRate), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch (e) {}
  setTimeout(() => { rebuilding = false; }, 300);
}
function revive(inGesture) {
  if (!ctx || !on || document.hidden) return;
  if (ctx.state === 'closed') { if (inGesture) rebuild(); return; }
  if (ctx.state === 'running') { stale = false; return; }
  // (2026-12-06) a new context is built only inside a real tap: one built on a finger press, in a drag or in a timer starts
  // locked on iPhone (Safari lets sound start only in a tap's touchend, a click or a key) and stayed silent until the next tap.
  // A tap whose resume did not bring the context back (noted 400 ms later) makes the next tap build a fresh one.
  if (inGesture && stale) { rebuild(); return; }
  const c = ctx; try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  if (inGesture) setTimeout(() => { if (ctx === c && c.state !== 'running' && !document.hidden && on) stale = true; }, 400);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = true; if (ctx) { try { ctx.suspend(); } catch (e) {} } } else revive(false); });
addEventListener('pagehide', () => { away = true; });
addEventListener('blur', () => { away = true; });
addEventListener('pageshow', e => { if (e.persisted) away = true; revive(false); });
addEventListener('focus', () => revive(false));
function newBus() { bus = ctx.createGain(); bus.gain.value = 1; bus.connect(out); bus.connect(wet); }
function hush(sec) { if (!bus) return; const b = bus, t = ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + sec); setTimeout(() => { try { b.disconnect(); } catch (e) {} }, sec * 1000 + 200); newBus(); }
// real: a tap (a touchend that did not move), a click, a key, a mouse press — the only moments iPhone lets a context start.
// Called without it (a finger press, from board.js), it only makes the first context / tries resume(); it never rebuilds.
function unlock(real) { real = real === true; if (ctx && away && on && !document.hidden) { if (real) { away = false; if (ctx.state === 'running') rebuild(); else revive(true); } else revive(false); return; } if (ctx && (stale || ctx.state !== 'running') && on) { revive(real); return; } const c = init(); if (c && c.state !== 'running' && !document.hidden) c.resume(); }
const ok = () => on && init() && ctx.state !== 'closed';

// ---- voices
// a wooden mallet / kalimba tine: a sine with whole-number partials that fade fast (2nd soft, 3rd and 4th a click of brightness)
function mallet(f, t, o = {}) {
  const g = ctx.createGain(), peak = o.gain != null ? o.gain : 0.25, dec = o.decay || 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (o.atk || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 4200; lp.Q.value = 0.3;
  const osc = [];
  const part = (mul, amp, len, type) => { if (f * mul > 15000) return; const x = ctx.createOscillator(); x.type = type || 'sine'; x.frequency.setValueAtTime(f * mul, t); if (o.bend) x.frequency.exponentialRampToValueAtTime(f * mul * o.bend, t + dec * 0.7); const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + len); x.connect(a); a.connect(g); osc.push(x); };
  part(1, 1, dec);
  part(2, o.h2 != null ? o.h2 : 0.18, dec * 0.45, 'triangle');
  part(3, o.h3 != null ? o.h3 : 0.05, dec * 0.25);
  part(4, o.bright != null ? o.bright : 0.07, 0.07);
  g.connect(lp); lp.connect(o.dry ? out : bus);
  osc.forEach(x => { x.start(t); x.stop(t + dec + 0.05); });
}
// a band of noise (leaves, moss, cloth, spores): f centre, q, length, level, an optional sweep to f2
function noise(t, f, q, len, gain, f2, dest) {
  const n = Math.max(1, Math.floor(ctx.sampleRate * len)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2) * Math.min(1, k * 40); }
  const s = ctx.createBufferSource(); s.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + len); bp.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain; s.connect(bp); bp.connect(g); g.connect(dest || bus); s.start(t);
}
// a small bird's call: one pure tone gliding up (or down), a quick swell and fall — no harmonics, nothing metallic
function chirp(t, f0, f1, len, gain) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.02);
}
// a soft low thump (a body under the sound: the stake, the poff)
function thump(t, f, len, gain, bend) {
  const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'sine'; x.frequency.setValueAtTime(f, t); x.frequency.exponentialRampToValueAtTime(f * (bend || 0.5), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  x.connect(g); g.connect(out); x.start(t); x.stop(t + len + 0.02);
}
// a bee's buzz (2026-12-05 ハチの巣版): a sawtooth near 200 Hz, its loudness fluttering at the wingbeat (an LFO on the gain) and its pitch
// wandering a little, through a soft low-pass — a short living hum, never a harsh alarm
function buzz(t, f, len, gain, f2) {
  const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  vib.frequency.value = 7; vg.gain.value = f * 0.03; vib.connect(vg); vg.connect(o.frequency);
  lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 2.5;
  lfo.frequency.value = 38; lg.gain.value = 0.45; am.gain.value = 0.55; lfo.connect(lg); lg.connect(am.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.05); g.gain.setValueAtTime(gain, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(lp); lp.connect(am); am.connect(g); g.connect(bus);
  [o, lfo, vib].forEach(x => { x.start(t); x.stop(t + len + 0.05); });
}
const note = st => ROOT + PENTA[((st % 5) + 5) % 5] + 12 * Math.floor(st / 5);

// ---- the game's sounds
let lastOpen = 0, run = 0;
const S = {
  get on() { return on; }, set on(v) { on = !!v; if (ctx) (on ? ctx.resume() : ctx.suspend()); },
  set volume(v) { vol = v; if (out) out.gain.value = v; },
  unlock, wake: unlock,
  // the cascade: each ring d of maxD opened rings the next pentatonic step (a single cell: one short pluck). A big opening climbs a
  // run of up to ten notes and its last ring lands an octave above where it started; leaves rustle with the first ring.
  open(d, maxD) {
    if (!ok()) return; const t = ctx.currentTime;
    if (d === 0) { const now = performance.now(); run = now - lastOpen < 1400 ? Math.min(run + 1, 6) : 0; lastOpen = now; noise(t, 2400, 0.9, 0.09, maxD > 1 ? 0.07 : 0.045); thump(t, 220, 0.08, 0.06, 0.6); }
    const steps = Math.min(10, Math.max(1, maxD + 1)), st = maxD < 1 ? run : Math.round(d / Math.max(1, maxD) * (steps - 1)) + Math.min(run, 2);
    if (maxD > 0 && d > 0 && d < maxD && maxD > 10 && d % Math.ceil(maxD / 10)) return;   // a long cascade: about ten notes in all
    mallet(midi(note(st)), t, { gain: maxD < 1 ? 0.16 : 0.13 + 0.05 * (d / Math.max(1, maxD)), decay: maxD < 1 ? 0.45 : 0.6, h2: 0.22, bright: 0.06, lp: 3600 + st * 160 });
    if (d === maxD && maxD >= 3) mallet(midi(note(st) + 12), t + 0.05, { gain: 0.07, decay: 0.9, h2: 0.1, bright: 0.04 });
  },
  // a flag: the stake pushed into the moss (a woody knock) and the cloth (a short airy flutter)
  flag(hive) { if (!ok()) return; const t = ctx.currentTime; if (hive) { mallet(midi(84), t, { gain: 0.08, decay: 0.22, h2: 0.25, bright: 0.1, lp: 4200 }); mallet(midi(88), t + 0.05, { gain: 0.05, decay: 0.25, h2: 0.2, lp: 4200 }); noise(t, 4200, 1.6, 0.06, 0.035); return; } thump(t, 320, 0.07, 0.12, 0.55); mallet(midi(79), t, { gain: 0.08, decay: 0.16, h2: 0.4, h3: 0.2, bright: 0.12, lp: 2600 }); noise(t + 0.04, 3600, 1.4, 0.12, 0.05, 1800); },
  unflag() { if (!ok()) return; const t = ctx.currentTime; noise(t, 1800, 1.2, 0.08, 0.05, 3200); mallet(midi(74), t, { gain: 0.05, decay: 0.12, h2: 0.3, lp: 2000 }); },
  // a mushroom goes off: a soft low poff of spores, a little falling sigh (gentle, not a bang)
  boom(hive) { if (!ok()) return; const t = ctx.currentTime;
    // the hive: the cap pops, a bee hums out in a little loop and settles in a huff
    if (hive) { mallet(midi(67), t, { gain: 0.1, decay: 0.25, h2: 0.35, bend: 1.12, lp: 2600 }); noise(t + 0.02, 2600, 1.2, 0.08, 0.06); buzz(t + 0.12, 190, 0.85, 0.075, 240); buzz(t + 0.5, 230, 0.45, 0.05, 170); mallet(midi(57), t + 0.95, { gain: 0.09, decay: 0.7, h2: 0.1, bend: 0.95, lp: 1400 }); return; }
    mallet(midi(64), t, { gain: 0.1, decay: 0.3, h2: 0.3, bend: 1.08, lp: 2400 });
    thump(t + 0.42, 140, 0.35, 0.28, 0.45); noise(t + 0.42, 900, 0.6, 0.55, 0.22, 380); noise(t + 0.44, 4200, 0.8, 0.4, 0.05, 1500);
    mallet(midi(55), t + 0.62, { gain: 0.12, decay: 0.8, h2: 0.1, bend: 0.94, lp: 1400 }); mallet(midi(50), t + 0.8, { gain: 0.1, decay: 1, h2: 0.08, bend: 0.94, lp: 1200 }); },
  // one step back after a mushroom: the moss closes again (a short rising rewind)
  undo() { if (!ok()) return; const t = ctx.currentTime; [0, 2, 4].forEach((k, i) => mallet(midi(note(4 - k)), t + i * 0.05, { gain: 0.08, decay: 0.3, h2: 0.15, lp: 2600 })); noise(t, 1500, 0.9, 0.2, 0.04, 3000); },
  // giving up: the hidden mushrooms show one after another (small soft pops, falling)
  pop(k) { if (!ok()) return; k = k | 0; const t = ctx.currentTime; noise(t, 1600 - (k % 6) * 120, 2, 0.05, 0.05); mallet(midi(note(6 - (k % 7))), t, { gain: 0.06, decay: 0.2, h2: 0.3, lp: 2200 }); },
  // the clear (2026-12-04 森の雰囲気に): a breath of wind through the leaves, a warm wooden G-major strum low to high (no sparkle on
  // top), two short calls of a small bird answering each other, and a soft wooden fifth to close — a clean tail of a little over a second
  clear(hive) { if (!ok()) return; hush(0.08); const t = ctx.currentTime + 0.09; wet.gain.setTargetAtTime(0.2, ctx.currentTime, 0.05);
    if (hive) { buzz(t + 0.75, 260, 0.35, 0.03, 320); buzz(t + 1.05, 300, 0.3, 0.025, 360); }
    noise(t, 900, 0.6, 0.9, 0.05, 2600); noise(t + 0.15, 3200, 0.8, 0.6, 0.02, 5200);
    [43, 50, 55, 59, 62, 67].forEach((m, i) => mallet(midi(m), t + 0.06 + i * 0.08, { gain: m < 50 ? 0.1 : 0.11, decay: 1.05 - i * 0.04, h2: m < 50 ? 0.04 : 0.1, bright: 0, lp: m < 50 ? 1300 : 2600 }));
    chirp(t + 0.62, 2700, 3500, 0.075, 0.03); chirp(t + 0.71, 3000, 3800, 0.07, 0.028);
    chirp(t + 0.98, 3300, 2600, 0.12, 0.022);
    mallet(midi(67), t + 0.9, { gain: 0.07, decay: 1.2, h2: 0.06, lp: 2200 }); mallet(midi(74), t + 0.9, { gain: 0.05, decay: 1.1, h2: 0.05, lp: 2400 }); },
  hint() { if (!ok()) return; const t = ctx.currentTime; mallet(midi(note(5)), t, { gain: 0.1, decay: 0.9, h2: 0.1 }); mallet(midi(note(7)), t + 0.09, { gain: 0.07, decay: 1, h2: 0.1 }); },
  // the chapter's last stage: its chord rings up and holds
  lvDone() { if (!ok()) return; const t = ctx.currentTime; [0, 7, 12, 16, 19, 23, 26].forEach((iv, i) => mallet(midi(55 + iv), t + i * 0.07, { gain: 0.14 - i * 0.008, decay: 1.4, lp: 4200, bright: 0.03 })); },
  // into a new chapter: a rising sweep and the chord (each chapter a little brighter round the circle of fifths)
  level(l) { if (!ok()) return; const t = ctx.currentTime, k = [0, 7, 2, 9, 4, 11, 5][(l || 0) % 7] - ((l || 0) % 7 >= 4 ? 12 : 0), r = 60 + k;
    [0, 2, 4, 7, 9, 12, 14, 16].forEach((iv, i) => mallet(midi(r + iv), t + i * 0.045, { gain: 0.06 + i * 0.007, decay: 0.5, lp: 3000 + i * 400, bright: 0.04 }));
    [0, 4, 7, 11, 14].forEach((iv, i) => mallet(midi(r + 12 + iv), t + 0.42 + i * 0.035, { gain: 0.1, decay: 1.2, lp: 4000, bright: 0.03 }));
    mallet(midi(r - 12), t + 0.42, { gain: 0.12, decay: 1.3, lp: 1200, h2: 0.05, bright: 0 }); noise(t, 2000, 0.7, 0.4, 0.04, 6000); },
  // the shared rewards (the same moments as the sister games)
  coin(k) { if (!ok()) return; const t = ctx.currentTime; mallet(midi(91 + [0, 2, 4, 7][(k || 0) % 4]), t, { gain: 0.08, decay: 0.35, bright: 0.2, lp: 8000 }); },
  stamp() { if (!ok()) return; const t = ctx.currentTime; thump(t, 160, 0.12, 0.2, 0.6); noise(t, 500, 1, 0.06, 0.1); mallet(midi(84), t + 0.04, { gain: 0.1, decay: 0.9, bright: 0.15 }); },
  rumble() { if (!ok()) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) noise(t + i * 0.08, 900 + (i % 3) * 300, 1.2, 0.04, 0.05); },
  rare() { if (!ok()) return; const t = ctx.currentTime; [0, 4, 7, 11, 12, 16, 19, 24].forEach((iv, i) => mallet(midi(72 + iv), t + i * 0.06, { gain: 0.11, decay: 1.6, bright: 0.15 })); },
  // a button: the faintest tap of a leaf
  tap() { if (!ok()) return; noise(ctx.currentTime, 3200, 1.3, 0.035, 0.03); },
};
S.popCap = S.pop;
window.MineSound = S;
{ const T = new Map(), o = { capture: true, passive: true };   // (a touch is a tap when the finger did not travel: a dragged touchend is not a gesture on iPhone)
  addEventListener('touchstart', e => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, o);
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { const q = T.get(t.identifier); if (q && Math.hypot(t.clientX - q.x, t.clientY - q.y) > 10) q.m = true; } }, o);
  addEventListener('touchend', e => { let tap = false; for (const t of e.changedTouches) { const q = T.get(t.identifier); T.delete(t.identifier); if (q && !q.m) tap = true; } unlock(tap); }, o);
  addEventListener('touchcancel', e => { for (const t of e.changedTouches) T.delete(t.identifier); }, o);
  addEventListener('click', () => unlock(true), o);
  addEventListener('keydown', e => unlock(e.key !== 'Escape'), o);
  addEventListener('pointerdown', e => unlock(e.pointerType === 'mouse'), o); }
})();
