/* CHIP STUDIO — WAV export: the song rendered offline by the same renderer the page plays (44.1 kHz, 16-bit, mono).
   A looping song plays once through and its loop once more, fading out over the last 4 seconds. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
function render(proj, song, opts) {
  opts = opts || {}; const sr = opts.sr || 44100;
  const C = CS.compile(proj, song), r = new CS.Renderer(sr, 1024); r.setProject(proj); r.setStage(opts.stage || 'fc');
  const frames = C.loop >= 0 ? C.len + (C.len - C.loop) : C.len + 90;
  const secs = frames / CS.FPS, out = r.renderSong(C, secs);
  if (C.loop >= 0) { const f = Math.min(out.length, Math.round(sr * 4)); for (let i = 0; i < f; i++) out[out.length - f + i] *= Math.cos(i / f * Math.PI / 2); }
  let pk = 0; for (let i = 0; i < out.length; i++) pk = Math.max(pk, Math.abs(out[i]));
  const g = pk > 0.98 ? 0.98 / pk : 1;
  const n = out.length, b = new DataView(new ArrayBuffer(44 + n * 2)), ws = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); ws(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(out[i] * g * 32767))), true);
  return new Uint8Array(b.buffer);
}
CS.wav = { render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
