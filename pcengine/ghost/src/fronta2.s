; GHOST TRAIN (PC Engine): the movies' routines (front2.c), in their bank: a copy of fronta.s lzv (an asm routine is
; called only from its own bank).
;   lzv2   unpack tools/lzw.js data (rc2:3, mapped) into VRAM from word rc4:5
.section .rom_bank21,"ax",@progbits
; the VDC's write address (MAWR) rc4:5, then its data register
setw:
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
adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts

; lzv: all of it. lzr: resumes one left off (fz_lz: src, dst, words left), at most A items, and keeps where it is
.global lzv2
lzv2:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr adv
  lda #0                         ; (no limit)
  sta __rc9
  jsr setw
  bra next
next:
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
  bcs nolit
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
  jsr adv
  bra count
nolit:
  cmp #$C0
  bcs match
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
  jsr adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra count
match:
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
  jsr adv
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
count:                           ; here += n, left -= n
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
6: jmp next

