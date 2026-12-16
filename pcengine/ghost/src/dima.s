; GHOST TRAIN (PC Engine): STAGE CLEAR's dim, 16 colours at a time (clear.c dim_pals): each channel through main.c's
; tables for the level (dk_g: g << 6, dk_r: r << 3, dk_b), to the VCE from colour A | X << 8 (the interrupt also
; writes the VCE: none meanwhile). rc2:3 the colours.
.section .rom_bank14,"ax",@progbits
.global dim16
dim16:
  sei
  sta $0402
  stx $0403
  ldy #0
1:
  lda (__rc2),y
  sta __rc4
  iny
  lda (__rc2),y
  iny
  and #1
  sta __rc5
  lda __rc4
  asl
  rol __rc5
  asl
  rol __rc5
  lda __rc5
  asl
  tax
  lda dk_g+1,x
  sta __rc6
  lda dk_g,x
  sta __rc7
  lda __rc4
  lsr
  lsr
  lsr
  and #7
  tax
  lda dk_r,x
  ora __rc7
  sta __rc7
  lda __rc4
  and #7
  tax
  lda dk_b,x
  ora __rc7
  sta $0404
  lda __rc6
  sta $0405
  cpy #32
  bne 1b
  cli
  rts
