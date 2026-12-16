/* BIT8YTE — presets by genre: EDM and Dubstep (12-16 こあ: "the presets sorted by genre, the everyday sounds as Generic"),
   for every family the library has, made in the ways each chip can get near the genre's sounds:
     EDM      ≈ 128 BPM (7 frames a 16th: a quarter 28, an eighth 14) — plucks that close like a filter, "supersaw"
              stabs and leads (no chip detunes one voice: a two-frame pitch shimmer, duties or waves turned at 60 Hz, two
              detuned carriers on the four-operator FM, the SID's pulse width swept), pads ducking a quarter at a time
              (the sidechain pump, in the volume macro), trance gates, big-room leads with a scoop, risers and
              downlifters, claps and kicks.
     Dubstep  ≈ 150 BPM (6 frames a 16th: an eighth 12, a quarter 24, an eighth triplet 8) — wobble basses whose loop is
              the genre's eighth (and its 16th, quarter and triplet), a "filter" on each chip: the FM's brightness (the
              duty macro lowers the modulators), the SID's cutoff LFO (sid.fld / flr), the wave chips' waves from a sine
              to a saw and back (the duty macro picks the wave), the pulses' widths; growls and yoi basses (vowels from
              waves or brightness moved once), reese basses (two detuned FM carriers, the SID's pulse width), subs,
              screech leads, sirens and lasers, the half-time snare.
   Nothing metallic (12-16 こあ): every wave and FM ratio is harmonic (integer multiples). Pushed onto CS.PRESETS with
   their genre (presets.js loads first; CS.PRESET_GENRES). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
const R = Math.round, out = [];
let GENRE = 'edm';
const add = (fam, cat, name, layers, p, hw) => { const o = { fam, cat, name, p, genre: GENRE, layers: Array.isArray(layers) ? layers : [layers] }; if (hw) o.hw = hw; out.push(o); return o; };
const ramp = (a, b, n) => Array.from({ length: n }, (_, i) => R(a + (b - a) * (n < 2 ? 1 : i / (n - 1))));
// a triangle of n frames from a (the closed end) to b and back (a wobble's round): a loop of its own
const tri = (a, b, n) => Array.from({ length: n }, (_, i) => { const ph = i / n; return R(a + (b - a) * (ph < 0.5 ? 2 * ph : 2 - 2 * ph)); });
// a held sound with a loop while the key is down (`hold`, looped from its start) and a tail after it
const held = (hold, tail) => M(hold.concat(tail), 0, hold.length);
// an attack into a held loop, then a tail
const attHeld = (att, hold, tail) => M(att.concat(hold, tail), att.length, att.length + hold.length);
// the sidechain pump: ducked at the beat, back up over a quarter (n frames), looped while held
const pump = (lo, hi, n) => Array.from({ length: n }, (_, i) => R(lo + (hi - lo) * (1 - Math.pow(1 - Math.min(1, i / (n * 0.72)), 2.4))));
// a sound that dies away: from a to 0 over n frames, bent by k
const fall = (a, n, k) => M([...Array.from({ length: n }, (_, i) => R(a * Math.pow(1 - i / n, k || 1))), 0]);
// a late vibrato (±amp/16 semitone, rounds of 4q frames after `wait`)
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
// the "supersaw" shimmer: the pitch a sixteenth of a semitone up and down every frame or two (a single voice's chorus)
const SHIM = () => M([1, -1, -1, 1], 0), SHIM2 = () => M([0, 0, 0, 0, 0, 0, 1, -1, -1, 1], 6);
// a scoop into the note (the big-room lead), then a late vibrato: increments, summing to 0 before the vibrato
const scoopVib = (from, n, wait) => { const st = Array.from({ length: n }, (_, i) => R(-from * (i + 1) / n) - R(-from * i / n)); return M([from, ...st, ...Array(wait).fill(0), 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], n + 1 + wait); };
// a riser's pitch (a 16th of a semitone a frame upward, for ever) and a downlifter's
const RISE = () => M([1], 0), FALL = n => M([-(n || 2)], 0);
// waves, one cycle of n samples from f(x) in -1..1, scaled to 0..top
const wave = (n, top, f) => { const v = Array.from({ length: n }, (_, i) => f(i / n)); const m = Math.max(...v.map(Math.abs)) || 1; return v.map(x => Math.max(0, Math.min(top, R(top * (0.5 + 0.5 * x / m))))); };
const S = (k, x) => Math.sin(2 * Math.PI * k * x);
const saw = h => x => { let s = 0; for (let k = 1; k <= h; k++) s += S(k, x) / k; return s; };
const sq = h => x => { let s = 0; for (let k = 1; k <= h; k += 2) s += S(k, x) / k; return s; };
/* the wobble's waves, dark to bright (each harmonic: a filter opening on a saw), and vowels for the growl and the yoi */
const WOB = [x => S(1, x), x => S(1, x) + 0.32 * S(2, x) + 0.12 * S(3, x), saw(4), saw(8), saw(16)];
const VOW = {
  o: x => S(1, x) + 0.55 * S(2, x) + 0.12 * S(3, x),
  a: x => S(1, x) + 0.7 * S(2, x) + 0.6 * S(3, x) + 0.35 * S(4, x) + 0.2 * S(5, x),
  e: x => S(1, x) + 0.25 * S(2, x) + 0.15 * S(3, x) + 0.55 * S(5, x) + 0.5 * S(6, x) + 0.2 * S(7, x),
  i: x => S(1, x) + 0.12 * S(2, x) + 0.1 * S(3, x) + 0.25 * S(7, x) + 0.55 * S(8, x) + 0.45 * S(9, x),
  growl: x => Math.sin(2 * Math.PI * x + 2.3 * S(1, x) + 0.9 * S(2, x)),       // a sine driven round itself: harmonics to the 8th, a snarl
  grit: x => Math.tanh(2.6 * (saw(6)(x) + 0.5 * S(3, x))),                   // a saw clipped: odd and even harmonics, raspy
};
const SUPER = x => saw(10)(x) + 0.55 * saw(10)((2 * x) % 1) + 0.18 * sq(7)(x);   // a saw and its octave (a stab's thickness in one wave)
const FULL = x => saw(14)(x);
// the wobble's index pattern over n frames (0 the darkest of k waves): closed, open, closed
const wobIdx = (n, k) => tri(0, k - 1, n);

/* =========================================== EDM =========================================== */
GENRE = 'edm';
// ---- pulse (2A03, MMC5, the GB's pulses; the SN76489's square takes the volume and pitch) ----
add('pulse', 'keys', 'EDM Pluck', L({ d: 1, vol: M([15, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 1, 0]), duty: M([2, 2, 1, 1, 1, 0]) }), 72);
add('pulse', 'keys', 'Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([1, 2], 0), pit: SHIM() }), 67);
add('pulse', 'pad', 'Sidechain Pad', L({ vol: held(pump(2, 11, 28), [8, 6, 4, 2, 1, 0]), duty: M([1, 1, 2, 2], 0), pit: SHIM2() }), 64);
add('pulse', 'lead', 'Big Room Lead', [L({ d: 2, vol: attHeld([15, 15, 14], [13], [10, 7, 4, 2, 0]), pit: scoopVib(-40, 5, 16) }), L({ from: 112, name: 'Accent', vol: attHeld([15, 15, 15], [14], [10, 7, 4, 2, 0]), duty: M([1, 2], 0), pit: scoopVib(-48, 6, 14) })], 72);
add('pulse', 'lead', 'Festival Lead', L({ vol: attHeld([15, 14], [12], [9, 6, 3, 1, 0]), duty: M([2, 2, 1, 1], 0), pit: SHIM2() }), 76);
add('pulse', 'arp', 'Trance Gate', L({ d: 2, vol: held([14, 13, 12, 11, 0, 0, 0], [0]) }), 67);
add('pulse', 'arp', 'Trance Gate 1/32', L({ d: 1, vol: held([14, 12, 0, 0], [0]) }), 67);
add('pulse', 'fx', 'Pulse Riser', L({ d: 2, vol: M(ramp(3, 15, 240), -1), duty: M([2, 2, 2, 1, 1, 1, 0, 0, 0, 1, 1, 1], 0), pit: RISE() }), 60);
add('pulse', 'fx', 'Pulse Downlifter', L({ d: 1, vol: fall(14, 90, 1.2), pit: FALL(3) }), 84);
// ---- VRC6 pulse (eight widths: a PWM of its own) ----
add('vpulse', 'keys', 'VRC6 Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([3, 5, 4, 6], 0), pit: SHIM() }), 67);
add('vpulse', 'keys', 'VRC6 EDM Pluck', L({ vol: M([15, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]), duty: M([7, 6, 5, 4, 3, 2, 2, 1]) }), 72);
add('vpulse', 'pad', 'VRC6 Sidechain Pad', L({ vol: held(pump(2, 11, 28), [8, 6, 4, 2, 1, 0]), duty: M([2, 3, 4, 5, 6, 7, 6, 5, 4, 3], 0) }), 64);
add('vpulse', 'lead', 'VRC6 Big Room Lead', L({ vol: attHeld([15, 15, 14], [13], [10, 7, 4, 2, 0]), duty: M([7, 6, 5, 6], 0), pit: scoopVib(-40, 5, 16) }), 72);
add('vpulse', 'arp', 'VRC6 Trance Gate', L({ vol: held([14, 13, 12, 11, 0, 0, 0], [0]), duty: M([5, 4, 3, 2, 2, 2, 2]) }), 67);
// ---- VRC6 sawtooth ----
add('saw', 'lead', 'Saw Supersaw Lead', L({ vol: attHeld([14, 14], [13], [10, 7, 4, 2, 0]), pit: SHIM2() }), 72);
add('saw', 'keys', 'Saw Supersaw Stab', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: SHIM() }), 64);
add('saw', 'pad', 'Saw Sidechain Pad', L({ vol: held(pump(2, 11, 28), [8, 6, 4, 2, 1, 0]), pit: SHIM2() }), 60);
add('saw', 'lead', 'Saw Big Room Lead', L({ vol: attHeld([15, 15, 14], [13], [10, 7, 4, 2, 0]), pit: scoopVib(-40, 5, 16) }), 70);
add('saw', 'bass', 'Saw Offbeat Bass', L({ vol: M([15, 15, 14, 13, 12, 11, 9, 7, 5, 3, 1, 0]) }), 40);
// ---- triangle ----
add('tri', 'kick', 'Tri EDM Kick', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 0]), pit: M([96, -56, -40, -32, -24, -16, -12, -8]) }), 45);
add('tri', 'bass', 'Tri Sub', L({ vol: M([15, 15, 0], 1, 2) }), 36);
add('tri', 'fx', 'Tri Riser', L({ vol: M([15], 0), pit: M([2], 0) }), 48);
// ---- noise ----
add('noise', 'snare', 'EDM Clap', L({ vol: M([15, 3, 14, 3, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([1, 1, 1, 1, 2]) }), 4);
add('noise', 'snare', 'Big Room Snare', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 8, 7, 6, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]), arp: M([0, 1, 2, 2, 3]) }), 5);
add('noise', 'hat', 'Offbeat Open Hat', L({ vol: M([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }), 1);
add('noise', 'fx', 'White Noise Riser', L({ vol: M(ramp(2, 15, 240), -1), arp: M([...Array.from({ length: 12 }, (_, i) => -Math.floor(i * 5 / 11)).flatMap(x => Array(20).fill(x)), -6], -1) }), 9);
add('noise', 'fx', 'Noise Downlifter', L({ vol: M(ramp(14, 0, 100)), arp: M(Array.from({ length: 100 }, (_, i) => Math.floor(i / 12))) }), 2);
add('noise', 'cymbal', 'Impact Crash', L({ vol: M([15, 15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 0]), arp: M([4, 3, 2, 1, 0]) }), 3);
// ---- FDS (64 steps; the duty macro picks the wave) ----
const fdsW = f => wave(64, 63, f), n163W = f => wave(32, 15, f), pceW = f => wave(32, 31, f), sccW = f => wave(32, 255, f), gbW = f => wave(32, 15, f);
add('fds', 'lead', 'FDS Supersaw Lead', L({ vol: attHeld([15, 15], [14], [11, 8, 5, 2, 0]), fdsw: [fdsW(SUPER)], pit: SHIM2() }), 72);
add('fds', 'keys', 'FDS EDM Pluck', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), fdsw: WOB.slice(1).reverse().map(fdsW), duty: M([0, 0, 1, 1, 2, 2, 3]) }), 72);
add('fds', 'pad', 'FDS Sidechain Pad', L({ vol: held(pump(3, 13, 28), [10, 7, 4, 2, 0]), fdsw: [fdsW(x => saw(6)(x) * 0.8 + 0.4 * S(2, x))], pit: SHIM2() }), 64);
// ---- N163 ----
add('n163', 'keys', 'N163 Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: [n163W(SUPER), n163W(saw(8))], duty: M([0, 1], 0), pit: SHIM() }), 67);
add('n163', 'keys', 'N163 EDM Pluck', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: WOB.slice(1).reverse().map(n163W), duty: M([0, 0, 1, 1, 2, 2, 3]) }), 72);
add('n163', 'pad', 'N163 Sidechain Pad', L({ vol: held(pump(3, 13, 28), [10, 7, 4, 2, 0]), nw: [n163W(x => saw(6)(x) * 0.8 + 0.4 * S(2, x))], pit: SHIM2() }), 64);
add('n163', 'lead', 'N163 Big Room Lead', L({ vol: attHeld([15, 15], [14], [11, 8, 5, 2, 0]), nw: [n163W(FULL)], pit: scoopVib(-40, 5, 16) }), 72);
// ---- GB wave (its level: off, 25, 50, 100 %) ----
add('gbwave', 'lead', 'Wave Supersaw Lead', L({ vol: held([15], [10, 5, 0]), nw: [gbW(SUPER)], pit: SHIM2() }), 72);
add('gbwave', 'pad', 'Wave Sidechain Pad', L({ vol: held([5, 5, 5, 5, 10, 10, 10, 10, 10, 10, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15], [10, 5, 0]), nw: [gbW(x => saw(6)(x) * 0.8 + 0.4 * S(2, x))] }), 64);
add('gbwave', 'bass', 'Wave Offbeat Bass', L({ vol: M([15, 15, 15, 15, 15, 15, 10, 10, 10, 5, 5, 0]), nw: [gbW(saw(6))] }), 40);
// ---- PC Engine ----
add('pcewave', 'keys', 'PCE Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: [pceW(SUPER), pceW(saw(10))], duty: M([0, 1], 0), pit: SHIM() }), 67);
add('pcewave', 'keys', 'PCE EDM Pluck', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: WOB.slice(1).reverse().map(pceW), duty: M([0, 0, 1, 1, 2, 2, 3]) }), 72);
add('pcewave', 'pad', 'PCE Sidechain Pad', L({ vol: held(pump(3, 13, 28), [10, 7, 4, 2, 0]), nw: [pceW(x => saw(6)(x) * 0.8 + 0.4 * S(2, x))], pit: SHIM2() }), 64);
add('pcewave', 'lead', 'PCE Big Room Lead', L({ vol: attHeld([15, 15], [14], [11, 8, 5, 2, 0]), nw: [pceW(FULL)], pit: scoopVib(-40, 5, 16) }), 72);
add('pcewave', 'snare', 'PCE EDM Clap', L({ noi: true, vol: M([15, 4, 14, 4, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }), 80);
add('pcewave', 'fx', 'PCE Noise Riser', L({ noi: true, vol: M(ramp(3, 15, 240), -1), pit: M([1], 0) }), 60);
// ---- MSX SCC ----
GENRE = 'edm';
const msx = (fam, cat, name, layers, p) => add(fam, cat, name, layers, p, 'msx');
msx('sccwave', 'keys', 'SCC Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: [sccW(SUPER), sccW(saw(10))], duty: M([0, 1], 0), pit: SHIM() }), 67);
msx('sccwave', 'keys', 'SCC EDM Pluck', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: WOB.slice(1).reverse().map(sccW), duty: M([0, 0, 1, 1, 2, 2, 3]) }), 72);
msx('sccwave', 'pad', 'SCC Sidechain Pad', L({ vol: held(pump(3, 13, 28), [10, 7, 4, 2, 0]), nw: [sccW(x => saw(6)(x) * 0.8 + 0.4 * S(2, x))], pit: SHIM2() }), 64);
msx('sccwave', 'lead', 'SCC Big Room Lead', L({ vol: attHeld([15, 15], [14], [11, 8, 5, 2, 0]), nw: [sccW(FULL)], pit: scoopVib(-40, 5, 16) }), 72);
// ---- the K005289 (the bubble-memory board: 4-bit waves, up to eight to pick) ----
add('kwave', 'keys', 'K5 Supersaw Stab', L({ vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: [n163W(SUPER), n163W(saw(8))], duty: M([0, 1], 0), pit: SHIM() }), 67, 'bubble');
add('kwave', 'keys', 'K5 EDM Pluck', L({ vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), nw: WOB.slice(1).reverse().map(n163W), duty: M([0, 0, 1, 1, 2, 2, 3]) }), 72, 'bubble');

/* ---- the four-operator FM (MD, PC-88 / 98, AES, X68K): op(ar, dr, sr, rr, sl, tl, ml, dt, ks) ---- */
const op = (ar, dr, sr, rr, sl, tl, ml, dt, ks) => ({ ar, dr, sr, rr, sl, tl, ml, dt: dt || 0, ks: ks || 0, dt2: 0, am: 0, ssg: 0 });
const fm = (alg, fb, ops, x) => Object.assign({ alg, fb, ams: 0, pms: 0, lfo: 0, ops }, x || {});
const F4 = (F, o) => L(Object.assign({ fm: F, vol: M([15]) }, o || {}));
const FM = {
  // two saw-like pairs (algorithm 4) whose carriers are detuned the most the chip allows: the beating of a supersaw
  supersaw: fm(4, 6, [op(31, 2, 0, 7, 1, 23, 1, 3, 1), op(31, 1, 0, 7, 1, 6, 1, 3, 1), op(31, 2, 0, 7, 1, 23, 1, -3, 1), op(31, 1, 0, 7, 1, 6, 1, -3, 1)]),
  // the same, the modulators decaying: the pluck's filter closing
  pluck: fm(4, 5, [op(31, 15, 6, 8, 7, 22, 1, 2, 1), op(31, 9, 6, 7, 4, 5, 1, 2, 1), op(31, 15, 6, 8, 7, 24, 1, -2, 1), op(31, 9, 6, 7, 4, 7, 1, -2, 1)]),
  pad: fm(4, 5, [op(18, 2, 0, 6, 1, 28, 1, 3, 0), op(16, 1, 0, 6, 1, 10, 1, 3, 0), op(18, 2, 0, 6, 1, 30, 1, -3, 0), op(16, 1, 0, 6, 1, 10, 1, -3, 0)]),
  bigroom: fm(4, 7, [op(31, 3, 0, 7, 1, 20, 1, 2, 1), op(31, 1, 0, 7, 1, 5, 1, 2, 1), op(31, 3, 0, 7, 1, 26, 2, -2, 1), op(31, 1, 0, 7, 1, 8, 1, -2, 1)], { pms: 2, lfo: 5 }),
  kick: fm(7, 0, [op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 22, 16, 15, 8, 26, 1), op(31, 13, 11, 12, 3, 0, 1)]),
  clap: fm(7, 7, [op(31, 18, 14, 13, 5, 2, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1)]),
  sub: fm(7, 0, [op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 3, 2, 8, 2, 0, 1)]),
};
add('fm4', 'keys', 'FM Supersaw Stab', F4(FM.supersaw, { vol: M([15, 15, 14, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), duty: M([0, 0, 0, 1, 1, 2, 3, 4]) }), 64);
add('fm4', 'lead', 'FM Supersaw Lead', [F4(FM.supersaw, { vol: attHeld([15], [15], [12, 9, 6, 3, 0]), pit: vib(20, 3, 2) }), L({ from: 112, name: 'Bright', fm: FM.supersaw, vol: attHeld([15], [15], [12, 9, 6, 3, 0]), arp: M([12, 0]), pit: vib(16, 3, 3) })], 72);
add('fm4', 'keys', 'FM EDM Pluck', F4(FM.pluck), 72);
add('fm4', 'pad', 'FM Sidechain Pad', F4(FM.pad, { vol: held(pump(3, 15, 28), [12, 9, 6, 3, 0]) }), 60);
add('fm4', 'lead', 'FM Big Room Lead', F4(FM.bigroom, { vol: attHeld([15], [15], [12, 9, 6, 3, 0]), pit: scoopVib(-48, 6, 16) }), 70);
add('fm4', 'arp', 'FM Trance Gate', F4(FM.supersaw, { vol: held([15, 15, 14, 13, 0, 0, 0], [0]) }), 67);
add('fm4', 'kick', 'FM EDM Kick', F4(FM.kick, { pit: M([0, -48, -40, -32, -24, -16, -12, -8, -8, -4]) }), 36);
add('fm4', 'snare', 'FM EDM Clap', F4(FM.clap, { vol: M([15, 4, 15, 4, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }), 72);
add('fm4', 'bass', 'FM Offbeat Bass', F4(fm(4, 6, [op(31, 10, 4, 10, 4, 24, 1, 1, 1), op(31, 6, 3, 10, 2, 4, 1, 1, 1), op(31, 12, 4, 10, 5, 30, 1, -1, 1), op(31, 6, 3, 10, 2, 8, 1, -1, 1)])), 40);
add('fm4', 'fx', 'FM Riser', F4(FM.supersaw, { vol: M(ramp(4, 15, 200), -1), duty: M(ramp(15, 0, 240), -1), pit: RISE() }), 60);

/* ---- the SID (sid.js; the filter's LFO: fld / flr) ---- */
const SD = o => Object.assign({}, CS.SID_DEF, o);
const V = (sid, o) => L(Object.assign({ sid: SD(sid), vol: M([15]) }, o || {}));
add('sid', 'keys', 'SID Supersaw Stab', V({ w: 4, a: 0, d: 7, s: 0, r: 3, pw: 1200, pwd: 900, pws: 6, flt: 1, fmode: 1, fc: 1500, fcs: -18, res: 6 }), 64);
add('sid', 'lead', 'SID Supersaw Lead', V({ w: 4, a: 0, d: 9, s: 12, r: 6, pw: 1400, pwd: 1000, pws: 10 }, { pit: vib(20, 3, 2) }), 72);
add('sid', 'keys', 'SID EDM Pluck', V({ w: 2, a: 0, d: 6, s: 0, r: 4, flt: 1, fmode: 1, fc: 1700, fcs: -34, res: 10 }), 72);
add('sid', 'pad', 'SID Sidechain Pad', V({ w: 4, a: 2, d: 8, s: 14, r: 7, pw: 1600, pwd: 700, pws: 56 }, { vol: held(pump(4, 15, 28), [0]) }), 60);
add('sid', 'lead', 'SID Big Room Lead', V({ w: 2, a: 0, d: 9, s: 13, r: 6 }, { pit: scoopVib(-48, 6, 16) }), 70);
add('sid', 'fx', 'SID Riser', V({ w: 8, a: 0, d: 0, s: 15, r: 4, flt: 1, fmode: 2, fc: 200, fcs: 6, res: 8 }, { pit: RISE() }), 60);
add('sid', 'snare', 'SID EDM Clap', V({ w: 8, a: 0, d: 7, s: 0, r: 0 }, { vol: M([15, 0, 15, 0, 15]), arp: M([40]) }), 60);

/* ---- the S-DSP (SFC) and Paula (AMG): the SFC's samples by their kit ids ---- */
const SP = (k, spc, o) => L(Object.assign({ spc: Object.assign({}, CS.SPC_DEF, { smpKit: k }, spc), vol: M([15]) }, o || {}));
add('brr', 'lead', 'SFC Supersaw Lead', SP('sfc_saw', { a: 15, d: 6, sl: 6, rel: 22, sur: 1 }, { pit: SHIM2() }), 72);
add('brr', 'keys', 'SFC Supersaw Stab', SP('sfc_saw', { a: 15, d: 3, sl: 2, sr: 16, rel: 22 }, { pit: SHIM() }), 67);
add('brr', 'pad', 'SFC Sidechain Pad', SP('sfc_str', { a: 13, d: 7, sl: 7, rel: 19 }, { vol: held(pump(3, 15, 28), [12, 9, 6, 3, 0]) }), 60);
add('brr', 'keys', 'SFC EDM Pluck', SP('sfc_plk', { a: 15, d: 3, sl: 1, sr: 17, rel: 22 }), 72);
add('brr', 'bass', 'SFC Offbeat Bass', SP('sfc_bas', { a: 15, d: 4, sl: 2, sr: 18, rel: 24, echo: 0 }), 40);
add('brr', 'lead', 'SFC Big Room Lead', SP('sfc_sq', { a: 15, d: 6, sl: 6, rel: 19 }, { pit: scoopVib(-48, 6, 16) }), 72);
const PA = (k, o) => L(Object.assign({ spc: Object.assign({}, CS.SPC_DEF, { smpKit: k }), vol: M([15]) }, o || {}));
add('paula', 'lead', 'AMG Supersaw Lead', PA('sfc_saw', { vol: attHeld([15, 14], [13], [10, 7, 4, 2, 1, 0]), pit: SHIM2() }), 67, 'amiga');
add('paula', 'keys', 'AMG Supersaw Stab', PA('sfc_saw', { vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: SHIM() }), 64, 'amiga');
add('paula', 'pad', 'AMG Sidechain Pad', PA('sfc_str', { vol: held(pump(2, 13, 28), [10, 7, 4, 2, 1, 0]) }), 60, 'amiga');

/* ---- the PSGs (5B, the MSX's, the OPN family's SSG, the bubble board's): tone 1 · noise 2 · envelope 4 ---- */
const PSG = [['fc', '5B '], ['msx', 'PSG '], [['pc88', 'pc98', 'aes'], 'SSG '], ['bubble', 'PSG ']];
const ay = (cat, name, layer, p) => { for (const [hw, pre] of PSG) add('ay', cat, pre + name, CS.clone([layer]), p, hw); };
ay('keys', 'EDM Pluck', L({ ay: 1, vol: M([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), curve: 0.45 }), 72);
ay('pad', 'Sidechain Pad', L({ ay: 1, vol: held(pump(5, 14, 28), [11, 8, 5, 2, 0]), curve: 0.45, pit: SHIM2() }), 64);
ay('arp', 'Trance Gate', L({ ay: 1, vol: held([14, 13, 12, 11, 0, 0, 0], [0]), curve: 0.45 }), 67);
ay('fx', 'Noise Riser', L({ ay: 2, np: 1, vol: M(ramp(4, 15, 200), -1), curve: 0.45 }), 60);

/* ---- the OPLL / VRC7's own sound (patch 0: the two operators of the custom bytes) ---- */
const opll = (cat, name, custom, more, p) => { for (const hw of ['fc', 'msx']) add('fm', cat, name, L(Object.assign({ patch: 0, sus: true, custom: custom.slice(), vol: M([15]) }, more || {})), p, hw); };
opll('keys', 'FM EDM Pluck', [0x21, 0x21, 0x14, 0x05, 0xF4, 0xF6, 0x55, 0x58], { sus: false }, 72);
opll('lead', 'FM Saw Lead', [0x21, 0x21, 0x12, 0x06, 0xF8, 0xF8, 0x13, 0x15], { pit: vib(20, 3, 2) }, 72);

/* ========================================= DUBSTEP ========================================= */
GENRE = 'dubstep';
// the wobble's lengths at 150 BPM: [name, frames]
const RATES = [['1/8', 12], ['1/16', 6], ['1/4', 24], ['1/8T', 8]];
const wobVol = n => held(tri(4, 15, n), [12, 8, 4, 0]);
// ---- pulse: the width and the level together ----
for (const [nm, n] of RATES) add('pulse', 'bass', 'Wobble ' + nm, L({ vol: wobVol(n), duty: M(tri(2, 0, n).map(R), 0) }), 38);
add('pulse', 'bass', 'Growl', L({ vol: held([15], [11, 7, 3, 0]), duty: M([0, 3, 1, 2, 0, 2, 3, 1, 2, 0, 1, 3], 0), pit: M([2, -2, 1, -1], 0) }), 38);
add('pulse', 'lead', 'Screech Lead', L({ d: 0, vol: attHeld([15], [14], [10, 6, 3, 0]), pit: M([-48, 16, 16, 16, 6, -6, -6, 6], 4) }), 79);
add('pulse', 'fx', 'Siren', L({ d: 1, vol: held([13], [9, 5, 2, 0]), pit: M([...Array(24).fill(4), ...Array(24).fill(-4)], 0) }), 79);
add('pulse', 'fx', 'Laser Zap', L({ d: 0, vol: fall(15, 14, 1), pit: M([0, -40, -36, -32, -28, -24, -20, -16, -12]) }), 91);
// ---- VRC6 pulse: the eight widths swept ----
for (const [nm, n] of RATES) add('vpulse', 'bass', 'VRC6 Wobble ' + nm, L({ vol: wobVol(n), duty: M(tri(7, 0, n), 0) }), 38);
add('vpulse', 'bass', 'VRC6 Yoi Bass', L({ vol: held([15], [11, 7, 3, 0]), duty: M([7, 6, 5, 4, 3, 2, 1, 1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7], 17), pit: M([-32, 8, 8, 8, 8]) }), 38);
add('vpulse', 'bass', 'VRC6 Growl', L({ vol: held([15], [11, 7, 3, 0]), duty: M([0, 5, 2, 7, 1, 4, 0, 6, 3], 0), pit: M([2, -2, 1, -1], 0) }), 38);
add('vpulse', 'lead', 'VRC6 Screech Lead', L({ vol: attHeld([15], [14], [10, 6, 3, 0]), duty: M([0, 1], 0), pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 79);
// ---- VRC6 saw: its level (the saw's loudness and edge) ----
for (const [nm, n] of RATES.slice(0, 2)) add('saw', 'bass', 'Saw Wobble ' + nm, L({ vol: held(tri(4, 15, n), [10, 6, 3, 0]) }), 38);
add('saw', 'bass', 'Saw Reese', L({ vol: held([14], [10, 6, 3, 0]), pit: M([1, 1, 0, -1, -1, -1, -1, 0, 1, 1], 0) }), 38);
add('saw', 'bass', 'Saw Growl', L({ vol: held([15, 9, 13, 6, 15, 11, 7, 14, 8, 12], [10, 6, 3, 0]), pit: M([2, -2, 1, -1], 0) }), 38);
// ---- triangle ----
add('tri', 'bass', 'Tri Sub Drop', L({ vol: held([15], [0]), pit: M([...Array(8).fill(0), ...Array(90).fill(-2), 0], 98) }), 40);
add('tri', 'bass', 'Tri 808', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0]), pit: M([32, -16, -8, -8]) }), 33);
// ---- noise ----
add('noise', 'snare', 'Half-time Snare', L({ vol: M([15, 15, 15, 14, 14, 13, 12, 11, 10, 10, 9, 8, 8, 7, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), arp: M([0, 0, 1, 1, 2, 3, 3, 4]) }), 5);
add('noise', 'snare', 'Dubstep Clap', L({ vol: M([15, 2, 15, 2, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([2]) }), 4);
add('noise', 'fx', 'Noise Sweep', L({ vol: M([...ramp(4, 14, 30), ...ramp(14, 0, 30)]), arp: M([...ramp(10, 0, 30), ...ramp(0, 10, 30)]) }), 6);
// ---- FDS: five waves dark to bright, the duty macro walking them; a 1:1 growl ----
const WOBF = WOB.map(fdsW), WOBN = WOB.map(n163W), WOBP = WOB.map(pceW), WOBS = WOB.map(sccW);
for (const [nm, n] of RATES) add('fds', 'bass', 'FDS Wobble ' + nm, L({ vol: held([15], [11, 7, 3, 0]), fdsw: WOBF.map(w => w.slice()), duty: M(wobIdx(n, 5), 0) }), 38);
add('fds', 'bass', 'FDS Growl', L({ vol: held([15], [11, 7, 3, 0]), fdsw: [fdsW(VOW.growl), fdsW(VOW.grit)], duty: M([0, 0, 1, 1, 0, 1], 0), fmod: { tab: CS.FDS_MOD.slice(), depth: 30, rate: 16, rel: true, delay: 0 } }), 38);
add('fds', 'bass', 'FDS Yoi Bass', L({ vol: held([15], [11, 7, 3, 0]), fdsw: [VOW.o, VOW.a, VOW.e, VOW.i].map(fdsW), duty: M([0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 0], 15), pit: M([-24, 6, 6, 6, 6]) }), 38);
add('fds', 'lead', 'FDS Screech Lead', L({ vol: attHeld([15], [14], [10, 6, 3, 0]), fdsw: [fdsW(VOW.i)], fmod: { tab: CS.FDS_MOD.slice(), depth: 22, rate: 32, rel: true, delay: 0 }, pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 79);
// ---- N163 / K005289: the same waves at 4 bits ----
for (const [nm, n] of RATES) add('n163', 'bass', 'N163 Wobble ' + nm, L({ vol: held([15], [11, 7, 3, 0]), nw: WOBN.map(w => w.slice()), duty: M(wobIdx(n, 5), 0) }), 38);
add('n163', 'bass', 'N163 Yoi Bass', L({ vol: held([15], [11, 7, 3, 0]), nw: [VOW.o, VOW.a, VOW.e, VOW.i].map(n163W), duty: M([0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 0], 15), pit: M([-24, 6, 6, 6, 6]) }), 38);
add('n163', 'bass', 'N163 Growl', L({ vol: held([15], [11, 7, 3, 0]), nw: [n163W(VOW.growl), n163W(VOW.grit), n163W(VOW.a)], duty: M([0, 1, 2, 1, 0, 2, 1, 0, 1], 0), pit: M([2, -2, 1, -1], 0) }), 38);
for (const [nm, n] of RATES.slice(0, 2)) add('kwave', 'bass', 'K5 Wobble ' + nm, L({ vol: held([15], [11, 7, 3, 0]), nw: WOBN.map(w => w.slice()), duty: M(wobIdx(n, 5), 0) }), 38, 'bubble');
add('kwave', 'bass', 'K5 Growl', L({ vol: held([15], [11, 7, 3, 0]), nw: [n163W(VOW.growl), n163W(VOW.grit), n163W(VOW.a)], duty: M([0, 1, 2, 1, 0, 2, 1, 0, 1], 0) }), 38, 'bubble');
// ---- GB wave: a gnarly wave and its four levels (a wave changed in a note would click: the chip restarts it) ----
add('gbwave', 'bass', 'Wave Wobble 1/8', L({ vol: held([5, 5, 10, 10, 15, 15, 15, 15, 10, 10, 5, 5], [5, 0]), nw: [gbW(VOW.grit)] }), 38);
add('gbwave', 'bass', 'Wave Wobble 1/16', L({ vol: held([5, 10, 15, 15, 10, 5], [5, 0]), nw: [gbW(VOW.grit)] }), 38);
add('gbwave', 'bass', 'Wave Growl', L({ vol: held([15], [10, 5, 0]), nw: [gbW(VOW.growl)], pit: M([2, -2, 1, -1], 0) }), 38);
add('gbwave', 'bass', 'Wave Sub', L({ vol: held([15], [10, 5, 0]), nw: [gbW(x => S(1, x))] }), 33);
// ---- PC Engine / SCC: waves walked (the PCE keeps its phase over a wave change: PR 6681) ----
for (const [nm, n] of RATES) add('pcewave', 'bass', 'PCE Wobble ' + nm, L({ vol: held([15], [11, 7, 3, 0]), nw: WOBP.map(w => w.slice()), duty: M(wobIdx(n, 5), 0) }), 38);
add('pcewave', 'bass', 'PCE Yoi Bass', L({ vol: held([15], [11, 7, 3, 0]), nw: [VOW.o, VOW.a, VOW.e, VOW.i].map(pceW), duty: M([0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 0], 15), pit: M([-24, 6, 6, 6, 6]) }), 38);
add('pcewave', 'bass', 'PCE Growl', L({ vol: held([15], [11, 7, 3, 0]), nw: [pceW(VOW.growl), pceW(VOW.grit), pceW(VOW.a)], duty: M([0, 1, 2, 1, 0, 2, 1, 0, 1], 0), pit: M([2, -2, 1, -1], 0) }), 38);
add('pcewave', 'lead', 'PCE Screech Lead', L({ vol: attHeld([15], [14], [10, 6, 3, 0]), nw: [pceW(VOW.i), pceW(VOW.e)], duty: M([0, 1], 0), pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 79);
add('pcewave', 'snare', 'PCE Half-time Snare', L({ noi: true, vol: M([15, 15, 15, 14, 14, 13, 12, 11, 10, 10, 9, 8, 8, 7, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), pit: M([0, -4, -4, -4, -2, -2]) }), 70);
for (const [nm, n] of RATES) msx('sccwave', 'bass', 'SCC Wobble ' + nm, L({ vol: held([15], [11, 7, 3, 0]), nw: WOBS.map(w => w.slice()), duty: M(wobIdx(n, 5), 0) }), 38);
msx('sccwave', 'bass', 'SCC Yoi Bass', L({ vol: held([15], [11, 7, 3, 0]), nw: [VOW.o, VOW.a, VOW.e, VOW.i].map(sccW), duty: M([0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 0], 15), pit: M([-24, 6, 6, 6, 6]) }), 38);
msx('sccwave', 'bass', 'SCC Growl', L({ vol: held([15], [11, 7, 3, 0]), nw: [sccW(VOW.growl), sccW(VOW.grit), sccW(VOW.a)], duty: M([0, 1, 2, 1, 0, 2, 1, 0, 1], 0), pit: M([2, -2, 1, -1], 0) }), 38);
msx('sccwave', 'lead', 'SCC Screech Lead', L({ vol: attHeld([15], [14], [10, 6, 3, 0]), nw: [sccW(VOW.i), sccW(VOW.e)], duty: M([0, 1], 0), pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 79);
// ---- the four-operator FM: the brightness (duty: the modulators 3 steps of 0.75 dB lower a unit) is the filter ----
const FW = {
  // a saw-like stack (algorithm 0: three modulators in a row) — the wobble's body; dark at a duty of 12, open at 0
  wob: fm(0, 6, [op(31, 0, 0, 8, 0, 26, 1, 0, 1), op(31, 0, 0, 8, 0, 30, 1, 1, 1), op(31, 0, 0, 8, 0, 22, 1, -1, 1), op(31, 0, 0, 9, 0, 0, 1, 0, 1)]),
  // two detuned saw pairs, low: the reese
  reese: fm(4, 6, [op(31, 0, 0, 8, 0, 18, 1, 3, 1), op(31, 0, 0, 8, 0, 4, 1, 3, 1), op(31, 0, 0, 8, 0, 18, 1, -3, 1), op(31, 0, 0, 8, 0, 4, 1, -3, 1)]),
  // feedback all the way and a second harmonic in the middle: the growl's snarl
  growl: fm(0, 7, [op(31, 0, 0, 8, 0, 24, 1, 0, 1), op(31, 0, 0, 8, 0, 28, 2, 0, 1), op(31, 0, 0, 8, 0, 26, 1, 2, 1), op(31, 0, 0, 9, 0, 0, 1, 0, 1)]),
  // a third harmonic modulating hard, a fast vibrato: the screech
  screech: fm(4, 5, [op(31, 0, 0, 8, 0, 20, 3, 0, 2), op(31, 0, 0, 8, 0, 4, 1, 0, 2), op(31, 0, 0, 8, 0, 18, 2, 1, 2), op(31, 0, 0, 8, 0, 8, 1, -1, 2)], { pms: 5, lfo: 6 }),
  snare: fm(4, 7, [op(31, 12, 7, 11, 4, 0, 15, 0, 0), op(31, 11, 8, 11, 5, 4, 1, 0, 0), op(31, 14, 9, 11, 5, 18, 1, 0, 0), op(31, 11, 9, 11, 5, 8, 1, 0, 0)]),
};
const wobB = n => M(tri(12, 0, n), 0);
for (const [nm, n] of RATES) add('fm4', 'bass', 'FM Wobble ' + nm, [F4(FW.wob, { vol: held([15], [15, 12, 8, 4, 0]), duty: wobB(n) }), L({ from: 112, name: 'Open', fm: FW.wob, vol: held([15], [15, 12, 8, 4, 0]), duty: M(tri(8, 0, n), 0) })], 38);
add('fm4', 'bass', 'FM Yoi Bass', F4(FW.wob, { vol: held([15], [15, 12, 8, 4, 0]), duty: M([14, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0, 1, 2, 4, 6, 8, 10, 10], 17), pit: M([-32, 8, 8, 8, 8]) }), 38);
add('fm4', 'bass', 'FM Growl', F4(FW.growl, { vol: held([15], [15, 12, 8, 4, 0]), duty: M([0, 6, 2, 9, 1, 5, 0, 8, 3, 6], 0), pit: M([2, -2, 1, -1], 0) }), 38);
add('fm4', 'bass', 'FM Reese', F4(FW.reese, { vol: held([15], [15, 12, 8, 4, 0]), duty: M([0]) }), 38);
add('fm4', 'bass', 'FM Sub', F4(FM.sub, { vol: held([15], [12, 8, 4, 0]) }), 33);
add('fm4', 'bass', 'FM 808', F4(fm(7, 0, [op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 0, 0, 15, 0, 127, 1), op(31, 4, 3, 7, 3, 0, 1)]), { pit: M([32, -16, -8, -8]) }), 33);
add('fm4', 'lead', 'FM Screech Lead', F4(FW.screech, { vol: attHeld([15], [15], [12, 8, 4, 0]), pit: M([-48, 16, 16, 16]) }), 79);
add('fm4', 'snare', 'FM Half-time Snare', F4(FW.snare, { pit: M([0, -16, -16, -8, -8]) }), 52);
add('fm4', 'fx', 'FM Laser', F4(FW.screech, { vol: fall(15, 16, 1), pit: M([0, -48, -44, -40, -36, -32, -28, -24, -20]) }), 91);
// ---- the SID: the cutoff's LFO (the wobble the chip is known for), its band pass for the growl ----
for (const [nm, n] of RATES) add('sid', 'bass', 'SID Wobble ' + nm, V({ w: 2, a: 0, d: 9, s: 15, r: 4, flt: 1, fmode: 1, fc: 180, fld: 1100, flr: n, res: 12 }), 38);
add('sid', 'bass', 'SID Growl', V({ w: 4, a: 0, d: 9, s: 15, r: 4, pw: 900, pwd: 600, pws: 4, flt: 1, fmode: 1, fc: 330, fld: 800, flr: 3, res: 15 }), 38);
add('sid', 'bass', 'SID Yoi Bass', V({ w: 2, a: 0, d: 9, s: 15, r: 4, flt: 1, fmode: 1, fc: 200, fld: 1200, flr: 34, res: 15 }, { pit: M([-32, 8, 8, 8, 8]) }), 38);
add('sid', 'bass', 'SID Reese', V({ w: 4, a: 0, d: 9, s: 15, r: 4, pw: 2048, pwd: 1600, pws: 150, flt: 1, fmode: 1, fc: 700, res: 6 }), 36);
add('sid', 'lead', 'SID Screech Lead', V({ w: 2, a: 0, d: 9, s: 14, r: 5, flt: 1, fmode: 2, fc: 900, fld: 500, flr: 5, res: 15 }, { pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 79);
add('sid', 'snare', 'SID Half-time Snare', V({ w: 8, a: 0, d: 9, s: 0, r: 0 }, { arp: M([24, 6, 30, 30, 28]), duty: M([8, 4, 8]) }), 60);
// ---- the S-DSP / Paula: the saw's level wobbling, a sub ----
for (const [nm, n] of RATES.slice(0, 2)) add('brr', 'bass', 'SFC Wobble ' + nm, SP('sfc_saw', { a: 15, d: 7, sl: 7, rel: 22, echo: 0 }, { vol: held(tri(4, 15, n), [12, 8, 4, 0]) }), 38);
add('brr', 'bass', 'SFC Sub', SP('sfc_sub', { a: 15, d: 7, sl: 7, rel: 22, echo: 0 }), 33);
add('brr', 'pad', 'SFC Vox Chop', SP('sfc_vox', { a: 15, d: 5, sl: 5, sr: 10, rel: 21 }, { vol: M([15, 15, 15, 0, 14, 14, 0, 12, 12, 0, 10, 0, 0]) }), 67);
for (const [nm, n] of RATES.slice(0, 2)) add('paula', 'bass', 'AMG Wobble ' + nm, PA('sfc_saw', { vol: held(tri(4, 15, n), [10, 6, 3, 0]) }), 38, 'amiga');
add('paula', 'bass', 'AMG Sub', PA('sfc_sub', { vol: held([15], [10, 6, 3, 0]) }), 33, 'amiga');
// ---- the PSGs: the envelope's buzz swapped with the square every few frames (the PSG's wobble) ----
ay('bass', 'Buzz Wobble 1/8', L({ ay: 4, env: 8, envX: 0, vol: M([15]), duty: M([4, 4, 4, 5, 5, 1, 1, 1, 5, 5, 4, 4], 0) }), 38);
ay('bass', 'Buzz Growl', L({ ay: 4, env: 10, envX: 0, vol: M([15]), duty: M([4, 5, 4, 1, 5, 4], 0), pit: M([2, -2, 1, -1], 0) }), 38);
ay('lead', 'Sync Screech', L({ ay: 5, env: 8, envX: 1, vol: M([15]), pit: M([-48, 16, 16, 16, 8, -8, -8, 8], 4) }), 72);
// ---- the OPLL / VRC7: a snarl of its own, its level wobbling ----
opll('bass', 'FM Growl Bass', [0x21, 0x21, 0x0C, 0x0E, 0xF0, 0xF0, 0x0F, 0x0F], { vol: held(tri(10, 15, 12), [12, 8, 4, 0]) }, 38);

if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
