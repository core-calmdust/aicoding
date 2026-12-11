// PETTANTAN! (Mega Drive): the FM voices of the Mega Drive arrangement (こあ 2026-12-11「ノイジーすぎたりするので
// FM音源丸出しな感じでアレンジしていいですよ」). The notes are the browser version's; the timbres are the YM2612's own:
// a detuned brass-like lead, a bell/e-piano pluck, a slap-ish synth bass, string pads, brass stabs, an organ-ish flute.
// The hardware envelopes shape every note (the Famicom volume envelopes are not used on FM).
//   ops: [dt, mul, tl, ar, d1r, d2r, d1l, rr, rs] for op1..op4 (S1 S2 S3 S4); carriers' tl is their level at full volume.
'use strict';
const V = {
  // two detuned stacks (alg 4): bright on the attack, mellowing as the modulators decay
  lead: { alg: 4, fb: 5, ops: [[1, 1, 30, 31, 7, 2, 4, 6, 1], [3, 1, 0, 31, 3, 1, 2, 7, 1], [5, 2, 40, 31, 9, 3, 5, 6, 1], [7, 1, 4, 31, 3, 1, 2, 7, 1]] },
  // a rounder lead for the answers and counter-lines
  soft: { alg: 4, fb: 3, ops: [[0, 1, 38, 31, 6, 2, 5, 6, 0], [3, 1, 0, 28, 3, 1, 2, 6, 0], [0, 2, 48, 31, 8, 3, 6, 6, 0], [7, 1, 6, 28, 3, 1, 2, 6, 0]] },
  // e-piano / bell: a high tine (mul 14) that dies fast over a sine body
  bell: { alg: 4, fb: 2, ops: [[0, 14, 36, 31, 18, 6, 9, 8, 2], [3, 1, 0, 31, 7, 4, 4, 7, 1], [0, 1, 30, 31, 10, 4, 6, 7, 1], [7, 1, 4, 31, 6, 4, 3, 7, 1]] },
  // fast chord arpeggios: a sustained, slightly hollow tone (mul 2 / mul 3 modulators)
  arp: { alg: 4, fb: 4, ops: [[0, 2, 34, 31, 6, 2, 4, 8, 1], [0, 1, 0, 31, 4, 2, 2, 8, 1], [0, 3, 44, 31, 10, 3, 6, 8, 1], [0, 1, 6, 31, 4, 2, 2, 8, 1]] },
  // the bass: a feedback-heavy modulator chain that snaps and then settles into a round tone (alg 2)
  bass: { alg: 2, fb: 6, ops: [[0, 1, 30, 31, 12, 4, 6, 8, 2], [0, 1, 36, 31, 8, 3, 5, 8, 2], [0, 2, 26, 31, 16, 6, 9, 8, 2], [0, 1, 0, 31, 4, 2, 2, 9, 1]] },
  // strings: slow attack, two detuned pairs (alg 4)
  pad: { alg: 4, fb: 3, ops: [[1, 1, 36, 18, 3, 1, 3, 5, 0], [3, 1, 0, 14, 2, 1, 1, 5, 0], [5, 1, 38, 18, 3, 1, 3, 5, 0], [7, 2, 8, 14, 2, 1, 1, 5, 0]] },
  // brass: the modulators open a little slower than the carriers (the "bwah")
  brass: { alg: 4, fb: 5, ops: [[1, 1, 26, 20, 4, 1, 3, 7, 1], [3, 1, 0, 28, 3, 1, 2, 7, 1], [5, 1, 30, 22, 4, 1, 3, 7, 1], [7, 1, 4, 28, 3, 1, 2, 7, 1]] },
  // brass stab: the same, short
  stab: { alg: 4, fb: 5, ops: [[1, 1, 24, 24, 8, 4, 5, 8, 1], [3, 1, 0, 31, 7, 5, 4, 9, 1], [5, 1, 28, 24, 9, 4, 5, 8, 1], [7, 1, 4, 31, 7, 5, 4, 9, 1]] },
  // organ-ish flute for the VRC6 leads (alg 5: one modulator over three carriers at 1, 2 and 4 ×)
  flute: { alg: 5, fb: 3, ops: [[0, 1, 34, 31, 5, 2, 4, 6, 0], [0, 1, 4, 26, 2, 1, 2, 6, 0], [0, 2, 14, 26, 2, 1, 2, 6, 0], [0, 4, 24, 26, 2, 1, 2, 6, 0]] },
};
// browser instrument -> [voice, level offset in 0.75 dB steps]
function voiceOf(name) {
  if (/^lead12$/.test(name)) return ['lead', 3];
  if (/^lead/.test(name)) return ['lead', 0];
  if (name === 'ans' || name === 'ansV') return ['soft', 2];
  if (name === 'acc' || name === 'accW' || name === 'pluck' || name === 'bell' || name === 'vpluck') return ['bell', 0];
  if (/^(ar|va|fa|fw|fwx)_/.test(name)) return ['arp', 4];
  if (/^t(bass|kick)/.test(name) || name === 'sbass') return ['bass', 0];
  if (name === 'vpad') return ['pad', 2];
  if (name === 'slead') return ['brass', 2];
  if (name === 'sstab') return ['stab', 2];
  if (name === 'vlead' || name === 'vecho') return ['flute', 2];
  return ['soft', 4];
}
const CARRIERS = { 0: [3], 1: [3], 2: [3], 3: [3], 4: [1, 3], 5: [1, 2, 3], 6: [1, 2, 3], 7: [0, 1, 2, 3] };
module.exports = { V, voiceOf, CARRIERS };
