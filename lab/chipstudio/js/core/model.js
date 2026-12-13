/* CHIP STUDIO — the project: a module of songs that share instruments and DPCM samples (as a FamiTracker module,
   or as a BITBOX game's music.js does).
     proj  = { v, title, author, copyright, chips: { VRC6, VRC7, FDS, MMC5, N163, 5B }, insts, samples, songs, bitbox? }
     inst  = { name, color, layers: [layer, …] }      the layer a note uses is the last whose `from` ≤ its velocity
     layer = { from, name, vol, arp, pit, duty: { v: [..], loop, rel } | null, d (duty without a macro), mode (noise),
               velVol (velocity sets the volume, default true), curve (velocity curve, 1 = linear) }
     song  = { name, t16 (frames per 16th), bar (16ths a bar), len, loop (frame, -1 = none), tracks: { P1: { notes } … } }
     note  = { t, d (frames), p (MIDI note · noise period 0-15 · DPCM sample), v (velocity 0-127), i (instrument),
               fx: { vd, vs (vibrato), port (slide), duty (override), slur } }   */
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

// a new module: a small set of instruments that shows what layers do
function newProject() {
  const lead = { name: 'Lead', color: CS.COLORS[0], layers: [
    layer({ name: 'Soft', vol: M([10, 12, 11, 10, 10, 9, 9, 9, 8], -1, -1), duty: M([1]) }),
    layer({ from: 64, name: 'Normal', vol: M([13, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), duty: M([2, 2, 1]) }),
    layer({ from: 100, name: 'Accent', vol: M([15, 15, 14, 13, 12, 12, 11, 11, 11, 10, 7, 5, 3, 1, 0], -1, 10), arp: M([12, 12, 7, 7, 0]), duty: M([1, 1, 2]) }),
  ] };
  const chord = { name: 'Fast arp', color: CS.COLORS[4], layers: [
    layer({ name: 'Major', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 4, 7], 0), duty: M([2, 2, 1]) }),
    layer({ from: 80, name: 'Wide', vol: M([12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 7, 5, 3, 1, 0], -1, 12), arp: M([0, 7, 12, 16, 19, 24], 0), duty: M([2, 2, 1]) }),
  ] };
  const bass = { name: 'Bass', color: CS.COLORS[5], layers: [layer({ vol: M([15]) }), layer({ from: 100, name: 'Blip', vol: M([15]), pit: M([64, -24, -24, -16]) })] };
  const kick = { name: 'Kick', color: CS.COLORS[1], layers: [layer({ vol: M([13, 10, 7, 4, 2, 0]), arp: M([0, 1, 2, 3]) })] };
  const snare = { name: 'Snare', color: CS.COLORS[2], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), arp: M([0, 0, 1, 1, 2]) })] };
  const hat = { name: 'Hat', color: CS.COLORS[3], layers: [layer({ vol: M([9, 5, 3, 1, 0]) }), layer({ from: 96, name: 'Open', vol: M([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]) })] };
  const vrc = { name: 'VRC pad', color: CS.COLORS[6], layers: [layer({ vol: M([2, 4, 6, 7, 8, 8, 9, 9, 9, 9, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0], -1, 15), duty: M([5]) })] };
  const saw = { name: 'Saw brass', color: CS.COLORS[7], layers: [layer({ vol: M([8, 10, 11, 12, 12, 11, 11, 11, 10, 10, 10, 10, 9, 6, 3, 1, 0], -1, 13) })] };
  return { v: 1, title: 'Untitled', author: '', copyright: '', chips: { VRC6: true }, insts: [lead, chord, bass, kick, snare, hat, vrc, saw], samples: [], songs: [newSong('song1')] };
}
CS.newProject = newProject;

// a project read from a file: fills what older or hand-written files leave out
function normalize(p) {
  p = Object.assign(newProject(), p || {}); p.chips = p.chips || {};
  p.insts.forEach((I, k) => { if (!I.color) I.color = CS.COLORS[k % CS.COLORS.length]; if (!I.name) I.name = 'inst' + k; });
  for (const I of p.insts) { I.layers = (I.layers && I.layers.length ? I.layers : [layer()]).map(layer); I.layers.sort((a, b) => a.from - b.from); I.layers[0].from = 0; }
  for (const s of p.songs) { s.tracks = s.tracks || {}; for (const id in s.tracks) s.tracks[id].notes = s.tracks[id].notes || []; if (s.loop == null) s.loop = 0; s.t16 = s.t16 || 6; s.bar = s.bar || 16; }
  return p;
}
CS.normalize = normalize;
CS.clone = o => JSON.parse(JSON.stringify(o));
CS.NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
CS.noteName = p => CS.NOTE_NAMES[((p % 12) + 12) % 12] + (Math.floor(p / 12) - 1);
})(typeof globalThis !== 'undefined' ? globalThis : this);
