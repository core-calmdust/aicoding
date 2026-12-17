; GHOST TRAIN (SFC) — the tutorial: ten short lessons on real track (browser stages.js TUT, game.js startTutorial /
; stepTut / drawTutCap / endTutorial; claude/sfc-ghost-spec.md §21). The lessons are stages 17-26 (tools/extract.js,
; pack.js); tools/tut.js makes the rest (TUT_*).
;   The caption box: BG3 tiles in slots TUT_CAPSLOT- (the far and sky strips keep the slots below in a lesson,
;   stage.s), put on the sky's map rows 0-5 (fixed: the sky does not scroll) at priority, palette 7, whose top colours
;   are the box's ('0', the border, the text: HudColours); the sky's map words under it are kept at TUT_SKY to put back.
;   LESSON n: 16×16 sprites from OBJ 448- (the ghosts' runs stop short of them in a lesson), palettes 6 / 7 for its
;   flashing '7' / 'm'. OK! / TRY AGAIN!: pops (things.s PK_OK / PK_TRY) with their letters at OBJ 480-.
;   The clear: TUTORIAL CLEAR! on BG3 rows 3-6 of the right screen, shown on lines 88-113 by the BG3 HDMA (TutHdma),
;   and NOW PICK A MODE AND RIDE! as sprites from OBJ 448-. Then back to the mode select with NORMAL chosen.
; Code in bank $81 (CODE1). The state in bank $7F's spare block after mode.s's DIF.

TUTB = $7FE7A0
tut_on = TUTB                ; 1: the tutorial is running (stage = 17 + tut_i)
tut_i = TUTB+2               ; the lesson (0-9)
tut_ok = TUTB+4              ; the goal met (OK!)
tut_okt = TUTB+6             ; frames since
tut_c = TUTB+8               ; ghosts caught that count
tut_bat = TUTB+10            ; a battery picked up
tut_try = TUTB+12            ; the lesson starts again after the station without its goal: TRY AGAIN!
tut_ban = TUTB+14            ; the clear banner is on (TutHdma)
tut_rows = TUTB+16           ; the caption's map rows (0: none on screen)
tut_t0 = TUTB+18             ; scratch
tut_t1 = TUTB+20
tut_t2 = TUTB+22
tut_done = TUTB+24           ; (the select: a lesson set finished since power on)
TUT_SKY = $7FD800            ; the sky's map words under the caption (6 rows × 32)
TUT_N = 10
TUT_OT = 448                 ; OBJ tiles: LESSON n's letters, the clear's line
TUT_OTP = 480                ; the pops' letters
TG_GOAL = 0
TG_CATCH = 1
TG_CHAIN = 2
TG_BAT = 3
TG_UP = 4

.segment "CODE1"

; ---- TutBegin (the select's TUTORIAL): the game's state for lesson 1; then the game's loop (flow.s TutStart) ----
TutBeginL:
  AI16
  lda #1
  sta f:tut_on
  lda #0
  sta f:tut_i
  sta f:tut_try
  sta f:tut_ban
  sta f:tut_rows
  sta f:gm                   ; (startTutorial: gm 'normal', round 1; the score is not kept)
.ifdef TUT_TEST
  lda #TUT_TEST              ; (a test build: start at this lesson)
  sta f:tut_i
.endif
  lda f:tut_i
  clc
  adc #17
  sta stage
  lda #1
  sta round
  sta lives                  ; (no lives shown, none lost)
  stz score
  stz score+2
  lda #$9999
  sta next_life
  sta next_life+2
  lda #0
  sta f:sc_on
  sta f:sc_rd
  sta f:sc_dk
  MUS MUS_ST1                ; (Chip.hold('st1'): the song runs on through the lessons)
  rtl

; ---- TutLoad (StageBegin, forced blank, after the card's set-up): the lesson's caption, letters, HUD, battery ----
TutLoadL:
  AI16
  lda #0
  sta f:tut_ok
  sta f:tut_okt
  sta f:tut_c
  sta f:tut_bat
  sta f:tut_ban
  lda #60                    ; (the intro from t 70 to 130, no card)
  sta intro_len
  stz card_on
  ; the battery it starts with
  jsr TutRow
  lda f:TUT_TAB+4,x
  beq :+
  sta bat
:
  ; the caption: its tiles, the sky's words under it, its map
  jsr TutCapPtr
  ldy #0
  lda [p1],y                 ; n tiles
  asl
  asl
  asl
  asl
  tay
  lda p1+2
  sta t7
  lda p1
  clc
  adc #6
  tax
  lda #VR_CHR3+TUT_CAPSLOT*8
  jsl DmaVram
  ldy #4
  lda [p1],y
  and #$FF
  sta f:tut_rows
  jsr TutSkyKeep
  jsr TutCapMap
  jsl TutJa                  ; (Japanese: the lines' tiles, jp.s)
  ; the OBJ letters: LESSON n's, the pops'
  jsr TutObjPtr
  lda p1+2
  sta t7
  ldx p1
  ldy #32*32
  lda #VR_OBJ+TUT_OT*16
  jsl DmaVram
  lda #^TUT_OBJS
  sta t7
  ldx #.loword(TUT_OBJS)
  ldy #TUT_OBJSN*32
  lda #VR_OBJ+TUT_OTP*16
  jsl DmaVram
  ; the HUD's top rows
  jsr TutHudCopy
  lda #^hud_buf
  sta t7
  lda #VR_HUDT
  ldx #.loword(hud_buf)
  ldy #64*16
  jsl DmaVram
  jsl HudMapL
  jsl VqFlush
  ; TRY AGAIN! (the station without the goal: game.js stepTut, after loadStage)
  lda f:tut_try
  beq @d
  lda #0
  sta f:tut_try
  SFX SFX_DUD
  lda c_y
  jsr TutAsr6
  sec
  sbc #50
  tay
  lda c_x+1
  clc
  adc #60
  tax
  lda #PK_TRY
  jsl PopAddL
@d: rtl

; X = the lesson's TUT_TAB offset
TutRow:
  .a16
  lda f:tut_i
  asl
  asl
  asl
  asl
  tax
  rts
; p1 = the lesson's caption record
TutCapPtr:
  .a16
  lda f:tut_i
  sta t0
  asl
  adc t0
  tax
  lda f:jp_lang
  bne :+
  lda f:TUT_CAP,x
  sta p1
  lda f:TUT_CAP+2,x
  and #$FF
  sta p1+2
  rts
: lda f:TUT_CAPJ,x           ; (Japanese: tools/tut.js captionJa)
  sta p1
  lda f:TUT_CAPJ+2,x
  and #$FF
  sta p1+2
  rts
; p1 = the lesson's OBJ record
TutObjPtr:
  .a16
  lda f:tut_i
  sta t0
  asl
  adc t0
  tax
  lda f:TUT_OBJ,x
  sta p1
  lda f:TUT_OBJ+2,x
  and #$FF
  sta p1+2
  rts
TutAsr6:
  .a16
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  cmp #$8000
  ror
  rts

; the sky's map rows 0 .. tut_rows−1 (columns 0-31) → TUT_SKY (forced blank: VRAM read)
TutSkyKeep:
  .a16
  .i16
  A8
  lda #$80                   ; (increment after the high byte)
  sta VMAIN
  A16
  lda f:tut_rows
  asl
  asl
  asl
  asl
  asl
  tay                        ; words
  lda #VR_MAP3
  sta VMADDL                 ; (the PPU fetches the first word now)
  ldx #0
: lda RDVRAML
  sta f:TUT_SKY,x
  inx
  inx
  dey
  bne :-
  rts
; the caption's map (forced blank): row r, columns x0 .. x0+w−1 ← $3C00 (priority, palette 7) | slot + the tile
TutCapMap:
  .a16
  .i16
  A8
  lda #$80
  sta VMAIN
  A16
  ldy #2
  lda [p1],y
  and #$FF
  sta f:tut_t0               ; x0
  iny
  lda [p1],y
  and #$FF
  sta f:tut_t1               ; w
  ldy #0
  lda [p1],y
  asl
  asl
  asl
  asl
  clc
  adc #6
  tay                        ; the map bytes
  stz t2                     ; row
@r: lda t2
  cmp f:tut_rows
  bcs @e
  asl
  asl
  asl
  asl
  asl
  clc
  adc f:tut_t0
  clc
  adc #VR_MAP3
  sta VMADDL
  lda f:tut_t1
  sta t3
: lda [p1],y
  and #$FF
  clc
  adc #TUT_CAPSLOT|$3C00
  sta VMDATAL
  iny
  dec t3
  bne :-
  inc t2
  bra @r
@e: rts

; the HUD's top rows for the lesson and its OK → hud_buf cells 0-63 (palette 6)
TutHudCopy:
  .a16
  .i16
  lda f:tut_i
  asl
  ora f:tut_ok
  sta t0
  asl
  adc t0
  tax
  lda f:TUT_HUD,x
  sta p0
  lda f:TUT_HUD+2,x
  and #$FF
  sta p0+2
  ldy #0
  tyx
: lda [p0],y
  sta f:hud_buf,x
  iny
  iny
  inx
  inx
  cpy #64*16
  bne :-
  ldx #0
  A8
  lda #6
: sta f:hud_pal,x
  inx
  cpx #64
  bne :-
  A16
  rts

; ---- TutCols (hud.s HudColours): the top colours in a lesson. Palette 6: '2', 'm', '7' (the HUD); palette 7: '0',
; the border '4' and the text '7', both 'm' once OK (drawTutCap) — and the clear banner's 'm' ----
TutColsL:
  AI16
  lda #C_2
  sta hud_cols+2
  lda #C_m
  sta hud_cols+4
  lda #C_7
  sta hud_cols+6
  lda #C_0
  sta hud_cols+10
  lda f:tut_ok
  ora f:tut_ban
  beq :+
  lda #C_m
  sta hud_cols+12
  sta hud_cols+14
  rtl
: lda #C_4
  sta hud_cols+12
  lda #C_7
  sta hud_cols+14
  rtl

; ---- TutStep (flow.s StepPlay, in a lesson, after the fall): the lesson's goal; OK!, then the next lesson; the
; station without the goal: the lesson again ----
TutStepL:
  AI16
  ; at the station?
  stz t5
  lda st_goal
  beq :+
  lda c_x+1
  sec
  sbc st_goal
  bmi :+
  inc t5
: jsr TutRow
  lda f:TUT_TAB,x
  and #$FF
  cmp #TG_GOAL
  bne :+
  lda t5
  jmp @met
: cmp #TG_CATCH
  bne :+
  lda f:TUT_TAB+1,x
  and #$FF
  sta t0
  lda f:tut_c
  bra @ge
: cmp #TG_CHAIN
  bne :+
  lda f:TUT_TAB+1,x
  and #$FF
  sta t0
  lda chain
@ge: cmp t0
  bcs @yes
  lda #0
  bra @met
: cmp #TG_BAT
  bne @up
  lda f:tut_bat
  bra @met
@up: ; the upper track: a 'tup' mark with the cart over it (x within 160 after it, y above its y + 12)
  lda f:TUT_TAB+6,x
  sta t1
  lda c_y
  jsr TutAsr6
  sta t2
: lda t1
  beq @no
  lda c_x+1
  sec
  sbc f:TUT_TAB+8,x
  bmi :+
  beq :+
  cmp #160
  bcs :+
  lda f:TUT_TAB+10,x
  clc
  adc #12
  sec
  sbc t2
  beq :+
  bvs :+
  bpl @yes
: inx
  inx
  inx
  inx
  dec t1
  bra :--
@no: lda #0
  bra @met
@yes: lda #1
@met: sta t0
  lda f:tut_ok
  bne @ok
  lda t0
  bne :+
  jmp @nomet
: ; OK!: oneup, the pop, the sparks, the caption and the pip in gold
  lda #1
  sta f:tut_ok
  lda #0
  sta f:tut_okt
  SFX SFX_ONEUP
  lda c_y
  jsr TutAsr6
  sta t6
  sec
  sbc #44
  tay
  ldx c_x+1
  lda #PK_OK
  jsl PopAddL
  lda #12
  sta t0
  lda t6
  sec
  sbc #20
  tay
  ldx c_x+1
  lda #SC_M
  jsl SparksL
  jsr TutHudCopy
  lda #^hud_buf
  sta t7
  lda #$80
  sta t6
  lda #VR_HUDT
  ldx #.loword(hud_buf)
  ldy #64*16
  jsl VqPush
@ok: ; nothing can spoil it now; the next lesson 75 frames on
  lda c_inv
  cmp #2
  bcs :+
  lda #2
  sta c_inv
: lda f:tut_okt
  inc a
  sta f:tut_okt
  cmp #76
  bcc @r
  lda f:tut_i
  cmp #TUT_N-1
  bcc :+
  ; the last: TUTORIAL CLEAR! (Chip.release(); Chip.stop(); Chip.play('clear'))
  lda #M_CLEAR
  sta mode
  stz mt
  stz lit
  MUS MUS_CLEAR
  rtl
: inc a
  sta f:tut_i
  inc stage
  lda #1
  sta next_st
@r: rtl
@nomet:
  lda t5                     ; at the station without the goal: the lesson again
  beq @r
  lda #1
  sta f:tut_try
  sta next_st
  stz lit
  rtl

; ---- TutCatch (things.s CatchMore): A = the ghost's kind; it counts if the lesson asks for any or for this one ----
TutCatchL:
  AI16
  sta t0
  phx
  jsr TutRow
  lda f:TUT_TAB+2,x
  plx
  and #$FF
  cmp #$FF
  beq :+
  cmp t0
  bne @r
: lda f:tut_c
  inc a
  sta f:tut_c
@r: rtl

; ---- TutDying (flow.s StepDying): after 100 frames the lesson again (no life lost); carry set: done ----
TutDyingL:
  AI16
  lda mt
  cmp #101
  bcc @n
  lda #1
  sta next_st
  sec
  rtl
@n: clc
  rtl

; ---- TutClear (flow.s StepClear in the tutorial): the cart rolls on; the caption goes, the banner at 31, the line at
; 91; at 261 (or A from 91) back to the mode select with NORMAL (endTutorial) ----
TutClearL:
  AI16
  stz in_bits
  stz in_new
  jsl CartStep
  jsl CamStep
  lda mt
  cmp #1
  bne :+
  jsr TutSkyBack
  rtl
: cmp #31
  bne :+
  jsr TutBanner
  rtl
: cmp #91
  bne :+
  lda #^TUT_OBJC
  sta t7
  lda f:TUT_OBJC
  asl
  asl
  asl
  asl
  asl
  tay
  ldx #.loword(TUT_OBJC)+2
  lda #$80
  sta t6
  lda #VR_OBJ+TUT_OT*16
  jsl VqPush
  rtl
: cmp #261
  bcs @end
  cmp #91
  bcc @r
  lda pad_new
  and #PAD_A|PAD_B|PAD_START
  bne @end
@r: rtl
@end:
  lda #1
  sta f:tut_done
  jsl SrTutDone              ; (menu.s: kept in the SRAM; the select starts on NORMAL)
  lda #0
  sta f:tut_on
  sta f:tut_ban
  sta f:gm
  jsl ScreenOff
  jml StoryAfterTut

; the sky back where the caption was (the queue: rows × 64 bytes)
TutSkyBack:
  .a16
  lda f:tut_rows
  beq @r
  asl
  asl
  asl
  asl
  asl
  asl
  tay
  lda #^TUT_SKY
  sta t7
  lda #$80
  sta t6
  ldx #.loword(TUT_SKY)
  lda #VR_MAP3
  jsl VqPush
  lda #0
  sta f:tut_rows
@r: rts
; the banner: its tiles into the caption's slots, its map into the right screen's rows 3-6, the HDMA on
TutBanner:
  .a16
  lda #^TUT_BAN
  sta t7
  lda #$80
  sta t6
  lda f:TUT_BAN
  asl
  asl
  asl
  asl
  tay
  ldx #.loword(TUT_BAN)+2
  lda #VR_CHR3+TUT_CAPSLOT*8
  jsl VqPush
  ; the map words (built in TUT_SKY's place: 4 rows × 32)
  lda f:TUT_BAN
  asl
  asl
  asl
  asl
  clc
  adc #2
  tay                        ; (offset of the map bytes, bank-local)
  ldx #0
: phx
  tyx
  lda f:TUT_BAN,x
  plx
  and #$FF
  clc
  adc #TUT_CAPSLOT|$3C00
  sta f:TUT_SKY,x
  iny
  inx
  inx
  cpx #128*2
  bne :-
  lda #^TUT_SKY
  sta t7
  ldx #.loword(TUT_SKY)
  ldy #256
  lda #VR_MAP3+$400+3*32
  jsl VqPush
  lda #1
  sta f:tut_ban
  rts

; ---- TutHdma (game.js HdmaBuild, the banner on): the far's 133 lines split around lines 88-113, which show the
; banner's rows (the right screen's rows 3-6: VOFS 24 − 88 − 1) ----
TutHdmaL:
  AI16
  lda f:tut_ban
  beq @r
  ldx hd_set
  lda f:hd_bg3+11,x          ; the far's scroll
  sta t0
  lda f:hd_bg3+13,x
  sta t1
  A8
  lda #6                     ; lines 82-87
  sta f:hd_bg3+10,x
  lda #26                    ; 88-113
  sta f:hd_bg3+15,x
  lda #101                   ; 114-214
  sta f:hd_bg3+20,x
  lda #9                     ; the HUD's bottom row
  sta f:hd_bg3+25,x
  lda #0
  sta f:hd_bg3+30,x
  A16
  lda #256
  sta f:hd_bg3+16,x
  sta f:hd_bg3+26,x
  lda #.loword(24 - 88 - 1)
  sta f:hd_bg3+18,x
  lda #.loword(16 - 216 - 1)
  sta f:hd_bg3+28,x
  lda t0
  sta f:hd_bg3+21,x
  lda t1
  sta f:hd_bg3+23,x
@r: rtl

; ---- TutDraw (flow.s, the sprites): LESSON n in the intro (t > 74: mt > 4), flashing m / 7 every 8 frames; the
; clear's line from 91 ----
TutDrawL:
  AI16
  lda f:tut_on
  bne :+
  rtl
: lda mode
  cmp #M_INTRO
  bne @cl
  lda mt
  cmp #5
  bcs :+
  rtl
: clc
  adc #70
  and #8
  beq :+
  lda #A_P7
  bra :++
: lda #A_P6
: sta t5
  jsr TutObjPtr
  lda p1
  clc
  adc #32*32
  sta p1
  lda [p1]
  and #$FF
  sta t6
  ldy #1
@l: lda [p1],y
  and #$FF
  sta t0
  iny
  lda [p1],y
  and #$FF
  clc
  adc #TUT_OT
  ora t5
  sta t2
  iny
  lda #120
  sta t1
  lda #1
  sta t3
  phy
  jsl SprPutL
  ply
  dec t6
  bne @l
  rtl
@cl: cmp #M_CLEAR
  bne @r
  lda mt
  cmp #92
  bcc @r
  lda #^TUT_OBJC
  sta p1+2
  lda f:TUT_OBJC
  asl
  asl
  asl
  asl
  asl
  clc
  adc #.loword(TUT_OBJC)+2
  sta p1
  lda [p1]
  and #$FF
  sta t6
  ldy #1
: lda [p1],y
  and #$FF
  sta t0
  iny
  lda [p1],y
  and #$FF
  clc
  adc #TUT_OT|A_P6
  sta t2
  iny
  lda #136
  sta t1
  stz t3
  phy
  jsl SprPutL
  ply
  dec t6
  bne :-
@r: rtl
