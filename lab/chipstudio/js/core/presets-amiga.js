/* BIT8YTE — presets for Paula (paula: the Amiga), made for this project from the samples of the Amiga's library
   (CS.amigaKit: the drums, and spc.js's instruments taken down to 8 / 16 kHz), each named by its kit id (smpKit) so it
   finds its sample in any library: a project without it is given it when the preset is taken. Paula has no envelope:
   the volume macro is one (as the trackers' volume column and their Cxx), with a release part that fades the note;
   the tracker tricks as macros: the vibrato (4xy), the 0xy arpeggio, the volume slide, the retrigger (E9x) as a stutter. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
// a held level with a release: the attack (or decay) to a level kept while the key is down, then the fade to 0
const hold = (a, rel) => M(a.concat(rel), a.length - 1, a.length);
const fall = (top, n) => M(Array.from({ length: n + 1 }, (_, i) => Math.round(top * (1 - i / n))));
const out = [];
const add = (cat, name, layers, p) => out.push({ fam: 'paula', hw: 'amiga', cat, name, p, layers: Array.isArray(layers) ? layers : [layers] });
const V = (k, o, spc) => L(Object.assign({ spc: Object.assign({}, CS.SPC_DEF, { smpKit: k }, spc || {}), vol: M([15]) }, o || {}));
const REL = [10, 7, 4, 2, 1, 0];
// ---- leads ----
add('lead', 'Square lead', V('sfc_sq', { vol: hold([15, 14, 13, 12], REL), pit: vib(18, 3, 2) }), 72);
add('lead', 'Pulse lead', [V('sfc_p25', { vol: hold([15, 14, 13, 12], REL), pit: vib(18, 3, 2) }), L({ from: 112, name: 'Accent', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'sfc_p12' }), vol: hold([15, 15, 14, 13], REL), arp: M([12, 0]), pit: vib(14, 3, 2) })], 72);
add('lead', 'Saw lead', V('sfc_saw', { vol: hold([15, 14, 13, 13], REL), pit: vib(20, 3, 2) }), 67);
add('lead', 'Flute', V('sfc_flt', { vol: hold([8, 11, 13, 14, 14], REL), pit: vib(16, 4, 2) }), 74);
add('lead', 'Sine whistle', V('sfc_sine', { vol: hold([12, 14, 15], REL), pit: vib(12, 4, 3) }), 79);
add('lead', 'Slide lead', V('sfc_sq', { vol: hold([15, 14, 13, 12], REL), pit: M([-48, 16, 12, 8, 6, 4, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18) }), 72);
// ---- bass ----
add('bass', 'Synth bass', V('sfc_bas', { vol: hold([15, 15, 14, 13, 12], [8, 4, 1, 0]) }), 36);
add('bass', 'Pluck bass', V('sfc_bas', { vol: M([15, 14, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }), 36);
add('bass', 'Sub bass', V('sfc_sub', { vol: hold([15, 15, 15], [10, 6, 3, 0]) }), 36);
add('bass', 'Square bass', V('sfc_sq', { vol: M([15, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) }), 36);
// ---- pads ----
add('pad', 'Strings', V('sfc_str', { vol: hold([4, 6, 8, 10, 11, 12, 13, 13], [10, 8, 6, 4, 3, 2, 1, 0]) }), 60);
add('pad', 'Slow strings', V('sfc_str', { vol: hold([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], [11, 9, 7, 5, 4, 3, 2, 1, 0]) }), 60);
add('pad', 'Choir', V('sfc_vox', { vol: hold([5, 8, 10, 12, 13], [10, 8, 6, 4, 2, 1, 0]) }), 60);
add('pad', 'Warm pad', V('sfc_pad', { vol: hold([3, 5, 7, 9, 11, 12, 13], [10, 8, 6, 4, 2, 1, 0]) }), 60);
// ---- keys ----
add('keys', 'E.Piano', [V('sfc_ep', { vol: fall(13, 26) }), L({ from: 100, name: 'Hard', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'sfc_ep' }), vol: fall(15, 30) })], 60);
add('keys', 'Pluck', V('sfc_plk', { vol: M([15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) }), 60);
add('keys', 'Mallet', V('sfc_mlt', { vol: M([15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]) }), 72);
add('keys', 'Soft keys', V('sfc_tri', { vol: fall(14, 20) }), 72);
// ---- bells (high, soft: the 2nd and 3rd only) ----
add('bell', 'Glass ping', V('sfc_gls', { vol: M([15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]) }), 84);
add('bell', 'Glass grain', V('sfc_gls', { vol: M([15, 10, 6, 3, 1, 0]), arp: M([0, 12], 0) }), 84);
// ---- brass ----
add('brass', 'Brass', V('sfc_brs', { vol: hold([9, 12, 14, 15, 14], REL), pit: vib(20, 3, 2) }), 60);
add('brass', 'Brass stab', V('sfc_brs', { vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 1, 0]) }), 60);
// ---- arpeggios (the tracker's 0xy: the chord spun a frame a step) ----
add('arp', 'Chord arp', V('sfc_p25', { vol: hold([15, 14, 13, 12], REL), cspd: 1 }), 72);
add('arp', 'Stutter arp', V('sfc_sq', { vol: M([15, 15, 0, 13, 13, 0, 11, 0, 9, 0, 0]), cspd: 1 }), 72);
// ---- drums (a kit on one channel: the note picks the sample) ----
add('perc', 'Drum kit', V('kick', { vol: M([15]) }, { kit: 1 }), 36);
add('kick', 'Kick', V('kick'), 60);
add('kick', 'Punch kick', V('punch'), 60);
add('snare', 'Snare', V('snare'), 60);
add('snare', 'Clap', V('clap'), 60);
add('hat', 'Hat', V('hat'), 60);
add('hat', 'Open hat', V('ohat'), 60);
add('tom', 'Tom', V('ltom'), 60);
add('perc', 'Shaker', V('shaker'), 60);
// ---- effects (the retrigger as a stutter, a pitch dive) ----
add('fx', 'Stutter snare', V('snare', { vol: M([15, 15, 15, 0, 13, 13, 0, 11, 11, 0, 9, 0, 7, 0, 0]) }), 60);
add('fx', 'Dive', V('sfc_saw', { vol: M([15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([0, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16, -16]) }), 72);
if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
