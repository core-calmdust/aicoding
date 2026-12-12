// PETTANTAN! (Mega Drive): the Z80 program. It plays the drum samples on the YM2612's DAC (channel 6) and makes every
// other YM2612 write for the 68000, one a sample, from a queue in its own RAM:
//   こあ 2026-12-12「タイトルでスネアがバツっと聞こえたりする」: the 68000 used to write the FM registers itself with the Z80
//   held, and a frame of new notes (a patch change is ~45 writes, the song's start ~160) held it for up to 76 lines —
//   the drum stopped for ~70 samples and came back, a click in the middle of a snare. Now the 68000 holds the Z80 only
//   to copy a frame's writes into the queue (a few µs a write) and never waits on the YM itself.
// Each pass of the loop is one sample, the same length whichever way it goes: 3579545 / 244 = 14670 Hz.
//   drum (78) — the next sample byte from the 68000's ROM through the bank window, or 0 when none plays
//   DAC  (38) — 0x2A to the address port, the byte + 0x80 to the data port
//   queue (128) — the oldest queued write (port 0/2, register, value), or the same time doing nothing.
// The YM's writes are kept apart: a queued register is written 107 T-states after the DAC byte, and the next DAC byte
// comes 115 after it, past the chip's busy time, so nothing needs to read the busy flag.
// The queue: QPAGE × 256, 3 bytes a write, wrapping byte by byte; QR (the Z80's read place, with the page above it)
// and QW (the 68000's write place). The 68000 keeps one byte free, so QR = QW only when it is empty.
// A new drum: the 68000 sets DCNT (samples), DPTR (0x8000 + offset in the bank) and GO; the Z80 takes them into its
// second register set (bc' = count, hl' = place) on the next pass (that one pass runs ~70 T-states long, once a hit).
'use strict';
const { asm } = require('./z80.js');
const VARS = 0x1F00, QPAGE = 0x1C;
const SRC = `
GO    equ ${VARS}
DCNT  equ ${VARS + 4}
DPTR  equ ${VARS + 6}
QR    equ ${VARS + 8}
QW    equ ${VARS + 10}
      org 0
      di
      ld sp,0x1B00
      ld hl,${QPAGE * 256}
      ld (QR),hl
      xor a
      ld (QW),a
      exx
      ld bc,0
      ld hl,0x8000
      exx
main:
      ld a,(GO)          ; 13  drum
      or a               ; 4
      jr nz,newd         ; 7
      exx                ; 4
held:
      ld a,b             ; 4
      or c               ; 4
      jr z,nod           ; 7 / 12
      dec bc             ; 6
      ld a,(hl)          ; 7
      inc hl             ; 6
      exx                ; 4
      jr dac             ; 12  = 78
nod:
      exx                ; 4   (48 so far)
      ld hl,(DCNT)       ; 16  pad
      inc hl             ; 6
      xor a              ; 4   = 78
dac:
      add a,0x80         ; 7
      ld hl,0x4000       ; 10
      ld (hl),0x2A       ; 10
      inc l              ; 4
      ld (hl),a          ; 7   = 38
      ld hl,(QR)         ; 16  queue
      ld a,(QW)          ; 13
      cp l               ; 4
      jr z,noq           ; 7 / 12
      ld b,(hl)          ; 7   port: 0 or 2
      inc l              ; 4
      ld d,(hl)          ; 7   register
      inc l              ; 4
      ld e,(hl)          ; 7   value
      inc l              ; 4
      ld (QR),hl         ; 16
      ld h,0x40          ; 7
      ld l,b             ; 4
      ld (hl),d          ; 7
      inc l              ; 4
      ld (hl),e          ; 7
      jp main            ; 10  = 128
noq:
      ld hl,(QR)         ; 16  (45 so far) pad to 118
      ld hl,(QR)         ; 16
      ld hl,(QR)         ; 16
      ld a,(QW)          ; 13
      inc hl             ; 6
      inc hl             ; 6
      jp main            ; 10  = 128
newd:
      xor a              ; 4
      ld (GO),a          ; 13
      exx                ; 4
      ld hl,(DPTR)       ; 16
      ld bc,(DCNT)       ; 20
      jr held            ; 12
`;
const CYC = 78 + 38 + 128;
function build() { const r = asm(SRC); return { bytes: r.bytes, labels: r.labels, VARS, QPAGE, RATE: 3579545 / CYC }; }
module.exports = { build };
if (require.main === module) { const r = build(); console.log(r.bytes.length, 'bytes', (3579545 / CYC).toFixed(1), 'Hz', Buffer.from(r.bytes).toString('hex')); }
