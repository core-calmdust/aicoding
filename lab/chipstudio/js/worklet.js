/* BIT8YTE — the AudioWorklet: the renderer (core/*.js, loaded into this scope before this file) at the device's
   sample rate. The page sends the project's samples and chips, the compiled song, transport and live notes; this sends
   back the play position, every channel's level and a short stretch of the output for the scope, ~30 times a second. */
class ChipStudio extends AudioWorkletProcessor {
  constructor() {
    super();
    const CS = globalThis.CS;
    this.r = new CS.Renderer(sampleRate, 128); this.r.seq.playing = false;
    // the monitor: a second set of chips for notes played by hand while the song plays, so the channel they are
    // played on keeps playing its own part (rendered only while a hand-played note sounds)
    this.mon = new CS.Renderer(sampleRate, 128); this.mon.seq.playing = false; this.mbuf = new Float32Array(128); this.mbufR = new Float32Array(128); this.rbuf = new Float32Array(128); this.liveAt = {};
    this.port.onmessage = e => this.msg(e.data);
    this.cnt = 0; this.pkL = 0; this.pkR = 0; this.scope = new Float32Array(1024); this.sp = 0; this.vol = 1; this.gT = 1; this.g = 1;
    this.r.onFrame = () => { if (this.r.seq.ended) { this.r.seq.ended = false; if (this.fx && this.fx.lat) this.endIn = this.fx.lat; else this.port.postMessage({ type: 'end', sid: this.sid }); } };
    this.port.postMessage({ type: 'engine', wasm: !!this.r.w });
    /* the master's inserts (js/core/mfx.js): the song and the hand-played notes, dry, through one chain, then the master.
       It delays the sound by its latency, so what the page is told (the play position, the end) and the metronome
       go by a history of the transport, that many samples late. */
    this.fx = null; this.fpk = [0, 0]; this.hist = new Float64Array(1024); this.hp = 0; this.endIn = -1;   // (which engine sounds: the page notes it, Audio.engine)
  }
  msg(d) {
    // the declick's transport fades: a stop or a jump while the song sounds waits a few ms for the output to fade out
    // (what comes meanwhile waits behind it, in order), then the new start fades in: no cut mid-wave
    if (this.fq) { this.fq.push(d); return; }
    if (((d.type === 'stop' || d.type === 'play') && this.dc || d.type === 'mfx' && this.fxNew(d.mfx)) && this.r.seq.playing) { this.fq = [d]; this.fo = this.foN = Math.round(sampleRate * 0.006); return; }
    this.apply(d);
  }
  /* each report carries the serial of the play / stop it was made after (sid, the page's count): one made before the
     worklet took a new play reaches the page after it pressed play, and would read as "stopped" there */
  apply(d) {
    const s = this.r.seq;
    switch (d.type) {
      case 'cache': { const S = globalThis.CS.SCACHE; for (const k in d.c) { const M = S && S[k]; if (M) for (const [key, v] of d.c[k]) if (!M.has(key)) M.set(key, v); } break; }   // (the helper's conversions: js/ui/prep.js)
      case 'project': this.r.setProject(d.proj); this.mon.setProject(d.proj); if (this.aud) this.aud.setProject(d.proj); this.proj = d.proj; this.dc = d.proj.declick !== false; this.setFx(d.proj.mfx); break;
      case 'mfx': this.setFx(d.mfx); if (d.resetLoud && this.fx) this.fx.resetLoud(); break;
      case 'eqk': if (this.fx) this.fx.setKernel(d.k); break;   // the linear-phase EQ's kernel, made by the page
      case 'song': { const t = s.tick; s.song = d.song; if (s.playing) s.seek(t); if (this.aud) this.aud.seq.song = globalThis.CS.songSound(d.song); break; }
      case 'play':
        this.sid = d.sid; s.load(d.song); if (this.aud) this.aud.seq.song = globalThis.CS.songSound(d.song); this.beats = d.beats || null; this.metro = !!d.metro; this.bi = -1;
        // a count-in: the song waits `pre` frames (the metronome counting) before it starts at `at`
        if (d.pre > 0) { s.stop(); this.pre = { left: d.pre * sampleRate / CS.FPS, at: d.at || 0, n: d.pre }; }
        else { this.pre = null; s.start(d.at || 0); }
        this.endIn = -1; this.hist.fill(this.vtick()); if (this.fx) this.fx.reset();
        this.lastT = this.vtick(); this.seekBeat(this.lastT); break;
      case 'stop': s.stop(); this.sid = d.sid; this.pre = null; this.beats = null; this.endIn = -1; break;
      case 'metro': this.metro = !!d.on; break;
      case 'live': {
        // a key goes to the monitor while the song plays, to the channel itself while it stands; its release follows it
        // (pure: a preset heard or played from the library: on chips of its own with no song, so the track's pan, fader, lines
        // and bus do not touch it: in the middle at 0 dB, 12-17 こあ)
        const to = d.ev ? (d.pure ? this.audR() : s.playing ? this.mon : this.r) : (this.liveAt[d.ch] || this.r);
        if (d.ev) { const was = this.liveAt[d.ch]; if (was && was !== to) was.seq.setLive(d.ch, null); this.liveAt[d.ch] = to; } else delete this.liveAt[d.ch];
        to.seq.setLive(d.ch, d.ev, d.insts); this.applyMute(); break;
      }
      case 'mute': this.mask = new Set(d.ids); this.applyMute(); break;
      case 'bus': this.r.busMute = this.mon.busMute = new Set(d.keys); break;   // the buses kept silent (the mixer's bus M / S)
      case 'master': this.r.master = this.r.master0 = this.mon.master = this.mon.master0 = d.v / 100; if (this.aud) this.aud.master = this.aud.master0 = d.v / 100; break;
      case 'stage': this.r.setStage(d.k); this.mon.setStage(d.k); if (this.aud) this.aud.setStage(d.k); break;
      case 'vol': this.gT = d.v; break;
    }
  }
  // the inserts as the project has them (null: none, the renderers' own master and knee)
  setFx(mfx) {
    const CS = globalThis.CS, P = { mfx };
    if (!CS.MasterChain || !CS.mfxHas(P)) { this.fx = null; this.r.dry = this.mon.dry = false; if (this.aud) this.aud.dry = false; return; }
    const m = CS.mfxOf(P);
    if (this.fx && this.fx.same(m)) this.fx.set(m); else { this.fx = new CS.MasterChain(sampleRate, m, { inline: false }); this.fx.taps = [new Float32Array(128), new Float32Array(128)]; }
    this.fxM = m; this.fxS = { key: '' };   // (the settings the MASTER row's lines move from, CS.mfxAutoRun)
    this.r.dry = this.mon.dry = true; if (this.aud) this.aud.dry = true;
  }
  // a change that makes a new chain (an insert added or taken out, another latency): faded like a jump
  fxNew(mfx) { const CS = globalThis.CS, P = { mfx }, has = !!(CS.MasterChain && CS.mfxHas(P)); return has !== !!this.fx || (has && !this.fx.same(CS.mfxOf(P))); }
  // the transport `lat` samples ago (what is heard now), from the history kept a block at a time
  late(t) { const F = this.fx; if (!F || !F.lat) return t; const k = Math.min(1023, Math.round(F.lat / 128)); return this.hist[(this.hp - k) & 1023]; }
  // the audition's chips, made the first time a preset is heard
  audR() {
    if (!this.aud) { const a = this.aud = new globalThis.CS.Renderer(sampleRate, 128); a.seq.playing = false; a.dry = !!this.fx; if (this.proj) a.setProject(this.proj); a.seq.song = globalThis.CS.songSound(this.r.seq.song); a.setStage(this.r.stage); a.master = a.master0 = this.r.master0 != null ? this.r.master0 : 1; this.abuf = new Float32Array(128); this.abufR = new Float32Array(128); this.audTail = 0; }
    return this.aud;
  }
  // a channel muted (or not soloed) still sounds what is played on it by hand, until that note has died away
  applyMute() {
    const m = new Set(this.mask || []); for (const id in this.r.seq.live) m.delete(id);
    const k = [...m].sort().join(); if (k !== this.mk) { this.mk = k; this.r.setMute(m); }
  }
  // the frame the transport is at: during a count-in, frames before the start (negative before the song's top)
  vtick() { const P = this.pre; return P ? P.at - P.left * CS.FPS / sampleRate : this.r.seq.tick; }
  seekBeat(t) { const B = this.beats; this.bi = -1; if (!B) return; let i = 0; while (i < B.length && B[i][0] < t) i++; this.bi = i; }
  // the metronome: a short tick on each beat (higher on the bar), always during a count-in, else when it is on
  clicks(L, R, n) {
    const B = this.beats; if (!B) return;
    const t = this.late(this.vtick());
    if (t < this.lastT) this.seekBeat(t);   // the song looped
    while (this.bi >= 0 && this.bi < B.length && B[this.bi][0] <= t) { const b = B[this.bi++]; if (this.metro || this.pre) this.ck = { f: b[1] ? 1760 : 1180, i: 0, a: b[1] ? 0.34 : 0.24 }; }
    this.lastT = t;
    const C = this.ck; if (!C) return;
    const len = sampleRate * 0.035, w = 2 * Math.PI * C.f / sampleRate;
    for (let i = 0; i < n && C.i < len; i++, C.i++) { const x = Math.sin(w * C.i) * C.a * Math.exp(-C.i / (sampleRate * 0.008)); L[i] += x; R[i] += x; }
    if (C.i >= len) this.ck = null;
  }
  process(_, outputs) {
    if (this.pre) {   // count-in: when it runs out the song starts
      this.pre.left -= outputs[0][0].length;
      if (this.pre.left <= 0) { const at = this.pre.at; this.pre = null; this.r.seq.start(at); }
    }
    if (this.mask && this.mask.size) this.applyMute();
    // both sides (stereo hardware pans its channels; the Famicom plays the same on both)
    const o = outputs[0], L = o[0], n = L.length; if (this.rbuf.length < n) this.rbuf = new Float32Array(n);
    const R = o[1] || this.rbuf;
    this.hist[this.hp = (this.hp + 1) & 1023] = this.vtick();
    this.r.render(L, n, 0, R);
    if (Object.keys(this.mon.seq.live).length || this.monTail > 0) {   // the monitor, and a moment after its last note to let the filters settle
      if (this.mbuf.length < n) { this.mbuf = new Float32Array(n); this.mbufR = new Float32Array(n); }
      const M = this.mbuf, MR = this.mbufR; this.mon.render(M, n, 0, MR); for (let i = 0; i < n; i++) { L[i] += M[i]; R[i] += MR[i]; }
      this.monTail = Object.keys(this.mon.seq.live).length ? sampleRate / 4 : this.monTail - n;
    }
    if (this.aud && (Object.keys(this.aud.seq.live).length || this.audTail > 0)) {   // the audition, the same way
      if (this.abuf.length < n) { this.abuf = new Float32Array(n); this.abufR = new Float32Array(n); }
      const M = this.abuf, MR = this.abufR; this.aud.render(M, n, 0, MR); for (let i = 0; i < n; i++) { L[i] += M[i]; R[i] += MR[i]; }
      this.audTail = Object.keys(this.aud.seq.live).length ? sampleRate / 2 : this.audTail - n;
    }
    const F = this.fx;
    if (F) {   // the inserts, the master (and its automation, from the song's renderer), the post-fader peak
      if (F.taps[0].length < n) F.taps = [new Float32Array(n), new Float32Array(n)];
      const C = this.r.seq.song; globalThis.CS.mfxAutoRun(F, this.fxM, C && C.mfxA, this.r.seq.tick, this.fxS);
      globalThis.CS.fxOut(F, L, R, n, this.r.master, this.fpk);
      const t = outputs[1]; if (t && t[0]) { t[0].set(F.taps[0].subarray(0, n)); if (t[1]) t[1].set(F.taps[1].subarray(0, n)); }
    }
    if (this.endIn > 0 && (this.endIn -= n) <= 0) { this.endIn = -1; this.port.postMessage({ type: 'end', sid: this.sid }); }
    this.clicks(L, R, n);
    let fN = this.fq ? this.foN : -1, fiN = this.fiN | 0;   // the fade out (fN samples left of fo), then in (fiN of fi)
    for (let i = 0; i < n; i++) {
      this.g += (this.gT - this.g) * 0.003; let g = this.g;
      if (fN >= 0) { g *= fN / this.fo; if (fN > 0) fN--; } else if (fiN > 0) { g *= 1 - fiN / this.fi; fiN--; }
      const v = L[i] * g, w = R[i] * g;
      L[i] = v > 1 ? 1 : v < -1 ? -1 : v; R[i] = w > 1 ? 1 : w < -1 ? -1 : w; const al = v < 0 ? -v : v, ar = w < 0 ? -w : w; if (al > this.pkL) this.pkL = al; if (ar > this.pkR) this.pkR = ar; this.scope[this.sp] = (L[i] + R[i]) * 0.5; this.sp = (this.sp + 1) & 1023;
    }
    this.fiN = fiN;
    if (this.fq) { this.foN = fN; if (fN === 0) { const Q = this.fq; this.fq = null; for (const d of Q) this.apply(d); this.fi = this.fiN = Math.round(sampleRate * 0.01); } }
    this.cnt += n;
    if (this.cnt >= sampleRate / 30) {
      this.cnt = 0; const s = this.r.seq;
      const sc = new Float32Array(512); for (let i = 0; i < 512; i++) sc[i] = this.scope[(this.sp - 512 + i) & 1023];
      // the channels whose chip rings on after the note (FM, SID, S-DSP): their level follows the chip's envelope
      const st = s.state(), lv = this.r.levels(); for (const id in lv) if (st[id]) st[id][0] *= lv[id];
      const pre = F ? [this.fpk[0] * this.g, this.fpk[1] * this.g] : [Math.max(this.r.peak[0], this.mon.peak[0]) * this.g, Math.max(this.r.peak[1], this.mon.peak[1]) * this.g];
      const fx = F ? F.meters() : null; if (fx) fx.want = F.wantKernel();
      this.port.postMessage({ type: 'pos', sid: this.sid, tick: this.late(this.pre ? this.vtick() : s.tick), playing: s.playing || !!this.pre || this.endIn > 0, st, scope: sc, pk: [this.pkL, this.pkR], pre, fx }, [sc.buffer]); this.pkL = this.pkR = 0; this.r.peak[0] = this.r.peak[1] = this.mon.peak[0] = this.mon.peak[1] = 0; this.fpk[0] = this.fpk[1] = 0;
    }
    return true;
  }
}
registerProcessor('chip-studio', ChipStudio);
