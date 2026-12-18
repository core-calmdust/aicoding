; GHOST TRAIN (PC Engine): the light on the sky (conea.s): the last cones made, kept. When the light turns far away
; (the aim rests at three places: up, level, down), the cone shown goes into one of two stores, each a cell of the
; sprite cache (keys $C6FF, $C7FF) holding its strips' state, its cells staying in the cache under their own keys
; (three sets of them: cz_kb 0, 2 or 4 into the keys' high byte, $C0 .. $C5, one for each cone); when the light turns
; back near a kept one, it is taken back at once instead of made anew. Bank 14 (far()); keeping them, 13.
; A store (words): valid, the aim (sk_aim) | the width's step (cs_ph), the length (cs_ln) | the keys' set (cz_kb),
; then the strips' state: base_pal 40 .. 95 (sk_n, sk_sl first: cone_keep), 0 .. 39, 102 .. 107. Its cells, and the
; store's own, kept with the age frame8 + 1 (spr.c take() leaves them), so each store is touched every other frame.
.include "src/cone.inc"
SW_N = 108                ; (its bytes)
sw_h = scratch + 108      ; (the stores' first 6 bytes: 2 × 6)
sw_r = scratch + 120      ; (1: taken back)
sw_s = scratch + 121      ; (the store taken back: 0, 1; $FF none)
sw_t = scratch + 122      ; (the store the shown one goes into; $FF none)
sw_u = scratch + 123      ; (cone_keep: the age)
.section .rom_bank14,"ax",@progbits
; the store X's (0, 1) cell: VDC address register Y (0 MAWR, 1 MARR) at it; C set: none (swnew: made if none).
; A, X lost
swcell:
  phy
  txa
  ora #$C6
  pha
  tax
  lda #$FF
  jsr spr_lfind
  cmp #$FF
  beq 8f
  pla
  bra 7f
swnew:
  phy
  txa
  ora #$C6
7:
  tax
  lda #$FF
  jsr spr_lcell
  cpx #$FF
  beq 9f
  ply
  pha
  phx
  ldx spr_lslot
  lda frame8
  inc a
  sta slot_age,x
  plx
  pla
  jsr cvaddr
  clc
  rts
8:
  pla
9:
  ply
  sec
  rts

; |A − cs_a4| < RG_TURN: C clear (as conea.s aimbig)
near:
  sec
  sbc cs_a4
  bpl 1f
  eor #$FF
  inc a
1:
  cmp #RG_TURN
  rts

kbit:
  .byte 1, 2, 4

; A: the shown cone's cells (as conea.s cnt)
cnt:
  ldx sk_ns
  lda #0
  clc
1:
  dex
  bmi 2f
  adc sk_n,x
  bra 1b
2:
  rts

; at a big turn (conea.s cone_build): a store near the new aim taken back (sw_r 1); the cone shown kept
.global cone_swap
cone_swap:
  stz sw_r
  lda #$FF
  sta sw_s
  sta sw_t
  ; the stores' heads (none: not valid); one near the new aim
  ldx #0
  ldy #0
1:
  lda #0
  sta sw_h,y
  phx
  phy
  ldy #1
  jsr swcell
  ply
  plx
  bcs 3f
  lda $0002
  sta sw_h,y
  lda $0003
  sta sw_h+1,y
  lda $0002
  sta sw_h+2,y
  lda $0003
  sta sw_h+3,y
  lda $0002
  sta sw_h+4,y
  lda $0003
  sta sw_h+5,y
  lda sw_h,y
  beq 3f
  lda sw_s
  bpl 3f
  lda sw_h+1,y
  jsr near
  bcs 3f
  stx sw_s
3:
  tya
  clc
  adc #6
  tay
  inx
  cpx #2
  bcc 1b
  ; the cone shown: kept (none made: not; half made: only into the store taken back, or one not valid); into the
  ; store taken back, else one not valid; both kept: not (hidden, its strips as they were till it is made anew: kept
  ; when the light turns back near a store first, its aim passing by)
  ldx sk_ns
  bne 3f
  lda sw_s
  bmi 6f
  lda sk_new
  bne 6f
  lda sk_p
  cmp sk_nn
  bcc 6f
  ldx sk_nn
  beq 6f
  stx sk_ns
3:
  stz mos8(z_t)           ; (bit 0: a strip with cells; bit 1: one without)
1:
  dex
  lda #2
  ldy sk_n,x
  beq 2f
  lsr a
2:
  ora mos8(z_t)
  sta mos8(z_t)
  txa
  bne 1b
  lda mos8(z_t)
  lsr a
  bcc 6f
  ldx sw_s
  bpl 5f
  ldx #0
  ldy sw_h
  beq 5f
  ldx #1
  ldy sw_h+6
  bne 6f
5:
  stx sw_t
6:
  ; the store taken back: read
  ldx sw_s
  bmi 2f
  ldy #1
  jsr swcell
  bcs 2f
  ldx #0
1:
  lda $0002
  sta scratch,x
  lda $0003
  sta scratch+1,x
  inx
  inx
  cpx #SW_N
  bcc 1b
  inc sw_r
2:
  ; the cone shown into its store
  ldx sw_t
  bpl 1f
  jmp 6f
1:
  ldy #0
  jsr swnew
  bcc 1f
  lda #$FF
  sta sw_t
  jmp 6f
1:
  st1 #1
  lda sk_aim
  sta $0003
  lda cs_ph
  sta $0002
  lda cs_ln
  sta $0003
  lda cz_kb
  sta $0002
  st2 #0
  ldx #40
4:
  lda base_pal,x
  sta $0002
  lda base_pal+1,x
  sta $0003
  inx
  inx
  cpx #96
  bcc 4b
  ldx #0
4:
  lda base_pal,x
  sta $0002
  lda base_pal+1,x
  sta $0003
  inx
  inx
  cpx #40
  bcc 4b
  ldx #0
4:
  lda base_pal+102,x
  sta $0002
  lda base_pal+103,x
  sta $0003
  inx
  inx
  cpx #6
  bcc 4b
  jsr cnt                 ; (its cells: kept the next frame too)
  tay
  lda frame8
  inc a
1:
  dey
  bmi 1f
  ldx sk_sl,y
  cpx nslot
  bcs 1b
  sta slot_age,x
  bra 1b
1:
  ldx #0                  ; (its head)
  lda sw_t
  beq 1f
  ldx #6
1:
  lda #1
  sta sw_h,x
  lda cz_kb
  sta sw_h+4,x
6:
  lda sw_r
  bne 7f
  ; not taken back: the new cone's keys a set no store has
  stz mos8(z_t)
  ldy #0
1:
  lda sw_h,y
  beq 2f
  lda sw_h+4,y
  lsr a
  tax
  lda kbit,x
  ora mos8(z_t)
  sta mos8(z_t)
2:
  tya
  clc
  adc #6
  tay
  cpy #12
  bcc 1b
  ldx #0
  lda mos8(z_t)
1:
  lsr a
  bcc 2f
  inx
  inx
  bra 1b
2:
  stx cz_kb
  rts
7:
  ; taken back, the shown one not kept in its place: that store emptied (its cone is the shown one now)
  lda sw_t
  cmp sw_s
  beq 6f
  ldx sw_s
  ldy #0
  jsr swcell
  bcs 6f
  st1 #0
  st2 #0
6:
  ; (the cone taken back from its copy)
  ldx #55
1:
  lda scratch+6,x
  sta base_pal+40,x
  dex
  bpl 1b
  ldx #39
1:
  lda scratch+62,x
  sta base_pal,x
  dex
  bpl 1b
  ldx #5
1:
  lda scratch+102,x
  sta base_pal+102,x
  dex
  bpl 1b
  lda scratch+1
  sta sk_aim
  lda scratch+4
  sta cz_kb
  stz sk_wt
  stz rg_rd
  stz sk_new
  ; (made for a light a little other: made again, its strips the same kept as they are)
  lda scratch+1
  cmp cs_a4
  bne 1f
  lda scratch+2
  cmp cs_ph
  bne 1f
  lda scratch+3
  cmp cs_ln
  beq 2f
1:
  inc sk_new
2:
  lda sk_p                ; (kept half made: its strips made on anew, those made kept)
  cmp sk_nn
  bcs 3f
  lda sk_nn
  sta sk_p
  lda #1
  sta sk_new
3:
  rts

.section .rom_bank13,"ax",@progbits
; each frame (conea.s cone_sata): one store's cells kept (touched: the age frame8 + 1, each store every other frame;
; spr.c take() gives them up only when it has no other), not the tall stages'
.global cone_keep
cone_keep:
  lda nslot
  cmp #64
  bcs 1f
  rts
1:
  ; this frame's store: its cell (the age frame8 + 1)
  lda frame8
  and #1
  ora #$C6
  tax
  lda #$FF
  jsr spr_lfind
  cmp #$FF
  beq 9f
  tay
  lda frame8
  inc a
  sta slot_age,y
  tya
  cmp sc_nt
  bcs 1f
  clc
  adc sc_c0
  pha
  lda sc_c0+1
  adc #0
  tax
  pla
  bra 2f
1:
  sec
  sbc sc_nt
  clc
  adc sc_r0
  ldx #0
  bcc 2f
  inx
2:
  ldy #1
  jsr cvaddr
  lda $0002               ; (valid?)
  beq 9f
  lda $0003
  lda $0003
  lda $0003
  ; its sk_n (words 3 .. 7), then sk_sl
  stz mos8(z_t)
  ldx #10
1:
  lda $0002
  clc
  adc mos8(z_t)
  sta mos8(z_t)
  lda $0003
  clc
  adc mos8(z_t)
  sta mos8(z_t)
  dex
  dex
  bne 1b
  lda mos8(z_t)
  beq 9f
  lda frame8
  inc a
  sta sw_u
1:
  lda $0002
  jsr 5f
  beq 9f
  lda $0003
  jsr 5f
  bne 1b
9:
  rts
5:
  tay
  cpy nslot
  bcs 6f
  lda sw_u
  sta slot_age,y
6:
  dec mos8(z_t)
  rts
