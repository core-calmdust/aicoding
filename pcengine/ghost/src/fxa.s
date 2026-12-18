; GHOST TRAIN (PC Engine): the sparks (play.h Spark: x, y, vx, vy, xf, yf, t, c), a loop in assembly each:
; fx_step (play.c step_fx, bank 3): each spark's 8.8 move, its fall (vy + 15), its time;
; fx_draw (view.c view_draw, bank 4): each one's dot (view.c dot: its cell by its colour, colour 4 (HC_7) in its last
; 8 frames) at its rounded place.
MAXFX = 22
SP_X = 0
SP_Y = 2
SP_VX = 4
SP_VY = 6
SP_XF = 8
SP_YF = 9
SP_T = 10
SP_C = 11
P = __rc2
.section .rom_bank3,"ax",@progbits
.global fx_step
fx_step:
  lda #<fx
  sta P
  lda #>fx
  sta P+1
  ldx #MAXFX
.Ls_loop:
  ldy #SP_T
  lda (P),y
  bne 0f
  jmp .Ls_next
0:
  dec a
  sta (P),y
  ; x: xf + lo(vx), x + (s8)hi(vx) + the carry
  ldy #SP_XF
  lda (P),y
  ldy #SP_VX
  clc
  adc (P),y
  ldy #SP_XF
  sta (P),y
  ldy #SP_VX+1
  lda (P),y
  sta __rc4
  ldy #SP_X
  adc (P),y
  sta (P),y
  lda #0
  bit __rc4
  bpl 1f
  lda #$FF
1:
  iny
  adc (P),y
  sta (P),y
  ; y the same
  ldy #SP_YF
  lda (P),y
  ldy #SP_VY
  clc
  adc (P),y
  ldy #SP_YF
  sta (P),y
  ldy #SP_VY+1
  lda (P),y
  sta __rc4
  ldy #SP_Y
  adc (P),y
  sta (P),y
  lda #0
  bit __rc4
  bpl 2f
  lda #$FF
2:
  iny
  adc (P),y
  sta (P),y
  ; vy + 15
  ldy #SP_VY
  lda (P),y
  clc
  adc #15
  sta (P),y
  iny
  lda (P),y
  adc #0
  sta (P),y
.Ls_next:
  lda P
  clc
  adc #12
  sta P
  bcc 3f
  inc P+1
3:
  dex
  beq 4f
  jmp .Ls_loop
4:
  rts

; (view.c: the camera in vw_cx, vw_cy; fx_cell(colour): its dot's VRAM cell, 0xFFFF none)
.section .rom_bank4,"ax",@progbits
.global fx_draw
fx_draw:
  lda #<fx
  sta P
  lda #>fx
  sta P+1
  lda #$FF
  sta __rc6               ; (the last colour, its cell in __rc7/8)
  lda #MAXFX
  sta __rc9
.Ld_loop:
  ldy #SP_T
  lda (P),y
  bne 0f
  jmp .Ld_next
0:
  cmp #9
  lda #4                  ; (HC_7: the last 8 frames)
  bcc 1f
  ldy #SP_C
  lda (P),y
1:
  cmp __rc6
  beq 2f
  sta __rc6
  ldx P                   ; (C: A the colour, A/X the cell; the __rc it may change kept on the stack)
  phx
  ldx P+1
  phx
  ldx __rc9
  phx
  jsr fx_cell
  sta __rc7
  stx __rc8
  plx
  stx __rc9
  plx
  stx P+1
  plx
  stx P
2:
  lda __rc7
  and __rc8
  cmp #$FF
  bne 4f
  jmp .Ld_next
4:
  lda __rc7
  sta sr_c
  lda __rc8
  sta sr_c+1
  ; x + (xf >> 7) - cx
  ldy #SP_XF
  lda (P),y
  asl a                   ; (the carry: xf's top bit)
  ldy #SP_X
  lda (P),y
  adc #0
  tax
  iny
  lda (P),y
  adc #0
  sta __rc10
  txa
  sec
  sbc vw_cx
  sta sr_x
  lda __rc10
  sbc vw_cx+1
  sta sr_x+1
  ; y + (yf >> 7) - cy + PY
  ldy #SP_YF
  lda (P),y
  asl a
  ldy #SP_Y
  lda (P),y
  adc #16                 ; (PY)
  tax
  iny
  lda (P),y
  adc #0
  sta __rc10
  txa
  sec
  sbc vw_cy
  sta sr_y
  lda __rc10
  sbc vw_cy+1
  sta sr_y+1
  lda #$8F                ; (SA_FRONT | SPAL_TEXT)
  sta sr_a
  stz sr_a+1
  jsr spr_rawa
.Ld_next:
  lda P
  clc
  adc #12
  sta P
  bcc 3f
  inc P+1
3:
  dec __rc9
  beq 5f
  jmp .Ld_loop
5:
  rts

; ---------------------------------------------------------------- wd_cells (view.c words, bank 4): a line of words'
; cells, 16 px apart from wd_x (screen), at wd_y: each one's cell found in the cache here (its key $8000 | slot << 4 | k),
; touched; one not there: view.c wd_new(k) (taken, drawn when new); then its entry (spa.s spr_rawa, palette 15, in front)
.section .bss,"aw",@nobits
.global wd_x, wd_y, wd_n, wd_slot
wd_x: .zero 2
wd_y: .zero 2
wd_n: .zero 1           ; its cells
wd_slot: .zero 1
wd_k: .zero 1
wd_xx: .zero 2
.section .rom_bank4,"ax",@progbits
.global wd_cells
wd_cells:
  stz wd_k
  lda wd_x
  sta wd_xx
  lda wd_x+1
  sta wd_xx+1
.Lw_cell:
  lda wd_k
  cmp wd_n
  bcc 0f
  rts
0:
  ; on the screen: -16 < xx < 320 (xx + 16 in 1 .. 335)
  lda wd_xx
  clc
  adc #16
  tax
  lda wd_xx+1
  adc #0
  bmi 8f
  beq 1f
  cmp #1
  bne 8f
  cpx #$50
  bcs 8f
  bra 2f
1:
  cpx #0
  bne 2f
8:
  jmp .Lw_next
2:
  ; the key's low byte: slot << 4 | k; hof = lo ^ (lo << 5) ^ $80 (its high byte $80)
  lda wd_slot
  asl a
  asl a
  asl a
  asl a
  ora wd_k
  sta __rc2
  asl a
  asl a
  asl a
  asl a
  asl a
  eor __rc2
  eor #$80
  tax
3:
  ldy hslot,x
  cpy #255
  beq .Lw_miss
  tya
  asl a
  tay
  lda slot_key,y
  cmp __rc2
  bne 4f
  lda slot_key+1,y
  cmp #$80
  beq .Lw_hit
4:
  inx
  bra 3b
.Lw_hit:
  tya
  lsr a
  tay
  lda frame8              ; (touched: spr.c touch)
  cmp slot_age,y
  beq 5f
  sta slot_age,y
  inc spr_used
5:
  tya
  cmp sc_nt
  bcs 6f
  adc sc_c0
  sta sr_c
  lda sc_c0+1
  adc #0
  sta sr_c+1
  bra .Lw_put
6:
  sbc sc_nt
  clc
  adc sc_r0
  sta sr_c
  stz sr_c+1
  bra .Lw_put
.Lw_miss:
  lda wd_k
  jsr wd_new
  sta sr_c
  stx sr_c+1
  and sr_c+1
  cmp #$FF
  beq .Lw_next
.Lw_put:
  lda wd_xx
  sta sr_x
  lda wd_xx+1
  sta sr_x+1
  lda wd_y
  sta sr_y
  lda wd_y+1
  sta sr_y+1
  lda #$8F
  sta sr_a
  stz sr_a+1
  jsr spr_rawa
.Lw_next:
  lda wd_xx
  clc
  adc #16
  sta wd_xx
  bcc 7f
  inc wd_xx+1
7:
  inc wd_k
  jmp .Lw_cell

; ---------------------------------------------------------------- bands_a (main.c bands, the fixed bank: the old C one's room): the raster's table
; for this frame (irq.s takes it at the blank): the HUD's two rows, the world's backdrop bands from camy (the stage's
; table: y, colour, through MPR3; the colours dimmed: main.c dim_col), the bottom's separator and HUD row. Bits 10-13 of
; a band's bx: the band + 1 (the light's colours, irq.s), not on a band of one line (no time in its interrupt).
PY = 16
PH = 212
HUDY = 60 * 8
VCE_C2 = 74               ; (build/defs.h)
.section .zp.bss,"aw",@nobits
ba_p: .zero 2
.section .bss,"aw",@nobits
ba_i: .zero 1
ba_n: .zero 1
ba_k: .zero 1
ba_x: .zero 2
ba_ye: .zero 2
.section .text.bands_a,"ax",@progbits
; colour (ba_p),y=2 → A/X dimmed
ba_col:
  ldy #2
  lda (ba_p),y
  pha
  iny
  lda (ba_p),y
  tax
  pla
  ldy dim_lv
  bne 1f
  rts
1:
  cpy dk_lv
  beq 2f
  jmp dim_col             ; (its tables made anew: main.c)
2:
  ; dk_g[(hi << 2 | lo >> 6) & 7] | dk_r[(lo >> 3) & 7] | dk_b[lo & 7]
  sta __rc2
  and #7
  tay
  lda dk_b,y
  sta __rc3
  lda __rc2
  lsr a
  lsr a
  lsr a
  and #7
  tay
  lda dk_r,y
  ora __rc3
  sta __rc3
  txa
  asl __rc2
  rol a
  asl __rc2
  rol a
  and #7
  asl a
  tay
  lda dk_g,y
  ora __rc3
  ldx dk_g+1,y
  rts
; entry n (ba_n) of the table: line A, bx ba_x | (band ba_k + 1) << 10, by: Y the low byte, __rc4 the high; the colour A/X
; (as the stack has them: lo first)
.global bands_a
bands_a:
  stz spl_line
  stz spl_bx
  stz spl_bx+1
  lda #<HUDY
  sta spl_by
  lda #>HUDY
  sta spl_by+1
  stz spl_col
  stz spl_col+1
  lda #8
  sta spl_line+1
  stz spl_bx+2
  lda #$80
  sta spl_bx+3
  lda #<(HUDY + 7)
  sta spl_by+2
  lda #>(HUDY + 7)
  sta spl_by+3
  lda #$FF
  sta spl_col+2
  sta spl_col+3
  lda camx
  sta ba_x
  lda camx+1
  and #1
  sta ba_x+1
  clc
  lda camy
  adc #<PH
  sta ba_ye
  lda camy+1
  adc #>PH
  sta ba_ye+1
  lda bands_b
  tam #8
  lda bands_o+1
  and #$1F
  ora #$60
  sta ba_p+1
  lda bands_o
  sta ba_p
  stz ba_k
  lda #1
  sta ba_i
  ; the band at the top: the last with y <= camy (its colour at (ba_p) + 2; band 0's: the table's first)
.Lb_top:
  lda ba_i
  cmp nbands
  bcs .Lb_t2
  ldy #4
  lda camy                ; y > camy: stop
  cmp (ba_p),y
  iny
  lda camy+1
  sbc (ba_p),y
  bcc .Lb_t2
  lda ba_i
  sta ba_k
  clc
  lda ba_p
  adc #4
  sta ba_p
  bcc 1f
  inc ba_p+1
1:
  inc ba_i
  bra .Lb_top
.Lb_t2:
  lda #2
  sta ba_n
  lda camy
  sec
  sbc #1
  sta __rc4
  lda camy+1
  sbc #0
  sta __rc5
  lda #PY
  jsr ba_put
  ; the bands below it on the screen (p + 4: band ba_i)
.Lb_row:
  lda ba_i
  cmp nbands
  bcs .Lb_end
  lda ba_i
  sta ba_k
  clc
  lda ba_p
  adc #4
  sta ba_p
  bcc 1f
  inc ba_p+1
1:
  ldy #0
  lda (ba_p),y
  cmp ba_ye
  iny
  lda (ba_p),y
  sbc ba_ye+1
  bcs .Lb_end
  lda (ba_p),y            ; by = y − 1
  sta __rc5
  dey
  lda (ba_p),y
  sec
  sbc #1
  sta __rc4
  bcs 2f
  dec __rc5
2:
  lda (ba_p),y            ; line PY + y − camy
  sec
  sbc camy
  clc
  adc #PY
  jsr ba_put
  inc ba_i
  bra .Lb_row
.Lb_end:
  lda bg_trk_bank
  inc a
  tam #8
  ; the bottom: the separator (the backdrop over a blank row), then the HUD's row 62 from line 230
  ldx ba_n
  lda #PY + PH
  jsr ba_one
  lda #<(63 * 8 - 1)
  sta spl_by,y
  lda #>(63 * 8 - 1)
  sta spl_by+1,y
  lda #VCE_C2
  sta spl_col,y
  lda #0
  sta spl_col+1,y
  inc ba_n
  ldx ba_n
  lda #PY + PH + 1
  sta spl_line,x
  txa
  asl a
  tay
  lda #0
  sta spl_bx,y
  lda #$80
  sta spl_bx+1,y
  lda #<(63 * 8)
  sta spl_by,y
  lda #>(63 * 8)
  sta spl_by+1,y
  lda #0
  sta spl_col,y
  sta spl_col+1,y
  inx
  lda #PY + PH + 2
  sta spl_line,x
  txa
  asl a
  tay
  lda #0
  sta spl_bx,y
  lda #$80
  sta spl_bx+1,y
  lda #<(62 * 8 - 1)
  sta spl_by,y
  lda #>(62 * 8 - 1)
  sta spl_by+1,y
  lda #0
  sta spl_col,y
  sta spl_col+1,y
  inx
  stx spl_n
  rts
; (ba_one: the separator's line A at entry X: bx $8000; the last band's bits cleared if it is one line; then Y = n·2)
ba_one:
  sta spl_line,x
  sec
  sbc spl_line-1,x
  cmp #2
  bcs 1f
  txa
  asl a
  tay
  lda spl_bx-1,y
  and #$C3
  sta spl_bx-1,y
1:
  txa
  asl a
  tay
  lda #0
  sta spl_bx,y
  lda #$80
  sta spl_bx+1,y
  rts
; entry ba_n: line A, by __rc4/5, bx ba_x | (ba_k + 1) << 10, the colour at (ba_p) + 2; then ba_n + 1
ba_put:
  ldx ba_n
  sta spl_line,x
  cpx #3
  bcc 1f
  sec
  sbc spl_line-1,x
  cmp #2
  bcs 1f
  txa
  asl a
  tay
  lda spl_bx-1,y          ; (the one before: one line)
  and #$C3
  sta spl_bx-1,y
1:
  txa
  asl a
  tay
  lda __rc4
  sta spl_by,y
  lda __rc5
  sta spl_by+1,y
  lda ba_x
  sta spl_bx,y
  lda ba_k
  inc a
  asl a
  asl a
  ora ba_x+1
  sta spl_bx+1,y
  phy
  jsr ba_col
  ply
  sta spl_col,y
  txa
  sta spl_col+1,y
  inc ba_n
  rts
