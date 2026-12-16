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
.segment "ZEROPAGE"
b_p: .res 4               ; the shape
b_tw: .res 4              ; $7E long base for the colour table
b_ww: .res 4              ; BeamFast: the window table's line
b_tc: .res 4              ; BeamFast: the colour table's line
b_sx: .res 2              ; BeamFast: lamp_sx − 32
.segment "CODE"

BAT_FULL = 100*256

; battery: drains while lit, creeps back to 25 % when off (stepPlay)
BatStep:
  AI16
  lda lit
  beq @off
  lda bat
  sec
  sbc #77                    ; 0.3 a frame
  bcs :+
  lda #0
: sta bat
  bne :+
  stz lit                    ; flat: no light
: rtl
@off:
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
  lda f:sc_on                ; CONTINUE?: the scene's beam (scene.s)
  beq @game
  jsl SceneBeam
  bne :+
  jmp @none
: inc beam_on
  jmp @lines
@game:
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
  ; the flicker: levels × m (m in 32nds, a dip now and then, more often when weak)
  lda frame
  and #$FF
  tax
  lda f:TAB_FLICK,x
  and #$FF
  sta t1
  jsr Rand16
  and #$FF
  cmp #8                     ; ≈ 3 %
  bcs :+
  lda t1
  sec
  sbc #4
  sta t1
: ldx #0
@sc: A8
  txa
  sta WRMPYA
  lda t1
  sta WRMPYB
  nop
  nop
  nop
  nop
  A16
  lda RDMPYL
  lsr
  lsr
  lsr
  lsr
  lsr
  cmp #32
  bcc :+
  lda #31
: A8
  sta b_scl,x
  A16
  inx
  cpx #32
  bne @sc
  ply
  plx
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
  lda #127
  jsr EmptyRun
  lda #88
  jsr EmptyRun
@end:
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
