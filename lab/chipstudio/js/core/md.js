/* BIT8YTE — the Sega machines, put together from fm4.js, sn76489.js and vrc7.js (the OPLL):
     MD   the MD / GEN: the YM2612 (six FM channels, the sixth one the DAC when it plays samples) and the SN76489
          (three tones and noise), stereo (the FM's left / right bits; the PSG in the middle). The DAC is fed by the
          driver: a sample from the PCM library streamed byte by byte at its own rate (a pseudo register starts and
          stops it; the VGM writes the same as a DAC stream).
     SMS  the SMS / GG: the SN76489 alone (the GG's stereo register) and the FM unit (the YM2413, as the MSX's).
   Time is in the Famicom's CPU cycles (1.79 MHz). Writes: 0x80000 | r the SN76489 (sn76489.js), 0x90000 | r and
   0xA0000 | r the YM2612's two ports, 0xB0000 the DAC stream (a sample's number, 0xFFFF stops), 0x50000 | r the OPLL. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.MD_CLOCK = 7670453;   // the NTSC MD's YM2612 (the 68000's 7.67 MHz)
// each four-operator chip's output rate (Hz): what the driver's fnum / key code is worked out for
CS.FM4_FS = Object.assign(CS.FM4_FS || {}, { YM2612: CS.MD_CLOCK / 144 });
class MD {
  constructor(L, R) {
    const u = CS.CPU; this.L = L; this.R = R;
    this.fm = new CS.FM4('opn2', CS.MD_CLOCK, u, L, R); this.psg = new CS.SN76489(L, R, CS.SN_CLOCK, u);
    this.psg.K = CS.SN76489.prototype.K * 2.2;   // the PSG against the FM as the console mixes them (a square at full ≈ 7 dB under a loud FM voice)
    this.chips = {}; this._mute = 0; this.pcm = []; this.ds = null;
  }
  setChips(C) { const was = this.chips; this.chips = Object.assign({}, C || {}); if (this.chips.SN76489 && !was.SN76489) this.psg.reset(); }
  // the library, as the DAC's bytes (0-255) and rates
  setPcm(list) { this.pcm = (list || []).map(e => ({ b: CS.pcmU8(e), sr: e.sr || 22050, loop: e.loop != null ? e.loop : -1 })); }
  // mute bits: FM 1-6 0-5, the DAC 6, the PSG 7-10 (CS.MACHINES.md.ids)
  set mute(m) { this._mute = m; this.fm.mute = (m & 63) | ((m >> 6 & 1) << 5); this.psg.mute = (m >> 7) & 15; }
  get mute() { return this._mute; }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 0x8) { this.stream(t); this.psg.setReg(r, v, t); }
    else if (k === 0x9 || k === 0xA) { this.stream(t); this.fm.writeReg(k - 9, r, v, t); }
    else if (k === 0xB) { this.stream(t); const s = v === 0xFFFF ? null : this.pcm[v]; this.ds = s && s.b.length ? { s, i: 0, at: t, dt: CS.CPU / s.sr } : null; }
  }
  // the DAC stream up to t: each byte written to $2A at its moment
  stream(t) {
    const d = this.ds; if (!d) return;
    while (d.at < t) {
      if (d.i >= d.s.b.length) { if (d.s.loop >= 0 && d.s.loop < d.s.b.length) d.i = d.s.loop; else { this.ds = null; this.fm.writeReg(0, 0x2A, 0x80, d.at); return; } }
      this.fm.writeReg(0, 0x2A, d.s.b[d.i++], d.at); d.at += d.dt;
    }
  }
  end(len) {
    this.stream(len); if (this.ds) this.ds.at -= len;
    this.fm.end(len);
    if (this.chips.SN76489) this.psg.end(len); else { this.psg.run(len); for (let k = 0; k < 4; k++) this.psg.nx[k] -= len; }
  }
}
CS.MD = MD;
class SMS {
  constructor(L, R) {
    const u = CS.CPU; this.psg = new CS.SN76489(L, R, CS.SN_CLOCK, u);
    // the FM unit is mono: into both sides through a splitter
    const both = { add: (t, d) => { L.add(t, d); R.add(t, d); }, imp: (t, v, per) => { L.imp(t, v, per); R.imp(t, v, per); } };
    this.opll = CS.OPLL ? new CS.OPLL(both) : null; this.chips = {}; this._mute = 0;
  }
  setChips(C) { const was = this.chips; this.chips = Object.assign({}, C || {}); if (this.opll && this.chips.OPLL && !was.OPLL) this.opll.reset(); }
  // mute bits: the PSG 0-3, FM 1-9 4-12, the rhythm 13
  set mute(m) { this._mute = m; this.psg.mute = m & 15; if (this.opll) this.opll.mute = ((m >> 4) & 511) | (((m >> 13) & 1) << 9); }
  get mute() { return this._mute; }
  write(a, v, t) {
    const k = a >> 16, r = a & 0xFFFF;
    if (k === 0x8) this.psg.setReg(r, v, t);
    else if (k === 0x5) { if (this.opll && this.chips.OPLL) this.opll.writeReg(r, v, t); }
  }
  end(len) {
    this.psg.end(len);
    if (this.opll) { if (this.chips.OPLL) this.opll.end(len); else this.opll.next = 0; }
  }
}
CS.SMS = SMS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
