; GHOST TRAIN (SFC) — the game
.include "data.inc"

; VRAM map (word addresses) — claude/sfc-ghost-spec.md §2
VR_CHR1 = $0000            ; BG1 4bpp tiles: world, slots 1-511
VR_CHR2 = $2000            ; BG2 4bpp tiles: mid, slots 1-511
VR_CHR3 = $4000            ; BG3 2bpp tiles: far 1-255, sky 256-447, HUD 448-511
VR_MAP1 = $5000            ; BG1 map 64×32
VR_MAP3 = $5800            ; BG3 map 64×32
VR_OBJ = $6000             ; sprites (16 KB)
VR_MAP2 = $7800            ; BG2 map 64×32 (in the top of the second sprite table)

.segment "BSS"
cam_x: .res 4              ; camera (16.16)
cam_y: .res 4
world_x0: .res 2
.segment "CODE"

SpcBoot:
  rtl

GameStart:
  AI16
  jsl ScreenOff
  jsl VideoInit
  jsl HdmaInit
  lda #0
  jsl StageLoad
  jsl ScreenOn
@loop:
  AI16
  lda cam_x+2
  clc
  adc #2
  sta cam_x+2
  jsl StageScroll
  jsl WaitFrame
  bra @loop

; PPU set-up for play: mode 1, BG3 on top for the HUD
VideoInit:
  AI16
  A8
  lda #$09                  ; mode 1, BG3 high priority
  sta BGMODE
  lda #((VR_MAP1 >> 8) & $FC) | 1   ; 64×32
  sta BG1SC
  lda #((VR_MAP2 >> 8) & $FC) | 1
  sta BG2SC
  lda #((VR_MAP3 >> 8) & $FC) | 1
  sta BG3SC
  lda #(VR_CHR1 >> 12) | ((VR_CHR2 >> 12) << 4)
  sta BG12NBA
  lda #(VR_CHR3 >> 12)
  sta BG34NBA
  lda #$63                  ; 16×16 / 32×32 sprites, base $6000
  sta OBSEL
  lda #$17                  ; BG1 BG2 BG3 OBJ
  sta TM
  stz TS
  A16
  rtl

; the layer pools ($7F bank: lut / counts / free stacks)
LUT0 = $0000
LUT1 = $2000
LUT2 = $4000
LUT3 = $6000
REF0 = $8000
FREE0 = $A000

; StageLoad: A = stage. Forced blank: palettes, layers, the first screen.
StageLoad:
  AI16
  ; palettes
  lda #^S0_PAL
  sta t7
  lda #0
  ldx #.loword(S0_PAL)
  ldy #256
  jsl DmaCgram
  ; layer 0: world (BG1), slots 1-511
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
  lda #FREE0
  sta ll_free,x
  lda #.loword(S0_WORLD)
  sta p0
  lda #^S0_WORLD
  sta p0+2
  lda #1
  ldy #511
  jsl LayerInit
  ; layer 1: mid (BG2), slots 1-511
  ldx #2
  lda #VR_MAP2
  sta ll_map,x
  lda #VR_CHR2
  sta ll_char,x
  lda #16
  sta ll_tw,x
  lda #10
  sta ll_tshift,x
  stz ll_row0,x
  lda #30
  sta ll_nrows,x
  lda #1
  sta ll_cyc,x
  lda #LUT1
  sta ll_lut,x
  lda #REF0+$400
  sta ll_ref,x
  lda #FREE0+$800
  sta ll_free,x
  lda #.loword(S0_MID)
  sta p0
  lda #^S0_MID
  sta p0+2
  lda #1
  ldy #511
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
  lda #1
  sta ll_cyc,x
  lda #LUT2
  sta ll_lut,x
  lda #REF0+$800
  sta ll_ref,x
  lda #FREE0+$1000
  sta ll_free,x
  lda #.loword(S0_FAR)
  sta p0
  lda #^S0_FAR
  sta p0+2
  lda #1
  ldy #255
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
  stz ll_cyc,x
  lda #LUT3
  sta ll_lut,x
  lda #REF0+$800
  sta ll_ref,x
  lda #FREE0+$1800
  sta ll_free,x
  lda #.loword(S0_SKY)
  sta p0
  lda #^S0_SKY
  sta p0+2
  lda #256
  ldy #192
  jsl LayerInit
  lda #S0_WORLDX0
  sta world_x0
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

; scroll all layers to the camera now (forced blank): repeated until every column is in
StageScrollNow:
  AI16
  ldx #0
@l: phx
  lda #$7000
  sta ll_vmax
  jsl LayerScrollX
  jsl VqFlush
  plx
  inx
  inx
  cpx #8
  bne @l
  rtl

; scroll of layer X at the current camera → LayerScroll
LayerScrollX:
  AI16
  txa
  beq @world
  cmp #2
  beq @mid
  cmp #4
  beq @far
  lda #0                    ; sky: fixed
  jml LayerScroll
@world:
  lda cam_x+2
  sec
  sbc world_x0
  jml LayerScroll
@mid:
  lda cam_x+2               ; × 0.35 ≈ 90/256
  ldy #90
  jsr MulF
  jml LayerScroll
@far:
  lda cam_x+2               ; × 0.15 ≈ 38/256
  ldy #38
  jsr MulF
  jml LayerScroll

; MulF: A (signed 16) × Y (0-127) / 256 → A, by the PPU's signed multiplier (free outside mode 7)
MulF:
  .a16
  .i16
  A8
  sta M7A
  xba
  sta M7A
  tya
  sta M7B
  A16
  lda MPYL+1
  rts

; per frame: stream the layers, set BG1 scroll, build the HDMA tables
StageScroll:
  AI16
  lda #3000
  sta ll_vmax
  ldx #0
@l: phx
  jsl LayerScrollX
  plx
  inx
  inx
  cpx #6
  bne @l
  ; BG1 scroll: map x = camera - world x0 ; y = -16 (world row 0 on line 16)
  lda cam_x+2
  sec
  sbc world_x0
  sta sh_bg1h
  lda #$FFF0
  sta sh_bg1v
  jsl HdmaBuild
  rtl

; build this frame's tables
HdmaBuild:
  AI16
  ; --- BG3: HUD top 16 lines, sky to the split, far to line 215, HUD bottom
  ldx hd_set
  A8
  lda #16
  sta f:hd_bg3,x
  A16
  lda #256
  sta f:hd_bg3+1,x
  lda #0
  sta f:hd_bg3+3,x
  ; sky: lines 16 .. 81 (66 lines), VOFS -16
  A8
  lda #66
  sta f:hd_bg3+5,x
  A16
  lda #0
  sta f:hd_bg3+6,x
  lda #$FFF0
  sta f:hd_bg3+8,x
  ; far: lines 82 .. 214 (133 = 100 + 33): HOFS = cam×0.15, VOFS: map row 12 = strip row 10 → strip y 80 on screen line 16+80-14
  lda cam_x+2
  ldy #38
  jsr MulF
  sta t0
  A8
  lda #100
  sta f:hd_bg3+10,x
  A16
  lda t0
  sta f:hd_bg3+11,x
  lda #(96 - (16 + 80 - 14)) & $FFFF
  sta f:hd_bg3+13,x
  A8
  lda #33
  sta f:hd_bg3+15,x
  A16
  lda t0
  sta f:hd_bg3+16,x
  lda #(96 - (16 + 80 - 14)) & $FFFF
  sta f:hd_bg3+18,x
  ; HUD bottom
  A8
  lda #9
  sta f:hd_bg3+20,x
  A16
  lda #256
  sta f:hd_bg3+21,x
  lda #(16 - 215) & $FFFF
  sta f:hd_bg3+23,x
  A8
  lda #0
  sta f:hd_bg3+25,x
  A16
  ; --- BG2: mid strip, HOFS cam×0.35, VOFS: strip row y on line 16 + y - 12 → VOFS = -4
  lda cam_x+2
  ldy #90
  jsr MulF
  sta t0
  A8
  lda #127
  sta f:hd_bg2,x
  A16
  lda t0
  sta f:hd_bg2+1,x
  lda #$FFFC
  sta f:hd_bg2+3,x
  A8
  lda #97
  sta f:hd_bg2+5,x
  A16
  lda t0
  sta f:hd_bg2+6,x
  lda #$FFFC
  sta f:hd_bg2+8,x
  A8
  lda #0
  sta f:hd_bg2+10,x
  ; --- TM: HUD lines show BG3 only
  lda #16
  sta f:hd_tm,x
  lda #$04
  sta f:hd_tm+1,x
  lda #127
  sta f:hd_tm+2,x
  lda #$17
  sta f:hd_tm+3,x
  lda #72
  sta f:hd_tm+4,x
  lda #$17
  sta f:hd_tm+5,x
  lda #9
  sta f:hd_tm+6,x
  lda #$04
  sta f:hd_tm+7,x
  lda #0
  sta f:hd_tm+8,x
  A16
  ; --- backdrop: the sky's colour per line (line 16 + y), black on the HUD lines
  jsr BackBuild
  lda #(1<<HD_BG3)|(1<<HD_BG2)|(1<<HD_TM)|(1<<HD_BACK)
  sta hdma_on
  rtl

; backdrop table: repeat mode, one entry a line: CGADD 0, 0, colour lo, hi
BackBuild:
  .a16
  .i16
  ldx hd_set
  txa
  clc
  adc #.loword(hd_back)
  tax
  ; 16 HUD lines black
  A8
  lda #16
  sta f:$7E0000,x
  A16
  lda #0
  sta f:$7E0001,x
  sta f:$7E0003,x
  inx
  inx
  inx
  inx
  inx
  ; 199 lines of sky: two runs (127 + 72) in repeat mode
  ldy #0                    ; sky row
  lda #127
  jsr @run
  lda #72
  jsr @run
  ; HUD bottom black
  A8
  lda #9
  sta f:$7E0000,x
  A16
  lda #0
  sta f:$7E0001,x
  sta f:$7E0003,x
  A8
  sta f:$7E0005,x
  A16
  rts
@run:
  sta t0
  ora #$80
  A8
  sta f:$7E0000,x
  A16
  inx
@one:
  lda #0
  sta f:$7E0000,x
  tya
  asl
  phx
  tax
  lda f:S0_GRAD,x
  plx
  sta f:$7E0002,x
  inx
  inx
  inx
  inx
  iny
  dec t0
  bne @one
  rts
