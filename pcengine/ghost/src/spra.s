; GHOST TRAIN (PC Engine): spr_put's loop (spr.c), in assembly: for each part of a sprite, its screen place (mirrored
; in the sprite's width with SA_FLIPX), the cell's VRAM slot from the hash table (spr.c find; a miss goes to
; spr.c cell_new), and the sprite table's entry.
;   in: sp_p (the first SprPart: dx, dy, cell lo, cell hi, pal), sp_n, sp_x, sp_y, sp_a, sp_xf (x + w - 16)
.section .zp.bss,"aw",@nobits
.global sp_p, sp_n, sp_x, sp_y, sp_a, sp_xf
sp_p: .zero 2
sp_n: .zero 1
sp_x: .zero 2
sp_y: .zero 2
sp_a: .zero 2
sp_xf: .zero 2
sp_ex: .zero 2
sp_ey: .zero 2
sp_k: .zero 2
sp_c: .zero 2
sp_pal: .zero 1
sp_t: .zero 1
sp_w: .zero 2
.global sat_base
sat_base: .zero 2      ; the VRAM sprite table being filled (spr.c)
.section .text.spr_puta,"ax",@progbits
.global spr_puta
spr_puta:
  lda sp_n
  bne .Lp_loop
  rts
.Lp_loop:
  lda sp_p
  sta sp_w
  lda sp_p+1
  sta sp_w+1
  ldy #0
  lda sp_a+1
  and #$08
  bne .Lp_flip
  lda (sp_w),y
  clc
  adc sp_x
  sta sp_ex
  lda sp_x+1
  adc #0
  sta sp_ex+1
  bra .Lp_y
.Lp_flip:
  lda sp_xf
  sec
  sbc (sp_w),y
  sta sp_ex
  lda sp_xf+1
  sbc #0
  sta sp_ex+1
.Lp_y:
  iny
  lda (sp_w),y
  clc
  adc sp_y
  sta sp_ey
  lda sp_y+1
  adc #0
  sta sp_ey+1
  iny
  lda (sp_w),y
  sta sp_k
  iny
  lda (sp_w),y
  sta sp_k+1
  iny
  lda (sp_w),y
  sta sp_pal
  lda sp_p
  clc
  adc #5
  sta sp_p
  bcc 1f
  inc sp_p+1
1:
  lda sat_n
  cmp #64
  bcc 2f
  rts
2:
  ; x + 32 in [17, 351]
  lda sp_ex
  clc
  adc #32
  sta sp_ex
  lda sp_ex+1
  adc #0
  sta sp_ex+1
  lda sp_ex
  sec
  sbc #17
  tax
  lda sp_ex+1
  sbc #0
  beq 3f
  cmp #1
  beq .Lj1
  jmp .Lp_skip
.Lj1:
  cpx #$4F
  bcc .Lj2
  jmp .Lp_skip
.Lj2:
3:
  ; y + 64 in [49, 303]
  lda sp_ey
  clc
  adc #64
  sta sp_ey
  lda sp_ey+1
  adc #0
  sta sp_ey+1
  lda sp_ey
  sec
  sbc #49
  tax
  lda sp_ey+1
  sbc #0
  beq .Lj3
  jmp .Lp_skip
.Lj3:
  cpx #255
  bne .Lj4
  jmp .Lp_skip
.Lj4:
  ; the cell's slot: hof(k) = lo ^ h ^ (h << 3) ^ (h << 5)
  lda sp_k+1
  sta sp_t
  asl a
  asl a
  asl a
  eor sp_t
  sta sp_t
  lda sp_k+1
  asl a
  asl a
  asl a
  asl a
  asl a
  eor sp_t
  eor sp_k
  tax
.Lp_find:
  ldy hslot,x
  cpy #255
  beq .Lp_miss
  tya
  asl a
  tay
  lda slot_key,y
  cmp sp_k
  bne 4f
  lda slot_key+1,y
  cmp sp_k+1
  beq .Lp_hit
4:
  inx
  bra .Lp_find
.Lp_hit:
  tya
  lsr a
  tay
  lda frame8
  sta slot_age,y
  ; its VRAM cell: sc_c0 + s, or a BAT row sc_r0 + s - sc_nt
  tya
  cmp sc_nt
  bcs 7f
  clc
  adc sc_c0
  sta sp_c
  lda sc_c0+1
  adc #0
  sta sp_c+1
  bra .Lp_put
7:
  sec
  sbc sc_nt
  clc
  adc sc_r0
  sta sp_c
  lda #0
  sta sp_c+1
  bra .Lp_put
.Lp_miss:
  lda sp_k
  ldx sp_k+1
  jsr cell_new
  sta sp_c
  stx sp_c+1
  and sp_c+1
  cmp #$FF
  beq .Lp_skip
.Lp_put:
  ; the entry, straight into the hidden VRAM sprite table: MAWR = sat_base + sat_n · 4
  lda sat_n
  asl a
  asl a
  clc
  adc sat_base
  tax
  lda sat_base+1
  adc #0
  tay
  lda #0
  sta vdc_ar
  sta $0000
  stx $0002
  sty $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda sp_ey
  sta $0002
  lda sp_ey+1
  sta $0003
  lda sp_ex
  sta $0002
  lda sp_ex+1
  sta $0003
  lda sp_c
  asl a
  sta $0002
  lda sp_c+1
  rol a
  sta $0003
  lda sp_a
  ora sp_pal
  sta $0002
  lda sp_a+1
  sta $0003
  inc sat_n
.Lp_skip:
  dec sp_n
  beq 5f
  jmp .Lp_loop
5:
  rts

; ---- spr_raw (spr.c): a cell put up directly. in: sr_c (VRAM cell), sr_x, sr_y (screen), sr_a (attributes | palette)
.section .zp.bss,"aw",@nobits
.global sr_c, sr_x, sr_y, sr_a
sr_c: .zero 2
sr_x: .zero 2
sr_y: .zero 2
sr_a: .zero 2
.section .text.spr_rawa,"ax",@progbits
.global spr_rawa
spr_rawa:
  lda sat_n
  cmp #64
  bcc 8f
  rts
8:
  ; x + 32 in [17, 351]
  lda sr_x
  clc
  adc #32
  sta sr_x
  lda sr_x+1
  adc #0
  sta sr_x+1
  lda sr_x
  sec
  sbc #17
  tax
  lda sr_x+1
  sbc #0
  beq 1f
  cmp #1
  bne 9f
  cpx #$4F
  bcs 9f
1:
  ; y + 64 in [49, 303]
  lda sr_y
  clc
  adc #64
  sta sr_y
  lda sr_y+1
  adc #0
  sta sr_y+1
  lda sr_y
  sec
  sbc #49
  tax
  lda sr_y+1
  sbc #0
  bne 9f
  cpx #255
  beq 9f
  lda sat_n
  asl a
  asl a
  clc
  adc sat_base
  tax
  lda sat_base+1
  adc #0
  tay
  lda #0
  sta vdc_ar
  sta $0000
  stx $0002
  sty $0003
  lda #2
  sta vdc_ar
  sta $0000
  lda sr_y
  sta $0002
  lda sr_y+1
  sta $0003
  lda sr_x
  sta $0002
  lda sr_x+1
  sta $0003
  lda sr_c
  asl a
  sta $0002
  lda sr_c+1
  rol a
  sta $0003
  lda sr_a
  sta $0002
  lda sr_a+1
  sta $0003
  inc sat_n
9:
  rts
