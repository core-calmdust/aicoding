/* BIT8YTE — MIDI keyboards (Web MIDI): play the current channel with the current instrument, chords included (they
   sound as the fast arpeggio the channel will play), velocity choosing the instrument's zone. With recording on, what is
   played lands in the song at the play position: snapped to the grid if asked, and keys pressed within a couple of
   frames of each other start together, so a chord played by hand is written as a chord. Nothing is written unless REC is
   on (App.recArmed): live recording, or step entry (the roll's position or the tracker's cursor, stepping on). */
(function () {
'use strict';
class Midi {
  constructor(app) {
    this.app = app; this.access = null; this.on = false; this.held = new Map();   // MIDI note → { vel, rec: the note being written }
    this.inputs = [];
  }
  get supported() { return !!navigator.requestMIDIAccess; }
  // a keyboard allowed before is listened to at once, with no prompt
  auto() {
    if (!this.supported || !navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: 'midi', sysex: false }).then(r => { if (r.state === 'granted' && !this.on) this.toggle(true); }).catch(() => {});
  }
  toggle(quiet) {
    if (this.on) { this.stop(); return Promise.resolve(false); }
    if (!this.supported) { this.app.toast(T('midiNo'), 3500); return Promise.resolve(false); }
    return navigator.requestMIDIAccess({ sysex: false }).then(acc => {
      this.access = acc; this.on = true; this.bind(); acc.onstatechange = () => this.bind();
      if (!quiet || this.inputs.length) this.app.toast(this.inputs.length ? T('midiOn', { n: this.inputs.map(i => i.name).join(', ') }) : T('midiNone'), 3000);
      this.app.ui(); return true;
    }).catch(() => { this.app.toast(T('midiDenied'), 3500); return false; });
  }
  bind() {
    for (const i of this.inputs) i.onmidimessage = null;
    this.inputs = this.access ? [...this.access.inputs.values()] : [];
    for (const i of this.inputs) i.onmidimessage = e => this.msg(e.data);
    this.app.ui();
  }
  stop() { for (const i of this.inputs) i.onmidimessage = null; this.inputs = []; this.on = false; this.allOff(); this.app.ui(); }
  allOff() { for (const k of [...this.held.keys()]) this.noteOff(k); }
  msg(d) {
    const st = d[0] & 0xF0;
    if (st === 0x90 && d[2] > 0) this.noteOn(d[1], d[2]);
    else if (st === 0x80 || (st === 0x90 && d[2] === 0)) this.noteOff(d[1]);
    else if (st === 0xB0 && (d[1] === 123 || d[1] === 120)) this.allOff();
    // the lane's CC field waiting for a controller (App.ccLearn): the first one moved (or the bend wheel) is the line's
    else if (this.app.ccLearn && ((st === 0xB0 && d[1] < 120) || st === 0xE0)) this.app.ccLearned(st === 0xE0 ? CS.CC_PB : d[1]);
    // controllers and the bend wheel: written into the picked channel's lines set to them while automation is recorded (autorec.js)
    else if (st === 0xB0 && d[1] < 120 && this.app.autoRec) this.app.autoRec.cc(d[1], d[2]);
    else if (st === 0xE0 && this.app.autoRec) this.app.autoRec.bend((d[2] << 7) | d[1]);
  }
  // the pitch a key plays on this channel: noise rows are 0-15, DPCM rows the samples
  pitch(k) { const kind = this.app.chan().kind; if (CS.isDrumK(kind)) return CS.gmDrum(kind, k); if (kind === 'noise') return Math.max(0, Math.min(15, k - 48)); if (kind === 'dpcm') return Math.max(0, Math.min(CS.smpOf(this.app.P, this.app.chan()).length - 1, k - 36)); return k; }
  noteOn(k, vel) {
    const A = this.app; A.ensureAudio();
    // a MIDI key is not a gesture: before the first click or key on the page the browser keeps the sound off
    const ctx = A.audio.ctx; if (ctx && ctx.state !== 'running' && !this.warned) { this.warned = true; setTimeout(() => { if (ctx.state !== 'running') A.toast(T('midiTap'), 4000); else this.warned = false; }, 300); }
    const h = { vel, p: this.pitch(k), rec: null };
    if (A.keyInst) { /* the preset library is open: the keys only play the preset picked */ }
    else if (A.recording && A.playing && A.recFrom == null) {
      let t = A.livePos(); const g = A.S.recQ ? A.grid(t) : 1;
      // a key pressed with others still held, within 2 frames (or the grid) of their start, joins their chord
      const mates = [...this.held.values()].filter(x => x.rec);
      const near = mates.find(x => Math.abs(x.rec.t - t) <= Math.max(2, A.S.recQ ? g / 2 : 2));
      t = near ? near.rec.t : A.S.recQ ? A.snapT(t, true) : Math.round(t);
      if (!A.instFits(A.S.inst)) A.ensureInst();
      h.rec = A.recNote({ t, d: 1, p: h.p, v: vel, i: A.S.inst });
    }
    else if (A.stepArmed() && A.S.view === 'tracker' && A.trk) {   // step entry: the key writes at the tracker's cursor, keys held with it a chord
      const mate = [...this.held.values()].find(x => x.step);
      const r = A.trk.midiOn(h.p, vel, mate ? mate.step : null); if (r) h.step = mate ? mate.step : r;
    }
    else if (A.stepArmed()) {   // step entry in the roll: at the position; it moves on when the last key of the chord is let go
      const mate = [...this.held.values()].find(x => x.sp);
      h.sp = mate ? mate.sp : { t: Math.round(A.S.pos) }; if (!A.stepNote(h.sp.t, h.p, vel)) h.sp = null;
    }
    this.held.set(k, h); this.sound();
  }
  noteOff(k) {
    const h = this.held.get(k); if (!h) return; this.held.delete(k);
    const A = this.app;
    if (h.sp && ![...this.held.values()].some(x => x.sp === h.sp)) A.stepAdvance(h.sp.t);
    if (h.rec) { const g = A.S.recQ ? A.grid(h.rec.t) : 1; let e = A.livePos(); if (e < h.rec.t) e += A.song().len - (A.song().loop >= 0 ? A.song().loop : 0); h.rec.d = Math.max(g, (A.S.recQ ? A.snapT(e, true) : Math.round(e)) - h.rec.t); A.recTouched(); }
    this.sound();
  }
  // what is held, sounded on the channel: one key a note, more keys a chord
  sound() {
    const ps = [...this.held.values()].map(h => h.p).sort((a, b) => a - b);
    if (!ps.length) { this.app.preview(null); return; }
    const vel = Math.max(...[...this.held.values()].map(h => h.vel));
    this.app.preview(ps[0], true, vel, ps.length > 1 ? [...new Set(ps)].map(p => p - ps[0]) : null);
  }
}
window.StudioMidi = Midi;
})();
