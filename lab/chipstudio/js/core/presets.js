/* BIT8YTE — the preset library: ready instruments for every channel family, in categories (CS.PRESET_CATS), browsed
   and auditioned in the instrument list (inst.js presetDialog) and added to the project as a copy.
     preset = { fam (CS.IFAM family), cat, name, p (the note it is heard on in the browser), layers: [layer…] }
   Names are the instruments' names (in English, as the project's own are); the categories are translated (pc_<cat>). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
// a volume run from a to b over n frames
const ramp = (a, b, n) => Array.from({ length: n }, (_, i) => Math.round(a + (b - a) * (n < 2 ? 1 : i / (n - 1))));
// a held volume: attack (frames up to the peak), decay down to the level it holds, then a release tail on note-off
function env(o) {
  const pk = o.peak != null ? o.peak : 15, sus = o.sus != null ? o.sus : pk, v = [];
  if (o.attack > 1) v.push(...ramp(Math.max(1, Math.round(pk / o.attack)), pk, o.attack)); else v.push(pk);
  if (o.decay > 0 && sus !== pk) v.push(...ramp(pk, sus, o.decay + 1).slice(1)); else if (sus !== pk) v.push(sus);
  const rel = v.length + 1; v.push(sus);
  if (o.release > 0) v.push(...ramp(sus, 0, o.release + 1).slice(1)); else v.push(0);
  return M(v, -1, rel);
}
// a sound that dies away by itself (a pluck, a drum): from a to 0 over n frames, the curve bent by k (1 straight, 2 fast)
const fall = (a, n, k) => M([...Array.from({ length: n }, (_, i) => Math.round(a * Math.pow(1 - i / n, k || 1))), 0]);
// a delayed vibrato for the pitch macro: still for `wait` frames, then a cycle of 4×q frames (±amp/16 semitone)
function vib(wait, q, amp) { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); }
// waves: one cycle, n samples of 0..top
const wave = (n, top, f) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(top, Math.round(top * (0.5 + 0.5 * f(i / n))))));
const W = {
  sine: x => Math.sin(2 * Math.PI * x),
  tri: x => (x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4),
  saw: x => 1 - 2 * x,
  square: x => (x < 0.5 ? 1 : -1),
  pulse25: x => (x < 0.25 ? 1 : -1),
  organ: x => 0.62 * Math.sin(2 * Math.PI * x) + 0.26 * Math.sin(4 * Math.PI * x) + 0.18 * Math.sin(6 * Math.PI * x),
  reed: x => 0.55 * Math.sin(2 * Math.PI * x) + 0.3 * Math.sin(6 * Math.PI * x) + 0.2 * Math.sin(10 * Math.PI * x),
  voice: x => 0.5 * Math.sin(2 * Math.PI * x) + 0.35 * Math.sin(8 * Math.PI * x) * (x < 0.5 ? 1 : 0.4) + 0.2 * Math.sin(14 * Math.PI * x),
  soft: x => 0.8 * Math.sin(2 * Math.PI * x) + 0.2 * Math.sin(4 * Math.PI * x),
};
const fds = k => wave(64, 63, W[k]), n163 = k => wave(32, 15, W[k]);
const VIB_FDS = () => ({ tab: CS.FDS_MOD.slice(), depth: 10, rate: 36, rel: false, delay: 20 });
const P = [];
const add = (fam, cat, name, layers, p) => P.push({ fam, cat, name, p, layers: Array.isArray(layers) ? layers : [layers] });

/* ---------- 2A03 / MMC5 pulse (duty 0 12.5% · 1 25% · 2 50% · 3 75%) ---------- */
add('pulse', 'lead', 'Square Lead', L({ d: 2, vol: env({ peak: 14, sus: 11, decay: 8, release: 5 }) }), 72);
add('pulse', 'lead', 'Thin Lead', L({ d: 0, vol: env({ peak: 13, sus: 11, decay: 6, release: 4 }) }), 72);
add('pulse', 'lead', 'Vibrato Lead', L({ d: 1, vol: env({ peak: 14, sus: 12, decay: 6, release: 6 }), pit: vib(14, 3, 2) }), 72);
add('pulse', 'lead', 'Duty Wobble Lead', L({ vol: env({ peak: 13, sus: 11, decay: 6, release: 5 }), duty: M([2, 2, 1, 1, 0, 0, 1, 1], 0) }), 72);
add('pulse', 'lead', 'Soft Echo Lead', [L({ name: 'Soft', d: 1, vol: env({ peak: 10, sus: 8, decay: 6, release: 8 }) }), L({ from: 112, name: 'Accent', d: 2, vol: env({ peak: 15, sus: 11, decay: 8, release: 8 }) })], 72);
add('pulse', 'bass', 'Pulse Bass', L({ d: 2, vol: env({ peak: 15, sus: 12, decay: 4, release: 2 }) }), 40);
add('pulse', 'bass', 'Pluck Bass', L({ d: 1, vol: fall(15, 14, 1.4) }), 40);
add('pulse', 'keys', 'Pluck', L({ d: 1, vol: fall(15, 12, 1.6), duty: M([2, 1]) }), 72);
add('pulse', 'keys', 'Chip Piano', L({ vol: M([15, 13, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 4, 3, 2, 1, 0]), duty: M([2, 1]) }), 72);
add('pulse', 'bell', 'Chip Bell', L({ d: 0, vol: M([15, 12, 10, 9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), arp: M([12, 12, 0]) }), 84);
add('pulse', 'pad', 'Soft Pad', L({ d: 1, vol: env({ attack: 10, peak: 10, sus: 9, decay: 4, release: 16 }) }), 64);
add('pulse', 'pad', 'Chorus Pad', L({ vol: env({ attack: 8, peak: 10, sus: 9, decay: 4, release: 14 }), duty: M([1, 1, 1, 2, 2, 2], 0) }), 64);
add('pulse', 'brass', 'Brass Swell', L({ d: 2, vol: env({ attack: 6, peak: 14, sus: 12, decay: 4, release: 6 }), pit: M([-32, 8, 8, 8, 8]) }), 64);
add('pulse', 'arp', 'Major Arp', L({ d: 2, vol: env({ peak: 12, sus: 10, decay: 6, release: 6 }), arp: M([0, 4, 7], 0) }), 64);
add('pulse', 'arp', 'Minor Arp', L({ d: 2, vol: env({ peak: 12, sus: 10, decay: 6, release: 6 }), arp: M([0, 3, 7], 0) }), 64);
add('pulse', 'arp', 'Octave Arp', L({ d: 1, vol: env({ peak: 12, sus: 10, decay: 6, release: 6 }), arp: M([0, 12], 0) }), 64);
add('pulse', 'arp', 'Power Arp', L({ d: 1, vol: env({ peak: 12, sus: 10, decay: 6, release: 6 }), arp: M([0, 7, 12], 0) }), 64);
add('pulse', 'fx', 'Coin', L({ d: 1, vol: M([15, 15, 14, 14, 13, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, 0, 0, 5]) }), 83);
add('pulse', 'fx', 'Jump', L({ d: 2, vol: fall(14, 14, 1), pit: M([0, 12, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3]) }), 60);
add('pulse', 'fx', 'Laser', L({ d: 0, vol: fall(15, 16, 1), pit: M([0, -12, -16, -20, -24, -28, -32], 6) }), 84);
add('pulse', 'fx', 'Power Up', L({ d: 2, vol: env({ peak: 13, sus: 12, decay: 2, release: 4 }), arp: M([0, 4, 7, 12, 16, 19, 24, 28, 31, 36]) }), 60);

/* ---------- VRC6 pulse (duty 0-7: 1/16 to 8/16) ---------- */
add('vpulse', 'lead', 'VRC6 Square Lead', L({ d: 7, vol: env({ peak: 14, sus: 11, decay: 8, release: 5 }) }), 72);
add('vpulse', 'lead', 'VRC6 Thin Lead', L({ d: 1, vol: env({ peak: 14, sus: 12, decay: 6, release: 5 }) }), 72);
add('vpulse', 'lead', 'VRC6 PWM Lead', L({ vol: env({ peak: 14, sus: 12, decay: 6, release: 6 }), duty: M([2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 5, 5, 4, 4, 3, 3], 0), pit: vib(18, 3, 2) }), 72);
add('vpulse', 'pad', 'VRC6 PWM Pad', L({ vol: env({ attack: 12, peak: 11, sus: 10, decay: 4, release: 18 }), duty: M([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2], 0) }), 64);
add('vpulse', 'bass', 'VRC6 Bass', L({ d: 3, vol: env({ peak: 15, sus: 12, decay: 4, release: 2 }) }), 40);
add('vpulse', 'keys', 'VRC6 Pluck', L({ vol: fall(15, 14, 1.5), duty: M([5, 4, 3, 2]) }), 72);
add('vpulse', 'brass', 'VRC6 Brass', L({ d: 6, vol: env({ attack: 5, peak: 14, sus: 12, decay: 4, release: 6 }), pit: M([-24, 6, 6, 6, 6]) }), 64);
add('vpulse', 'arp', 'VRC6 Chord Arp', L({ d: 3, vol: env({ peak: 12, sus: 10, decay: 6, release: 6 }), arp: M([0, 4, 7, 12], 0) }), 64);

/* ---------- triangle (on or off: the volume macro only says how long) ---------- */
add('tri', 'bass', 'Tri Bass', L({ vol: M([15, 15, 0], -1, 2) }), 40);
add('tri', 'bass', 'Tri Staccato Bass', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 0]) }), 40);
add('tri', 'bass', 'Tri Blip Bass', L({ vol: M([15, 15, 0], -1, 2), pit: M([48, -24, -24]) }), 40);
add('tri', 'lead', 'Tri Flute', L({ vol: M([15, 15, 0], -1, 2), pit: vib(16, 3, 2) }), 72);
add('tri', 'kick', 'Tri Kick', L({ vol: M([15, 15, 15, 15, 15, 15, 0]), pit: M([64, -32, -32, -32, -24, -24]) }), 48);
add('tri', 'tom', 'Tri Tom', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0]), pit: M([0, -6, -6, -6, -6, -6, -6, -6, -6, -6]) }), 52);
add('tri', 'fx', 'Tri Zap', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 0]), pit: M([0, -24], 1) }), 84);

/* ---------- noise (the row is the period: #0 high, #F low; arp moves it; duty 1 the short, metallic loop) ---------- */
add('noise', 'kick', 'Noise Kick', L({ vol: M([15, 12, 9, 6, 4, 2, 1, 0]), arp: M([0, 1, 2, 3, 4]) }), 9);
add('noise', 'kick', 'Deep Kick', L({ vol: M([15, 14, 12, 10, 8, 6, 4, 3, 2, 1, 0]), arp: M([0, 1, 2, 3, 4, 5, 6]) }), 9);
add('noise', 'snare', 'Snare', L({ vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, 1, 1, 2]) }), 5);
add('noise', 'snare', 'Tight Snare', L({ vol: M([15, 12, 9, 7, 5, 3, 2, 1, 0]), arp: M([0, 1]) }), 5);
add('noise', 'snare', 'Clap', L({ vol: M([14, 5, 13, 4, 12, 10, 8, 6, 5, 4, 3, 2, 1, 0]) }), 4);
add('noise', 'hat', 'Closed Hat', L({ vol: M([10, 6, 3, 1, 0]) }), 1);
add('noise', 'hat', 'Open Hat', L({ vol: M([10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) }), 1);
add('noise', 'hat', 'Metal Hat', L({ vol: M([9, 6, 4, 2, 1, 0]), duty: M([1]) }), 2);
add('noise', 'cymbal', 'Crash', L({ vol: M([15, 14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]) }), 2);
add('noise', 'cymbal', 'Ride', L({ vol: M([9, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 0]), duty: M([1]) }), 3);
add('noise', 'tom', 'Noise Tom', L({ vol: M([14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 1, 2, 3, 4, 5, 6, 7]) }), 7);
add('noise', 'perc', 'Shaker', L({ vol: M([4, 7, 6, 4, 2, 1, 0]) }), 0);
add('noise', 'perc', 'Rim', L({ vol: M([13, 6, 2, 0]), duty: M([1]) }), 6);
add('noise', 'fx', 'Explosion', L({ vol: M([15, 15, 14, 13, 12, 11, 11, 10, 9, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), arp: M([0, 1, 2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 9]) }), 6);
add('noise', 'fx', 'Noise Riser', L({ vol: M([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], -1), arp: M([0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11]) }), 14);

/* ---------- VRC6 sawtooth ---------- */
add('saw', 'lead', 'Saw Lead', L({ vol: env({ peak: 13, sus: 11, decay: 8, release: 5 }), pit: vib(18, 3, 2) }), 72);
add('saw', 'bass', 'Saw Bass', L({ vol: env({ peak: 15, sus: 12, decay: 5, release: 2 }) }), 40);
add('saw', 'bass', 'Saw Pluck Bass', L({ vol: fall(15, 16, 1.3) }), 40);
add('saw', 'brass', 'Saw Brass', L({ vol: M([8, 10, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 6, 3, 1, 0], -1, 13), pit: M([-24, 6, 6, 6, 6]) }), 64);
add('saw', 'pad', 'Saw Pad', L({ vol: env({ attack: 14, peak: 10, sus: 9, decay: 4, release: 18 }) }), 64);
add('saw', 'keys', 'Saw Pluck', L({ vol: fall(14, 12, 1.6) }), 72);
add('saw', 'fx', 'Saw Drop', L({ vol: fall(14, 24, 1), pit: M([0, -4, -6, -8, -10, -12], 5) }), 72);

/* ---------- VRC7 FM (its 15 built-in sounds; patch 0 is a sound of the instrument's own) ---------- */
const fm = (cat, name, patch, sus, p, more) => add('fm', cat, name, L(Object.assign({ patch, sus, vol: M([15]) }, more || {})), p);
fm('pad', 'FM Violin', 1, true, 64, { pit: vib(20, 3, 1) });
fm('keys', 'FM Guitar', 2, false, 60);
fm('keys', 'FM Piano', 3, false, 64);
fm('lead', 'FM Flute', 4, true, 72, { pit: vib(16, 3, 1) });
fm('lead', 'FM Clarinet', 5, true, 64);
fm('lead', 'FM Oboe', 6, true, 72);
fm('brass', 'FM Trumpet', 7, true, 68);
fm('pad', 'FM Organ', 8, true, 64);
fm('brass', 'FM Horn', 9, true, 60);
fm('lead', 'FM Synth', 10, true, 72);
fm('keys', 'FM Harpsichord', 11, false, 64);
fm('bell', 'FM Vibraphone', 12, false, 72);
fm('bass', 'FM Synth Bass', 13, false, 40);
fm('bass', 'FM Wood Bass', 14, false, 40);
fm('lead', 'FM Electric Guitar', 15, true, 60);
fm('bass', 'FM Punch Bass', 0, false, 40, { custom: [0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02] });

/* ---------- FDS (a 64-step wave, the modulator for vibrato and FM) ---------- */
add('fds', 'lead', 'FDS Flute', L({ vol: env({ peak: 15, sus: 13, decay: 6, release: 6 }), fdsw: [fds('sine')], fmod: VIB_FDS() }), 72);
add('fds', 'lead', 'FDS Saw Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), fdsw: [fds('saw')], fmod: VIB_FDS() }), 72);
add('fds', 'lead', 'FDS Reed', L({ vol: env({ attack: 3, peak: 15, sus: 13, decay: 4, release: 5 }), fdsw: [fds('reed')] }), 68);
add('fds', 'pad', 'FDS Organ', L({ vol: env({ peak: 14, sus: 14, release: 6 }), fdsw: [fds('organ')] }), 64);
add('fds', 'pad', 'FDS Soft Pad', L({ vol: env({ attack: 14, peak: 13, sus: 12, decay: 4, release: 18 }), fdsw: [fds('soft')], fmod: { tab: CS.FDS_MOD.slice(), depth: 6, rate: 24, rel: false, delay: 24 } }), 64);
add('fds', 'bass', 'FDS Bass', L({ vol: env({ peak: 15, sus: 13, decay: 6, release: 3 }), fdsw: [fds('tri')] }), 40);
add('fds', 'bass', 'FDS Square Bass', L({ vol: fall(15, 20, 1.2), fdsw: [fds('square')] }), 40);
add('fds', 'bell', 'FDS FM Bell', L({ vol: M([15, 14, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]), fdsw: [fds('sine')], fmod: { tab: Array(32).fill(1), depth: 24, rate: 56, rel: true, delay: 0 } }), 72);
add('fds', 'fx', 'FDS Wobble', L({ vol: env({ peak: 15, sus: 14, release: 6 }), fdsw: [fds('saw')], fmod: { tab: CS.FDS_MOD.slice(), depth: 40, rate: 8, rel: false, delay: 0 } }), 60);

/* ---------- N163 (a 32-step wave of 0-15) ---------- */
add('n163', 'lead', 'N163 Square Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [n163('square')] }), 72);
add('n163', 'lead', 'N163 Saw Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [n163('saw')], pit: vib(18, 3, 2) }), 72);
add('n163', 'lead', 'N163 Voice', L({ vol: env({ attack: 4, peak: 15, sus: 13, decay: 4, release: 8 }), nw: [n163('voice')], pit: vib(18, 4, 1) }), 68);
add('n163', 'pad', 'N163 Organ', L({ vol: env({ peak: 14, sus: 14, release: 6 }), nw: [n163('organ')] }), 64);
add('n163', 'pad', 'N163 Soft Pad', L({ vol: env({ attack: 14, peak: 13, sus: 12, decay: 4, release: 18 }), nw: [n163('soft')] }), 64);
add('n163', 'bass', 'N163 Bass', L({ vol: env({ peak: 15, sus: 13, decay: 6, release: 3 }), nw: [n163('tri')] }), 40);
add('n163', 'keys', 'N163 Pluck', L({ vol: fall(15, 16, 1.5), nw: [n163('pulse25'), n163('soft')], duty: M([0, 0, 0, 1]) }), 72);
add('n163', 'bell', 'N163 Bell', L({ vol: M([15, 13, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [[8, 12, 15, 15, 13, 10, 8, 6, 9, 12, 13, 11, 7, 3, 1, 0, 1, 3, 6, 9, 10, 8, 5, 2, 2, 4, 7, 9, 8, 6, 5, 6]] }), 84);

/* ---------- GB wave (32 steps of 0-15; its level has only four steps: off, 25, 50, 100 %) ---------- */
const gbw = k => wave(32, 15, W[k]);
add('gbwave', 'bass', 'Wave Tri Bass', L({ vol: M([15, 15, 0], -1, 2), nw: [gbw('tri')] }), 40);
add('gbwave', 'bass', 'Wave Square Bass', L({ vol: M([15, 15, 15, 15, 15, 15, 10, 0], -1, 6), nw: [gbw('square')] }), 40);
add('gbwave', 'bass', 'Wave Saw Bass', L({ vol: M([15, 15, 15, 10, 10, 10, 0], -1, 3), nw: [gbw('saw')] }), 40);
add('gbwave', 'bass', 'Wave Pluck Bass', L({ vol: M([15, 15, 15, 15, 10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5, 0]), nw: [gbw('pulse25'), gbw('tri')], duty: M([0, 0, 1]) }), 40);
add('gbwave', 'lead', 'Wave Organ Lead', L({ vol: M([15, 15, 0], -1, 2), nw: [gbw('organ')], pit: vib(20, 3, 2) }), 72);
add('gbwave', 'lead', 'Wave Reed', L({ vol: M([10, 15, 15, 0], -1, 3), nw: [gbw('reed')], pit: vib(18, 4, 1) }), 68);
add('gbwave', 'pad', 'Wave Soft Pad', L({ vol: M([5, 5, 5, 10, 10, 10, 10, 15, 15, 10, 10, 10, 10, 5, 0], -1, 9), nw: [gbw('soft')] }), 64);
add('gbwave', 'keys', 'Wave E.Piano', L({ vol: M([15, 15, 15, 15, 10, 10, 10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5, 5, 5, 0]), nw: [gbw('voice'), gbw('sine')], duty: M([0, 0, 0, 1]) }), 72);
add('gbwave', 'bell', 'Wave Bell', L({ vol: M([15, 15, 15, 10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0]), nw: [[8, 15, 12, 4, 0, 3, 11, 15, 9, 2, 1, 7, 14, 13, 6, 1, 2, 9, 15, 11, 3, 0, 5, 12, 14, 8, 2, 3, 10, 13, 7, 4]] }), 84);
add('gbwave', 'kick', 'Wave Kick', L({ vol: M([15, 15, 15, 15, 15, 10, 10, 5, 0]), nw: [gbw('sine')], pit: M([96, -48, -32, -24, -24, -16, -16]) }), 36);
add('gbwave', 'fx', 'Wave Zap', L({ vol: M([15, 15, 15, 15, 15, 15, 15, 15, 10, 10, 5, 0]), nw: [gbw('saw')], pit: M([0, -24], 1) }), 84);

/* ---------- PC Engine (a 32-step wave of 0-31; CH5-6 can play noise, the layer's noi) ---------- */
const pce = k => wave(32, 31, W[k]);
add('pcewave', 'lead', 'PCE Square Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [pce('square')] }), 72);
add('pcewave', 'lead', 'PCE Saw Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [pce('saw')], pit: vib(18, 3, 2) }), 72);
add('pcewave', 'lead', 'PCE Voice', L({ vol: env({ attack: 4, peak: 15, sus: 13, decay: 4, release: 8 }), nw: [pce('voice')], pit: vib(18, 4, 1) }), 68);
add('pcewave', 'lead', 'PCE Reed', L({ vol: env({ attack: 3, peak: 14, sus: 12, decay: 4, release: 6 }), nw: [pce('reed')], pit: vib(20, 4, 1) }), 68);
// Vector Bloom's lead (the PCE demo): a quarter pulse that rounds off as it sings, a late vibrato; Lift from velocity 112
const BLOOM_W = [[31, 31, 31, 31, 31, 31, 31, 31, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [25, 26, 27, 28, 29, 30, 31, 31, 31, 31, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5],
  [16, 22, 27, 30, 31, 30, 29, 27, 26, 26, 26, 27, 27, 27, 24, 20, 16, 11, 7, 4, 4, 4, 5, 5, 5, 4, 2, 1, 0, 1, 4, 9]];
const bloomVib = w => M([...Array(w).fill(0), 2, 2, 1, -1, -2, -2, -2, -2, -1, 1, 2, 2], w);
add('pcewave', 'lead', 'PCE Bloom Lead', [
  L({ name: 'Soft', vol: M([8, 10, 11, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 9), nw: BLOOM_W.map(w => w.slice()), duty: M([0, 1, 1, 2]), pit: bloomVib(24) }),
  L({ from: 112, name: 'Lift', vol: M([12, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], -1, 9), nw: BLOOM_W.map(w => w.slice()), duty: M([0, 0, 1, 1, 2]), pit: bloomVib(20) }),
], 72);
P[P.length - 1].genre = 'demoscene';   // (Vector Bloom's: a demoscene song)
add('pcewave', 'bass', 'PCE Tri Bass', L({ vol: env({ peak: 15, sus: 14, decay: 4, release: 2 }), nw: [pce('tri')] }), 40);
add('pcewave', 'bass', 'PCE Pulse Bass', L({ vol: env({ peak: 15, sus: 12, decay: 6, release: 2 }), nw: [pce('pulse25')] }), 40);
add('pcewave', 'bass', 'PCE Slap Bass', L({ vol: fall(15, 20, 1.2), nw: [pce('square'), pce('tri')], duty: M([0, 0, 1]) }), 40);
add('pcewave', 'pad', 'PCE Organ', L({ vol: env({ peak: 14, sus: 14, release: 6 }), nw: [pce('organ')] }), 64);
add('pcewave', 'pad', 'PCE Soft Pad', L({ vol: env({ attack: 14, peak: 13, sus: 12, decay: 4, release: 18 }), nw: [pce('soft')], pit: vib(24, 5, 1) }), 64);
add('pcewave', 'keys', 'PCE Piano', L({ vol: fall(15, 30, 1.6), nw: [pce('pulse25'), pce('soft')], duty: M([0, 0, 0, 1]) }), 72);
add('pcewave', 'bell', 'PCE Bell', L({ vol: M([15, 13, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [[16, 31, 25, 8, 0, 6, 22, 31, 18, 4, 2, 14, 29, 27, 12, 2, 4, 19, 31, 23, 6, 0, 10, 25, 29, 17, 4, 6, 21, 27, 15, 8]] }), 84);
add('pcewave', 'brass', 'PCE Saw Brass', L({ vol: env({ attack: 5, peak: 14, sus: 12, decay: 4, release: 6 }), nw: [pce('saw')], pit: M([-32, 8, 8, 8, 8]) }), 64);
add('pcewave', 'arp', 'PCE Chord Arp', L({ vol: env({ peak: 13, sus: 11, decay: 6, release: 6 }), nw: [pce('pulse25')], arp: M([0, 4, 7], 0) }), 64);
add('pcewave', 'kick', 'PCE Kick', L({ vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [pce('sine')], pit: M([96, -48, -32, -24, -24, -16, -16]) }), 36);
add('pcewave', 'snare', 'PCE Noise Snare', L({ noi: true, vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -2, -2, -4]) }), 76);
add('pcewave', 'hat', 'PCE Noise Hat', L({ noi: true, vol: M([10, 6, 3, 1, 0]) }), 96);
add('pcewave', 'cymbal', 'PCE Crash', L({ noi: true, vol: M([15, 14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0]) }), 90);
add('pcewave', 'fx', 'PCE Laser', L({ vol: fall(15, 16, 1), nw: [pce('saw')], pit: M([0, -12, -16, -20, -24, -28, -32], 6) }), 84);

/* ---------- 5B (tone 1 · noise 2 · envelope 4; the envelope's shape and speed make the buzz) ---------- */
add('ay', 'lead', '5B Square Lead', L({ ay: 1, vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }) }), 72);
add('ay', 'lead', '5B Vibrato Lead', L({ ay: 1, vol: env({ attack: 3, peak: 14, sus: 12, decay: 4, release: 6 }), pit: vib(16, 3, 2) }), 72);
add('ay', 'bass', '5B Buzz Bass', L({ ay: 4, env: 10, envX: 0, vol: M([15]) }), 40);
add('ay', 'bass', '5B Saw Buzz', L({ ay: 4, env: 8, envX: 0, vol: M([15]) }), 40);
add('ay', 'lead', '5B Buzz Lead', L({ ay: 5, env: 10, envX: 1, vol: M([15]) }), 60);
add('ay', 'arp', '5B Chord Arp', L({ ay: 1, vol: env({ peak: 13, sus: 11, decay: 6, release: 6 }), arp: M([0, 4, 7], 0) }), 64);
add('ay', 'kick', '5B Kick', L({ ay: 3, np: 20, vol: fall(15, 8, 1.2), pit: M([48, -24, -24, -24, -24]), duty: M([3, 3, 1]) }), 36);
add('ay', 'snare', '5B Snare', L({ ay: 2, np: 6, vol: fall(15, 12, 1.3) }), 60);
add('ay', 'hat', '5B Hat', L({ ay: 2, np: 1, vol: M([12, 8, 4, 2, 0]) }), 60);

// the FM and PSG families are shared by two machines whose sounds differ (VRC7 / OPLL patches, 5B / PSG names):
// everything so far is the Famicom's; the MSX's own follow (the list shows a project only its machine's, CS.presetsFor)
for (const p of P) if (p.fam === 'fm' || p.fam === 'ay') p.hw = 'fc';
const msx = (fam, cat, name, layers, p) => { add(fam, cat, name, layers, p); P[P.length - 1].hw = 'msx'; };

/* ---------- MSX SCC (32 steps of a signed byte, kept as 0-255) ---------- */
const scc = k => wave(32, 255, W[k]);
msx('sccwave', 'lead', 'SCC Square Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [scc('square')] }), 72);
msx('sccwave', 'lead', 'SCC Saw Lead', L({ vol: env({ peak: 15, sus: 12, decay: 8, release: 5 }), nw: [scc('saw')], pit: vib(18, 3, 2) }), 72);
msx('sccwave', 'lead', 'SCC Voice', L({ vol: env({ attack: 4, peak: 15, sus: 13, decay: 4, release: 8 }), nw: [scc('voice')], pit: vib(18, 4, 1) }), 68);
msx('sccwave', 'lead', 'SCC Reed', L({ vol: env({ attack: 3, peak: 14, sus: 12, decay: 4, release: 6 }), nw: [scc('reed')], pit: vib(20, 4, 1) }), 68);
msx('sccwave', 'lead', 'SCC Thin Pulse', L({ vol: env({ peak: 14, sus: 11, decay: 6, release: 4 }), nw: [wave(32, 255, x => (x < 0.125 ? 1 : -1))] }), 76);
msx('sccwave', 'bass', 'SCC Tri Bass', L({ vol: env({ peak: 15, sus: 14, decay: 4, release: 2 }), nw: [scc('tri')] }), 40);
msx('sccwave', 'bass', 'SCC Pulse Bass', L({ vol: env({ peak: 15, sus: 12, decay: 6, release: 2 }), nw: [scc('pulse25')] }), 40);
msx('sccwave', 'bass', 'SCC Slap Bass', L({ vol: fall(15, 20, 1.2), nw: [scc('square'), scc('tri')], duty: M([0, 0, 1]) }), 40);
msx('sccwave', 'pad', 'SCC Organ', L({ vol: env({ peak: 14, sus: 14, release: 6 }), nw: [scc('organ')] }), 64);
msx('sccwave', 'pad', 'SCC Soft Pad', L({ vol: env({ attack: 14, peak: 13, sus: 12, decay: 4, release: 18 }), nw: [scc('soft')], pit: vib(24, 5, 1) }), 64);
msx('sccwave', 'pad', 'SCC Strings', L({ vol: env({ attack: 10, peak: 13, sus: 12, decay: 4, release: 14 }), nw: [wave(32, 255, x => 0.7 * (1 - 2 * x) + 0.3 * Math.sin(4 * Math.PI * x))], pit: vib(14, 4, 1) }), 64);
msx('sccwave', 'keys', 'SCC Piano', L({ vol: fall(15, 30, 1.6), nw: [scc('pulse25'), scc('soft')], duty: M([0, 0, 0, 1]) }), 72);
msx('sccwave', 'bell', 'SCC Bell', L({ vol: M([15, 13, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [wave(32, 255, x => 0.6 * Math.sin(2 * Math.PI * x) + 0.4 * Math.sin(2 * Math.PI * 3.5 * x))] }), 76);
msx('sccwave', 'brass', 'SCC Saw Brass', L({ vol: env({ attack: 5, peak: 14, sus: 12, decay: 4, release: 6 }), nw: [scc('saw')], pit: M([-32, 8, 8, 8, 8]) }), 64);
msx('sccwave', 'arp', 'SCC Chord Arp', L({ vol: env({ peak: 13, sus: 11, decay: 6, release: 6 }), nw: [scc('pulse25')], arp: M([0, 4, 7], 0) }), 64);
msx('sccwave', 'kick', 'SCC Kick', L({ vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [scc('sine')], pit: M([96, -48, -32, -24, -24, -16, -16]) }), 36);
msx('sccwave', 'tom', 'SCC Tom', L({ vol: fall(15, 16, 1.2), nw: [scc('sine')], pit: M([32, -8, -8, -8, -6, -6, -4, -4]) }), 52);
msx('sccwave', 'fx', 'SCC Laser', L({ vol: fall(15, 16, 1), nw: [scc('saw')], pit: M([0, -12, -16, -20, -24, -28, -32], 6) }), 84);

/* ---------- MSX FM (the OPLL's 15 built-in sounds; patch 0 is the instrument's own) ---------- */
const om = (cat, name, patch, sus, p, more) => msx('fm', cat, name, L(Object.assign({ patch, sus, vol: M([15]) }, more || {})), p);
om('pad', 'FM Violin', 1, true, 64, { pit: vib(20, 3, 1) });
om('keys', 'FM Guitar', 2, false, 60);
om('keys', 'FM Piano', 3, false, 64);
om('lead', 'FM Flute', 4, true, 72, { pit: vib(16, 3, 1) });
om('lead', 'FM Clarinet', 5, true, 64);
om('lead', 'FM Oboe', 6, true, 72);
om('brass', 'FM Trumpet', 7, true, 68);
om('pad', 'FM Organ', 8, true, 64);
om('brass', 'FM Horn', 9, true, 60);
om('lead', 'FM Synth', 10, true, 72);
om('keys', 'FM Harpsichord', 11, false, 64);
om('bell', 'FM Vibraphone', 12, false, 72);
om('bass', 'FM Synth Bass', 13, false, 40);
om('bass', 'FM Wood Bass', 14, false, 40);
om('lead', 'FM Electric Guitar', 15, true, 60);
om('bass', 'FM Punch Bass', 0, false, 40, { custom: [0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02] });

/* ---------- MSX PSG (the 5B's sibling: the same tone, noise and envelope) ---------- */
for (const p of P.filter(x => x.fam === 'ay' && x.hw === 'fc')) P.push({ fam: 'ay', cat: p.cat, name: p.name.replace(/^5B /, 'PSG '), p: p.p, layers: CS.clone(p.layers), hw: 'msx' });
for (const p of P.filter(x => x.fam === 'ay' && x.hw === 'fc')) P.push({ fam: 'ay', cat: p.cat, name: p.name.replace(/^5B /, 'PSG '), p: p.p, layers: CS.clone(p.layers), hw: 'bubble' });   // (the bubble-memory board's two AYs)

/* ---------- MSX rhythm (the note's row is the drum; the instrument sets its volume, the zones by velocity) ---------- */
msx('opllr', 'kick', 'Rhythm Kick', L({ vol: M([15]) }), 4);
msx('opllr', 'snare', 'Rhythm Snare', L({ vol: M([14]) }), 3);
msx('opllr', 'tom', 'Rhythm Tom', L({ vol: M([14]) }), 2);
msx('opllr', 'hat', 'Rhythm Hat', [L({ vol: M([10]) }), L({ from: 112, name: 'Accent', vol: M([13]) })], 0);
msx('opllr', 'cymbal', 'Rhythm Cymbal', L({ vol: M([13]) }), 1);
msx('opllr', 'perc', 'Rhythm Velocity Kit', [L({ name: 'Ghost', vol: M([7]) }), L({ from: 64, name: 'Normal', vol: M([12]) }), L({ from: 104, name: 'Accent', vol: M([15]) })], 3);

/* ---------- the OPN family's SSG (the same tone, noise and envelope again; one list for the three machines) ---------- */
const OPN = ['pc88', 'pc98', 'aes'];
for (const p of P.filter(x => x.fam === 'ay' && x.hw === 'fc')) P.push({ fam: 'ay', cat: p.cat, name: p.name.replace(/^5B /, 'SSG '), p: p.p, layers: CS.clone(p.layers), hw: OPN });

/* ---------- the OPNA's rhythm section (PC-98): the row is the drum (BD SD TOP HH TOM RIM, CS.RHY6), the instrument its level ---------- */
const opna = (cat, name, layers, p) => { add('opnar', cat, name, layers, p); P[P.length - 1].hw = 'pc98'; };
opna('kick', 'OPNA Kick', L({ vol: M([15]) }), 5);
opna('snare', 'OPNA Snare', L({ vol: M([14]) }), 4);
opna('perc', 'OPNA Rim', L({ vol: M([13]) }), 3);
opna('tom', 'OPNA Tom', L({ vol: M([14]) }), 2);
opna('cymbal', 'OPNA Top', L({ vol: M([12]) }), 1);
opna('hat', 'OPNA Hat', [L({ vol: M([10]) }), L({ from: 112, name: 'Accent', vol: M([13]) })], 0);
opna('perc', 'OPNA Velocity Kit', [L({ name: 'Ghost', vol: M([7]) }), L({ from: 64, name: 'Normal', vol: M([12]) }), L({ from: 104, name: 'Accent', vol: M([15]) })], 4);

/* ---------- the K005289 (the bubble-memory board): the PCE's waves at its 4 bits (0-15), without the PCE's noise ---------- */
for (const p of P.filter(x => x.fam === 'pcewave' && !x.layers.some(l => l.noi))) P.push({ fam: 'kwave', cat: p.cat, name: p.name.replace(/^PCE /, 'K5 '), p: p.p, layers: CS.clone(p.layers).map(l => Object.assign(l, l.nw ? { nw: l.nw.map(w => w.map(v => v >> 1)) } : {})), hw: 'bubble' });

CS.PRESETS = P;
// the presets a project of the machine `hw` can use for a family (a preset's hw: one machine, or a list of them)
CS.presetsFor = (fam, hw) => { const H = Array.isArray(hw) ? hw : [hw || 'fc']; return P.filter(p => p.fam === fam && (!p.hw || [].concat(p.hw).some(x => H.includes(x)))); };   // hw: one, or a stack's list
CS.PRESET_CATS = ['lead', 'bass', 'pad', 'keys', 'bell', 'brass', 'arp', 'kick', 'snare', 'hat', 'cymbal', 'tom', 'perc', 'fx'];
/* the genres the library is sorted by (12-16 こあ: by genre first, the everyday sounds as Generic): a preset's genre, or
   Generic when it has none. The songs' own sounds (js/core/presets-demo.js) take their song's genre; the order here is the
   order of the dialog's genre tabs (translated: pg_<genre>) */
CS.PRESET_GENRES = ['edm', 'dubstep', 'house', 'electronica', 'breaks', 'demoscene', 'citypop', 'game', 'generic'];
CS.presetGenre = p => (p && p.genre && CS.PRESET_GENRES.includes(p.genre) ? p.genre : 'generic');
// a preset made an instrument of the project (a copy, with a colour of the list)
CS.presetInst = (proj, pr, look) => ({ name: pr.name, kind: pr.fam, color: CS.COLORS[proj.insts.length % CS.COLORS.length], layers: pr.fam === 'brr' || pr.fam === 'paula' || pr.fam === 'vag' ? CS.spcLayers(proj, pr.layers, look, pr.fam) : CS.clone(pr.layers) });
/* a preset heard offline on a channel of the project (the library's pictures, inst.js / presetlib.js): one note held ms,
   then let go, on a song of its own (the song's sound settings kept: the SFC's echo, the PS1's reverb, the AMG's LED, the
   BBL's filter; not its mixer or automation). Returns the renderer loaded and the length; the caller renders it in pieces. */
CS.presetHearMs = pr => (['pad', 'brass'].includes(pr.cat) || pr.long ? 1100 : 700);
CS.presetRun = (proj, chId, pr, vel, sr) => {
  const q = Object.assign({}, proj); q.pcm = (proj.pcm || []).map(e => e);
  q.insts = [CS.presetInst(q, pr)];
  const ms = CS.presetHearMs(pr), from = (proj.songs && proj.songs[0]) || {}, s = CS.newSong('hear');
  for (const k of ['t16', 'bar', 'dspEcho', 'psxRev', 'led', 'bflt']) if (from[k] != null) s[k] = from[k];
  s.loop = -1; s.len = 6 * 16 * 4; s.tracks = { [chId]: { notes: [{ t: 0, d: Math.max(1, Math.round(ms / 1000 * CS.FPS)), p: pr.p != null ? pr.p : 60, v: vel || 100, i: 0 }] } };
  q.songs = [s];
  const C = CS.compile(q, s), r = new CS.Renderer(sr || 16000, 512); r.setProject(q);
  r.seq.load(C); r.seq.start(0);
  // (a stereo machine is heard on both sides: the picture is their middle, or the left alone where the S-DSP / SPU's surround
  // turns the right over and the middle would cancel)
  return { r, secs: ms / 1000 + 0.55, two: !!r.stereo, sur: pr.layers.some(x => x.spc && x.spc.sur) };
};
// the run's sound in one go (the library's helpers): mono, as the picture takes it
CS.presetSound = (run, sr) => {
  const N = Math.round(run.secs * sr), L = new Float32Array(N), R = run.two ? new Float32Array(N) : null;
  for (let i = 0; i < N; i += 512) run.r.render(L, Math.min(512, N - i), i, R);
  if (R && !run.sur) for (let i = 0; i < N; i++) L[i] = (L[i] + R[i]) * 0.5;
  if (run.r.free) run.r.free();
  return L;
};
/* the library's picture of a preset from its sound (CS.presetRun rendered): the envelope (peak and RMS, `cols` columns) and
   the scope (a few cycles where the sound has settled, or a drum's first strike), the note-off as a share of the length */
CS.presetPicture = (o, sr, pr, secs, cols) => {
  const N = o.length, COLS = cols || 120, pk = new Float32Array(COLS), rm = new Float32Array(COLS); let top = 0;
  for (let x = 0; x < COLS; x++) {
    const a = Math.floor(x * N / COLS), b = Math.max(a + 1, Math.floor((x + 1) * N / COLS)); let m = 0, q = 0;
    for (let i = a; i < b; i++) { const v = o[i] < 0 ? -o[i] : o[i]; if (v > m) m = v; q += o[i] * o[i]; }
    pk[x] = m; rm[x] = Math.sqrt(q / (b - a)); if (m > top) top = m;
  }
  // (the chip's DC settling in the output's high-pass makes the first few ms jump: the scale follows the sound after it)
  let rest = 0; for (let x = 2; x < COLS; x++) if (pk[x] > rest) rest = pk[x]; if (rest > top * 0.2) top = rest;
  const drum = ['kick', 'snare', 'hat', 'cymbal', 'tom', 'perc'].includes(pr.cat), at0 = Math.floor((drum ? 0 : 0.16) * sr), len = Math.floor((drum ? 0.09 : 0.03) * sr);
  let at = at0; if (!drum) for (let i = at0 + 1; i < Math.min(N - len, at0 + Math.floor(0.02 * sr)); i++) if (o[i - 1] <= 0 && o[i] > 0) { at = i; break; }
  return { pk, rm, top, sc: o.slice(at, at + len), off: CS.presetHearMs(pr) / 1000 / secs, secs };
};
/* an S-DSP (or Paula) preset's layers for a project: each sample named by its kit id (smpKit) found in the project's library, or
   (unless look: only to hear it) put there from the SFC's set (a kit preset: the drums it reaches, in order) */
CS.spcLayers = (proj, layers, look, fam) => {   // (fam 'paula': the Amiga's set, CS.amigaKit; 'vag': the PS1's, CS.psxKit)
  const Ls = CS.clone(layers), lib = proj.pcm || (look ? [] : (proj.pcm = [])), K = fam === 'vag' && CS.psxKit ? CS.psxKit() : fam === 'paula' && CS.amigaKit ? CS.amigaKit() : CS.sfcKit ? CS.sfcKit() : [];
  const W = (CS.SFC_WAVES || []).concat(CS.PSX_WAVES || []);
  for (const L of Ls) {
    const S = L.spc; if (!S) continue; const k = S.smpKit; delete S.smpKit; if (!k) continue;
    let i = lib.findIndex(e => e.kit === k);
    if (i < 0 && !look) {
      if (S.kit) { const at = K.findIndex(e => e.kit === k); for (const e of K.slice(at).filter(e => !W.includes(e.kit))) if (!lib.some(x => x.kit === e.kit)) lib.push(Object.assign({}, e)); }
      else { const e = K.find(x => x.kit === k); if (e) lib.push(Object.assign({}, e)); }
      i = lib.findIndex(e => e.kit === k);
    }
    S.smp = Math.max(0, i);
  }
  return Ls;
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
