// PETTANTAN! (Mega Drive): the Z80 program. It only feeds the YM2612's DAC (channel 6): every 249 T-states it adds the
// triangle (the Famicom's 32-step bass, as a phase accumulator over a 256-entry table) and the current drum sample byte
// (read from the 68000's ROM through the bank window), and writes the sum to register 0x2A.
// The 68000 does everything else: it writes the FM and PSG registers itself, with the Z80 held (bus request), and before
// letting go it puts 0x2A back into the YM's port-0 address latch, so a DAC write the Z80 was in the middle of lands right.
// Both paths through the loop take the same time, so the samples are evenly spaced: 3579545 / 249 = 14376 Hz.
'use strict';
const { asm } = require('./z80.js');
const VARS = 0x1F00, TRIPAGE = 0x1B;
const SRC = `
TPH   equ ${VARS}
TINC  equ ${VARS + 2}
DCNT  equ ${VARS + 4}
DPTR  equ ${VARS + 6}
      org 0
      di
      ld sp,0x1B00
main:
      ld hl,(TPH)        ; 16  triangle
      ld de,(TINC)       ; 20
      add hl,de          ; 11
      ld (TPH),hl        ; 16
      ld l,h             ; 4
      ld h,${TRIPAGE}    ; 7
      ld c,(hl)          ; 7   = 81
      ld hl,(DCNT)       ; 16  drum
      ld a,h             ; 4
      or l               ; 4
      jr z,nodrum        ; 7 / 12
      dec hl             ; 6
      ld (DCNT),hl       ; 16
      ld hl,(DPTR)       ; 16
      ld a,(hl)          ; 7
      inc hl             ; 6
      ld (DPTR),hl       ; 16
      jr mix             ; 12  = 31 + 79 = 110
nodrum:
      ld hl,(DPTR)       ; 16  (36 so far) pad to 110: 16*3 + 6 + 13 + 7
      ld hl,(DPTR)       ; 16
      ld hl,(DPTR)       ; 16
      inc hl             ; 6
      ld a,(TPH)         ; 13
      ld a,0             ; 7
mix:
      add a,c            ; 4
      add a,0x80         ; 7
      ld b,a             ; 4   = 15
      ld hl,0x4000       ; 10
      ld (hl),0x2A       ; 10  (ld (hl),n)
      inc hl             ; 6
      ld (hl),b          ; 7   = 33
      jp main            ; 10
`;
// "ld (hl),0x2A" is ld (hl),n: the assembler's ld r,n form with r = (hl) gives 0x36 n — right.
function build() { const r = asm(SRC); return { bytes: r.bytes, labels: r.labels, VARS, TRIPAGE, RATE: 3579545 / 249 }; }
module.exports = { build };
if (require.main === module) { const r = build(); console.log(r.bytes.length, 'bytes', Buffer.from(r.bytes).toString('hex')); }
