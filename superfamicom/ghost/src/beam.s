; GHOST TRAIN (SFC) — the flashlight (game.js drawBeam / beamPix): window 1 holds the cone line by line and the fixed
; colour (COLDATA) adds the line's light inside it. Shapes from tools/beam.js; HDMA channels HD_WIN and HD_COL.

.segment "BSS"
bat: .res 2               ; battery 0-100 in 8.8
beam_on: .res 2
lamp_sx: .res 2
lamp_sy: .res 2
b_ai: .res 2
b_scl: .res 32            ; this frame's 5-bit levels × the flicker
b_left: .res 2
b_fast: .res 2            ; CONTINUE?: the beam is all on screen across (BeamFast)
b_s60: .res 32            ; b_scl | $60 (red, green)
b_s80: .res 32            ; b_scl | $80 (blue)
.segment "HIBSS"
sf_want: .res 2             ; the storm's lightning lights the sky this frame (StormSky; WaitFrame hands it on)

.segment "ZEROPAGE"
b_p: .res 4               ; the shape
b_tw: .res 4              ; $7E long base for the colour table
b_ww: .res 4              ; BeamFast: the window table's line
b_tc: .res 4              ; BeamFast: the colour table's line
b_sx: .res 2              ; BeamFast: lamp_sx − 32
b_pw: .res 4              ; the game's beam: its windows (the first line drawn)
b_pc: .res 4              ;   and its colours (the flicker's)
b_n: .res 2               ;   its lines
b_v: .res 2               ;   a dip in the flicker (the colours through BEAM_DIP)
b_dd: .res 2              ;   (lamp_sx − 32) × 257: added to a window word
.segment "CODE"

BAT_FULL = 100*256

; battery: drains while lit, creeps back to 25 % when off (stepPlay)
BatStep:
  AI16
  lda lit
  beq @off
  lda bat
  sec
  sbc f:d_drain              ; 0.3 a frame (× the mode and the round: mode.s)
  bcs :+
  lda #0
: sta bat
  bne :+
  stz lit                    ; flat: no light
  SFX SFX_DUD
  rtl
: lda f:lit_t                ; (the hum every 20 frames lit, and under 20 % the low warning every 40)
  inc a
  cmp #20
  bcc :+
  SFX SFX_HUM
  lda #0
: sta f:lit_t
  lda bat
  cmp #20*256
  bcs :+
  lda frame
  ldx #40
  jsr DivU8
  cpx #0
  bne :+
  SFX SFX_LOW
: rtl
@off:
  lda #0
  sta f:lit_t
  lda stage                  ; (the bonus stage: only catches refill it)
  cmp #16
  beq :+
  lda bat
  cmp #25*256
  bcs :+
  adc #13                    ; 0.05
  sta bat
: rtl

; BeamBuild: this frame's window and colour tables
BeamBuild:
  AI16
  lda hd_set
  clc
  adc #.loword(hd_win)
  tax
  lda hd_set
  clc
  adc #.loword(hd_col)
  tay
  lda #$7E
  sta b_tw+2
  stz b_tw
  stz beam_on
  stz b_fast
  lda #0
  sta f:sf_want
  lda f:st_on                ; the title / the story (story.s)
  beq @ns
  jsl StoryBeam
  bra @sb
@ns: lda f:sc_on              ; CONTINUE?: the scene's beam (scene.s)
  beq @game
  jsl SceneBeam
@sb: bne :+
  jmp @none
: inc beam_on
  jmp @lines
@game:
  jsr StormSky
  lda lit
  bne :+
  jmp @none
: ; the flicker of a weak cell (bat < 15: out 2 frames in 7)
  lda bat
  cmp #15*256
  bcs @lit
  phx
  phy
  lda frame
  ldx #7
  jsr DivU8
  cpx #2
  ply
  plx
  bcs @lit
  jmp @none
@lit:
  inc beam_on
  phx
  phy
  ; aim step 0-26 (0.04 rad), battery step 0-25
  lda aim
  clc
  adc #72+2
  lsr
  lsr
  cmp #27
  bcc :+
  lda #26
: sta b_ai
  sta t0
  asl
  asl
  asl
  asl
  asl                        ; ×32
  sec
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0
  sbc t0                     ; ×26
  sta t0
  lda bat+1
  and #$FF
  lsr
  lsr
  cmp #26
  bcc :+
  lda #25
: clc
  adc t0
  sta t0
  asl
  adc t0
  tax
  lda f:BEAM_IDX,x
  sta b_p
  lda f:BEAM_IDX+1,x
  sta b_p+1
  ; the lamp on screen
  lda b_ai
  asl
  tax
  lda f:TAB_LAMP,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc c_sx
  sta lamp_sx
  lda f:TAB_LAMP+1,x
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc c_sy
  sta lamp_sy
  ; the flicker (game.js: × 0.96 with a slow wobble, a dip now and then): the shape's colours are made for the mean;
  ; a dip (≈ 3 % of frames, as the browser's) dims them as they are copied
  stz b_v
  jsr Rand16
  and #$FF
  cmp #8
  bcs :+
  inc b_v
: ply
  plx
  jmp GameLines
@lines:
  ; lines: first = lamp_sy + y0, clipped to the world lines
  lda [b_p]
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc lamp_sy
  sta t2                     ; first line
  lda [b_p]
  xba
  and #$FF
  sta t3                     ; lines
  lda #2
  sta t4                     ; offset into the shape
  ; skip lines above 16
  lda t2
  cmp #16
  bpl @top
@sk: lda t3
  bne :+
  jmp @none
:
  dec t3
  inc t4
  inc t4
  inc t4
  inc t4
  inc t2
  lda t2
  cmp #16
  bmi @sk
@top:
  ; clip the count to line 214
  lda t2
  clc
  adc t3
  cmp #215
  bmi @nclip
  lda #215
  sec
  sbc t2
  bpl :+
  jmp @none
:
  sta t3
@nclip: lda t3
  bne :+
  jmp @none
:
  ; empty lines before
  lda t2
  jsr EmptyRun
  ; the beam lines in repeat blocks
@blk:
  lda t3
  cmp #127
  bcc :+
  lda #127
: sta t5
  ora #$80
  A8
  sta f:$7E0000,x
  sta [b_tw],y
  A16
  inx
  iny
  lda t5
  sta t6
  lda b_fast
  beq @ln
  jsr BeamFast
  jmp @bend
@ln: phy
  ldy t4
  lda [b_p],y
  and #$FF
  sec
  sbc #32
  clc
  adc lamp_sx                ; left
  sta t0
  iny
  lda [b_p],y
  and #$FF
  clc
  adc t0
  dec a                      ; right
  sta t1
  iny
  lda [b_p],y                ; rg, b
  sta b_left
  ply
  ; clamp the span to the screen
  lda t1
  bmi @emp
  lda t0
  cmp #256
  bpl @emp
  lda t0
  bpl :+
  lda #0
  sta t0
: lda t1
  cmp #256
  bmi :+
  lda #255
  sta t1
: A8
  lda t0
  sta f:$7E0000,x
  lda t1
  sta f:$7E0001,x
  phx
  lda b_left
  and #31
  tax
  lda b_scl,x
  ora #$60
  sta [b_tw],y
  iny
  lda b_left+1
  and #31
  tax
  lda b_scl,x
  ora #$80
  sta [b_tw],y
  iny
  plx
  A16
  bra @nx
@emp: A8
  lda #255
  sta f:$7E0000,x
  lda #0
  sta f:$7E0001,x
  lda #$E0
  sta [b_tw],y
  iny
  sta [b_tw],y
  iny
  A16
@nx: inx
  inx
  lda t4
  clc
  adc #4
  sta t4
  inc t2
  dec t6
  beq @bend
  jmp @ln
@bend:
  lda t3
  sec
  sbc t5
  sta t3
  beq @rest
  jmp @blk
@rest:
  ; the rest
  lda #215
  sec
  sbc t2
  jsr EmptyRun
  bra @end
@none:
  stz beam_on
  lda #215
  jsr TopRun
@end:
  jmp BeamEnd
; the bottom HUD: window 1 round the ticket icon (lets its sprite through; no light), the tables' ends
BeamEnd:
  .a16
  .i16
  ; the bottom HUD: window 1 round the ticket icon (lets its sprite through; no light)
  A8
  lda #9
  sta f:$7E0000,x
  sta [b_tw],y
  lda #HUD_TKX
  sta f:$7E0001,x
  lda #HUD_TKX+7
  sta f:$7E0002,x
  lda #$E0
  iny
  sta [b_tw],y
  iny
  sta [b_tw],y
  iny
  A16
  inx
  inx
  inx
  A8
  lda #0
  sta f:$7E0000,x
  sta [b_tw],y
  A16
  rtl

; GameLines (BeamBuild, the game's beam: b_p, lamp_sx / sy, b_v set; X, Y the tables): the empty lines, the beam's
; lines in one block (≤ 114), the rest. All of it on screen across (mostly): one 16-bit add a line for the window
; (tools/beam.js encodeGame) and the colours copied; else each line clamped to the screen.
GameLines:
  .a16
  .i16
  lda [b_p]
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc lamp_sy
  sta t2                     ; first line
  lda [b_p]
  xba
  and #$FF
  sta t3                     ; lines
  sta b_n
  stz t4                     ; lines skipped at the top
  lda t2
  cmp #16
  bpl @top
  lda #16
  sec
  sbc t2
  cmp t3
  bcc :+
  jmp @none
: sta t4
  lda t3
  sec
  sbc t4
  sta t3
  lda #16
  sta t2
@top:
  lda t2
  clc
  adc t3
  cmp #215
  bmi :+++
  lda #215
  sec
  sbc t2
  beq :+
  bpl :++
: jmp @none
: sta t3
: lda t3
  bne :+
  jmp @none
: lda t2
  jsr TopRun
  ; the sources: windows from line t4, colours from the flicker's set
  lda t4
  asl
  sta t4
  clc
  adc #4
  adc b_p
  sta b_pw
  lda b_p+2
  sta b_pw+2
  sta b_pc+2
  lda b_n
  asl
  clc
  adc t4
  adc #4
  adc b_p
  sta b_pc
  ; the block's count, and where its lines go
  lda t3
  ora #$80
  A8
  sta f:$7E0000,x
  sta [b_tw],y
  A16
  inx
  iny
  stx b_ww
  sty b_tc
  lda #$7E
  sta b_ww+2
  sta b_tc+2
  lda t3
  asl
  sta t6
  lda lamp_sx
  sec
  sbc #32
  sta t0                     ; d
  xba
  and #$FF00
  clc
  adc t0
  sta b_dd                   ; d × 257
  ; on screen across?
  ldy #2
  lda [b_p],y
  and #$FF
  clc
  adc t0
  bmi @part
  lda [b_p],y
  xba
  and #$FF
  clc
  adc t0
  cmp #256
  bcs @part
  ldy #0
  lda b_v
  bne @fd
@f: lda [b_pw],y
  clc
  adc b_dd
  sta [b_ww],y
  lda [b_pc],y
  sta [b_tc],y
  iny
  iny
  cpy t6
  bne @f
  bra @done
@fd: lda [b_pw],y             ; (a dip: the windows, then the colours through the table)
  clc
  adc b_dd
  sta [b_ww],y
  iny
  iny
  cpy t6
  bne @fd
  jsr ColDip
  bra @done
@part:
  ldy #0
@p: lda [b_pw],y
  and #$FF
  clc
  adc t0
  sta t1                     ; left
  lda [b_pw],y
  xba
  and #$FF
  clc
  adc t0                     ; right
  bmi @e
  cmp #256
  bmi :+
  lda #255
: sta t5
  lda t1
  cmp #256
  bpl @e
  cmp #0
  bpl :+
  lda #0
: sta t1
  lda t5
  xba
  ora t1
  sta [b_ww],y
  lda [b_pc],y
  sta [b_tc],y
  bra @n
@e: lda #$00FF               ; (left 255, right 0: nothing)
  sta [b_ww],y
  lda #$E0E0
  sta [b_tc],y
@n: iny
  iny
  cpy t6
  bne @p
  lda b_v
  beq @done
  jsr ColDip
@done:
  lda b_ww
  clc
  adc t6
  tax
  lda b_tc
  clc
  adc t6
  tay
  lda t2
  clc
  adc t3
  sta t2
  lda #215
  sec
  sbc t2
  jsr EmptyRun
  jmp BeamEnd
@none:
  stz beam_on
  lda #215
  jsr TopRun
  jmp BeamEnd

; StormSky (BeamBuild, the game): the storm's lightning deep in the far clouds (game.js drawAmbient 'storm': f % 211
; under 10, on 2 frames of 4: the top 120 lines of the screen washed 35 % with '4'): the fixed colour added over the
; world's lines 16-135 (window 1 the whole width there) down to the beam's first line (the beam stays whole). Not while
; THUNDERHEAD's own bolt flashes.
STORM_ST = 11
StormSky:
  .a16
  .i16
  lda stage
  cmp #STORM_ST
  bne @d
  lda th_fla
  and #$FF
  bne @d
  phx
  phy
  lda frame
  ldx #211
  jsr DivU8
  txa
  ply
  plx
  cmp #10
  bcs @d
  and #3
  cmp #2
  bcs @d
  lda #1
  sta f:sf_want
@d: rts

; TopRun: A = the lines from the top before what follows (≥ 16): empty, or under the lightning 16 empty, then lit to
; line 135 or to what follows, the rest empty (X, Y the tables, as EmptyRun)
TopRun:
  .a16
  .i16
  sec
  sbc #16
  pha                        ; (the lines after the HUD's)
  lda f:sf_want
  bne :+
  pla
  clc
  adc #16
  jmp EmptyRun
: lda #16
  jsr EmptyRun
  lda 1,s
  cmp #120
  bcc :+
  lda #120
: sta t5
  beq @e
  A8
  sta f:$7E0000,x
  sta [b_tw],y
  lda #0                     ; window 1: the whole width
  sta f:$7E0001,x
  lda #255
  sta f:$7E0002,x
  lda #$60|4                 ; '4' (91, 95, 181) × 0.35: R 4, G 4, B 8 (of 31)
  iny
  sta [b_tw],y
  lda #$80|8
  iny
  sta [b_tw],y
  iny
  A16
  inx
  inx
  inx
@e: pla
  sec
  sbc t5
  jmp EmptyRun

; ColDip: the t6 colour bytes just written at [b_tc] dimmed by BEAM_DIP (a dip of the flicker)
ColDip:
  .a16
  .i16
  lda #0                     ; (B stays 0: tax takes the byte alone)
  A8
  ldy #0
@l: lda [b_tc],y
  tax
  lda f:BEAM_DIP,x
  sta [b_tc],y
  iny
  cpy t6
  bne @l
  A16
  rts

; BeamFast: t6 lines of the shape from t4 into the window (X) and colour (Y) tables, the span known to be on screen
; (CONTINUE?: SceneBeam checked it with CT_BMX); then X, Y, t4, t2 past them. About half BeamBuild's own lines' time
BeamFast:
  .a16
  .i16
  stx b_ww
  sty b_tc
  lda #$7E
  sta b_ww+2
  sta b_tc+2
  lda b_p
  clc
  adc t4
  tax
  lda b_p+2
  phb
  A8
  pha
  plb
  A16
  lda #0                     ; B stays 0: tax takes the level alone
  A8
  ldy #0
@f: lda a:0,x
  clc
  adc b_sx
  sta [b_ww],y               ; left
  clc
  adc a:1,x
  dec a
  iny
  sta [b_ww],y               ; right
  dey
  lda a:2,x
  phx
  tax
  lda f:b_s60,x
  plx
  sta [b_tc],y
  iny
  lda a:3,x
  phx
  tax
  lda f:b_s80,x
  plx
  sta [b_tc],y
  iny
  inx
  inx
  inx
  inx
  dec t6
  bne @f
  A16
  plb
  tya
  clc
  adc b_tc
  pha
  tya
  clc
  adc b_ww
  tax
  ply
  lda t5
  asl
  asl
  adc t4
  sta t4
  lda t2
  clc
  adc t5
  sta t2
  rts

; A lines of nothing (window empty, no colour): non-repeat entries of up to 127 lines
EmptyRun:
  .a16
  .i16
@l: cmp #0
  beq @d
  bmi @d
  cmp #128
  bcc :+
  pha
  lda #127
  jsr @one
  pla
  sec
  sbc #127
  bra @l
: jsr @one
@d: rts
@one:
  A8
  sta f:$7E0000,x
  sta [b_tw],y
  lda #255
  sta f:$7E0001,x
  lda #0
  sta f:$7E0002,x
  lda #$E0
  iny
  sta [b_tw],y
  iny
  sta [b_tw],y
  iny
  A16
  inx
  inx
  inx
  rts
