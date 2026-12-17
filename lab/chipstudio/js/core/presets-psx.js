/* BIT8YTE — presets for the PS1's SPU (vag), made for this project from the samples psx.js draws (each named by its kit
   id, smpKit, so it finds its sample in any library: a project without it is given it when the preset is taken). The
   machine's ways: long looped recordings at 44.1 / 22.05 kHz (the supersaw, the reese, the strings and choir hold their
   detuned copies in the loop), each voice's own ADSR (psx: ar the attack's rate, dr the decay, sl its level, sr the
   sustain's fall, rr the release — CS.psxMs gives their times), the reverb (spc.echo sends the voice), the noise, the
   surround's inverted right. Everyday sounds are Generic; the genre ones (CS.PRESET_GENRES) are made at their tempos:
     EDM ≈ 128 BPM (a 16th 7 frames) — supersaw leads and stabs, the sidechain pump in the volume macro, gates, risers.
     Dubstep ≈ 150 BPM (a 16th 6 frames: an eighth 12, a quarter 24, an eighth triplet 8) — the growl's vowels and the
     wobble's filter are in their loops; the volume macro cuts them to the beat; the reese and the sub; sirens, lasers.
     House ≈ 124 BPM — the organ bass, chord stabs, the piano-like E.Piano.
   Nothing metallic (12-16 こあ): every sample is harmonic, the pitch modulation is not used for bells. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
const R = Math.round, out = [];
let GENRE = null;
const add = (cat, name, layers, p) => { const o = { fam: 'vag', cat, name, p, layers: Array.isArray(layers) ? layers : [layers] }; if (GENRE) o.genre = GENRE; out.push(o); return o; };
// a layer: the sample (its kit id), the SPU's sample settings, the envelope, the macros
const V = (k, spc, psx, o) => L(Object.assign({ spc: Object.assign({}, CS.SPC_DEF, { smpKit: k }, spc || {}), psx: Object.assign({}, CS.PSX_DEF, psx || {}), vol: M([15]) }, o || {}));
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
// a triangle of n frames from a to b and back, looped (a wobble's round); a held loop and its tail
const tri = (a, b, n) => Array.from({ length: n }, (_, i) => { const ph = i / n; return R(a + (b - a) * (ph < 0.5 ? 2 * ph : 2 - 2 * ph)); });
const held = (hold, tail) => M(hold.concat(tail), 0, hold.length);
// the sidechain pump: ducked at the beat, back up over a quarter (n frames)
const pump = (lo, hi, n) => Array.from({ length: n }, (_, i) => R(lo + (hi - lo) * (1 - Math.pow(1 - Math.min(1, i / (n * 0.72)), 2.4))));
// a gate: on for `on` frames of every n
const gate = (on, n, hi) => Array.from({ length: n }, (_, i) => (i < on ? hi : 0));
// a scoop into the note, then a late vibrato (pitch increments summing to 0 before the vibrato)
const scoopVib = (from, n, wait) => { const st = Array.from({ length: n }, (_, i) => R(-from * (i + 1) / n) - R(-from * i / n)); return M([from, ...st, ...Array(wait).fill(0), 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], n + 1 + wait); };
const ECHO0 = { echo: 0 };

/* ---------------- Generic ---------------- */
// ---- leads ----
add('lead', 'Saw lead', V('psx_saw', null, { ar: 8, dr: 11, sl: 11, rr: 12 }, { pit: vib(18, 3, 2) }), 72);
add('lead', 'Square lead', V('psx_sq', null, { ar: 8, dr: 11, sl: 11, rr: 12 }, { pit: vib(18, 3, 2) }), 72);
add('lead', 'Pulse lead', [V('psx_pls', null, { ar: 8, dr: 11, sl: 11, rr: 12 }, { pit: vib(18, 3, 2) }), L({ from: 112, name: 'Accent', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'psx_pls' }), psx: Object.assign({}, CS.PSX_DEF, { ar: 0, dr: 10, sl: 10, rr: 12 }), vol: M([15]), arp: M([12, 0]), pit: vib(14, 3, 3) })], 72);
add('lead', 'Sine lead', V('psx_sine', null, { ar: 20, sl: 15, rr: 12 }, { pit: vib(14, 4, 3) }), 79);
add('lead', 'Flute', V('psx_flt', null, { ar: 36, sl: 15, rr: 11 }, { pit: vib(16, 4, 2) }), 79);
add('lead', 'Wide saw lead', V('psx_saw', { sur: 1 }, { ar: 8, dr: 11, sl: 11, rr: 12 }, { pit: vib(18, 3, 2) }), 72);
// ---- bass ----
add('bass', 'Synth bass', V('psx_saw', ECHO0, { ar: 0, dr: 12, sl: 7, sr: 60, rr: 9 }), 36);
add('bass', 'Pluck bass', V('psx_saw', ECHO0, { ar: 0, dr: 11, sl: 2, sr: 56, rr: 9 }), 36);
add('bass', 'Square bass', V('psx_sq', ECHO0, { ar: 0, dr: 12, sl: 6, sr: 60, rr: 9 }), 36);
add('bass', 'Sub bass', V('psx_sub', ECHO0, { ar: 4, sl: 15, rr: 9 }), 36);
// ---- pads ----
add('pad', 'Strings', V('psx_str', null, { ar: 50, sl: 15, rr: 13 }), 60);
add('pad', 'Slow strings', V('psx_str', null, { ar: 56, sl: 15, rr: 13 }), 60);
add('pad', 'Choir', V('psx_vox', null, { ar: 52, sl: 15, rr: 13 }), 60);
add('pad', 'Warm pad', V('psx_pad', null, { ar: 54, sl: 15, rr: 12 }), 60);
add('pad', 'Wide pad', V('psx_pad', { sur: 1 }, { ar: 54, sl: 15, rr: 12 }), 60);
// ---- keys ----
add('keys', 'E.Piano', [L({ name: 'Soft', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'psx_ep' }), psx: Object.assign({}, CS.PSX_DEF, { ar: 0, dr: 13, sl: 5, sr: 60, rr: 12 }), vol: M([15]) }), L({ from: 100, name: 'Hard', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'psx_ep' }), psx: Object.assign({}, CS.PSX_DEF, { ar: 0, dr: 12, sl: 6, sr: 58, rr: 12 }), vol: M([15]) })], 60);
add('keys', 'Pluck', V('psx_plk', null, { ar: 0, dr: 12, sl: 3, sr: 56, rr: 11 }), 60);
add('keys', 'Mallet', V('psx_mlt', null, { ar: 0, dr: 11, sl: 2, sr: 54, rr: 11 }), 72);
add('keys', 'Soft keys', V('psx_tri', null, { ar: 0, dr: 12, sl: 5, sr: 58, rr: 11 }), 72);
add('keys', 'Organ', V('psx_org', null, { ar: 0, sl: 15, rr: 9 }), 60);
// ---- bells (high, soft: the 2nd and 3rd only) ----
add('bell', 'Glass ping', V('psx_gls', null, { ar: 0, dr: 12, sl: 2, sr: 58, rr: 13 }), 84);
add('bell', 'Glass grain', V('psx_gls', null, { ar: 0, dr: 10, sl: 0, sr: 48, rr: 11 }), 91);
// ---- brass ----
add('brass', 'Brass', V('psx_brs', null, { ar: 36, sl: 15, rr: 12 }, { pit: vib(20, 3, 2) }), 60);
add('brass', 'Brass stab', V('psx_brs', null, { ar: 0, dr: 12, sl: 4, sr: 52, rr: 10 }), 60);
// ---- arpeggios ----
add('arp', 'Chord arp', V('psx_pls', null, { ar: 0, dr: 12, sl: 6, sr: 58, rr: 11 }, { cspd: 1 }), 72);
add('arp', 'Glass arp', V('psx_gls', null, { ar: 0, dr: 11, sl: 3, sr: 52, rr: 12 }, { cspd: 2 }), 84);
// ---- drums ----
add('perc', 'Drum kit', V('kick', { kit: 1, echo: 0 }, { ar: 0, sl: 15, rr: 12 }), 36);
add('kick', 'Kick', V('kick', ECHO0, { sl: 15, rr: 12 }), 60);
add('kick', 'Big kick', V('psx_kick', ECHO0, { sl: 15, rr: 12 }), 60);
add('snare', 'Snare', V('snare', null, { sl: 15, rr: 12 }), 60);
add('snare', 'Room snare', V('psx_snr', null, { sl: 15, rr: 12 }), 60);
add('snare', 'Clap', V('clap', null, { sl: 15, rr: 12 }), 60);
add('hat', 'Hat', V('hat', ECHO0, { sl: 15, rr: 10 }), 60);
add('hat', 'Open hat', V('ohat', ECHO0, { sl: 15, rr: 11 }), 60);
add('hat', 'Noise hat', [V(null, { noi: 1, echo: 0 }, { ar: 0, dr: 9, sl: 0, sr: 40, rr: 8 }, { arp: M([30]) }), L({ from: 112, name: 'Open', spc: Object.assign({}, CS.SPC_DEF, { noi: 1, echo: 0 }), psx: Object.assign({}, CS.PSX_DEF, { ar: 0, dr: 11, sl: 1, sr: 46, rr: 9 }), vol: M([15]), arp: M([30]) })], 72);
add('tom', 'Tom', V('ltom', null, { sl: 15, rr: 12 }), 60);
add('cymbal', 'Crash', V('crash', null, { sl: 15, rr: 13 }), 60);
add('perc', 'Shaker', V('shaker', ECHO0, { sl: 15, rr: 10 }), 60);
add('perc', 'Rim', V('rim', null, { sl: 15, rr: 10 }), 60);
// ---- effects ----
add('fx', 'Reverse cymbal', V('psx_rcym', null, { sl: 15, rr: 10 }), 60);
add('fx', 'Noise riser', V('psx_rise', null, { sl: 15, rr: 12 }), 60);
add('fx', 'Noise sweep', V(null, { noi: 1 }, { ar: 52, sl: 15, rr: 12 }, { arp: M([-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12], -1) }), 72);

/* ---------------- EDM (≈ 128 BPM: a 16th 7 frames, a quarter 28) ---------------- */
GENRE = 'edm';
add('lead', 'Supersaw lead', V('psx_ssaw', null, { ar: 8, dr: 11, sl: 12, rr: 12 }, { pit: vib(22, 3, 2) }), 72);
add('lead', 'Big room lead', V('psx_ssaw', null, { ar: 0, dr: 10, sl: 11, rr: 11 }, { pit: scoopVib(-8, 5, 10) }), 72);
add('lead', 'Pluck lead', V('psx_ssaw', null, { ar: 0, dr: 12, sl: 2, sr: 52, rr: 10 }), 72);
add('arp', 'Supersaw stab', V('psx_ssaw', null, { ar: 0, dr: 11, sl: 4, sr: 50, rr: 10 }), 60);
add('keys', 'Rave stab', V('psx_stab', null, { sl: 15, rr: 10 }), 60);
add('pad', 'Pump pad', V('psx_ssaw', null, { ar: 40, sl: 15, rr: 12 }, { vol: held(pump(3, 15, 28), [10, 6, 3, 1, 0]) }), 60);
add('pad', 'Trance gate', V('psx_pad', null, { ar: 0, sl: 15, rr: 9 }, { vol: held(gate(5, 7, 15), [0]) }), 60);
add('pad', 'Supersaw pad', V('psx_ssaw', { sur: 1 }, { ar: 52, sl: 15, rr: 12 }), 60);
add('bass', 'Pumping bass', V('psx_saw', ECHO0, { ar: 0, dr: 12, sl: 8, sr: 60, rr: 9 }, { vol: held(pump(4, 15, 14), [0]) }), 36);
add('keys', 'Vocal chop', V('psx_chop', null, { sl: 15, rr: 10 }), 57);
add('kick', 'EDM kick', V('psx_kick', ECHO0, { sl: 15, rr: 11 }), 60);
add('snare', 'EDM clap', V('clap', null, { sl: 15, rr: 11 }), 60);
add('fx', 'Build riser', V('psx_rise', null, { sl: 15, rr: 13 }), 60);

/* ---------------- Dubstep (≈ 150 BPM: a 16th 6 frames) ---------------- */
GENRE = 'dubstep';
add('bass', 'Growl bass', V('psx_grwl', ECHO0, { ar: 0, sl: 15, rr: 8 }), 36);
add('bass', 'Wobble bass', V('psx_wob', ECHO0, { ar: 0, sl: 15, rr: 8 }), 36);
add('bass', 'Wobble 1/8', V('psx_grwl', ECHO0, { ar: 0, sl: 15, rr: 8 }, { vol: held(tri(3, 15, 12), [0]) }), 36);
add('bass', 'Wobble 1/4', V('psx_wob', ECHO0, { ar: 0, sl: 15, rr: 8 }, { vol: held(tri(2, 15, 24), [0]) }), 36);
add('bass', 'Wobble 1/8T', V('psx_grwl', ECHO0, { ar: 0, sl: 15, rr: 8 }, { vol: held(tri(4, 15, 8), [0]) }), 36);
add('bass', 'Wobble 1/16', V('psx_wob', ECHO0, { ar: 0, sl: 15, rr: 8 }, { vol: held(gate(4, 6, 15), [0]) }), 36);
add('bass', 'Reese bass', V('psx_rees', ECHO0, { ar: 0, sl: 15, rr: 9 }), 36);
add('bass', 'Dub sub', V('psx_sine', ECHO0, { ar: 4, sl: 15, rr: 8 }), 36);
add('lead', 'Screech lead', V('psx_pls', null, { ar: 0, sl: 15, rr: 10 }, { pit: M([3, -3, -3, 3], 0) }), 79);
add('fx', 'Siren', V('psx_sine', null, { ar: 20, sl: 15, rr: 12 }, { pit: M([...Array(12).fill(4), ...Array(12).fill(-4)], 0) }), 79);
add('fx', 'Laser', V('psx_sq', null, { ar: 0, dr: 11, sl: 0, sr: 40, rr: 9 }, { pit: M([0, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16], -1) }), 91);
add('snare', 'Halftime snare', V('psx_snr', null, { sl: 15, rr: 12 }), 60);
add('kick', 'Dub kick', V('psx_kick', ECHO0, { sl: 15, rr: 12 }), 60);

/* ---------------- House (≈ 124 BPM) ---------------- */
GENRE = 'house';
add('bass', 'Organ bass', V('psx_org', ECHO0, { ar: 0, dr: 12, sl: 6, sr: 56, rr: 9 }), 36);
add('keys', 'House organ', V('psx_org', null, { ar: 0, dr: 11, sl: 9, sr: 60, rr: 10 }), 60);
add('keys', 'House piano', V('psx_ep', null, { ar: 0, dr: 12, sl: 4, sr: 56, rr: 11 }), 60);
add('keys', 'Chord stab', V('psx_stab', null, { sl: 15, rr: 10 }), 60);
add('pad', 'Deep pad', V('psx_str', null, { ar: 48, sl: 15, rr: 13 }, { vol: held(pump(6, 15, 28), [10, 6, 3, 1, 0]) }), 60);

/* ---------------- Electronica ---------------- */
GENRE = 'electronica';
add('bell', 'Soft grain', V('psx_gls', { sur: 1 }, { ar: 0, dr: 10, sl: 0, sr: 46, rr: 12 }), 91);
add('keys', 'Felt mallet', V('psx_mlt', null, { ar: 4, dr: 11, sl: 2, sr: 52, rr: 12 }), 72);
add('lead', 'Breath lead', V('psx_flt', { sur: 1 }, { ar: 40, sl: 15, rr: 12 }, { pit: vib(20, 4, 1) }), 79);
add('pad', 'Choir swell', V('psx_vox', null, { ar: 58, sl: 15, rr: 13 }), 60);

/* ---------------- Breaks ---------------- */
GENRE = 'breaks';
add('bass', 'Rolling reese', V('psx_rees', ECHO0, { ar: 0, dr: 13, sl: 9, sr: 60, rr: 9 }, { pit: M([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, -1, -1], 8) }), 36);
add('perc', 'Break kit', V('kick', { kit: 1 }, { sl: 15, rr: 12 }), 36);

if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
