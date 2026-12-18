; GHOST TRAIN (PC Engine): spr_put's loop (spr.c), in assembly: for each part of a sprite, its screen place (mirrored
; in the sprite's width with SA_FLIPX), the cell's VRAM slot from the hash table (spr.c find; a miss goes to
; spr.c cell_new), and the sprite table's entry.
;   in: sp_p (the first SprPart: dx, dy, cell lo, cell hi, pal), sp_n, sp_x, sp_y, sp_a, sp_xf (x + w - 16)
.section .zp.bss,"aw",@nobits
.global sp_p, sp_n, sp_x, sp_y, sp_a, sp_xf, sp_k, sp_t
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
.global sat_base
sat_base: .zero 2      ; the VRAM sprite table being filled (spr.c)
.section .text.spr_put,"ax",@progbits
.global spr_put
; void spr_put(u16 id, s16 x, s16 y, u16 a): a sprite of tools/sprites.py (its parts), top-left at (x, y); SA_FLIPX
; mirrors it in its width. The tables (build/spr.h, by the sprite: width, parts, the first part's offset) are in
; bank 25, mapped at 0x8000 for the moment in place of the caller's.
;   A X: id; __rc2 __rc3: x; __rc4 __rc5: y; __rc6 __rc7: a
spr_put:
  tay
  tma #16
  pha
  lda #25
  tam #16
  txa
  bne 1f
  lda spr_tn,y
  sta sp_n
  lda spr_tw,y
  sta sp_ex
  lda spr_tol,y
  sta sp_ey
  lda spr_toh,y
  bra 2f
1:
  lda spr_tn+256,y
  sta sp_n
  lda spr_tw+256,y
  sta sp_ex
  lda spr_tol+256,y
  sta sp_ey
  lda spr_toh+256,y
2:
  ; sp_p = the parts + the offset
  tax
  clc
  lda sp_ey
  adc #<spr_tparts
  sta sp_p
  txa
  adc #>spr_tparts
  sta sp_p+1
  ; sp_xf = x + w + 16, sp_x = x + 32, sp_y = y + 64 (biased: spr_puta)
  clc
  lda __rc2
  adc #16
  tax
  lda __rc3
  adc #0
  tay
  clc
  txa
  adc sp_ex
  sta sp_xf
  tya
  adc #0
  sta sp_xf+1
  clc
  txa
  adc #16
  sta sp_x
  tya
  adc #0
  sta sp_x+1
  clc
  lda __rc4
  adc #64
  sta sp_y
  lda __rc5
  adc #0
  sta sp_y+1
  lda __rc6
  sta sp_a
  lda __rc7
  sta sp_a+1
  jsr spr_puta
  pla
  tam #16
  rts

.section .text.spr_puta,"ax",@progbits
.global spr_puta
; (sp_x, sp_xf come biased by 32 and sp_y by 64, the sprite table's own offsets; the entries go out in one run from
; MAWR = sat_base + sat_n · 4, set again after a cell is brought in)
spr_puta:
  lda sp_n
  bne 0f
  rts
0:
  jsr .Lp_mawr
.Lp_loop:
  lda sat_n
  cmp sat_max
  bcc 1f
  rts
1:
  ldy #0
  bbs3 sp_a+1, .Lp_flip
  lda (sp_p),y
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
  sbc (sp_p),y
  sta sp_ex
  lda sp_xf+1
  sbc #0
  sta sp_ex+1
.Lp_y:
  ; x + 32 in [17, 351)
  bne 2f
  lda sp_ex
  cmp #17
  bcc .Lsk
  bra 3f
2:
  cmp #1
  bne .Lsk
  lda sp_ex
  cmp #$5F
  bcs .Lsk
3:
  iny
  lda (sp_p),y
  clc
  adc sp_y
  sta sp_ey
  lda sp_y+1
  adc #0
  sta sp_ey+1
  ; y + 64 in [49, 303]: high 0 with low >= 49, or high 1 with low < 48
  bne 4f
  lda sp_ey
  cmp #49
  bcc .Lsk
  bra 5f
4:
  cmp #1
  bne .Lsk
  lda sp_ey
  cmp #48
  bcc 5f
.Lsk:
  jmp .Lp_skip
5:
  iny
  lda (sp_p),y
  sta sp_k
  iny
  lda (sp_p),y
  sta sp_k+1
  iny
  lda (sp_p),y
  sta sp_pal
  ; the cell's slot: hof(k) = lo ^ (lo << 5) ^ h ^ (h << 3) ^ (h << 5)
  lda sp_k+1
  asl a
  asl a
  asl a
  sta sp_t
  asl a
  asl a
  eor sp_t
  eor sp_k+1
  eor sp_k
  sta sp_t
  lda sp_k
  asl a
  asl a
  asl a
  asl a
  asl a
  eor sp_t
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
  bne 6f
  lda slot_key+1,y
  cmp sp_k+1
  beq .Lp_hit
6:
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
  adc sc_c0
  sta sp_c
  lda sc_c0+1
  adc #0
  sta sp_c+1
  bra .Lp_put
7:
  sbc sc_nt
  clc
  adc sc_r0
  sta sp_c
  stz sp_c+1
  bra .Lp_put
.Lp_miss:
  lda sp_k
  ldx sp_k+1
  jsr cell_new
  sta sp_c
  stx sp_c+1
  and sp_c+1
  cmp #$FF
  beq .Lp_skip     ; (no room: cell_new gave up before it touched VRAM)
  jsr .Lp_mawr
.Lp_put:
  ; the entry (VWR selected, MAWR at it)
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
  lda sp_p
  clc
  adc #5
  sta sp_p
  bcc 8f
  inc sp_p+1
8:
  dec sp_n
  beq 9f
  jmp .Lp_loop
9:
  rts

; MAWR = sat_base + sat_n · 4, then VWR selected
.Lp_mawr:
  lda sat_n
  asl a
  asl a
  clc
  adc sat_base
  tax
  lda sat_base+1
  adc #0
  tay
  stz vdc_ar
  st0 #0
  stx $0002
  sty $0003
  lda #2
  sta vdc_ar
  st0 #2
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
  cmp sat_max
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

; ---- the wheels' sparks (view2.c wheel_sparks), in its bank 13: ten 1-2 px dots from a phase of the table, each the
; reserved cell of its age (wsk_c0 + kind) — one run of sprite-table entries from MAWR = sat_base + sat_n · 4.
;   in: sp_p (the phase's 10 × (dx, dy) s8; dx -128: none), sp_x / sp_y (the cart's x + 32, y + 64), sp_a (attributes |
;       palette), sp_k (the first spark cell), sp_t (the first particle's age)
.section .rom_bank13,"ax",@progbits
.global wsk_puta
WSK_AGE: .byte 0, 0, 1, 2, 2, 3, 3, 3, 4, 4      ; (age → its cell: 2 px white, 2 px light, light, mid, dim)
wsk_puta:
  jsr .Lp_mawr
  ldy #0
  stz sp_n                  ; (the particle: i = n mod 5)
  lda sp_t
  sta sp_pal
.Lw_loop:
  lda sat_n
  cmp sat_max
  bcc 1f
  rts
1:
  lda (sp_p),y
  cmp #$80
  bne .Lw_x
  jmp .Lw_next
.Lw_x:
  sta sp_c                  ; (dx)
  clc
  adc sp_x
  sta sp_ex
  lda sp_c
  and #$80
  beq 2f
  lda #$FF
2:
  adc sp_x+1
  sta sp_ex+1
  bne 3f
  lda sp_ex
  cmp #17
  bcc .Lw_next
  bra 4f
3:
  cmp #1
  bne .Lw_next
  lda sp_ex
  cmp #$5F
  bcs .Lw_next
4:
  iny
  lda (sp_p),y
  dey
  sta sp_c
  clc
  adc sp_y
  sta sp_ey
  lda sp_c
  and #$80
  beq 5f
  lda #$FF
5:
  adc sp_y+1
  sta sp_ey+1
  bne 6f
  lda sp_ey
  cmp #49
  bcc .Lw_next
  bra 7f
6:
  cmp #1
  bne .Lw_next
  lda sp_ey
  cmp #48
  bcs .Lw_next
7:
  ; its cell: sp_k + WSK_AGE[age]
  ldx sp_pal                ; (the age)
  lda WSK_AGE,x
  clc
  adc sp_k
  sta sp_c
  lda sp_k+1
  adc #0
  sta sp_c+1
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
  sta $0002
  lda sp_a+1
  sta $0003
  inc sat_n
.Lw_next:
  iny
  iny
  ; the next particle's age: + 2 (mod 10), back to the first's at the second wheel
  inc sp_n
  lda sp_n
  cmp #10
  bcs 9f
  cmp #5
  bne 8f
  lda sp_t
  sta sp_pal
  jmp .Lw_loop
8:
  lda sp_pal
  clc
  adc #2
  cmp #10
  bcc 0f
  sbc #10
0:
  sta sp_pal
  jmp .Lw_loop
9:
  rts

; ---- the moon's entries (moon.c moon_frame), in its bank 15: moon_n entries of 4 words from the byte arrays m_*, the y
; less the camera's (mp_cy), at MAWR (set by the caller, VWR selected)
.section .zp.bss,"aw",@nobits
.global mp_cy
mp_cy: .zero 2
.section .rom_bank15,"ax",@progbits
.global moon_puta
moon_puta:
  ldx #0
1:
  lda m_yl,x
  sec
  sbc mp_cy
  sta $0002
  lda m_yh,x
  sbc mp_cy+1
  sta $0003
  lda m_xl,x
  sta $0002
  lda m_xh,x
  sta $0003
  lda m_pl,x
  sta $0002
  lda m_ph,x
  sta $0003
  lda m_al,x
  sta $0002
  lda m_ah,x
  sta $0003
  inx
  cpx moon_n
  bcc 1b
  rts

; ---- a boss's confetti (bossv.c confetti), in its bank 19: a row of tools/boss.py conf.bin, 40 × (dx s8, dy s16,
; colour n), dy's high byte $80: gone. Each bit in the play area: an entry of cell scratch[128 + 2n] ($FFFF: none).
;   in: sp_p (the row), sp_x / sp_y (where he fell, + 32 / + 64), sp_xf / sp_k (the play area's rows, + 64: from, to),
;       sp_a (attributes | palette)
.section .rom_bank19,"ax",@progbits
.global conf_puta
conf_puta:
  jsr .Lp_mawr
  ldy #0
.Lc_loop:
  lda sat_n
  cmp sat_max
  bcc 1f
  rts
1:
  iny
  iny
  lda (sp_p),y              ; (dy's high byte)
  cmp #$80
  bne .Lcn1
  jmp .Lc_skip2
.Lcn1:
  dey
  lda (sp_p),y
  clc
  adc sp_y
  sta sp_ey
  iny
  lda (sp_p),y
  adc sp_y+1
  sta sp_ey+1
  ; (in the play area's rows: sp_xf <= y < sp_k)
  lda sp_ey
  cmp sp_xf
  lda sp_ey+1
  sbc sp_xf+1
  bcs .Lcn2
  jmp .Lc_skip2
.Lcn2:
  lda sp_ey
  cmp sp_k
  lda sp_ey+1
  sbc sp_k+1
  bcc .Lcn3
  jmp .Lc_skip2
.Lcn3:
  dey
  dey
  lda (sp_p),y              ; (dx)
  sta sp_c
  clc
  adc sp_x
  sta sp_ex
  lda sp_c
  and #$80
  beq 2f
  lda #$FF
2:
  adc sp_x+1
  sta sp_ex+1
  ; (x + 32 in [32, 352))
  bne 3f
  lda sp_ex
  cmp #32
  bcs .Lcn4
  jmp .Lc_skip0
.Lcn4:
  bra 4f
3:
  cmp #1
  beq .Lcn5
  jmp .Lc_skip0
.Lcn5:
  lda sp_ex
  cmp #$60
  bcc .Lcn6
  jmp .Lc_skip0
.Lcn6:
4:
  iny
  iny
  iny
  lda (sp_p),y              ; (its colour's cell)
  asl a
  tax
  lda scratch+129,x
  cmp #$FF
  bne .Lcn7
  jmp .Lc_skip3
.Lcn7:
  sta sp_c+1
  lda scratch+128,x
  sta sp_c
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
  sta $0002
  lda sp_a+1
  sta $0003
  inc sat_n
  bra .Lc_skip3
.Lc_skip0:
  iny
.Lc_skip1:
  iny
.Lc_skip2:
  iny
.Lc_skip3:
  iny
  cpy #160
  bcs 9f
  jmp .Lc_loop
9:
  rts

; ---- a boss's pose (bossv.c boss_draw), in its bank 19, into his own entries at the end of the table (MAWR and VWR set
; by the caller): its parts (tools/boss.py: slot, palette, block) as 32×32 sprites, each at its slot's place (dx, dy)
; from the anchor, its slot's cells (sp_k + 4 · slot); every part an entry (an empty one off the screen).
;   in: sp_p (the first part), sp_n (parts), sp_xf (the boss's first slot), sp_x / sp_y (the anchor + 32 / + 64),
;       sp_k (his first cell), sp_a (attributes | his first palette)
.section .rom_bank19,"ax",@progbits
.global boss_putr
boss_putr:
  lda sp_n
  bne .Lr_loop
  rts
.Lr_loop:
  lda (sp_p)                ; (the slot)
  asl a
  tay
  lda (sp_xf),y             ; (dx)
  sta sp_c
  clc
  adc sp_x
  sta sp_ex
  lda sp_c
  and #$80
  beq 2f
  lda #$FF
2:
  adc sp_x+1
  sta sp_ex+1
  iny
  lda (sp_xf),y             ; (dy)
  sta sp_c
  clc
  adc sp_y
  sta sp_ey
  lda sp_c
  and #$80
  beq 3f
  lda #$FF
3:
  adc sp_y+1
  sta sp_ey+1
  ; (a block with its top half empty: a 32×16 entry 16 lower, its cells' bottom two)
  ldy #1
  lda (sp_p),y              ; (its palette | $20: its bottom half empty, | $40: its top)
  sta sp_t
  and #$40
  beq 1f
  lda sp_ey
  clc
  adc #16
  sta sp_ey
  bcc 1f
  inc sp_ey+1
1:
  ; (on the screen, as spr_rawa: x + 32 in [17, 351], y + 64 in [49, 303])
  lda sp_ex
  sec
  sbc #17
  tax
  lda sp_ex+1
  sbc #0
  beq 4f
  cmp #1
  bne .Lr_next
  cpx #$4F
  bcs .Lr_next
4:
  lda sp_ey
  sec
  sbc #49
  tax
  lda sp_ey+1
  sbc #0
  bne .Lr_next
  cpx #255
  beq .Lr_next
  ; its cells: sp_k + 4 · slot
  lda sp_t
  and #$40
  lsr a
  lsr a
  lsr a
  lsr a
  lsr a                     ; (2 for the bottom half)
  sta sp_c
  lda (sp_p)
  asl a
  asl a
  clc
  adc sp_c
  clc
  adc sp_k
  sta sp_c
  lda sp_k+1
  adc #0
  sta sp_c+1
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
  lda sp_t                  ; (its palette)
  and #$0F
  clc
  adc sp_a
  sta $0002
  lda sp_t
  and #$60
  beq 6f
  lda sp_a+1
  and #$EF                  ; (half a block: 16 high)
  bra 7f
6:
  lda sp_a+1
7:
  sta $0003
  bra .Lr_adv
.Lr_next:
  stz $0002                 ; (off the screen: an empty entry, the region's place kept)
  stz $0003
  stz $0002
  stz $0003
  stz $0002
  stz $0003
  stz $0002
  stz $0003
.Lr_adv:
  lda sp_p
  clc
  adc #4
  sta sp_p
  bcc 5f
  inc sp_p+1
5:
  dec sp_n
  beq 9f
  jmp .Lr_loop
9:
  rts

; ---- a run of one-cell sprites from a table (stormv.c: THUNDERHEAD's rain, his bolts' sparks, the dots down to a
; strike), in its bank 24 — one run of sprite-table entries from MAWR = sat_base + sat_n · 4.
;   in: sp_p (sp_n × (dx, dy) s8), sp_x / sp_y (the base, x + 32, y + 64), sp_k (the VRAM cell), sp_a (attributes |
;       palette); each on the screen as spr_rawa keeps them (x + 32 in [17, 351], y + 64 in [49, 303])
.section .rom_bank24,"ax",@progbits
.global dots_puta
dots_puta:
  lda sp_n
  bne 0f
  rts
0:
  jsr .Lp_mawr
  lda sp_k
  asl a
  sta sp_c
  lda sp_k+1
  rol a
  sta sp_c+1
  ldy #0
.Ld_loop:
  lda sat_n
  cmp sat_max
  bcc 1f
  rts
1:
  lda (sp_p),y
  sta sp_pal
  clc
  adc sp_x
  sta sp_ex
  lda sp_pal
  and #$80
  beq 2f
  lda #$FF
2:
  adc sp_x+1
  sta sp_ex+1
  bne 3f
  lda sp_ex
  cmp #17
  bcc .Ld_next
  bra 4f
3:
  cmp #1
  bne .Ld_next
  lda sp_ex
  cmp #$5F
  bcs .Ld_next
4:
  iny
  lda (sp_p),y
  dey
  sta sp_pal
  clc
  adc sp_y
  sta sp_ey
  lda sp_pal
  and #$80
  beq 5f
  lda #$FF
5:
  adc sp_y+1
  sta sp_ey+1
  bne 6f
  lda sp_ey
  cmp #49
  bcc .Ld_next
  bra 7f
6:
  cmp #1
  bne .Ld_next
  lda sp_ey
  cmp #48
  bcs .Ld_next
7:
  lda sp_ey
  sta $0002
  lda sp_ey+1
  sta $0003
  lda sp_ex
  sta $0002
  lda sp_ex+1
  sta $0003
  lda sp_c
  sta $0002
  lda sp_c+1
  sta $0003
  lda sp_a
  sta $0002
  lda sp_a+1
  sta $0003
  inc sat_n
.Ld_next:
  iny
  iny
  dec sp_n
  beq 8f
  jmp .Ld_loop
8:
  rts

; a ROM sprite cell packed by tools/sprites.py (unz) at (__rc2) to the VDC (its write address set): items of one byte,
; then their words: 0x01-0x40 n words as they are (a block transfer: the instruction built in __rc4 .. __rc11, its
; source the pointer read through), 0x81-0xC0 n words 0 (into a chain of st1/st2), 0 the end. In bank 9 (the fixed
; bank is full): spr.c cell_new maps it at 0x8000 itself, the cells at 0x6000
.section .rom_bank9,"ax",@progbits
.global spr_unz
spr_unz:
  lda #$E3                       ; tia src, $0002, len; rts
  sta __rc4
  lda __rc2
  sta __rc5
  lda __rc3
  sta __rc6
  lda #2
  sta __rc7
  stz __rc8
  stz __rc10
  lda #$60
  sta __rc11
1: lda (__rc5)
  beq 9f
  bmi 5f
  asl a                          ; ---- as they are ----
  sta __rc9
  inc __rc5
  bne 2f
  inc __rc6
2: jsr __rc4
  lda __rc5
  clc
  adc __rc9
  sta __rc5
  bcc 1b
  inc __rc6
  bra 1b
5: asl a                         ; ---- zeros: 2n, n 1-64 ----
  tax
  inc __rc5
  bne 6f
  inc __rc6
6: jmp (spr_ztab - 2,x)
9: rts
spr_zch:
.rept 64
  st1 #0
  st2 #0
.endr
spr_zend:
  jmp 1b
spr_ztab:
.irp n, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64
  .word spr_zend - 4 * \n
.endr

; spr.c take(): the slot to take: round the clock from hand, one not used this frame or the last (empty, or its age
; frame8 − 2 .. frame8 − 254); none: one kept for the next frame (its age frame8 + 1: the light's cones, conesw.s);
; none at all: 255, and none this frame either (sp_full = frame8 + 1)
.section .text.tk_scan,"ax",@progbits
.global tk_scan
tk_scan:
  lda frame8
  inc a
  cmp sp_full
  beq 8f
  lda #253
  sta __rc2
  lda frame8
  dec a
  dec a
  sta __rc4               ; (frame8 − 2: a slot's age a free if frame8 − 2 − a < __rc2)
  lda nslot
  sta __rc5
1:
  ldy __rc5
  ldx hand
2:
  inx
  cpx __rc5
  bcc 3f
  ldx #0
3:
  lda __rc4
  sec
  sbc slot_age,x
  cmp __rc2
  bcc 7f
  lda slot_age,x          ; (age 0: maybe empty (frame8 0, 1 or 255): its key)
  bne 4f
  phx
  txa
  asl a
  tax
  lda slot_key,x
  and slot_key+1,x
  plx
  inc a
  beq 7f
4:
  dey
  bne 2b
  lda __rc2
  cmp #253
  bne 8f
  inc __rc2
  bra 1b
7:
  txa
  rts
8:
  lda frame8
  inc a
  sta sp_full
  lda #$FF
  rts
