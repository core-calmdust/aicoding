/* BIT8YTE — .nes ROM export: the songs as a cartridge for a Famicom / NES (or any emulator): a title screen with the
   song's name and time, ←→ (or ↑↓) to pick a song, A / START to play it from the top, B to stop. The music is the NSF's
   register stream (io/nsf.js encode) replayed once a frame from the NMI, read through an 8 KB (or 16 KB) window of
   switched PRG banks. One expansion chip at most, with the board that carries it:
     2A03 only   mapper 2  UxROM    16 KB window $8000, CHR RAM (the font is copied in at power-on)
     VRC6        mapper 24 VRC6a    16 KB window $8000, $C000 8 KB bank, CHR ROM in 1 KB banks
     VRC7        mapper 85 VRC7a     8 KB window, $C000 8 KB bank
     MMC5        mapper 5            8 KB window (PRG mode 3)
     N163        mapper 19           8 KB window
     5B          mapper 69 FME-7     8 KB window
   The FDS is a disk system, not a cartridge: no ROM for it. PRG, 8 KB units: the stream from unit 0; the next-to-last
   unit at $C000 holds DPCM bytes 0-8K; the last (fixed at $E000) holds DPCM 8K-12K at $E000 and the program at $F000. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});
// the font: the arcade 7×7 letters (bitbox G7) as tile plane 0, tiles $00-$5F (tile = ASCII code; 1 ← 2 → 3 © 4 ♥ 5 ★)
const FONT = Uint8Array.from(atob('AAAAAAAAAAAAEGD+YBAAAAAQDP4MEAAAfLrS0tyCfABs/v7+fDgQABA4/nw4bEQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGBgYGBgAGAAAAAAAAAAAAGz+bGz+bAAAAAAAAAAAAAAAAAAAAAAAAHDY2HbczHYAGBgwAAAAAAAYMGBgYDAYAGAwGBgYMGAAAFQ4/jhUAAAAMDD8MDAAAAAAAABgYMAAAAAAfAAAAAAAAAAAAGBgAAYMGDBgwAAAOEzO1uZkOAAYOBgYGBh+AHzGDjx44P4AfgwYPAbGfAAcPGzM/gwMAPzA/AYGxnwAPGDA/MbGfAD+xgwYMDAwAHjE5HiehnwAfMbGfgYMeAAAMDAAMDAAAAAAAAAAAAAADBgwYDAYDAAAAP4A/gAAAGAwGAwYMGAAfMYOHBgAGAAAAAAAAAAAADhsxsb+xsYA/MbG/MbG/AA8ZsDAwGY8APjMxsbGzPgA/sDA/MDA/gD+wMD8wMDAAD5gwM7GZj4AxsbG/sbGxgB+GBgYGBh+AA4GBgbGxnwAxszY8PjczgBgYGBgYGB+AMbu/v7WxsYAxub2/t7OxgB8xsbGxsZ8APzGxsb8wMAAfMbGxt7MegD8xsbO+NzOAHjMwHwGxnwAfhgYGBgYGADGxsbGxsZ8AMbGxu58OBAAxsbW/v7uxgDG7nw4fO7GAGZmZjwYGBgA/g4cOHDg/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4A'), c => c.charCodeAt(0));

// the boards. W: the stream window ($8000-$9FFF or -$BFFF); max: 8 KB units the board can address
const BOARDS = {
  none: { mapper: 2, W: 0x4000, max: 32, chrRam: true,
    init: () => '',
    setbank: 'tax\n  sta BANKTAB,x\n  rts' },   // UxROM has bus conflicts: the value written must equal the ROM byte there
  VRC6: { mapper: 24, W: 0x4000, max: 32,
    init: U => `lda #${U - 2}\n  sta $C000\n  lda #$20\n  sta $B003\n` + [0xD000, 0xD001, 0xD002, 0xD003, 0xE000, 0xE001, 0xE002, 0xE003].map((a, i) => `lda #${i}\n  sta $${a.toString(16)}`).join('\n'),
    setbank: 'sta $8000\n  rts' },
  VRC7: { mapper: 85, W: 0x2000, max: 64,
    init: U => `lda #${U - 2}\n  sta $9000\n  lda #0\n  sta $E000\n` + [0xA000, 0xA010, 0xB000, 0xB010, 0xC000, 0xC010, 0xD000, 0xD010].map((a, i) => `lda #${i}\n  sta $${a.toString(16)}`).join('\n'),
    setbank: 'sta $8000\n  rts' },
  MMC5: { mapper: 5, W: 0x2000, max: 128,
    init: U => `lda #3\n  sta $5100\n  sta $5101\n  lda #2\n  sta $5104\n  lda #$44\n  sta $5105\n  lda #0\n  sta $5130\n  lda #${(U - 2) | 0x80}\n  sta $5116\n  lda #${(U - 1) | 0x80}\n  sta $5117\n`
      + [0x5128, 0x5129, 0x512A, 0x512B].map((a, i) => `lda #${i}\n  sta $${a.toString(16)}`).join('\n') + '\n'
      + [0x5120, 0x5121, 0x5122, 0x5123, 0x5124, 0x5125, 0x5126, 0x5127].map((a, i) => `lda #${i}\n  sta $${a.toString(16)}`).join('\n'),
    setbank: 'ora #$80\n  sta $5114\n  rts' },
  N163: { mapper: 19, W: 0x2000, max: 64,
    init: U => `lda #${U - 2}\n  sta $F000\n  lda #$C0\n  sta $E800\n` + [0x8000, 0x8800, 0x9000, 0x9800, 0xA000, 0xA800, 0xB000, 0xB800].map((a, i) => `lda #${i}\n  sta $${a.toString(16)}`).join('\n') + '\n'
      + [[0xC000, 0xE0], [0xC800, 0xE1], [0xD000, 0xE0], [0xD800, 0xE1]].map(([a, v]) => `lda #${v}\n  sta $${a.toString(16)}`).join('\n'),
    setbank: 'and #$3F\n  sta $E000\n  rts' },   // bit 6 clear: the sound stays on
  '5B': { mapper: 69, W: 0x2000, max: 32,
    init: U => [[8, 0], [0xB, U - 2], [0xC, 0], [0xD, 0]].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, i])).map(([c, v]) => `lda #${c}\n  sta $8000\n  lda #${v}\n  sta $A000`).join('\n'),
    setbank: 'pha\n  lda #9\n  sta $8000\n  pla\n  sta $A000\n  rts' },
};
// what silences each chip before a song starts (the song's first frame writes its whole state again)
const SILENCE = {
  '2A03': 'lda #0\n  sta $4015',
  VRC6: 'lda #0\n  sta $9002\n  sta $A002\n  sta $B002',
  VRC7: 'ldx #$20\nsv7:\n  stx $9010\n  ldy #2\nsv7a:\n  dey\n  bne sv7a\n  lda #0\n  sta $9030\n  ldy #9\nsv7b:\n  dey\n  bne sv7b\n  inx\n  cpx #$26\n  bne sv7',
  MMC5: 'lda #0\n  sta $5015',
  N163: 'lda #$C0\n  sta $F800\n  ldx #64\n  lda #0\nsn1:\n  sta $4800\n  dex\n  bne sn1',
  '5B': 'lda #7\n  sta $C000\n  lda #$3F\n  sta $E000\n  ldx #8\nsb1:\n  stx $C000\n  lda #0\n  sta $E000\n  inx\n  cpx #11\n  bne sb1',
};

// text for the screen: the font's letters only (lowercase raised); a name with little of them falls back
const TILE = { '←': 1, '→': 2, '©': 3, '♥': 4, '★': 5 };
const okChar = c => TILE[c] != null || (c >= ' ' && c <= '_' && !'"$%;@[\\]^'.includes(c));
function scr(s, w, fall) {
  let t = String(s || '').normalize('NFKC').toUpperCase().replace(/\s+/g, ' ').trim();
  const good = [...t].filter(okChar).length;
  if (!t || good < [...t].length * 0.6) t = fall || '';
  t = [...t].filter(okChar).join('').slice(0, w);
  return [...t].map(c => TILE[c] != null ? TILE[c] : c.charCodeAt(0));
}
const center = (b, w) => { const pad = Math.floor((w - b.length) / 2); return Array(pad).fill(32).concat(b, Array(w - b.length - pad).fill(32)); };
const nt = (row, col) => 0x2000 + row * 32 + col;

/* the stream, packed: a run of commands already in the ROM is played again by a call, $FC lo hi bank n (the n commands
   there, then back; a run may begin and end inside a frame). The source is always plain commands (no call inside one, no
   song's end); a call never straddles a song's loop point, so the loop lands on a command or on a call. Greedy: at each
   command the longest saving among the recent places that begin with the same three commands. */
function pack(E, at) {
  const d = E.data, toks = [];   // { a, b: byte range, song, fe (the song's end), loop (its loop point), start }
  for (let k = 0; k < E.starts.length; k++) {
    const s0 = E.starts[k], s1 = k + 1 < E.starts.length ? E.starts[k + 1] : d.length;
    let i = s0;
    while (i < s1) {
      const a = i, c = d[i]; let fe = false;
      if (c === 0xFE) { i++; fe = true; } else if (c === 0xFF) i++; else if (c === 0xFD) i += 2; else i += c >= 0xF0 ? 3 : 2;
      toks.push({ a, b: i, song: k, fe, loop: a === E.loops[k], start: a === s0 });
    }
  }
  for (const t of toks) t.key = t.fe ? null : String.fromCharCode.apply(null, d.slice(t.a, t.b));
  const N = toks.length, k3 = i => i + 2 < N && toks[i].key != null ? toks[i].key + '\u0001' + toks[i + 1].key + '\u0001' + toks[i + 2].key : null;
  const out = [], lit = new Int32Array(N).fill(-1), seen = new Map(), starts = [], loops = [], MAXC = 64;
  let i = 0;
  while (i < N) {
    const t = toks[i];
    if (t.start) starts[t.song] = out.length;
    if (t.loop) loops[t.song] = out.length;
    let best = 0, bj = -1, bl = 0;
    const key = k3(i), cand = key != null ? seen.get(key) : null;
    if (cand) {
      for (let c = cand.length - 1; c >= 0 && c >= cand.length - MAXC; c--) {
        const j = cand[c]; let l = 0, by = 0;
        while (l < 255 && i + l < N && j + l < i) {
          const u = toks[i + l], v = toks[j + l];
          if (u.fe || u.song !== t.song || (l > 0 && u.loop) || lit[j + l] < 0 || u.key !== v.key) break;
          if (l > 0 && lit[j + l] !== lit[j + l - 1] + (toks[j + l - 1].b - toks[j + l - 1].a)) break;
          by += u.b - u.a; l++;
        }
        if (by - 5 > best) { best = by - 5; bj = j; bl = l; }
      }
    }
    if (best >= 3) {
      const [lo, hi, bank] = at(lit[bj]);
      out.push(0xFC, lo, hi, bank, bl);
      i += bl;
      continue;
    }
    lit[i] = out.length;
    for (let x = t.a; x < t.b; x++) out.push(d[x]);
    if (key != null) { let a2 = seen.get(key); if (!a2) seen.set(key, a2 = []); a2.push(i); }
    i++;
  }
  return Object.assign({}, E, { data: out, starts, loops, plain: d.length });
}

/* build(proj, opts) → { file, info, size, mapper, chip }. opts.songs: song indices; opts.title / author / copyright. */
function build(proj, opts) {
  opts = opts || {};
  const list = (opts.songs || proj.songs.map((s, i) => i)).map(i => proj.songs[i]);
  if (!list.length) throw new Error('ROM: no songs');
  if (list.length > 64) throw new Error('ROM:SONGS');
  // the expansion chip: the one whose channels hold notes (a chip switched on but silent is left out)
  const used = new Set();
  for (const s of list) for (const id in s.tracks) if ((s.tracks[id].notes || []).length) { const c = CS.CH.find(x => x.id === id); if (c && c.chip !== '2A03') used.add(c.chip); }
  if (used.has('FDS')) throw new Error('ROM:FDS');
  if (used.size > 1) throw new Error('ROM:MULTI:' + [...used].join('+'));
  const chip = used.size ? [...used][0] : null, B = BOARDS[chip || 'none'];
  const P2 = Object.assign({}, proj, { chips: chip ? { [chip]: chip === 'N163' ? (proj.chips.N163 || 4) : true } : {} });
  const dmc = CS.dmcLayout(proj.samples);
  if (dmc.used > 0x3000) throw new Error('ROM:DPCM');
  const W = B.W, at = o => [(0x8000 + o % W) & 255, (0x8000 + o % W) >> 8, Math.floor(o / W)];
  const E = opts.plain ? CS.nsf.encode(P2, list) : pack(CS.nsf.encode(P2, list), at);
  const nWin = Math.max(1, Math.ceil(E.data.length / W)), dataUnits = nWin * (W / 0x2000);
  let U = 4; while (U < dataUnits + 2) U *= 2;
  if (U > B.max) throw new Error('ROM:LONG:' + E.data.length + ':' + (B.max - 2) * 0x2000 + ':' + B.mapper);
  const tr = E.starts.map((b, k) => [...at(b), ...at(E.loops[k])]);
  const N = list.length, hex = v => '$' + (v & 0xFFFF).toString(16).toUpperCase();
  const bytes = a => { const out = []; for (let i = 0; i < a.length; i += 32) out.push('.byte ' + a.slice(i, i + 32).join(',')); return out.join('\n'); };
  // the screen: the title, the artist, the song's number and name, the time, the keys
  const title = center(scr(opts.title || proj.title, 28, 'BIT8YTE'), 28);
  const author = scr(opts.author || proj.author, 28, ''), copy = scr(opts.copyright || proj.copyright, 28, '');
  const names = list.map((s, k) => center(scr(CS.songTitle(s), 24, s.title ? s.name : 'SONG ' + (k + 1)), 24));
  const TEXT = [];
  const put = (row, col, arr) => { if (arr.length) TEXT.push(nt(row, col) >> 8, nt(row, col) & 255, arr.length, ...arr); };
  put(5, 2, title);
  if (author.length) put(7, 2, center(author, 28));
  put(11, 11, scr('SONG', 4)); put(11, 18, [47, ...String(N).padStart(2, '0').split('').map(c => c.charCodeAt(0))]);
  put(21, 4, scr('←→ SONG  A PLAY  B STOP', 24));
  if (copy.length) put(25, 2, center(copy, 28));
  put(27, 2, center(scr('BIT8YTE', 28), 28));
  TEXT.push(0);
  // attributes: palette 1 (gold) on the title rows, 2 (sky) on the song number, 3 (grey) on the keys and the foot
  const ATTR = new Array(64).fill(0), pal = (row, p) => { const ar = row >> 2, half = (row >> 1) & 1; for (let c = 0; c < 8; c++) { const i = ar * 8 + c; ATTR[i] = (ATTR[i] & ~(half ? 0xF0 : 0x0F)) | (half ? (p << 4) | (p << 6) : p | (p << 2)); } };
  pal(5, 1); pal(11, 2); pal(21, 3); pal(25, 3); pal(27, 3);
  const PAL = [0x0F, 0x30, 0x2D, 0x10, 0x0F, 0x37, 0x07, 0x27, 0x0F, 0x31, 0x01, 0x21, 0x0F, 0x10, 0x2D, 0x00].concat([0x0F, 0x30, 0x10, 0x00, 0x0F, 0x30, 0x10, 0x00, 0x0F, 0x30, 0x10, 0x00, 0x0F, 0x30, 0x10, 0x00]);
  const chips = ['2A03'].concat(chip ? [chip] : []);
  const src = `
ptr = $00
bank = $02
wait = $03
dst = $04
lp = $06
tmp = $09
song = $0A
pad = $0B
padold = $0C
playing = $0D
fs = $0E
s1 = $0F
s10 = $10
m1 = $11
m10 = $12
redraw = $13
src = $14
ready = $16
cnt = $17
ret = $18
incall = $1B
NSONG = ${N}
WEND = ${(0x8000 + W) >> 8}
reset:
  sei
  cld
  ldx #$40
  stx $4017
  ldx #$FF
  txs
  inx
  stx $2000
  stx $2001
  stx $4010
  bit $2002
vb1:
  bit $2002
  bpl vb1
  txa
clr:
  sta $00,x
  sta $0100,x
  sta $0200,x
  sta $0300,x
  sta $0400,x
  sta $0500,x
  sta $0600,x
  sta $0700,x
  inx
  bne clr
vb2:
  bit $2002
  bpl vb2
  ${B.init(U)}
${B.chrRam ? `  lda #<FONT
  sta src
  lda #>FONT
  sta src+1
  lda #0
  sta $2006
  sta $2006
  ldx #96
fn1:
  ldy #0
fn2:
  lda (src),y
  sta $2007
  iny
  cpy #8
  bne fn2
  ldy #0
  sty tmp
fn3:
  lda tmp
  lsr
  sta dst
  lda (src),y
  sta tmp
  eor #$FF
  and dst
  sta $2007
  iny
  cpy #8
  bne fn3
  lda src
  clc
  adc #8
  sta src
  bcc fn4
  inc src+1
fn4:
  dex
  bne fn1` : ''}
  lda #$3F
  sta $2006
  lda #0
  sta $2006
  ldx #0
pl1:
  lda PALT,x
  sta $2007
  inx
  cpx #32
  bne pl1
  lda #$20
  sta $2006
  lda #0
  sta $2006
  ldy #4
  ldx #0
  lda #$20
cl1:
  sta $2007
  dex
  bne cl1
  dey
  bne cl1
  lda #$23
  sta $2006
  lda #$C0
  sta $2006
  ldx #0
at1:
  lda ATTR,x
  sta $2007
  inx
  cpx #64
  bne at1
  lda #<TEXT
  sta src
  lda #>TEXT
  sta src+1
  jsr puts
  lda #0
  sta song
  jsr start
  jsr drawdyn
  jsr drawtime
  lda #0
  sta $2005
  sta $2005
  lda #1
  sta ready
  lda #$80
  sta $2000
forever:
  jmp forever
puts:
  ldy #0
  lda (src),y
  beq pu9
  sta $2006
  iny
  lda (src),y
  sta $2006
  iny
  lda (src),y
  tax
  iny
pu1:
  lda (src),y
  sta $2007
  iny
  dex
  bne pu1
  tya
  clc
  adc src
  sta src
  bcc puts
  inc src+1
  jmp puts
pu9:
  rts
drawdyn:
  lda #${nt(11, 16) >> 8}
  sta $2006
  lda #${nt(11, 16) & 255}
  sta $2006
  ldx song
  lda NUMA,x
  sta $2007
  lda NUMB,x
  sta $2007
  lda #${nt(13, 4) >> 8}
  sta $2006
  lda #${nt(13, 4) & 255}
  sta $2006
  lda NLO,x
  sta src
  lda NHI,x
  sta src+1
  ldy #0
dn1:
  lda (src),y
  sta $2007
  iny
  cpy #24
  bne dn1
  rts
drawtime:
  lda #${nt(16, 12) >> 8}
  sta $2006
  lda #${nt(16, 12) & 255}
  sta $2006
  lda m10
  ora #$30
  sta $2007
  lda m1
  ora #$30
  sta $2007
  lda #$3A
  sta $2007
  lda s10
  ora #$30
  sta $2007
  lda s1
  ora #$30
  sta $2007
  lda #$20
  sta $2007
  ldx #0
  lda playing
  bne dt1
  ldx #4
dt1:
  lda STATE,x
  sta $2007
  inx
  txa
  and #3
  bne dt1
  rts
nmi:
  pha
  txa
  pha
  tya
  pha
  lda ready
  beq nq
  lda redraw
  beq n1
  jsr drawdyn
  lda #0
  sta redraw
n1:
  jsr drawtime
  lda #0
  sta $2005
  sta $2005
  lda #$80
  sta $2000
  lda #$0A
  sta $2001
  lda playing
  beq n2
  jsr play
  jsr tick
n2:
  jsr input
nq:
  pla
  tay
  pla
  tax
  pla
irq:
  rti
tick:
  inc fs
  lda fs
  cmp #60
  bne t9
  lda #0
  sta fs
  inc s1
  lda s1
  cmp #10
  bne t9
  lda #0
  sta s1
  inc s10
  lda s10
  cmp #6
  bne t9
  lda #0
  sta s10
  inc m1
  lda m1
  cmp #10
  bne t9
  lda #0
  sta m1
  inc m10
  lda m10
  cmp #10
  bne t9
  lda #0
  sta m10
t9:
  rts
input:
  lda #1
  sta $4016
  lda #0
  sta $4016
  ldx #8
ip1:
  lda $4016
  and #3
  cmp #1
  rol pad
  dex
  bne ip1
  lda pad
  eor padold
  and pad
  sta tmp
  lda pad
  sta padold
  lda tmp
  and #$05
  beq i1
  inc song
  lda song
  cmp #NSONG
  bcc i0
  lda #0
  sta song
i0:
  jmp start
i1:
  lda tmp
  and #$0A
  beq i2
  lda song
  bne i15
  lda #NSONG
  sta song
i15:
  dec song
  jmp start
i2:
  lda tmp
  and #$90
  beq i3
  jmp start
i3:
  lda tmp
  and #$40
  beq i9
  lda playing
  beq i4
  lda #0
  sta playing
  jmp silence
i4:
  jmp start
i9:
  rts
start:
  jsr silence
  lda song
  jsr init
  lda #0
  sta fs
  sta s1
  sta s10
  sta m1
  sta m10
  lda #1
  sta playing
  sta redraw
  rts
silence:
  ${chips.map(c => SILENCE[c]).join('\n  ')}
  rts
init:
  sta tmp
  tax
  lda TRK0,x
  sta ptr
  lda TRK1,x
  sta ptr+1
  lda TRK2,x
  sta bank
  jsr setbank
  ldx tmp
  lda TRK3,x
  sta lp
  lda TRK4,x
  sta lp+1
  lda TRK5,x
  sta lp+2
  lda #0
  sta wait
  sta cnt
  sta incall
  lda #$0F
  sta $4015
  lda #$40
  sta $4017
  rts
setbank:
  ${B.setbank}
next:
  ldy #0
  lda (ptr),y
  inc ptr
  bne nx1
  inc ptr+1
  pha
  lda ptr+1
  cmp #WEND
  bne nx0
  lda #$80
  sta ptr+1
  inc bank
  lda bank
  jsr setbank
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
  lda incall
  beq p1
  lda cnt
  bne p1
  sta incall
  lda ret
  sta ptr
  lda ret+1
  sta ptr+1
  lda ret+2
  sta bank
  jsr setbank
p1:
  jsr next
  dec cnt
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
  cmp #$FC
  beq call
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
  jsr setbank
  jmp p0
call:
  jsr next
  sta dst
  jsr next
  sta dst+1
  jsr next
  sta tmp
  jsr next
  sta cnt
  lda #1
  sta incall
  lda ptr
  sta ret
  lda ptr+1
  sta ret+1
  lda bank
  sta ret+2
  lda dst
  sta ptr
  lda dst+1
  sta ptr+1
  lda tmp
  sta bank
  jsr setbank
  jmp p0
STATE:
  .byte 80,76,65,89,83,84,79,80
PALT:
${bytes(PAL)}
ATTR:
${bytes(ATTR)}
ALO:
${bytes(E.addrs.map(a => a & 255).concat([0]))}
AHI:
${bytes(E.addrs.map(a => a >> 8).concat([0]))}
TRK0:
${bytes(tr.map(t => t[0]))}
TRK1:
${bytes(tr.map(t => t[1]))}
TRK2:
${bytes(tr.map(t => t[2]))}
TRK3:
${bytes(tr.map(t => t[3]))}
TRK4:
${bytes(tr.map(t => t[4]))}
TRK5:
${bytes(tr.map(t => t[5]))}
NUMA:
${bytes(list.map((s, k) => 48 + Math.floor((k + 1) / 10)))}
NUMB:
${bytes(list.map((s, k) => 48 + (k + 1) % 10))}
NLO:
${bytes(list.map((s, k) => '<NAMES+' + k * 24))}
NHI:
${bytes(list.map((s, k) => '>NAMES+' + k * 24))}
${B.mapper === 2 ? 'BANKTAB:\n' + bytes(Array.from({ length: 16 }, (_, i) => i)) : ''}
${B.chrRam ? 'FONT:\n' + bytes(Array.from(FONT)) : ''}
TEXT:
${bytes(TEXT)}
NAMES:
${bytes([].concat(...names))}
`;
  const asm = CS.assemble(src, 0xF000);
  if (asm.bytes.length > 0xFFFA - 0xF000) throw new Error('ROM:BIG');
  const prg = new Uint8Array(U * 0x2000).fill(0xFF);
  prg.set(Uint8Array.from(E.data), 0);
  prg.set(dmc.mem.subarray(0, 0x2000), (U - 2) * 0x2000);
  const fx = (U - 1) * 0x2000;
  prg.set(dmc.mem.subarray(0x2000, 0x3000), fx);
  prg.set(asm.bytes, fx + 0x1000);
  const vec = [asm.sym.nmi, asm.sym.reset, asm.sym.irq]; vec.forEach((v, i) => { prg[fx + 0x1FFA + i * 2] = v & 255; prg[fx + 0x1FFB + i * 2] = v >> 8; });
  // CHR ROM: the font, plane 0 the letter, plane 1 its shadow (down-right), in tiles $00-$5F
  let chr = null;
  if (!B.chrRam) {
    chr = new Uint8Array(0x2000);
    for (let t = 0; t < 96; t++) for (let r = 0; r < 8; r++) {
      const g = FONT[t * 8 + r], up = r ? FONT[t * 8 + r - 1] : 0;
      chr[t * 16 + r] = g; chr[t * 16 + 8 + r] = (up >> 1) & ~g;
    }
  }
  const hdr = new Uint8Array(16); [0x4E, 0x45, 0x53, 0x1A].forEach((b, i) => { hdr[i] = b; });
  hdr[4] = U / 2; hdr[5] = chr ? 1 : 0; hdr[6] = ((B.mapper & 15) << 4) | 1; hdr[7] = B.mapper & 0xF0;
  const file = new Uint8Array(16 + prg.length + (chr ? chr.length : 0));
  file.set(hdr, 0); file.set(prg, 16); if (chr) file.set(chr, 16 + prg.length);
  return { file, info: E.info, bytes: E.data.length, plain: E.plain || E.data.length, size: file.length, mapper: B.mapper, chip: chip || '2A03', code: asm.bytes.length, sym: asm.sym };
}
CS.nesrom = { build, BOARDS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
