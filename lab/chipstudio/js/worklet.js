/* CHIP STUDIO — the AudioWorklet: the renderer (core/*.js, loaded into this scope before this file) at the device's
   sample rate. The page sends the project's samples and chips, the compiled song, transport and live notes; this sends
   back the play position, every channel's level and a short stretch of the output for the scope, ~30 times a second. */
class ChipStudio extends AudioWorkletProcessor {
  constructor() {
    super();
    const CS = globalThis.CS;
    this.r = new CS.Renderer(sampleRate, 128); this.r.seq.playing = false;
    this.port.onmessage = e => this.msg(e.data);
    this.cnt = 0; this.scope = new Float32Array(1024); this.sp = 0; this.vol = 1; this.gT = 1; this.g = 1;
    this.r.onFrame = () => { if (this.r.seq.ended) { this.r.seq.ended = false; this.port.postMessage({ type: 'end' }); } };
  }
  msg(d) {
    const s = this.r.seq;
    switch (d.type) {
      case 'project': this.r.setProject(d.proj); break;
      case 'song': { const t = s.tick; s.song = d.song; if (s.playing) s.seek(t); break; }
      case 'play': s.load(d.song); s.start(d.at || 0); break;
      case 'stop': s.stop(); break;
      case 'live': s.setLive(d.ch, d.ev, d.insts); break;
      case 'mute': this.r.setMute(new Set(d.ids)); break;
      case 'stage': this.r.setStage(d.k); break;
      case 'vol': this.gT = d.v; break;
    }
  }
  process(_, outputs) {
    const o = outputs[0], L = o[0], n = L.length;
    this.r.render(L, n);
    for (let i = 0; i < n; i++) { this.g += (this.gT - this.g) * 0.003; const v = L[i] * this.g; L[i] = v > 1 ? 1 : v < -1 ? -1 : v; this.scope[this.sp] = L[i]; this.sp = (this.sp + 1) & 1023; }
    if (o[1]) o[1].set(L);
    this.cnt += n;
    if (this.cnt >= sampleRate / 30) {
      this.cnt = 0; const s = this.r.seq;
      const sc = new Float32Array(512); for (let i = 0; i < 512; i++) sc[i] = this.scope[(this.sp - 512 + i) & 1023];
      this.port.postMessage({ type: 'pos', tick: s.tick, playing: s.playing, st: s.state(), scope: sc }, [sc.buffer]);
    }
    return true;
  }
}
registerProcessor('chip-studio', ChipStudio);
