/* CHIP STUDIO — the AudioWorklet: the renderer (core/*.js, loaded into this scope before this file) at the device's
   sample rate. The page sends the project's samples and chips, the compiled song, transport and live notes; this sends
   back the play position, every channel's level and a short stretch of the output for the scope, ~30 times a second. */
class ChipStudio extends AudioWorkletProcessor {
  constructor() {
    super();
    const CS = globalThis.CS;
    this.r = new CS.Renderer(sampleRate, 128); this.r.seq.playing = false;
    // the monitor: a second set of chips for notes played by hand while the song plays, so the channel they are
    // played on keeps playing its own part (rendered only while a hand-played note sounds)
    this.mon = new CS.Renderer(sampleRate, 128); this.mon.seq.playing = false; this.mbuf = new Float32Array(128); this.liveAt = {};
    this.port.onmessage = e => this.msg(e.data);
    this.cnt = 0; this.scope = new Float32Array(1024); this.sp = 0; this.vol = 1; this.gT = 1; this.g = 1;
    this.r.onFrame = () => { if (this.r.seq.ended) { this.r.seq.ended = false; this.port.postMessage({ type: 'end' }); } };
  }
  msg(d) {
    const s = this.r.seq;
    switch (d.type) {
      case 'project': this.r.setProject(d.proj); this.mon.setProject(d.proj); break;
      case 'song': { const t = s.tick; s.song = d.song; if (s.playing) s.seek(t); break; }
      case 'play': s.load(d.song); s.start(d.at || 0); break;
      case 'stop': s.stop(); break;
      case 'live': {
        // a key goes to the monitor while the song plays, to the channel itself while it stands; its release follows it
        const to = d.ev ? (s.playing ? this.mon : this.r) : (this.liveAt[d.ch] || this.r);
        if (d.ev) { const was = this.liveAt[d.ch]; if (was && was !== to) was.seq.setLive(d.ch, null); this.liveAt[d.ch] = to; } else delete this.liveAt[d.ch];
        to.seq.setLive(d.ch, d.ev, d.insts); this.applyMute(); break;
      }
      case 'mute': this.mask = new Set(d.ids); this.applyMute(); break;
      case 'stage': this.r.setStage(d.k); this.mon.setStage(d.k); break;
      case 'vol': this.gT = d.v; break;
    }
  }
  // a channel muted (or not soloed) still sounds what is played on it by hand, until that note has died away
  applyMute() {
    const m = new Set(this.mask || []); for (const id in this.r.seq.live) m.delete(id);
    const k = [...m].sort().join(); if (k !== this.mk) { this.mk = k; this.r.setMute(m); }
  }
  process(_, outputs) {
    if (this.mask && this.mask.size) this.applyMute();
    const o = outputs[0], L = o[0], n = L.length;
    this.r.render(L, n);
    if (Object.keys(this.mon.seq.live).length || this.monTail > 0) {   // the monitor, and a moment after its last note to let the filters settle
      if (this.mbuf.length < n) this.mbuf = new Float32Array(n);
      const M = this.mbuf; this.mon.render(M, n); for (let i = 0; i < n; i++) L[i] += M[i];
      this.monTail = Object.keys(this.mon.seq.live).length ? sampleRate / 4 : this.monTail - n;
    }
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
