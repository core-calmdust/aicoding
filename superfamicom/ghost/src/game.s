; GHOST TRAIN (SFC) — the game
.include "data.inc"

; VRAM map (word addresses) — claude/sfc-ghost-spec.md §2
VR_CHR1 = $0000            ; BG1 4bpp tiles (tile n at $0000 + 16n): world
VR_CHR2 = $1000            ; BG2 4bpp tiles (tile n at $1000 + 16n): mid. BG1 and BG2 share one pool of slots
                           ; (slot s at 16s: 1-255 BG1 only; 257-511, 640-703, 768-1023 either; 256 is BG2's blank tile)
VR_MAP2 = $2000            ; BG2 map 64×32 ($2000-$27FF: slots 512-639 are not tiles)
VR_CHR3 = $4000            ; BG3 2bpp tiles: far 1-255, sky 256-447, HUD 448-511
VR_MAP1 = $5000            ; BG1 map 64×32
VR_MAP3 = $5800            ; BG3 map 64×32
VR_OBJ = $6000             ; sprite tiles 0-511 (16 KB)

.segment "BSS"
cam_x: .res 4              ; camera (16.16)
cam_y: .res 4
world_x0: .res 2
hv_sky: .res 2
hv_far: .res 2
hv_mid: .res 2
.segment "CODE"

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
  lda #$03                  ; 8×8 / 16×16 sprites, tiles 0-511 at $6000
  sta OBSEL
  lda #$17                  ; BG1 BG2 BG3 OBJ
  sta TM
  ; the flashlight: colour math (add the fixed colour) only inside window 1
  ; sprites: masked outside both windows (AND), which only happens on the HUD lines (window 2 is the whole width on
  ; the world lines): the HUD's own sprites show through their windows
  lda #$2F
  sta WOBJSEL
  lda #$01
  sta WOBJLOG
  lda #$10
  sta TMW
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
  cpx #6
  bne :+
  lda #0                    ; sky: fixed
  jml LayerScroll
: cpx #0
  bne :+
  lda cam_y+2
  jsl RowWin
  ldx #0
: jsr LayerX
  jml LayerScroll

; LayerX: X = layer×2 (0 world, 2 mid, 4 far) → A = its scroll x at the camera, with the boss loop's offset (ll_xoff:
; the layers run on smoothly when everything slides back laps, boss.s WorldShift)
LayerX:
  .a16
  .i16
  cpx #2
  beq @mid
  bcs @far
  lda cam_x+2
  sec
  sbc world_x0
  bra @off
@mid:
  ldy #90                   ; × 0.35 ≈ 90/256 (the far strip's 0.15 when it is on BG2)
  lda st_flags
  and #4
  beq :+
  ldy #38
: lda cam_x+2
  jsr MulF
  bra @off
@far:
  lda cam_x+2               ; × 0.15 ≈ 38/256
  ldy #38
  jsr MulF
@off:
  clc
  adc ll_xoff,x
  rts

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
  lda #3000                  ; (less what this frame queued already: a stage card's pieces)
  sec
  sbc vq_bytes
  bcs :+
  lda #0
: ldx bo_on                  ; (a boss on: about one column a frame, the work spread out; ≥ the tallest column's
  beq :+                     ; 32 × 32 + 64 bytes so that it always goes in)
  cmp #1100
  bcc :+
  lda #1100
: sta ll_vmax
  ldx #0
  jsl LayerScrollX
  VMARK 58
  ldx #2
  jsl LayerScrollX
  VMARK 59
  ldx #4
  jsl LayerScrollX
  VMARK 60
  ; BG1 scroll: map x = camera - world x0 ; y = -16 (world row 0 on line 16)
  ldx #0
  jsr LayerX
  sta sh_bg1h
  lda cam_y+2               ; (a BG shows row VOFS + 1 on the first line: every VOFS here is one less than the row)
  sec
  sbc #17
  sta sh_bg1v
  jsl HdmaBuild
  rtl

; the bottom HUD colours: CGRAM index, and where the colour is
HUDB_CG: .byte 25, 26, 27, 29, 30
HUDB_SRC: .word hud_bot+2, hud_bot+4, hud_bot+6, hud_bot+10, hud_bot+12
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
  lda st_flags               ; (flag 128: strip row 0 at map row 4, not 2)
  and #128
  beq :+
  lda hv_far
  clc
  adc #16
  sta hv_far
:
  lda st_flags
  and #4
  bne :+
  lda cam_y+2
  ldy #90
  jsr MulF
  sec
  sbc #4
  bra :++
: lda cam_y+2                ; (the far strip on BG2: × 0.15, two lines higher)
  ldy #38
  jsr MulF
  sec
  sbc #6
: sta hv_mid
  ; --- BG3: HUD top 16 lines, sky to the split, far to line 215, HUD bottom
  ldx hd_set
  A8
  lda #16
  sta f:hd_bg3,x
  A16
  lda #256
  sta f:hd_bg3+1,x
  lda #$FFFF
  sta f:hd_bg3+3,x
  ; far: lines 82 .. 214 (133 = 100 + 33): HOFS = cam×0.15, VOFS: map row 12 = strip row 10 → strip y 80 on screen line 16+80-14
  phx
  ldx #4
  jsr LayerX
  plx
  sta t0
  ; sky: lines 16 .. 81 (66 lines), VOFS -16 (flag 128: the far strip there too)
  A8
  lda #66
  sta f:hd_bg3+5,x
  A16
  lda st_flags
  and #128
  beq :+
  lda t0
  sta f:hd_bg3+6,x
  lda hv_far
  bra :++
: lda #0
  sta f:hd_bg3+6,x
  lda hv_sky
: dec a
  sta f:hd_bg3+8,x
  A8
  lda #100
  sta f:hd_bg3+10,x
  A16
  lda t0
  sta f:hd_bg3+11,x
  lda hv_far
  dec a
  sta f:hd_bg3+13,x
  A8
  lda #33
  sta f:hd_bg3+15,x
  A16
  lda t0
  sta f:hd_bg3+16,x
  lda hv_far
  dec a
  sta f:hd_bg3+18,x
  ; HUD bottom
  A8
  lda #9
  sta f:hd_bg3+20,x
  A16
  lda #256
  sta f:hd_bg3+21,x
  lda #.loword(16 - 216 - 1)
  sta f:hd_bg3+23,x
  A8
  lda #0
  sta f:hd_bg3+25,x
  A16
  jsl TutHdmaL               ; (the tutorial's clear banner: tut.s)
  ; --- BG2: mid strip, HOFS cam×0.35, VOFS: strip row y on line 16 + y - 12 → VOFS = -4 (set at NMI)
  ldx #2
  jsr LayerX
  sta sh_bg2h
  lda hv_mid
  dec a
  sta sh_bg2v
  ldx hd_set
  ; --- the bottom HUD row's colours (BG3 palettes 6-7), written on lines 200-204
  A8
  lda #100
  sta f:hd_bg2,x
  sta f:hd_bg2+5,x
  lda #24
  sta f:hd_bg2+1,x
  sta f:hd_bg2+2,x
  sta f:hd_bg2+6,x
  sta f:hd_bg2+7,x
  A16
  lda #0
  sta f:hd_bg2+3,x
  sta f:hd_bg2+8,x
  txa
  clc
  adc #10
  tax
  ldy #0
@hc: A8
  lda #1
  sta f:hd_bg2,x
  lda HUDB_CG,y
  sta f:hd_bg2+1,x
  sta f:hd_bg2+2,x
  A16
  phx
  tya
  asl
  tax
  lda HUDB_SRC,x
  tax
  lda a:0,x
  plx
  sta f:hd_bg2+3,x
  txa
  clc
  adc #5
  tax
  iny
  cpy #5
  bne @hc
  A8
  lda #0
  sta f:hd_bg2,x
  A16
  ldx hd_set
  A8
  ; --- TM: the HUD lines show BG3, and the sprites where window 2 / 1 let them (the lives, the bottom icons)
  lda #8
  sta f:hd_tm,x
  sta f:hd_tm+2,x
  lda #$14
  sta f:hd_tm+1,x
  lda #$04
  sta f:hd_tm+3,x
  lda #127
  sta f:hd_tm+4,x
  lda #$17
  sta f:hd_tm+5,x
  lda #72
  sta f:hd_tm+6,x
  lda #$17
  sta f:hd_tm+7,x
  lda #9
  sta f:hd_tm+8,x
  lda #$14
  sta f:hd_tm+9,x
  lda #0
  sta f:hd_tm+10,x
  ; --- window 2: the lives (top lines 0-7), all the world lines, the speed and the route (bottom)
  lda #8
  sta f:hd_win2,x
  sta f:hd_win2+3,x
  lda #HUD_LVX
  sta f:hd_win2+1,x
  lda #HUD_LVX+44
  sta f:hd_win2+2,x
  lda #255
  sta f:hd_win2+4,x
  lda #0
  sta f:hd_win2+5,x
  lda #127
  sta f:hd_win2+6,x
  lda #72
  sta f:hd_win2+9,x
  lda #0
  sta f:hd_win2+7,x
  sta f:hd_win2+10,x
  lda #255
  sta f:hd_win2+8,x
  sta f:hd_win2+11,x
  lda #9
  sta f:hd_win2+12,x
  lda #HUD_SPX
  sta f:hd_win2+13,x
  lda #HUD_PRX+26
  sta f:hd_win2+14,x
  lda #0
  sta f:hd_win2+15,x
  A16
  ; --- backdrop: the sky's colour per line (line 16 + y), black on the HUD lines
  jsr BackBuild
  lda #(1<<HD_BG3)|(1<<HD_HUD)|(1<<HD_TM)|(1<<HD_BACK)|(1<<HD_WIN)|(1<<HD_COL)|(1<<HD_WIN2)
  sta hdma_on
  rtl

; backdrop table: indirect HDMA into the stage's GRAD data (black, the separator, a colour a sky row): 16 HUD lines
; black, 199 world lines of sky from row 16 + hv_sky on, the separator line, 8 lines black
BackBuild:
  .a16
  .i16
  ldx hd_set
  lda hv_sky
  clc
  adc #16
  bpl :+
  lda #0
: cmp #41
  bcc :+
  lda #41
: asl
  asl
  clc
  adc #8
  adc grad_p
  sta t0
  A8
  lda #16
  sta f:hd_back,x
  lda #$80|127
  sta f:hd_back+3,x
  lda #$80|72
  sta f:hd_back+6,x
  lda #1
  sta f:hd_back+9,x
  lda #8
  sta f:hd_back+12,x
  lda #0
  sta f:hd_back+15,x
  A16
  lda grad_p
  sta f:hd_back+1,x
  sta f:hd_back+13,x
  clc
  adc #4
  sta f:hd_back+10,x
  lda t0
  sta f:hd_back+4,x
  clc
  adc #127*4
  sta f:hd_back+7,x
  rts
