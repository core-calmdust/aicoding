/* BIT8YTE — presets for the S-DSP (brr: the SFC), made for this project from the samples spc.js draws (each named by
   its kit id, smpKit, so it finds its sample in any library: a project without it is given it when the preset is
   taken), in the ways the machine is known for: soft ensembles held on the ADSR's slow attack and sent to the echo, the
   sustain rate fading a key while it is held, the GAIN's bent release, the noise as hats, a kit on one channel, pitch
   modulation from the voice before for a bell-like wobble kept low, the surround's inverted right. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const L = o => CS.layer(o);
const vib = (wait, q, amp) => { const up = Array(q).fill(amp), dn = Array(q).fill(-amp); return M([...Array(wait).fill(0), ...up, ...dn, ...dn, ...up], wait); };
const out = [];
const add = (cat, name, layers, p) => out.push({ fam: 'brr', cat, name, p, layers: Array.isArray(layers) ? layers : [layers] });
const V = (k, spc, o) => L(Object.assign({ spc: Object.assign({}, CS.SPC_DEF, { smpKit: k }, spc), vol: M([15]) }, o || {}));
// ---- leads ----
add('lead', 'Square lead', V('sfc_sq', { a: 15, d: 6, sl: 5, rel: 18 }, { pit: vib(18, 3, 2) }), 72);
add('lead', 'Pulse lead', [V('sfc_p25', { a: 15, d: 6, sl: 5, rel: 18 }, { pit: vib(18, 3, 2) }), L({ from: 112, name: 'Accent', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'sfc_p12', a: 15, d: 5, sl: 4, rel: 18 }), vol: M([15]), arp: M([12, 0]), pit: vib(14, 3, 3) })], 72);
add('lead', 'Saw lead', V('sfc_saw', { a: 14, d: 6, sl: 6, rel: 20 }, { pit: vib(20, 3, 2) }), 72);
add('lead', 'Flute', V('sfc_flt', { a: 12, d: 7, sl: 6, rel: 20 }, { pit: vib(16, 4, 2) }), 79);
add('lead', 'Sine whistle', V('sfc_sine', { a: 13, d: 7, sl: 7, rel: 20 }, { pit: vib(12, 4, 3) }), 84);
add('lead', 'Wide lead', V('sfc_saw', { a: 15, d: 6, sl: 6, rel: 20, sur: 1 }, { pit: vib(18, 3, 2) }), 72);
// ---- bass ----
add('bass', 'Synth bass', V('sfc_bas', { a: 15, d: 5, sl: 4, sr: 14, rel: 22, echo: 0 }), 36);
add('bass', 'Pluck bass', V('sfc_bas', { a: 15, d: 3, sl: 1, sr: 18, rel: 24, echo: 0 }), 36);
add('bass', 'Sub bass', V('sfc_sub', { a: 15, d: 7, sl: 7, rel: 22, echo: 0 }), 36);
add('bass', 'Square bass', V('sfc_sq', { a: 15, d: 4, sl: 3, sr: 12, rel: 22, echo: 0 }), 36);
// ---- pads ----
add('pad', 'Strings', V('sfc_str', { a: 10, d: 7, sl: 7, rel: 19 }), 60);
add('pad', 'Slow strings', V('sfc_str', { a: 7, d: 7, sl: 7, rel: 19 }), 60);
add('pad', 'Choir', V('sfc_vox', { a: 9, d: 7, sl: 7, rel: 19 }), 60);
add('pad', 'Warm pad', V('sfc_pad', { a: 8, d: 7, sl: 7, rel: 20 }), 60);
add('pad', 'Wide pad', V('sfc_pad', { a: 9, d: 7, sl: 7, rel: 20, sur: 1 }), 60);
// ---- keys ----
add('keys', 'E.Piano', [L({ name: 'Soft', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'sfc_ep', a: 15, d: 3, sl: 2, sr: 13, rel: 16 }), vol: M([15]) }), L({ from: 100, name: 'Hard', spc: Object.assign({}, CS.SPC_DEF, { smpKit: 'sfc_ep', a: 15, d: 4, sl: 3, sr: 12, rel: 16 }), vol: M([15]) })], 60);
add('keys', 'Pluck', V('sfc_plk', { a: 15, d: 3, sl: 2, sr: 16, rel: 20 }), 60);
add('keys', 'Mallet', V('sfc_mlt', { a: 15, d: 2, sl: 1, sr: 17, rel: 21 }), 72);
add('keys', 'Soft keys', V('sfc_tri', { a: 15, d: 4, sl: 3, sr: 13, rel: 17 }), 72);
// ---- bells (high, soft: the 2nd and 3rd only) ----
add('bell', 'Glass ping', V('sfc_gls', { a: 15, d: 2, sl: 1, sr: 19, rel: 22 }), 84);
add('bell', 'Glass grain', V('sfc_gls', { a: 15, d: 1, sl: 0, sr: 22, rel: 24 }), 91);
add('bell', 'Wobble bell', V('sfc_sine', { a: 15, d: 2, sl: 1, sr: 18, rel: 21, pmod: 1 }), 84);
// ---- brass ----
add('brass', 'Brass', V('sfc_brs', { a: 13, d: 7, sl: 6, rel: 20 }, { pit: vib(20, 3, 2) }), 60);
add('brass', 'Brass stab', V('sfc_brs', { a: 15, d: 3, sl: 2, sr: 16, rel: 20 }), 60);
// ---- arpeggios ----
add('arp', 'Chord arp', V('sfc_p25', { a: 15, d: 5, sl: 4, sr: 12, rel: 18 }, { cspd: 1 }), 72);
add('arp', 'Glass arp', V('sfc_gls', { a: 15, d: 3, sl: 2, sr: 16, rel: 20 }, { cspd: 2 }), 84);
// ---- drums ----
add('perc', 'Drum kit', V('kick', { kit: 1, a: 15, d: 7, sl: 7, echo: 0 }), 36);
add('kick', 'Kick', V('kick', { a: 15, d: 7, sl: 7, echo: 0 }), 60);
add('kick', 'Punch kick', V('punch', { a: 15, d: 7, sl: 7, echo: 0 }), 60);
add('snare', 'Snare', V('snare', { a: 15, d: 7, sl: 7, echo: 1 }), 60);
add('snare', 'Clap', V('clap', { a: 15, d: 7, sl: 7, echo: 1 }), 60);
add('hat', 'Noise hat', [V(null, { noi: 1, a: 15, d: 3, sl: 0, sr: 24, echo: 0 }, { arp: M([30]) }), L({ from: 112, name: 'Open', spc: Object.assign({}, CS.SPC_DEF, { noi: 1, a: 15, d: 6, sl: 1, sr: 20, echo: 0 }), vol: M([15]), arp: M([30]) })], 72);
add('hat', 'Hat', V('hat', { a: 15, d: 7, sl: 7, echo: 0 }), 60);
add('tom', 'Tom', V('ltom', { a: 15, d: 7, sl: 7, echo: 1 }), 60);
add('perc', 'Shaker', V('shaker', { a: 15, d: 7, sl: 7, echo: 0 }), 60);
// ---- effects ----
add('fx', 'Noise sweep', V(null, { noi: 1, a: 8, d: 7, sl: 7, rel: 18 }, { arp: M([-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12], -1) }), 72);
if (CS.PRESETS) for (const p of out) CS.PRESETS.push(p);
})(typeof globalThis !== 'undefined' ? globalThis : this);
