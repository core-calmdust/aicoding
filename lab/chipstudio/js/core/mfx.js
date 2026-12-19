/* BIT8YTE — the master's effects (the master fader's inserts): a mastering EQ, a mastering compressor and a master
   limiter, in that order, on the whole mix (and the notes played by hand), before the master fader. Written for
   mastering: double precision throughout, nothing approximated where it is heard.

   EQ (MasterEQ): eight bands (cuts 6-48 dB/oct Butterworth, shelves, bells), each on both sides, the mid or the side.
     NATURAL phase (run at 2× below 88.2 kHz): each band's analog prototype made digital by magnitude matching (Vicanek, "Matched second order
     digital filters", 2016: the poles by impulse invariance, the zeros so the magnitude equals the analog one at DC,
     at the Nyquist frequency and at the band's own frequency), so a bell or a shelf near 20 kHz keeps its analog shape
     instead of being squeezed toward the Nyquist frequency the way a bilinear filter is; low bands (where the bilinear
     transform is exact enough) are bilinear with the frequency prewarped. Parameters glide (no zipper noise).
     LINEAR phase: a symmetric FIR whose magnitude is the analog prototypes' exactly (sampled, no matching needed),
     16384 taps at 44.1 / 48 kHz, run as a uniformly partitioned convolution (512); a new response fades in.
   COMPRESSOR (MasterComp): feed-forward, the gain computed in the log domain from a smooth decoupled peak detector
     (Giannoulis, Massberg & Reiss 2012) with a soft knee; side-chain high-pass and an emphasis / dip / low-pass;
     relax (less ratio as the reduction grows), a ceiling on the reduction (GR LIMIT), a release curve from linear
     to logarithmic; stereo-linked, dual L/R or mid / side with two parameter sets; dry / wet; a tube-and-transformer
     colour (HYGGE). It runs oversampled (×1 / ×2 / ×4, linear-phase half-band filters, ~120 dB stopband) so a fast
     gain change or the colour does not alias.
   LIMITER (MasterLim): a slow stage that holds the body of the mix down (manual and program-dependent release) and a
     fast stage that catches what gets through, both look-ahead gain computers (sliding minimum, release, two box
     filters: a gain that never lets a sample over its threshold and ramps smoothly into the peak). The fast stage's
     look-ahead depends on which band makes the peak (low / mid / high, each a normal and a transient time: three
     detection bands, the gains of six computers multiplied, still exact). Transient detection can hand transients
     from the slow stage to the fast one, or let them through to the clipper. Then an oversampled soft clipper (whose
     distortion can be kept above a frequency), a true-peak safety stage at the ceiling, true-peak detection (4×
     interpolation) everywhere it matters, delta and gain-match listening. Fast Above lets the fast stage touch only
     what lies above a frequency (the low end is not modulated).
   METERS: the chain's output loudness (ITU-R BS.1770 / EBU R128: momentary, short-term, integrated) and its true peak.

   Everything has a fixed latency (reported, MasterChain.lat): the page shows the play position that far back and
   the exports start that far in, so the sound lines up. Bypassing an insert crossfades to its input delayed by its
   latency (the latency stays), so A/B listening is seamless. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const LN10_20 = Math.LN10 / 20, PI = Math.PI;
const lin = d => Math.exp(d * LN10_20), dB = x => (x > 1e-30 ? 20 * Math.log10(x) : -600);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/* ---------------- parameters ---------------- */
const EQB = (t, f, x) => Object.assign({ t, on: false, f, g: 0, q: t === 'pk' ? 1 : 0.71, s: 24, ch: 'st' }, x || {});
const DEF = {
  eq: { on: true, ph: 'nat', out: 0, bands: [EQB('hp', 30), EQB('ls', 90), EQB('pk', 250), EQB('pk', 900), EQB('pk', 3000), EQB('pk', 7000), EQB('hs', 11000), EQB('lp', 20000)] },
  comp: { on: true, mode: 'st', link: true, q: 2, scl: false, look: 0, lnk: null, lmax: 0, gm: false, mtr: 'true', easy: null, p: null },
  lim: { on: true, gain: 0, out: -1, tp: true, os: 4, rel: 300, auto: 60, bal: 50, clip: 0, fa: 0, ca: 0, x1: 220, x2: 3000, la: [6, 1.5, 0.5], lt: [2, 0.4, 0.15], tThr: 6, tBoost: 0, tFast: 0, tClip: 0, gm: false, delta: false,
    lkT: 100, lkR: 100, llo: true, rCv: 100, rHold: 0, tDur: 12, tSoft: 0, tHp: 0, tLsn: false, dith: 'tpdf', tgt: -14, easy: null },
};
/* a parameter set. [12-20 こあ「どれもお願いします」: Unisum's Edit Style and the rest] after the first row: the
   detector (rms: peak → RMS; hold), the program-dependent timing (e2 / e2t / e2s: a slower second envelope, its added
   time, a smoothing of the result; ldA ldR qtA qtR: the attack and release ×, above / below ldX dB of reduction; mem:
   the optical memory; tov / tpk: the transients' override and how far over the body a transient must be), the
   three-band detector (mb, x1 x2, bw weights %, br RMS %, bx speed ×), upward compression (up: its range, uthr, urat),
   the auto threshold (athr), the character (chr off / hygge / tube / diode / bright, drv, pre) and four more side
   chain bands (sce: { on, t pk / ls / hs / lp / hp, f, g, q }) */
const deepC = o => JSON.parse(JSON.stringify(o));
const SCB = (t, f) => ({ on: false, t, f, g: 0, q: 1 });
const CP = { thr: -18, ratio: 2, att: 25, rel: 400, knee: 6, gain: 0, auto: false, mix: 100, hpf: 0, emT: 'off', emF: 2500, emG: 6, relax: 0, grl: 0, curve: 50, hygge: false, solo: false,
  rms: 0, hold: 0, e2: 0, e2t: 600, e2s: 0, ldA: 1, ldR: 1, qtA: 1, qtR: 1, ldX: 6, mem: 0, tov: 0, tpk: 6,
  mb: false, x1: 200, x2: 3000, bw: [100, 100, 100], br: [0, 0, 0], bx: [1, 1, 1], up: 0, uthr: -40, urat: 1.5, athr: false, chr: 'off', drv: 50, pre: false,
  sce: [SCB('pk', 120), SCB('pk', 800), SCB('pk', 4000), SCB('hs', 9000)] };
CS.MFX_SCB = SCB;
DEF.comp.p = [deepC(CP), deepC(CP)];
CS.MFX_DEF = DEF; CS.MFX_CP = CP;
CS.MFX_BT = ['hp', 'ls', 'pk', 'hs', 'lp'];
CS.MFX_SLOPES = [6, 12, 18, 24, 36, 48];
const num = (v, d, a, b) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const deep = o => JSON.parse(JSON.stringify(o));
/* one insert's parameters, complete (missing ones from the defaults, numbers kept in range); k: 'eq' 'comp' 'lim' */
function norm(k, p) {
  const D = DEF[k], o = Object.assign(deep(D), p || {});
  o.on = o.on !== false;
  if (k === 'eq') {
    o.ph = o.ph === 'lin' ? 'lin' : 'nat'; o.out = num(o.out, 0, -24, 24);
    const B = Array.isArray(p && p.bands) ? p.bands : D.bands;
    o.bands = D.bands.map((d, i) => { const b = Object.assign(deep(d), B[i] || {}); b.t = CS.MFX_BT.includes(b.t) ? b.t : d.t; b.on = !!b.on; b.f = num(b.f, d.f, 10, 30000); b.g = num(b.g, 0, -30, 30); b.q = num(b.q, d.q, 0.1, 30); b.s = CS.MFX_SLOPES.includes(+b.s) ? +b.s : 24; b.ch = ['st', 'm', 's'].includes(b.ch) ? b.ch : 'st'; return b; });
  } else if (k === 'comp') {
    o.mode = ['st', 'lr', 'ms'].includes(o.mode) ? o.mode : 'st'; o.link = o.link !== false; o.q = [1, 2, 4, 8].includes(+o.q) ? +o.q : 2; o.scl = !!o.scl;
    // (the channel link: 100 % on a stereo set, none on two sets, as the compressor was before it had the knob)
    o.look = num(o.look, 0, 0, 20); o.lnk = o.lnk == null || o.lnk === '' ? (o.mode === 'st' ? 100 : 0) : num(o.lnk, o.mode === 'st' ? 100 : 0, 0, 100); o.lmax = num(o.lmax, 0, 0, 24); o.gm = !!o.gm; o.mtr = ['true', 'vu', 'ppm'].includes(o.mtr) ? o.mtr : 'true';
    // (the EASY page's macros, mfxui.js compEasy: where its knobs were last left; the sound reads only what they set)
    { const e = o.easy; o.easy = e && typeof e === 'object' ? { amt: num(e.amt, 30, 0, 100), spd: num(e.spd, 50, 0, 100), feel: num(e.feel, 0, -100, 100), col: num(e.col, 0, 0, 100), ct: ['tube', 'hygge', 'diode', 'bright'].includes(e.ct) ? e.ct : 'tube' } : null; }
    const P = Array.isArray(p && p.p) ? p.p : [];
    o.p = [0, 1].map(i => {
      const s = P[i] || P[0] || {}, c = Object.assign(deepC(CP), s); c.thr = num(c.thr, CP.thr, -60, 0); c.ratio = num(c.ratio, 2, 1, 20); c.att = num(c.att, 25, 0, 250); c.rel = num(c.rel, 400, 5, 2500); c.knee = num(c.knee, 6, 0, 24); c.gain = num(c.gain, 0, -20, 20); c.auto = !!c.auto; c.mix = num(c.mix, 100, 0, 100); c.hpf = num(c.hpf, 0, 0, 500); c.emT = ['off', 'emph', 'dip', 'lp'].includes(c.emT) ? c.emT : 'off'; c.emF = num(c.emF, 2500, 100, 16000); c.emG = num(c.emG, 6, 0, 18); c.relax = num(c.relax, 0, 0, 100); c.grl = num(c.grl, 0, 0, 30); c.curve = num(c.curve, 50, 0, 100); c.solo = !!c.solo;
      // the character: HYGGE (a switch before) is one of them now
      c.chr = ['off', 'hygge', 'tube', 'diode', 'bright'].includes(s.chr) ? s.chr : s.hygge ? 'hygge' : 'off'; c.hygge = c.chr === 'hygge'; c.drv = num(c.drv, 50, 0, 100); c.pre = !!c.pre;
      c.rms = num(c.rms, 0, 0, 100); c.hold = num(c.hold, 0, 0, 200); c.e2 = num(c.e2, 0, 0, 100); c.e2t = num(c.e2t, 600, 0, 5000); c.e2s = num(c.e2s, 0, 0, 100);
      for (const f of ['ldA', 'ldR', 'qtA', 'qtR']) c[f] = num(c[f], 1, 0.25, 4);
      c.ldX = num(c.ldX, 6, 0, 24); c.mem = num(c.mem, 0, 0, 100); c.tov = num(c.tov, 0, -100, 100); c.tpk = num(c.tpk, 6, 0, 24);
      c.mb = !!c.mb; c.x1 = num(c.x1, 200, 40, 1000); c.x2 = num(c.x2, 3000, 1000, 12000); if (c.x2 < c.x1 * 2) c.x2 = Math.min(12000, c.x1 * 2);
      const ar = (a, d, lo, hi) => [0, 1, 2].map(j => num(Array.isArray(a) ? a[j] : d, d, lo, hi));
      c.bw = ar(s.bw, 100, 0, 200); c.br = ar(s.br, 0, 0, 100); c.bx = ar(s.bx, 1, 0.1, 10);
      c.up = num(c.up, 0, 0, 24); c.uthr = num(c.uthr, -40, -80, 0); c.urat = num(c.urat, 1.5, 1, 4); c.athr = !!c.athr;
      const E = Array.isArray(s.sce) ? s.sce : [];
      c.sce = CP.sce.map((d, j) => { const b = Object.assign({}, d, E[j] || {}); b.on = !!b.on; b.t = ['pk', 'ls', 'hs', 'lp', 'hp'].includes(b.t) ? b.t : d.t; b.f = num(b.f, d.f, 20, 20000); b.g = num(b.g, 0, -18, 18); b.q = num(b.q, 1, 0.1, 10); return b; });
      return c;
    });
  } else {
    o.gain = num(o.gain, 0, 0, 24); o.out = num(o.out, -1, -12, 0); o.tp = o.tp !== false; o.os = [1, 2, 4, 8, 16, 32].includes(+o.os) ? +o.os : 4;
    o.rel = num(o.rel, 300, 10, 8000); o.auto = num(o.auto, 60, 0, 100); o.bal = num(o.bal, 50, 0, 100); o.clip = num(o.clip, 0, 0, 6);
    o.fa = num(o.fa, 0, 0, 2000); o.ca = num(o.ca, 0, 0, 8000); o.x1 = num(o.x1, 220, 40, 1200); o.x2 = num(o.x2, 3000, 800, 12000); if (o.x2 < o.x1 * 1.5) o.x2 = o.x1 * 1.5;
    const L = Array.isArray(o.la) ? o.la : D.la, T = Array.isArray(o.lt) ? o.lt : D.lt;
    o.la = [0, 1, 2].map(i => num(L[i], D.la[i], 0, 10)); o.lt = [0, 1, 2].map(i => num(T[i], D.lt[i], 0, 10));
    o.tThr = num(o.tThr, 6, 0, 24); o.tBoost = num(o.tBoost, 0, 0, 100); o.tFast = num(o.tFast, 0, 0, 100); o.tClip = num(o.tClip, 0, 0, 100); o.gm = !!o.gm; o.delta = !!o.delta;
    /* [12-19 こあ2「Uni-L などの Tone Projects 製品が優れている」] the stereo link of the fast (transient) stage and of
       the slow (release) stage on their own, the lows kept linked, the release's curve and soft hold, the transient
       detector's duration, softening and filter, listening to the transients, the dither for fixed-point export, the
       loudness target, the EASY page's macros */
    o.lkT = num(o.lkT, 100, 0, 100); o.lkR = num(o.lkR, 100, 0, 100); o.llo = o.llo !== false; o.rCv = num(o.rCv, 100, 0, 100); o.rHold = num(o.rHold, 0, 0, 200);
    o.tDur = num(o.tDur, 12, 2, 60); o.tSoft = num(o.tSoft, 0, 0, 100); o.tHp = num(o.tHp, 0, 0, 2000); o.tLsn = !!o.tLsn;
    o.dith = ['off', 'tpdf', 'ns1', 'ns2'].includes(o.dith) ? o.dith : 'tpdf'; o.tgt = num(o.tgt, -14, -30, -5);
    { const e = o.easy; o.easy = e && typeof e === 'object' ? { loud: num(e.loud, 0, 0, 24), sty: num(e.sty, 30, 0, 100), pun: num(e.pun, 50, 0, 100), ceil: [-1, -0.5, -0.3, -0.1].includes(+e.ceil) ? +e.ceil : -1 } : null; }
  }
  return o;
}
CS.mfxNorm = norm;
// the project's master inserts, complete; an insert that is not there is null (proj.mfx keeps only the inserted ones)
CS.mfxOf = proj => { const m = (proj && proj.mfx) || {}; return { eq: m.eq ? norm('eq', m.eq) : null, comp: m.comp ? norm('comp', m.comp) : null, lim: m.lim ? norm('lim', m.lim) : null }; };
CS.mfxHas = proj => { const m = proj && proj.mfx; return !!(m && (m.eq || m.comp || m.lim)); };

/* [12-18 こあ「マスター：パラメータを選ぶでプラグインを選べるように」] the inserts' knobs as automation lines on the
   MASTER row: song.mfxAuto['p:mfx.<path>'] = [[tick, u, bend?], …], u the knob's travel 0 … 100 (as the knob turns:
   a frequency's line is drawn on its log scale), path 'eq.out' 'eq.b3.f' 'comp.p0.thr' 'lim.gain' … (MFX_PARS). The
   playback, the WAV and the video set the chain's parameters from the lines block by block (CS.mfxAutoRun); a linear-
   phase EQ is not moved (its kernel is made on the page), the other inserts and a natural-phase EQ glide. */
const fHz = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : Math.round(v) + ' Hz');
const fDb = v => (v > 0.05 ? '+' : '') + v.toFixed(1) + ' dB', fMs = v => (v >= 1000 ? (v / 1000).toFixed(2) + ' s' : (v < 10 ? v.toFixed(1) : Math.round(v)) + ' ms'), fPc = v => Math.round(v) + '%';
const MP = [];
const mp = (path, n, gl, lo, hi, map, f, x) => MP.push(Object.assign({ p: 'mfx.' + path, n, gl, min: lo, max: hi, map: map || 'lin', k: map === 'pow3' ? 3 : 2, f }, x || {}));
mp('eq.out', 'OUTPUT GAIN', 'MASTER EQ', -24, 24, 0, fDb);
for (let i = 0; i < 8; i++) {
  mp('eq.b' + i + '.f', 'BAND ' + (i + 1) + ' FREQ', 'MASTER EQ', 10, 30000, 'log', fHz, { b: i });
  mp('eq.b' + i + '.g', 'BAND ' + (i + 1) + ' GAIN', 'MASTER EQ', -30, 30, 0, fDb, { b: i });
  mp('eq.b' + i + '.q', 'BAND ' + (i + 1) + ' Q', 'MASTER EQ', 0.1, 30, 'log', v => v.toFixed(2), { b: i });
}
for (let j = 0; j < 2; j++) for (const [k, n, lo, hi, map, f] of [['thr', 'THRESHOLD', -60, 0, 0, fDb], ['ratio', 'RATIO', 1, 20, 'log', v => v.toFixed(2) + ':1'], ['att', 'ATTACK', 0, 250, 'pow3', fMs], ['rel', 'RELEASE', 5, 2500, 'log', fMs],
  ['knee', 'KNEE', 0, 24, 0, fDb], ['gain', 'MAKEUP', -20, 20, 0, fDb], ['mix', 'DRY / WET', 0, 100, 0, fPc], ['hpf', 'SC HIGH-PASS', 0, 500, 'pow', v => (v < 1 ? 'OFF' : Math.round(v) + ' Hz')],
  ['emF', 'SC FREQUENCY', 100, 16000, 'log', fHz], ['emG', 'SC AMOUNT', 0, 18, 0, fDb], ['relax', 'RELAX', 0, 100, 0, fPc], ['grl', 'GR LIMIT', 0, 30, 0, v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' dB')], ['curve', 'RELEASE CURVE', 0, 100, 0, fPc]])
  mp('comp.p' + j + '.' + k, n + (j ? ' (2)' : ''), 'MASTER COMP', lo, hi, map, f, { j });
for (const [k, n, lo, hi, map, f] of [['gain', 'GAIN', 0, 24, 0, v => '+' + v.toFixed(1) + ' dB'], ['out', 'CEILING', -12, 0, 0, fDb], ['rel', 'RELEASE', 10, 8000, 'log', fMs], ['auto', 'AUTO RELEASE', 0, 100, 0, fPc],
  ['bal', 'SLOW ↔ FAST', 0, 100, 0, fPc], ['tThr', 'SENSITIVITY', 0, 24, 0, v => v.toFixed(1) + ' dB'], ['tBoost', 'BOOST', 0, 100, 0, fPc], ['tFast', 'TO FAST', 0, 100, 0, fPc], ['tClip', 'TO CLIP', 0, 100, 0, fPc],
  ['clip', 'CLIPPER', 0, 6, 0, v => (v < 0.05 ? 'OFF' : v.toFixed(1) + ' dB')], ['ca', 'CLIP ABOVE', 0, 8000, 'pow', v => (v < 1 ? 'OFF' : fHz(v))], ['fa', 'FAST ABOVE', 0, 2000, 'pow', v => (v < 1 ? 'OFF' : Math.round(v) + ' Hz')]])
  mp('lim.' + k, n, 'MASTER LIMIT', lo, hi, map, f);
// the knob's travel u (0 … 100) ↔ the value (the same maps as the knobs, plug.js mapOf)
for (const d of MP) {
  const lo = d.min, hi = d.max;
  if (d.map === 'log') { const a = Math.log(lo), b = Math.log(hi); d.from = u => Math.exp(a + clamp(u / 100, 0, 1) * (b - a)); d.to = v => (Math.log(clamp(v, lo, hi)) - a) / (b - a) * 100; }
  else if (d.map === 'pow' || d.map === 'pow3') { const k = d.k; d.from = u => lo + Math.pow(clamp(u / 100, 0, 1), k) * (hi - lo); d.to = v => Math.pow((clamp(v, lo, hi) - lo) / (hi - lo), 1 / k) * 100; }
  else { d.from = u => lo + clamp(u / 100, 0, 1) * (hi - lo); d.to = v => (clamp(v, lo, hi) - lo) / (hi - lo) * 100; }
  d.sec = d.p.split('.')[1]; d.lo = 0; d.hi = 100; d.st = 0.1; d.g = 'mfx'; const f = d.f; d.f = u => f(d.from(u));
}
CS.MFX_PARS = MP;
const MPK = new Map(MP.map(d => [d.p, d]));
CS.mfxPar = p => MPK.get(p) || null;   // p without 'p:'
CS.isMfxKey = k => typeof k === 'string' && k.startsWith('p:mfx.');
// a parameter's value in an insert's settings (q: the insert's own object), and set
const mget = (d, q) => (d.sec === 'eq' ? (d.b != null ? q.bands[d.b][d.p.split('.')[3]] : q.out) : d.sec === 'comp' ? q.p[d.j][d.p.split('.')[3]] : q[d.p.split('.')[2]]);
CS.mfxGet = (d, q) => mget(d, q);
// the song's lines, cleaned: known keys, points sorted on whole ticks, u in 0 … 100
CS.mfxAutoOf = song => { const B = song && song.mfxAuto; if (!B) return null; let o = null; for (const k in B) { const P = B[k]; if (CS.isMfxKey(k) && CS.mfxPar(k.slice(2)) && Array.isArray(P) && P.length) (o || (o = {}))[k] = P; } return o; };
CS.mfxAutoClean = song => {
  const B = song.mfxAuto; if (!B) return; const o = {};
  for (const k in B) { if (!CS.isMfxKey(k) || !CS.mfxPar(k.slice(2))) continue; const by = new Map(); for (const q of B[k] || []) { if (!Array.isArray(q) || !isFinite(q[0]) || !isFinite(q[1])) continue; const c = isFinite(q[2]) ? clamp(Math.round(q[2] * 100) / 100, -1, 1) : 0, v = clamp(Math.round(q[1] * 10) / 10, 0, 100); by.set(Math.max(0, Math.round(q[0])), c ? [v, c] : [v]); } const P = [...by.entries()].sort((a, b) => a[0] - b[0]).map(([t, v]) => [t, ...v]); if (P.length) o[k] = P; }
  if (Object.keys(o).length) song.mfxAuto = o; else delete song.mfxAuto;
};
/* the chain's parameters from the lines at tick t (m: the inserts as set, CS.mfxOf; A: CS.mfxAutoOf): the changed
   parameters copied over m (its own objects untouched) and set on the chain when they moved (st: the last values'
   key, kept by the caller). Nothing for an insert that is not there, nor for a linear-phase EQ */
CS.mfxAutoRun = (fx, m, A, t, st) => {
  if (!fx || !m) return; if (!A) { if (st.key) { st.key = ''; fx.set(m); } return; } let key = '', o = null;
  for (const k in A) {
    const d = MPK.get(k.slice(2)); if (!d) continue; const q = m[d.sec]; if (!q || (d.sec === 'eq' && q.ph === 'lin')) continue;
    let v = d.from(CS.autoAt(A[k], t)); v = Math.round(v * 1e4) / 1e4; key += k + v + ',';
    if (!o) o = { eq: m.eq && Object.assign({}, m.eq, { bands: m.eq.bands.map(b => Object.assign({}, b)) }), comp: m.comp && Object.assign({}, m.comp, { p: m.comp.p.map(c => Object.assign({}, c)) }), lim: m.lim && Object.assign({}, m.lim) };
    const x = o[d.sec], f = d.p.split('.');
    if (d.sec === 'eq') { if (d.b != null) x.bands[d.b][f[3]] = v; else x.out = v; } else if (d.sec === 'comp') x.p[d.j][f[3]] = v; else x[f[2]] = v;
  }
  if (key === st.key) return; st.key = key; fx.set(o || m);
};

/* ---------------- building blocks ---------------- */
function i0(x) { let s = 1, t = 1; for (let k = 1; k < 60; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; if (t < 1e-17 * s) break; } return s; }
const kaiser = (n, N, b) => { const r = (2 * n) / (N - 1) - 1; return i0(b * Math.sqrt(Math.max(0, 1 - r * r))) / i0(b); };
// a half-band low-pass (N taps, centre 0.5, every other tap 0), Kaiser window
function halfband(N, beta) {
  const c = (N - 1) / 2, h = new Float64Array(N); let s = 0;
  for (let k = 0; k < N; k++) { const d = k - c; if (d === 0) h[k] = 0.5; else if (d % 2 === 0) h[k] = 0; else { h[k] = (Math.sin(PI * d / 2) / (PI * d)) * kaiser(k, N, beta); s += h[k]; } }
  for (let k = 0; k < N; k++) if (k !== c && h[k]) h[k] *= 0.5 / s;
  return h;
}
const HB = [halfband(255, 11), halfband(41, 10), halfband(25, 10), halfband(33, 10), halfband(33, 10)];   // 2× (20.9 kHz passband at 44.1 k), 4×, 8×, 16×, 32× (each a whole number of samples late)
/* one 2× stage of an oversampler, one channel: up (n → 2n, gain 2) and down (2n → n). Linear phase; the up and the
   down of a stage together delay by (N − 1) / 2 samples at the lower rate */
class Up2 {
  /* each phase's taps are a run of neighbours, symmetric (a half-band's): summed in mirrored pairs, half the multiplies;
     a phase of one tap (the centre's) is a copy */
  constructor(h) {
    const N = h.length; this.ph = [0, 1].map(p => { const t = [], o = []; for (let k = p; k < N; k += 2) if (h[k]) { t.push(2 * h[k]); o.push((k - p) / 2); } return fold(t, o, 1); });
    this.L = Math.ceil(N / 2) + 1; this.b = new Float64Array(this.L * 2); this.i = 0;
  }
  reset() { this.b.fill(0); this.i = 0; }
  run(x, n, y) {
    const L = this.L, b = this.b, P0 = this.ph[0], P1 = this.ph[1];
    for (let j = 0; j < n; j++) {
      let i = this.i - 1; if (i < 0) i += L; this.i = i; b[i] = b[i + L] = x[j];
      y[2 * j] = mac(P0, b, i); y[2 * j + 1] = mac(P1, b, i);
    }
  }
}
/* taps t at offsets o (rising by st): if they are evenly spaced and symmetric, the first half and the pairs' span
   (f: Σ f[k]·(b[a+k·st] + b[z−k·st]), plus the middle one alone when the count is odd); else as they are */
function fold(t, o, st) {
  const T = t.length; let even = T > 1, sym = true;
  for (let k = 1; k < T; k++) if (o[k] - o[k - 1] !== st) even = false;
  for (let k = 0; k < T; k++) if (Math.abs(t[k] - t[T - 1 - k]) > 1e-12 * Math.abs(t[k])) sym = false;   // (the window's two halves differ in the last bits)
  if (T === 1) return { one: true, g: t[0], a: o[0] };
  if (!even || !sym) return { t: Float64Array.from(t), o: Int32Array.from(o) };
  const H = T >> 1, f = new Float64Array(H); for (let k = 0; k < H; k++) f[k] = (t[k] + t[T - 1 - k]) * 0.5;
  return { f, a: o[0], z: o[T - 1], st, mid: T & 1 ? t[H] : 0, mo: o[H] };
}
function mac(P, b, i) {
  if (P.one) return P.g === 1 ? b[i + P.a] : P.g * b[i + P.a];
  if (P.f) {
    const f = P.f, H = f.length, st = P.st; let s = P.mid ? P.mid * b[i + P.mo] : 0, u = i + P.a, v = i + P.z;
    if (st === 1) for (let k = 0; k < H; k++, u++, v--) s += f[k] * (b[u] + b[v]);
    else for (let k = 0; k < H; k++, u += st, v -= st) s += f[k] * (b[u] + b[v]);
    return s;
  }
  const t = P.t, o = P.o; let s = 0; for (let k = 0; k < t.length; k++) s += t[k] * b[i + o[k]]; return s;
}
class Down2 {
  // y[j] = Σ h[k] u[2j − k]: the output belongs to the even input, so a stage's up and down delay a whole number
  // (the centre tap alone, the others every second input, symmetric: summed in mirrored pairs)
  constructor(h) {
    const N = h.length, c = (N - 1) / 2, t = [], o = []; for (let k = 0; k < N; k++) if (h[k] && k !== c) { t.push(h[k]); o.push(k + 1); }
    this.c = h[c] || 0; this.co = c + 1; this.P = fold(t, o, 2); this.L = N + 2; this.b = new Float64Array(this.L * 2); this.i = 0;
  }
  reset() { this.b.fill(0); this.i = 0; }
  run(x, n, y) {   // n output samples from 2n input
    const L = this.L, b = this.b, P = this.P, c = this.c, co = this.co;
    for (let j = 0; j < n; j++) {
      let i = this.i - 1; if (i < 0) i += L; b[i] = b[i + L] = x[2 * j];
      i--; if (i < 0) i += L; b[i] = b[i + L] = x[2 * j + 1]; this.i = i;
      y[j] = c * b[i + co] + mac(P, b, i);
    }
  }
}
// an oversampler, one channel, by Q (1, 2, 4 or 8): up(x, n) gives the Q·n samples, down(u, n) the n back
class OS {
  constructor(Q) {
    this.Q = Q; const S = Q >= 32 ? 5 : Q >= 16 ? 4 : Q >= 8 ? 3 : Q >= 4 ? 2 : Q >= 2 ? 1 : 0;
    this.u = []; this.d = []; for (let s = 0; s < S; s++) { this.u.push(new Up2(HB[s])); this.d.push(new Down2(HB[s])); }
    this.lat = 0; for (let s = 0; s < S; s++) this.lat += (HB[s].length - 1) / Math.pow(2, s + 1);   // (whole samples: 127, 10, 3, 2, 1)
    this.t1 = new Float64Array(0); this.t2 = new Float64Array(0);
  }
  reset() { for (const x of this.u) x.reset(); for (const x of this.d) x.reset(); }
  size(n) { if (this.t1.length < n * this.Q) { this.t1 = new Float64Array(n * this.Q); this.t2 = new Float64Array(n * this.Q); } }
  up(x, n) {
    if (this.Q === 1) return x; this.size(n);
    let a = x, m = n, k = 0; for (const s of this.u) { const out = k++ & 1 ? this.t2 : this.t1; s.run(a, m, out); a = out; m *= 2; }
    return a;
  }
  down(u, n, y) {
    if (this.Q === 1) { if (u !== y) y.set(u.subarray(0, n)); return; }
    let a = u, m = n * this.Q; const S = this.d.length;
    for (let s = S - 1; s >= 0; s--) { m /= 2; const out = s === 0 ? y : a === this.t1 ? this.t2 : this.t1; this.d[s].run(a, m, out); a = out; }
  }
}
CS.MFX_OS = OS;
// a delay line (whole samples)
class Delay {
  constructor(D) { this.D = D; this.L = D + 1; this.b = new Float64Array(this.L); this.i = 0; }
  reset() { this.b.fill(0); this.i = 0; }
  put(x) { if (this.D === 0) return x; const b = this.b, i = this.i; b[i] = x; let j = i + this.L - this.D; if (j >= this.L) j -= this.L; this.i = i + 1 === this.L ? 0 : i + 1; return b[j]; }
  run(x, n) { if (this.D === 0) return; for (let i = 0; i < n; i++) x[i] = this.put(x[i]); }
}
// a biquad, transposed direct form II, double
class BQ {
  constructor(c) { this.c = c || [1, 0, 0, 0, 0]; this.z1 = 0; this.z2 = 0; }
  reset() { this.z1 = this.z2 = 0; }
  run(x) { const c = this.c, y = c[0] * x + this.z1; this.z1 = c[1] * x - c[3] * y + this.z2; this.z2 = c[2] * x - c[4] * y; return y; }
}
// RBJ bilinear biquads (side chains, crossovers): [b0, b1, b2, a1, a2]
function rbj(t, f, fs, Q, gdb) {
  const w = 2 * PI * clamp(f, 1, fs * 0.49) / fs, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * Q), A = Math.pow(10, (gdb || 0) / 40);
  let b0, b1, b2, a0, a1, a2;
  if (t === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (t === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (t === 'ls' || t === 'hs') {   // (the shelves: the cookbook's, Q as the slope's)
    const sA = 2 * Math.sqrt(A) * al, u = t === 'ls' ? 1 : -1;
    b0 = A * ((A + 1) - u * (A - 1) * cw + sA); b1 = u * 2 * A * ((A - 1) - u * (A + 1) * cw); b2 = A * ((A + 1) - u * (A - 1) * cw - sA);
    a0 = (A + 1) + u * (A - 1) * cw + sA; a1 = -u * 2 * ((A - 1) + u * (A + 1) * cw); a2 = (A + 1) + u * (A - 1) * cw - sA;
  }
  else { b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
CS.MFX_rbj = rbj;
function lp1(f, fs) { return 1 - Math.exp(-2 * PI * f / fs); }

/* ---------------- the EQ's analog prototypes and their digital forms ---------------- */
const BW = n => { const s = []; for (let k = 1; k <= n >> 1; k++) s.push(1 / (2 * Math.cos((2 * k - 1) * PI / (2 * n)))); return s; };   // Butterworth sections' Q
/* a band's analog sections: each { o: 1 | 2, w: pole frequency (Hz), q: pole Q, m2: |H(f)|² } (the cuts' order from
   the slope: 6 dB/oct each) */
function sections(b) {
  const f0 = b.f, S = [];
  if (b.t === 'hp' || b.t === 'lp') {
    const n = Math.round(b.s / 6), hp = b.t === 'hp';
    for (const q of BW(n)) S.push({ o: 2, w: f0, q, m2: f => { const W = f / f0, W2 = W * W, d = (1 - W2) * (1 - W2) + (W / q) * (W / q); return (hp ? W2 * W2 : 1) / d; } });
    if (n & 1) S.push({ o: 1, w: f0, m2: f => { const W2 = (f / f0) * (f / f0); return (hp ? W2 : 1) / (1 + W2); } });
    return S;
  }
  const A = Math.pow(10, b.g / 40), Q = b.q, sA = Math.sqrt(A);
  if (b.t === 'pk') S.push({ o: 2, w: f0, q: Q * A, m2: f => { const W = f / f0, u = (1 - W * W) * (1 - W * W); return (u + (W * A / Q) * (W * A / Q)) / (u + (W / (A * Q)) * (W / (A * Q))); } });
  else if (b.t === 'ls') S.push({ o: 2, w: f0 / sA, q: Q, m2: f => { const W = f / f0, W2 = W * W, k = (sA * W / Q) * (sA * W / Q); return A * A * ((A - W2) * (A - W2) + k) / ((1 - A * W2) * (1 - A * W2) + k); } });
  else S.push({ o: 2, w: f0 * sA, q: Q, m2: f => { const W = f / f0, W2 = W * W, k = (sA * W / Q) * (sA * W / Q); return A * A * ((1 - A * W2) * (1 - A * W2) + k) / ((A - W2) * (A - W2) + k); } });
  return S;
}
// a band's analog magnitude (linear) at f
const bandMag = (b, f) => { let m = 1; for (const s of sections(b)) m *= s.m2(f); return Math.sqrt(m); };
CS.mfxBandMag = bandMag;
// the EQ's response for a side ('m' the mid with the both-sides bands, 's' the side, else both), dB at f
CS.mfxEqDb = (eq, f, side) => { let m = lin(eq.out); for (const b of eq.bands) if (b.on && (b.ch === 'st' || b.ch === side)) m *= bandMag(b, f); return dB(m); };
/* a section made digital: its candidates. Magnitude-matched (Vicanek): the poles by impulse invariance, the zeros so
   the magnitude is exact at DC, at the Nyquist frequency and at a third frequency fm — or, for the cuts, Vicanek's own
   forms (the low-pass with b2 = 0, the high-pass with its double zero at DC). Below fs/40, where the bilinear transform
   is exact enough (and matching would lose precision), the bilinear form prewarped at the band frequency. */
function candidates(s, fs) {
  const b = s.band, f0 = b.f, fw = Math.min(s.w, fs * 0.4999), w0 = 2 * PI * fw / fs;
  if (s.o === 2 && s.w < fs / 40) return [bilin(s, fs)];
  let a1, a2;
  if (s.o === 1) { a1 = -Math.exp(-w0); a2 = 0; }
  else { const z = 1 / (2 * s.q), e = Math.exp(-z * w0); a2 = e * e; a1 = z <= 1 ? -2 * e * Math.cos(w0 * Math.sqrt(1 - z * z)) : -2 * e * Math.cosh(w0 * Math.sqrt(z * z - 1)); }
  const A0 = (1 + a1 + a2) * (1 + a1 + a2), A1 = (1 - a1 + a2) * (1 - a1 + a2), A2 = -4 * a2;
  const B0 = A0 * s.m2(0), B1 = A1 * s.m2(fs / 2), r0 = Math.sqrt(B0), r1 = Math.sqrt(B1);
  const at = fm => {
    fm = clamp(fm, fs * 0.01, fs * 0.47); const wm = 2 * PI * fm / fs, p1 = Math.sin(wm / 2) * Math.sin(wm / 2), p0 = 1 - p1, p2 = 4 * p0 * p1;
    const B2 = (s.m2(fm) * (A0 * p0 + A1 * p1 + A2 * p2) - B0 * p0 - B1 * p1) / p2, W = (r0 + r1) / 2, b0 = (W + Math.sqrt(Math.max(0, W * W + B2))) / 2;
    return [b0, (r0 - r1) / 2, b0 ? -B2 / (4 * b0) : 0, a1, a2];
  };
  if (b.t === 'pk') return [at(f0)];   // a bell exact at its centre
  const C = [0.5, 0.65, 0.8, 1, 1.25, 1.6, 2, 2.6].map(k => at(f0 * k));
  C.push([(r0 + r1) / 2, (r0 - r1) / 2, 0, a1, a2]);   // (the 2-point form: a first-order section's own, the low-pass's)
  if (b.t === 'hp' && s.o === 2) { const k = r1 / 4; C.push([k, -2 * k, k, a1, a2]); }
  return C;
}
// the frequencies a band is fitted on: a log grid from 20 Hz to 20 kHz (or 0.47 fs), with each point's cos / sin
const GRID = {};
function gridOf(fs) {
  let g = GRID[fs]; if (g) return g; g = GRID[fs] = []; const top = Math.min(20000, fs * 0.47);
  for (let f = 20; f <= top * 1.0001; f *= Math.pow(top / 20, 1 / 63)) { const w = 2 * PI * f / fs; g.push([f, Math.cos(w), Math.sin(w), Math.cos(2 * w), Math.sin(2 * w)]); }
  return g;
}
const secDb = (c, g) => g.map(([, c1, s1, c2, s2]) => { const nr = c[0] + c[1] * c1 + c[2] * c2, ni = -(c[1] * s1 + c[2] * s2), dr = 1 + c[3] * c1 + c[4] * c2, di = -(c[3] * s1 + c[4] * s2); return 10 * Math.log10(Math.max(1e-30, (nr * nr + ni * ni) / (dr * dr + di * di))); });
/* a band's digital sections ([b0 b1 b2 a1 a2] each): each section in turn takes the candidate that brings the
   cascade so far closest to the analog cascade so far (the worst weighted dB difference: full weight where the curve
   is above −12 dB, a quarter down to −30 dB, none below) */
function bandCoefs(b, fs) {
  const S = sections(b), g = gridOf(fs), n = g.length, accA = new Float64Array(n), accD = new Float64Array(n), out = [];
  for (const s of S) {
    s.band = b; const C = candidates(s, fs);
    for (let i = 0; i < n; i++) accA[i] += 10 * Math.log10(Math.max(1e-30, s.m2(g[i][0])));
    let best = C[0], bd = null, be = Infinity;
    if (C.length > 1) for (const c of C) {
      const d = secDb(c, g); let e = 0;
      for (let i = 0; i < n; i++) { const a = accA[i]; if (a < -30) continue; const x = Math.abs(accD[i] + d[i] - a) * (a > -12 ? 1 : 0.25); if (x > e) e = x; }
      if (e < be) { be = e; best = c; bd = d; }
    }
    if (!bd) bd = secDb(best, g);
    for (let i = 0; i < n; i++) accD[i] += bd[i];
    out.push(best);
  }
  return out;
}
/* the bilinear form of a second-order section: its analog transfer function rebuilt from the band (numerator from the
   magnitude at DC, at the pole and towards infinity, which fixes it for these minimum-phase forms) */
function bilin(s, fs) {
  const b = s.band, f0 = b.f;
  // the analog section as polynomials in S = s/ω0 (ω0 = the band frequency): num n2 S² + n1 S + n0, den d2 S² + d1 S + d0
  let n2, n1, n0, d2, d1, d0; const A = Math.pow(10, b.g / 40), Q = b.q, sA = Math.sqrt(A), q = s.q;
  if (b.t === 'hp') { n2 = 1; n1 = 0; n0 = 0; d2 = 1; d1 = 1 / q; d0 = 1; }
  else if (b.t === 'lp') { n2 = 0; n1 = 0; n0 = 1; d2 = 1; d1 = 1 / q; d0 = 1; }
  else if (b.t === 'pk') { n2 = 1; n1 = A / Q; n0 = 1; d2 = 1; d1 = 1 / (A * Q); d0 = 1; }
  else if (b.t === 'ls') { n2 = A; n1 = A * sA / Q; n0 = A * A; d2 = A; d1 = sA / Q; d0 = 1; }
  else { n2 = A * A; n1 = A * sA / Q; n0 = A; d2 = 1; d1 = sA / Q; d0 = A; }
  // S → K (1 − z⁻¹) / (1 + z⁻¹), K = cot(π f0 / fs) prewarped at the band frequency
  const k = 1 / Math.tan(PI * clamp(f0, 1, fs * 0.49) / fs);
  const k2 = k * k, a0 = d2 * k2 + d1 * k + d0;
  return [(n2 * k2 + n1 * k + n0) / a0, 2 * (n0 - n2 * k2) / a0, (n2 * k2 - n1 * k + n0) / a0, 2 * (d0 - d2 * k2) / a0, (d2 * k2 - d1 * k + d0) / a0];
}
// a band's digital sections ([b0 b1 b2 a1 a2] each)
CS.mfxBandCoefs = bandCoefs;
// a biquad chain's magnitude at f (for the tests and the display of what is really heard)
CS.mfxCoefDb = (C, f, fs) => { const w = 2 * PI * f / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w); let m = 1; for (const c of C) { const nr = c[0] + c[1] * c1 + c[2] * c2, ni = -(c[1] * s1 + c[2] * s2), dr = 1 + c[3] * c1 + c[4] * c2, di = -(c[3] * s1 + c[4] * s2); m *= Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di)); } return dB(m); };

/* ---------------- FFT (radix 2, complex, in place) ---------------- */
const FT = {};
function fftTab(N) {
  if (FT[N]) return FT[N];
  const rev = new Uint32Array(N), c = new Float64Array(N / 2), s = new Float64Array(N / 2); let b = 0; while ((1 << b) < N) b++;
  for (let i = 0; i < N; i++) { let r = 0; for (let k = 0; k < b; k++) r |= ((i >> k) & 1) << (b - 1 - k); rev[i] = r; }
  for (let i = 0; i < N / 2; i++) { c[i] = Math.cos(2 * PI * i / N); s[i] = -Math.sin(2 * PI * i / N); }
  return (FT[N] = { rev, c, s });
}
function fft(re, im, inv) {
  const N = re.length, T = fftTab(N), rev = T.rev;
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1, st = N / len;
    for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
      const wr = T.c[k * st], wi = inv ? -T.s[k * st] : T.s[k * st], a = i + k, b = a + h;
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
}
CS.mfxFFT = fft;

/* ---------------- EQ ---------------- */
const LP_P = 512;   // the linear-phase convolution's partition
const linN = sr => (sr <= 50000 ? 16384 : sr <= 100000 ? 32768 : 65536);
// the FIR's partitions' spectra for one side's magnitude (mag(f) → linear): bins 0 … P of a 2P-point FFT, re / im
function kernelOf(magAt, sr) {
  const N = linN(sr), re = new Float64Array(N), im = new Float64Array(N);
  for (let k = 0; k <= N / 2; k++) { const m = magAt(k * sr / N); re[k] = m; if (k && k < N / 2) re[N - k] = m; }
  fft(re, im, true);   // zero-phase impulse (real, symmetric about 0)
  const h = new Float64Array(N), beta = 8;
  for (let n = 1; n < N; n++) { const j = (n + N / 2) % N; h[n] = re[j] * kaiser(n - 1, N - 1, beta); }   // centred at N/2, h[0] = 0: odd length N − 1, exact symmetry
  const P = LP_P, K = N / P, F = 2 * P, out = new Float32Array(K * (P + 1) * 2), r = new Float64Array(F), i2 = new Float64Array(F);
  for (let p = 0; p < K; p++) {
    r.fill(0); i2.fill(0); for (let n = 0; n < P; n++) r[n] = h[p * P + n];
    fft(r, i2, false); const o = p * (P + 1) * 2;
    for (let k = 0; k <= P; k++) { out[o + 2 * k] = r[k]; out[o + 2 * k + 1] = i2[k]; }
  }
  return out;
}
const eqKey = (eq, sr) => JSON.stringify([sr, eq.out, eq.bands.map(b => b.on ? [b.t, b.f, b.g, b.q, b.s, b.ch] : 0)]);
/* the linear-phase kernels for an EQ (computed on the page's thread or inline in an export, never on the sound's):
   { key, M, S } — M for the left / right (or mid), S for the side (null: the same) */
function eqKernel(eq, sr) {
  const ms = eq.bands.some(b => b.on && b.ch !== 'st'), g = lin(eq.out);
  const side = c => f => { let m = g; for (const b of eq.bands) if (b.on && (b.ch === 'st' || b.ch === c)) m *= bandMag(b, f); return m; };
  const M = kernelOf(side(ms ? 'm' : 'st'), sr), S = ms ? kernelOf(side('s'), sr) : null;
  return { key: eqKey(eq, sr), M, S, ms };
}
CS.mfxEqKernel = eqKernel; CS.mfxEqKey = eqKey;
class MasterEQ {
  constructor(sr, p) {
    this.sr = sr; this.lin = p.ph === 'lin'; this.p = p; this.bands = p.bands.map(b => ({ cur: Object.assign({}, b), sec: null, st: [[], []], n: 0 }));
    this.gOut = lin(p.out); this.gCur = this.gOut; this.ms = false;
    if (this.lin) {
      const N = linN(sr), P = LP_P; this.N = N; this.K = N / P; this.lat = P + N / 2;
      this.fdl = [new Float64Array(this.K * (P + 1) * 2), new Float64Array(this.K * (P + 1) * 2)]; this.fp = 0;
      this.inb = [new Float64Array(2 * P), new Float64Array(2 * P)]; this.fill = 0; this.outb = [new Float64Array(P), new Float64Array(P)];
      this.re = new Float64Array(2 * P); this.im = new Float64Array(2 * P); this.acc = new Float64Array((P + 1) * 8); this.kern = null; this.old = null; this.fade = 0;
      this.ident = this.identity();
    } else {
      // natural phase runs at 88.2 kHz or more (2× at 44.1 / 48 kHz): a matched biquad's shape near 20 kHz is then the
      // analog one to a tenth of a dB, even for a steep cut (at 1× a 36 dB/oct low-pass at 15 kHz would be 1 dB off)
      this.Q = sr < 88200 ? 2 : 1; this.fs = sr * this.Q; this.os = [new OS(this.Q), new OS(this.Q)]; this.lat = this.os[0].lat; this.tA = new Float64Array(0); this.tB = new Float64Array(0);
    }
    this.set(p, true);
  }
  // a kernel that passes the sound unchanged, delayed by N/2 (until the real one comes)
  identity() { const P = LP_P, k = new Float32Array(this.K * (P + 1) * 2), o = ((this.N / 2) / P) * (P + 1) * 2; for (let b = 0; b <= P; b++) k[o + 2 * b] = 1; return { key: 'id', M: k, S: null }; }
  reset() {
    for (const B of this.bands) for (const s of B.st) for (const q of s) q.reset();
    if (this.os) for (const o of this.os) o.reset();
    if (this.lin) { for (const f of this.fdl) f.fill(0); for (const b of this.inb) b.fill(0); for (const b of this.outb) b.fill(0); this.fill = 0; this.fade = 0; this.old = null; }
  }
  set(p, first) {
    this.p = p; this.gOut = lin(p.out); if (first) this.gCur = this.gOut;
    this.ms = p.bands.some(b => b.on && b.ch !== 'st');
    if (this.lin) { this.want = eqKey(p, this.sr); return; }
    p.bands.forEach((b, i) => { const B = this.bands[i]; B.tgt = b; if (first || b.t !== B.cur.t || b.s !== B.cur.s || b.on !== B.cur.on || b.ch !== B.cur.ch) { const was = B.cur; B.cur = Object.assign({}, b); if (!first && b.on && was.on && b.t === was.t) { B.cur.f = was.f; B.cur.g = was.g; B.cur.q = was.q; } this.make(B, true); } });
  }
  // a band's sections at its current (gliding) values; new filter states only when the number of sections changes
  make(B, fresh) {
    const C = B.cur.on ? bandCoefs(B.cur, this.fs) : [];
    if (fresh || !B.sec || B.sec.length !== C.length) { B.st = [C.map(c => new BQ(c.slice())), C.map(c => new BQ(c.slice()))]; }
    else for (let i = 0; i < C.length; i++) { B.st[0][i].c = C[i]; B.st[1][i].c = C[i]; }
    B.sec = C;
  }
  // the glide: each band's frequency (log), gain and Q (log) toward the set values, ~20 ms
  glide(n) {
    const a = 1 - Math.exp(-n / (0.02 * this.fs));
    for (const B of this.bands) {
      const c = B.cur, t = B.tgt; if (!t || !c.on) continue;
      if (c.f === t.f && c.g === t.g && c.q === t.q) continue;
      const lf = Math.log(c.f) + (Math.log(t.f) - Math.log(c.f)) * a, lq = Math.log(c.q) + (Math.log(t.q) - Math.log(c.q)) * a, g = c.g + (t.g - c.g) * a;
      c.f = Math.abs(lf - Math.log(t.f)) < 1e-4 ? t.f : Math.exp(lf); c.q = Math.abs(lq - Math.log(t.q)) < 1e-4 ? t.q : Math.exp(lq); c.g = Math.abs(g - t.g) < 1e-3 ? t.g : g;
      this.make(B, false);
    }
  }
  setKernel(k) { if (!this.lin || !k || k.key !== this.want) return; if (this.kern) { this.old = this.kern; this.fade = LP_P * 4; } this.kern = k; }
  process(L, R, n) {
    if (this.lin) { this.conv(L, R, n); return; }
    const ms = this.ms, Q = this.Q, m = n * Q, U = this.os[0].up(L, n), V = this.os[1].up(R, n);
    if (this.tA.length < m) { this.tA = new Float64Array(m); this.tB = new Float64Array(m); }
    const X = this.tA, Y = this.tB;
    for (let o = 0; o < m; o += 32) {
      const k = Math.min(32, m - o); this.glide(k);
      const g0 = this.gCur, g1 = this.gOut; this.gCur = g1;
      for (let i = o; i < o + k; i++) {
        let a = U[i], b = V[i]; if (ms) { const M = (a + b) * 0.5, S = (a - b) * 0.5; a = M; b = S; }
        for (const B of this.bands) {
          if (!B.cur.on) continue; const ch = B.cur.ch, s0 = B.st[0], s1 = B.st[1];
          if (ch !== 's') for (let j = 0; j < s0.length; j++) a = s0[j].run(a);
          if (ch !== 'm') for (let j = 0; j < s1.length; j++) b = s1[j].run(b);
        }
        const g = g0 + (g1 - g0) * (i - o + 1) / k;
        if (ms) { X[i] = (a + b) * g; Y[i] = (a - b) * g; } else { X[i] = a * g; Y[i] = b * g; }
      }
    }
    this.os[0].down(X, n, L); this.os[1].down(Y, n, R);
  }
  // the linear-phase EQ: uniformly partitioned overlap-save convolution, both sides in one complex FFT
  conv(L, R, n) {
    const P = LP_P, F = 2 * P, ms = this.ms;
    for (let i = 0; i < n; i++) {
      let a = L[i], b = R[i]; if (ms) { const M = (a + b) * 0.5, S = (a - b) * 0.5; a = M; b = S; }
      const f = this.fill; this.inb[0][P + f] = a; this.inb[1][P + f] = b;
      let ya = this.outb[0][f], yb = this.outb[1][f];
      if (ms) { L[i] = ya + yb; R[i] = ya - yb; } else { L[i] = ya; R[i] = yb; }
      if (++this.fill === P) { this.fill = 0; this.block(); }
    }
    void F;
  }
  block() {
    const P = LP_P, F = 2 * P, re = this.re, im = this.im, A = this.inb[0], B = this.inb[1], K = this.K, W = (P + 1) * 2;
    for (let k = 0; k < F; k++) { re[k] = A[k]; im[k] = B[k]; }
    for (let k = 0; k < P; k++) { A[k] = A[k + P]; B[k] = B[k + P]; }
    fft(re, im, false);
    // the two real signals' spectra from the one complex one, into the delay line's newest slot
    const fp = this.fp = (this.fp + K - 1) % K, Xa = this.fdl[0], Xb = this.fdl[1], o = fp * W;
    for (let k = 0; k <= P; k++) {
      const j = (F - k) % F, zr = re[k], zi = im[k], cr = re[j], ci = -im[j];
      Xa[o + 2 * k] = (zr + cr) * 0.5; Xa[o + 2 * k + 1] = (zi + ci) * 0.5;
      Xb[o + 2 * k] = (zi - ci) * 0.5; Xb[o + 2 * k + 1] = -(zr - cr) * 0.5;
    }
    const kern = this.kern || this.ident, acc = this.acc;
    this.mac(kern, acc, 0);
    if (this.old && this.fade > 0) this.mac(this.old, acc, 2 * W);
    // back to one complex spectrum (a + i b) and its inverse
    const both = this.old && this.fade > 0;
    for (let k = 0; k <= P; k++) {
      const ar = acc[2 * k], ai = acc[2 * k + 1], br = acc[W + 2 * k], bi = acc[W + 2 * k + 1];
      re[k] = ar - bi; im[k] = ai + br;
      if (k && k < P) { re[F - k] = ar + bi; im[F - k] = -ai + br; }
    }
    fft(re, im, true);
    let ra = null, rb = null;
    if (both) {
      ra = new Float64Array(re); rb = new Float64Array(im);
      for (let k = 0; k <= P; k++) { const ar = acc[2 * W + 2 * k], ai = acc[2 * W + 2 * k + 1], br = acc[3 * W + 2 * k], bi = acc[3 * W + 2 * k + 1]; re[k] = ar - bi; im[k] = ai + br; if (k && k < P) { re[F - k] = ar + bi; im[F - k] = -ai + br; } }
      fft(re, im, true);
    }
    const oa = this.outb[0], ob = this.outb[1], g = 1;
    for (let k = 0; k < P; k++) {
      if (both) { const t = Math.min(1, (LP_P * 4 - this.fade + k) / (LP_P * 4)), w = 0.5 - 0.5 * Math.cos(PI * t); oa[k] = (ra[P + k] * w + re[P + k] * (1 - w)) * g; ob[k] = (rb[P + k] * w + im[P + k] * (1 - w)) * g; }
      else { oa[k] = re[P + k] * g; ob[k] = im[P + k] * g; }
    }
    if (both) { this.fade -= P; if (this.fade <= 0) this.old = null; }
  }
  // Σ over the partitions: the newest input spectrum × the first part of the kernel, … (a: M kernel, b: S or M)
  mac(kern, acc, at) {
    const P = LP_P, K = this.K, W = (P + 1) * 2, Xa = this.fdl[0], Xb = this.fdl[1], HM = kern.M, HS = kern.S || kern.M;
    for (let k = at; k < at + 2 * W; k++) acc[k] = 0;
    for (let p = 0; p < K; p++) {
      const xo = ((this.fp + p) % K) * W, ho = p * W;
      for (let k = 0; k < W; k += 2) {
        const xr = Xa[xo + k], xi = Xa[xo + k + 1], hr = HM[ho + k], hi = HM[ho + k + 1]; acc[at + k] += xr * hr - xi * hi; acc[at + k + 1] += xr * hi + xi * hr;
        const yr = Xb[xo + k], yi = Xb[xo + k + 1], sr = HS[ho + k], si = HS[ho + k + 1]; acc[at + W + k] += yr * sr - yi * si; acc[at + W + k + 1] += yr * si + yi * sr;
      }
    }
  }
}

/* ---------------- compressor ---------------- */
// the static curve: the gain reduction (dB, ≥ 0) at a detector level x (dB), threshold T, ratio R, knee W (dB)
function staticGR(x, T, R, W) { const d = x - T, s = 1 - 1 / R; if (2 * d < -W) return 0; if (W > 0 && 2 * Math.abs(d) <= W) { const u = d + W / 2; return s * u * u / (2 * W); } return s * d; }
function softMin(a, b, k) { if (a <= b - k / 2) return a; if (a >= b + k / 2) return b; const u = a - b + k / 2; return a - u * u / (2 * k); }
// the compressor's static curve for a parameter set: the reduction (dB, ≥ 0) at a detector level x (dB), and the make-up
CS.mfxCompGR = (c, x) => { let g = staticGR(x, c.thr, c.ratio, c.knee); if (c.relax) g = g / (1 + (c.relax / 100) * g / 10); if (c.grl > 0) g = softMin(g, c.grl, 2); return g; };
CS.mfxCompMk = c => c.gain + (c.auto ? 0.5 * CS.mfxCompGR(c, 0) : 0);
class CompSide {   // one parameter set's side chain filters and its detector state
  constructor() { this.hp = new BQ(); this.em = new BQ(); this.hp2 = new BQ(); this.em2 = new BQ(); this.y1 = 0; this.y = 0; this.lf = 0; this.dc = 0; this.lf2 = 0; this.dc2 = 0; this.gr = 0; }
  reset() { for (const f of [this.hp, this.em, this.hp2, this.em2]) f.reset(); this.y1 = this.y = this.lf = this.dc = this.lf2 = this.dc2 = 0; }
}
/* [12-20] the full compressor (MasterComp.full): one channel's side chain (its filters, the RMS, the three bands) and
   its character's states */
class CompCh {
  constructor() { this.hp = new BQ(); this.em = new BQ(); this.sc = [new BQ(), new BQ(), new BQ(), new BQ()]; this.lo = new BQ(); this.hi = new BQ(); this.reset(); }
  reset() { for (const f of [this.hp, this.em, this.lo, this.hi, ...this.sc]) f.reset(); this.ms = 0; this.b0 = this.b1 = this.b2 = 0; this.lf = 0; this.dc = 0; this.bl = 0; this.sp = 0; }
}
// one detector's state (the reduction, its hold, the second envelope, the smoothing, the memory, the transients, the auto threshold)
class CompDet {
  constructor() { this.reset(); }
  reset() { this.y1 = 0; this.y = 0; this.hc = 0; this.z1 = 0; this.z = 0; this.sm = 0; this.M = 0; this.eF = 0; this.eS = 0; this.L = 0; this.off = 0; this.G = 0; this.n = 0; }
}
const SPN = 32, SPS = 8;   // the timing tables: speed 2^((k − 32) / 8), k 0 … 64 (1/16 … 16 ×)
// a timing table's value at a speed (log2): between its points
function spAt(T, l) { let u = SPN + l * SPS; if (u <= 0) return T[0]; if (u >= 2 * SPN) return T[2 * SPN]; const i = Math.floor(u), f = u - i; return T[i] + f * (T[i + 1] - T[i]); }
CS.MFX_spAt = spAt;
// the static curve with upward compression (gain in dB: positive a reduction, negative a lift)
function upGR(c, x, xg) {   // xg: the gate's level (a held peak, so the lift does not drop at each zero crossing)
  if (!(c.up > 0)) return 0; let u = staticGR(-x, -c.uthr, c.urat, 6); u = softMin(u, c.up, 2);
  if (xg < -70) u *= clamp((xg + 90) / 20, 0, 1);   // (no lift for the silence)
  return u;
}
// the full compressor runs when anything past the first one's settings is in use (else the same samples as before)
const compExt = c => c.rms > 0 || c.hold > 0 || c.e2 > 0 || c.e2s > 0 || c.ldA !== 1 || c.ldR !== 1 || c.qtA !== 1 || c.qtR !== 1 || c.mem > 0 || c.tov !== 0 || c.mb || c.up > 0 || c.athr ||
  (c.chr !== 'off' && c.chr !== 'hygge') || (c.chr === 'hygge' && c.drv !== 50) || c.pre || c.sce.some(b => b.on);
const compLook = (p, sr) => Math.round((p.look || 0) / 1000 * sr);
const compFull = (p, sr) => compLook(p, sr) > 0 || p.gm || p.lnk !== (p.mode === 'st' ? 100 : 0) || p.lmax > 0 || compExt(p.p[0]) || (p.mode !== 'st' && compExt(p.p[1]));
CS.mfxCompFull = compFull;
class MasterComp {
  constructor(sr, p) {
    this.sr = sr; this.Q = p.q; this.fs = sr * p.q; this.os = [new OS(p.q), new OS(p.q)]; this.lat = this.os[0].lat;
    // the look-ahead: the sound waits D samples (a whole number at the outer rate) for its side chain
    this.D = compLook(p, sr); this.lat += this.D; this.dl = [new Delay(this.D * p.q), new Delay(this.D * p.q)];
    this.side = [new CompSide(), new CompSide()]; this.gr = [0, 0]; this.k = [{}, {}];
    this.ch = [new CompCh(), new CompCh()]; this.dt = [new CompDet(), new CompDet()]; this.gi = 0; this.go = 0;
    this.tA = new Float64Array(0); this.tB = new Float64Array(0); this.set(p);
  }
  reset() { for (const o of this.os) o.reset(); for (const s of this.side) s.reset(); for (const x of [...this.ch, ...this.dt, ...this.dl]) x.reset(); this.gi = this.go = 0; }
  set(p) {
    this.p = p; const fs = this.fs;
    this.full = compFull(p, this.sr);
    this.lnk = p.lnk / 100; this.lmax = p.lmax;
    [0, 1].forEach(i => {
      const c = p.p[p.link || p.mode === 'st' ? 0 : i], K = this.k[i], S = this.side[i], C = this.ch[i];
      K.thr = c.thr; K.R = c.ratio; K.W = c.knee; K.mix = c.mix / 100; K.relax = c.relax / 100; K.grl = c.grl; K.cv = c.curve / 100; K.hy = c.hygge; K.solo = c.solo;
      K.aA = c.att > 0 ? Math.exp(-1 / (c.att / 1000 * fs)) : 0; K.aR = Math.exp(-1 / (c.rel / 1000 * fs));
      K.dR = 10 / (2.302585 * c.rel / 1000 * fs);   // the linear release: 10 dB in the time the exponential takes to fall to 10 %
      const gc = x => { let g = staticGR(x, c.thr, c.ratio, c.knee); if (c.relax) g = g / (1 + (c.relax / 100) * g / 10); if (c.grl > 0) g = softMin(g, c.grl, 2); return g; };
      K.gc = gc; K.mk = c.gain + (c.auto ? 0.5 * gc(0) : 0);
      const hp = c.hpf > 0 ? rbj('hp', c.hpf, fs, 0.7071) : null, em = c.emT === 'emph' ? rbj('pk', c.emF, fs, 0.9, c.emG) : c.emT === 'dip' ? rbj('pk', c.emF, fs, 0.9, -c.emG) : c.emT === 'lp' ? rbj('lp', c.emF, fs, 0.7071) : null;
      K.hp = !!hp; K.em = !!em; if (hp) { S.hp.c = hp; S.hp2.c = hp; } if (em) { S.em.c = em; S.em2.c = em; }
      K.kLF = lp1(140, fs); K.kDC = lp1(6, fs);
      // ---- the full compressor's own
      K.up = c.up > 0; K.gcu = K.up ? ((x, xg) => gc(x) - upGR(c, x, xg)) : gc; K.kGt = Math.exp(-1 / (0.2 * fs));
      K.rms = c.rms / 100; K.kMS = 1 - Math.exp(-1 / (0.012 * fs)); K.hold = Math.round(c.hold / 1000 * fs);
      // the timing tables (the attack's coefficient, the release's and its linear step, at each speed)
      const TA = new Float64Array(2 * SPN + 1), TR = new Float64Array(2 * SPN + 1), TD = new Float64Array(2 * SPN + 1);
      for (let j = 0; j <= 2 * SPN; j++) { const v = Math.pow(2, (j - SPN) / SPS), at = c.att / v, rl = c.rel / v; TA[j] = at > 0 ? Math.exp(-1 / (at / 1000 * fs)) : 0; TR[j] = Math.exp(-1 / (rl / 1000 * fs)); TD[j] = 10 / (2.302585 * rl / 1000 * fs); }
      K.TA = TA; K.TR = TR; K.TD = TD;
      const r2 = c.rel + c.e2t; K.e2 = c.e2 / 100; K.aR2 = Math.exp(-1 / (r2 / 1000 * fs)); K.dR2 = 10 / (2.302585 * r2 / 1000 * fs); K.kSm = c.e2s > 0 ? 1 - Math.exp(-1 / (c.e2s / 1000 * fs)) : 1;
      K.lqA = Math.log2(c.qtA); K.llA = Math.log2(c.ldA); K.lqR = Math.log2(c.qtR); K.llR = Math.log2(c.ldR); K.ldX = c.ldX; K.lq = c.ldA !== 1 || c.ldR !== 1 || c.qtA !== 1 || c.qtR !== 1;
      K.mem = c.mem / 100; K.kM = 1 - Math.exp(-1 / (1.5 * fs));
      K.tov = c.tov / 100; K.tpk = c.tpk; K.kTf = 1 - Math.exp(-1 / (0.0005 * fs)); K.kTr = Math.exp(-1 / (0.03 * fs)); K.kTs = 1 - Math.exp(-1 / (0.04 * fs)); K.kTq = Math.exp(-1 / (0.25 * fs));
      K.athr = c.athr; K.kL = 1 - Math.exp(-1 / (3 * fs));
      K.mb = c.mb; if (c.mb) { C.lo.c = rbj('lp', c.x1, fs, 0.7071); C.hi.c = rbj('hp', c.x2, fs, 0.7071); }
      K.bw = c.bw.map(v => v / 100); K.br = c.br.map(v => v / 100); K.bl = c.bx.map(v => Math.log2(v));
      K.sc = c.sce.map((b, j) => { if (!b.on) return null; const q = rbj(b.t, b.f, fs, b.q, b.g); C.sc[j].c = q; return q; }).filter(Boolean).length ? c.sce.map(b => b.on) : null;
      K.chr = ['off', 'hygge', 'tube', 'diode', 'bright'].indexOf(c.chr); K.d = c.drv / 50; K.pre = c.pre;
      K.h1 = 0.3 * K.d; K.h2 = 0.05 * K.d; K.h3 = 0.012 * K.d;
      K.tk = 0.5 + 1.5 * K.d; K.tb = Math.tanh(K.tk * 0.25); K.tn = 1 / (K.tk * (1 - K.tb * K.tb));   // (the tube: tanh about a bias, its slope at 0 made 1)
      K.dk = 0.6 * K.d; K.bk = 1 + 1.5 * K.d; K.b2 = 0.08 * K.d; K.kB = lp1(3000, fs);
    });
    // the side chain's filters (one channel's own set: a stereo set filters both channels alike)
    for (const i of [0, 1]) { const K = this.k[p.mode === 'st' ? 0 : i], C = this.ch[i], S = this.side[p.mode === 'st' ? 0 : i]; if (K.hp) C.hp.c = S.hp.c; if (K.em) C.em.c = S.em.c; if (p.mode === 'st' && i === 1) { C.lo.c = this.ch[0].lo.c; C.hi.c = this.ch[0].hi.c; for (let j = 0; j < 4; j++) C.sc[j].c = this.ch[0].sc[j].c; } }
    this.kG = 1 - Math.exp(-1 / (1.0 * this.sr));
  }
  // the tube and the transformer (HYGGE): the low end rounds off a little (odd), a touch of the second harmonic
  hyg(x, S, K, k) {
    const lfk = k ? 'lf2' : 'lf', dck = k ? 'dc2' : 'dc';
    const lf = S[lfk] += K.kLF * (x - S[lfk]);
    const t = x + 0.3 * (Math.tanh(lf * 1.5) / 1.5 - lf);
    const q = t + 0.05 * t * t - 0.012 * t * t * t;
    S[dck] += K.kDC * (q - S[dck]); return q - S[dck];
  }
  // the gain reduction for a detector input: release branch then attack (decoupled peak detector in dB)
  det(S, K, a) {
    const x = dB(a), g = K.gc(x);
    let y1 = S.y1;
    if (g >= y1) y1 = g;
    else { const e = K.aR * y1 + (1 - K.aR) * g, l = Math.max(g, y1 - K.dR); y1 = Math.max(g, K.cv * e + (1 - K.cv) * l); }
    S.y1 = y1; S.y = K.aA * S.y + (1 - K.aA) * y1; return S.y;
  }
  /* ---- the full compressor ---- */
  // the character, one channel (C its states): HYGGE as above at drive 50 %, a biased tube, a diode, the highs' bright edge
  chr(x, C, K) {
    let q;
    if (K.chr === 1) { const lf = C.lf += K.kLF * (x - C.lf), t = x + K.h1 * (Math.tanh(lf * 1.5) / 1.5 - lf); q = t + K.h2 * t * t - K.h3 * t * t * t; }
    else if (K.chr === 2) q = (Math.tanh(K.tk * (x + 0.25)) - K.tb) * K.tn;
    else if (K.chr === 3) { const u = K.dk * x; q = x / Math.sqrt(1 + u * u); }
    else { const lo = C.bl += K.kB * (x - C.bl), hi = x - lo; q = lo + Math.tanh(K.bk * hi) / K.bk + K.b2 * hi * hi; }
    C.dc += K.kDC * (q - C.dc); return q - C.dc;
  }
  // one channel's side chain: the filters, then its level (peak, RMS, or the three bands); C.sp the bands' speed (log2)
  lvl(x, C, K) {
    let s = x; if (K.hp) s = C.hp.run(s); if (K.em) s = C.em.run(s);
    if (K.sc) for (let j = 0; j < 4; j++) if (K.sc[j]) s = C.sc[j].run(s);
    if (!K.mb) { let a = s < 0 ? -s : s; if (K.rms > 0) { C.ms += K.kMS * (s * s - C.ms); a += K.rms * (Math.sqrt(2 * C.ms) - a); } C.sp = 0; C.s = s; return a; }
    const lo = C.lo.run(s), hi = C.hi.run(s), mi = s - lo - hi, w = K.bw, r = K.br, k = K.kMS;
    C.b0 += k * (lo * lo - C.b0); C.b1 += k * (mi * mi - C.b1); C.b2 += k * (hi * hi - C.b2);
    const p0 = lo < 0 ? -lo : lo, p1 = mi < 0 ? -mi : mi, p2 = hi < 0 ? -hi : hi;
    const l0 = w[0] * (p0 + r[0] * (Math.sqrt(2 * C.b0) - p0)), l1 = w[1] * (p1 + r[1] * (Math.sqrt(2 * C.b1) - p1)), l2 = w[2] * (p2 + r[2] * (Math.sqrt(2 * C.b2) - p2));
    const e0 = l0 * l0, e1 = l1 * l1, e2 = l2 * l2, e = e0 + e1 + e2;
    C.sp = e > 1e-30 ? (e0 * K.bl[0] + e1 * K.bl[1] + e2 * K.bl[2]) / e : 0; C.s = s;
    return Math.sqrt(e);
  }
  // one detector: the level (a) to a reduction, with the timing's modifiers (sp: the bands' speed, log2)
  det2(D, K, a, sp) {
    let x = dB(a);
    if (K.athr) { if (a > 1e-5) D.n++; D.L += (D.n > 0 && 1 / D.n > K.kL ? 1 / D.n : K.kL) * (a * a - D.L);   // (from the first sound the mean of all so far, then 3 s: no burst at the start)
      const r = 10 * Math.log10(2 * D.L + 1e-30); if (r > -60) D.off = clamp(r + 20, -30, 30); x -= D.off; }
    let xg = x; if (K.up) { D.G = a > D.G ? a : D.G * K.kGt; xg = dB(D.G); }
    const g = K.gcu(x, xg);
    let lA = sp, lR = sp;
    if (K.lq) { const u = clamp((D.y1 - K.ldX) / 6 + 0.5, 0, 1); lA += K.lqA + u * (K.llA - K.lqA); lR += K.lqR + u * (K.llR - K.lqR); }
    if (K.mem > 0) { D.M += K.kM * (D.y1 - D.M); const u = clamp(D.M / 8, 0, 1) * K.mem; lA -= u; lR -= 1.585 * u; }
    if (K.tov !== 0) {
      D.eF = a > D.eF ? D.eF + (a - D.eF) * K.kTf : D.eF * K.kTr; D.eS = a > D.eS ? D.eS + (a - D.eS) * K.kTs : D.eS * K.kTq;
      if (D.eF > 1e-6) { const v = clamp((dB(D.eF) - dB(D.eS + 1e-9) - K.tpk) / 6, 0, 1) * K.tov; lA += 2 * v; lR += 2 * v; }
    }
    const aA = lA === 0 ? K.aA : spAt(K.TA, lA), aR = lR === 0 ? K.aR : spAt(K.TR, lR), dR = lR === 0 ? K.dR : spAt(K.TD, lR);   // (at the set speed: the set coefficients, the tables' middle)
    let y1 = D.y1;
    if (g >= y1) { y1 = g; D.hc = K.hold; }
    else if (D.hc > 0) D.hc--;
    else { const e = aR * y1 + (1 - aR) * g, l = Math.max(g, y1 - dR); y1 = Math.max(g, K.cv * e + (1 - K.cv) * l); }
    D.y1 = y1; D.y = aA * D.y + (1 - aA) * y1; let o = D.y;
    if (K.e2 > 0) {
      let z1 = D.z1; if (g >= z1) z1 = g; else { const e = K.aR2 * z1 + (1 - K.aR2) * g, l = Math.max(g, z1 - K.dR2); z1 = Math.max(g, K.cv * e + (1 - K.cv) * l); }
      D.z1 = z1; D.z = aA * D.z + (1 - aA) * z1; o += K.e2 * (D.z - o);
    }
    if (K.kSm < 1) { D.sm += K.kSm * (o - D.sm); o = D.sm; }
    return o;
  }
  process(L, R, n) {
    if (this.full) return this.processFull(L, R, n);
    const p = this.p, mode = p.mode, Q = this.Q, a = this.os[0].up(L, n), b = this.os[1].up(R, n), m = n * Q;
    if (this.tA.length < m) { this.tA = new Float64Array(m); this.tB = new Float64Array(m); }
    const A = this.tA, B = this.tB, K0 = this.k[0], K1 = this.k[1], S0 = this.side[0], S1 = this.side[1], scl = p.scl;
    let gr0 = this.gr[0], gr1 = this.gr[1];
    for (let i = 0; i < m; i++) {
      let x0 = a[i], x1 = b[i];
      if (mode === 'ms') { const M = (x0 + x1) * 0.5, S = (x0 - x1) * 0.5; x0 = M; x1 = S; }
      let s0 = x0, s1 = x1;
      if (K0.hp) s0 = S0.hp.run(s0); if (K0.em) s0 = S0.em.run(s0);
      if (mode === 'st') { if (K0.hp) s1 = S0.hp2.run(s1); if (K0.em) s1 = S0.em2.run(s1); }
      else { if (K1.hp) s1 = S1.hp.run(s1); if (K1.em) s1 = S1.em.run(s1); }
      let y0, y1;
      if (mode === 'st') { const lv = Math.max(Math.abs(s0), Math.abs(s1)); y0 = y1 = this.det(S0, K0, lv); }
      else { y0 = this.det(S0, K0, Math.abs(s0)); y1 = this.det(S1, K1, Math.abs(s1)); }
      if (y0 > gr0) gr0 = y0; if (y1 > gr1) gr1 = y1;
      if (scl) { x0 = s0; x1 = s1; }
      else {
        const K1b = mode === 'st' ? K0 : K1, g0 = lin(K0.mk - y0), g1 = lin(K1b.mk - y1);
        let w0 = x0 * g0, w1 = x1 * g1;
        if (K0.hy) w0 = this.hyg(w0, S0, K0, 0); if (K1b.hy) w1 = mode === 'st' ? this.hyg(w1, S0, K0, 1) : this.hyg(w1, S1, K1, 0);
        x0 = x0 + K0.mix * (w0 - x0); x1 = x1 + K1b.mix * (w1 - x1);
        if (mode !== 'st') { if (K0.solo && !K1.solo) x1 = mode === 'ms' ? 0 : x0; else if (K1.solo && !K0.solo) x0 = mode === 'ms' ? 0 : x1; }
      }
      if (mode === 'ms') { A[i] = x0 + x1; B[i] = x0 - x1; } else { A[i] = x0; B[i] = x1; }
    }
    this.gr[0] = gr0; this.gr[1] = gr1;
    this.os[0].down(A, n, L); this.os[1].down(B, n, R);
  }
  /* the full compressor: per channel side chains (filters, RMS or three bands), the look-ahead, the channel link (and
     its limit), the timing's modifiers, upward compression, the auto threshold, the character before or after the
     gain, the gain match */
  processFull(L, R, n) {
    const p = this.p, mode = p.mode, Q = this.Q, m = n * Q, gm = p.gm;
    if (gm) { let e = this.gi; const k = this.kG; for (let i = 0; i < n; i++) e += k * (L[i] * L[i] + R[i] * R[i] - e); this.gi = e; }
    const a = this.os[0].up(L, n), b = this.os[1].up(R, n);
    if (this.tA.length < m) { this.tA = new Float64Array(m); this.tB = new Float64Array(m); }
    const A = this.tA, B = this.tB, K0 = this.k[0], K1 = this.k[1], C0 = this.ch[0], C1 = this.ch[1], D0 = this.dt[0], D1 = this.dt[1], scl = p.scl;
    const st = mode === 'st', Kb = st ? K0 : K1, one = st && this.lnk === 1, lk = this.lnk, lmax = this.lmax, dl0 = this.dl[0], dl1 = this.dl[1];
    let gr0 = this.gr[0], gr1 = this.gr[1];
    for (let i = 0; i < m; i++) {
      let x0 = a[i], x1 = b[i];
      if (mode === 'ms') { const M = (x0 + x1) * 0.5, S = (x0 - x1) * 0.5; x0 = M; x1 = S; }
      const v0 = this.lvl(x0, C0, K0), v1 = this.lvl(x1, C1, Kb);
      let y0, y1;
      if (one) { const c = v1 > v0; y0 = y1 = this.det2(D0, K0, c ? v1 : v0, c ? C1.sp : C0.sp); }
      else {
        y0 = this.det2(D0, K0, v0, C0.sp); y1 = this.det2(D1, Kb, v1, C1.sp);
        if (lk > 0 || lmax > 0) { const mx = y0 > y1 ? y0 : y1; y0 += lk * (mx - y0); y1 += lk * (mx - y1); if (lmax > 0) { if (y0 < mx - lmax) y0 = mx - lmax; if (y1 < mx - lmax) y1 = mx - lmax; } }
      }
      if (y0 > gr0) gr0 = y0; if (y1 > gr1) gr1 = y1;
      const d0 = dl0.put(x0), d1 = dl1.put(x1);
      if (scl) { x0 = C0.s; x1 = C1.s; }
      else {
        const g0 = lin(K0.mk - y0), g1 = lin(Kb.mk - y1);
        let w0, w1;
        if (K0.chr > 0 && K0.pre) w0 = this.chr(d0, C0, K0) * g0; else { w0 = d0 * g0; if (K0.chr > 0) w0 = this.chr(w0, C0, K0); }
        if (Kb.chr > 0 && Kb.pre) w1 = this.chr(d1, C1, Kb) * g1; else { w1 = d1 * g1; if (Kb.chr > 0) w1 = this.chr(w1, C1, Kb); }
        x0 = d0 + K0.mix * (w0 - d0); x1 = d1 + Kb.mix * (w1 - d1);
        if (!st) { if (K0.solo && !K1.solo) x1 = mode === 'ms' ? 0 : x0; else if (K1.solo && !K0.solo) x0 = mode === 'ms' ? 0 : x1; }
      }
      if (mode === 'ms') { A[i] = x0 + x1; B[i] = x0 - x1; } else { A[i] = x0; B[i] = x1; }
    }
    this.gr[0] = gr0; this.gr[1] = gr1;
    this.os[0].down(A, n, L); this.os[1].down(B, n, R);
    // the gain match (listening): the output brought to the input's loudness (both over about a second)
    if (gm) { let e = this.go; const k = this.kG, gi = this.gi; for (let i = 0; i < n; i++) { e += k * (L[i] * L[i] + R[i] * R[i] - e); const g = e > 1e-12 ? clamp(Math.sqrt(gi / e), 0.1, 10) : 1; L[i] *= g; R[i] *= g; } this.go = e; }
  }
  meters() { const g = this.gr.slice(); this.gr[0] = this.gr[1] = 0; return g; }
}
// the compressor's static curve with upward compression (dB: positive a reduction, negative a lift), for the display
CS.mfxCompUp = (c, x) => upGR(c, x, x);

/* ---------------- limiter ---------------- */
/* true-peak detection: the points between samples by polyphase interpolation (windowed sinc). The meters and the
   slow and fast stages read 4 points a sample (ITU-R BS.1770); the safety stage before the ceiling reads with a far
   longer filter and a parabola between its points, so nothing between the samples gets past the ceiling (a short
   4× reading can be 0.7 dB low near the Nyquist frequency) */
function tpTab(P, T, cut, beta) {   // (P points a sample, T taps a phase): phase j is the point j/P after x[n − T/2]
  const d = T / 2, h = [];
  for (let j = 1; j < P; j++) {
    const t = new Float64Array(T); let s = 0;
    for (let k = 0; k < T; k++) { const u = d - k - j / P, r = u / (d + 1), x = u * cut; t[k] = (x === 0 ? 1 : Math.sin(PI * x) / (PI * x)) * i0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0(beta); s += t[k]; }
    for (let k = 0; k < T; k++) t[k] /= s; h.push(t);
  }
  return h;
}
const TP4 = tpTab(4, 16, 0.96, 8), TPF = tpTab(4, 192, 1, 12);
/* the first and the third point's filters are each other's mirror and the middle one is symmetric: summed over mirrored
   pairs of samples (the sum for the middle and the first two together, the difference for their split), half the
   multiplies */
function tpMirror(H) {
  const T = H[0].length, Hh = T / 2, tol = k => 1e-12 * (Math.abs(H[0][k]) + 1e-300);
  for (let k = 0; k < T; k++) if (Math.abs(H[0][k] - H[2][T - 1 - k]) > tol(k) || Math.abs(H[1][k] - H[1][T - 1 - k]) > 1e-12 * (Math.abs(H[1][k]) + 1e-300)) return null;
  const e = new Float64Array(Hh), q = new Float64Array(Hh), c = new Float64Array(Hh);
  for (let k = 0; k < Hh; k++) { const a = H[0][k], z = H[0][T - 1 - k]; e[k] = (a + z) / 2; q[k] = (a - z) / 2; c[k] = (H[1][k] + H[1][T - 1 - k]) / 2; }
  return { e, q, c };
}
const TP4_M = tpMirror(TP4), TPF_M = tpMirror(TPF);
const TPD = 8;   // the 4-point reading's delay (input samples)
class TP {
  constructor(fine, near) {
    this.fine = !!fine; this.near = near || 0; this.h = fine ? TPF : TP4; this.T = this.h[0].length; this.d = this.T / 2; this.b = new Float64Array(this.T * 2); this.i = 0; this.v = new Float64Array(5);
    this.m = fine ? TPF_M : TP4_M;
  }
  reset() { this.b.fill(0); this.i = 0; }
  // the three points between x[n−d] and x[n−d+1], into v[1..3]
  pts(b, i, v) {
    const M = this.m;
    if (!M) { const H = this.h, T = this.T; for (let p = 0; p < 3; p++) { const t = H[p]; let s = 0; for (let k = 0; k < T; k++) s += t[k] * b[i + k]; v[p + 1] = s; } return; }
    const e = M.e, q = M.q, c = M.c, Hh = e.length; let P = 0, D = 0, C = 0;
    for (let k = 0, u = i, w = i + this.T - 1; k < Hh; k++, u++, w--) { const x = b[u], y = b[w], S = x + y; P += e[k] * S; D += q[k] * (x - y); C += c[k] * S; }
    v[1] = P + D; v[2] = C; v[3] = P - D;
  }
  /* the largest of |x[n−d]| and the points between x[n−d] and x[n−d+1] (d: 8; the fine one 96): with the reading
     before it, everything that touches sample n − d (its own value and the stretches either side). The fine one
     reads 4 points with a long filter (flat almost to the Nyquist frequency) and finds the top between them by a
     parabola (a 4×-sampled band-limited wave is smooth enough for that to be exact to ~0.01 dB) */
  run(x) {
    const b = this.b, T = this.T; let i = this.i - 1; if (i < 0) i += T; this.i = i; b[i] = b[i + T] = x;
    const d = this.d, v = this.v; let m = Math.abs(b[i + d]);
    if (!this.fine) { this.pts(b, i, v); for (let p = 1; p < 4; p++) { const a = v[p] < 0 ? -v[p] : v[p]; if (a > m) m = a; } return m; }
    const x1 = b[i + d - 1]; if (Math.abs(x1) > m) m = Math.abs(x1);
    if (m < this.near * 0.6) return m;   // (far below the ceiling no stretch between samples can reach it)
    v[0] = b[i + d]; v[4] = x1;
    this.pts(b, i, v);
    for (let j = 1; j < 4; j++) {
      const y0 = v[j], sg = y0 < 0 ? -1 : 1, a = sg * v[j - 1], c = sg * y0, e = sg * v[j + 1];
      if (c >= a && c >= e) { const den = a - 2 * c + e, pk = den < 0 ? c - 0.125 * (a - e) * (a - e) / den : c; if (pk > m) m = pk; }
      else if (c > m) m = c;
    }
    return m;
  }
}
CS.MFX_TP = TP;
/* a look-ahead gain computer (log gain ≤ 0): sliding minimum over L samples, then the release (toward 0, ×ra a
   sample), then two box filters whose lengths add up to L + 1. Its output for an input at sample p comes L − 1 samples
   later and is never above the input there; it is delayed further to line up with D (≥ L − 1) */
class LA {
  constructor(L, ra, D, v0) {
    L = Math.max(1, L | 0); this.L = L; this.ra = ra; this.D = Math.max(D, L - 1);
    this.qv = new Float64Array(L + 1); this.qi = new Float64Array(L + 1); this.qh = 0; this.qt = 0; this.n = 0;
    this.L1 = Math.ceil((L + 1) / 2); this.L2 = L + 1 - this.L1;
    v0 = v0 || 0; this.r = -v0;
    this.b1 = new Float64Array(this.L1).fill(v0); this.s1 = v0 * this.L1; this.i1 = 0;
    this.b2 = new Float64Array(this.L2).fill(v0); this.s2 = v0 * this.L2; this.i2 = 0;
    this.dl = new Delay(this.D - (L - 1)); this.dl.b.fill(v0); this.k = 0;
  }
  run(g) {
    const L = this.L, n = this.n++, qv = this.qv, qi = this.qi, C = L + 1;
    // the deque: values rising from head to tail
    while (this.qt !== this.qh) { const j = this.qt === 0 ? C - 1 : this.qt - 1; if (qv[j] >= g) this.qt = j; else break; }
    qv[this.qt] = g; qi[this.qt] = n; if (++this.qt === C) this.qt = 0;
    while (qi[this.qh] <= n - L) if (++this.qh === C) this.qh = 0;
    const m = qv[this.qh];
    let r = this.r * this.ra; if (-m > r) r = -m; this.r = r;
    const v = -r;
    this.s1 += v - this.b1[this.i1]; this.b1[this.i1] = v; if (++this.i1 === this.L1) this.i1 = 0;
    const a = this.s1 / this.L1;
    this.s2 += a - this.b2[this.i2]; this.b2[this.i2] = a; if (++this.i2 === this.L2) this.i2 = 0;
    if (++this.k >= 4096) { this.k = 0; let s = 0; for (const x of this.b1) s += x; this.s1 = s; s = 0; for (const x of this.b2) s += x; this.s2 = s; }   // (no drift)
    return this.dl.put(Math.min(0, this.s2 / this.L2));
  }
}
CS.MFX_LA = LA;
// the fast stage's need, with Fast Above: the gain on what lies above the low band that brings y to the threshold T
function limNeed(y, l, T) { const s = y + 0 >= 0 ? 1 : -1, h = y - l; if (Math.abs(y) <= T || !h) return 1; return clamp((s * T - l) / h, 0, 1); }
class MasterLim {
  constructor(sr, p) {
    this.sr = sr; const ms = x => Math.max(1, Math.round(x / 1000 * sr));
    this.Ls = ms(5); this.Df = ms(10); this.Lz = ms(1);
    this.os = [new OS(p.os), new OS(p.os)]; this.osQ = p.os;
    this.tpS = [new TP(), new TP()]; this.tpF = [new TP(), new TP()]; this.tpZ = [new TP(true), new TP(true)];
    // the stages' delays: the slow (TP + its window), the fast (TP + up to 10 ms), the clipper's oversampling, the safety (TP + 1 ms)
    const dS = TPD + this.Ls - 1, dF = TPD + this.Df, dZ = TPF[0].length / 2 + this.Lz - 1;
    this.dS = dS; this.dF = dF; this.dZ = dZ; this.lat = dS + dF + this.os[0].lat + dZ;
    this.aS = [new Delay(dS), new Delay(dS)]; this.aF = [new Delay(dF), new Delay(dF)]; this.aFl = [new Delay(dF), new Delay(dF)]; this.aZ = [new Delay(dZ), new Delay(dZ)];
    this.dIn = [new Delay(this.lat), new Delay(this.lat)];
    this.pv = this.pvF = this.pvZ = 0;   // (the previous reading: a peak between two samples counts for both)
    this.wDel2 = [new Delay(dS), new Delay(dS), new Delay(dS), new Delay(dS)];
    this.reqDl = new Delay(TPD);
    this.tA = new Float64Array(0); this.tB = new Float64Array(0);
    this.m = { s: 0, f: 0, c: 0, inp: [0, 0], out: [0, 0] };
    // the full limiter's own (processFull): each side's readings and release, the fast stage's need delayed for each, the transients' listen
    this.F = { pv: [0, 0], pvF: [0, 0], rm: [0, 0], rf: [0, 0], rs: [0, 0], hc: [0, 0], ts: 0 };
    this.rqD = [new Delay(TPD), new Delay(TPD)]; this.trDl = new Delay(this.lat); this.tTr = new Float64Array(0);
    this.set(p, true);
  }
  reset() {
    this.set(this.p, true); for (const o of this.os) o.reset(); for (const a of [this.tpS, this.tpF, this.tpZ, this.aS, this.aF, this.aFl, this.aZ, this.dIn, this.wDel2, this.rqD]) for (const x of a) x.reset(); this.reqDl.reset(); this.trDl.reset(); this.pv = this.pvF = this.pvZ = 0;
    const F = this.F; F.pv.fill(0); F.pvF.fill(0); F.rm.fill(0); F.rf.fill(0); F.rs.fill(0); F.hc.fill(0); F.ts = 0;
  }
  set(p, fresh) {
    const sr = this.sr, old = this.p; this.p = p;
    this.gIn = lin(p.gain); this.C = lin(p.out); this.lnC = Math.log(this.C); for (const t of this.tpZ) t.near = this.C * 0.7;
    // the safety stage aims a hair under the ceiling: the gain's own movement bends the wave between samples a little
    this.Cz = this.C * (p.tp ? lin(-0.08) : 1); this.lnCz = Math.log(this.Cz);
    this.clipDb = p.clip; this.balDb = p.bal / 100 * 8; this.tFastDb = p.tFast / 100 * 8; this.tClipDb = p.tClip / 100 * 4;
    const rs = x => Math.exp(-1 / (x / 1000 * sr));
    this.aRel = rs(p.rel); this.aFr = rs(50); this.aSlow = rs(Math.max(p.rel, 500)); this.cAtk = 1 - rs(400); this.auto = p.auto / 100;
    if (fresh || !old || old.x1 !== p.x1 || old.x2 !== p.x2) { this.xo = [[new BQ(rbj('lp', p.x1, sr, 0.7071)), new BQ(rbj('lp', p.x1, sr, 0.7071))], [new BQ(rbj('lp', p.x2, sr, 0.7071)), new BQ(rbj('lp', p.x2, sr, 0.7071))]]; this.env = [0, 0, 0]; }
    if (fresh || !old || old.fa !== p.fa) this.fa = p.fa > 0 ? [[new BQ(rbj('lp', p.fa, sr, 0.7071)), new BQ(rbj('lp', p.fa, sr, 0.7071))], [new BQ(rbj('lp', p.fa, sr, 0.7071)), new BQ(rbj('lp', p.fa, sr, 0.7071))]] : null;
    if (fresh || !old || old.ca !== p.ca) this.ca = p.ca > 0 ? [new BQ(rbj('hp', p.ca, sr * this.osQ, 0.7071)), new BQ(rbj('hp', p.ca, sr * this.osQ, 0.7071))] : null;
    // the fast stage's six computers (low / mid / high, normal and transient), the slow one, the safety one
    const ms = x => Math.max(1, Math.round(x / 1000 * sr) + 1), key = JSON.stringify([p.la, p.lt]);
    if (fresh || this.fkey !== key) {
      const v = this.fc ? this.fc.map(c => -c.r) : null; this.fkey = key;
      this.fc = [0, 1, 2, 3, 4, 5].map(i => { const L = Math.min(this.Df + 1, ms(i < 3 ? p.la[i] : p.lt[i - 3])); return new LA(L, rs(Math.max(2, 3 * L / sr * 1000)), this.Df, v ? v[i] : 0); });
      const v2 = this.fc2 ? this.fc2.map(c => -c.r) : v;   // (the right side's six: the full limiter's)
      this.fc2 = [0, 1, 2, 3, 4, 5].map(i => { const L = Math.min(this.Df + 1, ms(i < 3 ? p.la[i] : p.lt[i - 3])); return new LA(L, rs(Math.max(2, 3 * L / sr * 1000)), this.Df, v2 ? v2[i] : 0); });
    }
    if (fresh) { this.sc = new LA(this.Ls, 0, this.Ls - 1); this.sc2 = new LA(this.Ls, 0, this.Ls - 1); this.zc = new LA(this.Lz, rs(8), this.Lz - 1); this.rm = this.rf = this.rs = 0; this.eF = this.eS = 0; }
    // the full limiter: any of the link, the release's shape, the transients' softening, filter or listen moved from where it was
    this.full = p.lkT < 100 || p.lkR < 100 || p.rCv < 100 || p.rHold > 0 || p.tSoft > 0 || p.tHp > 0 || p.tLsn;
    this.kT = p.lkT / 100; this.kR = p.lkR / 100; this.cv = p.rCv / 100; this.dRl = 10 * LN10_20 / (p.rel / 1000 * sr); this.Hd = Math.round(p.rHold / 1000 * sr); this.aHold = rs(p.rel * 8);
    this.kSo = p.tSoft > 0 ? 1 - Math.exp(-1 / (p.tSoft / 2 / 1000 * sr)) : 1;
    if (fresh || !old || old.tHp !== p.tHp) this.th = p.tHp > 0 ? [new BQ(rbj('hp', p.tHp, sr, 0.7071)), new BQ(rbj('hp', p.tHp, sr, 0.7071))] : null;
    this.tAt = 1 - Math.exp(-1 / (0.0003 * sr)); this.tRf = Math.exp(-1 / (p.tDur / 1000 * sr)); this.tSa = 1 - Math.exp(-1 / (0.02 * sr)); this.tSr = Math.exp(-1 / (0.15 * sr));
    this.eAt = 1 - Math.exp(-1 / (0.0002 * sr)); this.eRl = Math.exp(-1 / (0.006 * sr));
    this.boost = 1 + p.tBoost / 25;
  }
  process(L, R, n) {
    if (this.full) return this.processFull(L, R, n);
    const p = this.p, sr = this.sr, C = this.C, lnC = this.lnC, M = this.m;
    if (this.tA.length < n) { this.tA = new Float64Array(n); this.tB = new Float64Array(n); }
    const A = this.tA, B = this.tB;
    for (let i = 0; i < n; i++) {
      const x0 = L[i] * this.gIn, x1 = R[i] * this.gIn;
      // --- detection: the level (true peak, or the sample), the bands, the transients
      let lv = p.tp ? Math.max(this.tpS[0].run(x0), this.tpS[1].run(x1)) : (this.tpS[0].run(x0), this.tpS[1].run(x1), Math.max(Math.abs(this.tpS[0].b[this.tpS[0].i + TPD]), Math.abs(this.tpS[1].b[this.tpS[1].i + TPD])));
      const lvI = lv; if (this.pv > lv) lv = this.pv; this.pv = lvI;
      const mono = (x0 + x1) * 0.5, lo = this.xo[0][1].run(this.xo[0][0].run(mono)), lm = this.xo[1][1].run(this.xo[1][0].run(mono)), E = this.env, eAt = this.eAt, eRl = this.eRl;
      const b0 = Math.abs(lo), b1 = Math.abs(lm - lo), b2 = Math.abs(mono - lm);   // (no arrays made a sample: the sound's thread)
      E[0] = b0 > E[0] ? E[0] + (b0 - E[0]) * eAt : E[0] * eRl; E[1] = b1 > E[1] ? E[1] + (b1 - E[1]) * eAt : E[1] * eRl; E[2] = b2 > E[2] ? E[2] + (b2 - E[2]) * eAt : E[2] * eRl;
      const tot = E[0] + E[1] + E[2];
      const am = Math.max(Math.abs(x0), Math.abs(x1));
      this.eF = am > this.eF ? this.eF + (am - this.eF) * this.tAt : this.eF * this.tRf;
      this.eS = am > this.eS ? this.eS + (am - this.eS) * this.tSa : this.eS * this.tSr;
      let tr = 0; if (this.eF > 1e-6) { const d = (dB(this.eF) - dB(this.eS + 1e-9) - p.tThr) / 6 * this.boost; tr = clamp(d, 0, 1); }
      // (the weights and the transient amount travel with the samples through the slow stage, up to the detection delay)
      const w0 = tot > 1e-9 ? E[0] / tot : 0, w1 = tot > 1e-9 ? E[1] / tot : 1, w2 = tot > 1e-9 ? E[2] / tot : 0;
      // --- the slow stage: its threshold above the fast one's target by the balance (more for transients)
      const T0 = lnC + (this.clipDb + tr * this.tClipDb) * LN10_20;
      const Ts = T0 + (this.balDb + tr * this.tFastDb) * LN10_20;
      const dmd = lv > 0 ? Math.max(0, Math.log(lv) - Ts) : 0;   // demand (log, ≥ 0)
      // the slow stage's release: manual (exponential) and program-dependent (fast and slow envelopes), mixed by auto
      this.rm = Math.max(dmd, this.rm * this.aRel); this.rf = Math.max(dmd, this.rf * this.aFr);
      this.rs = dmd > this.rs ? this.rs + (dmd - this.rs) * this.cAtk : this.rs * this.aSlow;
      const rel = this.rm * (1 - this.auto) + Math.max(this.rf, this.rs) * this.auto;
      const gS = this.sc.run(-Math.max(dmd, rel));
      // the delayed weights and transient (to sample p − dS), for the fast stage
      const wd0 = this.wDel2[0].put(w0), wd1 = this.wDel2[1].put(w1), wd2 = this.wDel2[2].put(w2), trd = this.wDel2[3].put(tr), T0d = lnC + (this.clipDb + trd * this.tClipDb) * LN10_20;
      const eg = Math.exp(gS); if (-gS > M.s) M.s = -gS;
      let y0 = this.aS[0].put(x0) * eg, y1 = this.aS[1].put(x1) * eg;
      // --- the fast stage: the gain the next peak needs, shared out to the bands' computers by the weights
      let req;
      let lo0 = 0, lo1 = 0;
      if (this.fa) {
        lo0 = this.fa[0][1].run(this.fa[0][0].run(y0)); lo1 = this.fa[1][1].run(this.fa[1][0].run(y1));
        const T = Math.exp(T0d);
        req = Math.log(Math.max(1e-9, Math.min(limNeed(y0, lo0, T), limNeed(y1, lo1, T)))); this.tpF[0].run(y0); this.tpF[1].run(y1); req = this.reqDl.put(req);
      } else {
        let fl = p.tp ? Math.max(this.tpF[0].run(y0), this.tpF[1].run(y1)) : (this.tpF[0].run(y0), this.tpF[1].run(y1), Math.max(Math.abs(this.tpF[0].b[this.tpF[0].i + TPD]), Math.abs(this.tpF[1].b[this.tpF[1].i + TPD])));
        const fI = fl; if (this.pvF > fl) fl = this.pvF; this.pvF = fI;
        req = fl > 0 ? Math.min(0, T0d - Math.log(fl)) : 0;
      }
      const td = trd; let gF = 0;
      const fc = this.fc, r0 = req * (1 - td), r1 = req * td;
      gF += fc[0].run(r0 * wd0); gF += fc[3].run(r1 * wd0); gF += fc[1].run(r0 * wd1); gF += fc[4].run(r1 * wd1); gF += fc[2].run(r0 * wd2); gF += fc[5].run(r1 * wd2);
      if (-gF > M.f) M.f = -gF;
      const ef = Math.exp(gF), d0 = this.aF[0].put(y0), d1 = this.aF[1].put(y1);
      if (this.fa) { const l0 = this.aFl[0].put(lo0), l1 = this.aFl[1].put(lo1); A[i] = l0 + (d0 - l0) * ef; B[i] = l1 + (d1 - l1) * ef; }
      else { A[i] = d0 * ef; B[i] = d1 * ef; }
    }
    this.tail(L, R, n, null);
  }
  /* the full limiter (Uni-L's link and release): each side read on its own and its slow stage's demand mixed with the
     linked one by the release link, its fast stage's need by the transient link (the low band's linked, Linked Lows);
     the release shaped (exponential ↔ linear in dB, a soft hold), the transients' detector filtered and softened */
  processFull(L, R, n) {
    const p = this.p, lnC = this.lnC, M = this.m, F = this.F, kR = this.kR, kT = this.kT, cv = this.cv, shp = cv < 1 || this.Hd > 0;
    if (this.tA.length < n) { this.tA = new Float64Array(n); this.tB = new Float64Array(n); }
    if (this.tTr.length < n) this.tTr = new Float64Array(n);
    const A = this.tA, B = this.tB, TR = this.tTr, SC = [this.sc, this.sc2], FC = [this.fc, this.fc2], V = this.V || (this.V = new Float64Array(10));
    const yv = V.subarray(0, 2), lov = V.subarray(2, 4), nd = V.subarray(4, 6), fv = V.subarray(6, 8), r = V.subarray(8, 10);   // (no arrays made a sample)
    for (let i = 0; i < n; i++) {
      const x0 = L[i] * this.gIn, x1 = R[i] * this.gIn;
      // --- detection: each side's level (true peak, or the sample), the bands, the transients
      const t0 = this.tpS[0].run(x0), t1 = this.tpS[1].run(x1);
      let l0 = p.tp ? t0 : Math.abs(this.tpS[0].b[this.tpS[0].i + TPD]), l1 = p.tp ? t1 : Math.abs(this.tpS[1].b[this.tpS[1].i + TPD]);
      const i0 = l0, i1 = l1; if (F.pv[0] > l0) l0 = F.pv[0]; if (F.pv[1] > l1) l1 = F.pv[1]; F.pv[0] = i0; F.pv[1] = i1;
      const lvL = Math.max(l0, l1);
      const mono = (x0 + x1) * 0.5, lo = this.xo[0][1].run(this.xo[0][0].run(mono)), lm = this.xo[1][1].run(this.xo[1][0].run(mono)), E = this.env, eAt = this.eAt, eRl = this.eRl;
      const b0 = Math.abs(lo), b1 = Math.abs(lm - lo), b2 = Math.abs(mono - lm);
      E[0] = b0 > E[0] ? E[0] + (b0 - E[0]) * eAt : E[0] * eRl; E[1] = b1 > E[1] ? E[1] + (b1 - E[1]) * eAt : E[1] * eRl; E[2] = b2 > E[2] ? E[2] + (b2 - E[2]) * eAt : E[2] * eRl;
      const tot = E[0] + E[1] + E[2];
      const h0 = this.th ? this.th[0].run(x0) : x0, h1 = this.th ? this.th[1].run(x1) : x1, am = Math.max(Math.abs(h0), Math.abs(h1));
      this.eF = am > this.eF ? this.eF + (am - this.eF) * this.tAt : this.eF * this.tRf;
      this.eS = am > this.eS ? this.eS + (am - this.eS) * this.tSa : this.eS * this.tSr;
      let tr = 0; if (this.eF > 1e-6) { const d = (dB(this.eF) - dB(this.eS + 1e-9) - p.tThr) / 6 * this.boost; tr = clamp(d, 0, 1); }
      if (this.kSo < 1) { F.ts += this.kSo * (tr - F.ts); tr = F.ts; }
      TR[i] = tr;
      const w0 = tot > 1e-9 ? E[0] / tot : 0, w1 = tot > 1e-9 ? E[1] / tot : 1, w2 = tot > 1e-9 ? E[2] / tot : 0;
      const T0 = lnC + (this.clipDb + tr * this.tClipDb) * LN10_20;
      const Ts = T0 + (this.balDb + tr * this.tFastDb) * LN10_20;
      // --- the slow stage, each side: its demand (linked by the release link), its release, its computer
      const dL = lvL > 0 ? Math.max(0, Math.log(lvL) - Ts) : 0;
      const wd0 = this.wDel2[0].put(w0), wd1 = this.wDel2[1].put(w1), wd2 = this.wDel2[2].put(w2), trd = this.wDel2[3].put(tr), T0d = lnC + (this.clipDb + trd * this.tClipDb) * LN10_20;
      for (let c = 0; c < 2; c++) {
        const lc = c ? l1 : l0, dO = lc > 0 ? Math.max(0, Math.log(lc) - Ts) : 0, dmd = kR === 1 ? dL : kR * dL + (1 - kR) * dO;
        let rm = F.rm[c];
        if (!shp) rm = Math.max(dmd, rm * this.aRel);
        else if (dmd >= rm) { rm = dmd; F.hc[c] = this.Hd; }
        else if (F.hc[c] > 0) { F.hc[c]--; rm = Math.max(dmd, rm * this.aHold); }
        else { const e = rm * this.aRel, l = Math.max(0, rm - this.dRl); rm = Math.max(dmd, cv * e + (1 - cv) * l); }
        F.rm[c] = rm; F.rf[c] = Math.max(dmd, F.rf[c] * this.aFr);
        F.rs[c] = dmd > F.rs[c] ? F.rs[c] + (dmd - F.rs[c]) * this.cAtk : F.rs[c] * this.aSlow;
        const rel = rm * (1 - this.auto) + Math.max(F.rf[c], F.rs[c]) * this.auto;
        const gS = SC[c].run(-Math.max(dmd, rel));
        if (-gS > M.s) M.s = -gS;
        yv[c] = this.aS[c].put(c ? x1 : x0) * Math.exp(gS);
      }
      // --- the fast stage, each side: its need, linked by the transient link (the low band's linked, Linked Lows)
      let rL;
      if (this.fa) {
        const T = Math.exp(T0d);
        for (let c = 0; c < 2; c++) { lov[c] = this.fa[c][1].run(this.fa[c][0].run(yv[c])); nd[c] = limNeed(yv[c], lov[c], T); this.tpF[c].run(yv[c]); }
        rL = this.reqDl.put(Math.log(Math.max(1e-9, Math.min(nd[0], nd[1]))));
        r[0] = this.rqD[0].put(Math.log(Math.max(1e-9, nd[0]))); r[1] = this.rqD[1].put(Math.log(Math.max(1e-9, nd[1])));
      } else {
        for (let c = 0; c < 2; c++) { const t = this.tpF[c].run(yv[c]); let f = p.tp ? t : Math.abs(this.tpF[c].b[this.tpF[c].i + TPD]); const fI = f; if (F.pvF[c] > f) f = F.pvF[c]; F.pvF[c] = fI; fv[c] = f; }
        const fl = Math.max(fv[0], fv[1]); rL = fl > 0 ? Math.min(0, T0d - Math.log(fl)) : 0;
        r[0] = fv[0] > 0 ? Math.min(0, T0d - Math.log(fv[0])) : 0; r[1] = fv[1] > 0 ? Math.min(0, T0d - Math.log(fv[1])) : 0;
      }
      const td = trd; let gmx = 0;
      for (let c = 0; c < 2; c++) {
        const req = kT === 1 ? rL : kT * rL + (1 - kT) * r[c], rl = p.llo ? rL : req, fc = FC[c];
        const r0 = req * (1 - td), r1 = req * td, q0 = rl * (1 - td), q1 = rl * td;
        let gF = 0;
        gF += fc[0].run(q0 * wd0); gF += fc[3].run(q1 * wd0); gF += fc[1].run(r0 * wd1); gF += fc[4].run(r1 * wd1); gF += fc[2].run(r0 * wd2); gF += fc[5].run(r1 * wd2);
        if (-gF > gmx) gmx = -gF;
        const ef = Math.exp(gF), d = this.aF[c].put(yv[c]);
        let o; if (this.fa) { const l = this.aFl[c].put(lov[c]); o = l + (d - l) * ef; } else o = d * ef;
        if (c) B[i] = o; else A[i] = o;
      }
      if (gmx > M.f) M.f = gmx;
    }
    this.tail(L, R, n, TR);
  }
  // the clipper, the safety stage, the ceiling, gain match, delta, the transients' listen (TR: their amount, the full limiter's)
  tail(L, R, n, TR) {
    const p = this.p, C = this.C, M = this.m, A = this.tA, B = this.tB, lsn = TR && p.tLsn;
    // --- the clipper, oversampled; its distortion kept above Clip Above when that is set
    const Q = this.osQ, ua = this.os[0].up(A, n), ub = this.os[1].up(B, n), m = n * Q, kw = Math.min(3, this.clipDb + this.tClipDb), a = C * lin(-kw), span = C - a;
    let cm = M.c;
    for (let i = 0; i < m; i++) {
      for (let c = 0; c < 2; c++) {
        const U = c ? ub : ua, x = U[i], ax = x < 0 ? -x : x;
        let y = x;
        if (ax > a) { y = span > 1e-9 ? (x < 0 ? -1 : 1) * (a + span * Math.tanh((ax - a) / span)) : (x < 0 ? -C : C); if (ax > C) { const r = ax / Math.abs(y); if (r > cm) cm = r; } }
        if (this.ca) y = x + this.ca[c].run(y - x);
        U[i] = y;
      }
    }
    M.c = cm;
    this.os[0].down(ua, n, A); this.os[1].down(ub, n, B);
    // --- the safety stage at the ceiling (true peak), then the sample ceiling, gain match, delta
    const gm = p.gm ? 1 / this.gIn : 1;
    for (let i = 0; i < n; i++) {
      const a0 = A[i], a1 = B[i];
      let lv = Math.max(this.tpZ[0].run(a0), this.tpZ[1].run(a1));
      if (!p.tp) { const Z = this.tpZ; lv = Math.max(Math.abs(Z[0].b[Z[0].i + Z[0].d]), Math.abs(Z[1].b[Z[1].i + Z[1].d])); }
      const lZ = lv; if (this.pvZ > lv) lv = this.pvZ; this.pvZ = lZ;
      const gZ = Math.exp(this.zc.run(lv > this.Cz ? this.lnCz - Math.log(lv) : 0));
      let o0 = this.aZ[0].put(a0) * gZ, o1 = this.aZ[1].put(a1) * gZ;
      o0 = clamp(o0, -C, C); o1 = clamp(o1, -C, C);
      const i0_ = this.dIn[0].put(L[i] * this.gIn), i1_ = this.dIn[1].put(R[i] * this.gIn);
      if (p.delta) { o0 = i0_ - o0; o1 = i1_ - o1; }
      // (TRANSIENT LISTEN: the input as the detector marks it, at the output's time and the input's level)
      if (TR) { const t = this.trDl.put(TR[i]); if (lsn) { const u = t / this.gIn; L[i] = i0_ * u; R[i] = i1_ * u; continue; } }
      L[i] = o0 * gm; R[i] = o1 * gm;
    }
  }
  meters() { const m = this.m, o = { s: m.s * 20 / Math.LN10, f: m.f * 20 / Math.LN10, c: m.c > 1 ? dB(m.c) : 0 }; m.s = m.f = 0; m.c = 0; return o; }
}

/* ---------------- loudness (ITU-R BS.1770-4 / EBU R128) and true peak ---------------- */
class Loud {
  constructor(sr) {
    this.sr = sr;
    let f0 = 1681.974450955533, Gd = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(PI * f0 / sr);
    const Vh = Math.pow(10, Gd / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
    const c1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(PI * f0 / sr);
    const d = 1 + K / Q + K * K, c2 = [1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d];
    this.f = [[new BQ(c1), new BQ(c2)], [new BQ(c1), new BQ(c2)]];
    this.blk = Math.round(sr / 10); this.reset();
  }
  reset() { this.acc = 0; this.cnt = 0; this.ring = new Float64Array(30); this.ri = 0; this.nb = 0; this.gates = []; this.tp = 0; for (const s of this.f) for (const q of s) q.reset(); this.tps = [new TP(), new TP()]; }
  run(L, R, n) {
    const F = this.f;
    for (let i = 0; i < n; i++) {
      const a = F[0][1].run(F[0][0].run(L[i])), b = F[1][1].run(F[1][0].run(R[i]));
      this.acc += a * a + b * b;
      const t = Math.max(this.tps[0].run(L[i]), this.tps[1].run(R[i])); if (t > this.tp) this.tp = t;
      if (++this.cnt === this.blk) {
        this.ring[this.ri] = this.acc / this.blk; this.ri = (this.ri + 1) % 30; this.nb++; this.acc = 0; this.cnt = 0;
        if (this.nb >= 4) { const e = this.mean(4); if (e > 1e-7) this.gates.push(e); }   // (above −70 LUFS)
      }
    }
  }
  mean(k) { const n = Math.min(k, this.nb); if (!n) return 0; let s = 0; for (let j = 1; j <= n; j++) s += this.ring[(this.ri - j + 30) % 30]; return s / n; }
  lufs(e) { return e > 0 ? -0.691 + 10 * Math.log10(e) : -Infinity; }
  integrated() { const G = this.gates; if (!G.length) return -Infinity; let s = 0; for (const e of G) s += e; const rel = s / G.length * 0.1; let t = 0, c = 0; for (const e of G) if (e > rel) { t += e; c++; } return c ? this.lufs(t / c) : -Infinity; }
  meters() { return { m: this.nb >= 4 ? this.lufs(this.mean(4)) : -Infinity, s: this.nb >= 30 ? this.lufs(this.mean(30)) : this.nb >= 4 ? this.lufs(this.mean(this.nb)) : -Infinity, i: this.integrated(), tp: dB(this.tp) }; }
}
CS.MFX_Loud = Loud;

/* ---------------- the chain ---------------- */
const ORDER = ['eq', 'comp', 'lim'];
const MK = { eq: MasterEQ, comp: MasterComp, lim: MasterLim };
// what makes a new chain (a fade out and in): which inserts there are, and what changes an insert's latency
const shape = m => ORDER.map(k => (m[k] ? k + (k === 'eq' ? m[k].ph : k === 'comp' ? m[k].q + '/' + m[k].look : m[k].os) : '-')).join();
class MasterChain {
  /* sr; m: CS.mfxOf(proj); opt.inline: the linear-phase EQ's kernel made here (exports), else it comes by setKernel */
  constructor(sr, m, opt) {
    if (useW(opt)) return new WChain(sr, m, opt);   // (the same samples in C, faster: WChain below)
    this.sr = sr; this.opt = opt || {}; this.key = shape(m); this.mods = [];
    for (const k of ORDER) if (m[k]) { const mod = new MK[k](sr, m[k]); this.mods.push({ k, mod, on: m[k].on, w: m[k].on ? 1 : 0, dry: [new Delay(mod.lat), new Delay(mod.lat)], io: [0, 0, 0, 0] }); }
    this.lat = this.mods.reduce((a, x) => a + x.mod.lat, 0);
    this.loud = new Loud(sr); this.ws = [new Float64Array(0), new Float64Array(0), new Float64Array(0), new Float64Array(0)];
    this.xf = 1 - Math.exp(-1 / (0.012 * sr));   // a bypass's crossfade (~40 ms to settle)
    this.m = m; this.inPk = [0, 0]; this.taps = null;
    this.set(m);
  }
  // the same inserts with the same latencies: change the parameters in place (false: a new chain is needed)
  same(m) { return shape(m) === this.key; }
  set(m) {
    this.m = m;
    for (const x of this.mods) { const p = m[x.k]; x.on = p.on; x.mod.set(p); if (x.k === 'eq' && x.mod.lin && this.opt.inline && (!x.mod.kern || x.mod.kern.key !== x.mod.want)) x.mod.setKernel(eqKernel(p, this.sr)); }
  }
  setKernel(k) { for (const x of this.mods) if (x.k === 'eq') x.mod.setKernel(k); }
  wantKernel() { const x = this.mods.find(y => y.k === 'eq'); return x && x.mod.lin && (!x.mod.kern || x.mod.kern.key !== x.mod.want) ? x.mod.want : null; }
  reset() { for (const x of this.mods) { x.mod.reset(); x.dry[0].reset(); x.dry[1].reset(); x.w = x.on ? 1 : 0; x.idle = false; x.warm = 0; } this.loud.reset(); }
  resetLoud() { this.loud.reset(); }
  /* L, R (R may be null: mono, the left processed as both sides): in place. taps: arrays for the input and the EQ's
     output (mono), for the page's spectrum */
  process(L, R, n, taps) {
    const W = this.ws; if (W[0].length < n) for (let i = 0; i < 4; i++) W[i] = new Float64Array(n);
    const a = W[0], b = W[1], da = W[2], db = W[3];
    for (let i = 0; i < n; i++) { a[i] = L[i]; b[i] = R ? R[i] : L[i]; const x = Math.abs(a[i]), y = Math.abs(b[i]); if (x > this.inPk[0]) this.inPk[0] = x; if (y > this.inPk[1]) this.inPk[1] = y; }
    if (taps && taps[0]) for (let i = 0; i < n; i++) taps[0][i] = (a[i] + b[i]) * 0.5;
    const pk = (P, o) => { let p = P[o], q = P[o + 1]; for (let i = 0; i < n; i++) { const x = a[i] < 0 ? -a[i] : a[i], y = b[i] < 0 ? -b[i] : b[i]; if (x > p) p = x; if (y > q) q = y; } P[o] = p; P[o + 1] = q; };
    for (const x of this.mods) {
      pk(x.io, 0);
      for (let i = 0; i < n; i++) { da[i] = x.dry[0].put(a[i]); db[i] = x.dry[1].put(b[i]); }
      const t = x.on ? 1 : 0;
      /* [12-19 こあ「プラグインをバイパスしても CPU メーターが高い？」] bypassed and faded out: the insert rests (the dry,
         delayed by its latency, goes on alone); switched on again it starts clean and runs unheard for its latency and
         50 ms (x.warm, its delay lines and envelopes filled) before the crossfade, so nothing drops or clicks */
      if (t === 0 && x.w === 0) { x.idle = true; x.warm = 0; for (let i = 0; i < n; i++) { a[i] = da[i]; b[i] = db[i]; } }
      else if (x.idle) { x.idle = false; x.mod.reset(); x.warm = x.mod.lat + Math.floor(this.sr * 0.05); }
      if (x.idle) { /* resting */ }
      else if (x.warm > 0) { x.mod.process(a, b, n); for (let i = 0; i < n; i++) { a[i] = da[i]; b[i] = db[i]; } x.warm = Math.max(0, x.warm - n); }
      else if (x.w === t && t === 1) x.mod.process(a, b, n);
      else {
        x.mod.process(a, b, n);
        let w = x.w; const k = this.xf;
        for (let i = 0; i < n; i++) { w += (t - w) * k; if (Math.abs(t - w) < 1e-5) w = t; const s = Math.sin(w * PI / 2), c = Math.cos(w * PI / 2); a[i] = a[i] * s + da[i] * c; b[i] = b[i] * s + db[i] * c; }
        x.w = w;
      }
      pk(x.io, 2);
      if (x.k === 'eq' && taps && taps[1]) for (let i = 0; i < n; i++) taps[1][i] = (a[i] + b[i]) * 0.5;
    }
    this.loud.run(a, b, n);
    for (let i = 0; i < n; i++) { L[i] = a[i]; if (R) R[i] = b[i]; }
  }
  meters() {
    const o = { lat: this.lat, inp: this.inPk.map(dB), loud: this.loud.meters() }; this.inPk = [0, 0];
    o.io = {};   // each insert's input and output peaks (dB: in L, in R, out L, out R)
    for (const x of this.mods) { o.io[x.k] = x.io.map(dB); x.io.fill(0); if (x.k === 'comp') o.comp = x.mod.meters(); else if (x.k === 'lim') o.lim = x.mod.meters(); }
    return o;
  }
}
CS.MasterChain = MasterChain;
/* [12-18 こあ「プラグインは WASM 化してますか？」→「お願いします」] the chain in WebAssembly (native/src/mfx.c, a
   module of its own built with SIMD: b8mfx.js, wasm.js CS.WM): the same samples as the classes above, to the bit (tools/mfxwasmtest.js), at a
   fraction of the cost. The design stays here (the EQ bands' coefficients: CS.mfxCoefs, which the C asks for; the
   linear-phase kernels; the oversamplers' and true-peak readers' tables, handed over once); the C runs the sound.
   The classes above are the reference and the fallback (no WebAssembly, CS.noWasm, opt.js). Changing the sound
   above means changing mfx.c the same way (then native/build.sh and the test). */
const BTN = { hp: 0, ls: 1, pk: 2, hs: 3, lp: 4 }, BTS = ['hp', 'ls', 'pk', 'hs', 'lp'], CHN = { st: 0, m: 1, s: 2 };
CS.mfxCoefs = (t, f, g, q, s, fs, dst) => {
  const C = bandCoefs({ t: BTS[t], f, g, q, s }, fs), H = new Float64Array(CS.WM.X.memory.buffer, dst, C.length * 5);
  for (let i = 0; i < C.length; i++) for (let k = 0; k < 5; k++) H[i * 5 + k] = C[i][k];
  return C.length;
};
let wTab = 0;
function useW(opt) {
  if (CS.noWasm || (opt && opt.js) || !CS.WM) return false;
  if (!wTab) {   // the tables, once: the half-band filters one after another, the true-peak readers' mirrored halves
    const X = CS.WM.X; if (!TP4_M || !TPF_M) { wTab = -1; return false; }
    const hn = HB.reduce((a, h) => a + h.length, 0), tn = 3 * (TP4_M.e.length + TPF_M.e.length), p = X.b8_malloc(8 * (hn + tn)), H = new Float64Array(X.memory.buffer, p, hn + tn);
    let o = 0; for (const h of HB) { H.set(h, o); o += h.length; }
    for (const M of [TP4_M, TPF_M]) for (const a of [M.e, M.q, M.c]) { H.set(a, o); o += a.length; }
    X.mfx_tab(p, HB[0].length, HB[1].length, HB[2].length, HB[3].length, HB[4].length, p + 8 * hn, TP4_M.e.length, TPF_M.e.length); X.b8_mfree(p); wTab = 1;
  }
  return wTab > 0;
}
const wGone = typeof FinalizationRegistry !== 'undefined' ? new FinalizationRegistry(p => CS.WM.X.mfx_free(p)) : null;
class WChain {
  constructor(sr, m, opt) {
    const X = this.X = CS.WM.X; this.sr = sr; this.opt = opt || {}; this.key = shape(m); this.m = m; this.taps = null; this.wasm = true;
    this.p = X.mfx_new(sr, m.eq ? (m.eq.ph === 'lin' ? 2 : 1) : 0, m.comp ? m.comp.q : 0, m.lim ? m.lim.os : 0, m.comp ? compLook(m.comp, sr) : 0);
    this.lat = X.mfx_lat(this.p); this.kk = null; this.want = null; this.cap = 0;
    if (wGone) wGone.register(this, this.p, this);
    this.set(m, true);
  }
  free() { if (!this.p) return; if (wGone) wGone.unregister(this); this.X.mfx_free(this.p); this.p = 0; }
  same(m) { return shape(m) === this.key; }
  set(m, first) {
    const X = this.X, P = this.p; this.m = m; first = first ? 1 : 0;
    ORDER.forEach((k, i) => { if (m[k]) X.mfx_on(P, i, m[k].on ? 1 : 0, first); });
    const e = m.eq;
    if (e) {
      X.mfx_eq_set(P, lin(e.out), e.bands.some(b => b.on && b.ch !== 'st') ? 1 : 0, first);
      if (e.ph === 'lin') { this.want = eqKey(e, this.sr); if (this.opt.inline && this.kk !== this.want) this.setKernel(eqKernel(e, this.sr)); }
      else e.bands.forEach((b, i) => X.mfx_eq_band(P, i, BTN[b.t], b.on ? 1 : 0, CHN[b.ch], b.f, b.g, b.q, b.s, first));
    }
    const c = m.comp;
    if (c) for (const i of [0, 1]) {
      const q = c.p[c.link || c.mode === 'st' ? 0 : i];
      X.mfx_comp_set(X.mfx_comp(P), i, c.mode === 'st' ? 0 : c.mode === 'lr' ? 1 : 2, c.scl ? 1 : 0, q.thr, q.ratio, q.knee, q.mix, q.relax, q.grl, q.curve, q.hygge ? 1 : 0, q.solo ? 1 : 0,
        q.att, q.rel, q.gain, q.auto ? 1 : 0, q.hpf, ['off', 'emph', 'dip', 'lp'].indexOf(q.emT), q.emF, q.emG);
      const v = this.cv || (this.cv = new Float64Array(53)), U = ['lp', 'hp', 'pk', 'ls', 'hs'];
      // (the full compressor's settings, in mfx_comp_set2's order: 0 … 19, the bands' weights, RMS and speeds at 20, 23, 26, the side chain bands at 29, the character at 49)
      v.set([q.up, q.uthr, q.urat, q.rms, q.hold, q.e2, q.e2t, q.e2s, q.ldA, q.ldR, q.qtA, q.qtR, q.ldX, q.mem, q.tov, q.tpk, q.athr ? 1 : 0, q.mb ? 1 : 0, q.x1, q.x2]);
      v.set(q.bw, 20); v.set(q.br, 23); v.set(q.bx, 26);
      q.sce.forEach((b, j) => v.set([b.on ? 1 : 0, U.indexOf(b.t), b.f, b.g, b.q], 29 + 5 * j));
      v[49] = ['off', 'hygge', 'tube', 'diode', 'bright'].indexOf(q.chr); v[50] = q.drv; v[51] = q.pre ? 1 : 0;
      const pv = X.b8_malloc(8 * 53); new Float64Array(X.memory.buffer, pv, 53).set(v); X.mfx_comp_set2(X.mfx_comp(P), i, pv); X.b8_mfree(pv);
    }
    if (c) X.mfx_comp_ins(X.mfx_comp(P), compFull(c, this.sr) ? 1 : 0, c.lnk, c.lmax, c.gm ? 1 : 0);
    const l = m.lim;
    if (l) X.mfx_lim_set(P, l.gain, l.out, l.tp ? 1 : 0, l.rel, l.auto, l.bal, l.clip, l.fa, l.ca, l.x1, l.x2, l.la[0], l.la[1], l.la[2], l.lt[0], l.lt[1], l.lt[2], l.tThr, l.tBoost, l.tFast, l.tClip, l.gm ? 1 : 0, l.delta ? 1 : 0, first,
      l.lkT, l.lkR, l.llo ? 1 : 0, l.rCv, l.rHold, l.tDur, l.tSoft, l.tHp, l.tLsn ? 1 : 0);
  }
  setKernel(k) {
    if (!this.m.eq || this.m.eq.ph !== 'lin' || !k || k.key !== this.want) return;
    const X = this.X, n = k.M.length, q = X.b8_malloc(4 * n * 2), F = new Float32Array(X.memory.buffer, q, n * 2);
    F.set(k.M, 0); if (k.S) F.set(k.S, n); X.mfx_eq_kernel(this.p, q, k.S ? q + 4 * n : 0, n); X.b8_mfree(q); this.kk = k.key;
  }
  wantKernel() { return this.m.eq && this.m.eq.ph === 'lin' && this.kk !== this.want ? this.want : null; }
  reset() { this.X.mfx_reset(this.p); }
  resetLoud() { this.X.mfx_reset_loud(this.p); }
  process(L, R, n, taps) {
    const X = this.X, P = this.p; n = Math.min(n, L.length, R ? R.length : n);   // (a short last block)
    if (this.cap < n) { this.io = X.mfx_io(P, n); this.cap = n; this.H = null; }
    let H = this.H; if (!H || H.buffer !== X.memory.buffer) H = this.H = new Float32Array(X.memory.buffer, this.io, this.cap * 4);   // (anew when the memory has grown)
    const cap = this.cap;
    H.set(n === L.length ? L : L.subarray(0, n), 0); if (R) H.set(n === R.length ? R : R.subarray(0, n), cap);
    const t0 = taps && taps[0], t1 = taps && taps[1];
    X.mfx_process(P, n, R ? 1 : 0, (t0 ? 1 : 0) | (t1 ? 2 : 0));
    if (H.buffer !== X.memory.buffer) H = this.H = new Float32Array(X.memory.buffer, this.io, cap * 4);   // (the inserts' first block may grow it)
    L.set(H.subarray(0, n)); if (R) R.set(H.subarray(cap, cap + n));
    if (t0) t0.set(H.subarray(2 * cap, 2 * cap + n)); if (t1) t1.set(H.subarray(3 * cap, 3 * cap + n));
  }
  meters() {
    const X = this.X, P = this.p, D = new Float64Array(X.memory.buffer, X.mfx_meters(P), 14);
    const o = { lat: this.lat, inp: [dB(D[0]), dB(D[1])], io: {}, wasm: true };   // (wasm: which chain sounds, for a look from the page)
    ORDER.forEach((k, i) => { if (this.m[k]) o.io[k] = [0, 1, 2, 3].map(j => dB(D[2 + 4 * i + j])); });
    if (this.m.comp) o.comp = [X.mfx_meter2(P, 0), X.mfx_meter2(P, 1)];
    if (this.m.lim) o.lim = { s: X.mfx_meter2(P, 2), f: X.mfx_meter2(P, 3), c: X.mfx_meter2(P, 4) };
    o.loud = { m: X.mfx_meter2(P, 5), s: X.mfx_meter2(P, 6), i: X.mfx_meter2(P, 7), tp: X.mfx_meter2(P, 8) };
    return o;
  }
}
CS.MFX_WChain = WChain;
/* the chain's place in the output: the inserts (L, R: the renderers' dry output, before the master and the knee), the
   master fader g after them (as on a desk: a fade-out after the limiter stays clean), the peak (pk, each side), and the
   output stage's soft knee unless the limiter is on (it is then what holds the level) */
CS.fxOut = (fx, L, R, n, g, pk) => {
  fx.process(L, R, n, fx.taps);
  const knee = !(fx.m.lim && fx.m.lim.on);
  let p0 = pk[0], p1 = pk[1];
  for (let i = 0; i < n; i++) {
    let a = L[i] * g, b = R[i] * g; const x = a < 0 ? -a : a, y = b < 0 ? -b : b; if (x > p0) p0 = x; if (y > p1) p1 = y;
    if (knee) {
      if (x > 0.8) a = Math.sign(a) * (0.8 + 0.2 * Math.tanh((x - 0.8) / 0.2));
      if (y > 0.8) b = Math.sign(b) * (0.8 + 0.2 * Math.tanh((y - 0.8) / 0.2));
    }
    L[i] = a; R[i] = b;
  }
  pk[0] = p0; pk[1] = p1;
};
CS.MasterEQ = MasterEQ; CS.MasterComp = MasterComp; CS.MasterLim = MasterLim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
