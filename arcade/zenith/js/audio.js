/* BLOOMLINE — sound (claude/zenith-spec.md §8): all made with Web Audio, nothing to download.
   The engine is two detuned saws and a sub through a filter that opens with speed; the boost adds a roar and a whine;
   running on living ground adds a low swell of wind; nothing that lasts sits in the 1-3 kHz band, where it grates. The music is a synthwave score played by a small sequencer (bass, arp,
   lead, pad, drums) for the grid and the results; the title and the race play a recorded track (snd/bloom.mp3). */
let ctx = null, master, sfxBus, musBus, engBus, noiseBuf = null, comp;
export const AU = { on: true, ready: false };
try { AU.on = localStorage.getItem('zenith-snd') !== '0'; } catch (e) {}

export function audioInit() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = AU.on ? 0.9 : 0; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.gain.value = 0.42; musBus.connect(master);
  engBus = ctx.createGain(); engBus.gain.value = 0.0; engBus.connect(master);
  const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  // a little echo for the music and the big sounds
  const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.351; fb.gain.value = 0.28; wet.gain.value = 0.22;
  musBus.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(master);
  AU.echo = dl;
  buildEngine();
  AU.ready = true;
}
export function setSound(on) { AU.on = on; try { localStorage.setItem('zenith-snd', on ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.02); }
export function audioPause(p) { if (!ctx) return; if (p) { ctx.suspend(); if (T) T.el.pause(); } else { ctx.resume(); if (T) { const q = T.el.play(); if (q && q.catch) q.catch(() => {}); } } }
const now = () => ctx.currentTime;
function env(g, t, a, peak, d, end) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end || 0.0001, t + a + d); }
function osc(type, f, t, dur, out, gain, a, slideTo) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, a || 0.004, gain, dur); o.connect(g).connect(out || sfxBus); o.start(t); o.stop(t + dur + (a || 0.004) + 0.05);
  return o;
}
function noise(t, dur, out, gain, type, f0, f1, q) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
  f.type = type || 'bandpass'; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
  env(g, t, 0.005, gain, dur); s.connect(f).connect(g).connect(out || sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.1);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

/* ---------------- the engine ---------------- */
let E = null;
function buildEngine() {
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.9; f.frequency.value = 600;
  const g = ctx.createGain(); g.gain.value = 0.0;
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), sub = ctx.createOscillator(); o1.type = o2.type = 'sawtooth'; sub.type = 'square'; o2.detune.value = 14;
  const sg = ctx.createGain(); sg.gain.value = 0.5;
  o1.connect(f); o2.connect(f); sub.connect(sg).connect(f); f.connect(g).connect(engBus);
  // the rush of air (noise by speed) and the boost's roar and whine
  const air = ctx.createBufferSource(); air.buffer = noiseBuf; air.loop = true; const af = ctx.createBiquadFilter(); af.type = 'bandpass'; af.Q.value = 0.7; const ag = ctx.createGain(); ag.gain.value = 0;
  air.connect(af).connect(ag).connect(engBus);
  const roar = ctx.createBufferSource(); roar.buffer = noiseBuf; roar.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 900; const rg = ctx.createGain(); rg.gain.value = 0;
  roar.connect(rf).connect(rg).connect(engBus);
  const wh = ctx.createOscillator(); wh.type = 'sine'; const wg = ctx.createGain(); wg.gain.value = 0; wh.connect(wg).connect(engBus);
  // running on living ground: a soft low swell of wind (no high tones: it can last a whole lap)
  const sw = ctx.createBufferSource(); sw.buffer = noiseBuf; sw.loop = true; const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 420; sf.Q.value = 0.5; const sgn = ctx.createGain(); sgn.gain.value = 0;
  sw.connect(sf).connect(sgn).connect(engBus);
  for (const o of [o1, o2, sub, air, roar, wh, sw]) o.start();
  E = { f, g, o1, o2, sub, af, ag, rf, rg, wh, wg, sgn };
}
// each frame while racing: v (segments / frame), burn (0/1), siphon (0..1), on (the engine runs)
export function engine(v, burn, siph, on, red) {
  if (!E) return; const t = now(), k = 0.05;
  engBus.gain.setTargetAtTime(on ? 0.75 : 0, t, 0.12);
  const base = 48 + v * 62 + burn * 14;
  E.o1.frequency.setTargetAtTime(base, t, k); E.o2.frequency.setTargetAtTime(base * 1.005, t, k); E.sub.frequency.setTargetAtTime(base / 2, t, k);
  E.f.frequency.setTargetAtTime(Math.min(1500, 260 + v * 420 + burn * 500), t, k);
  E.g.gain.setTargetAtTime(0.10 + v * 0.03, t, k);
  E.af.frequency.setTargetAtTime(Math.min(900, 280 + v * 300), t, k); E.ag.gain.setTargetAtTime(Math.min(0.08, v * 0.035), t, k);
  E.rg.gain.setTargetAtTime(burn ? 0.22 : 0, t, 0.06); E.rf.frequency.setTargetAtTime(burn ? 700 + (red || 0) * 500 : 500, t, 0.1);
  E.wh.frequency.setTargetAtTime(180 + v * 90 + (red || 0) * 120, t, k); E.wg.gain.setTargetAtTime(burn ? 0.05 + (red || 0) * 0.04 : 0, t, 0.08);
  E.sgn.gain.setTargetAtTime(siph ? 0.10 * siph : 0, t, 0.15);
}

/* ---------------- effects ---------------- */
export function sfx(name, a) {
  if (!ctx || !AU.on) return; const t = now() + 0.005;
  switch (name) {
    case 'move': osc('square', 880, t, 0.05, sfxBus, 0.06); break;
    case 'select': osc('square', 660, t, 0.06, sfxBus, 0.07); osc('square', 1320, t + 0.06, 0.12, sfxBus, 0.07); break;
    case 'back': osc('square', 520, t, 0.07, sfxBus, 0.06, 0.004, 300); break;
    case 'beep': osc('square', 660, t, 0.22, sfxBus, 0.12); osc('sine', 1320, t, 0.22, sfxBus, 0.06); break;
    case 'go': osc('square', 1320, t, 0.6, sfxBus, 0.13); osc('sine', 2640, t, 0.6, sfxBus, 0.06); break;
    case 'boost': noise(t, 0.5, sfxBus, 0.3, 'bandpass', 300, 3200, 1.2); osc('sawtooth', 110, t, 0.35, sfxBus, 0.12, 0.01, 440); break;
    case 'boostEnd': noise(t, 0.25, sfxBus, 0.08, 'bandpass', 2000, 400, 1); break;
    case 'dash': osc('sawtooth', 220, t, 0.35, sfxBus, 0.12, 0.005, 1760); noise(t, 0.35, sfxBus, 0.12, 'highpass', 2000, 6000); break;
    case 'jump': osc('square', 330, t, 0.3, sfxBus, 0.1, 0.005, 990); break;
    case 'air': osc('sine', 600, t, 0.25, sfxBus, 0.06, 0.01, 1200); break;
    case 'land': osc('sine', 120, t, 0.25, sfxBus, 0.35 * (a || 0.5) + 0.1, 0.003, 50); noise(t, 0.2, sfxBus, 0.12, 'lowpass', 800, 200); break;
    case 'scrape': noise(t, 0.25, sfxBus, 0.2, 'bandpass', 1400, 600, 1.2); break;
    case 'wallhit': noise(t, 0.3, sfxBus, 0.3, 'lowpass', 1600, 300); osc('sine', 90, t, 0.25, sfxBus, 0.3, 0.002, 45); break;
    case 'bump': noise(t, 0.18, sfxBus, 0.22, 'bandpass', 900, 400, 2); osc('sine', 140, t, 0.15, sfxBus, 0.2, 0.002, 70); break;
    case 'smash': noise(t, 0.5, sfxBus, 0.42, 'lowpass', 3000, 200); osc('square', 80, t, 0.4, sfxBus, 0.25, 0.002, 40); osc('sawtooth', 1200, t, 0.15, sfxBus, 0.06, 0.002, 300); break;
    case 'side': noise(t, 0.25, sfxBus, 0.18, 'bandpass', 600, 2400, 2); break;
    case 'explode': noise(t, 1.4, sfxBus, a ? 0.7 : 0.25, 'lowpass', 2400, 80); osc('sine', 70, t, 1.0, sfxBus, a ? 0.6 : 0.2, 0.002, 25); break;
    case 'lap': [76, 83].forEach((n, i) => osc('square', NOTE(n), t + i * 0.1, 0.25, sfxBus, 0.08)); break;
    case 'final': [76, 81, 88].forEach((n, i) => osc('square', NOTE(n), t + i * 0.1, 0.35, sfxBus, 0.09)); break;
    case 'siphon': case 'bloom': [72, 76, 79, 84].forEach((n, i) => osc('sine', NOTE(n), t + i * 0.06, 0.3, sfxBus, 0.045)); break;
    case 'pit': osc('sine', 523, t, 0.1, sfxBus, 0.04); break;
    case 'tick': osc('sine', 440, t, 0.06, sfxBus, 0.06); break;
    case 'talk': [84, 79].forEach((n, i) => osc('triangle', NOTE(n), t + i * 0.06, 0.08, sfxBus, 0.06)); break;
    case 'win': [69, 73, 76, 81, 85, 88].forEach((n, i) => osc('sawtooth', NOTE(n), t + i * 0.07, 0.5, sfxBus, 0.05)); break;
    case 'lost': [76, 72, 69, 64].forEach((n, i) => osc('triangle', NOTE(n), t + i * 0.12, 0.4, sfxBus, 0.08)); break;
  }
}

/* ---------------- the music ---------------- */
// a song: bpm, bars of chords (root midi + quality), per-part pattern makers. Parts are scheduled a little ahead.
const Q = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s4: [0, 5, 7], a9: [0, 4, 7, 14], m9: [0, 3, 7, 14] };
const SONGS = {
  race: { bpm: 128, chords: [[57, 'm9'], [53, 'M7'], [48, 'a9'], [55, 'M'], [57, 'm9'], [53, 'M7'], [48, 'a9'], [52, 'm7'], [50, 'm7'], [53, 'M7'], [55, 's4'], [55, 'M'], [50, 'm7'], [53, 'M7'], [52, 'm7'], [57, 'm']],
    lead: [ // [bar, step, midi, len (16ths)]
      [8, 0, 81, 6], [8, 6, 79, 2], [8, 8, 77, 4], [8, 12, 76, 4], [9, 0, 77, 6], [9, 6, 76, 2], [9, 8, 72, 8], [10, 0, 74, 4], [10, 4, 76, 4], [10, 8, 79, 8], [11, 0, 83, 12], [11, 12, 81, 4],
      [12, 0, 81, 6], [12, 6, 79, 2], [12, 8, 77, 4], [12, 12, 79, 4], [13, 0, 81, 6], [13, 6, 84, 2], [13, 8, 83, 8], [14, 0, 79, 8], [14, 8, 76, 8], [15, 0, 81, 16]],
    drums: 1, arp: 1 },
  title: { bpm: 96, chords: [[57, 'm9'], [53, 'M7'], [55, 's4'], [52, 'm7']], lead: [], drums: 0, arp: 1, slow: 1 },
  grid: { bpm: 128, chords: [[57, 'm'], [57, 'm'], [53, 'M'], [55, 'M']], lead: [], drums: 2, arp: 0 },
  results: { bpm: 110, chords: [[48, 'a9'], [55, 'M'], [57, 'm9'], [53, 'M7']], lead: [[0, 0, 79, 4], [0, 4, 81, 4], [0, 8, 84, 8], [1, 0, 83, 8], [1, 8, 79, 8], [2, 0, 76, 4], [2, 4, 79, 4], [2, 8, 81, 8], [3, 0, 77, 16]], drums: 1, arp: 1 },
};
let M = null;
// recorded tracks (snd/): the title and the race play the provisional BGM from the user (2026-12-15); the grid and the
// results stay on the sequencer. Streamed through an <audio> element (not decoded whole), straight to the master
// without the echo, and looped; its own gain because it is mastered much louder than the synth.
const FILES = { title: 'snd/bloom.mp3?v=1', race: 'snd/bloom.mp3?v=1' }, FILE_GAIN = 0.34;
let T = null; AU.track = () => T;   // for tests
function trackStop() {
  if (!T) return; const old = T; T = null;
  old.g.gain.setTargetAtTime(0.0001, now(), 0.2);
  setTimeout(() => { old.el.pause(); try { old.src.disconnect(); old.g.disconnect(); } catch (e) {} }, 900);
}
function trackPlay(name) {
  const el = new Audio(FILES[name]); el.loop = true; el.preload = 'auto';
  const src = ctx.createMediaElementSource(el), g = ctx.createGain(); g.gain.value = 0.0001; src.connect(g).connect(master);
  g.gain.setTargetAtTime(FILE_GAIN, now(), 0.15);
  T = { name, el, src, g };
  const p = el.play(); if (p && p.catch) p.catch(() => {});
}
export function music(name) {
  if (!ctx) return;
  if (M && M.name === name) return;
  if (T && T.name === name && !M) return;
  if (M) { M.gain.gain.setTargetAtTime(0.0001, now(), 0.15); const old = M; setTimeout(() => old.gain.disconnect(), 800); clearInterval(old.iv); }
  M = null;
  // the title and the race share one file: going from one to the other starts it again from the top
  trackStop();
  if (!name) return;
  if (FILES[name]) { trackPlay(name); return; }
  const song = SONGS[name], g = ctx.createGain(); g.gain.value = 1; g.connect(musBus);
  M = { name, song, gain: g, step: 0, t: now() + 0.08, iv: 0, tempo: 1 };
  M.iv = setInterval(() => schedule(M), 25);
  schedule(M);
}
export function musicTempo(k) { if (M) M.tempo = k; }
function schedule(m) {
  if (!ctx || ctx.state !== 'running') { if (m) m.t = Math.max(m.t, now() + 0.05); return; }
  const s = m.song, d16 = 60 / s.bpm / 4 / m.tempo, bars = s.chords.length;
  while (m.t < now() + 0.14) {
    const st = m.step % 16, bar = Math.floor(m.step / 16) % bars, t = m.t;
    const [root, q] = s.chords[bar], ch = Q[q];
    playStep(m, s, t, st, bar, root, ch, d16);
    m.step++; m.t += d16;
  }
}
function voice(type, f, t, dur, g, out, a, rel, det, cut) {
  const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
  let node = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut * 3, t); fl.frequency.exponentialRampToValueAtTime(cut, t + Math.min(dur, 0.25)); fl.Q.value = 6; o.connect(fl); node = fl; }
  gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g, t + (a || 0.005)); gg.gain.setValueAtTime(g, t + Math.max(a || 0.005, dur - (rel || 0.05)));
  gg.gain.exponentialRampToValueAtTime(0.0001, t + dur + (rel || 0.05));
  node.connect(gg).connect(out); o.start(t); o.stop(t + dur + (rel || 0.05) + 0.05);
}
function drum(kind, t, out) {
  if (kind === 'k') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(out); o.start(t); o.stop(t + 0.35); }
  else if (kind === 's') { noise(t, 0.18, out, 0.35, 'bandpass', 1800, 1200, 0.8); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 190; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g).connect(out); o.start(t); o.stop(t + 0.15); }
  else if (kind === 'h') noise(t, 0.04, out, 0.09, 'highpass', 8000, 0, 0.7);
  else if (kind === 'o') noise(t, 0.2, out, 0.08, 'highpass', 7000, 0, 0.7);
}
function playStep(m, s, t, st, bar, root, ch, d16) {
  const out = m.gain;
  // bass: driving 16ths on the root, octave jumps on the off-beats
  if (!s.slow) { const n = root - 24 + (st % 4 === 2 ? 12 : 0); voice('sawtooth', NOTE(n), t, d16 * 0.8, 0.13, out, 0.003, 0.03, 0, 520); }
  else if (st % 8 === 0) voice('sawtooth', NOTE(root - 24), t, d16 * 7, 0.11, out, 0.02, 0.3, 0, 380);
  // pad on the bar
  if (st === 0) for (const iv of ch) for (const det of [-9, 9]) voice('sawtooth', NOTE(root + iv), t, d16 * 15, s.slow ? 0.022 : 0.016, out, s.slow ? 0.6 : 0.25, 0.5, det, 1600);
  // arp: up the chord over two octaves
  if (s.arp) { const seq = ch.concat(ch.map(x => x + 12)); const n = root + 12 + seq[st % seq.length]; voice('square', NOTE(n), t, d16 * 0.6, s.slow ? 0.025 : 0.03, out, 0.002, 0.04, 0, 2400); }
  // lead
  for (const L of s.lead) if (L[0] === bar && L[1] === st) { voice('sawtooth', NOTE(L[2]), t, d16 * L[3] * 0.95, 0.06, out, 0.01, 0.12, -6, 3000); voice('sawtooth', NOTE(L[2]), t, d16 * L[3] * 0.95, 0.04, out, 0.01, 0.12, 7, 3000); }
  // drums
  if (s.drums === 1) {
    if (st % 4 === 0) drum('k', t, out);
    if (st === 4 || st === 12) drum('s', t, out);
    if (st % 2 === 1) drum('h', t, out); if (st === 14) drum('o', t, out);
  } else if (s.drums === 2) { if (st % 8 === 0) drum('k', t, out); if (st % 4 === 2) drum('h', t, out); }
}
