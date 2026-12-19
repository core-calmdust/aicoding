/* BIT8YTE — WAV export: the song rendered offline by the same renderer the page plays (44.1 / 48 / 96 kHz; 16-bit with
   TPDF dither, 24-bit, or 32-bit float; mono, or stereo for hardware that pans). The chips run at their own clocks
   whatever the rate, so a higher rate is the same sound with nothing cut above 20 kHz.
   A looping song plays once through and its loop once more, fading out over the last 4 seconds. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
// how long an export runs: once through and the loop once more (a looping song), or the song and 1.5 seconds of ring
function span(C) { return C.loop >= 0 ? C.len + (C.len - C.loop) : C.len + 90; }
// the faded end and the level, shared by the WAV and the video export
function finish(out, sr, C) {
  if (C.loop >= 0) { const f = Math.min(out.length, Math.round(sr * 4)); for (let i = 0; i < f; i++) out[out.length - f + i] *= Math.cos(i / f * Math.PI / 2); }
  let pk = 0; for (let i = 0; i < out.length; i++) pk = Math.max(pk, Math.abs(out[i]));
  return pk > 0.98 ? 0.98 / pk : 1;
}
function render(proj, song, opts) {
  opts = opts || {}; const sr = opts.sr || 44100;
  const C = CS.compile(proj, song), r = new CS.Renderer(sr, 1024); r.setProject(proj); r.setStage(opts.stage || CS.HW[CS.hwOf(proj)].stages[0]); r.setFx(proj);   // (the master's inserts)
  // stereo hardware (its channels panned) is written as two channels, the Famicom as one
  const sides = r.stereo ? r.renderSong2(C, span(C) / CS.FPS) : [r.renderSong(C, span(C) / CS.FPS)];
  if (r.free) r.free();
  return encode(sides, sr, opts.bits, C, dithOf(proj));
}
// the blocks an export renders in: the master's inserts' delay first (Renderer.prime), then the song, 1024 at a time
function blocks(lat, N) { const B = []; for (let left = lat; left > 0; left -= 1024) B.push(Math.min(1024, left)); const p = B.length; for (let i = 0; i < N; i += 1024) B.push(Math.min(1024, N - i)); return { B, p }; }
/* [12-18 こあ「マルチコア化」] the export in helper threads (js/ui/wworker.js): a stack's units shared out among them
   (CS.parPlan), each helper's own units rendered raw and every unit's sequencer stepped (Renderer.setPart), as the
   one-thread export does them block for block. A single machine: one helper does it all (the page stays free).
   part(): a helper's work; mix(): the page's, the units summed in their order, the master, the knee or the inserts —
   the same samples as render(). */
function part(proj, song, opts, own, first) {
  const sr = opts.sr || 44100, C = CS.compile(proj, song), r = new CS.Renderer(sr, 1024); r.setProject(proj); r.setStage(opts.stage || CS.HW[CS.hwOf(proj)].stages[0]);
  const N = Math.round(span(C) / CS.FPS * sr);
  if (!r.subs) {   // the whole machine (inserts and all)
    r.setFx(proj); const sides = r.stereo ? r.renderSong2(C, span(C) / CS.FPS) : [r.renderSong(C, span(C) / CS.FPS)]; r.free();
    return { whole: sides };
  }
  r.setPart(new Set(own)); r.seq.load(C); r.seq.start(0);
  // a fixed run with no edits: the other units' sequencers are not needed, but the first's (the song's position: the
  // bus and master automation)
  r.subs.forEach((x, k) => { x.idle = k > 0 && own.indexOf(k) < 0; });
  const m = CS.mfxHas && CS.mfxHas(proj) ? new CS.MasterChain(sr, CS.mfxOf(proj), { inline: true }) : null, { B } = blocks(m ? m.lat : 0, N), T = B.reduce((a, b) => a + b, 0);
  const U = {}; for (const k of own) U[k] = [new Float32Array(T), new Float32Array(T)];
  // (the first also notes each block's master and the song's position at its start: the MASTER row's lines)
  const M = first ? new Float64Array(B.length) : null, K = first ? new Float64Array(B.length) : null; let o = 0;
  B.forEach((n, j) => { if (K) K[j] = r.seq.tick; r.renderUnits(r.subs.map((x, k) => (U[k] ? [U[k][0].subarray(o, o + n), U[k][1].subarray(o, o + n)] : null)), n); if (M) M[j] = r.master; o += n; });
  r.free();
  return { units: U, master: M, tick: K };
}
function mix(proj, song, opts, res) {
  const one = res.find(x => x.whole); if (one) return encode(one.whole, opts.sr || 44100, opts.bits, CS.compile(proj, song), dithOf(proj));
  const sr = opts.sr || 44100, C = CS.compile(proj, song), N = Math.round(span(C) / CS.FPS * sr);
  const fm = CS.mfxHas && CS.mfxHas(proj) ? CS.mfxOf(proj) : null, F = fm ? new CS.MasterChain(sr, fm, { inline: true }) : null, fs = { key: '' }, { B, p } = blocks(F ? F.lat : 0, N);
  const U = []; for (const x of res) for (const k in x.units) U[k] = x.units[k];
  const R0 = res.find(x => x.master), M = R0.master, K = R0.tick, S = CS.parStack(); S.dry = !!F;
  const L = new Float32Array(N), R = new Float32Array(N), tL = new Float32Array(1024), tR = new Float32Array(1024), oL = new Float32Array(1024), oR = new Float32Array(1024), pk = [0, 0];
  let o = 0, w = 0;
  B.forEach((n, j) => {
    tL.fill(0, 0, n); tR.fill(0, 0, n);
    for (const u of U) if (u) { const a = u[0], b = u[1]; for (let i = 0; i < n; i++) { tL[i] += a[o + i]; tR[i] += b[o + i]; } }
    S.master = M[j]; S.stackOut(tL, tR, oL, 0, n, oR);
    if (F) { CS.mfxAutoRun(F, fm, C.mfxA, K[j], fs); CS.fxOut(F, oL, oR, n, M[j], pk); }   // (as Renderer.render: the lines at the block's start)
    if (j >= p) { L.set(oL.subarray(0, n), w); R.set(oR.subarray(0, n), w); w += n; }
    o += n;
  });
  return encode([L, R], sr, opts.bits, C, dithOf(proj));
}
/* [12-19 こあ2「どれもお願いします」: the limiter's dither] the master LIMIT (inserted and on) chooses how the export
   is made fixed-point: OFF rounds, TPDF is the triangular dither at 16-bit (24-bit rounds, as before), NS1 / NS2 add
   noise shaping at either depth (error feedback: the dither's noise moved up where the ear hears least; at 44.1 / 48 kHz
   Wannamaker's 3-tap F-weighted and Lipshitz's 9-tap E-weighted filters, above that 2nd / 3rd order toward Nyquist) */
function dithOf(proj) { const l = proj && proj.mfx && proj.mfx.lim; return l && l.on !== false && ['off', 'tpdf', 'ns1', 'ns2'].includes(l.dith) ? l.dith : 'tpdf'; }
const NS = { ns1: [1.623, -0.982, 0.109], ns2: [2.412, -3.370, 3.937, -4.174, 3.353, -2.205, 1.281, -0.569, 0.0847] }, NSH = { ns1: [2, -1], ns2: [3, -3, 1] };
function encode(sides, sr, bits0, C, dith) {
  const g = Math.min(...sides.map(x => finish(x, sr, C))), k = sides.length;
  const bits = [16, 24, 32].includes(bits0) ? bits0 : 16, fl = bits === 32, by = bits / 8, n = sides[0].length, data = n * by * k;
  const hd = fl ? 58 : 44, b = new DataView(new ArrayBuffer(hd + data)), ws = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); b.setUint32(4, hd - 8 + data, true); ws(8, 'WAVEfmt '); b.setUint32(16, fl ? 18 : 16, true); b.setUint16(20, fl ? 3 : 1, true); b.setUint16(22, k, true);
  b.setUint32(24, sr, true); b.setUint32(28, sr * by * k, true); b.setUint16(32, by * k, true); b.setUint16(34, bits, true);
  if (fl) { b.setUint16(36, 0, true); ws(38, 'fact'); b.setUint32(42, 4, true); b.setUint32(46, n, true); }   // float: cbSize and the fact chunk
  ws(hd - 8, 'data'); b.setUint32(hd - 4, data, true);
  // 16-bit: triangular dither (two uniform draws, ±1 LSB) so quiet tails fade into noise, not into stepped distortion
  let seed = 0x1234567; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const D = dith || 'tpdf', H = D === 'ns1' || D === 'ns2' ? (sr <= 50000 ? NS : NSH)[D] : null, E = H ? sides.map(() => new Float64Array(H.length)) : null;
  const full = bits === 24 ? 8388607 : 32767, lo = -full - 1;
  for (let i = 0, o = hd; i < n; i++) for (let j = 0; j < k; j++, o += by) {
    const v = sides[j][i] * g;
    if (fl) { b.setFloat32(o, v, true); continue; }
    let q;
    if (H) {   // (shaped: the error of the samples before fed back through the filter, then TPDF and round)
      const e = E[j]; let y = v * full; for (let t = 0; t < H.length; t++) y -= H[t] * e[t];
      const r = Math.round(y + rnd() - rnd()); q = Math.max(lo, Math.min(full, r));
      for (let t = H.length - 1; t > 0; t--) e[t] = e[t - 1]; e[0] = Math.max(-4, Math.min(4, q - y));   // (bounded: a clipped sample does not ring the loop)
    } else if (D === 'tpdf' && bits === 16) q = Math.max(lo, Math.min(full, Math.round(v * full + rnd() - rnd())));
    else q = Math.max(lo, Math.min(full, Math.round(v * full)));
    if (bits === 24) { b.setUint8(o, q & 255); b.setUint8(o + 1, (q >> 8) & 255); b.setUint8(o + 2, (q >> 16) & 255); }
    else b.setInt16(o, q, true);
  }
  return new Uint8Array(b.buffer);
}
CS.wav = { render, span, finish, part, mix, encode, dithOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
