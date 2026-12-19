// PETTANTAN! (Mega Drive): the FM voices of the Mega Drive arrangement (こあ 2026-12-11「ノイジーすぎたりするので
// FM音源丸出しな感じでアレンジしていいですよ」). The notes are the browser version's; the timbres are the YM2612's own:
// a detuned brass-like lead, a bell/e-piano pluck, a slap-ish synth bass, string pads, brass stabs, an organ-ish flute.
// The hardware envelopes shape every note (the Famicom volume envelopes are not used on FM).
//   ops: [dt, mul, tl, ar, d1r, d2r, d1l, rr, rs] for op1..op4 (S1 S2 S3 S4); carriers' tl is their level at full volume.
'use strict';
// (こあ 2026-12-11「古代祐三が Earthion のようにアレンジしてるみたいなイメージで」: the direction, not the tunes —
// a driven, thick bass, punchy DAC drums, brassy detuned leads with LFO, short sequenced arps, a wide stereo field)
// pan: 0xC0 puts the voice in the middle whatever its channel's place (the arpeggios); pms / ams: the LFO's pitch / amplitude depth for the voice (the LFO runs at 5.56 Hz); am: ops that take the AM
const V = {
  // brass-synth lead: two detuned stacks, heavy feedback on the first, a touch of LFO vibrato
  lead: { alg: 4, fb: 6, pms: 1, ops: [[1, 1, 24, 31, 6, 2, 3, 6, 1], [3, 1, 0, 31, 3, 1, 2, 7, 1], [5, 2, 34, 31, 8, 2, 4, 6, 1], [7, 1, 3, 31, 3, 1, 2, 7, 1]] },
  // a rounder lead for the answers and counter-lines
  soft: { alg: 4, fb: 4, pms: 1, ops: [[0, 1, 34, 31, 6, 2, 4, 6, 0], [3, 1, 0, 28, 3, 1, 2, 6, 0], [0, 2, 44, 31, 8, 3, 5, 6, 0], [7, 1, 5, 28, 3, 1, 2, 6, 0]] },
  // e-piano / bell: a high tine (mul 14) that dies fast over a sine body
  bell: { alg: 4, fb: 2, ops: [[0, 14, 34, 31, 18, 6, 9, 8, 2], [3, 1, 0, 31, 7, 4, 4, 7, 1], [0, 1, 28, 31, 10, 4, 6, 7, 1], [7, 1, 4, 31, 6, 4, 3, 7, 1]] },
  // sequenced arps: a bright pluck that drops to a low sustain (each chord tone stays short and clipped)
  arp: { alg: 4, fb: 5, ops: [[0, 1, 26, 31, 12, 4, 6, 9, 2], [0, 1, 0, 31, 9, 3, 5, 9, 2], [0, 3, 38, 31, 14, 5, 7, 9, 2], [0, 1, 6, 31, 9, 3, 5, 9, 2]] },
  // the fast chord arpeggios (the pitch hops every frame): a glassy, bright tone that holds its level, so the chord
  // shimmers through the mix instead of dying after the first frame (こあ「高速アルペジオとかが目立たない」): a
  // feedback stack an octave up over a plain stack, the two carriers apart by a fine detune
  chord: { alg: 4, fb: 5, pan: 0xC0, ops: [[0, 2, 30, 31, 8, 2, 3, 8, 2], [1, 1, 0, 31, 4, 1, 1, 8, 2], [0, 4, 40, 31, 10, 3, 4, 8, 2], [5, 2, 8, 31, 4, 1, 1, 8, 2]] },
  // the arpeggio phrases that replace the fast chord arpeggios on the Mega Drive (こあ 2026-12-12「高速アルペジオは音源数
  // が少ない時代の対応法…リッチなメガドラには合わない。美しいアルペジオフレーズに」): a harp / e-piano pluck, each note
  // struck: a bright attack (mul 3 over the body), a ringing body, an octave partial detuned against it
  harp: { alg: 4, fb: 4, pan: 0xC0, ops: [[0, 3, 30, 31, 14, 4, 7, 7, 2], [3, 1, 0, 31, 7, 3, 3, 6, 1], [0, 1, 26, 31, 9, 3, 5, 7, 1], [6, 2, 10, 31, 8, 3, 4, 6, 1]] },
  // the bass: a feedback stack (saw-like growl) over a snapping stack on a sub-octave carrier
  // (こあ「Earthionの方向だけじゃなくていい（ちょっと重すぎる）」: less growl than PR 5958's, a rounder snap)
  bass: { alg: 4, fb: 5, ops: [[0, 1, 25, 31, 7, 3, 5, 9, 2], [0, 1, 0, 31, 4, 2, 2, 10, 2], [0, 2, 26, 31, 18, 6, 10, 9, 2], [0, 0, 6, 31, 4, 2, 2, 10, 2]] },
  // strings: slow attack, two detuned pairs, LFO chorus
  pad: { alg: 4, fb: 3, pms: 2, ams: 1, am: [1, 3], ops: [[1, 1, 34, 18, 3, 1, 3, 5, 0], [3, 1, 0, 14, 2, 1, 1, 5, 0], [5, 1, 36, 18, 3, 1, 3, 5, 0], [7, 2, 8, 14, 2, 1, 1, 5, 0]] },
  // brass: the modulators open a little slower than the carriers (the "bwah")
  brass: { alg: 4, fb: 6, pms: 1, ops: [[1, 1, 22, 20, 4, 1, 3, 7, 1], [3, 1, 0, 28, 3, 1, 2, 7, 1], [5, 1, 26, 22, 4, 1, 3, 7, 1], [7, 1, 3, 28, 3, 1, 2, 7, 1]] },
  // brass stab: hard and short
  stab: { alg: 4, fb: 6, ops: [[1, 1, 20, 28, 9, 4, 5, 8, 1], [3, 1, 0, 31, 7, 5, 4, 9, 1], [5, 1, 24, 28, 10, 4, 5, 8, 1], [7, 1, 3, 31, 7, 5, 4, 9, 1]] },
  // synth lead 2 for the VRC6 leads (alg 5: one modulator over three carriers at 1, 2 and 4 ×)
  flute: { alg: 5, fb: 4, pms: 1, ops: [[0, 1, 30, 31, 5, 2, 4, 6, 0], [0, 1, 4, 26, 2, 1, 2, 6, 0], [0, 2, 12, 26, 2, 1, 2, 6, 0], [0, 4, 22, 26, 2, 1, 2, 6, 0]] },
  // the melody's other instruments (こあ 2026-12-11「音色が全部同じような感じ…曲中でもメロディの担当楽器を変えたり」):
  // a drawbar organ (alg 7: four sines at 1, 2, 3, 4 ×), a koto-like pluck (bright odd partials, quick decay with ring),
  // a breathy shakuhachi-like flute (soft sine, slow attack, deep LFO vibrato), an e-piano lead, a hollow square-ish lead
  organ: { alg: 7, fb: 2, pms: 1, ops: [[0, 1, 4, 31, 0, 0, 0, 7, 0], [0, 2, 10, 31, 0, 0, 0, 7, 0], [0, 3, 20, 31, 0, 0, 0, 7, 0], [0, 4, 16, 31, 0, 0, 0, 7, 0]] },
  koto: { alg: 4, fb: 4, ops: [[0, 3, 30, 31, 14, 5, 8, 8, 2], [0, 1, 0, 31, 8, 5, 5, 6, 2], [0, 5, 40, 31, 16, 6, 9, 8, 2], [3, 1, 6, 31, 9, 5, 5, 6, 2]] },
  // (こあ「最初の主旋律のサウンドはもう少しはっきり」: a quicker breath, more of the reedy overtone, a lighter vibrato)
  shaku: { alg: 4, fb: 2, pms: 2, ops: [[0, 1, 36, 28, 4, 1, 4, 6, 0], [0, 1, 0, 27, 1, 0, 1, 6, 0], [0, 3, 46, 28, 5, 1, 5, 6, 0], [3, 2, 14, 27, 1, 0, 1, 6, 0]] },
  epl: { alg: 4, fb: 3, ops: [[0, 14, 38, 31, 16, 5, 8, 7, 2], [0, 1, 0, 31, 4, 2, 3, 7, 1], [0, 1, 32, 31, 8, 3, 5, 7, 1], [3, 1, 4, 31, 4, 2, 3, 7, 1]] },
  square: { alg: 4, fb: 0, pms: 1, ops: [[0, 2, 22, 31, 3, 1, 2, 7, 0], [0, 1, 0, 31, 2, 1, 1, 7, 0], [0, 2, 26, 31, 3, 1, 2, 7, 0], [7, 1, 4, 31, 2, 1, 1, 7, 0]] },
};
// (the arpeggios sit 8 dB above the accompaniment channel's trim: they carry the harmony on their own)
// each voice's level offset when a section hands it a part (0.75 dB steps, against the part's usual voice)
const VLV = { lead: 0, soft: 2, bell: 0, arp: 1, chord: 4, harp: 1, bass: 0, pad: 2, brass: 2, stab: 2, flute: 2, organ: 4, koto: 0, shaku: 1, epl: 0, square: 3 };
// browser instrument -> [voice, level offset in 0.75 dB steps]
const BOOT = { bb_fall: ['square', 2], bb_thump: ['bass', 0], bb_tb: ['bass', 0], bb_saw: ['bass', 1], bb_pl: ['bell', 0], bb_bell: ['bell', 0],
  bb_up: ['lead', 0], bb_ld: ['lead', 0], bb_vh: ['flute', 2], bb_fw: ['chord', 4] };   // the BITBOX boot jingle (bitbox/js/bootsnd.js)
function voiceOf(name) {
  if (BOOT[name]) return BOOT[name];
  if (/^lead12$/.test(name)) return ['lead', 3];
  if (/^lead/.test(name)) return ['lead', 0];
  if (name === 'ans' || name === 'ansV') return ['soft', 2];
  if (name === 'acc' || name === 'accW' || name === 'pluck' || name === 'bell' || name === 'vpluck') return ['bell', 0];
  if (/^(ar|va|fa|fw|fwx)_/.test(name)) return ['chord', 4];
  if (/^t(bass|kick)/.test(name) || name === 'sbass') return ['bass', 0];
  if (name === 'vpad') return ['pad', 2];
  if (name === 'slead') return ['brass', 2];
  if (name === 'sstab') return ['stab', 2];
  if (name === 'vlead' || name === 'vecho') return ['flute', 2];
  return ['soft', 4];
}
const CARRIERS = { 0: [3], 1: [3], 2: [3], 3: [3], 4: [1, 3], 5: [1, 2, 3], 6: [1, 2, 3], 7: [0, 1, 2, 3] };
// sections (8 bars each, counted from the loop point; the intro before it takes the first): who plays the melody (P1),
// the accompaniment (P2) and the VRC6 counter-voice (V2) — null keeps the browser instrument's own voice
const SECTIONS = {
  title:    { P1: ['lead', 'organ'], P2: ['arp', 'bell'] },
  st1:      { P1: ['shaku', 'lead', 'koto', 'lead'], P2: ['bell', 'arp', 'bell', 'arp'], V2: ['pad', 'organ', 'pad', 'organ'] },
  st2:      { P1: ['lead', 'epl', 'organ', 'square'], P2: ['arp', 'bell', 'arp', 'koto'], V2: ['pad', 'pad', 'organ', 'pad'] },
  st3:      { P1: ['lead', 'koto', 'square', 'lead'], P2: ['arp', 'bell', 'arp', 'bell'] },
  shrine:   { P1: ['koto', 'shaku', 'lead', 'organ'], P2: ['bell', 'arp', 'bell', 'arp'], V2: ['pad', 'pad', 'organ', 'pad'] },
  palace:   { P1: ['lead', 'organ', 'square', 'lead'], P2: ['arp', 'bell', 'arp', 'koto'], V2: ['pad', 'organ', 'pad', 'pad'] },
  // the opening (the palace theme's A and B once through, tools/opslice.js: one 4-bar phrase a panel) as the palace's first two sections
  op1:      { P1: ['lead'], P2: ['arp'], V2: ['pad'] },
  op2:      { P1: ['lead'], P2: ['arp'], V2: ['pad'] },
  op3:      { P1: ['organ'], P2: ['bell'], V2: ['organ'] },
  op4:      { P1: ['organ'], P2: ['bell'], V2: ['organ'] },
  bonus:    { P1: ['square', 'lead'], P2: ['arp', 'bell'] },
  entry:    { P1: ['epl', 'organ'] },
  allclear: { P1: ['lead', 'organ'] },
};
// the two PSG parts tools/music.js adds (the second voice under the melody, the high broken-chord figure):
// [browser instrument, volume 0..15 (, lowest pitch of the figure)]
const EXTRA = {
  title:  { harm: ['vlead', 8], spark: ['vpluck', 7] },
  st1:    { harm: ['vlead', 8], spark: ['vpluck', 7] },
  st2:    { harm: ['vlead', 8], spark: ['vpluck', 7] },
  st3:    { harm: ['vlead', 8], spark: ['vpluck', 7] },
  shrine: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  palace: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  op1: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  op2: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  op3: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  op4: { harm: ['vlead', 8], spark: ['vpluck', 7] },
  bonus:  { harm: ['vlead', 8], spark: ['vpluck', 7] },
};
// songs whose fast chord arpeggios become arpeggio phrases (16th notes in one register, voice-led), and each song's
// phrase level in dB: set by ear-matched measurement (tools/render.sh with SOLO 0 / 1 over the phrase bars) so the
// phrase sits about 3 dB under that song's melody (こあ 2026-12-12「主旋律とアルペジオの音量が逆転」: the melody's
// voice and level differ from song to song, so one level for all does not work); the short jingles keep their fast
// arpeggios at the browser's balance (the chord voice's level, about 7 dB under the melody)
const PHRASE = { title: 1.8, st1: -0.7, st2: 4.0, st3: 6.0, shrine: 0.3, palace: 2.8, op1: 2.8, op2: 2.8, op3: 2.8, op4: 2.8, bonus: 3.0 };
// ---- the arrangement's motion over time (こあ 2026-12-12「FM音源を使いこなしてるとは思えず、Falcomの曲のように時間軸に
// よってサウンドに変化がある感じが欲しい」): every 8-bar section has an intensity 0..3, and each FM channel moves with it —
//   lead   the tone opens over the section (its modulators come up from dark to bright), feedback up in the climax, each
//          note shaped by the modulators' own envelope (a slower attack swells like brass or a breath, a faster decay picks bright) and a vibrato that comes in late
//   acc    a filter-like sweep that opens every 2 bars, and in the busier sections the line walks left / right per bar
//   bass   darker and round in the quiet sections, brighter with a quicker snap and more growl in the climax
//   V2     the pad opens slowly in the quiet sections; wider LFO chorus and tremolo as it builds
//   saw    the brass swells on each note ("bwah", a slower modulator attack); more feedback in the climax
//   chip   the LFO's rate rises with the intensity
// (tools/music.js turns this into each song's timed changes; src/snd.c au_set lists the ops)
const AUTO = {
  title:  [1, 3],
  st1:    [0, 1, 2, 3],
  st2:    [1, 2, 1, 3],
  st3:    [1, 2, 3],
  shrine: [0, 2, 1, 3],
  palace: [1, 2, 2, 3],
  op1: [1], op2: [1], op3: [2], op4: [2],
  bonus:  [2, 3],
  entry:  [1],
};
const L_ = 0x80, R_ = 0x40;
// one section's spec per FM channel: ramp [from, to] over the section (modulator level, 0.75 dB steps, + darker) or
// wah [from, to, bars] again every few bars; fb (feedback +-), pan (a place, or one per bar in turn), sens (ams << 4 | pms),
// ssg (SSG-EG on the modulators), vd (frames before the vibrato), ard / drd (the modulators' attack / first decay rate +-)
function autoSection(I, voice) {
  const lead = (() => { const v = voice.P1 || 'lead';
    const r = { ramp: [8 - 2 * I, -3 - 2 * I], fb: I === 3 ? 1 : 0 };
    if (v === 'lead') Object.assign(r, { ard: -14, vd: 16, sens: I ? 0x04 : 0x02 });
    else if (v === 'koto' || v === 'epl' || v === 'bell') Object.assign(r, { drd: 5, ramp: [4 - I, -2 - I] });
    else if (v === 'shaku') Object.assign(r, { ard: -10, vd: 22, sens: 0x03 });
    else if (v === 'square') Object.assign(r, { ramp: [10 - 2 * I, -4 - 2 * I], vd: 14, sens: 0x03 });
    else if (v === 'organ') Object.assign(r, { vd: 12, sens: 0x03 });
    else Object.assign(r, { ard: -8, vd: 16, sens: 0x03 });
    return r; })();
  const acc = I === 0 ? { ramp: [6, 2] } : { wah: [14 - 2 * I, -3 - I, 2], pan: I >= 2 ? [L_, R_] : 0 };
  const bass = [{ ramp: [5, 3] }, { ramp: [1, 0], drd: 2 }, { ramp: [-2, -3], drd: 4 }, { ramp: [-4, -5], drd: 6, fb: 1 }][I];
  const v2 = [{ ramp: [12, 0] }, { ramp: [4, -2] }, { ramp: [0, -3], sens: 0x23 }, { ramp: [-2, -5], sens: 0x33 }][I];
  const saw = { ard: -8, fb: I === 3 ? 1 : 0, ramp: [2 - I, -I] };
  return { ch: [lead, acc, bass, v2, saw], lfo: 0x08 | [0, 1, 2, 3][I] };
}
module.exports = { V, VLV, voiceOf, CARRIERS, SECTIONS, EXTRA, PHRASE, AUTO, autoSection };
