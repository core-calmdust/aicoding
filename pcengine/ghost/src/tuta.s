; GHOST TRAIN (PC Engine): the tutorial's inner loops: tu_cell in bank 28 (tut3.c), tut_bands in bank 27 (main.c).
;   tu_cell (A kind, X j): a 16 × 16 sprite cell of words to the VDC (its write address set; the font, view.c FONT4 of
;     bank 4, mapped at 0x6000): kind 0 the LESSON card's letter (X: its font index; 2×, its shadow 2 px down right),
;     1 the clear screen's line (X: its 16 px column; 1×, the shadow 1 px), 2 the TUTORIAL CLEAR! banner (X: its 16 px
;     column, bit 7 its lower half: the box 256 × 26, its frame and the 2× words, game.js banner; the browser's is 262
;     wide, but 16 sprite cells are all a line can show). Colours: the words 4
;     on the shadow 15, the banner's 5 on 15 (the planes of "m | t" and of "m & ~t" by kind)
;   tut_bands: the box's raster bands into the frame's table (main.c bands, before spl_ready; tut.c)
; zp: __rc2 kind, __rc3 j, __rc4 the planes "m | t" (bit p), __rc5 row, __rc6 plane, __rc8/9 glyph a, __rc10/11
; glyph b, __rc12/13 t, __rc14/15 m, __rc16/17 a doubled row
.section .rom_bank28.rodata,"a",@progbits
.type tu_bn,@object
.type tu_pk,@object
.include "build/tutstr.inc"
.type DT,@object
DT: .byte $00,$03,$0C,$0F,$30,$33,$3C,$3F,$C0,$C3,$CC,$CF,$F0,$F3,$FC,$FF   ; (a nibble doubled)
.section .rodata.tutb,"a",@progbits   ; (the fixed banks: room)
.type BLN,@object
BLN: .byte 20, 25, 35, 45                          ; the box's bands' lines: its top, then each line's
.type BBYL,@object
BBYL: .byte <(45*8-1), <(46*8-1), <(48*8-1), <(50*8-1)   ; … their BAT rows (TR0 45: the top, then 46, 48, 50)
.type BBYH,@object
BBYH: .byte >(45*8-1), >(46*8-1), >(48*8-1), >(50*8-1)
.type BSX,@object
BSX: .byte 0, 0, 1, 2                              ; … their scrolls (the top: line 0's)
.type BEND,@object
BEND: .byte 0, 38, 48, 58                          ; its end by lines (CY + 10 L + 8)
FT = FONT4 - $2000                ; (the font through 0x6000)
.section .rom_bank28,"ax",@progbits

; __rc8 → the glyph's 8 bytes of font index A
gptr8:
  stz mos8(__rc9)
  asl
  rol mos8(__rc9)
  asl
  rol mos8(__rc9)
  asl
  rol mos8(__rc9)
  clc
  adc #<FT
  sta mos8(__rc8)
  lda mos8(__rc9)
  adc #>FT
  sta mos8(__rc9)
  rts
gptr10:
  jsr gptr8
  sta mos8(__rc11)
  lda mos8(__rc8)
  sta mos8(__rc10)
  rts
; __rc16/17 = A doubled (bit 7 → bits 15, 14)
dbl:
  pha
  lsr
  lsr
  lsr
  lsr
  tax
  lda DT,x
  sta mos8(__rc17)
  pla
  and #15
  tax
  lda DT,x
  sta mos8(__rc16)
  rts

.global tu_cell
tu_cell:
  sta mos8(__rc2)
  stx mos8(__rc3)
  ldy #4                    ; (the words: plane 2 is "m | t")
  cmp #2
  bne 1f
  ldy #5                    ; (the banner: planes 0 and 2)
1: sty mos8(__rc4)
  cmp #1
  beq 2f
  bcs 3f
  txa                       ; card: its glyph
  jsr gptr8
  bra 4f
2: txa                      ; line: glyphs 2j, 2j + 1
  asl
  tax
  lda tu_pk,x
  jsr gptr10
  lda tu_pk+1,x
  jsr gptr8
  bra 4f
3: txa                      ; banner: glyphs j − 1 and j (tu_bn has a space first)
  and #$7F
  tax
  lda tu_bn,x
  jsr gptr10
  lda tu_bn+1,x
  jsr gptr8
4: stz mos8(__rc6)
pl: stz mos8(__rc5)
rw: jsr row
  lda mos8(__rc4)                 ; the plane's word: "m | t" or "m & ~t"
  ldx mos8(__rc6)
3: lsr
  dex
  bpl 3b
  bcc 5f
  lda mos8(__rc14)
  ora mos8(__rc12)
  sta $0002
  lda mos8(__rc15)
  ora mos8(__rc13)
  sta $0003
  bra 6f
5: lda mos8(__rc12)
  eor #$FF
  and mos8(__rc14)
  sta $0002
  lda mos8(__rc13)
  eor #$FF
  and mos8(__rc15)
  sta $0003
6: inc mos8(__rc5)
  lda mos8(__rc5)
  cmp #16
  bne rw
  inc mos8(__rc6)
  lda mos8(__rc6)
  cmp #4
  bne pl
  rts

; the row __rc5's t (__rc12/13) and m (__rc14/15)
row:
  stz mos8(__rc12)
  stz mos8(__rc13)
  stz mos8(__rc14)
  stz mos8(__rc15)
  lda mos8(__rc2)
  bne 0f
  jmp rcard
0:
  cmp #1
  bne 0f
  jmp rline
0:
  ; the banner: y = row + 16 × half
  lda mos8(__rc3)
  and #$80
  lsr
  lsr
  lsr
  adc mos8(__rc5)                 ; (C clear: bit 7 shifted out of a value < 256)
  cmp #26
  bcc 0f
  jmp rw_out
0:
  tax
  lda #$FF                  ; m: the box's, all of it
  sta mos8(__rc14)
  sta mos8(__rc15)
  txa
  beq 7f                    ; (the frame's top and bottom: all of it)
  cmp #25
  beq 7f
  cmp #6                    ; the words: rows 6-19, their glyph row (y − 6) / 2
  bcc 5f
  cmp #20
  bcs 5f
  sec
  sbc #6
  lsr
  tay
  lda (mos8(__rc10)),y            ; glyph j − 1: doubled, << 7
  jsr dbl
  ldx #7
2: asl mos8(__rc16)
  rol mos8(__rc17)
  dex
  bne 2b
  lda mos8(__rc16)
  sta mos8(__rc12)
  lda mos8(__rc17)
  sta mos8(__rc13)
  lda (mos8(__rc8)),y             ; glyph j: doubled, >> 9
  jsr dbl
  lda mos8(__rc17)
  lsr
  ora mos8(__rc12)
  sta mos8(__rc12)
5: lda mos8(__rc3)                ; the frame's sides
  and #$7F
  bne 6f
  lda mos8(__rc13)
  ora #$80
  sta mos8(__rc13)
  rts
6: cmp #15
  bne 9f
  lda mos8(__rc12)
  ora #$01
  sta mos8(__rc12)
rw_out:
9: rts
7: lda mos8(__rc14)
  sta mos8(__rc12)
  lda mos8(__rc15)
  sta mos8(__rc13)
  rts
rcard:                      ; t: rows 0-13 the glyph's row / 2; m: rows 2-15 its row (− 2) / 2, >> 2
  lda mos8(__rc5)
  cmp #14
  bcs 1f
  lsr
  tay
  lda (mos8(__rc8)),y
  jsr dbl
  lda mos8(__rc16)
  sta mos8(__rc12)
  lda mos8(__rc17)
  sta mos8(__rc13)
1: lda mos8(__rc5)
  cmp #2
  bcc 9b
  sbc #2
  lsr
  tay
  lda (mos8(__rc8)),y
  jsr dbl
  lsr mos8(__rc17)
  ror mos8(__rc16)
  lsr mos8(__rc17)
  ror mos8(__rc16)
  lda mos8(__rc16)
  sta mos8(__rc14)
  lda mos8(__rc17)
  sta mos8(__rc15)
  rts
rline:                      ; t: rows 0-7 the two glyphs' rows; m: rows 1-8 the row before, >> 1
  ldy mos8(__rc5)
  cpy #8
  bcs 1f
  lda (mos8(__rc10)),y
  sta mos8(__rc13)
  lda (mos8(__rc8)),y
  sta mos8(__rc12)
1: dey
  bmi 9b
  cpy #8
  bcs 9b
  lda (mos8(__rc10)),y
  lsr
  sta mos8(__rc15)
  lda (mos8(__rc8)),y
  ror
  sta mos8(__rc14)
  rts

; ---- the bands: tut_bands (tut.c's state in the boss's fields: BS + 37 = cur[0] the lines, cur[1..3] the scrolls;
; BS + 63 = ky[0] the box up, ky[1] the cart under it: tut.c checks the offsets) ----
.section .rom_bank27,"ax",@progbits
TU_L = BS + 37
TU_S = BS + 38
TU_SHOW = BS + 63
TU_UNDER = BS + 64
.global tut_bands
tut_bands:
  lda TU_SHOW
  bne 0f
  jmp tb_out
0:
  lda TU_UNDER
  beq 1f
  lda frame
  lsr
  bcc 0f
  jmp tb_out
0:
1: ldx TU_L
  lda BEND,x
  sta mos8(__rc2)                 ; end
  ldx #2                    ; a: the first entry from line 20
2: cpx spl_n
  bcs 3f
  lda spl_line,x
  cmp #20
  bcs 3f
  inx
  bra 2b
3: stx mos8(__rc3)                ; a
  ldy #1                    ; rest: the world back at end (unless an entry starts there)
  cpx spl_n
  bcs 4f
  lda spl_line,x
  cmp mos8(__rc2)
  bcs 0f
  jmp tb_out
0:
  bne 4f
  dey
4: tya
  sec                       ; d = L + 1 + rest
  adc TU_L
  sta mos8(__rc4)
  clc
  adc spl_n
  cmp #17
  bcc 0f
  jmp tb_out
0:
  sta mos8(__rc5)                 ; the new count
  ; the world's band at end: from entry a − 1
  dex
  txa
  asl
  tay
  lda mos8(__rc2)
  sec
  sbc spl_line,x
  clc
  adc spl_by,y
  sta mos8(__rc8)
  lda spl_by+1,y
  adc #0
  sta mos8(__rc9)
  lda spl_bx,y
  sta mos8(__rc10)
  lda spl_bx+1,y
  sta mos8(__rc11)
  ; the tail moved up by d: entries n − 1 .. a
  ldx spl_n
5: dex
  bmi 6f
  cpx mos8(__rc3)
  bcc 6f
  txa
  clc
  adc mos8(__rc4)
  tay
  lda spl_line,x
  sta spl_line,y
  phx
  txa
  asl
  tax
  tya
  asl
  tay
  lda spl_bx,x
  sta spl_bx,y
  lda spl_bx+1,x
  sta spl_bx+1,y
  lda spl_by,x
  sta spl_by,y
  lda spl_by+1,x
  sta spl_by+1,y
  lda spl_col,x
  sta spl_col,y
  lda spl_col+1,x
  sta spl_col+1,y
  plx
  bra 5b
  ; the box's: c = 0 .. L at a + c, sprites off (bx bit 15), the backdrop as it is
6: ldy #0
7: tya
  clc
  adc mos8(__rc3)
  tax
  lda BLN,y
  sta spl_line,x
  txa
  asl
  tax
  phy
  lda BSX,y
  tay
  lda TU_S,y
  sta spl_bx,x
  lda #$80
  sta spl_bx+1,x
  ply
  lda BBYL,y
  sta spl_by,x
  lda BBYH,y
  sta spl_by+1,x
  lda #$FF
  sta spl_col,x
  sta spl_col+1,x
  iny
  cpy TU_L
  bcc 7b
  beq 7b
  ; the world again at end
  ldx mos8(__rc4)
  dex
  cpx TU_L
  beq 8f                    ; (d = L + 1: an entry of the world's starts there)
  tya
  clc
  adc mos8(__rc3)
  tax
  lda mos8(__rc2)
  sta spl_line,x
  txa
  asl
  tax
  lda mos8(__rc10)
  sta spl_bx,x
  lda mos8(__rc11)
  sta spl_bx+1,x
  lda mos8(__rc8)
  sta spl_by,x
  lda mos8(__rc9)
  sta spl_by+1,x
  lda #$FF
  sta spl_col,x
  sta spl_col+1,x
8: lda mos8(__rc5)
  sta spl_n
tb_out:
9: rts
