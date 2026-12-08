/* NeonMirrorSound — the sounds of プリズマティカ: a soft synth zap for the laser on top of the mallet set (built on 橋をかけろ's (ひとふでライン's mallet and chords, plus the wood of the planks), made with Web Audio (no files).
   A soft mallet (kalimba-like: a sine with a quick inharmonic partial) through a small generated room reverb.
   Each line drawn rings the next step of a major pentatonic scale, climbing with the progress of the figure, so the last line
   lands on the top note; the clear is a rising arpeggio with a bell shimmer. Undo is the same note, muted and falling. */
(function () {
'use strict';
let ctx = null, out = null, wet = null, bus = null, on = true, vol = 0.8;
const PENTA = [0, 2, 4, 7, 9];
/* the sound themes (2026-12-02 ユーザー「なぞるときの音階もステージによって変わるように」): one per colour theme (board.js PALETTES,
   the same index), so a stage's colours and sounds come as a pair. Only pentatonic scales for the lines (no step that can clash, whatever the
   order), a key, an octave, and a small change of the mallet's grain: the second harmonic as a soft triangle or a pure sine, a
   little more or less of the 4th harmonic (whole numbers only), a softer or quicker attack. gain evens out the loudness (higher
   keys sound louder). The clear (and the chime at each turn of the ink's colour) is a jazzy chord with tensions in the theme's key
   (2026-12-02 ユーザー「マイナー系よりも7thとか11thとか、ジャジーなコードの複雑なやつがいいです」): a different chord for every theme,
   open voicings (only the root and fifth down low; the third, seventh and tensions in the middle and top; no minor-second clusters,
   no ♭9), strummed upwards 30 ms apart, whole-number harmonics only, gone in about 0.9 s. ch: the voicing in semitones above the
   bass note (48 + the key, C3–B3); ct: a trim (dB) that evens the chords' loudness (tools/sound.html measures it). */
const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], MIXO = [0, 2, 4, 7, 10];
const THEMES = [
  { k: 'mint',     sc: MAJ,  root: 72, h2: 'triangle', h2g: .05, br: .10, atk: .006, minor: 0 , trim: 1.5 },   // C major
  { k: 'ocean',    sc: MIN,  root: 69, h2: 'sine',     h2g: .06, br: .07, atk: .009, minor: 1 , trim: 0.6 },   // A minor (bright voicing: from the octave up)
  { k: 'sunset',   sc: MAJ,  root: 65, h2: 'triangle', h2g: .06, br: .09, atk: .007, minor: 0 , trim: -0.6 },   // F major
  { k: 'forest',   sc: MAJ,  root: 67, h2: 'sine',     h2g: .05, br: .08, atk: .008, minor: 0 , trim: 0 },   // G major
  { k: 'candy',    sc: MAJ,  root: 74, h2: 'triangle', h2g: .04, br: .12, atk: .005, minor: 0 , trim: 2.0 },   // D major, high and light
  { k: 'berry',    sc: MIN,  root: 64, h2: 'triangle', h2g: .06, br: .07, atk: .008, minor: 1 , trim: -0.9 },   // E minor
  { k: 'aurora',   sc: MIXO, root: 62, h2: 'sine',     h2g: .06, br: .09, atk: .010, minor: 0 , trim: -1.5 },   // D mixolydian pentatonic
  { k: 'citrus',   sc: MAJ,  root: 70, h2: 'triangle', h2g: .05, br: .11, atk: .005, minor: 0 , trim: 0.9 },   // B♭ major
  { k: 'tropical', sc: MAJ,  root: 63, h2: 'sine',     h2g: .05, br: .10, atk: .006, minor: 0 , trim: -1.2 },   // E♭ major (yonanuki — the Japanese major pentatonic)
  { k: 'twilight', sc: MAJ,  root: 64, h2: 'sine',     h2g: .05, br: .07, atk: .011, minor: 0 , trim: -0.9 },   // E major, soft
];
// the chords (semitones above the bass): maj9 · 9sus4 · maj7(♯11) · add9 · maj13 · 7sus4 · 13 · 6/9 · maj7 · maj9(♯11)
const CH = {
  mint:     { n: 'maj9',      v: [0, 7, 16, 23, 26] },
  ocean:    { n: '9sus4',     v: [0, 7, 17, 22, 26] },
  sunset:   { n: 'maj7(♯11)', v: [0, 7, 16, 23, 30] },
  forest:   { n: 'add9',      v: [0, 7, 16, 19, 26] },
  candy:    { n: 'maj13',     v: [0, 7, 16, 23, 26, 33] },
  berry:    { n: '7sus4',     v: [0, 7, 12, 17, 22] },
  aurora:   { n: '13',        v: [0, 7, 16, 22, 26, 33] },
  citrus:   { n: '6/9',       v: [0, 7, 16, 21, 26] },
  tropical: { n: 'maj7',      v: [0, 7, 16, 23, 31] },
  twilight: { n: 'maj9(♯11)', v: [0, 7, 16, 23, 26, 30] },
};
THEMES.forEach(t => { t.ch = CH[t.k].v; t.chord = CH[t.k].n; });
let TH = THEMES[0];
/* the patterns (2026-12-02 ユーザー「サウンドのパターンをすごく多くして欲しい。現在の延長線上の感じで」): on top of the stage's theme
   (key, scale, its own chord), each stage picks — from its number, so neighbouring stages differ and a stage always sounds the same —
   an instrument (the mallet's grain), a figure (how the lines' notes are played) and the clear's chord from a bank that fits the
   theme's scale. 10 themes × 9 instruments × 8 figures × 7–8 chords: over 5,000 combinations. Everything stays as before: the same
   pentatonic scales (no note that can clash), whole-number harmonics only, the climb to the top note on the last line, jazzy chords
   in open voicings. Stage 1 (seed 0) and the rules tour (no seed) keep the theme's own sound.
   An instrument: h2 / h2g — the second harmonic's wave and level; br — the 4th harmonic (the strike); h3 — a 3rd harmonic (whole
   number, for the plucked and bell-like ones); atk — the attack; dec / lp — the lines' ring and brightness (× the stroke's own);
   oct — an octave up for the lines in the lower keys (music box, celesta); trem — a vibraphone's slow tremolo (Hz); room — × the
   reverb; db — a trim that evens the loudness (measured with tools/sound.html, the RMS of the 12-line stroke). */
const INST = [
  { k: 'kalimba' },
  { k: 'marimba',   h2: 'sine',     h2g: .03, br: .16, atk: .004, dec: .7,  lp: .8,  db: 1.4 },
  { k: 'musicbox',  h2: 'sine',     h2g: .02, br: .05, h3: .04, atk: .003, dec: 1.1, lp: 1.1, oct: 1, db: -1.2 },
  { k: 'celesta',   h2: 'sine',     h2g: .05, br: .03, h3: .02, atk: .004, dec: 1.3, lp: 1,   oct: 1, db: -1.8 },
  { k: 'vibes',     h2: 'sine',     h2g: .02, br: .04, atk: .008, dec: 1.5, lp: .9, trem: 5.5, room: 1.2, db: -0.6 },
  { k: 'glass',     h2: 'sine',     h2g: .08, br: .0005, atk: .035, dec: 1.4, lp: .7, room: 1.35, db: -1.5 },
  { k: 'pluck',     h2: 'triangle', h2g: .12, br: .08, h3: .05, atk: .002, dec: .55, lp: 1.2, room: .8, db: 2.4 },
  { k: 'handbell',  h2: 'sine',     h2g: .03, br: .06, h3: .06, atk: .003, dec: 1.6, lp: 1,  room: 1.25, db: -1.9 },
  { k: 'softkeys',  h2: 'triangle', h2g: .09, br: .04, h3: .03, atk: .006, dec: .9,  lp: .85, db: 0.4 },
];
// the figures: 0 climb (each line the next step up) · 1 wave (a step above, then below, the climb) · 2 grace (a quick lower note
// before each) · 3 echo (a soft octave-up repeat) · 4 twin (a soft note two steps below, together) · 5 leap (every other line an
// octave down) · 6 sparkle (a high ping on every third line) · 7 bass (a soft low root on every fourth line). The last line is always
// the top note.
const FIGS = ['climb', 'wave', 'grace', 'echo', 'twin', 'leap', 'sparkle', 'bass'];
// the clear's chord bank for each scale (semitones above the bass; open voicings: only the root and the fifth below the octave)
const BANK = {
  maj: [{ n: 'maj9', v: [0, 7, 16, 23, 26] }, { n: '6/9', v: [0, 7, 16, 21, 26] }, { n: 'maj13', v: [0, 7, 16, 23, 26, 33] }, { n: 'maj7(♯11)', v: [0, 7, 16, 23, 30] },
    { n: 'add9', v: [0, 7, 16, 19, 26] }, { n: 'maj9(♯11)', v: [0, 7, 16, 23, 26, 30] }, { n: 'maj7', v: [0, 7, 16, 23, 31] }, { n: '6/9(♯11)', v: [0, 7, 16, 21, 26, 30] }],
  min: [{ n: '9sus4', v: [0, 7, 17, 22, 26] }, { n: '7sus4', v: [0, 7, 12, 17, 22] }, { n: '13sus4', v: [0, 7, 17, 22, 26, 33] }, { n: 'm11', v: [0, 7, 15, 17, 22, 26] },
    { n: 'm7(11)', v: [0, 7, 15, 22, 29] }, { n: 'm9', v: [0, 7, 15, 22, 26] }, { n: 'm6/9', v: [0, 7, 15, 21, 26] }],
  mixo: [{ n: '13', v: [0, 7, 16, 22, 26, 33] }, { n: '9', v: [0, 7, 16, 22, 26] }, { n: '7sus4', v: [0, 7, 12, 17, 22] }, { n: '13sus4', v: [0, 7, 17, 22, 26, 33] },
    { n: '9sus4', v: [0, 7, 17, 22, 26] }, { n: '7(13)', v: [0, 7, 16, 22, 33] }, { n: '6/9', v: [0, 7, 16, 21, 26] }],
};
let IN = INST[0], FIG = 0, CHD = { n: TH.chord, v: TH.ch };
// the bank for the current theme: its own chord first, then the others of its scale
function bankOf() { const fam = TH.sc === MIN ? 'min' : TH.sc === MIXO ? 'mixo' : 'maj'; return [{ n: TH.chord, v: TH.ch }].concat(BANK[fam].filter(c => c.n !== TH.chord)); }
function pick(seed) {
  const B = bankOf();
  if (seed && typeof seed === 'object') { IN = INST[seed.inst || 0] || INST[0]; FIG = (seed.fig || 0) % FIGS.length; CHD = B[(seed.chord || 0) % B.length]; return; }   // tools/sound.html
  if (seed == null || !isFinite(seed)) { IN = INST[0]; FIG = 0; CHD = B[0]; return; }
  const s = Math.abs(Math.floor(seed));
  IN = INST[(s * 4 + Math.floor(s / 9)) % INST.length]; FIG = (s * 3 + Math.floor(s / 8)) % FIGS.length; CHD = B[(s * 5 + Math.floor(s / 7)) % B.length];
}
const bassOf = () => 48 + TH.root % 12;
// the clear's chord as an arpeggio (2026-12-02 ユーザー「最後の和音の鳴らし方をもう少しアルペジオっぽく」): every note of the voicing,
// from the bass up, 70–110 ms apart (the whole run 0.4–0.6 s), a touch of swing (±8 ms) and of touch (±1 dB), each note held
// under the next like a pedalled harp, so they all die away together 0.9 s after the top note.
// arpTimes(): the offsets (s) of the notes — board.js steps the clear's colours on them.
const SWING = [0, .006, -.004, .007, -.005, .003, -.006], TOUCH = [0, -.8, .5, -.4, .7, -.6, .3];
function arpTimes() { const n = CHD.v.length, d = Math.min(.11, Math.max(.07, .5 / Math.max(1, n - 1))); return CHD.v.map((_, i) => Math.max(0, i * d + (i && i < n - 1 ? SWING[i % SWING.length] : 0))); }
function chord(t, o = {}) {
  const b = bassOf(), T = arpTimes(), top = T[T.length - 1], up = CHD.v.filter(iv => iv >= 12).length, g = (o.gain || 0.16) * Math.pow(10, (TH.ct || 0) / 20) * Math.sqrt(4 / up);
  CHD.v.forEach((iv, i) => { const low = iv < 12, v = Math.pow(10, TOUCH[i % TOUCH.length] / 20);
    // held until the top note has rung 0.9 s (the low notes a little longer, so the bass doesn't drop out first)
    mallet(midi(b + iv), t + T[i], low ? { gain: 0.085 * v, decay: top - T[i] + 1.0, lp: 2000, bright: 0, raw: true, inst: true } : { gain: g * v, decay: top - T[i] + 0.9, lp: 3600, bright: 0.025, raw: true, inst: true }); });
  return CHD.v.map(iv => b + iv);
}
// loudness: about −1 dB for every 3 semitones above C5, +1 dB below
const lvl = () => Math.pow(10, (-(TH.root - 72) / 3 + (TH.trim || 0)) / 20);   // trim: measured with tools/sound.html (RMS of the 12-line stroke)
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
/* (2026-12-02 ユーザー「ブラウザから別の画面を出して戻した後にサウンドがならなくなる」) iPhone Safari can hand back a context that says
   'running' but is cut off from the speakers once the page has been hidden or has lost focus (another tab, the tab list, the share
   sheet). Its state can't tell, so after any such absence the next touch builds a fresh context inside the gesture (with a silent
   sample to open the output) — cheap, and only once per return. */
let away = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = true; if (ctx) { try { ctx.suspend(); } catch (e) {} } } else revive(false); });
addEventListener('pagehide', () => { away = true; });
addEventListener('blur', () => { away = true; });
addEventListener('pageshow', e => { if (e.persisted) away = true; revive(false); });
addEventListener('focus', () => revive(false));
// every voice goes through a bus (to the output and the room); the clear fades the bus out first, so no note of the stroke is still
// ringing when its chord comes (2026-12-02 ユーザー「最後の余韻が不協和っぽく耳に残る」)
function newBus() { bus = ctx.createGain(); bus.gain.value = 1; bus.connect(out); bus.connect(wet); }
function hush(sec) { if (!bus) return; const b = bus, t = ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + sec); setTimeout(() => { try { b.disconnect(); } catch (e) {} }, sec * 1000 + 200); newBus(); }
// real: a tap (a touchend that did not move), a click, a key, a mouse press — the only moments iPhone lets a context start.
// Called without it (a finger press, from board.js), it only makes the first context / tries resume(); it never rebuilds.
function unlock(real) { real = real === true; if (ctx && away && on && !document.hidden) { if (real) { away = false; if (ctx.state === 'running') rebuild(); else revive(true); } else revive(false); return; } if (ctx && (stale || ctx.state !== 'running') && on) { revive(real); return; } const c = init(); if (c && c.state !== 'running' && !document.hidden) c.resume(); }
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
// one mallet strike
// o.inst: the stage's instrument sets the grain (the harmonics, the attack, a tremolo, its loudness trim)
function mallet(f, t, o = {}) {
  const I = o.inst ? IN : INST[0], g = ctx.createGain(), dry = (o.gain != null ? o.gain : 0.32) * (o.raw ? 1 : lvl()) * Math.pow(10, (I.db || 0) / 20), dec = o.decay || 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(dry, t + (o.atk || I.atk || TH.atk || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 5200; lp.Q.value = 0.4;
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(f, t);
  if (o.bend) o1.frequency.exponentialRampToValueAtTime(f * o.bend, t + dec * 0.7);
  // the bright partial, gone fast (slightly inharmonic like a real bar; o.pure leaves it out — only whole-number harmonics)
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(f * 4, t);   // (2026-12-02: always whole-number — no metallic, out-of-tune ring)
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.bright != null ? o.bright : brOf(I)), t + 0.003); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  const o3 = ctx.createOscillator(); o3.type = I.h2 || TH.h2; o3.frequency.setValueAtTime(f * 2, t);
  const g3 = ctx.createGain(); g3.gain.setValueAtTime(0.0001, t); g3.gain.exponentialRampToValueAtTime(I.h2g != null ? I.h2g : TH.h2g, t + 0.01); g3.gain.exponentialRampToValueAtTime(0.0001, t + dec * 0.45);
  o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
  const osc = [o1, o2, o3];
  // the 3rd harmonic (plucked and bell-like grains): whole-number, gone in a third of the ring
  if (I.h3 && f * 3 < 12000) { const o4 = ctx.createOscillator(); o4.type = 'sine'; o4.frequency.setValueAtTime(f * 3, t); const g4 = ctx.createGain(); g4.gain.setValueAtTime(0.0001, t); g4.gain.exponentialRampToValueAtTime(I.h3, t + 0.005); g4.gain.exponentialRampToValueAtTime(0.0001, t + dec * 0.33); o4.connect(g4); g4.connect(g); osc.push(o4); }
  let end = g;
  // the vibraphone's tremolo: the level swings ±18 % at a slow rate
  if (I.trem) { const tg = ctx.createGain(); tg.gain.value = 0.82; const lf = ctx.createOscillator(); lf.frequency.value = I.trem; const lg = ctx.createGain(); lg.gain.value = 0.18; lf.connect(lg); lg.connect(tg.gain); g.connect(tg); end = tg; osc.push(lf); }
  end.connect(lp); lp.connect(o.dry ? out : bus);
  osc.forEach(x => { x.start(t); x.stop(t + dec + 0.05); });
}
const brOf = I => (I.br != null ? I.br : TH.br);
// the soft touch of the pen: a short band of noise
function touch(t, f = 2600, gain = 0.05) {
  const n = Math.floor(ctx.sampleRate * 0.04), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = ctx.createBufferSource(); s.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.value = gain; s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
}
// a breath of light: noise through a band-pass whose centre glides from f0 to f1 over dur
/* プリズマティカ: the laser's zap — a detuned pair of saw waves through a lowpass that sweeps from f0 to f1, a quick attack and a soft tail */
function zap(t, f0, f1, dur, gain, q) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = q || 6;
  lp.frequency.setValueAtTime(f0 * 4, t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f1 * 3), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [-7, 7].forEach(dt => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .9); o.connect(lp); o.start(t); o.stop(t + dur + .05); });
  lp.connect(g); g.connect(bus || out);
}
function breath(t, f0, f1, dur, gain) {
  const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ctx.createBufferSource(); s.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); g.gain.value = gain; s.connect(bp); bp.connect(g); g.connect(bus || out); s.start(t);
}
/* 橋をかけろ: a plank set down on a wooden bridge — the knock of wood, built from its parts: a short noise burst rung through two
   narrow resonances of a board (its body ~ 520–700 Hz and a higher mode ~ 1.3–1.6 kHz, a little different each plank), a low thump
   that falls in pitch (the plank landing on the beams), and a tiny dry click on top. All under 0.12 s. */
let WN = null;
function wood(t, k, gain = 1) {
  if (!WN || WN.sampleRate !== ctx.sampleRate) { const n = Math.floor(ctx.sampleRate * .12); WN = ctx.createBuffer(1, n, ctx.sampleRate); const d = WN.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const j = ((k * 37) % 11) / 11, s = ctx.createBufferSource(); s.buffer = WN;
  const env = ctx.createGain(); env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.55 * gain, t + .002); env.gain.exponentialRampToValueAtTime(.001, t + .09);
  [[520 + j * 180, 9, 1], [1300 + j * 300, 7, .55]].forEach(([f, q, a]) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const g = ctx.createGain(); g.gain.value = a; s.connect(bp); bp.connect(g); g.connect(env); });
  env.connect(bus || out); s.start(t); s.stop(t + .12);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(210 - j * 30, t); o.frequency.exponentialRampToValueAtTime(105, t + .06);
  og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.32 * gain, t + .003); og.gain.exponentialRampToValueAtTime(.001, t + .08); o.connect(og); og.connect(bus || out); o.start(t); o.stop(t + .1);
  touch(t + .001, 5200, .018 * gain);
}
// the note for the k-th line of n (0-based): up the pentatonic over about two octaves, from C5
function stepOf(k, n) { const steps = Math.min(12, Math.max(5, n)); return n <= 1 ? 0 : Math.round(k / (n - 1) * (steps - 1)); }
const noteAt = st => TH.root + TH.sc[st % 5] + 12 * Math.floor(st / 5);
function noteOf(k, n) { return noteAt(stepOf(k, n)); }
// the music box and the celesta play the lines an octave up in the lower keys (C5 and below stays where it is)
const octUp = () => (IN.oct && TH.root <= 65 ? 12 : 0);
const HI = 100;   // the highest note a figure adds (E7)
/* the k-th line of n at time t, with the stage's instrument and figure (line() and tools/sound.html) */
function strike(k, n, t) {
  const p = n <= 1 ? 1 : k / (n - 1), last = k >= n - 1, st = stepOf(k, n), o = octUp(), I = IN, F = FIG;
  let m = noteAt(st) + o, low = p > 0.5;
  if (F === 1 && k > 0 && !last) m = noteAt(Math.max(0, st + (k % 2 ? 1 : -1))) + o;                        // wave
  if (F === 5 && k % 2 && !last) { m -= 12; low = false; }                                                    // leap
  const main = { lp: (3600 + 3800 * p) * (I.lp || 1), bright: brOf(I) * (0.8 + 0.9 * p), decay: (0.8 + 0.4 * p) * (I.dec || 1), inst: true };
  let at = t;
  if (F === 2 && st > 0) { mallet(midi(noteAt(st - 1) + o), t, { gain: 0.12, decay: 0.22, lp: 2600, bright: 0.01, inst: true }); at = t + 0.045; }   // grace
  mallet(midi(m), at, main);
  if (low) mallet(midi(m - 12), at + 0.012, { gain: 0.12 * (p - 0.5) * 2, decay: 1 + 0.6 * p, lp: 2200, bright: 0.02, inst: true });
  if (F === 3) { const e = m + 12 <= HI ? m + 12 : m; mallet(midi(e), at + 0.14, { gain: 0.1, decay: 0.5 * (I.dec || 1), lp: 5200, bright: brOf(I) * 0.6, inst: true }); }   // echo
  if (F === 4 && st >= 2) mallet(midi(noteAt(st - 2) + o), at + 0.006, { gain: 0.13, decay: (0.7 + 0.3 * p) * (I.dec || 1), lp: 3000, bright: 0.02, inst: true });   // twin
  if (F === 6 && k % 3 === 2) { const s2 = m + 24 <= HI ? m + 24 : m + 12; if (s2 <= HI) mallet(midi(s2), at + 0.03, { gain: 0.055, decay: 0.4, lp: 9000, bright: 0.08, inst: true }); }   // sparkle
  if (F === 7 && k % 4 === 0) mallet(midi(bassOf() + 12), at, { gain: 0.11, decay: 0.9, lp: 1400, bright: 0, inst: true });   // bass
  return m;
}
// the chime of the z-th turn (1, 2, …): three of the chord's upper voices, an octave up, strummed
function shiftNotes(z) { const up = CHD.v.filter(iv => iv >= 12), k = Math.min(Math.max(0, (z || 1) - 1), Math.max(0, up.length - 3)); return up.slice(k, k + 3).map(iv => bassOf() + 12 + iv); }
function shiftAt(z, t) { shiftNotes(z).forEach((m, i) => mallet(midi(m), t + i * 0.045, { gain: 0.085 * Math.pow(10, (TH.ct || 0) / 20), decay: 0.8, bright: 0.08, lp: 6000, raw: true, inst: true })); }
const S = {
  get on() { return on; }, set on(v) { on = !!v; if (ctx) (on ? ctx.resume() : ctx.suspend()); },
  set volume(v) { vol = v; if (out) out.gain.value = v; },
  unlock,
  // for tools/sound.html: render a theme without the speakers (OfflineAudioContext, no room): 'note' — one strike; 'stroke' — the 12
  // notes of a figure in order with their growing brightness; 'clear' — the chord. → Float32Array (mono, 44.1 kHz)
  async render(k, what, seed) {
    const keep = [ctx, out, wet, bus, TH, IN, FIG, CHD], sr = 44100; let notes = null; const off = new OfflineAudioContext(1, sr * (what === 'stroke' ? 4 : 2), sr);
    try {
      ctx = off; out = off.createGain(); out.gain.value = 1; out.connect(off.destination); wet = off.createGain(); wet.gain.value = 0; wet.connect(out); newBus();
      TH = THEMES[k % THEMES.length]; pick(seed);
      if (what === 'note') mallet(midi(TH.root + 12), 0.01, { decay: 0.9, inst: true });
      else if (what === 'stroke') for (let i = 0; i < 12; i++) strike(i, 12, 0.01 + i * 0.25);
      else if (what === 'chime') { notes = shiftNotes(1); shiftAt(1, 0.01); }
      else notes = chord(0.01);
      const buf = await off.startRendering(); return { data: buf.getChannelData(0), f0: midi(TH.root + 12), sr, notes: notes && notes.map(midi) };
    } finally { [ctx, out, wet, bus, TH, IN, FIG, CHD] = keep; }
  },
  themes: THEMES, insts: INST, figs: FIGS, bank: BANK,
  // the stage's theme (its colour theme's index) and, from the stage's number, its instrument, figure and chord
  setTheme(k, seed) { TH = THEMES[(k | 0) % THEMES.length] || THEMES[0]; pick(seed); }, get theme() { return THEMES.indexOf(TH); },
  get pattern() { return { theme: TH.k, inst: IN.k, fig: FIGS[FIG], chord: CHD.n }; },
  start() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 5), t, { gain: 0.2, decay: 0.6, bright: 0.06, inst: true }); touch(t, 1800, 0.04); },
  // (2026-12-01) the sound follows the ink's journey: as the figure fills, the mallet opens up (brighter, a longer ring, more room)
  // and past half way a soft octave below joins in — the same climb the colour makes
  line(k, n) { if (!on || !init()) return; const t = ctx.currentTime, p = n <= 1 ? 1 : k / (n - 1);
    wet.gain.setTargetAtTime((0.18 + 0.12 * p) * (IN.room || 1), t, 0.08);
    const m = strike(k, n, t);
    touch(t, 2400 + (m - 72) * 60, 0.045); },
  back(k, n) { if (!on || !init()) return; const t = ctx.currentTime, m = noteOf(k, n); wet.gain.setTargetAtTime(0.18 + 0.12 * (n <= 1 ? 0 : k / (n - 1)), t, 0.08); mallet(midi(m - 12 + octUp()), t, { gain: 0.16, decay: 0.32, lp: 1600, bend: 0.94, bright: 0.02, inst: true }); },
  dead() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 8 + (TH.minor ? -1 : 0)), t, { gain: 0.15, decay: 0.5, lp: 1800 }); mallet(midi(TH.root - 12), t + 0.16, { gain: 0.15, decay: 0.7, lp: 1500 }); },
  hint() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root + 12), t, { gain: 0.12, decay: 1.1, inst: true }); mallet(midi(TH.root + 19), t + 0.09, { gain: 0.08, decay: 1.2, inst: true }); },
  // the clear: the stroke's notes fade (0.08 s), then the theme's jazzy chord is strummed — open voicing, whole-number harmonics,
  // a soft low-pass, little room, and it dies away within about 0.9 s
  clear(n) {
    if (!on || !init()) return; hush(0.08); const t = ctx.currentTime + 0.09;
    wet.gain.setTargetAtTime(0.12, ctx.currentTime, 0.05);
    chord(t);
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
  // the ink turned to the next colour of the stage's theme: a bright chime of the chord's colour tones (third, seventh, tensions),
  // an octave over the clear's voicing, higher at each turn
  shift(z) { if (!on || !init()) return; shiftAt(z, ctx.currentTime); },
  arpTimes, // the clear's note offsets (s), for the board's colour steps
  tap() { if (!on || !init()) return; touch(ctx.currentTime, 3000, 0.035); },
  // 橋をかけろ: a plank laid — a wooden knock (a short low body and a dry click) under the theme's mallet note, which climbs as the
  // bridges fill the sea (k of n); a plank taken away — the note an octave down, softer; an island that reached its number — a
  // bright two-note bell from the chord; a bridge that would cross another — a dull muted knock
  plank(k, n) { if (!on || !init()) return; const t = ctx.currentTime, p = n <= 1 ? 1 : Math.min(1, k / n);
    wet.gain.setTargetAtTime((0.16 + 0.12 * p) * (IN.room || 1), t, 0.08);
    wood(t, k); strike(Math.round(p * 11), 12, t + 0.035); },
  unplank(k, n) { if (!on || !init()) return; const t = ctx.currentTime, m = noteOf(Math.round((n <= 1 ? 0 : Math.min(1, k / n)) * 11), 12);
    mallet(midi(m - 12 + octUp()), t, { gain: 0.12, decay: 0.26, lp: 1500, bend: 0.95, bright: 0.02, inst: true }); wood(t, k + 5, .45); },
  isle(c) { if (!on || !init()) return; const t = ctx.currentTime + 0.04, up = CHD.v.filter(iv => iv >= 12), a = up[(c || 0) % Math.max(1, up.length)] || 12;
    mallet(midi(TH.root + 12 + a), t, { gain: 0.07, decay: 0.9, bright: 0.12, lp: 7000, pure: true }); mallet(midi(TH.root + 24 + (a % 12)), t + 0.07, { gain: 0.045, decay: 1.1, bright: 0.1, lp: 8000, pure: true }); },
  blocked() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 17), t, { gain: 0.14, decay: 0.16, lp: 700 }); wood(t, 3, .7); wood(t + .07, 8, .5); },
  touch() { if (!on || !init()) return; touch(ctx.currentTime, 2400, 0.03); },
  // プリズマティカ: the laser fired — a short synth zap falling onto the theme's fifth, with a breath of light; absorbed by a block — a
  // dull low thud and the zap cut short; back to its own emitter — two notes, the second the first's echo; out elsewhere — a bright two-note
  // chime, its pitch from the exit's number, a third higher for a dyed laser (1 pink, 2 cyan, 3 yellow: the theme's 3rd, 5th, 6th);
  // split by a half mirror — the chime's notes spread over the beams; a piece set — a glassy tick (turned: a higher one)
  fire() { if (!on || !init()) return; const t = ctx.currentTime; zap(t, midi(TH.root + 31), midi(TH.root + 7), .2, .045); breath(t, 1200, 5200, .16, .03); },
  hit() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 5), t, { gain: .15, decay: .6, lp: 1200, bend: .82, bright: .01 }); mallet(midi(TH.root - 17), t + .04, { gain: .12, decay: .8, lp: 600, bend: .9 }); zap(t, midi(TH.root - 5), midi(TH.root - 24), .18, .03, 2); },
  reflect() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root + 12), t, { gain: .11, decay: .4, lp: 5000, bright: .1, inst: true }); mallet(midi(TH.root + 12), t + .16, { gain: .06, decay: .5, lp: 3500, bright: .06, inst: true }); },
  exit(k, c) { if (!on || !init()) return; const t = ctx.currentTime, st = ((k | 0) % 8) + 3 + [0, 2, 3, 4][c | 0];
    mallet(midi(noteAt(st) + 12), t, { gain: .1, decay: .8, lp: 7000, bright: .12, inst: true }); mallet(midi(noteAt(st + 2) + 12), t + .07, { gain: .07, decay: 1, lp: 8000, bright: .1, pure: true });
    if (c) zap(t + .02, midi(noteAt(st) + 24), midi(noteAt(st) + 24), .22, .012, 1); },
  split(n) { if (!on || !init()) return; const t = ctx.currentTime; for (let i = 0; i < Math.min(4, n || 2); i++) mallet(midi(noteAt(5 + i * 2) + 12), t + i * .06, { gain: .08, decay: .9, lp: 8000, bright: .12, pure: i > 0, inst: true }); },
  mark(turn) { if (!on || !init()) return; const t = ctx.currentTime; touch(t, turn ? 5200 : 3800, .05); mallet(midi(TH.root + (turn ? 19 : 12)), t + .005, { gain: .07, decay: .25, lp: 6000, bright: .08, pure: true }); },
  dot() { if (!on || !init()) return; touch(ctx.currentTime, 3600, .04); },
  unmark() { if (!on || !init()) return; touch(ctx.currentTime, 1500, .04); },
  wrong() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 13), t, { gain: .15, decay: .35, lp: 900 }); mallet(midi(TH.root - 14), t + .14, { gain: .13, decay: .45, lp: 800 }); },
  win() { if (!on || !init()) return; const t = ctx.currentTime; wet.gain.setTargetAtTime(.16, t, .05); chord(t + .02); [0, 4, 7, 11, 14].forEach((iv, i) => mallet(midi(TH.root + 24 + iv), t + .35 + i * .07, { gain: .045, decay: 1.2, lp: 9000, bright: .1, pure: true })); },
};
// (2026-12-05) a sound never breaks the game: iPhone Safari can refuse a new audio context or hand back one that throws (after a call,
// another app, many contexts); every call is wrapped so the move, the clear and its card go on silently
Object.keys(S).forEach(k => { const f = S[k]; if (typeof f === 'function' && k !== 'arpTimes') S[k] = function () { try { return f.apply(this, arguments); } catch (e) { return undefined; } }; });
window.NeonMirrorSound = S;
{ const T = new Map(), o = { capture: true, passive: true };   // (a touch is a tap when the finger did not travel: a dragged touchend is not a gesture on iPhone)
  addEventListener('touchstart', e => { for (const t of e.changedTouches) T.set(t.identifier, { x: t.clientX, y: t.clientY, m: false }); }, o);
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { const q = T.get(t.identifier); if (q && Math.hypot(t.clientX - q.x, t.clientY - q.y) > 10) q.m = true; } }, o);
  addEventListener('touchend', e => { let tap = false; for (const t of e.changedTouches) { const q = T.get(t.identifier); T.delete(t.identifier); if (q && !q.m) tap = true; } unlock(tap); }, o);
  addEventListener('touchcancel', e => { for (const t of e.changedTouches) T.delete(t.identifier); }, o);
  addEventListener('click', () => unlock(true), o);
  addEventListener('keydown', e => unlock(e.key !== 'Escape'), o);
  addEventListener('pointerdown', e => unlock(e.pointerType === 'mouse'), o); }
})();
