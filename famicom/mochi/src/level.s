; PETTANTAN! (Famicom) — the level: grid queries shared by Pyon and the enemies (mirrors tools/phys.js)
MAXLAD   = 12
MAXPOLE  = 4
MAXSPR   = 4
MAXCLOUD = 4

.segment "BSS"
lv_nlad:   .res 1
lv_ladc:   .res MAXLAD    ; column
lv_ladt:   .res MAXLAD    ; top floor y (px)
lv_ladb:   .res MAXLAD    ; bottom floor y (px)
lv_npole:  .res 1
lv_polec:  .res MAXPOLE
lv_poler0: .res MAXPOLE
lv_poler1: .res MAXPOLE
lv_nspr:   .res 1
lv_sprx:   .res MAXSPR
lv_spry:   .res MAXSPR
lv_sprhit: .res MAXSPR
lv_ncl:    .res 1
cl_xl:     .res MAXCLOUD  ; x, 8.8
cl_xh:     .res MAXCLOUD
cl_y:      .res MAXCLOUD
cl_w:      .res MAXCLOUD
cl_dxl:    .res MAXCLOUD  ; motion this frame (x 8.8 signed, y px signed)
cl_dxh:    .res MAXCLOUD
cl_dy:     .res MAXCLOUD
cl_x0:     .res MAXCLOUD  ; path: start x / y, range x / y (signed px), phase and step (16 bit)
cl_y0:     .res MAXCLOUD
cl_rx:     .res MAXCLOUD
cl_ry:     .res MAXCLOUD
cl_phl:    .res MAXCLOUD
cl_phh:    .res MAXCLOUD
cl_stl:    .res MAXCLOUD
cl_sth:    .res MAXCLOUD
blink_on:  .res 1         ; moon-glass floors solid?
sup_cloud: .res 1         ; result of support: cloud index or $FF
lv_t0:     .res 1
lv_t1:     .res 1
lv_t2:     .res 1
lv_t3:     .res 1

.segment "WRAM"
; a cloud's range times 0-15 and times 0-15 x 16 (signed 16), cloud c at c * 16 + n: step_clouds' range x k is
; two looks and an add (k = 16 kh + kl), not a shift-and-add multiply (こあ2 2026-12-14「2-4とかで処理落ち」)
cl_tx_lo:  .res MAXCLOUD * 16
cl_tx_hi:  .res MAXCLOUD * 16
cl_tx16_lo: .res MAXCLOUD * 16
cl_tx16_hi: .res MAXCLOUD * 16
cl_ty_lo:  .res MAXCLOUD * 16
cl_ty_hi:  .res MAXCLOUD * 16
cl_ty16_lo: .res MAXCLOUD * 16
cl_ty16_hi: .res MAXCLOUD * 16

.segment "FIXED"
; row address table for the grid
grid_lo:
  .repeat 28, R
  .byte <(GRID + R * 32)
  .endrepeat
grid_hi:
  .repeat 28, R
  .byte >(GRID + R * 32)
  .endrepeat
; is each tile kind something you can stand on (BLINK checked separately)
top_tbl:  .byte 0, 1, 1, 1, 0, 0, 1, 1, 1, 2, 0

; tile_at: A = pixel x, Y = pixel y → A = tile kind (rows past the grid are solid). Keeps X.
tile_at:
  lsr
  lsr
  lsr
  sta lv_t0
  tya
  lsr
  lsr
  lsr
; tile_cr: lv_t0 = column (0-31), A = row → A = kind. Keeps X.
tile_cr:
  cmp #28
  bcs @solid
  tay
  lda grid_lo,y
  sta ptr2
  lda grid_hi,y
  sta ptr2+1
  ldy lv_t0
  lda (ptr2),y
  rts
@solid:
  lda #TK_SOLID
  rts

; is_top: A = kind → carry set when it holds you up. Keeps X, Y.
is_top:
  stx lv_t3
  tax
  lda top_tbl,x
  ldx lv_t3
  cmp #2
  bne @plain
  lda blink_on
  cmp #1
  rts
@plain:
  cmp #1
  rts

; support: sup_x (px), sup_y (8.8 in sup_yl/sup_yh) → A = kind standing on (0 none), sup_cloud = cloud or $FF. Keeps X.
.segment "BSS"
sup_x:  .res 1
sup_yl: .res 1
sup_yh: .res 1
.segment "FIXED"
support:
  lda #$ff
  sta sup_cloud
  lda sup_yl
  bne @clouds
  lda sup_yh
  and #7
  bne @clouds
  lda sup_yh
  lsr
  lsr
  lsr
  sta lv_t1               ; row
  cmp #28                 ; (in the grid: the row's address once for the three probes — tile_cr / is_top inline)
  bcs @slow
  tay
  lda grid_lo,y
  sta ptr2
  lda grid_hi,y
  sta ptr2+1
  lda sup_x
  jsr @pr
  bcs @hit
  lda sup_x
  sec
  sbc #3
  jsr @pr
  bcs @hit
  lda sup_x
  clc
  adc #3
  jsr @pr
  bcs @hit
  jmp @clouds
@slow:
  lda sup_x
  jsr @probe
  bcs @hit
  lda sup_x
  sec
  sbc #3
  jsr @probe
  bcs @hit
  lda sup_x
  clc
  adc #3
  jsr @probe
  bcs @hit
@clouds:
  stx lv_t2
  ldx lv_ncl
  beq @none
  dex
@cl:
  lda sup_yl
  bne @next
  lda cl_y,x
  cmp sup_yh
  bne @next
  jsr cloud_over
  bcc @next
  stx sup_cloud
  ldx lv_t2
  lda #TK_PLAT
  rts
@next:
  dex
  bpl @cl
@none:
  ldx lv_t2
  lda #0
  rts
@hit:
  rts
@pr:                      ; @probe with ptr2 at the row already: the same results (A, carry, Y, lv_t0, lv_t3)
  lsr
  lsr
  lsr
  sta lv_t0
  tay
  lda (ptr2),y
  pha
  stx lv_t3
  tay
  lda top_tbl,y
  ldy lv_t0
  cmp #2
  bne :+
  lda blink_on
  cmp #1
  pla
  rts
: cmp #1
  pla
  rts
@probe:                   ; A = px → carry set if the tile at (px, row) is a top; A = kind
  lsr
  lsr
  lsr
  sta lv_t0
  lda lv_t1
  jsr tile_cr
  pha
  jsr is_top
  pla
  rts

; cloud_over: X = cloud, sup_x = px → carry set when feet ±3 overlap [x, x+w)
cloud_over:
  lda sup_x
  clc
  adc #3
  sec
  sbc cl_xh,x             ; d = px + 3 - cx, must be > 0
  bcc @no
  beq @no
  sta lv_t3
  lda cl_w,x              ; and px - 3 < cx + w  ⇔  d < w + 6
  clc
  adc #6
  cmp lv_t3
  bcc @no
  beq @no
  sec
  rts
@no:
  clc
  rts

; ladder_at: sup_x, sup_yh (px) → carry set if on a ladder column, lv_t0 = column. (|x - centre| <= 6 always holds.)
ladder_at:
  lda sup_x
  lsr
  lsr
  lsr
  sta lv_t0
  lda sup_yh
  sec
  sbc #2
  lsr
  lsr
  lsr
  jsr tile_cr
  jsr is_ladder
  bcs @yes
  lda sup_x
  lsr
  lsr
  lsr
  sta lv_t0
  lda sup_yh
  sec
  sbc #10
  lsr
  lsr
  lsr
  jsr tile_cr
  jmp is_ladder
@yes:
  rts
is_ladder:                ; A = kind → carry set if LAD or LTOP
  cmp #TK_LTOP
  beq @y
  cmp #TK_LAD
  beq @y
  clc
  rts
@y:
  sec
  rts

; ladder_below: sup_x, sup_yl/sup_yh → carry set if standing exactly on a ladder top; lv_t0 = column
ladder_below:
  lda sup_yl
  bne @no
  lda sup_yh
  and #7
  bne @no
  lda sup_x
  lsr
  lsr
  lsr
  sta lv_t0
  lda sup_yh
  lsr
  lsr
  lsr
  jsr tile_cr
  cmp #TK_LTOP
  bne @no
  sec
  rts
@no:
  clc
  rts

; ladder_span: lv_t0 = column, sup_yh = pixel y → lv_t1 = top y, lv_t2 = bottom y (px)
ladder_span:
  lda sup_yh
  sec
  sbc #1
  lsr
  lsr
  lsr
  sta lv_t1               ; r
  jsr tile_cr
  jsr is_ladder
  bcs @up
  lda lv_t1
  clc
  adc #1
  jsr tile_cr
  jsr is_ladder
  bcc @up
  inc lv_t1
@up:                      ; while r > 0 && tile == LAD: r--
  lda lv_t1
  beq @top
  jsr tile_cr
  cmp #TK_LAD
  bne @top
  dec lv_t1
  jmp @up
@top:
  lda lv_t1
  sta lv_t2
@down:                    ; rb = r + 1; while rb < 28 && tile == LAD: rb++
  inc lv_t2
  lda lv_t2
  cmp #28
  bcs @bot
  jsr tile_cr
  cmp #TK_LAD
  beq @down
@bot:
  asl lv_t1
  asl lv_t1
  asl lv_t1
  asl lv_t2
  asl lv_t2
  asl lv_t2
  rts

; pole_at: sup_x, sup_yh → carry set and A = pole index if Pyon can grab one here
pole_at:
  ldx lv_npole
  beq @no
  dex
@p:
  lda lv_polec,x
  asl
  asl
  asl
  ora #4                  ; centre x
  sec
  sbc sup_x               ; cx - px
  bpl @abs
  eor #$ff
  clc
  adc #1
@abs:
  cmp #6                  ; |px - cx| <= 5
  bcs @next
  ; py - 4 >= r0 * 8
  lda lv_poler0,x
  asl
  asl
  asl
  clc
  adc #4
  sta lv_t3
  lda sup_yh
  cmp lv_t3
  bcc @next
  ; py - 10 <= (r1 + 1) * 8  ⇔  py <= (r1+1)*8 + 10
  lda lv_poler1,x
  clc
  adc #1
  asl
  asl
  asl
  clc
  adc #10
  cmp sup_yh
  bcc @next
  txa
  sec
  rts
@next:
  dex
  bpl @p
@no:
  clc
  rts

; CL_MUL: lv_t0/lv_t1 = range * k (k = lv_t3, range = r,x; signed 16) from the cloud's tables: k = 16 kh + kl,
; range * k = T[kl] + T16[kh] (was a shift-and-add multiply, mul_s8u8). Keeps X.
.macro CL_MUL r, tlo, thi, slo, shi
  lda r,x
  beq :+
  txa
  asl
  asl
  asl
  asl
  sta lv_t2
  lda lv_t3
  and #$0F
  ora lv_t2
  tay
  lda tlo,y
  sta lv_t0
  lda thi,y
  sta lv_t1
  lda lv_t3
  lsr
  lsr
  lsr
  lsr
  ora lv_t2
  tay
  lda slo,y
  clc
  adc lv_t0
  sta lv_t0
  lda shi,y
  adc lv_t1
  sta lv_t1
  jmp :++
: sta lv_t0                 ; (a range of 0: no motion on this axis)
  sta lv_t1
:
.endmacro

; cl_tables: X = cloud, after its path is read → its range tables (stageload.s)
.macro CL_TAB r, tlo, thi, slo, shi
  .local l, pos
  lda r,x
  sta t0                    ; d = range (sign-extended)
  ldy #0
  cmp #$80
  bcc pos
  dey
pos:
  sty t1
  sta t2                    ; d16 = d * 16
  sty t3
  asl t2
  rol t3
  asl t2
  rol t3
  asl t2
  rol t3
  asl t2
  rol t3
  txa
  asl
  asl
  asl
  asl
  tay
  lda #0
  sta t4
  sta t5
  sta t6
  sta t7
  lda #16
  sta t8
l:
  lda t4
  sta tlo,y
  lda t5
  sta thi,y
  lda t6
  sta slo,y
  lda t7
  sta shi,y
  clc
  lda t4
  adc t0
  sta t4
  lda t5
  adc t1
  sta t5
  clc
  lda t6
  adc t2
  sta t6
  lda t7
  adc t3
  sta t7
  iny
  dec t8
  bne l
.endmacro
.segment "GAME2"           ; (stageload runs with the GAME2 piece at $C000: flow.s stage_enter)
; dg_lists: each column's dango as a list in index order (dg_head / dg_next, stageload.s). Keeps Y.
dg_lists:
  tya
  pha
  ldx #31
  lda #$FF
: sta dg_head,x
  dex
  bpl :-
  ldx dg_n                  ; from the last dango back, each put at its column's head
  dex
  bmi @r
@l:
  ldy dg_c,x
  lda dg_head,y
  sta dg_next,x
  txa
  sta dg_head,y
  dex
  bpl @l
@r:
  pla
  tay
  rts
cl_tables:
  tya                       ; (stageload's read index)
  pha
  CL_TAB cl_rx, cl_tx_lo, cl_tx_hi, cl_tx16_lo, cl_tx16_hi
  CL_TAB cl_ry, cl_ty_lo, cl_ty_hi, cl_ty16_lo, cl_ty16_hi
  pla
  tay
  rts
.segment "FIXED"

; step_clouds: move every cloud one frame along its eased back-and-forth path, keeping the motion in cl_dx / cl_dy.
; phase ph (16 bit) advances by step each frame; k = KTAB[ph hi] = (1 - cos(2 pi ph / 65536)) / 2 in 0..255;
; x = x0 + range_x * k / 256 (8.8), y = y0 + round(range_y * k / 256). tools/phys.js cloudPos does the same.
step_clouds:
  ldx lv_ncl
  bne @go
  rts
@go:
  dex
@c:
  lda cl_phl,x
  clc
  adc cl_stl,x
  sta cl_phl,x
  lda cl_phh,x
  adc cl_sth,x
  cmp cl_phh,x              ; k comes from the phase's high byte alone: the same k, the same place (no motion)
  bne :+
  jmp @same
: sta cl_phh,x
  tay
  lda ktab,y
  sta lv_t3                 ; k
  ; x = x0*256 + rx*k
  CL_MUL cl_rx, cl_tx_lo, cl_tx_hi, cl_tx16_lo, cl_tx16_hi   ; lv_t0/lv_t1 = rx * k (signed 16)
  lda lv_t1
  clc
  adc cl_x0,x
  sta lv_t2                 ; new x hi (lo = lv_t0)
  lda lv_t0
  sec
  sbc cl_xl,x
  sta cl_dxl,x
  lda lv_t2
  sbc cl_xh,x
  sta cl_dxh,x
  lda lv_t0
  sta cl_xl,x
  lda lv_t2
  sta cl_xh,x
  ; y = y0 + round(ry*k/256)
  CL_MUL cl_ry, cl_ty_lo, cl_ty_hi, cl_ty16_lo, cl_ty16_hi
  lda lv_t0
  asl                       ; carry = rounding bit (>= 128)
  lda lv_t1
  adc cl_y0,x
  sta lv_t2
  sec
  sbc cl_y,x
  sta cl_dy,x
  lda lv_t2
  sta cl_y,x
  dex
  bmi :+
  jmp @c
: rts
@same:
  lda #0
  sta cl_dxl,x
  sta cl_dxh,x
  sta cl_dy,x
  dex
  bmi :+
  jmp @c
: rts

.include "gen/ktab.inc"
