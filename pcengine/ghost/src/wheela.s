; GHOST TRAIN (PC Engine): the ferris wheel's still parts unpacked into VRAM (wheel.c): our LZ (tools/lzw.js), as
; scenea.s sc_lzv (an asm routine is called from its own bank only). wh_lzv(src, VRAM word address).
.section .rom_bank64,"ax",@progbits
wh_setw:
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
wh_adv:
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 1f
  inc __rc3
1: rts
.global wh_lzv
wh_lzv:
  ldy #0
  lda (__rc2),y
  sta __rc6                      ; words left
  iny
  lda (__rc2),y
  sta __rc7
  iny
  jsr wh_adv
  jsr wh_setw
  bra wh_next
wh_next:
  lda __rc6
  ora __rc7
  bne 1f
  rts
1: ldy #0
  lda (__rc2),y
  iny
  cmp #$80
  bcs wh_nolit
  ; ---- c + 1 words as they are: a block transfer (fast.s vdc_copy) ----
  inc a
  sta __rc8
  jsr wh_adv                     ; (past the item's byte)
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
  bra wh_count
wh_nolit:
  cmp #$C0
  bcs wh_match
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
  jsr wh_adv
3: lda __rc10
  sta $0002
  lda __rc11
  sta $0003
  dex
  bne 3b
  bra wh_count
wh_match:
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
  jsr wh_adv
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
wh_count:                           ; here += n, left -= n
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
6: jmp wh_next

; ---- a spoke's dots (wheel.c spoke): its parameters in o1 + 160 .. (WS in wheel.c) ----
;   +0 X, +1 Y (the dot, on the grid 0-127: past it no sprite), +2 n (its dots), +3/4 the nibbles (each a step: its
;   code c (4-10) → +5 + c − 4 the x step, +12 + c − 4 the y step, as turned for this spoke), +19/20 the set's first
;   cell × 64; each dot sets its bit in plane 0 (colour 1 over the clear or the rim)
WS = o1 + 160
WSLOT = o1 + 238                 ; (WH.slot: wheel.h, checked by wheel.c)
.global wh_spk
wh_spk:
  jsr wh_plot
  lda WS+2
  sta WS+22                      ; (dots left)
  dec WS+22
  beq 9f
  lda WS+3
  sta __rc2
  lda WS+4
  sta __rc3
  stz WS+21                      ; (0: the byte's high nibble next)
1: lda WS+21
  bne 2f
  lda (__rc2)
  lsr a
  lsr a
  lsr a
  lsr a
  inc WS+21
  bra 3f
2: lda (__rc2)
  and #15
  stz WS+21
  inc __rc2
  bne 3f
  inc __rc3
3: sec
  sbc #4
  tax
  clc
  lda WS
  adc WS+5,x
  sta WS
  clc
  lda WS+1
  adc WS+12,x
  sta WS+1
  jsr wh_plot
  dec WS+22
  bne 1b
9: rts

; the dot (WS, WS+1): its word's plane 0 or'd with its bit
BITS8: .byte $80, $40, $20, $10, 8, 4, 2, 1
wh_plot:
  lda WS
  bmi 8f
  lda WS+1
  bpl 7f
8: rts
7:
  lsr a
  lsr a
  lsr a
  and #$0C
  sta WS+23
  lda WS
  lsr a
  lsr a
  lsr a
  lsr a
  lsr a
  ora WS+23
  tax
  lda WSLOT,x
  cmp #$FF
  beq 8b
  clc
  adc WS+20
  sta WS+25                      ; (the word: high)
  lda WS+1
  and #15
  sta WS+23
  lda WS+1
  and #16
  beq 1f
  lda WS+23
  ora #128
  sta WS+23
1: lda WS
  and #16
  beq 2f
  lda WS+23
  ora #64
  sta WS+23
2: lda WS+23
  clc
  adc WS+19
  sta WS+24                      ; (low)
  bcc 3f
  inc WS+25
3: lda #1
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
  sta WS+26
  lda $0003
  sta WS+27
  lda WS
  and #7
  tax
  lda BITS8,x
  tay
  lda WS
  and #8
  bne 4f
  tya                            ; (dots 0-7 of the word: its high byte)
  ora WS+27
  sta WS+27
  bra 5f
4: tya
  ora WS+26
  sta WS+26
5: lda #0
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
9: rts

; ---- a word read, changed and written (wheel.c car_row): WS+24/25 its address, (w & WS+30/31) | WS+28/29 ----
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
