; GHOST TRAIN (PC Engine): the flashlight's cone (beam.c cone_setup): three nested levels, each four half-planes
; x < v(y) or x ≥ v(y), v(y) = X + D·y (px from the lamp; conea.s). Here, in bank 12: the planes' X and 15·D from
; their D and the levels' tips (cone_planes), and the
; background's lit tiles row by row (cone_rows, for beam.c: the rim the first level's, the core the second's).
CB = 8
.section .bss,"aw",@nobits
.global cs_px, cs_py, cs_vx, cs_vy, cs_a4, cs_ln, cs_ph, cs_sin, cs_cot
cs_a4: .zero 2           ; cone_plan: the aim (1/4 byte-turns), the length (px), the half-angle step's φ (beam.c CPH),
cs_ln: .zero 2           ;   the sine and cot tables (beam.c)
cs_ph: .zero 2
cs_sin: .zero 2
cs_cot: .zero 2
cs_px: .zero 6           ; each level's tip (s16)
cs_py: .zero 6
cs_vx: .zero 8           ; the first level's corners: X+, the tip, X−, the lamp (s16)
cs_vy: .zero 8
cr_k = scratch + 140     ; cone_rows: the level; the first row's centre from the lamp (s16); the lamp from the base
cr_dy = scratch + 141    ;   column's left (s16); the rows; where the a's and the b's go (scratch's tail: the cells'
cr_lxr = scratch + 143   ;   work ends at + 140, and they are not made in this call)
cr_n = scratch + 145
cr_pa = scratch + 146
cr_pb = scratch + 148

mu_d = __rc2             ; mul24
mu_y = __rc4
mu_p = __rc6
mu_t = __rc9
mu_s = __rc10
mu_a = __rc11
t0 = __rc14
t1 = __rc15
t2 = __rc16
ix = __rc17
pa = __rc18              ; cone_rows: (cr_pa), then (cr_pb)
; (scratch: the HUD's only in hud_step)
rv0 = scratch            ; four planes' V (s24) …
rv1 = scratch + 4
rv2 = scratch + 8
re0 = scratch + 12       ; … and their step (s24)
re1 = scratch + 16
re2 = scratch + 20
q_c = scratch + 24       ; (s16)
q_mn = scratch + 26      ; xmin (s16)
q_mx = scratch + 28      ; xmax
q_lo = scratch + 30      ; lo
q_hi = scratch + 32      ; hi
q_x = scratch + 34       ; x
q_j = scratch + 36       ; the band (j + 8), the last
q_j1 = scratch + 37
q_r = scratch + 38       ; a row
q_m = scratch + 39       ; a plane, its level's first
q_k = scratch + 40
q_up = scratch + 48       ; cone_rows: the four planes' sides
p_L = scratch + 41       ; cone_plan: the level's length, its angles, the plane
p_a = scratch + 43
p_f1 = scratch + 44
p_f2 = scratch + 45
p_th = scratch + 46
psn = __rc14             ; (cone_plan: the tables)
pct = __rc16
pt = __rc18
cp_o = scratch + 151     ; cone_plan: the planes' first (0, or CNP2: the sky's, conea.s)
CNP2 = 12
pl0 = q_mn             ; plane: (not t0..t2: they are psn, pct)
pl1 = q_mn + 1
pl2 = q_mx

.section .rom_bank12,"ax",@progbits
; mu_p (s24) = mu_d (s16) × mu_y (s16, -256 < mu_y < 256); x kept
.global mul24
mul24:
  lda mu_y+1
  eor mu_d+1
  sta mu_s
  lda mu_y
  ldy mu_y+1
  bpl 1f
  eor #$FF
  inc a
1:
  sta mu_t
  lda mu_d+1
  bpl 2f
  sec
  lda #0
  sbc mu_d
  sta mu_a
  lda #0
  sbc mu_d+1
  sta mu_a+1
  bra 3f
2:
  lda mu_d
  sta mu_a
  lda mu_d+1
  sta mu_a+1
3:
  ; |d| × t: 8 steps, the product shifted right (its top byte in A)
  stz mu_p+1
  lda #0
  ldy #8
4:
  lsr mu_t
  bcc 5f
  pha
  clc
  lda mu_p+1
  adc mu_a
  sta mu_p+1
  pla
  adc mu_a+1
5:
  ror a
  ror mu_p+1
  ror mu_p
  dey
  bne 4b
  sta mu_p+2
  lda mu_s
  bpl 6f
  sec
  lda #0
  sbc mu_p
  sta mu_p
  lda #0
  sbc mu_p+1
  sta mu_p+1
  lda #0
  sbc mu_p+2
  sta mu_p+2
6:
  rts

; ---- the cone for cs_a4, cs_ln, cs_ph: each level's tip (cs_px, cs_py) and its planes' D and side (cn_dl, cn_dh,
; cn_up), the first level's corners (cs_vx, cs_vy), then cone_planes
; (L × sin(a)) >> 8 → q_x, a = A (byte-turns)
trig:
  pha                     ; (a quarter's table: fxmath.h sin8's fold)
  and #63
  tay
  pla
  pha
  and #64
  beq 1f
  tya
  eor #$FF
  clc
  adc #65                 ; (64 − q)
  tay
1:
  tya
  asl a
  tay
  lda (psn),y
  sta mu_d
  iny
  lda (psn),y
  sta mu_d+1
  pla
  bpl 1f
  sec
  lda #0
  sbc mu_d
  sta mu_d
  lda #0
  sbc mu_d+1
  sta mu_d+1
1:
  lda p_L
  sta mu_y
  lda p_L+1
  sta mu_y+1
  jsr mul24
  lda mu_p+1
  sta q_x
  lda mu_p+2
  sta q_x+1
  rts
; ((p_th + A) + 2) >> 2 → A (byte-turns); p_th = a4 + A (sign in Y: 0 or $FF)
ang:
  clc
  adc cs_a4
  sta p_th
  tya
  adc cs_a4+1
  sta p_th+1
  lda p_th
  clc
  adc #2
  sta q_x
  lda p_th+1
  adc #0
  lsr a
  ror q_x
  lsr a
  ror q_x
  lda q_x
  rts
; plane q_m: D = cot(p_th) (8.8, capped at ±32), its side: x < v when (m odd) == (the line goes down to the right)
plane:
  ldx q_m
  lda p_th
  sta pl0
  lda p_th+1
  and #1
  sta pl1
  stz pl2
  beq 1f
  lda pl0
  beq 1f
  ; past 90°: cot(180° − a), negated
  sec
  lda #0
  sbc pl0
  sta pl0
  lda #2
  sbc pl1
  sta pl1
  dec pl2
1:
  asl pl0
  rol pl1
  clc
  lda pct
  adc pl0
  sta pt
  lda pct+1
  adc pl1
  sta pt+1
  ldy #1
  lda (pt),y
  cmp #$20
  bcc 2f
  lda #$20
  sta mu_y+1
  stz mu_y
  bra 3f
2:
  sta mu_y+1
  dey
  lda (pt),y
  sta mu_y
3:
  lda pl2
  beq 4f
  sec
  lda #0
  sbc mu_y
  sta mu_y
  lda #0
  sbc mu_y+1
  sta mu_y+1
4:
  lda mu_y
  sta cn_dl,x
  lda mu_y+1
  sta cn_dh,x
  ; down to the right: 0 < th mod 1024 < 512
  ldy #0
  lda p_th+1
  and #2
  bne 5f
  lda p_th+1
  and #1
  ora p_th
  beq 5f
  iny
5:
  tya
  eor q_m
  and #1
  eor #1
  sta cn_up,x
  inc q_m
  rts

.global cone_plan, cone_plan_m
; (cone_plan_m: into the planes' second half, the sky's: conea.s rg_start)
cone_plan_m:
  lda #CNP2
  bra 1f
cone_plan:
  lda #0
1:
  sta cp_o
  lda cs_sin
  sta psn
  lda cs_sin+1
  sta psn+1
  lda cs_cot
  sta pct
  lda cs_cot+1
  sta pct+1
  lda #0
  ldy #0
  jsr ang
  sta p_a
  stz q_k
  lda cp_o
  sta q_m
.Lq_lv:
  ; the level's length: len, len × 1.04, len × 0.68 (cone_plan_m: its planes only, the tips and corners the
  ; background's swapped: conea.s rg_start)
  lda cp_o
  bne 2f
  lda cs_ln
  sta mu_d
  sta p_L
  stz mu_d+1
  stz mu_y+1
  stz p_L+1
  ldx q_k
  beq 2f
  lda #10
  cpx #1
  beq 1f
  lda #174
  stz p_L
1:
  sta mu_y
  jsr mul24
  clc
  lda p_L
  adc mu_p+1
  sta p_L
  lda #0
  adc mu_p+2
  sta p_L+1
2:
  ; φ1, φ2
  lda q_k
  asl a
  tay
  lda cs_ph
  sta pt
  lda cs_ph+1
  sta pt+1
  lda (pt),y
  sta p_f1
  iny
  lda (pt),y
  sta p_f2
  lda cp_o
  beq 1f
  jmp 6f
1:
  ; the tip
  lda q_k
  asl a
  sta q_r
  lda p_a
  clc
  adc #64
  jsr trig
  ldx q_r
  lda q_x
  sta cs_px,x
  lda q_x+1
  sta cs_px+1,x
  lda p_a
  jsr trig
  ldx q_r
  lda q_x
  sta cs_py,x
  lda q_x+1
  sta cs_py+1,x
  lda q_k
  bne 6f
  ; the first level's corners: at ±φ1 on its circle, the tip, the lamp
  ldx #1
3:
  lda cs_px,x
  sta cs_vx+2,x
  lda cs_py,x
  sta cs_vy+2,x
  stz cs_vx+6,x
  stz cs_vy+6,x
  dex
  bpl 3b
  ldx #0
4:
  stx q_r
  lda p_f1
  ldy #0
  cpx #0
  beq 5f
  eor #$FF
  inc a
  dey
5:
  jsr ang
  pha
  clc
  adc #64
  jsr trig
  ldx q_r
  lda q_x
  sta cs_vx,x
  lda q_x+1
  sta cs_vx+1,x
  pla
  jsr trig
  ldx q_r
  lda q_x
  sta cs_vy,x
  lda q_x+1
  sta cs_vy+1,x
  inx
  inx
  inx
  inx
  cpx #8
  bcc 4b
6:
  ; the planes: the sides at a + φ1, a − φ1, the chords at a − φ2, a + φ2
  lda p_f1
  ldy #0
  jsr ang
  jsr plane
  lda p_f1
  eor #$FF
  inc a
  ldy #$FF
  jsr ang
  jsr plane
  lda p_f2
  eor #$FF
  inc a
  ldy #$FF
  jsr ang
  jsr plane
  lda p_f2
  ldy #0
  jsr ang
  jsr plane
  inc q_k
  lda q_k
  cmp #3
  bcs 7f
  jmp .Lq_lv
7:

.global cone_planes
cone_planes:
  ldx cp_o
.Lp_pl:
  stx ix
  ; D (s24: t0 t1 t2)
  lda cn_dl,x
  sta t0
  sta mu_d
  lda cn_dh,x
  sta t1
  sta mu_d+1
  ldy #0
  cmp #$80
  bcc 1f
  dey
1:
  sty t2
  ; X: 0 for the sides; for the chords (through the tip) its x · 256 − its y · D
  stz mu_p
  stz mu_p+1
  stz mu_p+2
  txa
  and #2
  beq 3f
  txa
  sec
  sbc cp_o
  lsr a
  lsr a
  asl a
  tay
  lda cs_py,y
  sta mu_y
  lda cs_py+1,y
  sta mu_y+1
  phy
  jsr mul24
  ply
  sec
  lda #0
  sbc mu_p
  sta mu_p
  lda cs_px,y
  sbc mu_p+1
  sta mu_p+1
  lda cs_px+1,y
  sbc mu_p+2
  sta mu_p+2
3:
  ; + D/2 + 1/2 px (the row's and the pixel's centres)
  lda t2
  cmp #$80
  ror t2
  ror t1
  ror t0
  clc
  lda mu_p
  adc t0
  sta mu_p
  lda mu_p+1
  adc t1
  sta mu_p+1
  lda mu_p+2
  adc t2
  sta mu_p+2
  ldx ix
  clc
  lda mu_p
  adc #$80
  sta cn_xl,x
  lda mu_p+1
  adc #0
  sta cn_xm,x
  lda mu_p+2
  adc #0
  sta cn_xh,x
  inx
  txa
  sec
  sbc cp_o
  cmp #12
  bcs 4f
  jmp .Lp_pl
4:
  rts

.global cone_rows
cone_rows:
  lda cr_pa
  sta pa
  lda cr_pa+1
  sta pa+1
  lda cr_k
  asl a
  asl a
  sta q_k
  ldx #3
1:
  txa
  clc
  adc q_k
  tay
  lda cn_dl,y
  sta mu_d
  sta re0,x
  lda cn_dh,y
  sta mu_d+1
  sta re1,x
  cmp #$80
  lda #0
  bcc 2f
  lda #$FF
2:
  sta re2,x
  lda cn_up,y
  sta q_up,x
  lda cr_dy
  sta mu_y
  lda cr_dy+1
  sta mu_y+1
  phy
  jsr mul24
  ply
  ; W = X + D·dy + (lxr + 3 + 8·CB)·256, then / 8
  clc
  lda cn_xl,y
  adc mu_p
  sta rv0,x
  lda cn_xm,y
  adc mu_p+1
  sta rv1,x
  lda cn_xh,y
  adc mu_p+2
  sta rv2,x
  clc
  lda rv1,x
  adc cr_lxr
  sta rv1,x
  lda rv2,x
  adc cr_lxr+1
  sta rv2,x
  clc
  lda rv1,x
  adc #3 + CB * 8
  sta rv1,x
  bcc 3f
  inc rv2,x
3:
  ldy #3
4:
  lda rv2,x
  cmp #$80
  ror rv2,x
  ror rv1,x
  ror rv0,x
  dey
  bne 4b
  dex
  bmi 5f
  jmp 1b
5:
  stz q_r
.Lw_row:
  lda q_r
  cmp cr_n
  bcc 1f
  rts
1:
  ; lo = $8000, hi = $7FFF
  stz q_lo
  lda #$80
  sta q_lo+1
  lda #$FF
  sta q_hi
  lda #$7F
  sta q_hi+1
  ldx #3
.Lw_pl:
  lda q_up,x
  beq 2f
  ; hi = min(hi, u)
  lda rv1,x
  cmp q_hi
  lda rv2,x
  sbc q_hi+1
  bvc 3f
  eor #$80
3:
  bpl 5f
  lda rv1,x
  sta q_hi
  lda rv2,x
  sta q_hi+1
  bra 5f
2:
  ; lo = max(lo, u)
  lda rv1,x
  cmp q_lo
  lda rv2,x
  sbc q_lo+1
  bvc 4f
  eor #$80
4:
  bmi 5f
  lda rv1,x
  sta q_lo
  lda rv2,x
  sta q_lo+1
5:
  clc
  lda rv0,x
  adc re0,x
  sta rv0,x
  lda rv1,x
  adc re1,x
  sta rv1,x
  lda rv2,x
  adc re2,x
  sta rv2,x
  dex
  bpl .Lw_pl
  ; clamped to [CB, CB + 42]: a < b, else none
  lda q_lo
  ldx q_lo+1
  jsr wclamp
  sta t0
  lda q_hi
  ldx q_hi+1
  jsr wclamp
  sta t1
  cmp t0
  beq 6f
  bcs .Lw_put
6:
  stz t0
  stz t1
.Lw_put:
  lda cr_pb
  sta pa
  lda cr_pb+1
  sta pa+1
  ldy q_r
  lda t1
  sta (pa),y
  lda cr_pa
  sta pa
  lda cr_pa+1
  sta pa+1
  lda t0
  sta (pa),y
  inc q_r
  jmp .Lw_row
; the column a (lo) x (hi) clamped to CB .. CB + 42
wclamp:
  cpx #0
  bmi 3f
  bne 4f
  cmp #CB
  bcc 3f
  cmp #CB + 43
  bcs 4f
  rts
3:
  lda #CB
  rts
4:
  lda #CB + 42
  rts
