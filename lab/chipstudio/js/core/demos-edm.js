/* BIT8YTE — two demos for the stack in the genres of the preset library's new sounds (12-16 こあ: "make EDM and dubstep
   songs on the Multi, and grow the presets from them"): each song is played on the genre's presets
   (js/core/presets-genre.js; taken by name, tuned here where the song asks), its own drum samples drawn here.
     X68K + SFC  AFTERGLOW      EDM (progressive / big room), F minor, ≈ 129 BPM (7 frames a 16th): an SFC pluck
                                arpeggio in the echo, a build (a snare roll from quarters to 32nds, a noise riser, the
                                FM riser, the stabs' brightness opening note by note), drops of eight detuned FM saws in
                                four voices (tresillo stabs), a big-room lead with its scoop doubled by the SFC's saw an
                                octave up, the offbeat bass, a pad and the strings pumping on the kick (the sidechain in
                                their volume macros), the PCM8's kick, clap and hats; a breakdown on strings and keys.
     X68K + SFC  FAULT LINE     dubstep (half-time), E minor, 150 BPM (6 frames a 16th), on the three machines best
     + C64                      at it: the X68K's PCM8 plays the bass resampled (growls drawn here at each note: wobbles,
                                yoi, growl, talk, riddim, screech) with the OPM's growl on top and its sine sub, the SFC
                                the space (strings, choir, plucks, vocal chops, in its echo), the SID's filter the wobble
                                that trades with the PCM; a riddim drop, double time, the full drop.
   Written with the tools of js/core/demos.js (CS.demoSong) and js/core/demos-fc.js (CS.demoPat, CS.demoTones). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
// a preset of the library as one of the song's instruments (a copy: the song's own changes stay in the song)
const pre = (fam, name, as, tweak) => {
  const p = (CS.PRESETS || []).find(x => x.fam === fam && x.name === name); if (!p) throw new Error('demos-edm: no preset ' + fam + ' ' + name);
  const I = { kind: fam, name: as || p.name, layers: CS.clone(p.layers) }; if (tweak) tweak(I.layers); return I;
};
const note = (S, id, at, p, v, i, l, pan, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
const project = (title, I, song, units, pcm, master) => Object.assign({ v: 1, av: 2, hw: 'multi', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: [], songs: [song], units, pcm }, master ? { master } : {});
// a chord's tones near lo: [root, 3rd, 5th, octave] (its 7th in place of the octave when it has one and `sev`)
const voicing = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; return [r, r + c.iv[1], r + c.iv[2], r + 12]; };
const rootOf = (S, b, h, lo) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; };

/* ---------------- drum samples drawn for these songs (made the same on every load) ---------------- */
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
const smp = (name, sr, sec, f, g) => { const n = Math.round(sr * sec), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(i / sr, i); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < n; i++) x[i] = x[i] / pk * 0.97; return { name, d: CS.pcmEncode(x), sr, loop: -1, g: g == null ? 1 : g }; };
// a one-pole low pass and high pass, a two-pole band pass (resonance q) — on a stream of numbers
const lp1 = k => { let y = 0; return x => (y += k * (x - y)); };
const hp1 = k => { let y = 0, px = 0; return x => { y = k * (y + x - px); px = x; return y; }; };
const bp2 = (sr) => { let a = 0, b = 0; return (x, f, q) => { const w = 2 * Math.sin(Math.PI * Math.min(0.45, f / sr)); a += w * b; b += w * (x - a - b / q); return b; }; };
function kick(sr, o) {   // a sine falling from f1 to f0, a click on top, a little drive
  let ph = 0; const n = rnd(o.seed || 3);
  return smp(o.name || 'Kick', sr, o.len, t => { ph += (o.f0 + (o.f1 - o.f0) * Math.exp(-t / o.tp)) / sr; const e = Math.min(1, t / 0.001) * Math.exp(-t / o.dk); return Math.tanh(o.drive * (Math.sin(2 * Math.PI * ph) * e + (t < 0.006 ? o.click * n() * (1 - t / 0.006) : 0))); });
}
function clap(sr, o) {   // three short bursts and a tail through a band pass
  const n = rnd(o.seed || 9), B = bp2(sr);
  return smp(o.name || 'Clap', sr, o.len, t => { const burst = [0, 0.011, 0.022].reduce((s, a) => s + (t >= a ? Math.exp(-(t - a) / 0.004) : 0), 0) * (t < 0.03 ? 1 : 0); const e = burst + (t >= 0.022 ? Math.exp(-(t - 0.022) / o.dk) : 0); return B(n(), o.f, 1.4) * e; });
}
function snare(sr, o) {   // a tone and its noise, the noise longer
  let ph = 0; const n = rnd(o.seed || 5), H = hp1(0.92), Lp = lp1(o.lp || 0.6);
  return smp(o.name || 'Snare', sr, o.len, t => { ph += o.tone * (1 + 0.5 * Math.exp(-t / 0.012)) / sr; return 0.7 * Math.sin(2 * Math.PI * ph) * Math.exp(-t / o.tdk) + Lp(H(n())) * Math.exp(-t / o.dk) * 1.3; });
}
function hat(sr, o) { const n = rnd(o.seed || 11), H = hp1(0.6); return smp(o.name || 'Hat', sr, o.len, t => H(n()) * Math.exp(-t / o.dk)); }
function crash(sr, o) { const n = rnd(o.seed || 13), H = hp1(0.75), Lp = lp1(0.7); return smp(o.name || 'Crash', sr, o.len, t => Lp(H(n())) * (Math.min(1, t / 0.002) * Math.exp(-t / o.dk))); }
function riser(sr, o) {   // white noise through a band pass rising over its length, louder as it goes
  const n = rnd(o.seed || 17), B = bp2(sr), H = hp1(0.9);
  return smp(o.name || 'Riser', sr, o.len, t => { const u = t / o.len; return H(B(n(), 300 * Math.pow(o.top / 300, u), 2.2)) * (0.15 + 0.85 * u * u) * (u > 0.97 ? (1 - u) / 0.03 : 1); });
}
function boom(sr, o) {   // the impact: a low sine and its rumble
  let ph = 0; const n = rnd(o.seed || 19), Lp = lp1(0.05);
  return smp(o.name || 'Impact', sr, o.len, t => { ph += (o.f0 + 60 * Math.exp(-t / 0.05)) / sr; return Math.tanh(1.6 * (Math.sin(2 * Math.PI * ph) * Math.exp(-t / o.dk) + 2.2 * Lp(n()) * Math.exp(-t / 0.4))); });
}
const reversed = e => { const x = Float32Array.from(CS.pcmFloat(e)).reverse(); return { name: 'Reverse ' + e.name.toLowerCase(), d: CS.pcmEncode(x), sr: e.sr, loop: -1, g: e.g }; };

/* =====================================================================================================================
   1. AFTERGLOW — X68K + SFC. EDM, F minor (Fm Db Ab Eb), ≈ 129 BPM (7 frames a 16th).
   The X68000: X1-X4 the supersaw stabs (four tones; X1 the build's stab, opening) · X5 the big-room lead · X6 the offbeat
   bass · X7 the pumping pad · X8 the FM riser, the trance gate in the second drop · XP1 kick · XP2 clap · XP3 open hat ·
   XP4 hats · XP5 crash, impact · XP6 the noise riser, the reversed crash · XP7 the snare roll.
   The SFC: D1 the pluck arpeggio · D2 the lead an octave up (the theme on the pluck in the build, half speed in the
   breakdown) · D3 vocal chops · D4 strings (pumping in the drops) · D5 the sub · D6 the harmony a third above in the
   second drop · D7 keys in the breakdown · D8 the lead's echo in the breakdown. In the SFC's echo (≈ an eighth).
   ===================================================================================================================== */
function afterglow() {
  const sr = 15625, KICK = 0, CLAP = 1, SNARE = 2, HAT = 3, OHAT = 4, CRASH = 5, RISE = 6, REV = 7, IMPACT = 8;
  const pcm = [kick(sr, { name: 'EDM kick', len: 0.42, f0: 46, f1: 190, tp: 0.03, dk: 0.2, click: 0.6, drive: 1.6 }), clap(sr, { name: 'Big clap', len: 0.32, f: 1500, dk: 0.09 }),
    snare(sr, { name: 'Roll snare', len: 0.16, tone: 210, tdk: 0.03, dk: 0.06 }), hat(sr, { name: 'Hat', len: 0.06, dk: 0.012 }), hat(sr, { name: 'Open hat', len: 0.3, dk: 0.07, seed: 23 }),
    crash(sr, { name: 'Crash', len: 1.9, dk: 0.6 }), riser(sr, { name: 'Noise riser', len: 2 * 16 * 7 / 60, top: 7000 })];
  pcm.push(reversed(pcm[CRASH])); pcm.push(boom(sr, { name: 'Impact', len: 1.4, f0: 42, dk: 0.5 }));
  pcm[HAT].g = 0.55; pcm[OHAT].g = 0.6; pcm[CRASH].g = 0.62; pcm[RISE].g = 0.7; pcm[REV].g = 0.62; pcm[SNARE].g = 0.8;
  const { I, K } = eset([
    ['STAB', pre('fm4', 'FM Supersaw Stab', 'Supersaw stab')],
    ['LEAD', pre('fm4', 'FM Big Room Lead', 'Big room lead')],
    ['BASS', pre('fm4', 'FM Offbeat Bass', 'Offbeat bass')],
    ['PAD', pre('fm4', 'FM Sidechain Pad', 'Pumping pad')],
    ['RISER', pre('fm4', 'FM Riser', 'FM riser')],
    ['GATE', pre('fm4', 'FM Trance Gate', 'Trance gate')],
    ['PCM', { name: 'PCM8 kit', layers: [Ly({ vol: M([0]) })] }],
    ['PLUCK', pre('brr', 'SFC EDM Pluck', 'Pluck')],
    ['SLEAD', pre('brr', 'SFC Supersaw Lead', 'Saw lead')],
    ['VOX', pre('brr', 'SFC Vox Chop', 'Vox chop')],
    ['STRP', pre('brr', 'SFC Sidechain Pad', 'Pumping strings')],
    ['STR', pre('brr', 'Strings', 'Strings')],
    ['SUB', pre('brr', 'SFC Sub', 'Sub')],
    ['EP', pre('brr', 'E.Piano', 'Keys')],
  ]);
  const S = Song({ name: 'afterglow', title: 'Afterglow', t16: 7 });
  const LOOP = 'Fm | Db | Ab | Eb', BRK = 'Dbmaj7 | Eb | Cm7 | Fm9';
  S.chords(`${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${BRK} | ${BRK} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP}`);
  const BARS = 68, sec = b => (b < 8 ? 0 : b < 16 ? 1 : b < 32 ? 2 : b < 40 ? 3 : b < 48 ? 4 : b < 64 ? 5 : 6);
  const drop = b => sec(b) === 2 || sec(b) === 5, build = b => sec(b) === 1 || sec(b) === 4;
  // ---- the theme: dotted calls up the chord, answered; its second half climbs (8 bars) ----
  const TH = ['f5/2 . /1 f5/1 ab5/2 c6/2 . /1 c6/1 bb5/2 ab5/2 g5/2', 'f5/2 . /1 f5/1 ab5/2 db6/2 . /1 db6/1 c6/2 ab5/2 f5/2',
    'eb5/2 . /1 eb5/1 ab5/2 c6/2 . /1 c6/1 eb6/2 c6/2 ab5/2', 'g5/2 . /1 g5/1 bb5/2 eb6/2 . /1 f6/1 g6/4 ^f6/2',
    'f5/2 . /1 f5/1 ab5/2 c6/2 . /1 f6/1 eb6/2 c6/2 ab5/2', 'db6/2 . /1 db6/1 c6/2 ab5/2 . /1 f5/1 ab5/2 c6/2 db6/2',
    'eb6/2 . /1 eb6/1 c6/2 ab5/2 . /1 c6/1 eb6/2 f6/2 ab6/2', 'g6/3 f6/1 eb6/2 bb5/2 . /2 g5/2 ab5/2 bb5/2'];
  const FMIN = [0, 1, 3, 5, 7, 8, 10];   // F minor's pitch classes from C (S.harm)
  for (const a of [16, 24]) S.bars('X5', a, TH, { i: K.LEAD, v: 112, acc: 124, tr: -12 });
  for (const a of [48, 56]) S.bars('X5', a, TH, { i: K.LEAD, v: 114, acc: 126, tr: -12 });
  S.echo('X5', 'D2', 16, 32, 0, { vs: 0.86, i: K.SLEAD, tr: 12 });
  S.echo('X5', 'D2', 48, 56, 0, { vs: 0.86, i: K.SLEAD, tr: 12 });
  S.echo('X5', 'D2', 56, 64, 0, { vs: 0.9, i: K.SLEAD, tr: 24 });
  S.harm('X5', 'D6', 56, 64, FMIN, 2, { vs: 0.62, i: K.SLEAD, pan: 70 });
  for (const e of S.raw.D6 || []) e.ps = e.ps.map(p => p + 12);
  // the build's preview: the theme on the pluck, the second time with its answer
  S.bars('D2', 8, TH.slice(0, 4), { i: K.PLUCK, v: 92, acc: 106 }); S.bars('D2', 12, TH.slice(4), { i: K.PLUCK, v: 100, acc: 112 });
  S.bars('D2', 40, TH.slice(0, 4), { i: K.PLUCK, v: 96, acc: 110 }); S.bars('D2', 44, TH.slice(4), { i: K.PLUCK, v: 104, acc: 116 });
  // the breakdown: the theme at half speed on the saw lead, softer, and its echo a dotted eighth later on the other side
  TH.slice(0, 4).forEach((t, k) => S.put('D2', 32 + 2 * k, t.replace(/\/([\d.]+)/g, (m, l) => '/' + l * 2), { i: K.SLEAD, v: 82, acc: 94 }));
  S.echo('D2', 'D8', 32, 40, 3, { vs: 0.55, i: K.SLEAD, pan: 80, spill: 3 });
  for (const e of S.raw.D2.filter(e => e.s >= 32 * 16 && e.s < 40 * 16)) e.pan = -40;
  // ---- the pluck arpeggio (D1): five tones up and back in 16ths, an accent every three ----
  const arp = (a, b, v) => pat(S, 'D1', a, b, { tones: (bb, h) => tones(S.chordAt(bb, h), 65, 5), ord: [0, 1, 2, 3, 4, 3, 2, 1], oct: [0, 0, 0, 12, 0, 0, 12, 0, 0, 0, 0], mask: 'Xxx', vel: [v, v - 10, v - 4, v - 14], i: K.PLUCK, l: [1] });
  arp(0, 16, 96); arp(16, 32, 78); arp(40, 48, 92); arp(48, 64, 76); arp(64, 68, 90);
  for (const e of S.raw.D1) e.ps = e.ps.map(p => (p > 95 ? p - 12 : p));   // (the pluck's top at 16 kHz)
  // ---- the stabs (X1-X4): tresillo hits of four tones; in the build X1 alone, opening note by note ----
  const TRES = 'X-.X-.X-X-.X-.X-', TRES2 = 'X-.X-.X-X-.X-.XX';
  const stabs = (b, grid, v, br) => {
    const g = grid.replace(/\s+/g, '');
    for (let k = 0; k < 16; k++) {
      if (g[k] !== 'X' && g[k] !== 'x') continue; let l = 1; while (k + l < 16 && g[k + l] === '-') l++;
      const vc = voicing(S, b, k >= 8, 60);
      ['X1', 'X2', 'X3', 'X4'].forEach((id, j) => note(S, id, b * 16 + k, vc[j], (g[k] === 'X' ? 118 : 100) * (j === 0 ? 1 : 0.94) * (v || 1), K.STAB, l, [0, -100, 100, 0][j], br != null ? { duty: br } : null));
    }
  };
  for (let b = 16; b < 64; b++) if (drop(b)) stabs(b, b % 8 === 7 ? TRES2 : TRES);
  for (let b = 40; b < 48; b++) for (let k = 0; k < 16; k += 2) note(S, 'X1', b * 16 + k, voicing(S, b, k >= 8, 60)[k % 4 === 0 ? 0 : 2], 96 + (b - 40) * 3, K.STAB, 1, null, { duty: Math.max(0, 14 - Math.floor(((b - 40) * 16 + k) / 9)) });
  // ---- the offbeat bass (X6) and the sub under it (D5) ----
  for (let b = 16; b < 64; b++) if (drop(b)) for (const k of [2, 6, 10, 14]) {
    const r = rootOf(S, b, k >= 8, 29), up = (k === 14 && b % 2) ? 12 : 0;
    note(S, 'X6', b * 16 + k, r + up, k === 2 ? 120 : 110, K.BASS, 2); note(S, 'D5', b * 16 + k, r, 112, K.SUB, 2);
  }
  for (let b = 4; b < 16; b++) if (b < 14) note(S, 'D5', b * 16, rootOf(S, b, false, 29), 96, K.SUB, 16);
  // ---- the pad (X7): the chord's third, a quarter at a time (each restarting the pump); in the breakdown held ----
  for (let b = 0; b < 68; b++) {
    if (sec(b) === 3) { note(S, 'X7', b * 16, voicing(S, b, false, 63)[1], 88, K.PAD, 16); continue; }
    if (b < 4) { note(S, 'X7', b * 16, voicing(S, b, false, 63)[1], 80, K.PAD, 16); continue; }
    for (let k = 0; k < 16; k += 4) note(S, 'X7', b * 16 + k, voicing(S, b, k >= 8, 63)[1], drop(b) ? 100 : 90, K.PAD, 4);
  }
  // the strings (D4): pumping in the drops, held in the breakdown and the intro's second half
  for (let b = 0; b < 68; b++) {
    if (sec(b) === 3) { const vc = voicing(S, b, false, 60); note(S, 'D4', b * 16, vc[2], 96, K.STR, 16); continue; }
    if (drop(b)) for (let k = 0; k < 16; k += 4) note(S, 'D4', b * 16 + k, voicing(S, b, k >= 8, 67)[0], 100, K.STRP, 4);
    else if (b >= 4 && b < 8) note(S, 'D4', b * 16, voicing(S, b, false, 60)[2], 84, K.STR, 16);
  }
  // ---- the breakdown's keys (D7): the chord in a slow figure; and the vocal chops (D3) ----
  for (let b = 32; b < 40; b++) { const vc = voicing(S, b, false, 60); [[0, vc[0]], [3, vc[1]], [6, vc[2]], [10, vc[3]], [12, vc[2] + 12]].forEach(([k, p]) => note(S, 'D7', b * 16 + k, p, k ? 84 : 96, K.EP, k === 12 ? 4 : 3)); }
  const chop = (b, grid, p) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) if (g[k] === 'x' || g[k] === 'X') note(S, 'D3', b * 16 + k, p + (g[k] === 'X' ? 12 : 0), g[k] === 'X' ? 112 : 96, K.VOX, 1); };
  for (const b of [23, 31, 55, 63]) chop(b, '........x.x.xxXX', 77);
  chop(15, '............x.xX', 77); chop(47, '............xxXX', 77);
  // ---- X8: the FM riser over the builds' last four bars; the trance gate (the chord's fifth) in the second drop ----
  note(S, 'X8', 12 * 16, 53, 104, K.RISER, 64); note(S, 'X8', 44 * 16, 53, 108, K.RISER, 64);
  for (let b = 56; b < 64; b++) for (let k = 0; k < 16; k += 2) note(S, 'X8', b * 16 + k, voicing(S, b, k >= 8, 72)[2], k % 4 ? 84 : 100, K.GATE, 2, k % 8 < 4 ? -100 : 100);
  // ---- the PCM8 drums ----
  const A = { K: [K.PCM, KICK, 124], k: [K.PCM, KICK, 100], C: [K.PCM, CLAP, 116], c: [K.PCM, CLAP, 92], S: [K.PCM, SNARE, 104], h: [K.PCM, HAT, 80], H: [K.PCM, HAT, 104], o: [K.PCM, OHAT, 104], X: [K.PCM, CRASH, 118], I: [K.PCM, IMPACT, 124] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b), last = b % 8 === 7;
    if (s === 0) { if (b >= 4) { S.drums('XP1', b, 'K...K...K...K...', A); S.drums('XP4', b, b < 6 ? '..h...h...h...h.' : '..h...h...h..hhh', A); } continue; }
    if (s === 1 || s === 4) {
      const into = b - (s === 1 ? 8 : 40);
      if (into < 6) S.drums('XP1', b, into === 5 ? 'K...K...K...K.K.' : 'K...K...K...K...', A);
      S.drums('XP2', b, into < 4 ? '....C.......C...' : '................', A);
      S.drums('XP4', b, into < 6 ? 'h.H.h.H.h.H.h.Hh' : '................', A);
      if (into >= 4) { const g = ['S...S...S...S...', 'S.S.S.S.S.S.S.S.', 'SSSSSSSSSSSSSSSS'][into - 4]; if (g) S.drums('XP7', b, g, A); else for (let k = 0; k < 12; k += 0.5) note(S, 'XP7', b * 16 + k, SNARE, 80 + k * 3.5, K.PCM, 0.5); }
      continue;
    }
    if (s === 3) { S.drums('XP4', b, b < 38 ? '..h...h...h...h.' : '..h...h...h.h.hh', A); if (b === 39) S.drums('XP2', b, '....C...C...CCCC', A); continue; }
    if (s === 6) { if (b < 66) { S.drums('XP1', b, 'K...K...K...K...', A); S.drums('XP3', b, '..o...o...o...o.', A); } continue; }
    S.drums('XP1', b, 'K...K...K...K...', A);
    S.drums('XP2', b, last ? '....C.......C.CC' : '....C.......C...', A);
    S.drums('XP3', b, '..o...o...o...o.', A);
    S.drums('XP4', b, s === 5 && b >= 56 ? 'hhHhhhHhhhHhhhHh' : 'h.H.h.H.h.H.h.H.', A);
  }
  for (const b of [16, 24, 48, 56]) { S.drums('XP5', b, 'X...............', A); }
  for (const b of [16, 48]) note(S, 'XP8', b * 16, IMPACT, 124, K.PCM, 16);
  note(S, 'XP5', 32 * 16, CRASH, 104, K.PCM, 16); note(S, 'XP5', 64 * 16, CRASH, 112, K.PCM, 16);
  // the noise riser over each build's last two bars; the reversed crash into the breakdown and the outro
  for (const b of [14, 46]) note(S, 'XP6', b * 16, RISE, 116, K.PCM, 32);
  const revL = Math.round(1.9 / (7 / 60));
  for (const b of [32, 64]) note(S, 'XP6', b * 16 - revL, REV, 112, K.PCM, revL);
  // ---- the build's silence: the last 16th before each drop ----
  for (const id in S.raw) S.raw[id] = S.raw[id].filter(e => !((e.s >= 16 * 16 - 2 && e.s < 16 * 16) || (e.s >= 48 * 16 - 2 && e.s < 48 * 16)) || id === 'D3');
  const song = S.done(BARS, 16, [[0, 'Intro', 4], [8, 'Build', 6], [16, 'Drop', 1], [32, 'Breakdown', 3], [40, 'Build 2', 6], [48, 'Drop 2', 1], [64, 'Outro', 4]], { X2: -100, X3: 100 });
  song.dspEcho = { on: 1, edl: 14, efb: 70, evl: 38, evr: 44, fir: CS.FIR_PRESETS.soft.slice() };
  song.tracks.D2 && (song.tracks.D2.mix = 82); song.tracks.D8 && (song.tracks.D8.mix = 80);
  const P = project('Afterglow', I, song, [{ hw: 'x68k', copy: 1, chips: { YM2151: true, PCM8: true } }, { hw: 'sfc', copy: 1, chips: { 'S-DSP': true } }], pcm, 80);
  for (const I2 of P.insts) if (I2.kind === 'brr') I2.layers = CS.spcLayers(P, I2.layers, false, 'brr');
  // the pluck, the saw and the keys at half rate (16 kHz), as the SNES's high parts were: the pitch register reaches two
  // octaves above a sample's root at its own rate, so at 32 kHz their high notes would stop at the top (out of tune)
  for (const e of P.pcm) if (['sfc_plk', 'sfc_saw', 'sfc_ep'].includes(e.kit)) Object.assign(e, { sr: e.sr / 2, dec: 2, loop: e.loop >= 0 ? e.loop / 2 : -1 });
  return P;
}

/* =====================================================================================================================
   2. FAULT LINE — X68K + SFC + C64. Dubstep (half-time), E minor, 150 BPM (6 frames a 16th). Each machine for what it
   does best in the genre (12-16 こあ: "the sounds best suited to it, the ultimate dubstep"):
     the X68K's PCM8 — eight samples at once: the bass "resampled" as the genre makes it, each growl drawn here (saws, a
       square, FM through a moving low pass and vowel formants, driven, high-passed above the sub) at the note it plays,
       one sample a sound and a pitch: the wobbles (1/8, 1/16, 1/8T, 1/4), the yoi (o → i), the growl (FM and a ↔ o),
       the talk (u → a → u), the riddim (a square in triplets), the screech; and the kit (kick, a layered snare, hats,
       crash, impact, risers).
     the OPM — the sine sub, the FM growl doubling the PCM's (the chip's grit on top), the pads and stabs, the
       breakdown's lead and the screech calls, the riser, the plucks.
     the SFC — the space: strings, choir, a pluck motif and its echo, vocal chops drawn here (a voice through formants),
       the keys of the breakdown, the noise sweep; all in the S-DSP's echo.
     the SID — the analog filter's wobble trading with the PCM in the drops' second halves, the reese, lasers, sirens.
   ===================================================================================================================== */
const GS = 62500, DEC = 4, OUT = GS / DEC;   // drawn at 4 × the PCM8's 15.625 kHz, filtered down (no aliasing from the drive)
const VOW = { a: [730, 1090, 2440], o: [450, 800, 2830], i: [270, 2290, 3010], e: [530, 1840, 2480], u: [325, 700, 2530] };
const VG = [1, 0.62, 0.3];
const hz = p => 440 * Math.pow(2, (p - 69) / 12);
// a state-variable filter (topology-preserving: stable when the cutoff moves every sample); .lp .bp (peak 1) .hp
function SVF() {
  const F = { a: 0, b: 0, lp: 0, bp: 0, hp: 0 };
  F.run = (x, fc, q) => {
    const g = Math.tan(Math.PI * Math.max(20, Math.min(fc, GS * 0.45)) / GS), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    const v3 = x - F.b, v1 = a1 * F.a + a2 * v3, v2 = F.b + a2 * F.a + a3 * v3; F.a = 2 * v1 - F.a; F.b = 2 * v2 - F.b;
    F.lp = v2; F.bp = v1 * k; F.hp = x - k * v1 - v2; return v2;
  };
  return F;
}
const blep = (t, dt) => (t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0);
// a band-limited saw and square, phase kept by the caller
const sawAt = (ph, dt) => 2 * ph - 1 - blep(ph, dt);
const sqAt = (ph, dt) => sawAt(ph, dt) - sawAt((ph + 0.5) % 1, dt);
const mixV = (A, B, u) => A.map((x, k) => x + (B[k] - x) * u);
const ease = u => u * u * (3 - 2 * u);
/* one bass sound at one pitch: o.p the MIDI note, o.len seconds, o.saw / o.sq / o.fm the sources' levels (o.det the saws'
   detune in cents, o.fmR the modulator's ratio, o.idx [low, high] its index), o.lfo(t) → 0..1 the movement, o.cut [low,
   high] the low pass's travel and o.q its resonance, o.vow [from, to] the vowels the movement goes between and o.fmix the
   formants' share, o.drive, o.hp the high pass (above the sub), o.bend(t) semitones. */
function bassSound(name, o) {
  const n = Math.round(GS * o.len), x = new Float32Array(n), f0 = hz(o.p), det = o.det || 0, ph = [0, 0.33, 0.67], R = [-det, 0, det].map(c => Math.pow(2, c / 1200));
  let pq = 0, pc = 0, pm = 0; const L1 = SVF(), L2 = SVF(), FF = [SVF(), SVF(), SVF()], H = SVF(), H2 = SVF();
  for (let i = 0; i < n; i++) {
    const t = i / GS, u = Math.max(0, Math.min(1, o.lfo(t))), f = f0 * Math.pow(2, (o.bend ? o.bend(t) : 0) / 12);
    let s = 0;
    if (o.saw) { let a = 0; for (let k = 0; k < 3; k++) { const dt = f * R[k] / GS; a += sawAt(ph[k], dt); ph[k] += dt; if (ph[k] >= 1) ph[k] -= 1; } s += o.saw * a / 3; }
    if (o.sq) { const dt = f * (o.sqR || 1) / GS; s += o.sq * sqAt(pq, dt) * 0.5; pq += dt; if (pq >= 1) pq -= 1; }
    if (o.fm) { const idx = o.idx[0] + (o.idx[1] - o.idx[0]) * (o.fmU ? o.fmU(t) : u); pm += f * (o.fmR || 1) / GS; pc += f / GS; if (pm >= 1) pm -= 1; if (pc >= 1) pc -= 1; s += o.fm * Math.sin(2 * Math.PI * pc + idx * Math.sin(2 * Math.PI * pm)); }
    const fc = o.cut[0] * Math.pow(o.cut[1] / o.cut[0], o.cutU ? o.cutU(t) : u);
    L1.run(s, fc, o.q || 0.8); const lp = L2.run(L1.lp, fc, 0.6);
    let fo = 0; if (o.fmix) { const vu = o.vowU ? o.vowU(t) : u, V = mixV(VOW[o.vow[0]], VOW[o.vow[1]], vu); for (let k = 0; k < 3; k++) { FF[k].run(s, V[k], 6 + 2 * k); fo += FF[k].bp * VG[k]; } }
    let y = (1 - (o.fmix || 0)) * lp + (o.fmix || 0) * fo * 2.4;
    y = Math.tanh((o.drive || 2) * y);
    H.run(y, o.hp || 90, 0.7); H2.run(H.hp, o.hp || 90, 0.7);
    const env = Math.min(1, t / 0.002) * Math.min(1, (o.len - t) / 0.008);
    x[i] = H2.hp * env;
  }
  return pcmOut(name, CS.pcmDecim(x, DEC, -1), OUT);
}
function pcmOut(name, y, sr, root) {
  let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < y.length; i++) y[i] = y[i] / pk * 0.97;
  return Object.assign({ name, d: CS.pcmEncode(y), sr, loop: -1, g: 1 }, root != null ? { root } : {});
}
// the sounds: the movement of each (t seconds; at 150 BPM an 8th is 0.2 s)
const WOBR = { W8: 5, W16: 10, WT: 7.5, W4: 2.5 };
const BASS_SOUNDS = {
  W8: { saw: 1, sq: 0.7, det: 9, cut: [110, 2600], q: 1.6, fmix: 0.3, vow: ['u', 'a'], drive: 2.6 },
  W16: { saw: 1, sq: 0.7, det: 9, cut: [120, 2200], q: 1.5, fmix: 0.3, vow: ['u', 'a'], drive: 2.6 },
  WT: { saw: 1, sq: 0.8, det: 7, cut: [110, 2400], q: 1.8, fmix: 0.25, vow: ['o', 'a'], drive: 2.8 },
  W4: { saw: 1, sq: 0.6, det: 12, cut: [90, 3000], q: 1.4, fmix: 0.3, vow: ['u', 'e'], drive: 2.4 },
  Y: { saw: 1, sq: 0.4, det: 14, cut: [900, 4200], q: 0.8, fmix: 0.86, vow: ['o', 'i'], drive: 2.8, lfo: t => ease(Math.min(1, Math.max(0, (t - 0.02) / 0.11))), bend: t => -0.6 * Math.exp(-t / 0.03) },
  G: { fm: 1, saw: 0.35, det: 6, fmR: 1, idx: [0.6, 4.8], fmU: t => 0.5 - 0.5 * Math.cos(2 * Math.PI * 10 * t), cut: [500, 3400], cutU: t => 0.5 - 0.5 * Math.cos(2 * Math.PI * 5 * t), q: 1.2, fmix: 0.55, vow: ['a', 'o'], vowU: t => 0.5 - 0.5 * Math.cos(2 * Math.PI * 5 * t), drive: 3.4, lfo: () => 0 },
  T: { saw: 1, sq: 0.5, det: 10, cut: [300, 2600], q: 1, fmix: 0.8, vow: ['u', 'a'], drive: 2.8, lfo: null },   // the talk: its length is one "wow"
  R: { sq: 1.2, sqR: 1, saw: 0.3, det: 4, cut: [150, 1900], q: 3.2, fmix: 0.3, vow: ['e', 'a'], drive: 4.2, rate: 7.5 },
  S: { saw: 1, fm: 0.6, fmR: 2, idx: [1, 3.5], det: 18, cut: [1400, 5200], q: 3.5, fmix: 0.5, vow: ['e', 'i'], drive: 4, rate: 12, hp: 380, bend: t => 0.6 * Math.min(1, t / 0.05) },
};
const bassOpts = (kind, p, len) => {
  const B = Object.assign({}, BASS_SOUNDS[kind], { p, len });
  const r = WOBR[kind] || B.rate;
  if (r) B.lfo = t => 0.5 - 0.5 * Math.cos(2 * Math.PI * r * t);   // from closed, a full opening each 1/rate
  if (kind === 'T') B.lfo = t => Math.sin(Math.PI * Math.min(1, t / len));
  if (kind === 'S') B.p = p + 24;   // the screech two octaves above the bass note
  return B;
};
// a vocal "ah" / "oh" for the SFC (a buzz through the vowel's formants, a slight vibrato late), at its root note
function voxSample(name, vow, root, len) {
  const n = Math.round(GS * len), x = new Float32Array(n), F = [SVF(), SVF(), SVF()], Lp = SVF(), f0 = hz(root); let ph = 0;
  const V0 = VOW[vow[0]], V1 = VOW[vow[1] || vow[0]];
  for (let i = 0; i < n; i++) {
    const t = i / GS, f = f0 * Math.pow(2, (t > 0.18 ? 0.12 * Math.sin(2 * Math.PI * 5.5 * (t - 0.18)) * Math.min(1, (t - 0.18) / 0.15) : 0) / 12), dt = f / GS;
    const src = Lp.run(sawAt(ph, dt), 3200, 0.7); ph += dt; if (ph >= 1) ph -= 1;
    const V = mixV(V0, V1, ease(Math.min(1, t / (len * 0.6)))); let y = 0; for (let k = 0; k < 3; k++) { F[k].run(src, V[k], 7 + 3 * k); y += F[k].bp * VG[k]; }
    x[i] = y * Math.min(1, t / 0.012) * Math.min(1, (len - t) / 0.05);
  }
  return pcmOut(name, CS.pcmDecim(x, DEC, -1), OUT, root);   // 15.6 kHz: two octaves and more above the root on the S-DSP
}
function faultLine() {
  const sr = 15625;
  // ---- the kit (PCM8) ----
  const pcm = [], P8 = {};
  const put = (key, e, g) => { if (g != null) e.g = g; P8[key] = pcm.length; pcm.push(e); };
  put('KICK', kick(sr, { name: 'Dub kick', len: 0.42, f0: 45, f1: 260, tp: 0.02, dk: 0.16, click: 0.9, drive: 2.4, seed: 7 }));
  { // the snare: a body, its noise and a clap together
    const a = CS.pcmFloat(snare(sr, { name: 's', len: 0.46, tone: 190, tdk: 0.05, dk: 0.14, lp: 0.5, seed: 29 })), b = CS.pcmFloat(clap(sr, { name: 'c', len: 0.46, f: 1400, dk: 0.12, seed: 53 }));
    const y = new Float32Array(a.length); for (let i = 0; i < y.length; i++) y[i] = Math.tanh(1.4 * (0.75 * a[i] + 0.6 * (b[i] || 0)));
    put('SNARE', pcmOut('Dub snare', y, sr));
  }
  put('HAT', hat(sr, { name: 'Hat', len: 0.05, dk: 0.01, seed: 31 }), 0.5); put('OHAT', hat(sr, { name: 'Open hat', len: 0.3, dk: 0.075, seed: 37 }), 0.55);
  put('CRASH', crash(sr, { name: 'Crash', len: 2, dk: 0.62, seed: 41 }), 0.6); put('ROLL', snare(sr, { name: 'Roll snare', len: 0.14, tone: 230, tdk: 0.025, dk: 0.05, seed: 43 }), 0.8);
  put('IMPACT', boom(sr, { name: 'Impact', len: 1.8, f0: 36, dk: 0.7, seed: 47 })); put('RISE', riser(sr, { name: 'Noise riser', len: 4 * 16 * 0.1, top: 7500, seed: 59 }), 0.7);
  put('REV', reversed(pcm[P8.CRASH]), 0.6); put('RIM', snare(sr, { name: 'Rim', len: 0.07, tone: 420, tdk: 0.012, dk: 0.015, seed: 61 }), 0.55);
  // ---- the SFC's own: the vocal chops ----
  const VOXA = pcm.length; pcm.push(voxSample('Vox ah', ['a', 'a'], 57, 0.5)); const VOXO = pcm.length; pcm.push(voxSample('Vox oh-ee', ['o', 'i'], 57, 0.45));
  const { I, K } = eset([
    ['PCM', { name: 'PCM8 kit', layers: [Ly({ vol: M([0]) })] }],
    ['SUB', pre('fm4', 'FM Sub', 'Sub')], ['FGROWL', pre('fm4', 'FM Growl', 'FM growl')], ['FYOI', pre('fm4', 'FM Yoi Bass', 'FM yoi')],
    ['PAD', pre('fm4', 'Warm pad', 'Pad')], ['STAB', pre('fm4', 'FM Supersaw Stab', 'Stab')], ['LEAD', pre('fm4', 'FM Big Room Lead', 'Lead')],
    ['SCREECH', pre('fm4', 'FM Screech Lead', 'Screech')], ['RISER', pre('fm4', 'FM Riser', 'FM riser')], ['FPLUCK', pre('fm4', 'FM EDM Pluck', 'FM pluck')], ['LASERF', pre('fm4', 'FM Laser', 'FM laser')],
    ['STR', pre('brr', 'Strings', 'Strings')], ['CHOIR', pre('brr', 'Choir', 'Choir')], ['PLUCK', pre('brr', 'SFC EDM Pluck', 'Pluck')],
    ['PLUCKE', pre('brr', 'SFC EDM Pluck', 'Pluck echo', L => { for (const l of L) l.vol = M([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]); })], ['EP', pre('brr', 'E.Piano', 'Keys')], ['SWEEP', pre('brr', 'Noise sweep', 'Noise sweep')],
    ['VOX', { kind: 'brr', name: 'Vox ah', layers: [Ly({ spc: Object.assign({}, CS.SPC_DEF, { smp: VOXA, a: 15, d: 7, sl: 6, sr: 0, rel: 12, echo: 1 }), vol: M([15]) })] }],
    ['VOX2', { kind: 'brr', name: 'Vox oh-ee', layers: [Ly({ spc: Object.assign({}, CS.SPC_DEF, { smp: VOXO, a: 15, d: 7, sl: 6, sr: 0, rel: 12, echo: 1 }), vol: M([15]) })] }],
    ['SW8', pre('sid', 'SID Wobble 1/8', 'SID wobble 1/8')], ['SW16', pre('sid', 'SID Wobble 1/16', 'SID wobble 1/16')], ['SWT', pre('sid', 'SID Wobble 1/8T', 'SID wobble 1/8T')],
    ['REESE', pre('sid', 'SID Reese', 'Reese')], ['SARP', pre('sid', 'SID EDM Pluck', 'SID arp', L => { L[0].sid.flt = 0; L[0].sid.w = 4; L[0].sid.pw = 900; L[0].sid.pwd = 600; L[0].sid.pws = 36; })],
    ['LASER', pre('sid', 'Laser', 'Laser')], ['ZAP', pre('sid', 'Zap', 'Zap')],
    ['SIREN', { kind: 'sid', name: 'Siren', layers: [Ly({ sid: Object.assign({}, CS.SID_DEF, { w: 2, a: 2, d: 9, s: 12, r: 5 }), vol: M([15]), pit: M([...Array(12).fill(5), ...Array(12).fill(-5)], 0) })] }],
    ['SRISE', pre('sid', 'SID Riser', 'SID riser', L => { L[0].sid.flt = 0; })],
  ]);
  const S = Song({ name: 'faultline', title: 'Fault Line', t16: 6 });
  const INTRO = 'Em | C | G | D', DROP = 'Em | Em | C | D', BRK = 'Cmaj7 | D | Bm7 | Em';
  S.chords([INTRO, INTRO, INTRO, INTRO, DROP, DROP, DROP, DROP, BRK, BRK, DROP, DROP, DROP, DROP, DROP, DROP, INTRO].join(' | '));
  const BARS = 68, sec = b => (b < 8 ? 0 : b < 16 ? 1 : b < 32 ? 2 : b < 40 ? 3 : b < 44 ? 4 : b < 60 ? 5 : 6);
  const drop = b => sec(b) === 2 || sec(b) === 5;
  // ================= the drops' bass: [16th, length, note, sound]; sounds W8 W16 WT W4 Y G T R S (the PCM) · s8 s16 sT (the SID) =================
  const E2 = 40, G2 = 43, A2 = 45, B1 = 35, C2 = 36, D2 = 38, Fs2 = 42, E3 = 52, B2 = 47, D3 = 50;
  const R1 = [
    [[0, 3, E2, 'W8'], [3, 1, E2, 'G'], [4, 2, G2, 'Y'], [6, 2, E2, 'G'], [8, 4, E2, 'W16'], [12, 2, D2, 'T'], [14, 2, E2, 'G']],
    [[0, 4, E2, 'WT'], [4, 1, E2, 'G'], [5, 1, E2, 'G'], [6, 2, B1, 'Y'], [8, 3, E2, 'W8'], [11, 1, G2, 'G'], [12, 4, E2, 'S']],
    [[0, 6, C2, 'W8'], [6, 2, E3 - 4, 'Y'], [8, 4, C2, 'W16'], [12, 2, E2, 'G'], [14, 2, D2, 'G']],
    [[0, 4, D2, 'WT'], [4, 4, D2, 'W4'], [8, 2, D2, 'Y'], [10, 2, Fs2, 'G'], [12, 4, D2, 'T']],
  ];
  const R1F = [[0, 4, D2, 'WT'], [4, 2, D2, 'Y'], [6, 2, Fs2, 'G'], [8, 2, A2, 'Y'], [10, 2, D2, 'G'], [12, 1, D2, 'G'], [13, 1, E2, 'G'], [14, 1, Fs2, 'G'], [15, 1, G2, 'G']];
  // the second half of the first drop: the SID's filter takes the wobbles of every other bar
  const sidd = row => row.map(([k, l, p, w]) => [k, l, p, { W8: 's8', W16: 's16', WT: 'sT', W4: 's8' }[w] || w]);
  // the second drop: riddim (the square in triplets, short and repeated), then double time, then all of it
  const RID = [
    [[0, 2, E2, 'R'], [2, 1, E2, 'R'], [3, 1, E2, 'R'], [4, 2, G2, 'Y'], [6, 2, E2, 'R'], [8, 2, E2, 'R'], [10, 1, E2, 'R'], [11, 1, E2, 'R'], [12, 4, E3 - 12 + 3, 'T']],
    [[0, 2, E2, 'R'], [2, 1, E2, 'R'], [3, 1, E2, 'R'], [4, 2, B1, 'Y'], [6, 2, E2, 'R'], [8, 3, E2, 'R'], [11, 1, D2, 'G'], [12, 4, E2, 'S']],
    [[0, 2, C2, 'R'], [2, 1, C2, 'R'], [3, 1, C2, 'R'], [4, 2, E2, 'Y'], [6, 2, C2, 'R'], [8, 2, C2, 'R'], [10, 1, C2, 'R'], [11, 1, C2, 'R'], [12, 4, C2, 'T']],
    [[0, 2, D2, 'R'], [2, 1, D2, 'R'], [3, 1, D2, 'R'], [4, 2, Fs2, 'Y'], [6, 2, D2, 'R'], [8, 2, A2, 'Y'], [10, 2, D2, 'R'], [12, 1, D2, 'G'], [13, 1, E2, 'G'], [14, 1, Fs2, 'G'], [15, 1, G2, 'G']],
  ];
  const DBL = [   // double time: the growl in 16ths over a two-step
    [[0, 2, E2, 'G'], [2, 1, E2, 'G'], [3, 1, G2, 'G'], [4, 2, E2, 'Y'], [6, 2, E2, 'W16'], [8, 1, E2, 'G'], [9, 1, E2, 'G'], [10, 2, D2, 'G'], [12, 2, E2, 'Y'], [14, 2, B1, 'G']],
    [[0, 2, E2, 'G'], [2, 1, E2, 'G'], [3, 1, G2, 'G'], [4, 2, E2, 'Y'], [6, 2, E2, 'W16'], [8, 1, E2, 'G'], [9, 1, E2, 'G'], [10, 2, G2, 'Y'], [12, 4, E2, 'S']],
    [[0, 2, C2, 'G'], [2, 1, C2, 'G'], [3, 1, E2, 'G'], [4, 2, C2, 'Y'], [6, 2, C2, 'W16'], [8, 1, C2, 'G'], [9, 1, C2, 'G'], [10, 2, D2, 'G'], [12, 2, E2, 'Y'], [14, 2, C2, 'G']],
    [[0, 2, D2, 'G'], [2, 1, D2, 'G'], [3, 1, Fs2, 'G'], [4, 2, D2, 'Y'], [6, 2, A2, 'Y'], [8, 1, D2, 'G'], [9, 1, D2, 'G'], [10, 1, E2, 'G'], [11, 1, Fs2, 'G'], [12, 4, D2, 'S']],
  ];
  const rowOf = b => {
    const k = b % 4, last = b % 8 === 7;
    if (sec(b) === 2) { const r = last ? R1F : R1[k]; return b >= 24 && k % 2 === 1 ? sidd(r) : r; }
    if (b < 52) return RID[k];
    if (b < 56) return DBL[k];
    const r = last ? R1F : R1[k]; return k % 2 === 1 ? sidd(r) : r;
  };
  // the PCM sounds: one sample a sound and a note, as long as its longest hit (a hit stops where its note ends)
  const need = {}, hits = [];
  for (let b = 16; b < 60; b++) if (drop(b)) for (const [k, l, p, w] of rowOf(b)) { hits.push([b, k, l, p, w]); if (/^[A-Z]/.test(w)) { const key = w + ':' + p; need[key] = Math.max(need[key] || 0, l); } }
  const pick = { [15 * 16 + 12]: [E2, 'Y', 4], [43 * 16 + 12]: [E2, 'Y', 4] };
  for (const at in pick) { const [p, w, l] = pick[at], key = w + ':' + p; need[key] = Math.max(need[key] || 0, l); }
  const BS = {};
  for (const key of Object.keys(need).sort()) {
    const [w, p] = key.split(':'), len = need[key] * 0.1 + 0.02, nm = { W8: 'Wobble 1/8', W16: 'Wobble 1/16', WT: 'Wobble 1/8T', W4: 'Wobble 1/4', Y: 'Yoi', G: 'Growl', T: 'Talk', R: 'Riddim', S: 'Screech' }[w];
    BS[key] = pcm.length; pcm.push(Object.assign(bassSound(nm + ' ' + CS.noteName(+p), bassOpts(w, +p, len)), { g: w === 'S' ? 0.7 : 1 }));
  }
  // the bass written: the PCM on XP4 / XP5 by turns (a tail rings under the next hit's start), the SID on C1, the OPM's
  // growl doubling the PCM's growls and yois (X6, an octave up, quieter: the chip's edge on the sample)
  let turn = 0;
  const bassHit = (b, k, l, p, w) => {
    const at = b * 16 + k;
    if (/^s/.test(w)) { note(S, 'C1', at, p + 12, 120, { s8: K.SW8, s16: K.SW16, sT: K.SWT }[w], l); return; }
    note(S, turn ? 'XP5' : 'XP4', at, BS[w + ':' + p], w === 'S' ? 112 : 122, K.PCM, l); turn ^= 1;
    if (w === 'G' && l <= 2) note(S, 'X6', at, p + 12, 92, K.FGROWL, l);
    if (w === 'Y') note(S, 'X6', at, p + 12, 96, K.FYOI, l);
    if (w === 'S') note(S, 'X4', at, p + 24, 98, K.SCREECH, l, (b % 4 === 1) ? -60 : 60);
  };
  for (const h of hits) bassHit(...h);
  for (const at in pick) { const [p, w, l] = pick[at]; note(S, 'XP4', +at, BS[w + ':' + p], 124, K.PCM, l); note(S, 'X6', +at, p + 12, 100, K.FYOI, l); }
  // the sub (X5): the bar's root, held under the bass, again after the kick's second hit; double time: on the kicks
  for (let b = 16; b < 60; b++) {
    if (!drop(b)) continue; const r = rootOf(S, b, false, 28);
    if (b >= 52 && b < 56) { note(S, 'X5', b * 16, r, 118, K.SUB, 6); note(S, 'X5', b * 16 + 10, r, 112, K.SUB, 6); continue; }
    note(S, 'X5', b * 16, r, 120, K.SUB, 8); note(S, 'X5', b * 16 + 10, r, 110, K.SUB, 6);
  }
  // ================= the intro: strings, choir, the pluck motif and its echo, the SID's arpeggio =================
  for (let b = 0; b < 16; b++) { const vc = voicing(S, b, false, 52); note(S, 'D1', b * 16, vc[0], b < 8 ? 88 : 96, K.STR, 16, -40); note(S, 'D2', b * 16, vc[2] + 12, b < 4 ? 70 : 82, K.CHOIR, 16, 40); }
  const motif = (a, b, v) => pat(S, 'D3', a, b, { tones: (bb, h) => tones(S.chordAt(bb, h), 64, 4), ord: [0, 2, 1, 3, 2, 1, 3, 0], oct: [0, 0, 12, 0, 0, 0], mask: 'x.xx.x.xx.x.x.x.', vel: [v, v - 12, v - 6], i: K.PLUCK, l: [1] });
  motif(2, 16, 100); motif(32, 40, 92); motif(60, 68, 96);
  S.echo('D3', 'D4', 0, 68, 3, { vs: 0.7, i: K.PLUCKE, pan: 70, spill: 3 }); for (const e of S.raw.D3) e.pan = -50;
  pat(S, 'C1', 4, 16, { tones: (b, h) => tones(S.chordAt(b, h), 52, 4), ord: [0, 1, 2, 3, 2, 1], mask: 'x.x.xx.x', vel: [88, 74, 80], i: K.SARP, l: [1], fade: (b) => 0.7 + 0.3 * Math.min(1, (b - 4) / 8) });
  // vocal chops (D5) and their answer on the other side (D6)
  const chop = (b, grid, i, base) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) if ('xhH'.includes(g[k])) note(S, 'D5', b * 16 + k, base + (g[k] === 'h' ? 7 : g[k] === 'H' ? 12 : 0), g[k] === 'x' ? 96 : 108, i, g[k + 1] === '-' ? 3 : 1, -30); };
  for (const b of [5, 7, 13]) chop(b, '..........x.x.h.', K.VOX, rootOf(S, b, false, 64));
  chop(15, 'x.x.xxhh HHHH....', K.VOX2, 64);
  for (const b of [35, 39]) chop(b, 'x-..h-..H-......', K.VOX, rootOf(S, b, false, 64));
  for (const b of [23, 31, 51, 59]) chop(b, '............x.hH', K.VOX2, rootOf(S, b, false, 64));
  S.echo('D5', 'D6', 0, 68, 3, { vs: 0.62, pan: 70, spill: 3 });
  // ================= the drops' tops: the choir held high (D2), stabs on the OPM (X1-X3) at the phrases' heads, lasers =================
  for (let b = 16; b < 60; b++) {
    if (!drop(b)) continue;
    if (b % 4 === 0) { const vc = voicing(S, b, false, 64); note(S, 'D2', b * 16, vc[2] + 12, 74, K.CHOIR, 32, 40); ['X1', 'X2', 'X3'].forEach((id, j) => note(S, id, b * 16, vc[j], 100, K.STAB, 2, [-70, 0, 70][j])); }
    if (b % 4 === 3) note(S, 'C2', b * 16 + 12, 86, 112, K.LASER, 2, 60);
    if (b % 2 === 1 && b % 4 !== 3) note(S, 'C2', b * 16 + 14, 91, 100, K.ZAP, 2, -60);
    if (sec(b) === 5 && b % 8 === 7) note(S, 'C3', b * 16, 79, 100, K.SIREN, 12, 40);
  }
  // ================= the breakdown: the lead (X4) and its echo on the SFC's keys, pads, the reese, the SID arp =================
  const BT = ['e5/6 g5/2 b5/4 a5/2 g5/2', 'f#5/6 a5/2 d6/4 c6/2 a5/2', 'b5/6 a5/2 f#5/4 d5/2 f#5/2', 'g5/8 e5/4 b4/2 d5/2',
    'e5/6 g5/2 b5/4 a5/2 g5/2', 'f#5/6 a5/2 d6/4 e6/2 f#6/2', 'g6/6 f#6/2 d6/4 b5/2 a5/2', 'b5/8 . /2 e5/2 f#5/2 g5/2'];
  S.bars('X4', 32, BT, { i: K.LEAD, v: 100, acc: 112, tr: -12, pan: -20 });
  S.echo('X4', 'D8', 32, 40, 3, { vs: 0.62, i: K.EP, tr: 12, pan: 60, spill: 3 });
  for (let b = 32; b < 40; b++) {
    const vc = voicing(S, b, false, 55); ['X1', 'X2', 'X3'].forEach((id, j) => note(S, id, b * 16, vc[j], 78, K.PAD, 16, [-60, 0, 60][j]));
    note(S, 'D1', b * 16, voicing(S, b, false, 60)[2], 84, K.STR, 16, -40); note(S, 'C1', b * 16, rootOf(S, b, false, 40), 70, K.REESE, 16);
    note(S, 'X5', b * 16, rootOf(S, b, false, 28), 80, K.SUB, 16);
  }
  pat(S, 'X8', 32, 40, { tones: (b, h) => tones(S.chordAt(b, h), 67, 5), ord: [0, 2, 4, 1, 3], mask: 'x..x..x.x..x..x.', vel: [92, 80, 86], i: K.FPLUCK, l: [2] });
  pat(S, 'X8', 8, 16, { tones: (b, h) => tones(S.chordAt(b, h), 64, 4), ord: [0, 2, 1, 3], mask: 'x..x..x.', vel: [80, 70], i: K.FPLUCK, l: [2] });
  for (let b = 4; b < 8; b++) { const vc = voicing(S, b, false, 55); ['X1', 'X2', 'X3'].forEach((id, j) => note(S, id, b * 16, vc[j], 76, K.PAD, 16, [-60, 0, 60][j])); }
  // ================= the builds: risers (X7 FM, XP6 noise, D7 the S-DSP's noise, C3 the SID's), the roll, the lifts =================
  for (const [a, n] of [[8, 8], [40, 4]]) {
    const end = a + n;
    note(S, 'X7', (end - 4) * 16, 52, 104, K.RISER, 64); note(S, 'XP6', (end - 4) * 16, P8.RISE, 118, K.PCM, 64);
    note(S, 'D7', (end - 2) * 16, 60, 100, K.SWEEP, 32); note(S, 'C3', (end - 2) * 16, 60, 104, K.SRISE, 30);
    for (let b = end - 4; b < end; b++) {
      const kind = b - (end - 4);
      if (kind < 3) S.drums('XP7', b, ['S...S...S...S...', 'S.S.S.S.S.S.S.S.', 'SSSSSSSSSSSSSSSS'][kind], { S: [K.PCM, P8.ROLL, 96 + kind * 8] });
      else for (let k = 0; k < 12; k += 0.5) note(S, 'XP7', b * 16 + k, P8.ROLL, 96 + k * 2.5, K.PCM, 0.5);
    }
  }
  // ================= the drums =================
  const A = { K: [K.PCM, P8.KICK, 124], k: [K.PCM, P8.KICK, 104], S: [K.PCM, P8.SNARE, 124], s: [K.PCM, P8.SNARE, 90], h: [K.PCM, P8.HAT, 76], H: [K.PCM, P8.HAT, 104], o: [K.PCM, P8.OHAT, 104], r: [K.PCM, P8.RIM, 96] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b), f = b % 8 === 7;
    if (s === 0) { if (b >= 4) S.drums('XP3', b, '..h...h...h...h.', A); if (b >= 6) S.drums('XP7', b, '......r.......r.', A); continue; }
    if (s === 1 || s === 4) {
      const into = b - (s === 1 ? 8 : 40);
      if ((s === 1 && into < 6) || (s === 4 && into < 2)) { S.drums('XP1', b, 'K.........K.....', A); S.drums('XP2', b, '........S.......', A); S.drums('XP3', b, 'h.h.H.h.h.h.H.hh', A); }
      continue;
    }
    if (s === 3) { S.drums('XP3', b, '..h...h...h...h.', A); if (b >= 36) { S.drums('XP1', b, 'K...............', A); S.drums('XP2', b, '........s.......', A); } continue; }
    if (s === 6) { if (b < 64) S.drums('XP3', b, '..h...h...h...h.', A); continue; }
    if (b >= 52 && b < 56) {   // double time
      S.drums('XP1', b, 'K.........K.....', A); S.drums('XP2', b, '....S.......S..s', A); S.drums('XP3', b, 'hhHhhhHhhhHhhhHh', A); continue;
    }
    S.drums('XP1', b, f ? 'K.........K.K.K.' : b % 2 ? 'K.........K..K..' : 'K.........K.....', A);
    S.drums('XP2', b, f ? '........S.....SS' : '........S.......', A);
    S.drums('XP3', b, s === 5 && b >= 56 ? 'hhHhhhHhhhHhhhHh' : 'h.H.h.Hhh.H.h.Hh', A);
    S.drums('XP7', b, '......o.......o.', A);
  }
  for (const b of [16, 24, 44, 52, 56]) note(S, 'XP8', b * 16, P8.CRASH, 116, K.PCM, 16);
  note(S, 'XP8', 32 * 16, P8.CRASH, 100, K.PCM, 16); note(S, 'XP8', 60 * 16, P8.CRASH, 108, K.PCM, 16);
  for (const b of [16, 44]) note(S, 'XP6', b * 16, P8.IMPACT, 124, K.PCM, 16);
  const revL = 20;
  note(S, 'XP6', 32 * 16 - revL, P8.REV, 110, K.PCM, revL); note(S, 'XP6', 60 * 16 - revL, P8.REV, 104, K.PCM, revL);
  // the outro: the strings and the choir once more, the laser falling away
  for (let b = 60; b < 68; b++) { const vc = voicing(S, b, false, 52); note(S, 'D1', b * 16, vc[0], 90 - (b - 60) * 3, K.STR, 16, -40); note(S, 'D2', b * 16, vc[2] + 12, 80 - (b - 60) * 3, K.CHOIR, 16, 40); }
  note(S, 'X7', 60 * 16, 76, 96, K.LASERF, 8);
  // the build's silence: the last 16th before each drop (the pickup's yoi speaks there)
  for (const id in S.raw) S.raw[id] = S.raw[id].filter(e => !((e.s >= 16 * 16 - 2 && e.s < 16 * 16) || (e.s >= 44 * 16 - 2 && e.s < 44 * 16)) || id === 'XP4' || id === 'X6');
  const song = S.done(BARS, 16, [[0, 'Intro', 4], [8, 'Build', 6], [16, 'Drop', 1], [32, 'Breakdown', 3], [40, 'Build 2', 6], [44, 'Riddim', 1], [52, 'Double time', 1], [56, 'Drop 2', 1], [60, 'Outro', 4]], { X1: -70, X3: 70 });
  song.tracks.X6.mix = 62;   // (the OPM's growl under the PCM's: its edge, not a second bass)
  song.dspEcho = { on: 1, edl: 12, efb: 62, evl: 36, evr: 42, fir: CS.FIR_PRESETS.crisp ? CS.FIR_PRESETS.crisp.slice() : CS.FIR_PRESETS.soft.slice() };
  const P = project('Fault Line', I, song, [{ hw: 'x68k', copy: 1, chips: { YM2151: true, PCM8: true } }, { hw: 'sfc', copy: 1, chips: { 'S-DSP': true } }, { hw: 'c64', copy: 1, chips: { SID: '8580' } }], pcm, 100);
  for (const I2 of P.insts) if (I2.kind === 'brr' && I2.layers.some(l => l.spc && l.spc.smpKit)) I2.layers = CS.spcLayers(P, I2.layers, false, 'brr');
  for (const e of P.pcm) if (['sfc_plk', 'sfc_ep'].includes(e.kit)) Object.assign(e, { sr: e.sr / 2, dec: 2, loop: e.loop >= 0 ? e.loop / 2 : -1 });
  return P;
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'afterglow', title: 'Afterglow', genre: 'edm', key: 'Fm', chip: 'X68K + SFC', make: afterglow },
  { id: 'faultline', title: 'Fault Line', genre: 'dubstep', key: 'Em', chip: 'X68K + SFC + C64', make: faultLine },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
