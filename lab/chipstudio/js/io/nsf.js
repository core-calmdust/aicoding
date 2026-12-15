/* BIT8YTE — NSF export. Every song is run through the sequencer frame by frame (exactly as the page plays it) and
   its register writes are stored as a stream that a small 6502 player (source below, assembled by asm6502.js) replays
   once a play call. Any NSF player that has the expansion chips plays the file: Game_Music_Emu, NSFPlay, NotSo Fatso,
   a PowerPak / Everdrive on a real Famicom.
   Stream, per frame:  i v          write v to the i-th address of the table (i < $E0)
                       $F0 r v      VRC7: r → $9010, v → $9030 (then waits the 42 cycles the chip needs)
                       $F1 a v      N163: a → $F800, v → $4800
                       $F2 r v      5B:   r → $C000, v → $E000
                       $FF          the frame ends        $FD n   the frame ends and the next n frames write nothing
                       $FE          back to the loop point
   Memory: $8000 player · $8C00/$8D00 address table lo/hi · $8E00 tracks (6 bytes: start lo/hi/bank, loop lo/hi/bank) ·
   $9000-$9FFF the stream, a 4 KB bank at a time through $5FF9 · $C000-$FFFF DPCM samples (banks 1-4). */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
const PLAYER = `
ptr = $00
bank = $02
wait = $03
dst = $04
lp = $06
tmp = $09
ALO = $8C00
AHI = $8D00
TRK = $8E00
init:
  sta tmp
  asl
  adc tmp
  asl
  tax
  lda TRK,x
  sta ptr
  lda TRK+1,x
  sta ptr+1
  lda TRK+2,x
  sta bank
  sta $5FF9
  lda TRK+3,x
  sta lp
  lda TRK+4,x
  sta lp+1
  lda TRK+5,x
  sta lp+2
  lda #0
  sta wait
  lda #$0F
  sta $4015
  lda #$40
  sta $4017
  lda #$00
  sta $4023
  lda #$83
  sta $4023
  rts
next:
  ldy #0
  lda (ptr),y
  inc ptr
  bne nx1
  inc ptr+1
  pha
  lda ptr+1
  cmp #$A0
  bne nx0
  lda #$90
  sta ptr+1
  inc bank
  lda bank
  sta $5FF9
nx0:
  pla
nx1:
  rts
play:
  lda wait
  beq p0
  dec wait
  rts
p0:
  jsr next
  cmp #$E0
  bcs spec
  tax
  lda ALO,x
  sta dst
  lda AHI,x
  sta dst+1
  jsr next
  ldy #0
  sta (dst),y
  jmp p0
spec:
  cmp #$FF
  beq done
  cmp #$FD
  beq wcmd
  cmp #$FE
  beq jloop
  cmp #$F0
  beq vrc7
  cmp #$F1
  beq n163
  jsr next
  sta $C000
  jsr next
  sta $E000
  jmp p0
vrc7:
  jsr next
  sta $9010
  jsr next
  sta $9030
  ldx #9
dl:
  dex
  bne dl
  jmp p0
n163:
  jsr next
  sta $F800
  jsr next
  sta $4800
  jmp p0
wcmd:
  jsr next
  sta wait
done:
  rts
jloop:
  lda lp
  sta ptr
  lda lp+1
  sta ptr+1
  lda lp+2
  sta bank
  sta $5FF9
  jmp p0
`;
const CHIPBIT = { VRC6: 1, VRC7: 2, FDS: 4, MMC5: 8, N163: 16, '5B': 32 };

// a song's register writes, frame by frame (the loop frame holds the full state, so the jump back lands right)
function frames(proj, song) {
  const C = CS.compile(proj, song), sq = new CS.Sequencer();
  sq.setChips(proj.chips); sq.setSamples(CS.dmcLayout(proj.samples).map); sq.load(C); sq.start(0);
  const out = [];
  for (let f = 0; f < C.len; f++) { if (f === C.loop && f > 0) sq.full = true; out.push(sq.frame([])); }
  if (C.loop < 0) { sq.stop(); out.push(sq.frame([])); }
  return { out, loop: C.loop < 0 ? -1 : Math.min(C.loop, C.len - 1), len: C.len };
}
CS.songFrames = frames;

/* the songs as one register-write stream (format above): offsets of each song's start and loop point, the address table */
function encode(proj, list) {
  const addrs = [], AI = new Map(), data = [], starts = [], loops = [], info = [];
  for (const s of list) {
    const F = frames(proj, s), base = data.length; let loopOff = -1;
    const st = [];
    let open = false, empt = 0;
    const close = () => { if (!open) return; if (empt) st.push(0xFD, empt); else st.push(0xFF); open = false; empt = 0; };
    for (let f = 0; f < F.out.length; f++) {
      const w = F.out[f];
      if (f === F.loop) { close(); loopOff = st.length; }
      else if (!w.length && open && empt < 255) { empt++; continue; }
      close();
      for (let i = 0; i < w.length; i += 2) {
        const a = w[i], v = w[i + 1] & 255;
        if (a >= 0x30000) st.push(0xF2, a & 0xFF, v);
        else if (a >= 0x20000) st.push(0xF1, a & 0x7F, v);
        else if (a >= 0x10000) st.push(0xF0, a & 0x3F, v);
        else {
          if (!AI.has(a)) { if (addrs.length >= 0xE0) throw new Error('too many registers'); AI.set(a, addrs.length); addrs.push(a); }
          st.push(AI.get(a), v);
        }
      }
      open = true;
    }
    close();
    if (F.loop < 0) { loopOff = st.length; st.push(0xFD, 255); }   // a jingle ends in silence
    st.push(0xFE);
    for (const b of st) data.push(b);
    starts.push(base); loops.push(base + loopOff);
    info.push({ name: CS.songTitle(s), secs: F.len / CS.FPS, bytes: st.length, loop: F.loop });
  }
  return { data, addrs, starts, loops, info };
}

function build(proj, opts) {
  opts = opts || {};
  const list = (opts.songs || proj.songs.map((s, i) => i)).map(i => proj.songs[i]);
  if (!list.length) throw new Error('no songs');
  if (list.length > 85) throw new Error('at most 85 songs in one NSF');
  const asm = CS.assemble(PLAYER, 0x8000);
  const code = new Uint8Array(0x1000); code.set(asm.bytes);
  const dmc = CS.dmcLayout(proj.samples), DB = 5;
  const E = encode(proj, list), data = E.data, addrs = E.addrs, info = E.info;
  const at = o => [(0x9000 + o % 0x1000) & 255, (0x9000 + o % 0x1000) >> 8, DB + Math.floor(o / 0x1000)];
  const tracks = E.starts.map((b, k) => [...at(b), ...at(E.loops[k])]);
  addrs.forEach((a, i) => { code[0xC00 + i] = a & 255; code[0xD00 + i] = a >> 8; });
  tracks.forEach((t, k) => t.forEach((b, j) => { code[0xE00 + k * 6 + j] = b; }));
  const nb = Math.ceil(data.length / 0x1000);
  if (DB + nb > 255) throw new Error('the songs are too long for one NSF');
  const hdr = new Uint8Array(128), str = (s, o) => { const t = String(s || '').normalize('NFKC').replace(/[^\x20-\x7E]/g, '?').slice(0, 31); for (let i = 0; i < t.length; i++) hdr[o + i] = t.charCodeAt(i); };
  [0x4E, 0x45, 0x53, 0x4D, 0x1A].forEach((b, i) => { hdr[i] = b; }); hdr[5] = 1; hdr[6] = list.length; hdr[7] = 1;
  const w16 = (o, v) => { hdr[o] = v & 255; hdr[o + 1] = v >> 8; };
  w16(8, 0x8000); w16(10, asm.sym.init); w16(12, asm.sym.play);
  str(opts.title || proj.title || 'BIT8YTE', 0x0E); str(opts.author || proj.author || '', 0x2E); str(opts.copyright || proj.copyright || '', 0x4E);
  w16(0x6E, 16639);
  [0, DB, 0, 0, 1, 2, 3, 4].forEach((b, i) => { hdr[0x70 + i] = b; });
  w16(0x78, 19997); hdr[0x7A] = 0;
  let chips = 0; for (const k in CHIPBIT) if (proj.chips && proj.chips[k]) chips |= CHIPBIT[k]; hdr[0x7B] = chips;
  const file = new Uint8Array(128 + 0x1000 + 0x4000 + nb * 0x1000);
  file.set(hdr, 0); file.set(code, 128); file.set(dmc.mem, 128 + 0x1000); file.set(Uint8Array.from(data), 128 + 0x5000);
  return { file, info, size: file.length };
}

/* NSFe: the same program and data in the extended format, which also carries what plain NSF cannot — UTF-8 names
   (Japanese titles), each song's name, its length (one pass; a looping song fades out over 4 s after it) — in chunks:
   INFO, BANK, RATE, auth, tlbl, time, fade, DATA, NEND. Players that read NSFe show the song names and stop on time. */
function buildNsfe(proj, opts) {
  opts = opts || {};
  const r = build(proj, opts), h = r.file;
  const enc = s => Array.from(unescape(encodeURIComponent(String(s || ''))), c => c.charCodeAt(0));
  const u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const chunk = (id, data) => [...u32(data.length), ...[...id].map(c => c.charCodeAt(0)), ...data];
  const out = [0x4E, 0x53, 0x46, 0x45];   // NSFE
  out.push(...chunk('INFO', [h[8], h[9], h[10], h[11], h[12], h[13], h[0x7A], h[0x7B], h[6], 0]));
  out.push(...chunk('BANK', Array.from(h.subarray(0x70, 0x78))));
  out.push(...chunk('RATE', [h[0x6E], h[0x6F]]));
  out.push(...chunk('auth', [].concat(enc(opts.title || proj.title || 'BIT8YTE'), 0, enc(opts.author || proj.author || ''), 0, enc(opts.copyright || proj.copyright || ''), 0, enc('BIT8YTE'), 0)));
  out.push(...chunk('tlbl', [].concat(...r.info.map(t => enc(t.name).concat(0)))));
  out.push(...chunk('time', [].concat(...r.info.map(t => u32(Math.round(t.secs * 1000))))));
  out.push(...chunk('fade', [].concat(...r.info.map(t => u32(t.loop >= 0 ? 4000 : 0)))));
  const body = new Uint8Array(out.length + 8 + (h.length - 128) + 8);
  body.set(out, 0); let p = out.length;
  body.set([...u32(h.length - 128), 0x44, 0x41, 0x54, 0x41], p); p += 8; body.set(h.subarray(128), p); p += h.length - 128;
  body.set([0, 0, 0, 0, 0x4E, 0x45, 0x4E, 0x44], p);
  return { file: body, info: r.info, size: body.length };
}
CS.nsf = { build, PLAYER, buildNsfe, encode, frames };
})(typeof globalThis !== 'undefined' ? globalThis : this);
