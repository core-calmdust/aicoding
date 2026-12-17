/* BIT8YTE — the parallel playback [12-18 こあ「ブラウザだとシングルスレッドで音を処理しないと…限界がありますか？」→
   複数コアで先読み]. While the song plays, a few helper threads (js/parworker.js, one ParPart each) render it a little
   ahead, each the units of a stack it is given (CS.parPlan; a single machine: the first helper), into rings in a shared
   memory; the worklet (worklet.js, ParMix) takes each block from every ring, sums the units in their order and ends it
   as the renderer does (Renderer.stackOut), so the samples are the ones one thread makes. Keys played by hand, the
   preset audition, the master's inserts, the metronome and the fades stay in the worklet: no latency added to them.

   What changes the song (the project, the song, the mutes, the buses, the master, the output stage, stop) reaches the
   helpers stamped by the worklet with the block it takes effect at (K: the horizon, the furthest block any helper may
   have made), so every helper and the worklet change at the same block; the worklet's own part of a change (the master's
   inserts coming or going, the stop's fade) waits for that block too. The sound of a change thus comes up to the
   lookahead late (some tens of ms), never cut or doubled. A new play starts a new generation (gen): the rings start over.
   After a stop (or the song's end) each helper plays its tail out until it is quiet, then marks its last block DONE.

   Every helper steps every unit's sequencer (Renderer.setPart: the units not its own only as seqOnly), so the first one
   reports the song's place and the channels' state for all, each the chip levels of its own. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const BLK = 128, CAP = 192, UMAX = 8, MW = 8;   // a block's samples, the ring's blocks, a helper's units at most, the numbers kept with each block
const QUIET = 1.2e-8, F_PLAY = 1, F_END = 2, F_DONE = 4, F_MULTI = 8;
// the control words (one Int32Array for all): the generation the worklet plays, the horizon, the block it takes next
const C_GEN = 0, C_H = 1, C_RD = 2, C_N = 8;
// a helper's own words: its generation, the blocks it has written in it
const H_GEN = 0, H_W = 1, H_N = 8;
const HB = H_N * 4, MB = CAP * MW * 8, UB = CAP * UMAX * 4, DB = CAP * UMAX * 2 * BLK * 4, ONE = HB + MB + UB + DB;
CS.PAR = { BLK, CAP, UMAX, QUIET, F_PLAY, F_END, F_DONE, F_MULTI, C_GEN, C_H, C_RD };
// the shared memory: the control words, then a helper's ring each
CS.parMem = n => new SharedArrayBuffer(C_N * 4 + n * ONE);
CS.parViews = (sab, i) => {
  const o = C_N * 4 + i * ONE;
  return { hdr: new Int32Array(sab, o, H_N), meta: new Float64Array(sab, o + HB, CAP * MW), units: new Int32Array(sab, o + HB + MB, CAP * UMAX), data: new Float32Array(sab, o + HB + MB + UB, CAP * UMAX * 2 * BLK) };
};
CS.parCtl = sab => new Int32Array(sab, 0, C_N);
/* which helper renders what: a single machine all on the first (-1: the whole machine), a stack's units shared out by
   their weight (the time each takes, measured with the engine in WebAssembly), heaviest first onto the least loaded */
const COST = { fc: 17, gb: 9, pce: 9, msx: 16, md: 26, sms: 8, sfc: 17, pc88: 23, pc98: 35, aes: 25, x68k: 29, c64: 25, amiga: 7, bubble: 15, ps1: 23 };
CS.parPlan = (proj, n) => {
  const P = Array.from({ length: Math.max(1, n) }, () => []), U = CS.unitsOf(proj);
  if (!U) { P[0].push(-1); return P; }
  const load = P.map(() => 0), ord = U.map((u, k) => k).sort((a, b) => (COST[U[b].hw] || 15) - (COST[U[a].hw] || 15) || a - b);
  for (const k of ord) {
    let j = -1; for (let i = 0; i < P.length; i++) if (P[i].length < UMAX && (j < 0 || load[i] < load[j])) j = i;
    if (j < 0) j = 0; P[j].push(k); load[j] += COST[U[k].hw] || 15;
  }
  for (const p of P) p.sort((a, b) => a - b);
  return P;
};

/* ---------- a helper's side: its renderer, the changes waiting for their block, its ring ---------- */
class ParPart {
  constructor(sr, idx, sab) {
    this.sr = sr; this.idx = idx; this.v = CS.parViews(sab, idx); this.ctl = CS.parCtl(sab);
    this.r = new CS.Renderer(sr, BLK); this.r.seq.playing = false; this.r.setPart(new Set(idx ? [] : [-1]));
    this.q = []; this.pays = new Map(); this.gen = -1; this.w = 0; this.on = false; this.lastPid = 0;
    this.scratch = [new Float32Array(BLK), new Float32Array(BLK)];
    this.onSt = null;   // (st): the state of the channels and their levels every few blocks, for the meters
  }
  // a change's body sent by the page (big: the project, the song, a play, the converted samples), waiting for its stamp
  pay(pid, m) { this.pays.set(pid, m); }
  // a stamp from the worklet: {pid} (a body from the page) or {d} (a small change in itself), gen, K (its block), now
  stamp(s) { this.q.push(s); }
  // apply what is due before block b; false: a stamp's body has not come yet (wait for it)
  due(b) {
    while (this.q.length) {
      const s = this.q[0];
      if (s.pg != null) { if (this.on && s.pg === this.gen && b < s.K) return true; }   // a play: after the block it was stamped at, as the others
      else if (!(s.now || !this.on || s.gen !== this.gen || s.K <= b || this.left())) return true;
      let d = s.d;
      if (s.pid) { d = this.pays.get(s.pid); if (!d) return false; this.pays.delete(s.pid); for (const k of this.pays.keys()) if (k < s.pid) this.pays.delete(k); }
      this.q.shift(); this.apply(d, s);
    }
    return true;
  }
  // the worklet has left this generation (ended it; no new play waits behind for its block)
  left() { return Atomics.load(this.ctl, C_GEN) !== this.gen && !this.q.some(x => x.pg === this.gen); }
  apply(d, s) {
    const r = this.r, q = r.seq;
    switch (d.type) {
      case 'cache': { const S = CS.SCACHE; for (const k in d.c) { const M = S && S[k]; if (M) for (const [key, v] of d.c[k]) if (!M.has(key)) M.set(key, v); } break; }
      case 'project': r.setProject(d.proj); r.setPart(new Set(d.part || [])); break;
      case 'song': { const t = q.tick; q.song = d.song; if (q.playing) q.seek(t); break; }
      case 'play':
        q.load(d.song); q.start(d.at || 0); this.gen = s.gen; this.w = 0; this.on = true; this.quiet = 0; this.tail = 0;
        Atomics.store(this.v.hdr, H_W, 0); Atomics.store(this.v.hdr, H_GEN, s.gen); break;
      case 'stop': q.stop(); break;
      case 'mute': r.setMute(new Set(d.ids)); break;
      case 'bus': r.busMute = new Set(d.keys); break;
      case 'master': r.master = r.master0 = d.v / 100; break;
      case 'stage': r.setStage(d.k); break;
      case 'dry': r.dry = !!d.on; break;
    }
  }
  /* render what the horizon allows (in node's tests: up to `H`); 'pay' when a stamp waits for its body, 'idle' with no
     song to play, 'full' at the horizon */
  pump(H) {
    for (;;) {
      if (!this.due(this.w)) return 'pay';
      if (!this.on) return 'idle';
      const C = this.ctl, P = this.q.find(x => x.pg != null && x.pg === this.gen);
      let h;
      if (P) h = P.K;   // a new play waits for the old song up to its block (what one thread would have done before it)
      else { if (Atomics.load(C, C_GEN) !== this.gen) return 'idle'; h = H != null ? H : Atomics.load(C, C_H); if (this.w - Atomics.load(C, C_RD) >= CAP - 1) return 'full'; }
      if (this.w >= h) return 'full';
      this.block(this.w); this.w++; Atomics.store(this.v.hdr, H_W, this.w);
      if (!this.on) return 'idle';
    }
  }
  // one block into its slot: each unit's both sides, and the numbers the worklet needs with it
  block(b) {
    const r = this.r, q = r.seq, V = this.v, s = b % CAP, M = s * MW, multi = !!r.subs;
    const t0 = q.tick; r.peak[0] = r.peak[1] = 0;
    let ns = 0; const slot = j => [V.data.subarray(((s * UMAX + j) * 2) * BLK, ((s * UMAX + j) * 2 + 1) * BLK), V.data.subarray(((s * UMAX + j) * 2 + 1) * BLK, ((s * UMAX + j) * 2 + 2) * BLK)];
    if (multi) {
      const outs = r.subs.map((x, k) => { if (x.seqOnly || ns >= UMAX) return null; const o = slot(ns); V.units[s * UMAX + ns] = k; ns++; return o; });
      r.renderUnits(outs, BLK);
    } else if (!r.seqOnly) { const o = slot(0); V.units[s * UMAX] = -1; ns = 1; r.render(o[0], BLK, 0, o[1]); }
    else r.render(this.scratch[0], BLK, 0, this.scratch[1]);
    let fl = (q.playing ? F_PLAY : 0) | (multi ? F_MULTI : 0);
    if (q.ended) { q.ended = false; fl |= F_END; }
    // the tail after a stop or the end: until the output has stayed under 24-bit's least step (−158 dBFS) a quarter of a second (6 s at most)
    if (!q.playing) {
      let pk = 0; for (let j = 0; j < ns; j++) { const o = slot(j); for (let i = 0; i < BLK; i++) { const a = o[0][i], c = o[1][i]; if (a > pk) pk = a; else if (-a > pk) pk = -a; if (c > pk) pk = c; else if (-c > pk) pk = -c; } }
      this.quiet = pk < QUIET ? this.quiet + BLK : 0; this.tail += BLK;
      if (this.quiet >= this.sr / 4 || this.tail >= this.sr * 6) { fl |= F_DONE; this.on = false; }
    }
    const m = V.meta; m[M] = this.gen; m[M + 1] = t0; m[M + 2] = q.tick; m[M + 3] = r.master; m[M + 4] = r.peak[0]; m[M + 5] = r.peak[1]; m[M + 6] = fl; m[M + 7] = ns;
    if (this.onSt && (b % 8 === 7 || fl & (F_END | F_DONE))) this.onSt({ type: 'st', gen: this.gen, b, st: this.idx === 0 ? q.state() : null, lv: r.levels() });
  }
}
CS.ParPart = ParPart;

/* ---------- the worklet's side: the rings read, a block at a time ---------- */
class ParMix {
  constructor(sab, n) {
    this.n = n; this.ctl = CS.parCtl(sab); this.v = []; for (let i = 0; i < n; i++) this.v.push(CS.parViews(sab, i));
    this.gen = -1; this.rd = 0; this.H = 0; this.done = []; this.meta = { t0: 0, t1: 0, master: 1, pk0: 0, pk1: 0, fl: 0 };
    this.st = []; for (let i = 0; i < n; i++) this.st.push([]);
  }
  // a new generation: nothing read yet, the helpers may go `h` blocks ahead
  begin(gen, h) {
    this.gen = gen; this.rd = 0; this.done = new Array(this.n).fill(false); this.st.forEach(a => { a.length = 0; });
    const C = this.ctl; Atomics.store(C, C_RD, 0); Atomics.store(C, C_H, (this.H = h)); Atomics.store(C, C_GEN, gen); Atomics.notify(C, C_H);
  }
  end() { this.gen = -1; Atomics.store(this.ctl, C_GEN, -1); Atomics.notify(this.ctl, C_H); }
  // the blocks every helper still playing has ready (a helper's ring of another generation: none)
  avail() {
    let a = Infinity;
    for (let i = 0; i < this.n; i++) {
      if (this.done[i]) continue; const h = this.v[i].hdr;
      const g = Atomics.load(h, H_GEN), w = Atomics.load(h, H_W);
      a = Math.min(a, g === this.gen && Atomics.load(h, H_GEN) === this.gen ? w - this.rd : 0);
    }
    return a === Infinity ? 0 : a;
  }
  allDone() { return this.done.every(x => x); }
  // the horizon moved on (in steps of `step` blocks, so a helper wakes for a few at once)
  ahead(h, step) { const H = this.rd + h; if (H - this.H >= (step || 1)) { this.H = H; Atomics.store(this.ctl, C_RD, this.rd); Atomics.store(this.ctl, C_H, H); Atomics.notify(this.ctl, C_H); } }
  /* block rd into L, R (both sides, BLK samples): the whole machine's output as it is (kind 1), or the stack's units
     summed in their order (kind 2: Renderer.stackOut ends it). this.meta: the block's numbers (the first helper's) */
  read(L, R) {
    const s = this.rd % CAP, M = s * MW; let kind = 0, mi = -1;
    L.fill(0, 0, BLK); R.fill(0, 0, BLK);
    const st = this.tmpS || (this.tmpS = []); st.length = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.done[i]) continue; const V = this.v[i], m = V.meta, ns = m[M + 7] | 0;
      if (mi < 0) mi = i;
      for (let j = 0; j < ns; j++) st.push([V.units[s * UMAX + j], V.data, ((s * UMAX + j) * 2) * BLK]);
      if (m[M + 6] & F_DONE) this.done[i] = true;
    }
    if (mi >= 0) { const m = this.v[mi].meta, T = this.meta; T.t0 = m[M + 1]; T.t1 = m[M + 2]; T.master = m[M + 3]; T.pk0 = m[M + 4]; T.pk1 = m[M + 5]; T.fl = m[M + 6]; }
    const one = st.find(x => x[0] < 0);
    if (one) { L.set(one[1].subarray(one[2], one[2] + BLK)); R.set(one[1].subarray(one[2] + BLK, one[2] + 2 * BLK)); kind = 1; }
    else {
      st.sort((a, b) => a[0] - b[0]);
      for (const [, D, o] of st) for (let i = 0; i < BLK; i++) { L[i] += D[o + i]; R[i] += D[o + BLK + i]; }
      kind = this.meta.fl & F_MULTI ? 2 : 1;
    }
    this.rd++;
    return kind;
  }
  // a helper's report of its channels (kept until the block it was made after is heard)
  report(i, d) { if (d.gen === this.gen) { const a = this.st[i]; a.push(d); if (a.length > 64) a.shift(); } }
  // the channels' state and levels as of the block heard last: the first helper's state, every helper's levels
  state() {
    let st = null; const lv = {};
    for (let i = 0; i < this.n; i++) {
      const a = this.st[i]; while (a.length > 1 && a[1].b < this.rd) a.shift();
      const d = a.length && a[0].b < this.rd ? a[0] : null; if (!d) continue;
      if (d.st) st = d.st; Object.assign(lv, d.lv);
    }
    return st ? { st, lv } : null;
  }
}
CS.ParMix = ParMix;
/* a stack's end in the worklet: the master, the knee and their peak, as the renderer does them (Renderer.stackOut) */
CS.parStack = () => ({ master: 1, peak: [0, 0], dry: false, stackOut: CS.Renderer.prototype.stackOut, knee: CS.Renderer.prototype.knee, knee1: CS.Renderer.prototype.knee1 });
})(typeof globalThis !== 'undefined' ? globalThis : this);
