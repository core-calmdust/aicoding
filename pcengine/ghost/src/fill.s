; GHOST TRAIN (PC Engine): the light's fill: the reach of its beam (the outline's four corners, cone12.s cs_vx, cs_vy:
; X+, the tip, X−, the lamp) in one plain colour (sprite palette 14, colour 14), behind the scenery (the sky shows it),
; a dot in from the outline (outline.s, in front of it). Each 16 × 16 cell of the corners' box (a grid from its top left)
; is none, the full cell, or one of its own: the dots whose centres are inside (each row's span from the four edges,
; stepped exactly a row at a time). Made in what is left of the frames (a band of 16 rows at a time, fl_step from
; outline.s cone_end) into the keys' other set ($C0xx / $C1xx: $00 .. its own cells, $30 .. $33 its entries (from the
; lamp, 16 a cell), $34 the header (the count, then the cells' slots and keys' low bytes: the tables, the full cell, its
; own), $35 the full cell); the one shown kept meanwhile. Shown with the outline it was made for (the outline's new set
; waits for it, outline.s ol_build, unless the light turned), after the outline's entries (fl_put, from ol_sat), when
; the table has room for all of it. Given up when the game is short of cells (made again later).
.include "src/cone.inc"
.global fl_step, fl_keep2, fl_put
.global spr_lpair
OLN = cz_kb + 1
OL_HUD = 64 + 8
FST = base_pal + 0         ; bit 7: the shown set's fill ready; 6: to be made; 5: being made; 4: the shown set; 3: the
                           ;   outline's new set waiting for it
FN0 = base_pal + 1         ; the shown fill's entries
FNB = base_pal + 2         ; (being made) its entries
FCU = base_pal + 3         ; its own cells (their keys' low bytes 0 ..)
FB = base_pal + 4          ; its next band
FNH = base_pal + 5         ; its bands
FW = base_pal + 6          ; its width (px), height (rows)
FH = base_pal + 7
FOX = base_pal + 8         ; its box's top left from the lamp (s16)
FOY = base_pal + 10
FOLN = base_pal + 12       ; the outline's ol_n waiting
FTO = base_pal + 13        ; frames it has waited
FC = base_pal + 14         ; the next band's rows −1 and 0: L, R, L, R
FEO = 18                   ; the four edges' steppers (base_pal + 18 + 11·e)
FTC = base_pal + 62        ; the table's four cells (u16), the header's, the full cell's
FHC = base_pal + 70
FSC = base_pal + 72
FCD = base_pal + 74        ; frames till it is tried again
FAIM = base_pal + 75       ; the aim (cs_a4's low byte) of the shown fill, of the one being made
FAIMB = base_pal + 76
FOK = base_pal + 77        ; (fl_keep2: 1 the shown set there)
OSK = base_pal + 78        ; (outline.s ol_sat: the outline's entries, the fill's, the room)
OSF = base_pal + 79
OSR = base_pal + 80
FPC = base_pal + 82        ; (being made) the full pair's first cell (hi $FF: none yet)
FCOL = base_pal + 86       ; the band's next two columns ($80 + n; 0: its rows not made yet)
FSS = base_pal + 91        ; the setup's next piece (0 the box, 1 .. 4 the edges, 5 the cells; 6 done)
FRC = base_pal + 88        ; the rows' cell (u16: the band's L, R, least and greatest, own cell 0)
E_Y0 = 0                   ; (an edge: its rows [Y0, Y1); side 0 left, 1 right, $80 none; its dot Q = ceil(x − ½) at the
E_Y1 = 1                   ;   row, R = Q·D − N; each row Q += A, R −= B (below 0: + D, Q + 1); D = 2·dy)
E_SD = 2
E_Q = 3
E_RL = 4
E_RH = 5
E_A = 6
E_BL = 7
E_BH = 8
E_DL = 9
E_DH = 10
FL_TH = 100                ; (spent(): the work, a piece at a time, only below it)
FL_CAP = 48                ; (own cells at most; entries 64)
FL_ATTR = $0E              ; (palette 14, behind the scenery)
; (scratch, within a call)
SPL = scratch              ; the band's rows −1 .. 16: L, R
SPR = scratch + 18
INH = scratch + 36         ; each row's dots inside, in the column's cell (hi, lo)
INL = scratch + 54
FMH = scratch + 72         ; the cell's 16 rows (hi, lo)
FML = scratch + 88
T_C = scratch + 104        ; the column, its x
T_CX = scratch + 105
T_FA = scratch + 106       ; the cell's dots: all of them, any
T_FO = scratch + 107
T_K = scratch + 108        ; the set's keys' high byte
T_W = scratch + 109
T_Y = scratch + 110
T_IU = scratch + 111       ; (u16)
T_E = scratch + 113
T_X0 = scratch + 114
T_Y0 = scratch + 115
T_X1 = scratch + 116
T_Y1 = scratch + 117
T_DX = scratch + 118       ; (s16)
T_DY = scratch + 120
T_PK = scratch + 114       ; (fl_lpair, in a band: the setup's T_X0 .. T_DX free then)
T_PS = scratch + 115
T_PN = scratch + 116
T_PQ = scratch + 117
T_PR = scratch + 118
T_PH = scratch + 119
T_HA = scratch + 124       ; (fl_lpair's hof, hdel: the setup's DD .. free then)
T_HB = scratch + 125
T_DI = scratch + 126
T_DS = scratch + 127
DV = scratch + 121         ; (div24: u24 / u16)
DD = scratch + 124
DQ = scratch + 126
DR = scratch + 128
VX = scratch + 130         ; the corners from the box (u8)
VY = scratch + 134
T_CL = scratch + 138       ; (u16) a cell
T_KX = scratch + 140
T_LMN = scratch + 141      ; (the band's least and greatest L, R)
T_LMX = scratch + 142
T_RMN = scratch + 143
T_RMX = scratch + 144
T_YB = scratch + 114       ; (fl_rows: the band's index 0's row, the rows' end, an edge's first)
T_YE = scratch + 115
T_N = scratch + 116
T_LS = base_pal + 84      ; (the header's last word: slot, key's low byte; kept from band to band)
T_LK = base_pal + 85
T_AH = scratch + 147       ; (an entry's attributes' high byte)
T_CA = scratch + 148       ; (two columns' kinds)
T_CB = scratch + 149

; the VDC's address register Y (0 MAWR, 1 MARR) = cell (A, X) · 64; then its data selected (VWR / VRR)
.section .text.cvaddr,"ax",@progbits   ; (in the fixed banks: room)
.global cvaddr
cvaddr:
  phy
  pha
  stx mos8(z_a)
  lsr mos8(z_a)
  ror a
  lsr mos8(z_a)
  ror a
  sta mos8(z_t)
  pla
  and #3
  lsr a
  ror a
  ror a
  plx
  stx vdc_ar
  stx $0000
  sta $0002
  lda mos8(z_t)
  sta $0003
  lda #2
  sta vdc_ar
  sta $0000
  rts

; ======== at the frame's end (bank 18): made when asked, in what is left of the frame ========
.section .rom_bank18,"ax",@progbits
fl_step:
  lda base_pal + 90       ; (the outline being made: this one's work there, outline.s ol_step)
  beq 1f
  rts
1:
  lda FST                 ; (the outline waiting too long: shown without it)
  and #8
  beq 1f
  inc FTO
  lda FTO
  cmp #24
  bcc 1f
  jsr fl_flip
1:
  lda cn_on
  and #9
  bne 1f
  jmp fl_flip             ; (the light can't come on: none made)
1:
  lda FCD
  beq 1f
  dec FCD
  bne 1f
  lda FST
  ora #$40
  sta FST
1:
  lda OLN                 ; (an outline to be made first: its fill after it)
  and #$40
  beq 1f
  rts
1:
  lda FST
  and #$40
  beq .Lt_band
  jsr spent
  cmp #FL_TH
  bcc 1f
  rts
1:
  lda FST                 ; (being made: its setup first, a piece at a time)
  and #$9F
  ora #$20
  sta FST
  stz FSS
.Lt_band:
  lda FST
  and #$20
  bne 1f
  rts
1:
  jsr spent
  cmp #FL_TH
  bcc 1f
  rts
1:
  lda FSS
  cmp #6
  bcs 1f
  jsr fl_setup
  bcs .Lt_band
  jmp fl_fail
1:
  jsr fl_kb27
  lda FCOL                ; (the band's rows first, kept in their cell)
  bne 1f
  lda #<fl_rows
  sta __rc2
  lda #>fl_rows
  sta __rc3
  lda #14
  jsr far
  lda #$80
  sta FCOL
  jsr spent
  cmp #FL_TH
  bcc 1f
  rts
1:
  lda #<fl_band
  sta __rc2
  lda #>fl_band
  sta __rc3
  lda #12
  jsr far
  lda FST                 ; (no room: bit 5 cleared)
  and #$20
  bne 1f
  jmp fl_fail
1:
  lda FCOL                ; (not all its columns yet: in the next frame)
  beq 1f
  rts
1:
  inc FB
  lda FB
  cmp FNH
  bcc .Lt_band
  jmp fl_done
; the outline's new set shown now (its fill not ready: none)
fl_flip:
  lda FST
  and #8
  beq 1f
  lda FOLN
  sta OLN
1:
  lda FST
  and #$77
  sta FST
  rts
; not made: tried again later
fl_fail:
  lda FST
  and #$DF
  sta FST
  lda #40
  sta FCD
  jmp fl_flip
; made: its header's count; then shown, with the outline waiting for it
fl_done:
  lda FHC
  ldx FHC+1
  ldy #0
  jsr cvaddr
  clc
  lda FCU
  adc #5
  sta $0002
  st2 #0
  lda FNB
  sta FN0
  lda FAIMB
  sta FAIM
  lda FST
  and #8
  beq 1f
  lda FOLN
  sta OLN
1:
  lda FST
  and #$D7
  eor #$10
  ora #$80
  sta FST
  rts

; the box, the edges' steppers, the first rows, the table's cells, the header and the full cell. C: done
fl_setup:
  lda FSS
  beq 1f
  jmp .Ls_more
1:
  lda cs_a4
  sta FAIMB
  ; the box: the corners' least x and y
  lda cs_vx
  sta FOX
  lda cs_vx+1
  sta FOX+1
  lda cs_vy
  sta FOY
  lda cs_vy+1
  sta FOY+1
  ldx #2
1:
  sec
  lda cs_vx,x
  sbc FOX
  lda cs_vx+1,x
  sbc FOX+1
  bpl 2f
  lda cs_vx,x
  sta FOX
  lda cs_vx+1,x
  sta FOX+1
2:
  sec
  lda cs_vy,x
  sbc FOY
  lda cs_vy+1,x
  sbc FOY+1
  bpl 2f
  lda cs_vy,x
  sta FOY
  lda cs_vy+1,x
  sta FOY+1
2:
  inx
  inx
  cpx #8
  bcc 1b
  jsr fl_vxy
  lda FW
  beq 7f
  lda FH
  bne 1f
7:
  clc
  rts
1:
  clc                     ; (its bands)
  adc #15
  lsr a
  lsr a
  lsr a
  lsr a
  sta FNH
  ; room in the cache: the game's cells, the outline's two sets, this one and the one shown, some spare
  lda FW
  dec a
  lsr a
  lsr a
  lsr a
  lsr a
  inc a
  sta T_W
  ldx FNH
  lda #0
  clc
1:
  adc T_W
  dex
  bne 1b
  lsr a                   ; (about half the box's cells)
  cmp #FL_CAP + 1
  bcc 1f
  lda #FL_CAP
1:
  clc
  adc #6
  asl a
  clc
  adc spr_used1
  bcs 7b
  adc #20 + CN_ROOM
  bcs 7b
  cmp nslot
  bcs 7b
  jmp .Ls_done
  ; the edges: the lamp → X+, X+ → the tip, the tip → X−, X− → the lamp (corners 3, 0, 1, 2), one a piece
.Ls_more:
  jsr fl_vxy
  lda FSS
  cmp #5
  bcc 1f
  jmp .Ls_alloc
1:
  dec a
  sta T_E
.Ls_edge:
  ldx T_E
  ldy FL_P,x
  lda VX,y
  sta T_X0
  lda VY,y
  sta T_Y0
  ldy FL_Q,x
  lda VX,y
  sta T_X1
  lda VY,y
  sta T_Y1
  txa                     ; (its bytes: FEO + 11·e)
  asl a
  sta T_KX
  asl a
  asl a
  clc
  adc T_KX
  adc T_E
  adc #FEO
  sta T_KX
  tax
  sec
  lda T_Y1
  sbc T_Y0
  bne 1f
  lda #$80                ; (level: none)
  sta base_pal + E_SD,x
  jmp .Ls_next
1:
  bcs 2f
  ; going up: the right side; its ends swapped
  lda T_X0
  ldy T_X1
  sta T_X1
  sty T_X0
  lda T_Y0
  ldy T_Y1
  sta T_Y1
  sty T_Y0
  lda #1
  bra 3f
2:
  lda #0
3:
  sta base_pal + E_SD,x
  lda T_Y0
  sta base_pal + E_Y0,x
  lda T_Y1
  sta base_pal + E_Y1,x
  sec
  sbc T_Y0
  sta T_DY                ; (dy > 0)
  asl a
  sta base_pal + E_DL,x
  lda #0
  rol a
  sta base_pal + E_DH,x
  sec
  lda T_X1
  sbc T_X0
  sta T_DX
  lda #0
  sbc #0
  sta T_DX+1
  ; N = 2·x0·dy + dx − dy (+ 256·D: ≥ 0); Q = ceil(N / D), R = Q·D − N
  lda T_X0
  ldy T_DY
  jsr mul88               ; (DV: x0·dy)
  asl DV
  rol DV+1
  lda #0
  rol a
  sta DV+2
  clc
  lda DV
  adc T_DX
  sta DV
  lda DV+1
  adc T_DX+1
  sta DV+1
  lda DV+2
  adc T_DX+1
  sta DV+2
  sec
  lda DV
  sbc T_DY
  sta DV
  lda DV+1
  sbc #0
  sta DV+1
  lda DV+2
  sbc #0
  sta DV+2
  jsr plusd
  jsr div24
  ldx T_KX
  lda DR                  ; (a remainder: Q + 1, R = D − it)
  ora DR+1
  beq 4f
  inc DQ
  sec
  lda DD
  sbc DR
  sta DR
  lda DD+1
  sbc DR+1
  sta DR+1
4:
  lda DQ
  sta base_pal + E_Q,x
  lda DR
  sta base_pal + E_RL,x
  lda DR+1
  sta base_pal + E_RH,x
  ; 2·dx = A·D + B (0 ≤ B < D): (2·dx + 256·D) / D
  lda T_DX
  asl a
  sta DV
  lda T_DX+1
  rol a
  sta DV+1
  lda #0
  bit T_DX+1
  bpl 5f
  lda #$FF
5:
  sta DV+2
  jsr plusd
  jsr div24
  ldx T_KX
  lda DQ
  sta base_pal + E_A,x
  lda DR
  sta base_pal + E_BL,x
  lda DR+1
  sta base_pal + E_BH,x
.Ls_next:
.Ls_done:
  inc FSS
  sec
  rts
.Ls_alloc:
  ; the row −1: none (0: the first band's)
  lda #255
  sta FC
  stz FC+1
  stz FB
  stz FNB
  stz FCOL
  lda #$FF
  sta FPC+1
  ; the other set's table cells ($30 .. $33), header ($34) and full cell ($35)
  jsr fl_kb27
  ldy #0
1:
  phy
  tya
  lsr a
  ora #$30
  ldx T_K
  jsr spr_lcell
  ply
  cpx #$FF
  bne 2f
  clc
  rts
2:
  sta FTC,y
  txa
  sta FTC+1,y
  lda spr_lslot           ; (its slot: the header's list, scratch meanwhile)
  sta FMH,y
  iny
  iny
  cpy #12
  bcc 1b
  lda #0                  ; (the rows' cell: own cell 0)
  ldx T_K
  jsr spr_lcell
  cpx #$FF
  bne 1f
  clc
  rts
1:
  sta FRC
  stx FRC+1
  lda spr_lslot
  sta T_LS
  stz T_LK
  lda #1
  sta FCU
  ; the header: (its count at the end), the tables', the full cell's and the rows' cell's slots
  lda FHC
  ldx FHC+1
  ldy #0
  jsr cvaddr
  st1 #0
  st2 #0
  ldy #0
1:
  cpy #8
  beq 2f
  lda FMH,y
  sta $0002
  tya
  lsr a
  ora #$30
  sta $0003
2:
  iny
  iny
  cpy #12
  bcc 1b
  lda T_LS
  sta $0002
  st2 #0
  ; the full cell: planes 1-3 all
  lda FSC
  ldx FSC+1
  ldy #0
  jsr cvaddr
  ldx #16
1:
  st1 #0
  st2 #0
  dex
  bne 1b
  ldx #48
1:
  st1 #$FF
  st2 #$FF
  dex
  bne 1b
  inc FSS
  sec
  rts
; the corners from the box (u8: VX, VY), the box's size
fl_vxy:
  stz FW
  stz FH
  ldx #0
  ldy #0
1:
  sec
  lda cs_vx,x
  sbc FOX
  sta VX,y
  cmp FW
  bcc 2f
  sta FW
2:
  sec
  lda cs_vy,x
  sbc FOY
  sta VY,y
  cmp FH
  bcc 2f
  sta FH
2:
  inx
  inx
  iny
  cpy #4
  bcc 1b
  rts
; DV += 256·D (D of the edge at T_KX, into DD)
plusd:
  ldx T_KX
  lda base_pal + E_DL,x
  sta DD
  lda base_pal + E_DH,x
  sta DD+1
  clc
  lda DV+1
  adc DD
  sta DV+1
  lda DV+2
  adc DD+1
  sta DV+2
  rts
; DV (u24) / DD (u16): DQ (− 256), DR
div24:
  stz DR
  stz DR+1
  ldx #24
1:
  asl DV
  rol DV+1
  rol DV+2
  rol DR
  rol DR+1
  sec
  lda DR
  sbc DD
  tay
  lda DR+1
  sbc DD+1
  bcc 2f
  sta DR+1
  sty DR
  inc DV
2:
  dex
  bne 1b
  lda DV
  sta DQ
  lda DV+1
  dec a
  sta DQ+1
  rts
; A × Y → DV (u16)
mul88:
  sta DQ
  sty DQ+1
  stz DV
  stz DV+1
  ldx #8
1:
  asl DV
  rol DV+1
  asl DQ+1
  bcc 2f
  clc
  lda DV
  adc DQ
  sta DV
  bcc 2f
  inc DV+1
2:
  dex
  bne 1b
  rts
.section .rom_bank14,"ax",@progbits
; ======== a band: its rows −1 .. 16 (then fl_band, bank 12, its cells) ========
fl_rows:
  ; its rows −1 .. 16 (−1 and 0 carried)
  lda FC
  sta SPL
  lda FC+1
  sta SPR
  lda FC+2
  sta SPL+1
  lda FC+3
  sta SPR+1
  ; the rows to make: FB·16 + 1 .. + 16 (the first band: from 0), index = row − T_YB (FB·16 − 1)
  lda FB
  asl a
  asl a
  asl a
  asl a
  tax
  dec a
  sta T_YB
  inx
  txa
  cmp #1
  bne 1f
  lda #0
1:
  sta T_Y
  txa
  clc
  adc #16
  bcc 1f
  lda #255
1:
  sta T_YE
  ; none yet: (0, 255) within the box, (255, 0) below it
  sec
  lda T_Y
  sbc T_YB
  tax
1:
  txa
  clc
  adc T_YB
  cmp FH
  bcs 2f
  stz SPL,x
  lda #255
  sta SPR,x
  bra 3f
2:
  lda #255
  sta SPL,x
  stz SPR,x
3:
  inx
  cpx #18
  bcc 1b
  ; each edge over its rows in them: L the greatest of the left ones, R the least of the right ones
  ldx #FEO
.Lr_e:
  lda base_pal + E_SD,x
  bpl 1f
  jmp .Lr_n
1:
  lda T_Y
  cmp base_pal + E_Y0,x
  bcs 1f
  lda base_pal + E_Y0,x
1:
  sta T_N                 ; (its first)
  lda T_YE
  cmp base_pal + E_Y1,x
  bcc 1f
  lda base_pal + E_Y1,x
1:
  sec
  sbc T_N
  beq 1f
  bcs 2f
1:
  jmp .Lr_n
2:
  sta T_C                 ; (its rows)
  sec
  lda T_N
  sbc T_YB
  tay
.Lr_r:
  lda base_pal + E_Q,x
  pha
  lda base_pal + E_SD,x
  lsr a
  pla
  bcs 2f
  cmp SPL,y
  bcc 3f
  sta SPL,y
  bra 3f
2:
  cmp SPR,y
  bcs 3f
  sta SPR,y
3:
  clc
  lda base_pal + E_Q,x
  adc base_pal + E_A,x
  sta base_pal + E_Q,x
  sec
  lda base_pal + E_RL,x
  sbc base_pal + E_BL,x
  sta base_pal + E_RL,x
  lda base_pal + E_RH,x
  sbc base_pal + E_BH,x
  sta base_pal + E_RH,x
  bpl 4f
  clc
  lda base_pal + E_RL,x
  adc base_pal + E_DL,x
  sta base_pal + E_RL,x
  lda base_pal + E_RH,x
  adc base_pal + E_DH,x
  sta base_pal + E_RH,x
  inc base_pal + E_Q,x
4:
  iny
  dec T_C
  beq .Lr_n
  jmp .Lr_r
.Lr_n:
  txa
  clc
  adc #11
  tax
  cpx #FEO + 44
  bcs 1f
  jmp .Lr_e
1:
  lda SPL+16
  sta FC
  lda SPR+16
  sta FC+1
  lda SPL+17
  sta FC+2
  lda SPR+17
  sta FC+3
  ; each row's fill: a dot in from the span's ends, and within the rows above and below (the outline's dots
  ; not): [the three's greatest L + 1, least R − 1)
  ldx #0
1:
  lda SPL,x
  cmp SPL+1,x
  bcs 2f
  lda SPL+1,x
2:
  cmp SPL+2,x
  bcs 2f
  lda SPL+2,x
2:
  inc a
  bne 2f
  dec a
2:
  sta SPL,x
  lda SPR,x
  cmp SPR+1,x
  bcc 2f
  lda SPR+1,x
2:
  cmp SPR+2,x
  bcc 2f
  lda SPR+2,x
2:
  cmp #1
  bcc 2f
  dec a
2:
  sta SPR,x
  inx
  cpx #16
  bcc 1b
  ; the rows' least L and greatest R (none past them), greatest L and least R (all within them)
  lda #255
  sta T_LMN
  sta T_RMN
  stz T_LMX
  stz T_RMX
  ldx #15
1:
  lda SPL,x
  cmp T_LMN
  bcs 2f
  sta T_LMN
2:
  cmp T_LMX
  bcc 2f
  sta T_LMX
2:
  lda SPR,x
  cmp T_RMN
  bcs 2f
  sta T_RMN
2:
  cmp T_RMX
  bcc 2f
  sta T_RMX
2:
  dex
  bpl 1b
  lda FRC                 ; (kept in their cell: the band's columns in pieces, scratch the HUD's meanwhile)
  ldx FRC+1
  ldy #0
  jsr cvaddr
  ldx #0
1:
  lda SPL,x
  sta $0002
  lda SPL+1,x
  sta $0003
  inx
  inx
  cpx #36
  bcc 1b
  lda T_LMN
  sta $0002
  lda T_LMX
  sta $0003
  lda T_RMN
  sta $0002
  lda T_RMX
  sta $0003
  rts

.section .rom_bank18,"ax",@progbits
; (far, from fl_band) two own cells in a row for keys T_K:T_PK, T_K:T_PK + 1 (T_PK even): slots s, s + 1 whose cells are
; n, n + 1 with n even (one 32-wide sprite), kept this frame; n into T_CL, s into T_PS and spr_lslot. T_PS 255: no room
; (only slots not used this frame or the last, nor kept for the next: tk_scan's first round)
fl_lpair:
  lda T_PK
  ldx T_K
  jsr spr_lfind
  sta T_PS
  cmp #$FF
  beq .Lq_drop
  lda T_PK
  inc a
  ldx T_K
  jsr spr_lfind
  dec a
  cmp T_PS
  bne .Lq_drop
  lda T_PS
  jsr .Lq_ok
  bcc .Lq_drop
  bra .Lq_got
.Lq_drop:
  lda T_PK
  jsr .Lq_fgt
  lda T_PK
  inc a
  jsr .Lq_fgt
  lda nslot
  sta T_PN
  ldx hand
.Lq_s:
  inx
  cpx nslot
  bcc 1f
  ldx #0
1:
  stx T_PS
  txa
  jsr .Lq_ok
  bcc .Lq_nx
  ldx T_PS
  jsr .Lq_free
  bcc .Lq_nx
  ldx T_PS
  inx
  jsr .Lq_free
  bcc .Lq_nx
  ldx T_PS
  inx
  stx hand
  lda T_PK
  inc a
  jsr .Lq_put
  ldx T_PS
  lda T_PK
  jsr .Lq_put
.Lq_got:
  lda T_PS
  sta spr_lslot
  rts
.Lq_nx:
  ldx T_PS
  dec T_PN
  bne .Lq_s
  lda #$FF
  sta T_PS
  rts
; slot A and the next in one place, its cell (T_CL) even: C
.Lq_ok:
  tax
  inx
  cpx nslot
  bcs 8f
  cpx sc_nt
  beq 8f
  cmp sc_nt
  bcs 2f
  clc
  adc sc_c0
  sta T_CL
  lda sc_c0+1
  adc #0
  sta T_CL+1
  bra 3f
2:
  sec
  sbc sc_nt
  clc
  adc sc_r0
  sta T_CL
  lda #0
  adc #0
  sta T_CL+1
3:
  lda T_CL
  lsr a
  bcs 8f
  sec
  rts
8:
  clc
  rts
; slot X free to take: C
.Lq_free:
  txa
  asl a
  tay
  lda slot_key,y
  and slot_key+1,y
  cmp #$FF
  beq 7f
  lda frame8
  sec
  sbc slot_age,x
  sec
  sbc #2
  cmp #253
  bcs 8b
7:
  sec
  rts
; slot X given key T_K:A (its old key forgotten), kept this frame, into the table
.Lq_put:
  sta T_PQ
  stx T_PR
  txa
  asl a
  tay
  lda slot_key,y
  and slot_key+1,y
  cmp #$FF
  beq 2f
  ldx T_PR
  jsr .Lq_del
2:
  lda T_PR
  asl a
  tay
  lda T_PQ
  sta slot_key,y
  lda T_K
  sta slot_key+1,y
  ldx T_PR
  lda frame8
  sta slot_age,x
  lda T_PQ
  ldx T_K
  jsr .Lq_hof
  tay
1:
  lda hslot,y
  cmp #$FF
  beq 2f
  iny
  bra 1b
2:
  lda T_PR
  sta hslot,y
  rts
; key T_K:A forgotten (its slot emptied)
.Lq_fgt:
  ldx T_K
  jsr spr_lfind
  cmp #$FF
  beq 9f
  tax
  stx T_PR
  jsr .Lq_del
  ldx T_PR
  stz slot_age,x
  txa
  asl a
  tay
  lda #$FF
  sta slot_key,y
  sta slot_key+1,y
9:
  rts
; slot X's key out of the table (spr.c hdel: the later entries of its run pulled back when their home allows)
.Lq_del:
  stx T_DS
  txa
  asl a
  tay
  lda slot_key,y
  ldx slot_key+1,y
  jsr .Lq_hof
  tay
1:
  lda hslot,y
  cmp T_DS
  beq 2f
  iny
  bra 1b
2:
  sty T_DI                ; (i)
3:
  iny                     ; (j)
  lda hslot,y
  cmp #$FF
  beq 5f
  phy
  asl a
  tay
  lda slot_key,y
  ldx slot_key+1,y
  jsr .Lq_hof
  sta T_PH                ; (its home h)
  pla
  pha
  sec
  sbc T_PH
  sta T_PH                ; (j − h)
  pla
  pha
  sec
  sbc T_DI                ; (j − i)
  ply
  cmp T_PH
  beq 4f
  bcs 3b
4:
  lda hslot,y             ; (j − h ≥ j − i: to i)
  ldx T_DI
  sta hslot,x
  sty T_DI
  bra 3b
5:
  ldx T_DI
  lda #$FF
  sta hslot,x
  rts
; spr.c hof: key A lo, X hi → A
.Lq_hof:
  sta T_HA
  asl a
  asl a
  asl a
  asl a
  asl a
  eor T_HA
  sta T_HA
  stx T_HB
  txa
  asl a
  asl a
  asl a
  eor T_HB
  eor T_HA
  sta T_HA
  lda T_HB
  asl a
  asl a
  asl a
  asl a
  asl a
  eor T_HA
  rts
.section .rom_bank18,"ax",@progbits
; the set being made: its keys' high byte (T_K)
fl_kb27:
  lda FST
  and #$10
  eor #$10
  lsr a
  lsr a
  lsr a
  lsr a
  ora #$C0
  sta T_K
  rts
FL_P: .byte 3, 0, 1, 2
FL_Q: .byte 0, 1, 2, 3

; ======== a band of 16 rows (bank 12): its cells and entries ========
.section .rom_bank12,"ax",@progbits
fl_band:
  lda FRC                 ; (its rows from their cell)
  ldx FRC+1
  ldy #1
  jsr cvaddr
  ldx #0
1:
  lda $0002
  sta SPL,x
  lda $0003
  sta SPL+1,x
  inx
  inx
  cpx #36
  bcc 1b
  lda $0002
  sta T_LMN
  lda $0003
  sta T_LMX
  lda $0002
  sta T_RMN
  lda $0003
  sta T_RMX
  ; each two columns of cells (32 × 16: one entry), till the frame is spent
  lda FCOL
  and #$7F
  sta T_C
  bra 2f
.Lb_col:
  jsr spent
  cmp #FL_TH
  bcc 2f
  lda T_C
  ora #$80
  sta FCOL
  rts
2:
  lda T_C
  cmp #8
  bcs .Lb_end
  asl a
  asl a
  asl a
  asl a
  asl a
  sta T_CX
  cmp FW
  bcc 1f
.Lb_end:
  stz FCOL                ; (the band done)
  rts
1:
  jsr fl_cls
  sta T_CA
  bne 1f
  lda T_CX                ; (the left one none: the right one alone)
  clc
  adc #16
  sta T_CX
  jsr fl_cls
  jsr fl_one
  bcs .Lb_n1
  jmp .Lb_fail
.Lb_n1:
  jmp .Lb_next
1:
  lda T_CX
  clc
  adc #16
  sta T_CX
  jsr fl_clsf
  sta T_CB
  bne 1f
  lda T_CX                ; (the right one none: the left one alone, its dots still in FMH, FML)
  sec
  sbc #16
  sta T_CX
  lda T_CA
  jsr fl_one
  bcs .Lb_n1
  jmp .Lb_fail
1:
  lda T_CX
  sec
  sbc #16
  sta T_CX
  lda T_CA                ; (both all: 1, 1)
  cmp #1
  bne .Lb_pair
  cmp T_CB
  bne .Lb_pair
  lda FPC+1               ; (both all: the full pair, made at its first use)
  cmp #$FF
  bne 2f
  jsr fl_pal
  bcc .Lb_fail
  lda T_CL
  sta FPC
  lda T_CL+1
  sta FPC+1
  ldy #1
  jsr fl_wcell
  inc T_CL
  ldy #1
  jsr fl_wcell
2:
  lda FPC
  sta T_CL
  lda FPC+1
  sta T_CL+1
  bra .Lb_pent
.Lb_pair:
  jsr fl_pal
  bcc .Lb_fail
  ldy T_CA                ; (the left one: all, or its dots)
  jsr fl_wcell
  inc T_CL
  lda T_CX
  clc
  adc #16
  sta T_CX
  lda T_CB
  cmp #3
  bne 2f
  jsr fl_cls              ; (the right one's dots; none: an empty half)
2:
  tay
  jsr fl_wcell
  dec T_CL
  lda T_CX
  sec
  sbc #16
  sta T_CX
.Lb_pent:
  lda #1
  jsr fl_ent
  bcc .Lb_fail
.Lb_next:
  inc T_C
  jmp .Lb_col
.Lb_fail:
  lda FST
  and #$DF
  sta FST
  rts
; a cell alone (A: 0 none, 1 all, 2 its dots in FMH, FML) at T_CX: its entry (C: done, else no room)
fl_one:
  cmp #1
  bcc 9f
  bne 1f
  lda FSC
  sta T_CL
  lda FSC+1
  sta T_CL+1
  lda #0
  jmp fl_ent
1:
  lda FCU
  cmp #FL_CAP
  bcs 8f
  ldx T_K
  jsr spr_lcell
  cpx #$FF
  beq 8f
  sta T_CL
  stx T_CL+1
  lda spr_lslot
  jsr fl_hdr
  ldy #2
  jsr fl_wcell
  lda #0
  jmp fl_ent
8:
  clc
  rts
9:
  sec
  rts
; two own cells in a row (keys FCU, FCU + 1, FCU made even first): T_CL the first, their slots in the header's list. C
fl_pal:
  lda FCU
  and #1
  beq 1f
  jsr fl_hdr2             ; (the last one listed again: the list stays whole)
1:
  lda FCU
  cmp #FL_CAP - 1
  bcs 8b
  sta T_PK
  lda #<fl_lpair
  sta __rc2
  lda #>fl_lpair
  sta __rc3
  lda #18
  jsr far
  lda T_PS
  cmp #$FF
  beq 8b
  pha
  jsr fl_hdr
  pla
  inc a
  jsr fl_hdr
  sec
  rts
; the header's list: slot A, key's low byte FCU, at word 6 + FCU (fl_hdr2: the last one's again)
fl_hdr:
  sta T_LS
  lda FCU
  sta T_LK
fl_hdr2:
  lda FCU
  clc
  adc #6
  ldx FHC
  ldy FHC+1
  jsr fl_waddr
  lda T_LS
  sta $0002
  lda T_LK
  sta $0003
  inc FCU
  rts
; cell T_CL: Y 0 none, 1 all, 2 the dots in FMH, FML (plane 0 none: colour 14)
fl_wcell:
  phy
  lda T_CL
  ldx T_CL+1
  ldy #0
  jsr cvaddr
  ply
  ldx #16
1:
  st1 #0
  st2 #0
  dex
  bne 1b
  cpy #1
  beq 5f
  bcs 3f
  ldx #48
1:
  st1 #0
  st2 #0
  dex
  bne 1b
  rts
5:
  ldx #48
1:
  st1 #$FF
  st2 #$FF
  dex
  bne 1b
  rts
3:
  ldy #3
3:
  ldx #0
4:
  lda FML,x
  sta $0002
  lda FMH,x
  sta $0003
  inx
  cpx #16
  bcc 4b
  dey
  bne 3b
  rts
; the column at T_CX: 0 none, 1 all, 3 not known (fl_cls: 2 its dots, into FMH, FML)
fl_clsf:
  lda T_CX
  cmp FW
  bcs 8f
  cmp T_RMX               ; (none: past the greatest R, or before the least L)
  bcs 8f
  clc
  adc #16
  bcs 1f
  cmp T_LMN
  bcc 8f
  beq 8f
1:
  lda T_LMX               ; (all: every row's L + 1 ≤ x, R − 1 ≥ x + 16)
  cmp T_CX
  bcs 7f
  sec
  lda T_RMN
  sbc #17
  bcc 7f
  cmp T_CX
  bcc 7f
  lda #1
  rts
7:
  lda #3
  rts
8:
  lda #0
  rts
fl_cls:
  jsr fl_clsf
  cmp #3
  beq 1f
  rts
1:
  ; its rows' dots (the fill's spans, fl_rows)
  stz T_FO
  lda #$FF
  sta T_FA
  ldx #15
1:
  lda SPL,x
  ldy SPR,x
  jsr fl_mask
  sta FMH,x
  pha
  ora T_FO
  sta T_FO
  pla
  and T_FA
  sta T_FA
  tya
  sta FML,x
  ora T_FO
  sta T_FO
  tya
  and T_FA
  sta T_FA
  dex
  bpl 1b
  lda T_FO
  beq 8b
  lda T_FA
  cmp #$FF
  bne 1f
  lda #1
  rts
1:
  lda #2
  rts
; its entry (A: the attributes' high byte, 1 32 wide): (y, x) from the lamp, cell T_CL · 2, palette 14 behind. C
fl_ent:
  sta T_AH
  lda FNB
  cmp #64
  bcc 1f
  clc
  rts
1:
  lsr a
  lsr a
  lsr a
  and #$FE
  tay
  lda FNB
  and #15
  asl a
  asl a
  pha
  ldx FTC,y
  lda FTC+1,y
  tay
  pla
  jsr fl_waddr
  lda FB
  asl a
  asl a
  asl a
  asl a
  clc
  adc FOY
  sta $0002
  lda FOY+1
  adc #0
  sta $0003
  clc
  lda T_CX
  adc FOX
  sta $0002
  lda FOX+1
  adc #0
  sta $0003
  lda T_CL
  asl a
  sta $0002
  lda T_CL+1
  rol a
  sta $0003
  st1 #FL_ATTR
  lda T_AH
  sta $0003
  inc FNB
  sec
  rts
; MAWR = cell (X lo, Y hi) · 64 + A (words), its data selected
fl_waddr:
  stx T_IU
  sty T_IU+1
  sta T_W
  lda T_IU
  lsr T_IU+1
  ror a
  lsr T_IU+1
  ror a
  sta T_IU+1              ; (hi: cell >> 2)
  lda T_IU
  and #3
  lsr a
  ror a
  ror a
  ora T_W                 ; (lo: (cell & 3) << 6 | A)
  ldx #0
  stx vdc_ar
  stx $0000
  sta $0002
  lda T_IU+1
  sta $0003
  ldx #2
  stx vdc_ar
  stx $0000
  rts
; the dots [A, Y) of the column's cell (from T_CX, clamped): A hi, Y lo
fl_mask:
  sec
  sbc T_CX
  bcs 1f
  lda #0
1:
  cmp #17
  bcc 1f
  lda #16
1:
  sta T_IU
  tya
  sec
  sbc T_CX
  bcs 1f
  lda #0
1:
  cmp #17
  bcc 1f
  lda #16
1:
  sta T_IU+1
  tay
  lda RML,y
  ldy T_IU
  and LML,y
  pha
  ldy T_IU+1
  lda RMH,y
  ldy T_IU
  and LMH,y
  ply
  rts
LMH: .byte $FF, $7F, $3F, $1F, $0F, $07, $03, $01, $00, $00, $00, $00, $00, $00, $00, $00, $00
LML: .byte $FF, $FF, $FF, $FF, $FF, $FF, $FF, $FF, $FF, $7F, $3F, $1F, $0F, $07, $03, $01, $00
RMH: .byte $00, $80, $C0, $E0, $F0, $F8, $FC, $FE, $FF, $FF, $FF, $FF, $FF, $FF, $FF, $FF, $FF
RML: .byte $00, $00, $00, $00, $00, $00, $00, $00, $00, $80, $C0, $E0, $F0, $F8, $FC, $FE, $FF

; ======== each frame (bank 13): its cells kept; its entries into the table ========
.section .rom_bank13,"ax",@progbits
; (outline.s ol_sat) the shown set's cells kept (FOK 1: all there), the one being made's; the game short of cells: none
fl_keep2:
  stz FOK
  lda frame8
  inc a
  cmp sp_full
  bne 1f
  lda FST                 ; (the game short of cells: the fill given up, its cells left to it)
  and #$5F
  sta FST
  lda #60
  sta FCD
  lda FST
  and #8
  beq 9f
  lda FOLN
  sta OLN
  lda FST
  and #$F7
  sta FST
9:
  rts
1:
  lda FST
  bpl 2f
  and #$10
  lsr a
  lsr a
  lsr a
  lsr a
  ora #$C0
  ldy #0
  jsr fkeep
  bcc 3f
  inc FOK
  bra 2f
3:
  lda FST
  and #$7F
  sta FST
  lda #20
  sta FCD
2:
  lda FST
  and #$20
  beq 9b
  lda FSS                 ; (the set being made: its cells so far, once it has them)
  cmp #6
  bcc 9b
  lda FST
  and #$10
  eor #$10
  lsr a
  lsr a
  lsr a
  lsr a
  ora #$C0
  pha
  clc
  lda FCU
  adc #5
  tay
  pla
  jsr fkeep
  bcs 9b
  lda FST
  and #$DF
  sta FST
  lda #20
  sta FCD
  rts
; the set A's cells there (touched): Y of them (0: the header's count). C
fkeep:
  sta mos8(z_ca)
  sty mos8(z_cb)
  ldx mos8(z_ca)
  lda #$34
  jsr spr_lfind
  cmp #$FF
  beq 8f
  jsr fl_cell
  ldy #1
  jsr cvaddr
  lda $0002
  ldx $0003
  ldx mos8(z_cb)
  bne 1f
  tax
1:
  stx mos8(z_k)
  ldx mos8(z_k)
  beq 7f
  lda frame8              ; (checked one frame in four, else only touched: none taken from it meanwhile)
  and #3
  beq 1f
2:
  ldx $0002
  lda $0003
  cpx nslot
  bcs 8f
  lda frame8
  sta slot_age,x
  dec mos8(z_k)
  bne 2b
  sec
  rts
1:
  lda $0002               ; (slot, key's low byte)
  sta mos8(z_t)
  ldx $0003
  lda mos8(z_t)
  cmp nslot
  bcs 8f
  asl a
  tay
  txa
  cmp slot_key,y
  bne 8f
  lda slot_key+1,y
  cmp mos8(z_ca)
  bne 8f
  ldy mos8(z_t)
  lda frame8
  sta slot_age,y
  dec mos8(z_k)
  bne 1b
7:
  sec
  rts
8:
  clc
  rts
; a slot's cell (A) → A lo, X hi
fl_cell:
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
  bcc 2f
  inx
2:
  rts
; (outline.s ol_sat, after the outline's entries) the shown fill's OSF entries: the lamp's place added (above the HUD's
; first row: hidden)
fl_put:
  lda FST
  and #$10
  lsr a
  lsr a
  lsr a
  lsr a
  ora #$C0
  tax
  lda #$34
  jsr spr_lfind
  cmp #$FF
  bne 1f
  rts
1:
  jsr fl_cell
  ldy #1
  jsr cvaddr
  lda $0002               ; (the count)
  lda $0003
  ldx #0
1:
  lda $0002               ; (the table's slots)
  sta T_IU,x
  lda $0003
  inx
  cpx #4
  bcc 1b
  stz mos8(z_r)
.Lp_ent:
  lda mos8(z_r)
  and #15
  bne 2f
  lda mos8(z_r)
  lsr a
  lsr a
  lsr a
  lsr a
  tax
  lda T_IU,x
  jsr fl_cell
  ldy #1
  jsr cvaddr
2:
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
  inc mos8(z_r)
  lda mos8(z_r)
  cmp OSF
  bcc .Lp_ent
  rts
