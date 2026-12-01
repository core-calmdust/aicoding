/* HitoSound — the sounds of ひとふでライン, made with Web Audio (no files).
   A soft mallet (kalimba-like: a sine with a quick inharmonic partial) through a small generated room reverb.
   Each line drawn rings the next step of a major pentatonic scale, climbing with the progress of the figure, so the last line
   lands on the top note; the clear is a rising arpeggio with a bell shimmer. Undo is the same note, muted and falling. */
(function () {
'use strict';
let ctx = null, out = null, wet = null, bus = null, on = true, vol = 0.8;
const PENTA = [0, 2, 4, 7, 9];
function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC();
  out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination);
  // a small room: decaying stereo noise as the impulse response
  const len = Math.floor(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 12345 + c * 777; for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = ((s / 0x7fffffff) * 2 - 1) * Math.pow(1 - i / len, 3.2); } }
  const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.22; wet.connect(cv); cv.connect(out);
  newBus();
  // iOS: after another app or a call the context can stay 'suspended' or 'interrupted'; note it, and the next touch revives it
  ctx.onstatechange = () => { if (ctx && ctx.state !== 'running' && !document.hidden && on) stale = true; };
  return ctx;
}
/* (2026-12-02 ユーザー「別のアプリから戻ると音が鳴らない」 iPhone Safari) Hidden: suspend (no sound in the background). Back
   (visibilitychange / pageshow / focus): resume. On the next touch, if the context is still not running, resume inside the
   gesture; if that fails, or it is closed, or it is still not running 400 ms later, build a new context (output, room, bus). */
let stale = false, rebuilding = false;
function rebuild() {
  if (rebuilding) return; rebuilding = true;
  const old = ctx; ctx = null; out = wet = bus = null;
  try { if (old && old.state !== 'closed') old.close(); } catch (e) {}
  init(); if (ctx && ctx.resume) ctx.resume().catch(() => {}); stale = false;
  setTimeout(() => { rebuilding = false; }, 300);
}
function revive(inGesture) {
  if (!ctx || !on || document.hidden) return;
  if (ctx.state === 'closed') { if (inGesture) rebuild(); return; }
  if (ctx.state === 'running') { stale = false; return; }
  const c = ctx; let p; try { p = c.resume(); } catch (e) { p = Promise.reject(e); }
  Promise.resolve(p).catch(() => { if (inGesture && ctx === c) rebuild(); });
  if (inGesture) setTimeout(() => { if (ctx === c && c.state !== 'running' && !document.hidden && on) rebuild(); }, 400);
}
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { try { ctx.suspend(); } catch (e) {} } else revive(false); });
addEventListener('pageshow', () => revive(false));
addEventListener('focus', () => revive(false));
// every voice goes through a bus (to the output and the room); the clear fades the bus out first, so no note of the stroke is still
// ringing when its chord comes (2026-12-02 ユーザー「最後の余韻が不協和っぽく耳に残る」)
function newBus() { bus = ctx.createGain(); bus.gain.value = 1; bus.connect(out); bus.connect(wet); }
function hush(sec) { if (!bus) return; const b = bus, t = ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + sec); setTimeout(() => { try { b.disconnect(); } catch (e) {} }, sec * 1000 + 200); newBus(); }
function unlock() { if (ctx && (stale || ctx.state !== 'running') && on) { revive(true); return; } const c = init(); if (c && c.state !== 'running' && !document.hidden) c.resume(); }
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
// one mallet strike
function mallet(f, t, o = {}) {
  const g = ctx.createGain(), dry = o.gain != null ? o.gain : 0.32, dec = o.decay || 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(dry, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 5200; lp.Q.value = 0.4;
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(f, t);
  if (o.bend) o1.frequency.exponentialRampToValueAtTime(f * o.bend, t + dec * 0.7);
  // the bright partial, gone fast (slightly inharmonic like a real bar; o.pure leaves it out — only whole-number harmonics)
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(f * (o.pure ? 4 : 4.02), t);
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.bright != null ? o.bright : 0.12), t + 0.003); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  const o3 = ctx.createOscillator(); o3.type = 'triangle'; o3.frequency.setValueAtTime(f * 2, t);
  const g3 = ctx.createGain(); g3.gain.setValueAtTime(0.0001, t); g3.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g3.gain.exponentialRampToValueAtTime(0.0001, t + dec * 0.45);
  o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g); g.connect(lp); lp.connect(o.dry ? out : bus);
  [o1, o2, o3].forEach(x => { x.start(t); x.stop(t + dec + 0.05); });
}
// the soft touch of the pen: a short band of noise
function touch(t, f = 2600, gain = 0.05) {
  const n = Math.floor(ctx.sampleRate * 0.04), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = ctx.createBufferSource(); s.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.value = gain; s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
}
// the note for the k-th line of n (0-based): up the pentatonic over about two octaves, from C5
function noteOf(k, n) { const steps = Math.min(12, Math.max(5, n)); const st = n <= 1 ? 0 : Math.round(k / (n - 1) * (steps - 1)); return 72 + PENTA[st % 5] + 12 * Math.floor(st / 5); }
const S = {
  get on() { return on; }, set on(v) { on = !!v; if (ctx) (on ? ctx.resume() : ctx.suspend()); },
  set volume(v) { vol = v; if (out) out.gain.value = v; },
  unlock,
  start() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(67), t, { gain: 0.2, decay: 0.6, bright: 0.06 }); touch(t, 1800, 0.04); },
  // (2026-12-01) the sound follows the ink's journey: as the figure fills, the mallet opens up (brighter, a longer ring, more room)
  // and past half way a soft octave below joins in — the same climb the colour makes
  line(k, n) { if (!on || !init()) return; const t = ctx.currentTime, m = noteOf(k, n), p = n <= 1 ? 1 : k / (n - 1);
    wet.gain.setTargetAtTime(0.18 + 0.12 * p, t, 0.08);
    mallet(midi(m), t, { lp: 3600 + 3800 * p, bright: 0.08 + 0.1 * p, decay: 0.8 + 0.4 * p });
    if (p > 0.5) mallet(midi(m - 12), t + 0.012, { gain: 0.12 * (p - 0.5) * 2, decay: 1 + 0.6 * p, lp: 2200, bright: 0.02 });
    touch(t, 2400 + (m - 72) * 60, 0.045); },
  back(k, n) { if (!on || !init()) return; const t = ctx.currentTime, m = noteOf(k, n); wet.gain.setTargetAtTime(0.18 + 0.12 * (n <= 1 ? 0 : k / (n - 1)), t, 0.08); mallet(midi(m - 12), t, { gain: 0.16, decay: 0.32, lp: 1600, bend: 0.94, bright: 0.02 }); },
  dead() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(64), t, { gain: 0.15, decay: 0.5, lp: 1800 }); mallet(midi(60), t + 0.16, { gain: 0.15, decay: 0.7, lp: 1500 }); },
  hint() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(84), t, { gain: 0.12, decay: 1.1 }); mallet(midi(91), t + 0.09, { gain: 0.08, decay: 1.2 }); },
  // the clear: the stroke's notes fade (0.08 s), then a plain major chord rises — triad and octave only, whole-number harmonics,
  // a soft low-pass, little room, and it dies away within about 0.8 s
  clear(n) {
    if (!on || !init()) return; hush(0.08); const t = ctx.currentTime + 0.09;
    wet.gain.setTargetAtTime(0.1, ctx.currentTime, 0.05);
    [60, 64, 67, 72].forEach((m, i) => mallet(midi(m + 12), t + i * 0.06, { gain: 0.16, decay: 0.75, lp: 3400, bright: 0.03, pure: true }));
    [60, 67, 72].forEach(m => mallet(midi(m), t + 0.26, { gain: 0.09, decay: 0.8, lp: 2400, bright: 0, pure: true }));
  },

  // LEVEL complete: the level's chord rings up and holds (a major 9th, with a bell on top)
  lvDone() { if (!on || !init()) return; const t = ctx.currentTime;
    [0, 7, 12, 16, 19, 24].forEach((iv, i) => mallet(midi(60 + iv), t + i * 0.07, { gain: 0.18 - i * 0.012, decay: 1.1, lp: 4200, bright: 0.04, pure: true })); },
  // into a new LEVEL: a rising sweep of the scale to the new level's key (each level a step higher round the circle of fifths),
  // then its chord — a curtain opening
  level(l) { if (!on || !init()) return; const t = ctx.currentTime, k = [0, 7, 2, 9, 4, 11, 5][(l || 0) % 7] - ((l || 0) % 7 >= 4 ? 12 : 0), r = 60 + k;
    [0, 2, 4, 7, 9, 12, 14, 16].forEach((iv, i) => mallet(midi(r + iv), t + i * 0.045, { gain: 0.07 + i * 0.008, decay: 0.5, lp: 3000 + i * 400, bright: 0.04 }));
    [0, 4, 7, 12].forEach((iv, i) => mallet(midi(r + 12 + iv), t + 0.42 + i * 0.03, { gain: 0.14, decay: 1.1, lp: 4000, bright: 0.04, pure: true }));
    mallet(midi(r), t + 0.42, { gain: 0.14, decay: 1.2, lp: 1200, bright: 0, pure: true });
    touch(t, 1400, 0.05); },
  // a coin landing: a short bright bell (the k-th of a shower climbs a little)
  coin(k) { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(91 + [0, 2, 4, 7][(k || 0) % 4]), t, { gain: 0.09, decay: 0.35, bright: 0.25, lp: 8000 }); },
  // rewards: a stamp pressed (a soft thump and a bell), the gacha crank (a rattle), a capsule pop, a rare one (a rising shimmer)
  stamp() { if (!on || !init()) return; const t = ctx.currentTime; touch(t, 500, 0.12); mallet(midi(84), t + 0.04, { gain: 0.12, decay: 0.9, bright: 0.2 }); },
  rumble() { if (!on || !init()) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) touch(t + i * 0.08, 900 + (i % 3) * 300, 0.05); },
  pop() { if (!on || !init()) return; const t = ctx.currentTime; touch(t, 3200, 0.08); mallet(midi(79), t, { gain: 0.18, decay: 0.5, bend: 1.06 }); mallet(midi(86), t + 0.06, { gain: 0.12, decay: 0.7 }); },
  rare() { if (!on || !init()) return; const t = ctx.currentTime; [0, 4, 7, 11, 12, 16, 19, 24].forEach((iv, i) => mallet(midi(72 + iv), t + i * 0.06, { gain: 0.14, decay: 1.6, bright: 0.2 })); },
  // the ink turned to the next colour of the stage's theme: a bright two-note chime, higher at each turn
  shift(z) { if (!on || !init()) return; const t = ctx.currentTime, r = 84 + [0, 4, 7, 12][(z || 1) % 4]; mallet(midi(r), t, { gain: 0.12, decay: 0.8, bright: 0.12, lp: 6000, pure: true }); mallet(midi(r + 7), t + 0.07, { gain: 0.09, decay: 0.9, bright: 0.1, lp: 6000, pure: true }); },
  tap() { if (!on || !init()) return; touch(ctx.currentTime, 3000, 0.035); },
};
window.HitoSound = S;
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
})();
