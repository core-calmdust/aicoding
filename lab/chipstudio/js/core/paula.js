/* BIT8YTE — the Amiga's sound (Paula), written for this project from the hardware's public documentation (the Amiga
   Hardware Reference Manual's audio chapter) and the published circuit values of its output filters; no other
   emulator's code.
   Four DMA channels, each reading signed 8-bit samples from chip RAM a byte at a time: a byte every `period` ticks of
   the colour clock (PAL 3 546 895 Hz), scaled by its 6-bit volume (0-64). Channels 0 and 3 go to the left, 1 and 2 to
   the right, nothing in between. A sample plays from its start to its end once, then its repeat part (AUDxLC / AUDxLEN
   reloaded) for as long as the channel runs; a sample with no repeat stops (as the trackers' two silent bytes).
   A new sample written while one plays takes over at the end of the current part (the hardware's latched pointers).
   The output: the levels step at their exact ticks into band-limited Blips (blip.js); the A500's fixed RC low-pass and
   the switchable "LED" filter (a 2-pole Sallen-Key, ≈ 3.1 kHz) follow at the output rate (the A1200's own low-pass is
   high above the band). Plain script for the page, the AudioWorklet and node (globalThis.CS). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
CS.PAULA_CLOCK = 3546895;   // the PAL colour clock (the trackers' period table: C-2 428 → 8287 Hz)
CS.PAULA_MINPER = 124;      // the shortest period DMA keeps up with (≈ 28.6 kHz)
CS.AMIGA_KIT_BASE = 36;     // a kit instrument: this note plays its first sample (as the SFC's)
CS.AMIGA_CHIP = 524288;     // the A500's chip RAM, where samples live (512 KB)

/* a library entry as the chip reads it: signed bytes at the entry's rate, its repeat part even-aligned (words), at
   most 128 KB (65535 words); cached by the entry's content */
const cache = new Map();
(CS.SCACHE = CS.SCACHE || {}).paula = cache;   // (filled from the page's helper too: js/ui/prep.js)
CS.paulaOf = function (e) {
  if (!e) return null;
  const x = CS.pcmFloat(e), sr = e.sr || 22050, g = e.g != null ? e.g : 1, lp = e.loop != null && e.loop >= 0 && e.loop < x.length ? e.loop : -1;
  const key = [e.kit || '', e.d ? e.d.length + e.d.slice(0, 48) + e.d.slice(-48) : '', sr, g, lp, x.length].join('|');
  if (cache.has(key)) return cache.get(key);
  let n = Math.min(x.length, 131070); if (n & 1) n--;
  const d = new Int8Array(Math.max(2, n));
  for (let i = 0; i < n; i++) d[i] = Math.max(-128, Math.min(127, Math.round(x[i] * g * 127)));
  let ls = -1, le = -1;
  if (lp >= 0 && lp < n - 1) { ls = lp & ~1; le = n; }
  const o = { d, len: d.length, ls, le, sr, root: e.root != null ? e.root : 60, bytes: d.length };
  if (cache.size > 256) cache.clear(); cache.set(key, o); return o;
};
/* the Amiga's library: the drums, then the SFC's instruments (spc.js's CS.PCM_XKIT) taken down to the rates Amiga
   samples had (8 or 16 kHz: a cycle of 8-32 bytes), so they reach up the keyboard within Paula's ≈ 28.6 kHz — and sound
   as the low-rate samples of the machine's trackers did (dec: the factor, the loop and the root kept) */
CS.AMIGA_DEC = { sfc_sq: 4, sfc_p25: 4, sfc_p12: 4, sfc_saw: 2, sfc_tri: 4, sfc_sine: 4, sfc_ep: 4, sfc_str: 2, sfc_vox: 2, sfc_pad: 2, sfc_brs: 2, sfc_bas: 4, sfc_plk: 4, sfc_mlt: 4, sfc_flt: 4, sfc_gls: 4, sfc_sub: 4 };
CS.amigaKit = () => CS.sfcKit().map(e => { const k = CS.AMIGA_DEC[e.kit]; return k ? Object.assign({}, e, { sr: e.sr / k, dec: k, loop: e.loop >= 0 ? e.loop / k : -1 }) : e; });
// the highest note a library entry reaches (its root, up to Paula's fastest rate)
CS.paulaTop = e => (e && e.sr ? (e.root != null ? e.root : 60) + 12 * Math.log2(CS.PAULA_CLOCK / CS.PAULA_MINPER / e.sr) : 0);
// the chip RAM the project's samples take: the ones its Amiga instruments play (a kit's: the notes it reaches)
CS.amigaUsed = function (proj) {
  const lib = CS.pcmOf(proj), used = new Set(), kitI = new Set();
  (proj.insts || []).forEach((I, ii) => { if (I && I.kind === 'paula') for (const L of I.layers || []) { const S = CS.spcNorm(L.spc); if (S.kit) kitI.add(ii); else used.add(S.smp); } });
  if (kitI.size) for (const s of proj.songs || []) for (const id in s.tracks || {}) { const c = CS.chan(id); if (!c || c.kind !== 'paula') continue; for (const n of s.tracks[id].notes || []) if (kitI.has(n.i)) { const I = proj.insts[n.i], S = CS.spcNorm(((I.layers || [])[0] || {}).spc); used.add(S.smp + n.p - CS.AMIGA_KIT_BASE); } }
  return [...used].filter(k => k >= 0 && k < lib.length).sort((a, b) => a - b);
};
CS.amigaRam = function (proj) { const lib = CS.pcmOf(proj); let n = 0; for (const k of CS.amigaUsed(proj)) { const P = CS.paulaOf(lib[k]); if (P) n += P.bytes; } return n; };
// the stereo separation (chips.Paula: true the hardware's own, 100; or 75, 50, 0 as players offer it) and the model
CS.paulaSep = C => { const v = C && C.Paula; const n = typeof v === 'string' || typeof v === 'number' ? parseInt(v, 10) : 100; return isFinite(n) ? Math.max(0, Math.min(100, n)) : 100; };

const SIDE = [0, 1, 1, 0];   // channel → its side (0 left, 1 right)
class Chan {
  constructor() { this.reset(); }
  reset() { this.P = null; this.pos = 0; this.end = 0; this.next = 0; this.per = 428; this.vol = 0; this.on = false; this.out = 0; this.pend = null; this.fade = 0; this.fv = 0; }
}
class Paula {
  constructor(L, R) {
    this.L = L; this.R = R || null; this.c = [new Chan(), new Chan(), new Chan(), new Chan()];
    this.smp = []; this.mute = 0; this.g = 1; this.dc = false; this.lv = new Float32Array(4); this.sep = 1; this.led = 0;
    this.lf = [new Float64Array(4), new Float64Array(4)]; this.ledSr = 0;
  }
  setSamples(list) { this.smp = list || []; }
  setSep(p) { this.sep = Math.max(0, Math.min(1, p / 100)); }
  // a step of a channel's level at time t, onto its sides (the separation folds some of it across)
  put(k, t, v) {
    const C = this.c[k], d = v - C.out; if (!d) return; C.out = v;
    const s = d * this.K * this.g, a = (1 + this.sep) / 2, b = 1 - a, side = SIDE[k];
    if (!this.R) { this.L.add(t, s * 0.5); return; }
    const own = side ? this.R : this.L, oth = side ? this.L : this.R;
    own.add(t, s * a); if (b) oth.add(t, s * b);
  }
  level(k, C) { return (this.mute >> k) & 1 ? 0 : C.on && C.P ? C.P.d[C.pos] * C.vol / 8192 : 0; }
  // channel k on to time t: a byte every period; at a part's end the repeat (or the latched new sample), or a stop
  runCh(k, t) {
    const C = this.c[k];
    if (C.fade > 0) {   // (the declick: a stopped channel's last level let down over 32 steps of 48 ticks, ≈ 0.4 ms)
      while (C.fade > 0 && C.next < t) { C.fade--; this.put(k, C.next, C.fv * C.fade / 32); C.next += 48; }
      if (C.fade > 0) return;
    }
    if (!C.on) { if (C.next < t) C.next = t; return; }
    while (C.next < t) {
      C.pos++;
      if (C.pos >= C.end) {
        if (C.pend) { const P = C.pend; C.pend = null; C.P = P; C.pos = P.ls >= 0 ? P.ls : 0; C.end = P.ls >= 0 ? P.le : P.len; if (P.ls < 0) { this.stop(k, C.next); return; } }
        else if (C.P.ls >= 0) { C.pos = C.P.ls; C.end = C.P.le; }
        else { this.stop(k, C.next); return; }
      }
      this.put(k, C.next, this.level(k, C)); C.next += C.per;
    }
  }
  stop(k, t) {
    const C = this.c[k]; C.on = false; this.lv[k] = 0;
    if (this.dc && C.out) { C.fv = C.out; C.fade = 32; C.next = t; return; }
    this.put(k, t, 0); C.next = t;
  }
  run(t) { for (let k = 0; k < 4; k++) this.runCh(k, t); }
  /* a register, as 0xC0000 | ch << 4 | r: r 0 the sample (its number in the library) for the next start or to take over
     at the part's end; r 2 / 3 the period low / high; r 4 the volume (0-64); r 6 start the sample from its beginning;
     r 7 stop. 0xC00F0 the LED filter (0 off, 1 on). */
  write(r, v, t) {
    this.run(t);
    if (r === 0xF0) { this.led = v ? 1 : 0; return; }
    const k = (r >> 4) & 3, C = this.c[k], q = r & 15;
    if (q === 0) { const P = this.smp[v] || null; C.sel = P; if (C.on && P && P !== C.P) C.pend = P; }
    else if (q === 2) C.per = Math.max(CS.PAULA_MINPER, (C.per & 0xFF00) | v);
    else if (q === 3) C.per = Math.max(CS.PAULA_MINPER, (v << 8) | (C.per & 0xFF));
    else if (q === 4) { C.vol = Math.min(64, v); if (C.on) this.put(k, t, this.level(k, C)); this.lv[k] = C.on ? C.vol / 64 : 0; }
    else if (q === 6) {
      const P = C.sel; if (!P) return;
      C.fade = 0; C.P = P; C.pend = null; C.pos = 0; C.end = P.len; C.on = true; C.next = t + C.per;
      this.put(k, t, this.level(k, C)); this.lv[k] = C.vol / 64;
    } else if (q === 7) { if (C.on) this.stop(k, t); }
  }
  end(len) { this.run(len); for (const C of this.c) C.next -= len; }
  /* the LED filter at the output rate, each side (a 2-pole low-pass: R 10 kΩ, 10 kΩ, C 6800 pF, 3900 pF → 3091 Hz,
     Q 0.66), switched by the song; the bilinear transform, prewarped */
  filter(T, n, side, sr) {
    if (sr !== this.ledSr) {
      this.ledSr = sr; const f = 1 / (2 * Math.PI * 1e4 * Math.sqrt(6800e-12 * 3900e-12)), Q = Math.sqrt(1e4 * 1e4 * 6800e-12 * 3900e-12) / (3900e-12 * 2e4);
      const w = Math.tan(Math.PI * Math.min(f, sr * 0.45) / sr), w2 = w * w, nrm = 1 / (1 + w / Q + w2);
      this.b0 = w2 * nrm; this.b1 = 2 * this.b0; this.b2 = this.b0; this.a1 = 2 * (w2 - 1) * nrm; this.a2 = (1 - w / Q + w2) * nrm;
    }
    const S = this.lf[side];
    if (!this.led) { S.fill(0); return; }
    let x1 = S[0], x2 = S[1], y1 = S[2], y2 = S[3]; const b0 = this.b0, b1 = this.b1, b2 = this.b2, a1 = this.a1, a2 = this.a2;
    for (let i = 0; i < n; i++) { const x = T[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; T[i] = y; }
    S[0] = x1; S[1] = x2; S[2] = y1; S[3] = y2;
  }
}
Paula.prototype.K = 0.36;   // a channel at full volume against the other machines' leads (render.js's balance)
CS.Paula = Paula;

// the machine (render.js): Paula at its clock, the library from the project, the separation from its chips
class AmigaM {
  constructor(L, R) { this.p = new Paula(L, R); this.lastPcm = null; }
  setChips(C) { this.p.setSep(CS.paulaSep(C)); }
  setPcm(list) {
    const key = JSON.stringify((list || []).map(e => [e.name, e.kit, e.sr, e.g, e.loop, e.root, e.d ? e.d.length + e.d.slice(0, 32) : 0]));
    if (key === this.lastPcm) return; this.lastPcm = key; this.p.setSamples((list || []).map(e => CS.paulaOf(e)));
  }
  set mute(m) { this.p.mute = m & 15; }
  get mute() { return this.p.mute; }
  set dc(on) { this.p.dc = on; }
  get dc() { return this.p.dc; }
  get lv() { return this.p.lv; }
  write(a, v, t) { if (a >> 16 === 0xC) this.p.write(a & 0xFF, v, t); }
  end(len) { this.p.end(len); }
  filter(T, n, side, sr) { this.p.filter(T, n, side, sr); }
}
CS.AmigaM = AmigaM;
})(typeof globalThis !== 'undefined' ? globalThis : this);
