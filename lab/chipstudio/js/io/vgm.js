/* BIT8YTE — VGM export: the register writes the sequencer makes, frame by frame, as a VGM file (the log format most
   players and hardware loggers read for these chips). The same writes the page plays, so the file sounds as heard.
   A looping song keeps its loop (the file's loop offset); one that ends gets 1.5 seconds to ring out.
   The title, the module's name and the author go in the GD3 tag (UTF-16, so any letters are kept).
   Per hardware: the header's version and clock, and the command a write becomes. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const RATE = 44100;
const HW = {
  // GB: VGM 1.61, DMG clock at 0x80, 0xB3 aa dd (aa: the register from $FF10)
  gb: { ver: 0x161, clocks: [[0x80, 4194304]], sys: 'GB (DMG)', cmd: (a, v, o) => { if (a >= 0xFF10 && a <= 0xFF3F) o.push(0xB3, a - 0xFF10, v & 255); } },
  // PC Engine: VGM 1.61, HuC6280 clock at 0xA4, 0xB9 aa dd (aa: the register, $0800 + aa); the sequencer's channel
  // writes (0x40000 | ch << 4 | r) select the channel first, when it is not the one selected
  pce: { ver: 0x161, clocks: [[0xA4, 3579545]], sys: 'PCE / TG-16', cmd: (a, v, o, st) => {
    if (a < 0x40000) return; const k = (a >> 4) & 15, r = a & 15;
    if (k < 6 && st.sel !== k) { o.push(0xB9, 0, k); st.sel = k; }
    o.push(0xB9, r, v & 255); if (r === 0) st.sel = v & 7;
  } },
  // MSX: VGM 1.61, AY-3-8910 at 0x74 (type 0 at 0x78) → 0xA0 aa dd; SCC (K051649) at 0x9C → 0xD2 pp aa dd
  // (port 0 wave 00-7F, 1 period, 2 volume, 3 key bits); FM (YM2413) at 0x10 → 0x51 aa dd. Only the chips that are on get a clock.
  msx: { ver: 0x161, clocks: p => [[0x74, 1789772], [0x78, 0]].concat(p.chips && p.chips.SCC ? [[0x9C, 1789772]] : [], p.chips && p.chips.OPLL ? [[0x10, 3579545]] : []),
    sys: 'MSX', cmd: (a, v, o) => {
      const k = a >> 16, r = a & 0xFFFF;
      if (k === 6) { if (r < 16) o.push(0xA0, r, v & 255); }
      else if (k === 7) {
        if (r < 0x80) o.push(0xD2, 0, r, v & 255);
        else if (r < 0x8A) o.push(0xD2, 1, r - 0x80, v & 255);
        else if (r < 0x8F) o.push(0xD2, 2, r - 0x8A, v & 15);
        else if (r === 0x8F) o.push(0xD2, 3, 0, v & 31);
      } else if (k === 5) { if (r < 0x40) o.push(0x51, r, v & 255); }
    } },
};
CS.VGM_HW = HW;
const fits = proj => !!HW[CS.hwOf(proj)];

function u32(b, at, v) { b[at] = v & 255; b[at + 1] = (v >>> 8) & 255; b[at + 2] = (v >>> 16) & 255; b[at + 3] = (v >>> 24) & 255; }
function waitCmd(o, n) {
  while (n > 0) {
    if (n === 735) { o.push(0x62); return; }
    if (n === 882) { o.push(0x63); return; }
    if (n <= 16) { o.push(0x70 + n - 1); return; }
    const k = Math.min(65535, n); o.push(0x61, k & 255, k >> 8); n -= k;
  }
}
function gd3(f) {
  const strs = [f.track, f.track, f.game, f.game, f.sys, f.sys, f.author, f.author, f.date || '', 'BIT8YTE', ''];
  const body = []; for (const s of strs) { for (const ch of String(s || '')) { const c = ch.codePointAt(0); if (c > 0xFFFF) { const d = c - 0x10000; body.push(0xD800 + (d >> 10), 0xDC00 + (d & 1023)); } else body.push(c); } body.push(0); }
  const b = new Uint8Array(12 + body.length * 2); b.set([0x47, 0x64, 0x33, 0x20], 0); u32(b, 4, 0x100); u32(b, 8, body.length * 2);
  body.forEach((c, i) => { b[12 + i * 2] = c & 255; b[13 + i * 2] = c >> 8; });
  return b;
}
// proj, song → Uint8Array (a .vgm file)
function render(proj, song) {
  const H = HW[CS.hwOf(proj)]; if (!H) throw new Error('VGM: not for this hardware');
  const C = CS.compile(proj, song), sq = new CS.Sequencer();
  sq.setChips(proj.chips, proj); sq.setSamples(CS.dmcLayout(proj.samples).map); sq.load(C); sq.start(0);
  const loop = C.loop >= 0 && C.loop < C.len ? C.loop : -1, frames = loop >= 0 ? C.len : C.len + 90;
  const o = [], st = {}; let acc = 0, done = 0, loopAt = -1, loopSmp = 0;
  for (let f = 0; f < frames; f++) {
    if (f === loop) { loopAt = o.length; loopSmp = done; sq.full = true; st.sel = -1; }   // every register written again where the loop starts (and the channel selected again)
    const w = sq.frame([]); for (let i = 0; i < w.length; i += 2) H.cmd(w[i], w[i + 1], o, st);
    acc += RATE / CS.FPS; const n = Math.round(acc) - done; waitCmd(o, n); done += n;
  }
  o.push(0x66);
  const tag = gd3({ track: CS.songTitle(song), game: proj.title || '', sys: H.sys, author: proj.author || '' });
  const HEAD = 0x100, out = new Uint8Array(HEAD + o.length + tag.length);
  out.set([0x56, 0x67, 0x6D, 0x20], 0); u32(out, 4, out.length - 4); u32(out, 8, H.ver);
  u32(out, 0x14, HEAD + o.length - 0x14); u32(out, 0x18, done);
  if (loopAt >= 0) { u32(out, 0x1C, HEAD + loopAt - 0x1C); u32(out, 0x20, done - loopSmp); }
  u32(out, 0x24, 60); u32(out, 0x34, HEAD - 0x34);
  // the master fader as the header's volume modifier (0x7C: the player's volume × 2^(v/32), v −63…192)
  const mv = CS.masterOf(proj) / 100; if (mv !== 1) { const v = mv <= 0 ? -63 : Math.max(-63, Math.min(192, Math.round(32 * Math.log2(mv)))); out[0x7C] = v & 255; }
  for (const [at, clk] of (typeof H.clocks === 'function' ? H.clocks(proj) : H.clocks)) u32(out, at, clk);
  out.set(o, HEAD); out.set(tag, HEAD + o.length);
  return out;
}
CS.vgm = { render, fits, RATE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
