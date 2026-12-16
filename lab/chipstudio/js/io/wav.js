/* BIT8YTE — WAV export: the song rendered offline by the same renderer the page plays (44.1 kHz, 16-bit; mono, or stereo for hardware that pans).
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
  const C = CS.compile(proj, song), r = new CS.Renderer(sr, 1024); r.setProject(proj); r.setStage(opts.stage || CS.HW[CS.hwOf(proj)].stages[0]);
  // stereo hardware (its channels panned) is written as two channels, the Famicom as one
  const sides = r.stereo ? r.renderSong2(C, span(C) / CS.FPS) : [r.renderSong(C, span(C) / CS.FPS)];
  const g = Math.min(...sides.map(x => finish(x, sr, C))), k = sides.length;
  const n = sides[0].length, b = new DataView(new ArrayBuffer(44 + n * 2 * k)), ws = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); b.setUint32(4, 36 + n * 2 * k, true); ws(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, k, true);
  b.setUint32(24, sr, true); b.setUint32(28, sr * 2 * k, true); b.setUint16(32, 2 * k, true); b.setUint16(34, 16, true); ws(36, 'data'); b.setUint32(40, n * 2 * k, true);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) b.setInt16(44 + (i * k + j) * 2, Math.max(-32768, Math.min(32767, Math.round(sides[j][i] * g * 32767))), true);
  return new Uint8Array(b.buffer);
}
CS.wav = { render, span, finish };
})(typeof globalThis !== 'undefined' ? globalThis : this);
