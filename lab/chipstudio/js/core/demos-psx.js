/* BIT8YTE — the PS1's demos (12-16 こあ: "the dubstep was fine, but the systems have their limits in sound quality: let's
   put the PS1's sound in too — handy for this kind of thing"). The SPU plays 24 voices of ADPCM recordings at up to
   44.1 kHz in its reverb, so the songs draw what a producer would bounce: every bass hit a sample of its own at its note
   (the resampled bass of the genre), the vocal chops, the drums; the library's looped instruments (the supersaw, strings,
   choir, the E.Piano) take the rest, in the reverb's room.
     UNDERTOW   dubstep (half-time), G minor, 150 BPM (6 frames a 16th). The bass on two voices by turns (a tail rings
                under the next hit): growls, yoi, wobbles (1/8, 1/16, 1/8T), the talk, the neuro (a comb swept through
                a reese), the zap, the riddim, the screech — each drawn at 3 × 44.1 kHz through a moving low pass, the
                vowels' formants and the drive, high-passed above the sine sub. Strings, choir and grains in the
                studio's reverb, a pluck motif and its echo, vocal chops, a breakdown on the keys and a breath lead,
                the riddim, a double-time switch, the full drop.
     ABYSSAL    (a stack: PS1 + X68K + MD; 12-17 こあ) F minor, 150 BPM, its own form, the movement in FM (see below).
   Written with the tools of js/core/demos.js (CS.demoSong) and js/core/demos-fc.js (CS.demoPat, CS.demoTones). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const M = (v, loop, rel) => ({ v, loop: loop == null ? -1 : loop, rel: rel == null ? -1 : rel });
const Ly = o => CS.layer(o);
const Song = CS.demoSong, chordOf = CS.demoChord, pat = CS.demoPat, tones = CS.demoTones;
function eset(list) { const I = [], K = {}; for (const [key, o] of list) { K[key] = I.length; I.push(Object.assign({ color: CS.COLORS[(I.length * 5) % CS.COLORS.length] }, o)); } return { I, K }; }
// a preset of the library (presets-psx.js) as one of the song's instruments (a copy: the song's changes stay in the song)
const pre = (name, as, tweak) => {
  const p = (CS.PRESETS || []).find(x => x.fam === 'vag' && x.name === name); if (!p) throw new Error('demos-psx: no preset ' + name);
  const I = { kind: 'vag', name: as || p.name, layers: CS.clone(p.layers) }; if (tweak) tweak(I.layers); return I;
};
// an instrument of one of the song's own samples: a kit (notes from C2 play the samples from `smp` on) or a tone at its root
const own = (name, smp, kit, psx, spc) => ({ kind: 'vag', name, layers: [Ly({ spc: Object.assign({}, CS.SPC_DEF, { smp, kit: kit ? 1 : 0 }, spc || {}), psx: Object.assign({}, CS.PSX_DEF, { ar: 0, sl: 15, rr: 6 }, psx || {}), vol: M([15]) })] });
const note = (S, id, at, p, v, i, l, pan, fx) => S.add(id, at, { s: 0, l: l || 1, ps: [p], v, slur: false, port: 0, gate: 1, pan: pan == null ? null : pan, fx }, { i });
const project = (title, I, song, pcm) => ({ v: 1, av: 2, hw: 'ps1', title, author: 'BIT8YTE', copyright: '', chips: {}, insts: I, samples: [], songs: [song], pcm });
const voicing = (S, b, h, lo) => { const c = chordOf(S.chordAt(b, h)); let r = c.pc; while (r < lo) r += 12; return [r, r + c.iv[1], r + c.iv[2], r + (c.iv[3] != null && c.iv[3] < 12 ? c.iv[3] : 12)]; };
const rootOf = (S, b, h, lo) => { let r = chordOf(S.chordAt(b, h)).pc; while (r < lo) r += 12; while (r >= lo + 12) r -= 12; return r; };
const KB = CS.PSX_KIT_BASE;   // a kit's first note (C2)

/* ---------------- drawing (made the same on every load; each song's samples made once and kept) ---------------- */
const OUT = 44100, DEC = 3, GS = OUT * DEC;   // drawn at 3 × the SPU's 44.1 kHz and filtered down (no aliasing from the drive)
const rnd = seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
const hz = p => 440 * Math.pow(2, (p - 69) / 12);
const clampF = (f, sr) => Math.max(20, Math.min(f, sr * 0.45));
// a state-variable filter (topology-preserving: stable when the cutoff moves every sample); .lp .bp (peak 1) .hp
function SVF(sr) {
  const F = { a: 0, b: 0, lp: 0, bp: 0, hp: 0 };
  F.run = (x, fc, q) => {
    const g = Math.tan(Math.PI * clampF(fc, sr) / sr), k = 1 / q, a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    const v3 = x - F.b, v1 = a1 * F.a + a2 * v3, v2 = F.b + a2 * F.a + a3 * v3; F.a = 2 * v1 - F.a; F.b = 2 * v2 - F.b;
    F.lp = v2; F.bp = v1 * k; F.hp = x - k * v1 - v2; return v2;
  };
  return F;
}
const blep = (t, dt) => (t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0);
const sawAt = (ph, dt) => 2 * ph - 1 - blep(ph, dt);
const sqAt = (ph, dt) => sawAt(ph, dt) - sawAt((ph + 0.5) % 1, dt);
const ease = u => u * u * (3 - 2 * u);
const VOW = { a: [730, 1090, 2440], o: [450, 800, 2830], i: [270, 2290, 3010], e: [530, 1840, 2480], u: [325, 700, 2530] };
const VG = [1, 0.62, 0.3];
const mixV = (A, B, u) => A.map((x, k) => x + (B[k] - x) * u);
// an entry of the library from a float sound (peak to 0.97; a root for a tone)
function entry(name, y, sr, root, g) {
  let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); if (pk > 0) for (let i = 0; i < y.length; i++) y[i] = y[i] / pk * 0.97;
  return Object.assign({ name, d: CS.pcmEncode(y), sr, loop: -1, g: g == null ? 1 : g }, root != null ? { root } : {});
}
// a sound drawn at the high rate by f(t, i) and brought down to 44.1 kHz
function drawn(name, sec, f, root, g, out) { out = out || OUT; const gs = out * DEC, n = Math.round(gs * sec), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(i / gs, i); return entry(name, CS.pcmDecim(x, DEC, -1), out, root, g); }
const hp1 = k => { let y = 0, px = 0; return x => { y = k * (y + x - px); px = x; return y; }; };

// ---- drums ----
function kick(o) {   // a sine falling from f1 to f0, its click, a little drive; the tail's low end held for the sub's room
  let ph = 0; const n = rnd(o.seed || 3), H = SVF(GS);
  return drawn(o.name, o.len, t => {
    ph += (o.f0 + (o.f1 - o.f0) * Math.exp(-t / o.tp)) / GS; const e = Math.min(1, t / 0.0008) * Math.exp(-t / o.dk);
    const c = t < 0.005 ? o.click * H.run(n(), 3500, 0.7) * (1 - t / 0.005) * 3 : 0;
    return Math.tanh(o.drive * (Math.sin(2 * Math.PI * ph) * e + c)) * Math.min(1, (o.len - t) / 0.01);
  });
}
function snareLayered(o) {   // a body, its noise, a clap's bursts and a room: the half-time snare
  let ph = 0; const n = rnd(o.seed || 5), B = SVF(GS), H = SVF(GS), C = SVF(GS);
  return drawn(o.name, o.len, t => {
    ph += o.tone * (1 + 0.6 * Math.exp(-t / 0.01)) / GS;
    const body = Math.sin(2 * Math.PI * ph) * Math.exp(-t / o.tdk);
    const w = n(); H.run(w, 1800, 0.6); const nz = H.hp * Math.exp(-t / o.dk);
    const burst = [0, 0.009, 0.018].reduce((s, a) => s + (t >= a ? Math.exp(-(t - a) / 0.0035) : 0), 0) * (t < 0.026 ? 1 : 0);
    C.run(w, 1300, 1.6); const cl = C.bp * (burst + (t >= 0.018 ? 0.7 * Math.exp(-(t - 0.018) / o.cdk) : 0));
    B.run(body * 0.9 + nz * 1.1 + cl * 1.4, 9000, 0.7);
    return Math.tanh(1.5 * B.lp) * Math.min(1, (o.len - t) / 0.02);
  });
}
function clap(o) {
  const n = rnd(o.seed || 9), C = SVF(GS), H = SVF(GS);
  return drawn(o.name, o.len, t => {
    const burst = [0, 0.010, 0.021, 0.029].reduce((s, a) => s + (t >= a ? Math.exp(-(t - a) / 0.004) : 0), 0) * (t < 0.034 ? 1 : 0);
    const e = burst + (t >= 0.029 ? Math.exp(-(t - 0.029) / o.dk) : 0); const w = n(); C.run(w, o.f, 1.5); H.run(C.bp, 700, 0.7);
    return Math.tanh((o.drive || 1) * H.hp * e) * Math.min(1, (o.len - t) / 0.01);
  });
}
function hat(o) { const n = rnd(o.seed || 11), H = SVF(GS), H2 = SVF(GS); return drawn(o.name, o.len, t => { H.run(n(), o.f || 7000, 0.7); H2.run(H.hp, o.f || 7000, 0.8); return H2.hp * Math.min(1, t / 0.0005) * Math.exp(-t / o.dk); }); }
function riser(o) {   // white noise through a band pass rising over its length, louder as it goes
  const n = rnd(o.seed || 17), B = SVF((o.out || OUT) * DEC);
  return drawn(o.name, o.len, t => { const u = t / o.len; B.run(n(), 250 * Math.pow(o.top / 250, u * u), 2.4); return B.bp * (0.12 + 0.88 * u * u) * Math.min(1, (o.len - t) / 0.02); }, null, null, o.out);
}
function subDrop(o) {   // the impact: a sine falling two octaves and its rumble
  const gs = (o.out || OUT) * DEC; let ph = 0; const n = rnd(o.seed || 19), L = SVF(gs);
  return drawn(o.name, o.len, t => { ph += (o.f1 * Math.pow(o.f0 / o.f1, Math.min(1, t / o.fall))) / gs; L.run(n(), 120, 0.7); return Math.tanh(1.8 * (Math.sin(2 * Math.PI * ph) + 1.4 * L.lp * Math.exp(-t / 0.3))) * Math.min(1, t / 0.002) * Math.exp(-t / o.dk); }, null, null, o.out);
}
const reversed = e => { const x = Float32Array.from(CS.pcmFloat(e)).reverse(); return { name: 'Reverse ' + e.name.toLowerCase(), d: CS.pcmEncode(x), sr: e.sr, loop: -1, g: e.g }; };

// ---- a voice: a buzz through the vowels' formants (o.vow the vowels it goes through), a late vibrato, breath ----
function voice(name, vow, root, len, o) {
  o = o || {}; const GS = (o.out || OUT) * DEC, F = [SVF(GS), SVF(GS), SVF(GS)], Lp = SVF(GS), Br = SVF(GS), n = rnd(o.seed || 71), f0 = hz(root); let ph = 0;
  return drawn(name, len, t => {
    const vib = t > 0.16 ? 0.14 * Math.sin(2 * Math.PI * 5.6 * (t - 0.16)) * Math.min(1, (t - 0.16) / 0.12) : 0;
    const f = f0 * Math.pow(2, (vib + (o.scoop || 0) * Math.exp(-t / 0.03)) / 12), dt = f / GS;
    const src = Lp.run(sawAt(ph, dt), 4200, 0.7) + 0.08 * Br.run(n(), 2500, 0.6); ph += dt; if (ph >= 1) ph -= 1;
    const u = vow.length > 1 ? ease(Math.min(1, t / (len * (o.at || 0.55)))) : 0, V = mixV(VOW[vow[0]], VOW[vow[vow.length - 1]], u);
    let y = 0; for (let k = 0; k < 3; k++) { F[k].run(src, V[k] * (o.fs || 1), 8 + 3 * k); y += F[k].bp * VG[k]; }
    return y * Math.min(1, t / 0.006) * Math.min(1, (len - t) / 0.04);
  }, root, null, o.out);
}

/* ---- the bass: one sound at one pitch. o.p the MIDI note, o.len seconds; the sources (o.saw three saws o.det cents
   apart, o.sq a square, o.fm a 2-op FM of ratio o.fmR, index o.idx [lo, hi]); o.lfo(t) → 0..1 the movement; o.cut [lo,
   hi] the low pass's travel, o.q; o.vow [from, to] the vowels it moves between, o.fmix their share; o.comb [lo, hi] ms
   and o.cfb (the neuro's swept comb); o.drive; o.hp the high pass above the sub; o.bend(t) semitones ---- */
function bassSound(name, o) {
  const BO = o.out || OUT, GS = BO * DEC, n = Math.round(GS * o.len), x = new Float32Array(n), f0 = hz(o.p), det = o.det || 0, ph = [0, 0.37, 0.71], R = [-det, 0, det].map(c => Math.pow(2, c / 1200));
  let pq = 0, pc = 0, pm = 0; const L1 = SVF(GS), L2 = SVF(GS), FF = [SVF(GS), SVF(GS), SVF(GS)], H = SVF(GS), H2 = SVF(GS), T = SVF(GS);
  const CB = o.comb ? new Float32Array(Math.ceil(GS * 0.02) + 4) : null; let cw = 0, q3 = 0, q2 = 0, qc = 0, qd = 0.25, fb0 = 0, fb1 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / GS, u = Math.max(0, Math.min(1, o.lfo(t))), f = f0 * Math.pow(2, (o.bend ? o.bend(t) : 0) / 12);
    let s = 0;
    if (o.saw) { let a = 0; for (let k = 0; k < 3; k++) { const dt = f * R[k] / GS; a += sawAt(ph[k], dt); ph[k] += dt; if (ph[k] >= 1) ph[k] -= 1; } s += o.saw * a / 3; }
    if (o.sq) { const dt = f * (o.sqR || 1) / GS; s += o.sq * sqAt(pq, dt) * 0.5; pq += dt; if (pq >= 1) pq -= 1; }
    if (o.fm) { const idx = o.idx[0] + (o.idx[1] - o.idx[0]) * (o.fmU ? o.fmU(t) : u); pm += f * (o.fmR || 1) / GS; pc += f / GS; if (pm >= 1) pm -= 1; if (pc >= 1) pc -= 1; s += o.fm * Math.sin(2 * Math.PI * pc + idx * Math.sin(2 * Math.PI * pm)); }
    if (o.op3) {   // three operators in a stack (feedback on the top one), as an FM chip's growl: m2 → m1 → the carrier(s)
      const Q = o.op3, i1 = Q.i[0] + (Q.i[1] - Q.i[0]) * (o.idxU ? o.idxU(t) : u);
      q3 += f * Q.r[1] / GS; q2 += f * Q.r[0] / GS; qc += f / GS; qd += f * Math.pow(2, (Q.det || 0) / 1200) / GS;
      if (q3 >= 1) q3 -= 1; if (q2 >= 1) q2 -= 1; if (qc >= 1) qc -= 1; if (qd >= 1) qd -= 1;
      const m2 = Math.sin(2 * Math.PI * q3 + Q.fb * (fb0 + fb1) / 2); fb1 = fb0; fb0 = m2;
      const m1 = Math.sin(2 * Math.PI * q2 + Q.i2 * m2);
      let c = Math.sin(2 * Math.PI * qc + i1 * m1); if (Q.det) c = 0.6 * (c + Math.sin(2 * Math.PI * qd + i1 * m1));
      s += (Q.g || 1) * c;
    }
    if (CB) {   // the comb: the sound and itself a few ms later, the delay swept by the movement (a flanger's metal kept low)
      const d = (o.comb[0] + (o.comb[1] - o.comb[0]) * (o.combU ? o.combU(t) : u)) * GS / 1000, r = cw - d, j = Math.floor(r), fr = r - j, L = CB.length;
      const a = CB[((j % L) + L) % L], b = CB[(((j + 1) % L) + L) % L], dl = a + (b - a) * fr, y = s + o.cfb * dl; CB[cw % L] = y; cw++; s = 0.6 * (s + dl);
    }
    const fc = o.cut[0] * Math.pow(o.cut[1] / o.cut[0], o.cutU ? o.cutU(t) : u);
    L1.run(s, fc, o.q || 0.8); const lp = L2.run(L1.lp, fc, 0.6);
    let fo = 0; if (o.fmix) { const vu = o.vowU ? o.vowU(t) : u, V = mixV(VOW[o.vow[0]], VOW[o.vow[1]], vu); for (let k = 0; k < 3; k++) { FF[k].run(s, V[k], 6 + 2 * k); fo += FF[k].bp * VG[k]; } }
    let y = (1 - (o.fmix || 0)) * lp + (o.fmix || 0) * fo * 2.4;
    y = Math.tanh((o.drive || 2) * y);
    T.run(y, 11000, 0.7);   // (the drive's fizz above 11 kHz tamed)
    H.run(T.lp, o.hp || 95, 0.7); H2.run(H.hp, o.hp || 95, 0.7);
    x[i] = H2.hp * Math.min(1, t / 0.0015) * Math.min(1, (o.len - t) / 0.006);
  }
  return entry(name, CS.pcmDecim(x, DEC, -1), BO);
}
const cosU = r => t => 0.5 - 0.5 * Math.cos(2 * Math.PI * r * t);   // from closed, a full opening each 1/r s
// the sounds (at 150 BPM an 8th is 0.2 s)
const BASS = {
  W8: { name: 'Wobble 1/8', saw: 1, sq: 0.7, det: 9, cut: [100, 2800], q: 1.7, fmix: 0.32, vow: ['u', 'a'], drive: 2.7, rate: 5 },
  W16: { name: 'Wobble 1/16', saw: 1, sq: 0.7, det: 9, cut: [120, 2400], q: 1.6, fmix: 0.3, vow: ['u', 'a'], drive: 2.7, rate: 10 },
  WT: { name: 'Wobble 1/8T', saw: 1, sq: 0.8, det: 7, cut: [110, 2600], q: 1.9, fmix: 0.26, vow: ['o', 'a'], drive: 2.9, rate: 7.5 },
  Y: { name: 'Yoi', saw: 1, sq: 0.4, det: 14, cut: [900, 4600], q: 0.8, fmix: 0.86, vow: ['o', 'i'], drive: 2.9, lfo: t => ease(Math.min(1, Math.max(0, (t - 0.02) / 0.11))), bend: t => -0.7 * Math.exp(-t / 0.03) },
  G: { name: 'Growl', fm: 1, saw: 0.35, det: 6, fmR: 1, idx: [0.6, 5], fmU: cosU(10), cut: [500, 3600], cutU: cosU(5), q: 1.2, fmix: 0.55, vow: ['a', 'o'], vowU: cosU(5), drive: 3.5, lfo: () => 0 },
  T: { name: 'Talk', saw: 1, sq: 0.5, det: 10, cut: [300, 2800], q: 1, fmix: 0.8, vow: ['u', 'a'], drive: 2.9 },
  N: { name: 'Neuro', saw: 1, sq: 0.3, det: 16, comb: [1.2, 6.5], cfb: 0.72, combU: cosU(2.5), cut: [600, 4200], cutU: cosU(5), q: 1.1, fmix: 0.25, vow: ['o', 'e'], vowU: cosU(2.5), drive: 3.2, lfo: () => 0 },
  Z: { name: 'Zap', fm: 0.8, saw: 0.7, det: 8, fmR: 2, idx: [4, 0.8], cut: [4800, 700], q: 1.6, fmix: 0.4, vow: ['i', 'o'], drive: 3.4, lfo: t => Math.min(1, t / 0.09), bend: t => 12 * Math.exp(-t / 0.025) },
  R: { name: 'Riddim', sq: 1.2, saw: 0.3, det: 4, cut: [150, 2000], q: 3.2, fmix: 0.3, vow: ['e', 'a'], drive: 4.2, rate: 7.5 },
  P: { name: 'Dive', fm: 1, saw: 0.5, det: 8, fmR: 1, idx: [4.5, 1], cut: [3800, 600], q: 1.4, fmix: 0.5, vow: ['a', 'u'], drive: 3.6, lfo: null, bend: null },
  H: { name: 'Horn', saw: 1, fm: 0.5, fmR: 2, idx: [0.5, 2.5], det: 11, cut: [400, 3400], q: 1.3, fmix: 0.6, vow: ['o', 'a'], drive: 3, lfo: null },
  V: { name: 'Yah', saw: 1, sq: 0.6, det: 12, cut: [500, 4200], q: 1.1, fmix: 0.82, vow: ['i', 'a'], drive: 3, lfo: null },
  K: { name: 'Chainsaw', sq: 1, saw: 0.6, det: 22, comb: [0.8, 3.2], cfb: 0.8, combU: cosU(16), cut: [900, 5200], cutU: cosU(16), q: 1.6, fmix: 0.3, vow: ['e', 'a'], vowU: cosU(8), drive: 5, lfo: () => 0 },
  // (Abyssal's: the movement in an FM index, not a filter on a plain wave — 12-17 こあ: "no simple waves wobbling, FM hard")
  M8: { name: 'FM wobble 1/8', op3: { r: [1, 2], i: [0.3, 6.5], i2: 1.6, fb: 1.3 }, saw: 0.2, det: 8, cut: [900, 9000], q: 0.9, fmix: 0.35, vow: ['u', 'a'], drive: 3.2, rate: 5 },
  M16: { name: 'FM wobble 1/16', op3: { r: [1, 2], i: [0.4, 6], i2: 1.6, fb: 1.3 }, saw: 0.2, det: 8, cut: [900, 9000], q: 0.9, fmix: 0.35, vow: ['u', 'a'], drive: 3.2, rate: 10 },
  MT: { name: 'FM wobble 1/8T', op3: { r: [1, 1], i: [0.4, 6], i2: 2.2, fb: 1.6 }, saw: 0.2, det: 7, cut: [900, 9000], q: 0.9, fmix: 0.3, vow: ['o', 'a'], drive: 3.4, rate: 7.5 },
  O: { name: 'FM neuro', op3: { r: [1, 1], i: [1, 5], i2: 2.5, fb: 1.6, det: 9 }, comb: [1.2, 6], cfb: 0.7, combU: cosU(2.5), cut: [900, 7000], cutU: cosU(5), q: 1, fmix: 0.3, vow: ['o', 'e'], vowU: cosU(2.5), drive: 3.4, lfo: () => 0, idxU: cosU(5) },
  X: { name: 'FM riddim', op3: { r: [1, 1], i: [2, 6.5], i2: 3, fb: 2.2 }, cut: [400, 4200], q: 2.2, fmix: 0.3, vow: ['e', 'a'], drive: 4.5, rate: 7.5 },
  Q: { name: 'FM chainsaw', op3: { r: [1, 3], i: [1, 6], i2: 2, fb: 2 }, comb: [0.8, 3], cfb: 0.75, combU: cosU(16), cut: [1200, 8000], cutU: cosU(16), q: 1.4, fmix: 0.25, vow: ['e', 'a'], vowU: cosU(8), drive: 5, lfo: () => 0, idxU: cosU(16) },
  S: { name: 'Screech', saw: 1, fm: 0.6, fmR: 2, idx: [1, 3.5], det: 18, cut: [1400, 5600], q: 3.5, fmix: 0.5, vow: ['e', 'i'], drive: 4, rate: 12, hp: 400, up: 24, bend: t => 0.6 * Math.min(1, t / 0.05) },
};
const bassOpts = (k, p, len) => {
  const B = Object.assign({}, BASS[k], { p: p + (BASS[k].up || 0), len, out: 32000 });   // (32 kHz: the drive's fizz is cut at 11 kHz)
  if (B.rate) B.lfo = cosU(B.rate);
  if (k === 'T') B.lfo = t => Math.sin(Math.PI * Math.min(1, t / len));
  if (k === 'P') { B.lfo = t => Math.min(1, t / len); B.bend = t => -12 * Math.pow(Math.min(1, t / len), 1.6); }   // a dive: an octave down over the hit
  if (k === 'H') B.lfo = t => ease(Math.min(1, t / Math.max(0.08, len * 0.7)));   // the horn opens over the hit
  if (k === 'V') B.lfo = t => (t < 0.06 ? t / 0.06 : Math.max(0, 1 - (t - 0.06) / Math.max(0.05, len - 0.06)) * 0.6 + 0.4);   // "yah": up fast, half back
  return B;
};
const KEEP = {};   // each song's drawn samples (made once a load)

/* =====================================================================================================================
   1. UNDERTOW — dubstep (half-time), G minor, 150 BPM (6 frames a 16th).
   R1 / R2 the bass by turns · R3 the sub · R4 kick · R5 snare · R6 hats · R7 the off hats, rim · R8 crash · R9 the sub
   drop · R10 risers, sweeps · R11 the roll · R12 strings · R13 choir · R14 a third string voice, the breakdown's
   low saw · R15 the pluck motif · R16 its echo · R17 vocal chops · R18 their echo · R19 the breakdown's lead · R20 its echo
   on the mallet · R21 lasers, the screech's top · R22 the siren · R23 the keys · R24 grains. In the studio's reverb.
   ===================================================================================================================== */
const G1 = 31, Bb1 = 34, C2 = 36, D2 = 38, Eb2 = 39, F2 = 41, G2 = 43, A2 = 45, Bb2 = 46, C3 = 48, D3 = 50;
// the drops' bass, a bar a row: [16th, length, note, sound]
const D1 = [
  [[0, 3, G2, 'W8'], [3, 1, G2, 'G'], [4, 2, Bb2, 'Y'], [6, 2, G2, 'G'], [8, 3, G2, 'T'], [11, 1, G2, 'G'], [12, 4, D2, 'WT']],
  [[0, 2, G2, 'Z'], [2, 2, G2, 'G'], [4, 4, G2, 'N'], [8, 3, G2, 'W16'], [11, 1, Bb2, 'G'], [12, 2, C3, 'Y'], [14, 2, G2, 'G']],
  [[0, 6, Eb2, 'W8'], [6, 2, G2, 'Y'], [8, 4, Eb2, 'N'], [12, 2, F2, 'G'], [14, 2, G2, 'G']],
  [[0, 4, F2, 'WT'], [4, 2, F2, 'Y'], [6, 2, A2, 'G'], [8, 4, F2, 'T'], [12, 4, F2, 'S']],
];
const D1F = [[0, 4, F2, 'WT'], [4, 2, F2, 'Y'], [6, 2, A2, 'G'], [8, 2, C3, 'Y'], [10, 2, F2, 'Z'], [12, 1, F2, 'G'], [13, 1, G2, 'G'], [14, 1, A2, 'G'], [15, 1, Bb2, 'G']];
// the second half of the first drop: the 16th wobble and the neuro take the long ones
const D1B = [
  [[0, 3, G2, 'W16'], [3, 1, G2, 'G'], [4, 2, Bb2, 'Y'], [6, 2, G2, 'Z'], [8, 4, G2, 'N'], [12, 2, D3, 'Y'], [14, 2, G2, 'G']],
  [[0, 4, G2, 'N'], [4, 1, G2, 'G'], [5, 1, G2, 'G'], [6, 2, D2, 'Y'], [8, 3, G2, 'W16'], [11, 1, Bb2, 'G'], [12, 4, G2, 'S']],
  [[0, 4, Eb2, 'W16'], [4, 2, Eb2, 'Z'], [6, 2, G2, 'Y'], [8, 6, Eb2, 'W8'], [14, 2, F2, 'G']],
  [[0, 4, F2, 'N'], [4, 2, A2, 'Y'], [6, 2, F2, 'G'], [8, 4, F2, 'WT'], [12, 4, F2, 'T']],
];
// riddim: the square in triplets, short and repeated
const RID = [
  [[0, 2, G2, 'R'], [2, 1, G2, 'R'], [3, 1, G2, 'R'], [4, 2, Bb2, 'Y'], [6, 2, G2, 'R'], [8, 2, G2, 'R'], [10, 1, G2, 'R'], [11, 1, G2, 'R'], [12, 4, D2, 'T']],
  [[0, 2, G2, 'R'], [2, 1, G2, 'R'], [3, 1, G2, 'R'], [4, 2, D2, 'Y'], [6, 2, G2, 'R'], [8, 3, G2, 'R'], [11, 1, F2, 'G'], [12, 4, G2, 'Z']],
  [[0, 2, Eb2, 'R'], [2, 1, Eb2, 'R'], [3, 1, Eb2, 'R'], [4, 2, G2, 'Y'], [6, 2, Eb2, 'R'], [8, 2, Eb2, 'R'], [10, 1, Eb2, 'R'], [11, 1, Eb2, 'R'], [12, 4, Eb2, 'T']],
  [[0, 2, F2, 'R'], [2, 1, F2, 'R'], [3, 1, F2, 'R'], [4, 2, A2, 'Y'], [6, 2, F2, 'R'], [8, 2, C3, 'Y'], [10, 2, F2, 'R'], [12, 1, F2, 'G'], [13, 1, G2, 'G'], [14, 1, A2, 'G'], [15, 1, Bb2, 'G']],
];
// the switch: double time, the neuro rolling in 16ths over a two-step
const DBL = [
  [[0, 2, G2, 'N'], [2, 1, G2, 'G'], [3, 1, Bb2, 'G'], [4, 2, G2, 'Y'], [6, 2, G2, 'W16'], [8, 1, G2, 'G'], [9, 1, G2, 'G'], [10, 2, F2, 'N'], [12, 2, G2, 'Y'], [14, 2, D2, 'G']],
  [[0, 2, G2, 'N'], [2, 1, G2, 'G'], [3, 1, Bb2, 'G'], [4, 2, G2, 'Y'], [6, 2, G2, 'W16'], [8, 1, G2, 'G'], [9, 1, G2, 'G'], [10, 2, Bb2, 'Y'], [12, 4, G2, 'S']],
  [[0, 2, Eb2, 'N'], [2, 1, Eb2, 'G'], [3, 1, G2, 'G'], [4, 2, Eb2, 'Y'], [6, 2, Eb2, 'W16'], [8, 1, Eb2, 'G'], [9, 1, Eb2, 'G'], [10, 2, F2, 'N'], [12, 2, G2, 'Y'], [14, 2, Eb2, 'G']],
  [[0, 2, F2, 'N'], [2, 1, F2, 'G'], [3, 1, A2, 'G'], [4, 2, F2, 'Y'], [6, 2, C3, 'Y'], [8, 1, F2, 'G'], [9, 1, F2, 'G'], [10, 1, G2, 'G'], [11, 1, A2, 'G'], [12, 4, F2, 'Z']],
];
const U_BARS = 64, uSec = b => (b < 8 ? 0 : b < 16 ? 1 : b < 32 ? 2 : b < 40 ? 3 : b < 44 ? 4 : b < 60 ? 5 : 6);
const uDrop = b => uSec(b) === 2 || uSec(b) === 5;
const uRow = b => {
  const k = b % 4, last = b % 8 === 7;
  if (uSec(b) === 2) return last ? D1F : b < 24 ? D1[k] : D1B[k];
  if (b < 48) return RID[k];
  if (b < 52) return DBL[k];
  return last ? D1F : (b < 56 ? D1 : D1B)[k];
};
const U_PICK = { [15 * 16 + 12]: [G2, 'Y', 4], [43 * 16 + 12]: [G2, 'Y', 4] };   // the pickups into the drops
function undertowSamples() {
  if (KEEP.undertow) return KEEP.undertow;
  const pcm = [], at = {}, put = (key, e) => { at[key] = pcm.length; pcm.push(e); };
  // the drums of this song
  put('KICK', kick({ name: 'Dub kick', len: 0.5, f0: 44, f1: 240, tp: 0.022, dk: 0.2, click: 0.7, drive: 2.2, seed: 7 }));
  put('SNARE', snareLayered({ name: 'Halftime snare', len: 0.55, tone: 185, tdk: 0.06, dk: 0.16, cdk: 0.13, seed: 29 }));
  put('HAT', hat({ name: 'Hat', len: 0.06, dk: 0.011, seed: 31 }));
  put('OHAT', hat({ name: 'Open hat', len: 0.32, dk: 0.08, f: 6000, seed: 37 })); pcm[at.OHAT].g = 0.85;
  put('RIM', clap({ name: 'Snap', len: 0.14, f: 2200, dk: 0.03, seed: 61, drive: 2 })); pcm[at.RIM].g = 0.7;
  put('ROLL', snareLayered({ name: 'Roll snare', len: 0.16, tone: 230, tdk: 0.02, dk: 0.05, cdk: 0.03, seed: 43 })); pcm[at.ROLL].g = 0.8;
  put('DROP', subDrop({ name: 'Sub drop', len: 1.8, f1: 98, f0: 31, fall: 1.2, dk: 0.75, out: 11025 }));
  put('RISE', riser({ name: 'Noise riser', len: 2 * 16 * 0.1, top: 9000, seed: 59, out: 22050 })); pcm[at.RISE].g = 0.7;
  // the vocal chops: an "ah", an "oh-ee" (at F4)
  put('VOXA', voice('Vox ah', ['a'], 65, 0.5, { seed: 73 })); put('VOXO', voice('Vox oh-ee', ['o', 'i'], 65, 0.45, { seed: 79, scoop: -1 }));
  // the bass: one sample a sound and a note, as long as its longest hit (a hit stops where its note ends)
  const need = {};
  for (let b = 16; b < 60; b++) if (uDrop(b)) for (const [, l, p, w] of uRow(b)) { const key = w + ':' + p; need[key] = Math.max(need[key] || 0, l); }
  for (const t in U_PICK) { const [p, w, l] = U_PICK[t], key = w + ':' + p; need[key] = Math.max(need[key] || 0, l); }
  const keys = Object.keys(need).sort(); at.BASS0 = pcm.length;
  for (const key of keys) { const [w, p] = key.split(':'); at['B:' + key] = pcm.length; const e = bassSound(BASS[w].name + ' ' + CS.noteName(+p), bassOpts(w, +p, need[key] * 0.1 + 0.03)); if (w === 'S') e.g = 0.7; pcm.push(e); }
  return (KEEP.undertow = { pcm, at });
}
function undertow() {
  const X = undertowSamples(), base = CS.psxKit(), B0 = base.length, pcm = base.concat(X.pcm.map(e => Object.assign({}, e))), at = k => B0 + X.at[k];
  const D = at('KICK');   // the song's drum kit: its own drums from C2 (a note = the sample's number from the kick)
  const dn = k => KB + at(k) - D, bn = (w, p) => KB + at('B:' + w + ':' + p) - at('BASS0');
  const { I, K } = eset([
    ['KIT', own('Drum kit', D, true, { rr: 10 }, { echo: 0 })],
    ['KITR', own('Drum kit (room)', D, true, { rr: 12 }, { echo: 1 })],
    ['BASS', own('Bass (resampled)', at('BASS0'), true, { rr: 5 }, { echo: 0 })],
    ['SUB', pre('Dub sub', 'Sub')],
    ['STR', pre('Strings')], ['CHOIR', pre('Choir')], ['PAD', pre('Strings', 'Pad', L => { L[0].psx.ar = 54; L[0].psx.rr = 12; })], ['REESE', pre('Synth bass', 'Low saw', L => { L[0].psx.sl = 12; L[0].psx.sr = 70; })],
    ['PLUCK', pre('Pluck')], ['PLUCKE', pre('Pluck', 'Pluck echo', L => { L[0].psx.dr = 11; L[0].psx.sr = 50; })],
    ['VOX', own('Vox ah', at('VOXA'), false, { ar: 0, dr: 12, sl: 9, sr: 60, rr: 10 })], ['VOX2', own('Vox oh-ee', at('VOXO'), false, { ar: 0, dr: 12, sl: 9, sr: 60, rr: 10 })],
    ['LEAD', pre('Breath lead', 'Lead')], ['MALLET', pre('Felt mallet', 'Mallet')], ['EP', pre('E.Piano', 'Keys')], ['GRAIN', pre('Soft grain', 'Grains')],
    ['LASER', pre('Laser')], ['SCREECH', pre('Screech lead', 'Screech')], ['SIREN', pre('Siren')], ['SWEEP', pre('Noise sweep', 'Sweep')],
    ['CRASH', pre('Crash')],
  ]);
  const S = Song({ name: 'undertow', title: 'Undertow', t16: 6 });
  const INTRO = 'Gm | Eb | Bb | F', DROP = 'Gm | Gm | Eb | F', BRK = 'Ebmaj7 | F | Dm7 | Gm';
  S.chords([INTRO, INTRO, INTRO, INTRO, DROP, DROP, DROP, DROP, BRK, BRK, DROP, DROP, DROP, DROP, DROP, INTRO].join(' | '));
  // ================= the bass =================
  let turn = 0;
  const hit = (b, k, l, p, w) => { note(S, turn ? 'R2' : 'R1', b * 16 + k, bn(w, p), w === 'S' ? 112 : 124, K.BASS, l); turn ^= 1; if (w === 'S') note(S, 'R21', b * 16 + k, p + 36, 92, K.SCREECH, l, (b % 4 === 1) ? -50 : 50); };
  for (let b = 16; b < 60; b++) if (uDrop(b)) for (const [k, l, p, w] of uRow(b)) hit(b, k, l, p, w);
  for (const t in U_PICK) { const [p, w, l] = U_PICK[t]; note(S, 'R1', +t, bn(w, p), 124, K.BASS, l); }
  // the sub (R3): the bar's root under the bass, again after the snare; in the switch on the kicks
  for (let b = 16; b < 60; b++) {
    if (!uDrop(b)) continue; const r = rootOf(S, b, false, 31);
    if (b >= 48 && b < 52) { note(S, 'R3', b * 16, r, 118, K.SUB, 6); note(S, 'R3', b * 16 + 10, r, 112, K.SUB, 6); continue; }
    note(S, 'R3', b * 16, r, 122, K.SUB, 8); note(S, 'R3', b * 16 + 10, r, 112, K.SUB, 6);
  }
  // ================= the intro: strings and choir, the pluck motif and its echo, grains, chops =================
  for (let b = 0; b < 16; b++) {
    const vc = voicing(S, b, false, 55); note(S, 'R12', b * 16, vc[0], b < 8 ? 92 : 100, K.STR, 16, -45); note(S, 'R13', b * 16, vc[2] + 12, b < 4 ? 74 : 86, K.CHOIR, 16, 45);
    if (b >= 4 && b < 8) note(S, 'R14', b * 16, vc[1], 80, K.PAD, 16, 0);
  }
  const motif = (a, b, v) => pat(S, 'R15', a, b, { tones: (bb, h) => tones(S.chordAt(bb, h), 67, 4), ord: [0, 2, 1, 3, 2, 1, 3, 0], oct: [0, 0, 12, 0, 0, 0], mask: 'x.xx.x.xx.x.x.x.', vel: [v, v - 12, v - 6], i: K.PLUCK, l: [1] });
  motif(2, 16, 104); motif(32, 40, 92); motif(60, 64, 98);
  S.echo('R15', 'R16', 0, 64, 3, { vs: 0.7, i: K.PLUCKE, pan: 70, spill: 3 }); for (const e of S.raw.R15) e.pan = -50;
  // grains (R24): the chord's tones high, sparse, in the reverb (intro, breakdown, outro)
  const grains = (a, b, v) => pat(S, 'R24', a, b, { tones: (bb, h) => tones(S.chordAt(bb, h), 79, 5), ord: [4, 1, 3, 0, 2], mask: 'x.....x...x.....', vel: [v, v - 14, v - 8], i: K.GRAIN, l: [3] });
  grains(0, 8, 92); grains(32, 40, 84); grains(60, 64, 90);
  // vocal chops (R17) and their answer a dotted 8th later (R18)
  const chop = (b, grid, i, base) => { const g = grid.replace(/\s+/g, ''); for (let k = 0; k < 16; k++) if ('xhH'.includes(g[k])) note(S, 'R17', b * 16 + k, base + (g[k] === 'h' ? 7 : g[k] === 'H' ? 12 : 0), g[k] === 'x' ? 100 : 112, i, g[k + 1] === '-' ? 3 : 1, -30); };
  for (const b of [5, 7, 13]) chop(b, '..........x.x.h.', K.VOX, rootOf(S, b, false, 62));
  chop(15, 'x.x.xxhhHHHH....', K.VOX2, 67);
  for (const b of [35, 39]) chop(b, 'x-..h-..H-......', K.VOX, rootOf(S, b, false, 62));
  for (const b of [23, 31, 51, 59]) chop(b, '............x.hH', K.VOX2, rootOf(S, b, false, 62));
  for (const b of [27, 55]) chop(b, 'x.x...h.........', K.VOX, rootOf(S, b, false, 62));
  S.echo('R17', 'R18', 0, 64, 3, { vs: 0.6, pan: 70, spill: 3 });
  // ================= the drops' tops: the choir at the phrases' heads, lasers, the siren, the chords' stab =================
  for (let b = 16; b < 60; b++) {
    if (!uDrop(b)) continue;
    if (b % 4 === 0) { const vc = voicing(S, b, false, 62); note(S, 'R13', b * 16, vc[2] + 12, 80, K.CHOIR, 24, 40); note(S, 'R12', b * 16, vc[0], 84, K.STR, 24, -40); note(S, 'R14', b * 16, vc[1], 76, K.PAD, 24); }
    if (b % 4 === 3) note(S, 'R21', b * 16 + 8, 86, 104, K.LASER, 2, 60);
    if (b % 2 === 1 && b % 4 !== 3) note(S, 'R21', b * 16 + 14, 91, 96, K.LASER, 2, -60);
    if (uSec(b) === 5 && b % 8 === 7) note(S, 'R22', b * 16, 79, 96, K.SIREN, 12, 40);
  }
  // ================= the breakdown: the lead (R19) and its echo on the mallet (R20), the keys, the reese, strings =================
  const BT = ['g5/6 bb5/2 d6/4 c6/2 bb5/2', 'a5/6 c6/2 f6/4 eb6/2 c6/2', 'd6/6 c6/2 a5/4 f5/2 a5/2', 'bb5/8 g5/4 d5/2 f5/2',
    'g5/6 bb5/2 d6/4 c6/2 bb5/2', 'a5/6 c6/2 f6/4 g6/2 a6/2', 'a6/6 g6/2 f6/4 d6/2 c6/2', 'd6/8 . /2 g5/2 a5/2 bb5/2'];
  S.bars('R19', 32, BT, { i: K.LEAD, v: 104, acc: 116, tr: -12, pan: -20 });
  S.echo('R19', 'R20', 32, 40, 3, { vs: 0.66, i: K.MALLET, tr: 12, pan: 60, spill: 3 });
  for (let b = 32; b < 40; b++) {
    const vc = voicing(S, b, false, 55);
    [[0, vc[0]], [3, vc[1]], [6, vc[2]], [10, vc[3]], [12, vc[2] + 12]].forEach(([k, p]) => note(S, 'R23', b * 16 + k, p, k ? 86 : 98, K.EP, k === 12 ? 4 : 3, 20));
    note(S, 'R12', b * 16, voicing(S, b, false, 60)[2], 86, K.STR, 16, -40); note(S, 'R14', b * 16, rootOf(S, b, false, 43), 72, K.REESE, 16);
    note(S, 'R3', b * 16, rootOf(S, b, false, 31), 82, K.SUB, 16);
    if (b >= 36) note(S, 'R13', b * 16, vc[2] + 12, 76, K.CHOIR, 16, 40);
  }
  // the intro's keys, softly, from bar 8 (the build)
  for (let b = 8; b < 14; b++) { const vc = voicing(S, b, false, 55); [[0, vc[0]], [6, vc[2]], [10, vc[1] + 12]].forEach(([k, p]) => note(S, 'R23', b * 16 + k, p, 80, K.EP, 4, 20)); }
  // ================= the builds: the riser (R10), the sweep (R22), the roll (R11) =================
  for (const [a, n] of [[8, 8], [40, 4]]) {
    const end = a + n;
    note(S, 'R10', (end - 2) * 16, dn('RISE'), 116, K.KIT, 32);
    note(S, 'R22', (end - 2) * 16, 60, 100, K.SWEEP, 32);
    for (let b = end - 4; b < end; b++) {
      const kind = b - (end - 4);
      if (kind < 3) S.drums('R11', b, ['S...S...S...S...', 'S.S.S.S.S.S.S.S.', 'SSSSSSSSSSSSSSSS'][kind], { S: [K.KITR, dn('ROLL'), 92 + kind * 9] });
      else for (let k = 0; k < 12; k += 0.5) note(S, 'R11', b * 16 + k, dn('ROLL'), 96 + k * 2.5, K.KITR, 0.5);
    }
  }
  // ================= the drums =================
  const A = { K: [K.KIT, dn('KICK'), 124], k: [K.KIT, dn('KICK'), 104], S: [K.KITR, dn('SNARE'), 124], s: [K.KITR, dn('SNARE'), 92], h: [K.KIT, dn('HAT'), 80], H: [K.KIT, dn('HAT'), 108], o: [K.KITR, dn('OHAT'), 100], r: [K.KITR, dn('RIM'), 100] };
  for (let b = 0; b < U_BARS; b++) {
    const s = uSec(b), f = b % 8 === 7;
    if (s === 0) { if (b >= 4) S.drums('R6', b, '..h...h...h...h.', A); if (b >= 6) S.drums('R7', b, '......r.......r.', A); continue; }
    if (s === 1 || s === 4) {
      const into = b - (s === 1 ? 8 : 40);
      if ((s === 1 && into < 6) || (s === 4 && into < 2)) { S.drums('R4', b, 'K.........K.....', A); S.drums('R5', b, '........S.......', A); S.drums('R6', b, 'h.h.H.h.h.h.H.hh', A); S.drums('R7', b, '......r.......r.', A); }
      continue;
    }
    if (s === 3) { S.drums('R6', b, '..h...h...h...h.', A); if (b >= 36) { S.drums('R4', b, 'K...............', A); S.drums('R5', b, '........s.......', A); } continue; }
    if (s === 6) { if (b < 62) S.drums('R6', b, '..h...h...h...h.', A); continue; }
    if (b >= 48 && b < 52) { S.drums('R4', b, 'K.........K.....', A); S.drums('R5', b, '....S.......S..s', A); S.drums('R6', b, 'hhHhhhHhhhHhhhHh', A); continue; }
    S.drums('R4', b, f ? 'K.........K.K.K.' : b % 2 ? 'K.........K..K..' : 'K.........K.....', A);
    S.drums('R5', b, f ? '........S.....SS' : '........S.......', A);
    S.drums('R6', b, b >= 52 ? 'hhHhhhHhhhHhhhHh' : 'h.H.h.Hhh.H.h.Hh', A);
    S.drums('R7', b, '......o.......o.', A);
  }
  for (const b of [16, 24, 44, 48, 52, 56]) note(S, 'R8', b * 16, 47, 116, K.CRASH, 16);
  note(S, 'R8', 32 * 16, 47, 100, K.CRASH, 16); note(S, 'R8', 60 * 16, 47, 108, K.CRASH, 16);
  for (const b of [16, 44]) note(S, 'R9', b * 16, dn('DROP'), 124, K.KIT, 16);
  note(S, 'R9', 52 * 16, dn('DROP'), 110, K.KIT, 16);
  note(S, 'R10', 32 * 16 - 16, 60, 100, K.SWEEP, 16); note(S, 'R10', 60 * 16 - 16, 60, 96, K.SWEEP, 16);
  // the outro: the strings and choir once more, the grains
  for (let b = 60; b < 64; b++) { const vc = voicing(S, b, false, 55); note(S, 'R12', b * 16, vc[0], 92 - (b - 60) * 4, K.STR, 16, -45); note(S, 'R13', b * 16, vc[2] + 12, 84 - (b - 60) * 4, K.CHOIR, 16, 45); }
  // the build's breath: the last 16th before each drop silent (the pickup's yoi speaks there)
  for (const id in S.raw) S.raw[id] = S.raw[id].filter(e => !((e.s >= 16 * 16 - 2 && e.s < 16 * 16) || (e.s >= 44 * 16 - 2 && e.s < 44 * 16)) || id === 'R1');
  const song = S.done(U_BARS, 16, [[0, 'Intro', 4], [8, 'Build', 6], [16, 'Drop', 1], [32, 'Breakdown', 3], [40, 'Build 2', 6], [44, 'Riddim', 1], [48, 'Switch', 1], [52, 'Drop 2', 1], [60, 'Outro', 4]], {});
  // the faders: the resampled bass over the sub (its body, not a second sub), the kick under the snare, the lead in the keys
  const mix = { R3: 56, R4: 78, R12: 88, R13: 88, R14: 88, R19: 78, R23: 90 }; for (const id in mix) song.tracks[id].mix = mix[id];
  song.psxRev = { on: 1, type: 'studioL', vl: 50, vr: 54 };
  const P = Object.assign(project('Undertow', I, song, pcm), { master: 105 });
  for (const I2 of P.insts) if (I2.layers.some(l => l.spc && l.spc.smpKit)) I2.layers = CS.spcLayers(P, I2.layers, false, 'vag');
  return P;
}

/* =====================================================================================================================
   2. ABYSSAL — a stack: PS1 + X68K (the OPM) + MD (the YM2612): fourteen FM voices beside the SPU. Dubstep, F minor,
   150 BPM (6 frames a 16th). Shaped unlike the other dubstep demos (12-17 こあ: "the recent songs sound alike, every
   one built the same — make it different"), and then (12-17 こあ: "the gap between the cool parts and the rest is too
   wide; no simple waves wobbling; use the FM hard") with every section at full weight and the movement made in FM:
   the PS1's resampled bass drawn from three-operator FM stacks with feedback (the index moves, not a filter on a saw),
   the OPM's growls and its brass, the YM2612's wobbles, reese and lead.
   The form: the bass alone; a sung verse over a two-step, the MD's reese and the OPM's brass stabs; a halt (the voice
   stutters, the bass dives, silence); a drop that hands the bar on (the PS1's resampled bass → the OPM alone → the
   MD alone → all of them in unison on a chromatic E major); a chorale in threes (3 + 3 + 3 + 3 + 4) of FM brass, the
   choir and the MD's lead over the half-time; a rise that is only the kick speeding up; a drop led by the FM chips
   (the PS1 cutting in with the FM riddim and chainsaw); the drop of all of it with the MD's lead between F minor and
   E major; stop-time hits of everything and the reverb's tail.
   12-17 こあ again ("plain synth sounds with little movement don't belong in dubstep; the drums might hit harder on
   the X68K's PCM, its low rate"): no strings, choir, keys, pluck, mallet or grains — the chords are sung (the drawn
   voices), every FM part moves (the brass wah-wahs at an 8th and rips up, the lead talks, the reese sweeps), and the
   drums are the PCM8's 4-bit ADPCM at 15.6 kHz.
   PS1: R1 / R2 the resampled bass by turns · R3 / R4 its stutter edits · R5 / R6 a reversed voice into the sections ·
   R7 the noise riser · R8 the bass's dive and pickups (in the room) · R9 sweeps · R10 the chop thrown up an octave ·
   R11-R14 the sung chords · R15 vocal chops · R16 their echo · R17 the sung lead · R18 its echo · R19 the chops in
   threes · R20 the chops in sixes (the last drop) · R21 their echo · R22 the ah chops · R23 the chops' fifth · R24 the
   sine sub (verse, chorale). In the studio's large reverb.
   X68K: X1 the FM sub · X2 / X3 the FM growl and yoi hard left / right · X4 the screech · X5-X8 the FM brass (chords) ·
   XP1 kick · XP2 snare · XP3 hats · XP4 snaps, shaker, open hat · XP5 crash · XP6 the sub drop · XP7 toms, the
   chorale's snaps · XP8 the reversed cymbal.
   MD: Y1 / Y2 its wobbles and reese (Y2 an octave up, detuned) · Y3 / Y4 the FM lead and its octave · Y5 / Y6 hits,
   risers.
   ===================================================================================================================== */
const Ab2 = 44, C3b = 48, Db2 = 37, C2b = 36, G2b = 43, E2 = 40;   // (F2 Bb2 Eb2 above)
const Y_BARS = 64;
// the sections: 0 cold open · 1 verse · 2 halt · 3 drop (relay) · 4 chorale · 5 rise · 6 drop (FM) · 7 drop (all) · 8 stop-time
const ySec = b => (b < 4 ? 0 : b < 12 ? 1 : b < 16 ? 2 : b < 28 ? 3 : b < 36 ? 4 : b < 40 ? 5 : b < 52 ? 6 : b < 60 ? 7 : 8);
/* the bass, a bar a row: [16th, length, note, sound]. Sounds: the PS1's resampled FM (M8 M16 MT G Y Z O P H V T S X Q),
   the OPM's (fg its growl, fy its yoi), the MD's (m8 m16 mT its wobbles, mr its reese) */
const ROWS = {
  open: [
    [[0, 6, F2, 'M8'], [6, 2, Ab2, 'Y'], [8, 4, F2, 'O'], [12, 4, F2, 'P']],
    [[0, 3, F2, 'G'], [3, 1, F2, 'G'], [4, 4, F2, 'H'], [8, 2, C3b, 'Y'], [10, 2, F2, 'Z'], [12, 4, F2, 'V']],
    [[0, 4, F2, 'MT'], [4, 4, F2, 'T'], [8, 2, F2, 'G'], [10, 2, Ab2, 'Y'], [12, 4, E2, 'H']],
    [[0, 8, E2, 'M8']],
  ],
  relay: {   // A the PS1 alone, B the OPM alone, C the MD alone, D all of them in unison
    A: [[[0, 3, F2, 'M8'], [3, 1, F2, 'G'], [4, 2, Ab2, 'Y'], [6, 2, F2, 'G'], [8, 2, F2, 'V'], [10, 2, F2, 'G'], [12, 4, C2b, 'MT']],
      [[0, 2, F2, 'Z'], [2, 2, F2, 'G'], [4, 4, F2, 'O'], [8, 3, F2, 'M16'], [11, 1, Ab2, 'G'], [12, 2, C3b, 'Y'], [14, 2, F2, 'P']],
      [[0, 4, F2, 'H'], [4, 2, F2, 'Z'], [6, 2, Ab2, 'Y'], [8, 6, F2, 'M8'], [14, 2, F2, 'G']]],
    B: [[[0, 2, F2, 'fg'], [2, 1, F2, 'fg'], [3, 1, Ab2, 'fg'], [4, 4, F2, 'fy'], [8, 2, F2, 'fg'], [10, 2, Eb2, 'fg'], [12, 4, F2, 'fy']],
      [[0, 4, F2, 'fy'], [4, 2, F2, 'fg'], [6, 2, Ab2, 'fg'], [8, 1, F2, 'fg'], [9, 1, F2, 'fg'], [10, 2, C3b, 'fy'], [12, 2, F2, 'fg'], [14, 2, Eb2, 'fg']],
      [[0, 2, F2, 'fg'], [2, 2, F2, 'fg'], [4, 2, Ab2, 'fy'], [6, 2, F2, 'fg'], [8, 4, F2, 'fy'], [12, 1, F2, 'fg'], [13, 1, Ab2, 'fg'], [14, 1, Bb2, 'fg'], [15, 1, C3b, 'fg']]],
    C: [[[0, 4, Db2, 'm8'], [4, 2, Db2, 'mr'], [6, 2, F2, 'mr'], [8, 4, Db2, 'm16'], [12, 4, Db2, 'mT']],
      [[0, 6, Db2, 'mT'], [6, 2, F2, 'mr'], [8, 4, Db2, 'm8'], [12, 2, Db2, 'mr'], [14, 2, Eb2, 'mr']],
      [[0, 4, Db2, 'm16'], [4, 4, Db2, 'm8'], [8, 2, Db2, 'mr'], [10, 2, F2, 'mr'], [12, 4, Ab2 - 12, 'm16']]],
    D: [[[0, 3, E2, 'G'], [3, 3, Ab2, 'Y'], [6, 4, E2, 'H'], [10, 3, E2, 'G'], [13, 3, E2, 'V']],
      [[0, 3, E2, 'Z'], [3, 3, E2, 'G'], [6, 4, E2, 'O'], [10, 3, Ab2, 'Y'], [13, 3, E2, 'G']],
      [[0, 3, E2, 'G'], [3, 3, Ab2, 'Y'], [6, 4, E2, 'H'], [10, 2, E2, 'Z'], [12, 4, E2, 'S']]],
  },
  chips: [   // the FM chips lead; the PS1 cuts in with the FM riddim and chainsaw
    [[0, 4, F2, 'm8'], [4, 2, F2, 'fy'], [6, 2, F2, 'fg'], [8, 2, F2, 'X'], [10, 1, F2, 'X'], [11, 1, F2, 'X'], [12, 2, F2, 'X'], [14, 2, Ab2, 'fy']],
    [[0, 2, F2, 'fg'], [2, 2, F2, 'fg'], [4, 4, F2, 'mT'], [8, 2, F2, 'X'], [10, 2, F2, 'X'], [12, 4, F2, 'Q']],
    [[0, 4, Db2, 'm8'], [4, 2, Db2, 'fy'], [6, 2, F2, 'fg'], [8, 2, Db2, 'X'], [10, 1, Db2, 'X'], [11, 1, Db2, 'X'], [12, 4, Db2, 'Q']],
    [[0, 2, Eb2, 'fg'], [2, 2, Eb2, 'fg'], [4, 4, Eb2, 'm16'], [8, 2, Eb2, 'X'], [10, 2, G2b, 'fy'], [12, 1, Eb2, 'fg'], [13, 1, F2, 'fg'], [14, 1, G2b, 'fg'], [15, 1, Ab2, 'fg']],
  ],
  all: [   // F minor and E major by turns (the chords of 52-60: Fm E Fm E Db E Fm Fm)
    [[0, 3, F2, 'M8'], [3, 1, F2, 'G'], [4, 2, Ab2, 'Y'], [6, 2, F2, 'G'], [8, 4, F2, 'O'], [12, 2, C3b, 'Y'], [14, 2, F2, 'P']],
    [[0, 3, E2, 'M8'], [3, 1, E2, 'G'], [4, 2, Ab2, 'Y'], [6, 2, E2, 'G'], [8, 4, E2, 'O'], [12, 4, E2, 'S']],
    [[0, 2, F2, 'Z'], [2, 2, F2, 'G'], [4, 4, F2, 'H'], [8, 3, F2, 'M16'], [11, 1, Ab2, 'G'], [12, 2, C3b, 'Y'], [14, 2, F2, 'V']],
    [[0, 4, E2, 'MT'], [4, 2, Ab2, 'Y'], [6, 2, E2, 'Z'], [8, 4, E2, 'H'], [12, 4, E2, 'T']],
    [[0, 6, Db2, 'M8'], [6, 2, F2, 'Y'], [8, 4, Db2, 'H'], [12, 4, Db2, 'P']],
    [[0, 3, E2, 'G'], [3, 3, Ab2, 'Y'], [6, 4, E2, 'H'], [10, 3, E2, 'G'], [13, 3, E2, 'V']],
    [[0, 4, F2, 'MT'], [4, 2, F2, 'Y'], [6, 2, Ab2, 'G'], [8, 2, C3b, 'Y'], [10, 2, F2, 'Z'], [12, 4, F2, 'S']],
    [[0, 2, F2, 'Q'], [2, 2, F2, 'Q'], [4, 4, F2, 'O'], [8, 2, F2, 'Z'], [10, 2, Ab2, 'Y'], [12, 1, F2, 'G'], [13, 1, Ab2, 'G'], [14, 1, Bb2, 'G'], [15, 1, C3b, 'G']],
  ],
  stop: [[[0, 3, F2, 'H']], [[0, 2, E2, 'G'], [6, 2, Ab2, 'Y']], [[0, 2, F2, 'Z'], [3, 2, F2, 'Z'], [6, 2, F2, 'Z']], [[0, 8, F2, 'M8']]],
};
const yRow = b => {
  const s = ySec(b);
  if (s === 0) return ROWS.open[b];
  if (s === 3) { const r = b - 16, c = Math.floor(r / 4); return ROWS.relay['ABCD'[r % 4]][c]; }
  if (s === 6) return ROWS.chips[(b - 40) % 4];
  if (s === 7) return ROWS.all[b - 52];
  if (s === 8) return ROWS.stop[b - 60];
  return null;
};
const Y_PICK = { [15 * 16 + 12]: [F2, 'Y', 4], [39 * 16 + 12]: [F2, 'V', 4] };
const Y_DIVE = [14 * 16 + 10, F2, 'P', 6];   // the halt's dive
function abyssalSamples() {
  if (KEEP.abyssal) return KEEP.abyssal;
  const pcm = [], at = {}, put = (key, e) => { at[key] = pcm.length; pcm.push(e); };
  put('KICK', kick({ name: 'Dub kick', len: 0.5, f0: 43, f1: 250, tp: 0.02, dk: 0.21, click: 0.8, drive: 2.4, seed: 101 }));
  put('SNARE', snareLayered({ name: 'Halftime snare', len: 0.6, tone: 178, tdk: 0.065, dk: 0.18, cdk: 0.15, seed: 103 }));
  put('HAT', hat({ name: 'Hat', len: 0.06, dk: 0.011, seed: 107 }));
  put('OHAT', hat({ name: 'Open hat', len: 0.32, dk: 0.08, f: 6000, seed: 109 })); pcm[at.OHAT].g = 0.85;
  put('SNAP', clap({ name: 'Snap', len: 0.14, f: 2200, dk: 0.03, seed: 113, drive: 2 })); pcm[at.SNAP].g = 0.7;
  put('DROP', subDrop({ name: 'Sub drop', len: 1.8, f1: 92, f0: 29, fall: 1.2, dk: 0.75, out: 11025 }));
  put('RISE', riser({ name: 'Noise riser', len: 2 * 16 * 0.1, top: 7000, seed: 131, out: 16000 })); pcm[at.RISE].g = 0.7;
  put('VOXA', voice('Vox ah', ['a'], 65, 0.4, { seed: 137 })); put('VOXO', voice('Vox oh-ee', ['o', 'i'], 65, 0.45, { seed: 139, scoop: -1 }));
  put('VOXL', voice('Vox oo-ah', ['u', 'a'], 65, 0.95, { seed: 149, at: 0.8, scoop: -0.6, out: 32000 }));
  put('VOXR', Object.assign({}, pcm[at.VOXL], { name: 'Vox reversed', d: CS.pcmEncode(Float32Array.from(CS.pcmFloat(pcm[at.VOXL])).reverse()) }));
  const need = {}, want = (w, p, l) => { if (!/^[A-Z]/.test(w)) return; const key = w + ':' + p; need[key] = Math.max(need[key] || 0, l); };
  for (let b = 0; b < Y_BARS; b++) for (const [, l, p, w] of yRow(b) || []) want(w, p, l);
  for (const t in Y_PICK) { const [p, w, l] = Y_PICK[t]; want(w, p, l); }
  want(Y_DIVE[2], Y_DIVE[1], Y_DIVE[3]);
  at.BASS0 = pcm.length;
  for (const key of Object.keys(need).sort()) { const [w, p] = key.split(':'); at['B:' + key] = pcm.length; const e = bassSound(BASS[w].name + ' ' + CS.noteName(+p), bassOpts(w, +p, need[key] * 0.1 + 0.03)); if (w === 'S') e.g = 0.7; pcm.push(e); }
  return (KEEP.abyssal = { pcm, at });
}
// Abyssal: the song as こあ tuned it (js/core/demo-abyssal.js, CS.DEMO_ABYSSAL); the sound of its PCM drawn here (the
// PS1 kit, then the song's) under the saved entries
function abyssal() {
  const X = abyssalSamples(), P = JSON.parse(JSON.stringify(CS.DEMO_ABYSSAL)), drawn = CS.psxKit().concat(X.pcm);
  if (drawn.length !== P.pcm.length) throw new Error('demos-psx: Abyssal has ' + P.pcm.length + ' samples saved, ' + drawn.length + ' drawn');
  P.pcm = P.pcm.map((e, i) => Object.assign({}, e, { d: drawn[i].d }));
  return P;
}

CS.DEMOS = CS.DEMOS || {};
(CS.DEMOS.ps1 = CS.DEMOS.ps1 || []).push(
  { id: 'undertow', title: 'Undertow', genre: 'dubstep', key: 'Gm', chip: 'SPU', make: undertow },
);
(CS.DEMOS.multi = CS.DEMOS.multi || []).push({ id: 'abyssal', title: 'Abyssal', genre: 'dubstep', key: 'Fm', chip: 'PS1 + X68K + MD', make: abyssal });
})(typeof globalThis !== 'undefined' ? globalThis : this);
