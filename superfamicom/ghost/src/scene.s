; GHOST TRAIN (SFC) — scenes played from a movie made from the browser game's own drawing (tools/scenecap.js,
; tools/scene.js, tools/cont.js): scene 0 CONTINUE? (game.js drawContinue), scene 1 GAME OVER (drawOver).
; claude/sfc-ghost-spec.md §9c, §9d
;   - the booth and its sign are tiles in BG2's own map (the mid layer's; its scroll is whole tiles here: the scene
;     moves by sc_ox / sc_oy instead), in free slots of the layers' shared pool, palettes 6-7, priority set;
;   - the rest are sprites (OBJ palettes 0-5), the tickets drawn here (YES / NO is the player's), the beam through
;     the flashlight's window (beam.s);
;   - the world dims toward colour '1' (game.js K.dim, 12 / 16 by t = 12) by the BG palettes (CGRAM 0-23, 32-95) and the
;     sky's line colours (the backdrop HDMA's GRAD), in 6 steps made ahead in the miss's last frames (ScPrep).
; Code in bank $81 (CODE1): called with jsl; the data bank is $80 on entry and on return.
;
; Frame budget (a line is about 200 CPU cycles): the booth's drop rewrites ~330 map cells a frame for 13 frames, so
; the booth is kept at rest in RAM (sc_ref) and its rows go to VRAM by DMA, rise / 8 rows down (the CPU only queues
; them), the rest of the map as runs; the dim is made before the scene.

SC_TK0 = 384                 ; the tickets' tiles (OBJ rows 24-31, look L at 384 + 32 L)
SC_AR = 288                  ; the arrow's piece (OBJ rows 18-19)
SC_NSL = 256                 ; bg slots the movie can map (tools/cont.js NSL)
M_CONT = 5
PREP_AT = 128                ; ScPrep: the miss's frames (mt) PREP_AT .. PREP_AT + 18
DIM_G = $C000                ; bank $7F: the dimmed sky colours, level L (1-6, 2L / 16) at DIM_G + (L − 1) × 1024
DIM_P = $D800                ; bank $7F: the dimmed BG colours 0-95, level L at DIM_P + (L − 1) × 192
SC_ONCE = 3                  ; frames of one-time uploads (ScUpOnce)
SC_SCX = 384                 ; GAME OVER: the SCORE line's tiles (8×8 sprites)
FL_CONT = 1                  ; the header's flags (sc_h+40)
FL_OVER = 2

.segment "HIBSS"
sc_h: .res 64                ; the scene's header (CT_HDR: tools/cont.js)
sc_id: .res 2                ; the scene
sc_sz: .res 2                ; ScEmit: 1 a 16×16 sprite, 0 an 8×8
sc_dk: .res 2                ; GAME OVER: the dark is on (NMI: its windows and colour math)
sc_F: .res 2                 ; its strength (the colour taken off, BGR555)
sc_hp: .res 4                ; window 2's table this frame
sc_sn: .res 2                ; the SCORE line's cells, their tiles (CT_SCT), its left
sc_sk: .res 32
sc_sx: .res 2
sc_on: .res 2
sc_f: .res 2                 ; the record (0 .. pre + T − 1)
sc_t: .res 2                 ; f − pre
sc_T: .res 2
sc_pre: .res 2
sc_cs: .res 2                ; 0 YES, 1 NO
sc_ox: .res 2                ; the scene's offset on screen (BG2's scroll on whole tiles)
sc_oy: .res 2
sc_c0: .res 2                ; BG2 map column / row of screen cell (0, 0)
sc_r0: .res 2
sc_rd: .res 2                ; BG2 map halves still to read (NMI): 2, 1
sc_gbk: .res 2               ; NMI: the backdrop HDMA's data bank from now ($7F: the dimmed sky)
sc_rise: .res 2
sc_shape: .res 2
sc_m: .res 2
sc_lm: .res 2               ; the m b_scl was made for
sc_lv: .res 2                ; the dim's level shown (0-6)
sc_dl: .res 2                ; ScPrep: the level being made, its part
sc_dp: .res 2
sc_fl: .res 2                ; the record's flags
sc_R: .res 2                 ; the booth's rows down (rise / 8)
sc_src: .res 2               ; ScQ: the cells' source (bank $7E), or 0: sc_org
sc_tmp: .res 2
sc_nobj: .res 2
sc_want: .res 2
sc_cr: .res 2                ; the credits shown
sc_exit: .res 2              ; 1 YES, 2 NO
sc_n: .res 2
sc_n2: .res 2
sc_end: .res 2
sc_cell: .res 2
sc_val: .res 2
sc_lift: .res 2
sc_ty: .res 2
sc_colo: .res 64             ; screen column → its byte in BG2's map row (+ $800 in the right half), cells to the half's end
sc_coln: .res 64
sc_rowo: .res 64             ; screen row → BG2 map row × 64
sc_g0: .res 2
sc_gs: .res 2
sc_gs2: .res 2
sc_gl: .res 2
sc_gl2: .res 2
sc_colv: .res 64
sc_cols: .res 64
sc_sl: .res 2*SC_NSL         ; bg slot → layer slot (256: none)
sc_slm: .res 2*2*SC_NSL      ; (palette × 256 + bg slot) → BG2 map entry
sc_obj: .res 5*80            ; the sprites now: x (s16), y (u8), tile & attributes
sc_ref: .res 2048            ; the booth at rest (screen cells: row × 64 + col × 2), sent to VRAM rise / 8 rows down
sc_refc: .res 2048           ; the same down its columns (column × 64 + row × 2)
sc_scr: .res 2048            ; cells for the screen (as sc_ref), sent as they are written
sc_org: .res 4096            ; BG2's map as the mid left it (map order)
sc_tr: .res 64               ; the dim's tables: r', g' << 5, b' << 10 by r, g, b
sc_tg: .res 64
sc_tb: .res 64
sc_gp: .res 4                ; the stage's GRAD
sc_pp: .res 4                ; the stage's palettes
.segment "CODE1"

; ---- ScPrep (StepDying, the last miss with a continue left): the scene's set-up and its dim, a part a frame ----
ScPrep:
  AI16
  lda mt
  sec
  sbc #PREP_AT
  bcs :+
  rtl
: bne :+
  jmp ScSetup
: cmp #19
  bcc :+
  rtl
: lda f:sc_dp
  asl
  tax
  jmp (.loword(@j),x)
@j: .word .loword(@pal), .loword(@g0), .loword(@g1)
@pal: ; the tables and the BG colours (0-23, 32-95)
  lda f:sc_dl
  asl
  jsr ScTables
  lda f:sc_pp
  sta p2
  lda f:sc_pp+2
  sta p2+2
  lda f:sc_dl
  dec a
  sta t0
  xba
  lsr
  sta t1                     ; × 128
  lda t0
  asl
  asl
  asl
  asl
  asl
  asl                        ; × 64
  clc
  adc t1
  adc #DIM_P
  sta p1
  lda #$7F
  sta p1+2
  lda #2
  sta t4
  ldy #0
  lda #48
  sta t5
  jsr ScBlendRange
  ldy #64
  lda #192
  sta t5
  jsr ScBlendRange
  bra @next
@g0: ldy #2
  lda #2+122*4
  bra @g
@g1: ldy #2+122*4
  lda #2+243*4
@g: sta t5
  lda f:sc_gp
  sta p2
  lda f:sc_gp+2
  sta p2+2
  lda f:sc_dl
  dec a
  xba
  asl
  asl                        ; × 1024
  adc #DIM_G
  sta p1
  lda #$7F
  sta p1+2
  lda #4
  sta t4
  jsr ScBlendRange
@next: lda f:sc_dp
  inc a
  cmp #3
  bcc :+
  lda f:sc_dl
  inc a
  sta f:sc_dl
  lda #0
: sta f:sc_dp
  rtl

; the first part: slots, the scene's place, the map's read-back (NMI), the dim's sources
ScSetup:
  .a16
  .i16
  lda #1
  sta f:sc_dl
  lda #0
  sta f:sc_dp
  sta f:sc_gbk
  sta f:sc_lv
  ; slots from the shared stack (stack 1): as many as either scene needs
  lda #CT_NSL
  sta f:sc_want
  ldx #0
@pop: txa
  lsr
  cmp f:sc_want
  bcs @popd
  lda st_n+2
  beq @none
  dec a
  sta st_n+2
  asl
  clc
  adc st_free+2
  phx
  tax
  lda f:$7F0000,x
  plx
  bra :+
@none: lda #256
: sta f:sc_sl,x
  inx
  inx
  bra @pop
@popd: cpx #2*SC_NSL
  bcs :+
  lda #256
  sta f:sc_sl,x
  inx
  inx
  bra @popd
: ; the map entries: (palette 6 / 7, slot − 256, priority); no slot → BG2's blank tile
  ldx #0
@sm: lda f:sc_sl,x
  sec
  sbc #256
  ora #(6 << 10) | $2000
  sta f:sc_slm,x
  ora #(7 << 10) | $2000
  sta f:sc_slm+2*SC_NSL,x
  inx
  inx
  cpx #2*SC_NSL
  bne @sm
  ; BG2's scroll on whole tiles: the scene moves instead (−3 .. 4 px)
  lda sh_bg2h
  eor #$FFFF
  inc a
  and #7
  cmp #5
  bcc :+
  sec
  sbc #8
: sta f:sc_ox
  clc
  adc sh_bg2h
  lsr
  lsr
  lsr
  and #63
  sta f:sc_c0
  lda sh_bg2v
  inc a
  eor #$FFFF
  inc a
  and #7
  cmp #5
  bcc :+
  sec
  sbc #8
: sta f:sc_oy
  clc
  adc sh_bg2v
  inc a
  lsr
  lsr
  lsr
  and #31
  sta f:sc_r0
  ; the screen's columns and rows in the map
  ldx #0
@ct: txa
  lsr
  clc
  adc f:sc_c0
  and #63
  sta t0
  and #31
  asl
  sta t1
  lda t0
  and #32
  beq :+
  lda #$800
  tsb t1
: lda t1
  sta f:sc_colo,x
  lsr
  clc
  adc #VR_MAP2
  sta f:sc_colv,x            ; the column's word in map row 0
  txa
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(sc_refc)
  sta f:sc_cols,x            ; its cells at rest
  lda t0
  and #31
  eor #$FFFF
  sec
  adc #32
  sta f:sc_coln,x
  txa
  lsr
  clc
  adc f:sc_r0
  and #31
  xba
  lsr
  lsr
  sta f:sc_rowo,x
  inx
  inx
  cpx #64
  bne @ct
  lda #2
  sta f:sc_rd
  ; the stage's palettes and sky colours (the dim's sources)
  ldy #12
  lda [hdr],y
  sta f:sc_pp
  iny
  iny
  lda [hdr],y
  and #$FF
  sta f:sc_pp+2
  lda grad_p
  sta f:sc_gp
  lda grad_p+2
  and #$FF
  sta f:sc_gp+2
  rtl

; ScTables: A = level (0-16) → sc_tr / tg / tb: v' = (v × (16 − lv) + c × lv) / 16 toward colour '1'
ScTables:
  .a16
  .i16
  sta t5
  lda f:CT_HDR+34
  sta t2
  ldx #0
  stz t6                     ; the channel's shift
@ch: lda t2
  and #31
  sta t0
  lda t5
  jsr ScMul
  sta t3                     ; c × lv, then + (16 − lv) a step
  lda #16
  sec
  sbc t5
  sta t4
  lda #32
  sta t1
@v: lda t3
  lsr
  lsr
  lsr
  lsr
  ldy t6
  beq @w
@sh: asl
  dey
  bne @sh
@w: sta f:sc_tr,x
  lda t3
  clc
  adc t4
  sta t3
  inx
  inx
  dec t1
  bne @v
  lda t2
  lsr
  lsr
  lsr
  lsr
  lsr
  sta t2
  lda t6
  clc
  adc #5
  sta t6
  cpx #192
  bne @ch
  rts

; t0 × A (both small) → A
ScMul:
  .a16
  A8
  sta WRMPYA
  lda t0
  sta WRMPYB
  nop
  nop
  nop
  nop
  A16
  lda RDMPYL
  rts

; ScBlendRange: colours at [p2] + Y .. t5 (step t4) → dimmed at [p1] + Y; step 4 (the sky's HDMA data) also writes
; the entry's CGADD bytes (0, 0)
ScBlendRange:
  .a16
  .i16
  lda #$FFFF
  sta t1
@l: cpy t5
  bcc :+
  rts
: lda [p2],y
  cmp t1
  beq @same
  sta t1
  and #$1F
  asl
  tax
  lda f:sc_tr,x
  sta t3
  lda t1
  and #$03E0
  lsr
  lsr
  lsr
  lsr
  tax
  lda f:sc_tg,x
  tsb t3
  lda t1
  xba
  and #$7C
  lsr
  tax
  lda f:sc_tb,x
  ora t3
  sta t3
@same: lda t3
  sta [p1],y
  lda t4
  cmp #4
  bne :+
  dey
  dey
  lda #0
  sta [p1],y
  iny
  iny
: tya
  clc
  adc t4
  tay
  bra @l

; ---- SceneStart: A = the scene (0 CONTINUE?, 1 GAME OVER) from the next frame (mode M_CONT; ScPrep has run; GAME OVER
; may follow CONTINUE?'s NO: the slots, the map read back and the dim stay) ----
SceneStart:
  AI16
  sta t0
  xba
  sta t1                     ; × 256: its palettes
  lsr
  lsr                        ; × 64: its header
  clc
  adc #.loword(CT_HDR)
  sta p2
  lda #^CT_HDR
  sta p2+2
  ldy #0
: lda [p2],y
  tyx
  sta f:sc_h,x
  iny
  iny
  cpy #64
  bne :-
  lda t0
  sta f:sc_id
  A8                         ; (the flashlight's colour math: a dark stage's is not the scene's)
  lda #$10
  sta CGWSEL
  lda #$37
  sta CGADSUB
  A16
  lda #1
  sta f:sc_on
  lda #0
  sta f:sc_f
  sta f:sc_cs
  sta f:sc_nobj
  sta f:sc_rise
  sta f:sc_exit
  sta f:sc_dk
  sta f:sc_F
  sta f:sc_sn
  lda #$FFFF
  sta f:sc_lm
  sta f:sc_shape
  lda #M_CONT
  sta mode
  stz mt
  lda f:sc_h
  sta f:sc_T
  lda f:sc_h+2
  sta f:sc_pre
  lda f:sc_h+40
  and #FL_CONT
  beq :+
  lda cont
: sta f:sc_cr                ; (GAME OVER: no CREDIT 2)
  ; the scene's palettes
  lda #^CT_PAL
  sta t7
  lda t1
  clc
  adc #.loword(CT_PAL)
  sta t2
  tax
  lda #96
  ldy #64
  jsl CgPush
  lda t2
  clc
  adc #64
  tax
  lda #128
  ldy #192
  jsl CgPush
  lda f:sc_h+40
  and #FL_OVER
  beq :+
  jsr ScScore
: rtl

; ScScore: the SCORE line (drawOver: 'SCORE ' + D.num(score), centred at 200, 214; nothing when the score is 0): its
; cells' tiles in CT_SCT (sc_sk), their count (sc_sn) and its left on screen (sc_sx)
ScScore:
  .a16
  .i16
  lda score
  ora score+2
  bne :+
  rts
: ldx #7                     ; the first digit shown: the highest not 0, at most the 6th
@hi: cpx #5
  beq @n
  txa
  jsr ScDigit
  bne @n
  dex
  bra @hi
@n: inx
  stx t3                     ; digits shown
  txa
  clc
  adc #7
  sta f:sc_sn
  ; left = 200 − (6 + n) × 4 − 32
  txa
  asl
  asl
  eor #$FFFF
  sec
  adc #168-24
  sta f:sc_sx
  ; cells 0-5 'SCORE ', 6 the first digit, then each digit after the one before, then the last's shadow
  ldx #0
: txa
  lsr
  sta f:sc_sk,x
  inx
  inx
  cpx #12
  bne :-
  ldy t3
  dey
  tya
  jsr ScDigit
  sta t4                     ; the digit before
  clc
  adc #6
  sta f:sc_sk+12
  ldx #14
@d: dey
  bmi @e
  tya
  jsr ScDigit
  sta t5
  lda t4
  asl
  sta t6
  asl
  asl
  adc t6                     ; × 10
  adc t5
  adc #16
  sta f:sc_sk,x
  lda t5
  sta t4
  inx
  inx
  bra @d
@e: lda t4
  clc
  adc #116
  sta f:sc_sk,x
  rts
; ScDigit: A = digit k of the score (0 the lowest; BCD) → A (flags by it). Keeps X, Y.
ScDigit:
  .a16
  phx
  pha
  and #3
  asl
  asl
  tax                        ; shift: 4 × (k & 3)
  pla
  cmp #4
  lda score
  bcc :+
  lda score+2
: cpx #0
  beq :++
: lsr
  dex
  bne :-
: and #$0F
  plx
  cmp #0
  rts

; ---- SceneStep: a frame (the mode's step). Sets sc_exit at the end ----
SceneStep:
  AI16
  lda f:sc_on
  bne :+
  rtl
: lda f:sc_f
  sec
  sbc f:sc_pre
  sta f:sc_t
  ; the first frames: the tickets' and the arrow's tiles, the CREDIT 2 tiles
  lda f:sc_f
  cmp #SC_ONCE
  bcs @st
  jsr ScUpOnce
@st:
  lda f:sc_t
  bpl :+
  jmp @in
: lda f:sc_h+40
  and #FL_CONT
  bne @pick
  ; GAME OVER: to its end, or A / START after t 60 (exit 3)
  lda f:sc_t
  cmp f:sc_T
  bcs @over
  cmp #61
  bcc @in
  lda in_new
  and #PAD_A|PAD_B|PAD_START
  beq @in
@over: lda #3
  sta f:sc_exit
  rtl
@pick:
  lda f:sc_t                 ; (S.t % 60 === 1: Chip.sfx('tick'))
  dec a
  bmi :+
  ldy #60
  ldx #SFX_TICK
  jsl SndIfMod
: ; the player: ← → picks, B / START takes it (the modern pad's bottom button, こあ 2026-12-17「箱コンの基準」), A / Y say no; time out → no
  lda in_new
  and #PAD_LEFT|PAD_RIGHT
  beq :+
  SFX SFX_MOVE
  lda f:sc_cs
  eor #1
  sta f:sc_cs
: lda in_new
  and #PAD_B|PAD_START
  beq :+
  lda f:sc_cs
  inc a
  sta f:sc_exit
  rtl
: lda in_new
  and #PAD_Y
  beq :+
  lda #2
  sta f:sc_exit
  rtl
: lda f:sc_t
  cmp f:sc_T
  bcc @in
  lda #2
  sta f:sc_exit
  rtl
@in:
  VMARK 10
  phb
  pea $7E7E
  plb
  plb
  jsr ScApply
  VMARK 11
  jsr ScCredit
  VMARK 12
  plb
  jsr ScDim
  jsr ScDark
  VMARK 14
  lda f:sc_f
  inc a
  sta f:sc_f
  rtl

; ScDark (GAME OVER, t from the header's dark frame): window 2's table and the dark's strength (a colour taken off the
; world: the browser's dither of black leaves its dim's haze of '1' out) for NMI
ScDark:
  .a16
  .i16
  lda f:sc_h+40
  and #FL_OVER
  bne :+
  rts
: lda f:sc_t
  bmi :+
  sec
  sbc f:sc_h+56
  bcs :++
: rts
: sta t0
  asl
  asl
  adc t0
  tax                        ; × 5
  lda f:CT_HOLE,x
  sta f:sc_hp
  lda f:CT_HOLE+2,x
  and #$FF
  sta f:sc_hp+2
  lda f:CT_HOLE+3,x
  sta f:sc_F
  lda #1
  sta f:sc_dk
  rts

; the one-time uploads, a part a frame (the movie's own uploads are small then: tools/cont.js PRE_LIGHT):
; f0 / f1 the tickets, f2 the arrow and the CREDIT 2 tiles
ScUpOnce:
  .a16
  .i16
  lda f:sc_h+40
  and #FL_OVER
  beq :+
  jmp ScUpOver
: lda f:sc_f
  asl
  tax
  jmp (.loword(@j),x)
@j: .word .loword(@f0), .loword(@f1), .loword(@f2)
@f0: lda #$80
  sta t6
  lda #^CT_TKT
  sta t7
  lda #VR_OBJ+SC_TK0*16
  ldx #.loword(CT_TKT)
  ldy #2048
  jsl VqPush
  rts
@f1: lda #$80
  sta t6
  lda #^CT_TKT2
  sta t7
  lda #VR_OBJ+(SC_TK0+64)*16
  ldx #.loword(CT_TKT2)
  ldy #2048
  jsl VqPush
  rts
@f2: ; the arrow: its piece's halves in OBJ rows 18 and 19
  lda #$80
  sta t6
  lda f:sc_h+30
  and #$FF
  sta t7
  lda f:sc_h+28
  tax
  lda #VR_OBJ+SC_AR*16
  ldy #64
  jsl VqPush
  lda f:sc_h+28
  clc
  adc #64
  tax
  lda #VR_OBJ+(SC_AR+16)*16
  ldy #64
  jsl VqPush
  ; CREDIT 2: its tiles into the slots after the movie's (CT_CRD: n, then cell, slot | palette, tile 24-bit)
  lda f:sc_cr
  cmp #2
  bne @f2d
  lda f:CT_CRD
  and #$FF
  sta f:sc_n
  ldx #1
@cr: lda f:sc_n
  beq @f2d
  dec a
  sta f:sc_n
  phx
  lda f:CT_CRD+2,x
  and #$FF
  asl
  tax
  lda f:sc_sl,x
  plx
  cmp #256
  beq @crn
  asl
  asl
  asl
  asl
  sta t0
  lda f:CT_CRD+6,x
  and #$FF
  sta t7
  phx
  lda f:CT_CRD+4,x
  tax
  lda t0
  ldy #32
  jsl VqPush
  plx
@crn: txa
  clc
  adc #7
  tax
  bra @cr
@f2d: rts

; GAME OVER's: f0, f1 the screen back to the mid's own, half a frame (after CONTINUE?'s NO its booth is there; the
; movie starts from the mid's map), f2 the SCORE line's tiles
ScUpOver:
  .a16
  .i16
  lda f:sc_f
  cmp #2
  beq @score
  bcc @rest
  rts
@rest: tax                   ; rows 2-14, then 15-26
  lda #2
  cpx #0
  beq :+
  lda #15
: sta t2
  clc
  adc #13
  sta t5                     ; (not t3: ScQ's)
  phb
  pea $7E7E
  plb
  plb
  lda #$7E
  sta t7
  lda #$80
  sta t6
  stz sc_src
: stz t0
  lda #32
  sta t1
  jsr ScQ
  inc t2
  lda t2
  cmp t5
  beq :+
  cmp #27
  bne :-
: 
  plb
  rts
@score: lda #$80
  sta t6
  lda #^CT_SCT
  sta t7
  lda f:sc_sn
  asl
  sta t5
  stz t4
@s: lda t4
  cmp t5
  bcc :+
  rts
: tax
  lda f:sc_sk,x
  xba
  lsr
  lsr
  lsr                        ; × 32
  clc
  adc #.loword(CT_SCT)
  tax
  lda t4
  asl
  asl
  asl                        ; cell × 16 (t4 is × 2)
  clc
  adc #VR_OBJ+SC_SCX*16
  ldy #32
  jsl VqPush
  inc t4
  inc t4
  bra @s

; ---- the frame's record (data bank $7E) ----
ScApply:
  .a16
  .i16
  lda sc_f
  clc
  adc sc_h+36                ; (the scene's first frame in CT_FR)
  sta t0
  asl
  adc t0
  tax
  lda f:CT_FR,x
  sta p0
  lda f:CT_FR+1,x
  sta p0+1
  lda #10
  sta t5                     ; the uploads
  lda [p0]
  and #$FF
  sta t4                     ; bg uploads
  ldy #1
  lda [p0],y
  and #$FF
  sta sc_n                   ; sprite uploads
  ldy #5
  lda [p0],y
  and #$FF
  sec
  sbc sc_h+42                ; (the scene's bias: GAME OVER's sign comes down from above)
  sta sc_rise
  ldy #6
  lda [p0],y
  sta sc_shape
  ldy #8
  lda [p0],y
  and #$FF
  sta sc_m
  ldy #9
  lda [p0],y
  and #$FF
  sta sc_fl
  lda sc_rise
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  sta sc_R
  lda #$80
  sta t6
  ; bg uploads: (slot, tile 24-bit)
@bu: lda t4
  beq @bud
  dec t4
  ldy t5
  lda [p0],y
  and #$FF
  asl
  tax
  lda sc_sl,x
  cmp #256
  beq @bun
  asl
  asl
  asl
  asl
  sta t0                     ; VRAM: slot × 16
  iny
  lda [p0],y
  tax
  iny
  lda [p0],y
  xba
  and #$FF
  sta t7
  lda t0
  ldy #32
  jsl VqPush
@bun: lda t5
  clc
  adc #4
  sta t5
  bra @bu
@bud:
  ; sprite uploads: (slot, piece 24-bit): its top half, then its bottom half 16 tiles on
@su: lda sc_n
  beq @sud
  dec a
  sta sc_n
  ldy t5
  lda [p0],y
  and #$FF
  sta t0
  and #7
  asl
  sta t1
  lda t0
  and #$F8
  asl
  asl
  ora t1                     ; tile = (slot >> 3) × 32 + (slot & 7) × 2
  asl
  asl
  asl
  asl
  clc
  adc #VR_OBJ
  sta t0
  iny
  lda [p0],y
  sta t1                     ; source low
  iny
  lda [p0],y
  xba
  and #$FF
  sta t7
  lda t0
  ldx t1
  ldy #64
  jsl VqPush
  lda t1
  clc
  adc #64
  tax
  lda t0
  clc
  adc #256
  ldy #64
  jsl VqPush
  lda t5
  clc
  adc #4
  sta t5
  bra @su
@sud:
  VMARK 16
  ; the booth at rest (sc_ref): runs; sent to VRAM (flags 2) where on screen
  lda #$7E
  sta t7
  ldy #2
  lda [p0],y
  and #$FF
  sta t4
@rf: lda t4
  beq @rfd
  dec t4
  jsr ScRunHdr
  asl
  adc #.loword(sc_ref)
  sta sc_src
  jsr ScVals
  jsr ScRefCol
  lda sc_fl
  and #2
  beq @rf
  lda t2
  clc
  adc sc_R
  sta t2
  jsr ScVis
  bcc @rf
  jsr ScQ
  bra @rf
@rfd:
  VMARK 18
  ; the booth moved: all of it, down its columns (flags 1; VRAM steps a row a word)
  lda sc_fl
  and #1
  bne :+
  jmp @bd
: ldx sc_h+38               ; (the scene's part)
  lda f:CT_BCOL,x
  and #$FF
  sta t4                     ; groups
  lda vq_n
  asl
  tay                        ; Y: the queue's next entry × 2
  inx
@bc: lda t4
  bne :+
  tya
  lsr
  sta vq_n
  jmp @bd
: dec t4
  lda f:CT_BCOL,x
  and #$FF
  clc
  adc sc_R                   ; (R < 0: GAME OVER's sign above its rest)
  bmi :+
  cmp #2
  bcs :++
: lda #2
: sta t2                     ; the first row on screen
  lda f:CT_BCOL+1,x
  and #$FF
  clc
  adc sc_R
  bpl :+
  lda #0
: cmp #27
  bcc :+
  lda #27
: sec
  sbc t2
  bpl :+
  lda #0
: asl
  sta t1                     ; bytes down the column (0: the group is off screen)
  lda f:CT_BCOL+2,x
  and #$FF
  sta t3                     ; columns
  lda t2
  sec
  sbc sc_R
  asl
  sta sc_gs                  ; the source: row at rest × 2
  phx
  lda t2
  asl
  tax
  lda sc_rowo,x              ; map row × 64
  lsr
  sta sc_g0                  ; its words
  lsr
  lsr
  lsr
  lsr
  lsr
  eor #$FFFF
  sec
  adc #32                    ; rows to the map's end
  asl
  cmp t1
  bcc :+
  lda t1
: sta sc_gl
  lda t1
  sec
  sbc sc_gl
  sta sc_gl2                 ; bytes after the turn (from map row 0)
  lda sc_gs
  clc
  adc sc_gl
  sta sc_gs2
  plx
  inx
  inx
  inx
  lda t1
  bne @bk
  txa                        ; off screen: skip its columns
  clc
  adc t3
  tax
  jmp @bc
@bk: lda t3
  bne :+
  jmp @bc
:   dec t3
  lda f:CT_BCOL,x
  inx
  stx sc_tmp
  and #$FF
  asl
  tax
  lda sc_colv,x
  clc
  adc sc_g0
  sta vq_addr,y
  lda sc_cols,x
  clc
  adc sc_gs
  sta vq_src,y
  lda sc_gl
  sta vq_len,y
  lda #$7E
  sta vq_bank,y
  lda #$81
  sta vq_mode,y
  iny
  iny
  lda sc_gl2
  beq :+
  sta vq_len,y
  lda sc_colv,x
  sta vq_addr,y
  lda sc_cols,x
  clc
  adc sc_gs2
  sta vq_src,y
  lda #$7E
  sta vq_bank,y
  lda #$81
  sta vq_mode,y
  iny
  iny
: ldx sc_tmp
  jmp @bk
@bd:
  VMARK 19
  ; the screen: runs (cell | $8000: the mid's own)
  ldy #3
  lda [p0],y
  and #$FF
  sta t4
@sr: lda t4
  beq @rnd
  dec t4
  jsr ScRunHdr
  ldx sc_tmp
  bmi @so
  asl
  adc #.loword(sc_scr)
  sta sc_src
  jsr ScVals
  jsr ScQ
  bra @sr
@so: stz sc_src
  jsr ScQ
  bra @sr
@rnd:
  VMARK 17
  ; the sprites: runs against the last frame's list
  ldy #4
  lda [p0],y
  and #$FF
  sta sc_nobj
  stz t4                     ; entry × 5
  stz t3                     ; entries done
@ob: lda t3
  cmp sc_nobj
  bcs @obd
  ldy t5
  lda [p0],y
  and #$FF
  inc t5
  bit #$80
  beq @new
  and #$7F
  sta t0
  clc
  adc t3
  sta t3
  lda t0
  asl
  asl
  adc t0
  adc t4
  sta t4
  bra @ob
@new: sta t0
@nl: ldy t5
  ldx t4
  lda [p0],y
  sta sc_obj,x
  iny
  iny
  lda [p0],y
  sta sc_obj+2,x
  iny
  lda [p0],y
  sta sc_obj+3,x
  lda t5
  clc
  adc #5
  sta t5
  lda t4
  clc
  adc #5
  sta t4
  inc t3
  dec t0
  bne @nl
  bra @ob
@obd: rts

; ScRunHdr: a run's head at t5 (advanced): t0 = column, t1 = cells, t2 = row, sc_tmp = the cell word; A = the cell
ScRunHdr:
  .a16
  .i16
  ldy t5
  lda [p0],y
  sta sc_tmp
  and #31
  sta t0
  lda sc_tmp
  lsr
  lsr
  lsr
  lsr
  lsr
  and #31
  sta t2
  iny
  iny
  lda [p0],y
  and #$FF
  sta t1
  iny
  sty t5
  lda sc_tmp
  and #$3FF
  rts

; ScVals: t1 values at t5 (advanced) → sc_src .. through sc_slm (data bank $7E)
ScVals:
  .a16
  .i16
  ldy sc_src
  lda t1
  asl
  clc
  adc sc_src
  sta sc_end
  ; p1 = the values − sc_src (24-bit): [p1],y reads value k at y = sc_src + 2k
  lda p0
  clc
  adc t5
  sta p1
  lda p0+2
  and #$FF
  adc #0
  sta p1+2
  lda p1
  sec
  sbc sc_src
  sta p1
  lda p1+2
  sbc #0
  sta p1+2
  lda t1
  asl
  adc t5
  sta t5
@v: lda [p1],y
  tax
  lda sc_slm,x
  sta a:$0000,y
  iny
  iny
  cpy sc_end
  bne @v
  rts

; ScRefCol: the run just written in sc_ref (t1 cells from sc_src: column t0, row t2) → sc_refc
ScRefCol:
  .a16
  .i16
  lda t0
  xba
  lsr
  lsr
  sta sc_tmp
  lda t2
  asl
  adc sc_tmp
  adc #.loword(sc_refc)
  tay
  ldx sc_src
  lda t1
  sta sc_n
@c: lda a:$0000,x
  sta a:$0000,y
  inx
  inx
  tya
  clc
  adc #64
  tay
  dec sc_n
  bne @c
  rts

; ScVis: carry set when screen row t2 is in the play area (2-26)
ScVis:
  .a16
  lda t2
  cmp #27
  bcs :+
  cmp #2
  rts
: clc
  rts

; ScQ: t1 cells of screen row t2 from column t0 → VRAM (the queue), from sc_src (cells in a row) or, sc_src 0, from
; sc_org (the mid's own); in two parts where BG2's map turns into its other half. t7 = $7E, t6 = $80.
ScQ:
  .a16
  .i16
  lda t0
  asl
  tax
  lda sc_coln,x
  cmp t1
  bcc :+
  lda t1
: sta sc_n
  lda t2
  asl
  tay
  lda sc_rowo,y
  ora sc_colo,x
  sta t3                     ; the first part's byte in the map
  lda sc_src
  bne :+
  lda t3
  clc
  adc #.loword(sc_org)
: tax
  lda sc_n
  asl
  tay
  lda t3
  lsr
  clc
  adc #VR_MAP2
  jsl VqPush
  lda t1
  sec
  sbc sc_n
  bne :+
  rts
: asl
  tay                        ; the rest: the other half, from its column 0
  lda t3
  and #$07C0
  sta sc_val
  lda t3
  and #$800
  eor #$800
  ora sc_val
  sta t3
  lda sc_src
  bne :+
  lda t3
  clc
  adc #.loword(sc_org)
  bra :++
: lda sc_n
  asl
  clc
  adc sc_src
: tax
  lda t3
  lsr
  clc
  adc #VR_MAP2
  jsl VqPush
  rts

; CREDIT 2: its cells over the movie's CREDIT 1 in sc_ref (sent with the booth's rows: by NMI they are these)
ScCredit:
  .a16
  .i16
  lda f:sc_cr
  cmp #2
  beq :+
  rts
: lda sc_t
  bpl :+
  rts
: lda f:CT_CRD
  and #$FF
  sta sc_n2
  ldx #1
@c: lda sc_n2
  bne :+
  rts
: dec a
  sta sc_n2
  lda f:CT_CRD+2,x
  sta sc_val
  and #$FF
  asl
  tay
  lda sc_sl,y
  cmp #256
  beq @n
  sec
  sbc #256
  sta sc_tmp
  lda sc_val
  and #$FC00
  ora sc_tmp
  sta sc_tmp
  lda f:CT_CRD,x
  asl
  tay
  lda sc_tmp
  sta sc_ref,y
  lda f:CT_CRD,x             ; column × 64 + row × 2
  and #31
  xba
  lsr
  lsr
  sta sc_val
  lda f:CT_CRD,x
  lsr
  lsr
  lsr
  lsr
  and #$3E
  ora sc_val
  tay
  lda sc_tmp
  sta sc_refc,y
@n: txa
  clc
  adc #7
  tax
  bra @c

; ---- the dim: the level made ahead for min(12, t) / 2 (sky colours through grad_p, the BG colours through CGRAM) ----
ScDim:
  .a16
  .i16
  lda f:sc_t
  bpl :+
  rts
: lda f:sc_h+58
  beq @c0
  lda f:sc_t
  lsr                        ; GAME OVER: a level each 4 frames (K.dim t / 2), never back (after CONTINUE? it is on)
  lsr
  cmp #6
  bcc :+
  lda #6
: cmp f:sc_lv
  beq :+
  bcs @set
: rts
@c0: lda f:sc_t
  cmp #12
  bcc :+
  lda #12
: lsr
  cmp f:sc_lv
  bne @set
  rts
@set: sta f:sc_lv
  dec a
  bpl :+
  rts
: sta t0
  xba
  asl
  asl
  adc #DIM_G
  sta grad_p
  lda #$7F
  sta grad_p+2
  sta f:sc_gbk               ; (NMI: the HDMA's bank with the table that uses it)
  lda t0
  xba
  lsr
  sta t1
  lda t0
  asl
  asl
  asl
  asl
  asl
  asl
  clc
  adc t1
  adc #DIM_P
  sta t0
  lda #$7F
  sta t7
  lda #0
  ldx t0
  ldy #48
  jsl CgPush
  lda t0
  clc
  adc #64
  tax
  lda #32
  ldy #128
  jsl CgPush
  rts

; ---- SceneDraw: the sprites (after the HUD's): the arrow, the tickets, the movie's list ----
; (data bank $7E: OAM's shadow is low RAM; the high table's bits gather in t7 four sprites at a time, t6 the count)
SceneDraw:
  AI16
  lda f:sc_on
  bne :+
  rtl
: lda f:sc_t
  bpl :+
  rtl
: phb
  pea $7E7E
  plb
  plb
  tax
  lda sc_h+40
  and #FL_CONT
  beq :+
  lda f:CT_LIFT,x
  and #$FF
  sta sc_lift                ; the chosen ticket's lift
: lda #1
  sta sc_sz
  ; from a group of four in OAM (the ones skipped hidden)
@pad: lda oam_n
  bit #3
  beq :+
  asl
  asl
  tax
  A8
  lda #240
  sta oam+1,x
  A16
  inc oam_n
  bra @pad
: asl
  asl
  tay
  stz t6
  lda sc_h+40
  and #FL_CONT
  bne @cont
  ; GAME OVER: the SCORE line (8×8 sprites) from t 71
  lda sc_t
  cmp #71
  bcc @nsc
  lda sc_sn
  bne :+
@nsc: jmp @mv
: sta t5
  stz sc_sz
  lda sc_sx
  sta t0
  lda #214-6
  sta t1
  lda sc_h+47
  and #$FF
  xba
  asl
  ora #SC_SCX|$3000
  sta t2
: jsr ScEmit
  lda t0
  clc
  adc #8
  sta t0
  inc t2
  dec t5
  bne :-
  lda #1
  sta sc_sz
  jmp @mv
@cont:
  ; the arrow: blinks by 8 frames beside the chosen ticket
  lda sc_t
  and #8
  beq @tk
  lda sc_cs
  asl
  asl
  asl                        ; look 0 or 2 → × 4 bytes
  tax
  lda f:sc_h+8,x
  clc
  adc sc_ox
  clc
  adc f:sc_h+24
  sta t0
  lda f:sc_h+10,x
  clc
  adc sc_oy
  clc
  adc sc_rise
  sec
  sbc sc_lift
  clc
  adc f:sc_h+26
  sta t1
  lda f:sc_h+31
  and #$FF
  xba
  asl
  ora #SC_AR|$3000
  sta t2
  jsr ScEmit
@tk: ; the tickets: YES (look 0 chosen / 1), NO (look 2 chosen / 3)
  lda sc_cs
  beq :+
  lda #1
: sta t5                     ; YES's look
  lda #0
  jsr ScTicket
  lda sc_cs
  eor #1
  beq :+
  lda #1
: clc
  adc #2
  sta t5
  lda #1
  jsr ScTicket
@mv: ; the movie's sprites
  ldx #0
  lda sc_nobj
  sta t5
  beq @od
@o: lda sc_obj,x
  clc
  adc sc_ox
  sta t0
  lda sc_obj+2,x
  and #$FF
  cmp #224
  bcc :+
  ora #$FF00
: clc
  adc sc_oy
  sta t1
  lda sc_obj+3,x
  sta t2
  jsr ScEmit
  txa
  clc
  adc #5
  tax
  dec t5
  bne @o
@od: ; the last group's high bits
  lda t6
  beq @end
  A8
  lda t7
@hb: lsr
  lsr
  inc t6
  ldx t6
  cpx #4
  bne @hb
  pha
  A16
  tya
  lsr
  lsr
  lsr
  lsr
  tax
  A8
  pla
  sta oam+512,x
  A16
@end: tya
  lsr
  lsr
  sta oam_n
  plb
  rtl

; ScEmit: t0 = x, t1 = y (signed), t2 = tile & attributes: a 16×16 sprite at OAM offset Y (advanced). Keeps X.
ScEmit:
  .a16
  .i16
  cpy #512
  bcs @no
  lda t1                     ; below the screen (the booth's tickets as it comes up): out of sight, not round the top
  cmp #224
  bcc :+
  cmp #$FFF0
  bcs :+
  lda #224
  sta t1
:
  A8
  lda t0
  sta oam,y
  lda t1
  sta oam+1,y
  lda t0+1                   ; x bit 8, then the size: into the group's high byte from the top
  lsr
  ror t7
  lda sc_sz
  lsr
  ror t7
  A16
  lda t2
  sta oam+2,y
  iny
  iny
  iny
  iny
  inc t6
  lda t6
  cmp #4
  bne @no
  stz t6
  phx
  tya
  lsr
  lsr
  lsr
  lsr
  dec a
  tax
  A8
  lda t7
  sta oam+512,x
  A16
  plx
@no: rts

; ScTicket: look t5 (A = 0 YES / 1 NO: lifted when it is the chosen one). Data bank $7E.
ScTicket:
  .a16
  .i16
  cmp sc_cs
  beq :+
  lda #0
  bra :++
: lda sc_lift
: sta sc_ty
  lda t5
  asl
  asl
  tax
  lda f:sc_h+8,x
  clc
  adc sc_ox
  sta t3                     ; x
  lda f:sc_h+10,x
  clc
  adc sc_oy
  clc
  adc sc_rise
  sec
  sbc sc_ty
  sta sc_ty                  ; y
  lda t5
  asl
  adc t5
  tax
  lda f:TK_PTRS,x
  sta p2
  lda f:TK_PTRS+1,x
  sta p2+1
  lda [p2]
  and #$FF
  sta sc_n                   ; pieces
  stz t4                     ; piece k
@p: lda t4
  cmp sc_n
  bcc :+
  rts
: asl
  adc t4
  inc a
  phy
  tay                        ; its header: 1 + 3k
  lda [p2],y
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc t3
  sta t0
  iny
  lda [p2],y
  and #$FF
  cmp #$80
  bcc :+
  ora #$FF00
: clc
  adc sc_ty
  sta t1
  iny
  lda [p2],y
  and #$FF                   ; palette
  xba
  asl
  sta t2
  ply
  ; tile: 384 + look × 32 + k × 2
  lda t5
  xba
  lsr
  lsr
  lsr
  clc
  adc #SC_TK0
  adc t4
  adc t4
  ora t2
  ora #$3000
  sta t2
  jsr ScEmit
  inc t4
  bra @p
TK_PTRS: .faraddr CT_TK0, CT_TK1, CT_TK2, CT_TK3

; ---- SceneBeam (BeamBuild): A = 0 no light; else b_p, lamp_sx / sy, b_scl set. Keeps X, Y ----
SceneBeam:
  AI16
  phx
  phy
  lda f:sc_t
  bpl :+
  jmp @no
: lda f:sc_shape
  cmp #$FFFF
  bne :+
  jmp @no
:  sta t0
  asl
  adc t0
  tax
  lda f:CT_BEAM,x
  sta b_p
  lda f:CT_BEAM+1,x
  sta b_p+1
  lda f:sc_shape              ; the lamp: the shape's own
  asl
  asl
  tax
  lda f:CT_BOR,x
  clc
  adc f:sc_ox
  sta lamp_sx
  lda f:CT_BOR+2,x
  clc
  adc f:sc_oy
  sta lamp_sy
  ; all of it on screen across: BeamBuild's fast lines (BeamFast)
  stz b_fast
  lda f:sc_shape
  asl
  tax
  lda f:CT_BMX,x
  sta t0
  and #$FF
  clc
  adc lamp_sx
  sec
  sbc #32
  bmi @nf
  lda t0
  xba
  and #$FF
  clc
  adc lamp_sx
  sec
  sbc #32
  cmp #256
  bcs @nf
  lda lamp_sx
  sec
  sbc #32
  sta b_sx
  inc b_fast
@nf:
  ; levels × m / 32, at most 31 (when m changes)
  lda f:sc_m
  cmp f:sc_lm
  beq @same
  sta f:sc_lm
  ldx #0
@s: txa
  sta t0
  lda f:sc_m
  jsr ScMul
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
  ora #$60
  sta b_s60,x
  eor #$E0
  sta b_s80,x
  A16
  inx
  cpx #32
  bne @s
@same:
  ply
  plx
  lda #1
  rtl
@no: ply
  plx
  lda #0
  rtl

; ---- SceneNmi (in vblank, after the VRAM queue; A 8-bit): the backdrop HDMA's bank; BG2's map read back into sc_org,
; a half a frame (sc_rd 2, 1) ----
SceneNmi:
  .a8
  .i16
  lda f:st_on                ; the story: the wheel's map shown (story.s)
  beq :+
  lda f:st_bg1sc
  sta BG1SC
  rtl
:
  lda f:sc_dk                ; GAME OVER's dark: colour math (taking F off BG1-3 and the backdrop) outside both
  beq @nd                    ; windows: 1 the sign's box (CT_SGW), 2 the round of light (and the HUD's lines)
  lda #$FF
  sta WOBJSEL
  lda #$05
  sta WOBJLOG
  stz TMW
  lda #$A7
  sta CGADSUB
  lda f:sc_F                 ; (red, green, blue)
  and #$1F
  ora #$20
  sta COLDATA
  A16
  lda f:sc_F
  lsr
  lsr
  lsr
  lsr
  lsr
  pha
  and #$1F
  ora #$40
  A8
  sta COLDATA
  A16
  pla
  lsr
  lsr
  lsr
  lsr
  lsr
  and #$1F
  ora #$80
  A8
  sta COLDATA
  A16
  lda f:sc_hp
  sta $4372
  lda #.loword(CT_SGW)
  sta $4352
  A8
  lda f:sc_hp+2
  sta $4374
  lda #^CT_SGW
  sta $4354
  lda hdma_on
  and #$BF                   ; (channel 6, the flashlight's colour, off)
  sta HDMAEN
@nd: lda f:sc_gbk
  beq :+
  sta $4347
  lda #0
  sta f:sc_gbk
: lda f:sc_rd
  bne :+
  rtl
: dec a
  sta f:sc_rd                ; now 1: half 0; 0: half 1
  beq :+
  ldy #.loword(sc_org)
  ldx #VR_MAP2
  bra @go
: ldy #.loword(sc_org)+$800
  ldx #VR_MAP2+$400
@go: lda #$80
  sta VMAIN
  stx VMADDL
  lda $2139                  ; (the first read after setting the address is the prefetch: it stays a word)
  lda $213A
  stx VMADDL
  sty A1T0L
  lda #^sc_org
  sta A1B0
  lda #$81
  sta DMAP0
  lda #$39
  sta BBAD0
  ldx #$800
  stx DAS0L
  lda #1
  sta MDMAEN
  rtl
