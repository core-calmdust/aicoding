/* CHIP STUDIO — the sequencer. Once a frame (the NSF play call, 16639 µs) it steps every channel's note, instrument
   macros (volume · arpeggio · pitch · duty, with loop and release points), vibrato and portamento, and turns the result
   into register writes for the chips. The page plays those writes through the emulators (render.js); the NSF export
   stores the very same writes and a 6502 player replays them (io/nsf.js), so what is heard while editing is the NSF.
   The note / macro semantics are BITBOX's (bitbox/js/chip-worklet.js frame()), so a BITBOX song imported here plays
   exactly as in the game: pitch macro and vibrato in 1/16 semitones, gate in frames, slur, slide speed in 1/16 st a frame.
   What this adds: an instrument holds articulation layers chosen by the note's velocity (each layer its own macros),
   and the velocity sets the note's volume through the layer's curve. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const CPU = 1789773;
CS.CPU = CPU;
CS.FRAME = CPU * 16639 / 1e6;   // CPU cycles a frame (NSF NTSC play rate)
CS.FPS = 1e6 / 16639;

/* ---------------- channels ---------------- */
// kind: what the channel's voice is; the instrument editor shows the macros that kind has
const CH = [
  { id: 'P1', chip: '2A03', kind: 'pulse', base: 0x4000, short: 'PU1' },
  { id: 'P2', chip: '2A03', kind: 'pulse', base: 0x4004, short: 'PU2' },
  { id: 'TRI', chip: '2A03', kind: 'tri', short: 'TRI' },
  { id: 'NOI', chip: '2A03', kind: 'noise', short: 'NOI' },
  { id: 'DPCM', chip: '2A03', kind: 'dpcm', short: 'DMC' },
  { id: 'V1', chip: 'VRC6', kind: 'vpulse', base: 0x9000, short: 'VP1' },
  { id: 'V2', chip: 'VRC6', kind: 'vpulse', base: 0xA000, short: 'VP2' },
  { id: 'SAW', chip: 'VRC6', kind: 'saw', short: 'SAW' },
];
CS.CH = CH;
CS.CHIPS = ['2A03', 'VRC6', 'VRC7', 'FDS', 'MMC5', 'N163', '5B'];
CS.chipOn = (proj, chip) => chip === '2A03' || !!(proj.chips && proj.chips[chip]);
CS.channels = proj => CH.filter(c => CS.chipOn(proj, c.chip));
// the range of each macro, per channel kind
CS.KIND = {
  pulse: { duty: [0, 3], vol: 15, label: 'Pulse' },
  tri: { duty: null, vol: 15, label: 'Triangle' },
  noise: { duty: [0, 1], vol: 15, label: 'Noise', noise: true },
  dpcm: { duty: null, vol: 0, label: 'DPCM', drum: true },
  vpulse: { duty: [0, 7], vol: 15, label: 'VRC6 Pulse' },
  saw: { duty: null, vol: 15, label: 'Sawtooth' },
};

/* ---------------- instruments ---------------- */
const seqOf = m => m && m.v && m.v.length ? m : null;
// one flat instrument per (instrument, layer): the shape the voice reads
function resolve(inst) {
  return (inst.layers || []).map(L => ({
    vol: seqOf(L.vol), arp: seqOf(L.arp), pit: seqOf(L.pit), duty: seqOf(L.duty),
    d: L.d != null ? L.d : 2, mode: L.mode || 0, arpX: L.arpX || 1, vv: L.velVol !== false, curve: L.curve || 1,
  }));
}
// the layer a velocity picks: the last one that starts at or below it
function layerOf(inst, vel) { const Ls = inst.layers || []; let k = 0; for (let i = 0; i < Ls.length; i++) if (vel >= (Ls[i].from || 0)) k = i; return k; }
// velocity 0..127 → volume 0..15 (curve 1 = linear; >1 bends toward soft, <1 toward loud)
function velVol(vel, curve) { const x = Math.max(0, Math.min(127, vel)) / 127; return Math.round(15 * (curve === 1 ? x : Math.pow(x, curve))); }
CS.resolve = resolve; CS.layerOf = layerOf; CS.velVol = velVol;

/* ---------------- DPCM memory ---------------- */
// samples sit from $C000, 64-byte aligned, each padded to 16n+1 bytes (what $4012/$4013 can address)
function dmcLayout(samples) {
  const mem = new Uint8Array(0x4000).fill(0x55), map = []; let at = 0;
  for (const s of samples || []) {
    let b = Array.from(s.data || []); while ((b.length - 1) % 16) b.push(0x55);
    if (b.length > 4081) b.length = 4081;
    if (at + b.length > 0x4000) { map.push(null); continue; }
    mem.set(b, at); map.push({ a: at >> 6, l: (b.length - 1) >> 4, rate: s.rate != null ? s.rate : 15, loop: !!s.loop, dac: s.dac });
    at += b.length; while (at % 64) at++;
  }
  return { mem, map, used: at };
}
CS.dmcLayout = dmcLayout;

/* ---------------- compiling a song ---------------- */
// events per channel: [tick, pitch, gate, layer-instrument index, vol, vibD, vibS, slide, duty, slur]
function compile(proj, song) {
  const flat = [], key = new Map();
  const fi = (ii, li) => { const k = ii * 64 + li; if (!key.has(k)) { key.set(k, flat.length); flat.push(resolve(proj.insts[ii] || { layers: [{}] })[li] || {}); } return key.get(k); };
  const ch = {};
  for (const c of CH) {
    const tr = song.tracks && song.tracks[c.id]; if (!tr || !tr.notes) { ch[c.id] = []; continue; }
    const ev = [];
    for (const n of tr.notes) {
      const inst = proj.insts[n.i] || null, li = inst ? layerOf(inst, n.v) : 0, L = inst ? inst.layers[li] : null;
      const vol = c.kind === 'dpcm' ? 15 : (L && L.velVol === false ? 15 : velVol(n.v, (L && L.curve) || 1));
      const fx = n.fx || {};
      ev.push([n.t, n.p, Math.max(1, n.d), inst ? fi(n.i, li) : fi(0, 0), vol, fx.vd || 0, fx.vs || 0, fx.port || 0, fx.duty != null ? fx.duty : -1, fx.slur ? 1 : 0]);
    }
    ev.sort((a, b) => a[0] - b[0]);
    ch[c.id] = ev;
  }
  return { len: song.len, loop: song.loop != null ? song.loop : 0, ch, insts: flat };
}
CS.compile = compile;

/* ---------------- the voice ---------------- */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function seq(m, i, released) {   // FamiTracker-style step: [value, next index]
  const arr = m.v, len = arr.length, loop = m.loop != null ? m.loop : -1, rel = m.rel != null ? m.rel : -1;
  const val = arr[Math.min(i, len - 1)];
  let nx = i + 1;
  if (!released && rel >= 0 && rel < len) { if (nx >= rel) nx = loop >= 0 && loop < rel ? loop : rel - 1; }
  else if (nx >= len) nx = loop >= 0 && (rel < 0 || loop >= rel) ? loop : len - 1;
  return [val, Math.max(0, nx)];
}
class Voice {
  constructor(c) { this.c = c; this.kind = c.kind; this.reset(); }
  reset() {
    this.inst = null; this.on = false; this.gate = 0; this.vol = 15; this.pitch = 60; this.target = 60; this.slide = 0;
    this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.rel = false; this.vibD = 0; this.vibS = 0; this.vibP = 0;
    this.dutyO = -1; this.outVol = 0; this.duty = 2; this.per = 0; this.nidx = 0; this.mode = 0; this.dmc = -1; this.note = -1;
  }
  trigger(n, insts) {
    const inst = insts[n[3]] || insts[0] || {};
    const wasOn = this.on && this.outVol > 0;
    this.inst = inst; this.gate = n[2]; this.vol = n[4]; this.vibD = n[5]; this.vibS = n[6]; this.dutyO = n[8]; this.note = n[1];
    if (this.kind === 'dpcm') { this.dmc = n[1]; this.on = true; return; }
    if (n[9] && wasOn) { this.rel = false; this.pitch = this.target = n[1]; this.slide = 0; return; }
    this.rel = false; this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.on = true;
    if (n[7] > 0 && wasOn) { this.target = n[1]; this.slide = n[7]; } else { this.pitch = this.target = n[1]; this.slide = 0; }
    if (this.kind === 'noise') this.mode = inst.mode ? 1 : 0;
  }
  release() {
    const v = this.inst && this.inst.vol;
    if (v && v.rel != null && v.rel >= 0 && v.rel < v.v.length) { this.rel = true; this.iv = v.rel; }
    else { this.on = false; this.outVol = 0; }
  }
  frame() {
    if (this.kind === 'dpcm') return;
    if (!this.on) { this.outVol = 0; return; }
    const inst = this.inst || {};
    if (this.gate > 0) { this.gate--; if (this.gate === 0) { this.release(); if (!this.on) return; } }
    let iv = 15;
    if (inst.vol) {
      const [val, nx] = seq(inst.vol, this.iv, this.rel); iv = val;
      if (this.rel && nx === this.iv && val === 0) { this.on = false; this.outVol = 0; return; }
      this.iv = nx;
    }
    const out = iv > 0 && this.vol > 0 ? Math.max(1, Math.ceil(iv * this.vol / 15)) : 0;
    let arp = 0;
    if (inst.arp) { const [val, nx] = seq(inst.arp, this.ia, this.rel); arp = val; this.ia = nx; }
    if (inst.pit) {
      const p = inst.pit, L = p.v.length;
      if (this.ip < L) { this.pacc += p.v[this.ip]; this.ip++; if (this.ip >= L && p.loop != null && p.loop >= 0) this.ip = p.loop; }
    }
    if (inst.duty) { const [val, nx] = seq(inst.duty, this.id, this.rel); this.duty = val; this.id = nx; }
    else this.duty = inst.d != null ? inst.d : 2;
    if (this.dutyO >= 0) this.duty = this.dutyO;
    if (this.kind === 'noise') { this.mode = this.duty & 1 && inst.duty ? 1 : inst.mode ? 1 : 0; }
    if (this.slide > 0 && this.pitch !== this.target) {
      const d = this.target - this.pitch, st = this.slide / 16;
      this.pitch = Math.abs(d) <= st ? this.target : this.pitch + Math.sign(d) * st;
    }
    let vib = 0;
    if (this.vibD > 0) { this.vibP += this.vibS / 64; vib = Math.sin(this.vibP * 2 * Math.PI) * this.vibD / 16; }
    if (this.kind === 'noise') { this.nidx = Math.max(0, Math.min(15, Math.round(this.pitch) + arp)); this.outVol = out; return; }
    const f = mtof(this.pitch + arp + this.pacc / 16 + vib), k = this.kind;
    if (k === 'tri') this.per = Math.max(2, Math.min(2047, Math.round(CPU / (32 * f) - 1)));
    else if (k === 'saw') this.per = Math.max(1, Math.min(4095, Math.round(CPU / (14 * f) - 1)));
    else this.per = Math.max(8, Math.min(k === 'vpulse' ? 4095 : 2047, Math.round(CPU / (16 * f) - 1)));
    this.outVol = k === 'tri' ? (out > 0 ? 1 : 0) : out;
  }
  // this voice's registers as they should stand now
  regs(w) {
    const c = this.c, v = this.outVol, p = this.per;
    switch (this.kind) {
      case 'pulse': w(c.base, ((this.duty & 3) << 6) | 0x30 | (v > 0 && p ? v : 0)); w(c.base + 1, 0x08);
        if (p) { w(c.base + 2, p & 255); w(c.base + 3, (p >> 8) | 0xF8); } break;
      case 'tri': w(0x4008, v > 0 && p ? 0xFF : 0x80); if (p) { w(0x400A, p & 255); w(0x400B, (p >> 8) | 0xF8); } break;
      case 'noise': w(0x400C, 0x30 | (v > 0 ? v : 0)); w(0x400E, (this.mode ? 0x80 : 0) | this.nidx); w(0x400F, 0xF8); break;
      case 'vpulse': w(c.base, ((this.duty & 7) << 4) | (v > 0 && p ? v : 0)); if (p) { w(c.base + 1, p & 255); w(c.base + 2, 0x80 | (p >> 8)); } break;
      case 'saw': w(0xB000, v > 0 && p ? Math.round(v * 42 / 15) : 0); if (p) { w(0xB001, p & 255); w(0xB002, 0x80 | (p >> 8)); } break;
    }
  }
}

/* ---------------- the sequencer ---------------- */
class Sequencer {
  constructor() {
    this.voices = {}; for (const c of CH) this.voices[c.id] = new Voice(c);
    this.song = null; this.tick = 0; this.ptr = {}; this.playing = false; this.shadow = new Map(); this.full = true;
    this.dmap = []; this.chips = { VRC6: true }; this.live = {}; this.liveInsts = []; this.init = true;
  }
  setChips(chips) { this.chips = Object.assign({}, chips || {}); this.full = true; }
  setSamples(map) { this.dmap = map || []; }
  load(song) { this.song = song; this.seek(0); }
  seek(t) {
    const s = this.song; if (!s) return;
    if (t >= s.len && s.loop >= 0 && s.len > s.loop) t = s.loop + (t - s.loop) % (s.len - s.loop);
    this.tick = t; for (const id in s.ch) { const ev = s.ch[id]; let i = 0; while (i < ev.length && ev[i][0] < t) i++; this.ptr[id] = i; }
  }
  start(at) { for (const id in this.voices) this.voices[id].reset(); this.seek(at || 0); this.playing = true; this.full = true; this.init = true; this.ended = false; }
  stop() { this.playing = false; for (const id in this.voices) { const v = this.voices[id]; v.on = false; v.outVol = 0; } }
  // a note played by hand (the keyboard, a click on the roll): [pitch, vel→vol, layer instrument]; null lets it go
  setLive(id, ev, insts) {
    const v = this.voices[id]; if (!v) return;
    if (ev) { this.live[id] = true; this.liveInsts = insts; v.trigger(ev, insts); v.gate = ev[2] || 0; this.livePend = this.livePend || []; if (v.kind === 'dpcm') this.livePend.push(id); }
    else if (this.live[id]) { if (v.on && v.kind !== 'dpcm') v.release(); this.live[id] = 'off'; }
  }
  // one frame: steps the song and every voice, and lists the register writes ([addr, value, ...]) it takes
  frame(out) {
    out = out || []; const s = this.song, trig = [];
    if (this.playing && s) {
      if (this.tick >= s.len) {
        if (s.loop < 0) { this.stop(); this.ended = true; }
        else { this.seek(s.loop); this.full = true; }
      }
      if (this.playing) for (const id in s.ch) {
        const ev = s.ch[id]; let p = this.ptr[id] || 0; const v = this.voices[id];
        while (p < ev.length && ev[p][0] <= this.tick) {
          if (!this.live[id] || this.live[id] === 'off') { if (ev[p][1] < 0) v.release(); else { v.trigger(ev[p], s.insts); if (v.kind === 'dpcm') trig.push(v.dmc); } }
          p++;
        }
        this.ptr[id] = p;
      }
    }
    if (this.livePend) { for (const id of this.livePend) trig.push(this.voices[id].dmc); this.livePend = null; }
    for (const id in this.voices) { this.voices[id].frame(); if (this.live[id] === 'off' && !this.voices[id].on) delete this.live[id]; }
    // DPCM: a trigger restarts the sample
    for (const k of trig) {
      const m = this.dmap[k]; if (!m) continue;
      out.push(0x4015, 0x0F, 0x4010, (m.loop ? 0x40 : 0) | m.rate, 0x4012, m.a, 0x4013, m.l);
      if (m.dac != null) out.push(0x4011, m.dac);
      out.push(0x4015, 0x1F);
    }
    if (this.init) { this.init = false; out.unshift(0x4017, 0x40, 0x4015, 0x0F); }
    const full = this.full; this.full = false; const sh = this.shadow;
    const w = (a, val) => { if (!full && sh.get(a) === val) return; sh.set(a, val); out.push(a, val); };
    for (const c of CH) { if (c.chip !== '2A03' && !this.chips[c.chip]) continue; this.voices[c.id].regs(w); }
    if (this.playing && s) this.tick++;
    return out;
  }
  // what the editor shows per channel: volume, pitch (for the meters and the keyboard)
  state() { const o = {}; for (const id in this.voices) { const v = this.voices[id]; o[id] = [v.outVol, v.kind === 'noise' ? v.nidx : v.pitch, v.on ? 1 : 0]; } return o; }
}
CS.Sequencer = Sequencer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
