/* CHIP STUDIO — the chips, the sequencer and the output stage put together: render(out, n) fills n samples.
   The same code runs in the AudioWorklet (worklet.js), for the WAV export and for the tests in node.
   Register writes land at the exact cycle of their frame; the Famicom's output stage is a 37 Hz high-pass and a
   14 kHz low-pass (NES: 90 Hz / 440 Hz high-pass, switchable). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const STAGES = { fc: [37, 0, 14000], nes: [90, 440, 14000], flat: [5, 0, 20000] };
class Renderer {
  constructor(sr, block) {
    this.sr = sr; this.block = block || 1024;
    this.blip = new CS.Blip(CS.CPU, sr, this.block);
    this.dmem = new Uint8Array(0x4000).fill(0x55);
    this.apu = new CS.APU(this.blip, a => a >= 0xC000 ? this.dmem[a - 0xC000] : 0x55);
    this.vrc6 = new CS.VRC6(this.blip);
    this.seq = new CS.Sequencer();
    this.chips = { VRC6: true };
    this.nextFrame = 0; this.frames = 0; this.tmp = new Float32Array(this.block);
    this.gain = 1.35; this.setStage('fc');
    this.log = null;   // when an array: every frame's writes are kept (tests)
  }
  setStage(k) {
    const s = STAGES[k] || STAGES.fc; this.stage = k;
    const sr = this.sr; this.h1 = 1 / (1 + 2 * Math.PI * s[0] / sr); this.h2 = s[1] ? 1 / (1 + 2 * Math.PI * s[1] / sr) : 0;
    this.lpA = 1 - Math.exp(-2 * Math.PI * s[2] / sr); this.x1 = this.y1 = this.x2 = this.y2 = this.lp = 0;
  }
  setProject(proj) {
    this.chips = Object.assign({}, proj.chips || {}); this.seq.setChips(this.chips);
    const L = CS.dmcLayout(proj.samples); this.dmem.set(L.mem); this.seq.setSamples(L.map);
  }
  setMute(mask) {   // mask: set of channel ids kept silent
    const b = ids => ids.reduce((m, id, i) => m | (mask.has(id) ? 1 << i : 0), 0);
    this.apu.mute = b(['P1', 'P2', 'TRI', 'NOI', 'DPCM']); this.vrc6.mute = b(['V1', 'V2', 'SAW']);
  }
  write(a, v, t) {
    if (a >= 0x4000 && a <= 0x4017) this.apu.write(a, v, t);
    else if (a >= 0x9000 && a <= 0xB003 && this.chips.VRC6 && (a & 0xFFF) <= 3) this.vrc6.write(a, v, t);
  }
  render(out, n, off) {
    off = off || 0;
    const len = n / this.blip.f;
    while (this.nextFrame < len) {
      const t = this.nextFrame, w = this.seq.frame([]);
      for (let i = 0; i < w.length; i += 2) this.write(w[i], w[i + 1], t);
      if (this.log) this.log.push(w);
      this.nextFrame += CS.FRAME; this.frames++;
      if (this.onFrame) this.onFrame();
    }
    this.apu.end(len); this.vrc6.end(len); this.nextFrame -= len;
    const T = this.tmp; T.fill(0, 0, n); this.blip.read(T, n, 1);
    const h1 = this.h1, h2 = this.h2, a = this.lpA, g = this.gain;
    let x1 = this.x1, y1 = this.y1, x2 = this.x2, y2 = this.y2, lp = this.lp;
    for (let i = 0; i < n; i++) {
      const x = T[i]; let y = h1 * (y1 + x - x1); x1 = x; y1 = y;
      if (h2) { const z = h2 * (y2 + y - x2); x2 = y; y2 = z; y = z; }
      lp += a * (y - lp); out[off + i] = lp * g;
    }
    this.x1 = x1; this.y1 = y1; this.x2 = x2; this.y2 = y2; this.lp = lp;
  }
  // a whole song offline (WAV export, tests): seconds, or the song once through plus its loop `loops` times
  renderSong(song, secs) {
    this.seq.load(song); this.seq.start(0);
    const N = Math.round(secs * this.sr), out = new Float32Array(N);
    for (let i = 0; i < N; i += this.block) this.render(out, Math.min(this.block, N - i), i);
    return out;
  }
}
CS.Renderer = Renderer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
