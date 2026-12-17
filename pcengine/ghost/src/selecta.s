; GHOST TRAIN (PC Engine): the mode select's routines (select2.c, page code bank 65): the packed data's unpacking
; (tools/lzw.js: fronta.s's, here callable from this bank), the beam's tiles, the palettes' fade.
;   sl_lzv  unpack data (rc2:3, mapped) into VRAM from word rc4:5
;   sl_lzr  resume one left off (FZ_LZ: src, dst, words left), at most A items
.section .rom_bank65,"ax",@progbits
.set fz_lz, om+240
; the VDC's write address (MAWR) rc4:5, then its data register
sl_setw:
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

; src += y
sl_adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts

; lzv: all of it. lzr: resumes one left off (fz_lz: src, dst, words left), at most A items, and keeps where it is
.global sl_lzv
sl_lzv:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr sl_adv
  lda #0                         ; (no limit)
  sta __rc9
  jsr sl_setw
  bra sl_next
.global sl_lzr
sl_lzr:
  sta __rc9
  ldx #5
1: lda fz_lz,x
  sta __rc2,x
  dex
  bpl 1b
  jsr sl_setw
  jsr sl_next
  ldx #5
1: lda __rc2,x
  sta fz_lz,x
  dex
  bpl 1b
  rts
sl_next:
  lda __rc6
  ora __rc7
  bne 1f
  rts
1: lda __rc9                     ; (the items allowed: 0 none counted)
  beq 1f
  dec __rc9
  bne 1f
  rts
1: ldy #0

  lda (__rc2),y
  iny
  cmp #$80
  bcs sl_nolit
  ; ---- c + 1 words as they are ----
  inc a
  sta __rc8
  tax
2: lda (__rc2),y
  iny
  sta $0002
  lda (__rc2),y
  iny
  sta $0003
  dex
  bne 2b
  jsr sl_adv
  bra sl_count
sl_nolit:
  cmp #$C0
  bcs sl_match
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
  jsr sl_adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra sl_count
sl_match:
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
  jsr sl_adv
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
sl_count:                           ; here += n, left -= n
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
6: jmp sl_next

