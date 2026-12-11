/* RETRO CONSOLE — audio out: a stereo ring buffer the emulator fills once per video frame.
   It reports how full it is (~every 40 ms) so the page can nudge the emulator's sample rate and keep
   the latency steady instead of letting it drift (no pops from under/over-runs).                 */
class RetroOut extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = 32768; this.l = new Float32Array(this.size); this.r = new Float32Array(this.size);
    this.rd = 0; this.wr = 0; this.n = 0; this.last = 0; this.lastR = 0; this.tick = 0; this.under = 0;
    this.port.onmessage = (e) => {
      const d = e.data;
      if (d.flush) { this.rd = this.wr = this.n = 0; return; }
      const l = d.l, r = d.r || d.l;
      for (let i = 0; i < l.length; i++) {
        if (this.n >= this.size - 1) { this.rd = (this.rd + 1) % this.size; this.n--; }
        this.l[this.wr] = l[i]; this.r[this.wr] = r[i]; this.wr = (this.wr + 1) % this.size; this.n++;
      }
    };
  }
  process(_i, outputs) {
    const o = outputs[0], L = o[0], R = o[1] || o[0];
    for (let i = 0; i < L.length; i++) {
      if (this.n > 0) { this.last = this.l[this.rd]; this.lastR = this.r[this.rd]; this.rd = (this.rd + 1) % this.size; this.n--; }
      else { this.under++; this.last *= 0.995; this.lastR *= 0.995; }   // ran dry: fade, don't click
      L[i] = this.last; R[i] = this.lastR;
    }
    if (++this.tick >= 15) { this.tick = 0; this.port.postMessage({ fill: this.n, under: this.under }); this.under = 0; }
    return true;
  }
}
registerProcessor('retro-out', RetroOut);
