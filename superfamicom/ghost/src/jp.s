; GHOST TRAIN (SFC) — the Japanese lines (claude/sfc-ghost-spec.md §23): the glyphs (JP_FONT, tools/jp.js: 32 bytes a
; code, 16 rows × 2 bytes; codes below JP_FULL0 are 8 dots wide, the rest 16) drawn by the ROM as BG or sprite tiles
; where the English is drawn: a line is columns of 8 dots ("units": a half glyph one, a full glyph two), 16 rows high,
; each unit two tiles (its top, its bottom).
; Code in bank $83 (CODE3), called with jsl. Its variables in bank $7F's spare block (JPV); its buffers in the
; CONTINUE? scene's (never at the same time: a stage card, a lesson, the story, the menus).

JPV = $7FE900
jp_lang = JPV                ; 0 English, 1 Japanese (SRAM SR_LANG)
jp_fg = JPV+2                ; the dots' colour index
jp_bg = JPV+4                ; the rest's
jp_bpp = JPV+6               ; 2 or 4
jp_n = JPV+8                 ; units drawn
jp_li = JPV+10               ; (the line's index)
jp_fm = JPV+12               ; per plane: $FF where the dots' colour has the bit (4 bytes)
jp_bm = JPV+16               ; the rest's (4 bytes)
jp_dum = JPV+32              ; (2bpp: planes 2-3 written here, 16 bytes)
jp_t0 = JPV+64               ; scratch for the users
jp_t1 = JPV+66
jp_t2 = JPV+68
jp_t3 = JPV+70
jp_t4 = JPV+72
jp_t5 = JPV+74
jp_t6 = JPV+76
jp_t7 = JPV+78
jp_t8 = JPV+80
JPW = sc_refc                ; 4 KB of buffers

.segment "CODE3"

; JpLine: the line at p0 (codes, 0 its end) as tiles at p1 (24-bit, RAM): per unit its top tile then its bottom tile,
; jp_bpp bits a dot, the glyph's dots jp_fg, the rest jp_bg. → A = units drawn (jp_n), p1 past them. Uses t0-t5, p2.
JpLine:
  AI16
  lda #0
  sta f:jp_n
  sta f:jp_li
  ; the planes' masks
  lda f:jp_fg
  sta t0
  lda f:jp_bg
  sta t1
  ldx #0
  A8
@m: lda #0
  lsr t0
  bcc :+
  lda #$FF
: sta f:jp_fm,x
  lda #0
  lsr t1
  bcc :+
  lda #$FF
: sta f:jp_bm,x
  inx
  cpx #4
  bne @m
  lda f:jp_fm
  sta t4
  lda f:jp_fm+1
  sta t4+1
  lda f:jp_fm+2
  sta t5
  lda f:jp_fm+3
  sta t5+1
  A16
@ch: lda f:jp_li
  tay
  lda [p0],y
  and #$FF
  bne :+
  lda f:jp_n
  rtl
: pha
  iny
  tya
  sta f:jp_li
  pla
  pha
  asl
  asl
  asl
  asl
  asl
  sta t2                     ; the font's index: code × 32 (+ 1: the right half)
  pla
  cmp #JP_FULL0
  bcc @half
  jsr JpUnit
  inc t2
@half: jsr JpUnit
  bra @ch

; one unit: the font's rows at t2 (+ 2r), into p1's two tiles; p1 on
JpUnit:
  .a16
  .i16
  lda f:jp_bpp
  cmp #4
  beq :+
  lda #.loword(jp_dum)
  sta p2
  lda #^jp_dum
  sta p2+2
  bra :++
: lda p1
  clc
  adc #16
  sta p2
  lda p1+2
  sta p2+2
: ldx t2
  jsr JpTile
  jsr JpNext
  jsr JpTile
  jsr JpNext
  lda f:jp_n
  inc a
  sta f:jp_n
  rts
; p1 (and p2 in 4bpp) to the next tile
JpNext:
  .a16
  lda f:jp_bpp
  cmp #4
  beq :+
  lda p1
  clc
  adc #16
  sta p1
  rts
: lda p1
  clc
  adc #32
  sta p1
  adc #16
  sta p2
  rts
; 8 rows from the font at X (X on by 16)
JpTile:
  .a16
  .i16
  ldy #0
  A8
@r: lda f:JP_FONT,x
  sta t3
  eor #$FF
  sta t3+1
  and f:jp_bm                ; plane 0
  sta t1
  lda t3
  and t4
  ora t1
  sta [p1],y
  iny
  lda t3+1                   ; plane 1
  and f:jp_bm+1
  sta t1
  lda t3
  and t4+1
  ora t1
  sta [p1],y
  dey
  lda t3+1                   ; plane 2
  and f:jp_bm+2
  sta t1
  lda t3
  and t5
  ora t1
  sta [p2],y
  iny
  lda t3+1                   ; plane 3
  and f:jp_bm+3
  sta t1
  lda t3
  and t5+1
  ora t1
  sta [p2],y
  iny
  inx
  inx
  cpy #16
  bne @r
  A16
  rts

; JpUnits: the units the line at p0 takes (its width / 8) → A. Uses t0.
JpUnits:
  AI16
  ldy #0
  stz t0
@c: lda [p0],y
  and #$FF
  beq @e
  cmp #JP_FULL0
  bcc :+
  inc t0
: inc t0
  iny
  bra @c
@e: lda t0
  rtl

; ---- the stage card's caption in Japanese (card.s CapLoad, forced blank): CARD_JA's line for this card (jp_card =
; stage × 2 + again) as one 16-dot line on BG2 rows 30-31 (two text rows 8 apart, no gap: card.s CapHdma), centred,
; its 2 × units tiles in slots from the shared stack (JS; card.s CardEnd2 gives them back). → A = 1 done, 0 none.
JS = JPW+3136                ; the slots (≤ 64 words; kept to the card's end, past the plate's words: plate.s PJ)
JCM = JPW+3840               ; (the caption's map rows: 2 × 64 bytes)
JT4 = JPW                    ; the tiles (≤ 64 × 32)
jp_card = JPV+88
jp_capj = JPV+90             ; 1: the caption is Japanese (its slots in JS)
jp_cd2 = JPV+84              ; card.s CapHdma: the second text row's offset (10, 8)
jp_cgap = JPV+86             ; and the gap before it (2, 0)
CapJa:
  AI16
  lda f:jp_lang
  bne :+
@no: lda #0
  rtl
: lda f:jp_card
  asl
  adc f:jp_card
  tax
  lda f:CARD_JA,x
  sta p0
  lda f:CARD_JA+2,x
  and #$FF
  beq @no
  sta p0+2
  jsl JpUnits
  sta f:jp_t0                ; units
  asl
  sta card_cnt               ; slots
  ; the slots
  ldx #0
: lda st_n+2
  dec a
  sta st_n+2
  asl
  adc st_free+2
  phx
  tax
  lda f:$7F0000,x
  plx
  sta f:JS,x
  inx
  inx
  txa
  lsr
  cmp card_cnt
  bne :-
  ; the tiles
  lda #4
  sta f:jp_bpp
  lda #1
  sta f:jp_fg
  lda #0
  sta f:jp_bg
  lda #.loword(JT4)
  sta p1
  lda #^JT4
  sta p1+2
  jsl JpLine
  ldx #0
: phx
  lda f:JS,x
  asl
  asl
  asl
  asl                        ; (× 16 words)
  pha
  txa
  asl
  asl
  asl
  asl                        ; (tile k at JT4 + 32k: X = 2k)
  clc
  adc #.loword(JT4)
  tax
  lda #^JT4
  sta t7
  pla
  ldy #32
  jsl DmaVram
  plx
  inx
  inx
  txa
  lsr
  cmp card_cnt
  bne :-
  ; the map rows: from column (32 − units) / 2, row 30 the units' tops, 31 their bottoms (slot − 256, palette 7)
  ldx #0
  lda #0
: sta f:JCM,x
  inx
  inx
  cpx #128
  bne :-
  lda #32
  sec
  sbc f:jp_t0
  lsr
  asl
  tax                        ; the column × 2
  ldy #0
: phx
  tyx
  lda f:JS,x
  sec
  sbc #256
  ora #$1C00
  plx
  sta f:JCM,x
  phx
  tyx
  lda f:JS+2,x
  sec
  sbc #256
  ora #$1C00
  plx
  sta f:JCM+64,x
  inx
  inx
  iny
  iny
  iny
  iny
  tya
  lsr
  cmp card_cnt
  bcc :-
  lda #^JT4
  sta t7
  lda #VR_MAP2+30*32
  ldx #.loword(JCM)
  ldy #128
  jsl DmaVram
  ; gold; two rows 8 apart
  lda #C_m
  sta f:JCM
  lda #113
  ldx #.loword(JCM)
  ldy #2
  jsl DmaCgram
  lda #2
  sta card_cln
  lda #8
  sta f:jp_cd2
  lda #0
  sta f:jp_cgap
  lda #1
  sta f:jp_capj
  rtl

; TutJa (tut.s, the lesson's load, forced blank; p1 = its caption record, tools/tut.js captionJa): byte 5 the lines
; (0: English, nothing to do); their codes after the map; their tiles drawn (2bpp, 3 on the box's 1) into the slots
; after the box's
TutJa:
  AI16
  ldy #4
  lda [p1],y
  and #$FF
  sta f:jp_t1                ; rows
  iny
  lda [p1],y
  and #$FF
  bne :+
  rtl
: sta f:jp_t0                ; lines
  ldy #3
  lda [p1],y
  and #$FF
  sta t0
  lda f:jp_t1
  sta t1
  lda #0
: clc                        ; (rows × columns)
  adc t0
  dec t1
  bne :-
  sta t0
  lda [p1]
  sta f:jp_t2                ; the box's tiles
  asl
  asl
  asl
  asl
  clc
  adc #6
  adc t0
  adc p1
  sta p0
  lda p1+2
  sta p0+2
  lda #2
  sta f:jp_bpp
  lda #3
  sta f:jp_fg
  lda #1
  sta f:jp_bg
  lda #.loword(JPW)
  sta p1
  lda #^JPW
  sta p1+2
@l: jsl JpLine
  lda f:jp_li                ; (past its 0)
  sec
  adc p0
  sta p0
  lda f:jp_t0
  dec a
  sta f:jp_t0
  bne @l
  lda #^JPW
  sta t7
  lda p1
  sec
  sbc #.loword(JPW)
  tay
  ldx #.loword(JPW)
  lda f:jp_t2
  clc
  adc #TUT_CAPSLOT
  asl
  asl
  asl
  adc #VR_CHR3
  jsl DmaVram
  rtl
