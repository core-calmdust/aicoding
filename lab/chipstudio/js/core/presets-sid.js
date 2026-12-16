/* BIT8YTE — presets for the SID (sid: the C64), made for this project in the ways the chip is known for: the pulse
   width swept, the resonant filter swept by the note, the wave table (the duty macro: noise for a frame or two, then a
   pulse or a triangle falling in pitch: the drums), chords spun at 50-60 Hz, the gate let go and taken again by the
   volume macro (a stutter). Pushed onto CS.PRESETS (presets.js loads first). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
const S = o => Object.assign({}, CS.SID_DEF, o);
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
const out = [];
const add = (cat, name, layers, p) => out.push({ fam: 'sid', cat, name, p, layers: Array.isArray(layers) ? layers : [layers] });
const V = (sid, o) => L(Object.assign({ sid: S(sid), vol: M([15]) }, o || {}));
// ---- bass ----
add('bass', 'Filter bass', V({ w: 2, a: 0, d: 9, s: 6, r: 3, flt: 1, fmode: 1, fc: 640, fcs: -8, res: 10 }), 36);
add('bass', 'Acid bass', [V({ w: 2, a: 0, d: 7, s: 2, r: 2, flt: 1, fmode: 1, fc: 900, fcs: -22, res: 14 }), L({ from: 112, name: 'Accent', sid: S({ w: 2, a: 0, d: 7, s: 4, r: 2, flt: 1, fmode: 1, fc: 1500, fcs: -36, res: 15 }), vol: M([15]) })], 36);
add('bass', 'Pulse bass', V({ w: 4, a: 0, d: 8, s: 8, r: 2, pw: 1100, pwd: 300, pws: 40 }), 36);
add('bass', 'Thump bass', V({ w: 1, a: 0, d: 8, s: 9, r: 2 }, { duty: M([4, 1]), arp: M([12, 0]) }), 36);
// ---- leads ----
add('lead', 'PWM lead', [V({ w: 4, a: 0, d: 8, s: 10, r: 6, pw: 1600, pwd: 900, pws: 96 }, { pit: vib(18, 3, 2) }), L({ from: 112, name: 'Accent', sid: S({ w: 4, a: 0, d: 8, s: 12, r: 6, pw: 1600, pwd: 900, pws: 96 }), vol: M([15]), arp: M([12, 12, 0]), pit: vib(14, 3, 3) })], 72);
add('lead', 'Saw lead', V({ w: 2, a: 1, d: 8, s: 11, r: 6 }, { pit: vib(20, 3, 2) }), 72);
add('lead', 'Square lead', V({ w: 4, a: 0, d: 6, s: 12, r: 5, pw: 2048 }, { pit: vib(16, 4, 2) }), 72);
add('lead', 'Filter lead', V({ w: 2, a: 0, d: 9, s: 10, r: 6, flt: 1, fmode: 2, fc: 300, fcs: 10, res: 9 }, { pit: vib(22, 3, 2) }), 72);
add('lead', 'Glide lead', V({ w: 4, a: 0, d: 8, s: 11, r: 6, pw: 1300, pwd: 500, pws: 64 }, { pit: M([-48, -32, -16, -8, 0], -1) }), 72);
// ---- arpeggios ----
add('arp', 'Chord arp', V({ w: 4, a: 0, d: 6, s: 7, r: 4, pw: 1200, pwd: 400, pws: 80 }, { cspd: 1, arp: M([0, 4, 7], 0) }), 60);
add('arp', 'Minor arp', V({ w: 4, a: 0, d: 6, s: 7, r: 4, pw: 1200, pwd: 400, pws: 80 }, { arp: M([0, 3, 7], 0) }), 60);
add('arp', 'Octave arp', V({ w: 2, a: 0, d: 7, s: 6, r: 4 }, { arp: M([0, 12], 0) }), 60);
add('arp', 'Wave arp', V({ w: 4, a: 0, d: 7, s: 6, r: 4, pw: 900 }, { duty: M([4, 2], 0), arp: M([0, 12, 7, 19], 0) }), 60);
// ---- keys and plucks ----
add('keys', 'Pulse pluck', V({ w: 4, a: 0, d: 6, s: 0, r: 5, pw: 1000 }), 60);
add('keys', 'Soft keys', V({ w: 1, a: 0, d: 8, s: 4, r: 6 }, { duty: M([4, 1]) }), 60);
add('keys', 'Stutter keys', V({ w: 4, a: 0, d: 4, s: 12, r: 1, pw: 1400 }, { vol: M([15, 15, 0, 15, 15, 0, 15, 0, 15, 0, 0], -1) }), 60);
// ---- pads and brass ----
add('pad', 'Pulse pad', V({ w: 4, a: 8, d: 8, s: 12, r: 8, pw: 1400, pwd: 1000, pws: 140 }, { pit: vib(30, 5, 1) }), 60);
add('pad', 'Filter pad', V({ w: 2, a: 9, d: 8, s: 12, r: 8, flt: 1, fmode: 1, fc: 120, fcs: 3, res: 6 }), 60);
add('brass', 'Saw brass', V({ w: 2, a: 3, d: 8, s: 10, r: 6, flt: 1, fmode: 1, fc: 380, fcs: 14, res: 4 }), 60);
// ---- drums: the wave table (noise first, then a tone falling) ----
add('kick', 'Kick', V({ w: 4, a: 0, d: 7, s: 0, r: 0, pw: 2048 }, { duty: M([8, 4]), arp: M([24, 0, -5, -9, -12, -14, -16, -18], -1) }), 36);
add('kick', 'Deep kick', V({ w: 1, a: 0, d: 8, s: 0, r: 0 }, { duty: M([8, 1]), arp: M([30, 0, -4, -8, -11, -13, -15, -17, -18, -19], -1) }), 36);
add('snare', 'Snare', V({ w: 8, a: 0, d: 8, s: 0, r: 0 }, { duty: M([8, 4, 8]), arp: M([24, 6, 30]) }), 48);
add('snare', 'Clap', V({ w: 8, a: 0, d: 5, s: 10, r: 0 }, { vol: M([15, 0, 15, 0, 15, 15, 15, 0]), arp: M([36]) }), 48);
add('hat', 'Hat', [V({ w: 8, a: 0, d: 4, s: 0, r: 0 }, { arp: M([48]) }), L({ from: 112, name: 'Open', sid: S({ w: 8, a: 0, d: 7, s: 0, r: 0 }), vol: M([15]), arp: M([48]) })], 60);
add('tom', 'Tom', V({ w: 1, a: 0, d: 8, s: 0, r: 0 }, { duty: M([8, 1]), arp: M([24, 0, -1, -2, -3, -4, -5, -6, -7, -8], -1) }), 45);
add('perc', 'Blip', V({ w: 4, a: 0, d: 3, s: 0, r: 0, pw: 600 }, { arp: M([24, 12, 0]) }), 72);
// ---- effects ----
add('fx', 'Zap', V({ w: 2, a: 0, d: 9, s: 0, r: 0 }, { duty: M([8, 2]), pit: M([0, -16], 1) }), 84);
add('fx', 'Laser', V({ w: 4, a: 0, d: 8, s: 0, r: 0, pw: 600 }, { pit: M([-24], 0) }), 96);
if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
