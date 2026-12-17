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


;  the sheen's tile (select2.c tk_prepare): its dots m = shm[l] & clip & ~tm[l] on lines la ≤ l < lb (rc2:3 shm, rc4:5
; tm, 8 bytes each; sh_io: 0-1 the tile's word to read, 2-3 the word to write, 4 la, 5 lb, 6 clip); none: A = 0, nothing
; written; else the tile read, its dots set to the colour '7' (TK7's planes), written, A = 1. About 700 cycles.
.include "build/selk.s"
.set sh_io, o0+496
.set sh_mk, o0+504
.set ztb, o0+336
.global sl_shtile
sl_shtile:
  stz sh_io+7
  ldy #7
1: cpy sh_io+4
  bcc 2f
  cpy sh_io+5
  bcs 2f
  lda (__rc4),y
  eor #$FF
  and (__rc2),y
  and sh_io+6
  bra 3f
2: cla
3: sta sh_mk,y
  tsb sh_io+7
  dey
  bpl 1b
  lda sh_io+7
  bne 4f
  rts
4: lda #1
  sta vdc_ar
  st0 #1
  lda sh_io
  sta $0002
  lda sh_io+1
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
.irp i, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30
  lda $0002
  sta ztb+\i
  lda $0003
  sta ztb+\i+1
.endr
  stz vdc_ar
  st0 #0
  lda sh_io+2
  sta $0002
  lda sh_io+3
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
.irp l, 0, 1, 2, 3, 4, 5, 6, 7
  lda ztb+2*\l
.if TK7 & 1
  ora sh_mk+\l
.else
  ora sh_mk+\l
  eor sh_mk+\l
.endif
  sta $0002
  lda ztb+2*\l+1
.if TK7 & 2
  ora sh_mk+\l
.else
  ora sh_mk+\l
  eor sh_mk+\l
.endif
  sta $0003
.endr
.irp l, 0, 1, 2, 3, 4, 5, 6, 7
  lda ztb+16+2*\l
.if TK7 & 4
  ora sh_mk+\l
.else
  ora sh_mk+\l
  eor sh_mk+\l
.endif
  sta $0002
  lda ztb+17+2*\l
.if TK7 & 8
  ora sh_mk+\l
.else
  ora sh_mk+\l
  eor sh_mk+\l
.endif
  sta $0003
.endr
  lda #1
  rts

; ---- the beam (select4.c win_prepare, page code bank 67): a tile row's masks (ZBM: per cell 8 lines × (plane 1's
; levels xor'd, plane 2's level 2)), then its lit cells' tiles ----
.section .rom_bank67,"ax",@progbits
.set zbm, om+48
.set bw_n, o0+496
.set bw_dst, o0+498
.set bw_rc, o0+500
.set bw_c, o0+501
.set bw_ox, o0+502
.set bw_l, o0+504
.set bw_k, o0+505
.set bw_cnt, o0+506
.set bw_x0, o0+507
.set bw_x1, o0+508
.set bw_m, o0+509
.set bw_e, o0+510
.set bw_mt, o0+511
.set bw_any, o0+288   ; (12: each cell's any (ZR's room: the blank's, not in use here))
sl_lm:  .byte $FF, $7F, $3F, $1F, $0F, $07, $03, $01
sl_rmi: .byte $80, $C0, $E0, $F0, $F8, $FC, $FE, $FF

; A (s8) + bw_ox, clipped to 0 … BWW
bw_sx:
  ldx #0
  cmp #$80
  bcc 1f
  ldx #$FF
1: clc
  adc bw_ox
  pha
  txa
  adc bw_ox+1
  bmi 2f
  bne 3f
  pla
  cmp #BWW+1
  bcc 4f
  lda #BWW
4: rts
2: pla
  lda #0
  rts
3: pla
  lda #BWW
  rts

;  a span's fill (FILL0: plane 1 xor'd; FILL1, the second level: also plane 2): cells X = c0 … bw_e, Y = c0 × 16 + bw_l;
; the first cell's mask in bw_x1, the last's in bw_m
.macro FILL one
  cpx bw_e
  bne 1f
  lda bw_x1
  and bw_m
  sta bw_any,x
  eor zbm,y
  sta zbm,y
.if \one
  lda bw_x1
  and bw_m
  ora zbm+1,y
  sta zbm+1,y
.endif
  jmp 9f
1: lda bw_x1
  sta bw_any,x
  eor zbm,y
  sta zbm,y
.if \one
  lda bw_x1
  ora zbm+1,y
  sta zbm+1,y
.endif
2: inx
  tya
  clc
  adc #16
  tay
  cpx bw_e
  beq 3f
  lda #$FF
  sta bw_any,x
  eor zbm,y
  sta zbm,y
.if \one
  lda #$FF
  sta zbm+1,y
.endif
  bra 2b
3: lda bw_m
  sta bw_any,x
  eor zbm,y
  sta zbm,y
.if \one
  lda bw_m
  ora zbm+1,y
  sta zbm+1,y
.endif
9:
.endm

; a tile row's lines of the shape: rc2:3 the first's (n, then n × (lo, hi) s8 from the origin), bw_l its line × 2,
; bw_ln the lines; the origin bw_ox from the window's left. rc2:3 left at the row after.
.set bw_ln, o0+332
.set bw_q, o0+333
.global sl_brow
sl_brow:
br_line:
  lda (__rc2)
  sta bw_cnt
  stz bw_k
  ldy #1
br_span:
  lda bw_cnt
  bne 2f
  ; the next line
  lda bw_k
  asl
  sec
  adc __rc2
  sta __rc2
  bcc 4f
  inc __rc3
4: inc bw_l
  inc bw_l
  dec bw_ln
  bne br_line
  lda __rc2
  sta bw_q
  lda __rc3
  sta bw_q+1
  rts
2: lda (__rc2),y
  jsr bw_sx
  sta bw_x0
  iny
  lda (__rc2),y
  jsr bw_sx
  sta bw_x1
  iny
  phy
  lda bw_x0
  cmp bw_x1
  bcc 7f
  jmp 8f
7: lda bw_x1
  dec
  tay
  and #7
  tax
  lda sl_rmi,x
  sta bw_m
  tya
  lsr
  lsr
  lsr
  sta bw_e
  lda bw_x0
  and #7
  tax
  lda sl_lm,x
  sta bw_x1
  lda bw_x0
  and #$F8
  asl
  clc
  adc bw_l
  tay
  lda bw_x0
  lsr
  lsr
  lsr
  tax
  lda bw_k
  cmp #1
  beq 5f
  FILL 0
  jmp 8f
5: FILL 1
8: ply
  inc bw_k
  dec bw_cnt
  jmp br_span

; the row's lit cells (any of ZBM's 16 bytes): the state's tile (rc2:3: the row's 12 BAT words) read, levels laid in
; planes 1, 2 where plane 3 is clear, written at bw_dst (+16 each); the list (rc4:5) gets (bw_rc + c, bw_n); bw_n++
.global sl_bcomp
sl_bcomp:
  clx
  stz bw_c
1: ldy bw_c
  lda bw_any,y
  bne 2f
  jmp 8f
2: lda bw_n
  cmp #WSN
  bcc 3f
  jmp 8f
3: lda bw_c
  asl
  tay
  lda (__rc2),y
  sta bw_x0
  iny
  lda (__rc2),y
  and #7
  sta bw_x1
.irp i, 1, 2, 3, 4
  asl bw_x0
  rol bw_x1
.endr
  lda #1
  sta vdc_ar
  st0 #1
  lda bw_x0
  sta $0002
  lda bw_x1
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
.irp i, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30
  lda $0002
  sta ztb+\i
  lda $0003
  sta ztb+\i+1
.endr
.irp l, 0, 1, 2, 3, 4, 5, 6, 7
  lda ztb+17+2*\l
  eor #$FF
  sta bw_mt
  lda zbm+2*\l,x
  and bw_mt
  ora ztb+1+2*\l
  sta ztb+1+2*\l
  lda zbm+1+2*\l,x
  and bw_mt
  ora ztb+16+2*\l
  sta ztb+16+2*\l
.endr
  stz vdc_ar
  st0 #0
  lda bw_dst
  sta $0002
  lda bw_dst+1
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
.irp i, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30
  lda ztb+\i
  sta $0002
  lda ztb+\i+1
  sta $0003
.endr
  lda bw_n
  asl
  tay
  lda bw_rc
  clc
  adc bw_c
  sta (__rc4),y
  iny
  lda bw_n
  sta (__rc4),y
  inc bw_n
  lda bw_dst
  clc
  adc #16
  sta bw_dst
  bcc 8f
  inc bw_dst+1
8: txa
  clc
  adc #16
  tax
  inc bw_c
  lda bw_c
  cmp #12
  beq 9f
  jmp 1b
9: rts

; ZBM cleared (192 bytes)
.global sl_bclr
sl_bclr:
.irp i, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
  stz bw_any+\i
.endr
.irp i, 0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 184
  stz zbm+\i
  stz zbm+\i+1
  stz zbm+\i+2
  stz zbm+\i+3
  stz zbm+\i+4
  stz zbm+\i+5
  stz zbm+\i+6
  stz zbm+\i+7
.endr
  rts

; the window's cells' BAT addresses (row × 12 + column → word)
.set wi, 0
sl_wlo:
.rept 132
  .byte ((WR_R0 + wi / WR_W) * 64 + WR_C0 + wi % WR_W) & 255
  .set wi, wi + 1
.endr
.set wi, 0
sl_whi:
.rept 132
  .byte ((WR_R0 + wi / WR_W) * 64 + WR_C0 + wi % WR_W) >> 8
  .set wi, wi + 1
.endr

; the listed cells (rc2:3: bw_n × (cell, tile)) written: bw_k 0 the state's words (rc4:5: 132), 1 the lit's (bw_dst + tile)
.global sl_wcells
sl_wcells:
  lda bw_n
  bne 1f
  rts
1: asl
  sta bw_e
  stz bw_m
2: ldy bw_m
  lda (__rc2),y
  tax
  stz vdc_ar
  st0 #0
  lda sl_wlo,x
  sta $0002
  lda sl_whi,x
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda bw_k
  bne 3f
  txa
  asl
  tay
  lda __rc5
  adc #0
  sta __rc7
  lda __rc4
  sta __rc6
  lda (__rc6),y
  sta $0002
  iny
  lda (__rc6),y
  sta $0003
  bra 4f
3: iny
  lda (__rc2),y
  clc
  adc bw_dst
  sta $0002
  lda bw_dst+1
  adc #0
  sta $0003
4: lda bw_m
  clc
  adc #2
  sta bw_m
  cmp bw_e
  bne 2b
  rts
