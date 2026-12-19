; GHOST TRAIN (SFC) — the mode select: the park's ticket booth (bitbox/games/ghost/select.js, js/modesel.js;
; claude/sfc-ghost-spec.md §17b). The browser's screen captured (tools/extract-select.js) and packed (tools/select.js):
;   BG2   the booth, the sign, the peep-show: one map, and runs of map cells per track: the bulbs (24 phases of 4 frames),
;         the hint (the same phases; gone once chosen), the curtains (19 states), the plate (the mode's name)
;   BG1   the three tickets (64 × 32 map: the right half empty, for the slides): off always there, the chosen one's look
;         (on, punched, torn) in two slots of tiles; each ticket's band of lines scrolled by HDMA (channel 1): the
;         entry's slide, the pop on a new choice, the others leaving and the torn one's flight on the go
;   OBJ   Stella, the peep-show's ride (a loop of SL_T frames a mode), the conductor and the stub, the shine on the
;         chosen ticket, the best's digits and the continues, the time's clock
;   the beam: the game's flashlight (beam.s BeamBuild through StoryBeam, st_sel) in window 1 and inside window 2 (the
;         peep-show's window, which also hides BG1: the tickets pass under the peep-show)
; Code in bank $83 (CODE3), data bank $80. SelectRun's contract is the old MenuSelect's: A = 1 with gm set, or 0 on B.

VS_SM2 = $5000               ; VRAM (words): BG2's map, BG1's (64 × 32), the sprites' tiles
VS_SM1 = $5400
VS_SOBJ = $6000
SL_VX = 180                  ; the peep-show's window on screen (x, inclusive right)
SL_VR = 249
SL_TB = SL_PH & $FF0000     ; (the runs' tables: one bank)
SL_PB = SL_BEST & $FF0000   ; (the placed pictures': one bank)
SL_GOLEN = 52                ; goLen (select.js)
SL_TIME = 20*60              ; the time to choose

SLR = STR+160                ; (story.s's area: never at the same time)
sl_t = SLR                   ; frames
sl_sel = SLR+2               ; the row chosen (0 EASY, 1 NORMAL, 2 ARCADE, 3 the tutorial)
sl_old = SLR+4               ; the row before
sl_from = SLR+6              ; the cursor's y (rows × 32) when the choice changed
sl_since = SLR+8             ; frames since (to 255)
sl_go = SLR+10               ; the go's frame (0 not yet)
sl_clk = SLR+12              ; the clock's frames
sl_frc = SLR+14              ; the time ran out
sl_ph = SLR+16               ; the bulbs' phase on screen
sl_cu = SLR+18               ; the curtains' state on screen
sl_onr = SLR+20              ; the row whose look 'on' is on screen
sl_cur = SLR+22              ; the cursor's y now (rows × 32)
sl_pl = SLR+24               ; the plate on screen
sl_ride = SLR+26             ; the ride's frame
sl_gj = SLR+28               ; the go's next job (tiles, maps)
sl_br = SLR+30               ; the brightness
sl_cn = SLR+32               ; the continues shown
sl_dn = SLR+34               ; the best's digits shown (6-8)
sl_bsy = SLR+36              ; this frame's VRAM queue is full enough
sl_vy = SLR+38               ; the chosen ticket's lift (the flight)
sl_dx = SLR+40               ; per row its slide (4 words)
sl_dg = SLR+48               ; the best's digits, the highest first (8 words)
sl_i0 = SLR+64               ; scratch (the best's, the clock's)
sl_i1 = SLR+66
sl_i2 = SLR+68
sl_i3 = SLR+70
sl_i4 = SLR+72
sl_i5 = SLR+74

.segment "HIBSS"
st_sel: .res 2               ; the beam's shapes from the select's tables (StoryBeam)

.segment "CODE3"

; ---- SelectRun (StoryAttract): the select until a mode is chosen (A = 1, gm) or B (A = 0) ----
SelectRun:
  AI16
  jsr SlLoad
@f: jsr SlStep
  cmp #0
  bne @end
  jsr SlDraw
  lda f:sl_t
  cmp #1
  bne :+
  jsl ScreenOn
  AI16
  lda #(1<<HD_BG3)|(1<<HD_WIN)|(1<<HD_COL)
  sta hdma_on
: lda f:sl_br
  sta sh_inidisp
  jsl WaitFrame
  AI16
  bra @f
@end: pha
  jsr SlOff
  pla
  cmp #1
  bne @b
  lda f:sl_sel
  cmp #3
  bne :+
  rtl                        ; (A = 3: the tutorial)
: tax
  lda f:SEL_ROW,x
  and #$FF
  sta f:gm
  lda #1
  rtl
@b: lda #0
  rtl

; the select's end: forced blank, the story's and the game's set-up comes back (StLoad / VideoInit)
SlOff:
  .a16
  .i16
  jsl ScreenOff
  lda #0
  sta f:st_on
  sta f:st_sel
  jsl HdmaInit
  jsl OamClear
  stz vq_n
  stz vq_bytes
  stz cg_n
  A8
  stz W12SEL
  stz TMW
  stz WOBJLOG
  A16
  rts

; ---- SlLoad: VRAM, CGRAM, registers in a forced blank; the last mode chosen ----
SlLoad:
  .a16
  .i16
  jsl ScreenOff
  lda #0
  ldx #0
: sta f:SLR,x
  inx
  inx
  cpx #96
  bne :-
  lda #$FFFF
  sta f:st_shape
  sta f:st_lm
  lda #1
  sta f:st_on
  sta f:st_sel
  lda #(VS_SM1 >> 8) | 1
  sta f:st_bg1sc
  jsl HdmaInit
  A8
  lda #<BG1HOFS              ; channel 1: BG1's scroll a line (the tickets' bands)
  sta $4311
  A16
  jsl OamClear
  stz vq_n
  stz vq_bytes
  stz cg_n
  stz hd6_want
  stz hd6_show
  stz sh_bg1h
  stz sh_bg1v
  stz sh_bg2h
  stz sh_bg2v
  ; the last mode chosen (gm 0 NORMAL, 1 EASY, 2 ARCADE → rows 1, 0, 2); never played nor the tutorial done: the
  ; tutorial (game.js selectMode)
  lda f:SRAM+SR_GM
  and #$FF
  cmp #3
  bcc :+
  lda #0
: tax
  lda f:SEL_ROW,x
  and #$FF
  tax
  lda f:SRAM+SR_PLAYS
  bne :+
  lda f:SRAM+SR_TUT
  and #$FF
  bne :+
  ldx #3
: txa
  sta f:sl_sel
  sta f:sl_old
  sta f:sl_pl
  jsr SlX32
  sta f:sl_from
  sta f:sl_cur
  lda #255
  sta f:sl_since
  lda #18
  sta f:sl_cu
  lda #4
  sta f:sl_onr
  ; VRAM all clear
  A8
  lda #$80
  sta VMAIN
  ldx #0
  stx VMADDL
  lda #$09
  sta DMAP0
  lda #<VMDATAL
  sta BBAD0
  ldx #.loword(Zero)
  stx A1T0L
  lda #^Zero
  sta A1B0
  ldx #0
  stx DAS0L
  lda #1
  sta MDMAEN
  A16
  ; the BG tiles, the maps, the sprites' tiles, the colours
  lda #^SL_BGT
  sta t7
  lda #0
  ldx #.loword(SL_BGT)
  ldy #SL_BGN*32
  jsl LzVram
  lda #^SL_M2
  sta t7
  lda #VS_SM2
  ldx #.loword(SL_M2)
  ldy #28*64
  jsl LzVram
  lda #^SL_M1
  sta t7
  lda #VS_SM1
  ldx #.loword(SL_M1)
  ldy #28*64
  jsl DmaVram
  lda #^SL_OBJT
  sta t7
  lda #VS_SOBJ
  ldx #.loword(SL_OBJT)
  ldy #SL_OBJN*32
  jsl LzVram
  lda #^SL_CG
  sta t7
  lda #0
  ldx #.loword(SL_CG)
  ldy #512
  jsl DmaCgram
  ; the chosen ticket, the plate, the best
  jsr SlTk
  lda f:sl_sel
  jsr SlPlate
  jsl VqFlush
  stz vq_n
  stz vq_bytes
  ; the registers
  A8
  lda #$01
  sta BGMODE
  stz MOSAIC
  lda #(VS_SM1 >> 8) | 1
  sta BG1SC
  lda #(VS_SM2 >> 8)
  sta BG2SC
  stz BG12NBA
  lda #$03
  sta OBSEL
  lda #$13                   ; BG1, BG2, OBJ
  sta TM
  stz TS
  lda #$01                   ; BG1 hidden in window 2 (the peep-show)
  sta TMW
  stz TSW
  lda #$08
  sta W12SEL
  stz W34SEL
  stz WBGLOG
  lda #$A0                   ; colour math (the beam) inside window 1 and window 2
  sta WOBJSEL
  lda #$04
  sta WOBJLOG
  lda #SL_VX
  sta WH2
  lda #SL_VR
  sta WH3
  lda #$10
  sta CGWSEL
  lda #$37
  sta CGADSUB
  A16
  rts

; A = a row → A = row × 32
SlX32:
  .a16
  asl
  asl
  asl
  asl
  asl
  rts

; ---- SlStep (stepSelect): → A = 0 on, 1 the mode chosen (the go played), 2 B ----
SlStep:
  .a16
  .i16
  lda f:sl_t
  inc a
  sta f:sl_t
  lda f:sl_since
  cmp #255
  bcs :+
  inc a
  sta f:sl_since
: lda f:sl_ride
  inc a
  cmp #SL_T
  bcc :+
  lda #0
: sta f:sl_ride
  lda f:sl_go
  beq @ch
  inc a
  sta f:sl_go
  cmp #SL_GOLEN+1
  bcs @pick
  cmp #11
  bcc @on
  lda pad_new
  and #PAD_B|PAD_START
  bne @pick
@on: lda #0
  rts
@pick: lda #1
  rts
@ch: ; the clock: 20 s, ticking over the last 5; at 0 the row under the cursor is taken
  lda f:sl_clk
  inc a
  sta f:sl_clk
  cmp #SL_TIME
  bcc :+
  lda #1
  sta f:sl_go
  sta f:sl_frc
  SFX SFX_COIN
  lda #0
  rts
: lda #SL_TIME
  sec
  sbc f:sl_clk
  cmp #301
  bcs @in
  ldx #60
  jsl SlMod
  cmp #0
  bne @in
  SFX SFX_TICK
@in: lda f:sl_sel
  sta t3
  lda pad_new
  and #PAD_UP|PAD_LEFT
  beq :+
  lda f:sl_sel
  clc
  adc #3
  jsr SlMod4
  sta f:sl_sel
: lda pad_new
  and #PAD_DOWN|PAD_RIGHT
  beq :+
  lda f:sl_sel
  inc a
  jsr SlMod4
  sta f:sl_sel
: lda f:sl_sel
  cmp t3
  beq @a
  lda t3
  sta f:sl_old
  lda f:sl_cur
  sta f:sl_from
  lda #0
  sta f:sl_since
  SFX SFX_MOVE
@a: lda pad_new
  and #PAD_B|PAD_START
  beq @b
  lda f:sl_t
  cmp #7
  bcc @b
  lda #1
  sta f:sl_go
  SFX SFX_COIN
  lda #0
  rts
@b: lda pad_new
  and #PAD_A
  beq :+
  lda #2
  rts
: lda #0
  rts
SlMod4:
  .a16
  and #3
  rts
; A mod X (A, X < 32768)
SlMod:
  .a16
  stx t0
: cmp t0
  bcc :+
  sbc t0
  bra :-
: rtl

; ---- SlDraw (drawSelect): the brightness, the scrolls, the tracks, the sprites, the beam ----
SlDraw:
  .a16
  .i16
  stz vq_n
  stz vq_bytes
  lda #0
  sta f:sl_bsy
  ; the brightness: the entry's fade, the go's dark
  lda f:sl_go
  beq :+
  tax
  lda f:SL_DIM,x
  and #$FF
  bra :++
: lda f:sl_t
  cmp #15
  bcc :+
  lda #15
: sta f:sl_br
  ; the cursor: from where it was to the row over 8 frames (out)
  lda f:sl_sel
  jsr SlX32
  sta t1
  lda f:sl_since
  cmp #8
  bcs @cd
  tax
  lda f:SL_OUT,x
  and #$FF
  sta t2
  lda t1
  sec
  sbc f:sl_from
  php
  bpl :+
  eor #$FFFF
  inc a
: A8
  sta WRMPYA
  lda t2
  sta WRMPYB
  nop
  nop
  nop
  nop
  A16
  lda RDMPYL
  xba
  and #$FF
  plp
  bpl :+
  eor #$FFFF
  inc a
: clc
  adc f:sl_from
  sta t1
@cd: lda t1
  sta f:sl_cur
  jsr SlScroll
  jsr SlTracks
  jsr SlSprites
  jsl BeamBuild
  rts

; the rows' slides (the entry, the pop, the go) → sl_dx, sl_vy; channel 1's table (BG1HOFS, BG1VOFS a band)
SlScroll:
  .a16
  .i16
  lda #0
  sta f:sl_vy
  ldy #0
@r: tya
  asl
  asl
  asl
  asl
  asl
  clc
  adc f:sl_t                 ; (the entry: t < 32)
  tax
  lda #0
  pha
  lda f:sl_t
  cmp #32
  bcs :+
  lda f:SL_EN,x
  and #$FF
  sta 1,s
: tya
  cmp f:sl_sel
  bne @oth
  lda f:sl_since             ; the chosen: the pop
  cmp #16
  bcs @np
  tax
  lda f:SL_POP,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc 1,s
  sta 1,s
@np:
  lda f:sl_go                ; the flight
  beq @set
  tax
  lda f:SL_FLX,x
  and #$FF
  clc
  adc 1,s
  sta 1,s
  lda f:SL_FLY,x
  and #$FF
  sta f:sl_vy
  bra @set
@oth: lda f:sl_go             ; the others leave
  beq @set
  tax
  lda f:SL_SLD,x
  and #$FF
  clc
  adc 1,s
  sta 1,s
@set: tya
  asl
  tax
  pla
  sta f:sl_dx,x
  iny
  cpy #4
  beq :+
  jmp @r
:
  ; the table: top 48 lines, the four bands of 32, the rest 48. The chosen one's band moves up with its lift (its
  ; ticket's lines shown from the map's, the others' bands empty by then): the band above gives it vy lines, the band
  ; below takes them
  lda #48
  sta f:sl_i0
  sta f:sl_i5
  lda #32
  sta f:sl_i1
  sta f:sl_i2
  sta f:sl_i3
  sta f:sl_i4
  lda f:sl_sel
  asl
  tax
  lda f:sl_i0,x
  sec
  sbc f:sl_vy
  sta f:sl_i0,x
  lda f:sl_i0+4,x
  clc
  adc f:sl_vy
  sta f:sl_i0+4,x
  ldx hd_set
  ldy #8                     ; (8: no slide)
  lda f:sl_i0
  jsr @ent
  ldy #0
  lda f:sl_i1
  jsr @ent
  ldy #2
  lda f:sl_i2
  jsr @ent
  ldy #4
  lda f:sl_i3
  jsr @ent
  ldy #6
  lda f:sl_i4
  jsr @ent
  ldy #8
  lda f:sl_i5
  jsr @ent
@end: A8
  lda #0
  sta f:hd_bg3,x
  A16
  rts
; an entry: A lines, Y the row × 2 (8: none) → X past it
@ent: A8
  sta f:hd_bg3,x
  A16
  cpy #8
  bcc @sl
  lda #0                     ; (no slide; once the others are gone the empty half: the chosen one's lines below it)
  sta f:hd_bg3+3,x
  lda f:sl_go
  cmp #22
  lda #0
  bcc :+
  lda #256
: sta f:hd_bg3+1,x
  bra @e2
@sl:
: phx
  tyx
  lda f:sl_dx,x
  plx
  eor #$FFFF
  inc a
  and #$1FF
  sta f:hd_bg3+1,x
  tya
  lsr
  cmp f:sl_sel
  bne :+
  lda f:sl_vy
  bra :++
: lda #0
: sta f:hd_bg3+3,x
@e2: inx
  inx
  inx
  inx
  inx
  rts

; ---- the tracks: the tickets' looks, the bulbs and the hint, the curtains, the plate ----
SlTracks:
  .a16
  .i16
  jsr SlTk
  ; the plate (and the best, the continues)
  lda f:sl_sel
  cmp f:sl_pl
  beq :+
  sta f:sl_pl
  jsr SlPlate
: ; the curtains: since 0-17 swishing, 18 at rest (whole states)
  lda f:sl_since
  cmp #18
  bcc :+
  lda #18
: cmp f:sl_cu
  beq :+
  sta f:sl_cu
  ldx #.loword(SL_CU)
  jsr SlRunsAt
: ; the hint goes on the go
  lda f:sl_go
  cmp #1
  bne :+
  lda #.loword(SL_HG)
  sta p0
  lda #^SL_HG
  sta p0+2
  jsr SlRuns
: ; the bulbs: a phase each 4 frames (a step a frame while the queue is free: the runs are from the phase before)
  lda f:sl_bsy
  bne @d
  lda f:sl_t
  lsr
  lsr
  ldx #24
  jsl SlMod
  cmp f:sl_ph
  beq @d
  lda f:sl_ph
  inc a
  cmp #24
  bcc :+
  lda #0
: sta f:sl_ph
  pha
  ldx #.loword(SL_PH)
  jsr SlRunsAt
  lda f:sl_go
  bne @x
  pla
  ldx #.loword(SL_HI)
  jmp SlRunsAt
@x: pla
@d: rts

; A = the entry, X = a table of 3-byte pointers (bank ^SL_PH: the tables are together) → its runs pushed
SlRunsAt:
  .a16
  .i16
  sta t0
  asl
  adc t0
  stx t0
  clc
  adc t0
  tax
  lda f:SL_TB,x
  sta p0
  lda f:SL_TB+1,x
  sta p0+1
  ; (fall through)
; p0 = runs: n, then n × (map cell u16, k, k entries) → BG2's map
SlRuns:
  .a16
  .i16
  lda [p0]
  and #$FF
  beq @d
  sta t4
  lda p0+2
  and #$FF
  sta t7
  lda #$80
  sta t6
  ldy #1
@r: lda [p0],y
  clc
  adc #VS_SM2
  sta t5
  iny
  iny
  lda [p0],y
  and #$FF
  asl
  sta t3                     ; bytes
  iny
  tya
  clc
  adc p0
  tax
  phy
  lda t5
  ldy t3
  jsl VqPush
  ply
  tya
  clc
  adc t3
  tay
  dec t4
  bne @r
@d: rts

; the tickets' looks (BG1): the chosen one's 'on' (its tiles to slot A, the row before back to 'off'); on the go the
; punched look (slot B, its map at go 7), the torn one (slot A, its map at go 17)
SlTk:
  .a16
  .i16
  lda f:sl_onr
  cmp f:sl_sel
  beq @go
  cmp #4
  bcs :+
  jsr SlRowAddr              ; the row before: off
  sta t5
  lda f:sl_onr
  jsr SlX256
  clc
  adc #.loword(SL_M1)+6*64
  tax
  lda #^SL_M1
  sta t7
  lda #$80
  sta t6
  lda t5
  ldy #256
  jsl VqPush
: lda f:sl_sel
  sta f:sl_onr
  ldx #0
  jsr SlLook
  lda #1
  sta f:sl_bsy
  rts
@go: lda f:sl_go
  beq @d
  lda f:sl_gj
  cmp #4
  bcs @d
  asl
  tax
  lda f:sl_go
  cmp f:SL_GJT,x
  bcc @d
  lda f:sl_gj
  inc a
  sta f:sl_gj
  dec a
  asl
  tax
  jmp (.loword(@j),x)
@j: .word .loword(@j0), .loword(@j1), .loword(@j2), .loword(@j3)
@j0: ldx #1                   ; punched: tiles
  jmp SlLookT
@j1: ldx #1                   ;   its map
  jmp SlLookM
@j2: ldx #2                   ; torn: tiles
  jmp SlLookT
@j3: ldx #2
  jmp SlLookM
@d: rts
SL_GJT: .word 1, 7, 8, 17

; X = the look (0 on, 1 punched, 2 torn) of the chosen row → p1 = its record (n, the map, the tiles); the
; tutorial's on and punched once its lessons are done: entries 12, 13 (the check on its stub)
SlLookP:
  .a16
  .i16
  stx t0
  lda f:sl_sel
  sta t1
  asl
  adc t1
  adc t0                     ; row × 3 + look
  sta t0
  cmp #9
  beq :+
  cmp #10
  bne @lk
: lda f:SRAM+SR_TUT
  and #$FF
  beq @lk
  lda t0
  clc
  adc #3
  sta t0
@lk: lda t0
  asl
  adc t0
  tax
  lda f:SL_TK,x
  sta p1
  lda f:SL_TK+1,x
  sta p1+1
  rts
; its tiles (the slot: A for on and torn, B for punched) and its map
SlLook:
  .a16
  phx
  jsr SlLookT
  plx
  jmp SlLookM
SlLookT:
  .a16
  .i16
  phx
  jsr SlLookP
  lda p1+2
  and #$FF
  sta t7
  lda #$80
  sta t6
  lda [p1]
  beq @n
  asl
  asl
  asl
  asl
  asl
  tay
  lda p1
  clc
  adc #258
  tax
  pla
  cmp #1
  beq :+
  lda #SL_ONS*16
  bra :++
: lda #SL_GOS*16
: jsl VqPush
  lda #1
  sta f:sl_bsy
  rts
@n: plx
  rts
SlLookM:
  .a16
  .i16
  jsr SlLookP
  lda p1+2
  and #$FF
  sta t7
  lda #$80
  sta t6
  lda f:sl_sel
  jsr SlRowAddr
  ldx p1
  inx
  inx
  ldy #256
  jsl VqPush
  lda #1
  sta f:sl_bsy
  rts
; A = a row → A = its first map word in BG1's map (rows 6 + 4r)
SlRowAddr:
  .a16
  jsr SlX256
  lsr
  clc
  adc #VS_SM1+6*32
  rts
; A = a row → A × 256
SlX256:
  .a16
  xba
  and #$FF00
  rts

; the plate of row A (BG2's runs), and the best's digits and the continues of its mode (shown by SlSprites)
SlPlate:
  .a16
  .i16
  pha
  ldx #.loword(SL_PL)
  jsr SlRunsAt
  pla
  cmp #3
  bcc :+
  rts                        ; (the tutorial: NEW! / CLEARED!, SlSprites)
: tax
  lda f:SEL_ROW,x
  and #$FF
  pha
  sta t0                     ; its board: SR_BD + gm × 80; the best's 8 BCD digits at +4
  asl
  asl
  adc t0
  asl
  asl
  asl
  asl
  tax
  lda f:SRAM+SR_BD+4,x
  sta t1
  lda f:SRAM+SR_BD+6,x
  sta t2
  ldx #14                    ; digit 0 the lowest .. 7
: lda t1
  and #$0F
  sta f:sl_dg,x
  lsr t2
  ror t1
  lsr t2
  ror t1
  lsr t2
  ror t1
  lsr t2
  ror t1
  dex
  dex
  bpl :-
  ; the digits shown: 6 at least (D.num), more when the best has them
  lda #6
  sta f:sl_dn
  lda f:sl_dg
  beq :+
  lda #8
  sta f:sl_dn
  bra :++
: lda f:sl_dg+2
  beq :+
  lda #7
  sta f:sl_dn
: ; the continues: EASY 2, else 1 + plays / 3 (at most 2)
  pla
  cmp #GM_EASY
  beq @two
  lda f:SRAM+SR_PLAYS
  cmp #3
  lda #1
  bcc :+
@two: lda #2
: sta f:sl_cn
  rts

; ---- the sprites, top first: the clock, the best and the continues, the ride, the go's (conductor, PUNCH!, stub),
; Stella, the shine ----
SlSprites:
  .a16
  .i16
  jsl OamBegin
  AI16
  lda #$2000
  sta t2
  lda #256
  sta t3
  jsr SlClock
  lda f:sl_pl
  cmp #3
  bcc @bst
  ; the tutorial: NEW! flashing ('l' / 'm' each 16 frames), CLEARED! once done
  lda f:SRAM+SR_TUT
  and #$FF
  beq :+
  lda #2
  bra :++
: lda f:sl_t
  lsr
  lsr
  lsr
  lsr
  and #1
: ldx #.loword(SL_NW)
  jsr SlPlaced
  jmp @ride
@bst: ; the best: its digits from the left (the highest), 8 px apart
  lda f:sl_dn
  sta f:sl_i0                ; digits left
  lda #8
  sec
  sbc f:sl_dn
  asl
  sta f:sl_i1                ; the first digit's index × 2
  lda #0
  sta f:sl_i2                ; its place
@bd: lda f:sl_i1
  tax
  lda f:sl_dg,x
  sta t0
  asl
  adc t0
  asl
  tax
  lda f:SL_BEST+2,x
  clc
  adc f:sl_i2
  sta t0
  lda f:SL_BEST+4,x
  sta t1
  lda f:SL_BEST,x
  jsr SlPic
  lda f:sl_i2
  clc
  adc #8
  sta f:sl_i2
  lda f:sl_i1
  inc a
  inc a
  sta f:sl_i1
  lda f:sl_i0
  dec a
  sta f:sl_i0
  bne @bd
  lda f:sl_cn
  ldx #.loword(SL_CONT)
  jsr SlPlaced
@ride: ; the ride: the old one until the curtains shut
  lda f:sl_since
  cmp #9
  lda f:sl_sel
  bcs :+
  lda f:sl_old
: jsr SlRide
  ; the go
  lda f:sl_go
  beq :+
  jsr SlGo
: ; Stella
  lda f:sl_t
  cmp #8
  bcc :+
  jsr SlStella
: jsr SlShine
  jsl OamEnd
  rts

; A = an index into the placed pictures at X (bank ^SL_BEST): (picture, x, y) → drawn
SlPlaced:
  .a16
  .i16
  sta t0
  asl
  adc t0
  asl
  stx t0
  clc
  adc t0
  tax
  lda f:SL_PB+2,x
  sta t0
  lda f:SL_PB+4,x
  sta t1
  lda f:SL_PB,x
  jmp SlPic

;the clock (BBSel.clock, small): not once chosen (but when the time ran out)
SlClock:
  .a16
  .i16
  lda f:sl_go
  beq :+
  lda f:sl_frc
  bne :+
  rts
: lda #SL_TIME
  sec
  sbc f:sl_clk
  bpl :+
  lda #0
: sta f:sl_i0                ; f: the frames left
  ldx #0                     ; sec = ceil(f / 60), f % 60
: cmp #60
  bcc :+
  sbc #60
  inx
  bra :-
: sta f:sl_i1
  cmp #0
  beq :+
  inx
: txa
  sta f:sl_i2
  lda #0                     ; the colours: 0 'm', 10 'p' (the last 5)
  cpx #6
  bcs :+
  lda #10
: sta f:sl_i3
  lda #0                     ; the shake: the last 5, f > 0, f % 60 > 50
  sta f:sl_i4
  lda f:sl_i3
  beq :+
  lda f:sl_i0
  beq :+
  lda f:sl_i1
  cmp #51
  bcc :+
  lda #1
  sta f:sl_i4
: ; the bar: round(SL_BARW f / SL_TIME) (BBSel.clock's), in its colour
  lda f:sl_i0
  beq @nb
  sta t0
  ldx #SL_BARW
  lda #SL_TIME/2
: clc
  adc t0
  dex
  bne :-
  ldx #0
: cmp #SL_TIME
  bcc :+
  sbc #SL_TIME
  inx
  bra :-
: txa
  beq @nb
  pha
  lda f:sl_i3
  beq :+
  lda #SL_BARW+1
: clc
  adc 1,s
  asl
  tax
  pla
  lda #SL_BARX
  sta t0
  lda #SL_BARY
  sta t1
  lda f:SL_BAR,x
  jsr SlPic
@nb: ; the digits: tens, ones
  lda f:sl_i2
  ldx #0
: cmp #10
  bcc :+
  sbc #10
  inx
  bra :-
: pha
  txa
  clc
  adc f:sl_i3
  ldx #.loword(SL_CKL)
  jsr @put
  pla
  clc
  adc f:sl_i3
  ldx #.loword(SL_CKR)
  jsr @put
  lda #0
  ldx #.loword(SL_CKB)
  jmp SlPlaced
; A = the picture's index at X: drawn, shaken
@put: sta t0
  asl
  adc t0
  asl
  stx t0
  clc
  adc t0
  tax
  lda f:SL_PB+2,x
  clc
  adc f:sl_i4
  sta t0
  lda f:SL_PB+4,x
  sta t1
  lda f:SL_PB,x
  jmp SlPic

; the ride of mode A: frame sl_ride's pictures; its beam (st_shape, st_m, st_lx, st_ly)
SlRide:
  .a16
  .i16
  sta t0
  asl
  adc t0
  tax
  lda f:SL_RIDE,x
  sta p1
  lda f:SL_RIDE+1,x
  sta p1+1
  lda f:sl_ride
  sta t0
  asl
  adc t0
  tay
  lda [p1],y
  tax
  iny
  lda [p1],y
  stx p1
  sta p1+1
  lda [p1]
  and #$FF
  sta t4
  ldy #1
  lda [p1],y
  sta f:st_shape
  ldy #3
  lda [p1],y
  and #$FF
  sta f:st_m
  ldy #4
  lda [p1],y
  sta f:st_lx
  ldy #6
  lda [p1],y
  sta f:st_ly
  ldy #8
  ; (fall through)
; t4 placed pictures at [p1],y (picture u16, x s16, y s16) → drawn
SlList:
  .a16
  .i16
  lda t4
  beq @d
@l: lda [p1],y
  pha
  iny
  iny
  lda [p1],y
  sta t0
  iny
  iny
  lda [p1],y
  sta t1
  iny
  iny
  pla
  phy
  ldy t4
  phy
  jsr SlPic
  ply
  sty t4
  ply
  dec t4
  bne @l
@d: rts

; the go's frame: the conductor, PUNCH!, the falling stub (SL_GO: mode, frame go − 1)
SlGo:
  .a16
  .i16
  lda f:sl_go
  cmp #SL_GT+1
  bcc :+
  rts
: lda f:sl_sel
  sta t0
  asl
  adc t0
  tax
  lda f:SL_GO,x
  sta p1
  lda f:SL_GO+1,x
  sta p1+1
  lda f:sl_go
  dec a
  sta t0
  asl
  adc t0
  tay
  lda [p1],y
  tax
  iny
  lda [p1],y
  stx p1
  sta p1+1
  lda [p1]
  and #$FF
  sta t4
  ldy #1
  jmp SlList

; Stella: standing, jumping (moving: since < 8, or the go), cheering (the go, (go >> 3) & 1)
SlStella:
  .a16
  .i16
  ldx #0
  lda #0
  pha                        ; her lift
  lda f:sl_go
  beq @ng
  tax
  lda f:SL_GOY,x
  and #$FF
  sta 1,s
  txa
  and #8
  beq :+
  ldx #12
  bra @p
: ldx #6
  bra @p
@ng: lda f:sl_since
  cmp #8
  bcs @p
  tax
  lda f:SL_HOP,x
  and #$FF
  sta 1,s
  ldx #6
@p: lda f:SL_STI+2,x
  sta t0
  lda f:sl_cur
  sec
  sbc #32                    ; (captured on row 1)
  clc
  adc f:SL_STI+4,x
  sec
  sbc 1,s
  sta t1
  pla
  lda f:SL_STI,x
  jmp SlPic

; the shine on the chosen ticket (modesel.js shine, per 110): its box at the ticket's slide; torn: the body's box
SlShine:
  .a16
  .i16
  lda #SL_VX-6               ; (the tickets pass under the peep-show)
  sta t3
  lda f:sl_t
  ldx #110
  jsl SlMod
  asl
  tax
  lda f:sl_sel
  asl
  tay
  lda f:sl_go
  cmp #17
  bcs @torn
  lda #30
  sta t0
  lda f:SL_SHW,x
  bra @p
@torn: lda #48
  sta t0
  lda f:SL_SHT,x
@p: cmp #$FFFF
  beq @d
  pha
  tyx
  lda f:sl_dx,x
  clc
  adc t0
  sta t0
  lda f:sl_sel
  jsr SlX32
  clc
  adc #52
  sec
  sbc f:sl_vy
  sta t1
  pla
  jsr SlPic
@d: lda #256
  sta t3
  rts

; ---- SlPic: A = a picture (SL_IMG), t0 = x, t1 = y (its top left), t2 = OR'd into the attributes (the priority),
; t3 = pieces at x ≥ t3 left out → its 8 × 8 pieces into OAM. Keeps t0-t4; uses t5-t7, p2 ----
SlPic:
  .a16
  .i16
  sta p2
  asl
  adc p2
  tax
  lda f:SL_IMG,x
  sta p2
  lda f:SL_IMG+1,x
  sta p2+1
  lda [p2]
  and #$FF
  bne :+
  rts
: sta t5
  ldy #1
@l: lda [p2],y               ; x = t0 + dx (stored + 8): shown for -7 .. min(255, t3 - 1)
  and #$FF
  clc
  adc t0
  sec
  sbc #8
  sta t6
  sec
  sbc t3
  bpl @no
  lda t6
  clc
  adc #7
  cmp #263
  bcs @no
  iny
  lda [p2],y                 ; y = t1 + dy (stored + 8): shown for -7 .. 223
  dey
  and #$FF
  clc
  adc t1
  sec
  sbc #8
  sta t7
  clc
  adc #7
  cmp #231
  bcs @no
  lda oam_n
  cmp #128
  bcs @d
  asl
  asl
  tax
  A8
  lda t6
  sta oam,x
  lda t7
  sta oam+1,x
  A16
  iny
  iny
  lda [p2],y
  dey
  dey
  ora t2
  sta oam+2,x
  lda t6
  and #$100
  beq :+
  lda oam_n                  ; x's ninth bit: the high table, 2 bits a sprite
  and #3
  tax
  lda f:SL_HB,x
  and #$FF
  sta t7
  lda oam_n
  lsr
  lsr
  tax
  A8
  lda t7
  ora oam+512,x
  sta oam+512,x
  A16
: inc oam_n
@no: iny
  iny
  iny
  iny
  dec t5
  beq @d
  jmp @l
@d: rts
SL_HB: .byte 1, 4, 16, 64
