; GHOST TRAIN (SFC) — loading a stage from its header (tools/pack.js): the layers, palettes, the course

.segment "ZEROPAGE"
hdr: .res 4               ; the stage header (long)
grad_p: .res 4            ; the sky's line colours
items_p: .res 4
waves_p: .res 4
cps_p: .res 4
spawns_p: .res 4
.segment "BSS"
RAIL_SZ = 24
RAIL_MAX = 24
rails: .res RAIL_SZ*RAIL_MAX ; the course's rails (copied from ROM): x0 x1 y0 y1 flags nnext next[3] climb ytab stab
n_rails: .res 2
st_h: .res 2              ; the world's height (L.H)
st_goal: .res 2
st_x1: .res 2
st_cruise: .res 2         ; 8.8
st_fast: .res 2
st_slow: .res 2
st_total: .res 2
st_flags: .res 2          ; 1 dark, 2 boss, 4 the far strip is on BG2 (no mid strip), 8 a long mid, bits 4-6 the boss (1 ring 2 clock 3 storm 4 manor)
st_bossx: .res 2
st_lap: .res 2
st_par: .res 2             ; par (s)
.segment "CODE"

; p0 = the 24-bit pointer at header offset Y
HdrPtr:
  .a16
  .i16
  lda [hdr],y
  sta p0
  iny
  lda [hdr],y
  sta p0+1
  rts

; the course: rails into RAM, the pointers to the rest, the stage's numbers
CourseLoad:
  .a16
  .i16
  ldy #18
  jsr HdrPtr
  lda [p0]
  sta n_rails
  ; copy n × 24 bytes
  asl
  asl
  asl
  sta t0
  asl
  adc t0
  tax                       ; bytes
  ldy #2
@c: lda [p0],y
  sta rails-2,y
  iny
  iny
  dex
  dex
  bne @c
  ldy #21
  jsr HdrPtr
  lda p0
  sta spawns_p
  lda p0+2
  sta spawns_p+2
  ldy #24
  jsr HdrPtr
  lda p0
  sta cps_p
  lda p0+2
  sta cps_p+2
  ldy #27
  jsr HdrPtr
  lda p0
  sta items_p
  lda p0+2
  sta items_p+2
  ldy #30
  jsr HdrPtr
  lda p0
  sta waves_p
  lda p0+2
  sta waves_p+2
  ldy #35
  lda [hdr],y
  sta st_h
  ldy #37
  lda [hdr],y
  sta st_goal
  ldy #39
  lda [hdr],y
  sta st_x1
  ldy #41
  lda [hdr],y
  sta st_cruise
  ldy #43
  lda [hdr],y
  sta st_fast
  ldy #45
  lda [hdr],y
  sta st_slow
  ldy #47
  lda [hdr],y
  sta st_total
  ldy #49
  lda [hdr],y
  sta st_flags
  ldy #51
  lda [hdr],y
  sta st_bossx
  ldy #53
  lda [hdr],y
  sta st_lap
  ldy #60
  lda [hdr],y
  sta st_par
  jsl DifInit                ; (the mode and the round: mode.s)
  rts

; the pools of the layers ($7F bank: lut / counts / free stacks)
LUT0 = $0000
LUT1 = $2000
LUT2 = $4000
LUT3 = $6000
REF0 = $8000
FREE0 = $A000
.segment "CODE"
STK_ADDR: .word FREE0, FREE0+$800, FREE0+$1000, FREE0+$1800

; StageLoad: A = stage. Forced blank: palettes, layers, the first screen.
StageLoad:
  AI16
  ; palettes
  ; the header
  sta t0
  asl
  adc t0
  tax
  lda f:STAGES,x
  sta hdr
  lda f:STAGES+1,x
  sta hdr+1
  ldy #49                    ; the flags now: the layers below read them (CourseLoad sets them again)
  lda [hdr],y
  sta st_flags
  ; palettes (BG: CGRAM 0-127)
  ldy #12
  jsr HdrPtr
  lda p0+2
  sta t7
  lda #0
  ldx p0
  ldy #256
  jsl DmaCgram
  ; the sky's line colours
  ldy #15
  jsr HdrPtr
  lda p0
  sta grad_p
  lda p0+2
  sta grad_p+2
  A8
  sta $4347                  ; the backdrop HDMA's data bank
  A16
  ; the free-slot stacks: 0 = BG1's own slots 1-255, 1 = BG1's or BG2's 257-511, 640-703 and 768-1023 (512-639 is
  ; BG2's map; 256 is BG2's tile 0, blank), 2 = BG3's far and sky 1-415 (416-511: the HUD's), 3 unused
  ldx #0
@st: stz st_n,x
  lda STK_ADDR,x
  sta st_free,x
  inx
  inx
  cpx #ST_N*2
  bne @st
  ldx #0
  lda #1
  ldy #255
  jsl StackFill
  ldx #2
  lda #768
  ldy #256
  jsl StackFill
  ldx #2
  lda #640
  ldy #64
  jsl StackFill
  ldx #2
  lda #257
  ldy #255
  jsl StackFill
  ldy #415                   ; BG3: far and sky share slots 1-415 (one tile set, one lut; a lesson keeps the slots from
  lda stage                  ; TUT_CAPSLOT on for its caption: tut.s)
  cmp #17
  bcc :+
  ldy #TUT_CAPSLOT-1
: ldx #4
  lda #1
  jsl StackFill
  ; the blank tiles every empty map cell shows (BG1 slot 0, BG2's tile 0 = slot 256, BG3 slot 0): the screen before
  ; (the mode select, a story scene, a lesson's caption) may have left its pictures there (こあ 2026-12-17「背景がメッシュ」)
  lda #VR_CHR1
  ldy #32
  jsl VramZero
  lda #VR_CHR2
  ldy #32
  jsl VramZero
  lda #VR_CHR3
  ldy #16
  jsl VramZero
  ; the flashlight's colour math (VideoInit's): the tally's channel 5 leaves its last CGWSEL / CGADSUB behind (こあ
  ; 2026-12-17「2面はライトもつかなくなってしまった」)
  A8
  lda #$10
  sta CGWSEL
  lda #$37
  sta CGADSUB
  A16
  ; layer 0: world (BG1), slots from stack 0 then 1
  ldx #0
  lda #VR_MAP1
  sta ll_map,x
  lda #VR_CHR1
  sta ll_char,x
  lda #16
  sta ll_tw,x
  lda #10
  sta ll_tshift,x
  stz ll_row0,x
  lda #32
  sta ll_nrows,x
  stz ll_cyc,x
  lda #LUT0
  sta ll_lut,x
  lda #REF0
  sta ll_ref,x
  stz ll_s1,x
  lda #2
  sta ll_s2,x
  lda #256
  sta ll_split,x
  stz ll_base,x
  ldy #0
  jsr HdrPtr
  lda #0
  ldy #1024
  jsl LayerInit
  ; a world taller than the map keeps a window of 32 rows (RowWin)
  stz w_on
  stz w_wt
  ldy #2
  lda [p0],y
  sec
  sbc #32
  beq :+
  bmi :+
  sta w_nsrc
  lda #1
  sta w_on
: ; layer 1: mid (BG2), slots from stack 1
  ldx #2
  lda #VR_MAP2
  sta ll_map,x
  lda #VR_CHR1                ; (slots count from $0000 for both: BG2's map entries are slot − 256)
  sta ll_char,x
  lda #16
  sta ll_tw,x
  lda #10
  sta ll_tshift,x
  stz ll_row0,x
  lda #30
  sta ll_nrows,x
  lda st_flags               ; (flag 8: one long strip with the set pieces baked in, not the 640 px picture repeated)
  and #8
  eor #8
  lsr
  lsr
  lsr
  sta ll_cyc,x
  lda #LUT1
  sta ll_lut,x
  lda #REF0+$800
  sta ll_ref,x
  lda #2
  sta ll_s1,x
  sta ll_s2,x
  stz ll_split,x
  lda #256
  sta ll_base,x
  ldy #3
  jsr HdrPtr
  lda #0
  ldy #1024
  jsl LayerInit
  ; layer 2: far (BG3 rows 12-31), slots 1-255
  ldx #4
  lda #VR_MAP3
  sta ll_map,x
  lda #VR_CHR3
  sta ll_char,x
  lda #8
  sta ll_tw,x
  lda #11
  sta ll_tshift,x
  lda #12
  sta ll_row0,x
  lda #20
  sta ll_nrows,x
  lda st_flags               ; (flag 128: the far strip from its top, map rows 4-31 = strip rows 0-27, no sky: pack.js fullFar)
  and #128
  beq :+
  lda #4                     ; (rows 0-3 are the HUD's)
  sta ll_row0,x
  lda #28
  sta ll_nrows,x
: lda #1
  sta ll_cyc,x
  lda #LUT2
  sta ll_lut,x
  lda #REF0+$1000
  sta ll_ref,x
  lda #4
  sta ll_s1,x
  sta ll_s2,x
  stz ll_split,x
  stz ll_base,x
  ldy #6
  jsr HdrPtr
  lda #1
  ldy #415
  jsl LayerInit
  ; layer 3: sky top (BG3 rows 0-11, columns 0-31), slots 256-447
  ldx #6
  lda #VR_MAP3
  sta ll_map,x
  lda #VR_CHR3
  sta ll_char,x
  lda #8
  sta ll_tw,x
  lda #11
  sta ll_tshift,x
  stz ll_row0,x
  lda #12
  sta ll_nrows,x
  lda st_flags               ; (flag 128: no sky; its blank columns kept to rows 0-3, off the far's 4-31)
  and #128
  beq :+
  lda #4
  sta ll_nrows,x
: stz ll_cyc,x
  lda #LUT2                  ; (the far strip's: they share BG3's tiles)
  sta ll_lut,x
  lda #REF0+$1000
  sta ll_ref,x
  lda #4
  sta ll_s1,x
  sta ll_s2,x
  stz ll_split,x
  stz ll_base,x
  ldy #9
  jsr HdrPtr
  lda #256
  ldy #0                     ; (the counts were cleared with the far strip's)
  jsl LayerInit
  ldy #33
  lda [hdr],y
  sta world_x0
  jsr CourseLoad
  stz cam_x
  lda #0
  sta cam_x+2
  stz cam_y
  stz cam_y+2
  ; first screen: big budget, flush after each layer
  lda #$7000
  sta ll_vmax
  jsl StageScrollNow
  rtl

