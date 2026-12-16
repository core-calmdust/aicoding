; GHOST TRAIN (PC Engine): the screen's flash (flash.c), 16 colours at a time: dima.s dim16 in the flash's bank (each
; channel through main.c's tables for the level, to the VCE from colour A | X << 8; rc2:3 the colours).
.section .rom_bank26,"ax",@progbits
.global flash16
flash16:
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
