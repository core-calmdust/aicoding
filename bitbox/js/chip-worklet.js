/* BITBOX chip — an AudioWorklet that plays like a Famicom with a VRC6 on the cartridge.
   2A03: pulse ×2 (duty 12.5/25/50/75 %, 4-bit volume), triangle (32-step, no volume), noise (15-bit LFSR, long/short mode,
   16 periods), DPCM (1-bit delta samples, 7-bit counter). VRC6: pulse ×2 (duty 1/16…8/16), sawtooth (6-bit accumulator rate).
   Pitches are quantised to the real period registers (CPU 1.789773 MHz) so the tuning drifts exactly as the hardware does.
   The 2A03 channels go through the console's non-linear mixer (nesdev formulas); a 37 Hz high-pass and 14 kHz low-pass
   stand in for the Famicom's output stage. Pulse and saw edges are band-limited with polyBLEP so high notes don't alias
   into mush at 44.1/48 kHz.
   The sequencer runs here, at 60 Hz frame ticks counted in samples, so music and SFX timing never depend on the main thread.
   Song / SFX data comes pre-compiled (chip.js): per channel a list of notes [tick, pitch, gate, inst, vol, vibDepth, vibSpeed, slide, duty].
   SFX play on their own three voices (pulse, pulse, noise) on top of the music, which dips a little while they sound. */
const CPU = 1789773;
const DMC_RATES = [428, 380, 340, 320, 286, 254, 226, 214, 190, 160, 142, 128, 106, 84, 72, 54];
const NOISE_P = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
const DUTY_2A03 = [0.125, 0.25, 0.5, 0.75];
const TRI = []; for (let i = 0; i < 32; i++) TRI.push(i < 16 ? 15 - i : i - 16);

function blep(t, dt) {
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

class Voice {
  constructor(kind) { this.kind = kind; this.reset(); }
  reset() {
    this.inst = null; this.on = false; this.gate = 0; this.vol = 15; this.pitch = 60; this.target = 60; this.slide = 0;
    this.iv = 0; this.ia = 0; this.ip = 0; this.id = 0; this.pacc = 0; this.rel = false; this.vibD = 0; this.vibS = 0; this.vibP = 0;
    this.dutyO = -1; this.outVol = 0; this.duty = 2; this.freq = 0; this.phase = 0; this.period = 0;
    this.lfsr = 1; this.ncount = 0; this.nout = 0; this.shortMode = false;
    this.triStep = 0; this.dmc = null; this.dpos = 0; this.dbit = 0; this.dlevel = 64; this.dacc = 0;
  }
}

class Chip extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sr = sampleRate;
    this.insts = []; this.samples = [];
    this.kinds = ['p', 'p', 't', 'n', 'd', 'v', 'v', 's'];          // P1 P2 TRI NOI DMC V1 V2 SAW
    this.mus = this.kinds.map(k => new Voice(k));
    this.sfx = [new Voice('p'), new Voice('p'), new Voice('n')];      // SFX: pulse, pulse, noise
    this.song = null; this.tick = 0; this.ptr = []; this.playing = false; this.paused = false;
    this.tempo = 1; this.acc = 0; this.spt = this.sr / 60;
    this.sfxQ = [null, null, null]; this.sfxPtr = [0, 0, 0]; this.sfxTick = [0, 0, 0]; this.sfxPri = [0, 0, 0];
    this.mVol = 0.9; this.sVol = 0.9; this.fade = 1; this.fadeTo = 1; this.fadeStep = 0; this.duck = 1;
    // de-click (こあ 2026-12-11「サウンドがプチプチいうことがある（曲の切れ目とか？）」): the 2A03 mixer's output is all on one side of
    // zero, so cutting a song, or stepping its gain, is a step in DC that the output filter turns into a click. The music gain
    // (volume × fade × duck) now glides per sample (gS → gT), and at a cut (stop, a new song, a jingle's end) the
    // jump from the last output to the new one is taken up by dcm, which then decays to nothing in ~8 ms.
    this.duckT = 1; this.gS = 0.9; this.lastM = 0; this.dcm = 0; this.cut = false;
    this.hpX = 0; this.hpY = 0; this.lp = 0;
    this.hpA = 1 / (1 + 2 * Math.PI * 37 / this.sr);
    this.lpA = 1 - Math.exp(-2 * Math.PI * 14000 / this.sr);
    this.hs = 0; this.setHw(false);
    this.port.onmessage = e => this.msg(e.data);
    this.reportT = 0;
  }
  // hw: mix like the cartridge does as an NSF player (Game_Music_Emu) plays it (こあ 2026-12-12「NSFプレイヤーを実装してゲームの
  // BGMをこのサウンドにしてほしい」, IRON ZEPPELIN). Measured against an NSF of the same register writes: the VRC6 voices share one
  // volume unit, so the saw's 0..31 stands twice as tall as a pulse's 0..15 (not halved), a VRC6 pulse sits a touch above a 2A03
  // pulse, the top is a little brighter than the polyBLEP edges leave it (a high shelf, +2 dB from ~6 kHz). Whole-song bands within
  // 0.5 dB of the NSF (tools/bitbox-nsf.js renders it; compare with bitbox-music-check.js).
  setHw(on) {
    this.hw = on;
    this.vk = on ? 0.0086 : 0.00752; this.sk = on ? 0.0086 : 0.00376;
    this.hpA = 1 / (1 + 2 * Math.PI * (on ? 30 : 37) / this.sr);
    this.hsA = 1 - Math.exp(-2 * Math.PI * 6000 / this.sr); this.hsG = on ? 0.25 : 0;
    this.mG = 1;   // (kept at 1: st3 peaks near full scale at the top music volume)
  }
  msg(d) {
    if (d.type === 'insts') { this.insts = d.insts; this.samples = d.samples || this.samples; if (!!d.hw !== this.hw) this.setHw(!!d.hw); }
    else if (d.type === 'play') {
      this.cut = true; this.song = d.song; this.name = d.name || null; this.tick = 0; this.ptr = this.song.ch.map(() => 0); this.playing = true; this.paused = false; this.acc = 0;
      this.tempo = d.tempo || 1; this.fade = 1; this.fadeTo = 1;
      for (const v of this.mus) { const k = v.kind; v.reset(); v.kind = k; }
      if (d.at) this.seek(d.at);
      // a fresh output (chip.js rebuilds the context after the page was away): the song carries on where the old one was
      if (d.snap) { const q = d.snap; this.macc = q.macc || 0; this.paused = !!q.paused; this.pg = q.paused ? 0 : 1; this.fade = q.fade; this.fadeTo = q.fadeTo; this.fadeStep = q.fadeStep || 0; }
    }
    else if (d.type === 'snap') {
      this.port.postMessage({ type: 'snap', id: d.id, name: this.playing ? this.name : null, tick: this.tick, tempo: this.tempo, macc: this.macc || 0,
        paused: this.paused, fade: this.fade, fadeTo: this.fadeTo, fadeStep: this.fadeStep });
    }
    else if (d.type === 'stop') { this.cut = true; this.playing = false; this.musOn = false; for (const v of this.mus) { v.on = false; v.outVol = 0; v.dmc = null; } }
    else if (d.type === 'pause') this.paused = !!d.on;
    else if (d.type === 'tempo') this.tempo = d.v;
    else if (d.type === 'fade') { this.fadeTo = d.to; this.fadeStep = (d.to - this.fade) / Math.max(1, d.ticks || 1); }
    else if (d.type === 'vol') { this.mVol = d.m; this.sVol = d.s; }
    else if (d.type === 'sfx') {
      // each SFX names the voices it uses; a lower-priority SFX does not interrupt a higher one still sounding
      for (let i = 0; i < 3; i++) {
        const ev = d.sfx.ch[i]; if (!ev || !ev.length) continue;
        if (this.sfxQ[i] && (d.pri || 0) < this.sfxPri[i]) continue;
        this.sfxQ[i] = ev; this.sfxPtr[i] = 0; this.sfxTick[i] = 0; this.sfxPri[i] = d.pri || 0;
        const v = this.sfx[i], k = v.kind; v.reset(); v.kind = k;
      }
      // start it on the very next sample instead of at the next 60 Hz tick (up to 16.7 ms later): the SFX tick clock
      // re-phases to this moment (SFX already sounding lose under one tick, which nobody hears). The music has its own clock.
      this.acc = this.spt - 1;
    }
  }
  seek(t) { // jump the sequencer (used to resume a song after pause screens)
    const s = this.song; if (!s) return;
    if (t >= s.len) t = s.loop + (t - s.loop) % Math.max(1, s.len - s.loop);
    this.tick = t; this.ptr = s.ch.map(ev => { let i = 0; while (i < ev.length && ev[i][0] < t) i++; return i; });
  }
  trigger(v, n) {
    // n = [tick, pitch, gate, inst, vol, vibD, vibS, slide, duty]
    const inst = this.insts[n[3]] || this.insts[0];
    const wasOn = v.on && v.outVol > 0;
    v.inst = inst; v.gate = n[2]; v.vol = n[4]; v.vibD = n[5]; v.vibS = n[6]; v.dutyO = n[8];
    if (n[9] && wasOn) { v.rel = false; v.pitch = v.target = n[1]; v.slide = 0; return; }
    v.rel = false; v.iv = 0; v.ia = 0; v.ip = 0; v.id = 0; v.pacc = 0; v.on = true;
    if (v.kind === 'd') {
      const smp = this.samples[n[1]]; v.dmc = smp || null; v.dpos = 0; v.dbit = 0; v.dacc = 0;
      if (smp) { v.drate = CPU / DMC_RATES[smp.rate]; }   // the DAC level is not jumped to smp.start: that step popped on every drum hit
      return;
    }
    if (n[7] > 0 && wasOn) { v.target = n[1]; v.slide = n[7]; }
    else { v.pitch = v.target = n[1]; v.slide = 0; }
    if (v.kind === 'n') { v.shortMode = !!(inst && inst.mode); }
    if (v.kind === 'p' || v.kind === 'v' || v.kind === 's') { if (!wasOn) v.phase = 0; }
  }
  release(v) {
    const inst = v.inst;
    if (inst && inst.rel != null && inst.rel >= 0 && inst.vol && inst.rel < inst.vol.length) { v.rel = true; v.iv = inst.rel; }
    else { v.on = false; v.outVol = 0; }
  }
  // FamiTracker-style sequence step. Before key-off a sequence with a release point plays [0, rel) (looping from
  // `loop` if that lies inside, otherwise holding its last sustain value); after key-off it plays [rel, end) and holds.
  // Without a release point it plays to the end, then loops from `loop` or holds the last value.
  seq(arr, loop, rel, i, released) {
    const len = arr.length;
    const val = arr[Math.min(i, len - 1)];
    let nx = i + 1;
    if (!released && rel != null && rel >= 0 && rel < len) { if (nx >= rel) nx = loop != null && loop >= 0 && loop < rel ? loop : rel - 1; }
    else if (nx >= len) nx = loop != null && loop >= 0 && (rel == null || rel < 0 || loop >= rel) ? loop : len - 1;
    return [val, Math.max(0, nx)];
  }
  frame(v) { // one 60 Hz tick of envelopes for a voice
    if (v.kind === 'd') return;
    if (!v.on) { v.outVol = 0; return; }
    const inst = v.inst || {};
    if (v.gate > 0) { v.gate--; if (v.gate === 0) { this.release(v); if (!v.on) return; } }
    let iv = 15;
    if (inst.vol && inst.vol.length) {
      const [val, nx] = this.seq(inst.vol, inst.loop, inst.rel, v.iv, v.rel);
      iv = val;
      if (v.rel && nx === v.iv && val === 0) { v.on = false; v.outVol = 0; return; }
      v.iv = nx;
    }
    const out = iv > 0 && v.vol > 0 ? Math.max(1, Math.ceil(iv * v.vol / 15)) : 0;
    let arp = 0;
    // arpX: arp steps per 60 Hz tick (2 = a 120 Hz arpeggio, switched mid-tick in process(): こあ「startのアルペジオ、もう少し早めがいい」)
    let arps = null;
    if (inst.arp && inst.arp.length) { const k = inst.arpX || 1; arps = []; for (let j = 0; j < k; j++) { const [val, nx] = this.seq(inst.arp, inst.arpLoop, -1, v.ia, false); arps.push(val); v.ia = nx; } arp = arps[0]; }
    if (inst.pit && inst.pit.length) {
      if (v.ip < inst.pit.length) { v.pacc += inst.pit[v.ip]; v.ip++; if (v.ip >= inst.pit.length && inst.pitLoop != null && inst.pitLoop >= 0) v.ip = inst.pitLoop; }
    }
    if (inst.duty && inst.duty.length) { const [val, nx] = this.seq(inst.duty, inst.dutyLoop, -1, v.id, false); v.duty = val; v.id = nx; }
    else v.duty = inst.d != null ? inst.d : 2;
    if (v.dutyO >= 0) v.duty = v.dutyO;
    if (v.slide > 0 && v.pitch !== v.target) {
      const d = v.target - v.pitch, st = v.slide / 16;
      v.pitch = Math.abs(d) <= st ? v.target : v.pitch + Math.sign(d) * st;
    }
    let vib = 0;
    if (v.vibD > 0) { v.vibP += v.vibS / 64; vib = Math.sin(v.vibP * 2 * Math.PI) * v.vibD / 16; }
    if (v.kind === 'n') {
      const idx = Math.max(0, Math.min(15, Math.round(v.pitch) + arp));
      v.nper = NOISE_P[idx]; v.outVol = out; return;
    }
    const qf = a => {   // the frequency the chip's period register can really make
      const f = mtof(v.pitch + a + v.pacc / 16 + vib); let per;
      if (v.kind === 't') { per = Math.max(2, Math.min(2047, Math.round(CPU / (32 * f) - 1))); return CPU / (32 * (per + 1)); }
      if (v.kind === 's') { per = Math.max(1, Math.min(4095, Math.round(CPU / (14 * f) - 1))); return CPU / (14 * (per + 1)); }
      per = Math.max(8, Math.min(v.kind === 'v' ? 4095 : 2047, Math.round(CPU / (16 * f) - 1))); return CPU / (16 * (per + 1));
    };
    v.freq = qf(arp); v.arpF = arps && arps.length > 1 ? arps.map(qf) : null;
    v.outVol = v.kind === 't' ? (out > 0 ? 1 : 0) : out;
  }
  // per-sample generators -------------------------------------------------------------
  pulse(v, duty) {
    if (v.outVol <= 0 || !v.freq) return 0;
    const dt = v.freq / this.sr; let t = v.phase;
    let y = t < duty ? 1 : 0;
    y += 0.5 * blep(t, dt);
    let t2 = t - duty; if (t2 < 0) t2 += 1;
    y -= 0.5 * blep(t2, dt);
    t += dt; if (t >= 1) t -= 1; v.phase = t;
    return y * v.outVol;
  }
  saw(v) {
    if (v.outVol <= 0 || !v.freq) return 0;
    const A = Math.round(v.outVol * 42 / 15);     // accumulator rate (0..42 stays clear of the 8-bit wrap)
    const dt = v.freq / this.sr; let t = v.phase;
    let y = (Math.floor(t * 7) * A) >> 3;
    const top = (6 * A) >> 3;                      // band-limit the reset (top step back to 0)
    if (t < dt) { const x = t / dt; y += top * 0.5 * (1 - x) * (1 - x); }
    else if (t > 1 - dt) { const x = (1 - t) / dt; y -= top * 0.5 * (1 - x) * (1 - x); }
    t += dt; if (t >= 1) t -= 1; v.phase = t;
    return y;
  }
  tri(v) {
    // the triangle has no volume: silenced, it holds its current step (no click), as on the hardware
    if (v.outVol > 0 && v.freq && v.freq < 12000) { v.phase += v.freq / this.sr * 32; while (v.phase >= 32) v.phase -= 32; }
    return TRI[Math.floor(v.phase) & 31];
  }
  noise(v) {
    const rate = CPU / (v.nper || 4) / this.sr;
    v.ncount += rate;
    while (v.ncount >= 1) {
      v.ncount -= 1;
      const fb = (v.lfsr & 1) ^ ((v.lfsr >> (v.shortMode ? 6 : 1)) & 1);
      v.lfsr = (v.lfsr >> 1) | (fb << 14);
    }
    return (v.lfsr & 1) ? 0 : v.outVol;
  }
  dpcm(v) {
    const s = v.dmc; if (!s) { v.drel = (v.drel || 0) + 1; if (v.drel >= 96) { v.drel = 0; v.dlevel += v.dlevel < 64 ? 1 : v.dlevel > 64 ? -1 : 0; } return v.dlevel; }
    v.dacc += v.drate / this.sr;
    while (v.dacc >= 1) {
      v.dacc -= 1;
      if (v.dpos >= s.bits.length * 8) { if (s.loop) { v.dpos = 0; } else { v.dmc = null; break; } }
      const byte = s.bits[v.dpos >> 3], bit = (byte >> (v.dpos & 7)) & 1; v.dpos++;
      if (bit) { if (v.dlevel <= 125) v.dlevel += 2; } else { if (v.dlevel >= 2) v.dlevel -= 2; }
    }
    return v.dlevel;
  }
  mix(vs, sfx) {
    const p1 = this.pulse(vs[0], DUTY_2A03[vs[0].duty & 3]);
    const p2 = this.pulse(vs[1], DUTY_2A03[vs[1].duty & 3]);
    const t = this.tri(vs[2]), n = this.noise(vs[3]), d = this.dpcm(vs[4]);
    const v1 = this.pulse(vs[5], ((vs[5].duty & 7) + 1) / 16);
    const v2 = this.pulse(vs[6], ((vs[6].duty & 7) + 1) / 16);
    const sw = this.saw(vs[7]);
    const ps = p1 + p2;
    const po = ps > 0 ? 95.88 / (8128 / ps + 100) : 0;
    const tn = t / 8227 + n / 12241 + d / 22638;
    const to = tn > 0 ? 159.79 / (1 / tn + 100) : 0;
    // VRC6 output sits roughly at the level of one 2A03 pulse per voice
    const vo = (v1 + v2) * this.vk + sw * this.sk;
    return po + to + vo;
  }
  process(_, outputs) {
    const out = outputs[0], L = out[0], R = out[1] || null, n = L.length;
    const mv = this.mus, sv = this.sfx;
    // nothing sounding (the hall, a paused game whose notes have faded, between jingles) and the output stage settled:
    // the block is left silent instead of mixing every voice for every sample (BITBOX heat, こあ 2026-12-11). The glides
    // are put where they would have arrived, so the next sound starts exactly as before
    if (!this.cut && !(this.playing || this.musOn) || (this.paused && this.pg <= 0.0005)) {
      if (!this.cut && !this.sfxQ[0] && !this.sfxQ[1] && !this.sfxQ[2] && !sv[0].on && !sv[1].on && !sv[2].on && sv[0].outVol === 0 && sv[1].outVol === 0 && sv[2].outVol === 0
        && Math.abs(this.lp) < 1e-6 && Math.abs(this.hpY) < 1e-6 && Math.abs(this.dcm) < 1e-6) {
        L.fill(0); if (R) R.fill(0);
        this.hpX = this.hpY = this.lp = this.dcm = this.lastM = 0;
        this.duckT = 1; this.gS = this.mVol * this.fade; this.pg = this.paused ? 0 : 1;
        return true;
      }
    }
    for (let i = 0; i < n; i++) {
      this.acc += 1;
      if (this.acc >= this.spt) { this.acc -= this.spt; this.stepSfx(); }
      if (this.playing && !this.paused) {
        this.macc = (this.macc || 0) + this.tempo;
        if (this.macc >= this.spt) { this.macc -= this.spt; this.stepMusic(); }
        for (const v of mv) if (v.arpF) v.freq = v.arpF[Math.min(v.arpF.length - 1, (this.macc / this.spt * v.arpF.length) | 0)];
      }
      let m = 0;
      // pause: the sequencer stops and the held notes fade out in ~10 ms (they must not ring on under the pause menu)
      this.pg = (this.pg == null ? 1 : this.pg) + ((this.paused ? 0 : 1) - (this.pg == null ? 1 : this.pg)) * 0.004;
      this.gS += (this.mVol * this.fade * this.duckT - this.gS) * 0.002;
      if ((this.playing || this.musOn) && this.pg > 0.0005) m = this.mix(mv) * this.gS * this.pg * this.mG;
      if (this.cut) { this.dcm = this.lastM - m; this.cut = false; }
      m += this.dcm; this.dcm *= 0.9975; this.lastM = m;
      // SFX voices: a small private mixer
      const s1 = this.pulse(sv[0], DUTY_2A03[sv[0].duty & 3]), s2 = this.pulse(sv[1], DUTY_2A03[sv[1].duty & 3]), sn = this.noise(sv[2]);
      const sp = s1 + s2; let s = (sp > 0 ? 95.88 / (8128 / sp + 100) : 0) + (sn > 0 ? 159.79 / (1 / (sn / 12241) + 100) : 0);
      s *= this.sVol;
      let x = m + s;
      // Famicom-like output stage
      const hy = this.hpA * (this.hpY + x - this.hpX); this.hpX = x; this.hpY = hy;
      this.lp += this.lpA * (hy - this.lp);
      let y = this.lp;
      if (this.hsG) { this.hs += this.hsA * (y - this.hs); y += this.hsG * (y - this.hs); }
      y *= 1.5;
      L[i] = y; if (R) R[i] = y;
    }
    return true;
  }
  stepMusic() {
    const s = this.song; if (!s) return;
    if (this.fade !== this.fadeTo) { this.fade += this.fadeStep; if ((this.fadeStep > 0 && this.fade >= this.fadeTo) || (this.fadeStep < 0 && this.fade <= this.fadeTo)) this.fade = this.fadeTo; }
    if (this.tick >= s.len) {
      // a jingle that has ended goes fully quiet: before, its voices were switched off but kept their last level, so a held
      // note droned on forever (こあ 2026-12-11「最後の音がロングで流れ続ける」)
      if (s.loop < 0) { this.cut = true; this.playing = false; this.musOn = false; for (const v of this.mus) { v.on = false; v.outVol = 0; v.dmc = null; } this.port.postMessage({ type: 'end' }); return; }
      this.seek(s.loop);
    }
    for (let c = 0; c < s.ch.length; c++) {
      const ev = s.ch[c]; if (!ev) continue; let p = this.ptr[c];
      while (p < ev.length && ev[p][0] <= this.tick) { if (ev[p][1] < 0) this.release(this.mus[c]); else this.trigger(this.mus[c], ev[p]); p++; }
      this.ptr[c] = p;
    }
    let on = false; for (const v of this.mus) { this.frame(v); if (v.on || v.dmc) on = true; } this.musOn = on;
    this.tick++;
  }
  stepSfx() {
    let busy = false;
    for (let i = 0; i < 3; i++) {
      const q = this.sfxQ[i], v = this.sfx[i];
      if (q) {
        busy = true;
        while (this.sfxPtr[i] < q.length && q[this.sfxPtr[i]][0] <= this.sfxTick[i]) { const e = q[this.sfxPtr[i]++]; if (e[1] < 0) this.release(v); else this.trigger(v, e); }
        this.sfxTick[i]++;
        if (this.sfxPtr[i] >= q.length && !v.on) { this.sfxQ[i] = null; this.sfxPri[i] = 0; }
      }
      this.frame(v);
      if (q && this.sfxPtr[i] >= q.length && v.outVol === 0 && !v.on) { this.sfxQ[i] = null; this.sfxPri[i] = 0; }
    }
    this.duckT = busy ? 0.82 : 1;   // glided per sample in process()
  }
}
registerProcessor('bitbox-chip', Chip);
