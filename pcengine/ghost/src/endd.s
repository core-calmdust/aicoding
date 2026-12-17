; GHOST TRAIN (PC Engine): THE END's fireworks (bank 7): the spark tiles and the map at the load (fw_init), and at
; the blank the BAT (fw_bat: row by row, ahead of the raster: the shown set's sparks gone back to the empty word,
; this frame's set's in); then this set is the shown one. claude/pce-ghost-spec.md §6.13.
.include "build/end.inc"
.include "src/endk.inc"
d_r = bm_vce + 60
d_n = bm_vce + 61
d_c = bm_vce + 62
d_t = bm_vce + 63            ; (fw_init: the colour, the shape, the tile's rows)
d_s = bm_vce + 64
d_m = bm_vce + 65
d_y = bm_vce + 66
BUF = bm_vce + 80            ; a tile (32 bytes)
MP = mos8(__rc2)
RL = mos8(__rc4)

.section .rom_bank7,"ax",@progbits
MRW:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_MAP + 40 * \r
.endr
RW0:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_ROW0 + TE_RMAX * \r
.endr
RW1:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_ROW1 + TE_RMAX * \r
.endr
COREM: te_corem

.global fw_bat
fw_bat:
  stz d_r
1:
  lda d_r
  asl a
  tax
  lda MRW,x
  sta MP
  lda MRW+1,x
  sta MP+1
  ; the shown set's (empty again: 255)
  lda T_SET
  bne 2f
  lda RW1,x
  sta RL
  lda RW1+1,x
  sta RL+1
  ldx d_r
  lda FW_RN1,x
  bra 3f
2:
  lda RW0,x
  sta RL
  lda RW0+1,x
  sta RL+1
  ldx d_r
  lda FW_RN0,x
3:
  sta d_n
  cly
4:
  cpy d_n
  bcs 5f
  phy
  lda (RL),y
  tay
  lda (MP),y
  cmp #255
  bne 6f
  tya
  jsr batw
  st1 #<TE_EMPTY
  st2 #>TE_EMPTY
6:
  ply
  iny
  bra 4b
5:
  ; this frame's set's
  lda d_r
  asl a
  tax
  lda T_SET
  bne 2f
  lda RW0,x
  sta RL
  lda RW0+1,x
  sta RL+1
  ldx d_r
  lda FW_RN0,x
  bra 3f
2:
  lda RW1,x
  sta RL
  lda RW1+1,x
  sta RL+1
  ldx d_r
  lda FW_RN1,x
3:
  sta d_n
  cly
4:
  cpy d_n
  bcs 5f
  phy
  lda (RL),y
  tay
  jsr batw
  lda (MP),y
  clc
  adc #<TE_SPK0
  sta $0002
  lda #>TE_SPK0
  adc #0
  sta $0003
  ply
  iny
  bra 4b
5:
  inc d_r
  lda d_r
  cmp #18
  bcs 9f
  jmp 1b
9:
  lda T_SET
  eor #1
  sta T_SET
  rts
; the VDC to write the BAT at row d_r, column A (keeps Y)
batw:
  sta d_c
  lda d_r
  lsr a
  lsr a
  tax
  lda d_r
  asl a
  asl a
  asl a
  asl a
  asl a
  asl a
  ora d_c
  stz vdc_ar
  st0 #0
  sta $0002
  stx $0003
  lda #2
  sta vdc_ar
  st0 #2
  rts

; the spark tiles (TE_SPK0: per colour c (index c + 1) 32: a 2 × 2 dot at (2 (s & 3), 2 (s >> 2)), then a dot; then
; the core's 3 discs, 'D') and the map (the shadow's empty words 255, the others 254)
.global fw_init
fw_init:
  stz vdc_ar
  st0 #0
  st1 #<(TE_SPK0 * 16)
  st2 #>(TE_SPK0 * 16)
  lda #2
  sta vdc_ar
  st0 #2
  stz d_t
1:
  stz d_s
2:
  ; the shape's rows' mask in BUF + 0..7
  ldx #7
3:
  stz BUF,x
  dex
  bpl 3b
  lda d_s
  and #3
  tax
  lda #$C0
  ldy d_s
  cpy #16
  bcc 4f
  lda #$80
4:
  cpx #0
  beq 5f
  lsr a
  lsr a
  dex
  bra 4b
5:
  sta d_m
  lda d_s
  and #12
  lsr a
  tax
  lda d_m
  sta BUF,x
  lda d_s
  cmp #16
  bcs 6f
  lda d_m
  sta BUF+1,x
6:
  lda d_t
  inc a
  jsr tile
  inc d_s
  lda d_s
  cmp #32
  bne 2b
  inc d_t
  lda d_t
  cmp #7
  bne 1b
  ; the core's discs
  ldy #0
7:
  ldx #0
8:
  lda COREM,y
  sta BUF,x
  iny
  inx
  cpx #8
  bne 8b
  phy
  lda #7
  jsr tile
  ply
  cpy #24
  bne 7b
  ; the map: TE_SHADOW's 720 words
  lda #1
  sta vdc_ar
  st0 #1
  st1 #<TE_SHADOW
  st2 #>TE_SHADOW
  lda #2
  sta vdc_ar
  st0 #2
  lda #<FW_MAP
  sta MP
  lda #>FW_MAP
  sta MP+1
  ldx #18
1:
  ldy #0
2:
  lda $0002
  eor #<TE_EMPTY
  sta d_m
  lda $0003
  eor #>TE_EMPTY
  ora d_m
  bne 3f
  lda #255
  .byte 0x2C            ; (bit abs: skips the next)
3:
  lda #254
  sta (MP),y
  iny
  cpy #40
  bne 2b
  lda MP
  clc
  adc #40
  sta MP
  bcc 4f
  inc MP+1
4:
  dex
  bne 1b
  stz FW_RN0
  ldx #35
5:
  stz FW_RN0,x
  dex
  bpl 5b
  rts
; a tile from the rows' masks BUF + 0..7 in index A (its 4 planes) to the VDC
tile:
  sta d_y
  ldx #0
1:
  ; planes 0, 1 of row x
  lda d_y
  lsr a
  lda #0
  bcc 2f
  lda BUF,x
2:
  sta $0002
  lda d_y
  and #2
  beq 3f
  lda BUF,x
3:
  sta $0003
  inx
  cpx #8
  bne 1b
  ldx #0
4:
  lda d_y
  and #4
  beq 5f
  lda BUF,x
5:
  sta $0002
  lda d_y
  and #8
  beq 6f
  lda BUF,x
6:
  sta $0003
  inx
  cpx #8
  bne 4b
  rts
