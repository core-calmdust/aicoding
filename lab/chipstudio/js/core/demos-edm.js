/* BIT8YTE — two demos for the stack in the genres of the preset library's new sounds (12-16 こあ: "make EDM and dubstep
   songs on the Multi, and grow the presets from them"): each song is played on the genre's presets
   (js/core/presets-genre.js; taken by name, tuned here where the song asks), its own drum samples drawn here.
     X68K + SFC  AFTERGLOW      EDM (progressive / big room), F minor, ≈ 129 BPM (7 frames a 16th): an SFC pluck
                                arpeggio in the echo, a build (a snare roll from quarters to 32nds, a noise riser, the
                                FM riser, the stabs' brightness opening note by note), drops of eight detuned FM saws in
                                four voices (tresillo stabs), a big-room lead with its scoop doubled by the SFC's saw an
                                octave up, the offbeat bass, a pad and the strings pumping on the kick (the sidechain in
                                their volume macros), the PCM8's kick, clap and hats; a breakdown on strings and keys.
     AES + C64   GRAVITY WELL   dubstep (half-time), G minor, 150 BPM (6 frames a 16th): a dark intro (an FM pad, SSG
                                plucks and their echo, a SID arpeggio), a build, then drops where the SID's filter wobbles
                                (its cutoff's LFO: the wobble's rate picked note by note — 1/8, 1/16, triplets, 1/4)
                                answered by the YM2610's yoi and growl (its brightness), a sine sub under both, the SID's
                                lasers and sirens, the ADPCM-A's kick and the snare on the third beat; a breakdown on a
                                reese and a screech lead; the second drop riddim-like, its growl in 16ths.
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
  return P;
}

/* =====================================================================================================================
   2. GRAVITY WELL — AES + C64. Dubstep, half-time, G minor (Gm Eb Cm D), 150 BPM (6 frames a 16th).
   The SID: C1 the wobble bass (the filter's LFO; in the breakdown the reese, in the intro an arpeggio) · C2 lasers, a
   siren, the screech's answers · C3 the yoi's echo on a pulse, the noise riser.
   The AES: Z1 the yoi and the growl (the FM's brightness) · Z2 the sine sub · Z3 the screech lead, the breakdown's theme ·
   Z4 the dark pad · ZS1 SSG plucks · ZS2 their echo · ZS3 the noise riser and the half-time hats' air · ZA1 kick · ZA2
   snare · ZA3 hats · ZA4 open hat · ZA5 crash · ZA6 the snare roll · ZB the impact, the reversed crash.
   ===================================================================================================================== */
function gravityWell() {
  const sr = 18500, KICK = 0, SNARE = 1, HAT = 2, OHAT = 3, CRASH = 4, ROLL = 5, IMPACT = 6, REV = 7, CLAP = 8;
  const pcm = [kick(sr, { name: 'Dub kick', len: 0.36, f0: 44, f1: 230, tp: 0.022, dk: 0.13, click: 0.9, drive: 2.2, seed: 7 }),
    snare(sr, { name: 'Dub snare', len: 0.5, tone: 180, tdk: 0.05, dk: 0.16, lp: 0.45, seed: 29 }), hat(sr, { name: 'Hat', len: 0.05, dk: 0.01, seed: 31 }),
    hat(sr, { name: 'Open hat', len: 0.28, dk: 0.07, seed: 37 }), crash(sr, { name: 'Crash', len: 1.8, dk: 0.55, seed: 41 }),
    snare(sr, { name: 'Roll snare', len: 0.14, tone: 230, tdk: 0.025, dk: 0.05, seed: 43 }), boom(sr, { name: 'Impact', len: 1.6, f0: 38, dk: 0.6, seed: 47 })];
  pcm.push(reversed(pcm[CRASH])); pcm.push(clap(sr, { name: 'Clap', len: 0.28, f: 1300, dk: 0.08, seed: 53 }));
  pcm[HAT].g = 0.5; pcm[OHAT].g = 0.55; pcm[CRASH].g = 0.6; pcm[REV].g = 0.6; pcm[ROLL].g = 0.8; pcm[CLAP].g = 0.85;
  const wob = { '1/8': 'SID Wobble 1/8', '1/16': 'SID Wobble 1/16', '1/4': 'SID Wobble 1/4', '1/8T': 'SID Wobble 1/8T' };
  const { I, K } = eset([
    ['W8', pre('sid', wob['1/8'], 'Wobble 1/8')], ['W16', pre('sid', wob['1/16'], 'Wobble 1/16')], ['W4', pre('sid', wob['1/4'], 'Wobble 1/4')], ['W8T', pre('sid', wob['1/8T'], 'Wobble 1/8T')],
    ['REESE', pre('sid', 'SID Reese', 'Reese')], ['SARP', pre('sid', 'SID EDM Pluck', 'SID pluck', L => { L[0].sid.flt = 0; L[0].sid.w = 4; L[0].sid.pw = 1000; L[0].sid.pwd = 500; L[0].sid.pws = 40; })],
    ['SGROWL', pre('sid', 'SID Growl', 'SID growl')],
    ['ZAP', { kind: 'sid', name: 'Laser', layers: [Ly({ sid: Object.assign({}, CS.SID_DEF, { w: 4, a: 0, d: 6, s: 0, r: 2, pw: 600 }), vol: M([15]), pit: M([0, -40, -36, -32, -28, -24, -20, -16]) })] }],
    ['SIREN', { kind: 'sid', name: 'Siren', layers: [Ly({ sid: Object.assign({}, CS.SID_DEF, { w: 2, a: 2, d: 9, s: 12, r: 5 }), vol: M([15]), pit: M([...Array(12).fill(5), ...Array(12).fill(-5)], 0) })] }],
    ['SNOISE', pre('sid', 'SID Riser', 'Noise riser', L => { L[0].sid.flt = 0; })],
    ['YOI', pre('fm4', 'FM Yoi Bass', 'Yoi')], ['GROWL', pre('fm4', 'FM Growl', 'Growl')], ['FWOB', pre('fm4', 'FM Wobble 1/16', 'FM wobble')],
    ['SUB', pre('fm4', 'FM Sub', 'Sub')], ['SCREECH', pre('fm4', 'FM Screech Lead', 'Screech')], ['PAD', pre('fm4', 'Warm pad', 'Dark pad')],
    ['FLEAD', pre('fm4', 'FM Supersaw Lead', 'Saw lead')],
    ['SSG', pre('ay', 'SSG EDM Pluck', 'SSG pluck')], ['SSGE', pre('ay', 'SSG EDM Pluck', 'SSG echo', L => { L[0].vol = M([9, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 0]); })],
    ['SNR', pre('ay', 'SSG Noise Riser', 'SSG riser')],
    ['PCM', { name: 'ADPCM kit', layers: [Ly({ vol: M([0]) })] }],
  ]);
  const S = Song({ name: 'gravity', title: 'Gravity Well', t16: 6 });
  const LOOP = 'Gm | Eb | Cm | D', BRK = 'Ebmaj7 | Cm7 | Gm | D7';
  S.chords(`${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${BRK} | ${BRK} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP} | ${LOOP}`);
  const BARS = 60, sec = b => (b < 8 ? 0 : b < 16 ? 1 : b < 32 ? 2 : b < 40 ? 3 : b < 44 ? 4 : b < 60 ? 5 : 6);
  const drop = b => sec(b) === 2 || sec(b) === 5;
  // ---- the intro: the dark pad (Z4), SSG plucks (ZS1) and their echo (ZS2), a SID arpeggio (C1) ----
  for (let b = 0; b < 16; b++) note(S, 'Z4', b * 16, voicing(S, b, false, 55)[1], b < 8 ? 92 : 100, K.PAD, 16);
  for (let b = 32; b < 44; b++) note(S, 'Z4', b * 16, voicing(S, b, false, 55)[1], 96, K.PAD, 16);
  const PL = ['d6/3 bb5/3 g5/2 d6/3 bb5/3 a5/2', 'g5/3 bb5/3 eb6/2 d6/3 bb5/3 g5/2', 'c6/3 eb6/3 g6/2 f6/3 eb6/3 c6/2', 'd6/3 f#5/3 a5/2 c6/4 a5/2 f#5/2'];
  for (const a of [0, 4, 8, 12]) S.bars('ZS1', a, PL, { i: K.SSG, v: a < 4 ? 86 : 98, acc: 108 });
  S.echo('ZS1', 'ZS2', 0, 16, 3, { vs: 0.8, i: K.SSGE, pan: 100, spill: 3 });
  for (const e of S.raw.ZS1) e.pan = -60;
  pat(S, 'C1', 4, 14, { tones: (b, h) => tones(S.chordAt(b, h), 55, 4), ord: [0, 1, 2, 3, 2, 1], mask: 'x.xx.x.x', vel: [92, 80, 86], i: K.SARP, l: [1] });
  // ---- the builds: the snare roll (ZA6), the riser (ZS3 noise and the SID's, C3), the yoi's pickup ----
  const roll = (b, kind) => { if (kind < 3) { S.drums('ZA6', b, ['S...S...S...S...', 'S.S.S.S.S.S.S.S.', 'SSSSSSSSSSSSSSSS'][kind], { S: [K.PCM, ROLL, 96 + kind * 8] }); return; } for (let k = 0; k < 12; k += 0.5) note(S, 'ZA6', b * 16 + k, ROLL, 96 + k * 2.5, K.PCM, 0.5); };
  [12, 13, 14, 15].forEach((b, k) => roll(b, k)); [40, 41, 42, 43].forEach((b, k) => roll(b, k));
  note(S, 'C3', 12 * 16, 55, 110, K.SNOISE, 60); note(S, 'C3', 40 * 16, 55, 110, K.SNOISE, 60);
  note(S, 'ZS3', 14 * 16, 60, 120, K.SNR, 30); note(S, 'ZS3', 42 * 16, 60, 120, K.SNR, 30);
  note(S, 'Z1', 15 * 16 + 12, 43, 122, K.YOI, 3); note(S, 'Z1', 43 * 16 + 12, 43, 122, K.YOI, 3);
  // ---- the drop's bass: a phrase of two bars, the wobble (C1) at a rate a note, the FM's yoi / growl (Z1) between ----
  // [step, length (16ths), pitch, who: W8 W16 W4 W8T (the SID) · Y G F (the FM: yoi, growl, wobble)]
  const A1 = 33, G1 = 31, Bb1 = 34, C2 = 36, D2 = 38, Eb2 = 39, F2 = 41, G2 = 43;
  const BASS1 = [
    [[0, 6, G1, 'W8'], [6, 2, G2, 'Y'], [8, 4, G1, 'W16'], [12, 2, Bb1, 'G'], [14, 2, C2, 'G']],
    [[0, 4, Eb2, 'W8T'], [4, 4, Eb2 - 12, 'W8'], [8, 3, G2, 'Y'], [11, 1, F2, 'G'], [12, 4, Eb2 - 12, 'W4']],
    [[0, 6, C2, 'W8'], [6, 2, C2 + 12, 'Y'], [8, 4, C2, 'W16'], [12, 2, Eb2, 'G'], [14, 2, D2, 'G']],
    [[0, 4, D2, 'W8T'], [4, 4, D2 - 12, 'W16'], [8, 2, D2, 'Y'], [10, 2, F2 + 1, 'G'], [12, 4, D2 - 12, 'W8']],
  ];
  const BASS2 = [   // the second drop: riddim — the growl in 16ths, the wobble at the triplet
    [[0, 3, G1, 'W8T'], [3, 1, G1, 'G'], [4, 1, G1, 'G'], [5, 3, G1 + 12, 'Y'], [8, 2, G1, 'G'], [10, 2, G1, 'G'], [12, 4, Bb1, 'W16']],
    [[0, 4, Eb2 - 12, 'W8T'], [4, 1, Eb2, 'G'], [5, 1, Eb2, 'G'], [6, 2, F2, 'Y'], [8, 4, Eb2 - 12, 'W16'], [12, 1, G2, 'G'], [13, 1, F2, 'G'], [14, 2, Eb2, 'G']],
    [[0, 3, C2, 'W8T'], [3, 1, C2, 'G'], [4, 1, C2, 'G'], [5, 3, C2 + 12, 'Y'], [8, 2, C2, 'G'], [10, 2, C2, 'G'], [12, 4, Eb2, 'W16']],
    [[0, 4, D2 - 12, 'W8'], [4, 2, D2, 'F'], [6, 2, D2, 'F'], [8, 4, D2 - 12, 'W8T'], [12, 1, D2, 'G'], [13, 1, C2, 'G'], [14, 1, Bb1, 'G'], [15, 1, A1, 'G']],
  ];
  const WHO = { W8: ['C1', K.W8], W16: ['C1', K.W16], W4: ['C1', K.W4], W8T: ['C1', K.W8T], Y: ['Z1', K.YOI], G: ['Z1', K.GROWL], F: ['Z1', K.FWOB] };
  const bassBar = (b, row) => { for (const [k, l, p, w] of row) { const [id, i] = WHO[w]; note(S, id, b * 16 + k, p, id === 'C1' ? 120 : 118, i, l); if (id === 'Z1' && l >= 2) note(S, 'C3', b * 16 + k + 1, p + 12, 70, K.ZAP, 1); } };
  for (let b = 16; b < 32; b++) bassBar(b, BASS1[b % 4]);
  for (let b = 44; b < 60; b++) bassBar(b, (b < 52 ? BASS1 : BASS2)[b % 4]);
  // the sub (Z2): the root held under the bar, cut where the kick hits
  for (let b = 16; b < 60; b++) if (drop(b)) { const r = rootOf(S, b, false, 31); note(S, 'Z2', b * 16, r, 116, K.SUB, 8); note(S, 'Z2', b * 16 + 10, r, 104, K.SUB, 6); }
  // ---- C2: lasers on the off-beats of the snare bars, a siren over the second drop's turnarounds ----
  for (let b = 16; b < 60; b++) {
    if (!drop(b)) continue;
    if (b % 4 === 3) note(S, 'C2', b * 16 + 12, 86, 112, K.ZAP, 2, 60);
    if (b % 2 === 1 && b % 4 !== 3) note(S, 'C2', b * 16 + 14, 91, 104, K.ZAP, 2, -60);
    if (sec(b) === 5 && b % 8 === 7) note(S, 'C2', b * 16, 79, 104, K.SIREN, 12);
  }
  // ---- the screech (Z3): short calls in the drops; in the breakdown the theme on the saw lead ----
  const SC = ['. /8 d6/2 ^f6/2 g6/4', '. /8 eb6/2 ^g6/2 bb6/4', '. /8 c6/2 ^eb6/2 g6/4', '. /8 a5/2 ^c6/2 d6/4'];
  for (let b = 20; b < 32; b++) if (b % 2) S.bars('Z3', b, [SC[b % 4]], { i: K.SCREECH, v: 100, acc: 112, pan: b % 4 === 1 ? -100 : 100 });
  for (let b = 52; b < 60; b++) if (b % 2) S.bars('Z3', b, [SC[b % 4]], { i: K.SCREECH, v: 104, acc: 116, pan: b % 4 === 1 ? -100 : 100 });
  const BT = ['g5/6 bb5/2 d6/4 c6/2 bb5/2', 'eb6/6 d6/2 c6/4 bb5/2 g5/2', 'bb5/6 a5/2 g5/4 d5/2 g5/2', 'a5/8 ^d6/4 c6/2 a5/2'];
  S.bars('Z3', 32, BT.map((t, k) => t), { i: K.FLEAD, v: 100, acc: 112 }); S.bars('Z3', 36, BT.map((t, k) => (k === 3 ? 'a5/4 c6/4 f#6/4 a6/4' : t)), { i: K.FLEAD, v: 106, acc: 116 });
  S.echo('Z3', 'ZS2', 32, 40, 3, { vs: 0.6, i: K.SSGE, pan: 100, spill: 3 });
  // the breakdown's reese (C1, the only voice in the filter then)
  for (let b = 32; b < 40; b++) note(S, 'C1', b * 16, rootOf(S, b, false, 31) + 12, 110, K.REESE, 16);
  // ---- the drums: kick on the one (and the and of three), the snare on the third beat ----
  const A = { K: [K.PCM, KICK, 124], k: [K.PCM, KICK, 104], S: [K.PCM, SNARE, 124], s: [K.PCM, SNARE, 84], h: [K.PCM, HAT, 74, -100], H: [K.PCM, HAT, 100, 100], o: [K.PCM, OHAT, 100, 100], C: [K.PCM, CLAP, 104] };
  for (let b = 0; b < BARS; b++) {
    const s = sec(b);
    if (s === 0) { if (b >= 4) { S.drums('ZA1', b, 'K...............', A); S.drums('ZA3', b, '..h...h...h...h.', A); } continue; }
    if (s === 1 || s === 4) { if (b % 8 < 4 || s === 4) { if (b < 14 || (s === 4 && b < 42)) { S.drums('ZA1', b, 'K.........K.....', A); S.drums('ZA2', b, '........S.......', A); S.drums('ZA3', b, 'h.h.H.h.h.h.H.hh', A); } } continue; }
    if (s === 3) { S.drums('ZA3', b, '..h...h...h...h.', A); if (b >= 36) { S.drums('ZA1', b, 'K...............', A); S.drums('ZA2', b, '........s.......', A); } continue; }
    if (s === 6) continue;
    const f = b % 8 === 7, two = s === 5;
    S.drums('ZA1', b, f ? 'K.........K.K.K.' : b % 2 ? 'K.........K..K..' : 'K.........K.....', A);
    S.drums('ZA2', b, f ? '........S.....SS' : '........S.......', A);
    S.drums('ZA3', b, two && b >= 52 ? 'hhHhhhHhhhHhhhHh' : 'h.H.h.Hhh.H.h.Hh', A);
    S.drums('ZA4', b, '......o.......o.', A);
    if (two && b >= 52) S.drums('ZA4', b, '..C.......C.....', A);
  }
  for (const b of [16, 24, 44, 52]) note(S, 'ZA5', b * 16, CRASH, 116, K.PCM, 16);
  note(S, 'ZA5', 32 * 16, CRASH, 100, K.PCM, 16);
  for (const b of [16, 44]) note(S, 'ZB', b * 16, IMPACT, 124, K.PCM, 16);
  const revL = Math.round(1.8 / 0.1);
  note(S, 'ZB', 32 * 16 - revL, REV, 110, K.PCM, revL); note(S, 'ZB', 60 * 16 - revL, REV, 104, K.PCM, revL);
  // the outro: the pad and the plucks once more, the impact's tail
  for (let b = 60; b < 62; b++) { note(S, 'Z4', b * 16, voicing(S, b, false, 55)[1], 90, K.PAD, 16); S.bars('ZS1', b, [PL[b % 4]], { i: K.SSG, v: 90, acc: 100 }); }
  // the build's silence: the last 16th before each drop
  for (const id in S.raw) S.raw[id] = S.raw[id].filter(e => !((e.s >= 16 * 16 - 2 && e.s < 16 * 16) || (e.s >= 44 * 16 - 2 && e.s < 44 * 16)) || id === 'Z1');
  const song = S.done(62, 16, [[0, 'Intro', 4], [8, 'Build', 6], [16, 'Drop', 1], [32, 'Breakdown', 3], [40, 'Build 2', 6], [44, 'Drop 2', 1], [60, 'Outro', 4]], { Z4: -100 });
  return project('Gravity Well', I, song, [{ hw: 'aes', copy: 1, chips: { YM2610: true } }, { hw: 'c64', copy: 1, chips: { SID: '8580' } }], pcm, 112);
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.multi = CS.DEMOS.multi || []).push(
  { id: 'afterglow', title: 'Afterglow', genre: 'edm', key: 'Fm', chip: 'X68K + SFC', make: afterglow },
  { id: 'gravity', title: 'Gravity Well', genre: 'dubstep', key: 'Gm', chip: 'AES + C64', make: gravityWell },
);
})(typeof globalThis !== 'undefined' ? globalThis : this);
