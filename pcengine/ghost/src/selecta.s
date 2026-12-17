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

; (select2.c tk_prepare) the letters' dots of a cell, the pop's: per line (pa[l] << d) | (pb[l] >> (8 − d)) into TMB
; (om + 200); rc2:3 pa, rc4:5 pb, d (1-4) at o0 + 510
.global sl_tmb
sl_tmb:
  ldy #7
1: lda (__rc4),y
  sta o0+511
  lda (__rc2),y
  ldx o0+510
2: asl o0+511
  rol a
  dex
  bne 2b
  sta om+200,y
  dey
  bpl 1b
  rts

;  the sheen's cells of a row (select2.c tk_prepare): for cx from ca to ce, while n < SHMAX: its tile (the cache's
; word at TKC + id, id = rowb + cx) with the band's dots SHK[kx − 8cx], clipped at the box's ends, where the letters are
; not (the cell's, or the pop's two shifted by d: sl_tmb), into the set's sheen tile n (sl_shtile); the cells kept
; (o0 + 128 + h·16). rc2:3 the letters' cell list (tx), rc4:5 their masks (tq); ZA (om + 246): ca, ce, c0, c1, l0, l1,
; rowb, kx; o0 + 454 n, 455-456 the sheen's first tile's address, 457 d, 458 h·16 (sh_io 4-5: la, lb, set before)
.set sr_ca, om+246
.set sr_ce, om+247
.set sr_c0, om+248
.set sr_c1, om+249
.set sr_l0, om+250
.set sr_l1, om+251
.set sr_rb, om+252
.set sr_kx, om+253
.set sr_n, o0+454
.set sr_dst, o0+455
.set sr_d, o0+457
.set sr_cl, o0+458
.set sr_id, o0+459
.set sr_t0, o0+504
.set sr_t1, o0+505
.section .rom_bank65.rodata,"a",@progbits
.type sr_zero, @object
.size sr_zero, 8
sr_zero:
  .byte 0, 0, 0, 0, 0, 0, 0, 0
.type sr_shk, @object
.size sr_shk, 176
sr_shk:
  .byte 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
  .byte 0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
  .byte 0x40, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
  .byte 0x20, 0x40, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00
  .byte 0x90, 0x20, 0x40, 0x80, 0x00, 0x00, 0x00, 0x00
  .byte 0xC8, 0x90, 0x20, 0x40, 0x80, 0x00, 0x00, 0x00
  .byte 0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80, 0x00, 0x00
  .byte 0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80, 0x00
  .byte 0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40, 0x80
  .byte 0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20, 0x40
  .byte 0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90, 0x20
  .byte 0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8, 0x90
  .byte 0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4, 0xC8
  .byte 0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2, 0xE4
  .byte 0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79, 0xF2
  .byte 0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C, 0x79
  .byte 0x00, 0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E, 0x3C
  .byte 0x00, 0x00, 0x00, 0x01, 0x03, 0x07, 0x0F, 0x1E
  .byte 0x00, 0x00, 0x00, 0x00, 0x01, 0x03, 0x07, 0x0F
  .byte 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x03, 0x07
  .byte 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x03
  .byte 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01
.section .rom_bank65,"ax",@progbits
; (A = a letter's mask number, 1 ..: tq + (A − 1)·8 into rc4:5)
sr_tq:
  dec a
  stz __rc5
  asl a
  rol __rc5
  asl a
  rol __rc5
  asl a
  rol __rc5
  clc
  adc __rc8
  sta __rc4
  lda __rc5
  adc __rc9
  sta __rc5
  rts
.global sl_shrow
sl_shrow:
  lda __rc2
  sta __rc6
  lda __rc3
  sta __rc7
  lda __rc4
  sta __rc8
  lda __rc5
  sta __rc9
1: lda sr_ce
  cmp sr_ca
  bcs 2f
  rts
2: lda sr_n
  cmp #SHMAX
  bcc 3f
  rts
3: lda sr_rb
  clc
  adc sr_ca
  sta sr_id
  ; (the clip)
  lda #$FF
  ldx sr_ca
  cpx sr_c0
  bne 4f
  lda sr_l0
4: cpx sr_c1
  bne 5f
  and sr_l1
5: sta sh_io+6
  ; (its tile: the cache's word)
  lda #1
  sta vdc_ar
  st0 #1
  lda sr_id
  clc
  adc #<TKC
  sta $0002
  lda #>TKC
  adc #0
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda $0002
  sta sh_io
  lda $0003
  and #7
  sta sh_io+1
  lda sh_io
  asl a
  rol sh_io+1
  asl a
  rol sh_io+1
  asl a
  rol sh_io+1
  asl a
  rol sh_io+1
  sta sh_io
  lda sr_n
  asl a
  asl a
  asl a
  asl a
  clc
  adc sr_dst
  sta sh_io+2
  lda sr_dst+1
  adc #0
  sta sh_io+3
  ; (the letters: t0, t1 (none past the row's end))
  ldy sr_id
  lda (__rc6),y
  sta sr_t0
  stz sr_t1
  lda sr_ca
  sec
  sbc #TAC0-1
  cmp #TAW
  bcs 6f
  iny
  lda (__rc6),y
  sta sr_t1
6: lda sr_d
  bne 7f
  lda sr_t0
  beq 8f
  jsr sr_tq
  bra 9f
7: lda sr_t0
  ora sr_t1
  beq 8f
  lda sr_d
  sta o0+510
  lda #<sr_zero
  sta __rc4
  lda #>sr_zero
  sta __rc5
  lda sr_t0
  beq 10f
  jsr sr_tq
10: lda __rc4
  sta __rc2
  lda __rc5
  sta __rc3
  lda #<sr_zero
  sta __rc4
  lda #>sr_zero
  sta __rc5
  lda sr_t1
  beq 11f
  jsr sr_tq
11: jsr sl_tmb
  lda #<(om+200)
  sta __rc4
  lda #>(om+200)
  sta __rc5
  bra 9f
8: lda #<sr_zero
  sta __rc4
  lda #>sr_zero
  sta __rc5
9: lda sr_ca                ; (the band's dots: SHK[kx − 8cx])
  asl a
  asl a
  asl a
  eor #$FF
  sec
  adc sr_kx
  asl a
  asl a
  asl a
  clc
  adc #<sr_shk
  sta __rc2
  lda #>sr_shk
  adc #0
  sta __rc3
  jsr sl_shtile
  cmp #0
  beq 12f
  lda sr_cl
  clc
  adc sr_n
  tax
  lda sr_id
  sta o0+128,x
  inc sr_n
12: inc sr_ca
  jmp 1b

; a ticket row's 22 words (ZR, o0 + 288) from the VDC's port (its read address set) / to it (its write address set)
.global sl_zr_in
sl_zr_in:
  .byte 0xF3            ; tai $0002, ZR, 44
  .word 0x0002, o0+288, 44
  rts
.global sl_zr_out
sl_zr_out:
  .byte 0xE3            ; tia ZR, $0002, 44
  .word o0+288, 0x0002, 44
  rts

;  the chosen ticket's list of changes into the cache (select2.c tk_prepare): n entries (c, word) at rc2:3, each its
; word at sh_io 0-1 + c, a set's tile (0x0800 | k) as sh_io 2-3 + k (TB_PT | the set's base), its own (k < TS_POP)
; as o0 + 510-511 + k (the own tiles' set). About 60 cycles each.
.global sl_tkapply
sl_tkapply:
  tax
  bne 8f
  rts
8: lda #$FF
  sta sh_io+5
  cly
1: lda (__rc2),y
  cmp sh_io+5           ; (the cell after the last: the port's address is there already)
  beq 5f
  stz vdc_ar
  st0 #0
  clc
  adc sh_io
  sta $0002
  cla
  adc sh_io+1
  sta $0003
  lda #2
  sta vdc_ar
  st0 #2
  lda (__rc2),y
5: inc a
  sta sh_io+5
  iny
  iny
  lda (__rc2),y
  bit #8
  bne 2f
  dey
  lda (__rc2),y
  sta $0002
  iny
  lda (__rc2),y
  sta $0003
  bra 3f
2: and #7
  sta sh_io+4
  bne 6f                ; (k ≥ 256: a pop's)
  dey
  lda (__rc2),y
  cmp #TS_POP
  bcs 7f                ; (a pop's tile, k ≥ TS_POP; else its own: from the own tiles' base, o0 + 510)
  clc
  adc o0+510
  sta $0002
  lda o0+511
  adc #0
  sta $0003
  iny
  bra 3f
6: dey
  lda (__rc2),y
7: clc
  adc sh_io+2
  sta $0002
  lda sh_io+4
  adc sh_io+3
  sta $0003
  iny
3: iny                  ; (the next entry; the pointer moved on before Y wraps)
  cpy #250
  bcc 4f
  tya
  clc
  adc __rc2
  sta __rc2
  bcc 10f
  inc __rc3
10: cly
4: dex
  beq 9f
  jmp 1b
9: rts

; ---- the beam (select4.c win_prepare, page code bank 67): a tile row's masks (ZBM: per cell 8 lines × (plane 1's
; levels xor'd, plane 2's level 2)), then its lit cells' tiles ----
.section .rom_bank67,"ax",@progbits
; (select4.c nums_job) the dots of a cell over two bytes: (A << s) | (X >> (8 − s)), s at o0 + 510
.global sl_dsh
sl_dsh:
  ldy o0+510
  beq 2f
  stx o0+511
1: asl o0+511
  rol a
  dey
  bne 1b
2: rts

; (select4.c fade_pals) 256 colours (rc2:3, mapped) faded into the VCE from colour A*256: the level's tables in ZBM's
; room (om+48: [64] B | R<<3 by the low 6 bits; om+112: G<<6's low [8]; om+120: G>>2 [8]); 16 colours to a sei (the
; raster's interrupt sets colour 0). About 75 cycles a colour
.set fd_rb, om+48
.set fd_gl, om+112
.set fd_gh, om+120
.set fd_lo, o0+510
.set fd_n, o0+511
.set fd_h, o0+509
.global sl_fade
sl_fade:
  sta fd_h
  stz fd_lo
fd_blk:
  sei
  lda fd_lo
  sta $0402
  lda fd_h
  sta $0403
  ldy #0
fd_c:
  lda (__rc2),y
  sta fd_n
  and #63
  tax
  lda fd_rb,x
  sta __rc4
  iny
  lda (__rc2),y
  lsr a
  lda fd_n
  rol a
  rol a
  rol a
  and #7
  tax
  lda fd_gl,x
  ora __rc4
  sta $0404
  lda fd_gh,x
  sta $0405
  iny
  cpy #32
  bne fd_c
  cli
  clc
  lda __rc2
  adc #32
  sta __rc2
  bcc 1f
  inc __rc3
1:
  clc
  lda fd_lo
  adc #16
  sta fd_lo
  bne fd_blk
  rts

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
