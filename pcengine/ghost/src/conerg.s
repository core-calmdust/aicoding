; GHOST TRAIN (PC Engine): the light on the sky (conea.s): a strip of the cone made, in bank 18 (far()). The strips
; are upright, 16 columns wide (the cone mirrored, rg_start: its planes' rows are the columns); each strip's four
; groups of 4 columns, at their middle, get each level's dots [lo, hi) down (from the base rg_x0). Its cells:
; conerc.s.
.include "src/cone.inc"
.section .rom_bank18,"ax",@progbits
.global rg_strip
rg_strip:
  ; (in two steps, each its frame's: the levels' groups (rg_cap 3 after: kept in the light's own cell), then the sets,
  ; the shape; the levels lost: anew)
  lda rg_cap
  cmp #3
  bne .Lr_first
  lda #$FF
  ldx #$C0
  jsr spr_lfind
  cmp #$FF
  beq .Lr_first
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
  jmp .Lr_second
.Lr_first:
  ; each level's groups [lo, hi): lo the greatest of its low planes (x ≥ v), hi the least of its high ones (x < v);
  ; a plane at a time, down its four groups' middles (pv: rg_bake made it the first's, from the base)
  ldx #11
  ldy #255
1:
  stz sp_lo,x
  tya
  sta sp_hi,x
  dex
  bpl 1b
  ldx #CNP - 1
.Lr_pl:
  lda pvl,x
  sta mos8(z_a)
  lda pvm,x
  sta mos8(z_b)
  lda pvh,x
  sta mos8(z_t)
  lda sd_l,x
  sta mos8(z_m)
  lda sd_h,x
  sta mos8(z_m+1)
  ldy #0
  cmp #$80
  bcc 2f
  dey
2:
  sty mos8(z_o)
  asl mos8(z_m)                 ; (4·D: the next group's)
  rol mos8(z_m+1)
  rol mos8(z_o)
  asl mos8(z_m)
  rol mos8(z_m+1)
  rol mos8(z_o)
  txa
  and #$FC
  tay                     ; (level · 4)
  clc
  adc #4
  sta mos8(z_k)
  lda sd_up,x
  bne .Lr_hi
.Lr_lo:
  lda mos8(z_t)
  bne 3f
  lda mos8(z_b)
  bra 4f
3:
  asl a
  bcs 5f                  ; (above: none)
  lda #255
4:
  cmp sp_lo,y
  bcc 5f
  sta sp_lo,y
5:
  clc
  lda mos8(z_a)
  adc mos8(z_m)
  sta mos8(z_a)
  lda mos8(z_b)
  adc mos8(z_m+1)
  sta mos8(z_b)
  lda mos8(z_t)
  adc mos8(z_o)
  sta mos8(z_t)
  iny
  cpy mos8(z_k)
  bcc .Lr_lo
  bra .Lr_nx
.Lr_hi:
  lda mos8(z_t)
  bne 3f
  lda mos8(z_b)
  bra 4f
3:
  asl a
  bcc 5f                  ; (below: all)
  lda #0
4:
  cmp sp_hi,y
  bcs 5f
  sta sp_hi,y
5:
  clc
  lda mos8(z_a)
  adc mos8(z_m)
  sta mos8(z_a)
  lda mos8(z_b)
  adc mos8(z_m+1)
  sta mos8(z_b)
  lda mos8(z_t)
  adc mos8(z_o)
  sta mos8(z_t)
  iny
  cpy mos8(z_k)
  bcc .Lr_hi
.Lr_nx:
  dex
  bmi 1f
  jmp .Lr_pl
1:
  ; each: empty (lo ≥ hi) 0, 0; the inner levels within the first's (no spike past the cone's tip); each level's
  ; least lo, greatest hi (kmn, kmx)
  ldx #4
1:
  lda #255
  sta kmn,x
  stz kmx,x
  dex
  dex
  bpl 1b
  stz mos8(z_r)
.Lr_pp:
  lda mos8(z_r)
  lsr a
  lsr a
  asl a
  tay                     ; (level · 2)
  ldx mos8(z_r)
  lda sp_lo,x
  sta mos8(z_a)
  lda sp_hi,x
  sta mos8(z_b)
  cpy #0
  beq 2f
  txa
  and #3
  tax
  lda sp_hi,x
  cmp mos8(z_b)
  bcs 1f
  sta mos8(z_b)
1:
  lda sp_lo,x
  cmp mos8(z_a)
  bcc 2f
  sta mos8(z_a)
2:
  ldx mos8(z_r)
  lda mos8(z_a)
  cmp mos8(z_b)
  bcc 3f
  stz sp_lo,x
  stz sp_hi,x
  bra 4f
3:
  sta sp_lo,x
  cmp kmn,y
  bcs 3f
  sta kmn,y
3:
  lda mos8(z_b)
  sta sp_hi,x
  cmp kmx,y
  bcc 4f
  sta kmx,y
4:
  inc mos8(z_r)
  lda mos8(z_r)
  cmp #12
  bcc .Lr_pp
  ; (kept for the second step; no room: the second now)
  lda #$FF
  ldx #$C0
  jsr spr_lcell
  cpx #$FF
  beq .Lr_second
  ldy #0
  jsr cvaddr
  jsr rg_keep
  lda #3
  sta rg_cap
  sta rg_n
  rts
.Lr_second:
  ; the two sets (the light dithered: a checkerboard of them): each level's contour moved out (the first set) and in
  ; (the second) a quarter of the way to the next level's (the third level's: to the second's; the next one empty:
  ; to its own middle). The second's first (entries 12 ..), then the first's in place (twice the level's less it)
  ldx #11
.Ld_e:
  stz mos8(z_a)           ; (the quarters: lo's, hi's)
  stz mos8(z_b)
  lda sp_hi,x
  beq 6f                  ; (empty: both)
  txa
  tay
  cpx #8
  bcs 1f
  lda sp_hi+4,x           ; (the next level here?)
  beq 2f
  lda sp_lo+4,x
  sec
  sbc sp_lo,x
  sta mos8(z_a)
  lda sp_hi,x
  sec
  sbc sp_hi+4,x
  sta mos8(z_b)
  bra 3f
2:
  lda sp_hi,x             ; (its half width)
  sec
  sbc sp_lo,x
  lsr a
  sta mos8(z_a)
  sta mos8(z_b)
  bra 3f
1:
  lda sp_lo,x             ; (the third level: from the second's)
  sec
  sbc sp_lo-4,x
  sta mos8(z_a)
  lda sp_hi-4,x
  sec
  sbc sp_hi,x
  sta mos8(z_b)
3:
  lsr mos8(z_a)
  lsr mos8(z_a)
  lsr mos8(z_b)
  lsr mos8(z_b)
  ; in: lo + q, hi − q; out: lo − q (≥ 0), hi + q (≤ 255)
  lda sp_lo,x
  clc
  adc mos8(z_a)
  sta sp_lo+12,x
  lda sp_hi,x
  sec
  sbc mos8(z_b)
  sta sp_hi+12,x
  lda sp_lo,x
  sec
  sbc mos8(z_a)
  bcs 4f
  lda #0
4:
  sta sp_lo,x
  lda sp_hi,x
  clc
  adc mos8(z_b)
  bcc 4f
  lda #255
4:
  sta sp_hi,x
  bra 7f
6:
  stz sp_lo+12,x
  stz sp_hi+12,x
7:
  dex
  bmi 1f
  jmp .Ld_e
1:
  ; each group's six contours nested, each within the one before (A1 ⊇ B1 ⊇ A2 ⊇ B2 ⊇ A3 ⊇ B3: its cells count how
  ; many cover a dot, conerc.s)
  ldy #3
  sty mos8(z_k)
.Ln_g:
  lda #1
  sta mos8(z_t)
.Ln_i:
  ldx mos8(z_t)
  tya
  clc
  adc CHO-1,x
  sta mos8(z_b)
  tya
  clc
  adc CHO,x
  tax
  ldy mos8(z_b)
  lda sp_lo,x
  cmp sp_lo,y
  bcs 1f
  lda sp_lo,y
  sta sp_lo,x
1:
  lda sp_hi,x
  cmp sp_hi,y
  bcc 2f
  lda sp_hi,y
  sta sp_hi,x
2:
  ldy mos8(z_k)
  inc mos8(z_t)
  lda mos8(z_t)
  cmp #6
  bcc .Ln_i
  dey
  sty mos8(z_k)
  bpl .Ln_g
  ; each contour: empty (lo ≥ hi) 0, 0; its least lo, greatest hi (kmn, kmx)
  ldx #10
1:
  lda #255
  sta kmn,x
  stz kmx,x
  dex
  dex
  bpl 1b
  ldx #23
.Ld_k:
  txa
  lsr a
  lsr a
  asl a
  tay
  lda sp_lo,x
  cmp sp_hi,x
  bcc 3f
  stz sp_lo,x
  stz sp_hi,x
  bra 4f
3:
  cmp kmn,y
  bcs 3f
  sta kmn,y
3:
  lda sp_hi,x
  cmp kmx,y
  bcc 4f
  sta kmx,y
4:
  dex
  bpl .Ld_k
.Lr_ext:
  ; the strip: its first level's dots [kmn, kmx) from the base, in rg_n cells down; empty: none
  ldx rg_i
  lda kmx
  bne 1f
  stz sk_n,x
  stz rg_n
  rts
1:
  sec
  sbc kmn
  clc
  adc #15
  ror a
  lsr a
  lsr a
  lsr a
  cmp #NC
  bcc 2f
  lda #NC
2:
  sta rg_n
  clc
  lda rg_x0
  adc kmn
  sta nwx
  lda rg_x0+1
  adc #0
  sta nwx+1
  ; the same shape as the strip here (its cells all made): kept as it is (rg_cap 2, its place anew); else made anew,
  ; the old shown till the new is (bit 0 of sk_h: which of the keys' two sets is shown)
  lda nwx                 ; (and the rows' parity: the checkerboard's)
  and #1
  sta mos8(z_t)
  ldx #23
1:
  lda sp_hi,x
  beq 2f
  sec
  sbc kmn
  jsr hmix
  lda sp_lo,x
  sec
  sbc kmn
2:
  jsr hmix
  dex
  bpl 1b
  ldx rg_i
  lda mos8(z_t)
  and #$FE
  sta nwh
  eor sk_h,x
  and #$FE
  bne 1f
  lda sk_n,x
  cmp rg_n
  bne 1f
  lda #2
  sta rg_cap
.global rg_place
rg_place:                 ; (the strip X's new place: conerc.s too)
  lda nwx
  sta sk_xl,x
  lda nwx+1
  sta sk_xh,x
  lda nwy
  sta sk_yl,x
  lda nwy+1
  sta sk_yh,x
  rts
1:
  stz rg_pg
  ; its groups (and kmn, kmx) kept for its cells in the frames after: in a cell of the cache, the light's own (rg_cap 1)
  lda #$FF
  ldx #$C0
  jsr spr_lcell
  cpx #$FF
  beq 9f
  ldy #0
  jsr cvaddr
  jsr rg_keep
  ldx #0
1:
  lda kmn,x
  sta $0002
  lda kmn+1,x
  sta $0003
  inx
  inx
  cpx #18
  bcc 1b
  lda #1
  sta rg_cap
9:
  rts
; (the groups into the cell at the VDC's write address)
rg_keep:
  ldx #0
1:
  lda scratch,x
  sta $0002
  lda scratch+1,x
  sta $0003
  inx
  inx
  cpx #48
  bcc 1b
  rts
; (the shape's hash: z_t rotated, + A)
hmix:
  pha
  lda mos8(z_t)
  asl a
  adc #0
  sta mos8(z_t)
  pla
  clc
  adc mos8(z_t)
  sta mos8(z_t)
  rts
.section .rom_bank18.rodata,"a",@progbits
CHO: .byte 0, 12, 4, 16, 8, 20   ; (the nested contours' entries, outermost first)
.section .rom_bank13,"ax",@progbits
; (rg_start, the cone made anew: each plane at the first strip's first group's middle column, from the base:
; pv + D · (16k + 1.5) − x0, the strip's top 16k from the lamp in rg_cap, rg_c)
.global rg_bake
rg_bake:
  lda rg_c
  sta mos8(z_k)
  lda rg_cap
  lsr mos8(z_k)
  ror a
  lsr mos8(z_k)
  ror a
  lsr mos8(z_k)
  ror a
  lsr mos8(z_k)
  ror a
  sta mos8(z_k)                 ; (k)
  ldx #CNP - 1
1:
  lda mos8(z_k)
  beq 6f
  ; 16·D
  lda sd_l,x
  sta mos8(z_a)
  lda sd_h,x
  sta mos8(z_b)
  ldy #0
  cmp #$80
  bcc 2f
  dey
2:
  sty mos8(z_t)
  ldy #4
2:
  asl mos8(z_a)
  rol mos8(z_b)
  rol mos8(z_t)
  dey
  bne 2b
  lda mos8(z_k)
  bmi 4f
  tay
3:
  clc
  lda pvl,x
  adc mos8(z_a)
  sta pvl,x
  lda pvm,x
  adc mos8(z_b)
  sta pvm,x
  lda pvh,x
  adc mos8(z_t)
  sta pvh,x
  dey
  bne 3b
  bra 6f
4:
  eor #$FF
  inc a
  tay
5:
  sec
  lda pvl,x
  sbc mos8(z_a)
  sta pvl,x
  lda pvm,x
  sbc mos8(z_b)
  sta pvm,x
  lda pvh,x
  sbc mos8(z_t)
  sta pvh,x
  dey
  bne 5b
6:
  lda sd_l,x
  sta mos8(z_a)
  lda sd_h,x
  sta mos8(z_b)
  ldy #0
  cmp #$80
  bcc 2f
  dey
2:
  sty mos8(z_t)
  clc
  lda pvl,x
  adc mos8(z_a)
  sta pvl,x
  lda pvm,x
  adc mos8(z_b)
  sta pvm,x
  lda pvh,x
  adc mos8(z_t)
  sta pvh,x
  lda mos8(z_t)
  cmp #$80
  ror mos8(z_t)
  ror mos8(z_b)
  ror mos8(z_a)
  clc
  lda pvl,x
  adc mos8(z_a)
  sta pvl,x
  lda pvm,x
  adc mos8(z_b)
  sta mos8(z_b)
  lda pvh,x
  adc mos8(z_t)
  sta mos8(z_t)
  sec
  lda mos8(z_b)
  sbc rg_x0
  sta pvm,x
  lda mos8(z_t)
  sbc rg_x0+1
  sta pvh,x
  dex
  bmi 7f
  jmp 1b
7:
  rts
