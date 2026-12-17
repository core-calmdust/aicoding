; GHOST TRAIN (PC Engine): the flashlight's palettes (beam2.c): the world's palettes through the light's levels (BLUT),
; one palette a call, and the light's sky colours band by band (lc_tab: irq.s writes them with each band's backdrop).
; Bank 13 (beside beam2.c).
.section .bss,"aw",@nobits
.global lc_tab
lc_tab: .zero 60        ; [band][3] (u16): the faint edge (the sky halfway to the rim), the rim, the core
bl_n = scratch + 140    ; (scratch's tail: the cone's cells use it to + 140, not in these calls)
bl_k = scratch + 141
bl_lv = scratch + 143
bl_t = __rc8            ; the level's table: B 8, R 8, G 8 (0 in the high byte: a copy)
bl_c = __rc10           ; the colour
bl_o = __rc12           ; it lit
bl_g = __rc14
.section .rom_bank13,"ax",@progbits
; bl_c (VCE G R B) through the table (bl_t) → bl_o; y kept? no (y, a)
lit:
  lda bl_c
  and #7
  tay
  lda (bl_t),y
  sta bl_o
  lda bl_c
  lsr a
  lsr a
  lsr a
  and #7
  ora #8
  tay
  lda (bl_t),y
  asl a
  asl a
  asl a
  ora bl_o
  sta bl_o
  lda bl_c+1
  lsr a
  lda bl_c
  ror a
  lsr a
  lsr a
  lsr a
  lsr a
  lsr a
  ora #16
  tay
  lda (bl_t),y
  sta bl_g
  lsr a
  lsr a
  sta bl_o+1
  lda bl_g
  asl a
  asl a
  asl a
  asl a
  asl a
  asl a
  ora bl_o
  sta bl_o
  rts

; one of the 2P lit palettes (bm_job) into bm_vce; all made: bm_job 255, bm_dirty (to the VCE at the next blank).
; The world's palettes are read from the ROM (cur_pal_b, cur_pal_o). The dark stages' rim (bm_dark) is the world unlit.
.global pal_step
pal_step:
  lda bm_job
  cmp #$FF
  bne 0f
  rts
0:
  ldx #0
  cmp bm_pals
  bcc 1f
  sbc bm_pals
  ldx #24
1:
  stx bl_lv
  asl a
  asl a
  asl a
  asl a
  asl a
  clc
  adc cur_pal_o
  sta __rc2
  lda cur_pal_o+1
  and #$1F
  adc #$60
  sta __rc3
  lda bm_job
  asl a
  asl a
  asl a
  asl a
  asl a
  clc
  adc #<bm_vce
  sta __rc4
  lda #>bm_vce
  adc #0
  sta __rc5
  lda bl_lv
  bne 2f
  lda bm_dark
  beq 2f
  stz bl_t+1
  bra 3f
2:
  clc
  lda bl_lv
  adc bm_lut
  sta bl_t
  lda bm_lut+1
  adc #0
  sta bl_t+1
3:
  tma #8
  pha
  lda cur_pal_b
  tam #8
  lda #0
  tay
  sta (__rc4),y
  iny
  sta (__rc4),y
  iny
4:
  lda (__rc2),y
  sta bl_c
  iny
  lda (__rc2),y
  sta bl_c+1
  dey
  lda bl_t+1
  beq 5f
  phy
  jsr lit
  ply
  bra 6f
5:
  lda bl_c
  sta bl_o
  lda bl_c+1
  sta bl_o+1
6:
  lda bl_o
  sta (__rc4),y
  iny
  lda bl_o+1
  sta (__rc4),y
  iny
  cpy #32
  bcc 4b
  pla
  tam #8
  inc bm_job
  lda bm_pals
  asl a
  cmp bm_job
  beq 7f
  bcs 8f
7:
  lda #$FF
  sta bm_job
  lda #1
  sta bm_dirty
8:
  rts

; the light's sky colours for each of the stage's bands (bands_b, bands_o: u16 y, u16 colour), at most 10
.global make_lc
make_lc:
  tma #8
  pha
  lda bands_b
  tam #8
  lda bands_o
  sta __rc2
  lda bands_o+1
  and #$1F
  ora #$60
  sta __rc3
  lda nbands
  cmp #11
  bcc 1f
  lda #10
1:
  sta bl_n
  bne 8f
  jmp 9f
8:
  ldx #0
  ldy #2
2:
  lda (__rc2),y
  sta bl_c
  sta bl_k
  iny
  lda (__rc2),y
  sta bl_c+1
  sta bl_k+1
  iny
  iny
  iny
  phy
  lda bm_lut
  sta bl_t
  lda bm_lut+1
  sta bl_t+1
  jsr lit
  lda bl_o
  sta lc_tab+2,x
  lda bl_o+1
  sta lc_tab+3,x
  ; the faint edge: the sky and the rim, field by field halved
  lda bl_k
  and #$C7
  sta bl_g
  lda bl_o
  and #$C7
  clc
  adc bl_g
  sta bl_g
  lda bl_k+1
  and #1
  sta bl_g+1
  lda bl_o+1
  and #1
  adc bl_g+1
  sta bl_g+1
  lda bl_g
  clc
  adc #$41
  sta bl_g
  bcc 3f
  inc bl_g+1
3:
  lsr bl_g+1
  ror bl_g
  lda bl_g
  and #$C7
  sta bl_g
  lda bl_k
  and #$38
  sta bl_c
  lda bl_o
  and #$38
  clc
  adc bl_c
  adc #8
  lsr a
  and #$38
  ora bl_g
  sta lc_tab,x
  lda bl_g+1
  and #1
  sta lc_tab+1,x
  ; the core
  lda bl_k
  sta bl_c
  lda bl_k+1
  sta bl_c+1
  clc
  lda bm_lut
  adc #24
  sta bl_t
  lda bm_lut+1
  adc #0
  sta bl_t+1
  jsr lit
  lda bl_o
  sta lc_tab+4,x
  lda bl_o+1
  sta lc_tab+5,x
  ply
  txa
  clc
  adc #6
  tax
  dec bl_n
  beq 9f
  jmp 2b
9:
  pla
  tam #8
  rts
