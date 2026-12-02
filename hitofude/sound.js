/* HitoSound — the sounds of ひとふでライン, made with Web Audio (no files).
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
// over the BGM (prepClear): the bar's chord, on 32nd notes
function arpTimes() { const V = CLR ? CLR.v : CHD.v, n = V.length, d = CLR ? CLR.step : Math.min(.11, Math.max(.07, .5 / Math.max(1, n - 1))); return V.map((_, i) => Math.max(0, i * d + (i && i < n - 1 ? SWING[i % SWING.length] * (CLR ? .5 : 1) : 0))); }
function chord(t, o = {}) {
  const V = CLR ? CLR.v : CHD.v, b = CLR ? 48 + CLR.pc : bassOf(), T = arpTimes(), top = T[T.length - 1], up = V.filter(iv => iv >= 12).length, g = (o.gain || 0.16) * Math.pow(10, (TH.ct || 0) / 20) * Math.sqrt(4 / up);
  V.forEach((iv, i) => { const low = iv < 12, v = Math.pow(10, TOUCH[i % TOUCH.length] / 20);
    // held until the top note has rung 0.9 s (the low notes a little longer, so the bass doesn't drop out first)
    mallet(midi(b + iv), t + T[i], low ? { gain: 0.085 * v, decay: top - T[i] + 1.0, lp: 2000, bright: 0, raw: true, inst: true } : { gain: g * v, decay: top - T[i] + 0.9, lp: 3600, bright: 0.025, raw: true, inst: true }); });
  return V.map(iv => b + iv);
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
  try { if (old && old.state !== 'closed') old.close(); } catch (e) {}
  init(); if (ctx && ctx.resume) ctx.resume().catch(() => {}); stale = false;
  try { const b = ctx.createBuffer(1, 1, ctx.sampleRate), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0); } catch (e) {}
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
function hush(sec, at) { if (!bus) return; const b = bus, t = at != null ? at : ctx.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + sec); if (!SIM) setTimeout(() => { try { b.disconnect(); } catch (e) {} }, sec * 1000 + 200); newBus(); }
function unlock() { bgmWake(); if (ctx && away && on && !document.hidden) { away = false; rebuild(); return; } if (ctx && (stale || ctx.state !== 'running') && on) { revive(true); return; } const c = init(); if (c && c.state !== 'running' && !document.hidden) c.resume(); }
const midi = m => 440 * Math.pow(2, (m - 69) / 12), midi0 = midi;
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
// the note for the k-th line of n (0-based): up the pentatonic over about two octaves, from C5
function stepOf(k, n) { const steps = Math.min(12, Math.max(5, n)); return n <= 1 ? 0 : Math.round(k / (n - 1) * (steps - 1)); }
const noteAt = st => TH.root + TH.sc[st % 5] + 12 * Math.floor(st / 5);
function noteOf(k, n) { return noteAt(stepOf(k, n)); }
// the music box and the celesta play the lines an octave up in the lower keys (C5 and below stays where it is)
const octUp = () => (IN.oct && TH.root <= 65 ? 12 : 0);
const HI = 100;   // the highest note a figure adds (E7)
/* the k-th line of n at time t, with the stage's instrument and figure (line() and tools/sound.html) */
function strike(k, n, t) {
  // over the BGM every note is moved to the nearest tone of the sounding chord
  const midi = x => midi0(snap(x, t));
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
/* ---------------------------------------------------------------- the BGM (2026-12-03 ユーザー「パッドとかリズムみたいな音を入れてBGM
   っぽく」「一個一個が短いので、リズムを入れるとすると続く感じに」): one song that keeps playing while the player goes on, made live
   with Web Audio. Each sound theme has a tempo (70–100 BPM), a drum style and two 4-chord progressions of jazzy chords (maj9, m9,
   9sus4, maj7♯11, 13 …) in open voicings like the clear's. Phrases of 8 bars: A, then B; a fill on the 8th bar; the drum pattern
   alternates every phrase. A new stage's theme comes in at the next bar: the same key — its progression at once; another key — a
   bar of ii–V (m9 → 9sus4) of the new key first, so it never jumps. The tempo glides (≤ 4 BPM a bar). The clear's arpeggio is played
   over it on the bar's chord, on the beat (32nd notes).
   Layers by how long the player has gone on: stage 1 the pad only, from stage 2 the rhythm (soft kick, brush, shaker), from 4 the
   bass (root and fifth), from 8 a few bell notes; every 64 bars the bass and bells rest for 8 bars (a breath). Off the board (the
   clear card, the lists, home) the pad only; nothing played or touched for 3 minutes — it fades out (the next touch brings it back).
   Drawing opens the pad's filter a little. Only whole-number harmonics in the tones (sine + triangle); the pad and the bass are
   persistent voices (two sets of 4 for the pad, cross-faded per chord), the one-shots (drums, bells) are capped at 12 at a time. */
const VOI = { maj9: [0, 7, 16, 23, 26], maj7s11: [0, 7, 16, 23, 30], m9: [0, 7, 15, 22, 26], m11: [0, 7, 15, 22, 29], s9: [0, 7, 17, 22, 26], s13: [0, 7, 17, 22, 26, 33],
  add9: [0, 7, 16, 19, 26], maj13: [0, 7, 16, 23, 26, 33], d13: [0, 7, 16, 22, 26, 33], six9: [0, 7, 16, 21, 26], maj7: [0, 7, 16, 23, 31], maj9s11: [0, 7, 16, 23, 26, 30], s7: [0, 7, 12, 17, 22], m7: [0, 7, 15, 22, 27] };
// per theme (THEMES order): bpm, drum style (0 two-step · 1 half-time · 2 skippy), A and B progressions as [degree (semitones over the key), voicing]
const SONG = [
  { bpm: 84, dr: 0, A: [[0, 'maj9'], [5, 'maj7s11'], [2, 'm9'], [7, 's9']], B: [[9, 'm9'], [2, 'm11'], [5, 'maj9'], [7, 's13']] },          // mint C
  { bpm: 76, dr: 1, A: [[0, 's9'], [10, 'maj9'], [8, 'maj7s11'], [10, 'six9']], B: [[5, 'm9'], [0, 's9'], [8, 'maj9'], [10, 's13']] },      // ocean A
  { bpm: 72, dr: 1, A: [[0, 'maj7s11'], [9, 'm9'], [2, 'm11'], [7, 's13']], B: [[5, 'maj9'], [4, 'm7'], [9, 'm9'], [7, 's9']] },            // sunset F
  { bpm: 88, dr: 2, A: [[0, 'add9'], [4, 'm7'], [5, 'maj9'], [7, 's9']], B: [[9, 'm11'], [5, 'maj7s11'], [0, 'six9'], [7, 's13']] },        // forest G
  { bpm: 96, dr: 2, A: [[0, 'maj13'], [9, 'm9'], [2, 'm9'], [7, 'd13']], B: [[5, 'maj9'], [4, 'm11'], [9, 'm9'], [7, 's9']] },              // candy D
  { bpm: 70, dr: 1, A: [[0, 's7'], [8, 'maj9'], [10, 'six9'], [5, 'm9']], B: [[0, 's9'], [3, 'maj7s11'], [10, 'add9'], [5, 'm11']] },       // berry E
  { bpm: 80, dr: 0, A: [[0, 'd13'], [10, 'maj9'], [5, 'maj9'], [2, 'm9']], B: [[0, 's13'], [10, 'six9'], [7, 'm11'], [5, 'add9']] },        // aurora D
  { bpm: 92, dr: 2, A: [[0, 'six9'], [2, 'm9'], [4, 'm7'], [5, 'maj9']], B: [[9, 'm11'], [2, 'm9'], [5, 'maj7s11'], [7, 's9']] },           // citrus B♭
  { bpm: 100, dr: 0, A: [[0, 'maj7'], [9, 'm9'], [5, 'maj7s11'], [7, 's9']], B: [[0, 'maj9'], [4, 'm7'], [5, 'six9'], [7, 's13']] },        // tropical E♭
  { bpm: 74, dr: 1, A: [[0, 'maj9s11'], [9, 'm11'], [2, 'm9'], [7, 's9']], B: [[5, 'maj9'], [2, 'm11'], [4, 'm7'], [7, 's13']] },           // twilight E
];
const BGM_K = 1.1;    // the BGM's level at volume 1 (the effects stay in front: measured with tools/sound.html)
let bgmOn = true, bgmVol = 0.4, BG = null;
const BS = { th: 0, pending: null, bpm: 84, bar: 0, pos: 0, phrase: 0, next: 0, stages: 0, mode: 'idle', act: 0, asleep: false, chords: [] };
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// the graph of the BGM on a context: pad (2 × 4 persistent voices) → filter (slow LFO) → pad gain; bass (persistent); rhythm and bells
// (one-shots) → their gains; all → master → out (and a little of the pad to the room)
function makeBgm(c, dest, room) {
  const G = { c, voices: [0, 1].map(() => []), set: 0, shots: [] };
  G.master = c.createGain(); G.master.gain.value = 0; G.master.connect(dest);
  const lay = () => { const g = c.createGain(); g.gain.value = 0; g.connect(G.master); return g; };
  G.pad = lay(); G.rhy = lay(); G.bass = lay(); G.bell = lay();
  if (room) { const r = c.createGain(); r.gain.value = 0.35; G.pad.connect(r); r.connect(room); }
  G.flt = c.createBiquadFilter(); G.flt.type = 'lowpass'; G.flt.frequency.value = 1300; G.flt.Q.value = 0.5; G.flt.connect(G.pad);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 350; lfo.connect(lg); lg.connect(G.flt.frequency); lfo.start();
  G.osc = [lfo];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) {
    const g = c.createGain(); g.gain.value = 0; g.connect(G.flt);
    const a = c.createOscillator(); a.type = 'sine'; const b = c.createOscillator(); b.type = 'triangle'; const bg = c.createGain(); bg.gain.value = 0.22;
    a.connect(g); b.connect(bg); bg.connect(g); a.start(); b.start(); G.osc.push(a, b); G.voices[s].push({ g, a, b });
  }
  const bl = c.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 520; bl.connect(G.bass);
  G.bg = c.createGain(); G.bg.gain.value = 0; G.bg.connect(bl);
  G.ba = c.createOscillator(); G.ba.type = 'sine'; G.bb = c.createOscillator(); G.bb.type = 'triangle'; const bbg = c.createGain(); bbg.gain.value = 0.3;
  G.ba.connect(G.bg); G.bb.connect(bbg); bbg.connect(G.bg); G.ba.start(); G.bb.start(); G.osc.push(G.ba, G.bb);
  const n = Math.floor(c.sampleRate * 0.25); G.noise = c.createBuffer(1, n, c.sampleRate); const d = G.noise.getChannelData(0); let s = 977;
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x7fffffff) * 2 - 1; }
  return G;
}
function bgmDrop(G) { if (!G) return; try { G.osc.forEach(o => o.stop()); G.master.disconnect(); } catch (e) {} }
// a one-shot may start? (at most 12 sounding)
function shot(G, t, len) { G.shots = G.shots.filter(e => e > t); if (G.shots.length >= 12) return false; G.shots.push(t + len); return true; }
function kick(G, t, v) { if (!shot(G, t, .3)) return; const c = G.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(G.rhy); o.start(t); o.stop(t + 0.3); }
function noiseHit(G, t, f, q, type, dec, v) { if (!shot(G, t, dec + .02)) return; const c = G.c, s = c.createBufferSource(); s.buffer = G.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); s.connect(fl); fl.connect(g); g.connect(G.rhy); s.start(t, Math.random() * 0.1); s.stop(t + dec + 0.02); }
const brush = (G, t, v) => noiseHit(G, t, 1700, 0.7, 'bandpass', 0.16, 0.11 * v);
const shaker = (G, t, v) => noiseHit(G, t, 7000, 0.6, 'highpass', 0.06, 0.05 * v);
function bell(G, t, m) { if (!shot(G, t, 1)) return; const c = G.c, f = midi(m), g = c.createGain(), a = c.createOscillator(), b = c.createOscillator(), bg = c.createGain();
  a.frequency.value = f; b.frequency.value = f * 2; bg.gain.value = 0.18; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
  a.connect(g); b.connect(bg); bg.connect(g); g.connect(G.bell); a.start(t); b.start(t); a.stop(t + 1); b.stop(t + 1); }
// the chord's pitches: the bass (D2–C♯3) and the voices over it
const bassMidi = pc => 38 + ((pc - 2 + 12) % 12);
function padChord(G, t, pc, v, fade) {
  const b = bassMidi(pc), up = v.filter(iv => iv >= 12).slice(0, 4), old = G.voices[G.set]; G.set ^= 1; const nw = G.voices[G.set], k = 0.05 / Math.sqrt(up.length / 3);
  old.forEach(x => x.g.gain.setTargetAtTime(0, t, fade * 0.5));
  nw.forEach((x, i) => { if (i < up.length) { const f = midi(b + up[i]); x.a.frequency.setValueAtTime(f, t); x.b.frequency.setValueAtTime(f, t); x.g.gain.setTargetAtTime(k, t, fade); } else x.g.gain.setTargetAtTime(0, t, 0.1); });
  BS.chords.push({ t, pc, v }); if (BS.chords.length > 12) BS.chords.shift();
}
function bassNote(G, t, m, dur) { const f = midi(m); G.bg.gain.setTargetAtTime(0, t - 0.03, 0.008); G.ba.frequency.setValueAtTime(f, t); G.bb.frequency.setValueAtTime(f, t); G.bg.gain.setTargetAtTime(0.085, t + 0.005, 0.02); G.bg.gain.setTargetAtTime(0, t + dur, 0.07); }
const chordAt = t => { let c = BS.chords[0]; for (const x of BS.chords) if (x.t <= t + 1e-4) c = x; return c; };
// the layers wanted now: 0 pad · 1 + rhythm · 2 + bass · 3 + bells (off the board: the pad only)
function level() { if (BS.mode !== 'play') return 0; const L = BS.stages >= 8 ? 3 : BS.stages >= 4 ? 2 : BS.stages >= 2 ? 1 : 0; return L >= 2 && BS.bar % 64 >= 48 && BS.bar % 64 < 56 ? 1 : L; }
function layers(G, t) { const L = level(), tau = 0.6; G.pad.gain.setTargetAtTime(BS.mode === 'play' ? 1 : 0.75, t, tau); G.rhy.gain.setTargetAtTime(L >= 1 ? 1 : 0, t, tau * (L >= 1 ? 1 : 0.4)); G.bass.gain.setTargetAtTime(L >= 2 ? 1 : 0, t, tau); G.bell.gain.setTargetAtTime(L >= 3 ? 1 : 0, t, tau); }
// one bar from time t
function bgmBar(G, t) {
  const S0 = SONG[BS.th], key = THEMES[BS.th].root % 12;
  // a new stage's theme: the same key at once, another key after a ii–V of the new key
  let chords;
  if (BS.pending != null && BS.pending !== BS.th) {
    const nk = THEMES[BS.pending].root % 12;
    if (nk === key) { BS.th = BS.pending; BS.pos = 0; BS.phrase = 0; }
    else { chords = [[0, (nk + 2) % 12, VOI.m9], [2, (nk + 7) % 12, VOI.s9]]; BS.th = BS.pending; BS.pos = -1; BS.phrase = 0; }
    BS.pending = null;
  }
  const S1 = SONG[BS.th], k1 = THEMES[BS.th].root % 12;
  BS.bpm += Math.max(-4, Math.min(4, S1.bpm - BS.bpm)); const beat = 60 / BS.bpm, bar = beat * 4, sw = beat * 0.08;
  if (!chords) { const prog = BS.phrase % 2 ? S1.B : S1.A, c = prog[((BS.pos % 4) + 4) % 4]; chords = [[0, (k1 + c[0]) % 12, VOI[c[1]]]]; }
  chords.forEach(([b, pc, v]) => padChord(G, t + b * beat, pc, v, 0.35));
  layers(G, t);
  const L = level(), fill = BS.pos === 7, style = (S1.dr + BS.phrase) % 3, ch = chords[0];
  // rhythm
  if (L >= 1) {
    const K = style === 0 ? [0, 2.5] : style === 1 ? [0, 2.75] : [0, 1.75, 2.5];
    K.forEach(x => { if (!(fill && x > 2)) kick(G, t + x * beat + (x % 1 ? sw : 0), x ? 0.8 : 1); });
    (style === 1 ? [2] : [1, 3]).forEach(x => brush(G, t + x * beat, 1));
    for (let i = 0; i < 8; i++) { const x = i / 2; shaker(G, t + x * beat + (i % 2 ? sw : 0), i % 2 ? 1 : 0.6); }
    if (fill) [3.25, 3.5, 3.75].forEach((x, i) => brush(G, t + x * beat, 0.5 + i * 0.2));
  }
  // bass: the root, then the fifth (the chord's root under a ii–V half-bar too)
  if (L >= 2) chords.forEach(([b, pc], j) => { const r = bassMidi(pc), span = chords.length > 1 ? 2 : 4; bassNote(G, t + b * beat, r, beat * (span > 2 ? 1.5 : 1.2)); if (span > 2) bassNote(G, t + 2.5 * beat + sw, r + 7, beat * 1.1); });
  // bells: two of the chord's upper voices, an octave up, on the off-beats
  if (L >= 3) { const up = ch[2].filter(iv => iv >= 12), b = bassMidi(ch[1]) + 12; [1.5, 3.5].forEach((x, i) => { const m = b + up[(BS.bar + i * 2) % up.length]; if (m <= 90) bell(G, t + x * beat + sw, m); }); }
  BS.bar++; BS.pos++; if (BS.pos >= 8) { BS.pos = 0; BS.phrase++; }
  return bar;
}
function bgmTick() {
  if (!ctx || !on || !bgmOn || ctx.state !== 'running' || ctx instanceof (window.OfflineAudioContext || Object)) return;
  if (!BG || BG.c !== ctx) { bgmDrop(BG); BG = makeBgm(ctx, out, wet); BS.next = ctx.currentTime + 0.1; BG.master.gain.setTargetAtTime(bgmVol * BGM_K, ctx.currentTime, 1); }
  const t = ctx.currentTime;
  if (!BS.asleep && nowMs() - BS.act > 180000) { BS.asleep = true; BG.master.gain.setTargetAtTime(0, t, 1.5); }
  if (BS.asleep) return;
  if (BS.next < t) BS.next = t + 0.05;
  while (BS.next < t + 0.4) BS.next += bgmBar(BG, BS.next);
}
setInterval(bgmTick, 80);
function bgmWake() { BS.act = nowMs(); if (BS.asleep && BG && ctx) { BS.asleep = false; BS.stages = BS.mode === 'play' ? 1 : 0; BS.next = ctx.currentTime + 0.05; BG.master.gain.setTargetAtTime(bgmVol * BGM_K, ctx.currentTime, 1); } }
let SIM = false;   // tools/sound.html: an offline run of the song
const bgmLive = () => !!(bgmOn && BG && ctx && BG.c === ctx && !BS.asleep && (SIM || ctx.state === 'running'));
// drawing: the pad opens up a little, and settles 1.5 s after the last line
function bgmPen(t) { BS.act = nowMs(); if (!bgmLive()) return; const f = BG.flt.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(2100, t, 0.25); f.setTargetAtTime(1300, t + 1.5, 1.2); }
// the effects on the music's grid: a line's note waits for the next 16th if it is at most 40 ms away
function onGrid(t) { if (!bgmLive()) return t; const c = chordAt(t), s16 = 60 / BS.bpm / 4; if (!c) return t; const n = Math.ceil((t - c.t) / s16 - 1e-6), g = c.t + n * s16; return g - t <= 0.04 ? g : t; }
// a note of the lines moved to the nearest tone of the sounding chord (its chord tones and tensions)
function snap(m, t) { if (!bgmLive()) return m; const c = chordAt(t); if (!c) return m; const ok = new Set(c.v.map(iv => (c.pc + iv) % 12)); for (const d of [0, 1, -1, 2, -2]) if (ok.has(((m + d) % 12 + 12) % 12)) return m + d; return m; }
// the clear over the music: on the 16th after 0.15 s, the bar's chord, 32nd notes (75–107 ms at 70–100 BPM)
let CLR = null;
function prepClear(tNow) {
  if (!bgmLive()) { CLR = null; return 0.15; }
  const t = tNow != null ? tNow : ctx.currentTime, c = chordAt(t + 0.15), s16 = 60 / BS.bpm / 4, n = Math.ceil((t + 0.15 - c.t) / s16), at = c.t + n * s16, c2 = chordAt(at);
  CLR = { at, pc: c2.pc, v: c2.v, step: Math.min(0.11, Math.max(0.07, 60 / BS.bpm / 8)) }; return at - t;
}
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
  line(k, n) { if (!on || !init()) return; const t0 = ctx.currentTime, t = onGrid(t0), p = n <= 1 ? 1 : k / (n - 1); bgmPen(t0);
    wet.gain.setTargetAtTime((0.18 + 0.12 * p) * (IN.room || 1), t, 0.08);
    const m = strike(k, n, t);
    touch(t0, 2400 + (m - 72) * 60, 0.045); },
  back(k, n) { if (!on || !init()) return; const t = ctx.currentTime, m = noteOf(k, n); wet.gain.setTargetAtTime(0.18 + 0.12 * (n <= 1 ? 0 : k / (n - 1)), t, 0.08); mallet(midi(m - 12 + octUp()), t, { gain: 0.16, decay: 0.32, lp: 1600, bend: 0.94, bright: 0.02, inst: true }); },
  dead() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root - 8 + (TH.minor ? -1 : 0)), t, { gain: 0.15, decay: 0.5, lp: 1800 }); mallet(midi(TH.root - 12), t + 0.16, { gain: 0.15, decay: 0.7, lp: 1500 }); },
  hint() { if (!on || !init()) return; const t = ctx.currentTime; mallet(midi(TH.root + 12), t, { gain: 0.12, decay: 1.1, inst: true }); mallet(midi(TH.root + 19), t + 0.09, { gain: 0.08, decay: 1.2, inst: true }); },
  // the clear: the stroke's notes fade (0.08 s), then the theme's jazzy chord is strummed — open voicing, whole-number harmonics,
  // a soft low-pass, little room, and it dies away within about 0.9 s
  clear(n) {
    if (!on || !init()) { CLR = null; return; } hush(0.08); const t = CLR ? Math.max(CLR.at, ctx.currentTime + 0.09) : ctx.currentTime + 0.09;
    wet.gain.setTargetAtTime(0.12, ctx.currentTime, 0.05);
    chord(t); CLR = null;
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
  // the BGM: on/off, volume (0–1), a stage begins (its theme comes in at the next bar, the layers grow with the stages played),
  // the screen (play: all layers · idle: the pad only), the clear's timing over it (seconds until the arpeggio starts)
  get bgm() { return bgmOn; }, set bgm(v) { bgmOn = !!v; if (BG && ctx && BG.c === ctx) BG.master.gain.setTargetAtTime(bgmOn ? bgmVol * BGM_K : 0, ctx.currentTime, bgmOn ? 1 : 0.3); if (!bgmOn) { bgmDrop(BG); BG = null; } },
  set bgmVolume(v) { bgmVol = Math.max(0, Math.min(1, v)); if (BG && ctx && BG.c === ctx) BG.master.gain.setTargetAtTime(bgmVol * BGM_K, ctx.currentTime, 0.2); },
  bgmStage() { BS.pending = THEMES.indexOf(TH); BS.stages++; BS.mode = 'play'; bgmWake(); if (BG && ctx && BG.c === ctx) layers(BG, ctx.currentTime); },
  bgmMode(m) { BS.mode = m === 'play' ? 'play' : 'idle'; if (m !== 'play') BS.act = Math.min(BS.act, nowMs()); if (BG && ctx && BG.c === ctx) layers(BG, ctx.currentTime); },
  get bgmState() { return { th: THEMES[BS.th].k, bpm: Math.round(BS.bpm), bar: BS.bar, stages: BS.stages, mode: BS.mode, level: level(), asleep: BS.asleep, live: bgmLive() }; },
  prepClear: () => prepClear(),
  /* for tools/sound.html: the song offline (mono 44.1 kHz). o = { secs, theme, stages, vol, tonal, ev: [{ t, stage: theme } |
     { t, line: [k, n] } | { t, clear: 1 } | { t, mode }] } — tonal: the theme's first chord held on pad and bass alone (the
     harmonics check; returns its notes) */
  async renderBgm(o) {   // (the output at the real level, the effects' 0.8: the peak is what plays)
    const keep = [ctx, out, wet, bus, TH, IN, FIG, CHD, BG, CLR], bs = JSON.stringify(BS), sr = 44100, secs = o.secs || 12, off = new OfflineAudioContext(1, Math.ceil(sr * secs), sr);
    let notes = null;
    try {
      SIM = true; ctx = off; out = off.createGain(); out.gain.value = vol; out.connect(off.destination); wet = off.createGain(); wet.gain.value = 0; wet.connect(out); newBus();
      const th = (o.theme || 0) % THEMES.length;
      Object.assign(BS, { th, pending: null, bpm: SONG[th].bpm, bar: 0, pos: 0, phrase: 0, next: 0.05, stages: o.stages != null ? o.stages : 8, mode: 'play', act: nowMs(), asleep: false, chords: [] });
      TH = THEMES[th]; pick(null); CLR = null;
      const G = BG = makeBgm(off, out, null); G.master.gain.value = (o.vol != null ? o.vol : 1) * BGM_K;
      if (o.tonal) {
        const c = SONG[th].A[0], pc = (TH.root + c[0]) % 12, v = VOI[c[1]]; padChord(G, 0.02, pc, v, 0.2); bassNote(G, 0.05, bassMidi(pc), secs);
        G.pad.gain.value = 1; G.bass.gain.value = 1;
        notes = [bassMidi(pc)].concat(v.filter(iv => iv >= 12).slice(0, 4).map(iv => bassMidi(pc) + iv)).map(midi);
      } else {
        const ev = (o.ev || []).slice().sort((a, b) => a.t - b.t), adv = until => { while (BS.next <= until && BS.next < secs) BS.next += bgmBar(G, BS.next); };
        for (const e of ev) {
          adv(e.t + 0.5);
          if (e.stage != null) { TH = THEMES[e.stage % THEMES.length]; pick(null); BS.pending = THEMES.indexOf(TH); BS.stages++; BS.mode = 'play'; layers(G, e.t); }
          else if (e.line) { const t = onGrid(e.t); strike(e.line[0], e.line[1], t); }
          else if (e.clear) { prepClear(e.t); hush(0.08, e.t); chord(Math.max(CLR.at, e.t + 0.09)); CLR = null; }
          else if (e.mode) { BS.mode = e.mode; layers(G, e.t); }
        }
        adv(secs);
      }
      const buf = await off.startRendering(); return { data: buf.getChannelData(0), sr, notes };
    } finally { SIM = false; [ctx, out, wet, bus, TH, IN, FIG, CHD, BG, CLR] = keep; Object.assign(BS, JSON.parse(bs)); }
  },
  songs: SONG,
  tap() { if (!on || !init()) return; touch(ctx.currentTime, 3000, 0.035); },
};
window.HitoSound = S;
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
})();
