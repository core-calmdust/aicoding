; GHOST TRAIN (PC Engine): the light on the sky (conea.s): a strip's cells (conerg.s made its groups' dots), in bank
; 18 (far()): each 16 × 16 cell, down the strip, into a sprite cache slot; its dots by how many of the levels cover
; them (colour 13 the faint edge, 14 the rim, 15 the core): to the dot down, by 4 columns across. A strip carried on
; from the frame before (its cells made then: sk_n) goes on from its next; past its first, a cell only while the
; frame has time (else rg_cap $FF: the rest the next frame).
.include "src/cone.inc"
.section .rom_bank18,"ax",@progbits
.global rg_cells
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
.section .rom_bank18,"ax",@progbits
rg_cells:
  ; (rg_cap 1: the groups from their cell; lost: rg_cap $FE)
  lda rg_cap
  beq 2f
  lda #$FF
  ldx #$C0
  jsr spr_lfind
  cmp #$FF
  bne 1f
  lda #$FE
  sta rg_cap
  rts
1:
  lda #$FF
  ldx #$C0
  jsr spr_lcell
  ldy #1
  jsr cvaddr
  ldx #0
1:
  lda $0002
  sta scratch,x
  lda $0003
  sta scratch+1,x
  inx
  inx
  cpx #48
  bcc 1b
  ldx #0
1:
  lda $0002
  sta kmn,x
  lda $0003
  sta kmn+1,x
  inx
  inx
  cpx #18
  bcc 1b
2:
  ; its new cells in the keys' other set (the old shown till all are made): from those made before (rg_pg)
  ldx rg_i
  lda sk_h,x
  and #1
  eor #$C1
  ora cz_kb
  sta gz_a                ; (the key's high byte)
  lda rg_pg
  sta rg_c
  ; as many as the cache can spare (the game's cells, and some room left it), with the strips' shown
  lda cz_game             ; (the game's cells this frame: conea.s ugame)
  sta mos8(z_t)
  sec
  lda nslot
  sbc mos8(z_t)
  bcc 1f
  sbc #6
  bcs 2f
1:
  lda #0
2:
  sta rg_cap
  stz gz_k                ; (the cells made in this call)
.Lc_cell:
  lda rg_c
  cmp rg_n
  bcs .Lc_end
  clc
  adc gz_c
  cmp rg_cap
  bcs .Lc_end
  sec
  sbc gz_i
  cmp #NE
  bcs .Lc_end
  lda gz_k
  beq 1f
  lda #RG_STOP
  sta gz_r
  jsr rgc_gate
  bcc 1f
  lda rg_c                ; (the rest the next frame)
  sta rg_pg
  lda #$FF
  sta rg_cap
  rts
1:
  lda rg_i
  asl a
  asl a
  asl a
  asl a
  ora rg_c
  ldx gz_a
  jsr spr_lcell
  cpx #$FF
  bne 1f
.Lc_end:
  ; all made (or as many as there is room for): still there? then shown, in the strip's new place (else anew)
  stz rg_cap
  ldy #0
2:
  cpy rg_c
  bcs 3f
  phy
  lda rg_i
  asl a
  asl a
  asl a
  asl a
  sta mos8(z_t)
  tya
  ora mos8(z_t)
  ldx gz_a
  jsr spr_lfind
  ply
  sta rg_sl,y
  cmp #$FF
  beq 4f
  iny
  bra 2b
4:
  stz rg_pg
  lda #$FF
  sta rg_cap
  rts
3:
  ldx rg_i
  lda rg_c
  sta sk_n,x
  lda gz_a
  lsr a                   ; (its set: bit 0)
  lda nwh
  adc #0
  sta sk_h,x
  lda rg_c                ; (cut for want of room, the light off: its shape marked, made again when it comes on)
  cmp rg_n
  bcs 9f
  lda cn_on
  and #8
  beq 9f
  lda sk_h,x
  eor #$5A
  sta sk_h,x
  lda #1
  sta cz_game+1
9:
  jmp rg_place
1:
  inc gz_k
  ldy #0
  jsr cvaddr
  ; the cell's rows [ca, ca + 16) down from the base
  lda rg_c
  asl a
  asl a
  asl a
  asl a
  clc
  adc kmn
  sta mos8(z_ca)
  ; each group's tone down the cell (ce + group · 16 + row: how many of its six nested contours cover the row, 0 .. 6,
  ; + 8 on the checkerboard's odd start): +1 where a contour starts, −1 where it ends, those begun above it counted at
  ; the top (ce + 64 + group), then run down
  .byte 0xF3              ; tai zz, ce, 68
  .word zz, ce, 68
  lda #3
  sta mos8(z_k)           ; (the group)
.Lc_g:
  asl a
  asl a
  asl a
  asl a
  sta mos8(z_b)           ; (· 16)
  lda mos8(z_k)
  clc
  adc #20
  tay                     ; (its contours' entries: group + 20, + 16 … + 0)
.Lc_mk:
  lda sp_hi,y
  beq 6f                  ; (empty)
  sec
  sbc mos8(z_ca)
  bcc 6f                  ; (ended above the cell)
  beq 6f
  cmp #16
  bcs 2f                  ; (ends below it)
  ora mos8(z_b)
  tax
  dec ce,x
2:
  lda sp_lo,y
  sec
  sbc mos8(z_ca)
  bcc 3f                  ; (begun above: at the top)
  cmp #16
  bcs 6f                  ; (begins below)
  ora mos8(z_b)
  tax
  inc ce,x
  bra 6f
3:
  ldx mos8(z_k)
  inc ce+64,x
6:
  tya
  sec
  sbc #4
  tay
  bcs .Lc_mk
  dec mos8(z_k)
  lda mos8(z_k)
  bpl .Lc_g
  ; (the checkerboard's first row: the first set on the dots whose x + y is even; the strip's y from the lamp's grid
  ; of its rows: kmn's parity in nwx; its x a multiple of 16; its rows' tones then + 8 for an odd start)
  lda nwx
  and #1
  asl a
  asl a
  asl a
  sta mos8(z_t)
  ldx #0
  ldy #0
1:
  txa
  clc
  adc #16
  sta mos8(z_b)           ; (the group's end)
  lda ce+64,y
  clc
  adc mos8(z_t)
2:
  clc
  adc ce,x
  sta ce,x
  clc
  adc ce+1,x
  sta ce+1,x
  clc
  adc ce+2,x
  sta ce+2,x
  clc
  adc ce+3,x
  sta ce+3,x
  inx
  inx
  inx
  inx
  cpx mos8(z_b)
  bcc 2b
  iny
  cpy #4
  bcc 1b
  ; the planes: 0 (the dot's level's parity), 1 (its second level), 2 and 3 (its first)
  jsr em0
  jsr em1
  jsr em2
  ldx #0                  ; (plane 3: plane 2's, kept)
1:
  lda bd_c,x
  sta $0002
  lda bd_c+16,x
  sta $0003
  inx
  cpx #16
  bcc 1b
  inc rg_c
  jmp .Lc_cell
; (a plane's 16 rows: its dots from the groups' tones, two rows a turn, the checkerboard's two phases)
em0:
  ldx #0
1:
  ldy ce+32,x
  lda T0H,y
  ldy ce+48,x
  ora T0L,y
  sta $0002
  ldy ce,x
  lda T0H,y
  ldy ce+16,x
  ora T0L,y
  sta $0003
  inx
  ldy ce+32,x
  lda T0H+8,y
  ldy ce+48,x
  ora T0L+8,y
  sta $0002
  ldy ce,x
  lda T0H+8,y
  ldy ce+16,x
  ora T0L+8,y
  sta $0003
  inx
  cpx #16
  bcc 1b
  rts
; (a plane's 16 rows: its dots from the groups' tones, two rows a turn, the checkerboard's two phases)
em1:
  ldx #0
1:
  ldy ce+32,x
  lda T1H,y
  ldy ce+48,x
  ora T1L,y
  sta $0002
  ldy ce,x
  lda T1H,y
  ldy ce+16,x
  ora T1L,y
  sta $0003
  inx
  ldy ce+32,x
  lda T1H+8,y
  ldy ce+48,x
  ora T1L+8,y
  sta $0002
  ldy ce,x
  lda T1H+8,y
  ldy ce+16,x
  ora T1L+8,y
  sta $0003
  inx
  cpx #16
  bcc 1b
  rts
; (a plane's 16 rows: its dots from the groups' tones, two rows a turn, the checkerboard's two phases)
em2:
  ldx #0
1:
  ldy ce+32,x
  lda T2H,y
  ldy ce+48,x
  ora T2L,y
  sta $0002
  sta bd_c,x
  ldy ce,x
  lda T2H,y
  ldy ce+16,x
  ora T2L,y
  sta $0003
  sta bd_c+16,x
  inx
  ldy ce+32,x
  lda T2H+8,y
  ldy ce+48,x
  ora T2L+8,y
  sta $0002
  sta bd_c,x
  ldy ce,x
  lda T2H+8,y
  ldy ce+16,x
  ora T2L+8,y
  sta $0003
  sta bd_c+16,x
  inx
  cpx #16
  bcc 1b
  rts
.section .rom_bank18.rodata,"a",@progbits
; a group's 4 dots (bit 3 the left) in plane p from its tone t: [t] the even phase, [t + 8] the odd, [t + 16] the even
T0H: .byte $00, $A0, $F0, $50, $00, $A0, $F0, $F0, $00, $50, $F0, $A0, $00, $50, $F0, $F0, $00, $A0, $F0, $50, $00, $A0, $F0, $F0
T0L: .byte $00, $0A, $0F, $05, $00, $0A, $0F, $0F, $00, $05, $0F, $0A, $00, $05, $0F, $0F, $00, $0A, $0F, $05, $00, $0A, $0F, $0F
T1H: .byte $00, $00, $00, $A0, $F0, $F0, $F0, $F0, $00, $00, $00, $50, $F0, $F0, $F0, $F0, $00, $00, $00, $A0, $F0, $F0, $F0, $F0
T1L: .byte $00, $00, $00, $0A, $0F, $0F, $0F, $0F, $00, $00, $00, $05, $0F, $0F, $0F, $0F, $00, $00, $00, $0A, $0F, $0F, $0F, $0F
T2H: .byte $00, $A0, $F0, $F0, $F0, $F0, $F0, $F0, $00, $50, $F0, $F0, $F0, $F0, $F0, $F0, $00, $A0, $F0, $F0, $F0, $F0, $F0, $F0
T2L: .byte $00, $0A, $0F, $0F, $0F, $0F, $0F, $0F, $00, $05, $0F, $0F, $0F, $0F, $0F, $0F, $00, $0A, $0F, $0F, $0F, $0F, $0F, $0F
zz: .byte 0, 0

.section .rom_bank18,"ax",@progbits
; (as conea.s rg_gate: bank 18's own)
rgc_gate:
  jsr spent
  tay
  lda cn_on
  and #8
  bne 2f
  tya
  cmp gz_r
  bcc 1f
  sbc #RG_FREE
  cmp #127 - RG_FREE
1:
  rts
2:
  tya
  clc
  adc #RG_OFF
  cmp gz_r
  rts
