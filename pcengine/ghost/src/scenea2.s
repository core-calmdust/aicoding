; GHOST TRAIN (PC Engine): the scenes' palettes (scene2.c pals_send), in their bank. dk_rb (scene2.c: 64 bytes, o0 + 384)
; holds dk_b [i & 7] | dk_r [i >> 3] for a colour's low six bits, made by rb_make from main.c's tables; dim16s puts 16
; colours (rc2:3) through it and dk_g (bits 6 .. 8) to the VCE from colour A | X << 8 (the interrupt also writes the VCE:
; none meanwhile).
.section .rom_bank32,"ax",@progbits
.global rb_make
rb_make:
  ldx #63
  lda #7
  sta __rc5                      ; r
2: ldy __rc5
  lda dk_r,y
  sta __rc4
  ldy #7                         ; b
1: lda dk_b,y
  ora __rc4
  sta o0+384,x
  dex
  dey
  bpl 1b
  dec __rc5
  bpl 2b
  rts
.global dim16s
dim16s:
  sei
  sta $0402
  stx $0403
  ldy #0
1:
  lda (__rc2),y                  ; the low byte: b, r, the low two bits of g
  iny
  sta __rc4
  and #$3F
  tax
  lda o0+384,x
  sta __rc5
  lda (__rc2),y                  ; the high byte: g's top bit
  iny
  lsr
  lda __rc4
  rol
  rol
  rol
  and #7                         ; g
  asl
  tax
  lda dk_g,x
  ora __rc5
  sta $0404
  lda dk_g+1,x
  sta $0405
  cpy #32
  bne 1b
  cli
  rts
