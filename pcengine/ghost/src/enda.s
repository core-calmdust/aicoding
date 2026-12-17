; GHOST TRAIN (PC Engine): THE END's fireworks (end.c, bank 8). The port's own art (こあ 2026-12-17: not the
; browser's dots one for one, nothing breaks or slows): a spark is a whole tile made at the load (endd.s fw_init: a
; 2 × 2 or 1 dot at an even place in the cell, in one of the 7 colours; the core's discs) put in an empty sky cell's
; BAT word at the blank (endd.s fw_bat). Per burst (game.js drawTheEnd's places, colours, phases): k in 64 steps (k6:
; + TE_KS6 a frame), the radius in half dots and the drops from TFWT, the rings' offsets from TOFF (cos 18 j° × the
; radius) for the 20 angles: ring 0 (2 × 2; '9' on even angles once k ≥ 0.5), the 0.78 ring (1; 'D' while k < 0.4),
; the 0.5 ring (1, 'D'; while k < 0.5), the core's disc first; later bursts first (they are drawn over); a cell keeps
; the first spark it gets. The rockets (ph < 12): their tables for endc.s. claude/pce-ghost-spec.md §6.13.
.include "build/end.inc"
.include "src/endk.inc"
; (its work bytes: in RAM the game makes again)
f_i = bm_vce + 40            ; the burst
f_q = bm_vce + 41            ; its phase past the rocket
f_x = bm_vce + 42            ; its place (2), y
f_y = bm_vce + 44
f_c = bm_vce + 45            ; its colour (0-4)
f_k = bm_vce + 46            ; k6
f_rh = bm_vce + 47           ; the radius (half dots)
f_f = bm_vce + 49            ; a ring's drop
f_t = bm_vce + 50            ; a ring's tile base (colour × 32 + shape base)
f_fl = bm_vce + 51           ; 1: k < 0.5, 2: k < 0.4
e_t = bm_vce + 55            ; its tile (+ its place in the cell unless the core)
e_v = bm_vce + 57
g_c0 = bm_vce + 112          ; ring: this angle's columns (x + dx, x − dx; 255 off), places in the cell
g_c1 = bm_vce + 113
g_s0 = bm_vce + 114
g_s1 = bm_vce + 115
g_r0 = bm_vce + 116          ; … its rows (y + dy, y − dy), places
g_r1 = bm_vce + 117
g_u0 = bm_vce + 118
g_u1 = bm_vce + 119
g_te = bm_vce + 120          ; the tiles of even and odd angles
g_to = bm_vce + 121
g_j = bm_vce + 122           ; the angle in the quarter (0-5)
g_st = bm_vce + 123          ; its step (1, or 2 on a small ring)
g_so = bm_vce + 124          ; 18 when T_SET (sp2: the set's lists)
g_yc = bm_vce + 125          ; the ring's centre y (with its drop)
g_t = bm_vce + 126           ; this angle's tile
e_r = bm_vce + 127           ; sp2's row
MP = mos8(__rc2)       ; a row of FW_MAP
OP = mos8(__rc4)       ; TOFF at the ring's radius
RL = mos8(__rc6)       ; a row's list
BP = mos8(__rc8)       ; the burst's table (endc.s)

.macro em c, s, r, u
  ldx \r
  bmi .Le\@
  ldy \c
  bmi .Le\@
  lda g_t
  clc
  adc \s
  adc \u
  jsr sp2
.Le\@:
.endm
.section .rom_bank8,"ax",@progbits
TPER: te_per
TFWPH: te_fwph
TKS6: te_ks6
TCORE: te_core
TFWT: te_fwt
TOFF: te_off
TR78: te_r78
BTW: .word T_BT0, T_BT1, T_BT2, T_BT3, T_BT4
MRW:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_MAP + 40 * \r
.endr
RWA:
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_ROW0 + TE_RMAX * \r
.endr
.irp r, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17
  .word FW_ROW1 + TE_RMAX * \r
.endr

.global fw_frame
fw_frame:
  ; (sp2's lists: this set's counts and lists at + 18 when T_SET)
  lda T_SET
  beq 1f
  lda #18
1:
  sta g_so
  ; (2 frames a set: on even frames the bursts 4-2, on odd ones 1-0; the blank after an odd one shows it)
  lda T_T
  lsr a
  bcc 0f
  lda #2
  sta f_i
  jmp 9f
0:
  ; the shown set's sparks off the map (back to empty unless the stream gave the cell something: 254)
  ldx #17
1:
  phx
  txa
  asl a
  tax
  lda T_SET
  bne 2f
  lda RWA+36,x
  sta RL
  lda RWA+37,x
  sta RL+1
  plx
  phx
  lda FW_RN1,x
  bra 3f
2:
  lda RWA,x
  sta RL
  lda RWA+1,x
  sta RL+1
  plx
  phx
  lda FW_RN0,x
3:
  sta e_v
  txa
  asl a
  tax
  lda MRW,x
  sta MP
  lda MRW+1,x
  sta MP+1
  ldx e_v
  beq 5f
4:
  dex
  txa
  tay
  lda (RL),y
  tay
  lda (MP),y
  cmp #254
  bcs 6f
  lda #255
  sta (MP),y
6:
  txa
  bne 4b
5:
  ; this set's lists empty
  plx
  lda T_SET
  bne 7f
  stz FW_RN0,x
  bra 8f
7:
  stz FW_RN1,x
8:
  dex
  bpl 1b
  ; the bursts, the last first
  lda #4
  sta f_i
9:
  jsr burst
  dec f_i
  bmi 0f
  lda T_T
  lsr a
  bcs 9b
  lda f_i
  cmp #3
  bcs 9b
0:
  ; the next frame's phases
  ldx #0
1:
  inc T_PH,x
  lda T_PH,x
  cmp TPER,x
  bne 4f
  stz T_PH,x
  txa
  asl a
  tay
  lda T_XM,y
  clc
  adc #113
  sta T_XM,y
  lda T_XM+1,y
  adc #0
  sta T_XM+1,y
  beq 3f
  lda T_XM,y
  cmp #16
  bcc 3f
  sbc #16
  sta T_XM,y
  lda #0
  sta T_XM+1,y
3:
  lda T_YM,x
  clc
  adc #41
  cmp #80
  bcc 3f
  sbc #80
3:
  sta T_YM,x
  lda T_COL,x
  inc a
  cmp #5
  bcc 3f
  lda #0
3:
  sta T_COL,x
4:
  ; k6 · 256: 0 to phase 12, then + KS6 a frame
  txa
  asl a
  asl a
  tay
  lda T_PH,x
  cmp #13
  bcs 5f
  lda #0
  sta T_KACC,y
  sta T_KACC+1,y
  bra 6f
5:
  phx
  txa
  asl a
  tax
  lda T_KACC,y
  clc
  adc TKS6,x
  sta T_KACC,y
  lda T_KACC+1,y
  adc TKS6+1,x
  sta T_KACC+1,y
  plx
6:
  inx
  cpx #5
  beq 7f
  jmp 1b
7:
  rts

; burst f_i
burst:
  ldx f_i
  txa
  asl a
  tay
  lda BTW,y
  sta BP
  lda BTW+1,y
  sta BP+1
  lda T_XM,y
  clc
  adc #24
  sta f_x
  lda T_XM+1,y
  adc #0
  sta f_x+1
  ldy #BT_X+1
  sta (BP),y
  dey
  lda f_x
  sta (BP),y
  lda T_YM,x
  clc
  adc #22
  sta f_y
  lda T_COL,x
  sta f_c
  lda T_PH,x
  cmp #12
  bcs 1f
  ; the rocket: at y + (12 − ph) · 4
  eor #$FF
  sec
  adc #12
  asl a
  asl a
  clc
  adc f_y
  ldy #BT_Y
  sta (BP),y
  lda #2
  sta (BP)
  rts
1:
  sbc #12
  sta f_q
  lda #0
  sta (BP)
  ; k > 0.85: shown every other set (game.js: every other frame)
  txa
  sta e_v
  asl a
  adc e_v
  tax                   ; (FWPH: 3 i)
  lda f_q
  cmp TFWPH+2,x
  bcc 2f
  lda T_T
  and #2
  beq 2f
  rts
2:
  stz f_fl
  lda f_q
  cmp TFWPH,x
  bcs 3f
  lda #1
  tsb f_fl
3:
  lda f_q
  cmp TFWPH+1,x
  bcs 3f
  lda #2
  tsb f_fl
3:
  ; k6, the radius
  lda f_i
  asl a
  asl a
  tax
  lda T_KACC+1,x
  cmp #64
  bcc 4f
  lda #63
4:
  sta f_k
  tax
  lda TFWT,x
  sta f_rh
  ; the core's disc (its radius per phase)
  ldx f_i
  lda TCORE,x
  tax
  lda TCORE+5,x
  inx
  cmp f_q
  beq 5f
  bcc 5f
  txa
  clc
  adc f_q
  tax
  lda TCORE+5,x
  beq 5f
  clc
  adc #(7 * 32 - 1)
  sta e_t
  ldx f_x
  lda f_x+1
  jsr colof
  pha
  lda f_y
  jsr rowof
  ply
  lda e_t
  jsr sp2
5:
  ; ring 0: 2 × 2, its colour ('9' on even angles once k ≥ 0.5), the drop k² · 10
  ldx f_k
  lda TFWT+64,x
  sta f_f
  lda f_rh
  jsr ring_at
  lda f_c
  asl a
  asl a
  asl a
  asl a
  asl a
  sta f_t
  sta g_to
  lda f_fl
  lsr a
  lda f_t
  bcs 7f
  lda #(5 * 32)
7:
  sta g_te
  jsr ring
  ; the 0.78 ring: 1 dot ('D' while k < 0.4), the drop k² · 8
  ldx f_k
  lda TFWT+128,x
  sta f_f
  ldx f_rh
  lda TR78,x
  jsr ring_at
  lda f_fl
  and #2
  beq 8f
  lda #(6 * 32 + 16)
  bra 9f
8:
  lda f_t
  ora #16
9:
  jsr ring1t
  ; the 0.5 ring (k < 0.5): 1 dot 'D', the drop k · 4
  lda f_fl
  lsr a
  bcc 1f
  ldx f_k
  lda TFWT+192,x
  sta f_f
  lda f_rh
  inc a
  lsr a
  jsr ring_at
  lda #(6 * 32 + 16)
  jsr ring1t
1:
  rts
; OP = TOFF + A × 6
ring_at:
  sta e_v
  stz OP+1
  asl a
  rol OP+1
  adc e_v
  bcc 1f
  inc OP+1
1:
  asl a
  rol OP+1
  clc
  adc #<TOFF
  sta OP
  lda OP+1
  adc #>TOFF
  sta OP+1
  rts
; a ring (OP: TOFF at its radius, f_f its drop; tiles g_te on even angles, g_to on odd ones; ring1t: A both): the
; 20 angles (10, the even ones, when the radius is under 10 dots: their cells are the same ones) by its quarter, the
; offsets cos 18 j° (x) and cos 18 (5 − j)° (y) of j = 0-5 mirrored (the axes' j = 0 and 5 twice, not 4 times)
ring1t:
  sta g_te
  sta g_to
ring:
  lda f_y
  clc
  adc f_f
  sta g_yc
  lda #1
  sta g_st
  lda (OP)
  cmp #10
  bcs 1f
  inc g_st
1:
  stz g_j
2:
  lda g_j
  lsr a
  lda g_to
  bcs 3f
  lda g_te
3:
  sta g_t
  ; x ± dx: the columns and the places in the cell
  ldy g_j
  lda (OP),y
  sta e_v
  clc
  adc f_x
  tax
  lda f_x+1
  adc #0
  jsr colof
  sta g_c0
  sty g_s0
  lda f_x
  sec
  sbc e_v
  tax
  lda f_x+1
  sbc #0
  jsr colof
  sta g_c1
  sty g_s1
  ; y ± dy: the rows and the places
  lda #5
  sec
  sbc g_j
  tay
  lda (OP),y
  sta e_v
  clc
  adc g_yc
  ldx #255
  bcs 4f
  jsr rowof
4:
  stx g_r0
  sty g_u0
  lda g_yc
  sec
  sbc e_v
  ldx #255
  bcc 4f
  jsr rowof
4:
  stx g_r1
  sty g_u1
  ; the dots
  em g_c0, g_s0, g_r0, g_u0
  lda g_j
  cmp #5
  beq 5f
  em g_c1, g_s1, g_r0, g_u0
5:
  lda g_j
  beq 6f
  em g_c0, g_s0, g_r1, g_u1
  lda g_j
  cmp #5
  beq 6f
  em g_c1, g_s1, g_r1, g_u1
6:
  lda g_j
  clc
  adc g_st
  sta g_j
  cmp #6
  bcs 7f
  jmp 2b
7:
  rts
; x (X low, A high): A its column (255 off the screen), Y its place in the cell ((x & 7) / 2)
colof:
  beq 1f
  cmp #1
  bne 9f
  cpx #64
  bcs 9f
  txa
  lsr a
  lsr a
  lsr a
  ora #32
  bra 2f
1:
  txa
  lsr a
  lsr a
  lsr a
2:
  pha
  txa
  and #7
  lsr a
  tay
  pla
  rts
9:
  lda #255
  rts
; y (A, 0-255): X its row (255 off the zone), Y its place ((y & 6) × 2)
rowof:
  cmp #144
  bcs 9f
  pha
  and #6
  asl a
  tay
  pla
  lsr a
  lsr a
  lsr a
  tax
  rts
9:
  ldx #255
  rts
; the spark tile A in row X, column Y if the cell is empty (into the set's row list)
sp2:
  sta e_t
  stx e_r
  txa
  asl a
  tax
  lda MRW,x
  sta MP
  lda MRW+1,x
  sta MP+1
  lda (MP),y
  inc a
  bne 9f
  lda e_t
  sta (MP),y
  lda e_r
  clc
  adc g_so
  tax
  lda FW_RN0,x
  cmp #TE_RMAX
  bcs 7f
  inc FW_RN0,x
  sta e_v
  txa
  asl a
  tax
  lda RWA,x
  sta RL
  lda RWA+1,x
  sta RL+1
  tya
  ldy e_v
  sta (RL),y
  rts
7:
  lda #255              ; (its row full: none)
  sta (MP),y
9:
  rts
