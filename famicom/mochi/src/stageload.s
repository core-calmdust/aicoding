; PETTANTAN! (Famicom) — copy a stage (tools/build-stages.js data in GAMEDATA) into the grid and RAM lists
MAXDANGO = 40
MAXSPAWN = 8

.segment "BSS"
dg_n:      .res 1
dg_c:      .res MAXDANGO
dg_r:      .res MAXDANGO
dg_got:    .res MAXDANGO
dg_head:   .res 32        ; per column: its first dango ($FF none), then dg_next: the column's dango in index order
dg_next:   .res MAXDANGO  ; (game.s eat_dango looks at Pyon's two columns only)
item_x:    .res 1
item_y:    .res 1
fan_n:     .res 1
fan_x:     .res 2
fan_y:     .res 2
mal_n:     .res 1
mal_x:     .res 3
mal_y:     .res 3
mal_ph:    .res 3
sp_n:      .res 1
sp_type:   .res MAXSPAWN
sp_x:      .res MAXSPAWN
sp_y:      .res MAXSPAWN
sp_dir:    .res MAXSPAWN
start_x:   .res 1
start_y:   .res 1
perch_x:   .res 1
perch_y:   .res 1
stg_bonus: .res 2
stg_throw: .res 2
stg_theme: .res 1

.segment "FIXED"
.macro NEXTB
  lda (ptr),y
  iny
  bne :+
  inc ptr+1
:
.endmacro

; lvl_id: A = the level on now: the stage (0-4), or 5 + the lesson (6-15) in the tutorial
lvl_id:
  lda g_tut
  beq :+
  clc
  adc #5
  rts
: lda g_stage
  rts
; load_stage_data: A = level id (0-4 the stages, 6-15 the tutorial's lessons)
load_stage_data:
  sta t0
  lda bank8
  pha
  lda #1
  jsr set_bank8
  ldx t0
  lda stg_grid_lo,x
  sta ptr
  lda stg_grid_hi,x
  sta ptr+1
  lda #<GRID
  sta ptr2
  lda #>GRID
  sta ptr2+1
  ldx #4                  ; 896 bytes = 3.5 pages
  ldy #0
@g:
  lda (ptr),y
  sta (ptr2),y
  iny
  bne @g
  inc ptr+1
  inc ptr2+1
  dex
  cpx #1
  bne @g
@half:
  lda (ptr),y
  sta (ptr2),y
  iny
  cpy #128
  bne @half
  ; objects
  ldx t0
  lda stg_obj_lo,x
  sta ptr
  lda stg_obj_hi,x
  sta ptr+1
  ldy #0
  ; ladders
  NEXTB
  sta lv_nlad
  ldx #0
@lad:
  cpx lv_nlad
  beq @lad_ok
  NEXTB
  sta lv_ladc,x
  NEXTB
  sta lv_ladt,x
  NEXTB
  sta lv_ladb,x
  inx
  bne @lad
@lad_ok:
  NEXTB
  sta lv_npole
  ldx #0
@pole:
  cpx lv_npole
  beq @pole_ok
  NEXTB
  sta lv_polec,x
  NEXTB
  sta lv_poler0,x
  NEXTB
  sta lv_poler1,x
  inx
  bne @pole
@pole_ok:
  NEXTB
  sta lv_nspr
  ldx #0
@spr:
  cpx lv_nspr
  beq @spr_ok
  NEXTB
  sta lv_sprx,x
  NEXTB
  sta lv_spry,x
  lda #0
  sta spr_hit,x
  inx
  bne @spr
@spr_ok:
  NEXTB
  sta lv_ncl
  ldx #0
@cl:
  cpx lv_ncl
  beq @cl_ok
  NEXTB
  sta cl_x0,x
  sta cl_xh,x
  NEXTB
  sta cl_y0,x
  sta cl_y,x
  NEXTB
  sta cl_rx,x
  NEXTB
  sta cl_ry,x
  NEXTB
  sta cl_w,x
  NEXTB
  sta cl_stl,x
  NEXTB
  sta cl_sth,x
  lda #0
  sta cl_xl,x
  sta cl_phl,x
  sta cl_phh,x
  sta cl_dxl,x
  sta cl_dxh,x
  sta cl_dy,x
  jsr cl_tables
  inx
  bne @cl
@cl_ok:
  NEXTB
  sta dg_n
  ldx #0
@dg:
  cpx dg_n
  beq @dg_ok
  NEXTB
  sta dg_c,x
  NEXTB
  sta dg_r,x
  lda #0
  sta dg_got,x
  inx
  bne @dg
@dg_ok:
  jsr dg_lists
  NEXTB
  sta item_x
  NEXTB
  sta item_y
  NEXTB
  sta fan_n
  ldx #0
@fan:
  cpx fan_n
  beq @fan_ok
  NEXTB
  sta fan_x,x
  NEXTB
  sta fan_y,x
  inx
  bne @fan
@fan_ok:
  NEXTB
  sta mal_n
  ldx #0
@mal:
  cpx mal_n
  beq @mal_ok
  NEXTB
  sta mal_x,x
  NEXTB
  sta mal_y,x
  NEXTB
  sta mal_ph,x
  inx
  bne @mal
@mal_ok:
  NEXTB
  sta sp_n
  ldx #0
@sp:
  cpx sp_n
  beq @sp_ok
  NEXTB
  sta sp_type,x
  NEXTB
  sta sp_x,x
  NEXTB
  sta sp_y,x
  NEXTB
  sta sp_dir,x
  inx
  bne @sp
@sp_ok:
  NEXTB
  sta start_x
  NEXTB
  sta start_y
  NEXTB
  sta perch_x
  NEXTB
  sta perch_y
  NEXTB
  sta stg_bonus
  NEXTB
  sta stg_bonus+1
  NEXTB
  sta stg_throw
  NEXTB
  sta stg_throw+1
  NEXTB
  sta stg_theme
  lda #1
  sta blink_on
  pla
  jmp set_bank8
