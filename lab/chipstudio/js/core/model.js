/* BIT8YTE — the project: a module of songs that share instruments and DPCM samples (as a FamiTracker module,
   or as a BITBOX game's music.js does).
     proj  = { v, hw ('fc' the Famicom / NES, 'gb' the handheld: CS.HW), title, author, copyright,
               chips: { VRC6, VRC7, FDS, MMC5, N163, 5B } (fc), { SCC, OPLL (true: 9 FM, 'r': 6 FM + rhythm) } (msx), insts, samples, songs, bitbox? }
     inst  = { name, kind (the channel family, CS.IFAM), color, layers: [layer, …] }  the layer a note uses is the last whose `from` ≤ its velocity
     layer = { from, name, vol, arp, pit, duty: { v: [..], loop, rel } | null, d (duty without a macro), mode (noise),
               velVol (velocity sets the volume, default true), curve (velocity curve, 1 = linear),
               patch (VRC7 0-15, 0 = custom), custom (8 bytes), sus (VRC7 sustain),
               fdsw ([64 × 0-63] waves), fmod { tab: 32 × 0-7, depth, rate, rel (rate × pitch / 16), delay },
               nw ([n × 0-15] N163 waves; GB wave: 32 × 0-15; PC Engine: 32 × 0-31; SCC: 32 × 0-255, 128 the middle), noi (PC Engine CH5-6: noise), ay (5B mixer bits: 1 tone, 2 noise, 4 envelope), np (noise 0-31),
               env (5B envelope shape 8-15, 0 none), envX (envelope speed in octaves above the note) }
     chips.N163 is the number of N163 channels (1-8).
     song  = { name, t16 (frames per 16th), bar (16ths a bar), len, loop (frame, -1 = none), tracks: { P1: { notes } … },
               groove ([frames per 16th, …] cycling, instead of t16), tempo ([{ at: 16th, t16 | groove }] changes),
               links ([{ id, ch, len, at: [frame, …], sig }] linked patterns, CS.links) }
     note  = { t, d (frames), p (MIDI note · noise period 0-15 · DPCM sample), v (velocity 0-127), i (instrument), mu (1: muted, not played),
               fx: { vd, vs (vibrato), port (slide), duty (override), slur, vsl, fine, ns, nss, sw, doff, dz, dcut, rtg } }
   Notes sit on frames; the tempo map (CS.TM) only says where the 16ths, beats and bars fall, for the grid. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
CS.mac = M;
CS.COLORS = ['#ff6b8b', '#ffb347', '#ffe066', '#7be07b', '#4fd1c5', '#5aa9ff', '#9d8cff', '#e07bff', '#ff8fa3', '#c2e66b', '#66e0ff', '#ffa94d'];

function layer(o) { return Object.assign({ from: 0, name: 'Normal', vol: null, arp: null, pit: null, duty: null, d: 2, velVol: true, curve: 1 }, o || {}); }
CS.layer = layer;
function newSong(name) { return { name: name || 'song', t16: 6, bar: 16, len: 6 * 16 * 8, loop: 0, tracks: {} }; }
CS.newSong = newSong;

// a new module for the GB: leads and arps on the pulses, a bass and a pad on the wave, drums on the noise
function newGB() {
  const tri = CS.GB_WAVE.slice(), saw = Array.from({ length: 32 }, (_, i) => i >> 1), sq = Array.from({ length: 32 }, (_, i) => (i < 16 ? 13 : 2));
  const lead = { kind: 'pulse', name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 11, 10, 9, 9, 8], -1, -1), duty: M([1]) }),
    layer({ from: 64, name: 'Normal', vol: M([14, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), duty: M([2, 2, 1]) }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]), duty: M([1, 1, 2]) }),
  ] };
  const chord = { kind: 'pulse', name: 'Fast arp', color: CS.COLORS[4], layers: [
    layer({ name: 'Major', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0), d: 1 }),
    layer({ from: 112, name: 'Wide', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 7, 12, 16, 19, 24], 0), d: 1 }),
  ] };
  const bass = { kind: 'gbwave', name: 'Wave bass', color: CS.COLORS[5], layers: [layer({ vol: M([15]), nw: [tri] }), layer({ from: 112, name: 'Square', vol: M([15]), nw: [sq] })] };
  const pad = { kind: 'gbwave', name: 'Wave saw', color: CS.COLORS[6], layers: [layer({ vol: M([15, 15, 15, 15, 10, 10, 10, 10, 10, 10, 4], -1, -1), nw: [saw] })] };
  const kick = { kind: 'noise', name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([13, 10, 7, 4, 2, 0]), arp: M([0, 1, 2, 3]) })] };
  const snare = { kind: 'noise', name: 'Snare', color: CS.COLORS[2], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, 1, 1, 2]) })] };
  const hat = { kind: 'noise', name: 'Hat', color: CS.COLORS[3], layers: [layer({ vol: M([9, 5, 3, 1, 0]) }), layer({ from: 112, name: 'Open', vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  return { v: 1, av: 2, hw: 'gb', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, chord, bass, pad, kick, snare, hat], samples: [], songs: [newSong('song1')] };
}
// a new module for the PC Engine: the same roles as the Famicom's (lead, arp, bass, drums, pad, brass), all waves;
// the drums' snare and hat are noise (CH5-6)
function newPCE() {
  const W = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(31, Math.round(15.5 + 15.5 * f(i / 32)))));
  const saw = W(x => 1 - 2 * x), sq = W(x => (x < 0.5 ? 1 : -1)), p25 = W(x => (x < 0.25 ? 1 : -1)), sine = W(x => Math.sin(2 * Math.PI * x));
  const tri = W(x => (x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4)), organ = W(x => 0.62 * Math.sin(2 * Math.PI * x) + 0.26 * Math.sin(4 * Math.PI * x) + 0.18 * Math.sin(6 * Math.PI * x));
  const lead = { kind: 'pcewave', name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 12, 11, 10, 10, 9, 9, 9, 8], -1, -1), nw: [sq] }),
    layer({ from: 64, name: 'Normal', vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), nw: [p25, sq], duty: M([0, 0, 1]) }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]), nw: [p25, sq], duty: M([1, 1, 0]) }),
  ] };
  const chord = { kind: 'pcewave', name: 'Fast arp', color: CS.COLORS[4], layers: [
    layer({ name: 'Major', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0), nw: [p25] }),
    layer({ from: 112, name: 'Wide', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 7, 12, 16, 19, 24], 0), nw: [p25] }),
  ] };
  const bass = { kind: 'pcewave', name: 'Bass', color: CS.COLORS[5], layers: [layer({ vol: M([15, 15, 14, 14, 13], -1, -1), nw: [tri] }), layer({ from: 112, name: 'Blip', vol: M([15]), nw: [tri], pit: M([64, -24, -24, -16]) })] };
  const kick = { kind: 'pcewave', name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), nw: [sine], pit: M([96, -48, -32, -24, -24, -16, -16]) })] };
  const snare = { kind: 'pcewave', name: 'Snare', color: CS.COLORS[2], layers: [layer({ noi: true, vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, -2, -2, -4]) })] };
  const hat = { kind: 'pcewave', name: 'Hat', color: CS.COLORS[3], layers: [layer({ noi: true, vol: M([9, 5, 3, 1, 0]) }), layer({ from: 112, name: 'Open', noi: true, vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  const pad = { kind: 'pcewave', name: 'Organ pad', color: CS.COLORS[6], layers: [layer({ vol: M([2, 4, 6, 7, 8, 8, 9, 9, 9, 9, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0], -1, 15), nw: [organ] })] };
  const brass = { kind: 'pcewave', name: 'Saw brass', color: CS.COLORS[7], layers: [layer({ vol: M([8, 10, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 6, 3, 1, 0], -1, 13), nw: [saw] })] };
  return { v: 1, av: 2, hw: 'pce', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, chord, bass, kick, snare, hat, pad, brass], samples: [], songs: [newSong('song1')] };
}
// a new module for the MSX with its SCC and FM cartridges (the rhythm section on): the same roles as the Famicom's —
// the SCC's waves lead and arp, an FM bass and pad, the FM drums, the PSG's envelope as a sawtooth brass
function newMSX() {
  const W = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * f(i / 32)))));
  const sq = W(x => (x < 0.5 ? 1 : -1)), p25 = W(x => (x < 0.25 ? 1 : -1)), saw = W(x => 1 - 2 * x);
  const lead = { kind: 'sccwave', name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 12, 11, 10, 10, 9, 9, 9, 8], -1, -1), nw: [sq] }),
    layer({ from: 64, name: 'Normal', vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), nw: [p25, sq], duty: M([0, 0, 1]) }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]), nw: [saw, sq], duty: M([0, 0, 1]) }),
  ] };
  const chord = { kind: 'sccwave', name: 'Fast arp', color: CS.COLORS[4], layers: [
    layer({ name: 'Major', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0), nw: [p25] }),
    layer({ from: 112, name: 'Wide', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 7, 12, 16, 19, 24], 0), nw: [p25] }),
  ] };
  const bass = { kind: 'fm', name: 'FM bass', color: CS.COLORS[5], layers: [layer({ patch: 13, vol: M([15]) }), layer({ from: 112, name: 'Wood', patch: 14, vol: M([15]) })] };
  const kick = { kind: 'opllr', name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([15]) })] };
  const snare = { kind: 'opllr', name: 'Snare', color: CS.COLORS[2], layers: [layer({ vol: M([14]) })] };
  const hat = { kind: 'opllr', name: 'Hat', color: CS.COLORS[3], layers: [layer({ vol: M([10]) }), layer({ from: 112, name: 'Accent', vol: M([13]) })] };
  const pad = { kind: 'fm', name: 'FM strings', color: CS.COLORS[6], layers: [layer({ patch: 1, sus: true, vol: M([13]) })] };
  const brass = { kind: 'ay', name: 'PSG saw brass', color: CS.COLORS[7], layers: [layer({ ay: 4, env: 8, envX: 0, vol: M([15]) })] };
  return { v: 1, av: 2, hw: 'msx', title: 'Untitled', author: '', copyright: '', chips: { SCC: true, OPLL: 'r' }, insts: [lead, chord, bass, kick, snare, hat, pad, brass], samples: [], songs: [newSong('song1')] };
}
// a new module for the MD / GEN: FM bass, keys, lead, strings and brass on the YM2612, the PSG's square lead, arp and
// noise hat, and the built-in drum kit on the DAC (pcm.js)
function newMD() {
  const F = CS.FM4_PRESETS || {}, I = (name, k, c, o) => ({ kind: 'fm4', name, color: CS.COLORS[c], layers: [layer(Object.assign({ fm: CS.clone(F[k] || CS.FM4_DEF), vol: M([15]) }, o || {}))] });
  const lead = I('Saw lead', 'saw', 0, { pit: M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, -3, -3, -3, -3, -3, -3, 3, 3, 3], 18) });
  const bass = I('Slap bass', 'slap', 5), ep = I('Soft EP', 'ep', 4), str = I('Strings', 'strings', 6), brass = I('Brass', 'brass', 7), kickFM = I('FM kick', 'kick', 1, { pit: M([0, -40, -40, -32, -24, -16, -16, -8, -8]) });
  const psg = { kind: 'pulse', name: 'PSG lead', color: CS.COLORS[8], layers: [layer({ vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10) })] };
  const arp = { kind: 'pulse', name: 'PSG arp', color: CS.COLORS[9], layers: [layer({ vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0) })] };
  const hat = { kind: 'noise', name: 'Noise hat', color: CS.COLORS[3], layers: [layer({ vol: M([10, 6, 3, 1, 0]) }), layer({ from: 112, name: 'Open', vol: M([10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  return { v: 1, av: 2, hw: 'md', title: 'Untitled', author: '', copyright: '', chips: { YM2612: 'd', SN76489: true }, insts: [lead, bass, ep, str, brass, psg, arp, hat, kickFM], samples: [], pcm: CS.pcmKit ? CS.pcmKit() : [], songs: [newSong('song1')] };
}
// a new module for the SMS / GG: the PSG's lead, arp, bass and noise drums; the FM unit's (switched off until wanted)
// bass, strings and drums
function newSMS() {
  const lead = { kind: 'pulse', name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 12, 11, 10, 10, 9, 9, 9, 8], -1, -1) }),
    layer({ from: 64, name: 'Normal', vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10) }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]) }),
  ] };
  const chord = { kind: 'pulse', name: 'Fast arp', color: CS.COLORS[4], layers: [layer({ vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0) })] };
  const bass = { kind: 'pulse', name: 'Bass', color: CS.COLORS[5], layers: [layer({ vol: M([15, 15, 14, 14, 13, 13, 12], -1, -1) })] };
  const kick = { kind: 'noise', name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([15, 12, 9, 6, 3, 1, 0]), arp: M([8, 10, 12, 13, 14]) })] };
  const snare = { kind: 'noise', name: 'Snare', color: CS.COLORS[2], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([4, 4, 5, 5, 6]) })] };
  const hat = { kind: 'noise', name: 'Hat', color: CS.COLORS[3], layers: [layer({ vol: M([9, 5, 3, 1, 0]) }), layer({ from: 112, name: 'Open', vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  const fmBass = { kind: 'fm', name: 'FM bass', color: CS.COLORS[6], layers: [layer({ patch: 13, vol: M([15]) })] };
  const fmStr = { kind: 'fm', name: 'FM strings', color: CS.COLORS[7], layers: [layer({ patch: 1, sus: true, vol: M([13]) })] };
  const rk = { kind: 'opllr', name: 'FM drums', color: CS.COLORS[9], layers: [layer({ vol: M([15]) })] };
  return { v: 1, av: 2, hw: 'sms', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, chord, bass, kick, snare, hat, fmBass, fmStr, rk], samples: [], songs: [newSong('song1')] };
}
/* the OPN machines (opn.js): FM bass, keys, lead and strings; the SSG's lead, arp and noise drums; the PC-98 its
   rhythm section, the PC-98 and the AES the built-in kit on their ADPCM (pcm.js) */
function newOPN(hw) {
  const F = CS.FM4_PRESETS || {}, I = (name, k, c, o) => ({ kind: 'fm4', name, color: CS.COLORS[c], layers: [layer(Object.assign({ fm: CS.clone(F[k] || CS.FM4_DEF), vol: M([15]) }, o || {}))] });
  const lead = I('Saw lead', 'saw', 0, { pit: M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, -3, -3, -3, -3, -3, -3, 3, 3, 3], 18) });
  const bass = I('Slap bass', 'slap', 5), ep = I('Soft EP', 'ep', 4), str = I('Strings', 'strings', 6);
  const sLead = { kind: 'ay', name: 'SSG lead', color: CS.COLORS[8], layers: [layer({ ay: 1, vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10) })] };
  const sArp = { kind: 'ay', name: 'SSG arp', color: CS.COLORS[9], layers: [layer({ ay: 1, vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0) })] };
  const sHat = { kind: 'ay', name: 'SSG hat', color: CS.COLORS[3], layers: [layer({ ay: 2, np: 1, vol: M([12, 8, 5, 2, 0]) }), layer({ from: 112, name: 'Open', ay: 2, np: 1, vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })] };
  const sSnare = { kind: 'ay', name: 'SSG snare', color: CS.COLORS[2], layers: [layer({ ay: 3, np: 6, vol: M([15, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, -5, -9, -12]) })] };
  const insts = [lead, bass, ep, str, sLead, sArp, sHat, sSnare];
  const o = { v: 1, av: 2, hw, title: 'Untitled', author: '', copyright: '', chips: {}, insts, samples: [], songs: [newSong('song1')] };
  if (hw === 'pc98') {
    insts.push({ kind: 'opnar', name: 'Rhythm', color: CS.COLORS[1], layers: [layer({ name: 'Ghost', vol: M([9]) }), layer({ from: 64, name: 'Normal', vol: M([13]) }), layer({ from: 112, name: 'Accent', vol: M([15]) })] });
    insts.push(I('Brass', 'brass', 7));
  }
  if (hw === 'aes') insts.push(I('Brass', 'brass', 7));
  if (CS.HW[hw].pcm && CS.pcmKit) o.pcm = CS.pcmFor(hw);
  return o;
}
// a new module for the X68K: the OPM's lead, bass, keys, strings, brass, a kick, the noise hat (channel 8's OP4); the
// PCM driver with the built-in kit
function newX68K() {
  const F = CS.FM4_PRESETS || {}, I = (name, k, c, o) => ({ kind: 'fm4', name, color: CS.COLORS[c], layers: [layer(Object.assign({ fm: CS.clone(F[k] || CS.FM4_DEF), vol: M([15]) }, o || {}))] });
  const lead = I('Saw lead', 'saw', 0, { pit: M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, -3, -3, -3, -3, -3, -3, 3, 3, 3], 18) });
  const bass = I('Slap bass', 'slap', 5), ep = I('Soft EP', 'ep', 4), str = I('Strings', 'strings', 6), brass = I('Brass', 'brass', 7), kickFM = I('FM kick', 'kick', 1, { pit: M([0, -40, -40, -32, -24, -16, -16, -8, -8]) });
  const nz = { alg: 7, fb: 0, ams: 0, pms: 0, lfo: 0, ne: 28, ops: [0, 1, 2, 3].map(k => ({ ar: 31, dr: 0, sr: 0, rr: 15, sl: 0, tl: 127, ks: 0, ml: 1, dt: 0, dt2: 0, am: 0, ssg: 0 })) };
  nz.ops[3] = { ar: 31, dr: 18, sr: 12, rr: 12, sl: 4, tl: 4, ks: 0, ml: 1, dt: 0, dt2: 0, am: 0, ssg: 0 };
  const hat = { kind: 'fm4', name: 'Noise hat', color: CS.COLORS[3], layers: [layer({ fm: nz, vol: M([15]) })] };
  return { v: 1, av: 2, hw: 'x68k', title: 'Untitled', author: '', copyright: '', chips: { PCM8: true }, insts: [lead, bass, ep, str, brass, kickFM, hat], samples: [], pcm: CS.pcmKit ? CS.pcmKit() : [], songs: [newSong('song1')] };
}
// a new module for the C64: the SID's classic set (a pulse lead with its width swept, a filtered bass, a chord arpeggio,
// drums from the noise into a pulse, a sync lead)
function newC64() {
  const S = o => Object.assign({}, CS.SID_DEF, o), I = (name, c, L) => ({ kind: 'sid', name, color: CS.COLORS[c], layers: Array.isArray(L) ? L : [L] });
  const lead = I('PWM lead', 0, layer({ sid: S({ w: 4, a: 0, d: 8, s: 10, r: 6, pw: 1600, pwd: 900, pws: 96 }), vol: M([15]), pit: M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18) }));
  const bass = I('Filter bass', 5, layer({ sid: S({ w: 2, a: 0, d: 9, s: 6, r: 3, flt: 1, fmode: 1, fc: 640, fcs: -8, res: 10 }), vol: M([15]) }));
  const arp = I('Chord arp', 4, layer({ sid: S({ w: 4, a: 0, d: 6, s: 7, r: 4, pw: 1200 }), vol: M([15]), cspd: 1 }));
  const sync = I('Sync lead', 7, layer({ sid: S({ w: 2, sync: 1, a: 1, d: 8, s: 11, r: 6 }), vol: M([15]) }));
  const kick = I('Kick', 1, layer({ sid: S({ w: 4, a: 0, d: 7, s: 0, r: 0, pw: 2048 }), vol: M([15]), duty: M([8, 4]), arp: M([24, 0, -5, -9, -12, -14, -16, -18], -1) }));
  const snare = I('Snare', 2, layer({ sid: S({ w: 8, a: 0, d: 8, s: 0, r: 0 }), vol: M([15]), duty: M([8, 4, 8]), arp: M([24, 6, 30]) }));
  const hat = I('Hat', 3, [layer({ sid: S({ w: 8, a: 0, d: 4, s: 0, r: 0 }), vol: M([15]), arp: M([48]), }), layer({ from: 112, name: 'Open', sid: S({ w: 8, a: 0, d: 7, s: 0, r: 0 }), vol: M([15]), arp: M([48]) })]);
  return { v: 1, av: 2, hw: 'c64', title: 'Untitled', author: '', copyright: '', chips: { SID: true }, insts: [lead, bass, arp, sync, kick, snare, hat], samples: [], songs: [newSong('song1')] };
}
/* a new module for the SFC: the S-DSP's instruments from the samples made for it (spc.js, after the ten drums in the
   library), a kit on one channel (C2 the kick), the noise; the echo on the melodic ones */
function newSFC() {
  const K = CS.sfcKit(), at = k => Math.max(0, K.findIndex(e => e.kit === k));
  const P = o => Object.assign({}, CS.SPC_DEF, o), I = (name, c, L) => ({ kind: 'brr', name, color: CS.COLORS[c], layers: Array.isArray(L) ? L : [L] });
  const vib = M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18);
  const lead = I('Square lead', 0, layer({ spc: P({ smp: at('sfc_p25'), a: 15, d: 6, sl: 5, sr: 0, rel: 18 }), vol: M([15]), pit: vib }));
  const ep = I('E.Piano', 4, layer({ spc: P({ smp: at('sfc_ep'), a: 15, d: 4, sl: 3, sr: 12, rel: 16 }), vol: M([15]) }));
  const str = I('Strings', 6, layer({ spc: P({ smp: at('sfc_str'), a: 10, d: 7, sl: 7, sr: 0, rel: 19 }), vol: M([15]) }));
  const vox = I('Choir', 9, layer({ spc: P({ smp: at('sfc_vox'), a: 9, d: 7, sl: 7, sr: 0, rel: 19 }), vol: M([15]) }));
  const bass = I('Synth bass', 5, layer({ spc: P({ smp: at('sfc_bas'), a: 15, d: 5, sl: 4, sr: 14, rel: 22, echo: 0 }), vol: M([15]) }));
  const plk = I('Pluck', 7, layer({ spc: P({ smp: at('sfc_plk'), a: 15, d: 3, sl: 2, sr: 16, rel: 20 }), vol: M([15]) }));
  const glass = I('Glass ping', 8, layer({ spc: P({ smp: at('sfc_gls'), a: 15, d: 2, sl: 1, sr: 19, rel: 22 }), vol: M([15]) }));
  const kit = I('Drum kit', 1, layer({ spc: P({ smp: 0, kit: 1, a: 15, d: 7, sl: 7, sr: 0, echo: 0 }), vol: M([15]) }));
  const nz = I('Noise hat', 3, layer({ spc: P({ noi: 1, a: 15, d: 3, sl: 0, sr: 24, echo: 0 }), vol: M([15]) }));
  return { v: 1, av: 2, hw: 'sfc', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, ep, str, vox, bass, plk, glass, kit, nz], samples: [], pcm: K, songs: [newSong('song1')] };
}
/* the Amiga: Paula plays the library's samples with no envelope of its own, so the volume macro is the envelope (as the
   trackers' volume column was); a release part fades the note out */
/* the bubble-memory arcade board: the K005289's two wave channels (lead and bass, their waves 32 × 0-15), the AYs' squares,
   noise drums and the envelope's buzz */
function newBubble() {
  const W = f => Array.from({ length: 32 }, (_, i) => Math.max(0, Math.min(15, Math.round(7.5 + 7.5 * f(i / 32)))));
  const sq = W(x => (x < 0.5 ? 1 : -1)), saw = W(x => 1 - 2 * x), tri = W(x => (x < 0.5 ? 4 * x - 1 : 3 - 4 * x)), soft = W(x => Math.sin(2 * Math.PI * x) * 0.8 + Math.sin(6 * Math.PI * x) * 0.2);
  const I = (kind, name, c, L) => ({ kind, name, color: CS.COLORS[c], layers: Array.isArray(L) ? L : [L] });
  const vib = M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18);
  const lead = I('kwave', 'Wave lead', 0, [layer({ vol: M([15, 14, 13, 13, 12, 12, 11, 11, 10, 7, 4, 2, 0], -1, 9), nw: [saw, soft], duty: M([0, 0, 0, 1]), pit: vib }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 13, 12, 12, 11, 11, 7, 4, 2, 0], -1, 9), nw: [sq, saw], duty: M([0, 0, 1]), arp: M([12, 0]), pit: vib })]);
  const bass = I('kwave', 'Wave bass', 5, layer({ vol: M([15, 15, 14, 13, 12, 9, 6, 3, 0], -1, 5), nw: [tri, sq], duty: M([1, 0]) }));
  const sLead = I('ay', 'PSG lead', 8, layer({ curve: 0.4, ay: 1, vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10) }));
  const arp = I('ay', 'PSG arp', 4, layer({ curve: 0.4, ay: 1, vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0) }));
  const buzz = I('ay', 'PSG buzz bass', 6, layer({ curve: 0.4, ay: 4, env: 10, envX: 0, vol: M([15]) }));
  const kick = I('ay', 'PSG kick', 1, layer({ curve: 0.4, ay: 3, np: 22, vol: M([15, 15, 14, 12, 10, 8, 6, 4, 2, 0]), pit: M([64, -32, -32, -28, -24, -20, -16]), duty: M([3, 1]) }));
  const snare = I('ay', 'PSG snare', 2, layer({ curve: 0.4, ay: 3, np: 7, vol: M([15, 13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), pit: M([24, -16, -12]), duty: M([3, 2]) }));
  const hat = I('ay', 'PSG hat', 3, [layer({ curve: 0.4, ay: 2, np: 1, vol: M([12, 8, 5, 2, 0]) }), layer({ from: 112, name: 'Open', curve: 0.4, ay: 2, np: 1, vol: M([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]) })]);
  return { v: 1, av: 2, hw: 'bubble', title: 'Untitled', author: '', copyright: '', insts: [lead, bass, sLead, arp, buzz, kick, snare, hat], samples: [], songs: [newSong('song1')], chips: { K005289: true } };
}
function newAmiga() {
  const K = CS.amigaKit(), at = k => Math.max(0, K.findIndex(e => e.kit === k));
  const P = o => Object.assign({}, CS.SPC_DEF, o), I = (name, c, L) => ({ kind: 'paula', name, color: CS.COLORS[c], layers: Array.isArray(L) ? L : [L] });
  const vib = M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18);
  const fade = (a, rel) => M(a.concat(rel), a.length - 1, a.length);
  const lead = I('Square lead', 0, layer({ spc: P({ smp: at('sfc_sq') }), vol: fade([15, 14, 13, 12, 12], [9, 6, 3, 1, 0]), pit: vib }));
  const ep = I('E.Piano', 4, layer({ spc: P({ smp: at('sfc_ep') }), vol: M([15, 14, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) }));
  const str = I('Strings', 6, layer({ spc: P({ smp: at('sfc_str') }), vol: fade([4, 6, 8, 10, 11, 12, 13, 13], [10, 8, 6, 4, 3, 2, 1, 0]) }));
  const vox = I('Choir', 9, layer({ spc: P({ smp: at('sfc_vox') }), vol: fade([5, 8, 10, 12, 13], [10, 8, 6, 4, 2, 1, 0]) }));
  const bass = I('Synth bass', 5, layer({ spc: P({ smp: at('sfc_bas') }), vol: fade([15, 15, 14, 13, 12], [8, 4, 1, 0]) }));
  const plk = I('Pluck', 7, layer({ spc: P({ smp: at('sfc_plk') }), vol: M([15, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) }));
  const glass = I('Glass ping', 8, layer({ spc: P({ smp: at('sfc_gls') }), vol: M([15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0]) }));
  const kit = I('Drum kit', 1, layer({ spc: P({ smp: 0, kit: 1 }), vol: M([15]) }));
  return { v: 1, av: 2, hw: 'amiga', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, ep, str, vox, bass, plk, glass, kit], samples: [], pcm: K, songs: [newSong('song1')] };
}
/* the PS1: the SPU's instruments from the samples made for it (psx.js: 44.1 / 22.05 kHz, long loops), each with its own
   ADSR (the chip's); a kit on one channel (C2 the kick), the noise; the reverb on the melodic ones */
function newPS1() {
  const K = CS.psxKit(), at = k => Math.max(0, K.findIndex(e => e.kit === k));
  const S = o => Object.assign({}, CS.SPC_DEF, o), E = o => Object.assign({}, CS.PSX_DEF, o);
  const I = (name, c, L) => ({ kind: 'vag', name, color: CS.COLORS[c], layers: Array.isArray(L) ? L : [L] });
  const vib = M([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, -2, -2, -2, -2, -2, -2, 2, 2, 2], 18);
  const lead = I('Supersaw lead', 0, layer({ spc: S({ smp: at('psx_ssaw') }), psx: E({ ar: 8, dr: 11, sl: 11, rr: 12 }), vol: M([15]), pit: vib }));
  const ep = I('E.Piano', 4, layer({ spc: S({ smp: at('psx_ep') }), psx: E({ ar: 0, dr: 13, sl: 5, sr: 60, rr: 12 }), vol: M([15]) }));
  const str = I('Strings', 6, layer({ spc: S({ smp: at('psx_str') }), psx: E({ ar: 50, sl: 15, rr: 13 }), vol: M([15]) }));
  const vox = I('Choir', 9, layer({ spc: S({ smp: at('psx_vox') }), psx: E({ ar: 52, sl: 15, rr: 13 }), vol: M([15]) }));
  const bass = I('Reese bass', 5, layer({ spc: S({ smp: at('psx_rees'), echo: 0 }), psx: E({ ar: 0, sl: 15, rr: 9 }), vol: M([15]) }));
  const sub = I('Sub bass', 10, layer({ spc: S({ smp: at('psx_sub'), echo: 0 }), psx: E({ ar: 4, sl: 15, rr: 9 }), vol: M([15]) }));
  const plk = I('Pluck', 7, layer({ spc: S({ smp: at('psx_plk') }), psx: E({ ar: 0, dr: 12, sl: 3, sr: 56, rr: 11 }), vol: M([15]) }));
  const glass = I('Glass ping', 8, layer({ spc: S({ smp: at('psx_gls') }), psx: E({ ar: 0, dr: 12, sl: 2, sr: 58, rr: 13 }), vol: M([15]) }));
  const kit = I('Drum kit', 1, layer({ spc: S({ smp: 0, kit: 1, echo: 0 }), psx: E({ ar: 0, sl: 15, rr: 12 }), vol: M([15]) }));
  const nz = I('Noise hat', 3, layer({ spc: S({ noi: 1, echo: 0 }), psx: E({ ar: 0, dr: 9, sl: 0, sr: 40, rr: 8 }), vol: M([15]) }));
  return { v: 1, av: 2, hw: 'ps1', title: 'Untitled', author: '', copyright: '', chips: {}, insts: [lead, ep, str, vox, bass, sub, plk, glass, kit, nz], samples: [], pcm: K, songs: [newSong('song1')] };
}
// the machines whose instruments name the library's samples by number (layer.spc.smp), and the library each starts with
const SMP_HW = { sfc: 1, amiga: 1, ps1: 1 };
const LIB_WAVES = () => (CS.SFC_WAVES || []).concat(CS.PSX_WAVES || []);
/* instruments made against a library K (a new project's) moved to the library p.pcm: each sample found by its kit id or
   put there (a kit instrument: the drums from its first on, not the instruments' samples) */
function adoptLib(p, K, insts) {
  for (const I of insts) for (const L of I.layers) if (L.spc && !L.spc.noi) {
    const e = K[L.spc.smp]; if (!e) continue; let k = p.pcm.findIndex(x => x.kit && x.kit === e.kit);
    if (k < 0) { if (L.spc.kit) { const W = LIB_WAVES(); for (const d of K.slice(L.spc.smp)) if (!W.includes(d.kit) && !p.pcm.some(x => x.kit === d.kit)) p.pcm.push(Object.assign({}, d)); k = p.pcm.findIndex(x => x.kit === e.kit); } else { p.pcm.push(Object.assign({}, e)); k = p.pcm.length - 1; } }
    L.spc.smp = k;
  }
}
// the PCM library a new project of a hardware starts with (the SFC's has its instruments' samples after the drums)
CS.pcmFor = hw => (hw === 'ps1' && CS.psxKit ? CS.psxKit() : hw === 'amiga' && CS.amigaKit ? CS.amigaKit() : hw === 'sfc' && CS.sfcKit ? CS.sfcKit() : CS.pcmKit ? CS.pcmKit() : []);
// a new module: a small set of instruments that shows what layers do (hw: the hardware, CS.HW; the Famicom unless said)
// a stack (CS.HW.multi): the units given (default: the Famicom and the handheld), and the instruments of each
// hardware's new project (one of a name and family once; another of the same name gets its hardware's tag)
const HW_TAG = { fc: 'FC', gb: 'GB', pce: 'PCE', msx: 'MSX', md: 'MD', sms: 'SMS', pc88: 'PC88', pc98: 'PC98', aes: 'AES', x68k: 'X68K', c64: 'C64', sfc: 'SFC', amiga: 'AMIGA', bubble: 'BBL', ps1: 'PS1' };
function newMulti(units) {
  // (a unit given without any chip of its machine — no chips, or only names it does not have — starts with the chips a
  // unit added on the screen gets, CS.unitChips: the machine's own chip, the MD's FM and PSG, the X68K's FM and PCM)
  if (Array.isArray(units)) units = units.map(u => (u && CS.HW[u.hw] && !(u.chips && CS.HW[u.hw].chips.some(c => u.chips[c])) ? Object.assign({}, u, { chips: CS.unitChips(u.hw) }) : u));
  units = CS.normUnits(units || [{ hw: 'fc', copy: 1, chips: { '2A03': true } }, { hw: 'gb', copy: 1, chips: { DMG: true } }]);
  const insts = [], seen = new Set(), sh = units.find(u => SMP_HW[u.hw]), lib = { pcm: sh ? CS.pcmFor(sh.hw) : null };
  for (const u of units) {
    if (seen.has(u.hw)) continue; seen.add(u.hw);
    const N = newProject(u.hw);
    if (lib.pcm && SMP_HW[u.hw] && u.hw !== sh.hw) adoptLib(lib, N.pcm || [], N.insts);   // (a second sampling machine's instruments moved to the library the first's begins)
    for (const I of N.insts) {
      if (insts.some(J => J.name === I.name && J.kind === I.kind)) continue;
      if (insts.some(J => J.name === I.name)) I.name += ' ' + HW_TAG[u.hw];
      insts.push(I);
    }
  }
  insts.forEach((I, k) => { I.color = CS.COLORS[k % CS.COLORS.length]; });
  const o = { v: 1, av: 2, hw: 'multi', title: 'Untitled', author: '', copyright: '', chips: {}, units, insts, samples: [], songs: [newSong('song1')] };
  if (units.some(u => CS.HW[u.hw].pcm) && CS.pcmKit) o.pcm = lib.pcm || CS.pcmFor('');
  return o;
}
// a stack given another hardware: its new project's instruments of a family the project has none of
CS.mergeInsts = function (p, hw) {
  if (CS.HW[hw] && CS.HW[hw].pcm && !(p.pcm && p.pcm.length) && CS.pcmKit) p.pcm = CS.pcmFor(hw);
  const have = new Set(p.insts.map(I => I.kind)), N = newProject(hw);
  if (SMP_HW[hw]) adoptLib(p, N.pcm || [], N.insts);   // the SFC's, the Amiga's, the PS1's instruments name their samples by number: the library given the ones it lacks, the numbers moved
  for (const I of N.insts) { if (have.has(I.kind)) continue; if (p.insts.some(J => J.name === I.name)) I.name += ' ' + HW_TAG[hw]; I.color = CS.COLORS[p.insts.length % CS.COLORS.length]; p.insts.push(I); }
};
// a stack's units made sound: known hardware, each copy once (at most CS.MAX_COPY of a hardware), some chip on
CS.normUnits = function (U) {
  const out = [], used = {};
  for (const u of Array.isArray(U) ? U : []) {
    if (!u || !CS.HW[u.hw] || CS.HW[u.hw].multi) continue;
    const have = used[u.hw] || (used[u.hw] = new Set()); let cp = u.copy | 0;
    if (cp < 1 || cp > CS.MAX_COPY || have.has(cp)) { cp = 0; for (let k = 1; k <= CS.MAX_COPY; k++) if (!have.has(k)) { cp = k; break; } }
    if (!cp) continue; have.add(cp);
    const chips = {}; for (const c of CS.HW[u.hw].chips) if (u.chips && u.chips[c]) chips[c] = u.chips[c];
    if (!u.chips) chips[CS.HW[u.hw].chips[0]] = true;   // (a unit given without its chips: the machine's own chip on)
    out.push({ hw: u.hw, copy: cp, chips });
  }
  if (!out.length) out.push({ hw: 'fc', copy: 1, chips: { '2A03': true } });
  if (!out.some(u => Object.keys(u.chips).length)) out[0].chips[CS.HW[out[0].hw].chips[0]] = true;
  return out;
};
function newProject(hw, units) {
  if (hw === 'multi') return newMulti(units);
  if (hw === 'gb') return newGB();
  if (hw === 'pce') return newPCE();
  if (hw === 'msx') return newMSX();
  if (hw === 'md') return newMD();
  if (hw === 'sms') return newSMS();
  if (hw === 'pc88' || hw === 'pc98' || hw === 'aes') return newOPN(hw);
  if (hw === 'x68k') return newX68K();
  if (hw === 'c64') return newC64();
  if (hw === 'sfc') return newSFC();
  if (hw === 'amiga') return newAmiga();
  if (hw === 'bubble') return newBubble();
  if (hw === 'ps1') return newPS1();
  const lead = { kind: 'pulse', name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 12, 11, 10, 10, 9, 9, 9, 8], -1, -1), duty: M([1]) }),
    layer({ from: 64, name: 'Normal', vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), duty: M([2, 2, 1]) }),
    layer({ from: 112, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]), duty: M([1, 1, 2]) }),
  ] };
  const chord = { kind: 'pulse', name: 'Fast arp', color: CS.COLORS[4], layers: [
    layer({ name: 'Major', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0), duty: M([2, 2, 1]) }),
    layer({ from: 112, name: 'Wide', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 7, 12, 16, 19, 24], 0), duty: M([2, 2, 1]) }),
  ] };
  const bass = { kind: 'tri', name: 'Bass', color: CS.COLORS[5], layers: [layer({ vol: M([15]) }), layer({ from: 112, name: 'Blip', vol: M([15]), pit: M([64, -24, -24, -16]) })] };
  const kick = { kind: 'noise', name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([13, 10, 7, 4, 2, 0]), arp: M([0, 1, 2, 3]) })] };
  const snare = { kind: 'noise', name: 'Snare', color: CS.COLORS[2], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, 1, 1, 2]) })] };
  const hat = { kind: 'noise', name: 'Hat', color: CS.COLORS[3], layers: [layer({ vol: M([9, 5, 3, 1, 0]) }), layer({ from: 112, name: 'Open', vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  const vrc = { kind: 'vpulse', name: 'VRC pad', color: CS.COLORS[6], layers: [layer({ vol: M([2, 4, 6, 7, 8, 8, 9, 9, 9, 9, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0], -1, 15), duty: M([5]) })] };
  const saw = { kind: 'saw', name: 'Saw brass', color: CS.COLORS[7], layers: [layer({ vol: M([8, 10, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 6, 3, 1, 0], -1, 13) })] };
  // the expansion chips (each zone keeps its own chip settings, so one instrument can play anywhere)
  const flute = { kind: 'fm', name: 'FM flute', color: CS.COLORS[8], layers: [
    layer({ name: 'Flute', patch: 4, sus: true, vol: M([15]) }),
    layer({ from: 112, name: 'Brass', patch: 12, sus: true, vol: M([15]), pit: M([-24, 8, 8, 8]) }),
  ] };
  const fmBass = { kind: 'fm', name: 'FM bass', color: CS.COLORS[9], layers: [layer({ patch: 0, custom: [0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02], vol: M([15]) })] };
  const fdsLead = { kind: 'fds', name: 'FDS lead', color: CS.COLORS[10], layers: [
    layer({ vol: M([15, 14, 13, 13, 12, 12, 11], -1, -1), fdsw: [CS.FDS_WAVE.map((v, i) => Math.max(0, Math.min(63, Math.round(v * 0.8 + (i < 32 ? 12 : 0)))))] }),
    layer({ from: 112, name: 'Vibrato', vol: M([15, 14, 13, 13, 12, 12, 11], -1, -1), fdsw: [CS.FDS_WAVE.slice()], fmod: { tab: CS.FDS_MOD.slice(), depth: 14, rate: 40, rel: false, delay: 18 } }),
  ] };
  const nBell = { kind: 'n163', name: 'N163 bell', color: CS.COLORS[11], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [[8, 12, 15, 15, 13, 10, 8, 6, 9, 12, 13, 11, 7, 3, 1, 0, 1, 3, 6, 9, 10, 8, 5, 2, 2, 4, 7, 8, 7, 5, 4, 5]] })] };
  const buzz = { kind: 'ay', name: '5B buzz bass', color: CS.COLORS[2], layers: [layer({ ay: 4, env: 10, envX: 0, vol: M([15]) }), layer({ from: 112, name: 'Square', ay: 1, vol: M([15, 13, 12, 11, 11, 10]) })] };
  return { v: 1, av: 2, hw: 'fc', title: 'Untitled', author: '', copyright: '', chips: { VRC6: true }, insts: [lead, chord, bass, kick, snare, hat, vrc, saw, flute, fmBass, fdsLead, nBell, buzz], samples: [], songs: [newSong('song1')] };
}
CS.newProject = newProject;

// a project read from a file: fills what older or hand-written files leave out
/* An instrument is made for one family of channels (inst.kind): the channel kinds that read the same settings.
   The 2A03 and MMC5 pulses share one; DPCM plays samples and takes none. Only an instrument of the channel's
   family is offered for its notes. */
CS.IFAM = { brr: 'brr', paula: 'paula', vag: 'vag', kwave: 'kwave', pulse: 'pulse', mpulse: 'pulse', vpulse: 'vpulse', tri: 'tri', noise: 'noise', saw: 'saw', fm: 'fm', fds: 'fds', n163: 'n163', ay: 'ay', gbwave: 'gbwave', pcewave: 'pcewave', sccwave: 'sccwave', opllr: 'opllr', opnar: 'opnar', fm4: 'fm4', sid: 'sid', sn: 'pulse', dpcm: null };
CS.famOf = chKind => CS.IFAM[chKind] || null;
CS.instFits = (I, chKind) => !!I && I.kind === CS.famOf(chKind);
CS.FAM_LABEL = { kwave: 'K005289', pulse: 'Pulse', vpulse: 'VRC6 Pulse', tri: 'Triangle', noise: 'Noise', saw: 'Sawtooth', fm: 'FM', fds: 'FDS', n163: 'N163', ay: 'PSG', gbwave: 'GB Wave', pcewave: 'PCE Wave', sccwave: 'SCC Wave', opllr: 'Rhythm', opnar: 'Rhythm', fm4: 'FM 4op', sid: 'SID', brr: 'S-DSP', paula: 'Paula', vag: 'SPU' };
// a new instrument's first zone for a family
CS.instLayer = fam => {
  const M = CS.mac;
  if (fam === 'tri') return layer({ vol: M([15]) });
  if (fam === 'noise') return layer({ vol: M([14, 11, 8, 6, 4, 3, 2, 1, 0]) });
  if (fam === 'fm') return layer({ patch: 1, sus: true, vol: M([15]) });
  if (fam === 'fds') return layer({ vol: M([15, 14, 13, 12, 12, 11], -1, -1), fdsw: [CS.FDS_WAVE.slice()] });
  if (fam === 'n163') return layer({ vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1), nw: [CS.N163_WAVE.slice()] });
  if (fam === 'gbwave') return layer({ vol: M([15]), nw: [CS.GB_WAVE.slice()] });
  if (fam === 'kwave') return layer({ vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1), nw: [CS.GB_WAVE.slice()] });
  if (fam === 'pcewave') return layer({ vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1), nw: [CS.PCE_WAVE.slice()] });
  if (fam === 'sccwave') return layer({ vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1), nw: [CS.SCC_WAVE.slice()] });
  if (fam === 'opllr' || fam === 'opnar') return layer({ vol: M([15]) });
  if (fam === 'fm4') return layer({ fm: CS.clone(CS.FM4_DEF), vol: M([15]) });
  if (fam === 'sid') return layer({ sid: Object.assign({}, CS.SID_DEF), vol: M([15]) });
  if (fam === 'brr') return layer({ spc: Object.assign({}, CS.SPC_DEF, { rel: 16 }), vol: M([15]) });
  if (fam === 'vag') return layer({ spc: Object.assign({}, CS.SPC_DEF, { smp: 0 }), psx: Object.assign({}, CS.PSX_DEF), vol: M([15]) });
  if (fam === 'paula') return layer({ spc: Object.assign({}, CS.SPC_DEF), vol: M([15, 15, 14, 13, 12, 8, 4, 1, 0], 4, 5) });
  if (fam === 'ay') return layer({ ay: 1, vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1) });
  return layer({ vol: M([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1), d: fam === 'vpulse' ? 3 : 2 });
};
CS.newInst = (proj, fam, name) => ({ name: name || ((CS.FAM_LABEL[fam] || 'Inst') + ' ' + (proj.insts.filter(I => I.kind === fam).length + 1)), kind: fam, color: CS.COLORS[proj.insts.length % CS.COLORS.length], layers: [CS.instLayer(fam)] });
// the family an unused instrument without one looks made for
function guessFam(I) {
  const Ls = I.layers || [];
  if (Ls.some(L => L.fm)) return 'fm4';
  if (Ls.some(L => L.sid)) return 'sid';
  if (Ls.some(L => L.psx)) return 'vag';
  if (Ls.some(L => L.spc)) return 'brr';
  if (Ls.some(L => L.custom || (L.patch != null && L.patch > 0))) return 'fm';
  if (Ls.some(L => L.fdsw || L.fmod)) return 'fds';
  if (Ls.some(L => L.nw)) return 'n163';
  if (Ls.some(L => L.ay != null || L.env)) return 'ay';
  if (Ls.some(L => (L.duty && L.duty.v.some(v => v > 3)) || L.d > 3)) return 'vpulse';
  if (Ls.some(L => L.mode)) return 'noise';
  return 'pulse';
}
/* every instrument gets its family: the one its notes play on. One used on channels of several families is split,
   a copy for each (the notes and echoes there move to it), so a note always uses an instrument of its channel's
   family. Returns the number of copies made. */
function fixKinds(p) {
  const use = p.insts.map(() => ({})), at = (k, fam, n) => { if (fam && p.insts[k]) use[k][fam] = (use[k][fam] || 0) + n; };
  const famCh = id => { const c = CS.chan(id); return c ? CS.famOf(c.kind) : null; };
  for (const s of p.songs) for (const id in s.tracks) {
    const tr = s.tracks[id], f = famCh(id); if (!f) continue;
    const c = {}; for (const n of tr.notes) c[n.i] = (c[n.i] || 0) + 1;
    for (const k in c) at(+k, f, c[k]);
    if (tr.echo && tr.echo.inst != null && tr.echo.inst >= 0) at(tr.echo.inst, f, 1);
  }
  let made = 0; const n0 = p.insts.length, copy = {};   // copy[k][fam] → index
  for (let k = 0; k < n0; k++) {
    const I = p.insts[k], fams = Object.keys(use[k]).sort((a, b) => use[k][b] - use[k][a]);
    if (!I.kind || !CS.FAM_LABEL[I.kind]) I.kind = fams.length ? fams[0] : guessFam(I);
    for (const f of fams) if (f !== I.kind) {
      const c = JSON.parse(JSON.stringify(I)); c.kind = f; c.name = I.name + ' (' + CS.FAM_LABEL[f] + ')';
      p.insts.push(c); (copy[k] = copy[k] || {})[f] = p.insts.length - 1; made++;
    }
  }
  if (made) for (const s of p.songs) for (const id in s.tracks) {
    const tr = s.tracks[id], f = famCh(id); if (!f) continue;
    for (const n of tr.notes) if (copy[n.i] && copy[n.i][f] != null) n.i = copy[n.i][f];
    if (tr.echo && tr.echo.inst != null && copy[tr.echo.inst] && copy[tr.echo.inst][f] != null) tr.echo.inst = copy[tr.echo.inst][f];
  }
  return made;
}
CS.fixKinds = fixKinds;
function normalize(p) {
  // automation before av 2 had one line, track.auto.vol, a gain that left the fader alone: now that is expression
  const av1 = !(p && p.av >= 2);
  p = Object.assign(newProject(p && p.hw), p || {}); p.chips = p.chips || {}; p.av = 2; if (p.master != null) { const m = CS.masterOf(p); if (m === 100) delete p.master; else p.master = Math.round(m * 10) / 10; } if (p.declick !== false) delete p.declick; if (p.mfx && CS.mfxNorm) { const m = {}; for (const k of ['eq', 'comp', 'lim']) if (p.mfx[k]) m[k] = CS.mfxNorm(k, p.mfx[k]); if (Object.keys(m).length) p.mfx = m; else delete p.mfx; } else if (p.mfx && typeof p.mfx !== 'object') delete p.mfx; if (!CS.HW[p.hw]) p.hw = 'fc'; if (p.hw === 'multi') p.units = CS.normUnits(p.units); else delete p.units;
  if (av1) for (const s of p.songs || []) for (const id in s.tracks || {}) { const A = s.tracks[id].auto; if (A && A.vol && !A.exp) { A.exp = A.vol; delete A.vol; } }
  p.insts.forEach((I, k) => { if (!I.color) I.color = CS.COLORS[k % CS.COLORS.length]; if (!I.name) I.name = 'inst' + k; });
  for (const I of p.insts) { I.layers = (I.layers && I.layers.length ? I.layers : [layer()]).map(layer); I.layers.sort((a, b) => a.from - b.from); I.layers[0].from = 0; }
  for (const s of p.songs) { s.tracks = s.tracks || {}; if (s.mfxAuto && CS.mfxAutoClean) CS.mfxAutoClean(s); for (const id in s.tracks) if (CS.isBusId(id)) delete s.tracks[id]; for (const id in s.tracks) s.tracks[id].notes = s.tracks[id].notes || []; if (s.loop == null) s.loop = 0; s.t16 = s.t16 || 6; s.bar = s.bar || 16; LK.clean(s); for (const id in s.tracks) { CS.autoClean(s.tracks[id]); CS.setTrackName(s.tracks[id], s.tracks[id].name); } if (CS.arr) { CS.arr.secClean(s); CS.arr.regClean(s); } if (s.bus) { const B = {}; for (const k in s.bus) { const v = CS.busVal(s, k); if (v !== 100) B[k] = Math.round(v * 10) / 10; } if (Object.keys(B).length) s.bus = B; else delete s.bus; } CS.busClean(s); }
  fixKinds(p);
  return p;
}
CS.normalize = normalize;
// a channel's own name in a song (track.name, e.g. "Lead Synth"); none: the channel's short name (PU1 …)
CS.NAME_MAX = 24;
CS.setTrackName = (tr, s) => { s = typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, CS.NAME_MAX) : ''; if (s) tr.name = s; else delete tr.name; };
/* a song's name as shown and written into NSFe, MIDI, FamiTracker, ROM: song.title (any characters, Japanese too) or
   else song.name. song.name stays the song's id (letters, digits, _ and -): the key a BITBOX game plays it by */
CS.TITLE_MAX = 40;
CS.songTitle = s => (s && (s.title || s.name)) || '';
// a name typed for a song: an id-like one becomes its name (no title); anything else is its title, the id kept
CS.setSongTitle = (s, v) => {
  v = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, CS.TITLE_MAX) : ''; if (!v) return;
  if (/^[\w-]{1,20}$/.test(v)) { s.name = v; delete s.title; } else s.title = v;
};
CS.trackName = (song, c) => { const tr = song && song.tracks[c.id]; return (tr && tr.name) || c.short; };

/* Linked patterns: places in one channel that hold the same phrase (as a tracker's frames that use one pattern number).
   The notes stay flat in the track, so playback and every export read them as before; after each edit the place that
   changed is copied to the others (sync). sig is the shared phrase's fingerprint: a note's time from the place's start,
   its length (cut at the place's end: a note held into what follows is the same phrase), pitch, velocity, instrument, effects.
   Places of one channel never overlap, a link's or another's. */
const LK = {
  inReg: (tr, a, len) => (tr ? tr.notes.filter(n => n.t >= a && n.t < a + len) : []),
  key(n, a, len) {
    const fx = n.fx ? Object.keys(n.fx).sort().map(k => k + ':' + JSON.stringify(n.fx[k])).join(',') : '';
    return [n.t - a, Math.min(n.d, a + len - n.t), n.p, n.v, n.i, fx].join(' ') + (n.mu ? ' m' : '');   // (a muted note: the twins muted too)
  },
  sig(notes, a, len) { return notes.map(n => LK.key(n, a, len)).sort().join('|'); },
  /* the notes of the place at a copied to b. A note held past the place's end keeps the length it had at b, when b
     held the same note (what follows each place decides how long it rings, as in a tracker). */
  copy(src, a, b, len, old) {
    const was = new Map(); for (const n of old || []) { const k = LK.key(n, b, len); if (!was.has(k)) was.set(k, []); was.get(k).push(n); }
    return src.map(n => {
      const c = Object.assign(JSON.parse(JSON.stringify(n)), { t: n.t - a + b }), m = (was.get(LK.key(c, b, len)) || []).shift();
      if (m && (m.t + m.d > b + len || c.t + c.d > b + len)) c.d = m.d;
      return c;
    });
  },
  name: L => String.fromCharCode(65 + (L.id % 26)) + (L.id >= 26 ? Math.floor(L.id / 26) : ''),
  // the place (link and index) holding frame t of a channel
  find(song, ch, t) { for (const L of song.links || []) if (L.ch === ch) { const k = L.at.findIndex(a => t >= a && t < a + L.len); if (k >= 0) return { L, k, a: L.at[k] }; } return null; },
  // true when [a, a+len) of the channel touches no place (but `skip`, a link's place index pair to ignore)
  free(song, ch, a, len, skip) {
    if (a < 0) return false;
    for (const L of song.links || []) if (L.ch === ch) for (let k = 0; k < L.at.length; k++) {
      if (skip && skip.L === L && skip.k === k) continue;
      if (a < L.at[k] + L.len && L.at[k] < a + len) return false;
    }
    return true;
  },
  // a new link of one place; its fingerprint is what the place holds now
  make(song, ch, a, len) {
    const links = song.links || (song.links = []), id = links.reduce((m, L) => Math.max(m, L.id + 1), 0);
    const L = { id, ch, len, at: [a], sig: LK.sig(LK.inReg(song.tracks[ch], a, len), a, len) }; links.push(L); return L;
  },
  // copy place k's notes to frame b (what was there goes) and add b to the link
  place(song, L, k, b) {
    const tr = song.tracks[L.ch] || (song.tracks[L.ch] = { notes: [] }), a = L.at[k];
    const del = new Set(LK.inReg(tr, b, L.len)), add = LK.copy(LK.inReg(tr, a, L.len), a, b, L.len, null);
    tr.notes = tr.notes.filter(n => !del.has(n)).concat(add); tr.notes.sort((x, y) => x.t - y.t || x.p - y.p);
    L.at.push(b); L.at.sort((x, y) => x - y); return add;
  },
  // place k moves to frame b with its notes (notes that were at b go)
  move(song, L, k, b) {
    const tr = song.tracks[L.ch] || (song.tracks[L.ch] = { notes: [] }), a = L.at[k], mine = new Set(LK.inReg(tr, a, L.len));
    const del = new Set(LK.inReg(tr, b, L.len).filter(n => !mine.has(n)));
    tr.notes = tr.notes.filter(n => !del.has(n)); for (const n of mine) n.t += b - a; tr.notes.sort((x, y) => x.t - y.t || x.p - y.p);
    L.at[k] = b; L.at.sort((x, y) => x - y); return [...mine];
  },
  // a place leaves its link (its notes stay); a link left with one place is gone
  unlink(song, L, k) { L.at.splice(k, 1); if (L.at.length < 2) song.links = song.links.filter(x => x !== L); if (!song.links.length) delete song.links; },
  /* after an edit: in each link the place whose notes differ from the fingerprint is copied to the others. When more
     than one changed, the one holding a note of `hint` (the selection) wins. Returns true when notes were copied. */
  sync(song, hint) {
    let any = false;
    for (const L of song.links || []) {
      const tr = song.tracks[L.ch] || (song.tracks[L.ch] = { notes: [] });
      const regs = L.at.map(a => LK.inReg(tr, a, L.len)), sigs = regs.map((r, k) => LK.sig(r, L.at[k], L.len));
      const diff = []; sigs.forEach((sg, k) => { if (sg !== L.sig) diff.push(k); });
      if (!diff.length) continue;
      let k = diff[0];
      if (hint && diff.length > 1) { const j = diff.find(i => regs[i].some(n => hint.has(n))); if (j != null) k = j; }
      const a = L.at[k], del = new Set(), add = [];
      L.at.forEach((b, j) => { if (j === k) return; for (const n of regs[j]) del.add(n); add.push(...LK.copy(regs[k], a, b, L.len, regs[j])); });
      tr.notes = tr.notes.filter(n => !del.has(n)).concat(add); tr.notes.sort((x, y) => x.t - y.t || x.p - y.p);
      L.sig = sigs[k]; any = true;
    }
    return any;
  },
  // drop what no longer fits: unknown channels, places past each other, links of one place
  clean(song) {
    if (!Array.isArray(song.links)) { delete song.links; return; }
    const ok = [];
    for (const L of song.links) {
      if (!L || typeof L.ch !== 'string' || !(L.len > 0) || !Array.isArray(L.at)) continue;
      L.at = L.at.map(Math.round).filter(a => a >= 0).sort((x, y) => x - y).filter((a, i, A) => i === 0 || a >= A[i - 1] + L.len);
      if (L.at.length < 2) continue;
      if (typeof L.sig !== 'string') L.sig = LK.sig(LK.inReg(song.tracks[L.ch], L.at[0], L.len), L.at[0], L.len);
      ok.push(L);
    }
    if (ok.length) song.links = ok; else delete song.links;
  },
};
CS.links = LK;

/* The tempo map: where each 16th starts. A song plays at t16 frames a 16th, or a groove (a list of frames per 16th,
   repeating); song.tempo changes either from a 16th on. Everything that snaps or counts bars goes through this, so a
   song with no changes is the plain t16 grid it always was. */
function segs(s) {
  const base = { at: 0, t16: Math.max(1, s.t16 || 6), groove: s.groove && s.groove.length ? s.groove : null };
  const ch = (s.tempo || []).filter(c => c && c.at > 0).map(c => ({ at: Math.round(c.at), t16: Math.max(1, Math.round(c.t16 || base.t16)), groove: c.groove && c.groove.length ? c.groove : null })).sort((a, b) => a.at - b.at);
  return [base].concat(ch);
}
function TM(s) {
  const key = (s.t16 || 6) + '|' + JSON.stringify(s.groove || null) + '|' + JSON.stringify(s.tempo || null) + '|' + s.len + '|' + s.bar;
  if (s.__tm && s.__tm.key === key) return s.__tm;
  const S = segs(s), simple = S.length === 1 && !S[0].groove, t16 = S[0].t16;
  let tm;
  if (simple) tm = { simple, t16, at: x => Math.round(x * t16), step: t => t / t16, len: () => t16 };
  else {
    const F = [0], until = Math.max(s.len || 0, 1) + (s.bar || 16) * 64;
    let k = 0, i = 0;
    while (F[i] < until || i < 64) {
      while (k + 1 < S.length && S[k + 1].at <= i) k++;
      const g = S[k], L = g.groove ? Math.max(1, g.groove[(i - g.at) % g.groove.length] | 0) : g.t16;
      F.push(F[i] + L); i++;
    }
    const lenOf = i2 => (i2 < F.length - 1 ? F[i2 + 1] - F[i2] : F[F.length - 1] - F[F.length - 2]);
    const at = x => { if (x <= 0) return Math.round(x * lenOf(0)); const i2 = Math.floor(x); if (i2 >= F.length - 1) { const L = lenOf(F.length - 2); return Math.round(F[F.length - 1] + (x - (F.length - 1)) * L); } return F[i2] + Math.round((x - i2) * lenOf(i2)); };
    const step = t => { if (t <= 0) return t / lenOf(0); let lo = 0, hi = F.length - 1; if (t >= F[hi]) return hi + (t - F[hi]) / lenOf(hi - 1); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m] <= t) lo = m; else hi = m; } return lo + (t - F[lo]) / lenOf(lo); };
    tm = { simple, t16, F, at, step, len: t => lenOf(Math.max(0, Math.floor(step(t)))) };
  }
  // snap a frame to a grid of gs 16ths (0 = frames): floor, or round to the nearest
  tm.snap = (t, gs, round) => { if (!gs) return Math.round(t); const q = tm.step(t) / gs; const k = round ? Math.round(q) : Math.floor(q + 1e-9); return tm.at(k * gs); };
  // the grid's length in frames at a frame (for a new note's length, a nudge)
  tm.glen = (t, gs) => { if (!gs) return 1; const a = tm.snap(t, gs); return Math.max(1, tm.at(tm.step(a) + gs) - a); };
  tm.key = key; Object.defineProperty(s, '__tm', { value: tm, enumerable: false, configurable: true, writable: true });
  return tm;
}
CS.TM = TM; CS.tempoSegs = segs;
CS.clone = o => JSON.parse(JSON.stringify(o));
CS.NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
CS.noteName = p => CS.NOTE_NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1);
})(typeof globalThis !== 'undefined' ? globalThis : this);
