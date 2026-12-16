/* BIT8YTE — presets for the four-operator FM (fm4: the MD's YM2612, and the OPN / OPM machines as they come). Each a
   patch made for this project and checked on the core (envelope, harmonics, nothing inharmonic but where a drum
   wants it), in the spirit of 12-16 こあ: no metallic bells (integer ratios, mallets on the 2nd / 3rd harmonics), no
   bare "FM" organs and pianos, sounds that move. Pushed onto CS.PRESETS (presets.js loads first). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
// an operator: attack, decay (D1R), sustain rate (D2R), release, sustain level, total level, multiple, detune, key scale
const op = (ar, dr, sr, rr, sl, tl, ml, dt, ks, x) => Object.assign({ ar, dr, sr, rr, sl, tl, ml, dt: dt || 0, ks: ks || 0, dt2: 0, am: 0, ssg: 0 }, x || {});
const fm = (alg, fb, ops, x) => Object.assign({ alg, fb, ams: 0, pms: 0, lfo: 0, ops }, x || {});
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
const out = [];
const add = (cat, name, layers, p) => out.push({ fam: 'fm4', cat, name, p, layers: Array.isArray(layers) ? layers : [layers] });
const P = (F, o) => L(Object.assign({ fm: F, vol: M([15]) }, o || {}));
CS.FM4_PRESETS = {
  // ---- bass ----
  slap: fm(4, 6, [op(31, 14, 6, 9, 3, 26, 1, 0, 1), op(31, 10, 4, 9, 2, 8, 1, 0, 1), op(31, 18, 8, 9, 5, 30, 3, 1, 1), op(31, 12, 5, 9, 3, 16, 1, -1, 1)]),
  punch: fm(0, 6, [op(31, 12, 4, 10, 4, 30, 1, 0, 1), op(31, 14, 6, 10, 4, 36, 1, 0, 1), op(31, 8, 6, 10, 3, 24, 1, 0, 1), op(31, 9, 5, 10, 2, 0, 1, 0, 1)]),
  subB: fm(4, 2, [op(31, 10, 2, 9, 4, 40, 1, 0, 0), op(31, 4, 2, 9, 1, 6, 1, 0, 0), op(31, 12, 4, 9, 6, 52, 2, 0, 0), op(31, 4, 2, 9, 1, 16, 1, 0, 0)]),
  acidB: fm(0, 7, [op(31, 8, 2, 9, 3, 34, 1, 0, 2), op(31, 10, 3, 9, 3, 30, 1, 0, 2), op(31, 6, 2, 9, 2, 32, 1, 1, 2), op(31, 6, 3, 10, 2, 0, 1, 0, 2)]),
  // ---- keys ----
  ep: fm(4, 3, [op(31, 9, 2, 6, 3, 40, 1, 0, 1), op(31, 8, 3, 6, 3, 6, 1, 0, 1), op(31, 13, 3, 6, 6, 50, 3, 0, 1), op(31, 9, 3, 6, 3, 16, 1, 1, 1)]),
  clav: fm(4, 5, [op(31, 14, 6, 10, 4, 30, 1, 0, 2), op(31, 12, 7, 10, 3, 8, 1, 0, 2), op(31, 16, 8, 10, 5, 36, 2, 0, 2), op(31, 12, 7, 10, 3, 14, 2, 0, 2)]),
  mallet: fm(4, 0, [op(31, 16, 6, 8, 7, 42, 2, 0, 2), op(31, 9, 5, 8, 4, 6, 1, 0, 2), op(31, 18, 8, 8, 7, 46, 3, 0, 2), op(31, 10, 6, 8, 4, 16, 1, 0, 2)]),
  harp: fm(4, 2, [op(31, 12, 4, 7, 5, 38, 1, 0, 1), op(31, 8, 4, 7, 4, 7, 1, 1, 1), op(31, 14, 5, 7, 6, 46, 2, 0, 1), op(31, 8, 4, 7, 4, 14, 1, -1, 1)]),
  // ---- leads ----
  saw: fm(4, 6, [op(31, 4, 0, 8, 1, 22, 1, 0, 1), op(31, 2, 0, 8, 1, 7, 1, 1, 1), op(31, 4, 0, 8, 1, 24, 1, 0, 1), op(31, 2, 0, 8, 1, 10, 1, -1, 1)], { ams: 0, pms: 2, lfo: 5 }),
  square: fm(4, 0, [op(31, 0, 0, 8, 0, 31, 2, 0, 1), op(31, 2, 0, 8, 1, 6, 1, 0, 1), op(31, 0, 0, 8, 0, 33, 2, 0, 1), op(31, 2, 0, 8, 1, 10, 1, 1, 1)]),
  sync: fm(0, 4, [op(31, 6, 2, 8, 3, 30, 1, 0, 1), op(31, 2, 0, 8, 1, 28, 3, 0, 1), op(31, 3, 0, 8, 2, 26, 1, 0, 1), op(31, 2, 0, 8, 1, 0, 1, 0, 1)]),
  flute: fm(4, 1, [op(20, 3, 0, 7, 2, 44, 1, 0, 0), op(18, 2, 0, 7, 1, 6, 1, 0, 0), op(16, 4, 0, 7, 3, 52, 2, 0, 0), op(18, 2, 0, 7, 1, 22, 1, 0, 0)], { ams: 0, pms: 3, lfo: 4 }),
  // ---- pads / strings / brass ----
  strings: fm(4, 4, [op(14, 2, 0, 12, 1, 38, 1, 0, 0), op(13, 1, 0, 12, 1, 6, 1, 1, 0), op(15, 2, 0, 12, 1, 40, 1, 0, 0), op(13, 1, 0, 12, 1, 10, 1, -1, 0)], { pms: 2, lfo: 4 }),
  pad: fm(5, 3, [op(12, 3, 0, 12, 2, 36, 1, 0, 0), op(10, 1, 0, 12, 1, 12, 1, 1, 0), op(9, 1, 0, 12, 1, 15, 2, -1, 0), op(10, 1, 0, 12, 1, 14, 1, -2, 0)], { pms: 2, lfo: 3 }),
  brass: fm(4, 5, [op(19, 6, 0, 7, 2, 30, 1, 0, 1), op(22, 3, 0, 7, 1, 7, 1, 0, 1), op(18, 6, 0, 7, 2, 32, 1, 0, 1), op(22, 3, 0, 7, 1, 12, 1, 2, 1)]),
  choir: fm(5, 2, [op(14, 4, 0, 12, 3, 40, 2, 0, 0), op(13, 2, 0, 12, 1, 14, 1, 1, 0), op(12, 2, 0, 12, 1, 18, 2, -1, 0), op(13, 2, 0, 12, 1, 20, 4, 0, 0)], { pms: 2, lfo: 3 }),
  // ---- drums ----
  kick: fm(0, 0, [op(31, 18, 0, 15, 15, 127, 1, 0, 0), op(31, 18, 0, 15, 15, 127, 1, 0, 0), op(31, 22, 14, 15, 6, 30, 1, 0, 0), op(31, 16, 12, 13, 4, 0, 1, 0, 0)]),
  snare: fm(4, 7, [op(31, 14, 8, 14, 5, 0, 15, 0, 0), op(31, 14, 9, 14, 6, 6, 1, 0, 0), op(31, 16, 10, 14, 6, 20, 1, 0, 0), op(31, 14, 10, 14, 5, 10, 1, 0, 0)]),
  hat: fm(4, 7, [op(31, 20, 14, 15, 8, 0, 15, 3, 0), op(31, 20, 16, 15, 9, 4, 13, 0, 0), op(31, 31, 31, 15, 15, 127, 1, 0, 0), op(31, 31, 31, 15, 15, 127, 1, 0, 0)]),
  tom: fm(0, 0, [op(31, 18, 0, 15, 15, 127, 1, 0, 0), op(31, 18, 0, 15, 15, 127, 1, 0, 0), op(31, 16, 8, 14, 5, 34, 1, 0, 0), op(31, 9, 6, 12, 3, 0, 1, 0, 0)]),
};
const F = CS.FM4_PRESETS;
add('bass', 'Slap bass', [P(F.slap), L({ from: 112, name: 'Pop', fm: F.slap, vol: M([15]), duty: M([0, 0, 0, 2, 3, 4, 4], -1, -1) })], 36);
add('bass', 'Punch bass', [P(F.punch), L({ from: 112, name: 'Bright', fm: F.punch, vol: M([15]), duty: M([0]) })], 36);
add('bass', 'Sub bass', P(F.subB), 36);
add('bass', 'Acid bass', [P(F.acidB, { duty: M([0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 8], -1, -1) }), L({ from: 112, name: 'Squelch', fm: F.acidB, vol: M([15]), duty: M([0, 0, 0, 0, 2, 4, 6, 8, 9, 10], -1, -1) })], 36);
add('keys', 'Soft EP', [P(F.ep), L({ from: 112, name: 'Tine', fm: Object.assign({}, F.ep, { ops: F.ep.ops.map((o, k) => (k === 2 ? Object.assign({}, o, { tl: 40 }) : o)) }), vol: M([15]) })], 60);
add('keys', 'Clav', P(F.clav), 60);
add('keys', 'Wood mallet', P(F.mallet), 72);
add('keys', 'Harp pluck', P(F.harp), 60);
add('lead', 'Saw lead', [P(F.saw, { pit: vib(18, 3, 3) }), L({ from: 112, name: 'Bright', fm: F.saw, vol: M([15]), pit: vib(10, 3, 4) })], 72);
add('lead', 'Square lead', P(F.square, { pit: vib(20, 3, 3) }), 72);
add('lead', 'Sync lead', [P(F.sync, { duty: M([6, 5, 4, 3, 2, 1, 0], -1, -1) }), L({ from: 112, name: 'Sweep', fm: F.sync, vol: M([15]), duty: M([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0, -1) })], 72);
add('lead', 'FM flute', P(F.flute), 72);
add('pad', 'Strings', P(F.strings), 60);
add('pad', 'Warm pad', P(F.pad), 60);
add('brass', 'Brass', [P(F.brass), L({ from: 112, name: 'Stab', fm: Object.assign({}, F.brass, { ops: F.brass.ops.map(o => Object.assign({}, o, { ar: 31 })) }), vol: M([15]) })], 60);
add('pad', 'Choir', P(F.choir), 60);
add('kick', 'FM kick', P(F.kick, { pit: M([0, -40, -40, -32, -24, -16, -16, -8, -8]) }), 36);
add('snare', 'FM snare', P(F.snare, { pit: M([0, -16, -16, -8]) }), 50);
add('hat', 'FM hat', [P(F.hat), L({ from: 112, name: 'Open', fm: Object.assign({}, F.hat, { ops: F.hat.ops.map((o, k) => (k < 2 ? Object.assign({}, o, { dr: 12, sr: 8, rr: 9 }) : o)) }), vol: M([15]) })], 72);
add('tom', 'FM tom', P(F.tom, { pit: M([0, -24, -24, -16, -16, -8, -8, -8]) }), 48);
if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
