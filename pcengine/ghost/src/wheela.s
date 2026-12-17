; GHOST TRAIN (PC Engine): the ferris wheel's spokes and cars drawn into VRAM (wheel.c): its parameters in o1 + 160 ..
; (WS): +0 X, +1 Y (the spoke's dot, on the grid 0-127: past it no sprite), +2 n (its dots), +3/4 the nibbles (each a
; step: its code c (4-10) → +5 + c − 4 the x step, +12 + c − 4 the y step, as turned for this spoke), +19/20 the set's
; first cell × 64; +21, +22 the spoke's loop; +24/25 a word's address, +26/27 its value, +28/29 or, +30/31 and;
; +32/33 the dot asked for (wh_addr); +23 the car's masks' index, +34, +35 its corner, +36 its row, +37 its word
; (0, 1); +38 the next phase's time, +39 a spoke begun (wheel.c); +40 the spoke's dots to draw now, +41 backward,
; +42 the first dot not drawn yet (wh_spkn)
.section .rom_bank64,"ax",@progbits
WS = o1 + 160
WSLOT = o1 + 238                 ; (WH.slot: wheel.h, checked by wheel.c)

; the grid's tables (x or y 0-127): the sprite's column (x >> 5) and row ((y >> 5) × 4) in WH.slot; the word's offset
; in its sprite's 4 cells (x & 16: + 64; y & 16: + 128, + y & 15); the dot's bit in the word's low and high bytes
TXI:
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
  .byte 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
  .byte 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2
  .byte 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2
  .byte 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3
  .byte 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3
TYI:
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4
  .byte 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4
  .byte 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8
  .byte 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8
  .byte 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12
  .byte 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12
TXL:
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64
TYL:
  .byte 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
  .byte 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143
  .byte 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
  .byte 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143
  .byte 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
  .byte 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143
  .byte 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
  .byte 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143
MLO:
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
  .byte 0, 0, 0, 0, 0, 0, 0, 0, 128, 64, 32, 16, 8, 4, 2, 1
MHI:
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0
  .byte 128, 64, 32, 16, 8, 4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0

; the word of plane 0 for the dot (WS+32, WS+33) of the set being made → WS+24/25; carry set where no sprite
wh_addr:
  ldx WS+32
  bmi 8f
  ldy WS+33
  bmi 8f
  lda TXI,x
  ora TYI,y
  phx
  tax
  lda WSLOT,x
  plx
  cmp #$FF
  beq 8f
  clc
  adc WS+20
  sta WS+25
  lda TXL,x
  ora TYL,y
  clc
  adc WS+19
  sta WS+24
  bcc 3f
  inc WS+25
3: clc
  rts
8: sec
  rts

; the word WS+24/25 read, and'd with WS+30/31, or'd with WS+28/29, written
.global wh_rmw
wh_rmw:
  lda #1
  sta vdc_ar
  st0 #1
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda $0002
  and WS+30
  ora WS+28
  sta WS+26
  lda $0003
  and WS+31
  ora WS+29
  sta WS+27
  lda #0
  sta vdc_ar
  st0 #0
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda WS+26
  sta $0002
  lda WS+27
  sta $0003
  rts

; the dot (WS, WS+1): its word's plane 0 or'd with its bit (its address → WS+24/25); carry clear: drawn, set: no
; sprite there. (The sets' first cells are multiples of 4: × 64, the address's low byte has no part of them.)
BITS8: .byte $80, $40, $20, $10, 8, 4, 2, 1
wh_plot:
  ldx WS
  bmi 9f
  ldy WS+1
  bmi 9f
  lda TXI,x
  ora TYI,y
  phx
  tax
  lda WSLOT,x
  plx
  cmp #$FF
  beq 9f
  clc
  adc WS+20
  sta WS+25
  lda TXL,x
  ora TYL,y
  sta WS+24
  lda #1
  sta vdc_ar
  st0 #1
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #0
  sta vdc_ar
  st0 #0
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda $0002
  ora MLO,x
  tay
  lda $0003
  ora MHI,x
  sty $0002
  sta $0003
  clc
  rts
9: sec
  rts

; ---- a spoke's dots (wheel.c spoke), a part at a time: at most WS+40 (1-255) a call, while WS+22 (those left) is
; not 0. The dot WS, WS+1 (the first one not drawn yet where WS+42 is not 0); the steps' place WS+3/4, WS+21 its
; nibble (forward: 0 the high one next; backward (WS+41 not 0: from the last dot, the steps undone): 1 the high one
; next). The dots of a word are or'd together, then the word is read and written once; where it follows the last one
; (the VDC's read and write addresses went on to it) its address is not set again: a spoke goes down the screen (the
; way wheel.c chose), its dots on the next row are mostly the next word ----
;   __rc2/3 the steps, rc4 X, rc5 Y, rc6 the nibble, rc7/8 the dot's word, rc9/10 the word pending (hi $FF: none),
;   rc11/12 its bits (lo, hi), rc13/14 the word after the last one written, rc15 backward, rc16 the first dot
.global wh_spkn
wh_spkn:
  lda WS+22
  bne 10f
  rts
10: lda WS+3
  sta __rc2
  lda WS+4
  sta __rc3
  lda WS+21
  sta __rc6
  lda WS
  sta __rc4
  lda WS+1
  sta __rc5
  lda WS+41
  sta __rc15
  lda WS+42
  sta __rc16
  lda #$FF
  sta __rc10
  sta __rc14
1: lda __rc16
  beq 2f
  stz __rc16
  bra 6f
2: lda __rc15
  bne 4f
  lda __rc6                      ; (forward)
  bne 3f
  lda (__rc2)
  lsr a
  lsr a
  lsr a
  lsr a
  inc __rc6
  bra 5f
3: lda (__rc2)
  and #15
  stz __rc6
  inc __rc2
  bne 5f
  inc __rc3
  bra 5f
4: lda __rc6                      ; (backward)
  bne 41f
  lda (__rc2)
  and #15
  inc __rc6
  bra 5f
41: lda (__rc2)
  lsr a
  lsr a
  lsr a
  lsr a
  stz __rc6
  ldy __rc2
  bne 42f
  dec __rc3
42: dec __rc2
5: tax                            ; (code c: its steps at WS+5 + c − 4, WS+12 + c − 4)
  clc
  lda __rc4
  adc WS+1,x
  sta __rc4
  clc
  lda __rc5
  adc WS+8,x
  sta __rc5
6: ldx __rc4
  bmi 7f
  ldy __rc5
  bmi 7f
  lda TXI,x
  ora TYI,y
  phx
  tax
  lda WSLOT,x
  plx
  cmp #$FF
  beq 7f
  clc
  adc WS+20
  sta __rc8
  lda TXL,x
  ora TYL,y
  sta __rc7
  cmp __rc9
  bne 61f
  lda __rc8
  cmp __rc10
  bne 61f
  lda MLO,x                      ; (the word pending: its bit added)
  ora __rc11
  sta __rc11
  lda MHI,x
  ora __rc12
  sta __rc12
  bra 7f
61: jsr sp_flush
  lda __rc7
  sta __rc9
  lda __rc8
  sta __rc10
  lda MLO,x
  sta __rc11
  lda MHI,x
  sta __rc12
7: dec WS+22
  beq 8f
  dec WS+40
  beq 8f
  jmp 1b
8: jsr sp_flush
  lda __rc2
  sta WS+3
  lda __rc3
  sta WS+4
  lda __rc6
  sta WS+21
  lda __rc4
  sta WS
  lda __rc5
  sta WS+1
  lda __rc16
  sta WS+42
  rts
; the word pending (rc9/10) or'd with its bits (rc11/12); X kept
sp_flush:
  lda __rc10
  cmp #$FF
  beq 9f
  cmp __rc14
  bne 1f
  lda __rc9
  cmp __rc13
  beq 2f                         ; (the VDC's addresses are at it)
1: lda #1
  sta vdc_ar
  st0 #1
  lda __rc9
  sta $0002
  lda __rc10
  sta $0003
  lda #0
  sta vdc_ar
  st0 #0
  lda __rc9
  sta $0002
  lda __rc10
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
2: lda $0002
  ora __rc11
  tay
  lda $0003
  ora __rc12
  sty $0002
  sta $0003
  clc
  lda __rc9
  adc #1
  sta __rc13
  lda __rc10
  adc #0
  sta __rc14
9: rts

; ---- the car (wheel.c car): 8 × 6 from the grid's (WS+34, WS+35): rows 0, 3-5 colour 1; rows 1-2 colour 1 at the
; ends, 2 between. The masks of 8, 6 and 2 dots at shift s (the dot's x & 15) in the word and the next (A, B: lo, hi)
M8A: .word $FF00, $7F80, $3FC0, $1FE0, $0FF0, $07F8, $03FC, $01FE, $00FF, $007F, $003F, $001F, $000F, $0007, $0003, $0001
M8B: .word 0, 0, 0, 0, 0, 0, 0, 0, 0, $8000, $C000, $E000, $F000, $F800, $FC00, $FE00
M6A: .word $7E00, $3F00, $1F80, $0FC0, $07E0, $03F0, $01F8, $00FC, $007E, $003F, $001F, $000F, $0007, $0003, $0001, $0000
M6B: .word 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, $8000, $C000, $E000, $F000, $F800, $FC00
M2A: .word $8100, $4080, $2040, $1020, $0810, $0408, $0204, $0102, $0081, $0040, $0020, $0010, $0008, $0004, $0002, $0001
M2B: .word 0, 0, 0, 0, 0, 0, 0, 0, 0, $8000, $4000, $2000, $1000, $0800, $0400, $0200
.global wh_car
wh_car:
  lda #$FF
  sta __rc14                     ; (no word written yet: rmwc)
  stz WS+37
wc_col:
  lda WS+34
  and #$F0
  ldx WS+37
  beq 1f
  clc
  adc #16
1: sta WS+32
  bpl 11f
  jmp wc_next                    ; (past the grid)
11:
  lda WS+34
  and #15
  asl a
  ldx WS+37
  beq 2f
  ora #32                        ; (B: each table's second half)
2: sta WS+23
  tax
  lda M8A,x
  ora M8A+1,x
  bne 12f
  jmp wc_next                    ; (nothing of the car in this word)
12:
  stz WS+36
wc_r:                            ; (plane 0, rows 0-5 down the word's column: mostly the next word each)
  lda WS+35
  clc
  adc WS+36
  sta WS+33
  bmi 5f
  jsr wh_addr
  bcs 5f
  ldx WS+23
  lda WS+36
  cmp #1
  beq 3f
  cmp #2
  beq 3f
  lda M8A,x                      ; (a full row: or'd with M8)
  sta WS+28
  lda M8A+1,x
  sta WS+29
  lda #$FF
  sta WS+30
  sta WS+31
  bra 4f
3: lda M2A,x                      ; (rows 1-2: or'd with M2, and'd with ~M6)
  sta WS+28
  lda M2A+1,x
  sta WS+29
  lda M6A,x
  eor #$FF
  sta WS+30
  lda M6A+1,x
  eor #$FF
  sta WS+31
4: jsr rmwc
5: inc WS+36
  lda WS+36
  cmp #6
  bne wc_r
  ldx WS+23                      ; (plane 1, rows 1-2: or'd with M6)
  lda M6A,x
  ora M6A+1,x
  beq wc_next
  lda #1
  sta WS+36
wc_p1:
  lda WS+35
  clc
  adc WS+36
  sta WS+33
  bmi 7f
  jsr wh_addr
  bcs 7f
  clc
  lda WS+24
  adc #16
  sta WS+24
  bcc 6f
  inc WS+25
6: ldx WS+23
  lda M6A,x
  sta WS+28
  lda M6A+1,x
  sta WS+29
  lda #$FF
  sta WS+30
  sta WS+31
  jsr rmwc
7: inc WS+36
  lda WS+36
  cmp #3
  bne wc_p1
wc_next:
  inc WS+37
  lda WS+37
  cmp #2
  beq 8f
  jmp wc_col
8: rts
; as wh_rmw, the VDC's addresses not set where the word follows the last one rmwc wrote (__rc13/14: the word after it)
rmwc:
  lda WS+25
  cmp __rc14
  bne 1f
  lda WS+24
  cmp __rc13
  beq 2f
1: lda #1
  sta vdc_ar
  st0 #1
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #0
  sta vdc_ar
  st0 #0
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
2: lda $0002
  and WS+30
  ora WS+28
  tay
  lda $0003
  and WS+31
  ora WS+29
  sty $0002
  sta $0003
  clc
  lda WS+24
  adc #1
  sta __rc13
  lda WS+25
  adc #0
  sta __rc14
  rts

; ---- the legs' dots over the bottom cars (wheel.c): n at (__rc2), then n × (x, y on the grid); colour 1 ----
.global wh_fix
wh_fix:
  lda (__rc2)
  sta WS+22
  beq 9f
1: inc __rc2
  bne 2f
  inc __rc3
2: lda (__rc2)
  sta WS
  inc __rc2
  bne 3f
  inc __rc3
3: lda (__rc2)
  sta WS+1
  jsr wh_plot                    ; (plane 0: its bit set)
  bcs 8f                         ; (no sprite)
  lda WS
  and #7
  tax
  lda BITS8,x
  eor #$FF
  tay
  lda #$FF
  sta WS+30
  sta WS+31
  stz WS+28
  stz WS+29
  lda WS
  and #8
  bne 4f
  sty WS+31                      ; (plane 1: its bit clear)
  bra 5f
4: sty WS+30
5: clc
  lda WS+24
  adc #16
  sta WS+24
  bcc 6f
  inc WS+25
6: jsr wh_rmw
8: dec WS+22
  bne 1b
9: rts

; ---- a sprite's still parts (wheel.c phase): 4 cells' planes 0-1 (64 bytes each) from (__rc2) to the words from
; WS+24/25 on, a cell 64 words on from the last (fast.s vdc_copy: 64 bytes a transfer, the interrupts wait for it) ----
.global wh_still
wh_still:
  lda #64
  sta blk_len
  stz blk_len+1
  lda __rc2
  sta blk_src
  lda __rc3
  sta blk_src+1
  ldx #4
1: lda #0
  sta vdc_ar
  st0 #0
  lda WS+24
  sta $0002
  lda WS+25
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  phx
  jsr vdc_copy
  plx
  clc
  lda WS+24
  adc #64
  sta WS+24
  bcc 2f
  inc WS+25
2: clc
  lda blk_src
  adc #64
  sta blk_src
  bcc 3f
  inc blk_src+1
3: dex
  bne 1b
  rts

; ---- the shown set's sprite table entries (wheel.c wh_sat): the top sprites' y (WS+24/25), the left ones' x (+26/27),
; the set's first pattern (+28/29: its cell × 2), the palette (+30), at most +31 of them ----
SATX: .byte 0, 32, 64, 96, 0, 32, 64, 96, 0, 32, 64, 96, 0, 32, 64, 96
SATY: .byte 0, 0, 0, 0, 32, 32, 32, 32, 64, 64, 64, 64, 96, 96, 96, 96
.global wh_sat2
wh_sat2:
  lda WS+31
  beq 9f
  ldx #0
1: lda WSLOT,x
  cmp #$FF
  beq 8f
  asl a
  asl a
  asl a                          ; (its pattern: the set's + 8 a sprite)
  tay
  clc
  lda WS+24
  adc SATY,x
  sta $0002
  lda WS+25
  adc #0
  sta $0003
  clc
  lda WS+26
  adc SATX,x
  sta $0002
  lda WS+27
  adc #0
  sta $0003
  tya
  clc
  adc WS+28
  sta $0002
  lda WS+29
  adc #0
  sta $0003
  lda WS+30
  sta $0002
  lda #$11
  sta $0003
  dec WS+31
  beq 9f
8: inx
  cpx #16
  bne 1b
9: rts
