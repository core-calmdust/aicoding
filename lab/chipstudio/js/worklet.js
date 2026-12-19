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
    /* the parallel playback (js/core/par.js): par, the helpers' rings (null: this thread plays the song itself); pp, the
       song being played from them; its stack's end (stk) and the block's buffers */
    this.par = null; this.pp = null; this.ports = []; this.genN = 0; this.tgt = this.tgt0 = 12; this.under = 0; this.lateOn = false; this.okB = 0; this.rTail = 0; this.dryW = null;
    this.stk = CS.parStack(); this.ppk = [0, 0]; const B = CS.PAR.BLK; this.sL = new Float32Array(B); this.sR = new Float32Array(B); this.sL2 = new Float32Array(B); this.sR2 = new Float32Array(B);
  }
  msg(d) {
    // the declick's transport fades: a stop or a jump while the song sounds waits a few ms for the output to fade out
    // (what comes meanwhile waits behind it, in order), then the new start fades in: no cut mid-wave
    if (this.fq) { this.fq.push(d); return; }
    if (((d.type === 'stop' || d.type === 'play') && this.dc || d.type === 'mfx' && this.fxNew(d.mfx)) && this.r.seq.playing ||
      d.type === 'play' && this.dc && this.ppHeard()) { this.fq = [d]; this.fo = this.foN = Math.round(sampleRate * 0.006); return; }
    this.apply(d);
  }
  /* each report carries the serial of the play / stop it was made after (sid, the page's count): one made before the
     worklet took a new play reaches the page after it pressed play, and would read as "stopped" there */
  apply(d) {
    const s = this.r.seq;
    switch (d.type) {
      case 'cache': { const S = globalThis.CS.SCACHE; for (const k in d.c) { const M = S && S[k]; if (M) for (const [key, v] of d.c[k]) if (!M.has(key)) M.set(key, v); } this.stamp(d); break; }   // (the helper's conversions: js/ui/prep.js)
      case 'project': this.r.setProject(d.proj); this.mon.setProject(d.proj); if (this.aud) this.aud.setProject(d.proj); this.proj = d.proj; this.dc = d.proj.declick !== false; this.stamp(d); this.fxSet(d.proj.mfx); break;
      case 'mfx': this.fxSet(d.mfx); if (d.resetLoud && this.fx) this.fx.resetLoud(); break;
      case 'par': this.parSet(d); break;
      case 'eqk': if (this.fx) this.fx.setKernel(d.k); break;   // the linear-phase EQ's kernel, made by the page
      case 'song': { const t = s.tick; s.song = d.song; if (s.playing) s.seek(t); if (this.aud) this.aud.seq.song = globalThis.CS.songSound(d.song); this.stamp(d); break; }
      case 'play':
        if (this.par) { this.parPlay(d); break; }
        this.sid = d.sid; s.load(d.song); if (this.aud) this.aud.seq.song = globalThis.CS.songSound(d.song); this.beats = d.beats || null; this.metro = !!d.metro; this.bi = -1;
        // a count-in: the song waits `pre` frames (the metronome counting) before it starts at `at`
        if (d.pre > 0) { s.stop(); this.pre = { left: d.pre * sampleRate / CS.FPS, at: d.at || 0, n: d.pre }; }
        else { this.pre = null; s.start(d.at || 0); }
        this.endIn = -1; this.hist.fill(this.vtick()); if (this.fx) this.fx.reset();
        this.lastT = this.vtick(); this.seekBeat(this.lastT); break;
      case 'stop':
        if (this.pp) { this.parStop(d); break; }
        s.stop(); this.sid = d.sid; this.pre = null; this.beats = null; this.endIn = -1; this.stamp({ type: 'stop' }); break;
      case 'metro': this.metro = !!d.on; break;
      case 'live': {
        // a key goes to the monitor while the song plays, to the channel itself while it stands; its release follows it
        // (pure: a preset heard or played from the library: on chips of its own with no song, so the track's pan, fader, lines
        // and bus do not touch it: in the middle at 0 dB, 12-17 こあ)
        const to = d.ev ? (d.pure ? this.audR() : s.playing ? this.mon : this.r) : (this.liveAt[d.ch] || this.r);
        if (d.ev) { const was = this.liveAt[d.ch]; if (was && was !== to) was.seq.setLive(d.ch, null); this.liveAt[d.ch] = to; } else delete this.liveAt[d.ch];
        to.seq.setLive(d.ch, d.ev, d.insts); this.applyMute(); break;
      }
      case 'mute': this.mask = new Set(d.ids); this.applyMute(); this.stamp({ type: 'mute', ids: d.ids }); break;
      case 'bus': this.r.busMute = this.mon.busMute = new Set(d.keys); this.stamp({ type: 'bus', keys: d.keys }); break;   // the buses kept silent (the mixer's bus M / S)
      case 'master': this.r.master = this.r.master0 = this.mon.master = this.mon.master0 = d.v / 100; if (this.aud) this.aud.master = this.aud.master0 = d.v / 100; this.stamp({ type: 'master', v: d.v }); break;
      case 'stage': this.r.setStage(d.k); this.mon.setStage(d.k); if (this.aud) this.aud.setStage(d.k); this.stamp({ type: 'stage', k: d.k }); break;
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
  vtick() { const P = this.pre; return P ? P.at - P.left * CS.FPS / sampleRate : this.pp ? this.pp.tk : this.r.seq.tick; }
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
  /* ---------- the parallel playback (js/core/par.js) ---------- */
  // the helpers' rings joined (d.sab, d.n, d.ports) or left (d.off: this thread plays again from the next play)
  parSet(d) {
    if (this.pp) this.parEnd();
    for (const p of this.ports) p.onmessage = null;
    if (d.off) { this.par = null; this.ports = []; this.dryW = null; return; }
    this.par = new CS.ParMix(d.sab, d.n); this.ports = d.ports; if (d.tgt) this.tgt = d.tgt; if (d.base) this.tgt0 = d.base; this.lateOn = false; this.okB = 0;
    this.ports.forEach((p, i) => { p.onmessage = e => { const m = e.data; if (m.type === 'st') this.par.report(i, m); }; });
    this.dryW = !!this.fx;
  }
  /* a change for the helpers: stamped with the block it takes effect at (the horizon: no helper has gone past it), or at
     once when no song is being played from the rings. Its body: the page's (d.pid) or the change itself. The block */
  stamp(d) {
    if (!this.par) return 0;
    const P = this.pp, s = P ? { gen: P.gen, K: this.par.H } : { gen: -1, K: 0, now: true };
    if (d.pid) s.pid = d.pid; else if (d.type === 'project' || d.type === 'song' || d.type === 'cache') return 0; else s.d = d;   // (a body that did not go to the helpers: none before they joined)
    for (const p of this.ports) p.postMessage(s);
    return s.K;
  }
  // the master's inserts: while the rings play, one coming or going waits for the block the helpers switch at (their
  // output is the dry one with inserts, the finished one without), faded out before and in after it
  fxSet(mfx) {
    const has = !!(globalThis.CS.MasterChain && globalThis.CS.mfxHas({ mfx }));
    if (this.pp && this.fxNew(mfx)) { const K = this.stamp({ type: 'dry', on: has }); this.dryW = has; this.parAt(K, true, () => this.setFx(mfx)); return; }
    this.setFx(mfx);
    if (this.par && this.dryW !== has) { this.dryW = has; this.stamp({ type: 'dry', on: has }); }
  }
  // something of this thread's own at block K of the rings (fade: out before it, in after)
  parAt(K, fade, fn) {
    const P = this.pp, X = this.par; if (!P) { fn(); return; }
    P.ev.push({ K, fn, fade: fade && P.started, fo: Math.max(1, Math.min(Math.round(sampleRate * 0.006), (K - X.rd) * CS.PAR.BLK)) }); P.ev.sort((a, b) => a.K - b.K);
  }
  ppHeard() { const P = this.pp; return !!(P && P.go && P.started && !P.stopped); }
  parPlay(d) {
    const s = this.r.seq, X = this.par;
    if (s.playing) s.stop();   // (a song this thread was playing itself: the rings take over)
    this.sid = d.sid; s.load(d.song); if (this.aud) this.aud.seq.song = globalThis.CS.songSound(d.song); this.beats = d.beats || null; this.metro = !!d.metro; this.bi = -1;
    const old = this.pp, gen = ++this.genN, st = { pid: d.pid, gen, pg: old ? old.gen : -1, K: old ? X.H : 0 };
    for (const p of this.ports) p.postMessage(st);
    X.begin(gen, this.tgt);
    this.pp = { gen, go: !(d.pre > 0), started: false, stopReq: false, stopped: false, ev: [], tk: d.at || 0, tk0: 0, master: this.r.master0, playing: true, fadeIn: this.dc && !!old };
    if (d.pre > 0) this.pre = { left: d.pre * sampleRate / CS.FPS, at: d.at || 0, n: d.pre }; else this.pre = null;
    this.endIn = -1; this.hist.fill(this.vtick()); if (this.fx) this.fx.reset();
    this.lastT = this.vtick(); this.seekBeat(this.lastT);
  }
  // a stop: the page sees it at once; the song stops at the horizon's block (faded there), its tail plays out after
  parStop(d) {
    const P = this.pp; this.sid = d.sid; this.beats = null; this.endIn = -1; P.stopReq = true; P.tkStop = this.pre ? this.pre.at : P.tk; this.pre = null;
    const K = this.stamp({ type: 'stop' });
    if (!P.go || !P.started) { this.parEnd(); return; }   // (nothing heard yet)
    this.parAt(K, this.dc, () => { P.stopped = true; });
  }
  parEnd() { this.pp = null; if (this.par) this.par.end(); }
  /* the rings' block into L, R (added: this thread's own keys are there already). The block's first sample in its
     generation, or -1 (none: the count-in, the helpers not ready yet, or behind) */
  parBlock(L, R, n) {
    const P = this.pp, X = this.par, B = CS.PAR.BLK;
    if (n !== B) { this.parEnd(); this.parSet({ off: true }); this.port.postMessage({ type: 'parlost', why: 'quantum ' + n }); return -1; }
    while (P.ev.length && P.ev[0].K <= X.rd) { const e = P.ev.shift(); e.fn(); if (e.fade) this.fi = this.fiN = Math.round(sampleRate * 0.01); }
    if (X.allDone()) { this.parEnd(); return -1; }
    const av = X.avail();
    if (av < (P.started ? 1 : Math.min(4, this.tgt))) {
      // behind: this block's song is silent; the helpers get more time from now on (once for each time they fall
      // behind, not for every block of it; 150 ms at most)
      if (P.started && !P.stopped && !this.lateOn) {
        this.lateOn = true; this.okB = 0; this.under++; this.tgt = Math.min(Math.ceil(0.15 * sampleRate / CS.PAR.BLK), CS.PAR.CAP - 16, Math.ceil(this.tgt * 1.5) + 1);
        this.port.postMessage({ type: 'parinfo', tgt: this.tgt, under: this.under });
      }
      X.ahead(this.tgt, 1);
      return -1;
    }
    const kind = X.read(this.sL, this.sR), M = X.meta;
    // in time again: after 20 seconds with no gap the lookahead comes back down by steps, to the page's own
    this.lateOn = false;
    if (this.tgt > this.tgt0 && ++this.okB >= 20 * sampleRate / B) { this.okB = 0; this.tgt = Math.max(this.tgt0, Math.floor(this.tgt * 0.8)); this.port.postMessage({ type: 'parinfo', tgt: this.tgt, under: this.under }); }
    if (!P.started) { P.started = true; if (P.fadeIn) this.fi = this.fiN = Math.round(sampleRate * 0.01); }
    P.tk0 = M.t0; P.tk = M.t1; P.master = M.master; P.playing = !!(M.fl & CS.PAR.F_PLAY);
    let a = this.sL, b = this.sR;
    if (kind === 2) { const S = this.stk; S.master = M.master; S.dry = !!this.fx; S.stackOut(a, b, this.sL2, 0, B, this.sR2); a = this.sL2; b = this.sR2; }
    else { if (M.pk0 > this.ppk[0]) this.ppk[0] = M.pk0; if (M.pk1 > this.ppk[1]) this.ppk[1] = M.pk1; }
    for (let i = 0; i < B; i++) { L[i] += a[i]; R[i] += b[i]; }
    if (M.fl & CS.PAR.F_END && !P.stopReq) { if (this.fx && this.fx.lat) this.endIn = this.fx.lat; else this.port.postMessage({ type: 'end', sid: this.sid }); }
    const at = (X.rd - 1) * B;
    if (X.allDone()) this.parEnd(); else X.ahead(this.tgt, 4);
    return at;
  }
  process(_, outputs) {
    if (this.pre) {   // count-in: when it runs out the song starts
      this.pre.left -= outputs[0][0].length;
      if (this.pre.left <= 0) { const at = this.pre.at; this.pre = null; if (this.pp) this.pp.go = true; else this.r.seq.start(at); }
    }
    if (this.mask && this.mask.size) this.applyMute();
    // both sides (stereo hardware pans its channels; the Famicom plays the same on both)
    const o = outputs[0], L = o[0], n = L.length; if (this.rbuf.length < n) this.rbuf = new Float32Array(n);
    const R = o[1] || this.rbuf;
    this.hist[this.hp = (this.hp + 1) & 1023] = this.vtick();
    // with the helpers' rings this thread's own chips sound only the keys played by hand (and a moment after)
    const rs = this.r.seq, own = !this.par || rs.playing || this.rTail > 0 || Object.keys(rs.live).length;
    if (own) this.r.render(L, n, 0, R); else { L.fill(0, 0, n); R.fill(0, 0, n); }
    if (this.par) this.rTail = Object.keys(rs.live).length ? sampleRate / 2 : rs.playing ? sampleRate * 2 : this.rTail - n;
    const P = this.pp, p0 = P && P.go ? this.parBlock(L, R, n) : -1, pf = this.pp && p0 >= 0 && this.pp.ev.length && this.pp.ev[0].fade ? this.pp.ev[0] : null, pfK = pf ? pf.K * CS.PAR.BLK - p0 : 0;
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
    /* [12-19 こあ「B8 の負荷、削れるところがあるか」] the inserts rest while nothing comes to them: once their input has been
       silent (below −120 dB, under 16-bit's least step by 30 dB; a stopped song's tail can hang at −128 dB for the helpers' 6 s) for their latency and 3.5 s (the EQ's ringing, the compressor's and the limiter's release
       and the loudness meter's windows all run out on silence first), each block is silence as it is, not worked
       through EQ, compressor and limiter (with its oversampling) to come out silent. The first sound wakes them as they
       were left; a play starts them clean (reset). Only here, the live output: an export works every sample. */
    let fxRest = false;
    if (F) { let m = 0; for (let i = 0; i < n; i++) { const a = L[i] < 0 ? -L[i] : L[i], b = R[i] < 0 ? -R[i] : R[i]; if (a > m) m = a; if (b > m) m = b; } this.fxQ = m < 1e-6 ? (this.fxQ | 0) + n : 0; fxRest = this.fxQ > (F.lat | 0) + 3.5 * sampleRate; }
    if (fxRest) {
      L.fill(0, 0, n); R.fill(0, 0, n);
      const t = outputs[1]; if (t && t[0]) { t[0].fill(0); if (t[1]) t[1].fill(0); }
    } else if (F) {   // the inserts, the master (and its automation, from the song's renderer), the post-fader peak
      if (F.taps[0].length < n) F.taps = [new Float32Array(n), new Float32Array(n)];
      const C = this.r.seq.song; globalThis.CS.mfxAutoRun(F, this.fxM, C && C.mfxA, P ? P.tk : this.r.seq.tick, this.fxS);   // (the rings' song: its block's end, as the one thread's)
      globalThis.CS.fxOut(F, L, R, n, P ? P.master : this.r.master, this.fpk);
      const t = outputs[1]; if (t && t[0]) { t[0].set(F.taps[0].subarray(0, n)); if (t[1]) t[1].set(F.taps[1].subarray(0, n)); }
    }
    if (this.endIn > 0 && (this.endIn -= n) <= 0) { this.endIn = -1; this.port.postMessage({ type: 'end', sid: this.sid }); }
    this.clicks(L, R, n);
    let fN = this.fq ? this.foN : -1, fiN = this.fiN | 0;   // the fade out (fN samples left of fo), then in (fiN of fi)
    for (let i = 0; i < n; i++) {
      this.g += (this.gT - this.g) * 0.003; let g = this.g;
      if (fN >= 0) { g *= fN / this.fo; if (fN > 0) fN--; } else if (fiN > 0) { g *= 1 - fiN / this.fi; fiN--; }
      if (pf) { const k = pfK - i; if (k < pf.fo) g *= k > 0 ? k / pf.fo : 0; }   // (a change at the rings' block: faded out before it)
      const v = L[i] * g, w = R[i] * g;
      L[i] = v > 1 ? 1 : v < -1 ? -1 : v; R[i] = w > 1 ? 1 : w < -1 ? -1 : w; const al = v < 0 ? -v : v, ar = w < 0 ? -w : w; if (al > this.pkL) this.pkL = al; if (ar > this.pkR) this.pkR = ar; this.scope[this.sp] = (L[i] + R[i]) * 0.5; this.sp = (this.sp + 1) & 1023;
    }
    this.fiN = fiN;
    if (this.fq) { this.foN = fN; if (fN === 0) { const Q = this.fq; this.fq = null; for (const d of Q) this.apply(d); this.fi = this.fiN = Math.round(sampleRate * 0.01); } }
    this.cnt += n;
    if (this.cnt >= sampleRate / 30) {
      this.cnt = 0; const s = this.r.seq, Q = this.pp;
      const sc = new Float32Array(512); for (let i = 0; i < 512; i++) sc[i] = this.scope[(this.sp - 512 + i) & 1023];
      // the channels whose chip rings on after the note (FM, SID, S-DSP): their level follows the chip's envelope
      // (the rings' song: the helpers' reports as of the block heard)
      const S = Q ? this.par.state() : null, st = Q ? (S ? S.st : {}) : s.state(), lv = Q ? (S ? S.lv : {}) : this.r.levels(); for (const id in lv) if (st[id]) st[id][0] *= lv[id];
      const kp = this.stk.peak, p0 = Math.max(this.r.peak[0], this.mon.peak[0], this.ppk[0], kp[0]), p1 = Math.max(this.r.peak[1], this.mon.peak[1], this.ppk[1], kp[1]);
      const pre = F ? [this.fpk[0] * this.g, this.fpk[1] * this.g] : [p0 * this.g, p1 * this.g];
      const fx = F ? F.meters() : null; if (fx) fx.want = F.wantKernel();
      const tick = Q ? (Q.stopReq ? Q.tkStop : this.pre ? this.vtick() : Q.tk) : this.pre ? this.vtick() : s.tick, playing = Q ? !Q.stopReq && (!Q.started || Q.playing) : s.playing;
      /* [12-19] stopped and silent for 4 s (the page's meters have fallen to nothing by then): no report but one a second,
         until something sounds or moves again. 30 reports a second of silence kept the page drawing frames while idle */
      const Q6 = 1e-6;   // (below −120 dB: silence, as for the inserts)
      let still = !(playing || this.pre || this.endIn > 0 || this.pkL > Q6 || this.pkR > Q6 || p0 > Q6 || p1 > Q6 || pre[0] > Q6 || pre[1] > Q6 || (fx && fx.want));
      if (still) for (let i = 0; i < 512; i++) if (sc[i] > Q6 || sc[i] < -Q6) { still = false; break; }
      if (still) for (const id in st) if (st[id][0]) { still = false; break; }
      this.qr = still ? (this.qr | 0) + 1 : 0;
      if (this.qr > 120 && this.qr % 30) { this.pkL = this.pkR = 0; this.r.peak[0] = this.r.peak[1] = this.mon.peak[0] = this.mon.peak[1] = 0; this.fpk[0] = this.fpk[1] = 0; this.ppk[0] = this.ppk[1] = kp[0] = kp[1] = 0; return true; }
      this.port.postMessage({ type: 'pos', sid: this.sid, tick: this.late(tick), playing: playing || !!this.pre || this.endIn > 0, st, scope: sc, pk: [this.pkL, this.pkR], pre, fx, par: this.par ? { n: this.par.n, tgt: this.tgt, under: this.under, on: !!Q } : null }, [sc.buffer]);
      this.pkL = this.pkR = 0; this.r.peak[0] = this.r.peak[1] = this.mon.peak[0] = this.mon.peak[1] = 0; this.fpk[0] = this.fpk[1] = 0; this.ppk[0] = this.ppk[1] = kp[0] = kp[1] = 0;
    }
    return true;
  }
}
registerProcessor('chip-studio', ChipStudio);
