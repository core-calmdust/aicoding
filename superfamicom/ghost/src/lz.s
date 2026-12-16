; GHOST TRAIN (SFC) — our own LZ (tools/lz.js; claude/sfc-ghost-spec.md §18): data a screen loads once at its start
; (forced blank) is kept packed in the ROM, unpacked into WRAM $7F8000-$7FDFFF and sent from there.
; The buffer is free outside the game (the game's layer tables end at $7F97FF; the stage card's copy of sprite tiles
; at $7FC000 and the boss's paths at $7F9800 are only the game's).
.segment "CODE1"

LZBUF = $7F8000

; LzUnpack: p0 = the packed record (24-bit) → LZBUF; returns Y = the unpacked length (A16 I16). Uses t0-t6.
LzUnpack:
  AI16
  phb
  lda [p0]
  sta t0                     ; the length
  clc
  adc #.loword(LZBUF)
  sta t1                     ; the end
  ldy #2                     ; Y: the packed bytes, X: the unpacked ones
  ldx #.loword(LZBUF)
  A8
@grp:
  cpx t1
  bcs @done
  lda [p0],y
  iny
  sta t2                     ; the flags
  lda #8
  sta t3
@item:
  cpx t1
  bcs @done
  lsr t2
  bcs @match
  lda [p0],y
  iny
  sta f:LZBUF&$FF0000,x
  inx
  dec t3
  bne @item
  bra @grp
@done:
  A16
  plb
  ldy t0
  rtl
@match:
  .a8
  A16
  lda [p0],y                 ; b0 | b1 << 8
  iny
  iny
  sta t4
  and #$00F0
  beq @long
  lsr                        ; short: length n + 2, distance ((b0 & 15) << 8 | b1) + 1
  lsr
  lsr
  lsr
  inc a
  sta t5                     ; length − 1
  lda t4
  xba
  and #$0FFF
  inc a
  bra @copy
@long:
  lda t4
  and #$000F
  cmp #15
  bne @lshort
  lda t4                     ; length e + 18 (e = b1)
  xba
  and #$00FF
  clc
  adc #17
  sta t5
  lda [p0],y
  iny
  iny
  inc a
  bra @copy
@lshort:
  inc a                      ; length hi + 3; b1 was the distance's low byte
  inc a
  sta t5
  dey
  lda [p0],y
  iny
  iny
  inc a
@copy:
  sta t6                     ; the distance
  phy
  txy                        ; Y: where to (the next byte), X: from (that − distance)
  txa
  sec
  sbc t6
  tax
  lda t5
  mvn #^LZBUF, #^LZBUF       ; (byte by byte upward: an overlap repeats, as the format means)
  tyx
  ply
  A8
  dec t3
  beq :+
  jmp @item
: jmp @grp

; LzVram: as DmaVram (A = VRAM word address, X = the source's low word, t7 = its bank; forced blank), the source a
; packed record: unpacked, then sent whole. Returns Y = the bytes sent.
LzVram:
  AI16
  pha
  stx p0
  lda t7
  sta p0+2
  jsl LzUnpack
  lda #^LZBUF
  sta t7
  pla
  ldx #.loword(LZBUF)
  phy
  jsl DmaVram
  ply
  rtl
