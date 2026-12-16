; GHOST TRAIN (PC Engine): the flashlight's cone, row by row (beam.c's inner loop). For one cone (its edges as lines
; x = e (px · 4) at the row's centre, stepped by s a row; its radius R), the run of BAT columns it lights on each of
; br_n rows of 8 px:
;   ov = 1: the tiles it touches (the rim: the row's whole height counts, ±x half-steps of each edge, ±4 px of x)
;   ov = 0: the tiles whose centres are in it (the core)
; Columns are counted from the base column (beam.c n_base) + CB; [a, b) is clamped to [CB, CB + 42], (0, 0) = none.
;   in (bc_*): e1 e2 s1 s2 x1 x2 (s16), f (bit 0: φ1 > 0, 1: φ1 < 0, 2: φ2 > 0, 3: φ2 < 0), r (u8), r2 (u16), ov,
;              br_dy (s16, the first row's centre from the lamp), br_lxr (s16, the lamp from the base column's left),
;              br_n, br_pa / br_pb (where the a's and b's go)
CB = 8
.section .bss,"aw",@nobits
.global bc_e1, bc_e2, bc_s1, bc_s2, bc_x1, bc_x2, bc_f, bc_r, bc_r2, bc_ov, br_dy, br_lxr, br_n, br_pa, br_pb
bc_e1: .zero 2
bc_e2: .zero 2
bc_s1: .zero 2
bc_s2: .zero 2
bc_x1: .zero 2
bc_x2: .zero 2
bc_f: .zero 1
bc_r: .zero 1
bc_r2: .zero 2
bc_ov: .zero 1
br_dy: .zero 2
br_lxr: .zero 2
br_n: .zero 1
br_pa: .zero 2
br_pb: .zero 2
lo: .zero 2
hi: .zero 2
hinf: .zero 1         ; 1: no edge bounds hi (the circle does)
ady: .zero 1
ri: .zero 1
.section .rom_bank12,"ax",@progbits
.global beam_rows
beam_rows:
  lda br_pa
  sta __rc4
  lda br_pa+1
  sta __rc5
  lda br_pb
  sta __rc6
  lda br_pb+1
  sta __rc7
  stz ri
.Lrow:
  lda ri
  cmp br_n
  bne 1f
  rts
1:
  ; |dy| (rows past ±255: nothing)
  lda br_dy+1
  bmi 2f
  bne .Lnone_j
  lda br_dy
  bra 3f
2:
  cmp #$FF
  bne .Lnone_j
  lda br_dy
  eor #$FF
  inc a
  beq .Lnone_j              ; (dy = -256)
3:
  sta ady
  ; the case: the apex row (rim, |dy| ≤ 4), below (dy > 0), above (dy < 0), on the lamp's row (core, dy = 0)
  lda bc_ov
  beq 4f
  lda ady
  cmp #5
  bcs 4f
  jmp .Lapex
4:
  lda br_dy+1
  bmi .Labove
  ora br_dy
  bne .Lbelow
  ; dy = 0 (the core): only when φ1 ≤ 0 ≤ φ2
  lda bc_f
  and #$09                  ; φ1 > 0 or φ2 < 0
  bne .Lnone_j
  stz lo
  stz lo+1
  lda #1
  sta hinf
  jmp .Lcircle
.Lnone_j:
  jmp .Lnone
.Lbelow:
  ; dy > 0: φ2 > 0 needed; lo = e2 (- x2); hi = e1 (+ x1) when φ1 > 0
  lda bc_f
  and #$04
  beq .Lnone_j
  lda bc_e2
  sta lo
  lda bc_e2+1
  sta lo+1
  lda bc_ov
  beq 5f
  sec
  lda lo
  sbc bc_x2
  sta lo
  lda lo+1
  sbc bc_x2+1
  sta lo+1
5:
  stz hinf
  lda bc_f
  and #$01
  bne 6f
  inc hinf
  jmp .Lcircle
6:
  lda bc_e1
  sta hi
  lda bc_e1+1
  sta hi+1
  lda bc_ov
  beq 7f
  clc
  lda hi
  adc bc_x1
  sta hi
  lda hi+1
  adc bc_x1+1
  sta hi+1
7:
  jmp .Lcircle
.Labove:
  ; dy < 0: φ1 < 0 needed; lo = e1 (- x1); hi = e2 (+ x2) when φ2 < 0
  lda bc_f
  and #$02
  beq .Lnone_j
  lda bc_e1
  sta lo
  lda bc_e1+1
  sta lo+1
  lda bc_ov
  beq 5f
  sec
  lda lo
  sbc bc_x1
  sta lo
  lda lo+1
  sbc bc_x1+1
  sta lo+1
5:
  stz hinf
  lda bc_f
  and #$08
  bne 6f
  inc hinf
  jmp .Lcircle
6:
  lda bc_e2
  sta hi
  lda bc_e2+1
  sta hi+1
  lda bc_ov
  beq 7f
  clc
  lda hi
  adc bc_x2
  sta hi
  lda hi+1
  adc bc_x2+1
  sta hi+1
7:
  jmp .Lcircle
.Lapex:
  ; the lamp's own row (the rim): from the lamp; the far end where the cone leaves the row (± half a row)
  stz lo
  stz lo+1
  stz ady                   ; (the circle: the row's nearest line is the lamp's)
  stz hinf
  lda bc_f
  and #$01                  ; φ1 > 0: the cone is all below: its upper edge leaves the row at x1
  beq 1f
  lda bc_x1
  sta hi
  lda bc_x1+1
  sta hi+1
  jmp .Lcircle
1:
  lda bc_f
  and #$08                  ; φ2 < 0: all above: its lower edge
  beq 2f
  lda bc_x2
  sta hi
  lda bc_x2+1
  sta hi+1
  jmp .Lcircle
2:
  inc hinf
.Lcircle:
  ; the far end: √(R² - dy²), dy the row's nearest line (the rim) or its centre
  lda bc_ov
  beq 1f
  lda ady
  sec
  sbc #4
  bcs 2f
  lda #0
2:
  sta ady
1:
  lda ady
  cmp bc_r
  bcc 3f
  jmp .Lnone
3:
  tax
  lda bc_r2
  sec
  sbc SQ_LO,x
  tay
  lda bc_r2+1
  sbc SQ_HI,x
  ; (R² - dy²) >> 7: hi byte · 2 + bit 7 of the low byte
  sta lo_tmp
  tya
  asl a
  lda lo_tmp
  rol a
  tax
  lda SQRT_T,x              ; xc (px)
  ; lo, hi: px · 4 → px
  sta lo_tmp
  lda lo+1
  cmp #$80
  ror lo+1
  ror lo
  lda lo+1
  cmp #$80
  ror lo+1
  ror lo
  lda hinf
  bne 4f
  lda hi+1
  cmp #$80
  ror hi+1
  ror hi
  lda hi+1
  cmp #$80
  ror hi+1
  ror hi
  ; hi = min(hi, xc)
  lda hi+1
  bmi 5f                    ; (hi < 0 < xc)
  bne 4f                    ; (hi ≥ 256 > xc)
  lda hi
  cmp lo_tmp
  bcc 5f
4:
  lda lo_tmp
  sta hi
  stz hi+1
5:
  ; the core: x ≥ 1
  lda bc_ov
  bne 6f
  lda lo+1
  bmi 7f
  ora lo
  bne 6f
7:
  lda #1
  sta lo
  stz lo+1
6:
  ; lo > hi: nothing
  sec
  lda hi
  sbc lo
  lda hi+1
  sbc lo+1
  bvc 1f
  eor #$80
1:
  bpl 2f
  jmp .Lnone
2:
  ; the columns: lo, hi += lxr (+ 3, - 4 for the centres)
  clc
  lda lo
  adc br_lxr
  sta lo
  lda lo+1
  adc br_lxr+1
  sta lo+1
  clc
  lda hi
  adc br_lxr
  sta hi
  lda hi+1
  adc br_lxr+1
  sta hi+1
  lda bc_ov
  bne 3f
  clc
  lda lo
  adc #3
  sta lo
  lda lo+1
  adc #0
  sta lo+1
  sec
  lda hi
  sbc #4
  sta hi
  lda hi+1
  sbc #0
  sta hi+1
3:
  ; a = (lo >> 3) + CB, b = (hi >> 3) + 1 + CB, both clamped to [CB, CB + 42]
  ldx #2
.Lshift:
  lda lo+1
  cmp #$80
  ror lo+1
  ror lo
  lda hi+1
  cmp #$80
  ror hi+1
  ror hi
  dex
  bpl .Lshift
  ; a
  lda lo+1
  bmi 4f
  bne 5f
  lda lo
  cmp #43
  bcs 5f
  adc #CB
  bra 6f
4:
  lda #CB
  bra 6f
5:
  lda #CB + 42
6:
  sta lo
  ; b
  lda hi+1
  bmi 4f
  bne 5f
  lda hi
  cmp #42
  bcs 5f
  adc #CB + 1
  bra 6f
4:
  lda #CB
  bra 6f
5:
  lda #CB + 42
6:
  cmp lo
  beq .Lnone
  bcc .Lnone
  ldy ri
  sta (__rc6),y
  lda lo
  sta (__rc4),y
  bra .Lnext
.Lnone:
  ldy ri
  lda #0
  sta (__rc4),y
  sta (__rc6),y
.Lnext:
  ; the edges and dy a row down
  clc
  lda bc_e1
  adc bc_s1
  sta bc_e1
  lda bc_e1+1
  adc bc_s1+1
  sta bc_e1+1
  clc
  lda bc_e2
  adc bc_s2
  sta bc_e2
  lda bc_e2+1
  adc bc_s2+1
  sta bc_e2+1
  clc
  lda br_dy
  adc #8
  sta br_dy
  lda br_dy+1
  adc #0
  sta br_dy+1
  inc ri
  jmp .Lrow

.section .bss,"aw",@nobits
lo_tmp: .zero 1
.section .rom_bank12.rodata,"a",@progbits
.include "build/beamt.inc"
