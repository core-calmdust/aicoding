/* CHIP STUDIO — the project: a module of songs that share instruments and DPCM samples (as a FamiTracker module,
   or as a BITBOX game's music.js does).
     proj  = { v, title, author, copyright, chips: { VRC6, VRC7, FDS, MMC5, N163, 5B }, insts, samples, songs, bitbox? }
     inst  = { name, color, layers: [layer, …] }      the layer a note uses is the last whose `from` ≤ its velocity
     layer = { from, name, vol, arp, pit, duty: { v: [..], loop, rel } | null, d (duty without a macro), mode (noise),
               velVol (velocity sets the volume, default true), curve (velocity curve, 1 = linear),
               patch (VRC7 0-15, 0 = custom), custom (8 bytes), sus (VRC7 sustain),
               fdsw ([64 × 0-63] waves), fmod { tab: 32 × 0-7, depth, rate, rel (rate × pitch / 16), delay },
               nw ([n × 0-15] N163 waves), ay (5B mixer bits: 1 tone, 2 noise, 4 envelope), np (noise 0-31),
               env (5B envelope shape 8-15, 0 none), envX (envelope speed in octaves above the note) }
     chips.N163 is the number of N163 channels (1-8).
     song  = { name, t16 (frames per 16th), bar (16ths a bar), len, loop (frame, -1 = none), tracks: { P1: { notes } … },
               groove ([frames per 16th, …] cycling, instead of t16), tempo ([{ at: 16th, t16 | groove }] changes) }
     note  = { t, d (frames), p (MIDI note · noise period 0-15 · DPCM sample), v (velocity 0-127), i (instrument),
               fx: { vd, vs (vibrato), port (slide), duty (override), slur, vsl, fine, ns, nss, sw, doff, dz, rtg } }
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
  // the expansion chips (each zone keeps its own chip settings, so one instrument can play anywhere)
  const flute = { name: 'FM flute', color: CS.COLORS[8], layers: [
    layer({ name: 'Flute', patch: 4, sus: true, vol: M([15]) }),
    layer({ from: 100, name: 'Brass', patch: 12, sus: true, vol: M([15]), pit: M([-24, 8, 8, 8]) }),
  ] };
  const fmBass = { name: 'FM bass', color: CS.COLORS[9], layers: [layer({ patch: 0, custom: [0x01, 0x02, 0xD3, 0x05, 0xC9, 0x95, 0x03, 0x02], vol: M([15]) })] };
  const fdsLead = { name: 'FDS lead', color: CS.COLORS[10], layers: [
    layer({ vol: M([15, 14, 13, 13, 12, 12, 11], -1, -1), fdsw: [CS.FDS_WAVE.map((v, i) => Math.max(0, Math.min(63, Math.round(v * 0.8 + (i < 32 ? 12 : 0)))))] }),
    layer({ from: 90, name: 'Vibrato', vol: M([15, 14, 13, 13, 12, 12, 11], -1, -1), fdsw: [CS.FDS_WAVE.slice()], fmod: { tab: CS.FDS_MOD.slice(), depth: 14, rate: 40, rel: false, delay: 18 } }),
  ] };
  const nBell = { name: 'N163 bell', color: CS.COLORS[11], layers: [layer({ vol: M([15, 13, 11, 10, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]), nw: [[8, 12, 15, 15, 13, 10, 8, 6, 9, 12, 13, 11, 7, 3, 1, 0, 1, 3, 6, 9, 10, 8, 5, 2, 2, 4, 7, 8, 7, 5, 4, 5]] })] };
  const buzz = { name: '5B buzz bass', color: CS.COLORS[2], layers: [layer({ ay: 4, env: 10, envX: 0, vol: M([15]) }), layer({ from: 100, name: 'Square', ay: 1, vol: M([15, 13, 12, 11, 11, 10]) })] };
  return { v: 1, title: 'Untitled', author: '', copyright: '', chips: { VRC6: true }, insts: [lead, chord, bass, kick, snare, hat, vrc, saw, flute, fmBass, fdsLead, nBell, buzz], samples: [], songs: [newSong('song1')] };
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
