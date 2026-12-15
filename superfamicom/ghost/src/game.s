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
hv_sky: .res 2
hv_far: .res 2
hv_mid: .res 2
.segment "CODE"

SpcBoot:
  rtl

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
  lda #$03                  ; 8×8 / 16×16 sprites, base $6000
  sta OBSEL
  lda #$17                  ; BG1 BG2 BG3 OBJ
  sta TM
  ; the flashlight: colour math (add the fixed colour) only inside window 1
  lda #$20
  sta WOBJSEL
  lda #$10
  sta CGWSEL
  lda #$37
  sta CGADSUB
  stz TS
  A16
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
  lda cam_y+2
  sec
  sbc #16
  sta sh_bg1v
  jsl HdmaBuild
  rtl

; build this frame's tables
HdmaBuild:
  AI16
  ; the strips' vertical parallax (browser: sky −cy×0.05, far −cy×0.15, mid −cy×0.35)
  lda cam_y+2
  ldy #13
  jsr MulF
  sec
  sbc #16
  sta hv_sky
  lda cam_y+2
  ldy #38
  jsr MulF
  clc
  adc #(96 - (16 + 80 - 14))
  sta hv_far
  lda cam_y+2
  ldy #90
  jsr MulF
  sec
  sbc #4
  sta hv_mid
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
  lda hv_sky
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
  lda hv_far
  sta f:hd_bg3+13,x
  A8
  lda #33
  sta f:hd_bg3+15,x
  A16
  lda t0
  sta f:hd_bg3+16,x
  lda hv_far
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
  lda hv_mid
  sta f:hd_bg2+3,x
  A8
  lda #97
  sta f:hd_bg2+5,x
  A16
  lda t0
  sta f:hd_bg2+6,x
  lda hv_mid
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
  lda #(1<<HD_BG3)|(1<<HD_BG2)|(1<<HD_TM)|(1<<HD_BACK)|(1<<HD_WIN)|(1<<HD_COL)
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
  phy
  txy
  lda [grad_p],y
  ply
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
