; GHOST TRAIN (PC Engine): the VDC interrupt. The screen is cut into bands (HUD, sky, scene, ground...), each with its
; own scroll: the main code fills the next frame's table (spl_*), the vertical blank takes it, and each raster
; interrupt sets the next band's scroll (and the backdrop colour, VCE colour 0, unless the entry's colour is $FFFF).
; BYR: the line after a write shows BYR + 1, so the table holds (y - 1) for every band but the first (written in the
; blank, shown as it is on line 0). Lines: 1 to 239 (the interrupt is set one line early).
.section .zp.bss,"aw",@nobits
.global vdc_ar
vdc_ar: .byte 0
.global vbl_count
vbl_count: .byte 0
spl_i: .byte 0
lc_t: .byte 0
.section .bss,"aw",@nobits
.global spl_n, spl_line, spl_bx, spl_by, spl_col, spl_ready
spl_ready: .byte 0
spl_n: .byte 0
spl_line: .zero 16
spl_bx: .zero 32
spl_by: .zero 32
spl_col: .zero 32
cur_n: .byte 0
cur_line: .zero 16
cur_bx: .zero 32
cur_by: .zero 32
cur_col: .zero 32
.text
.global irq_vdc
irq_vdc:
  pha
  phx
  lda $0000
  bit #$04
  beq 9f
  jmp raster
9:
  bit #$20
  bne 0f
  jmp done
0:
  ; ---- vertical blank ----
  inc vbl_count
  ; the timer now (sndrv.s tmr_vbl): its count, + 1 if its interrupt waits (the counter went round), and the counter
1: lda $1403
  and #4
  sta vb_c
  ldx $0C00
  lda $1403
  and #4
  cmp vb_c
  bne 1b
  cmp #4
  lda snd_tk
  adc #0
  sta vb_k
  txa
  and #$7F
  sta vb_c
  lda spl_ready
  beq 2f
  ; take the new table
  ldx spl_n
  stx cur_n
  ldx #15
1: lda spl_line,x
  sta cur_line,x
  dex
  bpl 1b
  ldx #31
1: lda spl_bx,x
  sta cur_bx,x
  lda spl_by,x
  sta cur_by,x
  lda spl_col,x
  sta cur_col,x
  dex
  bpl 1b
  stz spl_ready
2:
  st0 #7
  lda cur_bx
  sta $0002
  lda cur_bx+1
  and #$03
  sta $0003
  ldx #0
  jsr setspr
  st0 #8
  lda cur_by
  sta $0002
  lda cur_by+1
  sta $0003
  ldx #0
  jsr setcol
  lda #1
  sta spl_i
  bra next
raster:
  ; the interrupt comes a line early (RCR = 64 + line - 1): wait past that line's scroll latch, so what is written here
  ; is taken at the start of the band's own line whatever the interrupt's delay (a block transfer can hold it ~200
  ; cycles). The backdrop colour changes during that line: the world keeps colour 0 out of every band's last row.
  ldx #18
4: dex
  bne 4b
  ldx spl_i
  txa
  asl
  tax
  st0 #7
  lda cur_bx,x
  sta $0002
  lda cur_bx+1,x
  and #$03
  sta $0003
  jsr setspr
  st0 #8
  lda cur_by,x
  sta $0002
  lda cur_by+1,x
  sta $0003
  jsr setcol
  inc spl_i
next:
  st0 #6
  ldx spl_i
  cpx cur_n
  bcs 3f
  lda cur_line,x
  clc
  adc #63
  sta $0002
  lda #0
  adc #0
  sta $0003
  bra done
3: st1 #0
  st2 #0
done:
  lda vdc_ar
  sta $0000
  plx
  pla
  rti

; sprites on in entry x/2's band, unless bit 15 of its bx (the HUD's second row: the station's sign comes down
; behind it); vdc_cr is the live control register (hw.h vinc keeps its increment)
setspr:
  st0 #5
  lda vdc_cr
  bpl 5f          ; (the BG off, the screen off: the sprites too)
  lda cur_bx+1,x
  bmi 5f
  lda vdc_cr
  ora #$40
  bra 6f
5: lda vdc_cr
  and #$BF
6: sta vdc_cr
  sta $0002
  lda vdc_cr+1
  sta $0003
  rts

; the backdrop colour of entry x/2 (x = entry * 2), unless $FFFF
setcol:
  lda cur_col+1,x
  bmi 1f
  stz $0402
  stz $0403
  lda cur_col,x
  sta $0404
  lda cur_col+1,x
  sta $0405
  ; the light's sky colours for the band (sprite palette 14, colours 13-15: beam2.c lc_tab), from bits 10-13 of bx
  lda cur_bx+1,x
  and #$3C
  beq 1f
  phy
  lsr a
  sta lc_t
  asl a
  adc lc_t        ; (c clear: the lsr of a multiple of 4)
  tay
  lda #$ED
  sta $0402
  lda #$01
  sta $0403
  lda lc_tab-6,y
  sta $0404
  lda lc_tab-5,y
  sta $0405
  lda lc_tab-4,y
  sta $0404
  lda lc_tab-3,y
  sta $0405
  lda lc_tab-2,y
  sta $0404
  lda lc_tab-1,y
  sta $0405
  ply
1: rts
