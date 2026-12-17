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
  const g = Math.min(...sides.map(x => finish(x, sr, C))), k = sides.length;
  const bits = [16, 24, 32].includes(opts.bits) ? opts.bits : 16, fl = bits === 32, by = bits / 8, n = sides[0].length, data = n * by * k;
  const hd = fl ? 58 : 44, b = new DataView(new ArrayBuffer(hd + data)), ws = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); b.setUint32(4, hd - 8 + data, true); ws(8, 'WAVEfmt '); b.setUint32(16, fl ? 18 : 16, true); b.setUint16(20, fl ? 3 : 1, true); b.setUint16(22, k, true);
  b.setUint32(24, sr, true); b.setUint32(28, sr * by * k, true); b.setUint16(32, by * k, true); b.setUint16(34, bits, true);
  if (fl) { b.setUint16(36, 0, true); ws(38, 'fact'); b.setUint32(42, 4, true); b.setUint32(46, n, true); }   // float: cbSize and the fact chunk
  ws(hd - 8, 'data'); b.setUint32(hd - 4, data, true);
  // 16-bit: triangular dither (two uniform draws, ±1 LSB) so quiet tails fade into noise, not into stepped distortion
  let seed = 0x1234567; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  for (let i = 0, o = hd; i < n; i++) for (let j = 0; j < k; j++, o += by) {
    const v = sides[j][i] * g;
    if (fl) b.setFloat32(o, v, true);
    else if (bits === 24) { const q = Math.max(-8388608, Math.min(8388607, Math.round(v * 8388607))); b.setUint8(o, q & 255); b.setUint8(o + 1, (q >> 8) & 255); b.setUint8(o + 2, (q >> 16) & 255); }
    else b.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(v * 32767 + rnd() - rnd()))), true);
  }
  return new Uint8Array(b.buffer);
}
CS.wav = { render, span, finish };
})(typeof globalThis !== 'undefined' ? globalThis : this);
