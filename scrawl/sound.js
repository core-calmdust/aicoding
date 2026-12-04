/* SCRAWL — sound effects, all synthesized (Web Audio). No music: the room tone of a desk, pencil, dice and cards.
   ScrawlSound.play(name, opts) · .vol(0..1) · .unlock() (call on the first tap). */
(function () {
'use strict';
let ctx = null, master = null, comp = null, noiseBuf = null, vol = .8, ready = false;
function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
  master = ctx.createGain(); master.gain.value = vol; master.connect(comp); comp.connect(ctx.destination);
  const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0);
  let b0 = 0, b1 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = .97 * b0 + .03 * w; b1 = .6 * b1 + .4 * w; d[i] = (w * .55 + b1 * .45); }
  return ctx;
}
function unlock() { const c = init(); if (c && c.state !== 'running') c.resume(); ready = true; }
function noise(t, dur, o) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = o.rate || 1;
  const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.f || 3000; f.Q.value = o.q || 1;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f); f.connect(g); g.connect(o.out || master);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + .05);
  return { src, f, g };
}
function tone(t, dur, o) {
  const osc = ctx.createOscillator(); osc.type = o.wave || 'sine'; osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.a || .3, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  osc.connect(g); g.connect(o.out || master); osc.start(t); osc.stop(t + dur + .02);
  return g;
}
// graphite on paper: a bright, grainy band of noise with a fast, uneven tremble (the tooth of the paper)
function scratch(t, dur, o) {
  o = o || {};
  const a = noise(t, dur, { type: 'bandpass', f: o.f || 3800, q: .9 }), h = noise(t, dur, { type: 'highpass', f: 6500, q: .4 });
  const amp = (o.a || .16);
  let x = t; a.g.gain.setValueAtTime(0, t); h.g.gain.setValueAtTime(0, t);
  while (x < t + dur) { const v = amp * (.45 + Math.random() * .75); a.g.gain.linearRampToValueAtTime(v, x + .004); h.g.gain.linearRampToValueAtTime(v * .25, x + .004); x += .012 + Math.random() * .02; }
  a.g.gain.linearRampToValueAtTime(0, t + dur + .02); h.g.gain.linearRampToValueAtTime(0, t + dur + .02);
  a.f.frequency.setValueAtTime((o.f || 3800) * (.9 + Math.random() * .2), t); a.f.frequency.linearRampToValueAtTime((o.f || 3800) * (o.slide || 1.08), t + dur);
}
function clack(t, a, f) { // one die hitting the tray: a hard knock plus a short body ring
  const n = noise(t, .05, { type: 'bandpass', f: f || 2400, q: 3 }); n.g.gain.setValueAtTime(a, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .045);
  tone(t, .05, { f: (f || 2400) * .55, f2: (f || 2400) * .45, a: a * .35, wave: 'triangle' });
  const th = noise(t, .08, { type: 'lowpass', f: 380, q: .7 }); th.g.gain.setValueAtTime(a * .9, t); th.g.gain.exponentialRampToValueAtTime(.001, t + .07);
}
const S = {
  pencil(o) { const t = ctx.currentTime + (o.delay || 0); scratch(t, o.dur || .32, o); },
  tick(o) { const t = ctx.currentTime + (o.delay || 0); scratch(t, .05, { a: .2, f: 4200 }); scratch(t + .07, .045, { a: .16, f: 4600 }); },
  check(o) { const t = ctx.currentTime + (o.delay || 0); scratch(t, .06, { a: .18, f: 3600, slide: 1.2 }); scratch(t + .075, .12, { a: .2, f: 4300, slide: .85 }); },
  erase(o) { const t = ctx.currentTime + (o.delay || 0); for (let k = 0; k < 4; k++) { const n = noise(t + k * .11, .1, { type: 'bandpass', f: 900 + Math.random() * 300, q: .6 }); n.g.gain.setValueAtTime(0, t + k * .11); n.g.gain.linearRampToValueAtTime(.16, t + k * .11 + .04); n.g.gain.linearRampToValueAtTime(0, t + k * .11 + .1); } },
  dice(o) {
    const t = ctx.currentTime + (o.delay || 0), n = o.n || 5;
    // the shake in the hand, then the dice spill and settle with slowing knocks
    for (let k = 0; k < 5; k++) clack(t + k * .05 + Math.random() * .02, .12, 1800 + Math.random() * 1600);
    let x = t + .3; for (let k = 0; k < n * 3; k++) { const p = k / (n * 3); x += .03 + p * p * .14 + Math.random() * .03; clack(x, .3 * (1 - p * .7), 1600 + Math.random() * 2200); }
    const th = noise(t + .28, .3, { type: 'lowpass', f: 240, q: .5 }); th.g.gain.setValueAtTime(.4, t + .28); th.g.gain.exponentialRampToValueAtTime(.001, t + .55);
  },
  die(o) { const t = ctx.currentTime + (o.delay || 0); let x = t; for (let k = 0; k < 6; k++) { x += .04 + k * .03; clack(x, .28 * (1 - k / 7), 2000 + Math.random() * 1500); } },
  pick(o) { const t = ctx.currentTime + (o.delay || 0); clack(t, .14, 2900); },
  card(o) { // a card slid off the deck and flipped
    const t = ctx.currentTime + (o.delay || 0);
    const s = noise(t, .22, { type: 'bandpass', f: 1200, q: .7 }); s.g.gain.setValueAtTime(0, t); s.g.gain.linearRampToValueAtTime(.12, t + .06); s.g.gain.linearRampToValueAtTime(0, t + .2); s.f.frequency.linearRampToValueAtTime(2400, t + .2);
    const f = noise(t + .2, .09, { type: 'highpass', f: 2500, q: .5 }); f.g.gain.setValueAtTime(.22, t + .2); f.g.gain.exponentialRampToValueAtTime(.001, t + .28);
    const k = noise(t + .27, .04, { type: 'lowpass', f: 700 }); k.g.gain.setValueAtTime(.2, t + .27); k.g.gain.exponentialRampToValueAtTime(.001, t + .31);
  },
  page(o) { const t = ctx.currentTime + (o.delay || 0); const s = noise(t, .45, { type: 'bandpass', f: 1600, q: .5 }); s.g.gain.setValueAtTime(0, t); s.g.gain.linearRampToValueAtTime(.14, t + .12); s.g.gain.linearRampToValueAtTime(0, t + .42); s.f.frequency.linearRampToValueAtTime(3400, t + .42); },
  hit(o) {
    const t = ctx.currentTime + (o.delay || 0), big = Math.min(1, (o.n || 4) / 12);
    tone(t, .22, { f: 150 + big * 40, f2: 52, a: .5 + big * .2, wave: 'sine' });
    const r = noise(t, .16, { type: 'bandpass', f: 2600, q: .8 }); r.g.gain.setValueAtTime(.28 + big * .1, t); r.g.gain.exponentialRampToValueAtTime(.001, t + .14);
    scratch(t + .02, .1 + big * .08, { a: .22, f: 3000, slide: .7 });
  },
  weak(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .3, { f: 880, a: .1, wave: 'triangle' }); tone(t + .07, .32, { f: 1318, a: .09, wave: 'triangle' }); },
  block(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .18, { f: 520, f2: 480, a: .16, wave: 'triangle' }); tone(t, .3, { f: 1560, a: .05, wave: 'sine' }); const n = noise(t, .06, { type: 'bandpass', f: 1800, q: 4 }); n.g.gain.setValueAtTime(.2, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .06); },
  hurt(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .3, { f: 110, f2: 60, a: .45 }); const n = noise(t, .2, { type: 'lowpass', f: 900 }); n.g.gain.setValueAtTime(.3, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .2); },
  growl(o) {
    const t = ctx.currentTime + (o.delay || 0), boss = !!o.boss;
    const n = noise(t, boss ? 1.3 : .7, { type: 'lowpass', f: boss ? 320 : 500, q: 3 }); n.g.gain.setValueAtTime(0, t); n.g.gain.linearRampToValueAtTime(boss ? .55 : .3, t + .15); n.g.gain.linearRampToValueAtTime(0, t + (boss ? 1.25 : .65));
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = boss ? 18 : 26; lg.gain.value = boss ? 120 : 160; lfo.connect(lg); lg.connect(n.f.frequency); lfo.start(t); lfo.stop(t + 1.4);
    tone(t, boss ? 1.2 : .6, { f: boss ? 58 : 82, f2: boss ? 40 : 60, a: boss ? .35 : .18, wave: 'sawtooth', att: .1 });
    if (boss) { tone(t + .05, .5, { f: 46, f2: 34, a: .5 }); }
  },
  slain(o) { const t = ctx.currentTime + (o.delay || 0); scratch(t, .12, { a: .22, f: 3400, slide: 1.3 }); scratch(t + .15, .16, { a: .22, f: 3600, slide: .8 }); tone(t + .2, .5, { f: 392, a: .09, wave: 'triangle' }); tone(t + .28, .6, { f: 587, a: .08, wave: 'triangle' }); },
  coin(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .25, { f: 2093, a: .1, wave: 'triangle' }); tone(t + .07, .35, { f: 2794, a: .09, wave: 'triangle' }); tone(t, .3, { f: 4186, a: .03 }); },
  gem(o) { const t = ctx.currentTime + (o.delay || 0); [1568, 2093, 2637, 3136].forEach((f, k) => tone(t + k * .055, .5, { f, a: .07, wave: 'sine' })); },
  heal(o) { const t = ctx.currentTime + (o.delay || 0); [523, 659, 784].forEach((f, k) => tone(t + k * .08, .6, { f, a: .08, wave: 'sine', att: .03 })); },
  potion(o) { const t = ctx.currentTime + (o.delay || 0); for (let k = 0; k < 4; k++) tone(t + k * .06, .09, { f: 600 + Math.random() * 500, f2: 900 + Math.random() * 400, a: .08 }); },
  level(o) { const t = ctx.currentTime + (o.delay || 0); [523, 659, 784, 1047, 1319].forEach((f, k) => { tone(t + k * .09, .9, { f, a: .085, wave: 'triangle', att: .01 }); tone(t + k * .09, .9, { f: f * 2, a: .025 }); }); },
  dread(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, 1.1, { f: 98, a: .16, wave: 'sawtooth', att: .25 }); tone(t, 1.1, { f: 104, a: .12, wave: 'sawtooth', att: .3 }); const n = noise(t, 1, { type: 'lowpass', f: 400 }); n.g.gain.setValueAtTime(0, t); n.g.gain.linearRampToValueAtTime(.12, t + .4); n.g.gain.linearRampToValueAtTime(0, t + 1); },
  blot(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .4, { f: 196, f2: 150, a: .16, wave: 'triangle' }); const n = noise(t, .15, { type: 'lowpass', f: 600 }); n.g.gain.setValueAtTime(.18, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .15); },
  torch(o) { const t = ctx.currentTime + (o.delay || 0); const n = noise(t, .5, { type: 'bandpass', f: 700, q: .6 }); n.g.gain.setValueAtTime(0, t); n.g.gain.linearRampToValueAtTime(.09, t + .1); n.g.gain.linearRampToValueAtTime(0, t + .48); },
  trap(o) { const t = ctx.currentTime + (o.delay || 0); const n = noise(t, .08, { type: 'highpass', f: 3000 }); n.g.gain.setValueAtTime(.3, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .08); tone(t + .02, .25, { f: 300, f2: 90, a: .3, wave: 'square' }); },
  win(o) { const t = ctx.currentTime + (o.delay || 0); [392, 523, 659, 784, 1047].forEach((f, k) => { tone(t + k * .13, 1.4, { f, a: .1, wave: 'triangle', att: .02 }); }); tone(t + .7, 1.8, { f: 1568, a: .04 }); },
  lose(o) { const t = ctx.currentTime + (o.delay || 0); [392, 349, 311, 262].forEach((f, k) => tone(t + k * .22, 1, { f, a: .1, wave: 'triangle', att: .02 })); },
  ui(o) { const t = ctx.currentTime + (o.delay || 0); const n = noise(t, .03, { type: 'bandpass', f: 2200, q: 2 }); n.g.gain.setValueAtTime(.12, t); n.g.gain.exponentialRampToValueAtTime(.001, t + .03); },
  deny(o) { const t = ctx.currentTime + (o.delay || 0); tone(t, .14, { f: 220, a: .1, wave: 'triangle' }); tone(t + .1, .16, { f: 185, a: .1, wave: 'triangle' }); },
};
function play(name, o) {
  if (!ready || vol <= 0) return; const c = init(); if (!c || c.state !== 'running') { if (c) c.resume(); return; }
  try { (S[name] || S.ui)(o || {}); } catch (e) {}
}
function setVol(v) { vol = v; if (master) master.gain.value = v; }
window.ScrawlSound = { play, vol: setVol, unlock, get ctx() { return ctx; } };
})();
