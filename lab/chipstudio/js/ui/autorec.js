/* BIT8YTE — automation recording. With the mode on (S.autoRec: 'touch' or 'latch') and the song playing, moving a
   mixer fader writes the channel's volume line, and a MIDI controller writes the picked channel's lines set to it (the
   lane's CC field: by default CC 7 the volume, CC 11 the expression, CC 1 the modulation, CC 10 the pan on stereo
   hardware, the pitch bend wheel the bend, the GM2 sound controllers the sound's knobs), at the play position, as Logic
   does:
     touch  the line is written while the fader is held (a controller: while its values keep coming, half a second);
            let go, it goes back to the line that was there, over a few frames
     latch  once touched, the last value goes on being written until the song stops
   Either way, where the writing ends the line goes back to what was there (in a few frames).
   What a pass writes replaces the points it passes over; the line before the first touch keeps its shape (a point
   just before it). When the song stops, the new stretch is thinned (points a straight line already gives go) and the
   whole pass is one undo step (or part of the note recording that is on). */
(function () {
'use strict';
const CS = window.CS;
const RAMP = 6;           // frames back to the old line when a touch ends
const IDLE = 500;         // ms without a controller value: its touch ends
const SEND = 80;          // ms between sending the song to the sound while writing

class AutoRec {
  constructor(app) { this.app = app; this.g = new Map(); this.own = false; this.sent = 0; }
  mode() { return this.app.S.autoRec || 'off'; }
  on() { return this.mode() !== 'off' && this.app.playing; }
  /* a value for line k of channel id from a fader (held: it is being dragged) or a controller. false when nothing is
     written (the mode is off, the song stands): the caller does what it does otherwise */
  write(id, k, v, src, def) {   // (def: where a new line starts, a knob's own value; else the line's resting value)
    const A = this.app; if (!this.on()) return false;
    const c = CS.chan(id); if (!c) return false;
    const tr0 = A.song().tracks[id]; if (tr0 && tr0.echo && tr0.echo.src) return false;
    const R = CS.autoR(k, id); v = Math.max(R.lo, Math.min(R.hi, Math.round(v * 10) / 10));
    const key = id + ':' + k, t = Math.max(0, Math.round(A.livePos()));
    let G = this.g.get(key);
    if (!G) {
      if (!A.pend) { A.begin('song'); this.own = true; }
      const tr = A.track(id), P0 = CS.autoPts(A.song(), id, k);
      G = { id, k, src, old: P0 ? P0.map(q => q.slice()) : null, def: def != null ? def : CS.autoDef(k, tr), last: -1, v, held: true, lo: t, hi: t, stamp: 0 };
      this.g.set(key, G);
      // the line before the touch keeps its shape: its value just before, or the default from the top
      const L = tr.auto || (tr.auto = {}), P = L[k] || (L[k] = []);
      if (!P0) { P.push([0, G.def]); if (t > 1) P.push([t - 1, G.def]); }
      else if (t > 0) this.put(P, t - 1, CS.autoAt(G.old, t - 1));
    }
    G.v = v; G.held = true; G.stamp = performance.now(); if (G.src !== 'fader') G.src = src;
    this.step(G, t); return true;
  }
  // a fader let go: in touch mode the line goes back to what it was
  release(id, k) { const G = this.g.get(id + ':' + k); if (G) { G.held = false; if (this.mode() === 'touch') this.leave(G); } }
  // a point at t (one a tick), the points between the last one written and t replaced
  step(G, t) {
    const A = this.app, P = A.track(G.id).auto[G.k];
    if (G.last >= 0 && t > G.last) { for (let i = P.length - 1; i >= 0; i--) if (P[i][0] > G.last && P[i][0] < t) P.splice(i, 1); }
    this.put(P, t, G.v); G.last = t; G.lo = Math.min(G.lo, t); G.hi = Math.max(G.hi, t);
    const now = performance.now(); if (now - this.sent > SEND) { this.sent = now; A.sendSong(); }
    A.roll.dirty = true; if (A.mix) A.mix.follow();
  }
  put(P, t, v) { const i = P.findIndex(q => q[0] >= t); if (i < 0) P.push([t, v]); else if (P[i][0] === t) P[i] = [t, v]; else P.splice(i, 0, [t, v]); }
  // a touch over: back to the old line in RAMP frames (the points it had there taken away)
  leave(G) {
    const A = this.app, P = A.track(G.id).auto[G.k], t = Math.max(0, G.last), e = t + RAMP, back = G.old ? CS.autoAt(G.old, e) : G.def;
    for (let i = P.length - 1; i >= 0; i--) if (P[i][0] > t && P[i][0] <= e) P.splice(i, 1);
    this.put(P, e, back); G.hi = Math.max(G.hi, e); this.done(G);
  }
  done(G) { this.thin(G); this.g.delete(G.id + ':' + G.k); this.app.sendSong(); this.app.roll.dirty = true; if (!this.g.size) this.finish(); }
  // every position message while playing: held values go on being written; a controller gone quiet ends its touch
  tick() {
    if (!this.g.size) return;
    if (!this.app.playing) { this.stopped(); return; }
    const t = Math.max(0, Math.round(this.app.livePos())), now = performance.now(), latch = this.mode() === 'latch';
    for (const G of [...this.g.values()]) {
      if (t < G.last) { G.last = -1; }   // the song looped: a new stretch from here
      if (!latch && G.src !== 'fader' && now - G.stamp > IDLE) { this.leave(G); continue; }
      if (latch || G.held) this.step(G, t);
    }
  }
  // the song stopped (or the mode was turned off): every pass ends where it is, back to the old line after it
  stopped() { for (const G of [...this.g.values()]) { G.held = false; this.leave(G); } this.finish(); }
  finish() {
    if (this.g.size) return; const A = this.app;
    if (this.own) { this.own = false; for (const id in A.song().tracks) CS.autoClean(A.song().tracks[id]); A.commit(); A.refreshTracks && A.refreshTracks(); }
  }
  // the stretch written, without the points a straight line between their neighbours gives (within 0.4 % of the range)
  thin(G) {
    const tr = this.app.track(G.id), P = tr.auto && tr.auto[G.k]; if (!P || P.length < 3) return;
    const R = CS.autoR(G.k, G.id), tol = (R.hi - R.lo) * 0.004, keep = new Array(P.length).fill(true);
    const a = P.findIndex(q => q[0] >= G.lo), b = P.length - 1 - [...P].reverse().findIndex(q => q[0] <= G.hi);
    if (a < 0 || b <= a) return;
    const rdp = (i, j) => {
      if (j - i < 2) return; let m = -1, md = tol;
      for (let x = i + 1; x < j; x++) { if (P[x][2]) { m = x; md = Infinity; break; } const u = (P[x][0] - P[i][0]) / (P[j][0] - P[i][0]), d = Math.abs(P[i][1] + (P[j][1] - P[i][1]) * u - P[x][1]); if (d > md) { md = d; m = x; } }
      if (m < 0) { for (let x = i + 1; x < j; x++) keep[x] = false; return; } rdp(i, m); rdp(m, j);
    };
    rdp(Math.max(0, a - 1), Math.min(P.length - 1, b + 1));
    tr.auto[G.k] = P.filter((q, i) => keep[i]);
  }
  /* MIDI controllers (midi.js): the picked channel's lines set to that controller (CS.ccOf: track.cc, else the standard
     one — CC 7 the volume, 11 the expression, 1 the modulation, 10 the pan, the wheel the bend …), each on its range */
  ctl(n, v, bend) {
    const A = this.app, id = A.S.ch, tr = A.song().tracks[id]; let any = false;
    for (const k of CS.autoKeysOf(tr)) {
      if (CS.ccOf(tr, k) !== n || !CS.autoFits(k, id)) continue;
      const x = CS.ccIn(k, id, v, bend); if (x != null && this.write(id, k, x, bend ? 'pb' : 'cc')) any = true;
    }
    return any;
  }
  cc(n, v) { return this.ctl(n, v, false); }
  bend(v14) { return this.ctl(CS.CC_PB, v14, true); }
}
window.StudioAutoRec = AutoRec;
})();
