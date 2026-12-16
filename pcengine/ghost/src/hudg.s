; GHOST TRAIN (PC Engine): the HUD's glyph painter (hud.c put_rowk's inner loop). Paints the 7 rows of a glyph pair
; into the tile being made (scratch, the VDC's byte order): glyph a shifted left by hg_sh, glyph b right by 8 - hg_sh,
; at tile rows hg_y0 + r (rows outside 0-7 are skipped), in the colour hp0-hp3 (each plane 0 or 0xFF). The HUD's
; texts never overlap each other or a box, so the colour's planes are OR-ed in (the tile starts clear).
.section .bss,"aw",@nobits
.global hg_a, hg_b, hg_sh, hg_y0, hp0, hp1, hp2, hp3
hg_a: .zero 2        ; glyph a's 8 bytes (0 = none)
hg_b: .zero 2        ; glyph b's (0 = none)
hg_sh: .byte 0
hg_y0: .byte 0
hp0: .byte 0
hp1: .byte 0
hp2: .byte 0
hp3: .byte 0
hg_m: .byte 0
hg_n: .byte 0
hg_t: .byte 0
hg_r: .byte 0
.text
.global hglyph
hglyph:
  lda hg_a
  sta __rc4
  lda hg_a+1
  sta __rc5
  lda hg_b
  sta __rc6
  lda hg_b+1
  sta __rc7
  stz hg_r
.Lrow:
  lda hg_r
  clc
  adc hg_y0
  cmp #8
  bcc 4f
  jmp .Lnext
4:
  asl a
  tax                 ; x = the row's byte in the tile
  stz hg_m
  ldy hg_r
  lda __rc5
  beq .Lnoa
  lda (__rc4),y
  phx
  ldx hg_sh
  beq 2f
1:
  asl a
  dex
  bne 1b
2:
  plx
  sta hg_m
.Lnoa:
  lda __rc7
  beq .Lnob
  lda (__rc6),y
  phx
  ldx hg_sh
3:
  lsr a
  inx
  cpx #8
  bne 3b
  plx
  ora hg_m
  sta hg_m
.Lnob:
  lda hg_m
  bne 5f
  jmp .Lnext
5:
  lda hp0
  beq 70f
  lda scratch,x
  ora hg_m
  sta scratch,x
70:
  lda hp1
  beq 71f
  lda scratch+1,x
  ora hg_m
  sta scratch+1,x
71:
  lda hp2
  beq 72f
  lda scratch+16,x
  ora hg_m
  sta scratch+16,x
72:
  lda hp3
  beq 73f
  lda scratch+17,x
  ora hg_m
  sta scratch+17,x
73:
.Lnext:
  inc hg_r
  lda hg_r
  cmp #7
  beq 6f
  jmp .Lrow
6:
  rts
