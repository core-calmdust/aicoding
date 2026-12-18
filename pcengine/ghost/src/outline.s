; GHOST TRAIN (PC Engine): the light's outline: the reach of its beam (what it catches), a line one dot wide in front of
; the scenery, and its place in the sprite table. The cone's first level (cone12.s: the lamp, its corners X+ and X− on
; its circle, the tip: cs_vx, cs_vy) gives four straight lines; each is drawn with one 16 × 16 cell of its slope repeated
; along it (flipped for the other ways) and one for its end (cut to its length): 8 cells of the cache at most (keys
; $C7E0 .. $C7E7) whatever the length. Their entries, from the lamp, are kept in two cells ($C7E8: a header of the
; cells' slots, then 12 entries; $C7E9: 16), copied each frame into the table with the lamp's place added, before the
; light's fill (conea.s cone_sata): the outline is the last of the light given up for want of room. Made again when the
; cone changes (beam.c cone_setup sets ol_n bit 6), in what is left of a frame (cone_end).
; ol_n (cz_kb + 1): the entries (bits 0-5); bit 6: to be made; bit 7: none ready.
.include "src/cone.inc"
OLN = cz_kb + 1
OL_MAX = 28
OL_HUD = 64 + 8            ; (sprites show on the HUD's first row, its lives: an entry above it hidden)
OL_ATTR = $8F              ; (palette 15, the HUD's: colour 8 its yellow; in front of the scenery)
; (ol_build's work, in scratch: the HUD's only in hud_step)
ROWS = scratch             ; a cell's 16 rows (its fourth plane: hi, lo)
OLS = base_pal + 2         ; the 8 cells' slots (its work kept from piece to piece, ol_step: where the fill's making's
OLE = base_pal + 10        ;   is, fill.s, that made after it)
T0 = base_pal + 11         ; the table's cells, the second's slot
T1 = base_pal + 13
S1 = base_pal + 15
G_PXL = base_pal + 16      ; each line's [4]: P, from the lamp (s16)
G_PXH = base_pal + 20
G_PYL = base_pal + 24
G_PYH = base_pal + 28
G_XM = base_pal + 32       ; 1: along x (else along y)
G_NG = base_pal + 36       ; $80: the minor way negative (its cells flipped)
G_M = base_pal + 40        ; its length along the major way (px: the cone is shorter than 256)
G_FL = base_pal + 44       ; its slope (8.8, 0 .. $100)
G_FH = base_pal + 48
G_CBL = base_pal + 52      ; its slope's cell ($FFFF: none), its end's
G_CBH = base_pal + 56
G_CEL = base_pal + 60
G_CEH = base_pal + 64
J = base_pal + 68          ; the line
K = scratch + 99           ; its entry
ACL = scratch + 100        ; 128 + k·16·F (u16)
ACH = scratch + 101
EX = scratch + 102         ; the entry's major way's place (s16): x, y
EY = scratch + 104
N = scratch + 106          ; its cells along it
OKF = scratch + 107
BASE = base_pal + 69       ; the set being made: its keys' low byte ($E0, $F0)
OBS = base_pal + 90        ; its making's next piece (0: none; cone_end)
OBW = base_pal + 93        ; (frames it has waited for time)
OB_WT = 4
OST = base_pal + 95        ; (ol_sat: the outline's entries put one in OST; ol_put: its count)
OSC = base_pal + 96
OBD = base_pal + 94        ; (frames till it is tried again)
OB_DL = 12
OCP = scratch + 108        ; (ol_cells: 0 the slope's cell, 1 the end's)
OB_S0 = base_pal + 92        ; (the header's slot)
OB_TH = 108                ; (spent(): a piece only below it)

; ======== each frame (bank 20): the table ========
.section .rom_bank20,"ax",@progbits
; the VDC's write (Y lo, A hi) / read (ol_rad) address, its data selected
ol_wad:
  ldx #0
  bra 1f
ol_rad:
  ldx #1
1:
  stx vdc_ar
  stx $0000
  sty $0002
  sta $0003
  ldx #2
  stx vdc_ar
  stx $0000
  rts
; a slot's cell (A) → A lo, X hi
ol_cell:
  cmp sc_nt
  bcs 1f
  clc
  adc sc_c0
  pha
  lda sc_c0+1
  adc #0
  tax
  pla
  rts
1:
  sec
  sbc sc_nt
  clc
  adc sc_r0
  ldx #0
  rts
; the shown set's keys' low byte: $E0 or $F0 (bit 5)
ol_b:
  lda OLN
  and #$20
  lsr a
  ora #$E0
  rts
; its cells still there (touched; else to be made anew): C
ol_keep:
  lda OLN
  bmi 8f
  jsr ol_b
  jsr ol_kset
  bcs 9f
  lda OLN
  ora #$C0
  sta OLN
8:
  clc
9:
  rts
; the set A's ($E0, $F0) cells there (touched): C
ol_kset:
  ora #8
  ldx #$C7
  jsr spr_lfind
  cmp #$FF
  beq 7f
  jsr ol_cell
  ldy #1
  jsr cvaddr
  lda #9
  sta mos8(z_k)
1:
  lda $0002               ; (slot, key's low byte)
  sta mos8(z_t)
  ldx $0003
  lda mos8(z_t)
  cmp #$FF
  beq 2f
  cmp nslot
  bcs 7f
  asl a
  tay
  txa
  cmp slot_key,y
  bne 7f
  lda slot_key+1,y
  cmp #$C7
  bne 7f
  ldy mos8(z_t)
  lda frame8
  sta slot_age,y
2:
  dec mos8(z_k)
  bne 1b
  sec
  rts
7:
  clc
  rts
; the other set's cells touched: being made (their slots in its work, ol_step), or made and waiting for its fill
ol_keepb:
  lda OBS
  beq 5f
  cmp #2
  bcc 9f
  ldx #7
1:
  lda OLS,x
  jsr .Lkb_t
  dex
  bpl 1b
  lda S1
  jsr .Lkb_t
  lda OB_S0
.Lkb_t:
  cmp nslot
  bcs 9f
  tay
  lda frame8
  sta slot_age,y
9:
  rts
5:
  lda OLN
  and #$20
  eor #$20
  lsr a
  ora #$E0
  jsr ol_kset
  bcs 9b
  lda FST                 ; (lost: not shown, made anew)
  and #$F7
  sta FST
  lda OLN
  ora #$40
  sta OLN
  rts
; its z_k entries into the table after the moon's: the lamp's place added (above the HUD's first row: hidden)
ol_put:
  lda mos8(z_k)
  pha
  jsr ol_b
  ora #9
  ldx #$C7
  jsr spr_lfind
  jsr ol_cell
  pha
  phx
  jsr ol_b
  ora #8
  ldx #$C7
  jsr spr_lfind
  jsr ol_cell
  sta mos8(z_t)           ; (word 16 of the first: (cell & 3) << 6 | 16, cell >> 2)
  stx mos8(z_a)
  and #3
  lsr a
  ror a
  ror a
  ora #16
  tay
  lda mos8(z_t)
  lsr mos8(z_a)
  ror a
  lsr mos8(z_a)
  ror a
  jsr ol_rad
  plx
  pla
  sta mos8(z_q)
  stx mos8(z_q+1)
  pla
  sta mos8(z_k)
  clc
  lda cone_mlo
  adc moon_n
  stz mos8(z_a)
  asl a
  rol mos8(z_a)
  asl a
  rol mos8(z_a)
  clc
  adc sat_base
  tay
  lda mos8(z_a)
  adc sat_base+1
  jsr ol_wad
  stz mos8(z_r)
  stz OSC
1:
  lda mos8(z_r)
  cmp #12
  bne 2f
  lda mos8(z_q)           ; (the second cell's)
  ldx mos8(z_q+1)
  ldy #1
  jsr cvaddr
2:
  lda OSC                 ; (no room for all: one in OST, the lines dashed)
  beq 2f
  dec OSC
  ldx #4
5:
  lda $0002
  lda $0003
  dex
  bne 5b
  bra .Lp_nx
2:
  lda OST
  dec a
  sta OSC
  clc
  lda $0002
  adc gz_by
  sta mos8(z_t)
  lda $0003
  adc gz_by+1
  bmi 3f
  bne 4f
  ldx mos8(z_t)
  cpx #OL_HUD
  bcs 4f
3:
  lda #0
  stz mos8(z_t)
4:
  ldx mos8(z_t)
  stx $0002
  sta $0003
  clc
  lda $0002
  adc gz_bx
  tax
  lda $0003
  adc gz_bx+1
  stx $0002
  sta $0003
  lda $0002
  ldx $0003
  sta $0002
  stx $0003
  lda $0002
  ldx $0003
  sta $0002
  stx $0003
.Lp_nx:
  inc mos8(z_r)
  lda mos8(z_r)
  cmp mos8(z_k)
  bcs 9f
  jmp 1b
9:
  rts
; ======== the outline anew (bank 6): the table's cells; the lines (bank 9), their cells (bank 22), their entries (23) ========
.section .rom_bank6,"ax",@progbits
.global cone_end, ol_sat
.section .rom_bank13,"ax",@progbits
; (cone.c cone_sat, after the game's entries) the room after the moon's all the light's: conea.s cone_sata with it in
; the moon's meanwhile (none for its old strips); then the outline's entries, the fill's when there is room for all of
; it (fill.s), the rest emptied; none put when the frame kept the last table
OL_FT = 6                  ; (1/4 byte-turns: 2°)
FST = base_pal + 0
FOLN = base_pal + 12
FCD = base_pal + 74
FTO = base_pal + 13
FAIM = base_pal + 75
OSK = base_pal + 78
OSF = base_pal + 79
OSR = base_pal + 80
FN0 = base_pal + 1
FOK = base_pal + 77
.Ls_z4:
  jmp .Ls_4
ol_sat:
  stz OSK
  stz OSF
  stz OSR
  lda cz_play
  beq .Ls_z4
  lda cn_on
  and #9
  beq .Ls_z4
  sec
  lda #64
  sbc moon_n
  bcc .Ls_z4
  sec
  sbc cz_top
  bcc .Ls_z4
  sta OSR
  lda #<ol_keep
  sta __rc2
  lda #>ol_keep
  sta __rc3
  lda #20
  jsr far
  lda OBS                 ; (the set being made, or made and waiting: its cells kept too)
  bne 1f
  lda FST
  and #8
  beq 2f
1:
  lda #<ol_keepb
  sta __rc2
  lda #>ol_keepb
  sta __rc3
  lda #20
  jsr far
2:
  lda #<fl_keep2
  sta __rc2
  lda #>fl_keep2
  sta __rc3
  lda #13
  jsr far
  lda cn_on               ; (shown: the light on)
  lsr a
  bcc .Ls_4
  lda OLN
  bmi .Ls_4
  and #$1F
  beq .Ls_4
  ldx OSR
  beq .Ls_4
  ldx #1                  ; (the fewest in turn for room: every one, every second, …)
3:
  stx OST
  sta mos8(z_t)
  ldy #0
1:
  iny
  sec
  lda mos8(z_t)
  sbc OST
  sta mos8(z_t)
  beq 2f
  bcs 1b
2:
  cpy OSR
  beq 1f
  bcc 1f
  inx
  lda OLN
  and #$1F
  bra 3b
1:
  sty OSK
  lda OST                 ; (the fill: all the outline's in, ready, room for it all)
  dec a
  bne .Ls_4
  lda FOK
  beq .Ls_4
  sec
  lda OSR
  sbc OSK
  cmp FN0
  bcc .Ls_4
  lda FN0
  sta OSF
.Ls_4:
  clc                     ; (its entries, before the strips' (none))
  lda OSK
  adc OSF
  sta base_pal + 81
  lda #$FF
  sta gz_k
  lda #<cone_sata
  sta __rc2
  lda #>cone_sata
  sta __rc3
  lda #12
  jsr far
  stz base_pal + 81
  lda gz_k
  cmp #$FF
  bne .Lq_go
.Lq_rts:
  rts
.Lq_go:
  lda OSK
  beq 5f
  lda OLN
  and #$1F
  sta mos8(z_k)
  lda #<ol_put
  sta __rc2
  lda #>ol_put
  sta __rc3
  lda #20
  jsr far
  lda OSF
  beq 5f
  lda #<fl_put
  sta __rc2
  lda #>fl_put
  sta __rc3
  lda #13
  jsr far
5:
9:
  rts
.section .rom_bank6,"ax",@progbits
; at the frame's end (main.c): the outline when it is to be made (and the frame has time), then the cone's strips
cone_end:
  lda OBS
  bne 2f
  lda OLN
  and #$40
  beq 9f
  lda cn_on
  and #9
  beq 9f
  lda OBD                 ; (not made for want of cells: tried again a while later)
  beq 1f
  dec OBD
  bra 9f
1:
  lda OLN                 ; (begun: its fill's work given up, made after it; an outline waiting for its fill too)
  and #$BF
  sta OLN
  lda FST
  and #$D7
  sta FST
  lda #1
  sta OBS
  stz OBW
2:
  jsr spent
  cmp #OB_TH
  bcc 3f
  inc OBW                 ; (no time: a piece anyway once it has waited too long, the outline wrong meanwhile)
  lda OBW
  cmp #OB_WT
  bcc 9f
3:
  stz OBW
  jsr ol_step
  lda OBS
  beq 9f
  jsr spent
  cmp #OB_TH
  bcc 3b
9:
  lda #<fl_step
  sta __rc2
  lda #>fl_step
  sta __rc3
  lda #18
  jmp far
; a piece of the outline's making (OBS: 1 its cells' room and lines, 2 .. 9 the lines' cells, 10 .. 13 their entries);
; its work kept meanwhile where the fill's making's is (the fill made after it), scratch the HUD's
ol_step:
  lda OBS
  cmp #1
  beq ol_build
  lda OBS
  cmp #10
  bcs 5f
  sec                     ; (2 .. 9: the lines 3 .. 0's cells, its slope's, its end's)
  sbc #2
  lsr a
  eor #3
  sta J
  lda #0
  rol a
  sta OCP
  lda #<ol_cells
  sta __rc2
  lda #>ol_cells
  sta __rc3
  lda #22
  jsr far
  lda OKF
  bne ob_save
  jmp .Lob_fail
5:
  sec                     ; (10 .. 13: the lines 0 .. 3's entries; then the header)
  sbc #10
  sta J
  lda #<ol_ents
  sta __rc2
  lda #>ol_ents
  sta __rc3
  lda #23
  jsr far
  lda OBS
  cmp #13
  beq ol_fin
ob_save:
  inc OBS
  rts
ol_build:
  lda OLN                 ; (into the other set: the one shown kept till this one is made)
  and #$20
  eor #$20
  lsr a
  ora #$E0
  sta BASE
  ora #8
  ldx #$C7
  jsr spr_lcell
  cpx #$FF
  bne 8f
  jmp .Lob_fail
8:
  sta T0
  stx T0+1
  lda spr_lslot
  sta OB_S0
  lda BASE
  ora #9
  ldx #$C7
  jsr spr_lcell
  cpx #$FF
  bne 8f
  jmp .Lob_fail
8:
  sta T1
  stx T1+1
  lda spr_lslot
  sta S1
  ldx #7
  lda #$FF
1:
  sta OLS,x
  dex
  bpl 1b
  stz OLE
  lda #<ol_geom
  sta __rc2
  lda #>ol_geom
  sta __rc3
  lda #9
  jsr far
  bra ob_save
ol_fin:
  stz OBS
  ; the header: the second cell's slot, the 8 cells' (and their keys' low bytes)
  lda T0
  ldx T0+1
  ldy #0
  jsr cvaddr
  lda S1
  sta $0002
  lda BASE
  ora #9
  sta $0003
  ldx #0
2:
  lda OLS,x
  sta $0002
  txa
  ora BASE
  sta $0003
  inx
  cpx #8
  bcc 2b
  lda BASE                ; (the set's bit 5)
  and #$10
  asl a
  ora OLE
  sta FOLN
  ; shown when its fill is made (fill.s), the one shown made for the same aim; else at once, the fill after it
  lda FST
  bpl 1f
  sec
  lda cs_a4
  sbc FAIM
  bpl 2f
  eor #$FF
  inc a
2:
  cmp #OL_FT
  bcs 1f
  lda FST
  and #$DF
  ora #$48
  sta FST
  stz FTO
  stz FCD
  rts
1:
  lda FOLN
  sta OLN
  lda FST
  and #$57
  ora #$40
  sta FST
  stz FCD
  rts
.Lob_fail:
  lda #OB_DL
  sta OBD
  stz OBS
  stz FCD
  lda OLN
  ora #$40
  sta OLN
  rts
; ======== the entries (bank 23) ========
.section .rom_bank23,"ax",@progbits
.global ol_ents
; the entries: each line's cells along it, k = 0 .. N − 1, the minor way's offset mo = (128 + k·16·F) >> 8
ol_ents:
  ldx J
.Le_top:
  stx J
  lda G_M,x
  lsr a
  lsr a
  lsr a
  lsr a
  inc a
  sta N
  lda #128
  sta ACL
  stz ACH
  stz K
  lda G_PXL,x
  sta EX
  lda G_PXH,x
  sta EX+1
  lda G_PYL,x
  sta EY
  lda G_PYH,x
  sta EY+1
2:
  lda OLE
  cmp #OL_MAX
  bcs 9f
  lda K
  cmp N
  bcs 5f
  jsr ob_ent
  inc OLE
  inc K
  ldx J
  ldy #0
  lda G_XM,x
  bne 3f
  ldy #2
3:
  clc
  lda EX,y
  adc #16
  sta EX,y
  bcc 4f
  lda EX+1,y
  inc a
  sta EX+1,y
4:
  lda G_FL,x
  sta mos8(z_t)
  lda G_FH,x
  ldy #4
6:
  asl mos8(z_t)
  rol a
  dey
  bne 6b
  tay
  clc
  lda mos8(z_t)
  adc ACL
  sta ACL
  tya
  adc ACH
  sta ACH
  bra 2b
5:
9:
  rts
; entry OLE of line J: y, x (from the lamp), its cell, its attributes
ob_ent:
  ; its place: the first cell's word 16 + 4·e, the second's 4·(e − 12)
  lda OLE
  ldy #0
  cmp #12
  bcc 1f
  sbc #12
  ldy #2
  bra 2f
1:
  adc #4
2:
  asl a
  asl a
  sta mos8(z_t)
  lda T0,y
  and #3
  lsr a
  ror a
  ror a
  ora mos8(z_t)
  sta mos8(z_t)
  lda T0+1,y
  sta mos8(z_a)
  lda T0,y
  lsr mos8(z_a)
  ror a
  lsr mos8(z_a)
  ror a
  ldx #0
  stx vdc_ar
  stx $0000
  ldx mos8(z_t)
  stx $0002
  sta $0003
  ldx #2
  stx vdc_ar
  stx $0000
  ; the minor way's offset: mo, or −(mo + 15) (the cell flipped)
  ldx J
  lda ACH
  stz mos8(z_k)
  ldy G_NG,x
  beq 3f
  clc
  adc #15
  eor #$FF
  inc a
  dec mos8(z_k)
3:
  sta mos8(z_t)
  ldy #2                  ; (along x the minor way is y: EY)
  lda G_XM,x
  bne 4f
  ldy #0
4:
  clc
  lda EX,y
  adc mos8(z_t)
  sta mos8(z_q)
  lda EX+1,y
  adc mos8(z_k)
  sta mos8(z_q+1)
  lda G_XM,x
  beq 5f
  lda mos8(z_q)
  ldy mos8(z_q+1)
  jsr ob_w
  lda EX
  ldy EX+1
  jsr ob_w
  bra 6f
5:
  lda EY
  ldy EY+1
  jsr ob_w
  lda mos8(z_q)
  ldy mos8(z_q+1)
  jsr ob_w
6:
  ; its cell: the end's for the last (· 2: the table's pattern)
  ldy #0
  lda K
  inc a
  cmp N
  bcc 7f
  ldy #8                  ; (G_CEL − G_CBL)
7:
  tya
  clc
  adc J
  tay
  lda G_CBL,y
  asl a
  pha
  lda G_CBH,y
  rol a
  tay
  pla
  jsr ob_w
  lda G_NG,x
  beq 8f
  lda #$80                ; (flipped: y along x, x along y)
  ldy G_XM,x
  bne 8f
  lda #$08
8:
  tay
  lda #OL_ATTR
ob_w:
  sta $0002
  sty $0003
  rts


; ======== the lines (bank 9): P → Q each; along its major way from its lesser end; the slope ========
.section .rom_bank9,"ax",@progbits
.global ol_geom
; the lines: the lamp → X+, X− → the lamp (the sides first: if the table is short), X+ → the tip, the tip → X−
; (byte offsets in cs_vx, cs_vy: X+, the tip, X−, the lamp)
OB_P: .byte 6, 4, 0, 2
OB_Q: .byte 0, 6, 2, 4
ol_geom:
  ldx #3
.Lg_top:
  stx J
  ldy OB_P,x
  lda cs_vx,y
  sta G_PXL,x
  lda cs_vx+1,y
  sta G_PXH,x
  lda cs_vy,y
  sta G_PYL,x
  lda cs_vy+1,y
  sta G_PYH,x
  ldy OB_Q,x
  sec
  lda cs_vx,y
  sbc G_PXL,x
  sta mos8(z_x)
  lda cs_vx+1,y
  sbc G_PXH,x
  sta mos8(z_x+1)
  sec
  lda cs_vy,y
  sbc G_PYL,x
  sta mos8(z_y)
  lda cs_vy+1,y
  sbc G_PYH,x
  sta mos8(z_y+1)
  ; along x when |dx| ≥ |dy|
  lda mos8(z_x)
  ldy mos8(z_x+1)
  jsr ob_abs
  sta mos8(z_a)
  lda mos8(z_y)
  ldy mos8(z_y+1)
  jsr ob_abs
  stz G_XM,x
  cmp mos8(z_a)
  beq 2f
  bcs 3f
2:
  inc G_XM,x
3:
  ; the major way negative: from Q (P += d, d = −d)
  lda G_XM,x
  beq 4f
  lda mos8(z_x+1)
  bra 5f
4:
  lda mos8(z_y+1)
5:
  bpl 6f
  clc
  lda G_PXL,x
  adc mos8(z_x)
  sta G_PXL,x
  lda G_PXH,x
  adc mos8(z_x+1)
  sta G_PXH,x
  clc
  lda G_PYL,x
  adc mos8(z_y)
  sta G_PYL,x
  lda G_PYH,x
  adc mos8(z_y+1)
  sta G_PYH,x
  sec
  lda #0
  sbc mos8(z_x)
  sta mos8(z_x)
  lda #0
  sbc mos8(z_x+1)
  sta mos8(z_x+1)
  sec
  lda #0
  sbc mos8(z_y)
  sta mos8(z_y)
  lda #0
  sbc mos8(z_y+1)
  sta mos8(z_y+1)
6:
  ; M, the minor way m: its sign, |m|
  lda G_XM,x
  beq 7f
  lda mos8(z_x)
  sta G_M,x
  lda mos8(z_y)
  ldy mos8(z_y+1)
  bra 8f
7:
  lda mos8(z_y)
  sta G_M,x
  lda mos8(z_x)
  ldy mos8(z_x+1)
8:
  pha
  tya
  and #$80
  sta G_NG,x
  pla
  jsr ob_abs
  ; F = |m| · 256 / M (|m| = M: $100)
  stz G_FH,x
  cmp G_M,x
  bcc 1f
  stz G_FL,x
  inc G_FH,x
  bra 5f
1:
  sta mos8(z_t)           ; (the remainder; the quotient into z_k)
  ldy #8
2:
  asl mos8(z_k)
  asl mos8(z_t)
  bcs 3f
  lda mos8(z_t)
  cmp G_M,x
  bcc 4f
3:
  lda mos8(z_t)
  sbc G_M,x
  sta mos8(z_t)
  inc mos8(z_k)
4:
  dey
  bne 2b
  lda mos8(z_k)
  sta G_FL,x
5:
  ldx J
  dex
  bmi 9f
  jmp .Lg_top
9:
  rts
; |A lo, Y hi| (s16) → A (u8)
ob_abs:
  cpy #$80
  bcc 1f
  eor #$FF
  inc a
1:
  rts

; ======== the lines' cells (bank 22): the slope's (when the line is 16 or longer), the end's (its first R dots) ========
.section .rom_bank22,"ax",@progbits
.global ol_cells
ol_cells:
  stz OKF
  ldx J
  ldy #31
  lda #0
2:
  sta ROWS,y
  dey
  bpl 2b
  ; the slope's dots: for t = 0 .. 15, o = (128 + t·F) >> 8; along x the dot (t, o), else (o, t)
  lda #128
  sta mos8(z_t)
  stz mos8(z_k)           ; (o)
  stz mos8(z_r)           ; (t)
2:
  ldx J
  lda G_XM,x
  beq 3f
  ldx mos8(z_k)           ; (the row, the dot)
  ldy mos8(z_r)
  bra 4f
3:
  ldx mos8(z_r)
  ldy mos8(z_k)
4:
  txa
  asl a
  tax
  tya
  cmp #8
  bcs 5f
  lda OB_BIT,y
  ora ROWS,x
  sta ROWS,x
  bra 6f
5:
  lda OB_BIT-8,y
  ora ROWS+1,x
  sta ROWS+1,x
6:
  ldx J
  clc
  lda mos8(z_t)
  adc G_FL,x
  sta mos8(z_t)
  lda mos8(z_k)
  adc G_FH,x
  sta mos8(z_k)
  inc mos8(z_r)
  lda mos8(z_r)
  cmp #16
  bcc 2b
  lda OCP
  bne 7f
  ; the slope's cell
  lda #$FF
  sta G_CBH,x
  lda G_M,x
  cmp #16
  bcc .Lc_s
  txa
  asl a
  ora BASE
  jsr ob_cell
  bcs .Lc_ok1
  jmp 9f
.Lc_ok1:
  ldy J
  sta G_CBL,y
  txa
  sta G_CBH,y
.Lc_s:
  inc OKF
  rts
7:
  ; its end: the dots of its first R = M % 16 + 1 steps
  ldx J
  lda G_M,x
  and #15
  inc a
  sta mos8(z_t)
  lda G_XM,x
  beq 4f
  lda mos8(z_t)           ; (along x: the columns past R cleared)
  cmp #8
  bcs 2f
  tay
  lda OB_MSK,y
  sta mos8(z_a)
  stz mos8(z_b)
  bra 3f
2:
  sbc #8
  tay
  lda OB_MSK,y
  sta mos8(z_b)
  lda #$FF
  sta mos8(z_a)
3:
  ldy #30
5:
  lda ROWS,y
  and mos8(z_a)
  sta ROWS,y
  lda ROWS+1,y
  and mos8(z_b)
  sta ROWS+1,y
  dey
  dey
  bpl 5b
  bra 6f
4:
  lda mos8(z_t)           ; (along y: the rows past R)
  asl a
  tay
  lda #0
5:
  cpy #32
  bcs 6f
  sta ROWS,y
  iny
  bra 5b
6:
  lda J
  asl a
  inc a
  ora BASE
  jsr ob_cell
  bcc 9f
  ldy J
  sta G_CEL,y
  txa
  sta G_CEH,y
  inc OKF
9:
  rts
; a cell of key $C7 A: its slot noted, its rows put (planes 0-2 empty, 3 the rows). C: there (A lo, X hi)
ob_cell:
  pha
  ldx #$C7
  jsr spr_lcell
  ply
  cpx #$FF
  bne 1f
  clc
  rts
1:
  pha
  phx
  tya
  and #15
  tay
  lda spr_lslot
  sta OLS,y
  plx
  pla
  pha
  phx
  ldy #0
  jsr cvaddr
  ldx #48
2:
  st1 #0
  st2 #0
  dex
  bne 2b
3:
  lda ROWS+1,x
  sta $0002
  lda ROWS,x
  sta $0003
  inx
  inx
  cpx #32
  bcc 3b
  plx
  pla
  sec
  rts
OB_BIT: .byte $80, $40, $20, $10, $08, $04, $02, $01
OB_MSK: .byte $00, $80, $C0, $E0, $F0, $F8, $FC, $FE, $FF
