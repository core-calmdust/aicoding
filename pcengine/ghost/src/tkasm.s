; GHOST TRAIN (PC Engine): the ticket's inner loops (ticket.c), into its slice buffer: planes 0, 1 of tile t's row r at
; o0 + t*16 + r*2 (+1), planes 2, 3 at o0 + 256 + ... ; the colour in tk_col (its bits pick set / clear for each plane).
;   tk_paint(m, x): the pixels m of the row at x
;   tk_fill(c, t): tile t all colour c
;   tk_glyph(xa, sh, g, n, f): n rows of a glyph (g: its first row) shifted right sh px, from row x = xa of the tile
;     it starts in (f bit 0) and xa + 16 of the next (f bit 1, the bits shifted out)
.section .zp.bss,"aw",@nobits
.global tk_col
tk_col: .zero 1
.section .rom_bank16,"ax",@progbits
.global tk_paint, tk_fill, tk_glyph
tk_paint:                 ; A m, X x
  sta __rc10
  eor #$ff
  sta __rc11
  lda o0,x
  bbr0 tk_col, 1f
  ora __rc10
  bra 2f
1:
  and __rc11
2:
  sta o0,x
  lda o0+1,x
  bbr1 tk_col, 1f
  ora __rc10
  bra 2f
1:
  and __rc11
2:
  sta o0+1,x
  lda o0+256,x
  bbr2 tk_col, 1f
  ora __rc10
  bra 2f
1:
  and __rc11
2:
  sta o0+256,x
  lda o0+257,x
  bbr3 tk_col, 1f
  ora __rc10
  bra 2f
1:
  and __rc11
2:
  sta o0+257,x
  rts

tk_fill:                  ; A c, X t
  sta __rc10
  txa
  asl
  asl
  asl
  asl
  tax
  lda #0
  bbr0 __rc10, 1f
  lda #$ff
1:
  sta __rc11
  lda #0
  bbr1 __rc10, 1f
  lda #$ff
1:
  sta __rc12
  lda #0
  bbr2 __rc10, 1f
  lda #$ff
1:
  sta __rc13
  lda #0
  bbr3 __rc10, 1f
  lda #$ff
1:
  sta __rc14
  ldy #8
3:
  lda __rc11
  sta o0,x
  lda __rc12
  sta o0+1,x
  lda __rc13
  sta o0+256,x
  lda __rc14
  sta o0+257,x
  inx
  inx
  dey
  bne 3b
  rts

tk_glyph:                 ; A xa, X sh, rc2:3 g, rc4 n, rc5 f
  sta __rc6
  stx __rc7
  ldy #0
4:
  lda (__rc2),y
  beq 6f
  sta __rc8
  stz __rc9
  ldx __rc7
  beq 2f
1:
  lsr __rc8
  ror __rc9
  dex
  bne 1b
2:
  phy
  bbr0 __rc5, 3f
  lda __rc8
  beq 3f
  ldx __rc6
  jsr tk_paint
3:
  bbr1 __rc5, 5f
  lda __rc9
  beq 5f
  lda __rc6
  clc
  adc #16
  tax
  lda __rc9
  jsr tk_paint
5:
  ply
6:
  inc __rc6
  inc __rc6
  iny
  cpy __rc4
  bne 4b
  rts

; tk_hash(i): a hash of tile i's 32 bytes (planes 0, 1 at o0 + i*16, 2, 3 at o0 + 256 + i*16) -> A lo, X hi
; tk_find(lo, hi): the entry (0-15) of the hash table at o0 + 192 (lo bytes), + 208 (hi), + 224 / + 240 (the tile:
;   lo, hi; hi $FF: none) with that hash at or after start tk_dh0 -> A (255: none)
.global tk_hash, tk_find, tk_dh0
.section .zp.bss,"aw",@nobits
tk_dh0: .zero 1
.section .rom_bank16,"ax",@progbits
tk_hash:
  asl
  asl
  asl
  asl
  tax
  lda #$5A
  sta __rc2
  lda #$A5
  sta __rc3
  ldy #16
1:
  lda __rc2
  clc
  adc o0,x
  asl
  adc #0
  sta __rc2
  clc
  adc o0+256,x
  eor __rc3
  rol
  sta __rc3
  inx
  dey
  bne 1b
  lda __rc2
  ldx __rc3
  rts

tk_find:                  ; A lo, X hi
  sta __rc2
  stx __rc3
  ldy tk_dh0
1:
  cpy #16
  bcs 3f
  lda o0+192,y
  cmp __rc2
  bne 2f
  lda o0+208,y
  cmp __rc3
  bne 2f
  lda o0+240,y
  cmp #$FF
  beq 2f
  tya
  rts
2:
  iny
  bra 1b
3:
  lda #$FF
  rts
