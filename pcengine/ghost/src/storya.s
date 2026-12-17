; GHOST TRAIN (PC Engine): the opening's data unpacked into VRAM (story.c): our LZ (tools/lzw.js), as scenea.s sc_lzv
; (an asm routine is called from its own bank only). st_lzv(src, VRAM word address).
.section .rom_bank68,"ax",@progbits
st_setw:
  lda #0
  sta vdc_ar
  st0 #0
  lda __rc4
  sta $0002
  lda __rc5
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  rts
st_adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts
.global st_lzv
st_lzv:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr st_adv
  jsr st_setw
  bra st_next
st_next:
  lda __rc6
  ora __rc7
  bne 1f
  rts
1: ldy #0
  lda (__rc2),y
  iny
  cmp #$80
  bcs st_nolit
  ; ---- c + 1 words as they are: a block transfer (fast.s vdc_copy) ----
  inc a
  sta __rc8
  jsr st_adv                     ; (past the item's byte)
  lda __rc8
  asl a
  sta blk_len
  stz blk_len+1
  rol blk_len+1
  lda __rc2
  sta blk_src
  lda __rc3
  sta blk_src+1
  jsr vdc_copy
  clc
  lda __rc2
  adc blk_len
  sta __rc2
  lda __rc3
  adc blk_len+1
  sta __rc3
  bra st_count
st_nolit:
  cmp #$C0
  bcs st_match
  ; ---- one word (c & 0x3F) + 2 times ----
  and #$3F
  inc a
  inc a
  sta __rc8
  tax
  lda (__rc2),y
  sta __rc10
  iny
  lda (__rc2),y
  iny
  sta __rc11
  jsr st_adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra st_count
st_match:
  ; ---- (c & 0x3F) + 2 words from d back ----
  and #$3F
  inc a
  inc a
  sta __rc8
  sec                            ; the read address: here - d
  lda __rc4
  sbc (__rc2),y
  sta __rc10
  iny
  lda __rc5
  sbc (__rc2),y
  sta __rc11
  iny
  jsr st_adv
  lda #1
  sta vdc_ar
  st0 #1
  lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  ldx __rc8
4: lda $0002
  sta $0002
  lda $0003
  sta $0003
  dex
  bne 4b
st_count:                           ; here += n, left -= n
  lda __rc8
  clc
  adc __rc4
  sta __rc4
  bcc 5f
  inc __rc5
5: sec
  lda __rc6
  sbc __rc8
  sta __rc6
  bcs 6f
  dec __rc7
6: jmp st_next
